/* ICECE 2026 app (installed from "Add to Home Screen"): keeps the paper list, paper pages and
   program usable offline at the venue.
   - Pages, papers.json, CSS and JS: network first (always fresh when online, so pages and their
     scripts never get out of step after a deploy), cached copy when offline.
   - Images: cached copy first, refreshed in the background.
   Bump VERSION when the list of core files changes. */
const VERSION = "v2";
const CACHE = `icece2026-${VERSION}`;
const CORE = [
  "./",
  "./papers/",
  "./papers/paper",
  "./papers/papers.json",
  "./papers/papers.css",
  "./papers/papers.js",
  "./styles.css",
  "./scripts.js",
  "./assets/app/icon-192.png",
];

// A redirected response cannot be served for a navigation (Safari refuses it): store a clean copy.
const clean = async (res) =>
  res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res;

// The host may serve /papers/paper.html as /papers/paper and /papers/ as /papers/index.html.
const altUrls = (url) => {
  const u = new URL(url);
  u.search = "";
  const p = u.pathname, out = [u.href];
  const add = (path) => { const x = new URL(u.href); x.pathname = path; out.push(x.href); };
  if (p.endsWith("/")) add(p + "index.html");
  else if (p.endsWith("/index.html")) add(p.slice(0, -"index.html".length));
  else if (p.endsWith(".html")) add(p.slice(0, -5));
  else add(p + ".html");
  return out;
};

const fromCache = async (request) => {
  const cache = await caches.open(CACHE);
  for (const url of altUrls(request.url)) {
    const hit = await cache.match(url, { ignoreSearch: true });
    if (hit) return hit;
  }
  return undefined;
};

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async (path) => {
      try {
        const res = await fetch(new Request(path, { cache: "reload" }));
        if (res.ok) await cache.put(new URL(path, self.registration.scope).href, await clean(res));
      } catch (e) { /* offline during install: cached later on use */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("icece2026-") && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;

  const networkFirst = req.mode === "navigate" || /\.(json|html|js|css|webmanifest)$/.test(url.pathname);
  if (networkFirst) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) {
          const copy = await clean(res.clone());
          const key = new URL(req.url); key.search = "";      // one copy per page, whatever ?id=
          caches.open(CACHE).then((c) => c.put(key.href, copy));
        }
        return res;
      } catch (e) {
        return (await fromCache(req)) || new Response("Offline, and this page has not been opened before.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await fromCache(req);
    const refresh = fetch(req).then(async (res) => {
      if (res.ok) { const copy = await clean(res.clone()); (await caches.open(CACHE)).put(req.url, copy); }
      return res;
    }).catch(() => cached);
    return cached || refresh;
  })());
});
