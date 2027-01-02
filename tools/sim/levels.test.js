// Λαπωνία, Ισλανδία και Γροιλανδία, από την αρχή ως την έξοδο, με ρομπότ σε εικονικό ρολόι (levels-bot.js).
//   node tools/sim/levels.test.js [lapland|iceland|greenland|alaska|siberia]     (THREE_DIR όπως στο play.test.js)
"use strict";
const { open, play } = require("./levels-bot.js");
let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const ORDER = {
  lapland: ["steps", "figure", "gone", "posts", "hunt", "inside", "shock", "note", "halldark", "gear2", "burst", "collapse", "stoveout", "knock", "run", "chase", "tree2", "tree3"],
  iceland: ["cageout", "shadow", "ring", "wakes", "dark", "clang", "valve", "valve2", "valve3", "keydark", "blast", "fuse1", "shock", "dim", "run", "chase", "icefall", "last"],
  greenland: ["sing", "crate", "lesson", "taken", "under", "palm", "face", "rope", "lampout", "deck", "lid", "below", "men", "beside", "cough1", "cough2", "power", "gone", "shock", "thawed", "calm", "circle", "tilt", "radio", "send1", "answer1", "send2", "answer2", "reply", "answer3", "run", "floes", "burst", "chase", "bridge", "seen2", "serac", "seen3", "light", "outro"],
  alaska: ["wind", "lamp", "bars", "cage", "blind", "pool", "down", "drained", "knock", "timber", "freed", "points1", "points2", "cart", "sign1", "sign2", "stop", "stopped", "hall", "power", "call", "ding", "shock", "drop", "wait", "open", "run", "climb", "hand1", "dawn", "up", "top", "outro", "mute"],
  siberia: ["depart", "lesson", "open", "coach", "glimpse", "lap", "patrol", "roof", "hush", "behind", "shock", "stoke", "come", "cabin", "steam", "b1", "b2", "run", "chase", "edge", "outro", "halt", "faces"],
};
const ROUTE = { lapland: { "σύντομος": [], "μακρύς": [[29, -15.5], [29, 6], [28.5, 12]] }, iceland: { "σύντομος": [[-3.4, 2], [6, 5]], "μακρύς": [[-3.4, 2], [13, 1], [21, 3], [21, 5.5], [15, 10]] }, greenland: { "σύντομος": [], "μακρύς": [[53.2, 44], [57, 51.4], [53.4, 58.4]] }, alaska: { "ο ανελκυστήρας": [] }, siberia: { "αριστερά": [[-2.75, -29], [-2.75, -61]], "δεξιά": [[2.75, -29], [2.75, -61]] } };
const chaseAt = { lapland: [16, -15.5], iceland: [3, -12], greenland: [40, -4.5], alaska: [0, -150], siberia: [0, -25.2] };
const NOLOCK = ["lane-gate", "gang", "hatch", "bridge-key", "out", "mail-hatch", "down", "cart", "up"]; // κλειδιά που δεν είναι πόρτες
const log = (G) => JSON.parse(G.ev("JSON.stringify(FEAR.log)"));
// Εικόνα της πίστας στον στόχο i, όπως τη γράφει το παιχνίδι (old: χωρίς τα καινούργια πεδία, πριν από αυτή την αλλαγή)
const save = (G, id, i, old) => {
  const O = JSON.parse(G.ev("JSON.stringify(LVL.objs.map((q)=>[q.o.gives||0,q.pts[0].x,q.pts[0].z]))")), k = O.slice(0, i).map((q) => q[0]).filter(Boolean), p = i ? O[i - 1].slice(1) : [G.ev("LVL.d.spawn.x"), G.ev("LVL.d.spawn.z")];
  const s = { n: O.length, i, got: "", keys: old ? k.filter((q) => q !== "lane-gate") : k, open: k.filter((q) => !NOLOCK.includes(q)), st: "000", he: "00", hurt: 0, score: 100, t: 1000, x: p[0], z: p[1], yaw: 3.14, pc: 50 };
  if (!old) (s.v = 2), (s.fl = 0);
  return new Map([["sg_lv", JSON.stringify({ [id]: s })]]);
};
// ---- Γροιλανδία: ο κανόνας του πάγου, και εφτά τρόποι να παίξεις ----
const FLAGS = [[9, 65], [14.8, 60.5], [18.6, 54.6], [19.6, 47], [18.4, 40.4], [13.4, 36.6], [3.4, 34.4]], HALL = [[6, -15.5], [7, -20], [6, -15.5], [17, -15.5]];
async function ice(ok, save, log) {
  // από στάση πάνω στον λεπτό πάγο, με συγκεκριμένη κίνηση: πότε ραγίζει, πότε σπάει
  const at = async (x, z, fn, sec, first) => {
    const g = await open("greenland", save(await open("greenland"), "greenland", 2));
    g.ev(`PL.set(${x},0,${z}+400);GREEN.state().safe=0;GREEN.state().cool=0;GREEN.state().spared=${!first};camYaw=Math.PI;hurt=0`);
    const t0 = g.ev("FEAR.t"), R = { g };
    await g.run(sec, (i) => {
      g.ev("keys.KeyW=keys.KeyC=false;" + fn(g.ev("FEAR.t") - t0, R));
      for (const e of log(g)) if (e[0] >= t0 && !(e[1] in R)) R[e[1]] = e[0] - t0;
      if (!R.hold && g.ev("hurt") > 0.1 && R.out === undefined && !g.ev("!!LVL.ride")) (R.out = g.ev("FEAR.t") - t0), (R.pos = g.ev("[PL.x,PL.z-400,LVL.body(PL.x,PL.z-400)?1:0,jy]"));
    });
    R.hurt = g.ev("hurt");
    return R;
  };
  const RUN = "keys.KeyW=true;", LIGHT = RUN + "keys.KeyC=true;", Z = 30.8; // ανάμεσα στη σκηνή και στο πλοίο, 9 μέτρα λεπτός πάγος
  let r = await at(-9, 49.6, () => RUN, 6);
  ok("πάγος: τρέξιμο, ράγισμα σε 0,75 s και σπάσιμο 1 s αργότερα", Math.abs(r.warn - 0.85) < 0.15 && Math.abs(r.break - r.warn - 1) < 0.1, r.warn.toFixed(2) + " s, " + r.break.toFixed(2) + " s");
  ok("πάγος: χάνει 22%, βγαίνει σε έδαφος που πατιέται, σε λιγότερο από 4 s", Math.abs(r.hurt - 0.22) < 0.01 && r.pos && r.pos[2] === 1 && r.out - r.break < 4, r.hurt.toFixed(2) + ", " + (r.out - r.break).toFixed(1) + " s");
  r = await at(-9, 49.6, (t, R) => (R.spare === undefined ? RUN : ""), 9, true);
  ok("πάγος: το πρώτο λάθος μόνο ραγίζει και προειδοποιεί, το δεύτερο σπάει", r.spare !== undefined && r.break > r.spare + 2.5, r.spare.toFixed(2) + " s, " + (r.break || 0).toFixed(2) + " s");
  r = await at(-9, 49.6, (t, R) => (R.warn !== undefined && t > R.warn + 0.8 ? LIGHT : RUN), 5);
  ok("πάγος: όποιος βαδίσει ελαφρά 0,8 s μετά το ράγισμα δεν πέφτει", r.break === undefined && r.hurt === 0, r.warn.toFixed(2) + " s");
  r = await at(-9, 49.6, () => LIGHT, 3.4);
  ok("πάγος: το ελαφρύ βάδισμα δεν τον ραγίζει ποτέ", r.warn === undefined && r.found === undefined && r.hurt === 0, "3,4 s");
  r = await at(-9, 46, () => "", 5);
  ok("πάγος: ακίνητος, σε βρίσκει στα 2 s και χτυπά στα 3 s", Math.abs(r.found - 2) < 0.1 && Math.abs(r.break - 3) < 0.1, r.found.toFixed(2) + ", " + r.break.toFixed(2));
  r = await at(-9, 46, (t, R) => (R.found !== undefined && t > R.found + 0.4 ? LIGHT : ""), 5);
  ok("πάγος: αν φύγει 0,4 s μετά το ράγισμα, σπάει πίσω του", r.miss !== undefined && r.break === undefined && r.hurt === 0, (r.miss || 0).toFixed(2) + " s");
  r = await at(-3, 36.4, () => "", 8);
  ok("λευκός πάγος: ακίνητος 8 s, τίποτα", r.found === undefined && r.hurt === 0, "");
  r = await at(0, 69, (t) => RUN + "camYaw=" + (t * 2.2).toFixed(3) + ";", 8);
  ok("λευκός πάγος: τρέχοντας 8 s, τίποτα", r.warn === undefined && r.hurt === 0, "");
  r = await at(-9, 46, () => "", 17);
  { const B = log(r.g).filter((e) => e[1] === "break" || e[1] === "miss").map((e) => e[0]); ok("πάγος: ποτέ δύο φορές αμέσως", B.length > 1 && B[1] - B[0] > 6, (B[1] - B[0]).toFixed(1) + " s"); }
  { const g = r.g; g.ev("PL.set(0,0,469)"); await g.run(16); ok("πάγος: οι τρύπες ξαναπαγώνουν", g.ev("LVL.block.length") === 0, g.ev("LVL.block.length")); }
  { // όπου κι αν βρεθεί, φεύγει: κανένα σημείο που τον κρατά
    const g = await open("greenland"), stuck = []; let n = 0, s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const RS = JSON.parse(g.ev("JSON.stringify(LVL.d.rooms.map((r)=>[r.id,r.x0,r.z0,r.x1,r.z1]))"));
    for (const [id, x0, z0, x1, z1] of RS) for (let k = 0; k < 40; k++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (!g.ev(`LVL.body(${x},${z})`)) continue;
      n++;
      let best = 0;
      for (let a = 0; a < 8 && best < 0.6; a++) {
        g.ev(`LVL.ride=null;climb=false;PL.set(${x},0,${z}+400);LVL.here=null;hurt=0;GREEN.state().safe=9`);
        await g.run(0.3, () => g.ev(`camYaw=${a * 0.785 + 0.1};keys.KeyW=true`));
        best = Math.max(best, g.ev(`Math.hypot(PL.x-(${x}),PL.z-400-(${z}))`));
      }
      if (best < 0.6) stuck.push(id + " " + x.toFixed(1) + "," + z.toFixed(1));
    }
    ok("greenland: δεν κολλά πουθενά", n > 150 && !stuck.length, n + " σημεία " + stuck.slice(0, 5).join(" | "));
  }
  // ολόκληρη η πίστα, με συνέχειες όπου χρειαστεί
  for (const [who, o, max] of [["ελαφρύς", { ice: "light" }, 0], ["σταματά συχνά", { ice: "stop" }, 6], ["αργεί 0,7 s", { ice: "late", late: 0.7, wob: 0.1 }, 6], ["τρέχει πάντα", { ice: "run" }, 8], ["αντίχειρας", { ice: "thumb", wob: 0.1 }, 1], ["γύρω από τα σημαιάκια", { ice: "run", way: { 1: FLAGS } }, 6], ["από τον διάδρομο", { ice: "light", way: { 5: HALL } }, 0]]) {
    const G = await open("greenland");
    G.ev("var B0=0;const b1=SCORE.bang;SCORE.force=true;SCORE.bang=()=>{B0++;return b1()}");
    let thin = 0, first = 0, hall = 0, t = 0, lost = 0, br = 0, hit = 0, a, up = 0, bad = "";
    for (;;) {
      a = await play(G, o, 500, (_, s) => { if (s.i === 1 && G.ev("GREEN.state().thin")) thin++; if (s.i < 3) first = G.ev("GREEN.state().fell || 0"); if (s.i === 5 && G.ev("LVL.here && LVL.here.id") === "bunks") hall = 1; if (!G.ev("!!FEAR.info().run") && G.ev("LVL.i") !== 6 && G.ev("LVL.foes[0].g.visible && LVL.foes[0].g.position.y > -0.3")) up++; });
      t += a.t;
      const L = log(G);
      br += L.filter((e) => e[1] === "break").length;
      hit += L.filter((e) => e[1] === "hit").length;
      if (a.won || a.state !== "over" || ++lost > 14) break;
      await G.run(2.6);
      G.click("#go");
      for (let i = 0; i < 60 && !G.ev("LVL.on && state === 'play'"); i++) await G.run(0.1);
    }
    bad = G.stats.errors[0] || "";
    ok("ρομπότ, " + who + ": τελειώνει" + (max ? " (με συνέχειες)" : " χωρίς να χάσει"), a.won && lost <= max && !bad && (max || !br), t.toFixed(0) + " s, έπεσε " + br + ", χτυπήματα " + hit + ", ξεκίνησε ξανά " + lost + ", ζωή που χάθηκε στο τέλος " + a.hurt.toFixed(2) + bad);
    if (o.ice === "thumb") ok("ρομπότ, αντίχειρας: το πολύ μία πτώση στο πρώτο πέρασμα", first <= 1, first);
    if (who === "γύρω από τα σημαιάκια") ok("ρομπότ, σημαιάκια: δεν πατά πουθενά λεπτό πάγο ως το σχοινί", thin < 6, thin + " καρέ");
    if (who === "από τον διάδρομο") ok("ρομπότ, διάδρομος: περνά από τις κουκέτες", hall === 1, "");
    ok("ρομπότ, " + who + ": ως το κυνηγητό δεν ανεβαίνει ποτέ πάνω στον πάγο", !up, up);
  }
}
(async () => {
  const ready = (await open("lapland")).ev("FEAR.has('iceland')") ? ["lapland", "iceland", "greenland", "alaska", "siberia"] : ["lapland"]; // η Ισλανδία μόλις ανοίξει στο SET
  for (const id of ready.filter((q) => !process.argv[2] || q === process.argv[2])) {
    // 1. ολόκληρη η πίστα
    if (process.argv[3] !== "chase") {
    let G = await open(id), walls = 0, inBlock = 0;
    const chk = `(() => { let n = 0; LVL.foes.forEach((f) => { if (f.g.visible && !f.stage && !(LVL.ride && LVL.ride.cam) && f.g.position.y > -0.05 && !(LVL.d.isles && (!FEAR.info().run || GREEN.state().perch)) && !LVL.walk(f.g.position.x, f.g.position.z - 400, 0.12)) n++; }); return n; })()`;
    G.ev("SCORE.force=true;SCORE.log=[];var MODES={},BANGS=0;const b0=SCORE.bang;SCORE.bang=()=>{BANGS++;return b0()}");
    let r = await play(G, { quiet: true }, 420, (t, s) => { G.ev("MODES[SCORE.mode]=(MODES[SCORE.mode]||0)+1/60"); if (!G.ev("!!LVL.ride || LVL.walk(PL.x, PL.z - 400, 0.25)")) inBlock++; walls += G.ev(chk); }), L = log(G);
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
    // η αυλή του Πόλου: κρυφή όσο παίζει η πίστα (και σε δεύτερο ξεκίνημα από πάνω), μετά όπως ήταν πριν
    const yard = [];
    for (const v of [true, false]) {
      G.ev("NP.visible=" + v + ";LVL.start('" + id + "')"); await G.run(1.5); yard.push(G.ev("LVL.on&&!NP.visible"));
      G.ev("LVL.start('" + id + "')"); await G.run(1.5); yard.push(G.ev("LVL.on&&!NP.visible")); G.ev("reset()"); await G.run(0.3); yard.push(G.ev("NP.visible") === v);
    }
    ok(id + ": η αυλή του Πόλου κρυφή μέσα, όπως ήταν μετά", yard.every(Boolean), yard.join(" "));
    G.ev("LVL.start('" + id + "')"); await G.run(3); G.ev("reset()"); await G.run(0.3);
    ok(id + ": φεύγοντας δεν μένει τίποτα", !G.ev("LVL.on || FEAR.on || LVL.block.length || LVL.foes.some((f) => f.g.visible) || LVL.grp.visible") && G.ev("scene.children.length") === kids && G.ev("LIGHTS.src.length") === srcs && G.ev("document.querySelectorAll('.fearSide').length") === 2 && !G.stats.errors.length, G.stats.errors[0] || G.ev("scene.children.length") + " / " + kids);
    if (id === "greenland") await ice(ok, save, log);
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
    { const S0 = save(G, id, n); if (id === "greenland") S0.set("sg_lv", S0.get("sg_lv").replace('"x":40,"z":-4.5', '"x":44,"z":18')); // στον πάγο· πάνω στο πλοίο δεν φτάνει
      const g = await open(id, S0); let caught = 0; await g.run(25, () => { if (log(g).some((e) => e[1] === "hit")) { caught = g.ev("FEAR.t"); return false; } });
      ok(id + ": όποιος μένει ακίνητος πιάνεται, όχι αμέσως", caught > 3 && caught < 15, caught.toFixed(1) + " s"); }
    if (id === "greenland") { // όποιος μένει στο πλοίο: ακούει να πλησιάζει, προειδοποιείται, και μόνο μετά πιάνεται
      const g = await open(id, save(G, id, n)); let hit = 0; await g.run(60, () => { if (log(g).some((e) => e[1] === "hit")) { hit = g.ev("FEAR.t"); return false; } });
      const L = log(g), T = (k) => (L.find((e) => e[1] === k) || [0])[0];
      ok("greenland: το πλοίο δεν είναι ασφαλές για πάντα", T("knock1") > 5 && T("breach") - T("run") > 25 && T("inside") - T("breach") > 4.5 && hit > T("inside") + 1 && hit < 45, "χτύπημα " + T("knock1") + " s, προειδοποίηση " + T("breach") + " s, μέσα " + T("inside") + " s, πιάνεται " + hit.toFixed(1) + " s"); }
    // 4. ήττα στο κυνηγητό: ξανά από την αρχή του, με λίγο περισσότερο χρόνο
    { const g = await open(id, save(G, id, n)); g.ev("hurt=0.9995"); await g.run(2.6); g.click("#go"); await g.run(1.2);
      ok(id + ": ήττα στο κυνηγητό, ξανά από εκεί", g.ev("LVL.on && LVL.i") === n && g.ev("FEAR.fails") === 1 && Math.hypot(g.ev("PL.x") - chaseAt[id][0], g.ev("PL.z") - 400 - chaseAt[id][1]) < 1.5 && g.ev("state") === "play", g.ev("[LVL.i, FEAR.fails, PL.x.toFixed(1)].join()")); }
  }
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
