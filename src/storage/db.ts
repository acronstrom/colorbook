import Dexie, { type EntityTable } from 'dexie'
import type { Sticker } from '../engine/types'

/** One saved painting per page (the colour layer only; the line art comes from the page). */
export interface Painting {
  pageId: string
  /** Transparent PNG of the colour layer, as big as the page (pageBoxOf). */
  paint: Blob
  /** Small JPEG of the finished picture, for the page picker. */
  thumb: Blob
  /** Added later; missing on paintings saved before stickers existed. */
  stickers?: Sticker[]
  /** Free drawings that have been coloured: the child's own outlines (alpha PNG). */
  lines?: Blob
  updatedAt: number
}

/** A coloring book the parent imported (PDF or images). Kept on this device only. */
export interface Book {
  id: string
  title: string
  pageCount: number
  createdAt: number
}

/** One imported page, already cleaned up to square line art. */
export interface BookPage {
  /** Page id used everywhere else: `bok-<bookId>-<index>`. */
  id: string
  bookId: string
  index: number
  /** PAGE_SIZE × PAGE_SIZE PNG. */
  image: Blob
  /** Small JPEG for the gallery card. */
  thumb: Blob
}

export const db = new Dexie('colorbook') as Dexie & {
  paintings: EntityTable<Painting, 'pageId'>
  books: EntityTable<Book, 'id'>
  bookPages: EntityTable<BookPage, 'id'>
}

db.version(1).stores({
  // primary key, then indexed fields (blobs are stored but not indexed)
  paintings: 'pageId, updatedAt',
})
db.version(2).stores({
  paintings: 'pageId, updatedAt',
  books: 'id, createdAt',
  bookPages: 'id, bookId',
})

/** Load every thumbnail (not the big paint layers) for the page picker, last changed last. */
export async function loadThumbs(): Promise<Record<string, Blob>> {
  const out: Record<string, Blob> = {}
  await db.paintings.orderBy('updatedAt').each((p) => {
    out[p.pageId] = p.thumb
  })
  return out
}
