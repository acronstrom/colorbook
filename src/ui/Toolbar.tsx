import type { PaintEngine } from '../engine/PaintEngine'
import type { Tool } from '../engine/types'
import { pageById } from '../pages'
import { BRUSH_SIZES, PALETTE, useBoard } from '../store'

const TOOLS: { id: Tool; icon: string; label: string }[] = [
  { id: 'pen', icon: '🖌️', label: 'Pensel' },
  { id: 'crayon', icon: '🖍️', label: 'Krita' },
  { id: 'fill', icon: '🪣', label: 'Fyll' },
  { id: 'eraser', icon: '🧽', label: 'Sudd' },
]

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
        <button className="icon" onClick={onHome} aria-label="Till galleriet">🏠</button>
        <span className="page-title">{pageById(pageId).title}</span>
      </div>
      <div className="group">
        <button className="icon" disabled={!canUndo} onClick={() => engine.undo()} aria-label="Ångra">↩️</button>
        <button className="icon" disabled={!canRedo} onClick={() => engine.redo()} aria-label="Gör om">↪️</button>
        <button className="icon" onClick={resetView} aria-label="Visa hela bilden">🔍</button>
        <button
          className="icon"
          onClick={() => window.confirm('Börja om med bilden?') && engine.clearAll()}
          aria-label="Börja om"
        >
          🗑️
        </button>
        <button className="icon" onClick={() => saveImage(engine)} aria-label="Spara bild">💾</button>
      </div>
    </header>
  )
}

export function BottomBar() {
  const { tool, setTool, color, setColor, sizeIndex, setSizeIndex, insideLines, toggleInsideLines } =
    useBoard()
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
        <button
          className={`icon tool ${insideLines ? 'active' : ''}`}
          onClick={toggleInsideLines}
          aria-label="Håll dig innanför linjerna"
          title="Innanför linjerna"
        >
          🎯
        </button>
      </div>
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
      <div className="palette">
        {PALETTE.map((c) => (
          <button
            key={c}
            className={`swatch ${c === color ? 'active' : ''}`}
            style={{ background: c }}
            onClick={() => setColor(c)}
            aria-label={c}
          />
        ))}
      </div>
    </footer>
  )
}
