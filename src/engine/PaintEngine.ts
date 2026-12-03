import { getStroke, type StrokeOptions } from 'perfect-freehand'
import {
  PAGE_SIZE,
  buildRegionMap,
  buildRegionMask,
  regionAt,
  type RegionMap,
  type RegionMask,
} from './regions'
import { STICKER_SIZE, drawSticker } from './stickers'
import type { Sticker, StrokeStyle } from './types'

type Box = { x: number; y: number; w: number; h: number }
type Patch = { x: number; y: number; before: ImageData; after: ImageData }
/**
 * paint  – committed colour changed
 * live   – the stroke in progress changed (tail path or frozen chunks)
 * stroke – a stroke started or ended (view should (re)configure mask/grain/colour)
 * page   – new page loaded
 * history – undo/redo availability changed
 * stickers – stickers added, moved or removed
 */
export type ChangeKind = 'paint' | 'live' | 'stroke' | 'page' | 'history' | 'stickers'

interface ActiveStroke {
  style: StrokeStyle
  points: number[][]
  /** Event timestamp (ms, same clock as performance.now()) per point. */
  times: number[]
  /** Latest native predicted points (getPredictedEvents), if the browser has them. */
  predicted: number[][]
  mask: RegionMask | null
  /** Index of the first point of the not-yet-frozen tail (includes overlap). */
  tailStart: number
  /** Everything this stroke touched; becomes the undo patch. */
  dirty: Box | null
}

/** Public view of the active stroke, for the renderer. */
export interface ActiveStrokeInfo {
  tool: StrokeStyle['tool']
  color: string
  mask: RegionMask | null
}

export interface EngineStats {
  /** Rolling average of per-frame stroke render time (ms). */
  renderMs: number
  /** Points received per second during the last stroke. */
  pointsPerSec: number
  /** Frames rendered per second during the last stroke. */
  fps: number
  /** How far ahead (page px) the last frame drew the predicted stroke. */
  predictedPx: number
}

/** Use the pen's speed over this window to extrapolate. */
const VELOCITY_WINDOW_MS = 24
/** Stop predicting when no new sample arrived for this long (pen has stopped). */
const STALE_MS = 40

const MAX_HISTORY_BYTES = 150 * 1024 * 1024
/** Freeze the tail into the bitmap once it has this many points. */
const CHUNK_POINTS = 16
const MASK_CACHE_SIZE = 8

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

