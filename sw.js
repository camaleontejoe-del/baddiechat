// Service worker di BaddieChat: tiene in cache i file dell'app e mostra le notifiche push.
const CACHE = "baddie-web-v7";
const SHELL = ["./", "index.html", "style.css", "app.js", "config.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/logo-round.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;   // Supabase e media: sempre dalla rete
  // rete per prima (così gli aggiornamenti arrivano subito), cache se si è offline
  e.respondWith(
    fetch(req).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return r;
    }).catch(() => caches.match(req).then((m) => m || caches.match("index.html")))
  );
});

function preview(kind, body) {
  switch (kind) {
    case "audio": return "🎤 Messaggio vocale";
    case "video": return "🎥 Video";
    case "photo": return "📷 Foto";
    case "statusreact": return (body || "").split("\n")[0] + " ha reagito al tuo stato";
    default: return body || "";
  }
}

self.addEventListener("push", (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) {}
  const d = p.data || p || {};
  const quiet = self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => cs.some((c) => c.visibilityState === "visible" && c.focused));
  if (p.notification && !p.data) {   // messaggio con "notification" (es. buongiorno)
    e.waitUntil(quiet.then((q) => q ? null : self.registration.showNotification(p.notification.title || "BaddieChat", { body: p.notification.body || "", icon: "icons/icon-192.png", badge: "icons/icon-192.png" })));
    return;
  }
  const title = d.sender_name || d.title || "BaddieChat";
  const isGroup = d.chat_id === "group";
  const text = d.body && !d.kind ? d.body : preview(d.kind, d.body);
  // se l'app è aperta e in primo piano il messaggio si vede già lì: niente notifica
  e.waitUntil(quiet.then((q) => q ? null : self.registration.showNotification(isGroup ? "Baddie · " + title : title, {
    body: text || "Nuovo messaggio 💖",
    icon: d.sender_avatar || "icons/icon-192.png",
    badge: "icons/icon-192.png",
    tag: d.chat_id || "baddie",
    renotify: true,
    data: { chat: d.chat_id || "" },
  })));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const chat = (e.notification.data && e.notification.data.chat) || "";
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if ("focus" in c) { await c.focus(); c.postMessage({ type: "open-chat", chat }); return; }
    }
    await clients.openWindow("./index.html" + (chat ? "#chat=" + encodeURIComponent(chat) : ""));
  })());
});
