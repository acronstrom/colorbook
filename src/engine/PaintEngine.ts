import { getStroke, type StrokeOptions } from 'perfect-freehand'
import { Blender, blendDiameter } from './blend'
import {
  copyLines,
  linesFromPaint,
  ownRegionMap,
  pasteLines,
  protectLines,
  updatedLines,
  type OwnLines,
} from './ownLines'
import {
  SQUARE_PAGE,
  buildRegionMap,
  buildRegionMask,
  regionAt,
  type PageBox,
  type RegionMap,
  type RegionMask,
} from './regions'
import { STICKER_SIZE, drawSticker } from './stickers'
import type { Sticker, StrokeStyle } from './types'

type Box = { x: number; y: number; w: number; h: number }
type Patch = {
  x: number
  y: number
  before: ImageData
  after: ImageData
  /** Free drawings: the box's own outlines, if they changed. */
  lines?: { before: OwnLines; after: OwnLines }
}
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
  /**
   * Magic brushes and mirrored strokes skip the vector tail: everything is drawn
   * into `live` every frame (with its own masking, so both mirror halves work).
   */
  immediate: boolean
  /** Region mask for the mirrored half (mirror only). */
  mask2: RegionMask | null
  /** Rainbow: hue at the start; changes with the distance drawn. */
  hue0: number
  /** Distance drawn so far (page px) and the last point counted. */
  length: number
  lenIdx: number
  /** Stamp brushes: distance left to the next stamp, and the last point walked. */
  toNext: number
  stampIdx: number
  /** Blend tool: the page's pixels, one brush per side, and the next point to visit. */
  blend: { page: ImageData; brushes: Blender[]; idx: number } | null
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

