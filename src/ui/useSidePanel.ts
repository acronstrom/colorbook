import { useSyncExternalStore } from 'react'

/** Landscape iPad: the page is limited by the height, so there is room for the colours beside it. */
const query = window.matchMedia('(orientation: landscape) and (min-width: 900px) and (min-height: 560px)')

const subscribe = (cb: () => void) => {
  query.addEventListener('change', cb)
  return () => query.removeEventListener('change', cb)
}

/** True when colours and stickers sit in a panel beside the page instead of in the bottom bar. */
export const useSidePanel = () => useSyncExternalStore(subscribe, () => query.matches)
