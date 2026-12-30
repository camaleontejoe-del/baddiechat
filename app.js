/* BaddieChat - versione web (PWA). Stesso backend Supabase dell'app Android. */
(() => {
"use strict";
const C = window.BADDIE_CONFIG || {};
const VERSION = "web 1.7";
const MAX_VIDEO = 45 * 1024 * 1024;
const REACTIONS = ["❤️", "😂", "😮", "😢", "👍", "🙏"];
const NAME_COLORS = ["#E91E63", "#9C27B0", "#FF7043", "#D81B60", "#7E57C2", "#F06292", "#C2185B", "#FB8C00"];
const STATUS_BGS = ["#E91E63", "#9C27B0", "#FF7043", "#F06292", "#7E57C2", "#FB8C00"];
const EPOCH = "1970-01-01T00:00:00Z";
const GROUP = "group";
const LOGO = "icons/logo-round.png";

// ------------------------------------------------------------------ utilità
const $ = (s, r = document) => r.querySelector(s);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v;   // solo per icone SVG fisse
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const ICON = {
  back: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/></svg>',
  cam: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><circle cx="12" cy="12" r="3.2"/><path d="M9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 8V4l8 8-8 8v-4H4V8z"/></svg>',
  tick1: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
  tick2: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41 6 19l1.41-1.41L1.83 12 .41 13.41z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.2 14.2L11 13V7h1.5v5.2l4.5 2.7-.8 1.3z"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>',
};
const icon = (n) => h("span", { html: ICON[n], style: "display:inline-flex" });
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }));
const enc = encodeURIComponent;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function toast(t, ms = 2600) {
  const el = $("#toast"); el.textContent = t; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), ms);
}
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const pad = (n) => String(n).padStart(2, "0");
const fmtTime = (ms) => { const d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
function dayKey(ms) { const d = new Date(ms); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function dayLabel(ms) {
  const t = new Date(); const y = new Date(Date.now() - 864e5);
  const k = dayKey(ms);
  if (k === dayKey(t.getTime())) return "Oggi";
  if (k === dayKey(y.getTime())) return "Ieri";
  return new Date(ms).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: new Date(ms).getFullYear() === t.getFullYear() ? undefined : "numeric" });
}
const fmtWhen = (ms) => (dayKey(ms) === dayKey(Date.now()) ? "" : new Date(ms).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) + " ") + fmtTime(ms);
const fmtDur = (ms) => { const s = Math.round((ms || 0) / 1000); return Math.floor(s / 60) + ":" + pad(s % 60); };
function colorFor(id) { let x = 0; for (const c of String(id)) x = (x * 31 + c.charCodeAt(0)) | 0; return NAME_COLORS[Math.abs(x) % NAME_COLORS.length]; }
function linkify(text) {
  const out = []; const re = /(https?:\/\/[^\s<]+)/g; let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    let url = m[1], tail = "";
    const t = url.match(/[).,;:!?]+$/); if (t) { tail = t[0]; url = url.slice(0, -tail.length); }
    out.push(h("a", { href: url, target: "_blank", rel: "noopener noreferrer", text: url, onclick: (e) => e.stopPropagation() }));
    if (tail) out.push(tail);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// ------------------------------------------------------------------ stato locale (IndexedDB)
let S = null;
const newState = () => ({
  me: null, role: "baddie", relation: "", parentOf: "", roleSet: false, inGroup: true, lastSeq: 0, lastReceiptTs: EPOCH, lastReactionTs: EPOCH, lastDelTs: EPOCH,
  users: {}, msgs: {}, statuses: {}, seenSt: {}, reacts: {}, rcpts: {}, deleted: {}, tomb: {}, pushStatus: "",
});
const idb = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open("baddiechat", 1);
      r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("blobs"); };
      r.onsuccess = () => { idb.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  get(store, key) { return new Promise((res) => { const q = idb.db.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); },
  put(store, key, val) { return new Promise((res) => { const t = idb.db.transaction(store, "readwrite"); t.objectStore(store).put(val, key); t.oncomplete = () => res(true); t.onerror = () => res(false); }); },
  del(store, key) { return new Promise((res) => { const t = idb.db.transaction(store, "readwrite"); t.objectStore(store).delete(key); t.oncomplete = () => res(); t.onerror = () => res(); }); },
};
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => idb.put("kv", "state", S), 700); }
const listeners = new Set();
let notifyT = 0;
function bump() { save(); clearTimeout(notifyT); notifyT = setTimeout(() => listeners.forEach((f) => { try { f(); } catch (e) { console.error(e); } }), 30); }

// ------------------------------------------------------------------ API Supabase
const API = {
  devKey() {
    if (!S.devKey) { const b = new Uint8Array(32); crypto.getRandomValues(b); S.devKey = Array.from(b, (v) => v.toString(16).padStart(2, "0")).join(""); save(); }
    return S.devKey;
  },
  hdr(extra) { const x = { apikey: C.supabaseAnonKey, "x-baddie-key": API.devKey() }; if ((C.supabaseAnonKey || "").startsWith("eyJ")) x.Authorization = "Bearer " + C.supabaseAnonKey; return Object.assign(x, extra || {}); },
  async req(method, path, body, prefer, raw) {
    const headers = API.hdr();
    let payload;
    if (body !== undefined) { if (raw) { payload = body; } else { payload = JSON.stringify(body); headers["Content-Type"] = "application/json"; } }
    if (prefer) headers.Prefer = prefer;
    if (raw && raw.type) headers["Content-Type"] = raw.type;
    if (raw && raw.upsert) headers["x-upsert"] = "true";
    const r = await fetch(C.supabaseUrl + path, { method, headers, body: payload });
    const txt = await r.text();
    if (r.status === 404) { const e = new Error("404"); e.status = 404; throw e; }
    if (!r.ok) { const e = new Error("HTTP " + r.status + ": " + txt.slice(0, 160)); e.status = r.status; throw e; }
    return txt ? JSON.parse(txt) : null;
  },
  get: (p) => API.req("GET", p),
  post: (p, b, pref) => API.req("POST", p, b, pref),
  async users() {
    let rows;
    const tries = ["id,name,avatar_url,removed,in_group,role,relation,parent_of,chat_ok,group_ok", "id,name,avatar_url,removed,in_group,role,relation,parent_of", "id,name,avatar_url,removed,in_group", "id,name,avatar_url,removed"];
    for (let i = 0; i < tries.length; i++) {
      try { rows = await API.get("/rest/v1/users?select=" + tries[i] + "&order=created_at.asc"); break; } catch (e) { if (i === tries.length - 1) throw e; }
    }
    // chi non è autorizzato (né chat né gruppo) non compare tra i contatti
    rows = rows.filter((o) => o.id === (S.me && S.me.id) || o.chat_ok !== false || o.group_ok !== false);
    return rows.map((o) => ({ id: o.id, name: o.name || "", avatarUrl: o.avatar_url || null, removed: !!o.removed, inGroup: o.in_group !== false && o.group_ok !== false, chatOk: o.chat_ok !== false,
      role: o.role || "baddie", relation: o.relation || "", parentOf: o.parent_of || "" }));
  },
  setRole: (id, role, relation, parentOf, inGroup) => API.req("PATCH", "/rest/v1/users?id=eq." + enc(id), { role, relation: relation || null, parent_of: parentOf || null, in_group: inGroup }, "return=minimal"),
  upsertUser: (id, name, avatar) => API.post("/rest/v1/users?on_conflict=id", [{ id, name, avatar_url: avatar, removed: false }], "resolution=merge-duplicates,return=minimal"),
  setInGroup: (id, v) => API.req("PATCH", "/rest/v1/users?id=eq." + enc(id), { in_group: v }, "return=minimal"),
  myAccess: () => API.post("/rest/v1/rpc/my_access", {}),
  claimDevice: (id) => API.post("/rest/v1/rpc/claim_device", { p_user: id }),
  registerUser: (id, name, avatar) => API.post("/rest/v1/rpc/register_user", { p_id: id, p_name: name, p_avatar: avatar || "" }),
  patchProfile: (id, name, avatar) => API.req("PATCH", "/rest/v1/users?id=eq." + enc(id), { name, avatar_url: avatar, removed: false }, "return=minimal"),
  baddiesForSignup: () => API.post("/rest/v1/rpc/baddies_for_signup", {}),
  registerDevice: (u, t) => API.post("/rest/v1/rpc/register_device", { p_user: u, p_token: t }),
  async messages(after, me) {
    const or = S.me && S.me.role === "family" && !S.inGroup ? `(chat_id.like.*${me}*)` : `(chat_id.eq.group,chat_id.like.*${me}*)`;
    const rows = await API.get(`/rest/v1/messages?select=*&seq=gt.${after}&or=${enc(or)}&order=seq.asc&limit=200`);
    return rows.map((o) => ({
      id: o.id, chatId: o.chat_id, senderId: o.sender_id, kind: o.kind, body: o.body || "", mediaUrl: o.media_url || null,
      durationMs: o.duration_ms || 0, createdAt: Date.parse(o.created_at), seq: o.seq, pending: false,
      replyTo: o.reply_to || null, fwd: !!o.fwd,
    }));
  },
  insertMessage(m) {
    const o = { id: m.id, chat_id: m.chatId, sender_id: m.senderId, kind: m.kind, body: m.body, duration_ms: m.durationMs || 0 };
    if (m.mediaUrl) o.media_url = m.mediaUrl; if (m.replyTo) o.reply_to = m.replyTo; if (m.fwd) o.fwd = true;
    return API.post("/rest/v1/messages?on_conflict=id", [o], "resolution=ignore-duplicates,return=minimal");
  },
  setReaction: (mid, uid, emoji) => API.post("/rest/v1/reactions?on_conflict=message_id,user_id", [{ message_id: mid, user_id: uid, emoji }], "resolution=merge-duplicates,return=minimal"),
  reactions: (since) => API.get(`/rest/v1/reactions?select=message_id,user_id,emoji,updated_at&updated_at=gt.${enc(since)}&order=updated_at.asc&limit=1000`),
  insertDeletions: (mid, uids) => uids.length ? API.post("/rest/v1/message_deletions?on_conflict=message_id,user_id", uids.map((u) => ({ message_id: mid, user_id: u })), "resolution=ignore-duplicates,return=minimal") : null,
  deletions: (me, since) => API.get(`/rest/v1/message_deletions?select=message_id,created_at&user_id=eq.${enc(me)}&created_at=gt.${enc(since)}&order=created_at.asc&limit=500`),
  statuses() { const since = new Date(Date.now() - 864e5).toISOString(); return API.get(`/rest/v1/statuses?select=*&created_at=gt.${enc(since)}&order=created_at.asc&limit=300`); },
  insertStatus: (s) => API.post("/rest/v1/statuses?on_conflict=id", [{ id: s.id, user_id: s.userId, kind: s.kind, body: s.body, bg: s.bg || null, media_url: s.mediaUrl || null, duration_ms: s.durationMs || 0 }], "resolution=ignore-duplicates,return=minimal"),
  async deleteStatus(s) {
    await API.req("DELETE", "/rest/v1/statuses?id=eq." + enc(s.id), undefined, "return=minimal");
    const p = (s.mediaUrl || "").split("/object/public/media/")[1];
    if (p && p.startsWith("status/")) { try { await API.req("DELETE", "/storage/v1/object/media/" + p); } catch (_) {} }
  },
  upsertReceipts: (list) => list.length ? API.post("/rest/v1/receipts?on_conflict=message_id,user_id", list, "resolution=merge-duplicates,return=minimal") : null,
  receipts: (sender, since) => API.get(`/rest/v1/receipts?select=message_id,user_id,delivered_at,read_at,updated_at&sender_id=eq.${enc(sender)}&updated_at=gt.${enc(since)}&order=updated_at.asc&limit=1000`),
  publicUrl: (p) => `${C.supabaseUrl}/storage/v1/object/public/media/${p}`,
  async upload(path, blob, mime) {
    await API.req("POST", "/storage/v1/object/media/" + path, blob, undefined, { type: mime || blob.type || "application/octet-stream", upsert: true });
    return API.publicUrl(path);
  },
};

