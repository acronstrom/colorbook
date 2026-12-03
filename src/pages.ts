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
}

export const CATEGORIES: Category[] = [
  { id: 'fritt', title: 'Rita fritt', icon: '✏️', color: '#E0F7FA' },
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

export const isKnownPage = (id: string | null): id is string =>
  !!id && (isFreePage(id) || PAGES.some((p) => p.id === id))
export const pageById = (id: string) =>
  isFreePage(id) ? freePage(id) : (PAGES.find((p) => p.id === id) ?? PAGES[0])
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)
