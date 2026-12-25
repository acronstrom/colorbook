import { Circle, Group, Text } from 'react-konva'
import { NUMBER_PAGES } from '../numberPages'
import { useBoard } from '../store'

/** The numbers still to paint, on the page (never saved). The chosen one's areas are marked. */
export function NumberLabels() {
  const { pageId, numberSpots, numberDone, numberChoice } = useBoard()
  const colors = NUMBER_PAGES[pageId]
  if (!colors) return null
  return numberSpots.map((s, i) => {
    if (numberDone[i]) return null
    const size = Math.min(84, Math.max(42, s.r * 1.1))
    const chosen = s.index === numberChoice
    return (
      <Group key={i} x={s.x} y={s.y}>
        {chosen && (
          <Circle radius={size * 0.72} fill={colors[s.index].color} opacity={0.55} stroke="#4a3b2f" strokeWidth={3} />
        )}
        <Text
          x={-size}
          y={-size + size * 0.05}
          width={size * 2}
          height={size * 2}
          align="center"
          verticalAlign="middle"
          text={String(s.index + 1)}
          fontSize={size}
          fontStyle="bold"
          fontFamily="ui-rounded, system-ui, sans-serif"
          fill={chosen ? '#2b211a' : '#8d8178'}
        />
      </Group>
    )
  })
}
