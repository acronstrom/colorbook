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
]

/** Free drawings on blank paper: any number of them, id `fritt-<timestamp>`. */
const FREE_PREFIX = 'fritt-'
export const isFreePage = (id: string) => id.startsWith(FREE_PREFIX)
export const newFreePageId = () => `${FREE_PREFIX}${Date.now()}`
const freePage = (id: string): Page => ({ id, title: 'Fritt papper', category: 'fritt', url: `${base}pages/blankt.svg` })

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
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)
