import { regionCenters, type Center } from './engine/centers'
import type { PaintEngine } from './engine/PaintEngine'
import { regionAt } from './engine/regions'
import { NUMBER_PAGES, NUMBER_WORDS } from './numberPages'
import { useBoard } from './store'
import { speak } from './ui/speech'

/** A numbered area on the open page. */
export interface NumberSpot extends Center {
  /** Index into the page's colours (the number shown is one higher). */
  index: number
  region: number
}

const say = (text: string) => {
  if (useBoard.getState().guideSound) speak(text)
}

const sameColor = ([r, g, b, a]: Uint8ClampedArray, hex: string) => {
  const c = parseInt(hex.slice(1), 16)
  const near = (v: number, shift: number) => Math.abs(v - ((c >> shift) & 255)) < 8
  return a > 250 && near(r, 16) && near(g, 8) && near(b, 0)
}

/**
 * Keeps the numbers in step with the engine. What is finished is read from the paint
 * itself, so undo, "Börja om" and saved paintings need nothing extra.
 */
export function startNumberGame(engine: PaintEngine) {
  const refresh = () => {
    const { pageId, numberSpots } = useBoard.getState()
    const colors = NUMBER_PAGES[pageId]
    if (!colors || !numberSpots.length) return
    useBoard.setState({
      numberDone: numberSpots.map((s) => sameColor(engine.paintAt(s.x, s.y), colors[s.index].color)),
    })
  }
  return engine.subscribe((kind) => {
    if (kind === 'page') {
      const colors = NUMBER_PAGES[useBoard.getState().pageId]
      const map = engine.regionMap
      if (!colors || !map) {
        if (useBoard.getState().numberSpots.length) useBoard.setState({ numberSpots: [], numberDone: [] })
        return
      }
      const areas = colors.flatMap((c, index) =>
        c.areas.map(([x, y]) => ({ index, region: regionAt(map, (x * map.width) / 1000, (y * map.height) / 1000) })),
      )
      const centers = regionCenters(map, areas.map((a) => a.region))
      useBoard.setState({ numberSpots: areas.map((a, i) => ({ ...a, ...centers[i] })) })
      refresh()
    } else if (kind === 'paint') refresh()
  })
}

/** Pick a number's colour (from a tap: it is also read aloud). */
export function chooseNumber(index: number) {
  const { pageId } = useBoard.getState()
  useBoard.setState({ numberChoice: index })
  say(`${NUMBER_WORDS[index]}, ${NUMBER_PAGES[pageId][index].name}`)
}

/**
 * A tap on the page: fills the area if it has the chosen number, otherwise tells which
 * number it has. `reach` (page px) makes small areas easier to hit.
 */
export function tapNumber(engine: PaintEngine, x: number, y: number, reach: number) {
  const { pageId, numberSpots: spots, numberDone: done, numberChoice: choice } = useBoard.getState()
  const map = engine.regionMap
  if (!map || !spots.length || x < 0 || y < 0 || x >= map.width || y >= map.height) return
  const region = regionAt(map, x, y)
  const hit = spots.findIndex((s) => s.region === region)
  const distance = (s: NumberSpot) => Math.hypot(s.x - x, s.y - y)
  const target =
    hit >= 0 && !done[hit] && spots[hit].index === choice
      ? spots[hit]
      : spots
          .filter((s, i) => !done[i] && s.index === choice && distance(s) <= reach)
          .sort((a, b) => distance(a) - distance(b))[0]
  if (target) {
    engine.fill(target.x, target.y, NUMBER_PAGES[pageId][target.index].color)
    if (useBoard.getState().numberDone.every(Boolean)) {
      useBoard.setState({ numberFinished: true })
      say('Bra jobbat! Hela bilden är klar!')
    }
  } else if (hit >= 0 && !done[hit]) {
    const { index } = spots[hit]
    useBoard.setState((s) => ({ numberHint: { index, tick: (s.numberHint?.tick ?? 0) + 1 } }))
    say(`Här står det ${NUMBER_WORDS[index]}. Välj färg nummer ${NUMBER_WORDS[index]}.`)
  }
}
