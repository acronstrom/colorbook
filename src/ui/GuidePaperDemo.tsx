import type Konva from 'konva'
import { useLayoutEffect, useRef } from 'react'
import { Group, Path } from 'react-konva'
import type { PaintEngine } from '../engine/PaintEngine'
import { guideBox, guideOnPage, type Guide } from '../guides'
import { PENCIL, PENCIL_ANGLE, partialDash, playStrokes, prefersReducedMotion } from './strokeDemo'

/** Leave the finished strokes for a moment before only the faint guide lines remain. */
const HOLD_MS = 700

/**
 * A pencil showing the guide step on the paper itself, where the child is going to draw.
 * Drawn on top of everything and never saved. It gives way as soon as the child starts
 * drawing. Remount (new key) to replay.
 */
export function GuidePaperDemo({ engine, guide, stepIndex }: { engine: PaintEngine; guide: Guide; stepIndex: number }) {
  const step = guide.steps[stepIndex]
  const rootRef = useRef<Konva.Group>(null)
  const penRef = useRef<Konva.Group>(null)

  useLayoutEffect(() => {
    const root = rootRef.current!
    const pen = penRef.current!
    if (prefersReducedMotion()) return
    let hold = 0
    const redraw = () => root.getLayer()?.batchDraw()
    const lines = root.find<Konva.Path>('.stroke')
    for (const line of lines) line.visible(false)
    root.visible(true)
    const stop = playStrokes(
      lines.map((line) => {
        const length = line.getLength()
        return {
          length,
          pointAt: (l) => line.getPointAtLength(l),
          show: (drawn) => {
            line.dash(partialDash(drawn, length, line.hasName('help')))
            line.visible(true)
          },
        }
      }),
      (p) => {
        pen.visible(p !== null)
        if (p) pen.position(p)
      },
      redraw,
      () => {
        hold = window.setTimeout(hide, HOLD_MS)
      },
    )
    const hide = () => {
      stop()
      clearTimeout(hold)
      root.visible(false)
      redraw()
    }
    redraw()
    const unsubscribe = engine.subscribe((kind) => {
      if (kind === 'stroke' && engine.activeStroke) hide()
    })
    return () => {
      unsubscribe()
      hide()
    }
  }, [engine])

  return (
    <Group ref={rootRef} visible={false} {...guideOnPage(engine.page, guideBox(guide))}>
      {(step.help ?? []).map((d, i) => (
        <Path key={`h${i}`} name="stroke help" data={d} stroke="#ff7043" strokeWidth={6} />
      ))}
      {step.paths.map((d, i) => (
        <Path key={i} name="stroke" data={d} stroke="#ff7043" strokeWidth={11} lineCap="round" lineJoin="round" />
      ))}
      <Group ref={penRef} visible={false}>
        <Group rotation={PENCIL_ANGLE} scaleX={0.6} scaleY={0.6}>
          {PENCIL.map((p) => (
            <Path key={p.d} data={p.d} fill={p.fill} stroke="#4a3b2f" strokeWidth={8} lineJoin="round" />
          ))}
        </Group>
      </Group>
    </Group>
  )
}
