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
  ok("οι μορφές μένουν κλειδωμένες ώσπου να ανοίξουν τα κουτιά", (G.ev("ROAD.data().pts=99999"), G.ev("REW.MONS.concat('santa','shade').filter(REW.has).length")) === 0, "");
  // η οθόνη ανοίγει, δείχνει κάρτα, κλείνει, και δεν αφήνει τίποτα να τρέχει
  G.click("#bRoad"); await G.run(1); a = G.D.document.querySelectorAll(".rdS").length; G.ev("ROADV.card(ROAD.S[3])"); b = !!G.$("rdUse"); const txt = G.$("road").textContent; G.click("#rdBack"); await G.run(0.3); ok("η οθόνη: όλα τα βήματα και τα κουτιά, κάρτα, Back", a === N + G.ev("GIFTS.size()") && b && !G.ev("ROADV.open") && G.$("rdL") === null && !G.stats.errors.length, G.stats.errors[0] || a);
  ok("χωρίς λέξεις, εκτός από τόπους και κουμπιά", !txt.replace(/North Pole|Lapland|Iceland|Greenland|Back|Use|Remove/g, "").match(/[A-Za-z]/), txt.replace(/[\d\s]+/g, " ").trim());

  // ==== Δώρα-έκπληξη (js/33a-gifts.js) ====
  const pcs = (T) => T.reduce((k, t) => k + t.pc, 0), J = (Q, c) => JSON.parse(Q.ev("JSON.stringify(" + c + ")"));
  G = await home(new Map()); G.ev("ROAD.data().pts=18333;PLAYERS.save();ROADV.home()");
  a = G.$("bRoad").textContent; ok("με 18.333 πόντους: το επόμενο δώρο στους 19.500, λείπουν 1.167", G.ev("ROAD.next().at") === 19500 && /1 167/.test(a) && G.ev("GIFTS.owed()") === 3, a);
  ok("δεκατέσσερις μορφές και είκοσι τέσσερα μικρά, όσα και τα κουτιά: τρία μέσα στον δρόμο, και μετά κάθε 1.500", G.ev("GIFTS.size()") === 38 && G.ev("GIFTS.POOL.filter((g)=>g.big).length") === 14 && G.ev("GIFTS.AT.slice(0,3).join()") === "9250,13750,17650" && G.ev("GIFTS.BOX.slice(3).every((b,i)=>b.at===19500+1500*i)"), "");
  // Η ίδια η κλήρωση, 24.000 ανοίγματα από πολλές καταστάσεις: όσα γράφει ο πίνακας, τόσα βγαίνουν
  { const st_ = [[], ["pal.raven", "hat.eye"], ["form.giatros", "form.plasma", "look.plasma2", "aura.ash"], ["pal.raven", "hat.crown", "aura.ash", "trail.eye"], J(G, "GIFTS.POOL.filter((g)=>g.slot==='form').map((g)=>g.key)"), J(G, "GIFTS.POOL.filter((g)=>!g.big).map((g)=>g.key)")]; let worst = 0, off = 0, not = 0;
    for (const got of st_) { const n = 4000, r_ = J(G, `(()=>{const G=${JSON.stringify(got)},T=GIFTS.table(G),c={},i={};for(let k=0;k<${n};k++){const g=GIFTS.draw(G,Math.random);c[g.r]=(c[g.r]||0)+1;i[g.key]=(i[g.key]||0)+1}return {T,c,i}})()`);
      if (pcs(r_.T) !== 100 || r_.T.some((t) => t.pc !== Math.floor(t.pc) || (t.pc > 0) !== t.items.length > 0 && t.pc > 0)) off++;
      r_.T.forEach((t) => { const p = t.pc / 100, sd = Math.sqrt(Math.max(1e-9, p * (1 - p) / n)); worst = Math.max(worst, Math.abs((r_.c[t.r] || 0) / n - p) / sd); t.items.forEach((g) => { const q = p / t.items.length, s2 = Math.sqrt(Math.max(1e-9, q * (1 - q) / n)); worst = Math.max(worst, Math.abs((r_.i[g.key] || 0) / n - q) / s2); }); });
      if (Object.keys(r_.i).some((k) => got.includes(k))) not++; }
    ok("οι πιθανότητες που φαίνονται είναι οι πραγματικές, ανά σπανιότητα και ανά δώρο (24.000 κληρώσεις)", worst < 4.5 && !off, "μεγαλύτερη απόκλιση " + worst.toFixed(1) + "σ"); ok("ποτέ κάτι που έχει ήδη", !not, not); }
  // 1.000 ολόκληρες συλλογές (38.000 ανοίγματα): διπλά, σειρά, σιγουριά
  { const r_ = J(G, `(()=>{let dup=0,gap=0,dark=0,first=0,full=0;for(let q=0;q<1000;q++){const G=[];let n=0,f=0;for(let k=0;k<38;k++){const c=GIFTS.sure(G),T=GIFTS.table(G),g=GIFTS.draw(G,Math.random);if(G.includes(g.key))dup++;n++;if(g.big){if(n>5)gap++;if(!f)f=k+1;n=0}else if(c===1)gap++;if(g.slot==='look'&&k<10)dark++;if(g.slot==='form'&&k<10)dark--;G.push(g.key)}first+=f/1000;if(new Set(G).size===38&&!GIFTS.draw(G,Math.random)&&GIFTS.table(G).every((t)=>!t.pc))full++}return {dup,gap,dark,first,full}})()`);
    ok("μορφή τέρατος το αργότερο στο πέμπτο κουτί, χωρίς εξαίρεση", r_.gap === 0, r_); ok("κανένα διπλό, και μετά τα 38 δεν μένει τίποτα", r_.dup === 0 && r_.full === 1000, r_.full); ok("οι σκοτεινές πιο σπάνιες από τις κανονικές", r_.dark < 0, r_.dark); }
  // ---- Σπανιότητα (js/31f-rarity.js) ----
  { const T = J(G, "GIFTS.table([])"); ok("καινούργιος παίκτης: Common 60, Legendary 30, Mythic 10", T.map((t) => t.r + ":" + t.pc).join() === "1:60,2:30,3:10", T.map((t) => t.pc + "% σε " + t.items.length).join(", "));
    ok("οι κανονικές μορφές είναι Legendary, οι σκοτεινές Mythic, και κάθε δώρο έχει βαθμίδα", G.ev("GIFTS.POOL.every((g)=>(g.slot==='form'?g.r===2:g.slot==='look'?g.r===3:g.r>=1&&g.r<=3))&&ROAD.S.every((g)=>g.r>=1&&g.r<=3)&&Object.keys(RARITY.T).every((k)=>ROAD.S.concat(GIFTS.POOL).some((g)=>g.key===k))"), "");
    const n = (l) => [1, 2, 3].map((q) => G.ev(l + ".filter((g)=>g.r===" + q + ").length")); ok("όσο πιο σπάνια η βαθμίδα, τόσο λιγότερα τα δώρα της, στα κουτιά και στον δρόμο", [n("GIFTS.POOL"), n("ROAD.S")].every((q) => q[0] > q[1] && q[1] > q[2] && q[2] > 0), [n("GIFTS.POOL"), n("ROAD.S")]);
    const S4 = J(G, "GIFTS.table(['pal.raven','hat.crown','aura.ash','trail.eye'])"); ok("το σίγουρο κουτί: μόνο μορφές, 75 Legendary και 25 Mythic", S4.map((t) => t.pc).join() === "0,75,25" && S4.every((t) => t.items.every((g) => g.big)), S4.map((t) => t.pc));
    // 1.000 συλλογές: σε ΚΑΘΕ κουτί, κάθε πιο σπάνιο δώρο βγαίνει αυστηρά πιο δύσκολα, και οι βαθμίδες έρχονται με τη σειρά τους
    const q_ = J(G, `(()=>{let off=0,sum=0;const at=[0,0,0],ten=[0,0,0],n=[16,12,10];for(let q=0;q<1000;q++){const G=[];for(let k=0;k<38;k++){const T=GIFTS.table(G),on=T.filter((t)=>t.items.length);if(T.reduce((a,t)=>a+t.pc,0)!==100||on.some((t)=>t.pc<1))sum++;for(let i=1;i<on.length;i++)if(on[i].pc/on[i].items.length>=on[i-1].pc/on[i-1].items.length)off++;const g=GIFTS.draw(G,Math.random);G.push(g.key);at[g.r-1]+=(k+1)/1000/n[g.r-1];if(k<10)ten[g.r-1]+=1/1000}}return {off,sum,at,ten}})()`);
    ok("ένα πιο σπάνιο δώρο είναι πάντα πιο σπάνιο: σε όλα τα 38.000 κουτιά, σύνολο 100", !q_.off && !q_.sum, [q_.off, q_.sum]);
    ok("στα δέκα πρώτα κουτιά: πιο πολλά Common, μετά Legendary, μετά Mythic", q_.ten[0] > q_.ten[1] && q_.ten[1] > q_.ten[2] * 2 && q_.at[0] < q_.at[1] && q_.at[1] < q_.at[2], [q_.ten.map((v) => v.toFixed(1)), "μέσο κουτί " + q_.at.map((v) => v.toFixed(0))]); }
  // Αποθήκευση: ό,τι στιγμή κι αν κλείσει η σελίδα
  S = new Map(); G = await home(S); G.ev("ROAD.data().pts=13800;PLAYERS.save()"); G.click("#bRoad"); await G.run(0.3); G.ev("ROADV.tap(GIFTS.BOX[1])"); // το δεύτερο κουτί: ανοίγει πάντα το πρώτο κλειστό
  const shownT = G.$("rdOdds").textContent, bars = () => G.D.document.querySelectorAll("#rdOdds .od").map((e) => e.style.cssText.replace(/\s/g, "")); ok("η κάρτα: μπάρα όση η πραγματική πιθανότητα, χωρίς ποσοστό, και το σίγουρο", J(G, "GIFTS.chances()").every((t) => bars().some((q) => q.includes("-P:" + t.pc + "%"))) && !/%/.test(shownT) && /≤ 5/.test(shownT) && !!G.$("rdGo"), shownT);
  G.click("#rdGo"); const first_ = J(G, "ROAD.data().gf"); let same = first_.got.length === 1 && first_.now === 1;
  for (const t of [0, 0.5, 1.6, 3.0]) { const C = await home(new Map(S)); same = same && J(C, "ROAD.data().gf.got").join() === first_.got.join() && C.ev("GIFTS.owed()") === 2 && C.ev("GIFTS.has(ROAD.data().gf.got[0])") === false; C.click("#bRoad"); C.ev("ROADV.tap(GIFTS.BOX[0])"); C.click("#rdGo"); await C.run(t + 0.1); if (t === 3) await C.run(1); same = same && J(C, "ROAD.data().gf.got").join() === first_.got.join(); await G.run(t ? 0.5 : 0.1); }
  ok("γράφεται πριν από τη σκηνή· σε όποια στιγμή κι αν ξαναφορτώσει, το ίδιο δώρο", same, first_);
  await G.run(4); ok("μετά τη σκηνή είναι δικό του, και το δεύτερο κουτί περιμένει", G.ev("GIFTS.has('" + first_.got[0] + "')") && G.ev("GIFTS.owed()") === 1 && !("now" in J(G, "ROAD.data().gf")), "");
  G.click("#rdOk"); ok("δεν ανοίγει μόνο του: δείχνει πάλι τις πιθανότητες", G.ev("GIFTS.got().length") === 1 && !!G.$("rdGo"), ""); G.click("#rdGo"); G.click("#rdOpen"); ok("ένα πάτημα τελειώνει τη σκηνή", G.ev("GIFTS.opened()") === 2 && G.ev("GIFTS.owed()") === 0, "");
  G.click("#rdPut"); { const k = G.ev("GIFTS.got()[1]"), g = J(G, "GIFTS.of('" + k + "')"); ok("Use: φοριέται", G.ev(g.big ? "SG_FORM.now()" : "ROAD.on('" + g.slot + "')") === g.id, k); K = await home(S); ok("και μένει μετά από επανεκκίνηση", K.ev(g.big ? "SG_FORM.now()" : "ROAD.on('" + g.slot + "')") === g.id, k); }
  ok("δεν ανοίγει κουτί που δεν κερδήθηκε", K.ev("GIFTS.open()") === null, "");
  // δύο παίκτες
  a = J(K, "GIFTS.got()"); K.ev("const pid=PLAYERS.cur().id;PLAYERS.add('Eva')"); G = await home(S); G.ev("ROAD.data().pts=19600;PLAYERS.save()"); b = J(G, "GIFTS.got()"); const e1 = G.ev("GIFTS.open().key"); G.ev("GIFTS.seen()"); ok("δεύτερος παίκτης: δικά του κουτιά", !b.length && G.ev("GIFTS.size()") === 38, e1);
  G.ev("PLAYERS.use(JSON.parse(localStorage.getItem('sg_players')).list[0].id)"); G = await home(S); ok("ο πρώτος κρατά τα δικά του", J(G, "GIFTS.got()").join() === a.join(), a);
  // κλειδί δοκιμών
  { const raw = S.get("sg_players"), no = (k) => J(G, "GIFTS.POOL.filter((g)=>g.slot==='" + k + "'&&!GIFTS.has(g.key)).map((g)=>g.id)")[0], lk = no("look"), ht = no("hat"); G.ev("LV.setTest(true);ROAD.data().pts=40000"); ok("κλειδί δοκιμών: όλα φοριούνται, τα κουτιά ανοίγουν", G.ev("GIFTS.POOL.every((g)=>GIFTS.has(g.key))&&REW.has('plasma2')") && !!G.ev("GIFTS.open()"), ""); G.ev("GIFTS.seen();ROAD.use(GIFTS.of('hat." + ht + "'))"); G.ev("SG_FORM.set('" + lk + "')"); const g = (q) => JSON.stringify(JSON.parse(q).list.map((p) => p.road)); ok("και τίποτα δεν γράφεται", g(S.get("sg_players")) === g(raw), ""); G.ev("LV.setTest(false)"); ok("κλείνει το κλειδί: ό,τι δεν κέρδισε φεύγει", G.ev("ROAD.on('hat')") !== ht && G.ev("SG_FORM.now()") !== lk, G.ev("SG_FORM.now()")); }
  // παλιός παίκτης με μορφές από αποδράσεις, και όλα μαζεμένα
  S = done(["pole"]); { const d = JSON.parse(S.get("sg_players")); d.list[0].won = ["giatros", "plasma", "nutcracker", "santa"]; S.set("sg_players", JSON.stringify(d)); }
  G = await home(S); G.ev("ROAD.data().pts=99999;ROAD.data().seen=99999;PLAYERS.save()"); ok("όποιος είχε ήδη τρία τέρατα έχει 32 κουτιά (ούτε αυτά ούτε τα εργαλεία τους)", G.ev("GIFTS.size()") === 32 && G.ev("GIFTS.owed()") === 32, G.ev("GIFTS.size()"));
  { const L = []; let g; while (L.length < 40 && (g = G.ev("(GIFTS.open()||{}).key"))) L.push(g), G.ev("GIFTS.seen()"); ok("τα ανοίγει όλα: κανένα διπλό, κανένα που είχε", L.length === 32 && new Set(L).size === 32 && !L.some((k) => /(form\.(giatros|plasma|nutcracker)|knife\.(syringe|claw|cleaver))$/.test(k)), L.length); }
  G.ev("ROADV.home()"); ok("όλα μαζεμένα: το λέει καθαρά, και οι πόντοι συνεχίζουν", G.ev("GIFTS.all()&&!GIFTS.owed()&&ROAD.next()===null") && G.$("bRoad").textContent.replace(/\D/g, "") === String(G.ev("ROAD.pts()")) && !G.$("bRoad").innerHTML.includes("class=\"rm\"") && !!G.D.document.querySelector("#bRoad .ic"), G.$("bRoad").textContent);
  G.click("#bRoad"); await G.run(0.5); { const t = G.$("road").textContent; ok("ο δρόμος δείχνει 32 ανοιχτά, χωρίς λέξεις", G.D.document.querySelectorAll(".rdS.bx").length === 32 && !t.replace(/Greenland|North Pole|Lapland|Iceland|Back/g, "").match(/[A-Za-z]/), t.replace(/[\d\s]+/g, " ").trim()); } G.click("#rdBack");
  G.ev("ROADV.end(47000,99999)"); ok("οθόνη τέλους μετά το τέλος: χωρίς σφάλμα", !!G.D.document.querySelector("#op .rdE") && !G.stats.errors.length, G.stats.errors[0] || "0");
  // μέσα στο παιχνίδι: ένα κουτί κερδίζεται όπως κάθε δώρο
  G = await home(new Map()); await pole(G); G.ev("ROAD.data().pts=9200"); G.ev("KEYS.has[0]=true"); await calm(G, 0.5); ok("πόντοι μέσα στο παιχνίδι φέρνουν κουτί", G.ev("GIFTS.owed()") === 1, pts(G)); { let t = 0; while (t < 40 && !(G.$("rdT") && G.$("rdT").classList.contains("on"))) { await calm(G, 0.25); t += 0.25; } ok("και το ίδιο διακριτικό σημάδι, σε ησυχία", t >= 3.5 && t < 40, t); }

  // ---- Τα τρία πρώτα κουτιά, και όποιος είχε ανοίξει κουτιά πριν υπάρξουν (χωρίς gf.at) ----
  const ORDER = ["pal.raven", "hat.eye", "form.giatros", "aura.ash", ...J(G, "GIFTS.POOL.filter((g)=>g.slot!=='knife'||/bone|key/.test(g.id)).map((g)=>g.key)").filter((k) => !["pal.raven", "hat.eye", "form.giatros", "aura.ash"].includes(k))];
  const old = (n, p, now, won) => { const m = done(["pole"]), d = JSON.parse(m.get("sg_players")); d.list[0].road = { v: 1, pts: p, first: {}, run: {}, old: {}, on: { pal: "raven" }, seen: p, gf: Object.assign({ got: ORDER.filter((k) => !(won || []).includes(k.slice(5))).slice(0, n) }, now ? { now: 1 } : {}) }; if (won) d.list[0].won = won; m.set("sg_players", JSON.stringify(d)); return m; };
  // τι δείχνει ο δρόμος: ο = ανοιχτό με το δώρο του, w = περιμένει, . = δεν κερδήθηκε
  const row = async (Q) => { Q.click("#bRoad"); await Q.run(0.3); const t = Q.D.document.querySelectorAll(".rdS.bx").map((b) => (b.classList.contains("on") ? "o" : b.classList.contains("wait") ? "w" : ".")).join(""); Q.click("#rdBack"); return t; };
  for (const [n, p, want, owed] of [[0, 9300, "w" + ".".repeat(37), 1], [0, 18000, "www" + ".".repeat(35), 3], [1, 19700, "wwwo" + ".".repeat(34), 3], [4, 26000, "wwwoooow" + ".".repeat(29), 4], [24, 99999, "www" + "o".repeat(24) + "wwwww", 8], [26, 99999, "www" + "o".repeat(26) + "www", 6]]) {
    S = old(n, p); G = await home(S); const g0 = ORDER.slice(0, n).join(), t = await row(G), c0 = J(G, "GIFTS.certain()"), g1 = J(G, "GIFTS.got()").join(), keep = J(G, "GIFTS.got()").every((k, i) => G.ev(`GIFTS.whence('${k}').at`) === 19500 + 1500 * i);
    const L = []; let g; while (L.length < 30 && (g = G.ev("(GIFTS.open()||{}).key"))) L.push(g), G.ev("GIFTS.seen()");
    const K2 = await home(S), all = J(K2, "GIFTS.got()"), t2 = await row(K2);
    ok("παλιό παιχνίδι με " + n + " ανοιχτά κουτιά (" + p + " πόντοι): τα ίδια δώρα στις ίδιες θέσεις, και τα πρώτα περιμένουν", t === want && g1 === g0 && keep && L.length === owed && all.slice(0, n).join() === g0 && new Set(all).size === n + owed && !/w/.test(t2) && t2.replace(/\./g, "").length === n + owed && !G.stats.errors.length, [t, t2, c0]);
    // ο μετρητής του σίγουρου μετρά με τη σειρά που βγήκαν, όχι με τη θέση στον δρόμο
    const last = ORDER.slice(0, n).reverse().findIndex((k) => /form|look/.test(k)); if (n < 24) ok("   και ο μετρητής του σίγουρου είναι σωστός", c0 === Math.max(1, 5 - (last < 0 ? n : last)), c0);
  }
  S = old(4, 24500, true); G = await home(S); a = await row(G); ok("κληρωμένο που δεν πρόλαβε να φανεί: μένει κλειστό στη θέση του, με τα τρία πρώτα", a === "wwwooow" + ".".repeat(30) && G.ev("GIFTS.owed()") === 4 && !G.ev("GIFTS.has('aura.ash')"), a);
  G.click("#bRoad"); await G.run(0.3); G.ev("ROADV.tap(GIFTS.BOX[0])"); G.click("#rdGo"); K = await home(new Map(S)); ok("όποιο κι αν πατήσει, ανοίγει πρώτα αυτό, και στο ίδιο δώρο", J(G, "GIFTS.got()").join() === ORDER.slice(0, 4).join() && J(K, "GIFTS.got()").join() === ORDER.slice(0, 4).join() && K.ev("GIFTS.turn().at") === 24000, J(G, "ROAD.data().gf"));
  await G.run(4); G.click("#rdOk"); ok("μετά έρχεται η σειρά του πρώτου κουτιού", G.ev("GIFTS.turn().at") === 9250 && !!G.$("rdGo") && G.ev("GIFTS.owed()") === 3, ""); G.click("#rdGo"); await G.run(4); ok("και το δώρο του γράφεται σε εκείνο", J(G, "ROAD.data().gf.at").join() === "19500,21000,22500,24000,9250", J(G, "ROAD.data().gf.at"));
  // δύο παίκτες με άλλα κουτιά ο καθένας
  { const b_ = J(G, "ROAD.data().gf"); G.ev("PLAYERS.add('Ira')"); K = await home(S); K.ev("ROAD.data().pts=ROAD.data().seen=13800;PLAYERS.save()"); const k1 = K.ev("GIFTS.open().key"); K.ev("GIFTS.seen()"); a = await row(K); K.ev("PLAYERS.use('a')"); G = await home(S); ok("δύο παίκτες: ο καθένας τα δικά του κουτιά", a === "ow" + ".".repeat(36) && J(G, "ROAD.data().gf").at.join() === b_.at.join() && J(G, "GIFTS.got()").join() === b_.got.join(), [a, k1]); }
  S = old(4, 60000, false, ["plasma", "nutcracker", "santa"]); G = await home(S); a = await row(G); ok("με δύο μορφές του παλιού κανόνα: 33 κουτιά, κανένα δώρο δεν χάνεται", a === "wwwoooo" + "w".repeat(24) + ".." && G.ev("GIFTS.owed()") === 27, a);
  // ==== Όπλα (js/33a1-weapons.js, Appearance ➜ Weapon) ====
  { const ARM = ["cleaver", "syringe", "sceptre", "hook", "tongs", "claw"], NEW = ["shard", "clapper", "sickle", "lantern"];
  const tile = (Q, id) => Q.$("aArms").querySelectorAll(".pt").find((b) => (b.dataset.p || "") === id), on_ = (Q) => Q.$("aArms").querySelectorAll(".pt").filter((b) => b.classList.contains("on")).map((b) => b.dataset.p || "").join(), free = (Q) => Q.$("aArms").querySelectorAll(".pt").filter((b) => !b.classList.contains("lk")).map((b) => b.dataset.p || "").join();
  const save = (o, pl) => new Map([["sg_players", JSON.stringify({ active: "a", list: [Object.assign({ id: "a", name: "A", best: 0, last: 0, games: 1, chap: 0, hist: [], keys: {}, lv: {}, road: { v: 1, pts: 0, first: {}, run: {}, old: {}, on: {}, seen: o.pts, ...o } }, pl)] })]]);
  // Όποιος είχε ανοίξει και τα 36 κουτιά πριν έρθουν οι σκοτεινές του General και του Deathbringer: κρατά τα πάντα και βρίσκει δύο κουτιά ακόμη
  { const all = J(G, "GIFTS.POOL.map((g)=>g.key)").filter((k) => !/santa2|shade2/.test(k)), at = J(G, "GIFTS.AT.slice(0,36)");
    const Q = await home(save({ pts: 99999, gf: { got: all, at, tl: [] } })), n0 = [Q.ev("GIFTS.size()"), Q.ev("GIFTS.owed()"), Q.ev("GIFTS.all()")].join(), L = [Q.ev("GIFTS.open().key"), (Q.ev("GIFTS.seen()"), Q.ev("GIFTS.open().key")), (Q.ev("GIFTS.seen()"), Q.ev("String(GIFTS.open())"))];
    ok("όποιος τα είχε όλα: κρατά τα 36 και του έρχονται δύο κουτιά, οι δύο καινούργιες σκοτεινές", n0 === "38,2,false" && L.slice(0, 2).sort().join() === "look.santa2,look.shade2" && L[2] === "null" && J(Q, "GIFTS.got()").slice(0, 36).join() === all.join() && J(Q, "GIFTS.got().map((k)=>GIFTS.whence(k).at)").slice(-2).join() === "69000,70500", [n0, L]); }
  G = await home(new Map());
  ok("η οθόνη WEAPON έχει δεκαοκτώ όπλα, ανοιχτό μόνο το απλό, και αυτό διαλεγμένο", G.$("aArms").querySelectorAll(".pt").length === 18 && free(G) === "" && on_(G) === "", free(G));
  G.D.document.querySelectorAll("#aTabs [data-t]").find((q) => q.dataset.t === "w").onclick(); tile(G, "gold").onclick(); a = G.$("aHow").textContent.replace(/\s/g, ""); tile(G, "sickle").onclick(); b = G.$("aHow").textContent.trim(); ok("κλειδωμένο: δεν διαλέγεται, δείχνει τους πόντους του δρόμου ή το κουτί", a === "11600" && b === "" && G.$("aHow").style.display === "flex" && G.ev("ROAD.on('knife')") === "", [a, b]);
  // παλιός παίκτης: με p.won, με κανονική και με σκοτεινή από κουτί· γράφεται μία φορά
  S = save({ pts: 24000, on: { knife: "blood" }, gf: { got: ["form.giatros", "look.chasapis2", "knife.bone"], at: [9250, 13750, 17650] } }, { won: ["plasma"] }); G = await home(S);
  ok("παλιός παίκτης: κρατά τα εργαλεία των κακών που είχε, και μόνο αυτά", ARM.concat(NEW).filter((k) => G.ev(`GIFTS.has('knife.${k}')`)).join() === "syringe,hook,claw" && G.ev("GIFTS.size()") === 38 - 1 - 3, free(G));
  ok("τα παλιά του μαχαίρια και η επιλογή του μένουν", free(G) === ",ice,blood,obsidian,gold,lava,bone,syringe,hook,claw" && on_(G) === "blood" && G.ev("ROAD.on('knife')") === "blood", [free(G), on_(G)]);
  G.ev("ROAD.data().gf.got.push('form.thermastis');ROAD.data().gf.at.push(19500);ROAD.put();REW.paint()"); G = await home(S); ok("μορφή που κερδίζεται από εδώ και πέρα έρχεται χωρίς το εργαλείο της, και μετά από επανεκκίνηση", G.ev("REW.has('thermastis')&&!GIFTS.has('knife.tongs')&&GIFTS.size()") === 34, J(G, "ROAD.data().gf.tl"));
  { const L = []; G.ev("ROAD.data().pts=99999"); let g; while (L.length < 40 && (g = G.ev("(GIFTS.open()||{}).key"))) L.push(g), G.ev("GIFTS.seen()"); ok("τα κουτιά του δίνουν όλα τα υπόλοιπα, ποτέ εργαλείο που έχει", L.length === 30 && new Set(L).size === 30 && !L.some((k) => /syringe|hook|claw/.test(k)) && ARM.concat(NEW).every((k) => G.ev(`GIFTS.has('knife.${k}')`)), L.length); }
  S = save({ pts: 99999, gf: { got: ORDER.filter((k) => !/santa2|shade2/.test(k)), at: J(G, "GIFTS.AT.slice(0,26)") } }); G = await home(S); a = await row(G); ok("όποιος είχε και τα 26: όλα τα εργαλεία, και έξι κουτιά με τα καινούργια", a === "o".repeat(26) + "wwwwww" && ARM.every((k) => G.ev(`GIFTS.has('knife.${k}')`)) && NEW.every((k) => !G.ev(`GIFTS.has('knife.${k}')`)), a);
  S = save({ pts: 9300, gf: { got: ["form.giatros"], at: [9250], now: 1 } }); G = await home(S); a = G.ev("GIFTS.has('knife.syringe')"); G.ev("GIFTS.open();GIFTS.seen()"); ok("μορφή κληρωμένη πριν από την αλλαγή που δεν φάνηκε: το εργαλείο έρχεται μαζί της, όχι νωρίτερα", a === false && G.ev("GIFTS.has('knife.syringe')") === true, a);
  // μία επιλογή, κοινή με την κάρτα του δρόμου· στο χέρι κάθε μορφής
  S = save({ pts: 20000, gf: { got: ["knife.sickle", "knife.sceptre", "form.giatros", "look.nutcracker2"], at: [9250, 13750, 17650, 19500], tl: [] } }); G = await home(S);
  tile(G, "sickle").onclick(); a = G.ev("knife.geometry===ARMS.build('sickle')"); G.click("#bRoad"); G.ev("ROADV.card(GIFTS.of('knife.sickle'))"); b = G.$("rdUse").textContent; G.ev("ROADV.card(GIFTS.of('knife.sceptre'))"); G.click("#rdUse"); G.click("#rdBack"); ok("η επιλογή είναι κοινή: WEAPON ➜ κάρτα ➜ WEAPON", a && /Remove/.test(b) && on_(G) === "sceptre" && G.ev("knife.geometry===ARMS.build('sceptre')"), [b, on_(G)]);
  for (const f of ["giatros", "nutcracker2", "elf", "survivor"]) { G.ev("SG_PICK('" + f + "')"); a = [G.ev("SG_FORM.now()"), on_(G), G.ev("knife.geometry===ARMS.build('sceptre')")].join(); if (a !== f + ",sceptre,true") break; } ok("αλλάζοντας μορφή το όπλο μένει", a === "survivor,sceptre,true", a);
  K = await home(S); ok("και μετά από επανεκκίνηση", on_(K) === "sceptre" && K.ev("knife.geometry===ARMS.build('sceptre')"), on_(K)); tile(K, "").onclick(); ok("το απλό μαχαίρι διαλέγεται πάλι", on_(K) === "" && K.ev("ROAD.on('knife')") === "" && K.ev("knife.geometry === ARMS.bare()"), K.ev("knife.geometry.type"));
  tile(K, "sickle").onclick(); K.ev("PLAYERS.add('Zoe')"); G = await home(S); a = [free(G), on_(G)].join("|"); G.ev("PLAYERS.use('a')"); K = await home(S); ok("δύο παίκτες: δικά του όπλα και δική του επιλογή ο καθένας", a === "|" && on_(K) === "sickle", [a, on_(K)]);
  ok("κάθε όπλο: δική του εικόνα και σχήμα μέσα στα όρια του χεριού", J(K, "(()=>{const L=ARMS.list(),P=new Set(L.map(ROADV.pic)),bad=L.filter((g)=>g.gift).filter((g)=>{const q=GIFTS.knife(g.id);q.computeBoundingBox();const b=q.boundingBox;return !(b.max.z<=.41&&b.min.z>=-.26&&b.max.y<.25&&b.min.y>-.1&&Math.max(b.max.x,-b.min.x)<.13)||!isFinite(b.max.z)}).map((g)=>g.id);return [P.size,L.length,bad.length]})()").join() === "17,17,0", J(K, "ARMS.list().length"));
  ok("κανένα σφάλμα στα όπλα", !G.stats.errors.length && !K.stats.errors.length, G.stats.errors[0] || K.stats.errors[0] || "0"); }

  // αρχική οθόνη, κάρτα πιθανοτήτων και οθόνη τέλους στα πρώτα κουτιά
  G = await home(new Map()); G.ev("ROAD.data().pts=9100;PLAYERS.save();ROADV.home()"); a = G.$("bRoad").textContent; ok("με 9.100 πόντους: το επόμενο είναι κουτί, λείπουν 150", G.ev("ROAD.next().slot") === "box" && /\+150/.test(a), a);
  G.ev("ROADV.end(8900,9300)"); ok("οθόνη τέλους: δείχνει το κουτί που κερδήθηκε", G.ev("(ROAD.data().pts=9300,GIFTS.owed())") === 1 && G.D.document.querySelectorAll("#op .rdE .w .rdP").length === 2, G.D.document.querySelectorAll("#op .rdE .w .rdP").length);
  G.click("#bRoad"); await G.run(0.3); G.ev("ROADV.tap(GIFTS.BOX[0])"); a = G.$("rdOdds").textContent; ok("η κάρτα πιθανοτήτων δουλεύει και εκεί", !!G.$("rdGo") && J(G, "GIFTS.chances()").every((t) => G.D.document.querySelectorAll("#rdOdds .od").some((e) => e.style.cssText.replace(/\s/g, "").includes("-P:" + t.pc + "%"))) && !/%/.test(a) && !G.stats.errors.length, a); G.click("#rdBack");

  // ---- Appearance ➜ PET ----
  S = new Map(); G = await home(S); const pt = (Q) => Q.$("aPets").querySelectorAll(".pt"), tile = (Q, id) => pt(Q).find((q) => q.dataset.p === id), on_ = (Q) => pt(Q).filter((q) => q.classList.contains("on")).map((q) => q.dataset.p).join();
  ok("PET: ένα πλακίδιο για κάθε κατοικίδιο του πίνακα, και ένα «κανένα»", pt(G).length === 1 + G.ev("GIFTS.POOL.filter((g)=>g.slot==='pal').length") && tile(G, "raven").innerHTML.length > 50 && on_(G) === "", pt(G).length);
  G.click("#bApp"); G.D.document.querySelectorAll("#aTabs [data-t]").find((q) => q.dataset.t === "p").onclick(); tile(G, "raven").onclick();
  ok("κλειδωμένο: δεν φοριέται, δείχνει πώς κερδίζεται μόνο με εικονίδια", G.ev("ROAD.on('pal')") === "" && tile(G, "raven").classList.contains("lk") && G.$("aHow").style.display === "flex" && !G.$("aHow").textContent.trim(), "");
  G.ev("ROAD.data().pts=30000;ROAD.data().gf={got:['pal.raven','pal.spider']};PLAYERS.save();REW.paint()"); tile(G, "raven").onclick();
  ok("κερδισμένο: ένα πάτημα και φοριέται", G.ev("ROAD.on('pal')") === "raven" && on_(G) === "raven" && G.$("aHow").style.display === "none" && tile(G, "skull").classList.contains("lk") && !tile(G, "spider").classList.contains("lk"), on_(G));
  G.click("#aBack"); G.click("#bRoad"); await G.run(0.3); G.ev("ROADV.tap(GIFTS.BOX[4])"); G.click("#rdUse"); ok("Use στον δρόμο: το ίδιο φαίνεται και στο PET", G.ev("ROAD.on('pal')") === "spider" && on_(G) === "spider", on_(G));
  G.click("#rdUse"); ok("Remove στον δρόμο: το PET δείχνει «κανένα»", G.ev("ROAD.on('pal')") === "" && on_(G) === "", on_(G)); G.click("#rdBack");
  tile(G, "spider").onclick(); G = await home(S); a = G.ev("ROAD.on('pal')"); G.click("#bRoad"); await G.run(0.3); G.ev("ROADV.tap(GIFTS.BOX[4])"); ok("η επιλογή του PET μένει, και η κάρτα του δρόμου λέει Remove", a === "spider" && on_(G) === "spider" && G.$("rdUse").textContent === "Remove", a); G.click("#rdBack");
  tile(G, "").onclick(); ok("το «κανένα» το βγάζει", G.ev("ROAD.on('pal')") === "" && on_(G) === "", on_(G)); tile(G, "raven").onclick();
  G.ev("PLAYERS.add('Zoe')"); K = await home(S); ok("άλλος παίκτης: δικά του κατοικίδια", K.ev("ROAD.on('pal')") === "" && pt(K).filter((q) => q.classList.contains("lk")).length === 3, on_(K)); K.ev("PLAYERS.use(JSON.parse(localStorage.getItem('sg_players')).list[0].id)"); K = await home(S); ok("και ο πρώτος βρίσκει το δικό του", on_(K) === "raven" && !K.stats.errors.length, K.stats.errors[0] || on_(K));

  // ---- Τι δεν δίνει πόντους (μετρήσεις 28/12) ----
  { const S2 = done(["pole", "lapland", "iceland"]); let Q = await home(S2), p0; open(Q, "Lapland"); await Q.run(1.5); await whole(Q); await Q.run(0.5); p0 = pts(Q); Q = await home(S2); ok("μετά τη νίκη: η ίδια νίκη δεν ξαναπληρώνεται με επανεκκίνηση", pts(Q) === p0 && !Q.ev("!!LVL.saved('lapland')"), pts(Q) - p0);
    open(Q, "Lapland"); await Q.run(1.5); for (let i = 0; i < 8; i++) await grab(Q); Q.ev("LVL.foes.forEach((f)=>(f.cool=99))"); p0 = pts(Q); for (let i = 0; i < 5; i++) { Q.ev("hurt=0;SG_HOLD_GAME()"); await Q.run(0.3); Q.click("#bPlay"); await Q.run(0.4); } ok("πέντε φορές Home και Continue: τίποτα", pts(Q) === p0, pts(Q) - p0);
    for (let i = 0; i < 2; i++) { Q.ev("PLAYERS.add('q" + i + "')"); Q = await home(S2); Q.ev("PLAYERS.use('a')"); Q = await home(S2); } ok("αλλαγή παίκτη και πίσω, δύο φορές: τίποτα", pts(Q) === p0, pts(Q) - p0); }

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
