export interface Palette {
  id: string
  name: string
  icon: string
  colors: string[]
}

export const PALETTES: Palette[] = [
  {
    id: 'klara',
    name: 'Klara',
    icon: '🎨',
    colors: [
      '#D32F2F', '#F44336', '#FF5722', '#FF9800', '#FFC107', '#FFEB3B',
      '#CDDC39', '#8BC34A', '#4CAF50', '#009688', '#00BCD4', '#03A9F4',
      '#2196F3', '#3F51B5', '#673AB7', '#9C27B0', '#E91E63', '#FF4081',
      '#795548', '#5D4037', '#9E9E9E', '#607D8B', '#212121', '#FFFFFF',
    ],
  },
  {
    id: 'pastell',
    name: 'Pastell',
    icon: '🍬',
    colors: [
      '#F8BBD0', '#F48FB1', '#E57373', '#FF8A65', '#FFB74D', '#FFD54F',
      '#FFF59D', '#DCE775', '#AED581', '#81C784', '#4DB6AC', '#80DEEA',
      '#81D4FA', '#64B5F6', '#7986CB', '#B39DDB', '#CE93D8', '#F5E6D3',
      '#D7B899', '#A1887F', '#6D4C41', '#BDBDBD', '#757575', '#333333',
    ],
  },
  {
    id: 'neon',
    name: 'Neon',
    icon: '⚡',
    colors: [
      '#FF1744', '#FF4081', '#F50057', '#D500F9', '#AA00FF', '#651FFF',
      '#3D5AFE', '#2979FF', '#00B0FF', '#00E5FF', '#1DE9B6', '#00E676',
      '#76FF03', '#C6FF00', '#FFEA00', '#FFC400', '#FF9100', '#FF3D00',
      '#212121', '#FFFFFF',
    ],
  },
  {
    id: 'natur',
    name: 'Natur & hud',
    icon: '🌿',
    colors: [
      '#FFE0BD', '#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#5C3A1E',
      '#F6D365', '#B55239', '#3B2219', '#E8D5A8', '#B3E5FC', '#4FC3F7',
      '#0277BD', '#9CCC65', '#7CB342', '#2E7D32', '#33691E', '#FFB300',
      '#E65100', '#A1887F', '#6D4C41', '#90A4AE', '#212121', '#FFFFFF',
    ],
  },
]

export const paletteById = (id: string) => PALETTES.find((p) => p.id === id) ?? PALETTES[0]
