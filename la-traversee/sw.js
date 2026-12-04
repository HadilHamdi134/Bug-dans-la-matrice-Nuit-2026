/* La Traversée — service worker : le site fonctionne hors connexion après une première visite.
   - À l'installation, TOUS les fichiers du site sont mis en cache (liste ci-dessous).
   - Pages, styles, scripts, images et polices : le cache d'abord.
   - Fichiers JSON de data/ : le réseau d'abord (données à jour), le cache si le réseau échoue.
   - Pour publier une modification : changer VERSION. Les anciens caches sont supprimés à l'activation.
   Les adresses sont relatives à l'emplacement de ce fichier : le site peut vivre dans un sous-dossier
   (GitHub Pages). */
const VERSION = "traversee-v3";
const PREFIXE = "traversee-";
const DELAI_RESEAU_MS = 4000;

const FICHIERS = [
  "./",
  "index.html", "voyage.html", "reservation.html", "billet.html", "jeux.html", "carnet.html", "offline.html",
  "manifest.webmanifest",
  "css/animations.css", "css/base.css", "css/billet.css", "css/components.css", "css/detail.css",
  "css/enquete.css", "css/jeux.css", "css/pages.css", "css/reservation.css",
  "js/anomalies.js", "js/billet.js", "js/carte.js", "js/data.js", "js/detail.js", "js/home.js", "js/icones.js",
  "js/investigation.js", "js/carnet.js", "js/jeu-ferry.js", "js/jeux.js", "js/main.js", "js/partage.js", "js/quiz.js", "js/reservation.js",
  "js/reservations.js", "js/scores.js", "js/sieges.js", "js/validation.js", "js/widgets.js",
  "data/enquete.json", "data/quiz.json", "data/voyages.json",
  "assets/logo.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png",
  "assets/fonts/limelight-latin-400.woff2", "assets/fonts/source-sans-3-latin-variable.woff2", "assets/fonts/LICENCES.txt",
];

const adresse = (chemin) => new URL(chemin, self.registration.scope).href;
const estDonnees = (url) => url.pathname.endsWith(".json") && url.pathname.includes("/data/");

self.addEventListener("install", (evenement) => {
  evenement.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(FICHIERS.map((f) => new Request(adresse(f), { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith(PREFIXE) && n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

/** Réseau d'abord (avec délai), puis cache ; la réponse fraîche remplace celle du cache. */
async function reseauPuisCache(requete) {
  const cache = await caches.open(VERSION);
  try {
    const controle = new AbortController();
    const minuteur = setTimeout(() => controle.abort(), DELAI_RESEAU_MS);
    const reponse = await fetch(requete, { signal: controle.signal });
    clearTimeout(minuteur);
    if (reponse.ok) cache.put(requete, reponse.clone());
    return reponse;
  } catch {
    const enCache = await cache.match(requete, { ignoreSearch: true });
    return enCache ?? Response.error();
  }
}

/** Cache d'abord ; sinon le réseau, et on garde la réponse. */
async function cacheDAbord(requete) {
  const cache = await caches.open(VERSION);
  const enCache = await cache.match(requete, { ignoreSearch: true });
  if (enCache) return enCache;
  try {
    const reponse = await fetch(requete);
    if (reponse.ok) cache.put(requete, reponse.clone());
    return reponse;
  } catch {
    return Response.error();
  }
}

/** Pages : le cache d'abord (la chaîne de requête, comme ?id=TRV-101, est ignorée) ; page de secours si tout échoue. */
async function page(requete) {
  const cache = await caches.open(VERSION);
  const enCache = await cache.match(requete, { ignoreSearch: true });
  if (enCache) return enCache;
  try {
    return await fetch(requete);
  } catch {
    return (await cache.match(adresse("offline.html"))) ?? Response.error();
  }
}

self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request;
  if (requete.method !== "GET") return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;
  if (estDonnees(url)) evenement.respondWith(reseauPuisCache(requete));
  else if (requete.mode === "navigate") evenement.respondWith(page(requete));
  else evenement.respondWith(cacheDAbord(requete));
});
