/**
 * Paint by numbers: ordinary colouring pages plus a colour for each number and where it goes.
 * Areas not listed here (eyes, bubbles, clouds) get no number and stay white.
 */
export interface NumberColor {
  color: string
  name: string
  /** One point inside each area, in the page's 1000×1000 coordinates. */
  areas: [number, number][]
}

/** By page id. The first colour is number 1. */
export const NUMBER_PAGES: Record<string, NumberColor[]> = {
  'siffror-fisk': [
    { color: '#4FC3F7', name: 'ljusblå', areas: [[500, 760]] },
    { color: '#FF9800', name: 'orange', areas: [[430, 550], [650, 500]] },
    { color: '#FFEB3B', name: 'gul', areas: [[545, 460], [780, 500], [515, 370], [525, 625], [690, 865], [690, 893]] },
    { color: '#4CAF50', name: 'grön', areas: [[172, 600], [850, 660]] },
    { color: '#E0B27A', name: 'brun', areas: [[300, 930]] },
    { color: '#F8BBD0', name: 'rosa', areas: [[500, 100]] },
  ],
  'siffror-bilen': [
    { color: '#81D4FA', name: 'ljusblå', areas: [[500, 200], [490, 530], [610, 530]] },
    { color: '#F44336', name: 'röd', areas: [[480, 640]] },
    { color: '#FFEB3B', name: 'gul', areas: [[150, 150]] },
    { color: '#66BB6A', name: 'grön', areas: [[110, 700], [520, 430], [890, 650], [500, 765]] },
    { color: '#B0BEC5', name: 'grå', areas: [[500, 850], [300, 732], [700, 732]] },
    { color: '#455A64', name: 'mörkgrå', areas: [[300, 687], [700, 687]] },
  ],
  'siffror-raket': [
    { color: '#5C6BC0', name: 'blå', areas: [[800, 850]] },
    {
      color: '#FFEB3B',
      name: 'gul',
      areas: [
        [770, 230], [500, 740],
        [150, 147], [300, 90], [720, 120], [870, 328], [110, 420], [860, 560], [380, 260],
      ],
    },
    { color: '#F44336', name: 'röd', areas: [[500, 200], [500, 655], [350, 680], [650, 680]] },
    { color: '#CFD8DC', name: 'grå', areas: [[430, 460]] },
    { color: '#FF9800', name: 'orange', areas: [[500, 850]] },
    { color: '#81D4FA', name: 'ljusblå', areas: [[500, 400]] },
    { color: '#BA68C8', name: 'lila', areas: [[190, 720], [190, 860]] },
  ],
}

export const NUMBER_WORDS = ['ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio']
export const isNumberPage = (pageId: string) => pageId in NUMBER_PAGES
/** The picture after this one, or null after the last. */
export const nextNumberPage = (pageId: string) => {
  const ids = Object.keys(NUMBER_PAGES)
  return ids[ids.indexOf(pageId) + 1] ?? null
}
export const NUMBERS_INTRO = 'Välj en färg. Måla alla ställen som har samma siffra.'
