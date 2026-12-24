/**
 * Playful icon set for the top bar, drawn in the same style as the coloring pages:
 * thick dark outlines, rounded joins, pastel fills. 48×48 viewBox.
 */
import type { ReactNode } from 'react'

const INK = '#4a3b2f'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width="36"
      height="36"
      fill="none"
      stroke={INK}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

/** A coloured stroke with a dark outline (cartoon style). */
function OutlinedStroke({ d, color, width = 5 }: { d: string; color: string; width?: number }) {
  return (
    <>
      <path d={d} stroke={INK} strokeWidth={width + 5} />
      <path d={d} stroke={color} strokeWidth={width} />
    </>
  )
}

export function HomeIcon() {
  return (
    <Icon>
      <rect x="30" y="9" width="6" height="10" rx="1.5" fill="#A1887F" />
      <rect x="10" y="22" width="28" height="19" rx="3" fill="#FFF3E0" />
      <path d="M5.5 24 L24 7.5 L42.5 24 Z" fill="#F48FB1" />
      <circle cx="24" cy="17.5" r="2.6" fill="#FFF59D" />
      <path d="M19.5 41 V33 a4.5 4.5 0 0 1 9 0 V41" fill="#FFB74D" />
      <circle cx="33" cy="29" r="2.6" fill="#81D4FA" />
    </Icon>
  )
}

function Arrow({ color }: { color: string }) {
  return (
    <>
      <OutlinedStroke d="M37 35 C38.5 22 30 14.5 19 17" color={color} />
      <path d="M21.5 8 L8 18 L22.5 26.5 Z" fill={color} />
    </>
  )
}

export function UndoIcon() {
  return (
    <Icon>
      <Arrow color="#64B5F6" />
    </Icon>
  )
}

export function RedoIcon() {
  return (
    <Icon>
      <g transform="translate(48 0) scale(-1 1)">
        <Arrow color="#BA68C8" />
      </g>
    </Icon>
  )
}

export function FitIcon() {
  return (
    <Icon>
      <OutlinedStroke d="M29 29 L39 39" color="#FFB74D" width={6} />
      <circle cx="20" cy="20" r="12" fill="#E3F2FD" />
      <path d="M13.5 17.5 a7.5 7.5 0 0 1 5.5 -5.5" stroke="#fff" strokeWidth={3.2} />
      <path
        d="M40 6 l1.4 3.2 3.2 1.4 -3.2 1.4 -1.4 3.2 -1.4 -3.2 -3.2 -1.4 3.2 -1.4 Z"
        fill="#FFD54F"
        strokeWidth={2}
      />
    </Icon>
  )
}

export function TrashIcon() {
  return (
    <Icon>
      <path
        d="M12 19 H36 L33.6 40 a3 3 0 0 1 -3 2.7 H17.4 a3 3 0 0 1 -3 -2.7 Z"
        fill="#B39DDB"
      />
      <path d="M19.5 25 L20.3 37 M24 25 V37 M28.5 25 L27.7 37" strokeWidth={2.5} />
      <g transform="rotate(-14 24 13)">
        <rect x="19" y="5.5" width="10" height="6" rx="2.5" fill="#9575CD" />
        <rect x="8.5" y="10.5" width="31" height="6" rx="3" fill="#9575CD" />
      </g>
    </Icon>
  )
}

export function SaveIcon() {
  return (
    <Icon>
      <g transform="rotate(-7 23 23)">
        <rect x="8" y="6" width="29" height="33" rx="3.5" fill="#fff" />
        <rect x="12" y="10" width="21" height="18" rx="2" fill="#B3E5FC" />
        <path
          d="M22.5 25 C17 21 17.5 16 20.5 15.6 C21.8 15.4 22.5 16.4 22.5 17.2 C22.5 16.4 23.2 15.4 24.5 15.6 C27.5 16 28 21 22.5 25 Z"
          fill="#E57373"
          strokeWidth={2.2}
        />
      </g>
      <circle cx="36" cy="36" r="9" fill="#81C784" />
      <path d="M36 31 V40.5 M31.8 36.6 L36 40.8 L40.2 36.6" stroke="#fff" strokeWidth={2.8} />
    </Icon>
  )
}

// ---------- bottom-bar tools (tinted with the current colour where it helps) ----------

export function BrushIcon({ color }: { color: string }) {
  return (
    <Icon>
      <g transform="rotate(45 24 24)">
        <rect x="20.5" y="3" width="7" height="22" rx="3.5" fill="#E9A66B" />
        <rect x="19.5" y="24" width="9" height="6" rx="1.5" fill="#B0BEC5" />
        <path d="M19.5 30 H28.5 C29 37 26.5 42 24 45 C21.5 42 19 37 19.5 30 Z" fill={color} />
      </g>
    </Icon>
  )
}

export function CrayonIcon({ color }: { color: string }) {
  return (
    <Icon>
      <g transform="rotate(45 24 24)">
        <path d="M18 14 L24 3 L30 14 Z" fill={color} />
        <rect x="18" y="14" width="12" height="30" rx="2" fill={color} />
        <rect x="18" y="20" width="12" height="16" fill="#fff" />
        <path d="M20.5 24 H27.5 M20.5 28 H27.5 M20.5 32 H27.5" strokeWidth={2} />
      </g>
    </Icon>
  )
}

