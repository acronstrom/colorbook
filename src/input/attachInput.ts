import type Konva from 'konva'
import type { PaintEngine } from '../engine/PaintEngine'
import { tapNumber } from '../numberGame'
import { isNumberPage } from '../numberPages'
import { isFreePage } from '../pages'
import { BRUSH_SIZES, useBoard } from '../store'

/** How near (screen px) a tap has to be to a small numbered area. */
const NUMBER_REACH = 24

const MIN_SCALE = 0.1
const MAX_SCALE = 4

type Pt = { x: number; y: number }

export interface InputCallbacks {
  /** Pencil/mouse hovering over the page (null = hide preview). */
  onHover: (p: Pt | null) => void
}

/**
 * Input rules:
 *  - Apple Pencil (and mouse) always draws.
 *  - Once a Pencil has been seen, fingers never draw: one finger pans, two pinch-zoom.
 *    Before that (phone / no pencil) a single finger draws, two fingers pinch.
 *  - While the Pencil is down every touch is ignored (palm rejection).
 *  - Sticker tool: one pointer is left to Konva (drag / transform handles);
 *    two fingers still pinch-zoom the page.
 *  - Paint by numbers: a tap fills an area. Fingers count when lifted, so a pinch never fills.
 */
export function attachInput(el: HTMLElement, stage: Konva.Stage, engine: PaintEngine, cb: InputCallbacks) {
  let penSeen = false
  let drawingId: number | null = null
  let drawingIsTouch = false
  /** Board position cached for the stroke: no layout reads per pointer move. */
  let strokeRect: DOMRect | null = null
  const touches = new Map<number, Pt>()
  let pinch: { d0: number; s0: number; anchor: Pt } | null = null
  let panLast: Pt | null = null

  const clamp = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s))
  const local = (e: { clientX: number; clientY: number }, r: DOMRect): Pt => ({
    x: e.clientX - r.left,
    y: e.clientY - r.top,
  })
  const toPage = (p: Pt): Pt => {
    const s = stage.scaleX()
    return { x: (p.x - stage.x()) / s, y: (p.y - stage.y()) / s }
  }
  const pressureOf = (e: PointerEvent) =>
    e.pointerType === 'pen' ? (e.pressure > 0 ? e.pressure : 0.5) : 0.5

  const setView = (scale: number, x: number, y: number) => {
    stage.scale({ x: scale, y: scale })
    stage.position({ x, y })
    stage.batchDraw()
  }

  const twoTouches = () => {
    const [a, b] = [...touches.values()]
    return { c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  const startPinch = () => {
    const { c, d } = twoTouches()
    pinch = { d0: Math.max(d, 1), s0: stage.scaleX(), anchor: toPage(c) }
    panLast = null
  }
  const updatePinch = () => {
    if (!pinch) return
    const { c, d } = twoTouches()
    const s = clamp((pinch.s0 * d) / pinch.d0)
    setView(s, c.x - pinch.anchor.x * s, c.y - pinch.anchor.y * s)
  }

  const stopStickerDrags = () => {
    for (const node of stage.find('.sticker')) if (node.isDragging()) node.stopDrag()
  }

  /** Paint by numbers: a finger that may still turn into a pinch. */
  let numberTouch: { id: number; at: Pt } | null = null
  const numberMode = () => isNumberPage(useBoard.getState().pageId)
  const tapNumberAt = (pt: Pt) => {
    const p = toPage(pt)
    tapNumber(engine, p.x, p.y, NUMBER_REACH / stage.scaleX())
  }

  const onDown = (e: PointerEvent) => {
    const stickerMode = !numberMode() && useBoard.getState().tool === 'sticker'
    // Not in sticker mode: Konva drags with mouse/touch events, and preventDefault
    // here would suppress the mouse ones. (touch-action: none still blocks scrolling.)
    if (!stickerMode) e.preventDefault()
    const r = el.getBoundingClientRect()
    const pt = local(e, r)

    if (e.pointerType === 'touch') {
      // Palm rejection: ignore all touches while the pencil (or mouse) is drawing.
      if (drawingId !== null && !drawingIsTouch) return
      touches.set(e.pointerId, pt)
      if (touches.size >= 2) {
        numberTouch = null
        if (drawingIsTouch && drawingId !== null) {
          engine.cancelStroke()
          drawingId = null
        }
        stopStickerDrags()
        startPinch()
        return
      }
      if (stickerMode) return
      if (penSeen) {
        panLast = pt
        return
      }
      if (numberMode()) {
        numberTouch = { id: e.pointerId, at: pt }
        return
      }
    } else {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (e.pointerType === 'pen') {
        penSeen = true
        // Pencil wins over any gesture in progress (e.g. a resting palm).
        touches.clear()
        pinch = null
        panLast = null
        if (drawingIsTouch && drawingId !== null) {
          engine.cancelStroke()
          drawingId = null
        }
      }
    }

    if (drawingId !== null || stickerMode) return
    if (numberMode()) {
      numberTouch = null
      tapNumberAt(pt)
      return
    }
    const st = useBoard.getState()
    const p = toPage(pt)
    if (st.tool === 'sticker') return
    if (st.tool === 'fill') {
      engine.fill(p.x, p.y, st.color)
      return
    }
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      /* pointer already gone (e.g. synthetic events) — drawing still works without capture */
    }
    drawingId = e.pointerId
    strokeRect = r
    drawingIsTouch = e.pointerType === 'touch'
    cb.onHover(null)
    engine.beginStroke(
      p.x,
      p.y,
      pressureOf(e),
      {
        tool: st.tool,
        color: st.color,
        size: BRUSH_SIZES[st.sizeIndex],
        insideLines: isFreePage(st.pageId) ? st.colorInside : st.insideLines,
        pointerType: e.pointerType,
        magic: st.magicBrush,
        mirror: st.mirror,
      },
      e.timeStamp,
    )
  }

  const onMove = (e: PointerEvent) => {
    const r = e.pointerId === drawingId && strokeRect ? strokeRect : el.getBoundingClientRect()

    if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
      const pt = local(e, r)
      touches.set(e.pointerId, pt)
      if (pinch && touches.size >= 2) {
        updatePinch()
        return
      }
      if (panLast && touches.size === 1) {
        setView(stage.scaleX(), stage.x() + pt.x - panLast.x, stage.y() + pt.y - panLast.y)
        panLast = pt
        return
      }
    }

    if (e.pointerId === drawingId) {
      // Apple Pencil reports up to 240 Hz; coalesced events give us every sample.
      const coalesced = e.getCoalescedEvents?.() ?? []
      const events = coalesced.length > 0 ? coalesced : [e]
      const toSample = (ev: PointerEvent) => {
        const p = toPage(local(ev, r))
        return [p.x, p.y, pressureOf(ev)]
      }
      engine.addPoints(
        events.map(toSample),
        events.map((ev) => ev.timeStamp),
        (e.getPredictedEvents?.() ?? []).map(toSample),
      )
      return
    }

    // Pencil hover (iPad Pro M2+) or mouse: show a brush preview.
    if (e.pointerType !== 'touch' && drawingId === null) cb.onHover(toPage(local(e, r)))
  }

  const onUp = (e: PointerEvent) => {
    if (numberTouch?.id === e.pointerId) {
      if (e.type === 'pointerup') tapNumberAt(numberTouch.at)
      numberTouch = null
    }
    if (e.pointerType === 'touch' && touches.delete(e.pointerId)) {
      if (touches.size < 2) pinch = null
      const stickerMode = !numberMode() && useBoard.getState().tool === 'sticker'
      panLast = touches.size === 1 && !stickerMode ? [...touches.values()][0] : null
    }
    if (e.pointerId === drawingId) {
      engine.endStroke()
      drawingId = null
      drawingIsTouch = false
    }
  }

  const onLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') cb.onHover(null)
  }

  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    const s = stage.scaleX()
    if (e.ctrlKey) {
      // Trackpad pinch / ctrl+scroll: zoom around the cursor.
      const pt = local(e, el.getBoundingClientRect())
      const anchor = toPage(pt)
      const ns = clamp(s * Math.exp(-e.deltaY * 0.01))
      setView(ns, pt.x - anchor.x * ns, pt.y - anchor.y * ns)
    } else {
      setView(s, stage.x() - e.deltaX, stage.y() - e.deltaY)
    }
  }

  // Stop iOS from scrolling, zooming, showing the magnifier or selecting text.
  const prevent = (e: Event) => e.preventDefault()

  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onUp)
  el.addEventListener('pointerleave', onLeave)
  el.addEventListener('wheel', onWheel, { passive: false })
  el.addEventListener('touchstart', prevent, { passive: false })
  el.addEventListener('touchmove', prevent, { passive: false })
  el.addEventListener('gesturestart', prevent)
  el.addEventListener('contextmenu', prevent)

  return () => {
    el.removeEventListener('pointerdown', onDown)
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerup', onUp)
    el.removeEventListener('pointercancel', onUp)
    el.removeEventListener('pointerleave', onLeave)
    el.removeEventListener('wheel', onWheel)
    el.removeEventListener('touchstart', prevent)
    el.removeEventListener('touchmove', prevent)
    el.removeEventListener('gesturestart', prevent)
    el.removeEventListener('contextmenu', prevent)
  }
}
