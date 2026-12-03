import Dexie, { type EntityTable } from 'dexie'
import type { Sticker } from '../engine/types'

/** One saved painting per page (the colour layer only; the line art comes from the page). */
export interface Painting {
  pageId: string
  /** Transparent PNG of the colour layer, PAGE_SIZE × PAGE_SIZE. */
  paint: Blob
  /** Small JPEG of the finished picture, for the page picker. */
  thumb: Blob
  /** Added later; missing on paintings saved before stickers existed. */
  stickers?: Sticker[]
  updatedAt: number
}

export const db = new Dexie('colorbook') as Dexie & {
  paintings: EntityTable<Painting, 'pageId'>
}

db.version(1).stores({
  // primary key, then indexed fields (blobs are stored but not indexed)
  paintings: 'pageId, updatedAt',
})

/** Load every thumbnail (not the big paint layers) for the page picker. */
export async function loadThumbs(): Promise<Record<string, Blob>> {
  const out: Record<string, Blob> = {}
  await db.paintings.each((p) => {
    out[p.pageId] = p.thumb
  })
  return out
}
