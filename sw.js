const CACHE_NAME = "setlist-cue-manager-v2";
const APP_SHELL = [
  "./SetlistManager.html",
  "./manifest.json",
  "./icon.svg",
  "./pdfjs/pdf.mjs",
  "./pdfjs/pdf.worker.mjs"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const networkResponse = fetch(event.request);
  event.waitUntil(
    networkResponse.then(response => {
      if (!response || response.status !== 200) return;
      return caches.open(CACHE_NAME)
        .then(cache => cache.put(event.request, response.clone()))
        .catch(error => console.error("Unable to cache requested resource:", error));
    }).catch(() => {})
  );
  event.respondWith(
    networkResponse.catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      if (event.request.mode === "navigate") {
        return (await caches.match("./SetlistManager.html")) || Response.error();
      }
      return Response.error();
    })
  );
});