/** canvas.toBlob snapshots the pixels synchronously, so later drawing can't leak in. */
function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export misslyckades'))), type, quality),
  )
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Kunde inte ladda ${url}`))
    img.src = url
  })
}

function union(a: Box | null, b: Box): Box {
  if (!a) return b
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }
}

function intersect(a: Box, b: Box): Box | null {
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  const x2 = Math.min(a.x + a.w, b.x + b.w)
  const y2 = Math.min(a.y + a.h, b.y + b.h)
  return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null
}

function outlineBox(outline: number[][], pad: number): Box | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of outline) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const x = Math.max(0, Math.floor(minX - pad))
  const y = Math.max(0, Math.floor(minY - pad))
  const x2 = Math.min(PAGE_SIZE, Math.ceil(maxX + pad))
  const y2 = Math.min(PAGE_SIZE, Math.ceil(maxY + pad))
  return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null
}

/** perfect-freehand outline → smooth Path2D (quadratic curves through midpoints). */
function outlineToPath(outline: number[][]): Path2D {
  const path = new Path2D()
  const len = outline.length
  path.moveTo(outline[0][0], outline[0][1])
  for (let i = 0; i < len; i++) {
    const [x0, y0] = outline[i]
    const [x1, y1] = outline[(i + 1) % len]
    path.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
  }
  path.closePath()
  return path
}

/**
 * Low streamline = little lag behind the pencil. Pressure is never simulated:
 * the stroke is drawn in chunks, and simulated pressure would jump at the joins.
 */
function strokeOptions(style: StrokeStyle, last: boolean): StrokeOptions {
  switch (style.tool) {
    case 'pen':
      return { size: style.size, thinning: style.pointerType === 'pen' ? 0.5 : 0, smoothing: 0.5, streamline: 0.12, simulatePressure: false, last }
    case 'crayon':
      return { size: style.size, thinning: 0.15, smoothing: 0.5, streamline: 0.12, simulatePressure: false, last }
    case 'eraser':
      return { size: style.size * 1.4, thinning: 0, smoothing: 0.5, streamline: 0.12, simulatePressure: false, last }
  }
}

/**
 * Owns the bitmaps (paint, live stroke, line art) and all drawing logic.
 * Knows nothing about Konva/React: it reports changes through a listener.
 *
 * A stroke in progress is split in two:
 *  - frozen chunks, rasterised once into `live` (masked, solid colour), and
 *  - a short vector `tail` (the last ~16 points) that the view redraws every frame.
 * Per-frame cost is therefore constant, no matter how long the stroke gets.
 */
export class PaintEngine {
  readonly size = PAGE_SIZE
  /** All committed colour. */
  readonly paint = makeCanvas(PAGE_SIZE, PAGE_SIZE)
  /** Frozen chunks of the stroke in progress (solid colour, already masked). */
  readonly live = makeCanvas(PAGE_SIZE, PAGE_SIZE)
  /** Rasterised line art, shown on top of everything. */
  readonly lineArt = makeCanvas(PAGE_SIZE, PAGE_SIZE)
  /** Alpha-only paper grain used by the crayon (applied with destination-in). */
  readonly grain = makeGrain()
  /** Vector outline of the unfrozen end of the stroke in progress. */
  tail: Path2D | null = null
  readonly stats: EngineStats = { renderMs: 0, pointsPerSec: 0, fps: 0, predictedPx: 0 }
  /**
   * Draw the stroke this many ms ahead of the pen (0 = off). Only the vector tail
   * is extended; frozen chunks and the saved painting use real samples only.
   */
  predictionMs = 18

  setPredictionMs(ms: number) {
    this.predictionMs = Math.max(0, Math.min(50, ms))
  }

  /**
   * Bumped on every committed change to the painting (stroke, fill, undo, redo, clear).
   * Persistence compares it with the last saved revision.
   */
  revision = 0

  /** Stickers on the current page (drawn above the line art). */
  stickers: Sticker[] = []

  private listeners = new Set<(kind: ChangeKind) => void>()
  private readonly snapshot = makeCanvas(PAGE_SIZE, PAGE_SIZE)
  private readonly paintCtx = this.paint.getContext('2d')!
  private readonly liveCtx = this.live.getContext('2d')!
  private readonly snapshotCtx = this.snapshot.getContext('2d')!
  private regions: RegionMap | null = null
  private masks = new Map<number, RegionMask>()
  private stroke: ActiveStroke | null = null
  private undoStack: Patch[] = []
  private redoStack: Patch[] = []
  private loadToken = 0
  private raf = 0
  private strokeStartTime = 0
  private frameCount = 0
  private settleTimer = 0

  /** Listen for changes; returns an unsubscribe function. */
  subscribe(fn: (kind: ChangeKind) => void) {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private onChange(kind: ChangeKind) {
    for (const fn of this.listeners) fn(kind)
  }

  get canUndo() { return this.undoStack.length > 0 }
  get canRedo() { return this.redoStack.length > 0 }
  get isReady() { return this.regions !== null }
  get activeStroke(): ActiveStrokeInfo | null {
    const s = this.stroke
    return s ? { tool: s.style.tool, color: s.style.color, mask: s.mask } : null
  }

  /** Load a page's line art, optionally restoring a saved paint layer (PNG). */
  async loadPage(url: string, savedPaint?: Blob | null, savedStickers: Sticker[] = []) {
    const token = ++this.loadToken
    this.regions = null
    const [img, saved] = await Promise.all([
      loadImage(url),
      savedPaint ? createImageBitmap(savedPaint).catch(() => null) : null,
    ])
    if (token !== this.loadToken) {
      saved?.close()
      return
    }
    const S = PAGE_SIZE

    // Read the page as "ink on paper": darkness becomes alpha, white becomes transparent.
    // So white fills in SVGs (shapes overlapping each other) and PNGs with a white
    // background both work. Done on a CPU-backed scratch canvas; the displayed
    // canvases stay GPU-backed.
    const scratch = makeCanvas(S, S).getContext('2d', { willReadFrequently: true })!
    scratch.fillStyle = '#fff'
    scratch.fillRect(0, 0, S, S)
    scratch.drawImage(img, 0, 0, S, S)
    const ink = scratch.getImageData(0, 0, S, S)
    const d = ink.data
    for (let i = 0; i < d.length; i += 4) {
      const luminance = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114
      // Black with alpha = darkness reproduces the original grey level over white paper.
      d[i] = d[i + 1] = d[i + 2] = 0
      d[i + 3] = 255 - luminance
    }
    this.lineArt.getContext('2d')!.putImageData(ink, 0, 0)
    this.regions = buildRegionMap(ink)

    this.masks.clear()
    this.stroke = null
    this.tail = null
    this.paintCtx.clearRect(0, 0, S, S)
    if (saved) {
      this.paintCtx.drawImage(saved, 0, 0, S, S)
      saved.close()
    }
    this.liveCtx.clearRect(0, 0, S, S)
    this.stickers = savedStickers.map((st) => ({ ...st }))
    this.undoStack = []
    this.redoStack = []
    this.onChange('page')
    this.onChange('stickers')
    this.onChange('history')
  }

  // ---------- strokes ----------

  beginStroke(x: number, y: number, pressure: number, style: StrokeStyle, time = performance.now()) {
    if (!this.regions) return
    this.snapshotCtx.clearRect(0, 0, PAGE_SIZE, PAGE_SIZE)
    this.snapshotCtx.drawImage(this.paint, 0, 0)
    const mask = style.insideLines && style.tool !== 'eraser' ? this.maskAt(x, y) : null
    this.stroke = {
      style,
      points: [[x, y, pressure]],
      times: [time],
      predicted: [],
      mask,
      tailStart: 0,
      dirty: null,
    }
    this.strokeStartTime = performance.now()
    this.frameCount = 0
    this.onChange('stroke')
    this.renderFrame()
  }

  /**
   * Queue samples (with their event timestamps) and optionally the browser's own
   * predicted points. Rendering happens at most once per animation frame.
   */
  addPoints(points: number[][], times: number[], predicted: number[][] = []) {
    const s = this.stroke
    if (!s || points.length === 0) return
    s.points.push(...points)
    s.times.push(...times)
    s.predicted = predicted
    this.requestFrame()
  }

  private requestFrame() {
    if (!this.raf) this.raf = requestAnimationFrame(() => {
      this.raf = 0
      this.renderFrame()
    })
  }

  endStroke() {
    const s = this.stroke
    if (!s) return
    this.cancelFrame()
    this.freeze(s, s.points.slice(s.tailStart))
    this.tail = null

    const d = s.dirty
    if (d) {
      if (s.style.tool !== 'eraser') {
        if (s.style.tool === 'crayon') this.applyGrain(d)
        this.paintCtx.drawImage(this.live, d.x, d.y, d.w, d.h, d.x, d.y, d.w, d.h)
        this.liveCtx.clearRect(d.x, d.y, d.w, d.h)
      }
      this.pushPatch({
        x: d.x,
        y: d.y,
        before: this.snapshotCtx.getImageData(d.x, d.y, d.w, d.h),
        after: this.paintCtx.getImageData(d.x, d.y, d.w, d.h),
      })
    }

    const secs = Math.max((performance.now() - this.strokeStartTime) / 1000, 0.001)
    this.stats.pointsPerSec = Math.round(s.points.length / secs)
    this.stats.fps = Math.round(this.frameCount / secs)
    this.stroke = null
    this.onChange('paint')
    this.onChange('stroke')
  }

  /** Abort the stroke (e.g. a finger stroke that turned into a pinch). */
  cancelStroke() {
    const s = this.stroke
    if (!s) return
    this.cancelFrame()
    if (s.style.tool === 'eraser') {
      this.paintCtx.clearRect(0, 0, PAGE_SIZE, PAGE_SIZE)
      this.paintCtx.drawImage(this.snapshot, 0, 0)
    } else if (s.dirty) {
      this.liveCtx.clearRect(s.dirty.x, s.dirty.y, s.dirty.w, s.dirty.h)
    }
    this.tail = null
    this.stroke = null
    this.onChange('paint')
    this.onChange('stroke')
  }

  private cancelFrame() {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    clearTimeout(this.settleTimer)
  }

  private renderFrame() {
    const s = this.stroke
    if (!s) return
    const t0 = performance.now()

    if (s.points.length - s.tailStart >= CHUNK_POINTS) {
      const end = s.points.length
      this.freeze(s, s.points.slice(s.tailStart, end))
      s.tailStart = this.overlapStart(s, end - 1)
    }

    const prediction = this.predict(s)
    const tailPoints = s.points.slice(s.tailStart)
    const outline = getStroke(
      prediction.length ? tailPoints.concat(prediction) : tailPoints,
      strokeOptions(s.style, false),
    )
    // If the pen stops, no more events arrive: redraw once without the guess so
    // the stroke doesn't stay drawn past the pen tip.
    clearTimeout(this.settleTimer)
    if (prediction.length) this.settleTimer = window.setTimeout(() => this.requestFrame(), STALE_MS + 5)
    this.tail = outline.length >= 3 ? outlineToPath(outline) : null
    if (this.tail) {
      const box = outlineBox(outline, 3)
      if (box) s.dirty = union(s.dirty, box)
    }

    this.frameCount++
    this.stats.renderMs = this.stats.renderMs * 0.9 + (performance.now() - t0) * 0.1
    this.onChange('live')
  }

  /**
   * Where the pen will be in `predictionMs`: the browser's own predicted events if
   * it has them (Chrome), else a linear extrapolation of the recent velocity
   * (Safari has no getPredictedEvents). Capped so sharp turns can't overshoot far.
   */
  private predict(s: ActiveStroke): number[][] {
    this.stats.predictedPx = 0
    if (this.predictionMs <= 0 || s.style.tool === 'eraser') return []
    const n = s.points.length
    const tLast = s.times[n - 1]
    if (n < 3 || performance.now() - tLast > STALE_MS) return []
    const [x1, y1, p1] = s.points[n - 1]

    if (s.predicted.length) {
      const [px, py] = s.predicted[s.predicted.length - 1]
      this.stats.predictedPx = Math.round(Math.hypot(px - x1, py - y1))
      return s.predicted
    }

    let k = n - 2
    while (k > 0 && tLast - s.times[k] < VELOCITY_WINDOW_MS) k--
    const dt = tLast - s.times[k]
    if (dt <= 0) return []
    const [x0, y0] = s.points[k]
    const vx = (x1 - x0) / dt
    const vy = (y1 - y0) / dt
    const speed = Math.hypot(vx, vy) // page px per ms
    if (speed < 0.05) return []

    const maxDist = 40 + s.style.size
    const h = Math.min(this.predictionMs, maxDist / speed)
    this.stats.predictedPx = Math.round(speed * h)
    return [1 / 3, 2 / 3, 1].map((f) => [x1 + vx * h * f, y1 + vy * h * f, p1])
  }

  /**
   * Walk back from `idx` until the overlap is longer than the brush, so the next
   * tail's round start cap fully covers the join with the frozen chunk.
   */
  private overlapStart(s: ActiveStroke, idx: number) {
    const minLen = s.style.size * 1.5
    let len = 0
    let i = idx
    while (i > 0 && (len < minLen || idx - i < 2)) {
      const [x0, y0] = s.points[i]
      const [x1, y1] = s.points[i - 1]
      len += Math.hypot(x0 - x1, y0 - y1)
      i--
    }
    return i
  }

  /** Rasterise a piece of the stroke for good (into `live`, or erase from `paint`). */
  private freeze(s: ActiveStroke, points: number[][]) {
    if (points.length === 0) return
    const outline = getStroke(points, strokeOptions(s.style, true))
    if (outline.length < 3) return
    let box = outlineBox(outline, 3)
    if (!box) return
    const path = outlineToPath(outline)

    if (s.style.tool === 'eraser') {
      s.dirty = union(s.dirty, box)
      const ctx = this.paintCtx
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fill(path)
      ctx.restore()
      this.onChange('paint')
      return
    }

    if (s.mask) {
      box = intersect(box, { x: s.mask.x, y: s.mask.y, w: s.mask.canvas.width, h: s.mask.canvas.height })
      if (!box) return
    }
    s.dirty = union(s.dirty, box)
    const ctx = this.liveCtx
    ctx.save()
    ctx.beginPath()
    ctx.rect(box.x, box.y, box.w, box.h)
    ctx.clip()
    ctx.fillStyle = s.style.color
    ctx.fill(path)
    if (s.mask) {
      // Re-masking already-masked pixels in the overlap is idempotent.
      ctx.globalCompositeOperation = 'destination-in'
      ctx.drawImage(s.mask.canvas, s.mask.x, s.mask.y)
    }
    ctx.restore()
  }

  private applyGrain(box: Box) {
    const ctx = this.liveCtx
    ctx.save()
    ctx.beginPath()
    ctx.rect(box.x, box.y, box.w, box.h)
    ctx.clip()
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = ctx.createPattern(this.grain, 'repeat')!
    ctx.fillRect(box.x, box.y, box.w, box.h)
    ctx.restore()
  }

  // ---------- fill ----------

  fill(x: number, y: number, color: string) {
    const mask = this.maskAt(x, y)
    if (!mask) return
    const { width: w, height: h } = mask.canvas
    const before = this.paintCtx.getImageData(mask.x, mask.y, w, h)

    const tmp = makeCanvas(w, h)
    const t = tmp.getContext('2d')!
    t.fillStyle = color
    t.fillRect(0, 0, w, h)
    t.globalCompositeOperation = 'destination-in'
    t.drawImage(mask.canvas, 0, 0)
    this.paintCtx.drawImage(tmp, mask.x, mask.y)

    this.pushPatch({ x: mask.x, y: mask.y, before, after: this.paintCtx.getImageData(mask.x, mask.y, w, h) })
    this.onChange('paint')
  }

  // ---------- history ----------

  undo() {
    if (this.stroke) return
    const p = this.undoStack.pop()
    if (!p) return
    this.paintCtx.putImageData(p.before, p.x, p.y)
    this.redoStack.push(p)
    this.revision++
    this.onChange('paint')
    this.onChange('history')
  }

  redo() {
    if (this.stroke) return
    const p = this.redoStack.pop()
    if (!p) return
    this.paintCtx.putImageData(p.after, p.x, p.y)
    this.undoStack.push(p)
    this.revision++
    this.onChange('paint')
    this.onChange('history')
  }

  clearAll() {
    const S = PAGE_SIZE
    const before = this.paintCtx.getImageData(0, 0, S, S)
    this.paintCtx.clearRect(0, 0, S, S)
    this.pushPatch({ x: 0, y: 0, before, after: this.paintCtx.getImageData(0, 0, S, S) })
    this.onChange('paint')
    if (this.stickers.length) {
      this.stickers = []
      this.stickersChanged()
    }
  }

  // ---------- stickers ----------

  addSticker(sticker: Omit<Sticker, 'id'>): Sticker {
    const st = { ...sticker, id: `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}` }
    this.stickers = [...this.stickers, st]
    this.stickersChanged()
    return st
  }

  updateSticker(id: string, patch: Partial<Omit<Sticker, 'id'>>) {
    this.stickers = this.stickers.map((st) => (st.id === id ? { ...st, ...patch } : st))
    this.stickersChanged()
  }

  removeSticker(id: string) {
    this.stickers = this.stickers.filter((st) => st.id !== id)
    this.stickersChanged()
  }

  /** Stickers aren't part of the bitmap undo history, but they must be saved. */
  private stickersChanged() {
    this.revision++
    this.onChange('stickers')
  }

  private pushPatch(p: Patch) {
    this.undoStack.push(p)
    this.revision++
    this.redoStack = []
    let bytes = this.undoStack.reduce((n, q) => n + q.before.data.length * 2, 0)
    while (bytes > MAX_HISTORY_BYTES && this.undoStack.length > 1) {
      bytes -= this.undoStack.shift()!.before.data.length * 2
    }
    this.onChange('history')
  }

  // ---------- export ----------

  /** Finished picture (paper + colour + lines) for sharing. */
  exportBlob(): Promise<Blob> {
    return toBlob(this.composite(PAGE_SIZE), 'image/png')
  }

  /** Just the colour layer (transparent PNG) — what persistence stores. */
  exportPaintBlob(): Promise<Blob> {
    return toBlob(this.paint, 'image/png')
  }

  /** Small preview of the finished picture for the page picker. */
  exportThumbBlob(size = 256): Promise<Blob> {
    return toBlob(this.composite(size), 'image/jpeg', 0.85)
  }

  private composite(size: number) {
    const out = makeCanvas(size, size)
    const ctx = out.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(this.paint, 0, 0, size, size)
    ctx.drawImage(this.lineArt, 0, 0, size, size)
    const f = size / PAGE_SIZE
    for (const st of this.stickers) {
      ctx.save()
      ctx.translate(st.x * f, st.y * f)
      ctx.rotate((st.rotation * Math.PI) / 180)
      ctx.scale(st.scale * f, st.scale * f)
      ctx.translate(-STICKER_SIZE / 2, -STICKER_SIZE / 2)
      drawSticker(ctx, st.emoji)
      ctx.restore()
    }
    return out
  }

  // ---------- helpers ----------

  /** Region masks are cached (LRU) — building one for a big region can take tens of ms. */
  private maskAt(x: number, y: number): RegionMask | null {
    if (!this.regions) return null
    const id = regionAt(this.regions, x, y)
    if (id < 0) return null
    let mask = this.masks.get(id)
    if (mask) {
      this.masks.delete(id)
    } else {
      mask = buildRegionMask(this.regions, id)
      if (this.masks.size >= MASK_CACHE_SIZE) this.masks.delete(this.masks.keys().next().value!)
    }
    this.masks.set(id, mask)
    return mask
  }
}

/** Alpha-noise texture, scaled up so the grain stays visible when the page is shown at ~0.5×. */
function makeGrain() {
  const small = makeCanvas(96, 96)
  const sctx = small.getContext('2d')!
  const img = sctx.createImageData(96, 96)
  for (let i = 3; i < img.data.length; i += 4) {
    const r = Math.random()
    img.data[i] = r < 0.2 ? 40 + r * 300 : 190 + Math.random() * 65
  }
  sctx.putImageData(img, 0, 0)
  const big = makeCanvas(288, 288)
  const bctx = big.getContext('2d')!
  bctx.imageSmoothingEnabled = true
  bctx.drawImage(small, 0, 0, 288, 288)
  return big
}
