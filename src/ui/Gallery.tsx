import { useRef } from 'react'
import { CATEGORIES, PAGES, categoryById } from '../pages'
import { useBoard } from '../store'

const FILTERS = [
  { id: 'all', title: 'Alla', icon: '✨', color: '#FFF8E1' },
  ...CATEGORIES,
  { id: 'mine', title: 'Mina', icon: '⭐', color: '#F3E5F5' },
]

export function Gallery() {
  const { galleryFilter, setGalleryFilter, thumbs, openPage, setSettingsOpen } = useBoard()

  // Parent gate: hold the title for 2 s to open the settings.
  const holdTimer = useRef(0)
  const startHold = () => {
    clearTimeout(holdTimer.current)
    holdTimer.current = window.setTimeout(() => setSettingsOpen(true), 2000)
  }
  const cancelHold = () => clearTimeout(holdTimer.current)

  const pages =
    galleryFilter === 'all'
      ? PAGES
      : galleryFilter === 'mine'
        ? PAGES.filter((p) => thumbs[p.id])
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
        {pages.map((p) => (
          <button
            key={p.id}
            className="card"
            style={{ background: categoryById(p.category)?.color }}
            onClick={() => openPage(p.id)}
            aria-label={p.title}
          >
            <div className="card-img">
              <img src={thumbs[p.id] ?? p.url} alt="" draggable={false} />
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

      {pages.length === 0 && (
        <p className="empty">Här samlas dina målningar när du har börjat måla! 🖍️</p>
      )}
    </div>
  )
}
