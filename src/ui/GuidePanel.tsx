import { GUIDE_BOX, guideById, type Guide } from '../guides'
import { useBoard } from '../store'

const INK = '#4a3b2f'
const NEW = '#ff7043'

/**
 * A guide drawing: the steps before `step` in soft ink, the current step in orange
 * (drawn in with a little animation). step = -1 shows the finished drawing.
 */
export function GuideDrawing({ guide, step = -1 }: { guide: Guide; step?: number }) {
  const last = step < 0 ? guide.steps.length - 1 : step
  const before = guide.steps.slice(0, step < 0 ? last + 1 : last).flatMap((s) => s.paths)
  const now = step < 0 ? [] : guide.steps[last].paths
  // Construction shapes: only while following the steps, never on the finished picture.
  const helpBefore = step < 0 ? [] : guide.steps.slice(0, last).flatMap((s) => s.help ?? [])
  const helpNow = step < 0 ? [] : (guide.steps[last].help ?? [])
  return (
    <svg
      viewBox={`0 0 ${GUIDE_BOX} ${GUIDE_BOX}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {helpBefore.map((d, i) => (
        <path key={`h${i}`} d={d} stroke="#90a4ae" strokeWidth={8} strokeDasharray="24 20" />
      ))}
      {helpNow.map((d, i) => (
        <path key={`hn${last}-${i}`} d={d} stroke={NEW} strokeWidth={10} strokeDasharray="24 20" opacity={0.8} />
      ))}
      {before.map((d, i) => (
        <path key={i} d={d} stroke={INK} strokeWidth={step < 0 ? 16 : 13} opacity={step < 0 ? 1 : 0.4} />
      ))}
      {now.map((d, i) => (
        // key includes the step so the draw-in animation restarts on every step
        <path key={`${last}-${i}`} className="guide-new" d={d} stroke={NEW} strokeWidth={20} pathLength={1} />
      ))}
    </svg>
  )
}

/** Floating step-by-step panel over the paper while a guide is active. */
export function GuidePanel() {
  const { guide: active, guideGhost, setGuideGhost, setGuideStep, closeGuide } = useBoard()
  const small = useBoard((s) => s.guideSmall)
  const setSmall = useBoard((s) => s.setGuideSmall)
  const guide = active ? guideById(active.id) : null
  if (!active || !guide) return null

  const step = active.step
  const total = guide.steps.length
  const last = step === total - 1

  if (small) {
    return (
      <button className="guide-mini" onClick={() => setSmall(false)} aria-label="Visa guiden">
        <span className="guide-mini-emoji">{guide.emoji}</span>
        {step + 1}/{total}
      </button>
    )
  }

  return (
    <div className="guide-panel" role="region" aria-label={`Rita en ${guide.title.toLowerCase()}`}>
      <div className="guide-head">
        <strong>
          {guide.emoji} {guide.title}
        </strong>
        <span className="guide-head-btns">
          <button
            className={guideGhost ? 'on' : ''}
            onClick={() => setGuideGhost(!guideGhost)}
            aria-label="Visa linjerna på pappret"
            aria-pressed={guideGhost}
            title="Visa linjerna på pappret"
          >
            👀
          </button>
          <button onClick={() => setSmall(true)} aria-label="Gör guiden liten">
            –
          </button>
          <button onClick={closeGuide} aria-label="Stäng guiden">
            ✕
          </button>
        </span>
      </div>
      <div className="guide-pic">
        <GuideDrawing guide={guide} step={step} />
      </div>
      <div className="guide-body">
        <p className="guide-say">
          <small>
            Steg {step + 1} av {total}
          </small>
          {guide.steps[step].say}
        </p>
        <div className="guide-nav">
          <button disabled={step === 0} onClick={() => setGuideStep(step - 1)} aria-label="Förra steget">
            ◀
          </button>
          {last ? (
            <button className="guide-done" onClick={closeGuide}>
              Klar! 🎉
            </button>
          ) : (
            <button className="guide-next" onClick={() => setGuideStep(step + 1)} aria-label="Nästa steg">
              Nästa ▶
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
