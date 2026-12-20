/* Kabo GFAA – service worker : application et bibliothèque disponibles hors connexion. */
const VERSION = 'kabo-gfaa-v2'
const ESSENTIEL = ['/', '/index.html', '/data/referentiel-ceb.json', '/favicon.svg', '/manifest.webmanifest']

/** Met en cache l'essentiel et les fichiers /assets/… cités par index.html (noms changeant à chaque version). */
async function installer() {
  const cache = await caches.open(VERSION)
  await cache.addAll(ESSENTIEL)
  const page = await (await cache.match('/index.html')).text()
  const fichiers = [...page.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  await cache.addAll([...new Set(fichiers)])
}

self.addEventListener('install', (ev) => {
  ev.waitUntil(installer().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function depuisReseau(requete, cle) {
  const rep = await fetch(requete)
  if (rep.ok && rep.type === 'basic') {
    const cache = await caches.open(VERSION)
    await cache.put(cle ?? requete, rep.clone())
  }
  return rep
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request
  const url = new URL(req.url)
  // La génération par IA a toujours besoin du réseau ; les autres sites ne sont pas mis en cache.
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  if (req.mode === 'navigate') {
    // Pages : réseau d'abord (version à jour), sinon l'application en cache.
    ev.respondWith(depuisReseau(req, '/index.html').catch(() => caches.match('/index.html')))
    return
  }
  if (url.pathname.startsWith('/assets/')) {
    // Fichiers avec empreinte dans le nom : le cache suffit.
    ev.respondWith(caches.match(req).then((c) => c ?? depuisReseau(req)))
    return
  }
  // Données et autres fichiers : réponse immédiate depuis le cache, mise à jour en arrière-plan.
  ev.respondWith(
    caches.match(req).then((c) => {
      const maj = depuisReseau(req).catch(() => c)
      if (c) ev.waitUntil(maj)
      return c ?? maj
    }),
  )
})
