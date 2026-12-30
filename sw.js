const CACHE_NAME = "setlist-cue-manager-v3";
const APP_SHELL = [
  "./SetlistManager.html",
  "./manifest.json",
  "./icon.svg",
  "./pdfjs/pdf.mjs",
  "./pdfjs/pdf.worker.mjs",
  "./pdfjs/offline-assets.json"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(APP_SHELL);
      const assetList = await cache.match("./pdfjs/offline-assets.json");
      if (!assetList) throw new Error("The PDF.js offline asset list is unavailable.");
      const supportAssets = await assetList.json();
      await cache.addAll(supportAssets.map(path => `./pdfjs/${path}`));
    })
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
