import type { PaintEngine } from '../engine/PaintEngine'
import { pageById } from '../pages'
import { useBoard } from '../store'
import { db, loadThumbs } from './db'

/** Save this long after the last change (strokes keep coming while a child paints). */
const SAVE_DELAY_MS = 1200

/**
 * Autosave for the engine:
 *  - debounced save after every committed change,
 *  - immediate save before switching page and when the app is hidden,
 *  - restores the saved colour layer when a page is opened.
 */
export class Persistence {
  private currentPageId: string | null = null
  private savedRevision = 0
  private loading = false
  private timer = 0
  private inFlight: Promise<void> = Promise.resolve()

  private readonly engine: PaintEngine

  constructor(engine: PaintEngine) {
    this.engine = engine
  }

  /** Wire up listeners; returns a cleanup function. */
  start() {
    const unsubscribe = this.engine.subscribe((kind) => {
      if ((kind === 'history' || kind === 'stickers') && this.isDirty()) this.schedule()
    })
    const onHide = () => {
      if (document.visibilityState === 'hidden') void this.flush()
    }
    const onPageHide = () => void this.flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)

    // Ask Safari not to evict our data (granted more readily for home-screen apps).
    void navigator.storage?.persist?.().catch(() => {})

    void loadThumbs().then((thumbs) => {
      for (const [id, blob] of Object.entries(thumbs)) useBoard.getState().setThumb(id, blob)
    })

    return () => {
      unsubscribe()
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
      clearTimeout(this.timer)
    }
  }

  /** Save the current page (if needed), then load `pageId` with its saved painting. */
  async openPage(pageId: string) {
    await this.flush()
    this.loading = true
    this.currentPageId = pageId
    try {
      const saved = await db.paintings.get(pageId)
      if (this.currentPageId !== pageId) return // a newer openPage won
      await this.engine.loadPage(pageById(pageId).url, saved?.paint, saved?.stickers)
      if (this.currentPageId === pageId) this.savedRevision = this.engine.revision
    } finally {
      if (this.currentPageId === pageId) this.loading = false
    }
  }

  /** Save now if there are unsaved changes; resolves when everything is on disk. */
  async flush() {
    clearTimeout(this.timer)
    this.timer = 0
    if (this.isDirty()) this.inFlight = this.inFlight.then(() => this.save())
    await this.inFlight
  }

  private isDirty() {
    return (
      !this.loading &&
      this.currentPageId !== null &&
      this.engine.isReady &&
      this.engine.revision !== this.savedRevision
    )
  }

  private schedule() {
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => void this.flush(), SAVE_DELAY_MS)
  }

  private async save() {
    if (!this.isDirty()) return
    // Capture page + revision first: toBlob snapshots the pixels at call time.
    const pageId = this.currentPageId!
    const revision = this.engine.revision
    const stickers = this.engine.stickers.map((st) => ({ ...st }))
    try {
      const [paint, thumb] = await Promise.all([
        this.engine.exportPaintBlob(),
        this.engine.exportThumbBlob(),
      ])
      await db.paintings.put({ pageId, paint, thumb, stickers, updatedAt: Date.now() })
      if (this.currentPageId === pageId) this.savedRevision = revision
      useBoard.getState().setThumb(pageId, thumb)
    } catch (err) {
      console.error('Kunde inte spara målningen', err)
    }
  }
}