// ------------------------------------------------------------------ dati e sincronizzazione
const R = {
  openChat: null,          // chat aperta ora
  inFlight: new Set(),
  syncing: false,
  me: () => S.me && S.me.id,
  canChat(o) {
    if (!S.me || o.id === S.me.id) return true;
    const orole = o.role || "baddie";
    return S.me.role === "family" ? ((orole === "baddie" && o.id === S.me.parentOf) || (orole === "family" && !!S.me.parentOf && o.parentOf === S.me.parentOf)) : (orole === "baddie" || (orole === "family" && o.parentOf === S.me.id));
  },
  users: () => Object.values(S.users).filter((u) => R.canChat(u)),
  user: (id) => S.users[id] || (S.me && id === S.me.id ? { id, name: S.me.name, avatarUrl: S.me.avatar || null } : null),
  dm: (a, b) => "dm:" + [a, b].sort().join("_"),
  peer: (chatId, me) => chatId.replace("dm:", "").split("_").find((i) => i !== me) || "",
  chatTitle: (id) => (id === GROUP ? "Baddie" : (R.user(R.peer(id, R.me())) || {}).name || "Amica"),
  contacts: () => R.users().filter((u) => u.id !== R.me() && !u.removed),
  groupMembers: () => Object.values(S.users).filter((u) => u.id !== R.me() && !u.removed && u.inGroup),
  visible: (m) => !S.deleted[m.id],
  chatMsgs(chatId) { return Object.values(S.msgs).filter((m) => m.chatId === chatId && !S.deleted[m.id]).sort((a, b) => (a.createdAt - b.createdAt) || (a.seq - b.seq)); },
  recipients(m) { return m.chatId === GROUP ? R.groupMembers().map((u) => u.id) : [R.peer(m.chatId, R.me())]; },
  tick(m) {
    if (m.pending) return "pending";
    const rs = R.recipients(m); if (!rs.length) return "sent";
    const rc = S.rcpts[m.id] || {};
    if (rs.every((u) => rc[u] && rc[u].r > 0)) return "read";
    if (rs.every((u) => rc[u] && (rc[u].d > 0 || rc[u].r > 0))) return "deliv";
    return "sent";
  },
  unread(chatId) { return Object.values(S.msgs).filter((m) => m.chatId === chatId && m.senderId !== R.me() && !m.read && !S.deleted[m.id] && m.kind !== "system").length; },
  totalUnread() {
    let n = 0;
    for (const m of Object.values(S.msgs)) if (m.senderId !== R.me() && !m.read && !S.deleted[m.id] && m.kind !== "system" && (m.chatId !== GROUP || S.inGroup)) n++;
    return n;
  },
  lastMsg(chatId) { let best = null; for (const m of Object.values(S.msgs)) if (m.chatId === chatId && !S.deleted[m.id] && (!best || m.createdAt > best.createdAt)) best = m; return best; },
  myReaction: (mid) => (S.reacts[mid] || {})[R.me()] || "",
  statusesOf: (uid) => Object.values(S.statuses).filter((s) => s.userId === uid).sort((a, b) => a.createdAt - b.createdAt),
  hasUnseen: (uid) => R.statusesOf(uid).some((s) => !S.seenSt[s.id]),
  previewText(m) {
    switch (m.kind) {
      case "audio": return "🎤 Messaggio vocale";
      case "video": return "🎥 Video";
      case "photo": return "📷 Foto";
      case "statusreact": return m.body.split("\n")[0] + " Reazione a uno stato";
      default: return m.body;
    }
  },

  // ---- ricezione
  insertServerMsg(m, historical) {
    const me = R.me();
    if (S.deleted[m.id]) return false;
    if (S.tomb[m.id]) { S.deleted[m.id] = true; delete S.tomb[m.id]; return true; }
    const ex = S.msgs[m.id];
    if (ex) { ex.seq = m.seq; ex.pending = false; if (m.mediaUrl) ex.mediaUrl = m.mediaUrl; return false; }
    const incoming = m.senderId !== me;
    m.read = !incoming || historical || m.kind === "system";
    m.delivSent = !incoming || historical || m.kind === "system";
    S.msgs[m.id] = m;
    if (incoming && !historical && m.kind !== "system" && document.visibilityState === "visible" && R.openChat !== m.chatId) {
      const u = R.user(m.senderId);
      toast("💬 " + (u ? u.name : "Baddie") + ": " + R.previewText(m).slice(0, 60));
    }
    return true;
  },

  // autorizzazione dell'amministratrice (v8): senza, si vede solo la schermata "in attesa"
  async refreshAccess() {
    if (!S.me || !S.me.name) return;
    try {
      let a = await API.myAccess();
      if (!a.bound) {
        try { await API.claimDevice(S.me.id); a = await API.myAccess(); }
        catch (e) {
          if (e.status === 404) throw e;
          if (/non_consentito|utente_assente/.test(String(e.message))) { S.access = { gated: true, chat: false, group: false, note: "Questo telefono non è ancora riconosciuto. Chiedi all'amministratrice di consentire il nuovo telefono." }; bump(); return; }
          return;
        }
      }
      S.access = { gated: true, chat: !!a.chat_ok, group: !!a.group_ok, note: "" }; bump();
    } catch (e) { if (e.status === 404) { S.access = { gated: false, chat: true, group: true, note: "" }; bump(); } }
  },
  allowed() { const a = S.access; return !a || !a.gated || a.chat || a.group; },
  async syncOnce(withUsers) {
    if (R.syncing || !S.me || !navigator.onLine) return;
    if (!R.allowed()) return;
    R.syncing = true;
    const me = R.me(); let changed = false;
    try {
      if (withUsers) {
        const us = await API.users();
        const map = {}; for (const u of us) map[u.id] = u;
        if (JSON.stringify(map) !== JSON.stringify(S.users)) { S.users = map; changed = true; }
        const mine = map[me]; if (mine && S.inGroup !== mine.inGroup) { S.inGroup = mine.inGroup; changed = true; }
        try {
          const sts = await API.statuses(); const next = {};
          for (const o of sts) next[o.id] = { id: o.id, userId: o.user_id, kind: o.kind, body: o.body || "", bg: o.bg || null, mediaUrl: o.media_url || null, durationMs: o.duration_ms || 0, createdAt: Date.parse(o.created_at) };
          if (JSON.stringify(next) !== JSON.stringify(S.statuses)) { S.statuses = next; changed = true; }
        } catch (_) {}
      }
      const historical = !S.synced;   // il primissimo scaricamento è lo storico: niente ricevute né avvisi
      for (;;) {
        const batch = await API.messages(S.lastSeq, me);
        if (!batch.length) break;
        for (const m of batch) {
          if (!(m.chatId === GROUP && !S.inGroup) && R.insertServerMsg(m, historical)) changed = true;
          if (m.seq > S.lastSeq) S.lastSeq = m.seq;
        }
        if (batch.length < 200) break;
      }
      S.synced = true;
      try { changed = (await R.sendDelivered(me)) || changed; } catch (_) {}
      try { await R.retryPending(); } catch (_) {}
      try { changed = (await R.pullReceipts(me)) || changed; } catch (_) {}
      try { changed = (await R.pullReactions()) || changed; } catch (_) {}
      try { changed = (await R.pullDeletions(me)) || changed; } catch (_) {}
      if (R.openChat && document.visibilityState === "visible") { try { await R.markRead(R.openChat); } catch (_) {} }
    } finally { R.syncing = false; }
    if (changed) bump();
  },
  async sendDelivered(me) {
    const list = Object.values(S.msgs).filter((m) => m.senderId !== me && !m.delivSent && m.kind !== "system");
    if (!list.length) return false;
    const t = new Date().toISOString();
    await API.upsertReceipts(list.map((m) => ({ message_id: m.id, user_id: me, sender_id: m.senderId, delivered_at: t })));
    for (const m of list) m.delivSent = true;
    return true;
  },
  async pullReceipts(me) {
    const rows = await API.receipts(me, S.lastReceiptTs);
    if (!rows.length) return false;
    for (const r of rows) {
      const rc = (S.rcpts[r.message_id] = S.rcpts[r.message_id] || {});
      rc[r.user_id] = { d: r.delivered_at ? Date.parse(r.delivered_at) : 0, r: r.read_at ? Date.parse(r.read_at) : 0 };
    }
    S.lastReceiptTs = rows[rows.length - 1].updated_at; return true;
  },
  async pullReactions() {
    const rows = await API.reactions(S.lastReactionTs);
    if (!rows.length) return false;
    for (const r of rows) { (S.reacts[r.message_id] = S.reacts[r.message_id] || {})[r.user_id] = r.emoji || ""; }
    S.lastReactionTs = rows[rows.length - 1].updated_at; return true;
  },
  async pullDeletions(me) {
    const rows = await API.deletions(me, S.lastDelTs);
    if (!rows.length) return false;
    let ch = false;
    for (const d of rows) { if (S.msgs[d.message_id]) { S.deleted[d.message_id] = true; ch = true; } else S.tomb[d.message_id] = true; }
    S.lastDelTs = rows[rows.length - 1].created_at; return ch;
  },
  async markRead(chatId) {
    const me = R.me();
    const list = Object.values(S.msgs).filter((m) => m.chatId === chatId && m.senderId !== me && !m.read && m.kind !== "system" && !S.deleted[m.id]);
    if (!list.length) return;
    const t = new Date().toISOString();
    await API.upsertReceipts(list.map((m) => ({ message_id: m.id, user_id: me, sender_id: m.senderId, delivered_at: t, read_at: t })));
    for (const m of list) { m.read = true; m.delivSent = true; }
    bump();
  },

  // ---- invio
  addLocal(m) { S.msgs[m.id] = m; bump(); R.doSend(m.id); },
  baseMsg(chatId, kind, body, extra) {
    return Object.assign({ id: uuid(), chatId, senderId: R.me(), kind, body, mediaUrl: null, durationMs: 0, createdAt: Date.now(), seq: 0, pending: true, replyTo: null, fwd: false, read: true, delivSent: true }, extra || {});
  },
  sendText(chatId, text, replyTo, fwd) { R.addLocal(R.baseMsg(chatId, "text", text, { replyTo: replyTo || null, fwd: !!fwd })); },
  async sendMedia(chatId, kind, blob, ext, durationMs, replyTo, fwd) {
    const m = R.baseMsg(chatId, kind, "", { durationMs, replyTo: replyTo || null, fwd: !!fwd, ext, mime: blob.type });
    await idb.put("blobs", m.id, blob);
    R.addLocal(m);
  },
  async retryPending() { for (const m of Object.values(S.msgs)) if (m.senderId === R.me() && m.pending) await R.doSend(m.id); },
  async doSend(id) {
    if (R.inFlight.has(id)) return; R.inFlight.add(id);
    try {
      const m = S.msgs[id]; if (!m || !m.pending) return;
      if (["audio", "video", "photo"].includes(m.kind) && !m.mediaUrl) {
        const blob = await idb.get("blobs", id); if (!blob) return;
        m.mediaUrl = await API.upload(`chat/${m.id}.${m.ext || "bin"}`, blob, m.mime || blob.type);
      }
      await API.insertMessage(m);
      m.pending = false; await idb.del("blobs", id); bump();
    } catch (e) { /* si riprova al prossimo giro */ } finally { R.inFlight.delete(id); }
  },
  async forward(m, chatId) {
    if (m.kind === "text") { R.sendText(chatId, m.body, null, true); return true; }
    try {
      const r = await fetch(m.mediaUrl); if (!r.ok) throw 0;
      const blob = await r.blob();
      const ext = (m.mediaUrl.split("?")[0].split(".").pop() || "bin").toLowerCase();
      await R.sendMedia(chatId, m.kind, blob, ext, m.durationMs, null, true);
      return true;
    } catch (_) { return false; }
  },
  reactToStatus(s, emoji) {
    const preview = (s.kind === "text" ? s.body.slice(0, 70) : s.kind === "photo" ? (s.body ? "📷 " + s.body.slice(0, 60) : "📷 Foto") : (s.body ? "🎥 " + s.body.slice(0, 60) : "🎥 Video")).replace(/\n/g, " ");
    R.addLocal(R.baseMsg(R.dm(R.me(), s.userId), "statusreact", emoji + "\n" + preview));
  },
  async react(m, emoji) {
    const me = R.me(); const cur = R.myReaction(m.id); const e = cur === emoji ? "" : emoji;
    (S.reacts[m.id] = S.reacts[m.id] || {})[me] = e; bump();
    try { await API.setReaction(m.id, me, e); } catch (_) {}
  },
  deleteTargets(m) {
    const rc = S.rcpts[m.id] || {};
    return R.recipients(m).filter((u) => !(rc[u] && rc[u].r > 0));
  },
  deleteForMe(m) { S.deleted[m.id] = true; bump(); },
  async deleteForAll(m) {
    if (!m.pending) await API.insertDeletions(m.id, R.deleteTargets(m));
    S.deleted[m.id] = true; bump();
  },
  postSystem(chatId, text) { R.addLocal(R.baseMsg(chatId, "system", text)); },
  async setInGroup(on) {
    await API.setInGroup(R.me(), on);
    S.inGroup = on; if (S.users[R.me()]) S.users[R.me()].inGroup = on;
    R.postSystem(GROUP, S.me.name + (on ? " è entrata nel gruppo 👋" : " è uscita dal gruppo"));
    bump();
  },
  async changeRole(role, relation, parentOf, announce) {
    const fam = role === "family"; const wasIn = S.inGroup;
    const stayFam = fam && S.me.role === "family" && S.me.roleSet;
    const newIn = fam ? (stayFam && wasIn) : true;
    if (wasIn && !newIn && announce) R.postSystem(GROUP, S.me.name + " è uscita dal gruppo");
    await API.setRole(S.me.id, role, fam ? relation : "", fam ? parentOf : "", newIn);
    S.me.role = role; S.me.relation = fam ? relation : ""; S.me.parentOf = fam ? parentOf : ""; S.me.roleSet = true; S.inGroup = newIn;
    if (S.users[S.me.id]) Object.assign(S.users[S.me.id], { role, relation: S.me.relation, parentOf: S.me.parentOf, inGroup: newIn });
    if (!wasIn && newIn && announce) R.postSystem(GROUP, S.me.name + " è entrata nel gruppo 👋");
    await idb.put("kv", "state", S); bump();
  },
  async saveProfile(name, avatarBlob) {
    if (!S.me) S.me = { id: uuid(), name: "", avatar: "" };
    let url = S.me.avatar || "";
    if (avatarBlob) url = (await API.upload(`avatars/${S.me.id}.jpg`, avatarBlob, "image/jpeg")) + "?v=" + Date.now();
    try { await API.registerUser(S.me.id, name, url); }
    catch (e) { if (e.status === 404) await API.upsertUser(S.me.id, name, url); else throw e; }   // 404 = server non ancora aggiornato alla v8
    S.me.name = name; S.me.avatar = url;
    S.users[S.me.id] = Object.assign({}, S.users[S.me.id] || {}, { id: S.me.id, name, avatarUrl: url || null, removed: false, inGroup: S.inGroup, role: S.me.role, relation: S.me.relation, parentOf: S.me.parentOf });
    bump();
  },
  async postStatus(kind, body, bg, blob, ext, durationMs) {
    const id = uuid(); let url = null;
    if (blob) url = await API.upload(`status/${id}.${ext}`, blob, blob.type || (kind === "photo" ? "image/jpeg" : "video/mp4"));
    const s = { id, userId: R.me(), kind, body, bg: bg || null, mediaUrl: url, durationMs: durationMs || 0, createdAt: Date.now() };
    await API.insertStatus(s);
    S.statuses[id] = s; S.seenSt[id] = true; bump();
  },
  async removeStatus(s) { await API.deleteStatus(s); delete S.statuses[s.id]; bump(); },
};

