import { useBoard } from '../store'
import { BooksSection } from './BooksSection'

const PREDICTION_OPTIONS = [
  { ms: 0, label: 'Av' },
  { ms: 10, label: 'Lite' },
  { ms: 18, label: 'Normal' },
  { ms: 30, label: 'Mycket' },
]

/** Parent settings (opened by holding the gallery title for 2 s). */
export function SettingsSheet({ predictOverride }: { predictOverride: number | null }) {
  const { settingsOpen, setSettingsOpen, settings, updateSettings } = useBoard()
  if (!settingsOpen) return null

  return (
    <div className="sheet-backdrop" onClick={() => setSettingsOpen(false)}>
      <div
        className="sheet"
        role="dialog"
        aria-label="Föräldrainställningar"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>⚙️ Föräldrainställningar</h2>

        <BooksSection />

        <section>
          <h3>Förutsägelse av pennan</h3>
          <p className="hint">
            Ritar draget en bit före pennspetsen så att det känns snabbare. Prova att växla och
            rita snabba drag.
          </p>
          <div className="segmented">
            {PREDICTION_OPTIONS.map((o) => (
              <button
                key={o.ms}
                className={settings.predictionMs === o.ms ? 'active' : ''}
                onClick={() => updateSettings({ predictionMs: o.ms })}
              >
                {o.label}
                <small>{o.ms ? `${o.ms} ms` : '–'}</small>
              </button>
            ))}
          </div>
          {predictOverride !== null && (
            <p className="hint warn">Adressen har ?predict={predictOverride}, som gäller före detta val.</p>
          )}
        </section>

        <section>
          <label className="toggle">
            <input
              type="checkbox"
              checked={settings.showPerf}
              onChange={(e) => updateSettings({ showPerf: e.target.checked })}
            />
            Visa prestandamätare när man målar
          </label>
        </section>

        <button className="sheet-close" onClick={() => setSettingsOpen(false)}>
          Klar
        </button>
      </div>
    </div>
  )
}
