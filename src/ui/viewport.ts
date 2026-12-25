import type Konva from 'konva'
import { SQUARE_PAGE, type PageBox } from '../engine/regions'

/** The live Konva stage, so UI outside the board can ask what part of the page is visible. */
export const viewport: { stage: Konva.Stage | null; page: PageBox } = { stage: null, page: SQUARE_PAGE }

/** Centre of the visible part of the page, and the stage scale. */
export function visiblePageCenter() {
  const { stage: st, page } = viewport
  if (!st) return { x: page.w / 2, y: page.h / 2, scale: 0.5 }
  const s = st.scaleX()
  const clamp = (v: number, max: number) => Math.min(max - 100, Math.max(100, v))
  return {
    x: clamp((st.width() / 2 - st.x()) / s, page.w),
    y: clamp((st.height() / 2 - st.y()) / s, page.h),
    scale: s,
  }
}
