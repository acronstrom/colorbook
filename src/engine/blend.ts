import type { RegionMask } from './regions'

/**
 * The blend ("smudge") tool: melts neighbouring colours together.
 *
 * Colours are mixed like paint, not like light: averaging RGB would turn
 * yellow + blue into grey. Instead the hue is averaged in red-yellow-blue space
 * (yellow + blue = green, red + blue = purple) and the brightness comes from
 * averaging the logarithms of RGB, so orange doesn't turn brown.
 */

/** Blend brush diameter: a bit wider than the pen, and never too thin to be useful. */
export const blendDiameter = (size: number) => Math.max(20, Math.round(size * 1.5))

/** How much a dab drags along the colour picked up earlier in the stroke. */
const SMEAR = 0.4
/** How much a dab pulls everything under it towards the average colour. */
const MELT = 0.12
/** How fast the brush swaps its colour for what it passes over. */
const PICKUP = 0.4

/** Floats per pixel in mixing space: r, y, b, log r, log g, log b, alpha. */
const N = 7

const LOG_K = 16
const LOG = Float32Array.from({ length: 256 }, (_, v) => Math.log(v + LOG_K))
const LOG_MIN = LOG[0]
const EXP_STEPS = 4096
const EXP_SCALE = (EXP_STEPS - 1) / (LOG[255] - LOG_MIN)
const EXP = Float32Array.from({ length: EXP_STEPS }, (_, i) => Math.exp(LOG_MIN + i / EXP_SCALE) - LOG_K)
const unlog = (v: number) => EXP[Math.max(0, Math.min(EXP_STEPS - 1, Math.round((v - LOG_MIN) * EXP_SCALE)))]

/** RGB (0–255) → mixing space, written to `out` at `o` (alpha is left alone). */
export function toMix(R: number, G: number, B: number, out: Float32Array, o: number) {
  const w = Math.min(R, G, B)
  let r = R - w, g = G - w, b = B - w
  const max = Math.max(r, g, b)
  let y = Math.min(r, g)
  r -= y
  g -= y
  if (b > 0 && g > 0) {
    b /= 2
    g /= 2
  }
  y += g
  b += g
  const n = Math.max(r, y, b)
  const k = n > 0 ? max / n : 0
  out[o] = r * k + w
  out[o + 1] = y * k + w
  out[o + 2] = b * k + w
  out[o + 3] = LOG[R]
  out[o + 4] = LOG[G]
  out[o + 5] = LOG[B]
}

/** Mixing space → RGB, written to `out` at `o`. */
export function fromMix(c: Float32Array, out: Uint8ClampedArray, o: number) {
  const w = Math.min(c[0], c[1], c[2])
  let r = c[0] - w, y = c[1] - w, b = c[2] - w
  const max = Math.max(r, y, b)
  let g = Math.min(y, b)
  y -= g
  b -= g
  if (b > 0 && g > 0) {
    b *= 2
    g *= 2
  }
  r += y
  g += y
  const n = Math.max(r, g, b)
  const k = n > 0 ? max / n : 0
  // Unmixed colours have the same brightness both ways, so they come back unchanged.
  const bright = Math.max(unlog(c[3]), unlog(c[4]), unlog(c[5]))
  const lift = max + w > 0 ? Math.max(1, bright / (max + w)) : 1
  out[o] = (r * k + w) * lift
  out[o + 1] = (g * k + w) * lift
  out[o + 2] = (b * k + w) * lift
}

export interface DabBox { x: number; y: number; w: number; h: number }

/**
 * One blending brush in motion (mirror drawing uses two on the same pixels).
 * Works directly on `page`, a full-page ImageData the caller copies back to the canvas.
 */
export class Blender {
  private readonly page: ImageData
  private readonly mask: RegionMask | null
  private readonly d: number
  /** Brush shape: 1 in the middle, soft towards the edge. */
  private readonly falloff: Float32Array
  /** Colour the brush carries, in mixing space. */
  private readonly carried: Float32Array
  /** The pixels under the brush before the dab, in mixing space. */
  private readonly under: Float32Array
  private readonly mean = new Float32Array(N)
  private readonly mixed = new Float32Array(N)
  private started = false
  /** False until the first dab has loaded the brush with colour. */
  private pickedUp = false
  private lastX = 0
  private lastY = 0

  constructor(page: ImageData, mask: RegionMask | null, diameter: number) {
    this.page = page
    this.mask = mask
    const d = (this.d = diameter)
    this.falloff = new Float32Array(d * d)
    for (let y = 0; y < d; y++) {
      for (let x = 0; x < d; x++) {
        const t = Math.hypot(x + 0.5 - d / 2, y + 0.5 - d / 2) / (d / 2)
        if (t < 1) this.falloff[y * d + x] = (1 - t * t) ** 1.5
      }
    }
    this.carried = new Float32Array(d * d * N)
    this.under = new Float32Array(d * d * N)
  }

