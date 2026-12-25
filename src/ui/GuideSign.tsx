import type { Guide } from '../guides'

/** A letter or digit as text; small letters are drawn, since printed ones (a, g) look different. */
export function GuideSign({ guide }: { guide: Guide }) {
  if (!guide.small) return guide.sign
  return (
    // The first letter on the first row, with room for tails.
    <svg
      className="guide-sign"
      viewBox="110 40 200 320"
      fill="none"
      stroke="currentColor"
      strokeWidth={24}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {guide.steps[0].paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
