import { useState, type ReactNode } from 'react'
import type { PaintEngine } from '../engine/PaintEngine'
import type { MagicBrush, Tool } from '../engine/types'
import { isFreePage, pageById } from '../pages'
import { BRUSH_SIZES, useBoard } from '../store'
import { ColorPalette } from './ColorPalette'
import {
  BlendIcon,
  BrushIcon,
  ChevronIcon,
  CrayonIcon,
  EraserIcon,
  FillIcon,
  FitIcon,
  HomeIcon,
  InsideLinesIcon,
  MagicIcon,
  MirrorIcon,
  RedoIcon,
  SaveIcon,
  StickerIcon,
  TrashIcon,
  UndoIcon,
} from './icons'
import { speak, speakStep } from './speech'
import { StickerPalette } from './StickerPalette'
import { useSidePanel } from './useMedia'

const TOOLS: { id: Tool; label: string; icon: (color: string) => ReactNode }[] = [
  { id: 'pen', label: 'Pensel', icon: (c) => <BrushIcon color={c} /> },
  { id: 'crayon', label: 'Krita', icon: (c) => <CrayonIcon color={c} /> },
  { id: 'magic', label: 'Magiska penslar', icon: () => <MagicIcon /> },
  { id: 'blend', label: 'Blanda färger', icon: () => <BlendIcon /> },
  { id: 'fill', label: 'Fyll', icon: (c) => <FillIcon color={c} /> },
  { id: 'eraser', label: 'Sudd', icon: () => <EraserIcon /> },
  { id: 'sticker', label: 'Klistermärken', icon: () => <StickerIcon /> },
]

const MAGIC: { id: MagicBrush; label: string; icon: string }[] = [
  { id: 'rainbow', label: 'Regnbåge', icon: '🌈' },
  { id: 'glitter', label: 'Glitter', icon: '✨' },
  { id: 'dots', label: 'Prickar', icon: '🔴' },
  { id: 'stars', label: 'Stjärnor', icon: '⭐' },
]

/** On-screen dot for each brush size (px). */
const SIZE_DOTS = [4, 8, 17, 26]

async function saveImage(engine: PaintEngine) {
  const blob = await engine.exportBlob()
  const file = new File([blob], 'min-malning.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Min målning' })
    } catch {
      /* user cancelled */
    }
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export function TopBar({ engine, onHome }: { engine: PaintEngine; onHome: () => void }) {
  // importedPages: re-render once imported books (and their titles) have loaded.
  const { pageId, canUndo, canRedo, resetView, topBarHidden, setTopBarHidden, restartGuide } = useBoard()
  useBoard((s) => s.importedPages)

  if (topBarHidden) {
    return (
      <button
        className="top-btn topbar-show"
        onClick={() => setTopBarHidden(false)}
        aria-label="Visa menyn"
      >
        <ChevronIcon />
      </button>
    )
  }

  return (
    <header className="bar top">
      <button className="topbar-hide" onClick={() => setTopBarHidden(true)} aria-label="Göm menyn">
        <ChevronIcon up />
      </button>
      <div className="group">
        <button className="top-btn c-home" onClick={onHome} aria-label="Till galleriet">
          <HomeIcon />
        </button>
        <span className="page-title">{pageById(pageId).title}</span>
      </div>
      <div className="group">
        <button className="top-btn c-undo" disabled={!canUndo} onClick={() => engine.undo()} aria-label="Ångra">
          <UndoIcon />
        </button>
        <button className="top-btn c-redo" disabled={!canRedo} onClick={() => engine.redo()} aria-label="Gör om">
          <RedoIcon />
        </button>
        <button className="top-btn c-fit" onClick={resetView} aria-label="Visa hela bilden">
          <FitIcon />
        </button>
        <button
          className="top-btn c-trash"
          onClick={() => {
            if (!window.confirm('Börja om med bilden?')) return
            engine.clearAll()
            useBoard.getState().setColorInside(false)
            // A "learn to draw" paper starts its guide over too.
            restartGuide()
            const { guide } = useBoard.getState()
            if (guide) speakStep(guide.id, guide.step)
          }}
          aria-label="Börja om"
        >
          <TrashIcon />
        </button>
        <button className="top-btn c-save" onClick={() => saveImage(engine)} aria-label="Spara bild">
          <SaveIcon />
        </button>
      </div>
    </header>
  )
}

