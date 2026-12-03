export type Tool = 'pen' | 'crayon' | 'fill' | 'eraser' | 'sticker'

export interface StrokeStyle {
  tool: Exclude<Tool, 'fill' | 'sticker'>
  color: string
  /** Brush diameter in page pixels. */
  size: number
  /** Clip the stroke to the region where it started. */
  insideLines: boolean
  /** 'pen' | 'mouse' | 'touch' — decides whether real pressure is used. */
  pointerType: string
}

/** A sticker placed on the page (page coordinates, centred on x/y). */
export interface Sticker {
  id: string
  emoji: string
  x: number
  y: number
  /** Degrees. */
  rotation: number
  scale: number
}
