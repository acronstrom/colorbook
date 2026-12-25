import { useRef, useState } from 'react'
import { CATEGORIES, PAGES, categoryById, isFreePage, newFreePageId, pageById, type Page } from '../pages'
import { useBoard } from '../store'
import { savedGuide } from '../guideProgress'
import { GUIDES, guideById, type Guide } from '../guides'
import { DIGIT_GUIDES, LETTER_GUIDES } from '../letters'
import { GuideDrawing } from './GuidePanel'
import { speak } from './speech'
import { TrashIcon } from './icons'

/** iOS only allows speech started by the tap itself, so the first words are spoken here. */
function speakStep(guideId: string, step: number) {
  const say = guideById(guideId)?.steps[step].say
  if (say && useBoard.getState().guideSound) speak(say)
}

const ALL_FILTERS = [
  { id: 'all', title: 'Alla', icon: '✨', color: '#FFF8E1' },
  ...CATEGORIES,
  { id: 'mine', title: 'Mina', icon: '⭐', color: '#F3E5F5' },
]

export function Gallery({ onDeletePainting }: { onDeletePainting: (pageId: string) => Promise<void> }) {
  /** Free drawing waiting for "really delete?" confirmation. */
  const [toDelete, setToDelete] = useState<Page | null>(null)
  const {
    galleryFilter,
    setGalleryFilter,
    thumbs,
    openPage,
    setSettingsOpen,
    importedPages,
    books,
    openBookId,
    setOpenBook,
    startGuide,
    guideTab,
    setGuideTab,
  } = useBoard()
  const openGuide = (g: Guide) => {
    speakStep(g.id, 0)
    startGuide(g.id)
  }
  // "Mina böcker" only once the parent has imported something.
  const FILTERS = ALL_FILTERS.filter((f) => f.id !== 'bocker' || importedPages.length > 0)

  // Parent gate: hold the title for 2 s to open the settings.
  const holdTimer = useRef(0)
  const startHold = () => {
    clearTimeout(holdTimer.current)
    holdTimer.current = window.setTimeout(() => setSettingsOpen(true), 2000)
  }
  const cancelHold = () => clearTimeout(holdTimer.current)

  // Saved free drawings, newest first (ids end in a timestamp).
  const freePages = Object.keys(thumbs)
    .filter(isFreePage)
    .sort()
    .reverse()
    .map(pageById)
  const openBook = books.find((b) => b.id === openBookId) ?? null
  const pagesOf = (bookId: string) => importedPages.filter((p) => p.bookId === bookId)
  const inFolder = openBook !== null

  const showNewPaper = !inFolder && (galleryFilter === 'all' || galleryFilter === 'fritt')
  // Imported books show as folders in "Alla" and "Mina böcker".
  const showBooks = !inFolder && (galleryFilter === 'all' || galleryFilter === 'bocker')
  const pages: Page[] = inFolder
    ? pagesOf(openBook.id)
    : galleryFilter === 'all'
      ? [...freePages, ...PAGES]
      : galleryFilter === 'mine'
        ? [...freePages, ...[...importedPages, ...PAGES].filter((p) => thumbs[p.id])]
        : galleryFilter === 'fritt'
          ? freePages
          : galleryFilter === 'bocker'
            ? []
            : PAGES.filter((p) => p.category === galleryFilter)

  return (
    <div className="gallery">
      <h1
        className="gallery-title"
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
      >
        🎨 Vad vill du måla?
      </h1>

      <nav className="chips" aria-label="Kategorier">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            className={`chip ${galleryFilter === f.id ? 'active' : ''}`}
            style={{ background: f.color }}
            onClick={() => setGalleryFilter(f.id)}
            aria-pressed={galleryFilter === f.id}
          >
            <span className="chip-icon">{f.icon}</span>
            {f.title}
          </button>
        ))}
      </nav>

      {openBook && (
        <div className="folder-head">
          <button className="folder-back" onClick={() => setOpenBook(null)} aria-label="Tillbaka">
            ←
          </button>
          <h2>📚 {openBook.title}</h2>
        </div>
      )}

      {galleryFilter === 'fritt' && !inFolder && (
        <>
          <div className="guide-tabs" role="group" aria-label="Lär dig">
            <button
              className={guideTab === 'rita' ? 'active' : ''}
              onClick={() => setGuideTab('rita')}
              aria-pressed={guideTab === 'rita'}
            >
              🖍️ Lär dig rita
            </button>
            <button
              className={guideTab === 'skriva' ? 'active' : ''}
              onClick={() => setGuideTab('skriva')}
              aria-pressed={guideTab === 'skriva'}
            >
              🔤 Lär dig skriva
            </button>
          </div>
          {guideTab === 'skriva' &&
            [LETTER_GUIDES, DIGIT_GUIDES].map((guides, i) => (
              <div key={i} className="grid signs">
                {guides.map((g) => (
                  <button
                    key={g.id}
                    className="card sign-card"
                    onClick={() => openGuide(g)}
                    aria-label={`Lär dig skriva ${g.sign}`}
                  >
                    {g.sign}
                    {guides === LETTER_GUIDES && <span className="sign-emoji">{g.emoji}</span>}
                  </button>
                ))}
              </div>
            ))}
          {guideTab === 'rita' && (
            <div className="grid guides">
              {GUIDES.map((g) => (
                <button
                  key={g.id}
                  className="card guide-card"
                  onClick={() => openGuide(g)}
                  aria-label={`Lär dig rita: ${g.title}`}
                >
                  <div className="card-img">
                    <GuideDrawing guide={g} />
                  </div>
                  <span className="card-title">
                    {g.emoji} {g.title}
                  </span>
                </button>
              ))}
            </div>
          )}
          <h2 className="section-title">✏️ Mina teckningar</h2>
        </>
      )}

      <div className="grid">
        {showNewPaper && (
          <button
            className="card new-paper"
            style={{ background: categoryById('fritt')?.color }}
            onClick={() => openPage(newFreePageId())}
            aria-label="Nytt blankt papper"
          >
            <div className="card-img">
              <span className="new-paper-plus">+</span>
            </div>
            <span className="card-title">Nytt papper</span>
          </button>
        )}
        {showBooks &&
          books.map((b) => {
            const bookPages = pagesOf(b.id)
            const cover = bookPages[0]
            const started = bookPages.some((p) => thumbs[p.id])
            return (
              <button
                key={b.id}
                className="card book-card"
                style={{ background: categoryById('bocker')?.color }}
                onClick={() => setOpenBook(b.id)}
                aria-label={`Bok: ${b.title}`}
              >
                <div className="card-img">
                  {cover && <img src={cover.thumbUrl} alt="" draggable={false} />}
                  <span className="page-count">
                    {bookPages.length} {bookPages.length === 1 ? 'sida' : 'sidor'}
                  </span>
                </div>
                <span className="card-title">📚 {b.title}</span>
                {started && (
                  <span className="badge" aria-label="Påbörjad">
                    ⭐
                  </span>
                )}
              </button>
            )
          })}
        {pages.map((p) => (
          <div key={p.id} className="card-wrap">
            <button
              className="card"
              style={{ background: categoryById(p.category)?.color }}
              onClick={() => {
                const guide = savedGuide(p.id)
                if (guide) speakStep(guide.id, guide.step)
                openPage(p.id)
              }}
              aria-label={p.title}
            >
              <div className="card-img">
                <img src={thumbs[p.id] ?? p.thumbUrl ?? p.url} alt="" draggable={false} />
              </div>
              <span className="card-title">{inFolder ? `Sida ${p.pageNumber}` : p.title}</span>
              {thumbs[p.id] && (
                <span className="badge" aria-label="Påbörjad">
                  ⭐
                </span>
              )}
            </button>
            {isFreePage(p.id) && (
              <button
                className="card-delete"
                onClick={() => setToDelete(p)}
                aria-label="Ta bort teckningen"
              >
                <TrashIcon />
              </button>
            )}
          </div>
        ))}
      </div>

      {toDelete && (
        <div className="sheet-backdrop" onClick={() => setToDelete(null)}>
          <div
            className="sheet confirm"
            role="alertdialog"
            aria-label="Ta bort teckningen?"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={thumbs[toDelete.id]} alt="" />
            <h2>Ta bort teckningen?</h2>
            <p className="hint">Den går inte att få tillbaka.</p>
            <div className="confirm-buttons">
              <button className="confirm-keep" onClick={() => setToDelete(null)}>
                Nej, behåll
              </button>
              <button
                className="confirm-delete"
                onClick={() => {
                  const id = toDelete.id
                  setToDelete(null)
                  void onDeletePainting(id)
                }}
              >
                Ja, ta bort
              </button>
            </div>
          </div>
        </div>
      )}

      {pages.length === 0 && !showNewPaper && !(showBooks && books.length > 0) && (
        <p className="empty">Här samlas dina målningar när du har börjat måla! 🖍️</p>
      )}
    </div>
  )
}
