import { ring } from './shapes'

/** One character as strokes in writing order (absolute M, L and C commands only). */
export interface Glyph {
  width: number
  strokes: string[]
}

/**
 * Small letters a–ö. Same scale as the capitals: the top line is 0 and the base line 500.
 * The middle line is 250 and tails go down to 700.
 */
const BOWL = 'M230 300 C205 265 165 250 120 250 C50 250 0 305 0 375 C0 445 50 500 120 500 C180 500 230 455 230 390'
const RIGHT_STEM = 'M230 250 L230 500'
const RIGHT_BOWL = 'M0 360 C0 295 50 250 110 250 C180 250 230 305 230 375 C230 445 180 500 110 500 C65 500 25 475 0 435'
const ARCH = 'M0 360 C0 295 45 250 110 250 C175 250 210 290 210 355 L210 500'
const SHORT_STEM = 'M0 250 L0 500'
const TALL_STEM = 'M0 0 L0 500'
const O = 'M120 250 C54 250 0 306 0 375 C0 444 54 500 120 500 C186 500 240 444 240 375 C240 306 186 250 120 250'
const dots = (left: number, right: number) => [ring(left, 150, 16), ring(right, 150, 16)]

export const SMALL_GLYPHS: Record<string, Glyph> = {
  a: { width: 230, strokes: [BOWL, RIGHT_STEM] },
  b: { width: 230, strokes: [TALL_STEM, RIGHT_BOWL] },
  c: {
    width: 205,
    strokes: ['M205 290 C185 265 155 250 120 250 C50 250 0 305 0 375 C0 445 50 500 120 500 C155 500 185 485 205 460'],
  },
  d: { width: 230, strokes: [BOWL, 'M230 0 L230 500'] },
  e: {
    width: 230,
    strokes: ['M0 375 L230 375 C230 300 185 250 118 250 C50 250 0 305 0 375 C0 445 50 500 120 500 C160 500 195 485 215 455'],
  },
  f: { width: 150, strokes: ['M150 20 C135 5 115 0 100 0 C65 0 50 30 50 80 L50 500', 'M0 250 L135 250'] },
  g: { width: 230, strokes: [BOWL, 'M230 250 L230 590 C230 660 185 700 120 700 C75 700 35 685 10 650'] },
  h: { width: 210, strokes: [TALL_STEM, ARCH] },
  i: { width: 0, strokes: [SHORT_STEM, ring(0, 150, 16)] },
  j: { width: 100, strokes: ['M100 250 L100 600 C100 665 70 700 30 700 C15 700 5 697 0 692', ring(100, 150, 16)] },
  k: { width: 180, strokes: [TALL_STEM, 'M170 250 L0 400', 'M55 352 L180 500'] },
  l: { width: 0, strokes: [TALL_STEM] },
  m: {
    width: 340,
    strokes: [
      SHORT_STEM,
      'M0 345 C0 290 35 250 85 250 C140 250 170 285 170 345 L170 500',
      'M170 345 C170 290 205 250 255 250 C310 250 340 285 340 345 L340 500',
    ],
  },
  n: { width: 210, strokes: [SHORT_STEM, ARCH] },
  o: { width: 240, strokes: [O] },
  p: { width: 230, strokes: ['M0 250 L0 700', RIGHT_BOWL] },
  q: { width: 230, strokes: [BOWL, 'M230 250 L230 700'] },
  r: { width: 130, strokes: [SHORT_STEM, 'M0 360 C0 295 45 250 95 250 C108 250 120 252 130 257'] },
  s: {
    width: 180,
    strokes: [
      'M172 285 C150 262 122 250 92 250 C45 250 10 275 10 312 C10 350 45 363 92 373 C145 384 180 400 180 437 C180 476 140 500 90 500 C52 500 20 486 0 460',
    ],
  },
  t: { width: 140, strokes: ['M55 110 L55 420 C55 475 75 500 110 500 C122 500 132 497 140 492', 'M0 250 L135 250'] },
  u: { width: 210, strokes: ['M0 250 L0 390 C0 460 40 500 100 500 C165 500 210 455 210 390', 'M210 250 L210 500'] },
  v: { width: 210, strokes: ['M0 250 L105 500 L210 250'] },
  w: { width: 320, strokes: ['M0 250 L80 500 L160 250 L240 500 L320 250'] },
  x: { width: 200, strokes: ['M0 250 L200 500', 'M200 250 L0 500'] },
  y: { width: 220, strokes: ['M0 250 L110 500', 'M220 250 L22 700'] },
  z: { width: 200, strokes: ['M0 250 L200 250 L0 500 L200 500'] },
  å: { width: 230, strokes: [BOWL, RIGHT_STEM, ring(120, 150, 42)] },
  ä: { width: 230, strokes: [BOWL, RIGHT_STEM, ...dots(65, 175)] },
  ö: { width: 240, strokes: [O, ...dots(65, 175)] },
}
