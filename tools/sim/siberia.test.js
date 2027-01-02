// Σιβηρία: η σήραγγα, οι επιβάτες, ο ελεγκτής, τα κενά, ο χρόνος, και ότι το ρομπότ τελειώνει με κάθε τρόπο.
//   node tools/sim/siberia.test.js [rules|runs]     (THREE_DIR όπως στο play.test.js)
"use strict";
const { open, play } = require("./levels-bot.js");
let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const log = (G) => JSON.parse(G.ev("JSON.stringify(FEAR.log)")), has = (G, k) => log(G).filter((e) => e[1] === k).length;
const at = async (i, x, z, more) => {
  const g = await open("siberia"), O = JSON.parse(g.ev("JSON.stringify(LVL.objs.map((q)=>q.o.gives||0))")), k = O.slice(0, i).filter(Boolean);
  const s = Object.assign({ v: 2, fl: 0, n: O.length, i, got: "", keys: k, open: k.filter((q) => !/hatch/.test(q)), st: "000", he: "000", hurt: 0, score: 100, t: 1000, x, z, yaw: 3.14159, pc: 50, ex: 200 }, more);
  const G = await open("siberia", new Map([["sg_lv", JSON.stringify({ siberia: s })]]));
  G.ev("var S9=SIB.state();S9.spared=S9.ducked=S9.slip=true;S9.nextT=99;S9.hold=false;S9.arm1=S9.arm2=S9.tn1=true");
  return G;
};
const go = "SIB.state().nextT=0;SIB.state().tn1=true;";
async function rules() {
  let G = await at(1, 0, 84.8);
  G.ev("['lesson','open','coach'].forEach((k)=>FEAR.info().done.add(k));S9.tun=null;LVL.keys.add('van');" + go);
  let T0 = G.ev("FEAR.t"), dark = 0, lit = 0;
  await G.run(13, () => { const t = G.ev("S9.tun&&S9.tun.ph"); if (t === "dark" && !dark) dark = G.ev("FEAR.t"); if (t === "end" && !lit) lit = G.ev("FEAR.t"); });
  ok("σήραγγα: 4 s προειδοποίηση, 5 s σκοτάδι", Math.abs(dark - T0 - 4) < 0.15 && Math.abs(lit - dark - 5) < 0.1, (dark - T0).toFixed(2) + ", " + (lit - dark).toFixed(2));
  ok("σήραγγα: όρθιος στον διάδρομο τον πιάνουν, 22%", has(G, "hit") === 1 && Math.abs(G.ev("hurt") - 0.22) < 0.01, G.ev("hurt").toFixed(2));
  for (const [n, i, x, z, keys, want] of [["σκυφτός ανάμεσα στα καθίσματα", 1, -1.6, 82.9, "keys.KeyC=true;", 0], ["όρθιος ανάμεσα στα καθίσματα", 1, -1.6, 82.9, "", 1], ["μέσα σε κουπέ", 2, -1, 59.5, "", 0], ["στον διάδρομο της κλινάμαξας", 2, 1.4, 60.5, "", 1], ["φεύγει μόλις σβήσει το φως", 1, 0, 90.5, "if(S9.tun&&S9.tun.ph==='dark'&&S9.tun.t<2.6)keys.KeyW=true;else keys.KeyW=false;", 0], ["όρθιος στο σκαλοπάτι έξω", 3, 3.7, 40, "", 1], ["σκυφτός στο σκαλοπάτι", 3, 3.7, 40, "keys.KeyC=true;", 0], ["όρθιος στην οροφή", 4, 40, 72, "", 1], ["σκυφτός στην οροφή", 4, 40, 72, "keys.KeyC=true;", 0]]) {
    G = await at(i, x, z);
    G.ev("['lesson','open','coach','glimpse','table','patrol','lap','roof'].forEach((k)=>FEAR.info().done.add(k));S9.tun=null;LVL.keys.add('van');S9.b=null;LVL.foes[0].g.visible=false;" + go);
    await G.run(11, () => { G.ev("camYaw=Math.PI;" + keys + (i === 4 ? "S9.tun&&(S9.tun.arm=false);" : "")); });
    ok("σήραγγα: " + n + " ➜ " + (want ? "χτύπημα" : "σώζεται"), has(G, "hit") === want && !G.stats.errors.length, "ζωή που χάθηκε " + G.ev("hurt").toFixed(2) + " " + (G.stats.errors[0] || ""));
  }
  G = await at(1, 0, 84.8); G.ev("['lesson','open','coach'].forEach((k)=>FEAR.info().done.add(k));S9.tun=null;S9.spared=false;" + go); await G.run(11);
  ok("σήραγγα: η πρώτη φορά δεν κοστίζει", has(G, "spare") === 1 && G.ev("hurt") === 0);
  // κενό ανάμεσα στις οροφές
  for (const [n, jump, want] of [["χωρίς άλμα πέφτει και σκαρφαλώνει απέναντι, 22%", false, 1], ["με άλμα περνά", true, 0]]) {
    G = await at(4, 40.9, 86.6); G.ev("SIB.state().below=true;LVL.objs[4].pts[0].got=true"); let end = 0;
    await G.run(6, () => { G.ev("keys.KeyW=PL.z-400>79;camYaw=Math.PI;" + (jump ? "if(PL.z-400<84.4&&PL.z-400>84&&jy===0){vy=7.2;jy=.001}" : "")); });
    end = G.ev("PL.z-400");
    ok("κενό: " + n, has(G, "slip") === want && Math.abs(G.ev("hurt") - 0.22 * want) < 0.01 && end < 82 && G.ev("LVL.walk(PL.x,PL.z-400,.3)") && !G.ev("!!LVL.ride"), "z " + end.toFixed(1) + ", " + G.ev("hurt").toFixed(2));
  }
  // ελεγκτής
  for (const [n, x, z, want] of [["όρθιος στον διάδρομο, τον πιάνει", 1.5, 62, 1], ["μέσα σε κουπέ, περνά", -1, 59.5, 0]]) {
    G = await at(2, x, z); G.ev("LVL.objs[2].pts[0].got=true;S9.nextT=99;FEAR.info().done.add('lap')"); let c = 0, v = 0;
    await G.run(24, () => { if (!c && G.ev("FEAR.heard") > 0) c = G.ev("FEAR.t"); if (G.ev("LVL.foes[0].g.visible")) v++; G.ev("S9.nextT=99"); });
    ok("ελεγκτής: " + n, has(G, "hit") === want && c > 0 && v > 100, "χτυπήματα " + has(G, "hit") + ", ακούστηκε στα " + c.toFixed(1) + " s");
  }
  // χρόνος
  G = await at(4, 40, 96, { ex: 6 }); await G.run(3); const l = G.ev("SIB.state().left"); ok("χρόνος: συνεχίζει από όσο έμεινε", l < 4 && l > 2, l.toFixed(1));
  await G.run(8); ok("χρόνος: τελειώνει ➜ χάνει", G.ev("state") === "over" && has(G, "late") === 1, G.ev("state"));
  G.click("#go"); for (let i = 0; i < 60 && !G.ev("LVL.on && state === 'play'"); i++) await G.run(0.1); await G.run(0.5);
  ok("χρόνος: ξανά από την αρχή του κεφαλαίου, με γεμάτο χρόνο", G.ev("LVL.i") === 4 && G.ev("SIB.state().left") > 225, G.ev("LVL.i") + ", " + G.ev("SIB.state().left").toFixed(0));
  { const g = await open("siberia"), stuck = []; let n = 0, s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [id, x0, z0, x1, z1] of JSON.parse(g.ev("JSON.stringify(LVL.d.rooms.map((r)=>[r.id,r.x0,r.z0,r.x1,r.z1]))"))) for (let k = 0; k < 16; k++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!g.ev(`LVL.body(${x},${z})`)) continue; n++; let best = 0;
      for (let a = 0; a < 8 && best < 0.5; a++) { g.ev(`LVL.ride=null;climb=false;jy=vy=0;PL.set(${x},0,${z}+400);LVL.here=null;hurt=0;SIB.state().tun=null;SIB.state().left=300`); await g.run(0.3, () => g.ev(`camYaw=${a * 0.785 + 0.1};keys.KeyW=true`)); best = Math.max(best, g.ev(`Math.hypot(PL.x-(${x}),PL.z-400-(${z}))`)); }
      if (best < 0.5) stuck.push(id + " " + x.toFixed(1) + "," + z.toFixed(1)); }
    ok("δεν κολλά πουθενά", n > 150 && !stuck.length && !g.stats.errors.length, n + " σημεία " + stuck.slice(0, 6).join(" | ") + (g.stats.errors[0] || "")); }
}
async function runs() {
  const STEP = { 1: [[1.4, 51], [3.7, 50], [3.7, 30], [1.4, 29], [0, 31.5]], 3: [[1.4, 51], [3.7, 50], [3.7, 30], [1.4, 29]] }, UNDER = { 4: [[39.3, 86.2]] };
  for (const [who, o, max, pre] of [["τρέχει ίσια, δεν κρύβεται", { bold: true }, 9], ["αργεί 0,7 s και λοξοδρομεί", { late: 0.7, wob: 0.12 }, 2], ["απ' έξω και μέσα από τη δεύτερη κλινάμαξα", { way: Object.assign({}, STEP, UNDER) }, 2], ["LADY", {}, 2, "LADY9"], ["Butcher (90% πιο αργός)", {}, 4, "B9=1"]]) {
    if (process.argv[3] && !who.includes(process.argv[3])) continue;
    const G = await open("siberia"); if (pre === "B9=1") G.ev("SG_FORM.set('chasapis');PLAYERS.cur().gl={}"); else if (pre) { G.ev("localStorage.setItem('sg_lady','survivor');HUMAN.fit('survivor')"); G.ev("HUMAN.kits[1].set=()=>true"); G.ev("HUMAN.fit('survivor')"); await G.run(0.3); }
    let t = 0, lost = 0, hit = 0, a, left = 999;
    for (;;) { a = await play(G, o, 600, () => { const l = G.ev("SIB.state().left"); if (l !== undefined && l < left) left = l; }); t += a.t; hit += has(G, "hit"); if (a.won || a.state !== "over" || ++lost > 10) break; await G.run(2.6); G.click("#go"); for (let i = 0; i < 60 && !G.ev("LVL.on && state === 'play'"); i++) await G.run(0.1); }
    ok("ρομπότ, " + who + ": τελειώνει", a.won && lost <= max && !G.stats.errors.length, t.toFixed(0) + " s, χτυπήματα " + hit + ", ξεκίνησε ξανά " + lost + ", λιγότερος χρόνος που έμεινε " + left.toFixed(0) + " s " + (G.stats.errors[0] || ""));
  }
}
(async () => {
  if (process.argv[2] !== "runs") await rules();
  if (process.argv[2] !== "rules") await runs();
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
