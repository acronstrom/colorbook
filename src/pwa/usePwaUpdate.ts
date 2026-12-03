import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/**
 * Registers the service worker (offline support) and applies new versions only
 * when it is safe: while the gallery is showing, after the painting has been saved.
 * A child is never interrupted mid-drawing by a reload.
 */
export function usePwaUpdate(safeToReload: boolean, beforeReload: () => Promise<void>) {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Look for updates every hour while the app stays open.
      if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000)
    },
  })

  useEffect(() => {
    if (!needRefresh || !safeToReload) return
    void beforeReload().then(() => updateServiceWorker(true))
  }, [needRefresh, safeToReload, beforeReload, updateServiceWorker])
}
