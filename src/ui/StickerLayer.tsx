import type Konva from 'konva'
import { useEffect, useRef, useState } from 'react'
import { Layer, Shape, Transformer } from 'react-konva'
import type { PaintEngine } from '../engine/PaintEngine'
import { STICKER_SIZE, drawSticker } from '../engine/stickers'
import { useBoard } from '../store'

const S = STICKER_SIZE
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v))

/**
 * Stickers sit above the line art. With the sticker tool they can be dragged,
 * and the selected one gets big rotate/scale handles; otherwise the layer
 * doesn't listen, so painting passes straight through.
 */
export function StickerLayer({ engine }: { engine: PaintEngine }) {
  const [stickers, setStickers] = useState(engine.stickers)
  const tool = useBoard((s) => s.tool)
  const selected = useBoard((s) => s.selectedSticker)
  const select = useBoard((s) => s.selectSticker)
  const trRef = useRef<Konva.Transformer>(null)
  const editable = tool === 'sticker'

  useEffect(
    () =>
      engine.subscribe((kind) => {
        if (kind === 'stickers') setStickers(engine.stickers)
      }),
    [engine],
  )

  // Attach the transform handles to the selected sticker.
  useEffect(() => {
    const tr = trRef.current
    if (!tr) return
    const node = editable && selected ? tr.getStage()?.findOne(`#${selected}`) : undefined
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selected, stickers, editable])

  return (
    <Layer listening={editable}>
      {stickers.map((st) => (
        <Shape
          key={st.id}
          id={st.id}
          name="sticker"
          x={st.x}
          y={st.y}
          rotation={st.rotation}
          scaleX={st.scale}
          scaleY={st.scale}
          width={S}
          height={S}
          offsetX={S / 2}
          offsetY={S / 2}
          draggable={editable}
          perfectDrawEnabled={false}
          sceneFunc={(ctx) => drawSticker(ctx._context, st.emoji)}
          hitFunc={(ctx, shape) => {
            ctx.beginPath()
            ctx.rect(0, 0, S, S)
            ctx.closePath()
            ctx.fillStrokeShape(shape)
          }}
          onPointerDown={() => editable && select(st.id)}
          onDragStart={() => select(st.id)}
          onDragEnd={(e) =>
            engine.updateSticker(st.id, { x: clamp(e.target.x(), engine.page.w), y: clamp(e.target.y(), engine.page.h) })
          }
          onTransformEnd={(e) => {
            const n = e.target
            engine.updateSticker(st.id, {
              x: clamp(n.x(), engine.page.w),
              y: clamp(n.y(), engine.page.h),
              rotation: n.rotation(),
              scale: n.scaleX(),
            })
          }}
        />
      ))}
      <Transformer
        ref={trRef}
        keepRatio
        flipEnabled={false}
        enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
        anchorSize={30}
        anchorCornerRadius={15}
        anchorStroke="#f4a261"
        anchorStrokeWidth={3}
        borderStroke="#f4a261"
        borderStrokeWidth={3}
        borderDash={[10, 6]}
        padding={6}
        rotateAnchorOffset={44}
        rotationSnaps={[0, 90, 180, 270]}
        rotationSnapTolerance={8}
        // Don't let a sticker shrink to nothing.
        boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 40 ? oldBox : newBox)}
      />
    </Layer>
  )
}
