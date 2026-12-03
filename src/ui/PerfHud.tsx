import { useEffect, useState } from 'react'
import type { PaintEngine } from '../engine/PaintEngine'

/** Open the app with ?perf to see stroke timings (measure on the real iPad). */
export function PerfHud({ engine }: { engine: PaintEngine }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 400)
    return () => clearInterval(id)
  }, [])
  const { renderMs, fps, pointsPerSec, predictedPx } = engine.stats
  return (
    <div className="perf-hud">
      render {renderMs.toFixed(2)} ms · {fps} fps · {pointsPerSec} punkter/s · förutsägelse{' '}
      {engine.predictionMs ? `${engine.predictionMs} ms / ${predictedPx} px` : 'av'} · dpr{' '}
      {window.devicePixelRatio}
    </div>
  )
}
