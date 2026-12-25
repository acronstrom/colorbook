import type { PageBox } from './engine/regions'
import type { WritingPaper } from './pages'
import { FAIRY_TALES, OTHER, VEHICLES } from './guidesThings'
import { DIGIT_GUIDES, LETTER_GUIDES, SMALL_LETTER_GUIDES } from './letters'
import { circle, dot, ellipse } from './shapes'

/**
 * Step-by-step "learn to draw" guides for the blank paper. Original drawings made
 * from simple shapes. Coordinates are in a 1000 × 1000 box (scaled to the page).
 */
export interface GuideStep {
  /** What to draw, said to the child. */
  say: string
  /** SVG path data added in this step. */
  paths: string[]
  /** Construction shapes (drawn dashed and faint, left out of the finished picture). */
  help?: string[]
}

export interface Guide {
  id: string
  title: string
  emoji: string
  /** Writing guides: the letter or digit itself. */
  sign?: string
  /** Size of the box the steps are drawn in, if not the square GUIDE_BOX. */
  box?: PageBox
  /** Writing guides: a small letter, the ruled paper to write on, and where its lines are. */
  small?: boolean
  paper?: WritingPaper
  lines?: { y: number; dashed?: boolean }[]
  steps: GuideStep[]
}

export const GUIDE_BOX = 1000

const SQUARE_BOX: PageBox = { w: GUIDE_BOX, h: GUIDE_BOX }
export const guideBox = (guide: Guide) => guide.box ?? SQUARE_BOX

/** Where a guide's box goes on a page: as big as fits, in the middle. */
export function guideOnPage(page: PageBox, box: PageBox) {
  const scale = Math.min(page.w / box.w, page.h / box.h)
  return { x: (page.w - box.w * scale) / 2, y: (page.h - box.h * scale) / 2, scaleX: scale, scaleY: scale }
}

