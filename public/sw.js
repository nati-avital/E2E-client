/* E2E service worker: האפליקציה נפתחת ועובדת גם בלי רשת.
   דפים: רשת קודם, ואם אין – העותק האחרון. קבצים סטטיים: מהמטמון ומתעדכנים ברקע.
   בקשות לשרתים אחרים (Supabase וכו׳) לא נוגעים בהן. */
const CACHE = "e2e-v3";
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/manifest.webmanifest", "/favicon.svg"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !FONT_HOSTS.includes(url.host)) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          // רק דף האפליקציה נשמר כעותק של "/". דפי המידע (נגישות, פרטיות) נשמרים לפי הכתובת שלהם.
          const copy = res.clone();
          const key = url.pathname === "/" ? "/" : req;
          void caches.open(CACHE).then((c) => c.put(key, copy));
          return res;
        })
        .catch(() => caches.match(url.pathname === "/" ? "/" : req).then((r) => r || caches.match("/")).then((r) => r || Response.error())),
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      const network = fetch(req)
        .then((res) => {
          if (res.ok || res.type === "opaque") void cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});
