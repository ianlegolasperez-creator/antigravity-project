/* Service Worker Offline-First para Aula PWA */
const CACHE_STATIC = "aula-static-v1";
const CACHE_PAGES = "aula-pages-v1";
const ALLOWED_CACHES = [CACHE_STATIC, CACHE_PAGES];

const PRECACHE_ASSETS = [
  "/",
  "/rankings",
  "/alumnos",
  "/sobre-mi",
  "/catalogo",
  "/manifest.json",
  "/icon.svg",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_STATIC);
      await Promise.allSettled(
        PRECACHE_ASSETS.map(async (url) => {
          const response = await fetch(url, { cache: "no-cache" });
          if (response.ok) {
            await cache.put(url, response);
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => !ALLOWED_CACHES.includes(key))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/manifest.json" ||
    pathname === "/icon.svg" ||
    /\.(?:svg|png|jpg|jpeg|webp|ico|woff2?|css|js)$/.test(pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Estrategia Cache-First para recursos estáticos e iconos
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) {
          return cached;
        }
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            const cache = await caches.open(CACHE_STATIC);
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          return (
            (await caches.match("/icon.svg")) ||
            new Response("", { status: 503, statusText: "Sin conexión" })
          );
        }
      })(),
    );
    return;
  }

  // Estrategia Network-First con respaldo en caché para páginas y payloads RSC
  event.respondWith(
    (async () => {
      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok) {
          const cache = await caches.open(CACHE_PAGES);
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      } catch {
        const cachedExact = await caches.match(request);
        if (cachedExact) {
          return cachedExact;
        }

        if (request.mode === "navigate") {
          const cachedByPath = await caches.match(url.pathname);
          if (cachedByPath) {
            return cachedByPath;
          }
          const cachedHome = await caches.match("/");
          if (cachedHome) {
            return cachedHome;
          }
        }

        return new Response(
          "Sin conexión a internet. Abre una vista visitada previamente para trabajar en modo local.",
          {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          },
        );
      }
    })(),
  );
});

async function notifyClientsToSync() {
  const clientsList = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  for (const client of clientsList) {
    client.postMessage({ type: "AULA_SYNC_NOW" });
  }
}

self.addEventListener("sync", (event) => {
  if (event.tag === "aula-sync-queue") {
    event.waitUntil(notifyClientsToSync());
  }
});

self.addEventListener("message", (event) => {
  if (!event.data || typeof event.data !== "object") return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data.type === "TRIGGER_SYNC") {
    event.waitUntil(notifyClientsToSync());
  }
});
