// Υπηρεσία παρασκηνίου (service worker): το παιχνίδι ανοίγει από το κινητό, με μία μόνο ερώτηση στο δίκτυο.
//
//  Σε κάθε άνοιγμα ζητά το version.json (tools/build-version.js), που γράφει το αποτύπωμα κάθε αρχείου.
//   · Δεν άλλαξε: όλα δίνονται από το κινητό.
//   · Άλλαξε: κατεβαίνουν μόνο όσα άλλαξαν και ελέγχεται το αποτύπωμά τους. Αν προλάβουν (WAIT), ανοίγει αμέσως η
//     καινούργια έκδοση· αλλιώς ανοίγει ολόκληρη η παλιά, και η καινούργια στο επόμενο άνοιγμα.
//   · Δεν απαντά (χωρίς δίκτυο): ανοίγει ό,τι υπάρχει.
//  Κάθε ανοιχτή σελίδα είναι δεμένη με ΜΙΑ έκδοση ως το τέλος της: παλιά και καινούργια αρχεία δεν ανακατεύονται ποτέ.
//
//  Τα αρχεία φυλάσσονται με το αποτύπωμά τους (…/js/01-core.js?h=ab12…), άρα δύο εκδόσεις μοιράζονται ό,τι δεν άλλαξε.
//  Ο κώδικας (CODE) πρέπει να υπάρχει ολόκληρος πριν ανοίξει μια έκδοση. Οι εικόνες και τα μοντέλα έρχονται όταν
//  ζητηθούν, και τα υπόλοιπα στο παρασκήνιο, για να παίζεται χωρίς δίκτυο.
//  Για δοκιμές χωρίς αυτήν: ?nosw στη διεύθυνση (js/99b-install.js).
const FILES = "afterlight-files",
  META = "afterlight-meta",
  OLD = "afterlight-1", // η αποθήκη της προηγούμενης υπηρεσίας
  CODE = /^(index\.html|credits\.html|manifest\.webmanifest|(js|css|vendor|levels)\/.*)$/,
  ASK = 1500, // τόσο περιμένει το version.json
  WAIT = 3000, // αν βρέθηκε καινούργια έκδοση, τόσο ακόμη περιμένει τα αρχεία της πριν ανοίξει την παλιά
  LATE = 20 * 60000, // αν το version.json δεν ταιριάζει με τα αρχεία τόση ώρα, είναι λάθος δικό μας: όλα από το δίκτυο
  BASE = self.registration.scope,
  key = (f, h) => BASE + f + "?h=" + h,
  nap = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---- Σημειώσεις που επιζούν όταν το κινητό κλείνει την υπηρεσία ----
const note = async (k) => {
  const r = await (await caches.open(META)).match(BASE + "__" + k);
  return r ? r.json() : null;
};
const write = async (k, v) => (await caches.open(META)).put(BASE + "__" + k, new Response(JSON.stringify(v)));

let cur = null, // η έκδοση που ανοίγει: { v, files }
  pins = null; // σελίδα ➜ έκδοση
const young = {}; // σελίδα που μόλις ζητήθηκε ➜ πότε. Για λίγο δεν φαίνεται ακόμη στις ανοιχτές, και το tidy θα της έσβηνε την έκδοση
const load = async () => {
  if (pins) return;
  const [c, p] = [await note("cur"), await note("pins")];
  if (pins) return;
  cur = c;
  pins = p || {};
};
const manifest = async (v) => (cur && cur.v === v ? cur : note("v-" + v));

const print = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
// Ένα αρχείο, μόνο αν έχει το σωστό αποτύπωμα. Επιστρέφει την απάντηση, ή null.
const busy = {};
const bring = (f, h) => (busy[f + h] = busy[f + h] || one(f, h).finally(() => delete busy[f + h]));
async function one(f, h) {
  const store = await caches.open(FILES),
    keep = async (r) => {
      if (!r || !r.ok) return null;
      const b = await r.arrayBuffer();
      if ((await print(b)) !== h) return null;
      const H = new Headers();
      ["content-type", "last-modified"].forEach((n) => r.headers.get(n) && H.set(n, r.headers.get(n)));
      H.set("content-length", b.byteLength);
      const out = new Response(b, { headers: H });
      await store.put(key(f, h), out.clone());
      return out;
    };
  if (await store.match(key(f, h))) return true;
  // από την αποθήκη της προηγούμενης υπηρεσίας, μετά όπως το έχει ήδη ο φυλλομετρητής, και μετά σίγουρα από τον διακομιστή
  const old = (await caches.has(OLD)) && (await (await caches.open(OLD)).match(BASE + f));
  if (old && (await keep(old))) return true;
  for (const cache of ["no-cache", "reload"]) {
    const r = await fetch(BASE + f, { cache }).catch(() => null);
    if (r && (await keep(r))) return true;
  }
  return false;
}
// Πολλά αρχεία, έξι μαζί. false αν έστω ένα δεν ήρθε σωστό.
async function bringAll(m, only) {
  const L = Object.keys(m.files).filter(only),
    store = await caches.open(FILES),
    have = new Set((await store.keys()).map((r) => r.url)),
    q = L.filter((f) => !have.has(key(f, m.files[f])));
  let ok = true;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (q.length && ok !== null) {
      const f = q.shift();
      if (!(await bring(f, m.files[f]))) ok = false;
    }
  }));
  return ok;
}

// ---- Καινούργια έκδοση ----
let look = null,
  found = false; // το version.json είπε ότι υπάρχει καινούργια έκδοση, και κατεβαίνει
