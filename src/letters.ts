import type { Guide } from './guides'
import { ring } from './shapes'
import { SMALL_GLYPHS, type Glyph } from './smallGlyphs'

/**
 * "Learn to write" guides: letters A–Ö and a–ö and digits 0–9. Each character is a list
 * of strokes in writing order and direction, 500 units high. Only absolute M, L and C
 * commands, so the strokes can be scaled and moved (see `place`). Small letters: smallGlyphs.ts.
 */

const O = 'M200 0 C90 0 20 110 20 250 C20 390 90 500 200 500 C310 500 380 390 380 250 C380 110 310 0 200 0'
const P_BOWL = 'M40 0 L170 0 C340 0 340 260 170 260 L40 260'
const STEM = 'M40 0 L40 500'

const A: Glyph = { width: 400, strokes: ['M200 0 L20 500', 'M200 0 L380 500', 'M85 320 L315 320'] }

/** Scale and move a stroke. */
const place = (d: string, sx: number, sy: number, dx: number, dy: number) =>
  d.replace(
    /(-?[\d.]+) (-?[\d.]+)/g,
    (_, x: string, y: string) => `${Math.round((+x * sx + dx) * 10) / 10} ${Math.round((+y * sy + dy) * 10) / 10}`,
  )

/** A letter made lower to leave room for a ring or dots above it. */
const under = (strokes: string[], marks: string[]): Glyph => ({
  width: 400,
  strokes: [...strokes.map((d) => place(d, 1, 0.74, 0, 130)), ...marks],
})
const DOTS = [ring(125, 50, 20), ring(275, 50, 20)]

const GLYPHS: Record<string, Glyph> = {
  A,
  B: {
    width: 340,
    strokes: [STEM, 'M40 0 L160 0 C310 0 310 235 160 235 L40 235', 'M40 235 L180 235 C355 235 355 500 180 500 L40 500'],
  },
  C: {
    width: 390,
    strokes: ['M365 90 C310 15 255 0 215 0 C90 0 30 120 30 250 C30 380 90 500 215 500 C280 500 330 470 370 410'],
  },
  D: { width: 390, strokes: [STEM, 'M40 0 L130 0 C300 0 370 120 370 250 C370 380 300 500 130 500 L40 500'] },
  E: { width: 320, strokes: [STEM, 'M40 0 L290 0', 'M40 240 L250 240', 'M40 500 L290 500'] },
  F: { width: 320, strokes: [STEM, 'M40 0 L290 0', 'M40 240 L250 240'] },
  G: {
    width: 400,
    strokes: ['M365 90 C310 15 255 0 215 0 C90 0 30 120 30 250 C30 380 90 500 215 500 C310 500 370 440 370 285 L235 285'],
  },
  H: { width: 380, strokes: [STEM, 'M340 0 L340 500', 'M40 245 L340 245'] },
  I: { width: 80, strokes: [STEM] },
  J: { width: 260, strokes: ['M230 0 L230 360 C230 460 180 500 125 500 C70 500 30 460 25 390'] },
  K: { width: 360, strokes: [STEM, 'M320 0 L40 280', 'M130 190 L340 500'] },
  L: { width: 320, strokes: ['M40 0 L40 500 L290 500'] },
  M: { width: 440, strokes: [STEM, 'M40 0 L220 330 L400 0 L400 500'] },
  N: { width: 380, strokes: [STEM, 'M40 0 L340 500 L340 0'] },
  O: { width: 400, strokes: [O] },
  P: { width: 330, strokes: [STEM, P_BOWL] },
  Q: { width: 400, strokes: [O, 'M250 370 L390 520'] },
  R: { width: 350, strokes: [STEM, P_BOWL, 'M160 260 L330 500'] },
  S: {
    width: 340,
    strokes: [
      'M305 80 C275 20 225 0 175 0 C100 0 45 45 45 120 C45 210 130 230 180 250 C240 272 315 295 315 380 C315 455 250 500 175 500 C110 500 55 470 25 410',
    ],
  },
  T: { width: 380, strokes: ['M190 0 L190 500', 'M20 0 L360 0'] },
  U: { width: 360, strokes: ['M40 0 L40 320 C40 440 100 500 180 500 C260 500 320 440 320 320 L320 0'] },
  V: { width: 380, strokes: ['M20 0 L190 500 L360 0'] },
  W: { width: 540, strokes: ['M20 0 L145 500 L270 100 L395 500 L520 0'] },
  X: { width: 380, strokes: ['M30 0 L350 500', 'M350 0 L30 500'] },
  Y: { width: 380, strokes: ['M30 0 L190 240', 'M350 0 L190 240 L190 500'] },
  Z: { width: 380, strokes: ['M40 0 L340 0 L30 500 L350 500'] },
  Å: under(A.strokes, [ring(200, 58, 52)]),
  Ä: under(A.strokes, DOTS),
  Ö: under([O], DOTS),
  '0': {
    width: 340,
    strokes: ['M170 0 C75 0 25 110 25 250 C25 390 75 500 170 500 C265 500 315 390 315 250 C315 110 265 0 170 0'],
  },
  '1': { width: 200, strokes: ['M40 110 L150 0 L150 500'] },
  '2': { width: 340, strokes: ['M35 120 C40 45 95 0 165 0 C245 0 295 50 295 130 C295 240 150 350 30 500 L310 500'] },
  '3': {
    width: 325,
    strokes: [
      'M40 70 C75 20 115 0 160 0 C240 0 285 50 285 115 C285 190 230 235 150 235 C240 235 300 285 300 365 C300 450 235 500 155 500 C95 500 50 475 25 420',
    ],
  },
  '4': { width: 350, strokes: ['M210 0 L25 330 L330 330', 'M250 170 L250 500'] },
  '5': {
    width: 325,
    strokes: [
      'M70 0 L50 225 C85 195 125 185 160 185 C250 185 300 250 300 340 C300 440 240 500 155 500 C95 500 50 475 25 425',
      'M70 0 L280 0',
    ],
  },
  '6': {
    width: 330,
    strokes: [
      'M250 0 C130 60 30 190 30 340 C30 440 85 500 165 500 C245 500 300 440 300 350 C300 265 245 210 170 210 C100 210 45 260 32 330',
    ],
  },
  '7': { width: 340, strokes: ['M30 0 L310 0 L120 500'] },
  '8': {
    width: 310,
    strokes: [
      'M255 65 C235 25 200 0 155 0 C90 0 45 45 45 110 C45 240 290 230 290 375 C290 450 235 500 155 500 C75 500 20 450 20 375 C20 230 265 240 265 110 C265 95 262 80 255 65',
    ],
  },
  '9': {
    width: 315,
    strokes: [
      'M285 145 C285 60 235 0 160 0 C80 0 30 60 30 145 C30 230 80 290 160 290 C235 290 285 230 285 145 L285 270 C285 400 235 470 130 500',
    ],
  },
}

