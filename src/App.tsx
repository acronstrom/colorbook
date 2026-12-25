import { useCallback, useEffect, useState } from 'react'
import { PaintEngine } from './engine/PaintEngine'
import { startNumberGame } from './numberGame'
import { isNumberPage } from './numberPages'
import { usePwaUpdate } from './pwa/usePwaUpdate'
import { Persistence } from './storage/persistence'
import { useBoard } from './store'
import { ColoringBoard } from './ui/ColoringBoard'
import { Gallery } from './ui/Gallery'
import { Home } from './ui/Home'
import { NumberFinished } from './ui/NumberFinished'
import { NumberPalette } from './ui/NumberPalette'
import { PerfHud } from './ui/PerfHud'
import { SettingsSheet } from './ui/SettingsSheet'
import { SidePanel } from './ui/SidePanel'
import { BottomBar, TopBar } from './ui/Toolbar'
import { useSidePanel } from './ui/useMedia'

// URL overrides (handy on a laptop); on the iPad use the parent settings instead.
const params = new URLSearchParams(location.search)
const perfParam = params.has('perf')
/** ?predict=0 turns pencil prediction off, ?predict=30 looks 30 ms ahead. */
const predictParam = params.get('predict')
const predictOverride =
  predictParam !== null && Number.isFinite(Number(predictParam)) ? Number(predictParam) : null

export default function App() {
  const [engine] = useState(() => new PaintEngine())
  const [persistence] = useState(() => new Persistence(engine))
  const pageId = useBoard((s) => s.pageId)
  const view = useBoard((s) => s.view)
  const section = useBoard((s) => s.section)
  const showGallery = useBoard((s) => s.showGallery)
  const settings = useBoard((s) => s.settings)
  const side = useSidePanel()
  const showPerf = perfParam || settings.showPerf

  useEffect(() => {
    engine.setPredictionMs(predictOverride ?? settings.predictionMs)
  }, [engine, settings.predictionMs])

  useEffect(() => persistence.start(), [persistence])
  useEffect(() => startNumberGame(engine), [engine])
  // Find the areas right away, so the first stroke doesn't have to wait.
  const colorInside = useBoard((s) => s.colorInside)
  useEffect(() => {
    if (colorInside) engine.prepareOwnRegions()
  }, [engine, colorInside])
  // Debug handle for automated checks (only with ?perf).
  useEffect(() => {
    if (perfParam) (window as unknown as { __engine: PaintEngine }).__engine = engine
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

  if (view === 'gallery') {
    return (
      <>
        {section === null ? (
          <Home />
        ) : (
          <Gallery key={section} onDeletePainting={(id) => persistence.deletePainting(id)} />
        )}
        <SettingsSheet predictOverride={predictOverride} />
      </>
    )
  }

  const numbers = isNumberPage(pageId)
  return (
    <div className={`app ${side ? 'has-side' : ''}`}>
      <TopBar engine={engine} onHome={goHome} />
      <div className="board-row">
        <ColoringBoard engine={engine} />
        {side &&
          (numbers ? (
            <aside className="side-panel" aria-label="Färger">
              <NumberPalette />
            </aside>
          ) : (
            <SidePanel engine={engine} />
          ))}
      </div>
      {!numbers && <BottomBar engine={engine} />}
      {numbers && !side && (
        <footer className="bar bottom">
          <NumberPalette />
        </footer>
      )}
      {numbers && <NumberFinished />}
      {showPerf && <PerfHud engine={engine} />}
    </div>
  )
}