// Ρωτά τον διακομιστή. Όταν όλος ο κώδικας της τελευταίας έκδοσης είναι στο κινητό, την κάνει τρέχουσα.
const update = () =>
  (look = look || (async () => {
    const r = await fetch(BASE + "version.json", { cache: "no-cache" }).catch(() => null);
    if (!r || !r.ok) return "none";
    const m = await r.json().catch(() => null);
    if (!m || !m.files) return "none";
    if (cur && cur.v === m.v) return "same";
    found = true;
    if (await bringAll(m, (f) => CODE.test(f))) {
      await write("v-" + m.v, m);
      await write("cur", m);
      await write("bad", null);
      cur = m;
      return "new";
    }
    if (!(await fetch(BASE + "version.json", { cache: "no-store" }).then((x) => x.ok, () => false))) return "none";
    // Δεν ταιριάζουν: ή δημοσιεύεται αυτή τη στιγμή, ή κάποιος ξέχασε το tools/build-version.js.
    const bad = await note("bad");
    if (!bad || bad.v !== m.v) await write("bad", { v: m.v, at: Date.now() });
    return bad && bad.v === m.v && Date.now() - bad.at > LATE ? "broken" : "none";
  })().finally(() => ((look = null), (found = false))));

// Σβήνει ό,τι δεν χρειάζεται ούτε η τρέχουσα έκδοση ούτε κάποια ανοιχτή σελίδα.
// full: η εγκατεστημένη εφαρμογή κρατά και τις υφές 2K. Στο τέλος κάθε ανοιχτή σελίδα μαθαίνει αν υπάρχουν όλα (have).
async function tidy(full) {
  await load();
  const open = new Set((await self.clients.matchAll({ includeUncontrolled: true, type: "all" })).map((c) => c.id)),
    keepV = new Set(cur ? [cur.v] : []);
  for (const id in pins) open.has(id) || Date.now() - young[id] < 60000 ? keepV.add(pins[id]) : delete pins[id];
  await write("pins", pins);
  const meta = await caches.open(META),
    use = new Set();
  for (const r of await meta.keys()) {
    const v = r.url.split("__v-")[1];
    if (!v) continue;
    if (!keepV.has(v)) await meta.delete(r);
    else for (const [f, h] of Object.entries((await note("v-" + v)).files)) use.add(key(f, h));
  }
  const store = await caches.open(FILES);
  if (use.size) for (const r of await store.keys()) if (!use.has(r.url)) await store.delete(r);
  // η παλιά αποθήκη φεύγει μόλις μεταφερθούν όλα όσα είχε
  // (οι υφές 2K, 5 MB, κρατιούνται μόνο αφού τις ζητήσει μια πίστα)
  const had = new Set((await caches.has(OLD)) ? (await (await caches.open(OLD)).keys()).map((r) => r.url) : []);
  if (!cur) return;
  const ok = await bringAll(cur, (f) => full || !/_2k_/.test(f) || had.has(BASE + f));
  if (ok) await caches.delete(OLD);
  if (full) (await self.clients.matchAll({ includeUncontrolled: true, type: "window" })).forEach((c) => c.postMessage({ have: ok }));
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// ---- Άνοιγμα σελίδας ----
async function opening(e, f) {
  await load();
  const ask = update();
  e.waitUntil(ask.catch(() => {}));
  if (!cur) return fetch(e.request); // πρώτη φορά: όλα από το δίκτυο
  let r = await Promise.race([ask, nap(ASK).then(() => "slow")]).catch(() => "none");
  if (r === "slow" && found) r = await Promise.race([ask, nap(WAIT)]).catch(() => "none");
  const m = cur,
    id = e.resultingClientId;
  if (id) young[id] = Date.now();
  if (r === "broken") {
    if (id) (pins[id] = "net"), e.waitUntil(write("pins", pins));
    return fetch(e.request, { cache: "no-cache" }).catch(() => serve(m, f));
  }
  if (id) (pins[id] = m.v), e.waitUntil(write("pins", pins));
  return (await serve(m, f)) || fetch(e.request);
}
async function serve(m, f) {
  const h = m && m.files[f];
  if (!h) return null;
  const store = await caches.open(FILES),
    r = await store.match(key(f, h));
  if (r) return r;
  return (await bring(f, h)) ? store.match(key(f, h)) : null;
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(BASE) || e.request.headers.has("range")) return;
  const f = decodeURIComponent((u.origin + u.pathname).slice(BASE.length)) || "index.html"; // οι παράμετροι (?text, ?prison) δεν μετρούν
  if (f === "version.json" || f === "sw.js") return;
  if (e.request.mode === "navigate") return e.respondWith(opening(e, f));
  e.respondWith(
    (async () => {
      await load();
      const v = pins[e.clientId];
      // Σελίδα που άνοιξε πριν υπάρξει έκδοση συνεχίζει από το δίκτυο, όπως ξεκίνησε. (Το δεύτερο νήμα δεν έχει δική του δέσμευση.)
      if (v === "net" || (!v && (!cur || (e.clientId && (await kind(e.clientId)) === "window")))) return fetch(e.request);
      const m = (v && (await manifest(v))) || cur;
      return (await serve(m, f)) || fetch(e.request);
    })(),
  );
});
const kind = async (id) => ((await self.clients.get(id)) || {}).type;

// Η σελίδα το στέλνει όταν ηρεμήσουν όλα: κατεβαίνουν όσα λείπουν και καθαρίζει ο χώρος.
self.addEventListener("message", (e) => {
  if (!e.data || !e.data.all) return;
  e.waitUntil(load().then(async () => ((cur ? null : await update()), tidy(!!e.data.full))));
});
