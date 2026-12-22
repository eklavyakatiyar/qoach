/* Qoach's small offline layer keeps an installed app available after one
   successful visit, while navigation requests always prefer the latest build. */
const CACHE_NAME = 'qoach-shell-v1'
const scopeUrl = new URL(self.registration.scope)
const offlineShell = [
  scopeUrl.href,
  new URL('manifest.webmanifest', scopeUrl).href,
  new URL('icons/qoach-icon-192.png', scopeUrl).href,
  new URL('icons/qoach-icon-512.png', scopeUrl).href,
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(offlineShell))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

const putIfCacheable = async (request, response) => {
  if (!response || !response.ok) return response
  const cache = await caches.open(CACHE_NAME)
  await cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const requestUrl = new URL(request.url)
  if (requestUrl.origin !== self.location.origin || !requestUrl.pathname.startsWith(scopeUrl.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => putIfCacheable(request, response))
        .catch(async () => (await caches.match(request)) || (await caches.match(scopeUrl.href))),
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const refresh = fetch(request).then((response) => putIfCacheable(request, response)).catch(() => undefined)
      return cached || refresh
    }),
  )
})
