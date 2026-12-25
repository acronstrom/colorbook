/** SVG path helpers for the drawing guides (1000 × 1000 box). */
export const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`
export const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`
export const dot = (cx: number, cy: number) => circle(cx, cy, 16)

/** A stroke and its mirror image around the middle (absolute M, L, Q and C commands only). */
export const both = (d: string) => [d, d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${1000 - +x} ${y}`)]

/** Five-pointed star. */
export const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2
    const q = i % 2 ? r * 0.45 : r
    return `${i ? 'L' : 'M'}${Math.round(cx + Math.cos(a) * q)} ${Math.round(cy + Math.sin(a) * q)}`
  }).join(' ') + ' Z'

/** A small circle, drawn from the top and counter-clockwise like an O. */
export const ring = (cx: number, cy: number, r: number) => {
  const k = r * 0.5523
  return (
    `M${cx} ${cy - r} C${cx - k} ${cy - r} ${cx - r} ${cy - k} ${cx - r} ${cy}` +
    ` C${cx - r} ${cy + k} ${cx - k} ${cy + r} ${cx} ${cy + r}` +
    ` C${cx + k} ${cy + r} ${cx + r} ${cy + k} ${cx + r} ${cy}` +
    ` C${cx + r} ${cy - k} ${cx + k} ${cy - r} ${cx} ${cy - r}`
  )
}
