const CACHE_VERSION = 'farm-pulse-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const API_CACHE = `${CACHE_VERSION}-api`;
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== API_CACHE)
          .map((key) => caches.delete(key)),
      ),
    ).then(() => self.clients.claim())
  );
});

async function notifyClients(payload) {
  const allClients = await self.clients.matchAll({ includeUncontrolled: true });
  await Promise.all(
    allClients.map((client) => client.postMessage(payload)),
  );
}

async function cacheMarketResponse(request, response) {
  if (!response || !response.ok) return response;
  const cache = await caches.open(API_CACHE);
  await cache.put(request, response.clone());
  await cache.put('/api/market/prices', response.clone());
  const cloned = response.clone();
  let body;
  try {
    body = await cloned.json();
  } catch (error) {
    body = null;
  }
  const lastSynced = body?.lastUpdated || new Date().toISOString();
  await notifyClients({ type: 'MARKET_SYNC', lastSynced, source: 'service-worker' });
  return response;
}

async function handleMarketRequest(event) {
  const { request } = event;
  try {
    const response = await fetch(request);
    return await cacheMarketResponse(request, response);
  } catch (error) {
    const cache = await caches.open(API_CACHE);
    const cachedResponse = await cache.match(request) || await cache.match('/api/market/prices');
    if (cachedResponse) {
      return cachedResponse;
    }
    return new Response(
      JSON.stringify({ success: false, message: 'Offline data temporarily unavailable' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') {
    return;
  }

  if (url.pathname.includes('/api/market/prices')) {
    event.respondWith(handleMarketRequest(event));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request)).catch(() => caches.match('/')),
    );
  }
});

async function syncMarketPrices() {
  try {
    const response = await fetch('/api/market/prices');
    if (response.ok) {
      await cacheMarketResponse(new Request('/api/market/prices'), response);
    }
  } catch (error) {
    console.warn('Background sync failed', error);
  }
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'market-prices-sync') {
    event.waitUntil(syncMarketPrices());
  }
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'REGISTER_SYNC') {
    if (self.registration.sync) {
      self.registration.sync.register('market-prices-sync').catch(() => {});
    }
  }
});
