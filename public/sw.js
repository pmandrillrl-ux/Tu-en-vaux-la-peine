/* Cache hors ligne de « Tu en vaux la peine ».
 *
 * Seules les pages publiques du sas sont mises en cache. Les pages qui
 * dépendent d'une session (/buts, /banque, /profil, /connexion) ne sont jamais
 * stockées : elles ne doivent pas survivre à la fermeture de session.
 */

const VERSION = "tev-v2";
const CACHE = `tev-${VERSION}`;
const PAGES = ["/", "/urgence", "/studio"];
const PREFIXE_ASSETS = "/_next/static/";

async function precacherPage(cache, chemin) {
  try {
    const reponse = await fetch(chemin, { cache: "reload" });
    if (!reponse.ok) return;

    await cache.put(chemin, reponse.clone());

    // Met aussi en cache les morceaux JS et CSS référencés par la page.
    const html = await reponse.text();
    const morceaux = new Set(
      [...html.matchAll(/\/_next\/static\/[^"'\\\s<>]+/g)].map(
        (correspondance) => correspondance[0],
      ),
    );
    await Promise.allSettled([...morceaux].map((url) => cache.add(url)));
  } catch {
    // Hors ligne pendant l'installation : on réessaiera au prochain passage.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.all(PAGES.map((chemin) => precacherPage(cache, chemin))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((noms) =>
        Promise.all(
          noms
            .filter((nom) => nom.startsWith("tev-") && nom !== CACHE)
            .map((nom) => caches.delete(nom)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function estPagePublique(chemin) {
  const normalise = chemin.replace(/\/+$/, "") || "/";
  return PAGES.includes(normalise);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation : le réseau d'abord pour servir la dernière version, le cache
  // ensuite quand la connexion manque.
  if (request.mode === "navigate") {
    if (!estPagePublique(url.pathname)) return;

    event.respondWith(
      fetch(request)
        .then((reponse) => {
          if (reponse.ok) {
            const copie = reponse.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copie));
          }
          return reponse;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match(request)) ||
            (await cache.match(url.pathname)) ||
            (await cache.match("/")) ||
            Response.error()
          );
        }),
    );
    return;
  }

  // Données de navigation du App Router et fichiers statiques : le cache
  // d'abord, puisque ces pages sont prerendues et immuables.
  const peutEtreMisEnCache =
    url.pathname.startsWith(PREFIXE_ASSETS) || estPagePublique(url.pathname);
  if (!peutEtreMisEnCache) return;

  event.respondWith(
    caches.match(request).then((enCache) => {
      if (enCache) return enCache;

      return fetch(request).then((reponse) => {
        if (reponse.ok) {
          const copie = reponse.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copie));
        }
        return reponse;
      });
    }),
  );
});
