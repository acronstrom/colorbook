import { useCallback, useEffect, useState } from 'react'
import { PaintEngine } from './engine/PaintEngine'
import { usePwaUpdate } from './pwa/usePwaUpdate'
import { Persistence } from './storage/persistence'
import { useBoard } from './store'
import { ColoringBoard } from './ui/ColoringBoard'
import { Gallery } from './ui/Gallery'
import { PerfHud } from './ui/PerfHud'
import { BottomBar, TopBar } from './ui/Toolbar'

const params = new URLSearchParams(location.search)
const showPerf = params.has('perf')
/** ?predict=0 turns pencil prediction off, ?predict=30 looks 30 ms ahead (for A/B testing). */
const predictParam = params.get('predict')

export default function App() {
  const [engine] = useState(() => {
    const e = new PaintEngine()
    if (predictParam !== null && Number.isFinite(Number(predictParam))) {
      e.predictionMs = Math.max(0, Math.min(50, Number(predictParam)))
    }
    return e
  })
  const [persistence] = useState(() => new Persistence(engine))
  const pageId = useBoard((s) => s.pageId)
  const view = useBoard((s) => s.view)
  const showGallery = useBoard((s) => s.showGallery)

  useEffect(() => persistence.start(), [persistence])
  // Debug handle for automated checks (only with ?perf).
  useEffect(() => {
    if (showPerf) (window as unknown as { __engine: PaintEngine }).__engine = engine
  }, [engine])
  // Saves the previous page first, then opens this one with its saved painting.
  // Also runs while the gallery shows, so the last page is preloaded.
  useEffect(() => {
    void persistence.openPage(pageId)
  }, [persistence, pageId])

  const flush = useCallback(() => persistence.flush(), [persistence])
  usePwaUpdate(view === 'gallery', flush)

  const goHome = () => {
    // Save in the background; the gallery thumbnail updates when it's done.
    void persistence.flush()
    showGallery()
  }

  if (view === 'gallery') return <Gallery />

  return (
    <div className="app">
      <TopBar engine={engine} onHome={goHome} />
      <ColoringBoard engine={engine} />
      <BottomBar />
      {showPerf && <PerfHud engine={engine} />}
    </div>
  )
}
