import { useCallback, useSyncExternalStore } from 'react'

function useMedia(query: string) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', cb)
      return () => list.removeEventListener('change', cb)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

export const useLandscape = () => useMedia('(orientation: landscape)')

/**
 * True when colours and stickers sit in a panel beside the page instead of in the
 * bottom bar (landscape iPad: more width than the page needs).
 */
export const useSidePanel = () =>
  useMedia('(orientation: landscape) and (min-width: 900px) and (min-height: 560px)')