// ------------------------------------------------------------------ media: foto, video, audio
function pickFile(accept, capture) {
  return new Promise((res) => {
    const i = h("input", { type: "file", accept, style: "position:fixed;left:-999px;opacity:0" });
    if (capture) i.setAttribute("capture", capture);
    i.addEventListener("change", () => { const f = i.files && i.files[0]; i.remove(); res(f || null); });
    document.body.append(i); i.click();
  });
}
async function loadBitmap(file) {
  if (window.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (_) {} }
  return new Promise((res, rej) => { const url = URL.createObjectURL(file); const im = new Image(); im.onload = () => { res(im); URL.revokeObjectURL(url); }; im.onerror = rej; im.src = url; });
}
/** Ridimensiona una foto (lato lungo max) e la salva in JPEG; square = ritaglio quadrato (avatar). */
async function prepImage(file, max, square) {
  const bmp = await loadBitmap(file);
  const w = bmp.width, hh = bmp.height;
  let sx = 0, sy = 0, sw = w, sh = hh, dw, dh;
  if (square) { const s = Math.min(w, hh); sx = (w - s) / 2; sy = (hh - s) / 2; sw = sh = s; dw = dh = Math.min(max, s); }
  else { const k = Math.min(1, max / Math.max(w, hh)); dw = Math.round(w * k); dh = Math.round(hh * k); }
  const cv = h("canvas"); cv.width = dw; cv.height = dh;
  const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, dw, dh); ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, dw, dh);
  return new Promise((res) => cv.toBlob((b) => res(b), "image/jpeg", 0.85));
}
function videoInfo(file) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file); const v = document.createElement("video");
    v.preload = "metadata"; v.muted = true; v.playsInline = true;
    const done = (d) => { URL.revokeObjectURL(url); res(d); };
    v.onloadedmetadata = () => done(isFinite(v.duration) ? Math.round(v.duration * 1000) : 0);
    v.onerror = () => done(0); setTimeout(() => done(0), 4000);
    v.src = url;
  });
}
function videoExt(file) {
  const n = (file.name || "").split(".").pop().toLowerCase();
  if (["mp4", "mov", "webm", "3gp", "m4v"].includes(n)) return n;
  const t = file.type || ""; return t.includes("quicktime") ? "mov" : t.includes("webm") ? "webm" : t.includes("3gpp") ? "3gp" : "mp4";
}
const recorder = {
  rec: null, chunks: [], stream: null, t0: 0, mime: "", timer: 0,
  pickMime() { for (const m of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"]) if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m; return ""; },
  async start() {
    if (!window.MediaRecorder || !navigator.mediaDevices) throw new Error("no-rec");
    recorder.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recorder.mime = recorder.pickMime();
    recorder.rec = new MediaRecorder(recorder.stream, recorder.mime ? { mimeType: recorder.mime } : undefined);
    recorder.chunks = []; recorder.rec.ondataavailable = (e) => e.data && e.data.size && recorder.chunks.push(e.data);
    recorder.rec.start(); recorder.t0 = Date.now();
  },
  stop(keep) {
    return new Promise((res) => {
      const r = recorder.rec; if (!r) return res(null);
      r.onstop = () => {
        recorder.stream && recorder.stream.getTracks().forEach((t) => t.stop());
        const dur = Date.now() - recorder.t0;
        const type = (r.mimeType || recorder.mime || "audio/mp4").split(";")[0];
        const blob = keep ? new Blob(recorder.chunks, { type }) : null;
        recorder.rec = null; res(blob ? { blob, dur, ext: type.includes("webm") ? "webm" : "m4a", type } : null);
      };
      try { r.stop(); } catch (_) { res(null); }
    });
  },
};
// riproduttore audio unico: parte il successivo se è un vocale consecutivo
const player = {
  a: new Audio(), id: null, list: [],
  play(m, list) {
    if (player.id === m.id) { player.a.paused ? player.a.play() : player.a.pause(); return; }
    player.id = m.id; player.list = list; player.a.src = m.mediaUrl; player.a.play().catch(() => toast("Non riesco a riprodurre questo audio 😕"));
    player.ui();
  },
  ui() {
    document.querySelectorAll(".audio").forEach((el) => {
      const on = el.dataset.id === player.id; const playing = on && !player.a.paused;
      el.querySelector(".pp").innerHTML = playing ? ICON.pause : ICON.play;
      el.querySelector(".fill").style.width = on && player.a.duration ? (player.a.currentTime / player.a.duration * 100) + "%" : "0";
    });
  },
};
player.a.preload = "auto"; player.a.setAttribute("playsinline", "");
["play", "pause", "timeupdate", "ended"].forEach((ev) => player.a.addEventListener(ev, player.ui));
player.a.addEventListener("ended", () => {
  const i = player.list.findIndex((x) => x.id === player.id);
  const nxt = i >= 0 ? player.list[i + 1] : null;
  if (nxt && nxt.kind === "audio" && nxt.mediaUrl) { player.id = nxt.id; player.a.src = nxt.mediaUrl; player.a.play().catch(() => {}); player.ui(); }
  else { player.id = null; player.ui(); }
});

// ------------------------------------------------------------------ componenti comuni
function avatar(u, size, zoom) {
  const st = `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;`;
  let el;
  if (u === "group") el = h("div", { class: "av", style: st + "background:#fff" }, h("img", { src: LOGO, alt: "" }));
  else if (u && u.avatarUrl) {
    const img = h("img", { src: u.avatarUrl, alt: "", loading: "lazy" });
    el = h("div", { class: "av", style: st + "background:" + colorFor(u.id) }, img);
    img.addEventListener("error", () => { img.remove(); el.textContent = (u.name || "?").trim().charAt(0).toUpperCase(); });
  } else el = h("div", { class: "av", style: st + "background:" + colorFor(u ? u.id : "?"), text: ((u && u.name) || "?").trim().charAt(0).toUpperCase() });
  if (zoom) { el.style.cursor = "zoom-in"; el.addEventListener("click", (e) => { e.stopPropagation(); openAvatarViewer(u); }); }
  return el;
}
function overlay(content, opts) {
  opts = opts || {};
  const o = h("div", { class: "overlay" + (opts.center ? " center" : "") }, content);
  const close = () => { o.remove(); opts.onClose && opts.onClose(); };
  const t0 = Date.now();   // il "click" fantasma dopo una pressione lunga non deve chiudere subito la finestra
  o.addEventListener("click", (e) => { if (e.target === o && Date.now() - t0 > 450) close(); });
  document.body.append(o); return close;
}
function openAvatarViewer(u) {
  const src = u === "group" ? LOGO : (u && u.avatarUrl);
  const f = h("div", { class: "full", onclick: () => f.remove() }, h("button", { class: "iconbtn x", html: ICON.close }),
    src ? h("img", { src }) : h("div", { class: "av", style: `width:200px;height:200px;font-size:90px;background:${colorFor(u && u.id)}`, text: ((u && u.name) || "?").charAt(0).toUpperCase() }));
  document.body.append(f);
}
function confirmDialog(title, text, okLabel, onOk) {
  let close; close = overlay(h("div", { class: "dialog" }, h("h2", { text: title }), h("p", { text, style: "margin:0;color:var(--muted)" }),
    h("div", { class: "btns" }, h("button", { class: "btn ghost", text: "Annulla", onclick: () => close() }), h("button", { class: "btn", text: okLabel, onclick: () => { close(); onOk(); } }))), { center: true });
}
function chooserSheet(title, options) {   // options: [{label, icon, danger, fn}]
  let close; const box = h("div", { class: "sheet" }, title ? h("h2", { text: title }) : null,
    options.map((o) => h("button", { class: "opt" + (o.danger ? " danger" : ""), onclick: () => { close(); o.fn(); } }, h("span", { text: o.icon || "", style: "font-size:22px;width:28px;text-align:center" }), o.label)));
  close = overlay(box); return close;
}
function chatPicker(title, onPick) {
  const items = [];
  if (S.inGroup) items.push({ id: GROUP, name: "Baddie", u: "group" });
  for (const u of R.contacts()) items.push({ id: R.dm(R.me(), u.id), name: u.name, u });
  let close;
  const box = h("div", { class: "sheet" }, h("h2", { text: title }), items.length ? items.map((it) =>
    h("div", { class: "row", onclick: () => { close(); onPick(it.id); } }, avatar(it.u, 44), h("div", { class: "mid" }, h("div", { class: "name", text: it.name })))) : h("div", { class: "empty", text: "Nessuna chat disponibile" }));
  close = overlay(box);
}

// ------------------------------------------------------------------ navigazione
let view = { name: "home", tab: 0 };
let currentRefresh = null;
listeners.add(() => { updateBadge(); currentRefresh && currentRefresh(); });
function updateBadge() { try { const n = R.totalUnread(); if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (_) {} }
function mount(el, refresh) { const app = $("#app"); app.replaceChildren(el); currentRefresh = refresh || null; }
function go(v, push) {
  view = v;
  if (v.name === "chat") { R.openChat = v.id; if (push) history.pushState({ chat: v.id }, ""); renderChat(v.id); }
  else { R.openChat = null; renderHome(); }
}
window.addEventListener("popstate", () => { if (view.name === "chat") go({ name: "home", tab: view.tab || 0 }); });

// ------------------------------------------------------------------ prima schermata / installazione
function renderInstall() {
  mount(h("div", { class: "onb" },
    h("img", { class: "logo", src: "icons/icon-192.png", alt: "" }),
    h("h1", { text: "BaddieChat 💖" }),
    h("p", { text: "Per usare l'app e ricevere le notifiche su iPhone devi prima aggiungerla alla schermata Home:" }),
    h("ol", null,
      h("li", null, "Apri questo link con ", h("b", { text: "Safari" })),
      h("li", null, "Tocca il tasto ", h("b", { text: "Condividi" }), " (il quadrato con la freccia in su)"),
      h("li", null, "Scegli ", h("b", { text: "Aggiungi alla schermata Home" })),
      h("li", null, "Apri ", h("b", { text: "BaddieChat" }), " dall'icona rosa 💕")),
    h("a", { class: "link", href: "#", text: "Continua nel browser (senza notifiche)", onclick: (e) => { e.preventDefault(); sessionStorage.setItem("skipInstall", "1"); start(); } })));
}
function roleChooser(st) {
  const box = h("div", { class: "rolebox" });
  const draw = async () => {
    const opt = (sel, emoji, title, sub, fn) => h("div", { class: "rolecard" + (sel ? " sel" : ""), onclick: fn }, h("span", { class: "re", text: emoji }), h("div", null, h("b", { text: title }), h("small", { text: sub })));
    const kids = [
      opt(st.role === "baddie", "💅", "Sono una Baddie", "Chatti con le altre Baddie, nel gruppo e con i tuoi familiari", () => { st.role = "baddie"; draw(); }),
      opt(st.role === "family", "👨‍👩‍👧", "Sono mamma, papà, nonno o nonna di una Baddie", "Chatti con la tua Baddie e, se vuoi, partecipi al gruppo", () => { st.role = "family"; draw(); }),
    ];
    if (st.role === "family") {
      const rels = [["mamma", "Mamma"], ["papà", "Papà"], ["nonna", "Nonna"], ["nonno", "Nonno"]];
      kids.push(h("div", { class: "relrow" }, ...rels.map(([k, l]) => h("button", { class: "chip" + (st.relation === k ? " sel" : ""), text: l, onclick: () => { st.relation = k; draw(); } }))));
      const list = h("div", { class: "kidlist" }, h("small", { text: "Carico le Baddie…" }));
      kids.push(h("b", { text: "Di quale Baddie?", style: "margin-top:6px" }), list);
      box.replaceChildren(...kids);
      try {
        let us0; try { us0 = (await API.baddiesForSignup()).map((o) => ({ id: o.id, name: o.name || "", role: "baddie", removed: false })); } catch (e) { if (e.status !== 404) throw e; us0 = await API.users(); }
        const us = us0.filter((u) => (u.role || "baddie") === "baddie" && !u.removed && u.id !== (S.me && S.me.id));
        list.replaceChildren(...(us.length ? us.sort((a, b) => a.name.localeCompare(b.name)).map((u) => h("div", { class: "rolecard" + (st.parentOf === u.id ? " sel" : ""), onclick: () => { st.parentOf = u.id; draw(); } }, avatar(u, 36), h("b", { text: u.name }))) : [h("small", { text: "Nessuna Baddie ha ancora creato il profilo. Falla registrare per prima 💖" })]));
      } catch (_) { list.replaceChildren(h("small", { text: "Non riesco a caricare l'elenco. Controlla internet." })); }
      return;
    }
    box.replaceChildren(...kids);
  };
  draw();
  return box;
}
const roleValid = (st) => st.role === "baddie" || (st.relation && st.parentOf);
function renderRoleSetup() {
  const st = { role: "baddie", relation: "", parentOf: "" }; let busy = false;
  const btn = h("button", { class: "btn", text: "Continua 💖", onclick: async () => {
    if (!roleValid(st)) { toast("Completa le scelte"); return; } if (busy) return;
    busy = true; btn.disabled = true;
    try { await R.changeRole(st.role, st.relation, st.parentOf, false); start(); } catch (e) { toast("Non riesco a salvare 😕 Controlla internet e che il server sia aggiornato."); busy = false; btn.disabled = false; }
  } });
  mount(h("div", { class: "onb" }, h("h1", { text: "Ciao " + S.me.name + "! 💖" }),
    h("p", { text: "Ora le chat sono organizzate per ruolo: le Baddie chattano tra loro e con i propri familiari, ma non con i familiari delle altre. Dicci chi sei:" }), roleChooser(st), btn));
}
function renderOnboarding() {
  let avatarBlob = null, busy = false; const st = { role: "baddie", relation: "", parentOf: "" };
  const pickEl = h("div", { class: "photo-pick", text: "📷", onclick: async () => {
    const f = await pickFile("image/*"); if (!f) return;
    try { avatarBlob = await prepImage(f, 512, true); pickEl.replaceChildren(h("img", { src: URL.createObjectURL(avatarBlob) })); } catch (_) { toast("Non riesco a leggere la foto"); }
  } });
  const name = h("input", { class: "field-in", placeholder: "Come ti chiami?", maxlength: 30, style: "max-width:300px;text-align:center" });
  const btn = h("button", { class: "btn", text: "Entra 💖", onclick: async () => {
    const n = name.value.trim(); if (!n) { toast("Scrivi il tuo nome"); return; } if (busy) return;
    if (!roleValid(st)) { toast("Completa le scelte sul tuo ruolo"); return; }
    busy = true; btn.disabled = true; btn.textContent = "Un attimo…";
    try { await R.saveProfile(n, avatarBlob); try { await R.changeRole(st.role, st.relation, st.parentOf, false); } catch (e) { if (st.role === "family") throw e; S.me.roleSet = true; } await idb.put("kv", "state", S); start(); }
    catch (e) { toast("Non riesco a collegarmi 😕 " + e.message.slice(0, 80)); busy = false; btn.disabled = false; btn.textContent = "Entra 💖"; }
  } });
  mount(h("div", { class: "onb" }, h("img", { class: "logo", src: "icons/icon-192.png", alt: "" }), h("h1", { text: "Ciao Baddie! 💖" }),
    h("p", { text: "La chat esclusiva per chi si conosce già. Niente numero di telefono: scegli solo nome e foto." }), pickEl, name, roleChooser(st), btn));
}

// ------------------------------------------------------------------ home (Chat / Stati / Impostazioni)
function renderHome() {
  document.title = "BaddieChat";
  const tabs = ["Chat", "Stati", "Impostazioni"];
  const page = h("div", { class: "page" });
  const bar = h("div", { class: "tabs" });
  function drawTabs() {
    bar.replaceChildren(...tabs.map((t, i) => {
      const dot = (i === 0 && R.totalUnread() > 0 && view.tab !== 0) || (i === 1 && view.tab !== 1 && R.users().some((u) => u.id !== R.me() && R.hasUnseen(u.id)));
      return h("button", { class: "tab" + (view.tab === i ? " on" : ""), onclick: () => { view.tab = i; draw(true); } }, t, dot ? h("span", { class: "dot" }) : null);
    }));
  }
  function draw(force) {
    drawTabs();
    if (view.tab === 2 && !force) return;      // le impostazioni non si ridisegnano da sole (campi di testo)
    const sc = page.scrollTop;
    page.replaceChildren(view.tab === 0 ? chatList() : view.tab === 1 ? statusTab() : settingsTab(draw));
    page.scrollTop = force ? 0 : sc;
  }
  mount(h("div", { style: "display:flex;flex-direction:column;flex:1;min-height:0" },
    h("div", { class: "brandbar" }, h("img", { src: LOGO, alt: "" }), "BaddieChat"), bar, page), () => draw(false));
  draw(true);
}
function chatList() {
  const frag = h("div");
  const items = [];
  if (S.inGroup) items.push({ id: GROUP, name: "Baddie", u: "group" });
  for (const u of R.contacts()) items.push({ id: R.dm(R.me(), u.id), name: u.name, u });
  for (const it of items) it.last = R.lastMsg(it.id);
  items.sort((a, b) => ((b.last ? b.last.createdAt : 0) - (a.last ? a.last.createdAt : 0)) || (a.id === GROUP ? -1 : 0));
  if (!items.length) return h("div", { class: "empty", html: "Ancora nessuna amica qui 💕<br>Appena le altre Baddie entrano nell'app le vedi apparire!" });
  if (isIOS && !isStandalone() && !("Notification" in window && Notification.permission === "granted")) {
    frag.append(h("div", { class: "banner", onclick: () => { view.tab = 2; renderHome(); } }, h("span", { text: "🔔" }), h("span", { text: "Per le notifiche aggiungi l'app alla schermata Home (tocca per le istruzioni)" })));
  }
  items.forEach((it, i) => {
    const m = it.last; const n = R.unread(it.id);
    let prev = m ? R.previewText(m) : "Scrivi il primo messaggio 💬";
    if (m && m.kind !== "system") { const mine = m.senderId === R.me(); const who = mine ? "Tu: " : (it.id === GROUP ? ((R.user(m.senderId) || {}).name || "") + ": " : ""); prev = who + prev; }
    frag.append(h("div", { class: "row", onclick: () => go({ name: "chat", id: it.id, tab: view.tab }, true) }, avatar(it.u, 52),
      h("div", { class: "mid" }, h("div", { class: "name", text: it.name }), h("div", { class: "last", text: prev.replace(/\n/g, " ") })),
      h("div", { class: "meta" }, m ? h("span", { text: fmtTime(m.createdAt) }) : null, n ? h("span", { class: "badge", text: n > 99 ? "99+" : n }) : null)));
    if (i < items.length - 1) frag.append(h("div", { class: "sep" }));
  });
  return frag;
}

// ------------------------------------------------------------------ chat
function quoteInfo(id) {
  const q = S.msgs[id];
  if (!q || S.deleted[id]) return { name: "", text: "Messaggio non più disponibile" };
  const u = R.user(q.senderId);
  return { name: q.senderId === R.me() ? "Tu" : (u ? u.name : "?"), text: R.previewText(q), color: colorFor(q.senderId) };
}
function onLongPress(el, fn) {
  let t = 0, sx = 0, sy = 0, fired = false;
  el.addEventListener("pointerdown", (e) => { fired = false; sx = e.clientX; sy = e.clientY; clearTimeout(t); t = setTimeout(() => { fired = true; navigator.vibrate && navigator.vibrate(15); fn(e); }, 420); });
  const cancel = () => clearTimeout(t);
  el.addEventListener("pointermove", (e) => { if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) cancel(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => el.addEventListener(ev, cancel));
  el.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!fired) fn(e); });
  el.addEventListener("click", (e) => { if (fired) { e.preventDefault(); e.stopPropagation(); fired = false; } }, true);
}
function openFullPhoto(src) {
  const f = h("div", { class: "full", onclick: () => f.remove() }, h("button", { class: "iconbtn x", html: ICON.close }), h("img", { src })); document.body.append(f);
}
function localBlobInto(m, el, attr) {
  idb.get("blobs", m.id).then((b) => { if (b && el.isConnected !== false) el[attr] = URL.createObjectURL(b); });
}
function buildMsg(m, isGroup, list, actions) {
  if (m.kind === "system") return h("div", { class: "sys", "data-id": m.id, text: m.body });
  const mine = m.senderId === R.me(); const u = R.user(m.senderId);
  const rx = Object.values(S.reacts[m.id] || {}).filter(Boolean);
  const b = h("div", { class: "bubble" + (rx.length ? " hasr" : "") });
  if (m.fwd) b.append(h("div", { class: "fwd" }, icon("fwd"), "Inoltrato"));
  if (!mine && isGroup) b.append(h("div", { class: "who", style: "color:" + colorFor(m.senderId), text: u ? u.name : "?" }));
  if (m.replyTo) {
    const q = quoteInfo(m.replyTo);
    b.append(h("div", { class: "quote", onclick: (e) => { e.stopPropagation(); actions.jump(m.replyTo); } }, h("div", { class: "bar" }),
      h("div", { class: "qin" }, q.name ? h("div", { class: "qn", text: q.name, style: "color:" + (q.color || "var(--pink-dark)") }) : null, h("div", { class: "qt", text: q.text }))));
  }
  if (m.kind === "text") b.append(h("div", { class: "txt" }, linkify(m.body)));
  else if (m.kind === "photo") {
    const img = h("img", { class: "photo", alt: "Foto" });
    if (m.mediaUrl) img.src = m.mediaUrl; else localBlobInto(m, img, "src");
    img.addEventListener("click", () => openFullPhoto(img.src));
    img.addEventListener("error", () => { if (m.mediaUrl) img.replaceWith(h("div", { class: "expired", text: "📷 Foto scaduta ⏳" })); });
    b.append(img);
  } else if (m.kind === "video") {
    const v = h("video", { class: m.body === "§nota" ? "vid note" : "vid", controls: true, playsinline: true, preload: "metadata" });
    if (m.mediaUrl) v.src = m.mediaUrl + "#t=0.1"; else localBlobInto(m, v, "src");
    v.addEventListener("error", () => { if (m.mediaUrl) v.replaceWith(h("div", { class: "expired", text: "🎥 Video scaduto ⏳" })); });
    b.append(v);
  } else if (m.kind === "audio") {
    const pp = h("button", { class: "pp", html: ICON.play });
    const fill = h("div", { class: "fill" });
    const track = h("div", { class: "track", onclick: (e) => {
      if (player.id !== m.id || !player.a.duration) return;
      const r = track.getBoundingClientRect(); player.a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * player.a.duration; } }, fill);
    const au = h("div", { class: "audio", "data-id": m.id }, pp, track, h("span", { class: "dur", text: fmtDur(m.durationMs) }));
    pp.addEventListener("click", () => { if (!m.mediaUrl) { toast("Lo sto ancora inviando… 🕓"); return; } player.play(m, list); });
    b.append(au);
  } else if (m.kind === "statusreact") {
    const emoji = m.body.split("\n")[0]; const prev = m.body.split("\n").slice(1).join(" ");
    const peer = R.user(R.peer(m.chatId, R.me()));
    b.append(h("div", { class: "quote" }, h("div", { class: "bar" }), h("div", { class: "qin" },
      h("div", { class: "qn", text: "✨ " + (mine ? "Hai reagito allo stato di " + (peer ? peer.name : "…") : "Ha reagito al tuo stato") }),
      prev ? h("div", { class: "qt", text: prev }) : null)), h("div", { class: "big-emoji", text: emoji }));
  }
  const foot = h("div", { class: "foot" }, fmtTime(m.createdAt));
  if (mine) { const t = R.tick(m); foot.append(h("span", { class: "tick " + t, html: t === "pending" ? ICON.clock : t === "sent" ? ICON.tick1 : ICON.tick2 })); }
  b.append(foot);
  if (rx.length) { const cnt = {}; rx.forEach((e) => (cnt[e] = (cnt[e] || 0) + 1)); b.append(h("div", { class: "reacts" }, Object.entries(cnt).map(([e, n]) => e + (n > 1 ? n : "")).join(" "))); }
  const row = h("div", { class: "mrow" + (mine ? " mine" : ""), "data-id": m.id }, mine ? null : h("div", { class: "avs" }, avatar(u, 30, true)), b);
  if (m.kind !== "statusreact") onLongPress(b, () => actions.menu(m));
  return row;
}
function msgSig(m, isGroup) {
  const u = R.user(m.senderId);
  const rx = Object.entries(S.reacts[m.id] || {}).filter((e) => e[1]).map((e) => e[1]).join("");
  const q = m.replyTo ? JSON.stringify(quoteInfo(m.replyTo)) : "";
  return [m.kind, m.body, m.mediaUrl, m.pending, m.fwd, R.tick(m), rx, q, u && u.name, u && u.avatarUrl, isGroup, m.durationMs].join("|");
}

function renderChat(chatId) {
  const isGroup = chatId === GROUP;
  const me = R.me();
  let replyTo = null, stick = true, recording = false;
  const cache = new Map();   // id -> {sig, el}
  const msgsEl = h("div", { class: "msgs" });
  msgsEl.addEventListener("scroll", () => { stick = msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 80; });
  const peerU = () => R.user(R.peer(chatId, me));
  const head = h("div", { class: "chat-head" });
  const replyHolder = h("div");
  const compHolder = h("div");

  function drawHead() {
    head.replaceChildren(h("button", { class: "iconbtn", html: ICON.back, onclick: () => history.back() }),
      avatar(isGroup ? "group" : peerU(), 40, true),
      h("div", { class: "t" }, R.chatTitle(chatId), isGroup ? h("div", { class: "sub", text: R.groupMembers().length + 1 + " Baddie" }) : null));
  }
  const actions = {
    jump(id) { const el = msgsEl.querySelector(`[data-id="${id}"]`); if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.add("hl"); setTimeout(() => el.classList.remove("hl"), 1300); } else toast("Messaggio non più disponibile"); },
    menu(m) { openMessageMenu(m, { setReply, chatId }); },
  };
  function setReply(m) {
    replyTo = m ? m.id : null;
    if (!m) { replyHolder.replaceChildren(); return; }
    const q = quoteInfo(m.id);
    replyHolder.replaceChildren(h("div", { class: "replybar" }, h("div", { class: "quote" }, h("div", { class: "bar" }), h("div", { class: "qin" }, h("div", { class: "qn", text: q.name }), h("div", { class: "qt", text: q.text }))),
      h("button", { class: "iconbtn dark", html: ICON.close, onclick: () => setReply(null) })));
    const f = compHolder.querySelector("textarea"); f && f.focus();
  }
  function takeReply() { const r = replyTo; setReply(null); return r; }

  function refresh() {
    drawHead();
    const list = R.chatMsgs(chatId);
    const els = []; let lastDay = "";
    for (const m of list) {
      const dk = dayKey(m.createdAt);
      if (dk !== lastDay) { lastDay = dk; let c = cache.get("day:" + dk); if (!c) { c = { sig: "", el: h("div", { class: "day", text: dayLabel(m.createdAt) }) }; cache.set("day:" + dk, c); } els.push(c.el); }
      const sig = msgSig(m, isGroup); let c = cache.get(m.id);
      if (!c || c.sig !== sig) { c = { sig, el: buildMsg(m, isGroup, list, actions) }; cache.set(m.id, c); }
      els.push(c.el);
    }
    const keep = new Set(els);
    for (const [k, c] of cache) if (!keep.has(c.el)) cache.delete(k);
    let cur = msgsEl.firstChild;
    for (const el of els) { if (el === cur) cur = cur.nextSibling; else msgsEl.insertBefore(el, cur); }
    while (cur) { const n = cur.nextSibling; cur.remove(); cur = n; }
    if (stick) msgsEl.scrollTop = msgsEl.scrollHeight;
    player.ui();
    if (document.visibilityState === "visible") R.markRead(chatId).catch(() => {});
  }

  // ---- compositore
  const ta = h("textarea", { class: "field", rows: 1, placeholder: "Scrivi un messaggio…", enterkeyhint: "send" });
  const act = h("button", { class: "sendbtn off", html: ICON.mic, onclick: onAction });
  function autosize() { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 120) + "px"; act.innerHTML = ta.value.trim() ? ICON.send : ICON.mic; act.classList.toggle("off", !ta.value.trim()); }
  ta.addEventListener("input", autosize);
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !isIOS && matchMedia("(hover:hover)").matches) { e.preventDefault(); onAction(); } });
  async function onAction() {
    const t = ta.value.trim();
    if (t) { R.sendText(chatId, t, takeReply()); ta.value = ""; autosize(); stick = true; return; }
    startRecording();
  }
  const attachBtn = h("button", { class: "compbtn", html: ICON.cam, onclick: () => chooserSheet("Cosa vuoi mandare?", [
    { icon: "📸", label: "Scatta una foto", fn: () => sendPhoto("environment") },
    { icon: "🖼️", label: "Foto dalla galleria", fn: () => sendPhoto(null) },
    { icon: "🎥", label: "Registra un video", fn: () => sendVideo("environment") },
    { icon: "🎞️", label: "Video dalla galleria", fn: () => sendVideo(null) },
  ]) });
  async function sendPhoto(cap) {
    const f = await pickFile("image/*", cap); if (!f) return;
    toast("Preparo la foto… 📷");
    try { const b = await prepImage(f, 1600, false); await R.sendMedia(chatId, "photo", b, "jpg", 0, takeReply()); stick = true; } catch (_) { toast("Non riesco a leggere la foto 😕"); }
  }
  async function sendVideo(cap) {
    const f = await pickFile("video/*", cap); if (!f) return;
    if (f.size > MAX_VIDEO) { toast("Video troppo pesante (max 45 MB). Prova uno più corto 🎞️", 4500); return; }
    toast("Preparo il video… 🎞️");
    const dur = await videoInfo(f);
    await R.sendMedia(chatId, "video", f, videoExt(f), dur, takeReply()); stick = true;
  }
  function drawComposer() {
    compHolder.replaceChildren(h("div", { class: "composer" }, attachBtn, ta, act));
  }
  async function startRecording() {
    try { await recorder.start(); } catch (e) { toast(e.message === "no-rec" ? "Questo browser non registra audio 😕" : "Serve il permesso del microfono 🎤", 4000); return; }
    recording = true;
    const tm = h("div", { class: "rt", text: "0:00" });
    const iv = setInterval(() => { const s = Math.floor((Date.now() - recorder.t0) / 1000); tm.textContent = Math.floor(s / 60) + ":" + pad(s % 60); if (s >= 600) done(true); }, 250);
    async function done(send) {
      clearInterval(iv); recording = false;
      const r = await recorder.stop(send); drawComposer();
      if (send && r && r.dur > 700) { await R.sendMedia(chatId, "audio", r.blob, r.ext, r.dur, takeReply()); stick = true; }
      else if (send) toast("Tieni premuto un po' di più 🎤");
    }
    compHolder.replaceChildren(h("div", { class: "recbar" }, h("button", { class: "iconbtn dark", style: "color:var(--pink-dark)", html: ICON.trash, onclick: () => done(false) }),
      h("div", { class: "rd" }), tm, h("button", { class: "sendbtn", html: ICON.send, onclick: () => done(true) })));
  }
  drawComposer();
  mount(h("div", { style: "display:flex;flex-direction:column;flex:1;min-height:0" }, head, msgsEl, replyHolder, compHolder), refresh);
  document.title = R.chatTitle(chatId);
  refresh(); msgsEl.scrollTop = msgsEl.scrollHeight;
}

