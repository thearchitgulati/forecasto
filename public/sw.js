// Forecasto service worker: keeps the app shell available offline.
// The last forecast lives in localStorage, so the weather API is never cached here.
const VERSION = "forecasto-v2"; // bump when cached shell files (icons) change
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Pages: network first, falling back to the cached shell when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put("/", copy));
          return res;
        })
        .catch(() => caches.match("/").then((r) => r || Response.error())),
    );
    return;
  }

  // Build assets are content-hashed: cache first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Everything else: stale while revalidate.
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    }),
  );
});

// ── Alerts (v2) ─────────────────────────────────────────────────────────────
// The server sends a small JSON message only when the weather changes what the user should do.
self.addEventListener("push", (event) => {
  let d;
  try {
    d = event.data && event.data.json();
  } catch {
    d = null;
  }
  if (!d || typeof d.title !== "string") return;
  event.waitUntil(
    self.registration.showNotification(d.title, {
      body: typeof d.body === "string" ? d.body : "",
      tag: typeof d.tag === "string" ? d.tag : "forecasto-alert", // one notification per trip per day
      icon: "/icons/icon-192.png",
      data: { url: typeof d.url === "string" && d.url.startsWith("/") ? d.url : "/", trip: d.trip === "ret" ? "ret" : "leave" },
      // Shown where the platform supports buttons (Android, desktop); elsewhere the rating is asked in the app.
      actions: [
        { action: "useful", title: "Useful" },
        { action: "not_useful", title: "Not useful" },
      ],
    }),
  );
});

function sendEvent(event, props) {
  // The service worker cannot read the browser's anonymous id, so these events carry none.
  return fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event, id: "worker", props }), keepalive: true }).catch(() => {});
}

self.addEventListener("notificationclick", (event) => {
  const n = event.notification;
  n.close();
  const trip = (n.data && n.data.trip) || "leave";
  if (event.action === "useful" || event.action === "not_useful") {
    event.waitUntil(sendEvent("alert_rated", { result: event.action, trip }));
    return;
  }
  const url = (n.data && n.data.url) || "/";
  event.waitUntil(
    sendEvent("alert_opened", { trip }).then(() =>
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
        for (const c of list) {
          try {
            await c.focus();
            return await c.navigate(url);
          } catch {
            /* fall through to opening a window */
          }
        }
        return self.clients.openWindow(url);
      }),
    ),
  );
});
