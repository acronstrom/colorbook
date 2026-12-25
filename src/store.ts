import { create } from 'zustand'
import type { MagicBrush, Tool } from './engine/types'
import { guideById } from './guides'
import type { NumberSpot } from './numberGame'
import { originalGuideId, saveGuide, savedGuide } from './guideProgress'
import { PAGES, PAPER_FORMATS, isKnownPage, newFreePageId, type Page, type PaperFormat } from './pages'
import type { SectionId } from './sections'
import { PALETTES, paletteById } from './palettes'

/** Brush diameters in page pixels (page is 2048 px). */
export const BRUSH_SIZES = [6, 16, 36, 72] as const


const COLORS_KEY = 'colorbook.colors'
interface ColorPrefs {
  paletteId: string
  /** Last colour picked with the free colour picker. */
  customColor: string | null
}
function loadColorPrefs(): ColorPrefs {
  try {
    const v = JSON.parse(localStorage.getItem(COLORS_KEY) ?? '{}')
    return { paletteId: paletteById(v.paletteId ?? PALETTES[0].id).id, customColor: v.customColor ?? null }
  } catch {
    return { paletteId: PALETTES[0].id, customColor: null }
  }
}
const colorPrefs = loadColorPrefs()
const saveColorPrefs = (p: ColorPrefs) => localStorage.setItem(COLORS_KEY, JSON.stringify(p))

/** Parent settings, kept on the device. */
export interface Settings {
  /** Pencil prediction look-ahead in ms (0 = off). */
  predictionMs: number
  showPerf: boolean
}

const SETTINGS_KEY = 'colorbook.settings'
const DEFAULT_SETTINGS: Settings = { predictionMs: 18, showPerf: false }

function loadSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') }
  } catch {
    return DEFAULT_SETTINGS
  }
}

/** Under "Måla": 'all' or a category id. */
export type GalleryFilter = string

interface BoardState {
  view: 'gallery' | 'paint'
  settings: Settings
  settingsOpen: boolean
  /** What the gallery shows; null = the start page. */
  section: SectionId | null
  openSection: (id: SectionId | null) => void
  galleryFilter: GalleryFilter
  /** Imported book whose pages the gallery shows (a "folder"), or null. */
  openBookId: string | null
  setOpenBook: (id: string | null) => void
  tool: Tool
  /** Sticker with the transform handles (sticker tool only). */
  selectedSticker: string | null
  color: string
  paletteId: string
  customColor: string | null
  sizeIndex: number
  insideLines: boolean
  pageId: string
  canUndo: boolean
  canRedo: boolean
  /** Bumped to ask the board to re-fit the page to the screen. */
  viewResetTick: number
  /** Object URLs of saved-painting thumbnails, by page id; the last changed painting is last. */
  thumbs: Record<string, string>
  /** Bottom tool bar collapsed to a small button, for more drawing room. */
  toolbarHidden: boolean
  setToolbarHidden: (hidden: boolean) => void
  /** Top menu bar collapsed to a small button. */
  topBarHidden: boolean
  setTopBarHidden: (hidden: boolean) => void
  setTool: (tool: Tool) => void
  selectSticker: (id: string | null) => void
  setColor: (color: string) => void
  setPalette: (id: string) => void
  /** Pick any colour (free colour picker); remembered as the custom swatch. */
  setCustomColor: (color: string) => void
  setSizeIndex: (i: number) => void
  toggleInsideLines: () => void
  /**
   * The same for free drawings, but off until the child wants to colour: then what is
   * painted stays inside (and never covers) the lines they have drawn.
   */
  colorInside: boolean
  setColorInside: (on: boolean) => void
  /** Which fun brush the magic tool uses. */
  magicBrush: MagicBrush
  /** Pick a fun brush (also selects the magic tool). */
  setMagicBrush: (b: MagicBrush) => void
  /** Draw everything mirrored around the page's vertical centre too. */
  mirror: boolean
  toggleMirror: () => void
  /** Open a page in the painter. */
  openPage: (id: string) => void
  /** Drawing guide shown over a blank paper (null = none). */
  guide: { id: string; step: number } | null
  /** Show the guide's lines faintly on the paper, to draw over. */
  guideGhost: boolean
  /** Guide panel shrunk to a small button. */
  guideSmall: boolean
  setGuideSmall: (small: boolean) => void
  /** Open a new blank paper with this guide. */
  startGuide: (guideId: string) => void
  setGuideStep: (step: number) => void
  /** Bumped to show (and read) the current step again. */
  guideReplay: number
  replayGuide: () => void
  closeGuide: () => void
  /** "Klar!": close the guide and offer the next letter or digit, or to colour the drawing. */
  finishGuide: () => void
  /** Guide just finished, while the "what now?" card shows. */
  guideFinished: string | null
  dismissFinished: () => void
  /** Back to step 1 of the drawing's guide (also after it was closed); nothing if it has none. */
  restartGuide: () => void
  setGuideGhost: (on: boolean) => void
  /** Read the guide's steps aloud (kept on the device). */
  guideSound: boolean
  setGuideSound: (on: boolean) => void
  /** Paint by numbers (see numberGame.ts): the open page's areas, and which are painted. */
  numberSpots: NumberSpot[]
  numberDone: boolean[]
  /** Chosen colour, as an index (number - 1). */
  numberChoice: number
  /** The number of an area tapped with the wrong colour; tick makes each hint new. */
  numberHint: { index: number; tick: number } | null
  /** The last area was just painted. */
  numberFinished: boolean
  showGallery: () => void
  updateSettings: (patch: Partial<Settings>) => void
  setSettingsOpen: (open: boolean) => void
  setGalleryFilter: (f: GalleryFilter) => void
  /** Chosen format for new blank papers (kept on the device); null = A4 as the iPad is held. */
  paperFormat: PaperFormat | null
  setPaperFormat: (format: PaperFormat) => void
  setHistory: (canUndo: boolean, canRedo: boolean) => void
  resetView: () => void
  setThumb: (pageId: string, blob: Blob) => void
  /** Forget saved-painting thumbnails (their paintings were deleted). */
  removeThumbs: (pageIds: string[]) => void
  /** Imported coloring books and their pages (gallery order). */
  books: LibraryBook[]
  importedPages: Page[]
  setLibrary: (books: LibraryBook[], importedPages: Page[]) => void
}

