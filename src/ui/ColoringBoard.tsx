import Konva from 'konva'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Circle, Group, Image as KImage, Layer, Line, Path, Rect, Shape, Stage } from 'react-konva'
import { blendDiameter } from '../engine/blend'
import type { PaintEngine } from '../engine/PaintEngine'
import { guideBox, guideById, guideOnPage } from '../guides'
import { attachInput } from '../input/attachInput'
import { isNumberPage } from '../numberPages'
import { BRUSH_SIZES, useBoard } from '../store'
import { GuidePanel } from './GuidePanel'
import { GuidePaperDemo } from './GuidePaperDemo'
import { NumberLabels } from './NumberLabels'
import { StickerLayer } from './StickerLayer'
import { viewport } from './viewport'

/** Height of the guide panel strip in portrait (keep in sync with index.css). */
const GUIDE_STRIP_H = 190
/** Width the guide panel takes on the left in landscape (keep in sync with index.css). */
const GUIDE_SIDE_W = 268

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

  // The loaded page's size: it changes together with the engine's bitmaps, not with pageId.
  const page = useSyncExternalStore(
    useCallback((cb) => engine.subscribe((kind) => kind === 'page' && cb()), [engine]),
    () => engine.page,
  )
  const pageId = useBoard((s) => s.pageId)
  const viewResetTick = useBoard((s) => s.viewResetTick)
  const setHistory = useBoard((s) => s.setHistory)
  const activeGuide = useBoard((s) => s.guide)
  const guideGhost = useBoard((s) => s.guideGhost)
  const guideReplay = useBoard((s) => s.guideReplay)
  const mirror = useBoard((s) => s.mirror && !isNumberPage(s.pageId))
  const ghost = activeGuide && guideGhost ? guideById(activeGuide.id) : null
  // Portrait: the guide panel is a strip along the top; keep the page below it.
  const guideSmall = useBoard((s) => s.guideSmall)
  const guideOpen = !!activeGuide && !guideSmall
  const topInset = guideOpen && box.h > box.w ? GUIDE_STRIP_H : 0
  // Landscape: the panel is on the left; centre the page in the space beside it.
  const leftInset = guideOpen && box.w >= box.h ? GUIDE_SIDE_W : 0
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
  }, [pageId, page, viewResetTick, topInset])
  useEffect(() => {
    const st = stageRef.current
    if (!st || !hasStage) return
    const fit = () => Math.min((box.w - leftInset) / page.w, (box.h - topInset) / page.h) * 0.94
    const prev = fitted.current
    if (prev && st.scaleX() !== prev.scale) {
      // The child has zoomed/panned: on a resize (e.g. the tool bar hiding) keep
      // their view and just keep the same page point in the middle.
      st.position({ x: st.x() + (box.w - prev.w) / 2, y: st.y() + (box.h - prev.h) / 2 })
      fitted.current = { w: box.w, h: box.h, scale: prev.scale }
    } else {
      const s = fit()
      st.scale({ x: s, y: s })
      st.position({ x: leftInset + (box.w - leftInset - page.w * s) / 2, y: topInset + (box.h - topInset - page.h * s) / 2 })
      fitted.current = { w: box.w, h: box.h, scale: s }
    }
    st.batchDraw()
  }, [box.w, box.h, hasStage, pageId, page, viewResetTick, topInset, leftInset])

  useEffect(() => {
    viewport.stage = stageRef.current
    viewport.page = page
    return () => {
      viewport.stage = null
    }
  }, [hasStage, page])

  useEffect(() => {
    const st = stageRef.current
    if (!st || !hasStage) return
    return attachInput(st.container(), st, engine, {
      onHover: (p) => {
        const c = hoverRef.current
        if (!c) return
        const { tool, sizeIndex, color, pageId } = useBoard.getState()
        if (!p || isNumberPage(pageId) || tool === 'fill' || tool === 'sticker') {
          c.visible(false)
        } else {
          const size = BRUSH_SIZES[sizeIndex]
          const r = (tool === 'blend' ? blendDiameter(size) : tool === 'eraser' ? size * 1.4 : size) / 2
          const colorless = tool === 'eraser' || tool === 'blend'
          c.setAttrs({
            x: p.x,
            y: p.y,
            radius: r,
            visible: true,
            fill: tool === 'blend' ? 'rgba(255,255,255,0.25)' : tool === 'eraser' ? 'rgba(255,255,255,0.6)' : color,
            opacity: colorless ? 1 : 0.55,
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
              width={page.w}
              height={page.h}
              fill="#fff"
              cornerRadius={16}
              shadowColor="#7a5c3e"
              shadowOpacity={0.18}
              shadowBlur={40}
              shadowOffsetY={10}
            />
            {/* Mirror drawing: show where the mirror is (never saved). */}
            {mirror && (
              <Line
                points={[page.w / 2, 0, page.w / 2, page.h]}
                stroke="#4dd0e1"
                strokeWidth={4}
                dash={[24, 18]}
                opacity={0.7}
              />
            )}
            {/* Guide lines to draw over: on the paper, under the paint (never saved). */}
            {ghost && activeGuide && (
              <Group {...guideOnPage(page, guideBox(ghost))}>
                {ghost.steps.slice(0, activeGuide.step + 1).map((st, i) =>
                  (st.help ?? []).map((d, j) => (
                    <Path
                      key={`h${i}-${j}`}
                      data={d}
                      stroke={i === activeGuide.step ? '#ff8a65' : '#90a4ae'}
                      opacity={0.4}
                      strokeWidth={5}
                      dash={[14, 14]}
                    />
                  )),
                )}
                {ghost.steps.slice(0, activeGuide.step + 1).map((st, i) =>
                  st.paths.map((d, j) => (
                    <Path
                      key={`${i}-${j}`}
                      data={d}
                      stroke={i === activeGuide.step ? '#ff8a65' : '#9e9e9e'}
                      opacity={i === activeGuide.step ? 0.55 : 0.3}
                      strokeWidth={i === activeGuide.step ? 9 : 7}
                      lineCap="round"
                      lineJoin="round"
                      dash={i === activeGuide.step ? [18, 16] : undefined}
                    />
                  )),
                )}
              </Group>
            )}
          </Layer>
          <Layer ref={paintLayer} listening={false}>
            <KImage image={engine.paint} width={page.w} height={page.h} />
          </Layer>
          <Layer ref={liveLayer} listening={false}>
            <KImage image={engine.live} width={page.w} height={page.h} />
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
              width={page.w}
              height={page.h}
              fillPatternImage={engine.grain as unknown as HTMLImageElement}
              fillPatternRepeat="repeat"
              globalCompositeOperation="destination-in"
            />
          </Layer>
          <Layer listening={false}>
            <KImage image={engine.lineArt} width={page.w} height={page.h} />
          </Layer>
          <Layer listening={false}>
            <NumberLabels />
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
            {/* The pencil showing how to draw this step. */}
            {ghost && activeGuide && (
              <GuidePaperDemo
                key={`${pageId}-${ghost.id}-${activeGuide.step}-${guideReplay}`}
                engine={engine}
                guide={ghost}
                stepIndex={activeGuide.step}
              />
            )}
          </Layer>
        </Stage>
      )}
      <GuidePanel />
    </div>
  )
}
