const C = "lawhati-v2";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// network-first, fall back to cache (keeps the app fresh, still works offline)
function netFirst(req, key) {
  return fetch(req, { cache: "no-store" })
    .then(r => {
      if (r && r.ok) {
        const cp = r.clone();
        caches.open(C).then(c => c.put(key, cp));
      }
      return r;
    })
    .catch(() => caches.match(key).then(r => r || caches.match("./index.html")));
}

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;

  if (e.request.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/")) {
    e.respondWith(netFirst(e.request, new Request(u.origin + "/index.html")));
    return;
  }
  if (u.pathname.endsWith("/data/state.json") || u.pathname.endsWith("/data/live.json")) {
    e.respondWith(netFirst(e.request, new Request(u.origin + u.pathname)));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