/** Writing guides are drawn on a ruled A4 (landscape), see WRITING_PAPERS in pages.ts. */
const WRITING_BOX = { w: 1414, h: 1000 }
/** Four places per row. */
const SLOTS = [210, 541, 873, 1204]

/** Row heights on a paper; its picture in public/pages has lines in the same places. */
interface Rows {
  /** Top line of each row. */
  tops: number[]
  /** From the top line to the base line. */
  height: number
}
/** public/pages/skrivpapper.svg */
const BIG_ROWS: Rows = { tops: [65, 375, 685], height: 250 }
/** public/pages/skrivpapper-sma.svg: lower rows, with room for the tails of g, j, p, q and y. */
const SMALL_ROWS: Rows = { tops: [60, 370, 680], height: 200 }

const bigLines = BIG_ROWS.tops.flatMap((y) => [{ y }, { y: y + BIG_ROWS.height }])
const smallLines = SMALL_ROWS.tops.flatMap((y) => [
  { y },
  { y: y + SMALL_ROWS.height / 2, dashed: true },
  { y: y + SMALL_ROWS.height },
])

/** One to copy, three more on the same row, then a start on the other rows. */
const writingSteps = ({ width, strokes }: Glyph, { tops, height }: Rows, say: [string, string, string]) => {
  const scale = height / 500
  const at = (row: number, slot: number) =>
    strokes.map((d) => place(d, scale, scale, SLOTS[slot] - (width * scale) / 2, tops[row]))
  return [
    { say: say[0], paths: at(0, 0) },
    { say: say[1], paths: [1, 2, 3].flatMap((slot) => at(0, slot)) },
    { say: say[2], paths: [1, 2].flatMap((row) => at(row, 0)) },
  ]
}

