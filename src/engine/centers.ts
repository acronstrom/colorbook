import type { RegionMap } from './regions'

export interface Center {
  x: number
  y: number
  /** Distance to the nearest line (page px). */
  r: number
}

/** The roomiest point of each wanted region: where a number fits best. */
export function regionCenters(map: RegionMap, ids: number[]): Center[] {
  const { width: W, labels, bboxes } = map
  return ids.map((id) => {
    const x0 = bboxes[id * 4]
    const y0 = bboxes[id * 4 + 1]
    // One pixel of "outside" all round.
    const w = bboxes[id * 4 + 2] - x0 + 3
    const h = bboxes[id * 4 + 3] - y0 + 3
    // Two-pass distance transform (straight step 1, diagonal step 1.4).
    const d = new Float32Array(w * h)
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (labels[(y + y0 - 1) * W + x + x0 - 1] !== id) continue
        const i = y * w + x
        d[i] = Math.min(d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.4, d[i - w + 1] + 1.4)
      }
    }
    let best = 0
    for (let y = h - 2; y > 0; y--) {
      for (let x = w - 2; x > 0; x--) {
        const i = y * w + x
        if (!d[i]) continue
        d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.4, d[i + w - 1] + 1.4)
        if (d[i] > d[best]) best = i
      }
    }
    return { x: (best % w) + x0 - 1, y: Math.floor(best / w) + y0 - 1, r: d[best] }
  })
}
