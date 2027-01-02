// Αλάσκα: ο κανόνας του σκοταδιού, κάθε ήρωας, και τι παθαίνει όποιος τον αγνοεί. Ρομπότ: levels-bot.js.
//   node tools/sim/alaska.test.js [κανόνες|ήρωες]     (THREE_DIR όπως στο play.test.js)
"use strict";
const { open, play } = require("./levels-bot.js");
let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const J = (G, s) => JSON.parse(G.ev("JSON.stringify(" + s + ")")), log = (G) => J(G, "FEAR.log"), T = (L, k) => (L.find((e) => e[1] === k) || [-1])[0], count = (L, k) => L.filter((e) => e[1] === k).length;
let O = null;
// συνέχεια στον στόχο i, όπως τη γράφει το παιχνίδι
const from = async (i, form, lady) => {
  if (!O) O = J(await open("alaska"), "LVL.objs.map((q)=>[q.o.gives||0,q.pts[0].x,q.pts[0].z])");
  const k = O.slice(0, i).map((q) => q[0]).filter(Boolean), p = i ? O[i - 1].slice(1) : [0, 67.4];
  const G = await open("alaska", i ? new Map([["sg_lv", JSON.stringify({ alaska: { v: 2, fl: 0, n: O.length, i, got: "", keys: k, open: i > 3 ? ["drained"] : [], st: "000", he: "0000", hurt: 0, score: 9, t: 1000, x: p[0], z: p[1], yaw: 3.14, pc: 5 } })]]) : undefined);
  if (form) G.ev(`${lady ? "HUMAN.girl=true;" : ""}SG_FORM.set('${form}')`);
  await G.run(0.3);
  return G;
};
const rules = async () => {
  // ένας μόνο, στη δυτική στοά, έξι μέτρα πίσω ή μπροστά
  const lone = async (d, yaw) => { const G = await from(4); G.ev(`PL.set(-16.2,0,404);camYaw=${yaw};manualT=1e9;LVL.foes.forEach((f,k)=>{f.act=k===0;f.g.visible=k===0});{const f=LVL.foes[0];f.sleep=f.hold=false;f.back=null;f.un=0;f.g.position.set(-16.2,0,404+${d})}`); await G.run(0.1, () => G.ev(`camYaw=${yaw}`)); return G; };
  const away = (G) => G.ev("Math.hypot(LVL.foes[0].g.position.x-PL.x,LVL.foes[0].g.position.z-PL.z)");
  let G = await lone(-6, Math.PI); await G.run(5, () => G.ev("camYaw=Math.PI;manualT=1e9")); ok("στη δέσμη: άγαλμα", Math.abs(away(G) - 6) < 0.05, away(G).toFixed(2));
  G = await lone(6, Math.PI); let t = 0; await G.run(14, () => { G.ev("camYaw=Math.PI;manualT=1e9"); t += 1 / 60; return count(log(G), "hit") === 0; }); const B = G.ev("FEAR.heard");
  ok("πίσω του: έρχεται με βήματα, προειδοποιεί, και χτυπά", count(log(G), "hit") === 1 && t > 2.5 && t < 10 && B >= 4 && T(log(G), "silent") >= 0, t.toFixed(1) + " s, προειδοποιήσεις " + B + ", ζωή " + G.ev("hurt").toFixed(2));
  await G.run(5, () => G.ev("camYaw=Math.PI;manualT=1e9")); ok("  και δεν ξαναχτυπά αμέσως", count(log(G), "hit") === 1, "");
  G = await lone(6, Math.PI); await G.run(1.6, () => G.ev("camYaw=Math.PI;manualT=1e9")); const a = away(G); await G.run(0.5, () => G.ev("camYaw=0;manualT=1e9")); const b = away(G); await G.run(3, () => G.ev("camYaw=0;manualT=1e9")); ok("γυρίζεις: είναι πιο κοντά, και παγώνει", a < 5.3 && Math.abs(away(G) - b) < 0.05, a.toFixed(1) + ", " + away(G).toFixed(1));
  G = await lone(-6, Math.PI); G.ev("tOn=false"); await G.run(3, () => G.ev("camYaw=Math.PI;manualT=1e9")); ok("με σβηστό φακό έρχεται και από μπροστά, η μπαταρία μένει", away(G) < 4.5 && G.ev("MINE.state().bat") > 0.89, away(G).toFixed(1));
  // άδεια μπαταρία: φτάνει λίγο, αλλά φτάνει
  G = await lone(-3.5, Math.PI); await G.run(4, () => G.ev("camYaw=Math.PI;manualT=1e9;MINE.state().bat=0")); ok("άδεια μπαταρία: κρατά όποιον είναι στα 3,5 μ.", Math.abs(away(G) - 3.5) < 0.1 && G.ev("torch.intensity") > 0.3, away(G).toFixed(1) + ", " + G.ev("torch.intensity").toFixed(2));
  // λάμπα στον τοίχο
  G = await lone(6, Math.PI); G.ev("PL.set(-16.6,0,407.4);LVL.foes[0].g.position.z=414.2"); await G.run(9, () => G.ev("camYaw=Math.PI;manualT=1e9")); ok("λάμπα: ανάβει αν σταθείς, και δεν μπαίνει ποτέ στο φως της", count(log(G), "wick") === 1 && count(log(G), "hit") === 0 && away(G) > 1.9, away(G).toFixed(1));
  // μπαταρία: αδειάζει σε 100 s, γεμίζει στο ράφι
  G = await from(4); G.ev("LVL.foes.forEach((f)=>{f.act=false;f.g.visible=false});PL.set(-9,0,414)"); const b0 = G.ev("MINE.state().bat"); await G.run(10); const b1 = G.ev("MINE.state().bat"); G.ev("PL.set(-4.8,0,418.9)"); await G.run(3); ok("μπαταρία: 10% σε 10 s, και γεμίζει στο ράφι", Math.abs(b0 - b1 - 0.1) < 0.01 && G.ev("MINE.state().bat") > 0.99, (b0 - b1).toFixed(3));
  // ποτέ δεν κολλά
  { const g = await from(7), stuck = []; let n = 0, s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [id, x0, z0, x1, z1] of J(g, "LVL.d.rooms.map((r)=>[r.id,r.x0,r.z0,r.x1,r.z1])")) for (let k = 0; k < 16; k++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!g.ev(`LVL.body(${x},${z})`)) continue; n++; let best = 0;
      for (let q = 0; q < 8 && best < 0.6; q++) { g.ev(`LVL.ride=null;climb=false;PL.set(${x},0,${z}+400);LVL.here=null;hurt=0;LVL.foes.forEach((f)=>f.act=false)`); await g.run(0.35, () => g.ev(`camYaw=${q * 0.785 + 0.1};keys.KeyW=true`)); best = Math.max(best, g.ev(`Math.hypot(PL.x-(${x}),PL.z-400-(${z}))`)); }
      if (best < 0.6) stuck.push(id + " " + x.toFixed(1) + "," + z.toFixed(1));
    }
    ok("δεν κολλά πουθενά", n > 120 && !stuck.length, n + " σημεία " + stuck.slice(0, 5).join(" | ")); }
  // το βαγονέτο: κάθε κλάδος, προσεκτικός και αδιάφορος
  for (const st of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (const o of [{}, { blind: true, nod: true }]) {
    G = await from(6); const r = await play(G, Object.assign({ steer: st }, o), 50, (_, s) => s.i < 7), L = log(G), h = count(L, "hit") + count(L, "bump");
    ok("βαγονέτο " + st + (o.blind ? ", δεν σκύβει και δεν κοιτά" : ""), !G.stats.errors.length && (o.blind ? h >= 1 : r.i === 7 && !h && r.hurt === 0), "χτυπήματα " + count(L, "hit") + ", δοκάρια " + count(L, "bump") + ", ζωή που χάθηκε " + r.hurt.toFixed(2));
  }
  // η αναμονή
  G = await from(10); let r = await play(G, {}, 60, (_, s) => s.i < 11); ok("αναμονή: όποιος στρέφει τον φακό βγαίνει ολόκληρος", r.i === 11 && r.hurt < 0.25, r.t.toFixed(0) + " s, " + r.hurt.toFixed(2));
  for (const late of [0, 1]) { G = await from(10); r = await play(G, { gate: true, late }, 60, (_, s) => s.i < 11); ok("αναμονή μπροστά στη θύρα, μόνο με τον φακό: το πολύ ένα χτύπημα", r.i === 11 && count(log(G), "hit") <= 1, count(log(G), "hit") + ", " + r.t.toFixed(0) + " s"); }
  // το ράφι: το βέλος το δείχνει μετά από έξι δευτερόλεπτα στο σκοτάδι, και στο φως του δεν αγγίζει κανείς
  G = await from(10); G.ev("LVL.foes.forEach(()=>0)"); let ref = 0, tt = 0; await G.run(12, () => { tt += 1 / 60; G.ev("hurt=0"); if (!ref && G.ev("!!LVL.refuge && LVL.refuge.x === MINE.racks[3].x")) ref = tt; }); ok("στο σκοτάδι το βέλος δείχνει το ράφι", ref > 5 && ref < 9, ref.toFixed(1) + " s");
  G.ev("PL.set(1.4,0,371.1)"); let edge = 99; await G.run(16, () => { G.ev("camYaw=Math.PI/2;manualT=1e9"); edge = Math.min(edge, G.ev("Math.min(99,...LVL.foes.filter((f)=>f.act&&f.g.visible).map((f)=>Math.hypot(f.g.position.x-1.4,f.g.position.z-371.8)))")); }); ok("στο φως του ραφιού: πλησιάζουν ως την άκρη, κανείς δεν μπαίνει, κανένα χτύπημα", G.ev("hurt") === 0 && edge > 2.3 && edge < 4.5, edge.toFixed(2) + " μ.");
  G = await from(10); r = await play(G, { blind: true, gate: true }, 60, (_, s) => s.i < 11); ok("αναμονή: όποιος δεν κοιτά χτυπιέται, αλλά δεν χάνει αμέσως", count(log(G), "hit") > 0 && r.t > 20, count(log(G), "hit") + " χτυπήματα, " + r.t.toFixed(0) + " s");
  G = await from(9); await play(G, {}, 30, () => G.ev("FEAR.log.every((e)=>e[1]!=='wait')")); { const L = log(G); ok("πριν από το ξάφνιασμα δέκα δευτερόλεπτα σιωπής, και μόνο μία φορά", T(L, "shock") - T(L, "call") > 10 && count(L, "shock") === 1, (T(L, "shock") - T(L, "call")).toFixed(1)); }
  // ήττα στην αναμονή: ξανά από εκεί, χωρίς το ξάφνιασμα
  G = await from(10); G.ev("hurt=1;finish(false)"); await G.run(2.6); G.click("#go"); for (let i = 0; i < 60 && !G.ev("LVL.on&&state==='play'"); i++) await G.run(0.1); ok("ήττα στην αναμονή: ξανά από εκεί", G.ev("LVL.i") === 10 && G.ev("FEAR.fails") === 1 && count(log(G), "shock") === 0, G.ev("LVL.i"));
};
const heroes = async () => {
  for (const [name, form, lady] of [["Level 1, άντρας", "survivor"], ["γυναίκα", "survivor", true], ["Butcher", "chasapis"], ["Doctor", "giatros"], ["Priest", "archiereas"], ["Executioner", "nutcracker"], ["Stoker", "thermastis"], ["Plasma", "plasma2"], ["Deathbringer", "shade"]]) {
    const G = await from(0, form, lady); let uses = 0, a, lost = 0, t = 0;
    for (;;) {
      a = await play(G, { late: 0.3, wob: 0.08, steer: [lost % 2 ? 1 : -1, 1] }, 420, (_, s) => { if (form !== "survivor" && form !== "chasapis" && G.ev("POW.can()") && G.ev("POW.use()")) uses++; if (G.stats.errors.length) return false; });
      t += a.t; if (a.won || a.state !== "over" || ++lost > 2) break;
      await G.run(2.6); G.click("#go"); for (let i = 0; i < 80 && !G.ev("LVL.on && state === 'play'"); i++) await G.run(0.1);
    }
    ok(name + ": τελειώνει την πίστα", a.won && lost < 2 && !G.stats.errors.length, t.toFixed(0) + " s, δύναμη " + uses + " φορές, ξανά " + lost + ", ζωή που χάθηκε " + a.hurt.toFixed(2) + " " + (G.stats.errors[0] || "") + (a.won ? "" : " στόχος " + a.i + " " + a.x.toFixed(1) + "," + a.z.toFixed(1)));
  }
};
(async () => {
  if (process.argv[2] !== "ήρωες") await rules();
  if (process.argv[2] !== "κανόνες") await heroes();
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