  /** Move the brush to (x, y), blending on the way. Returns what changed, if anything. */
  moveTo(x: number, y: number): DabBox | null {
    if (!this.started) {
      this.started = true
      this.lastX = x
      this.lastY = y
      return this.dab(x, y)
    }
    const spacing = Math.max(2, this.d / 8)
    const dist = Math.hypot(x - this.lastX, y - this.lastY)
    const steps = Math.floor(dist / spacing)
    if (steps === 0) return null
    const ux = ((x - this.lastX) / dist) * spacing
    const uy = ((y - this.lastY) / dist) * spacing
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (let i = 0; i < steps; i++) {
      this.lastX += ux
      this.lastY += uy
      const b = this.dab(this.lastX, this.lastY)
      if (!b) continue
      minX = Math.min(minX, b.x)
      minY = Math.min(minY, b.y)
      maxX = Math.max(maxX, b.x + b.w)
      maxY = Math.max(maxY, b.y + b.h)
    }
    return maxX > minX ? { x: minX, y: minY, w: maxX - minX, h: maxY - minY } : null
  }

  private dab(cx: number, cy: number): DabBox | null {
    const { d, falloff, carried, under, mean, mixed, mask } = this
    const { data: px, width: pageW, height: pageH } = this.page
    const left = Math.round(cx - d / 2)
    const top = Math.round(cy - d / 2)
    let x0 = Math.max(0, left), y0 = Math.max(0, top)
    let x1 = Math.min(pageW, left + d), y1 = Math.min(pageH, top + d)
    if (mask) {
      x0 = Math.max(x0, mask.x)
      y0 = Math.max(y0, mask.y)
      x1 = Math.min(x1, mask.x + mask.canvas.width)
      y1 = Math.min(y1, mask.y + mask.canvas.height)
    }
    if (x1 <= x0 || y1 <= y0) return null
    const maskW = mask ? mask.canvas.width : 0
    const inside = (x: number, y: number) => !mask || mask.bits[(y - mask.y) * maskW + x - mask.x] !== 0

    // 1. Read the pixels under the brush and their average colour (paper has no colour).
    mean.fill(0)
    let weight = 0
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y - top) * d + x - left
        const f = falloff[i]
        if (f === 0 || !inside(x, y)) continue
        const p = (y * pageW + x) * 4
        const u = i * N
        const a = px[p + 3] / 255
        under[u + 6] = a
        weight += f
        if (a === 0) continue
        toMix(px[p], px[p + 1], px[p + 2], under, u)
        for (let c = 0; c < 6; c++) mean[c] += under[u + c] * a * f
        mean[6] += a * f
      }
    }
    if (weight === 0) return null
    if (mean[6] > 0) for (let c = 0; c < 6; c++) mean[c] /= mean[6]
    mean[6] /= weight

    // 2. Mix: what's there + what the brush carries + the average.
    const loaded = this.pickedUp
    this.pickedUp = true
    let changed = false
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y - top) * d + x - left
        const f = falloff[i]
        if (f === 0 || !inside(x, y)) continue
        const u = i * N
        const a = under[u + 6]
        const ca = carried[u + 6]
        const smear = loaded ? SMEAR * f : 0
        const melt = MELT * f
        const wu = a * (1 - smear - melt)
        const wc = ca * smear
        const wm = mean[6] * melt
        const sum = wu + wc + wm
        if (sum > 0.002) {
          for (let c = 0; c < 6; c++) {
            mixed[c] = ((a > 0 ? under[u + c] * wu : 0) + carried[u + c] * wc + mean[c] * wm) / sum
          }
          const p = (y * pageW + x) * 4
          // Paint spreads out over bare paper but is never rubbed off.
          const alpha = Math.max(px[p + 3], Math.round(sum * 255))
          if (alpha > 0) {
            const r = px[p], g = px[p + 1], b = px[p + 2], a0 = px[p + 3]
            fromMix(mixed, px, p)
            px[p + 3] = alpha
            changed ||= r !== px[p] || g !== px[p + 1] || b !== px[p + 2] || a0 !== alpha
          }
        }
        // 3. The brush picks up some of the colour it passed over.
        const take = loaded ? PICKUP : 1
        const na = ca * (1 - take) + a * take
        if (na > 0) {
          const t = (a * take) / na
          if (t > 0) for (let c = 0; c < 6; c++) carried[u + c] += (under[u + c] - carried[u + c]) * t
        }
        carried[u + 6] = na
      }
    }
    return changed ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null
  }
}
