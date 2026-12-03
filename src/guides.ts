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
  {
    id: 'hast',
    title: 'Häst',
    emoji: '🐴',
    steps: [
      { say: 'Rita en stor oval – det blir kroppen.', paths: [ellipse(600, 560, 210, 120)] },
      {
        say: 'Rita en bred hals snett uppåt.',
        paths: ['M410 505 C380 425 350 345 330 282', 'M520 452 C500 392 470 322 450 262'],
      },
      {
        say: 'Rita huvudet med en lång mule.',
        paths: [
          'M450 262 C450 200 410 170 360 175 C320 180 300 200 290 230 C270 262 222 282 206 320 C196 355 226 380 266 372 C296 366 316 330 330 282',
        ],
      },
      {
        say: 'Rita ett öra, ett öga och en näsborre.',
        paths: ['M398 182 L414 115 L444 196', dot(360, 236), circle(230, 340, 10)],
      },
      {
        say: 'Rita fyra långa ben.',
        paths: [
          'M440 642 L440 860 L478 860 L478 662',
          'M522 672 L522 860 L560 860 L560 678',
          'M660 676 L660 860 L698 860 L698 672',
          'M740 650 L740 860 L778 860 L778 626',
        ],
      },
      {
        say: 'Rita en lockig man och en svans. Gnägg!',
        paths: [
          'M444 196 Q490 216 464 250 Q510 270 484 305 Q530 325 504 360 Q546 380 520 432',
          'M806 520 C885 535 910 645 868 732',
          'M808 556 C864 578 874 658 844 720',
        ],
      },
    ],
  },
  {
    id: 'elefant',
    title: 'Elefant',
    emoji: '🐘',
    steps: [
      { say: 'Rita en stor oval – det blir kroppen.', paths: [ellipse(625, 545, 225, 155)] },
      { say: 'Rita ett runt huvud framtill.', paths: [circle(305, 410, 125)] },
      {
        say: 'Rita ett stort öra.',
        paths: ['M370 300 C462 282 510 360 494 448 C482 516 428 546 380 526'],
      },
      {
        say: 'Rita en lång snabel och ett öga.',
        paths: ['M212 475 C182 555 182 635 222 685 C238 707 270 697 264 675 C234 635 238 575 274 530', dot(265, 392)],
      },
      {
        say: 'Rita fyra tjocka ben.',
        paths: [
          'M420 670 L420 860 L482 860 L482 692',
          'M522 700 L522 860 L584 860 L584 704',
          'M678 698 L678 860 L740 860 L740 682',
          'M772 662 L772 860 L834 860 L834 618',
        ],
      },
      {
        say: 'Rita en liten svans. Prutt!',
        paths: ['M848 520 C888 540 900 580 888 612'],
      },
    ],
  },
  {
    id: 'gris',
    title: 'Gris',
    emoji: '🐷',
    steps: [
      { say: 'Rita en stor oval – det blir huvudet.', paths: [ellipse(500, 410, 215, 185)] },
      {
        say: 'Rita två spetsiga öron.',
        paths: ['M335 285 L305 165 L420 232', 'M580 232 L695 165 L665 285'],
      },
      {
        say: 'Rita en rund tryne med två hål.',
        paths: [ellipse(500, 470, 90, 60), ellipse(470, 470, 13, 22), ellipse(530, 470, 13, 22)],
      },
      { say: 'Rita ögon och en glad mun.', paths: [dot(420, 365), dot(580, 365), 'M440 555 Q500 588 560 555'] },
      {
        say: 'Rita kroppen och två ben.',
        paths: [
          'M345 545 C272 670 300 860 380 890 L620 890 C700 860 728 670 655 545',
          'M425 890 L425 820',
          'M575 890 L575 820',
        ],
      },
      {
        say: 'Rita en knorrig svans. Nöff!',
        paths: ['M700 760 C760 738 785 800 742 812 C708 820 712 770 752 770 C792 770 804 730 790 708'],
      },
    ],
  },
  {
    id: 'dino',
    title: 'Dinosaurie',
    emoji: '🦕',
    steps: [
      { say: 'Rita en stor oval – det blir kroppen.', paths: [ellipse(600, 600, 220, 140)] },
      {
        say: 'Rita en jättelång hals.',
        paths: ['M418 545 C368 445 332 330 322 245', 'M500 478 C452 400 422 322 412 252'],
      },
      {
        say: 'Rita ett litet huvud högst upp.',
        paths: ['M322 245 C262 245 222 212 232 180 C242 150 322 140 382 160 C422 175 427 220 412 252'],
      },
      { say: 'Rita ett öga och en glad mun.', paths: [dot(312, 182), 'M245 208 Q272 224 302 214'] },
      {
        say: 'Rita benen.',
        paths: [
          'M470 702 L470 860 L532 860 L532 728',
          'M562 736 L562 860 L624 860 L624 740',
          'M680 728 L680 860 L742 860 L742 712',
        ],
      },
      {
        say: 'Rita en lång svans och taggar på ryggen. Roar!',
        paths: [
          'M816 560 C890 600 930 680 962 762 C900 722 850 684 800 662',
          'M520 472 L545 420 L575 462',
          'M600 462 L625 405 L652 460',
          'M682 470 L707 418 L732 484',
          'M756 496 L782 450 L802 522',
        ],
      },
    ],
  },
  {
    id: 'anka',
    title: 'Anka',
    emoji: '🦆',
    steps: [
      {
        say: 'Rita en rund kropp med en spetsig stjärt.',
        paths: ['M300 600 C300 520 420 500 520 540 C620 580 720 520 800 470 C800 620 720 760 520 760 C380 760 300 700 300 600 Z'],
      },
      { say: 'Rita ett runt huvud.', paths: [circle(345, 432, 100)] },
      {
        say: 'Rita en näbb och ett öga.',
        paths: ['M248 440 C186 430 156 458 176 480 C206 504 254 490 260 470', dot(334, 402)],
      },
      { say: 'Rita en vinge.', paths: ['M450 600 C520 560 640 580 662 640 C600 692 500 692 450 600 Z'] },
      {
        say: 'Rita fötterna. Kvack!',
        paths: ['M470 760 L452 832 L515 832', 'M592 758 L574 832 L637 832'],
      },
    ],
  },
  {
    id: 'groda',
    title: 'Groda',
    emoji: '🐸',
    steps: [
      { say: 'Rita en bred oval – det blir kroppen.', paths: [ellipse(500, 565, 260, 200)] },
      { say: 'Rita två runda ögon på toppen.', paths: [circle(380, 385, 80), circle(620, 385, 80)] },
      {
        say: 'Rita pupiller, näsborrar och ett stort leende.',
        paths: [circle(380, 390, 30), circle(620, 390, 30), circle(470, 505, 8), circle(530, 505, 8), 'M370 565 Q500 655 630 565'],
      },
      {
        say: 'Rita framben.',
        paths: ['M385 745 C365 800 335 822 300 832 L422 832', 'M615 745 C635 800 665 822 700 832 L578 832'],
      },
      {
        say: 'Rita bakben på sidorna. Kvak!',
        paths: ['M262 610 C190 690 200 790 282 805', 'M738 610 C810 690 800 790 718 805'],
      },
    ],
  },
]

export const guideById = (id: string) => GUIDES.find((g) => g.id === id) ?? null

/** Every path of the steps up to and including `step` (0-based). */
export const pathsUpTo = (guide: Guide, step: number) =>
  guide.steps.slice(0, step + 1).flatMap((s) => s.paths)
