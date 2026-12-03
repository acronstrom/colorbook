/**
 * Step-by-step "learn to draw" guides for the blank paper. Original drawings made
 * from simple shapes. Coordinates are in a 1000 × 1000 box (scaled to the page).
 */
export interface GuideStep {
  /** What to draw, said to the child. */
  say: string
  /** SVG path data added in this step. */
  paths: string[]
}

export interface Guide {
  id: string
  title: string
  emoji: string
  steps: GuideStep[]
}

export const GUIDE_BOX = 1000

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`
const dot = (cx: number, cy: number) => circle(cx, cy, 16)

export const GUIDES: Guide[] = [
  {
    id: 'katt',
    title: 'Katt',
    emoji: '🐱',
    steps: [
      { say: 'Rita en stor rund cirkel – det blir huvudet.', paths: [ellipse(500, 360, 200, 185)] },
      {
        say: 'Rita två spetsiga öron högst upp.',
        paths: ['M338 262 L330 110 L445 192', 'M555 192 L670 110 L662 262'],
      },
      {
        say: 'Rita ögon, en liten nos och en mun.',
        paths: [
          dot(425, 345),
          dot(575, 345),
          'M478 408 L522 408 L500 432 Z',
          'M500 432 Q500 462 468 466',
          'M500 432 Q500 462 532 466',
        ],
      },
      {
        say: 'Rita kroppen under huvudet.',
        paths: ['M372 515 C300 620 300 800 345 880 L655 880 C700 800 700 620 628 515'],
      },
      {
        say: 'Rita tassar och morrhår.',
        paths: [
          'M400 880 Q440 820 480 880',
          'M520 880 Q560 820 600 880',
          'M360 420 L240 395',
          'M360 445 L240 455',
          'M640 420 L760 395',
          'M640 445 L760 455',
        ],
      },
      { say: 'Till sist en lång svans. Klart!', paths: ['M675 830 C800 820 840 700 770 610'] },
    ],
  },
  {
    id: 'hund',
    title: 'Hund',
    emoji: '🐶',
    steps: [
      { say: 'Rita en stor cirkel – det blir huvudet.', paths: [circle(500, 370, 185)] },
      {
        say: 'Rita två hängande öron på sidorna.',
        paths: [
          'M340 270 C250 270 215 440 265 520 C305 570 345 480 333 400',
          'M660 270 C750 270 785 440 735 520 C695 570 655 480 667 400',
        ],
      },
      {
        say: 'Rita ögon, en rund nos och en glad mun.',
        paths: [
          dot(430, 350),
          dot(570, 350),
          ellipse(500, 430, 38, 26),
          'M500 456 L500 488',
          'M500 488 Q472 520 446 494',
          'M500 488 Q528 520 554 494',
        ],
      },
      {
        say: 'Rita kroppen.',
        paths: ['M385 530 C320 630 320 800 360 880 L640 880 C680 800 680 630 615 530'],
      },
      {
        say: 'Rita benen och en fläck på magen.',
        paths: ['M435 880 L435 790', 'M565 880 L565 790', ellipse(580, 650, 40, 50)],
      },
      { say: 'Rita en viftande svans. Voff!', paths: ['M655 790 C730 770 770 720 780 650'] },
    ],
  },
  {
    id: 'kanin',
    title: 'Kanin',
    emoji: '🐰',
    steps: [
      { say: 'Rita en cirkel – det blir huvudet.', paths: [circle(500, 470, 165)] },
      {
        say: 'Rita två långa öron.',
        paths: [
          'M440 320 C395 210 395 80 450 70 C505 80 495 220 482 308',
          'M518 308 C505 220 495 80 550 70 C605 80 605 210 560 320',
        ],
      },
      {
        say: 'Rita ögon, nos och mun.',
        paths: [
          dot(440, 450),
          dot(560, 450),
          'M484 505 L516 505 L500 524 Z',
          'M500 524 Q488 552 464 544',
          'M500 524 Q512 552 536 544',
        ],
      },
      {
        say: 'Rita en rund kropp.',
        paths: ['M378 585 C285 680 300 900 500 900 C700 900 715 680 622 585'],
      },
      {
        say: 'Rita fötter och en fluffig svans. Klart!',
        paths: [ellipse(415, 900, 62, 34), ellipse(585, 900, 62, 34), circle(735, 820, 38)],
      },
    ],
  },
  {
    id: 'fisk',
    title: 'Fisk',
    emoji: '🐟',
    steps: [
      {
        say: 'Rita en stor oval – det blir kroppen.',
        paths: ['M200 500 C300 300 650 300 720 500 C650 700 300 700 200 500 Z'],
      },
      { say: 'Rita en stjärtfena bakom.', paths: ['M720 500 L860 385 L860 615 Z'] },
      {
        say: 'Rita ett öga och en mun.',
        paths: [circle(300, 470, 28), dot(305, 470), 'M210 515 Q235 532 258 515'],
      },
      {
        say: 'Rita fenor upptill, nertill och på sidan.',
        paths: [
          'M420 352 C450 262 560 272 600 362',
          'M440 646 C470 722 540 722 560 658',
          'M430 500 C485 468 525 522 472 562',
        ],
      },
      {
        say: 'Rita ett mönster och några bubblor. Blubb!',
        paths: [
          'M540 345 C585 420 585 580 540 655',
          circle(150, 390, 24),
          circle(120, 305, 16),
          circle(160, 235, 10),
        ],
      },
    ],
  },
  {
    id: 'uggla',
    title: 'Uggla',
    emoji: '🦉',
    steps: [
      {
        say: 'Rita en stor äggform – det blir kroppen.',
        paths: [
          'M500 200 C330 200 300 420 300 560 C300 760 400 860 500 860 C600 860 700 760 700 560 C700 420 670 200 500 200 Z',
        ],
      },
      {
        say: 'Rita två öron-tofsar.',
        paths: ['M345 285 L322 165 L425 232', 'M575 232 L678 165 L655 285'],
      },
      {
        say: 'Rita två stora ögon med pupiller.',
        paths: [circle(420, 360, 70), circle(580, 360, 70), circle(425, 365, 24), circle(575, 365, 24)],
      },
      {
        say: 'Rita en näbb och en rund mage.',
        paths: ['M476 425 L524 425 L500 472 Z', ellipse(500, 650, 105, 130)],
      },
      {
        say: 'Rita vingar och fötter. Hoo-hoo!',
        paths: [
          'M310 490 C245 600 275 720 340 765',
          'M690 490 C755 600 725 720 660 765',
          'M445 858 L432 905',
          'M465 860 L465 910',
          'M485 858 L498 905',
          'M515 858 L502 905',
          'M535 860 L535 910',
          'M555 858 L568 905',
        ],
      },
    ],
  },
  {
    id: 'nalle',
    title: 'Nalle',
    emoji: '🧸',
    steps: [
      { say: 'Rita en stor cirkel – det blir huvudet.', paths: [circle(500, 390, 180)] },
      {
        say: 'Rita två runda öron.',
        paths: ['M340 290 A62 62 0 1 1 410 228', 'M590 228 A62 62 0 1 1 660 290'],
      },
      {
        say: 'Rita ögon, en nos och en mun.',
        paths: [
          dot(432, 360),
          dot(568, 360),
          ellipse(500, 460, 82, 62),
          ellipse(500, 438, 26, 18),
          'M500 456 L500 482',
          'M500 482 Q478 502 458 490',
          'M500 482 Q522 502 542 490',
        ],
      },
      {
        say: 'Rita kroppen.',
        paths: ['M380 548 C300 640 312 860 380 890 L620 890 C688 860 700 640 620 548'],
      },
      {
        say: 'Rita armar och en rund mage. Kram!',
        paths: [
          'M368 630 C300 690 318 765 385 760',
          'M632 630 C700 690 682 765 615 760',
          ellipse(500, 760, 80, 92),
        ],
      },
    ],
  },
]

export const guideById = (id: string) => GUIDES.find((g) => g.id === id) ?? null

/** Every path of the steps up to and including `step` (0-based). */
export const pathsUpTo = (guide: Guide, step: number) =>
  guide.steps.slice(0, step + 1).flatMap((s) => s.paths)
