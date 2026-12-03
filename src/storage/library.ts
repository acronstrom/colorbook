import { PAGES, importedPageId, isImportedPage, setImportedPages, type Page } from '../pages'
import { useBoard } from '../store'
import { db } from './db'

/** Object URLs of the gallery thumbnails of imported pages (revoked on reload). */
let thumbUrls: string[] = []

/** Read the imported books from the device and publish them to the app. */
export async function loadLibrary() {
  const books = await db.books.orderBy('createdAt').toArray()
  const records = await db.bookPages.toArray()
  for (const u of thumbUrls) URL.revokeObjectURL(u)
  thumbUrls = []

  const pages: Page[] = []
  for (const book of books) {
    const own = records.filter((r) => r.bookId === book.id).sort((a, b) => a.index - b.index)
    for (const r of own) {
      const thumbUrl = URL.createObjectURL(r.thumb)
      thumbUrls.push(thumbUrl)
      pages.push({
        id: r.id,
        title: own.length > 1 ? `${book.title} ${r.index + 1}` : book.title,
        category: 'bocker',
        bookId: book.id,
        pageNumber: r.index + 1,
        url: '', // full image is read from the database when the page is opened
        thumbUrl,
      })
    }
  }
  setImportedPages(pages)
  useBoard
    .getState()
    .setLibrary(books.map(({ id, title, pageCount }) => ({ id, title, pageCount })), pages)
}

/** Object URL of an imported page's full line art (caller revokes it), or null if gone. */
export async function importedPageUrl(pageId: string): Promise<string | null> {
  const rec = await db.bookPages.get(pageId)
  return rec ? URL.createObjectURL(rec.image) : null
}

/** Delete a book, its pages and every painting made on them. */
export async function deleteBook(bookId: string) {
  const pageIds = (await db.bookPages.where('bookId').equals(bookId).primaryKeys()) as string[]
  await db.transaction('rw', db.books, db.bookPages, db.paintings, async () => {
    await db.bookPages.bulkDelete(pageIds)
    await db.paintings.bulkDelete(pageIds)
    await db.books.delete(bookId)
  })
  const st = useBoard.getState()
  st.removeThumbs(pageIds)
  if (pageIds.includes(st.pageId)) useBoard.setState({ pageId: PAGES[0].id })
  await loadLibrary()
}

/** Give a book a new name (blank names are ignored). */
export async function renameBook(bookId: string, title: string) {
  const name = title.trim().slice(0, 40)
  if (!name) return
  await db.books.update(bookId, { title: name })
  await loadLibrary()
}

export const newBookId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export { importedPageId, isImportedPage }
