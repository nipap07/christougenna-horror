// Βόρειος Πόλος: σκάλα του εξώστη, καταραμένα δώρα, κελί και επιθεώρηση, Στρατηγός χωρίς ρολόι, λιγότερα πρόσωπα.
// node tools/sim/pole.test.js [σκάλα|δώρα|κελί|στρατηγός|παλιό]   (THREE_DIR=φάκελος του three r128)
// Τρέχει το πραγματικό παιχνίδι με εικονικό ρολόι, 60 βήματα το δευτερόλεπτο.
const boot = require("./boot.js");
const only = process.argv[2];
let bad = 0;
const errs = [];
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + (Array.isArray(x) ? x.join(", ") : x === undefined ? "" : x) + "]"); };
const GW = [["js/13b-guide.js", "    const t = playing ? way(target()) : null;", "    const t = playing ? way(target()) : null; GUIDE.now = t;"]];
const start = async (store) => { const G = boot({ patch: GW, store }); G.J = (s) => JSON.parse(G.ev("JSON.stringify(" + s + ")")); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click(G.$("dCont") ? "#dCont" : "#dNew"); await G.run(0.5); G.ev("if (INT.on) endIntro()"); await G.run(0.5); return G; };
const done = (G) => errs.push(...G.stats.errors);
const quiet = "hurt=0;AW.forEach(HALL.free);AW.length=0;SUM.q=[];WATCH.next=1e9;pwT=musT=1e9;";
const calm = quiet + "st='out';tm=1e9;santa.visible=false;";
const T = {};