// ---- menu del messaggio
function openMessageMenu(m, ctx) {
  if (m.pending && m.senderId === R.me() && !m.mediaUrl && m.kind !== "text") { /* si può comunque eliminare */ }
  const mine = m.senderId === R.me();
  let close;
  const box = h("div", { class: "sheet" });
  if (!mine && !m.pending) {
    const cur = R.myReaction(m.id);
    box.append(h("div", { class: "reactbar" }, REACTIONS.map((e) => h("button", { class: e === cur ? "sel" : "", text: e, onclick: () => { close(); R.react(m, e); } }))));
  }
  const opt = (icon, label, fn, danger) => box.append(h("button", { class: "opt" + (danger ? " danger" : ""), onclick: () => { close(); fn(); } }, h("span", { text: icon, style: "font-size:22px;width:28px;text-align:center" }), label));
  opt("↩️", "Rispondi", () => ctx.setReply(m));
  if (!m.pending || m.kind === "text") opt("➡️", "Inoltra", () => chatPicker("Inoltra a…", async (cid) => { const ok = await R.forward(m, cid); toast(ok ? "Inoltrato 💌" : "Questo contenuto non è più disponibile"); }));
  if (m.kind === "text") opt("📋", "Copia", async () => { try { await navigator.clipboard.writeText(m.body); toast("Copiato ✨"); } catch (_) { toast("Non riesco a copiare"); } });
  if (mine && !m.pending) opt("ℹ️", "Info messaggio", () => openInfo(m));
  opt("🗑️", "Elimina…", () => openDelete(m), true);
  close = overlay(box);
}
function openDelete(m) {
  const mine = m.senderId === R.me(); const targets = mine && !m.pending ? R.deleteTargets(m) : [];
  let close;
  const box = h("div", { class: "dialog" }, h("h2", { text: "Eliminare il messaggio?" }));
  const btns = h("div", { style: "display:flex;flex-direction:column;gap:8px;margin-top:10px" });
  btns.append(h("button", { class: "btn ghost", text: "Elimina per me", onclick: () => { close(); R.deleteForMe(m); } }));
  if (targets.length) btns.append(h("button", { class: "btn ghost", text: `Elimina anche per chi non l'ha ancora letto (${targets.length})`, onclick: async () => { close(); try { await R.deleteForAll(m); } catch (_) { toast("Non riesco, riprova tra poco 😕"); } } }));
  btns.append(h("button", { class: "btn", text: "Annulla", onclick: () => close() }));
  box.append(btns); close = overlay(box, { center: true });
}
function openInfo(m) {
  const rc = S.rcpts[m.id] || {};
  const box = h("div", { class: "dialog" }, h("h2", { text: "Info messaggio" }));
  for (const uid of R.recipients(m)) {
    const u = R.user(uid); const r = rc[uid] || { d: 0, r: 0 };
    box.append(h("div", { class: "rcpt" }, avatar(u, 36), h("b", { text: u ? u.name : "?" }),
      h("div", { class: "tm" }, r.r ? h("div", { text: "👀 Letto " + fmtWhen(r.r) }) : null, r.d || r.r ? h("div", { text: "📬 Ricevuto " + fmtWhen(r.d || r.r) }) : h("div", { text: "⏳ Non ancora ricevuto" }))));
  }
  let close; box.append(h("div", { class: "btns" }, h("button", { class: "btn", text: "Chiudi", onclick: () => close() }))); close = overlay(box, { center: true });
}

