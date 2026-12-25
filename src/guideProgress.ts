import { guideById } from './guides'

/** Which guide (and step) each unfinished drawing is following, kept on the device. */
export interface GuideProgress {
  id: string
  step: number
}

const KEY = 'colorbook.guides'
/** Papers that were opened but never drawn on leave entries behind: keep only the newest. */
const MAX_ENTRIES = 200

function load(): Record<string, GuideProgress> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

export function savedGuide(pageId: string): GuideProgress | null {
  const saved = load()[pageId]
  const guide = saved && guideById(saved.id)
  if (!guide) return null
  // The guide may have been redrawn with other steps since.
  return { id: guide.id, step: Math.min(Math.max(0, Math.trunc(saved.step) || 0), guide.steps.length - 1) }
}

/** Remember (or with null: forget) the guide of a drawing. */
export function saveGuide(pageId: string, progress: GuideProgress | null) {
  const all = load()
  delete all[pageId]
  if (progress) all[pageId] = progress
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-MAX_ENTRIES))))
}
