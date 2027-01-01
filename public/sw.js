// Opens the timer without internet, and shows daily reminders.
// The page adds ?v=<build>, so each deploy installs a fresh copy.
const CACHE = `focus-portal-${new URL(self.location).searchParams.get("v")}`;
const OFFLINE_PAGE = "/offline";

async function saveOfflinePage() {
  const cache = await caches.open(CACHE);
  const response = await fetch(OFFLINE_PAGE, { cache: "reload" });
  if (!response.ok) throw new Error("Couldn't load the offline page");
  const html = await response.clone().text();
  await cache.put(OFFLINE_PAGE, response);
  // Everything that page needs: scripts, styles and fonts.
  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+/g));
  await Promise.all([...files].map((file) => cache.add(file)));
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(saveOfflinePage());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith("focus-portal-") && name !== CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const page = await caches.match(OFFLINE_PAGE);
        return page ?? Response.error();
      }),
    );
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Their names change whenever their contents do, so a copy is never stale.
    event.respondWith(
      caches.match(request).then((saved) => saved ?? fetch(request)),
    );
  }
});

self.addEventListener("push", (event) => {
  const { title, body } = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(title ?? "Focus Portal", {
      body: body ?? "Your flashcards are ready.",
      icon: "/icons/icon-192.png",
      // A new reminder replaces yesterday's.
      tag: "daily-reminder",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/study"));
});
