/** The start page's choices: one per thing to do. */
export type SectionId = 'mala' | 'siffror' | 'fritt' | 'rita' | 'skriva' | 'mina'

export const SECTIONS: { id: SectionId; title: string; color: string }[] = [
  { id: 'mala', title: 'Måla', color: '#FCE4EC' },
  { id: 'siffror', title: 'Måla efter siffror', color: '#E8EAF6' },
  { id: 'fritt', title: 'Rita fritt', color: '#E0F7FA' },
  { id: 'rita', title: 'Lär dig rita', color: '#FFF3E0' },
  { id: 'skriva', title: 'Lär dig skriva', color: '#E8F5E9' },
  { id: 'mina', title: 'Mina målningar', color: '#F3E5F5' },
]