export interface LibraryBook {
  id: string
  title: string
  pageCount: number
}

/** Picking a colour with a tool that has none (eraser, blend, stickers) switches to the pen. */
const toolForColor = (tool: Tool): Tool =>
  tool === 'eraser' || tool === 'blend' || tool === 'sticker' ? 'pen' : tool

const GUIDE_SOUND_KEY = 'colorbook.guideSound'

const PAPER_KEY = 'colorbook.paper'
const savedPaper = localStorage.getItem(PAPER_KEY)

const LAST_PAGE_KEY = 'colorbook.lastPage'
const lastPage = localStorage.getItem(LAST_PAGE_KEY)

export const useBoard = create<BoardState>()((set) => ({
  view: 'gallery',
  settings: loadSettings(),
  settingsOpen: false,
  section: null,
  openSection: (section) => set({ section, galleryFilter: 'all', openBookId: null }),
  galleryFilter: 'all',
  openBookId: null,
  setOpenBook: (openBookId) => set({ openBookId }),
  tool: 'pen',
  selectedSticker: null,
  color: paletteById(colorPrefs.paletteId).colors[1],
  paletteId: colorPrefs.paletteId,
  customColor: colorPrefs.customColor,
  sizeIndex: 2, // 36 px
  insideLines: true,
  pageId: isKnownPage(lastPage) ? lastPage : PAGES[0].id,
  canUndo: false,
  canRedo: false,
  viewResetTick: 0,
  thumbs: {},
  toolbarHidden: false,
  setToolbarHidden: (toolbarHidden) => set({ toolbarHidden }),
  topBarHidden: false,
  setTopBarHidden: (topBarHidden) => set({ topBarHidden }),
  setTool: (tool) => set((s) => ({ tool, selectedSticker: tool === 'sticker' ? s.selectedSticker : null })),
  selectSticker: (selectedSticker) => set({ selectedSticker }),
  setColor: (color) =>
    set((s) => ({ color, tool: toolForColor(s.tool) })),
  setPalette: (paletteId) =>
    set((s) => {
      saveColorPrefs({ paletteId, customColor: s.customColor })
      return { paletteId }
    }),
  setCustomColor: (customColor) =>
    set((s) => {
      saveColorPrefs({ paletteId: s.paletteId, customColor })
      return { customColor, color: customColor, tool: toolForColor(s.tool) }
    }),
  setSizeIndex: (sizeIndex) => set({ sizeIndex }),
  colorInside: false,
  setColorInside: (colorInside) => set({ colorInside }),
  toggleInsideLines: () => set((s) => ({ insideLines: !s.insideLines })),
  magicBrush: 'rainbow',
  setMagicBrush: (magicBrush) => set({ magicBrush, tool: 'magic', selectedSticker: null }),
  mirror: false,
  toggleMirror: () => set((s) => ({ mirror: !s.mirror })),
  openPage: (pageId) => {
    localStorage.setItem(LAST_PAGE_KEY, pageId)
    // A drawing started from a guide continues on the step where the child left it.
    set((s) => ({
      pageId,
      view: 'paint',
      selectedSticker: null,
      guide: savedGuide(pageId),
      guideSmall: false,
      guideFinished: null,
      // Filled in when the page has loaded; the same page is not loaded again.
      ...(pageId === s.pageId ? {} : { numberSpots: [], numberDone: [], colorInside: false }),
      numberChoice: 0,
      numberHint: null,
      numberFinished: false,
    }))
  },
  guide: null,
  guideGhost: true,
  guideSmall: false,
  setGuideSmall: (guideSmall) => set({ guideSmall }),
  startGuide: (guideId) => {
    // Letters and digits are written on ruled paper.
    const pageId = newFreePageId(guideById(guideId)?.paper)
    localStorage.setItem(LAST_PAGE_KEY, pageId)
    const guide = { id: guideId, step: 0 }
    saveGuide(pageId, guide)
    set({
      pageId,
      view: 'paint',
      selectedSticker: null,
      guide,
      guideSmall: false,
      guideFinished: null,
      colorInside: false,
    })
  },
  setGuideStep: (step) =>
    set((s) => {
      if (!s.guide) return {}
      const guide = { ...s.guide, step }
      saveGuide(s.pageId, guide)
      return { guide }
    }),
  guideReplay: 0,
  replayGuide: () => set((s) => ({ guideReplay: s.guideReplay + 1 })),
  closeGuide: () =>
    set((s) => {
      if (s.guide) saveGuide(s.pageId, { ...s.guide, closed: true })
      return { guide: null }
    }),
  finishGuide: () =>
    set((s) => {
      if (!s.guide) return {}
      saveGuide(s.pageId, { ...s.guide, closed: true })
      return { guide: null, guideFinished: s.guide.id }
    }),
  guideFinished: null,
  dismissFinished: () => set({ guideFinished: null }),
  restartGuide: () =>
    set((s) => {
      const id = s.guide?.id ?? originalGuideId(s.pageId)
      if (!id) return {}
      const guide = { id, step: 0 }
      saveGuide(s.pageId, guide)
      return { guide, guideSmall: false, guideReplay: s.guideReplay + 1 }
    }),
  setGuideGhost: (guideGhost) => set({ guideGhost }),
  guideSound: localStorage.getItem(GUIDE_SOUND_KEY) !== 'off',
  setGuideSound: (guideSound) => {
    localStorage.setItem(GUIDE_SOUND_KEY, guideSound ? 'on' : 'off')
    set({ guideSound })
  },
  numberSpots: [],
  numberDone: [],
  numberChoice: 0,
  numberHint: null,
  numberFinished: false,
  showGallery: () => set({ view: 'gallery' }),
  updateSettings: (patch) =>
    set((s) => {
      const settings = { ...s.settings, ...patch }
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      return { settings }
    }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setGalleryFilter: (galleryFilter) => set({ galleryFilter, openBookId: null }),
  paperFormat: PAPER_FORMATS.find((f) => f.id === savedPaper)?.id ?? null,
  setPaperFormat: (paperFormat) => {
    localStorage.setItem(PAPER_KEY, paperFormat)
    set({ paperFormat })
  },
  setHistory: (canUndo, canRedo) => set({ canUndo, canRedo }),
  resetView: () => set((s) => ({ viewResetTick: s.viewResetTick + 1 })),
  setThumb: (pageId, blob) =>
    set((s) => {
      const { [pageId]: old, ...others } = s.thumbs
      if (old) URL.revokeObjectURL(old)
      return { thumbs: { ...others, [pageId]: URL.createObjectURL(blob) } }
    }),
  removeThumbs: (pageIds) =>
    set((s) => {
      const thumbs = { ...s.thumbs }
      for (const id of pageIds) {
        if (thumbs[id]) URL.revokeObjectURL(thumbs[id])
        delete thumbs[id]
      }
      return { thumbs }
    }),
  books: [],
  importedPages: [],
  setLibrary: (books, importedPages) =>
    set((s) => ({
      books,
      importedPages,
      // Close a folder whose book was deleted.
      openBookId: books.some((b) => b.id === s.openBookId) ? s.openBookId : null,
    })),
}))
