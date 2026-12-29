/* =============================================================
   sw.js — Service worker : fait marcher l'appli sans Internet
   -------------------------------------------------------------
   Au premier lancement, tous les fichiers sont copiés dans le
   cache de l'iPad. Ensuite, ils sont servis depuis ce cache.
   IMPORTANT : à chaque modification de l'appli, augmenter VERSION
   pour que l'iPad télécharge la nouvelle version.
   ============================================================= */
const VERSION = 'notalire-v7';

const FICHIERS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './staff.js',
  './audio.js',
  './keyboard.js',
  './prelude.js',
  './vent.js',
  './morceau.js',
  './manifest.json',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// Installation : on met tous les fichiers en cache.
// « reload » force le téléchargement : sinon le navigateur peut redonner
// une ancienne copie, gardée ensuite pour toujours dans le nouveau cache.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

// Activation : on supprime les anciennes versions du cache
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Chaque demande de fichier : d'abord le cache, sinon Internet
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((enCache) => enCache || fetch(e.request))
  );
});