export function BottomBar({ engine }: { engine: PaintEngine }) {
  const {
    tool,
    setTool,
    color,
    sizeIndex,
    setSizeIndex,
    insideLines,
    toggleInsideLines,
    pageId,
    colorInside,
    setColorInside,
    guideSound,
    magicBrush,
    setMagicBrush,
    mirror,
    toggleMirror,
    toolbarHidden,
    setToolbarHidden,
  } = useBoard()
  const stickerMode = tool === 'sticker'
  const free = isFreePage(pageId)
  const inside = free ? colorInside : insideLines
  const side = useSidePanel()
  /** Fun-brush picker above the magic button. */
  const [magicOpen, setMagicOpen] = useState(false)
  const currentMagic = MAGIC.find((m) => m.id === magicBrush) ?? MAGIC[0]

  if (toolbarHidden) {
    const current = TOOLS.find((t) => t.id === tool) ?? TOOLS[0]
    return (
      <button
        className={`top-btn toolbar-show c-${current.id}`}
        onClick={() => setToolbarHidden(false)}
        aria-label="Visa verktygen"
      >
        {current.icon(color)}
        <ChevronIcon up />
      </button>
    )
  }

  return (
    <footer className="bar bottom">
      <button className="toolbar-hide" onClick={() => setToolbarHidden(true)} aria-label="Göm verktygen">
        <ChevronIcon />
      </button>
      <div className="group">
        {TOOLS.map((t) =>
          t.id === 'magic' ? (
            <span key={t.id} className="magic-wrap">
              <button
                className={`top-btn tool-btn c-magic ${tool === 'magic' ? 'selected' : ''}`}
                onClick={() => {
                  // First tap picks the tool and shows the brushes; tapping again toggles them.
                  setMagicOpen(tool === 'magic' ? !magicOpen : true)
                  setTool('magic')
                }}
                aria-label={t.label}
                aria-pressed={tool === 'magic'}
                aria-expanded={tool === 'magic' && magicOpen}
              >
                {t.icon(color)}
                <span className="magic-badge" aria-hidden="true">
                  {currentMagic.icon}
                </span>
              </button>
              {tool === 'magic' && magicOpen && (
                <div className="magic-pop" role="group" aria-label="Magisk pensel">
                  {MAGIC.map((m) => (
                    <button
                      key={m.id}
                      className={`magic-kind ${magicBrush === m.id ? 'active' : ''}`}
                      onClick={() => {
                        setMagicBrush(m.id)
                        setMagicOpen(false)
                      }}
                      aria-label={m.label}
                      aria-pressed={magicBrush === m.id}
                    >
                      <span className="magic-kind-icon">{m.icon}</span>
                      <small>{m.label}</small>
                    </button>
                  ))}
                </div>
              )}
            </span>
          ) : (
            <button
              key={t.id}
              className={`top-btn tool-btn c-${t.id} ${tool === t.id ? 'selected' : ''}`}
              onClick={() => setTool(t.id)}
              aria-label={t.label}
              aria-pressed={tool === t.id}
            >
              {t.icon(color)}
            </button>
          ),
        )}
        {!stickerMode && (
          <button
            className={`top-btn tool-btn c-inside ${inside ? 'selected' : 'off'}`}
            onClick={() => {
              if (!free) return toggleInsideLines()
              if (guideSound) speak(inside ? 'Nu ritar du nya linjer.' : 'Nu målar du innanför dina linjer.')
              setColorInside(!inside)
            }}
            aria-label={free ? 'Färglägg innanför mina linjer' : 'Håll dig innanför linjerna'}
            aria-pressed={inside}
            title="Innanför linjerna"
          >
            <InsideLinesIcon color={color} />
          </button>
        )}
        {!stickerMode && (
          <button
            className={`top-btn tool-btn c-mirror ${mirror ? 'selected' : 'off'}`}
            onClick={toggleMirror}
            aria-label="Spegelritning"
            aria-pressed={mirror}
            title="Spegel"
          >
            <MirrorIcon color={color} />
          </button>
        )}
      </div>

      {stickerMode ? (
        !side && <StickerPalette engine={engine} />
      ) : (
        <>
          <div className="group sizes">
            {BRUSH_SIZES.map((s, i) => (
              <button
                key={s}
                className={`size ${sizeIndex === i ? 'active' : ''}`}
                onClick={() => setSizeIndex(i)}
                aria-label={`Storlek ${i + 1}`}
              >
                <span style={{ width: SIZE_DOTS[i], height: SIZE_DOTS[i], background: color }} />
              </button>
            ))}
          </div>
          {!side && <ColorPalette />}
        </>
      )}
    </footer>
  )
}