// ------------------------------------------------------------------ stati
function statusTab() {
  const me = S.me; const mine = R.statusesOf(me.id);
  const frag = h("div");
  const ring = (uid, size, inner) => { const has = R.statusesOf(uid).length > 0; return h("div", { class: "ring " + (!has ? "none" : R.hasUnseen(uid) && uid !== me.id ? "" : "seen") }, inner); };
  frag.append(h("div", { class: "row", onclick: () => (mine.length ? openViewer(me.id) : openStatusComposer()) },
    h("div", { class: "plus" }, ring(me.id, 56, avatar(R.user(me.id), 56)), h("div", { class: "pl", text: "+", onclick: (e) => { e.stopPropagation(); openStatusComposer(); } })),
    h("div", { class: "mid" }, h("div", { class: "name", text: "Il mio stato" }), h("div", { class: "last", text: mine.length ? "Toccami per rivederlo · " + fmtTime(mine[mine.length - 1].createdAt) : "Tocca per condividere uno stato ✨" }))));
  const others = R.users().filter((u) => u.id !== me.id && !u.removed && R.statusesOf(u.id).length);
  others.sort((a, b) => (R.hasUnseen(b.id) - R.hasUnseen(a.id)) || (R.statusesOf(b.id).slice(-1)[0].createdAt - R.statusesOf(a.id).slice(-1)[0].createdAt));
  frag.append(h("div", { class: "section", text: "Aggiornamenti recenti" }));
  if (!others.length) frag.append(h("div", { class: "empty", text: "Nessuno stato da guardare per ora 💕" }));
  for (const u of others) {
    const l = R.statusesOf(u.id);
    frag.append(h("div", { class: "row", onclick: () => openViewer(u.id) }, ring(u.id, 56, avatar(u, 56)),
      h("div", { class: "mid" }, h("div", { class: "name", text: u.name }), h("div", { class: "last", text: fmtTime(l[l.length - 1].createdAt) + (l.length > 1 ? " · " + l.length + " stati" : "") }))));
  }
  frag.append(h("p", { class: "empty", style: "font-size:13px", text: "Gli stati spariscono dopo 24 ore. Tocca uno stato degli altri per vederlo e reagire 💖" }));
  return frag;
}
function openViewer(uid) {
  const list = R.statusesOf(uid); if (!list.length) return;
  const mineV = uid === R.me(); const owner = R.user(uid);
  let i = mineV ? 0 : Math.max(0, list.findIndex((s) => !S.seenSt[s.id]));
  let raf = 0, t0 = 0, dur = 5000, paused = false, pausedAt = 0, vid = null, closed = false;
  const root = h("div", { class: "viewer" });
  const stage = h("div", { class: "stage" }); const bars = h("div", { class: "vbars" }); const headEl = h("div", { class: "vhead" });
  function close() { closed = true; cancelAnimationFrame(raf); root.remove(); history.replaceState(history.state, ""); bump(); }
  function next() { if (i < list.length - 1) { i++; show(); } else close(); }
  function prev() { if (i > 0) { i--; show(); } else show(); }
  function tick(ts) {
    if (closed) return;
    const s = list[i]; let p;
    if (vid && vid.duration && isFinite(vid.duration)) p = vid.currentTime / vid.duration;
    else { if (!t0) t0 = ts; p = paused ? (pausedAt - t0) / dur : (ts - t0) / dur; if (paused) t0 = ts - (pausedAt - t0); }
    const fill = bars.children[i] && bars.children[i].firstChild; if (fill) fill.style.width = Math.min(100, p * 100) + "%";
    if (p >= 1 && !paused) { next(); return; }
    raf = requestAnimationFrame(tick);
  }
  function show() {
    cancelAnimationFrame(raf); if (vid) { vid.pause(); vid = null; }
    const s = list[i]; if (!mineV && !S.seenSt[s.id]) { S.seenSt[s.id] = true; save(); }
    root.querySelectorAll(".vcap,.vreact,.vdel").forEach((e) => e.remove());
    stage.className = "stage"; stage.style.background = "#000"; stage.replaceChildren();
    if (s.kind === "text") { stage.style.background = s.bg || "#E91E63"; stage.append(h("div", { class: "tx", text: s.body })); }
    else if (s.kind === "photo") stage.append(h("img", { src: s.mediaUrl, alt: "", onerror: () => stage.replaceChildren(h("div", { class: "tx", text: "Stato non più disponibile ⏳" })) }));
    else if (s.kind === "youtube") {
      const yid = s.bg || ((s.body.match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/) || [])[1]);
      stage.append(h("a", { href: "https://www.youtube.com/watch?v=" + yid, target: "_blank", rel: "noopener", style: "display:block;text-align:center;color:#fff" },
        h("img", { src: "https://img.youtube.com/vi/" + yid + "/hqdefault.jpg", alt: "", style: "max-width:100%;border-radius:16px" }), h("div", { style: "margin-top:12px;font-weight:700", text: "Tocca per guardare su YouTube" })));
    }
    else if (s.kind === "audio") { vid = h("audio", { src: s.mediaUrl, autoplay: true, controls: true, onerror: () => stage.replaceChildren(h("div", { class: "tx", text: "Stato non più disponibile ⏳" })) }); stage.append(h("div", { class: "tx", text: "🎤 Messaggio audio" }), vid); vid.play().catch(() => {}); }
    else { vid = h("video", { class: s.bg === "note" ? "note" : "", src: s.mediaUrl, autoplay: true, playsinline: true, onerror: () => stage.replaceChildren(h("div", { class: "tx", text: "Stato non più disponibile ⏳" })) }); stage.append(vid); vid.play().catch(() => {}); }
    bars.replaceChildren(...list.map((_, k) => h("i", null, h("b", { style: "width:" + (k < i ? "100%" : "0") }))));
    headEl.replaceChildren(...[avatar(owner, 40), h("div", null, h("div", { class: "n", text: mineV ? "Il mio stato" : owner ? owner.name : "?" }), h("div", { class: "tm", text: fmtWhen(s.createdAt) })), h("div", { style: "flex:1" }),
      mineV ? h("button", { class: "iconbtn vdel", html: ICON.trash, onclick: () => { paused = true; pausedAt = performance.now(); if (vid) vid.pause(); confirmDialog("Eliminare questo stato?", "Sparirà per tutte.", "Elimina", async () => { try { await R.removeStatus(s); list.splice(i, 1); if (!list.length) close(); else { i = Math.min(i, list.length - 1); paused = false; show(); } } catch (_) { toast("Non riesco, riprova 😕"); paused = false; if (vid) vid.play(); } }); } }) : null,
      h("button", { class: "iconbtn", html: ICON.close, onclick: close })].filter(Boolean));
    if (s.body && s.kind !== "text" && s.kind !== "youtube") root.append(h("div", { class: "vcap", text: s.body }));
    if (!mineV && owner) {
      S.statReacted = S.statReacted || {}; const chosen = S.statReacted[s.id];
      root.append(h("div", { class: "vreact" }, h("div", { text: chosen ? "Reazione inviata a " + owner.name + " 💖" : "Reagisci allo stato di " + owner.name }),
        h("div", { class: "rb" }, REACTIONS.map((e) => h("button", { class: chosen ? (e === chosen ? "sel" : "dim") : "", text: e, onclick: () => {
          if (S.statReacted[s.id]) return; S.statReacted[s.id] = e; R.reactToStatus(s, e); show2(s); } })))));
    }
    t0 = 0; dur = (s.kind === "video" || s.kind === "audio") ? Math.max(3000, s.durationMs || 8000) : 5000; paused = false;
    bump(); raf = requestAnimationFrame(tick);
  }
  function show2(s) { /* ridisegna solo la barra reazioni */ const keep = i; show(); i = keep; }
  const pause = () => { if (paused) return; paused = true; pausedAt = performance.now(); if (vid) vid.pause(); };
  const resume = () => { if (!paused) return; paused = false; if (vid) vid.play().catch(() => {}); };
  const left = h("div", { class: "vtap", style: "left:0", onclick: prev }); const right = h("div", { class: "vtap", style: "right:0", onclick: next });
  const mid = h("div", { class: "vtap", style: "left:35%;width:30%" });
  [mid].forEach((e) => { e.addEventListener("pointerdown", pause); ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => e.addEventListener(ev, resume)); });
  root.append(stage, left, right, mid, bars, headEl);
  document.body.append(root); show();
}
function openStatusComposer() {
  let close; close = chooserSheet("Nuovo stato", [
    { icon: "✍️", label: "Scrivi un testo", fn: textStatus },
    { icon: "📸", label: "Scatta una foto", fn: () => mediaStatus("photo", "environment") },
    { icon: "🖼️", label: "Foto dalla galleria", fn: () => mediaStatus("photo", null) },
    { icon: "🎥", label: "Registra un video", fn: () => mediaStatus("video", "environment") },
    { icon: "🎞️", label: "Video dalla galleria", fn: () => mediaStatus("video", null) },
  ]);
}
function textStatus() {
  let bg = STATUS_BGS[0], busy = false;
  const root = h("div", { class: "composer-st", style: "background:" + bg });
  const ta = h("textarea", { placeholder: "Scrivi il tuo stato…", maxlength: 300 });
  const sw = h("div", { style: "display:flex;gap:10px;flex:1" }, STATUS_BGS.map((c) => h("button", { class: "swatch" + (c === bg ? " on" : ""), style: "background:" + c, onclick: (e) => { bg = c; root.style.background = c; sw.querySelectorAll(".swatch").forEach((x) => x.classList.remove("on")); e.currentTarget.classList.add("on"); } })));
  const send = h("button", { class: "sendbtn", html: ICON.send, onclick: async () => {
    const t = ta.value.trim(); if (!t || busy) { if (!t) toast("Scrivi qualcosa 💬"); return; }
    busy = true; try { await R.postStatus("text", t, bg, null, null, 0); root.remove(); toast("Stato pubblicato ✨"); } catch (_) { toast("Non riesco a pubblicare 😕"); busy = false; }
  } });
  root.append(h("div", { style: "padding:calc(var(--sat) + 8px) 8px 0" }, h("button", { class: "iconbtn", html: ICON.close, onclick: () => root.remove() })), ta, h("div", { class: "bots" }, sw, send));
  document.body.append(root); ta.focus();
}
async function mediaStatus(kind, cap) {
  const f = await pickFile(kind === "photo" ? "image/*" : "video/*", cap); if (!f) return;
  let blob = f, ext, dur = 0, url;
  try {
    if (kind === "photo") { toast("Preparo la foto… 📷"); blob = await prepImage(f, 1280, false); ext = "jpg"; }
    else { if (f.size > MAX_VIDEO) { toast("Video troppo pesante (max 45 MB) 🎞️", 4500); return; } toast("Preparo il video… 🎞️"); dur = await videoInfo(f); ext = videoExt(f); }
  } catch (_) { toast("Non riesco a leggere il file 😕"); return; }
  url = URL.createObjectURL(blob); let busy = false;
  const root = h("div", { class: "composer-st", style: "background:#000" });
  const cap2 = h("input", { class: "cap", placeholder: "Aggiungi una didascalia…", maxlength: 120 });
  const send = h("button", { class: "sendbtn", html: ICON.send, onclick: async () => {
    if (busy) return; busy = true; send.classList.add("off"); toast("Pubblico lo stato…", 8000);
    try { await R.postStatus(kind, cap2.value.trim(), null, blob, ext, dur); root.remove(); toast("Stato pubblicato ✨"); } catch (_) { toast("Non riesco a pubblicare 😕"); busy = false; send.classList.remove("off"); }
  } });
  root.append(h("div", { style: "padding:calc(var(--sat) + 8px) 8px 0" }, h("button", { class: "iconbtn", html: ICON.close, onclick: () => root.remove() })),
    h("div", { class: "preview-media" }, kind === "photo" ? h("img", { src: url }) : h("video", { src: url, controls: true, playsinline: true })),
    h("div", { class: "bots" }, cap2, send));
  document.body.append(root);
}

