import { finishedText, guideById, nextSignGuide } from '../guides'
import { useBoard } from '../store'
import { GuideSign } from './GuideSign'
import { speakStep } from './speech'

/** After "Klar!": on to the next letter or digit, or colour the drawing; or stay on the paper. */
export function GuideFinished() {
  const finished = useBoard((s) => s.guideFinished)
  const dismiss = useBoard((s) => s.dismissFinished)
  const startGuide = useBoard((s) => s.startGuide)
  const setColorInside = useBoard((s) => s.setColorInside)
  const guide = finished ? guideById(finished) : null
  if (!guide) return null
  const next = nextSignGuide(guide.id)

  return (
    <div className="sheet-backdrop">
      <div className="sheet guide-finished" role="dialog" aria-label="Bra jobbat!">
        <div className="guide-finished-sign" aria-hidden="true">
          🎉 {guide.sign ? <GuideSign guide={guide} /> : guide.emoji} 🎉
        </div>
        <h2>{finishedText(guide.id)}</h2>
        {!guide.sign && (
          <button
            className="guide-finished-next"
            onClick={() => {
              const { tool, setTool } = useBoard.getState()
              if (tool === 'eraser' || tool === 'sticker') setTool('pen')
              setColorInside(true)
              dismiss()
            }}
          >
            Färglägg 🎨
          </button>
        )}
        {next && (
          <button
            className="guide-finished-next"
            onClick={() => {
              speakStep(next.id, 0)
              startGuide(next.id)
            }}
          >
            Nästa: <GuideSign guide={next} /> {next.emoji}
          </button>
        )}
        <button className="guide-finished-stay" onClick={dismiss}>
          Stanna här
        </button>
      </div>
    </div>
  )
}
