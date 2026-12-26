// Το σώμα του παίκτη: κρατά απόσταση από τοίχους και σκάλες, και κανένα πέρασμα δεν έχει κλείσει.
// node tools/sim/body.test.js   (THREE_DIR=φάκελος του three r128)
const boot = require("./boot.js");
let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + x + "]"); };
const start = async () => { const G = boot({ patch: [] }); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click(G.$("dCont") ? "#dCont" : "#dNew"); await G.run(0.5); G.ev("if (INT.on) endIntro()"); await G.run(0.5); return G; };
const calm = "state='play';hurt=0;st='out';tm=1e9;santa.visible=false;AW.length=0;scareT=blackT=1e9;pwT=musT=1e9;manualT=99;";
// περπατά από το a προς το b (και στα ενδιάμεσα σημεία) με τον μοχλό· γυρίζει πού κατέληξε
const walk = async (G, P, lv, extra) => {
  G.ev(`lvl='${lv || "down"}';climb=false;jy=0;vy=0;onR=0;PL.set(${P[0][0]},lvl==='up'?IY:0,${P[0][1]});STICK.on=true;STICK.x=0;STICK.y=1`);
  for (const q of P.slice(1)) for (let i = 0; i < 90; i++) {
    if (G.ev(`Math.hypot(PL.x-(${q[0]}),PL.z-(${q[1]}))`) < 0.35) break;
    G.ev(`${calm}${extra || ""}camYaw=Math.atan2(${q[0]}-PL.x,${q[1]}-PL.z)`);
    await G.run(0.1);
  }
  G.ev("STICK.on=false");
  return [G.ev("PL.x"), G.ev("PL.z")].map((v) => +v.toFixed(2));
};
const at = (p, q, r) => Math.hypot(p[0] - q[0], p[1] - q[1]) < (r || 0.6);
(async () => {
  let G = await start(), p;
  G.ev("TK.s=8;WS.open=true;ROOMS.forEach((r)=>r.open=true)"); await G.run(3);
  p = await walk(G, [[-3, 4], [-3, 12]]); ok("τοίχος του εξώστη: μένει μπροστά του", p[1] < 7.35, p);
  p = await walk(G, [[9, 4], [9, 12]]); ok("σκάλα του εξώστη: δεν μπαίνει μέσα της", p[1] < 7.26 && p[1] > 7.1, p);
  p = await walk(G, [[6, -7], [6, -3]]); ok("καρέκλα τραπεζαρίας: σταματά πριν από αυτήν", p[1] < -4.95, p);
  p = await walk(G, [[9, -32], [9, -38], [0, -44], [-15, -44], [-15, -57], [-18.2, -57]]); ok("εργαστήριο: φτάνει ως τα αριστερά, χωρίς να πεταχτεί αλλού", at(p, [-18.2, -57]), p);
  p = await walk(G, [[9, -38], [9, -32]]); ok("εργαστήριο: βγαίνει ξανά στην αίθουσα", at(p, [9, -32]), p);
  p = await walk(G, [[-12, -8], [-20, -8], [-45, -8], [-70, -8]]); ok("αίθουσα τεράτων: ανοιχτός δρόμος ως το τέλος", at(p, [-70, -8]), p);
  p = await walk(G, [[-40, -8], [-12, -8]]); ok("αίθουσα τεράτων: και πίσω", at(p, [-12, -8]), p);
  p = await walk(G, [[0, 12], [0, 6]], "up"); ok("κουπαστή: μισό μέτρο απόσταση", p[1] > 8.4, p);
  for (const [i, r] of [[19, -1], [28, -1], [24, 1], [33, 1]].entries()) { p = await walk(G, [[13, 11.3], [16, 11.3], [r[0], 11.5], [r[0], 11.5 + r[1] * 3.4]], "up"); ok("δωμάτιο " + (i + 1) + ": μπαίνει", at(p, [r[0], 11.5 + r[1] * 3.4]), p); }
  p = await walk(G, [[24, 14.9], [24, 11.5], [13, 11.3]], "up"); ok("δωμάτιο: βγαίνει ξανά στον εξώστη", at(p, [13, 11.3]), p);
  // σωλήνας πάνω από την εξώπορτα: βγαίνει στη σκάλα δίπλα της, όχι μπροστά στην πόρτα
  G.ev("lvl='up';startPipe(1,14.2,-1,1)"); await G.run(0.2); G.ev(calm + "pipeToWall()"); await G.run(1.2);
  p = [G.ev("cx"), G.ev("LAD.S[0]")]; ok("από τον σωλήνα στη σκάλα", Math.abs(p[0] - p[1]) < 0.02 && G.ev("cWall && cw === 'S'"), p);
  G.ev("cy=WTOP;STICK.on=true;STICK.x=0;STICK.y=1"); for (let i = 0; i < 15 && !G.ev("cPipe"); i++) { G.ev(calm); await G.run(0.1); }
  p = G.ev("cPipe"); G.ev("STICK.on=false"); ok("και από τη σκάλα ξανά στον σωλήνα", p, p);
  G = await start(); G.ev("startPrison();PRI.vt=PRI.gt=1e9;TLK.on=false;PRI.free=PRI.key=true"); await G.run(1);
  const pr = "PRI.vt=PRI.gt=1e9;TLK.on=false;PRI.vph=0;";
  for (const [n, P] of [["κελί → διάδρομος → αίθουσα", [[-3.5, -201], [0, -201], [0, -188]]], ["αναρρωτήριο", [[-10, -184.6], [-17.5, -184.6], [-10, -184.6]]], ["γραφείο", [[10, -184.6], [16.5, -184.6], [10, -184.6]]], ["εργοστάσιο", [[0, -174], [0, -162], [0, -174]]]]) { p = await walk(G, P, "down", pr); ok("φυλακή: " + n, at(p, P[P.length - 1]), p); }
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
