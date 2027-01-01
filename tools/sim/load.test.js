// Φόρτωση σε στάδια (js/01a-load.js, js/40b-stages.js) και εκδόσεις (sw.js, version.json).
//   node tools/sim/load.test.js
// Τρέχει το πραγματικό παιχνίδι με τα αληθινά μοντέλα πάνω από δίκτυο που το ορίζει ο έλεγχος: κάθε αρχείο έχει καθυστέρηση,
// ή αποτυγχάνει, ή δεν απαντά ποτέ. «Ανέτοιμος τόπος» = το παιχνίδι ζωγράφισε καρέ ενώ φαινόταν τόπος που δεν είχε ετοιμαστεί.
"use strict";
const boot = require("./boot.js"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
let fail = 0;
const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const player = (chap, more) => new Map(Object.entries(Object.assign({ sg_players: JSON.stringify({ active: "p1", list: [{ id: "p1", name: "P", best: 1, last: 1, games: 1, chap, hist: [], keys: {} }] }), sg_prog: "40", sg_pts: "100" }, more)));
// net(url, προσπάθεια) ➜ χιλιοστά, "fail" ή "hang"
const open = (net, o) => {
  const G = boot(Object.assign({ stages: true, models: true, patch: [] }, o));
  G.ctx.NET = net;
  G.ev(`{ const s0 = LOAD.start; LOAD.seen = {}; LOAD.start = (F) => { if (!F.w) { F.w = F.go; F.go = (ok, no, prog, n) => { LOAD.seen[F.url] = n; const a = NET(F.url, n); if (a === "hang") return; if (a === "fail") return void setTimeout(() => no(new Error("net")), 50); setTimeout(() => F.w(ok, no, prog, n), a); }; } s0(F); }; }
    STAGE.bad = []; { const t0 = ZONES.tick; ZONES.tick = () => { t0(); }; const r0 = rend.render; rend.render = function (s) { if (s === scene && !STAGE.held && HOME_EL.style.display === 'none' && state === "play" && STAGE.shown !== 0) { const n = ZONES.need().filter((k) => !STAGE.ok[k]); if (n.length && !STAGE.bad.includes(n[0])) STAGE.bad.push(n[0]); } return r0.apply(this, arguments); }; }`);
  return G;
};
const until = async (G, f, sec) => { const t0 = G.clock.now; while (G.clock.now - t0 < sec * 1000) { await G.run(0.1); if (f()) return (G.clock.now - t0) / 1000; } return -1; };
const ready = (G, sec) => until(G, () => G.ev("SPEED.ready"), sec || 60);
const go = async (G) => { if (G.ev("$('wmap').style.display") !== "flex") G.click("#bPlay"); for (const id of ["dCont", "dNew"]) if (G.$(id) && G.$("dCard").style.display === "block") { G.click("#" + id); break; } await G.run(0.6); };
const calm = "hurt=0;if(typeof santa!=='undefined'&&!STAGE.keepSanta){tm=Math.max(tm,5);}";
(async () => {
  // ---- Μόνο ο πρώτος τόπος ανάβει το PLAY ----
  const FIRST = /models\/(man|hero_anims)|eye\.jpg|textures\/(snow|prison_wall|floor|room_wall)_|fir_/;
  let G = open((u) => (FIRST.test(u) ? 40 : "hang")), t = await ready(G);
  ok("PLAY με τα αρχεία του πρώτου τόπου μόνο", t > 0, t.toFixed(1) + " s");
  ok("τίποτα άλλο δεν δηλώθηκε έτοιμο", G.ev("Object.keys(STAGE.ok).sort().join()") === "core,yard", G.ev("Object.keys(STAGE.ok).join()"));
  await go(G); await G.run(3); ok("η αυλή παίζει χωρίς αναμονή", G.ev("INT.on&&!STAGE.held&&STAGE.bad.length===0"));
  G.ev("endIntro()"); await G.run(2); ok("το σπίτι λείπει: το παιχνίδι στέκεται με την οθόνη φόρτωσης", G.ev("STAGE.held") !== null && G.D.document.documentElement.classList.contains("hold"), G.ev("STAGE.held"));
  // ---- Αρχεία που δεν απαντούν ποτέ: τρεις προσπάθειες, μετά τα απλά σχήματα. Ποτέ κόλλημα ----
  t = await until(G, () => G.ev("!STAGE.held"), 240); ok("χαμένα αρχεία: το παιχνίδι συνεχίζει με απλά σχήματα", t > 0, t.toFixed(0) + " s"); ok("ξαναζητήθηκαν", G.ev("LOAD.again") > 5, G.ev("LOAD.again"));
  G = open((u, n) => (n === 1 ? "fail" : 30)); t = await ready(G); ok("κάθε αρχείο αποτυγχάνει μία φορά: PLAY κανονικά, με όλα τα μοντέλα", t > 0 && G.ev("HUMAN.ready&&!HUMAN.bad"), t.toFixed(1) + " s");
  t = await until(G, () => G.ev("STAGE.all()"), 120); ok("και όλοι οι τόποι ετοιμάζονται πίσω από την αρχική", t > 0 && G.ev("MON.done&&NPC.ready&&Object.keys(MON.G).length===6"), t.toFixed(1) + " s");
  ok("όλοι οι άνθρωποι και τα τέρατα είναι ντυμένοι", G.ev("NPCQ.every(q=>q.done)"), G.ev("NPCQ.filter(q=>!q.done).length"));
  G = open(() => "fail"); t = await ready(G, 120); ok("χωρίς κανένα αρχείο το PLAY ανάβει", t > 0, t.toFixed(1) + " s"); await go(G); await G.run(2); ok("και η αυλή παίζει", G.ev("state==='play'&&INT.on&&!STAGE.held"));
  // ---- Συνέχεια σε κάθε κεφάλαιο ----
  const ck = (s, w) => JSON.stringify({ s, d: 2, k: [1, 1, 1, 0, 0], r: [1, 1, 1, 0], n: [0, 0, 0, 0, 0], g: 0, l: [], w });
  for (const [name, store, want] of [["σπίτι", player(0, { sg_ck: ck(5, false) }), "house"], ["σπίτι με το εργαστήριο", player(0, { sg_ck: ck(16, true) }), "ws"], ["φυλακή", player(1), "pr"], ["τελευταία νύχτα", player(2), "ws"]]) {
    const order = []; G = open((u) => (order.push(u), /snow|fir_|factory/.test(u) ? "hang" : 60), { store }); t = await ready(G);
    const got = G.ev("Object.keys(STAGE.ok).join()"); await go(G); await G.run(2.5, () => G.ev(calm));
    ok("συνέχεια, " + name + ": πρώτα αυτός ο τόπος, χωρίς αναμονή", t > 0 && got.includes(want) && !/yard|fac/.test(got) && G.ev("state==='play'&&!INT.on&&!STAGE.held&&STAGE.bad.length===0") && G.ev("STAGE.holds.every(h=>h[0]==='yard')"), got + " | " + G.ev("JSON.stringify(STAGE.holds)+STAGE.held+STAGE.bad+state"));
  }
  // ---- Πίστες ----
  for (const id of ["lapland", "iceland", "greenland", "alaska", "siberia"]) {
    G = open(() => 60, { store: new Map([["sg_test", "1"]]) }); await ready(G); G.ev(`LVL.play("${id}", false)`);
    t = await until(G, () => G.ev("LVL.on&&!STAGE.held&&!LVL.wait"), 60); await G.run(1);
    ok(id + " κατευθείαν: ανοίγει έτοιμη", t > 0 && G.ev("LVL.on&&STAGE.ok.lvl&&NPC.ready&&MON.done&&STAGE.bad.length===0&&!document.documentElement.classList.contains('hold')"), t.toFixed(1) + " s " + G.ev("STAGE.bad.join()"));
    ok(id + ": όλοι ντυμένοι πριν φανεί", G.ev("NPCQ.filter(q=>!q.done&&!STAGE.has(q)).length") === 0);
  }
  G = open((u) => (/folk|mon_/.test(u) ? "fail" : 30), { store: new Map([["sg_test", "1"]]) }); await ready(G); G.ev("LVL.play('lapland', false)"); t = await until(G, () => G.ev("LVL.on&&!STAGE.held&&!LVL.wait"), 90); ok("πίστα χωρίς τα μοντέλα των ανθρώπων: ανοίγει", t > 0, t.toFixed(1) + " s");
  // ---- Ο πιο γρήγορος παίκτης, σε αργό δίκτυο: κάθε πόρτα τη στιγμή που γίνεται ----
  G = open((u) => (FIRST.test(u) ? 40 : 2500)); await ready(G); await go(G);
  for (const [n, code] of [["σπίτι", "endIntro()"], ["αίθουσα των τεράτων", "TK.s=16;dif=3;HALL.on=true;HALL.o=-1;PL.set(-20,0,-8)"], ["εργαστήριο", "WS.open=true;PL.set(9,0,-40)"], ["φυλακή", "startPrison()"], ["εργοστάσιο", "PRI.free=PRI.fac=true;PL.set(0,0,-150)"], ["τελευταία νύχτα", "startHome()"], ["πάλι έξω", "goOutside()"]]) {
    G.ev(code); t = await until(G, () => (G.ev(calm), G.ev("!STAGE.held&&!STAGE.wait()")), 60); await G.run(0.5, () => G.ev(calm)); ok("τρέχοντας: " + n, t > 0 && G.ev("STAGE.bad.length") === 0, G.ev("STAGE.bad.join()+' '+JSON.stringify(STAGE.holds.slice(-1))"));
  }
  ok("καμία εξαίρεση", G.stats.errors.length === 0, G.stats.errors[0]);
  // ---- Κυνηγητό: καμία δουλειά ----
  G = open((u) => (FIRST.test(u) || /folk|_(diff|nor|rough)|mon_|glb/.test(u) ? 40 : 40)); await ready(G); await go(G); G.ev("LOAD.order.forEach(k=>{if(/house|mon|people/.test(k))while(0);})"); await until(G, () => G.ev("STAGE.ok.house&&STAGE.ok.mon"), 60);
  { const k0 = G.ev("Object.keys(STAGE.ok).length"); if (k0 < 9) { G.ev("endIntro();st='chase';STAGE.n0=0;{const s0=STAGE.run;STAGE.run=(m)=>{if(st==='chase')STAGE.n0++;return s0(m)}}"); await G.run(1, () => G.ev("st='chase';hurt=0")); ok("στο κυνηγητό δεν γίνεται δουλειά στο παρασκήνιο", G.ev("STAGE.n0") === 0, G.ev("STAGE.n0")); } }

  // ---- version.json ----
  const make = require("../build-version.js"), REPO = path.join(__dirname, "../..");
  ok("version.json: φρέσκο (node tools/build-version.js)", fs.readFileSync(REPO + "/version.json", "utf8") === make());
  { const F = JSON.parse(make()).files, html = fs.readFileSync(REPO + "/index.html", "utf8"); const miss = [...html.matchAll(/(?:src|href)="((?:js|css|vendor|assets)\/[^"]+)"/g)].map((m) => m[1]).filter((f) => !F[f]); ok("version.json: έχει ό,τι ζητά η σελίδα", miss.length === 0 && !!F["js/prep-worker.js"], miss.join()); }

  // ---- sw.js, με ψεύτικο δίκτυο και ψεύτικη αποθήκη ----
  const sha = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 16), B = "https://x.io/g/";
  const world = () => {
    const S = { site: {}, asked: [], down: false, slow: 0, stores: new Map(), clients: [], now: Date.now() };
    S.publish = (files, manifest) => { S.site = Object.assign({}, S.site, files); const F = {}; for (const f in Object.assign({}, S.site, manifest)) if (f !== "version.json") F[f] = sha((manifest && manifest[f]) || S.site[f]); S.site["version.json"] = JSON.stringify({ v: sha(JSON.stringify(F)), files: F }); };
    const cache = (m) => ({ match: async (k) => { const r = m.get(k.url || k); return r && r.clone(); }, put: async (k, r) => void m.set(k.url || k, r), delete: async (k) => m.delete(k.url || k), keys: async () => [...m.keys()].map((url) => ({ url })) });
    S.start = () => {
      const L = {}, D = class extends Date { static now() { return S.now; } };
      const c = vm.createContext({ self: { registration: { scope: B }, skipWaiting() {}, addEventListener: (t, f) => (L[t] = f), navigator: { onLine: true }, clients: { claim: async () => {}, matchAll: async () => S.clients, get: async (id) => S.clients.find((q) => q.id === id) } },
        caches: { open: async (n) => { if (!S.stores.has(n)) S.stores.set(n, new Map()); return cache(S.stores.get(n)); }, has: async (n) => S.stores.has(n), delete: async (n) => S.stores.delete(n) },
        fetch: async (q) => { const u = (q.url || q).split("?")[0], f = u.slice(B.length) || "index.html"; S.asked.push(f); if (S.slow) await new Promise((k) => setTimeout(k, S.slow)); if (S.down) throw new Error("offline"); return f in S.site ? new Response(S.site[f], { headers: { "content-type": "text/plain" } }) : new Response("", { status: 404 }); },
        Response, Headers, URL, crypto: crypto.webcrypto, setTimeout, Date: D, Uint8Array, console, location: { origin: "https://x.io" } });
      vm.runInContext(fs.readFileSync(REPO + "/sw.js", "utf8"), c); S.L = L;
    };
    S.get = async (f, o) => { let p, w = []; S.L.fetch(Object.assign({ request: { url: B + f, method: "GET", mode: o && o.nav ? "navigate" : "no-cors", headers: new Map() }, clientId: "", respondWith: (q) => (p = q), waitUntil: (q) => w.push(q) }, o)); const r = await p; S.wait = Promise.all(w); return p ? r.text() : null; };
    S.page = async (id) => { S.clients.push({ id, type: "window" }); const h = await S.get("index.html", { nav: 1, resultingClientId: id }); const out = [h]; for (const f of ["js/a.js", "js/b.js", "assets/t.jpg"]) out.push(await S.get(f, { clientId: id })); await S.wait; return out.join(); };
    S.all = async () => { const w = []; S.L.message({ data: { all: 1 }, waitUntil: (q) => w.push(q) }); await Promise.all(w); };
    S.start(); return S;
  };
  const V1 = { "index.html": "h1", "js/a.js": "a1", "js/b.js": "b1", "assets/t.jpg": "t1", "assets/u.jpg": "u1" }, V2 = { "index.html": "h2", "js/a.js": "a2", "assets/t.jpg": "t2" };
  let W = world(); W.publish(V1); ok("sw: πρώτη φορά από το δίκτυο", (await W.page("c1")) === "h1,a1,b1,t1"); await W.all();
  W.start(); W.asked = []; ok("sw: ίδια έκδοση, μία ερώτηση όλη κι όλη", (await W.page("c2")) === "h1,a1,b1,t1" && W.asked.join() === "version.json", W.asked.join());
  W.publish(V2); W.asked = []; ok("sw: καινούργια έκδοση στο ίδιο άνοιγμα, ολόκληρη", (await W.page("c3")) === "h2,a2,b1,t2", W.asked.join()); ok("sw: κατέβηκαν μόνο όσα άλλαξαν", W.asked.sort().join() === "assets/t.jpg,index.html,js/a.js,version.json", W.asked.join());
  ok("sw: η σελίδα που ήταν ανοιχτή μένει στη δική της", (await W.get("js/a.js", { clientId: "c2" })) === "a1"); W.start(); ok("sw: και αφού το κινητό κλείσει την υπηρεσία", (await W.get("js/a.js", { clientId: "c2" })) === "a1" && (await W.get("js/a.js", { clientId: "c3" })) === "a2");
  W.down = true; W.start(); ok("sw: χωρίς δίκτυο ανοίγει ολόκληρη", (await W.page("c4")) === "h2,a2,b1,t2"); W.down = false;
  W.publish({ "js/a.js": "a2" }, { "js/a.js": "a3" }); ok("sw: μισή δημοσίευση, μένει ολόκληρη η παλιά", (await W.page("c5")) === "h2,a2,b1,t2"); W.publish({ "js/a.js": "a3" }); ok("sw: μόλις ολοκληρωθεί, η καινούργια", (await W.page("c6")) === "h2,a3,b1,t2");
  W.site["js/a.js"] = "a4"; W.site["version.json"] = JSON.stringify({ v: "zz", files: Object.assign(JSON.parse(W.site["version.json"]).files, { "js/a.js": "dead" }) }); await W.page("c7"); W.now += 3600e3; ok("sw: ξεχασμένο version.json, μετά από λίγο όλα από το δίκτυο", (await W.page("c8")) === "h2,a4,b1,t2");
  W = world(); W.publish(V1); await W.page("d1"); await W.all(); W.publish(V2); W.slow = 900; { const a = await W.page("d2"); ok("sw: αργό δίκτυο, ποτέ ανακατεμένα", a === "h1,a1,b1,t1" || a === "h2,a2,b1,t2", a); W.slow = 0; ok("sw: στο επόμενο άνοιγμα η καινούργια", (await W.page("d3")) === "h2,a2,b1,t2"); }
  W = world(); W.publish(V1); W.stores.set("afterlight-1", new Map(Object.keys(V1).map((f) => [B + f, new Response(V1[f])]))); W.publish(V2); W.asked = []; W.clients.push({ id: "e0", type: "window" }); ok("sw: ενημέρωση από την παλιά υπηρεσία, η ανοιχτή σελίδα συνεχίζει από το δίκτυο", (await W.get("js/a.js", { clientId: "e0" })) === "a2"); W.asked = []; await W.all(); ok("sw: ό,τι δεν άλλαξε περνά από την παλιά αποθήκη χωρίς δίκτυο", !W.asked.includes("assets/u.jpg") && !W.asked.includes("js/b.js") && !W.stores.has("afterlight-1"), W.asked.join()); ok("sw: και ανοίγει σωστά", (await W.page("e1")) === "h2,a2,b1,t2");
  // Καθάρισμα τη στιγμή που ανοίγει μια σελίδα που δεν φαίνεται ακόμη στις ανοιχτές: χωρίς δίκτυο έμενε μαύρη
  W = world(); W.publish(V1); await W.page("g1"); await W.all(); W.down = true; await W.get("index.html", { nav: 1, resultingClientId: "g2" }); await W.all(); W.clients.push({ id: "g2", type: "window" }); ok("sw: καθάρισμα την ώρα που ανοίγει σελίδα, δεν χάνει την έκδοσή της", (await W.get("js/a.js", { clientId: "g2" }).catch(() => "χάθηκε")) === "a1");
  // Εγκατεστημένη εφαρμογή: κατεβαίνουν και οι 2K, και η σελίδα μαθαίνει αν τα έχει όλα
  { W = world(); W.publish(Object.assign({ "assets/x_2k_nor.jpg": "k" }, V1)); await W.page("f1"); const said = []; W.clients[0].postMessage = (m) => said.push(m.have); const all = async () => { const w = []; W.L.message({ data: { all: 1, full: 1 }, waitUntil: (q) => w.push(q) }); await Promise.all(w); }; const site = W.site; W.site = Object.assign({}, site); delete W.site["assets/u.jpg"]; await all(); W.site = site; await all(); await W.page("f2"); W.clients.length = 1; W.down = true; ok("sw: όλα στο κινητό, και το λέει μόνο όταν ισχύει", said.join() === "false,true" && (await W.get("assets/x_2k_nor.jpg", { clientId: "f2" })) === "k" && (await W.get("assets/u.jpg", { clientId: "f2" })) === "u1", said.join()); }
  console.log(fail ? fail + " FAIL" : "ALL PASS"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
