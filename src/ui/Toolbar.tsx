import type { ReactNode } from 'react'
import type { PaintEngine } from '../engine/PaintEngine'
import { STICKER_EMOJIS, STICKER_SIZE } from '../engine/stickers'
import type { Tool } from '../engine/types'
import { pageById } from '../pages'
import { BRUSH_SIZES, useBoard } from '../store'
import { ColorPalette } from './ColorPalette'
import {
  BrushIcon,
  ChevronIcon,
  CrayonIcon,
  EraserIcon,
  FillIcon,
  FitIcon,
  HomeIcon,
  InsideLinesIcon,
  RedoIcon,
  RemoveStickerIcon,
  SaveIcon,
  StickerIcon,
  TrashIcon,
  UndoIcon,
} from './icons'
import { visiblePageCenter } from './viewport'

const TOOLS: { id: Tool; label: string; icon: (color: string) => ReactNode }[] = [
  { id: 'pen', label: 'Pensel', icon: (c) => <BrushIcon color={c} /> },
  { id: 'crayon', label: 'Krita', icon: (c) => <CrayonIcon color={c} /> },
  { id: 'fill', label: 'Fyll', icon: (c) => <FillIcon color={c} /> },
  { id: 'eraser', label: 'Sudd', icon: () => <EraserIcon /> },
  { id: 'sticker', label: 'Klistermärken', icon: () => <StickerIcon /> },
]

/** On-screen dot for each brush size (px). */
const SIZE_DOTS = [4, 8, 17, 26]

/** Drop a sticker in the middle of what's on screen, ~100 px big whatever the zoom. */
function placeSticker(engine: PaintEngine, emoji: string) {
  const { x, y, scale } = visiblePageCenter()
  const jitter = () => (Math.random() - 0.5) * 120
  const st = engine.addSticker({
    emoji,
    x: x + jitter(),
    y: y + jitter(),
    rotation: (Math.random() - 0.5) * 20,
    scale: Math.min(3, Math.max(0.4, 110 / (STICKER_SIZE * scale))),
  })
  useBoard.getState().selectSticker(st.id)
}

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
  const { pageId, canUndo, canRedo, resetView, topBarHidden, setTopBarHidden } = useBoard()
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
          onClick={() => window.confirm('Börja om med bilden?') && engine.clearAll()}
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
    selectedSticker,
    selectSticker,
    toolbarHidden,
    setToolbarHidden,
  } = useBoard()
  const stickerMode = tool === 'sticker'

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
        {TOOLS.map((t) => (
          <button
            key={t.id}
            className={`top-btn tool-btn c-${t.id} ${tool === t.id ? 'selected' : ''}`}
            onClick={() => setTool(t.id)}
            aria-label={t.label}
            aria-pressed={tool === t.id}
          >
            {t.icon(color)}
          </button>
        ))}
        {!stickerMode && (
          <button
            className={`top-btn tool-btn c-inside ${insideLines ? 'selected' : 'off'}`}
            onClick={toggleInsideLines}
            aria-label="Håll dig innanför linjerna"
            aria-pressed={insideLines}
            title="Innanför linjerna"
          >
            <InsideLinesIcon color={color} />
          </button>
        )}
      </div>

      {stickerMode ? (
        <div className="palette-row">
          <button
            className="top-btn c-remove"
            disabled={!selectedSticker}
            onClick={() => {
              if (!selectedSticker) return
              engine.removeSticker(selectedSticker)
              selectSticker(null)
            }}
            aria-label="Ta bort klistermärke"
          >
            <RemoveStickerIcon />
          </button>
          <div className="palette stickers">
            {STICKER_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                className="sticker-btn"
                onClick={() => placeSticker(engine, emoji)}
                aria-label={`Klistermärke ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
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
          <ColorPalette />
        </>
      )}
    </footer>
  )
}
