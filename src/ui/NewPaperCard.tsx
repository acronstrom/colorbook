import { PAPER_FORMATS, categoryById, newFreePageId } from '../pages'
import { useBoard } from '../store'
import { useLandscape } from './useMedia'

/** "Nytt papper": one tap opens a blank paper; the small shapes choose its format. */
export function NewPaperCard() {
  const { paperFormat, setPaperFormat, openPage } = useBoard()
  const landscape = useLandscape()
  // Until someone chooses: an A4 the way the iPad is held.
  const format = paperFormat ?? (landscape ? 'a4l' : 'a4s')
  const { label } = PAPER_FORMATS.find((f) => f.id === format)!

  return (
    <div className="card-wrap new-paper">
      <button
        className="card"
        style={{ background: categoryById('fritt')?.color }}
        onClick={() => openPage(newFreePageId(format))}
        aria-label={`Nytt blankt papper, ${label}`}
      >
        <div className="card-img">
          <span className={`new-paper-sheet ${format}`}>+</span>
        </div>
        <span className="card-title">Nytt papper</span>
      </button>
      <div className="paper-formats" role="group" aria-label="Pappersformat">
        {PAPER_FORMATS.map((f) => (
          <button
            key={f.id}
            className={format === f.id ? 'active' : ''}
            onClick={() => setPaperFormat(f.id)}
            aria-label={f.label}
            aria-pressed={format === f.id}
          >
            <span className={f.id}>{f.id === 'kvadrat' ? '' : 'A4'}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
