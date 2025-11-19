const CACHE_NAME = 'lista-cache-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/styles.2.css',
  '/app.js',
  '/datos_transferencia.jpg',
  '/POSTER.jpg',
  '/manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  // network-first for API calls, cache-first for static assets
  if (req.url.includes('/api/')) {
    event.respondWith(
      fetch(req).then(res => {
        // update cache with fresh response
        const resClone = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, resClone));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // cache-first for everything else
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(networkRes => {
        if (req.method === 'GET') {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return networkRes;
      }).catch(() => {
        // fallback to index.html for navigation
        if (req.mode === 'navigate') return caches.match('/index.html');
      });
    })
  );
});

/* Background sync: enviar la "outbox" guardada en IndexedDB */
self.addEventListener('sync', event => {
  if (event.tag === 'sync-transfers') {
    event.waitUntil(sendQueuedTransfers());
  }
});

/* IndexedDB helpers */
function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('lista-db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getAllOutbox(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readonly');
    const store = tx.objectStore('outbox');
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function clearOutbox(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readwrite');
    const store = tx.objectStore('outbox');
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/* Enviar items de la cola (replace '/api/transfers' por tu endpoint real si aplica) */
async function sendQueuedTransfers() {
  try {
    const db = await openIDB();
    const items = await getAllOutbox(db);
    if (!items || items.length === 0) return;

    for (const item of items) {
      try {
        await fetch('/api/transfers', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify(item)
        });
      } catch (err) {
        // si falla una, detenemos para reintentar después
        return;
      }
    }
    await clearOutbox(db);
  } catch (err) {
    // error; volverá a intentarse en siguiente sync
  }
}