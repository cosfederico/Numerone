// Offline support: always the newest files when online, the saved copy when offline or on a slow network.
const CACHE = 'numerone'
const FILES = [
  './', 'style.css', 'app.js', 'core.js', 'strings.js', 'manifest.webmanifest',
  'inter.woff2', 'libre_caslon_text.woff2', 'icon-180.png', 'icon-512.png',
]

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()),
))
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(e.request.url, res.clone())
    return res
  })
  e.waitUntil(fresh.catch(() => {}))
  const saved = () => caches.match(e.request.url, { ignoreSearch: true })
  const slow = new Promise(done => setTimeout(done, 3000)).then(saved)
  e.respondWith(
    Promise.race([fresh, slow.then(hit => hit ?? fresh)]).catch(async () => (await saved()) ?? Response.error()),
  )
})
