// Marine Drive Mumbai — Offline-First Persistent Local Device Service Worker
const CACHE = 'marinedrive-local-v5';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/ajzz.js',
  './src/audio.js',
  './src/carmesh.js',
  './src/casse.js',
  './src/crash.js',
  './src/crash_cam.js',
  './src/crash_phys.js',
  './src/december.js',
  './src/glx.js',
  './src/habits.js',
  './src/main.js',
  './src/meshes.js',
  './src/persos_gen.js',
  './src/pietons3d.js',
  './src/raga.js',
  './src/score.js',
  './src/sfx.js',
  './src/sh_car.js',
  './src/sh_carmesh.js',
  './src/sh_casse.js',
  './src/sh_common.js',
  './src/sh_fx.js',
  './src/sh_objects.js',
  './src/sh_post.js',
  './src/sh_world.js',
  './src/ui.js',
  './src/world.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(
        APP_SHELL.map((u) =>
          cache.match(u, { ignoreSearch: true }).then((hit) =>
            hit ? null : fetch(u).then((res) => (res && res.ok ? cache.put(u, res) : null)).catch(() => {})
          )
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isBinaryAsset = /\.(bin|jpg|png|mp3|json|glb)$/i.test(url.pathname);

  if (isBinaryAsset) {
    // Pure local Cache-First: zero network traffic once stored on device
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      })
    );
    return;
  }

  // Instant Local Load (Stale-While-Revalidate): serves immediately from local device drive,
  // and silently refreshes updates in the background when online.
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const bgUpdate = fetch(req).then((res) => {
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      }).catch(() => null);

      if (hit) {
        e.waitUntil(bgUpdate);
        return hit;
      }
      const res = await bgUpdate;
      if (res) return res;
      throw new Error('Offline & uncached: ' + url.pathname);
    })
  );
});
