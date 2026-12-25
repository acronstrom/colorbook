import { useRef, type ReactNode } from 'react'
import { savedGuide } from '../guideProgress'
import { guideById } from '../guides'
import { isKnownPage, pageById } from '../pages'
import { SECTIONS, type SectionId } from '../sections'
import { useBoard } from '../store'
import { GuideDrawing } from './GuidePanel'
import { GuideSign } from './GuideSign'
import { speak, speakStep } from './speech'

const CAT = guideById('katt')
const SMALL_A = guideById('liten-a')

/** A squiggle being drawn on a blank paper. */
const FreeDrawing = () => (
  <svg viewBox="0 0 200 150" fill="none" stroke="#4a3b2f" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
    <rect x="22" y="16" width="150" height="118" rx="8" fill="#fff" />
    <path d="M42 104C54 40 76 44 82 78S108 112 134 74" stroke="#e91e63" strokeWidth={8} />
    <path d="M134 74L140 54L176 16L190 30L154 66Z" fill="#ffeb3b" />
  </svg>
)

/** Start page: what do you want to do? Holding the title opens the parent settings. */
export function Home() {
  const { thumbs, openPage, openSection, setSettingsOpen, guideSound } = useBoard()
  // importedPages: titles of imported pages load a little later.
  useBoard((s) => s.importedPages)

  // Parent gate: hold the title for 2 s to open the settings.
  const holdTimer = useRef(0)
  const startHold = () => {
    clearTimeout(holdTimer.current)
    holdTimer.current = window.setTimeout(() => setSettingsOpen(true), 2000)
  }
  const cancelHold = () => clearTimeout(holdTimer.current)

  // Thumbnails are kept in the order the paintings were last changed.
  const latest = Object.keys(thumbs).filter(isKnownPage).at(-1)

  const pictures: Record<SectionId, ReactNode> = {
    mala: <img src={pageById('katt-kakao').url} alt="" draggable={false} />,
    siffror: (
      <>
        <img src={pageById('siffror-raket').url} alt="" draggable={false} />
        <span className="number-badge">1 2 3</span>
      </>
    ),
    fritt: <FreeDrawing />,
    rita: CAT && <GuideDrawing guide={CAT} step={CAT.steps.length - 1} />,
    skriva: (
      <span className="home-letters">
        A{SMALL_A && <GuideSign guide={SMALL_A} />}
      </span>
    ),
    mina: latest ? <img src={thumbs[latest]} alt="" draggable={false} /> : <span className="home-star">⭐</span>,
  }

  return (
    <div className="gallery home">
      <h1
        className="gallery-title"
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
      >
        🎨 Vad vill du göra?
      </h1>

      {latest && (
        <button
          className="home-continue"
          onClick={() => {
            const guide = savedGuide(latest)
            if (guide) speakStep(guide.id, guide.step)
            else if (guideSound) speak('Fortsätt måla')
            openPage(latest)
          }}
        >
          <img src={thumbs[latest]} alt="" draggable={false} />
          <span>
            Fortsätt måla
            <small>{pageById(latest).title}</small>
          </span>
          <span className="home-arrow" aria-hidden="true">
            ▶
          </span>
        </button>
      )}

      <nav className="home-grid" aria-label="Vad vill du göra?">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            className="card home-card"
            style={{ background: s.color }}
            onClick={() => {
              if (guideSound) speak(s.title)
              openSection(s.id)
            }}
          >
            <span className="home-pic" aria-hidden="true">
              {pictures[s.id]}
            </span>
            <span className="card-title">{s.title}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
