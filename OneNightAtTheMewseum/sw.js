const VERSION = '__VERSION__'
const PRECACHE = __PRECACHE__
const CACHE = `mewseum-${VERSION}`
const SHELL = '/index.html'
const WORKERS = 6

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((key) => key.startsWith('mewseum-') && key !== CACHE).map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js' || url.pathname === '/ws' || url.pathname === '/health') return

  if (request.mode === 'navigate') {
    event.respondWith(navigate(request))
    return
  }

  event.respondWith(asset(request))
})

async function precache() {
  const cache = await caches.open(CACHE)
  const queue = PRECACHE.slice()

  const worker = async () => {
    while (queue.length) {
      const path = queue.shift()

      try {
        const response = await fetch(path)
        if (response.ok) await cache.put(path, response)
      } catch {}
    }
  }

  await Promise.all(Array.from({ length: WORKERS }, worker))
}

async function navigate(request) {
  const cache = await caches.open(CACHE)

  try {
    const response = await fetch(request)
    if (response.ok) return response
  } catch {}

  const exact = await cache.match(request)
  if (exact) return exact

  const shell = await cache.match(SHELL)
  if (shell) return shell

  return new Response('Hors ligne', { status: 503, headers: { 'content-type': 'text/plain' } })
}

async function asset(request) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(request)
  if (cached) return cached

  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(request, response.clone())
    return response
  } catch {
    return new Response('', { status: 504 })
  }
}
