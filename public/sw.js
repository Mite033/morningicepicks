/* Morning Ice Picks service worker
 * - Precaches the app shell so it opens instantly and works offline.
 * - /api/slate and /api/history: network-first with a short timeout, falling back to the
 *   last cached copy (so the 7:30 AM slate is always available, even on a weak connection).
 * - Push: shows the daily alert and refreshes the cached slate in the background.
 */
const VERSION = "v2";
const STATIC_CACHE = `mip-static-${VERSION}`;
const PAGE_CACHE = `mip-pages-${VERSION}`;
const DATA_CACHE = `mip-data-${VERSION}`;
const KEEP = [STATIC_CACHE, PAGE_CACHE, DATA_CACHE];
const PRECACHE = ["/", "/builder", "/history", "/settings", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png"];
const DATA_TIMEOUT_MS = 2500;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGE_CACHE);
      await Promise.allSettled(PRECACHE.map((url) => cache.add(url)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !KEEP.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

async function networkFirstWithTimeout(request, cacheName, ms) {
  const cache = await caches.open(cacheName);
  const key = new URL(request.url).pathname;
  const network = fetch(request).then((res) => {
    if (res.ok) cache.put(key, res.clone());
    return res;
  });
  network.catch(() => {});
  try {
    const first = await Promise.race([network, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);
    if (first) return first;
  } catch (e) {
    /* offline: fall through to cache */
  }
  const cached = await cache.match(key);
  if (cached) return cached;
  return network;
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch (e) {
    const cached = (await cache.match(request, { ignoreVary: true })) || (await cache.match(request.url, { ignoreVary: true }));
    if (cached) return cached;
    if (request.mode === "navigate") {
      const shell = await cache.match("/");
      if (shell) return shell;
    }
    throw e;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  if (path.startsWith("/api/cron") || path.startsWith("/api/push")) return;

  if (path === "/api/slate" || path === "/api/history") {
    event.respondWith(networkFirstWithTimeout(req, DATA_CACHE, DATA_TIMEOUT_MS));
    return;
  }
  if (path.startsWith("/_next/static/") || path.startsWith("/icons/") || path === "/manifest.json") {
    event.respondWith(cacheFirst(req, STATIC_CACHE));
    return;
  }
  if (req.mode === "navigate" || req.headers.get("RSC")) {
    event.respondWith(networkFirst(req, PAGE_CACHE));
  }
});

async function refreshSlateCache() {
  try {
    const res = await fetch("/api/slate", { cache: "no-store" });
    if (res.ok) {
      const cache = await caches.open(DATA_CACHE);
      await cache.put("/api/slate", res);
    }
  } catch (e) {
    /* offline: nothing to refresh */
  }
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Morning Ice Picks";
  const options = {
    body: data.body || "Today's 7:30 AM NHL Parlays are live.",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: "daily-slate",
    data: { url: data.url || "/" },
  };
  event.waitUntil(Promise.all([self.registration.showNotification(title, options), refreshSlateCache()]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of all) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(target).catch(() => {});
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
