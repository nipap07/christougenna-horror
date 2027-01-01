// Όλη η ιστορία του Βόρειου Πόλου, από το πρώτο PLAY ως το τρίτο καλώδιο, παιγμένη μόνο με ό,τι δείχνει ο οδηγός.
//
//   node tools/sim/story.test.js        (THREE_DIR όπως στο play.test.js)
//
// Ένας παίκτης-ρομπότ πηγαίνει κάθε φορά στο σημείο που δείχνει η φωτεινή στήλη (GUIDE), πατά E ή Grab, και περιμένει.
// Αν κάποιο βήμα δεν βγάζει πουθενά, ή αν ο οδηγός δεν δείχνει τίποτα, το ρομπότ μένει στάσιμο και ο έλεγχος αποτυγχάνει.
// Οι εχθροί δεν το πιάνουν: εδώ ελέγχεται ο δρόμος, όχι η δυσκολία.
const boot = require("./boot.js");
const patch = [["js/13b-guide.js", "  function target() {\n", "  GUIDE.where = () => target();\n  function target() {\n"]];

const BOT = `(() => {
  const E = () => tryClimb(),
    HELP = () => cv.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse" })),
    go = (x, z, up) => { climb = cWall = cPipe = falling = false; jy = vy = 0; lvl = up ? "up" : "down"; PL.set(x, up ? IY : 0, z); },
    face = (x, z) => { camYaw = player.rotation.y = Math.atan2(x - PL.x, z - PL.z); };
  hurt = 0; bat = 1;
  if (state === "over") { $("go").onclick(); return "οθόνη τέλους"; }
  if (state !== "play") return "κατάσταση " + state;
  if (TLK.on || INT.dlgOn) { E(); return "διάλογος"; }
  if (!INT.on && !PRI.on && TK.s !== 12) { st = "out"; tm = 1e9; AL = null; santa.visible = false; } // κανείς δεν τον κυνηγά
  AW.forEach(HALL.free); AW.length = 0; WATCH.on = false; WATCH.next = 1e9; if (dr.g) dr.t = 1e9;
  const w = GUIDE.where();
  if (INT.on) {
    if (!w) return "εισαγωγή, περιμένει";
    if (INT.p >= 3) PL.set(0, PL.y, HOUSE.a > 0.7 ? 125.3 : 123.4); // μπροστά στην πόρτα· μόλις ανοίξει, μέσα
    else PL.set(w.x, 0, w.z);
    return "αυλή " + w.ic;
  }
  if (PRI.kp) { const c = PRI.code.split("").map(Number); c.forEach((d, i) => (KPD[i] = d)); $("kpO").onclick(); return "κωδικός"; }
  if (PRI.on) {
    PRI.gp = 5;
    if (TK.s === 22) { if (!w) return "τέλος"; PL.set(w.x, 0, w.z + (w.ic === "✂️" ? 1 : 0)); E(); if ($("p8w") && $("p8w").style.display === "flex") p8Pick(P8.cur.ok); return "φυλακή, τελευταία νύχτα " + w.ic; }
    if (PRI.vph === 7 && PRI.free) { PL.set(-3.5, 0, -201); PRI.alT = Math.max(PRI.alT, 6); return "κρύβεται στο κελί"; }
    if (PRI.vph && !PRI.fac) { if (PRI.free) PL.set(-3.5, 0, -201); return "επιθεώρηση"; }
    if (!w) return "φυλακή, χωρίς στόχο";
    if (w.ic === "🔑") { const g = PRI.g[0].g; PL.set(g.position.x - Math.sin(g.rotation.y) * 1.2, 0, g.position.z - Math.cos(g.rotation.y) * 1.2); PRI.vt = 30; } // πίσω από την πλάτη του φρουρού
    else if (w.ic === "🚪" || w.ic === "🏃") PL.set(w.x, 0, w.z);
    else PL.set(w.x + (w.x > 0 ? -1.2 : w.x < 0 ? 1.2 : 0), 0, w.z - (w.ic === "🕹️" ? 1.4 : 0));
    if (w.ic === "🔢") { PL.set(w.x, 0, w.z); return "αριθμός του κωδικού"; }
    E(); HELP(); return "φυλακή " + w.ic;
  }
  if (TK.s === 12) { go(0, 12, true); if (st === "out") tm = Math.min(tm, 1); return "κρύβεται στον πάνω όροφο"; }
  if (TK.s === 20) return "ενέδρα";
  if (!w) return "σπίτι, χωρίς στόχο";
  if (w.ic === "🧍") { const q = elves.find((e, i) => !e.dead && !e.rescued && !e.carried && Math.hypot(e.g.position.x - w.x, e.g.position.z - w.z) < 0.1); go(w.x + 1.4, w.z + 0.4, w.lvl === "up"); face(w.x, w.z); HELP(); return "εργάτης"; }
  if (CARRY) { go(w.x, w.z + 1.2, false); return "οδηγεί τους εργάτες στην έξοδο"; }
  if (w.ic === "✂️") { go(w.x, w.z + (w.lvl === "up" ? 1 : 0), w.lvl === "up"); if (PL.z < ZN + 1 && PL.z > ZN - 1) PL.set(-18.6, 0, -51); E(); if ($("p8w") && $("p8w").style.display === "flex") p8Pick(P8.cur.ok); return "πίνακας ρεύματος"; }
  if (TK.s === 22 && w.ic === "🚪") { go(w.x, w.z + 1, false); E(); return "πόρτα εξόδου"; }
  if (w.ic === "🏁") { go(0, 11, true); return "πάνω, τέλος νύχτας"; }
  if (w.ic === "🪜") { go(0, 11, true); return "ανεβαίνει"; }
  if (w.ic === "🚪" && w.lvl === "up") { go(w.x, w.z < DZ ? w.z + 0.9 : w.z - 0.9, true); face(w.x, w.z); E(); return "πόρτα δωματίου"; }
  go(w.x, w.z, w.lvl === "up"); if (!/📜|gift|✉/.test(w.ic)) E(); return "σπίτι " + w.ic; // ό,τι μαζεύεται δεν θέλει κουμπί
})()`;

