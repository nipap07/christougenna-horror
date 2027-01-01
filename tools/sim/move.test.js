// Μεταφορά προόδου (js/14c-move.js): σωστός κωδικός, χαλασμένος κωδικός, κακόβουλος κωδικός, σύγκρουση δύο προόδων.
//   node tools/sim/move.test.js
"use strict";
const boot = require("./boot.js"), zlib = require("zlib"), fs = require("fs"), path = require("path");
let fail = 0;
const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const open = (store) => { const G = boot({ store: store || new Map() }); Object.assign(G.ctx, { CompressionStream, DecompressionStream, Blob, TextEncoder, TextDecoder, btoa, atob }); return G; };
const ck = JSON.stringify({ s: 5, d: 2, k: [1, 1, 1, 0], r: [true, true, false, false], n: [1, 0, 0, 0, 0, 0, 0], g: 2, l: [true, true, false], w: false });
const lv = JSON.stringify({ lapland: { v: 2, fl: 1, n: 12, i: 3, got: "01", keys: ["garage"], open: ["garage"], st: "100", he: "00", hurt: 0.2, score: 900, t: 60000, x: 3.5, z: -20.25, yaw: 3.1, pc: 40 } });
const A = (o) => Object.assign({ id: "pabc1", name: "Πέτρος", best: 4200, last: 100, games: 7, chap: 1, hist: [{ t: 1766000000000, s: 100, w: false }, { t: 1766000000001, s: 4200, w: true, p: 1 }], keys: { sg_app: JSON.stringify({ form: "giatros2", coat: 255, pants: 1, skin: 2 }), sg_prog: "60", sg_pts: "300", sg_girl: "0", nk_best: null, sg_ck: ck, sg_lv: lv, sg_at: "lapland" },
  lv: { pole: { best: 4200, last: 100, games: 7, done: false, pc: 60, stars: 2, md: 3, tm: 512.5, pb: 10, pstars: 1, pmd: 1, ptm: 700 } }, run: { pole: { t: 12.5, old: false, h: 1, pw: 1 } }, esc: ["giatros"], won: ["plasma"], gx: { giatros: 812.5 }, gl: { giatros: 3 }, fav: "giatros", skin: { giatros: "giatros2" },
  road: { v: 1, pts: 5200, seen: 5200, first: { pole: ["t1", "g1.1", "win"], all: ["e.giatros"] }, run: { pole: { k: ["t1"], u: [], b: 30, x: {} } }, old: { iceland: 20 }, on: { torch: "ice" }, gf: { got: ["form.giatros"], at: [9250], tl: ["knife.claw"] } } }, o);