T["σκάλα"] = async () => {
  const G = await start();
  G.ev("TK.s=4");
  // σώμα (ακτίνα 0,25) μέσα σε κάγκελο, ορθοστάτη ή τοίχο του εξώστη;
  G.ev(`var INW=()=>{const x=PL.x,y=PL.y,z=PL.z,l=LAD.F.find((q)=>Math.abs(q-x)<1.2);
    if(z>7.6&&z<8.35){ if(y<IY-0.02&&z>7.75)return 'τοίχος'; if(y<IY+0.85&&(l===undefined||Math.abs(x-l)>0.14))return 'κάγκελα '+x.toFixed(2); if(y<IY-0.02)return 'σκάλα'; } return ''}`);
  const pass = async (n, l, how) => {
    // από τον εξώστη κάτω, και πάλι πάνω
    let hit = "", hi = 9, t = 0, step = 0;
    const watch = () => { const w = G.ev("INW()"); if (w) hit = w; const d = G.ev("(()=>{const d=Math.hypot(PL.x-(window.qx??PL.x),PL.y-(window.qy??PL.y),PL.z-(window.qz??PL.z));window.qx=PL.x;window.qy=PL.y;window.qz=PL.z;return d})()"); step = Math.max(step, d); };
    G.ev(calm + `delete window.qx;delete window.qy;delete window.qz;lvl='up';climb=cWall=cPipe=false;onR=0;jy=vy=0;LAD.over=null;keys.KeyW=keys.KeyS=false;hurt=0`);
    if (how === "run") {
      G.ev(`PL.set(${l + 0.6},IY,12.4);camYaw=Math.atan2(${l}-PL.x,8.6-PL.z);manualT=99;STICK.on=true;STICK.x=0;STICK.y=1;keys.KeyW=true`);
      for (let i = 0; i < 200 && G.ev("PL.z") > 9.0; i++) { G.ev(calm); G.frame(); watch(); }
    } else G.ev(`PL.set(${l - 0.8},IY,8.9)`);
    if (how === "chase") G.ev("santa.visible=true;santa.position.set(" + l + ",0,-2);st='chase';GN.lost=0");
    const can = G.ev("LAD.can()");
    const c = how === "chase" ? "hurt=0;AW.forEach(HALL.free);AW.length=0;SUM.q=[];st='chase';GN.lost=0;" : calm;
    G.ev("tryClimb()");
    if (how !== "run") G.ev("keys.KeyS=true"); // όποιος τρέχει κρατά τον μοχλό μπροστά: κατεβαίνει έτσι κι αλλιώς
    for (; t < 900 && (G.ev("climb") || t < 3); t++) { G.ev(how === "chase" ? "hurt=0;st='chase';GN.lost=0;AW.forEach((f)=>f.g.position.set(12,0,-30))" : c); G.frame(); watch(); if (t === 60) hi = G.ev("climb&&cw==='F'&&lvl==='down'"); }
    const e = G.J("[lvl,climb,jy,+PL.y.toFixed(2),+hurt.toFixed(2)]");
    ok("κατεβαίνει, " + n, can && hi === true && e[0] === "down" && !e[1] && e[3] === 0 && e[4] === 0, [(t / 60).toFixed(1) + "″", ...e]);
    ok("  χωρίς να περάσει μέσα από κάτι, χωρίς πήδημα θέσης", !hit && step < 0.16, [hit || "καθαρό", "μέγιστο βήμα " + step.toFixed(3)]);
    // πάνω
    G.ev(calm + `PL.set(${l},0,7.2);manualT=0;` + "keys.KeyS=false;STICK.on=false;keys.KeyW=false;delete window.qx;delete window.qy;delete window.qz"); G.frame();
    if (how === "chase") G.ev("santa.visible=true;st='chase'");
    hit = ""; step = 0; G.ev("tryClimb()"); G.frame(); G.ev("delete window.qx;delete window.qy;delete window.qz;keys.KeyW=true");
    for (t = 0; t < 900 && G.ev("lvl") === "down"; t++) { G.ev(how === "chase" ? "hurt=0;st='chase';GN.lost=0;AW.forEach((f)=>f.g.position.set(12,0,-30))" : calm); G.frame(); watch(); }
    G.ev("keys.KeyW=false"); G.frame();
    const u = G.J("[lvl,climb,+PL.y.toFixed(2),+PL.z.toFixed(2)]");
    ok("  και ξανανεβαίνει", u[0] === "up" && !u[1] && u[2] === 4.2 && u[3] > 8.4 && !hit && step < 0.16, [(t / 60).toFixed(1) + "″", ...u, hit || "καθαρό", step.toFixed(3)]);
  };
  for (const l of [9, -9]) { await pass("από στάση, σκάλα " + l, l, "stand"); await pass("τρέχοντας, σκάλα " + l, l, "run"); await pass("με κυνηγητό, σκάλα " + l, l, "chase"); }
  // αλλάζει γνώμη στη μέση, αφήνεται, πιάνει στον αέρα
  G.ev(calm + "lvl='up';climb=cWall=false;jy=vy=0;PL.set(9,IY,8.8);tryClimb()"); await G.run(1); G.ev("keys.KeyS=true"); await G.run(0.6); G.ev("keys.KeyS=false;keys.KeyW=true"); await G.run(1.6); G.ev("keys.KeyW=false");
  ok("αλλάζει γνώμη στη μέση και ξαναβγαίνει πάνω", G.ev("lvl==='up'&&!climb&&Math.abs(PL.y-IY)<0.01"), G.J("[lvl,climb,PL.y,PL.z]"));
  G.ev(calm + "PL.set(9,IY,8.8);jy=0.5;vy=2;tryClimb()"); await G.run(1.2); ok("πιάνει τη σκάλα και μέσα σε άλμα", G.ev("climb&&cw==='F'&&Math.abs(cy-IY)<0.01"), G.ev("cy"));
  G.ev("letGo()"); await G.run(1.5); ok("όποιος αφήνεται πέφτει, όπως πριν", G.ev("!climb&&lvl==='down'&&PL.y===0&&hurt>0.2"), G.ev("hurt"));
  // αλλού στον εξώστη: σβηστό
  let lit = 0; for (let x = -12; x < 14; x += 0.5) for (const z of [8.5, 9, 9.6, 11]) { G.ev(`lvl='up';climb=false;jy=0;PL.set(${x},IY,${z})`); if (G.ev("LAD.can()") && !(Math.abs(Math.abs(x) - 9) < 1.1 && z < 9.5) && !G.ev("PL.z<BE+0.8&&Math.abs(PL.x-TX)<0.8")) lit++; }
  ok("χωρίς σκάλα δίπλα το Climb μένει σβηστό", lit === 0, lit);
  G.ev("lvl='up';climb=false;jy=0;hurt=0;PL.set(3,IY,8.8);tryClimb()"); ok("  και δεν κάνει τίποτα", !G.ev("climb") && G.ev("PL.x") === 3);
  // κουπαστή: με περπάτημα δεν πέφτει κανείς από το άνοιγμα
  G.ev("PL.set(9,IY,10);camYaw=Math.PI;manualT=99;STICK.on=true;STICK.x=0;STICK.y=1"); for (let i = 0; i < 20; i++) { G.ev(calm + "manualT=99"); await G.run(0.1); } G.ev("STICK.on=false");
  ok("περπατώντας δεν πέφτει από το άνοιγμα", G.ev("lvl==='up'&&PL.z>8.4"), G.ev("PL.z"));
  // οδηγός
  G.ev(calm + "TK.s=7;PL.set(12,IY,11.3)"); await G.run(0.2); let g = G.J("GUIDE.now"); ok("οδηγός: από τον όροφο δείχνει τη σκάλα", g.ic === "🪜" && g.dn && Math.abs(g.x) === 9, JSON.stringify(g));
  G.ev("lvl='down';PL.set(9,0,5)"); await G.run(0.2); g = G.J("GUIDE.now"); ok("  και στο ισόγειο τον στόχο", g.ic === "🔑", g.ic);
  done(G);
};

(async () => {
  for (const k in T) if (!only || only === k) { console.log("— " + k); await T[k](); }
  ok("κανένα σφάλμα στον κώδικα", !errs.length, errs.slice(0, 2).join(" | ") || 0);
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
