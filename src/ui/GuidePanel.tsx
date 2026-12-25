import { useEffect } from 'react'
import { finishedText, guideBox, guideById, type Guide } from '../guides'
import { useBoard } from '../store'
import { GuideFinished } from './GuideFinished'
import { GuideStrokes } from './GuideStrokes'
import { speak, stopSpeaking, useSpeechAvailable } from './speech'

const INK = '#4a3b2f'
const NEW = '#ff7043'

/**
 * A guide drawing: the steps before `step` in soft ink, the current step in orange
 * (drawn stroke by stroke by a pencil if `animate`). step = -1 shows the finished
 * drawing. Change `replay` to draw the current step again.
 */
export function GuideDrawing({
  guide,
  step = -1,
  replay = 0,
  animate = false,
}: {
  guide: Guide
  step?: number
  replay?: number
  animate?: boolean
}) {
  const last = step < 0 ? guide.steps.length - 1 : step
  const before = guide.steps.slice(0, step < 0 ? last + 1 : last).flatMap((s) => s.paths)
  // Construction shapes: only while following the steps, never on the finished picture.
  const helpBefore = step < 0 ? [] : guide.steps.slice(0, last).flatMap((s) => s.help ?? [])
  const box = guideBox(guide)
  return (
    <svg
      viewBox={`0 0 ${box.w} ${box.h}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {guide.lines?.map(({ y, dashed }) => (
        <path
          key={`r${y}`}
          d={`M50 ${y}H${box.w - 50}`}
          stroke="#d5d5d5"
          strokeWidth={5}
          strokeDasharray={dashed ? '14 18' : undefined}
        />
      ))}
      {helpBefore.map((d, i) => (
        <path key={`h${i}`} d={d} stroke="#90a4ae" strokeWidth={8} strokeDasharray="24 20" />
      ))}
      {before.map((d, i) => (
        <path key={i} d={d} stroke={INK} strokeWidth={step < 0 ? 16 : 13} opacity={step < 0 ? 1 : 0.4} />
      ))}
      {step >= 0 && (
        // The key restarts the animation on every step and replay.
        <GuideStrokes
          key={`${guide.id}-${last}-${replay}`}
          paths={guide.steps[last].paths}
          help={guide.steps[last].help ?? []}
          color={NEW}
          animate={animate}
        />
      )}
    </svg>
  )
}

/** Floating step-by-step panel over the paper while a guide is active. */
export function GuidePanel() {
  const { guide: active, guideGhost, setGuideGhost, setGuideStep, closeGuide, finishGuide, guideFinished } = useBoard()
  const small = useBoard((s) => s.guideSmall)
  const setSmall = useBoard((s) => s.setGuideSmall)
  const sound = useBoard((s) => s.guideSound)
  const setSound = useBoard((s) => s.setGuideSound)
  const canSpeak = useSpeechAvailable()
  const replay = useBoard((s) => s.guideReplay)
  const replayGuide = useBoard((s) => s.replayGuide)
  const guide = active ? guideById(active.id) : null

  // Read each new step aloud. Silent when the panel is shrunk, muted or closed.
  const text =
    guide && active ? guide.steps[active.step].say : guideFinished ? finishedText(guideFinished) : null
  const talking = sound && canSpeak && !small
  useEffect(() => {
    // No cleanup here: it would cut off (and restart) what the tap itself just started.
    if (text && talking) speak(text)
    else stopSpeaking()
  }, [text, talking, replay])
  useEffect(() => stopSpeaking, [])

  if (!active || !guide) return <GuideFinished />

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
    <div className="guide-panel" role="region" aria-label={guide.sign ? `Skriv ${guide.sign}` : `Rita: ${guide.title}`}>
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
        {/* With the lines shown on the paper, the pencil draws there instead. */}
        <GuideDrawing guide={guide} step={step} replay={replay} animate={!guideGhost} />
      </div>
      <div className="guide-body">
        <div className="guide-text">
          <p className="guide-say">
            <small>
              Steg {step + 1} av {total}
            </small>
            {guide.steps[step].say}
          </p>
          {canSpeak && (
            <button
              className="guide-sound"
              onClick={() => {
                if (!sound) speak(guide.steps[step].say)
                setSound(!sound)
              }}
              aria-label="Läs upp stegen"
              aria-pressed={sound}
              title="Läs upp stegen"
            >
              {sound ? '🔊' : '🔇'}
            </button>
          )}
        </div>
        <div className="guide-nav">
          <button disabled={step === 0} onClick={() => setGuideStep(step - 1)} aria-label="Förra steget">
            ◀
          </button>
          <button onClick={() => replayGuide()} aria-label="Visa steget igen" title="Visa igen">
            ↻
          </button>
          {last ? (
            <button className="guide-done" onClick={finishGuide}>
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