/** Letter, a word that starts with it, and its picture. */
const LETTERS: [string, string, string][] = [
  ['A', 'apa', '🐵'],
  ['B', 'boll', '⚽'],
  ['C', 'citron', '🍋'],
  ['D', 'dinosaurie', '🦕'],
  ['E', 'elefant', '🐘'],
  ['F', 'fisk', '🐟'],
  ['G', 'groda', '🐸'],
  ['H', 'hund', '🐶'],
  ['I', 'igelkott', '🦔'],
  ['J', 'jordgubbe', '🍓'],
  ['K', 'katt', '🐱'],
  ['L', 'lejon', '🦁'],
  ['M', 'mus', '🐭'],
  ['N', 'noshörning', '🦏'],
  ['O', 'orm', '🐍'],
  ['P', 'pingvin', '🐧'],
  ['Q', 'quiz', '❓'],
  ['R', 'räv', '🦊'],
  ['S', 'sol', '☀️'],
  ['T', 'tiger', '🐯'],
  ['U', 'uggla', '🦉'],
  ['V', 'val', '🐳'],
  ['W', 'wok', '🥘'],
  ['X', 'xylofon', '🎵'],
  ['Y', 'yxa', '🪓'],
  ['Z', 'zebra', '🦓'],
  ['Å', 'åska', '⛈️'],
  ['Ä', 'äpple', '🍎'],
  ['Ö', 'öra', '👂'],
]

/** What a written digit is called: one, and several. */
const DIGITS: [string, string][] = [
  ['nolla', 'nollor'],
  ['etta', 'ettor'],
  ['tvåa', 'tvåor'],
  ['trea', 'treor'],
  ['fyra', 'fyror'],
  ['femma', 'femmor'],
  ['sexa', 'sexor'],
  ['sjua', 'sjuor'],
  ['åtta', 'åttor'],
  ['nia', 'nior'],
]

export const LETTER_GUIDES: Guide[] = LETTERS.map(([sign, word, emoji]) => ({
  id: `bokstav-${sign}`,
  title: sign,
  sign,
  emoji,
  box: WRITING_BOX,
  paper: 'skriv',
  lines: bigLines,
  steps: writingSteps(GLYPHS[sign], BIG_ROWS, [
    `${sign} som i ${word}. Titta på pennan och skriv ett ${sign} mellan linjerna.`,
    `Skriv tre ${sign} till på samma rad. Gör dem lika stora!`,
    `Skriv ett ${sign} först på varje rad. Skriv sedan egna ${sign} bredvid!`,
  ]),
}))

const TAILS = 'gjpqy'

export const SMALL_LETTER_GUIDES: Guide[] = LETTERS.map(([capital, word, emoji]) => {
  const sign = capital.toLowerCase()
  const where = TAILS.includes(sign) ? 'Svansen går ner under linjen.' : 'Titta på pennan.'
  return {
    id: `liten-${sign}`,
    title: sign,
    sign,
    small: true,
    emoji,
    box: WRITING_BOX,
    paper: 'skrivsma',
    lines: smallLines,
    steps: writingSteps(SMALL_GLYPHS[sign], SMALL_ROWS, [
      `Lilla ${sign}, som i ${word}. ${where} Skriv ett litet ${sign}.`,
      `Skriv tre små ${sign} till på samma rad. Gör dem lika stora!`,
      `Skriv ett litet ${sign} först på varje rad. Skriv sedan egna små ${sign} bredvid!`,
    ]),
  }
})

export const DIGIT_GUIDES: Guide[] = DIGITS.map(([one, many], n) => ({
  id: `siffra-${n}`,
  title: one[0].toUpperCase() + one.slice(1),
  sign: String(n),
  emoji: `${n}\uFE0F\u20E3`,
  box: WRITING_BOX,
  paper: 'skriv',
  lines: bigLines,
  steps: writingSteps(GLYPHS[n], BIG_ROWS, [
    `Det här är en ${one}. Titta på pennan och skriv en ${one} mellan linjerna.`,
    `Skriv tre ${many} till på samma rad. Gör dem lika stora!`,
    `Skriv en ${one} först på varje rad. Skriv sedan egna ${many} bredvid!`,
  ]),
}))
