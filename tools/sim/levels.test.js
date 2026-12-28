// Λαπωνία και Ισλανδία, από την αρχή ως την έξοδο, με ρομπότ σε εικονικό ρολόι (levels-bot.js).
//   node tools/sim/levels.test.js [lapland|iceland]        (THREE_DIR όπως στο play.test.js)
"use strict";
const { open, play } = require("./levels-bot.js");
let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const ORDER = {
  lapland: ["steps", "figure", "gone", "posts", "hunt", "inside", "shock", "note", "halldark", "gear2", "burst", "collapse", "stoveout", "knock", "run", "chase", "tree2", "tree3"],
  iceland: ["cageout", "shadow", "ring", "wakes", "dark", "clang", "valve", "valve2", "valve3", "keydark", "blast", "fuse1", "shock", "dim", "run", "chase", "icefall", "last"],
};
const ROUTE = { lapland: { "σύντομος": [], "μακρύς": [[29, -15.5], [29, 6], [28.5, 12]] }, iceland: { "σύντομος": [[-3.4, 2], [6, 5]], "μακρύς": [[-3.4, 2], [13, 1], [21, 3], [21, 5.5], [15, 10]] } };
const chaseAt = { lapland: [16, -15.5], iceland: [3, -12] };
const log = (G) => JSON.parse(G.ev("JSON.stringify(FEAR.log)"));
// Εικόνα της πίστας στον στόχο i, όπως τη γράφει το παιχνίδι (old: χωρίς τα καινούργια πεδία, πριν από αυτή την αλλαγή)
const save = (G, id, i, old) => {
  const O = JSON.parse(G.ev("JSON.stringify(LVL.objs.map((q)=>[q.o.gives||0,q.pts[0].x,q.pts[0].z]))")), k = O.slice(0, i).map((q) => q[0]).filter(Boolean), p = i ? O[i - 1].slice(1) : [G.ev("LVL.d.spawn.x"), G.ev("LVL.d.spawn.z")];
  const s = { n: O.length, i, got: "", keys: old ? k.filter((q) => q !== "lane-gate") : k, open: k.filter((q) => q !== "lane-gate"), st: "000", he: "00", hurt: 0, score: 100, t: 1000, x: p[0], z: p[1], yaw: 3.14, pc: 50 };
  if (!old) (s.v = 2), (s.fl = 0);
  return new Map([["sg_lv", JSON.stringify({ [id]: s })]]);
};
(async () => {
  const ready = (await open("lapland")).ev("FEAR.has('iceland')") ? ["lapland", "iceland"] : ["lapland"]; // η Ισλανδία μόλις ανοίξει στο SET
  for (const id of ready.filter((q) => !process.argv[2] || q === process.argv[2])) {
    // 1. ολόκληρη η πίστα
    if (process.argv[3] !== "chase") {
    let G = await open(id), walls = 0, inBlock = 0;
    const chk = `(() => { let n = 0; LVL.foes.forEach((f) => { if (f.g.visible && !LVL.walk(f.g.position.x, f.g.position.z - 400, 0.12)) n++; }); return n; })()`;
    G.ev("SCORE.force=true;SCORE.log=[];var MODES={},BANGS=0;const b0=SCORE.bang;SCORE.bang=()=>{BANGS++;return b0()}");
    let r = await play(G, { quiet: true }, 420, (t, s) => { G.ev("MODES[SCORE.mode]=(MODES[SCORE.mode]||0)+1/60"); if (!G.ev("LVL.walk(PL.x, PL.z - 400, 0.25)")) inBlock++; walls += G.ev(chk); }), L = log(G);
    ok(id + ": παίζεται ως το τέλος", r.won, r.t.toFixed(0) + " s, ζωή που χάθηκε " + r.hurt.toFixed(2) + ", χτυπήματα " + L.filter((e) => e[1] === "hit").length);
    const at = (k) => L.filter((e) => e[1] === k).map((e) => e[0]), T = ORDER[id].map((k) => (at(k)[0] === undefined ? -1 : at(k)[0]));
    ok(id + ": κάθε σκηνή μία φορά και με τη σειρά", ORDER[id].every((k) => at(k).length === 1) && T.every((t, i) => !i || t >= T[i - 1]), ORDER[id].map((k, i) => k + " " + T[i] + (at(k).length > 1 ? " x" + at(k).length : "")).join(", "));
    const E = L.filter((e) => !/^obj/.test(e[1])).map((e) => e[0]).concat(r.t).sort((a, b) => a - b), gap = E.reduce((m, t, i) => Math.max(m, t - (i ? E[i - 1] : 0)), 0);
    ok(id + ": πρώτο σημάδι κάτω από 8 s, κενό κάτω από 32 s", E[0] < 8 && gap < 32, E[0].toFixed(1) + " s, " + gap.toFixed(1) + " s");
    ok(id + ": κανείς μέσα σε τοίχο ή εμπόδιο", !walls && !inBlock, walls + " / " + inBlock);
    // όχι βουβή: μουσική με σιωπές, μουσική στο κυνηγητό, η απειλή ακούγεται από κάπου, και ένα μόνο δυνατό χτύπημα
    const M = JSON.parse(G.ev("JSON.stringify([SCORE.log,MODES,BANGS,FEAR.heard])")), t0 = M[0].map((e) => e[0]), pause = t0.reduce((m, t, i) => Math.max(m, i ? t - t0[i - 1] : 0), 0);
    ok(id + ": μουσική με σιωπές, κυνηγητό, φωνές, ένα χτύπημα", M[0].length > 60 && pause > 8 && M[1].chase > 12 && M[1].calm > 15 && M[2] === 1 && M[3] > 15, M[0].length + " νότες, μεγαλύτερη σιωπή " + pause.toFixed(0) + " s, " + Object.entries(M[1]).map((e) => e[0] + " " + e[1].toFixed(0) + " s").join(", ") + ", ήχοι κινδύνου " + M[3] + ", χτυπήματα " + M[2]);
    G.ev("reset()"); await G.run(0.3);
    const kids = G.ev("scene.children.length"), srcs = G.ev("LIGHTS.src.length"); // δεύτερη φορά μέσα και έξω: τίποτα δεν μαζεύεται
    G.ev("LVL.start('" + id + "')"); await G.run(3); G.ev("reset()"); await G.run(0.3);
    ok(id + ": φεύγοντας δεν μένει τίποτα", !G.ev("LVL.on || FEAR.on || LVL.block.length || LVL.foes.some((f) => f.g.visible) || LVL.grp.visible") && G.ev("scene.children.length") === kids && G.ev("LIGHTS.src.length") === srcs && G.ev("document.querySelectorAll('.fearSide').length") === 2 && !G.stats.errors.length, G.stats.errors[0] || G.ev("scene.children.length") + " / " + kids);
    // 2. συνέχεια από κάθε στόχο, και με παλιά αποθήκευση
    const n = G.ev("LVL.objs.length"), res = [];
    for (const old of [false, true]) for (let i = old ? n : 1; i <= n; i++) {
      const g = await open(id, save(G, id, i, old)), i0 = g.ev("LVL.i"), a = await play(g, { quiet: true }, i === n ? 90 : 9);
      if (i0 !== i || g.stats.errors.length || a.state !== (i === n ? "over" : "play") || (i === n && !a.won)) res.push((old ? "παλιά " : "") + i + ":" + i0 + " " + a.state + " " + (g.stats.errors[0] || ""));
    }
    ok(id + ": συνέχεια από κάθε στόχο, και από παλιά αποθήκευση στην έξοδο", !res.length, res.join(" | ") || n + 1 + " ξεκινήματα");
    }
    // 3. το τελικό κυνηγητό
    const G = await open(id), n = G.ev("LVL.objs.length");
    for (const [name, via] of Object.entries(ROUTE[id])) for (const [who, o] of [["τέλειος", {}], ["αργεί 0,7 s και λοξοδρομεί 15%", { late: 0.7, wob: 0.15 }]]) {
      const g = await open(id, save(G, id, n)), a = await play(g, Object.assign({ via, quiet: true }, o), 90), h = log(g).filter((e) => e[1] === "hit").length, gp = g.ev("FEAR.gap");
      ok(id + ": κυνηγητό, " + name + " δρόμος, " + who, a.won && h <= (o.late ? 2 : 0), a.t.toFixed(1) + " s, πιο κοντά " + gp.toFixed(1) + " m = " + (gp / 4.05).toFixed(2) + " s, χτυπήματα " + h + ", ζωή που χάθηκε " + a.hurt.toFixed(2));
    }
    { const g = await open(id, save(G, id, n)); let caught = 0; await g.run(25, () => { if (log(g).some((e) => e[1] === "hit")) { caught = g.ev("FEAR.t"); return false; } });
      ok(id + ": όποιος μένει ακίνητος πιάνεται, όχι αμέσως", caught > 3 && caught < 15, caught.toFixed(1) + " s"); }
    // 4. ήττα στο κυνηγητό: ξανά από την αρχή του, με λίγο περισσότερο χρόνο
    { const g = await open(id, save(G, id, n)); g.ev("hurt=0.9995"); await g.run(2.6); g.click("#go"); await g.run(1.2);
      ok(id + ": ήττα στο κυνηγητό, ξανά από εκεί", g.ev("LVL.on && LVL.i") === n && g.ev("FEAR.fails") === 1 && Math.hypot(g.ev("PL.x") - chaseAt[id][0], g.ev("PL.z") - 400 - chaseAt[id][1]) < 1.5 && g.ev("state") === "play", g.ev("[LVL.i, FEAR.fails, PL.x.toFixed(1)].join()")); }
  }
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
