import type { PaintEngine } from '../engine/PaintEngine'
import { STICKER_EMOJIS, STICKER_SIZE } from '../engine/stickers'
import { useBoard } from '../store'
import { RemoveStickerIcon } from './icons'
import { visiblePageCenter } from './viewport'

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

/** Remove button + every sticker. */
export function StickerPalette({ engine }: { engine: PaintEngine }) {
  const { selectedSticker, selectSticker } = useBoard()
  return (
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
  )
}