export function FillIcon({ color }: { color: string }) {
  return (
    <Icon>
      <path d="M33 26 C37 31 40 34 40 38 a4 4 0 0 1 -8 0 C32 34 34 31 33 26 Z" fill={color} />
      <g transform="rotate(-25 20 24)">
        <path d="M8 16 H32 L29 38 a3 3 0 0 1 -3 2.6 H14 a3 3 0 0 1 -3 -2.6 Z" fill="#90CAF9" />
        <ellipse cx="20" cy="16" rx="12" ry="4" fill={color} />
        <path d="M9 16 C9 6 31 6 31 16" strokeWidth={2.6} />
      </g>
    </Icon>
  )
}

/** Blend: a yellow and a blue drop melting together into green. */
export function BlendIcon() {
  return (
    <Icon>
      <circle cx="17" cy="24" r="13" fill="#FFEB3B" />
      <circle cx="31" cy="24" r="13" fill="#42A5F5" />
      <path d="M24 13.05 A13 13 0 0 1 24 34.95 A13 13 0 0 1 24 13.05 Z" fill="#66BB6A" />
    </Icon>
  )
}

export function EraserIcon() {
  return (
    <Icon>
      <g transform="rotate(-35 24 24)">
        <rect x="8" y="16" width="32" height="16" rx="4" fill="#90CAF9" />
        <path d="M24 16 H36 a4 4 0 0 1 4 4 V28 a4 4 0 0 1 -4 4 H24 Z" fill="#F48FB1" />
      </g>
      <circle cx="9" cy="40" r="1.8" fill={INK} stroke="none" />
      <circle cx="15" cy="43" r="1.4" fill={INK} stroke="none" />
      <circle cx="5" cy="35" r="1.2" fill={INK} stroke="none" />
    </Icon>
  )
}

const STAR = 'M24 5 L29.5 16.5 L42 18 L32.8 26.6 L35.2 39 L24 32.8 L12.8 39 L15.2 26.6 L6 18 L18.5 16.5 Z'

export function StickerIcon() {
  return (
    <Icon>
      <path d={STAR} fill="#FFD54F" />
      <circle cx="19.5" cy="22" r="1.8" fill={INK} stroke="none" />
      <circle cx="28.5" cy="22" r="1.8" fill={INK} stroke="none" />
      <path d="M20.5 27 Q24 30 27.5 27" strokeWidth={2.4} />
      <path d="M38 6 l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2 -2.8 -2.8 -1.2 2.8 -1.2 Z" fill="#F48FB1" strokeWidth={1.8} />
    </Icon>
  )
}

export function RemoveStickerIcon() {
  return (
    <Icon>
      <path d={STAR} fill="#FFE082" transform="translate(-3 -2) scale(0.9)" />
      <circle cx="35" cy="35" r="9" fill="#E57373" />
      <path d="M31.5 31.5 L38.5 38.5 M38.5 31.5 L31.5 38.5" stroke="#fff" strokeWidth={2.8} />
    </Icon>
  )
}

/** "Stay inside the lines": a heart outline coloured only inside. */
export function InsideLinesIcon({ color }: { color: string }) {
  return (
    <Icon>
      <path
        d="M24 41 C11 32 5 24 8 16 C10.5 9.5 19 8.5 24 15 C29 8.5 37.5 9.5 40 16 C43 24 37 32 24 41 Z"
        fill={color}
        strokeWidth={4.5}
      />
      <path d="M15 19 a5 5 0 0 1 4 -4" stroke="#fff" strokeWidth={3} />
    </Icon>
  )
}

/** Chevron for hiding / showing the tool bar. */
export function ChevronIcon({ up = false }: { up?: boolean }) {
  return (
    <Icon>
      <path d={up ? 'M12 30 L24 18 L36 30' : 'M12 18 L24 30 L36 18'} strokeWidth={5} />
    </Icon>
  )
}

/** Magic brushes: a wand with a rainbow trail and a star. */
export function MagicIcon() {
  return (
    <Icon>
      <path d="M8 30 C14 22 20 20 26 22" stroke="#EF5350" strokeWidth={4} />
      <path d="M9 35 C15 27 21 25 27 27" stroke="#FFCA28" strokeWidth={4} />
      <path d="M10 40 C16 32 22 30 28 32" stroke="#42A5F5" strokeWidth={4} />
      <g transform="rotate(45 32 22)">
        <rect x="29" y="14" width="6" height="26" rx="3" fill="#7E57C2" />
      </g>
      <path
        d="M37 4 L39.6 10 L46 10.6 L41.2 14.8 L42.6 21 L37 17.8 L31.4 21 L32.8 14.8 L28 10.6 L34.4 10 Z"
        fill="#FFD54F"
        strokeWidth={2.2}
      />
    </Icon>
  )
}

/** Mirror drawing: a butterfly, the same on both sides. */
export function MirrorIcon({ color }: { color: string }) {
  return (
    <Icon>
      <path d="M24 6 V42" strokeWidth={2} strokeDasharray="3 4" />
      <path d="M22 22 C14 8 4 10 6 20 C7 26 14 27 22 25 Z" fill={color} />
      <path d="M26 22 C34 8 44 10 42 20 C41 26 34 27 26 25 Z" fill={color} />
      <path d="M22 27 C14 28 9 35 13 40 C17 43 21 36 22 31 Z" fill={color} />
      <path d="M26 27 C34 28 39 35 35 40 C31 43 27 36 26 31 Z" fill={color} />
    </Icon>
  )
}
