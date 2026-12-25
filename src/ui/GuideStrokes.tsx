import { useLayoutEffect, useRef } from 'react'

/** Drawing speed (guide units per ms), with limits so dots and long lines both read well. */
const SPEED = 0.7
const MIN_MS = 300
const MAX_MS = 2200
/** The pen is lifted and moved to the next stroke. */
const PAUSE_MS = 260

/** Dash pattern of construction shapes. */
const DASH = 24
const GAP = 20

/** A dash array showing the first `drawn` units of a line, itself dashed for construction shapes. */
function dashes(drawn: number, total: number, dashed: boolean) {
  if (!dashed) return `${drawn} ${total + 1}`
  const out: number[] = []
  let at = 0
  while (at < drawn) {
    out.push(Math.min(DASH, drawn - at), GAP)
    at += DASH + GAP
  }
  out.push(0, total + 1)
  return out.join(' ')
}

/**
 * The strokes of one guide step, drawn one after the other by a pencil, so the child
 * sees where each line starts and which way it goes. Remount (new key) to replay.
 */
export function GuideStrokes({ paths, help, color }: { paths: string[]; help: string[]; color: string }) {
  const rootRef = useRef<SVGGElement>(null)
  const penRef = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    const pen = penRef.current!
    const lines = [...rootRef.current!.querySelectorAll<SVGPathElement>('path[data-stroke]')]
    // "Reduce motion": just show the finished step.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let start = PAUSE_MS
    const strokes = lines.map((el) => {
      const length = el.getTotalLength()
      const ms = Math.min(MAX_MS, Math.max(MIN_MS, length / SPEED))
      const s = { el, length, ms, start, dashed: el.dataset.stroke === 'help', done: false }
      start += ms + PAUSE_MS
      el.style.visibility = 'hidden'
      return s
    })
    const movePen = (p: { x: number; y: number }) => pen.setAttribute('transform', `translate(${p.x} ${p.y})`)
    if (strokes.length) {
      movePen(strokes[0].el.getPointAtLength(0))
      pen.style.visibility = 'visible'
    }

    let raf = 0
    let t0 = 0
    const frame = (now: number) => {
      t0 ||= now
      const t = now - t0
      strokes.forEach((s, i) => {
        if (s.done || t < s.start) return
        const f = Math.min(1, (t - s.start) / s.ms)
        const drawn = s.length * f * f * (3 - 2 * f)
        s.el.style.visibility = 'visible'
        s.el.setAttribute('stroke-dasharray', dashes(drawn, s.length, s.dashed))
        movePen(s.el.getPointAtLength(drawn))
        if (f < 1) return
        s.done = true
        if (s.dashed) s.el.setAttribute('stroke-dasharray', `${DASH} ${GAP}`)
        else s.el.removeAttribute('stroke-dasharray')
        // Lifted pen: wait where the next stroke starts.
        if (strokes[i + 1]) movePen(strokes[i + 1].el.getPointAtLength(0))
        else pen.style.visibility = 'hidden'
      })
      if (strokes.some((s) => !s.done)) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <g ref={rootRef}>
      {help.map((d, i) => (
        <path
          key={`h${i}`}
          data-stroke="help"
          d={d}
          stroke={color}
          strokeWidth={10}
          strokeDasharray={`${DASH} ${GAP}`}
          opacity={0.8}
        />
      ))}
      {paths.map((d, i) => (
        <path key={i} data-stroke="line" d={d} stroke={color} strokeWidth={20} />
      ))}
      {/* The pencil: its tip is at (0, 0). */}
      <g ref={penRef} style={{ visibility: 'hidden' }}>
        <g transform="rotate(35)" stroke="#4a3b2f" strokeWidth={9}>
          <path d="M0 0 L-26 -58 L26 -58 Z" fill="#ffe0b2" />
          <path d="M0 0 L-10 -22 L10 -22 Z" fill="#4a3b2f" />
          <path d="M-26 -58 H26 V-190 H-26 Z" fill="#ffca28" />
          <path d="M-26 -190 H26 V-214 a14 14 0 0 0 -14 -14 H-12 a14 14 0 0 0 -14 14 Z" fill="#f48fb1" />
        </g>
      </g>
    </g>
  )
}
