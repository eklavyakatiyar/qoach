/// <reference types="vite/client" />

export function registerServiceWorker(): void {
  // Vite's development server should stay free of an offline cache. The
  // service worker is registered only by the production GitHub Pages build.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    const installBase = manifest ? new URL('./', manifest.href) : new URL('./', window.location.href)
    const serviceWorkerUrl = new URL('sw.js', installBase)

    void navigator.serviceWorker.register(serviceWorkerUrl, { scope: installBase.pathname }).catch((error: unknown) => {
      // Installing is optional; the learning app remains fully usable if a
      // restrictive browser or network policy declines offline support.
      console.warn('Qoach offline install support could not be enabled.', error)
    })
  })
}
