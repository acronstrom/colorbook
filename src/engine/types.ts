export type Tool = 'pen' | 'crayon' | 'fill' | 'eraser'

export interface StrokeStyle {
  tool: Exclude<Tool, 'fill'>
  color: string
  /** Brush diameter in page pixels. */
  size: number
  /** Clip the stroke to the region where it started. */
  insideLines: boolean
  /** 'pen' | 'mouse' | 'touch' — decides whether real pressure is used. */
  pointerType: string
}
