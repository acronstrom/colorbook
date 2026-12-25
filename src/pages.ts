import { SQUARE_PAGE, type PageBox } from './engine/regions'

export interface Category {
  id: string
  title: string
  icon: string
  /** Card / chip background colour. */
  color: string
}

export interface Page {
  id: string
  title: string
  category: Category['id']
  url: string
  /** Small picture for the gallery card (imported pages); defaults to `url`. */
  thumbUrl?: string
  /** Imported pages: which book, and the page number within it (1-based). */
  bookId?: string
  pageNumber?: number
}

export const CATEGORIES: Category[] = [
  { id: 'fritt', title: 'Rita fritt', icon: '✏️', color: '#E0F7FA' },
  { id: 'siffror', title: 'Måla efter siffror', icon: '🔢', color: '#E8EAF6' },
  { id: 'bocker', title: 'Mina böcker', icon: '📚', color: '#EDE7F6' },
  { id: 'djur', title: 'Djur', icon: '🐾', color: '#FCE4EC' },
  { id: 'godsaker', title: 'Godsaker', icon: '🍦', color: '#FFF3E0' },
  { id: 'natur', title: 'Hus & natur', icon: '🍄', color: '#E8F5E9' },
  { id: 'rymden', title: 'Rymden', icon: '🚀', color: '#E3F2FD' },
  { id: 'fordon', title: 'Fordon', icon: '🚗', color: '#FFFDE7' },
]

const base = import.meta.env.BASE_URL
const page = (id: string, title: string, category: string): Page => ({
  id,
  title,
  category,
  url: `${base}pages/${id}.svg`,
})

const numbered = (picture: string, title: string): Page => ({
  ...page(picture, title, 'siffror'),
  id: `siffror-${picture}`,
})

export const PAGES: Page[] = [
  page('katt-kakao', 'Katt med kakao', 'djur'),
  page('snigel', 'Snigeln', 'djur'),
  page('kanin', 'Kaninen', 'djur'),
  page('fisk', 'Fisken', 'djur'),
  page('uggla', 'Ugglan', 'djur'),
  page('glass', 'Glassen', 'godsaker'),
  page('cupcake', 'Cupcaken', 'godsaker'),
  page('munk', 'Munken', 'godsaker'),
  page('svamphus', 'Svamphuset', 'natur'),
  page('regnbage', 'Regnbågen', 'natur'),
  page('huset', 'Huset', 'natur'),
  page('raket', 'Raketen', 'rymden'),
  page('ufo', 'Ufot', 'rymden'),
  page('bilen', 'Bilen', 'fordon'),
  page('taget', 'Tåget', 'fordon'),
  // Their numbers and colours are in numberPages.ts; the pictures are the same as above.
  numbered('fisk', 'Fisken'),
  numbered('bilen', 'Bilen'),
  numbered('raket', 'Raketen'),
]

/** Paper shapes for free drawing. */
export type PaperFormat = 'a4l' | 'a4s' | 'kvadrat'
export const PAPER_FORMATS: { id: PaperFormat; label: string; box: PageBox }[] = [
  { id: 'a4l', label: 'A4 liggande', box: { w: 2432, h: 1720 } },
  { id: 'a4s', label: 'A4 stående', box: { w: 1720, h: 2432 } },
  { id: 'kvadrat', label: 'Kvadrat', box: SQUARE_PAGE },
]
/** Ruled A4s for the writing guides (not offered as blank papers): for capitals and for small letters. */
export type WritingPaper = 'skriv' | 'skrivsma'
const WRITING_PAPERS: Record<WritingPaper, string> = { skriv: 'skrivpapper', skrivsma: 'skrivpapper-sma' }

/**
 * Free drawings on blank paper: any number of them, id `fritt-<timestamp>` (square)
 * or `fritt-<format>-<timestamp>`. The format is part of the id, so it never changes.
 */
const FREE_PREFIX = 'fritt-'
export const isFreePage = (id: string) => id.startsWith(FREE_PREFIX)
export const newFreePageId = (format: PaperFormat | WritingPaper = 'kvadrat') =>
  `${FREE_PREFIX}${format === 'kvadrat' ? '' : `${format}-`}${Date.now()}`
/** When a free drawing was started, for sorting. */
export const freePageTime = (id: string) => Number(id.slice(id.lastIndexOf('-') + 1))
const isFormat = (id: string, format: string) => id.startsWith(`${FREE_PREFIX}${format}-`)
/** Picture of the ruled paper a page is written on, if it is one. */
const writingPaperOf = (id: string) => Object.entries(WRITING_PAPERS).find(([format]) => isFormat(id, format))?.[1]
/** Raster size of any page. Everything but A4 papers is square. */
export const pageBoxOf = (id: string): PageBox =>
  writingPaperOf(id) ? PAPER_FORMATS[0].box : (PAPER_FORMATS.find((f) => isFormat(id, f.id))?.box ?? SQUARE_PAGE)
const freePage = (id: string): Page => {
  const ruled = writingPaperOf(id)
  return {
    id,
    title: ruled ? 'Skrivpapper' : 'Fritt papper',
    category: 'fritt',
    url: `${base}pages/${ruled ?? 'blankt'}.svg`,
  }
}

/** Pages imported from the parent's own PDFs / images (see storage/library.ts). */
const IMPORTED_PREFIX = 'bok-'
export const isImportedPage = (id: string) => id.startsWith(IMPORTED_PREFIX)
export const importedPageId = (bookId: string, index: number) => `${IMPORTED_PREFIX}${bookId}-${index}`
let importedPages: Page[] = []
/** Called by the library when imported books are loaded or change. */
export const setImportedPages = (pages: Page[]) => {
  importedPages = pages
}

export const isKnownPage = (id: string | null): id is string =>
  !!id && (isFreePage(id) || isImportedPage(id) || PAGES.some((p) => p.id === id))
export const pageById = (id: string): Page => {
  if (isFreePage(id)) return freePage(id)
  if (isImportedPage(id))
    return importedPages.find((p) => p.id === id) ?? { id, title: 'Målarbok', category: 'bocker', url: '' }
  return PAGES.find((p) => p.id === id) ?? PAGES[0]
}
/** Subjects to choose between under "Måla". */
export const SUBJECTS = CATEGORIES.filter((c) => c.id !== 'fritt' && c.id !== 'siffror')
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)
