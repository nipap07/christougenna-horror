// Υπηρεσία παρασκηνίου (service worker). Κάνει δύο πράγματα και τίποτα άλλο:
//  1. Κώδικας (html, js, css, json): έρχεται ΠΑΝΤΑ από το δίκτυο, αφού ελεγχθεί ότι είναι η τελευταία έκδοση.
//     Μόνο αν δεν υπάρχει δίκτυο χρησιμοποιείται το αποθηκευμένο αντίγραφο. Έτσι μετά από κάθε αλλαγή στο
//     GitHub ο παίκτης δεν βλέπει ποτέ μισή παλιά και μισή καινούργια έκδοση.
//  2. Βαριά αρχεία (assets/, vendor/): δίνονται αμέσως από το κινητό και ελέγχονται αθόρυβα στο παρασκήνιο.
//     Αν κάποιο άλλαξε, η νέα του μορφή φαίνεται στο επόμενο άνοιγμα.
// Για δοκιμές χωρίς αυτήν: ?nosw στη διεύθυνση (js/99-start.js) τη σβήνει μαζί με ό,τι έχει αποθηκεύσει.
const STORE = "afterlight-1";
const HEAVY = /\/(assets|vendor)\//;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("afterlight-") && k !== STORE) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);

// Κατεβάζει την τελευταία έκδοση (το «no-cache» ρωτά τον διακομιστή αν άλλαξε) και την κρατά αν είναι καινούργια.
async function fresh(e, url, old) {
  const res = await fetch(url, { cache: "no-cache" });
  if (res.ok && res.type === "basic" && !(old && old.headers.get("etag") && old.headers.get("etag") === res.headers.get("etag"))) {
    const copy = res.clone();
    e.waitUntil(caches.open(STORE).then((c) => c.put(url, copy)).catch(() => {}));
  }
  return res;
}

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || e.request.headers.has("range")) return;
  const url = u.origin + u.pathname; // οι παράμετροι (?text, ?prison) δεν φτιάχνουν δεύτερο αντίγραφο
  e.respondWith(
    (async () => {
      const old = await caches.match(url);
      if (old && HEAVY.test(u.pathname)) {
        e.waitUntil(fresh(e, url, old).catch(() => {}));
        return old;
      }
      try {
        return await fresh(e, url, old);
      } catch (x) {
        if (old) return old;
        throw x;
      }
    })(),
  );
});

// Στην πρώτη επίσκεψη τα αρχεία κατέβηκαν πριν υπάρξει η υπηρεσία: η σελίδα στέλνει τη λίστα τους για να κρατηθούν.
self.addEventListener("message", (e) => {
  if (!e.data || !Array.isArray(e.data.keep)) return;
  e.waitUntil(
    (async () => {
      const c = await caches.open(STORE);
      for (const url of e.data.keep) if (url.startsWith(self.registration.scope) && !(await c.match(url))) await fresh(e, url).catch(() => {});
    })(),
  );
});