// ------------------------------------------------------------------ impostazioni
function settingsTab(redraw) {
  const me = S.me; const frag = h("div");
  // profilo
  let newAvatar = null; let preview = avatar(R.user(me.id), 84);
  const name = h("input", { class: "field-in", value: me.name, maxlength: 30 });
  const prof = h("div", { class: "card" }, h("h3", { text: "Il mio profilo" }),
    h("div", { style: "display:flex;gap:14px;align-items:center" },
      h("div", { style: "cursor:pointer", onclick: async () => { const f = await pickFile("image/*"); if (!f) return; try { newAvatar = await prepImage(f, 512, true); const nu = h("div", { class: "av", style: "width:84px;height:84px" }, h("img", { src: URL.createObjectURL(newAvatar) })); preview.replaceWith(nu); preview = nu; } catch (_) { toast("Non riesco a leggere la foto"); } } }, preview, h("div", { class: "link", text: "Cambia foto", style: "text-align:center;margin-top:4px" })),
      h("div", { style: "flex:1" }, name)),
    h("div", { class: "btns" }, h("button", { class: "btn", text: "Salva", onclick: async (e) => {
      const n = name.value.trim(); if (!n) { toast("Il nome non può essere vuoto"); return; }
      e.currentTarget.disabled = true; try { await R.saveProfile(n, newAvatar); newAvatar = null; toast("Profilo salvato 💖"); } catch (_) { toast("Non riesco a salvare 😕"); } e.currentTarget.disabled = false;
    } })));
  frag.append(prof);
  // ruolo
  const fam = S.me.role === "family"; const kid = fam && S.users[S.me.parentOf];
  const roleCard = h("div", { class: "card" }, h("h3", { text: "Chi sono" }),
    h("p", { text: fam ? ((S.me.relation ? S.me.relation[0].toUpperCase() + S.me.relation.slice(1) : "Familiare") + (kid ? " di " + kid.name : "")) : "Sono una Baddie 💅", style: "font-weight:700;color:var(--ink)" }),
    h("div", { class: "btns" }, h("button", { class: "btn ghost", text: "Cambia ruolo", onclick: () => {
      const st = { role: S.me.role, relation: S.me.relation, parentOf: S.me.parentOf };
      const chooser = roleChooser(st);
      const save = h("button", { class: "btn", text: "Salva ruolo", onclick: () => {
        if (!roleValid(st)) { toast("Completa le scelte"); return; }
        confirmDialog("Cambiare ruolo?", "Cambieranno le chat che vedi e chi può vedere le tue. Se passi da Baddie a familiare esci dal gruppo.", "Cambia", async () => {
          try { await R.changeRole(st.role, st.relation, st.parentOf, true); toast("Ruolo aggiornato ✨"); redraw && redraw(); go({ name: "home", tab: 2 }); } catch (_) { toast("Non riesco a salvare 😕"); }
        });
      } });
      roleCard.append(chooser, h("div", { class: "btns" }, save));
    } })));
  frag.append(roleCard);
  // gruppo
  const sw = h("button", { class: "switch" + (S.inGroup ? " on" : ""), onclick: () => {
    const go2 = async (on) => { try { await R.setInGroup(on); sw.classList.toggle("on", on); toast(on ? "Sei nel gruppo Baddie 💖" : "Sei uscita dal gruppo"); } catch (_) { toast("Non riesco, riprova 😕"); } };
    if (S.inGroup) confirmDialog("Uscire dal gruppo?", "Non vedrai più i messaggi del gruppo Baddie e non riceverai le sue notifiche. Le chat singole restano attive. Potrai rientrare quando vuoi.", "Esci", () => go2(false)); else go2(true);
  } });
  frag.append(h("div", { class: "card" }, h("h3", { text: "Gruppo Baddie" }), h("div", { class: "setrow" }, h("div", null, h("b", { text: "Faccio parte del gruppo" }), h("p", { text: fam ? "Puoi partecipare anche tu al gruppo delle Baddie: vedrai i messaggi scritti da quando entri." : "Se lo spegni restano solo le chat singole." })), sw)));
  // notifiche
  const stat = h("p", { text: pushStatusText() });
  const pushCard = h("div", { class: "card" }, h("h3", { text: "Notifiche" }), stat);
  if (isIOS && !isStandalone()) pushCard.append(h("p", { text: "Su iPhone le notifiche funzionano solo se aggiungi l'app alla schermata Home: in Safari tocca Condividi → Aggiungi alla schermata Home, poi aprila da lì." }));
  else if (pushSupported() && pushConfigured()) pushCard.append(h("div", { class: "btns" }, h("button", { class: "btn", text: Notification.permission === "granted" ? "Ricontrolla notifiche" : "Attiva le notifiche 🔔", onclick: async () => { await enablePush(true); stat.textContent = pushStatusText(); } })));
  else if (!pushConfigured()) pushCard.append(h("p", { text: "Le notifiche push non sono ancora attivate in questa versione web: per ora vedrai i nuovi messaggi quando l'app è aperta." }));
  frag.append(pushCard);
  // backup
  frag.append(h("div", { class: "card" }, h("h3", { text: "Backup delle chat" }), h("p", { text: "Salva tutte le chat in un file di testo (foto, audio e video restano come link, validi per 7 giorni)." }),
    h("div", { class: "btns" }, h("button", { class: "btn ghost", text: "Salva le chat", onclick: exportBackup }))));
  frag.append(h("p", { class: "empty", style: "font-size:13px", text: "BaddieChat " + VERSION + " 💖" }));
  return frag;
}
function exportBackup() {
  const ids = [...new Set([GROUP, ...Object.values(S.msgs).map((m) => m.chatId)])];
  let out = "";
  for (const cid of ids) {
    const list = R.chatMsgs(cid); if (!list.length) continue;
    out += "=== Chat: " + R.chatTitle(cid) + " ===\n\n";
    for (const m of list) {
      const who = m.senderId === R.me() ? "Io (" + S.me.name + ")" : ((R.user(m.senderId) || {}).name || "?");
      const body = m.kind === "text" || m.kind === "system" ? m.body : m.kind === "statusreact" ? "[Reazione a uno stato] " + m.body.replace(/\n/g, " ") : "[" + ({ audio: "Audio", photo: "Foto", video: "Video" }[m.kind] || m.kind) + "] " + (m.mediaUrl || "non disponibile");
      out += "[" + new Date(m.createdAt).toLocaleString("it-IT") + "] " + who + ": " + body + "\n";
    }
    out += "\n";
  }
  if (!out) { toast("Non ci sono ancora messaggi da salvare"); return; }
  const a = h("a", { href: URL.createObjectURL(new Blob([out], { type: "text/plain;charset=utf-8" })), download: "BaddieChat-backup.txt" });
  document.body.append(a); a.click(); a.remove(); toast("Backup salvato 💖");
}

