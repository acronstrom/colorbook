import type { PaintEngine } from '../engine/PaintEngine'
import { STICKER_EMOJIS, STICKER_SIZE } from '../engine/stickers'
import type { Tool } from '../engine/types'
import { pageById } from '../pages'
import { BRUSH_SIZES, useBoard } from '../store'
import { ColorPalette } from './ColorPalette'
import { FitIcon, HomeIcon, RedoIcon, SaveIcon, TrashIcon, UndoIcon } from './icons'
import { visiblePageCenter } from './viewport'

const TOOLS: { id: Tool; icon: string; label: string }[] = [
  { id: 'pen', icon: '🖌️', label: 'Pensel' },
  { id: 'crayon', icon: '🖍️', label: 'Krita' },
  { id: 'fill', icon: '🪣', label: 'Fyll' },
  { id: 'eraser', icon: '🧽', label: 'Sudd' },
  { id: 'sticker', icon: '🌟', label: 'Klistermärken' },
]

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
  const { pageId, canUndo, canRedo, resetView } = useBoard()
  return (
    <header className="bar top">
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
  } = useBoard()
  const stickerMode = tool === 'sticker'

  return (
    <footer className="bar bottom">
      <div className="group">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            className={`icon tool ${tool === t.id ? 'active' : ''}`}
            onClick={() => setTool(t.id)}
            aria-label={t.label}
          >
            {t.icon}
          </button>
        ))}
        {!stickerMode && (
          <button
            className={`icon tool ${insideLines ? 'active' : ''}`}
            onClick={toggleInsideLines}
            aria-label="Håll dig innanför linjerna"
            title="Innanför linjerna"
          >
            🎯
          </button>
        )}
      </div>

      {stickerMode ? (
        <>
          <button
            className="icon"
            disabled={!selectedSticker}
            onClick={() => {
              if (!selectedSticker) return
              engine.removeSticker(selectedSticker)
              selectSticker(null)
            }}
            aria-label="Ta bort klistermärke"
          >
            ❌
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
        </>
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
                <span style={{ width: 8 + i * 9, height: 8 + i * 9, background: color }} />
              </button>
            ))}
          </div>
          <ColorPalette />
        </>
      )}
    </footer>
  )
}
