import { PAGE_SIZE } from '../engine/regions'
import { db } from './db'
import { importedPageId, loadLibrary, newBookId } from './library'

export type ImportProgress = (done: number, total: number) => void

/** Lighter than this counts as paper: removes scan noise and the off-white paper tint. */
const PAPER_LUMINANCE = 215
const THUMB_SIZE = 256

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

const toBlob = (c: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), type, quality),
  )

/**
 * Turn any picture into a page the painter can use: colours dropped to grey,
 * near-white pushed to pure white, white margins trimmed, then centred on a
 * square PAGE_SIZE canvas.
 */
async function toLineArt(source: CanvasImageSource, w: number, h: number) {
  const S = PAGE_SIZE
  // 1. Clean up at (at most) page resolution.
  const k = Math.min(1, S / Math.max(w, h))
  const w0 = Math.max(1, Math.round(w * k))
  const h0 = Math.max(1, Math.round(h * k))
  const work = canvas(w0, h0)
  const wctx = work.getContext('2d', { willReadFrequently: true })!
  wctx.fillStyle = '#fff'
  wctx.fillRect(0, 0, w0, h0)
  wctx.drawImage(source, 0, 0, w0, h0)
  const img = wctx.getImageData(0, 0, w0, h0)
  const d = img.data
  let minX = w0
  let minY = h0
  let maxX = -1
  let maxY = -1
  for (let y = 0, i = 0; y < h0; y++) {
    for (let x = 0; x < w0; x++, i += 4) {
      let l = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114
      if (l > PAPER_LUMINANCE) l = 255
      else {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
      d[i] = d[i + 1] = d[i + 2] = l
      d[i + 3] = 255
    }
  }
  wctx.putImageData(img, 0, 0)

  // 2. Trim the white margins (keep a little air), fit into the square page.
  if (maxX < 0) {
    minX = minY = 0
    maxX = w0 - 1
    maxY = h0 - 1
  }
  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.03)
  const sx = Math.max(0, minX - pad)
  const sy = Math.max(0, minY - pad)
  const sw = Math.min(w0, maxX + 1 + pad) - sx
  const sh = Math.min(h0, maxY + 1 + pad) - sy
  const c = canvas(S, S)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, S, S)
  ctx.imageSmoothingQuality = 'high'
  const scale = Math.min(S / sw, S / sh)
  const dw = sw * scale
  const dh = sh * scale
  ctx.drawImage(work, sx, sy, sw, sh, (S - dw) / 2, (S - dh) / 2, dw, dh)
  work.width = work.height = 0

  const t = canvas(THUMB_SIZE, THUMB_SIZE)
  const tctx = t.getContext('2d')!
  tctx.imageSmoothingQuality = 'high'
  tctx.drawImage(c, 0, 0, THUMB_SIZE, THUMB_SIZE)
  const [image, thumb] = await Promise.all([toBlob(c, 'image/png'), toBlob(t, 'image/jpeg', 0.85)])
  c.width = c.height = 0 // free the memory right away (iPad Safari is strict)
  return { image, thumb }
}

/** Renders the pages of one PDF, one at a time. */
async function* pdfPages(file: File) {
  // Loaded only when importing: pdf.js is big. Legacy build = works on older iPadOS too.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const { default: workerUrl } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    const doc = await task.promise
    yield doc.numPages
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: PAGE_SIZE / Math.max(base.width, base.height) })
      const c = canvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
      await page.render({ canvas: c, viewport, background: '#ffffff' }).promise
      page.cleanup()
      yield c
    }
  } finally {
    await task.destroy()
  }
}

/** Store one page right away, so a long import keeps what it has done if it stops. */
async function savePage(bookId: string, index: number, source: CanvasImageSource, w: number, h: number) {
  const { image, thumb } = await toLineArt(source, w, h)
  await db.bookPages.put({ id: importedPageId(bookId, index), bookId, index, image, thumb })
}

const titleOf = (name: string) => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 40)

/**
 * Import PDFs and/or pictures. Each PDF becomes a book; the pictures picked together
 * become one book. Returns how many pages were added.
 */
export async function importFiles(files: File[], onProgress: ImportProgress): Promise<number> {
  const pdfs = files.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
  const images = files.filter((f) => f.type.startsWith('image/'))
  let added = 0

  try {
    for (const file of pdfs) {
      const bookId = newBookId()
      await db.books.put({ id: bookId, title: titleOf(file.name), pageCount: 0, createdAt: Date.now() })
      let total = 0
      let index = 0
      for await (const item of pdfPages(file)) {
        if (typeof item === 'number') {
          total = item
          onProgress(0, total)
          continue
        }
        await savePage(bookId, index, item, item.width, item.height)
        item.width = item.height = 0
        index++
        added++
        await db.books.update(bookId, { pageCount: index })
        onProgress(index, total)
      }
    }

    if (images.length > 0) {
      const bookId = newBookId()
      const title = images.length === 1 ? titleOf(images[0].name) : 'Mina bilder'
      await db.books.put({ id: bookId, title, pageCount: 0, createdAt: Date.now() })
      onProgress(0, images.length)
      for (const [index, file] of images.entries()) {
        const bmp = await createImageBitmap(file)
        await savePage(bookId, index, bmp, bmp.width, bmp.height)
        bmp.close()
        added++
        await db.books.update(bookId, { pageCount: index + 1 })
        onProgress(index + 1, images.length)
      }
    }
  } finally {
    // Drop books that ended up empty (e.g. an unreadable PDF), then show what we got.
    const empty = await db.books.filter((b) => b.pageCount === 0).primaryKeys()
    await db.books.bulkDelete(empty)
    await loadLibrary()
  }
  return added
}