// ------------------------------------------------------------------ notifiche push (Firebase Cloud Messaging per il web)
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const pushConfigured = () => !!(C.firebase && C.firebase.apiKey && C.firebase.appId && C.firebase.projectId && C.firebase.messagingSenderId && C.firebase.vapidKey);
function pushStatusText() {
  if (S.pushStatus) return S.pushStatus;
  if (isIOS && !isStandalone()) return "💔 Aggiungi l'app alla schermata Home per le notifiche";
  if (!pushSupported()) return "💔 Questo browser non supporta le notifiche";
  if (!pushConfigured()) return "💔 Notifiche push non ancora configurate";
  if (Notification.permission === "denied") return "💔 Notifiche bloccate nelle impostazioni del telefono";
  return Notification.permission === "granted" ? "💖 Notifiche consentite" : "🔔 Non ancora attivate";
}
async function enablePush(ask) {
  try {
    if (!pushSupported() || !pushConfigured() || !S.me) return;
    if (Notification.permission === "default" && ask) await Notification.requestPermission();
    if (Notification.permission !== "granted") { S.pushStatus = "💔 Permesso notifiche non concesso"; return; }
    const reg = await navigator.serviceWorker.ready;
    const V = "10.14.1";
    const [{ initializeApp, getApps }, { getMessaging, getToken }] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`), import(`https://www.gstatic.com/firebasejs/${V}/firebase-messaging.js`)]);
    const f = C.firebase;
    const app = getApps().length ? getApps()[0] : initializeApp({ apiKey: f.apiKey, projectId: f.projectId, messagingSenderId: f.messagingSenderId, appId: f.appId });
    const token = await getToken(getMessaging(app), { vapidKey: f.vapidKey, serviceWorkerRegistration: reg });
    if (!token) throw new Error("token non ottenuto");
    await API.registerDevice(S.me.id, token);
    S.pushStatus = "💖 Telefono registrato sul server"; save();
  } catch (e) { S.pushStatus = "💔 " + String(e.message || e).slice(0, 120); save(); }
}

