// Service worker: push notifications + offline reading.
//
// Offline strategy (network first, so nobody gets a stale page while online):
// - Pages: always fetched from the network. Each public page you read is kept in
//   a small cache and only served from it when the network fails. Without a
//   copy, the localized /offline page is shown.
// - /_astro/* assets have hashed names and never change: served from cache
//   first, so saved pages keep their CSS, fonts and scripts offline.
// - API calls, admin, dashboard, profiles and forms are never cached.
// Bump VERSION to drop every cached copy on the next visit.

const VERSION = 'v3'
const PAGES = `pages-${VERSION}`
const ASSETS = `assets-${VERSION}`
const KEEP = new Set([PAGES, ASSETS])
const MAX_PAGES = 40
const MAX_ASSETS = 150
const OFFLINE_PAGES = ['/offline', '/es/offline']

// Personal or interactive routes: always from the network, never stored
const PRIVATE_PREFIXES = [
  '/api/',
  '/admin',
  '/dashboard',
  '/es/panel',
  '/@',
  '/es/@',
  '/contact',
  '/es/contactame',
  '/_actions',
  '/_server-islands',
]

async function purgeAllCaches() {
  const cacheNames = await caches.keys()
  await Promise.all(cacheNames.map(name => caches.delete(name)))
}

// Keep the newest entries: Cache API keys come back in insertion order
async function trim(cacheName, max) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map(k => cache.delete(k)))
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then(cache => cache.addAll(OFFLINE_PAGES.map(url => new Request(url, { cache: 'reload' }))))
      .catch(() => {
        // Offline pages are a nice-to-have; never block the push worker on them
      })
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(names => Promise.all(names.filter(n => !KEEP.has(n)).map(n => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', event => {
  if (event.data?.type === 'PURGE_CACHE') {
    event.waitUntil(purgeAllCaches())
  }
})

function isPrivate(pathname) {
  return PRIVATE_PREFIXES.some(prefix => pathname.startsWith(prefix))
}

async function pageFromNetwork(request) {
  const url = new URL(request.url)
  try {
    const response = await fetch(request)
    const type = response.headers.get('content-type') || ''
    const cacheControl = response.headers.get('cache-control') || ''
    if (
      response.ok &&
      !response.redirected &&
      type.includes('text/html') &&
      !/no-store|private/.test(cacheControl) &&
      !isPrivate(url.pathname)
    ) {
      const copy = response.clone()
      const cache = await caches.open(PAGES)
      // Re-insert so the page counts as recently read
      await cache.delete(url.pathname)
      await cache.put(url.pathname, copy)
      await trim(PAGES, MAX_PAGES + OFFLINE_PAGES.length)
    }
    return response
  } catch (error) {
    const cached = await caches.match(url.pathname, { cacheName: PAGES })
    if (cached) return cached
    const offline = url.pathname === '/es' || url.pathname.startsWith('/es/') ? '/es/offline' : '/offline'
    const fallback = await caches.match(offline, { cacheName: PAGES })
    if (fallback) return fallback
    throw error
  }
}

async function assetFromCache(request) {
  const cached = await caches.match(request, { cacheName: ASSETS })
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) {
    const cache = await caches.open(ASSETS)
    await cache.put(request, response.clone())
    await trim(ASSETS, MAX_ASSETS)
  }
  return response
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isPrivate(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(pageFromNetwork(request))
    return
  }

  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(assetFromCache(request))
  }
})

// Push notification received
self.addEventListener('push', event => {
  const defaultData = {
    title: 'New Notification',
    body: 'You have a new notification',
    icon: '/favicon.svg',
  }

  let data = defaultData
  try {
    data = event.data?.json() ?? defaultData
  } catch {
    data = defaultData
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || '/favicon.svg',
      badge: '/favicon.svg',
      data: data.data,
      tag: data.tag,
      // Admin messages ask to stay on screen; new-post broadcasts close on their own
      requireInteraction: data.requireInteraction === true,
    }),
  )
})

// Notification click handler
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href

  event.waitUntil(
    (async () => {
      const clientList = await clients.matchAll({ type: 'window', includeUncontrolled: true })
      // Prefer a tab already on the exact URL (ignoring hash)
      const targetPath = new URL(url).pathname
      const match = clientList.find(c => new URL(c.url).pathname === targetPath)

      if (match) {
        try {
          // navigate() rejects for tabs this worker doesn't control; fall back below
          const navigated = await match.navigate(url)
          await (navigated || match).focus()
          return
        } catch {
          // Open a new tab instead of doing nothing
        }
      }

      await clients.openWindow(url)
    })(),
  )
})
