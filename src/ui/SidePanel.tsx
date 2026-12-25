import type { PaintEngine } from '../engine/PaintEngine'
import { useBoard } from '../store'
import { ColorPalette } from './ColorPalette'
import { StickerPalette } from './StickerPalette'

/** Landscape: every colour (or sticker) in reach beside the page, also when the tools are hidden. */
export function SidePanel({ engine }: { engine: PaintEngine }) {
  const stickerMode = useBoard((s) => s.tool === 'sticker')
  return (
    <aside className="side-panel" aria-label={stickerMode ? 'Klistermärken' : 'Färger'}>
      {stickerMode ? <StickerPalette engine={engine} /> : <ColorPalette />}
    </aside>
  )
}
