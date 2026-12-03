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
  { id: 'djur', title: 'Djur', icon: '🐾', color: '#FCE4EC' },
  { id: 'godsaker', title: 'Godsaker', icon: '🍦', color: '#FFF3E0' },
  { id: 'natur', title: 'Hus & natur', icon: '🍄', color: '#E8F5E9' },
  { id: 'rymden', title: 'Rymden', icon: '🚀', color: '#E3F2FD' },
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
  page('glass', 'Glassen', 'godsaker'),
  page('svamphus', 'Svamphuset', 'natur'),
  page('raket', 'Raketen', 'rymden'),
]

export const pageById = (id: string) => PAGES.find((p) => p.id === id) ?? PAGES[0]
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id)