(async () => {
  const G = boot({ patch });
  await G.run(0.5);
  G.click("#bMap"); G.click("#pole"); G.click(G.$("dCont") ? "#dCont" : "#dNew");
  await G.run(0.5);
  const seen = [], t0 = G.clock.now;
  let last = "", since = t0, stuck = "", what = "";
  const where = () => G.ev("(INT.on ? 'εισαγωγή ' + INT.p : PRI.on && TK.s !== 22 ? 'φυλακή ' + [PRI.hold, PRI.free, PRI.key, PRI.lever, PRI.mbGot, PRI.nfree].map(Number) : 'βήμα ' + TK.s) + ' νύχτα ' + dif + ' | κ' + kills + ' ε' + got + ' γρ' + LT.got + ' κλ' + KEYS.has.map(Number).join('') + ' καλ' + CAB.cut");
  for (let i = 0; i < 6000 && !G.ev("P8.end"); i++) {
    try { what = G.ev(BOT); } catch (e) { stuck = "σφάλμα: " + e.message; break; }
    await G.run(0.3);
    const w = where();
    if (w !== last) { seen.push(((G.clock.now - t0) / 1000).toFixed(0).padStart(5) + "″  " + w + "  (" + what + ")"); last = w; since = G.clock.now; }
    if (G.clock.now - since > 150000) { stuck = "στάσιμο 150″ στο «" + w + "», κάνει: " + what; break; }
  }
  let bad = 0;
  const ok = (n, c, x) => { if (!c) bad++; console.log((c ? "PASS " : "FAIL ") + n + "  [" + x + "]"); };
  if (process.env.LOG || stuck) console.log(seen.join("\n"));
  if (stuck) console.log(G.ev("JSON.stringify({ PL: [PL.x, PL.y, PL.z], lvl, climb, st, w: GUIDE.where(), εργάτες: elves.map((e) => [e.g.position.x, e.g.position.y, e.g.position.z].map((v) => +v.toFixed(1)).join() + ' ' + ['carried', 'dead', 'rescued', 'dave3'].filter((k) => e[k]).join('+')) })"));
  await G.run(6);
  ok("Βόρειος Πόλος: ως το τρίτο καλώδιο, μόνο με τον οδηγό", !stuck && G.ev("P8.end") && G.ev("LV.rec('pole').done") === true, stuck || ((G.clock.now - t0) / 60000).toFixed(1) + "′, " + seen.length + " βήματα");

  // οι πίστες: από στόχο σε στόχο ως την έξοδο
  for (const [name, id, next] of [["Lapland", "lapland", "iceland"], ["Iceland", "iceland", "greenland"], ["Greenland", "greenland", "alaska"], ["Alaska", "alaska", "siberia"], ["Siberia", "siberia", null]]) {
    const L = boot({ patch, store: G.store }), steps = [];
    await L.run(0.5);
    if (need) L.ev(`(PLAYERS.cur().lv = PLAYERS.cur().lv || {})["${need}"] = { done: true, best: 1 }`); // η προηγούμενη έχει δικούς της ελέγχους
    ok(name + ": είναι ανοιχτή στον χάρτη", L.ev(`LV.state("${id}")`) === "open", L.ev(`LV.state("${id}")`));
    L.click("#bMap");
    const d = L.D.document.querySelectorAll(".lk").find((g) => g.dataset.n === name);
    d.dispatchEvent({ type: "click", clientX: 420, clientY: 200 }); L.D.flushMO(); L.click("#dLv");
    let i = 0, prev = "";
    for (; i < 400; i++) {
      await L.run(0.25);
      if (L.ev("state") === "over") break;
      const s = L.ev("(() => { if (typeof LVL === 'undefined' || !LVL.on || state !== 'play') return 'φορτώνει'; hurt = 0; const w = GUIDE.where(); if (!w) return 'χωρίς στόχο'; LVL.go ? LVL.go(w.x, w.z - 400) : PL.set(w.x, 0, w.z); return LVL.i + ' ' + w.ic; })()");
      if (s !== prev) steps.push((prev = s));
    }
    await L.run(4);
    ok(name + ": από στόχο σε στόχο ως την έξοδο", L.ev(`LV.rec("${id}").done`) === true && (!next || L.ev(`LV.state("${next}")`) === "open"), steps.join(" → "));
    L.stats.errors.forEach((e) => G.stats.errors.push(e));
    for (const [k, v] of L.store) G.store.set(k, v);
  }
  ok("κανένα σφάλμα στον κώδικα", !G.stats.errors.length, G.stats.errors.slice(0, 2).join(" | ") || "0");
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
