// Secret Wars Clock service worker: makes the site open without internet.
// Bump VERSION when you want every phone to drop its old saved copy.
var VERSION = "swclock-v1";
var FILES = [
  "./", "index.html", "theories.html", "timeline.html", "cast.html", "compare.html",
  "bg.jpeg", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // Leave the music file alone: if it is offline the page plays its built-in drone instead.
  if (url.pathname.endsWith("music.mp3") || req.headers.get("range")) return;
  // Network first, so new uploads show up right away. Saved copy is used only when offline.
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && (res.ok || res.type === "opaque")) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || (req.mode === "navigate" ? caches.match("index.html") : undefined);
      });
    })
  );
});
