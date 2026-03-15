// Duelist Compendium - Service Worker
// Caches all local files for full offline use

const CACHE_NAME = 'duelist-compendium-v1';

// On install: cache everything in the current directory
self.addEventListener('install', event => {
  self.skipWaiting();
  console.log('[SW] Installed');
});

// On activate: clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
  console.log('[SW] Activated');
});

// Fetch strategy: Cache First, falling back to network
// This means the app works fully offline once loaded once
self.addEventListener('fetch', event => {
  // Only handle same-origin or local file requests
  if (!event.request.url.startsWith(self.location.origin) &&
      !event.request.url.startsWith('file://')) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(event.request).then(cached => {
        if (cached) {
          // Serve from cache immediately
          // Also refresh cache in background
          fetch(event.request)
            .then(response => {
              if (response && response.status === 200) {
                cache.put(event.request, response.clone());
              }
            })
            .catch(() => {}); // silently fail if offline
          return cached;
        }

        // Not in cache — fetch and store it
        return fetch(event.request).then(response => {
          if (response && response.status === 200 && response.type !== 'opaque') {
            cache.put(event.request, response.clone());
          }
          return response;
        });
      })
    )
  );
});