// ------------------------------------------------------------------ avvio
let started = false, pollT = 0;
function schedulePoll(n) {
  clearTimeout(pollT);
  pollT = setTimeout(async () => {
    if (document.visibilityState === "visible") {
      if (n % 2 === 0 || !R.allowed()) { const was = R.allowed(); try { await R.refreshAccess(); } catch (_) {} if (was !== R.allowed()) { start(); return; } }
      try { await R.syncOnce(n % 4 === 0); } catch (_) {}
    }
    schedulePoll(n + 1);
  }, 2500);
}
async function start() {
  if (!C.supabaseUrl || !C.supabaseAnonKey) { mount(h("div", { class: "onb" }, h("h1", { text: "Manca la configurazione" }), h("p", { text: "Compila config.js con l'indirizzo e la chiave di Supabase." }))); return; }
  if (!S.me || !S.me.name) {
    if (isIOS && !isStandalone() && !sessionStorage.getItem("skipInstall")) return renderInstall();
    return renderOnboarding();
  }
  if (!S.me.roleSet) return renderRoleSetup();
  try { await R.refreshAccess(); } catch (_) {}
  if (!R.allowed()) {
    if (!started) { started = true; schedulePoll(1); }
    mount(h("div", { class: "onb" }, h("h1", { text: "🔒 In attesa di approvazione" }),
      h("p", { text: (S.access && S.access.note) || "Per usare BaddieChat serve l'autorizzazione dell'amministratrice. Appena ti approva potrai entrare: questa schermata si aggiorna da sola." }),
      h("button", { class: "btn", text: "Controlla ora", onclick: () => start() })));
    return;
  }
  if (!started) {
    started = true;
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { R.syncOnce(true).catch(() => {}); if (view.name === "chat") R.markRead(view.id).catch(() => {}); } });
    window.addEventListener("online", () => R.syncOnce(true).catch(() => {}));
    schedulePoll(1);
  }
  const m = location.hash.match(/chat=([^&]+)/);
  if (m) { history.replaceState(null, "", location.pathname); const id = decodeURIComponent(m[1]); go({ name: "chat", id, tab: 0 }, true); } else go({ name: "home", tab: view.tab || 0 });
  R.syncOnce(true).catch(() => {});
  if (pushSupported() && pushConfigured() && Notification.permission === "granted") enablePush(false);
}
(async function init() {
  try { await idb.open(); } catch (_) {}
  S = (idb.db && (await idb.get("kv", "state"))) || newState();
  S = Object.assign(newState(), S);
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
    navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.type === "open-chat" && S.me) go(e.data.chat ? { name: "chat", id: e.data.chat, tab: 0 } : { name: "home", tab: 0 }, !!e.data.chat); });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  start();
})();
})();