const ANIMALS: Guide[] = [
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
    id: 'bulldog',
    title: 'Bulldog',
    emoji: '🦴',
    steps: [
      {
        say: 'Rita ett brett huvud – smalare upptill och med stora runda kinder nertill.',
        paths: [
          'M390 200 Q500 180 610 200 C690 215 715 280 712 340 C775 390 770 520 680 548 Q500 590 320 548 C230 520 225 390 288 340 C285 280 310 215 390 200 Z',
        ],
      },
      {
        say: 'Rita två stora öron som står rakt upp, med ett mindre öra inuti.',
        paths: [
          'M296 277 C250 205 236 105 276 74 C320 62 372 130 390 200',
          'M704 277 C750 205 764 105 724 74 C680 62 628 130 610 200',
          'M316 238 C288 190 276 135 292 116 C314 116 340 165 350 213',
          'M684 238 C712 190 724 135 708 116 C686 116 660 165 650 213',
        ],
      },
      {
        say: 'Rita ögon och en stor, bred nos.',
        paths: [dot(400, 318), dot(600, 318), 'M438 372 Q500 336 562 372 Q556 424 500 428 Q444 424 438 372 Z'],
      },
      {
        say: 'Rita ett stort leende, två tänder som sticker upp och en tunga.',
        paths: [
          'M500 428 L500 456',
          'M500 456 C470 520 345 535 312 430',
          'M500 456 C530 520 655 535 688 430',
          'M378 500 L394 460 L418 505',
          'M622 500 L606 460 L582 505',
          'M471 488 C462 556 538 556 529 488',
        ],
      },
      {
        say: 'Rita rynkor i pannan och glada skrattgropar.',
        paths: [
          'M440 256 Q470 236 500 256 Q530 236 560 256',
          'M460 298 Q480 282 500 298 Q520 282 540 298',
          'M292 440 Q308 420 332 424',
          'M708 440 Q692 420 668 424',
        ],
      },
      {
        say: 'Rita en bred kropp.',
        paths: ['M300 541 C215 590 200 710 245 800', 'M700 541 C785 590 800 710 755 800'],
      },
      {
        say: 'Rita korta, kraftiga ben med stora tassar.',
        paths: [
          'M245 800 L245 846 C205 852 205 900 245 900 L365 900 C402 900 402 852 368 846 L372 745',
          'M755 800 L755 846 C795 852 795 900 755 900 L635 900 C598 900 598 852 632 846 L628 745',
          'M370 805 Q500 850 630 805',
          'M282 900 L282 876',
          'M326 900 L326 876',
          'M674 900 L674 876',
          'M718 900 L718 876',
        ],
      },
      {
        say: 'Rita ett halsband med en bricka. Vov!',
        paths: ['M254 580 Q500 690 746 580', circle(500, 661, 26)],
      },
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
      {
        say: 'Rita hjälpcirklar: två stora för bröstet och bakdelen, två små för kinden och mulen.',
        paths: [],
        help: [circle(410, 520, 95), circle(705, 515, 100), circle(268, 352, 56), circle(200, 416, 38)],
      },
      {
        say: 'Rita ryggen, magen och bröstet runt de stora cirklarna.',
        paths: [
          'M468 432 C520 452 600 458 650 446 C690 436 720 420 760 428 C790 434 806 460 806 498',
          'M398 612 C470 640 600 645 680 612',
          'M336 470 C318 520 330 580 362 614',
        ],
      },
      {
        say: 'Rita den böjda halsen upp mot huvudet.',
        paths: [
          'M468 432 C452 350 410 278 352 238',
          'M336 470 C326 420 312 380 300 352',
        ],
      },
      {
        say: 'Rita huvudet: en svängd panna ner mot mulen, mjuka läppar och en rund kind.',
        paths: [
          'M352 238 C336 222 312 220 298 234 C258 250 220 331 196 358 C180 376 168 398 168 418 C168 430 172 436 179 439 C175 447 182 456 196 456 C212 456 226 451 234 444 C256 438 278 422 296 404 C316 386 314 366 300 352',
        ],
      },
      {
        say: 'Rita öron, ett öga, en näsborre, munnen och hakan.',
        paths: [
          'M300 238 L310 176 L334 228',
          'M322 232 L340 172 L356 236',
          'M266 298 Q281 287 296 298 Q281 307 266 298 Z',
          'M216 384 C200 378 188 390 192 402 C196 412 208 410 210 401',
          'M179 439 Q195 443 212 440',
          'M234 444 C230 435 222 432 214 436',
        ],
      },
      {
        say: 'Rita frambenen – med knä, kota och hov.',
        paths: [
          'M362 614 C368 660 372 700 370 732 C368 744 372 752 374 760 L374 822 C374 836 370 848 362 860 L352 878 L398 878 L400 860 C402 850 408 840 408 828 L404 760 C404 748 406 740 406 730 C408 690 410 650 412 628',
          'M440 640 C442 680 442 710 440 736 C438 746 442 754 444 762 L444 822 C444 836 440 848 434 860 L424 878 L468 878 L470 860 C472 850 478 840 478 828 L474 762 C474 750 476 740 476 730 C476 700 474 668 472 640',
        ],
      },
      {
        say: 'Rita bakbenen – hasen pekar bakåt.',
        paths: [
          'M806 498 C812 560 804 610 790 650 C782 676 792 700 806 716 C800 730 796 744 796 760 L796 822 C796 836 800 846 804 856 L812 878 L766 878 L770 860 C762 848 760 836 760 822 L760 752 C760 730 752 708 740 688 C720 655 700 632 680 612',
          'M712 690 C724 712 728 738 728 762 L728 822 C728 836 724 848 718 860 L710 878 L752 878',
        ],
      },
      {
        say: 'Rita manen, luggen och en lång svans. Gnägg!',
        paths: [
          'M340 230 Q372 228 372 254 Q404 258 398 288 Q432 296 424 326 Q458 336 448 366 Q480 378 470 410 Q496 420 486 446',
          'M302 236 Q284 254 296 272',
          'M796 440 C852 456 884 530 876 612 C870 672 860 722 874 784 C830 746 818 684 822 622 C826 562 824 512 806 478',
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

/** The drawing guides as the gallery shows them. */
export const GUIDE_GROUPS: { title: string; guides: Guide[] }[] = [
  { title: 'Djur', guides: ANIMALS },
  { title: 'Fordon', guides: VEHICLES },
  { title: 'Sagor', guides: FAIRY_TALES },
  { title: 'Mer att rita', guides: OTHER },
]

const ALL_GUIDES = [...GUIDE_GROUPS.flatMap((g) => g.guides), ...LETTER_GUIDES, ...SMALL_LETTER_GUIDES, ...DIGIT_GUIDES]

export const guideById = (id: string) => ALL_GUIDES.find((g) => g.id === id) ?? null

/** The letter or digit after this one; null after the last one and for drawings. */
export function nextSignGuide(id: string): Guide | null {
  for (const list of [LETTER_GUIDES, SMALL_LETTER_GUIDES, DIGIT_GUIDES]) {
    const i = list.findIndex((g) => g.id === id)
    if (i >= 0) return list[i + 1] ?? null
  }
  return null
}

/** What is said (and shown) when a guide is done. */
export function finishedText(id: string) {
  if (!guideById(id)?.sign) return 'Så fint! Vill du färglägga nu?'
  const next = nextSignGuide(id)
  if (next) return `Bra jobbat! Vill du skriva ${next.small ? 'lilla ' : ''}${next.sign} nu?`
  return `Bra jobbat! Det var den sista ${id.startsWith('siffra-') ? 'siffran' : 'bokstaven'}.`
}

/** Every path of the steps up to and including `step` (0-based). */
export const pathsUpTo = (guide: Guide, step: number) =>
  guide.steps.slice(0, step + 1).flatMap((s) => s.paths)
