import { LINE, UNVISITED, labelEmpty, regionBoxes, type RegionMap } from './regions'

/**
 * A drawing's own outlines: one byte per page pixel, 1 where the child drew a line
 * (as opposed to colour painted inside the lines).
 */
export type OwnLines = Uint8Array<ArrayBuffer>

/** Low, so that the light grains inside a crayon line count as line too. */
const LINE_ALPHA = 30
/** Gaps up to about twice this (page px) between lines count as closed. */
const GAP = 34
/** Smaller scraps left between nearby lines are not areas of their own. */
const MIN_SEED = 300

/** Everything painted so far is outline (drawings that have never been coloured). */
export function linesFromPaint(img: ImageData): OwnLines {
  const lines = new Uint8Array(img.width * img.height)
  for (let i = 0; i < lines.length; i++) if (img.data[i * 4 + 3] >= LINE_ALPHA) lines[i] = 1
  return lines
}

type Box = { x: number; y: number; w: number; h: number }

export const copyLines = (lines: OwnLines, pageW: number, b: Box): OwnLines => {
  const out = new Uint8Array(b.w * b.h)
  for (let y = 0; y < b.h; y++) {
    const from = (y + b.y) * pageW + b.x
    out.set(lines.subarray(from, from + b.w), y * b.w)
  }
  return out
}
export const pasteLines = (lines: OwnLines, pageW: number, b: Box, part: OwnLines) => {
  for (let y = 0; y < b.h; y++) lines.set(part.subarray(y * b.w, (y + 1) * b.w), (y + b.y) * pageW + b.x)
}

/** The box's lines after a change: erased pixels are no longer line, and new ink is if `add`. */
export function updatedLines(part: OwnLines, before: ImageData, after: ImageData, add: boolean): OwnLines | null {
  const out = part.slice()
  const a = after.data
  const b = before.data
  let changed = false
  for (let i = 0; i < out.length; i++) {
    const p = i * 4
    if (a[p + 3] < LINE_ALPHA) {
      if (!out[i]) continue
      out[i] = 0
    } else {
      if (!add || out[i]) continue
      if (a[p] === b[p] && a[p + 1] === b[p + 1] && a[p + 2] === b[p + 2] && a[p + 3] === b[p + 3]) continue
      out[i] = 1
    }
    changed = true
  }
  return changed ? out : null
}

/**
 * Keep the outlines when colouring: puts the old line pixels back, over the new colour
 * (`under`) or exactly as they were. Changes `after`; true if anything was put back.
 */
export function protectLines(part: OwnLines, before: ImageData, after: ImageData, under: boolean): boolean {
  const a = after.data
  const b = before.data
  let changed = false
  for (let i = 0; i < part.length; i++) {
    if (!part[i]) continue
    const p = i * 4
    const k = under ? b[p + 3] / 255 : 1
    for (let c = 0; c < 3; c++) a[p + c] = b[p + c] * k + a[p + c] * (1 - k)
    a[p + 3] = under ? Math.max(a[p + 3], b[p + 3]) : b[p + 3]
    changed = true
  }
  return changed
}

/**
 * Areas between hand-drawn lines. Lines are first made thicker, so that small gaps
 * close; the areas found then grow back up to the real lines.
 */
export function ownRegionMap(lines: OwnLines, W: number, H: number): RegionMap {
  const n = W * H
  // Distance to the nearest line, in thirds of a pixel (3 straight, 4 diagonal), capped.
  const far = 255
  const d = new Uint8Array(n)
  for (let y = 0, i = 0; y < H; y++) {
    for (let x = 0; x < W; x++, i++) {
      if (lines[i]) continue
      let v = far
      if (x > 0) v = Math.min(v, d[i - 1] + 3)
      if (y > 0) {
        v = Math.min(v, d[i - W] + 3)
        if (x > 0) v = Math.min(v, d[i - W - 1] + 4)
        if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4)
      }
      d[i] = v
    }
  }
  for (let y = H - 1, i = n - 1; y >= 0; y--) {
    for (let x = W - 1; x >= 0; x--, i--) {
      let v = d[i]
      if (!v) continue
      if (x < W - 1) v = Math.min(v, d[i + 1] + 3)
      if (y < H - 1) {
        v = Math.min(v, d[i + W] + 3)
        if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4)
        if (x > 0) v = Math.min(v, d[i + W - 1] + 4)
      }
      d[i] = v
    }
  }

  const labels = new Int32Array(n)
  for (let i = 0; i < n; i++) labels[i] = d[i] <= GAP * 3 ? LINE : UNVISITED
  const seeds = labelEmpty(labels, W, H, 0)
  const size = new Int32Array(seeds)
  for (let i = 0; i < n; i++) if (labels[i] >= 0) size[labels[i]]++

  // Grow every seed at the same speed into the space next to the lines.
  const queue = new Int32Array(n)
  let end = 0
  for (let i = 0; i < n; i++) {
    if (labels[i] >= 0 && size[labels[i]] >= MIN_SEED) queue[end++] = i
    else labels[i] = lines[i] ? LINE : UNVISITED
  }
  for (let at = 0; at < end; at++) {
    const p = queue[at]
    const id = labels[p]
    const x = p % W
    if (x > 0 && labels[p - 1] === UNVISITED) { labels[p - 1] = id; queue[end++] = p - 1 }
    if (x < W - 1 && labels[p + 1] === UNVISITED) { labels[p + 1] = id; queue[end++] = p + 1 }
    if (p >= W && labels[p - W] === UNVISITED) { labels[p - W] = id; queue[end++] = p - W }
    if (p < n - W && labels[p + W] === UNVISITED) { labels[p + W] = id; queue[end++] = p + W }
  }
  // Small closed areas that no seed could reach.
  const count = labelEmpty(labels, W, H, seeds)

  return { width: W, height: H, labels, bboxes: regionBoxes(labels, W, H, count), count }
}
