import type { Guide } from './guides'
import { both, circle, dot, ellipse, star } from './shapes'

/** One flower petal, pointing away from the middle of the flower (degrees, 90 = down). */
const petal = (cx: number, cy: number, angle: number) => {
  const at = (deg: number, r: number) => {
    const a = ((angle + deg) * Math.PI) / 180
    return `${Math.round(cx + Math.cos(a) * r)} ${Math.round(cy + Math.sin(a) * r)}`
  }
  return `M${at(-26, 70)} C${at(-30, 235)} ${at(30, 235)} ${at(26, 70)}`
}

export const VEHICLES: Guide[] = [
  {
    id: 'bil',
    title: 'Bil',
    emoji: '🚗',
    steps: [
      { say: 'Rita två runda hjul.', paths: [circle(300, 690, 78), circle(705, 690, 78)] },
      {
        say: 'Rita bilens kaross runt hjulen.',
        paths: [
          'M200 690 L150 690 C135 690 130 680 130 665 L130 590 C130 545 155 525 200 518 L300 500 L760 500 C840 505 875 540 875 600 L875 665 C875 680 865 690 850 690 L805 690 A100 100 0 0 0 605 690 L400 690 A100 100 0 0 0 200 690',
        ],
      },
      {
        say: 'Rita taket.',
        paths: ['M300 500 L385 360 C395 345 410 340 430 340 L610 340 C630 340 645 345 655 360 L740 500'],
      },
      { say: 'Rita två fönster.', paths: ['M352 480 L412 380 L500 380 L500 480 Z', 'M535 380 L627 380 L690 480 L535 480 Z'] },
      {
        say: 'Rita en dörr, ett handtag, en lampa och fälgar. Tut tut!',
        paths: ['M517 500 L517 690', 'M545 550 L595 550', circle(830, 575, 22), circle(300, 690, 30), circle(705, 690, 30)],
      },
    ],
  },
  {
    id: 'raket',
    title: 'Raket',
    emoji: '🚀',
    steps: [
      {
        say: 'Rita raketens kropp – spetsig upptill och rak nertill.',
        paths: ['M500 110 C620 210 650 380 620 640 L380 640 C350 380 380 210 500 110 Z'],
      },
      { say: 'Rita ett streck för nosen och ett runt fönster.', paths: ['M398 262 Q500 300 602 262', circle(500, 410, 62), circle(500, 410, 38)] },
      { say: 'Rita en vinge på varje sida.', paths: both('M369 498 C300 540 265 620 270 730 L380 640') },
      {
        say: 'Rita elden under raketen.',
        paths: ['M420 640 C400 740 460 770 500 880 C540 770 600 740 580 640', 'M465 640 C460 700 485 720 500 770 C515 720 540 700 535 640'],
      },
      { say: 'Rita stjärnor runt om. Tre, två, ett, kör!', paths: [star(190, 270, 55), star(800, 200, 45), star(820, 480, 60)] },
    ],
  },
  {
    id: 'bat',
    title: 'Båt',
    emoji: '⛵',
    steps: [
      { say: 'Rita båtens skrov, som en stor skål.', paths: ['M200 640 L800 640 C780 740 720 790 640 790 L360 790 C280 790 220 740 200 640 Z'] },
      { say: 'Rita en lång mast rakt upp.', paths: ['M500 640 L500 120'] },
      {
        say: 'Rita ett stort och ett lite mindre segel.',
        paths: ['M525 210 C650 320 700 450 710 600 L525 600 Z', 'M475 270 C400 380 350 480 320 600 L475 600 Z'],
      },
      { say: 'Rita en flagga och tre runda fönster.', paths: ['M500 120 L600 155 L500 190', circle(380, 712, 28), circle(500, 712, 28), circle(620, 712, 28)] },
      {
        say: 'Rita vågor på havet. Ohoj!',
        paths: ['M120 860 Q180 820 240 860 Q300 900 360 860 Q420 820 480 860 Q540 900 600 860 Q660 820 720 860 Q780 900 840 860'],
      },
    ],
  },
]

