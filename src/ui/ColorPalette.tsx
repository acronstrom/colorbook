import { useState } from 'react'
import { PALETTES, paletteById } from '../palettes'
import { useBoard } from '../store'

/**
 * Palette switcher + colour swatches + a free colour picker (rainbow swatch,
 * native <input type="color">). The chosen palette and custom colour are remembered.
 */
export function ColorPalette() {
  const { color, setColor, paletteId, setPalette, customColor, setCustomColor } = useBoard()
  const [open, setOpen] = useState(false)
  const palette = paletteById(paletteId)
  const showCustom = customColor !== null && !palette.colors.includes(customColor)

  return (
    <div className="palette-row">
      <div className="palette-switch-wrap">
        <button
          className={`palette-switch ${open ? 'active' : ''}`}
          onClick={() => setOpen((o) => !o)}
          aria-label="Byt färgpalett"
          aria-expanded={open}
        >
          {palette.icon}
        </button>
        {open && (
          <>
            <div className="popover-backdrop" onClick={() => setOpen(false)} />
            <div className="palette-popover" role="dialog" aria-label="Färgpaletter">
              {PALETTES.map((p) => (
                <button
                  key={p.id}
                  className={`palette-option ${p.id === paletteId ? 'active' : ''}`}
                  onClick={() => {
                    setPalette(p.id)
                    setOpen(false)
                  }}
                >
                  <span className="palette-option-name">
                    {p.icon} {p.name}
                  </span>
                  <span className="palette-preview">
                    {p.colors
                      .filter((_, i) => i % 3 === 0)
                      .map((c) => (
                        <i key={c} style={{ background: c }} />
                      ))}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="palette">
        {palette.colors.map((c) => (
          <button
            key={c}
            className={`swatch ${c === color ? 'active' : ''}`}
            style={{ background: c }}
            onClick={() => setColor(c)}
            aria-label={c}
          />
        ))}
        {showCustom && (
          <button
            className={`swatch ${customColor === color ? 'active' : ''}`}
            style={{ background: customColor }}
            onClick={() => setColor(customColor)}
            aria-label={`Egen färg ${customColor}`}
          />
        )}
        <label className="swatch rainbow" aria-label="Välj egen färg">
          <input
            type="color"
            value={(customColor ?? color).toLowerCase()}
            onChange={(e) => setCustomColor(e.target.value.toUpperCase())}
          />
        </label>
      </div>
    </div>
  )
}
