import type Konva from 'konva'
import { PAGE_SIZE } from '../engine/regions'

/** The live Konva stage, so UI outside the board can ask what part of the page is visible. */
export const viewport: { stage: Konva.Stage | null } = { stage: null }

/** Centre of the visible part of the page, and the stage scale. */
export function visiblePageCenter() {
  const st = viewport.stage
  if (!st) return { x: PAGE_SIZE / 2, y: PAGE_SIZE / 2, scale: 0.5 }
  const s = st.scaleX()
  const clamp = (v: number) => Math.min(PAGE_SIZE - 100, Math.max(100, v))
  return {
    x: clamp((st.width() / 2 - st.x()) / s),
    y: clamp((st.height() / 2 - st.y()) / s),
    scale: s,
  }
}
