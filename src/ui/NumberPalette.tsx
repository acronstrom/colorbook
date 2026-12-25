import { chooseNumber } from '../numberGame'
import { NUMBER_PAGES } from '../numberPages'
import { useBoard } from '../store'
import { useSpeechAvailable } from './speech'

const isDark = (hex: string) => {
  const c = parseInt(hex.slice(1), 16)
  return (c >> 16) * 0.299 + ((c >> 8) & 255) * 0.587 + (c & 255) * 0.114 < 130
}

/** Paint by numbers: the page's own colours with their numbers; finished ones get a tick. */
export function NumberPalette() {
  const { pageId, numberSpots, numberDone, numberChoice, numberHint, guideSound, setGuideSound } = useBoard()
  const canSpeak = useSpeechAvailable()
  return (
    <div className="number-palette">
      {(NUMBER_PAGES[pageId] ?? []).map(({ color, name }, i) => {
        const done = numberSpots.length > 0 && numberSpots.every((s, j) => s.index !== i || numberDone[j])
        const hinted = numberHint?.index === i
        return (
          <button
            // A new key restarts the bounce for each hint.
            key={hinted ? `${i}-${numberHint.tick}` : i}
            className={`number-swatch ${i === numberChoice ? 'active' : ''} ${hinted ? 'hint' : ''}`}
            style={{ background: color, color: isDark(color) ? '#fff' : undefined }}
            onClick={() => chooseNumber(i)}
            aria-label={`${i + 1}, ${name}${done ? ', klar' : ''}`}
            aria-pressed={i === numberChoice}
          >
            {i + 1}
            {done && (
              <span className="number-tick" aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        )
      })}
      {canSpeak && (
        <button
          className="number-sound"
          onClick={() => setGuideSound(!guideSound)}
          aria-label="Läs upp"
          aria-pressed={guideSound}
        >
          {guideSound ? '🔊' : '🔇'}
        </button>
      )}
    </div>
  )
}