/** Bounding box of an outline, clipped to the page. */
function outlineBox(outline: number[][], pad: number, page: PageBox): Box | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of outline) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const x = Math.max(0, Math.floor(minX - pad))
  const y = Math.max(0, Math.floor(minY - pad))
  const x2 = Math.min(page.w, Math.ceil(maxX + pad))
  const y2 = Math.min(page.h, Math.ceil(maxY + pad))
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
    case 'magic':
    case 'blend': // never outlined: see drawBlend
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
  /** Size of the loaded page (a new object whenever it changes). */
  page: PageBox = SQUARE_PAGE
  /** All committed colour. */
  readonly paint = makeCanvas(SQUARE_PAGE.w, SQUARE_PAGE.h)
  /** Frozen chunks of the stroke in progress (solid colour, already masked). */
  readonly live = makeCanvas(SQUARE_PAGE.w, SQUARE_PAGE.h)
  /** Rasterised line art, shown on top of everything. */
  readonly lineArt = makeCanvas(SQUARE_PAGE.w, SQUARE_PAGE.h)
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
  private readonly snapshot = makeCanvas(SQUARE_PAGE.w, SQUARE_PAGE.h)
  private readonly paintCtx = this.paint.getContext('2d')!
  private readonly liveCtx = this.live.getContext('2d')!
  private readonly snapshotCtx = this.snapshot.getContext('2d')!
  private regions: RegionMap | null = null
  private masks = new Map<number, RegionMask>()
  /** Free drawings: what the child drew as outlines, to colour inside. Null on printed pages. */
  private lines: OwnLines | null = null
  /** The outlines changed since `regions` was built from them. */
  private linesChanged = false
  /** The outlines alone, to keep them visible while the eraser takes away colour. */
  private keep: HTMLCanvasElement | null = null
  /**
   * Free drawings: something has been coloured inside the lines, so the outlines can no
   * longer be read from the paint and have to be saved too.
   */
  colored = false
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
  get regionMap() { return this.regions }
  /** Committed colour (r, g, b, a) at a page pixel. */
  paintAt(x: number, y: number) { return this.paintCtx.getImageData(x, y, 1, 1).data }
  get isReady() { return this.regions !== null }
  get activeStroke(): ActiveStrokeInfo | null {
    const s = this.stroke
    // Immediate strokes mask themselves; the view must not mask the live layer again.
    return s ? { tool: s.style.tool, color: s.style.color, mask: s.immediate ? null : s.mask } : null
  }

  /**
   * Load a page's line art, optionally restoring a saved paint layer (PNG). `own` is for
   * free drawings, where the child's own outlines are the lines (saved once coloured).
   */
  async loadPage(url: string, size: PageBox, savedPaint?: Blob | null, savedStickers: Sticker[] = [], own?: { lines?: Blob }) {
    const token = ++this.loadToken
    this.regions = null
    const [img, saved, savedLines] = await Promise.all([
      loadImage(url),
      savedPaint ? createImageBitmap(savedPaint).catch(() => null) : null,
      own?.lines ? createImageBitmap(own.lines).catch(() => null) : null,
    ])
    if (token !== this.loadToken) {
      saved?.close()
      savedLines?.close()
      return
    }
    const { w: W, h: H } = size
    if (W !== this.page.w || H !== this.page.h) {
      for (const c of [this.paint, this.live, this.lineArt, this.snapshot]) {
        c.width = W
        c.height = H
      }
      this.page = { w: W, h: H }
    }

    // Read the page as "ink on paper": darkness becomes alpha, white becomes transparent.
    // So white fills in SVGs (shapes overlapping each other) and PNGs with a white
    // background both work. Done on a CPU-backed scratch canvas; the displayed
    // canvases stay GPU-backed.
    const scratch = makeCanvas(W, H).getContext('2d', { willReadFrequently: true })!
    scratch.fillStyle = '#fff'
    scratch.fillRect(0, 0, W, H)
    scratch.drawImage(img, 0, 0, W, H)
    const ink = scratch.getImageData(0, 0, W, H)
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
    this.paintCtx.clearRect(0, 0, W, H)
    if (saved) {
      this.paintCtx.drawImage(saved, 0, 0, W, H)
    }
    this.lines = null
    if (own) {
      const from = savedLines ?? saved
      if (from) {
        scratch.clearRect(0, 0, W, H)
        scratch.drawImage(from, 0, 0, W, H)
        this.lines = linesFromPaint(scratch.getImageData(0, 0, W, H))
      } else this.lines = new Uint8Array(W * H)
    }
    // (Not after "Börja om", which leaves no lines.)
    this.colored = !!savedLines && !!this.lines?.includes(1)
    this.linesChanged = this.lines !== null
    saved?.close()
    savedLines?.close()
    this.liveCtx.clearRect(0, 0, W, H)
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
    this.snapshotCtx.clearRect(0, 0, this.page.w, this.page.h)
    this.snapshotCtx.drawImage(this.paint, 0, 0)
    const masked = style.insideLines && style.tool !== 'eraser'
    const mask = masked ? this.maskAt(x, y) : null
    const mask2 = masked && style.mirror ? this.maskAt(this.page.w - x, y) : null
    this.stroke = {
      style,
      points: [[x, y, pressure]],
      times: [time],
      predicted: [],
      mask,
      tailStart: 0,
      dirty: null,
      immediate: style.tool === 'magic' || style.tool === 'blend' || style.mirror,
      mask2,
      hue0: Math.random() * 360,
      length: 0,
      lenIdx: 0,
      toNext: 0,
      stampIdx: 0,
      blend: style.tool === 'blend' ? this.startBlend(style, mask, mask2) : null,
    }
    this.keep = this.lines && style.insideLines && style.tool === 'eraser' ? this.linesOnly() : null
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
    if (s.immediate) this.drawImmediate(s)
    else this.freeze(s, s.points.slice(s.tailStart))
    this.tail = null

    const d = s.dirty
    if (d) {
      if (!drawsOnPaint(s)) {
        if (s.style.tool === 'crayon') this.applyGrain(d)
        this.paintCtx.drawImage(this.live, d.x, d.y, d.w, d.h, d.x, d.y, d.w, d.h)
        this.liveCtx.clearRect(d.x, d.y, d.w, d.h)
      }
      const patch: Patch = {
        x: d.x,
        y: d.y,
        before: this.snapshotCtx.getImageData(d.x, d.y, d.w, d.h),
        after: this.paintCtx.getImageData(d.x, d.y, d.w, d.h),
      }
      if (s.style.insideLines) this.colorPatch(patch, !drawsOnPaint(s))
      else this.linePatch(patch, s.style.tool !== 'blend')
      this.pushPatch(patch)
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
    if (drawsOnPaint(s)) {
      this.paintCtx.clearRect(0, 0, this.page.w, this.page.h)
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

    if (s.immediate) {
      this.drawImmediate(s)
      this.tail = null
      this.stats.predictedPx = 0
      this.frameCount++
      this.stats.renderMs = this.stats.renderMs * 0.9 + (performance.now() - t0) * 0.1
      this.onChange('live')
      return
    }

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
      const box = outlineBox(outline, 3, this.page)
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
    let box = outlineBox(outline, 3, this.page)
    if (!box) return
    const path = outlineToPath(outline)

    if (s.style.tool === 'eraser') {
      s.dirty = union(s.dirty, box)
      const ctx = this.paintCtx
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fill(path)
      ctx.restore()
      this.restoreLines(box)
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

  // ---------- magic brushes & mirror ----------

  /** The stroke's halves: as drawn, and mirrored if mirror is on. */
  private sides(s: ActiveStroke): { flip: boolean; mask: RegionMask | null }[] {
    const own = { flip: false, mask: s.mask }
    return s.style.mirror ? [own, { flip: true, mask: s.mask2 }] : [own]
  }

  /** Draw everything new in an immediate stroke (called every frame and at the end). */
  private drawImmediate(s: ActiveStroke) {
    if (s.blend) {
      this.drawBlend(s, s.blend)
      return
    }
    const end = s.points.length
    for (let i = Math.max(s.lenIdx, 1); i < end; i++) {
      const [x0, y0] = s.points[i - 1]
      const [x1, y1] = s.points[i]
      s.length += Math.hypot(x1 - x0, y1 - y0)
    }
    s.lenIdx = end

    const magic = s.style.tool === 'magic' ? s.style.magic : null
    if (magic === 'dots' || magic === 'stars') {
      this.drawStamps(s, magic)
      return
    }

    const points = s.points.slice(s.tailStart, end)
    // Keep just the last point as overlap: round caps join the pieces seamlessly,
    // and glitter drawn on the previous piece isn't painted over again.
    s.tailStart = Math.max(end - 1, 0)
    const outline = getStroke(points, strokeOptions(s.style, true))
    if (outline.length < 3) return
    const box = outlineBox(outline, 3, this.page)
    if (!box) return
    const path = outlineToPath(outline)

    if (s.style.tool === 'eraser') {
      for (const side of this.sides(s)) {
        const ctx = this.paintCtx
        ctx.save()
        ctx.globalCompositeOperation = 'destination-out'
        if (side.flip) ctx.setTransform(-1, 0, 0, 1, this.page.w, 0)
        ctx.fill(path)
        ctx.restore()
        const erased = side.flip ? flipBox(box, this.page.w) : box
        this.restoreLines(erased)
        s.dirty = union(s.dirty, erased)
      }
      this.onChange('paint')
      return
    }

    const color = magic === 'rainbow' ? rainbowColor(s.hue0, s.length) : s.style.color
    const sparkles = magic === 'glitter' ? this.sparklesAlong(s, points) : []
    for (const side of this.sides(s)) {
      this.drawMasked(s, side, box, (ctx) => {
        ctx.fillStyle = color
        ctx.fill(path)
        for (const sp of sparkles) drawSparkle(ctx, sp)
      })
    }
  }

  // ---------- blend ----------

  /** The pixels are read once per stroke: reading back from the GPU every frame is slow. */
  private startBlend(style: StrokeStyle, mask: RegionMask | null, mask2: RegionMask | null) {
    const page = this.paintCtx.getImageData(0, 0, this.page.w, this.page.h)
    const d = blendDiameter(style.size)
    const brushes = [new Blender(page, mask, d)]
    if (style.mirror) brushes.push(new Blender(page, mask2, d))
    return { page, brushes, idx: 0 }
  }

  /** Melt the committed colours together along the newest points (straight into `paint`). */
  private drawBlend(s: ActiveStroke, blend: NonNullable<ActiveStroke['blend']>) {
    let box: Box | null = null
    for (; blend.idx < s.points.length; blend.idx++) {
      const [x, y] = s.points[blend.idx]
      blend.brushes.forEach((brush, i) => {
        const b = brush.moveTo(i === 0 ? x : this.page.w - x, y)
        if (b) box = union(box, b)
      })
    }
    if (!box) return
    const b: Box = box
    this.paintCtx.putImageData(blend.page, 0, 0, b.x, b.y, b.w, b.h)
    s.dirty = union(s.dirty, b)
    this.onChange('paint')
  }

  /** Glitter: a few sparkles scattered over the newest piece of the stroke. */
  private sparklesAlong(s: ActiveStroke, points: number[][]): Sparkle[] {
    const out: Sparkle[] = []
    const size = s.style.size
    const every = Math.max(size * 0.7, 6)
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1]
      const [x1, y1] = points[i]
      s.toNext -= Math.hypot(x1 - x0, y1 - y0)
      while (s.toNext <= 0) {
        s.toNext += every * (0.6 + Math.random() * 0.8)
        const t = Math.random()
        const r = (Math.random() * size) / 2
        const a = Math.random() * Math.PI * 2
        out.push({
          x: x0 + (x1 - x0) * t + Math.cos(a) * r,
          y: y0 + (y1 - y0) * t + Math.sin(a) * r,
          r: Math.max(3, size * (0.18 + Math.random() * 0.25)),
          color: Math.random() < 0.7 ? '#ffffff' : '#fff59d',
        })
      }
    }
    return out
  }

  /** Dots / stars: stamps placed at even distances along the stroke. */
  private drawStamps(s: ActiveStroke, kind: 'dots' | 'stars') {
    const size = s.style.size
    const spacing = kind === 'dots' ? Math.max(size * 1.7, 10) : Math.max(size * 2.4, 16)
    const stamps: { x: number; y: number; r: number; rot: number }[] = []
    const add = (x: number, y: number) =>
      stamps.push({
        x,
        y,
        r: kind === 'dots' ? Math.max(size / 2, 2) : Math.max(size * (0.8 + Math.random() * 0.5), 6),
        rot: Math.random() * Math.PI,
      })
    if (s.stampIdx === 0) {
      add(s.points[0][0], s.points[0][1])
      s.toNext = spacing
      s.stampIdx = 1
    }
    for (let i = s.stampIdx; i < s.points.length; i++) {
      const [x0, y0] = s.points[i - 1]
      const [x1, y1] = s.points[i]
      const d = Math.hypot(x1 - x0, y1 - y0)
      let walked = 0
      while (walked + s.toNext <= d) {
        walked += s.toNext
        add(x0 + ((x1 - x0) * walked) / d, y0 + ((y1 - y0) * walked) / d)
        s.toNext = spacing
      }
      s.toNext -= d - walked
    }
    s.stampIdx = s.points.length
    if (stamps.length === 0) return

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const st of stamps) {
      minX = Math.min(minX, st.x - st.r)
      minY = Math.min(minY, st.y - st.r)
      maxX = Math.max(maxX, st.x + st.r)
      maxY = Math.max(maxY, st.y + st.r)
    }
    const box = outlineBox([[minX, minY], [maxX, maxY]], 3, this.page)
    if (!box) return
    const color = s.style.color
    for (const side of this.sides(s)) {
      this.drawMasked(s, side, box, (ctx) => {
        ctx.fillStyle = color
        for (const st of stamps) {
          ctx.beginPath()
          if (kind === 'dots') ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2)
          else starPath(ctx, st.x, st.y, st.r, st.rot)
          ctx.fill()
        }
      })
    }
  }

  /**
   * Draw into `live` through a scratch canvas: draw (mirrored if needed), mask with
   * this half's region, then add it on top. Masking in place would cut away the
   * other half where the two overlap.
   */
  private drawMasked(
    s: ActiveStroke,
    side: { flip: boolean; mask: RegionMask | null },
    pageBox: Box,
    draw: (ctx: CanvasRenderingContext2D) => void,
  ) {
    let box: Box | null = side.flip ? flipBox(pageBox, this.page.w) : pageBox
    const m = side.mask
    if (m) box = intersect(box, { x: m.x, y: m.y, w: m.canvas.width, h: m.canvas.height })
    if (!box) return
    const sc = this.scratchFor(box.w, box.h)
    const c = sc.getContext('2d')!
    c.setTransform(1, 0, 0, 1, -box.x, -box.y)
    c.clearRect(box.x, box.y, box.w, box.h)
    c.save()
    if (side.flip) c.transform(-1, 0, 0, 1, this.page.w, 0)
    draw(c)
    c.restore()
    if (m) {
      c.globalCompositeOperation = 'destination-in'
      c.drawImage(m.canvas, m.x, m.y)
      c.globalCompositeOperation = 'source-over'
    }
    c.setTransform(1, 0, 0, 1, 0, 0)
    this.liveCtx.drawImage(sc, 0, 0, box.w, box.h, box.x, box.y, box.w, box.h)
    s.dirty = union(s.dirty, box)
  }

  private scratch: HTMLCanvasElement | null = null
  /** A reusable canvas at least w × h (grown on demand, never shrunk). */
  private scratchFor(w: number, h: number) {
    let sc = this.scratch
    if (!sc || sc.width < w || sc.height < h) {
      sc = makeCanvas(Math.max(w, sc?.width ?? 0, 256), Math.max(h, sc?.height ?? 0, 256))
      this.scratch = sc
    }
    return sc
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

  // ---------- free drawings: colouring inside the child's own lines ----------

  /** Find the areas between the child's own lines (done on the first use after a change). */
  prepareOwnRegions() {
    if (!this.lines || !this.linesChanged || !this.regions) return
    this.regions = ownRegionMap(this.lines, this.page.w, this.page.h)
    this.masks.clear()
    this.linesChanged = false
  }

  /** New ink is outline; what was erased no longer is. */
  private linePatch(p: Patch, add: boolean) {
    if (!this.lines) return
    const box = patchBox(p)
    const before = copyLines(this.lines, this.page.w, box)
    const after = updatedLines(before, p.before, p.after, add)
    if (!after) return
    p.lines = { before, after }
    this.applyLines(p, after)
  }

  /** Colour (or erased colour) never touches the outlines. */
  private colorPatch(p: Patch, under: boolean) {
    if (!this.lines) return
    this.colored = true
    const part = copyLines(this.lines, this.page.w, patchBox(p))
    if (protectLines(part, p.before, p.after, under)) this.paintCtx.putImageData(p.after, p.x, p.y)
  }

  private applyLines(p: Patch, part: OwnLines) {
    if (!this.lines) return
    pasteLines(this.lines, this.page.w, patchBox(p), part)
    this.linesChanged = true
  }

  private linesMask() {
    const { w: W, h: H } = this.page
    const canvas = makeCanvas(W, H)
    const ctx = canvas.getContext('2d')!
    const img = ctx.createImageData(W, H)
    this.lines?.forEach((v, i) => {
      if (v) img.data[i * 4 + 3] = 255
    })
    ctx.putImageData(img, 0, 0)
    return canvas
  }

  private linesOnly() {
    const canvas = this.linesMask()
    const ctx = canvas.getContext('2d')!
    ctx.globalCompositeOperation = 'source-in'
    ctx.drawImage(this.paint, 0, 0)
    return canvas
  }

  private restoreLines(b: Box) {
    if (!this.keep) return
    const ctx = this.paintCtx
    ctx.save()
    ctx.globalCompositeOperation = 'destination-over'
    ctx.drawImage(this.keep, b.x, b.y, b.w, b.h, b.x, b.y, b.w, b.h)
    ctx.restore()
  }

  /** The outlines as a PNG, or null while they can be read from the paint. */
  exportLinesBlob(): Promise<Blob> | null {
    return this.lines && this.colored ? toBlob(this.linesMask(), 'image/png') : null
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

    const patch: Patch = { x: mask.x, y: mask.y, before, after: this.paintCtx.getImageData(mask.x, mask.y, w, h) }
    this.colorPatch(patch, true)
    this.pushPatch(patch)
    this.onChange('paint')
  }

  // ---------- history ----------

  undo() {
    if (this.stroke) return
    const p = this.undoStack.pop()
    if (!p) return
    this.paintCtx.putImageData(p.before, p.x, p.y)
    if (p.lines) this.applyLines(p, p.lines.before)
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
    if (p.lines) this.applyLines(p, p.lines.after)
    this.undoStack.push(p)
    this.revision++
    this.onChange('paint')
    this.onChange('history')
  }

  clearAll() {
    const { w: W, h: H } = this.page
    const before = this.paintCtx.getImageData(0, 0, W, H)
    this.paintCtx.clearRect(0, 0, W, H)
    const patch: Patch = { x: 0, y: 0, before, after: this.paintCtx.getImageData(0, 0, W, H) }
    this.linePatch(patch, false)
    this.pushPatch(patch)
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
    return toBlob(this.composite(1), 'image/png')
  }

  /** Just the colour layer (transparent PNG) — what persistence stores. */
  exportPaintBlob(): Promise<Blob> {
    return toBlob(this.paint, 'image/png')
  }

  /** Small preview of the finished picture for the page picker (`size` = its short side). */
  exportThumbBlob(size = 256): Promise<Blob> {
    // Shrunk by halves: in one big step, thin lines fall between the samples and vanish.
    let img = this.composite((size * 4) / Math.min(this.page.w, this.page.h))
    for (let i = 0; i < 2; i++) {
      const half = makeCanvas(Math.round(img.width / 2), Math.round(img.height / 2))
      half.getContext('2d')!.drawImage(img, 0, 0, half.width, half.height)
      img = half
    }
    return toBlob(img, 'image/jpeg', 0.85)
  }

  /** The finished picture at scale `f`. */
  private composite(f: number) {
    const w = Math.round(this.page.w * f)
    const h = Math.round(this.page.h * f)
    const out = makeCanvas(w, h)
    const ctx = out.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(this.paint, 0, 0, w, h)
    ctx.drawImage(this.lineArt, 0, 0, w, h)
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
    this.prepareOwnRegions()
    if (!this.regions) return null
    // A child's own lines are thick: look further for the area beside them.
    const id = regionAt(this.regions, x, y, this.lines ? 40 : undefined)
    if (id < 0) return null
    let mask = this.masks.get(id)
    if (mask) {
      this.masks.delete(id)
    } else {
      mask = buildRegionMask(this.regions, id, this.lines ? 2 : undefined)
      if (this.masks.size >= MASK_CACHE_SIZE) this.masks.delete(this.masks.keys().next().value!)
    }
    this.masks.set(id, mask)
    return mask
  }
}

