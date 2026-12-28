// Ο δρόμος των ανταμοιβών (js/33-road.js): κάθε πόντος μία φορά, μετατροπή παλιού παίκτη, δύο παίκτες, κόλπα, δώρα.
//   node tools/sim/road.test.js        (THREE_DIR όπως στο play.test.js)
const boot = require("./boot.js");
let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + (typeof x === "string" ? x : JSON.stringify(x)) + "]"); };
const home = async (store, o) => { const G = boot(Object.assign({ patch: [], store: store || new Map() }, o)); await G.run(0.5); return G; };
const pts = (G) => G.ev("ROAD.pts()");
const quiet = "st='out';tm=1e9;santa.visible=false;pwT=musT=scareT=blackT=1e9;WATCH.on=false;WATCH.next=1e9;hurt=0;AW.length=0;SUM.q.length=0;if(dr.g)dr.t=1e9;";
const calm = (G, s) => G.run(s, () => { G.ev(quiet); });
const pole = async (G) => { G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.5); G.ev("if (INT.on) endIntro();" + quiet); await calm(G, 0.5); };
const open = (G, name, cont) => { G.click("#bMap"); const d = G.D.document.querySelectorAll(".lk").find((g) => g.dataset.n === name); d.dispatchEvent({ type: "click", clientX: 420, clientY: 200 }); G.D.flushMO(); G.click(cont ? "#dLvC" : "#dLv"); };
const done = (ids) => new Map([["sg_players", JSON.stringify({ active: "a", list: [{ id: "a", name: "A", best: 0, last: 0, games: 1, chap: 0, hist: [], keys: {}, lv: Object.fromEntries(ids.map((i) => [i, { best: 0, last: 0, games: 1, done: true }])) }] })]]);
// ένα σημείο της πίστας
const grab = async (G) => { G.ev("{ hurt = 0; LVL.foes.forEach((f) => ((f.cool = 9), (f.chase = 0))); const q = LVL.objs[LVL.i]; if (q) { const p = q.pts.find((z) => !z.got); PL.set(p.x, 0, p.z + 400); } else PL.set(LVL.d.exit.x, 0, LVL.d.exit.z + 400); }"); await G.run(0.3); };
const whole = async (G) => { for (let i = 0; i < 200 && G.ev("state") === "play"; i++) await grab(G); await G.run(0.3); };
(async () => {
  // ---- Καινούργιος παίκτης, Βόρειος Πόλος ----
  let S = new Map(), G = await home(S), a, b;
  ok("καινούργιος παίκτης: μηδέν", pts(G) === 0, pts(G));
  a = G.$("bRoad").textContent; ok("το κουμπί λέει πόσους πόντους έχει και πόσοι λείπουν", /^Road0\+100/.test(a.trim()), a);
  await pole(G);
  ok("μπήκε στο σπίτι: 50", pts(G) === 50, pts(G));
  G.ev("KEYS.has[0]=true"); await calm(G, 0.5); ok("πρώτο κλειδί: 100 ακόμη, πρώτο δώρο", pts(G) === 150 && G.ev("ROAD.on('torch')") === "amber", [pts(G), G.ev("ROAD.on('torch')")]);
  ok("και ο φακός άλλαξε χρώμα, με ίδια φωτεινότητα", G.ev("torch.color.r>torch.color.b*2") && Math.abs(G.ev("(()=>{const l=(c)=>.2126*c.r+.7152*c.g+.0722*c.b;return l(torch.color)/l(new THREE.Color(0xfff0d0))})()") - 1) < 0.01, G.ev("torch.color.toArray().map((v)=>v.toFixed(2)).join()"));
  await calm(G, 6); ok("σε ησυχία φαίνεται ένα μικρό σημάδι", G.$("rdT") && G.$("rdT").classList.contains("on"), !!G.$("rdT"));
  // ενθύμιο: μία φορά, ό,τι κι αν γίνει
  const gift = (i) => `lvl='down';climb=cPipe=false;jy=vy=0;PL.set(gifts[${i}].position.x,0,gifts[${i}].position.z);`;
  a = pts(G); G.ev(gift(0)); await calm(G, 0.5); ok("ενθύμιο: 100, όσα και στο ★", pts(G) === a + 100 && G.ev("score") === 100, [pts(G) - a, G.ev("score")]);
  await calm(G, 3); ok("δεν ξαναμετρά όσο περνά η ώρα", pts(G) === a + 100, pts(G) - a);
  // σε κυνηγητό: οι πόντοι μετρούν, το σημάδι περιμένει
  G.$("rdT").classList.remove("on"); G.ev("KEYS.has[0]=true;TK.s=1"); G.ev("ROOMS[0].open=true"); await G.run(1.2, () => G.ev(quiet + "st='chase';santa.position.set(60,0,60)"));
  a = pts(G); await G.run(6, () => G.ev(quiet + "st='chase';santa.position.set(60,0,60)")); ok("όσο κρατά το κυνηγητό: κανένα σημάδι, οι πόντοι γράφονται", a >= 350 && !G.$("rdT").classList.contains("on"), a);
  // ένα τυχαίο ξάφνιασμα, ή κατάρα που φέρνει τέρας (SUM.q), μηδενίζει σωστά την αναμονή: περιμένουμε ως 40 δευτ., και δεν πρέπει να βγει πάνω σε ξάφνιασμα
  { let t = 0, shock = false; while (t < 40 && !G.$("rdT").classList.contains("on")) { await calm(G, 0.25); t += 0.25; } shock = G.ev("!!SHOCK.on"); ok("μόλις ησυχάσει, το σημάδι βγαίνει, και όχι πάνω σε ξάφνιασμα", t >= 3.5 && t < 40 && !shock, [t, shock]); }
  // Home και συνέχεια, κλείσιμο και επανεκκίνηση
  a = pts(G); G.ev("SG_HOLD_GAME()"); await G.run(0.5); G.click("#bPlay"); await calm(G, 1); ok("Home και συνέχεια: τίποτα διπλό", pts(G) === a, [a, pts(G)]);
  await calm(G, 4.5); let K = await home(new Map(S)); K.click("#bPlay"); await K.run(1); K.ev("if (INT.on) endIntro()"); await calm(K, 2); ok("κλείσιμο και συνέχεια: τίποτα διπλό", pts(K) === a, [a, pts(K)]);
  // ήττα και ξανά το ίδιο ενθύμιο: μόνο το 20%
  G.ev("finish(false)"); await G.run(3); ok("οθόνη ήττας: δείχνει τον δρόμο", !!G.D.document.querySelector("#op .rdE"), G.$("op").textContent); G.click("#go"); await calm(G, 0.5); a = pts(G); G.ev(gift(0)); await calm(G, 0.5); ok("μετά την ήττα, το ίδιο ενθύμιο: 20", pts(G) - a === 20, pts(G) - a);
  // ρεύμα: μετρά, με ταβάνι
  a = pts(G); for (let i = 0; i < 12; i++) { G.ev("lvl='down';climb=cPipe=false;PL.set(0,0,-4);PW.off=true"); await calm(G, 0.5); G.ev("PL.set(-13.4,0,-18)"); await G.run(0.5, () => G.ev("st='out';tm=1e9;WATCH.on=false;AW.length=0;hurt=0;musT=pwT=1e9")); } ok("το ρεύμα δίνει πόντους ως ένα όριο (8 φορές)", pts(G) - a === 400, pts(G) - a);
  // τέλος νύχτας
  G.ev("TK.s=3;NT.got[0]=true"); await calm(G, 0.5); G.ev("got=5"); await calm(G, 0.5); G.ev("kills=4"); await calm(G, 0.5); a = pts(G); G.ev("finish(true)"); await G.run(0.3); b = pts(G) - a; await calm(G, 0.5); ok("τέλος νύχτας: 500, μία φορά", b === 500 && pts(G) - a === b, b);
  G.click("#go"); await calm(G, 0.6); ok("η επόμενη νύχτα δεν ξαναπληρώνει τίποτα", pts(G) - a === b, pts(G) - a);
  ok("τα πατημένα δώρα φαίνονται στο παιχνίδι: ίχνη και μαχαίρι", G.ev("ROAD.on('trail')") === "frost" && G.ev("knife.material.vertexColors===true"), [G.ev("ROAD.on('trail')"), G.ev("ROAD.on('knife')")]);
  ok("κανένα σφάλμα", !G.stats.errors.length, G.stats.errors[0] || "0");

  // ---- Λαπωνία: ολόκληρη, ξανά, και το κόλπο του ξαναρχίσματος ----
  S = done(["pole"]); G = await home(S); a = pts(G); open(G, "Lapland"); await G.run(1.5); await whole(G); const first = pts(G) - a;
  const starsN = G.ev("LVL.stars.length"), sum = G.ev("LVL.objs.reduce((k,q)=>k+50+25*q.pts.length,0)");
  ok("πρώτη φορά: ό,τι έχει η πίστα, 700 για το τέλος και οι προκλήσεις", first === sum + 700 + 250 * [1, 2, 4].filter((m) => G.ev("LV.rec('lapland').md") & m).length + 150 * G.ev("LVL.stars.filter((q)=>q.got).length"), [first, sum, starsN]);
  G = await home(S); ok("μετά από επανεκκίνηση, ίδιοι πόντοι", pts(G) === a + first, pts(G)); a = pts(G); open(G, "Lapland"); await G.run(1.5); let t0 = G.clock.now; await whole(G); const again = pts(G) - a;
  ok("δεύτερη φορά: το μισό", Math.abs(again / first - 0.5) < 0.02, [again, first]);
  G = await home(S); a = pts(G); open(G, "Lapland"); await G.run(1.5); await grab(G); await grab(G); const loop1 = pts(G) - a; K = await home(S); b = pts(K); open(K, "Lapland"); await K.run(1.5); await grab(K); await grab(K);
  ok("ξαναρχίζω για το ίδιο πρώτο πράγμα: λίγα κάθε φορά, και πολύ λιγότερα από το να συνεχίσω", loop1 > 0 && pts(K) - b === loop1 && (loop1 / 2) * sum / 25 < again * 2 && loop1 / 2 < again / (G.ev("LVL.objs.reduce((k,q)=>k+q.pts.length,1)")) , [loop1 + " για 2 σημεία", again + " για όλη"]);
  // στη μέση: κλείσιμο και συνέχεια
  await K.run(4.5); a = pts(K); G = await home(S); open(G, "Lapland", true); await G.run(1.5); ok("συνέχεια πίστας: τίποτα διπλό", pts(G) === a, [a, pts(G)]);
  // καινούργια πηγή ★ που δεν την ξέρει ο δρόμος
  a = pts(G); G.ev("LVL.foes.forEach((f)=>(f.cool=9));score+=75"); await G.run(0.5); b = pts(G) - a; await G.run(1); ok("άγνωστη πηγή ★ σε πίστα: πιάνεται από τη διαφορά, μία φορά", b === 75 && pts(G) - a === 75, b);
  G.ev("score+=5000"); await G.run(0.4); ok("αλλά όχι χωρίς όριο", pts(G) - a <= 575, pts(G) - a);

  // ---- Παλιός παίκτης ----
  S = new Map([["sg_prog", "37"], ["nk_best", "1450"]]); G = await home(S); a = pts(G); ok("παλιός παίκτης (37% και ρεκόρ 1450): δεν ξεκινά από το μηδέν", a >= 1450 && G.ev("ROAD.rank(ROAD.pts())") > 4, a);
  G = await home(S); ok("η μετατροπή γίνεται μία φορά", pts(G) === a, [a, pts(G)]);
  await pole(G); G.ev("KEYS.has[0]=true"); await calm(G, 0.5); ok("ό,τι είχε κάνει ήδη πληρώνεται ως επανάληψη", pts(G) - a <= 30, pts(G) - a);
  S = done(["pole", "lapland"]); { const d = JSON.parse(S.get("sg_players")); Object.assign(d.list[0], { won: ["giatros", "plasma"] }); Object.assign(d.list[0].lv.lapland, { best: 2600, stars: 2, md: 5 }); S.set("sg_players", JSON.stringify(d)); }
  G = await home(S); a = pts(G); open(G, "Lapland"); await G.run(1.5); await grab(G); b = pts(G) - a; ok("τελειωμένες πίστες, αστέρια, προκλήσεις και μορφές μετρούν, και η πίστα ξανά δίνει το 20%", a > 9000 && a < 15000 && b <= 20, [a, b]);

  // ---- Δύο παίκτες ----
  G = await home(S); G.ev("PLAYERS.add('Maria')"); K = await home(S); ok("δεύτερος παίκτης: δικός του δρόμος, από το μηδέν", pts(K) === 0 && K.ev("PLAYERS.cur().name") === "Maria", pts(K));
  await pole(K); b = pts(K); K.ev("PLAYERS.use('a')"); G = await home(S); ok("ο πρώτος κρατά τους δικούς του", pts(G) >= a && b === 50, [pts(G), b]);

  // ---- Κλειδί δοκιμών ----
  a = pts(G); const raw = S.get("sg_players"); G.ev("LV.setTest(true)"); ok("με το κλειδί όλα τα δώρα δοκιμάζονται", G.ev("ROAD.S.every(ROAD.has)&&ROAD.use(ROAD.S[36])&&ROAD.on('cloth')==='magma'"), ""); open(G, "Iceland"); await G.run(1.5); await grab(G); await grab(G);
  { const p = JSON.parse(S.get("sg_players")).list.find((q) => q.id === "a").road, q = JSON.parse(raw).list.find((z) => z.id === "a").road; ok("και τίποτα δεν γράφεται στον δρόμο του παίκτη", JSON.stringify(p) === JSON.stringify(q), p.pts); }
  G.ev("LV.setTest(false)"); await G.run(0.6); ok("κλείνει το κλειδί: ίδιοι πόντοι, και το δώρο που δεν κέρδισε φεύγει", pts(G) === a && G.ev("ROAD.on('cloth')") !== "magma", [a, pts(G)]);

  // ---- Κάθε δώρο δουλεύει και μένει ----
  S = done(["pole"]); G = await home(S); G.ev("ROAD.data().pts=99999;PLAYERS.save()"); const N = G.ev("ROAD.S.length"), look = "JSON.stringify([torch.color.toArray().map((v)=>+v.toFixed(3)),knife.material.uuid,knife.geometry.uuid,$('home').dataset.mood,$('home').dataset.frame,ROAD.on('cloth'),ROAD.on('podium'),ROAD.on('trail')])", seen = new Set(), dead = []; 
  for (let i = 0; i < N; i++) { const s = JSON.parse(G.ev(`JSON.stringify(ROAD.S[${i}])`)); G.ev("Object.keys(ROAD.data().on).forEach((k)=>(ROAD.data().on[k]=''));ROAD.dress()"); const z = G.ev(look); G.ev(`ROAD.use(ROAD.S[${i}])`); const v = G.ev(look); if (v === z || seen.has(v) || !G.ev(`ROADV.pic(ROAD.S[${i}])`).length) dead.push(s.key); seen.add(v); }
  ok("και τα " + N + " δώρα αλλάζουν κάτι, το καθένα διαφορετικό", N >= 25 && N <= 40 && !dead.length, dead);
  G.ev("['torch','trail','knife','frame','cloth','podium','mood'].forEach((k)=>ROAD.use(ROAD.S.find((s)=>s.slot===k)))"); G = await home(S); b = G.ev("['torch','trail','knife','frame','cloth','podium','mood'].map(ROAD.on).join()"); ok("μένουν μετά από επανεκκίνηση", b === "amber,frost,ice,thorn,plaid,blue,storm", b);
  G.ev("ROAD.use(ROAD.S[0],true)"); G = await home(S); ok("και όταν βγει ένα, μένει βγαλμένο", G.ev("ROAD.on('torch')") === "", G.ev("ROAD.on('torch')"));
  G = await home(new Map()); ok("δώρο που δεν κερδήθηκε δεν φοριέται", G.ev("ROAD.use(ROAD.S[5])") === false && G.ev("ROAD.on('torch')") === "", "");
  ok("οι μορφές μένουν κλειδωμένες: ο δρόμος δεν τις χαρίζει", (G.ev("ROAD.data().pts=99999"), G.ev("REW.MONS.concat('santa','shade').filter(REW.has).length")) === 0, "");
  // η οθόνη ανοίγει, δείχνει κάρτα, κλείνει, και δεν αφήνει τίποτα να τρέχει
  G.click("#bRoad"); await G.run(1); a = G.D.document.querySelectorAll(".rdS").length; G.ev("ROADV.card(ROAD.S[3])"); b = !!G.$("rdUse"); const txt = G.$("road").textContent; G.click("#rdBack"); await G.run(0.3); ok("η οθόνη: όλα τα βήματα, κάρτα, Back", a === N && b && !G.ev("ROADV.open") && G.$("rdL") === null && !G.stats.errors.length, G.stats.errors[0] || a);
  ok("χωρίς λέξεις, εκτός από τόπους και κουμπιά", !txt.replace(/North Pole|Lapland|Iceland|Greenland|Back|Use|Remove/g, "").match(/[A-Za-z]/), txt.replace(/[\d\s]+/g, " ").trim());

  // ---- Πόσα λεπτά θέλει το κάθε βήμα ----
  // Εκτίμηση για κάποιον που παίζει πρώτη φορά: [λεπτά, τι κάνει, πόντοι]. Οι πόντοι βγαίνουν από τις ίδιες τις αξίες.
  const T = [[1.5, 50], [1.2, 100], [0.8, 100], [0.4, 150], ...Array(9).fill(0).map((_, i) => [0.7, i % 2 ? 200 : 100]), [0.4, 500], [1.2, 100], [0.8, 100], [0.4, 150], [1.8, 100], [1, 100], [0.7, 200],
    ...Array(9).fill(0).map((_, i) => [0.6, i % 2 ? 200 : 100]), [0.4, 500], ...Array(8).fill(0).map((_, i) => [0.6, i < 5 ? 100 : 200]), [0.2, 100], [1, 100], [0.7, 100], [0.4, 100], [0.4, 100], ...Array(5).fill([0.8, 50]), [0.6, 100], [1, 100], [1, 100], ...Array(12).fill([1.05, 150]), [1.4, 200], [1.4, 200], [1.2, 700]];
  const lvN = async (n, id, min) => { const Q = await home(done(["pole", "lapland"])); open(Q, n); await Q.run(1.5); const p = Q.ev("LVL.objs.reduce((k,q)=>k+q.pts.length,1)"), s = Q.ev("LVL.objs.reduce((k,q)=>k+50+25*q.pts.length,0)"), st = Q.ev("LVL.stars.length"); for (let i = 0; i < p; i++) T.push([min / p, i === p - 1 ? 700 : s / (p - 1)]); for (let i = 0; i < st; i++) T.splice(T.length - 1 - i * 4, 0, [0, 150]); };
  await lvN("Lapland", "lapland", 7); await lvN("Iceland", "iceland", 9);
  let m = 0, p = 0; const when = [], at = JSON.parse(G.ev("JSON.stringify(ROAD.S.map((s)=>[s.at,s.key,s.big]))"));
  const add = (q) => { const p0 = p, m0 = m; m += q[0]; p += q[1]; while (when.length < at.length && at[when.length][0] <= p) when.push(m0 + (q[0] * (at[when.length][0] - p0)) / q[1]); };
  T.forEach(add); const once = p, m1 = m; for (let i = 0; i < 40 && when.length < at.length; i++) add(i % 2 ? [6.5, 1100] : [5, 1100]); // μετά: ξανά οι δύο πίστες
  const gap = when.map((v, i) => v - (when[i - 1] || 0));
  console.log(at.map((s, i) => String(s[0]).padStart(6) + "  " + (s[2] ? "★ " : "  ") + s[1].padEnd(16) + when[i].toFixed(1).padStart(6) + "′  (+" + gap[i].toFixed(1) + ")").join("\n"));
  ok("πρώτο δώρο μέσα σε 3 λεπτά, και ποτέ πάνω από 6 λεπτά ως το επόμενο", when[0] <= 3 && Math.max(...gap) <= 6 && when.length === at.length, "μία φορά όλες οι πίστες: " + Math.round(once) + " πόντοι σε " + m1.toFixed(0) + "′ · μεγαλύτερη αναμονή " + Math.max(...gap).toFixed(1) + "′");
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