const store = (list, active) => { const p = list.find((q) => q.id === active) || list[0], m = new Map([["sg_players", JSON.stringify({ active: p.id, list })]]); for (const k in p.keys) if (p.keys[k] != null) m.set(k, p.keys[k]); return m; };
const code = (raw, how) => { const b = how === "j" ? Buffer.from(raw) : zlib.deflateSync(raw); let h = 0x811c9dc5; for (const c of b) h = Math.imul(h ^ c, 0x01000193) >>> 0; return ["AFL1", how || "z", h.toString(36), b.toString("base64url")].join("."); };
const J = JSON.stringify, sorted = (o) => (o && typeof o === "object" && !Array.isArray(o) ? Object.keys(o).sort().reduce((a, k) => ((a[k] = sorted(o[k])), a), {}) : Array.isArray(o) ? o.map(sorted) : o), eq = (a, b) => J(sorted(a)) === J(sorted(b));
(async () => {
  // ---- Από το Safari στην άδεια εφαρμογή ----
  const two = [A(), A({ id: "pabc2", name: "Νίκος", chap: 0, keys: {}, best: 10 })];
  let G = open(store(two, "pabc1")); await G.run(0.5);
  const before = JSON.parse(J(G.ev("PLAYERS.pack()"))), c = await G.ev("PASSCODE.code()");
  ok("κωδικός: μορφή και μέγεθος", /^AFL1\.z\.[a-z0-9]+\.[A-Za-z0-9_-]+$/.test(c) && c.length < 8000, c.length + " χαρακτήρες");
  let H = open(); await H.run(0.5); H.ctx.T = c;
  ok("άδεια εφαρμογή: δείχνει την επικόλληση", H.ev("PASSCODE.fresh()") && !G.ev("PASSCODE.fresh()"));
  await H.ev("PASSCODE.take(T)"); const d = JSON.parse(H.ev("localStorage.getItem('sg_players')"));
  const strip = (p) => { p = JSON.parse(J(p)); for (const k in p.keys) if (p.keys[k] == null) delete p.keys[k]; return p; };
  ok("ήρθαν όλα τα προφίλ, ίδια", d.list.length === 2 && d.list.every((p, i) => eq(strip(p), strip(before.list[i]))), d.list.map((p) => p.name).join());
  ok("ο ενεργός παίκτης και τα κλειδιά του", d.active === "pabc1" && H.ev("localStorage.getItem('sg_prog')") === "60" && eq(JSON.parse(H.ev("localStorage.getItem('sg_lv')")), JSON.parse(lv)) && eq(JSON.parse(H.ev("localStorage.getItem('sg_ck')")), JSON.parse(ck)));
  ok("η σελίδα ξανανοίγει", H.stats.reloads === 1);
  // ---- Ό,τι γράφει το ίδιο το παιχνίδι περνά ολόκληρο ----
  { const K = open(); await K.run(1); K.click("#bPlay"); await K.run(0.5); if (K.$("dNew")) K.click("#dNew"); await K.run(3); K.ev("endIntro()"); await K.run(2); K.ev("score=700;TK.s=6"); await K.run(6); K.ev("finish(false)"); await K.run(1);
    const m = strip(JSON.parse(J(K.ev("PLAYERS.pack()"))).list[0]), q = strip(JSON.parse(J(K.ev("PASSCODE.clean(PLAYERS.pack())"))).list[0]); const miss = Object.keys(m).filter((k) => !eq(m[k], q[k])); if (miss.length) console.log(J(m[miss[0]]), "\n", J(q[miss[0]])); ok("αληθινό παιχνίδι: δεν χάνεται κανένα πεδίο", miss.length === 0 && m.games === 1, miss.join() + " " + Object.keys(m.keys).join()); }
  // ---- Χαλασμένος κωδικός ----
  const bad = async (n, t) => { const L = open(store([A()])); await L.run(0.3); const s0 = L.ev("localStorage.getItem('sg_players')"); L.ctx.T = t; await L.ev("PASSCODE.take(T)"); ok(n, L.ev("localStorage.getItem('sg_players')") === s0 && L.stats.reloads === 0 && !L.stats.errors.length); };
  await bad("κομμένος στη μέση", c.slice(0, c.length >> 1)); await bad("ένας άλλος χαρακτήρας", c.slice(0, 60) + (c[60] === "A" ? "B" : "A") + c.slice(61)); await bad("άδειο", ""); await bad("άσχετο κείμενο", "https://example.com/<script>alert(1)</script>"); await bad("τεράστιο κείμενο", "AFL1.j.1." + "A".repeat(3e5));
  await bad("όχι JSON", code("hello")); await bad("λάθος σχήμα", code("[1,2]")); await bad("null", code("null")); await bad("καμία λίστα", code(J({ active: "p1", list: "x" }))); await bad("21 παίκτες", code(J({ active: "p1", list: Array.from({ length: 21 }, (_, i) => A({ id: "p" + i })) }))); await bad("όχι συμπιεσμένα δεδομένα", code("garbage", "j").replace(".j.", ".z.")); await bad("βάθος 100.000", code("[".repeat(1e5) + "]".repeat(1e5)));
  { const t0 = Date.now(), z = code(Buffer.alloc(140e6, 32)); await bad("βόμβα: 140 MB σε " + Math.round(z.length / 1024) + " KB", z); ok("η βόμβα σταματά νωρίς", Date.now() - t0 < 20000); }
  // ---- Κακόβουλα πεδία σε σωστό κωδικό ----
  const evil = JSON.parse(J(A({ name: "<img src=x onerror=alert(1)>", best: 1e99, games: -5, chap: 9, html: "<b>", fav: "\"><script>", won: ["<svg/onload=1>", "plasma"] })));
  evil.keys = { sg_app: "{\"form\":\"<img>\",\"coat\":\"red\"}", sg_prog: "60<script>", sg_test: "1", sg_ck: J({ s: 99, d: 2, k: "x" }), sg_lv: J({ lapland: { v: 2, n: 12, i: 1e9, got: "<b>" }, evil: {} }), sg_at: "javascript:1" }; evil.lv = { "<b>": { best: 1 }, pole: { best: "9", pc: 500, done: "yes", x: 1 } }; evil.road.gf.got = ["<img src=x>"]; evil.road.on = { torch: "\" onclick=\"" };
  const raw = J({ active: "<x>", extra: 1, list: [evil] }).replace("\"skin\":{", "\"skin\":{\"__proto__\":\"polluted\",\"constructor\":\"a\",");
  { const L = open(); await L.run(0.3); L.ctx.T = code(raw); const q = await L.ev("PASSCODE.read(T)"), s = J(q); ok("όλα τα άκυρα πετιούνται", !q || (!/[<>]|script|sg_test|evil|extra|html|javascript/.test(s.replace(/"name":"[^"]*"/, "")) ), s && s.slice(0, 90)); ok("λείπει υποχρεωτικό πεδίο: ο παίκτης δεν περνά", q === null);
    Object.assign(evil, { best: 5, games: 1, chap: 0 }); L.ctx.T = code(J({ active: "<x>", list: [evil] }).replace("\"skin\":{", "\"skin\":{\"__proto__\":\"polluted\",\"constructor\":\"a\",")); const w = await L.ev("PASSCODE.read(T)"), t = J(w);
    ok("ο υπόλοιπος παίκτης καθαρός", w && w.list.length === 1 && !/[<>]|script|sg_test|evil|html|javascript|onclick|polluted|constructor/.test(t.replace("img src=x onerror", "")), t && t.slice(0, 200)); ok("όνομα χωρίς HTML, ως 14 γράμματα", w && !/[<>&"']/.test(w.list[0].name) && w.list[0].name.length <= 14, w && w.list[0].name); ok("καμία μόλυνση", ({}).polluted === undefined && L.ev("({}).polluted") === undefined);
    ok("άκυρη λίστα δώρων: δεν μετακινούνται τα υπόλοιπα", w && !w.list[0].road.gf); await L.ev("PASSCODE.take(T)"); const M = open(L.store || new Map(Object.entries({ sg_players: L.ev("localStorage.getItem('sg_players')") }))); await M.run(1); ok("το παιχνίδι ανοίγει κανονικά με ό,τι έμεινε", M.stats.errors.length === 0, M.stats.errors[0]); }
  // ---- Σύγκρουση ----
  for (const [pick, want] of [[0, 9000], [1, 4200]]) {
    const L = open(store([A({ best: 9000 }), A({ id: "pmine", name: "Εδώ", best: 50 })], "pabc1")); await L.run(0.3); L.ctx.T = c; L.ctx.P0 = pick; L.ev("PASSCODE.take(T)"); await new Promise((r) => setTimeout(r, 300)); const got = () => JSON.parse(L.ev("localStorage.getItem('sg_players')")).list;
    const asked = L.ev("document.getElementById('mvCard').style.display") === "flex" && L.stats.reloads === 0 && got().find((p) => p.id === "pabc1").best === 9000; L.ev("document.getElementById('mvCard').querySelectorAll('.mvP')[P0].onclick()"); const l = got();
    ok("ίδιος παίκτης, άλλη πρόοδος: ρωτά, και μένει η κάρτα " + (pick + 1), asked && l.find((p) => p.id === "pabc1").best === want && l.find((p) => p.id === "pmine") && l.find((p) => p.id === "pabc2") && l.length === 3, l.map((p) => p.name + ":" + p.best).join());
  }
  { const L = open(store(two, "pabc1")); await L.run(0.3); L.ctx.T = c; await L.ev("PASSCODE.take(T)"); ok("ίδιος κωδικός δεύτερη φορά: καμία ερώτηση, τίποτα διπλό", JSON.parse(L.ev("localStorage.getItem('sg_players')")).list.length === 2 && L.ev("document.getElementById('mvCard').style.display") !== "flex"); }
  { const L = open(store([A({ name: "Άλλος", id: "pzz" })])); await L.run(0.3); L.ctx.T = c; await L.ev("PASSCODE.take(T)"); const q = JSON.parse(L.ev("localStorage.getItem('sg_players')")); ok("συσκευή με δικό της παίκτη: προστίθενται, ο ενεργός μένει", q.active === "pzz" && q.list.length === 3); }
  console.log(fail ? "ΑΠΟΤΥΧΙΕΣ " + fail : "ΟΛΑ ΕΝΤΑΞΕΙ"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("FAIL εξαίρεση " + e.stack); process.exit(1); });
