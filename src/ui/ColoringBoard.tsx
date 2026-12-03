import Konva from 'konva'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Circle, Image as KImage, Layer, Rect, Shape, Stage } from 'react-konva'
import type { PaintEngine } from '../engine/PaintEngine'
import { PAGE_SIZE } from '../engine/regions'
import { attachInput } from '../input/attachInput'
import { BRUSH_SIZES, useBoard } from '../store'
import { StickerLayer } from './StickerLayer'
import { viewport } from './viewport'

// Cap at 2: a 3× iPad canvas costs a lot of fill-rate for no visible gain.
Konva.pixelRatio = Math.min(window.devicePixelRatio || 1, 2)

/**
 * Layer stack (bottom → top): paper, committed paint, live stroke, line art, hover preview.
 * The live layer = frozen chunks (bitmap) + vector tail, then the region mask and
 * crayon grain applied with destination-in. All layers have listening={false}:
 * input is handled natively in attachInput.
 */
export function ColoringBoard({ engine }: { engine: PaintEngine }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const paintLayer = useRef<Konva.Layer>(null)
  const liveLayer = useRef<Konva.Layer>(null)
  const uiLayer = useRef<Konva.Layer>(null)
  const hoverRef = useRef<Konva.Circle>(null)
  const maskRef = useRef<Konva.Image>(null)
  const grainRef = useRef<Konva.Rect>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })

  const pageId = useBoard((s) => s.pageId)
  const viewResetTick = useBoard((s) => s.viewResetTick)
  const setHistory = useBoard((s) => s.setHistory)
  const hasStage = box.w > 0 && box.h > 0

  useLayoutEffect(() => {
    const el = wrapRef.current!
    const ro = new ResizeObserver(([entry]) =>
      setBox({ w: entry.contentRect.width, h: entry.contentRect.height }),
    )
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Engine → Konva redraws. Stroke updates already arrive once per animation frame,
  // so draw synchronously: batchDraw() could push the pixels to the *next* frame.
  useEffect(() => {
    // The page may have loaded (and reset its history) before we subscribed.
    setHistory(engine.canUndo, engine.canRedo)
    return engine.subscribe((kind) => {
      switch (kind) {
        case 'paint':
          paintLayer.current?.draw()
          break
        case 'live':
          liveLayer.current?.draw()
          break
        case 'stroke': {
          const s = engine.activeStroke
          const m = maskRef.current
          if (m) {
            if (s?.mask) m.setAttrs({ image: s.mask.canvas, x: s.mask.x, y: s.mask.y, visible: true })
            else m.visible(false)
          }
          grainRef.current?.visible(s?.tool === 'crayon')
          liveLayer.current?.draw()
          break
        }
        case 'page':
          stageRef.current?.batchDraw()
          break
        case 'history':
          setHistory(engine.canUndo, engine.canRedo)
      }
    })
  }, [engine, setHistory])

  // Fit the page to the screen on page change or "reset view".
  const fitted = useRef<{ w: number; h: number; scale: number } | null>(null)
  useEffect(() => {
    fitted.current = null
  }, [pageId, viewResetTick])
  useEffect(() => {
    const st = stageRef.current
    if (!st || !hasStage) return
    const fit = () => Math.min(box.w / PAGE_SIZE, box.h / PAGE_SIZE) * 0.94
    const prev = fitted.current
    if (prev && st.scaleX() !== prev.scale) {
      // The child has zoomed/panned: on a resize (e.g. the tool bar hiding) keep
      // their view and just keep the same page point in the middle.
      st.position({ x: st.x() + (box.w - prev.w) / 2, y: st.y() + (box.h - prev.h) / 2 })
      fitted.current = { w: box.w, h: box.h, scale: prev.scale }
    } else {
      const s = fit()
      st.scale({ x: s, y: s })
      st.position({ x: (box.w - PAGE_SIZE * s) / 2, y: (box.h - PAGE_SIZE * s) / 2 })
      fitted.current = { w: box.w, h: box.h, scale: s }
    }
    st.batchDraw()
  }, [box.w, box.h, hasStage, pageId, viewResetTick])

  useEffect(() => {
    viewport.stage = stageRef.current
    return () => {
      viewport.stage = null
    }
  }, [hasStage])

  useEffect(() => {
    const st = stageRef.current
    if (!st || !hasStage) return
    return attachInput(st.container(), st, engine, {
      onHover: (p) => {
        const c = hoverRef.current
        if (!c) return
        const { tool, sizeIndex, color } = useBoard.getState()
        if (!p || tool === 'fill' || tool === 'sticker') {
          c.visible(false)
        } else {
          const r = (BRUSH_SIZES[sizeIndex] / 2) * (tool === 'eraser' ? 1.4 : 1)
          c.setAttrs({
            x: p.x,
            y: p.y,
            radius: r,
            visible: true,
            fill: tool === 'eraser' ? 'rgba(255,255,255,0.6)' : color,
            opacity: tool === 'eraser' ? 1 : 0.55,
          })
        }
        uiLayer.current?.batchDraw()
      },
    })
  }, [engine, hasStage])

  return (
    <div ref={wrapRef} className="board">
      {hasStage && (
        <Stage
          ref={stageRef}
          width={box.w}
          height={box.h}
          onPointerDown={(e) => {
            // Tapping empty page with the sticker tool deselects.
            const { tool, selectSticker } = useBoard.getState()
            if (tool === 'sticker' && e.target === e.target.getStage()) selectSticker(null)
          }}
        >
          <Layer listening={false}>
            <Rect
              width={PAGE_SIZE}
              height={PAGE_SIZE}
              fill="#fff"
              cornerRadius={16}
              shadowColor="#7a5c3e"
              shadowOpacity={0.18}
              shadowBlur={40}
              shadowOffsetY={10}
            />
          </Layer>
          <Layer ref={paintLayer} listening={false}>
            <KImage image={engine.paint} width={PAGE_SIZE} height={PAGE_SIZE} />
          </Layer>
          <Layer ref={liveLayer} listening={false}>
            <KImage image={engine.live} width={PAGE_SIZE} height={PAGE_SIZE} />
            <Shape
              perfectDrawEnabled={false}
              sceneFunc={(ctx) => {
                const path = engine.tail
                const s = engine.activeStroke
                if (!path || !s) return
                const c = ctx._context
                // Eraser preview: paint the tail in paper colour.
                c.fillStyle = s.tool === 'eraser' ? '#fff' : s.color
                c.fill(path)
              }}
            />
            <KImage ref={maskRef} image={undefined} visible={false} globalCompositeOperation="destination-in" />
            <Rect
              ref={grainRef}
              visible={false}
              width={PAGE_SIZE}
              height={PAGE_SIZE}
              fillPatternImage={engine.grain as unknown as HTMLImageElement}
              fillPatternRepeat="repeat"
              globalCompositeOperation="destination-in"
            />
          </Layer>
          <Layer listening={false}>
            <KImage image={engine.lineArt} width={PAGE_SIZE} height={PAGE_SIZE} />
          </Layer>
          <StickerLayer engine={engine} />
          <Layer ref={uiLayer} listening={false}>
            <Circle
              ref={hoverRef}
              visible={false}
              radius={10}
              stroke="#444"
              strokeWidth={1.5}
              strokeScaleEnabled={false}
            />
          </Layer>
        </Stage>
      )}
    </div>
  )
}
