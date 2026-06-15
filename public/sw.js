// Minimal service worker — required for PWA installability.
// Online-first by design (ADR-0003): we pass requests straight through to the
// network and do not cache recipe data. A later slice can add a read-cache.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", () => {
  // No-op fetch handler: presence of a fetch listener satisfies installability.
});
