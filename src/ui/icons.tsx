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
