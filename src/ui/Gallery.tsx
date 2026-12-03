import { useRef } from 'react'
import { CATEGORIES, PAGES, categoryById, isFreePage, newFreePageId, pageById } from '../pages'
import { useBoard } from '../store'

const ALL_FILTERS = [
  { id: 'all', title: 'Alla', icon: '✨', color: '#FFF8E1' },
  ...CATEGORIES,
  { id: 'mine', title: 'Mina', icon: '⭐', color: '#F3E5F5' },
]

export function Gallery() {
  const { galleryFilter, setGalleryFilter, thumbs, openPage, setSettingsOpen, importedPages } = useBoard()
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
  const showNewPaper = galleryFilter === 'all' || galleryFilter === 'fritt'
  const pages =
    galleryFilter === 'all'
      ? [...freePages, ...importedPages, ...PAGES]
      : galleryFilter === 'mine'
        ? [...freePages, ...[...importedPages, ...PAGES].filter((p) => thumbs[p.id])]
        : galleryFilter === 'fritt'
          ? freePages
          : galleryFilter === 'bocker'
            ? importedPages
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
        {pages.map((p) => (
          <button
            key={p.id}
            className="card"
            style={{ background: categoryById(p.category)?.color }}
            onClick={() => openPage(p.id)}
            aria-label={p.title}
          >
            <div className="card-img">
              <img src={thumbs[p.id] ?? p.thumbUrl ?? p.url} alt="" draggable={false} />
            </div>
            <span className="card-title">{p.title}</span>
            {thumbs[p.id] && (
              <span className="badge" aria-label="Påbörjad">
                ⭐
              </span>
            )}
          </button>
        ))}
      </div>

      {pages.length === 0 && !showNewPaper && (
        <p className="empty">Här samlas dina målningar när du har börjat måla! 🖍️</p>
      )}
    </div>
  )
}
