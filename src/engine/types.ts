export type Tool = 'pen' | 'crayon' | 'magic' | 'blend' | 'fill' | 'eraser' | 'sticker'

/** The fun brushes behind the "magic" tool. */
export type MagicBrush = 'rainbow' | 'glitter' | 'dots' | 'stars'

export interface StrokeStyle {
  tool: Exclude<Tool, 'fill' | 'sticker'>
  color: string
  /** Brush diameter in page pixels. */
  size: number
  /** Clip the stroke to the region where it started. In free drawings: colour, not outline. */
  insideLines: boolean
  /** 'pen' | 'mouse' | 'touch' — decides whether real pressure is used. */
  pointerType: string
  /** Which fun brush, when tool is 'magic'. */
  magic: MagicBrush
  /** Also draw the stroke mirrored around the page's vertical centre line. */
  mirror: boolean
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