export const FAIRY_TALES: Guide[] = [
  {
    id: 'prinsessa',
    title: 'Prinsessa',
    emoji: '👸',
    steps: [
      { say: 'Rita en cirkel – det blir huvudet.', paths: [circle(500, 290, 100)] },
      { say: 'Rita en krona med tre spetsar.', paths: ['M430 218 L415 120 L465 165 L500 95 L535 165 L585 120 L570 218'] },
      { say: 'Rita långt hår på båda sidorna.', paths: both('M405 260 C340 330 360 450 310 520 C370 540 420 500 440 370') },
      { say: 'Rita ögon och en glad mun.', paths: [dot(462, 285), dot(538, 285), 'M460 328 Q500 366 540 328'] },
      { say: 'Rita klänningens överdel.', paths: ['M470 386 L450 425 L458 560 L542 560 L550 425 L530 386'] },
      {
        say: 'Rita en stor, vid kjol med vågig kant.',
        paths: ['M458 560 C380 650 300 760 270 870 Q330 910 385 870 Q445 910 500 870 Q555 910 615 870 Q670 910 730 870 C700 760 620 650 542 560'],
      },
      {
        say: 'Rita armar och en trollstav. Simsalabim!',
        paths: [...both('M453 475 C400 545 350 590 300 620'), 'M700 620 L765 490', star(785, 435, 52)],
      },
    ],
  },
  {
    id: 'drake',
    title: 'Drake',
    emoji: '🐲',
    steps: [
      { say: 'Rita en stor oval – det blir huvudet.', paths: [ellipse(500, 300, 150, 125)] },
      { say: 'Rita två horn.', paths: both('M410 200 C400 150 385 120 350 95 C340 150 350 195 372 235') },
      {
        say: 'Rita ögon, näsborrar och ett leende.',
        paths: [dot(440, 280), dot(560, 280), circle(480, 335, 8), circle(520, 335, 8), 'M425 365 Q500 415 575 365'],
      },
      { say: 'Rita en rund kropp.', paths: ['M420 406 C330 480 320 700 390 860 L610 860 C680 700 670 480 580 406'] },
      {
        say: 'Rita en randig mage.',
        paths: [
          ...both('M455 419 C400 560 400 740 440 860'),
          'M417 565 Q500 595 583 565',
          'M411 665 Q500 695 589 665',
          'M417 768 Q500 798 583 768',
        ],
      },
      {
        say: 'Rita två stora vingar.',
        paths: both('M361 505 C300 400 200 350 120 360 C150 410 150 450 140 500 Q190 480 220 540 Q260 520 290 590 Q315 580 345 605'),
      },
      {
        say: 'Rita fötter och en svans med en spets. Roar!',
        paths: [
          ...both('M375 860 C340 860 340 910 375 910 L455 910 C490 910 490 860 455 860'),
          'M650 730 C740 770 800 740 800 660 L765 668 L815 590 L865 660 L832 660 C840 780 740 850 624 830',
        ],
      },
    ],
  },
  {
    id: 'slott',
    title: 'Slott',
    emoji: '🏰',
    steps: [
      {
        say: 'Rita en mur med tinnar, som en krona högst upp.',
        paths: ['M320 850 L320 480 L370 480 L370 520 L420 520 L420 480 L475 480 L475 520 L525 520 L525 480 L580 480 L580 520 L630 520 L630 480 L680 480 L680 850 Z'],
      },
      { say: 'Rita ett högt torn på varje sida.', paths: both('M320 850 L190 850 L190 380 L320 380 L320 480') },
      { say: 'Rita spetsiga tak på tornen.', paths: both('M165 380 L255 200 L345 380 Z') },
      { say: 'Rita en stor port.', paths: ['M420 850 L420 720 C420 630 580 630 580 720 L580 850', 'M500 850 L500 653'] },
      {
        say: 'Rita fönster och flaggor. Välkommen in!',
        paths: [
          ...both('M230 550 L230 495 C230 460 280 460 280 495 L280 550 Z'),
          'M255 200 L255 110 L325 138 L255 166',
          'M745 200 L745 110 L815 138 L745 166',
        ],
      },
    ],
  },
]

export const OTHER: Guide[] = [
  {
    id: 'glass',
    title: 'Glass',
    emoji: '🍦',
    steps: [
      {
        say: 'Rita en stor glasskula med vågig kant.',
        paths: [
          'M350 520 C290 520 290 440 345 430 C340 300 420 240 500 240 C580 240 660 300 655 430 C710 440 710 520 650 520 Q620 565 590 520 Q560 565 530 520 Q500 565 470 520 Q440 565 410 520 Q380 565 350 520 Z',
        ],
      },
      { say: 'Rita en spetsig strut under.', paths: ['M380 542 L500 890 L620 542'] },
      { say: 'Rita en kula till ovanpå.', paths: ['M390 286 C370 180 430 120 500 120 C570 120 630 180 610 286'] },
      { say: 'Rita ett körsbär högst upp.', paths: [circle(500, 85, 34), 'M505 52 Q520 20 565 18'] },
      {
        say: 'Rita rutor på struten och strössel på glassen. Mums!',
        paths: [
          'M594 618 L439 714',
          'M406 618 L561 714',
          'M561 714 L471 806',
          'M439 714 L529 806',
          'M430 380 L455 400',
          'M530 340 L560 330',
          'M570 420 L590 445',
          'M480 440 L490 470',
          'M455 200 L480 185',
          'M535 210 L555 230',
        ],
      },
    ],
  },
  {
    id: 'blomma',
    title: 'Blomma',
    emoji: '🌼',
    steps: [
      { say: 'Rita en cirkel – det blir blommans mitt.', paths: [circle(500, 330, 70)] },
      { say: 'Rita sex kronblad runt om.', paths: [240, 300, 0, 60, 120, 180].map((a) => petal(500, 330, a)) },
      { say: 'Rita en lång stjälk.', paths: ['M500 400 C510 560 490 720 500 890'] },
      {
        say: 'Rita två blad på stjälken.',
        paths: [
          'M500 680 C560 580 680 580 730 610 C690 700 580 730 500 680',
          'M497 780 C440 680 320 680 270 710 C310 800 420 830 497 780',
        ],
      },
      { say: 'Rita ett glatt ansikte. Så fin!', paths: [circle(475, 316, 8), circle(525, 316, 8), 'M468 348 Q500 380 532 348'] },
    ],
  },
]
