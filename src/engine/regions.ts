/** Page raster size in pixels for the square pages (all colouring pages and guides). */
export const PAGE_SIZE = 2048

/** Raster size of a page. Every format has about as many pixels as the square one. */
export interface PageBox {
  w: number
  h: number
}
export const SQUARE_PAGE: PageBox = { w: PAGE_SIZE, h: PAGE_SIZE }

const LINE = -1
const UNVISITED = -2
/** Pixels with alpha at or above this count as line art. */
const LINE_ALPHA = 128

/**
 * Connected-component labelling of the empty space between the lines.
 * labels[i] === -1 for line pixels, otherwise the region id (0..count-1).
 */
export interface RegionMap {
  width: number
  height: number
  labels: Int32Array
  /** minX, minY, maxX, maxY per region. */
  bboxes: Int32Array
  count: number
}

export interface RegionMask {
  id: number
  x: number
  y: number
  /** Alpha mask (opaque = inside region), positioned at (x, y) on the page. */
  canvas: HTMLCanvasElement
  /** The same mask for per-pixel work: one byte per canvas pixel, 0 = outside. */
  bits: Uint8Array
}

export function buildRegionMap(img: ImageData): RegionMap {
  const { width: W, height: H, data } = img
  const n = W * H
  const labels = new Int32Array(n)
  for (let i = 0; i < n; i++) labels[i] = data[i * 4 + 3] >= LINE_ALPHA ? LINE : UNVISITED

  const stack = new Int32Array(n)
  const boxes: number[] = []
  let count = 0

  for (let start = 0; start < n; start++) {
    if (labels[start] !== UNVISITED) continue
    const id = count++
    let minX = W, minY = H, maxX = 0, maxY = 0
    let sp = 0
    stack[sp++] = start
    labels[start] = id
    while (sp > 0) {
      const p = stack[--sp]
      const x = p % W
      const y = (p - x) / W
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      if (x > 0 && labels[p - 1] === UNVISITED) { labels[p - 1] = id; stack[sp++] = p - 1 }
      if (x < W - 1 && labels[p + 1] === UNVISITED) { labels[p + 1] = id; stack[sp++] = p + 1 }
      if (y > 0 && labels[p - W] === UNVISITED) { labels[p - W] = id; stack[sp++] = p - W }
      if (y < H - 1 && labels[p + W] === UNVISITED) { labels[p + W] = id; stack[sp++] = p + W }
    }
    boxes.push(minX, minY, maxX, maxY)
  }

  return { width: W, height: H, labels, bboxes: Int32Array.from(boxes), count }
}

/** Region under (x, y); if that is a line pixel, the nearest region within a few pixels. */
export function regionAt(map: RegionMap, x: number, y: number, searchRadius = 14): number {
  const { width: W, height: H, labels } = map
  const cx = Math.round(x)
  const cy = Math.round(y)
  const at = (px: number, py: number) =>
    px < 0 || py < 0 || px >= W || py >= H ? LINE : labels[py * W + px]

  const direct = at(cx, cy)
  if (direct >= 0) return direct
  for (let r = 1; r <= searchRadius; r++) {
    for (let d = -r; d <= r; d++) {
      for (const [px, py] of [[cx + d, cy - r], [cx + d, cy + r], [cx - r, cy + d], [cx + r, cy + d]]) {
        const id = at(px, py)
        if (id >= 0) return id
      }
    }
  }
  return -1
}

/**
 * Mask for one region, grown `grow` px into the surrounding line pixels so colour
 * tucks in under the lines (no white halo along anti-aliased edges).
 */
export function buildRegionMask(map: RegionMap, id: number, grow = 4): RegionMask {
  const { width: W, height: H, labels, bboxes } = map
  const x0 = Math.max(0, bboxes[id * 4] - grow)
  const y0 = Math.max(0, bboxes[id * 4 + 1] - grow)
  const x1 = Math.min(W - 1, bboxes[id * 4 + 2] + grow)
  const y1 = Math.min(H - 1, bboxes[id * 4 + 3] + grow)
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1

  // m: 0 = outside, 1 = region, k+1 = added in growth pass k
  const m = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    const row = (y + y0) * W + x0
    for (let x = 0; x < w; x++) if (labels[row + x] === id) m[y * w + x] = 1
  }
  for (let pass = 1; pass <= grow; pass++) {
    const mark = pass + 1
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (m[i] !== 0 || labels[(y + y0) * W + x + x0] !== LINE) continue
        const hit = (v: number) => v > 0 && v < mark
        if (
          (x > 0 && hit(m[i - 1])) || (x < w - 1 && hit(m[i + 1])) ||
          (y > 0 && hit(m[i - w])) || (y < h - 1 && hit(m[i + w]))
        ) m[i] = mark
      }
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(w, h)
  for (let i = 0; i < m.length; i++) if (m[i]) img.data[i * 4 + 3] = 255
  ctx.putImageData(img, 0, 0)
  return { id, x: x0, y: y0, canvas, bits: m }
}
