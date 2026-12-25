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

/** A squiggle being drawn. */
const FreeDrawing = () => (
  <svg viewBox="6 -11 220 150" fill="none" stroke="#8d7b6c" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    <path d="M42 104C54 40 76 44 82 78S108 112 134 74" stroke="#f06292" strokeWidth={5} />
    <path d="M134 74L140 54L176 16L190 30L154 66Z" fill="#fff3a6" />
  </svg>
)

const STAR = 'M110.0 28.0L122.9 50.2L148.0 55.6L130.9 74.8L133.5 100.4L110.0 90.0L86.5 100.4L89.1 74.8L72.0 55.6L97.1 50.2Z'

/** A friendly star, until there is a painting to show. The wide strokes round its points. */
const Star = () => (
  <svg viewBox="0 0 220 130" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={STAR} stroke="#8d7b6c" strokeWidth={20} />
    <path d={STAR} fill="#ffe082" stroke="#ffe082" strokeWidth={14} />
    <path d="M99 64V67M121 64V67" stroke="#8d7b6c" strokeWidth={6} />
    <path d="M102 77Q110 85 118 77" stroke="#8d7b6c" strokeWidth={3} />
    <path d="M40.0 34.0L42.4 38.8L47.6 39.5L43.8 43.2L44.7 48.5L40.0 46.0L35.3 48.5L36.2 43.2L32.4 39.5L37.6 38.8Z" fill="#f8bbd0" stroke="#f8bbd0" strokeWidth={4} />
    <path d="M182.0 28.0L183.8 31.6L187.7 32.1L184.9 34.9L185.5 38.9L182.0 37.0L178.5 38.9L179.1 34.9L176.3 32.1L180.2 31.6Z" fill="#b3e5fc" stroke="#b3e5fc" strokeWidth={4} />
    <path d="M176.0 92.0L178.4 96.8L183.6 97.5L179.8 101.2L180.7 106.5L176.0 104.0L171.3 106.5L172.2 101.2L168.4 97.5L173.6 96.8Z" fill="#c8e6c9" stroke="#c8e6c9" strokeWidth={4} />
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
    mina: latest ? <img src={thumbs[latest]} alt="" draggable={false} /> : <Star />,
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