interface Sparkle {
  x: number
  y: number
  r: number
  color: string
}

/** Eraser and blend change the committed paint directly instead of drawing into `live`. */
const drawsOnPaint = (s: ActiveStroke) => s.style.tool === 'eraser' || s.style.tool === 'blend'

const patchBox = (p: Patch): Box => ({ x: p.x, y: p.y, w: p.before.width, h: p.before.height })

const flipBox = (b: Box, pageW: number): Box => ({ x: pageW - b.x - b.w, y: b.y, w: b.w, h: b.h })

/** Bright rainbow colour that cycles with the distance drawn. */
const rainbowColor = (hue0: number, length: number) => `hsl(${Math.round(hue0 + length * 0.35) % 360} 90% 55%)`

/** A four-pointed twinkle. */
function drawSparkle(ctx: CanvasRenderingContext2D, sp: Sparkle) {
  const { x, y, r } = sp
  const k = r * 0.28
  ctx.fillStyle = sp.color
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x + k, y - k, x + r, y)
  ctx.quadraticCurveTo(x + k, y + k, x, y + r)
  ctx.quadraticCurveTo(x - k, y + k, x - r, y)
  ctx.quadraticCurveTo(x - k, y - k, x, y - r)
  ctx.fill()
}

/** Five-pointed star path (not filled). */
function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 === 0 ? r : r * 0.45
    const px = x + Math.cos(a) * rr
    const py = y + Math.sin(a) * rr
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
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
