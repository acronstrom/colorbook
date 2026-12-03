/** Sticker box size in page pixels at scale 1 (the emoji is drawn centred in it). */
export const STICKER_SIZE = 240

export const STICKER_EMOJIS = [
  '❤️', '⭐', '🌈', '☀️', '🌙', '☁️', '🌸', '🌻', '🍀', '🦋', '🐞', '🐝',
  '🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐸', '🦄', '🍓', '🍰', '🎈', '👑',
]

const FONT_STACK = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'

/**
 * Draw an emoji centred in a STICKER_SIZE box at the origin. Shared by the Konva
 * view and the exporter, so the saved picture matches what the child sees.
 */
export function drawSticker(ctx: CanvasRenderingContext2D, emoji: string) {
  ctx.font = `${STICKER_SIZE * 0.82}px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Emoji glyphs sit slightly high with a 'middle' baseline.
  ctx.fillText(emoji, STICKER_SIZE / 2, STICKER_SIZE * 0.54)
}
