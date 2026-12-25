import { NUMBERS_INTRO, nextNumberPage } from '../numberPages'
import { pageById } from '../pages'
import { useBoard } from '../store'
import { speak } from './speech'

/** The last number is painted: on to the next picture, or stay and look. */
export function NumberFinished() {
  const { numberFinished, pageId, openPage, guideSound } = useBoard()
  if (!numberFinished) return null
  const next = nextNumberPage(pageId)
  return (
    <div className="sheet-backdrop">
      <div className="sheet guide-finished" role="dialog" aria-label="Bra jobbat!">
        <div className="guide-finished-sign" aria-hidden="true">
          🎉
        </div>
        <h2>Bra jobbat! Hela bilden är klar!</h2>
        {next && (
          <button
            className="guide-finished-next"
            onClick={() => {
              if (guideSound) speak(NUMBERS_INTRO)
              openPage(next)
            }}
          >
            Nästa: {pageById(next).title}
          </button>
        )}
        <button className="guide-finished-stay" onClick={() => useBoard.setState({ numberFinished: false })}>
          Stanna här
        </button>
      </div>
    </div>
  )
}
