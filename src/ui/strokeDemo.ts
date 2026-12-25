/**
 * The "watch the pencil" animation of a guide step: one stroke after the other, with
 * the pencil lifted in between. Shared by the paper (Konva) and the panel (SVG).
 */

/** Drawing speed (guide units per ms), with limits so dots and long lines both read well. */
const SPEED = 0.7
const MIN_MS = 300
const MAX_MS = 2200
/** The pen is lifted and moved to the next stroke. */
const PAUSE_MS = 260

/** Dash pattern of construction shapes. */
export const HELP_DASH = [24, 20]

type Point = { x: number; y: number }

export interface DemoStroke {
  length: number
  pointAt: (length: number) => Point | null
  /** Show the first `drawn` units of the stroke. */
  show: (drawn: number) => void
}

/** The pencil, tip at (0, 0), in guide units (rotate by PENCIL_ANGLE degrees). */
export const PENCIL_ANGLE = 35
export const PENCIL: { d: string; fill: string }[] = [
  { d: 'M0 0 L-26 -58 L26 -58 Z', fill: '#ffe0b2' },
  { d: 'M0 0 L-10 -22 L10 -22 Z', fill: '#4a3b2f' },
  { d: 'M-26 -58 L26 -58 L26 -190 L-26 -190 Z', fill: '#ffca28' },
  { d: 'M-26 -190 L26 -190 L26 -214 Q26 -228 12 -228 L-12 -228 Q-26 -228 -26 -214 Z', fill: '#f48fb1' },
]

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Dash array showing the first `drawn` units of a line (itself dashed for construction shapes). */
export function partialDash(drawn: number, total: number, dashed: boolean): number[] {
  if (!dashed) return [drawn, total + 1]
  const [dash, gap] = HELP_DASH
  const out: number[] = []
  for (let at = 0; at < drawn; at += dash + gap) out.push(Math.min(dash, drawn - at), gap)
  out.push(0, total + 1)
  return out
}

/** Play the strokes in order. `movePen(null)` hides the pencil. Returns a stop function. */
export function playStrokes(
  strokes: DemoStroke[],
  movePen: (p: Point | null) => void,
  onFrame: () => void = () => {},
  onEnd: () => void = () => {},
) {
  let i = 0
  let raf = 0
  /** When the current stroke starts (after the pause before it). */
  let start = 0
  if (strokes.length === 0) {
    movePen(null)
    return () => {}
  }
  movePen(strokes[0].pointAt(0))
  const frame = (now: number) => {
    start ||= now + PAUSE_MS
    if (now >= start) {
      const s = strokes[i]
      const f = Math.min(1, (now - start) / Math.min(MAX_MS, Math.max(MIN_MS, s.length / SPEED)))
      const drawn = s.length * f * f * (3 - 2 * f)
      s.show(drawn)
      movePen(s.pointAt(drawn))
      if (f === 1) {
        i++
        start = now + PAUSE_MS
        // Lifted pen: wait where the next stroke starts.
        movePen(strokes[i]?.pointAt(0) ?? null)
      }
      onFrame()
    }
    if (i < strokes.length) raf = requestAnimationFrame(frame)
    else onEnd()
  }
  raf = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(raf)
}
