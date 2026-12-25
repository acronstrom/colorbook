import { useState } from 'react'
import {
  PAGES,
  SUBJECTS,
  categoryById,
  freePageTime,
  isFreePage,
  isKnownPage,
  pageBoxOf,
  pageById,
  type Page,
} from '../pages'
import { SECTIONS } from '../sections'
import { NUMBERS_INTRO, isNumberPage } from '../numberPages'
import { useBoard } from '../store'
import { savedGuide } from '../guideProgress'
import { GUIDE_GROUPS, type Guide } from '../guides'
import { DIGIT_GUIDES, LETTER_GUIDES, SMALL_LETTER_GUIDES } from '../letters'
import { GuideDrawing } from './GuidePanel'
import { GuideSign } from './GuideSign'
import { NewPaperCard } from './NewPaperCard'
import { speak, speakStep } from './speech'
import { HomeIcon, TrashIcon } from './icons'

const SIGN_GROUPS = [
  { title: 'Stora bokstäver', guides: LETTER_GUIDES },
  { title: 'Små bokstäver', guides: SMALL_LETTER_GUIDES },
  { title: 'Siffror', guides: DIGIT_GUIDES },
]

const ALL_FILTERS = [
  { id: 'all', title: 'Alla', icon: '✨', color: '#FFF8E1' },
  ...SUBJECTS,
]

/** One section of the start page: pictures to paint, guides, or saved paintings. */
export function Gallery({ onDeletePainting }: { onDeletePainting: (pageId: string) => Promise<void> }) {
  /** Free drawing waiting for "really delete?" confirmation. */
  const [toDelete, setToDelete] = useState<Page | null>(null)
  const {
    galleryFilter,
    setGalleryFilter,
    thumbs,
    openPage,
    section,
    openSection,
    importedPages,
    books,
    openBookId,
    setOpenBook,
    startGuide,
    guideSound,
  } = useBoard()
  const openGuide = (g: Guide) => {
    speakStep(g.id, 0)
    startGuide(g.id)
  }
  // "Mina böcker" only once the parent has imported something.
  const FILTERS = ALL_FILTERS.filter((f) => f.id !== 'bocker' || importedPages.length > 0)

  // Saved free drawings, newest first.
  const freePages = Object.keys(thumbs)
    .filter(isFreePage)
    .sort((a, b) => freePageTime(b) - freePageTime(a))
    .map(pageById)
  const openBook = books.find((b) => b.id === openBookId) ?? null
  const pagesOf = (bookId: string) => importedPages.filter((p) => p.bookId === bookId)
  const inFolder = openBook !== null

  const showNewPaper = section === 'fritt'
  // Imported books show as folders in "Alla" and "Mina böcker".
  const showBooks = section === 'mala' && !inFolder && (galleryFilter === 'all' || galleryFilter === 'bocker')
  const paintPages = PAGES.filter((p) =>
    galleryFilter === 'all' ? p.category !== 'siffror' : p.category === galleryFilter,
  )
  const pages: Page[] =
    section === 'mala'
      ? inFolder
        ? pagesOf(openBook.id)
        : paintPages
      : section === 'siffror'
        ? PAGES.filter((p) => p.category === 'siffror')
        : section === 'fritt'
          ? freePages
          : section === 'mina'
            ? Object.keys(thumbs).filter(isKnownPage).reverse().map(pageById)
            : []

  return (
    <div className="gallery">
      <header className="section-head">
        <button className="top-btn c-home" onClick={() => openSection(null)} aria-label="Till startsidan">
          <HomeIcon />
        </button>
        <h1>{SECTIONS.find((x) => x.id === section)?.title}</h1>
      </header>

      {section === 'mala' && (
        <nav className="chips" aria-label="Motiv">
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
      )}

      {openBook && (
        <div className="folder-head">
          <button className="folder-back" onClick={() => setOpenBook(null)} aria-label="Tillbaka">
            ←
          </button>
          <h2>📚 {openBook.title}</h2>
        </div>
      )}

      {section === 'skriva' &&
        SIGN_GROUPS.map(({ title, guides }) => (
          <section key={title}>
            <h3 className="guide-group">{title}</h3>
            <div className="grid signs">
              {guides.map((g) => (
                <button
                  key={g.id}
                  className="card sign-card"
                  onClick={() => openGuide(g)}
                  aria-label={`Lär dig skriva ${g.small ? 'lilla ' : ''}${g.sign}`}
                >
                  <GuideSign guide={g} />
                  {guides !== DIGIT_GUIDES && <span className="sign-emoji">{g.emoji}</span>}
                </button>
              ))}
            </div>
          </section>
        ))}
      {section === 'rita' &&
        GUIDE_GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="guide-group">{group.title}</h3>
            <div className="grid guides">
              {group.guides.map((g) => (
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
          </section>
        ))}

      <div className="grid">
        {showNewPaper && <NewPaperCard />}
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
                else if (isNumberPage(p.id) && guideSound) speak(NUMBERS_INTRO)
                openPage(p.id)
              }}
              aria-label={isNumberPage(p.id) ? `Måla efter siffror: ${p.title}` : p.title}
            >
              <div className={`card-img ${pageBoxOf(p.id).w === pageBoxOf(p.id).h ? '' : 'sheet-img'}`}>
                <img src={thumbs[p.id] ?? p.thumbUrl ?? p.url} alt="" draggable={false} />
                {isNumberPage(p.id) && (
                  <span className="number-badge" aria-hidden="true">
                    1 2 3
                  </span>
                )}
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

      {section === 'mina' && pages.length === 0 && (
        <p className="empty">Här samlas dina målningar när du har börjat måla! 🖍️</p>
      )}
    </div>
  )
}
