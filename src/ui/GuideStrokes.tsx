import { useLayoutEffect, useRef } from 'react'
import { HELP_DASH, PENCIL, PENCIL_ANGLE, partialDash, playStrokes, prefersReducedMotion } from './strokeDemo'

/**
 * The strokes of one guide step in the panel's picture. With `animate` a pencil draws
 * them one after the other. Remount (new key) to replay.
 */
export function GuideStrokes({
  paths,
  help,
  color,
  animate,
}: {
  paths: string[]
  help: string[]
  color: string
  animate: boolean
}) {
  const rootRef = useRef<SVGGElement>(null)
  const penRef = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    if (!animate || prefersReducedMotion()) return
    const pen = penRef.current!
    const lines = [...rootRef.current!.querySelectorAll<SVGPathElement>('path[data-stroke]')]
    const reset = () => {
      pen.style.visibility = 'hidden'
      for (const el of lines) {
        el.style.visibility = ''
        if (el.dataset.stroke === 'help') el.setAttribute('stroke-dasharray', HELP_DASH.join(' '))
        else el.removeAttribute('stroke-dasharray')
      }
    }
    const stop = playStrokes(
      lines.map((el) => {
        const length = el.getTotalLength()
        el.style.visibility = 'hidden'
        return {
          length,
          pointAt: (l) => el.getPointAtLength(l),
          show: (drawn) => {
            el.style.visibility = 'visible'
            el.setAttribute('stroke-dasharray', partialDash(drawn, length, el.dataset.stroke === 'help').join(' '))
          },
        }
      }),
      (p) => {
        pen.style.visibility = p ? 'visible' : 'hidden'
        if (p) pen.setAttribute('transform', `translate(${p.x} ${p.y})`)
      },
      undefined,
      reset,
    )
    return () => {
      stop()
      reset()
    }
  }, [animate])

  return (
    <g ref={rootRef}>
      {help.map((d, i) => (
        <path
          key={`h${i}`}
          data-stroke="help"
          d={d}
          stroke={color}
          strokeWidth={10}
          strokeDasharray={HELP_DASH.join(' ')}
          opacity={0.8}
        />
      ))}
      {paths.map((d, i) => (
        <path key={i} data-stroke="line" d={d} stroke={color} strokeWidth={20} />
      ))}
      <g ref={penRef} style={{ visibility: 'hidden' }}>
        <g transform={`rotate(${PENCIL_ANGLE})`} stroke="#4a3b2f" strokeWidth={9}>
          {PENCIL.map((p) => (
            <path key={p.d} d={p.d} fill={p.fill} />
          ))}
        </g>
      </g>
    </g>
  )
}
