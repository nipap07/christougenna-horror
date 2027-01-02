// Βόρειος Πόλος: σκάλα του εξώστη, καταραμένα δώρα, κελί και επιθεώρηση, Στρατηγός χωρίς ρολόι, λιγότερα πρόσωπα.
// node tools/sim/pole.test.js [σκάλα|δώρα|κελί|στρατηγός|παλιό]   (THREE_DIR=φάκελος του three r128)
// Τρέχει το πραγματικό παιχνίδι με εικονικό ρολόι, 60 βήματα το δευτερόλεπτο.
const boot = require("./boot.js");
const only = process.argv[2];
let bad = 0;
const errs = [];
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + (Array.isArray(x) ? x.join(", ") : x === undefined ? "" : x) + "]"); };
const GW = [["js/13b-guide.js", "    const t = POW.hold ? null : esc ? (esc.up ? null : esc) : playing ? way(target()) : null;", "    const t = POW.hold ? null : esc ? (esc.up ? null : esc) : playing ? way(target()) : null; GUIDE.now = t;"]];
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
  // πιο κοντά στον σωλήνα, με στόχο προς τη στοίβα: από τον σωλήνα (Πέτρος, 2/1). Στόχος εδώ ο πίνακας του ρεύματος, στο (-14, -18)
  const at = async (x, z, more) => { G.ev(calm + `TK.s=7;PW.off=true;CARRY=null;lvl='up';climb=cWall=cPipe=false;jy=0;PL.set(${x},IY,${z});${more || ""}`); await G.run(0.1); return G.J("GUIDE.now"); };
  g = await at(2, 12.6); ok("δίπλα στη σκάλα του σωλήνα: δείχνει πρώτα τη σκάλα, προς τα πάνω", g.ic === "🪜 ⬆️" && g.up && Math.abs(g.x - 1.9) < 0.01, JSON.stringify(g));
  g = await at(1.9, 13.4, "climb=cWall=true;cw='S';cx=1.9;cy=6;cAbv=cUp=true"); ok("  πάνω στη σκάλα: το στόμιο", g.ic === "🕳" && g.x === 0 && g.at > 9, JSON.stringify(g));
  g = await at(0, 5, "climb=cPipe=true;pax=1;pu=5;pdir=-1;pside=1"); ok("  μέσα στον σωλήνα: η στοίβα απ' όπου κατεβαίνει", g.ic === "🪜 ⬇️" && g.dn && g.at > 9 && g.z < -15, JSON.stringify(g));
  // κανείς πάνω από το ταβάνι (Πέτρος, 2/1): σιδερένιες σκάλες ως την κορυφή, και άλμα πάνω από έπιπλο
  for (const [x, z, top] of [[-45, -11.3, 6], [-45, -4.7, 6], [0, -69.3, 5], [-19.3, -52.5, 5]]) {
    G.ev(calm + `TK.s=7;PW.off=false;lvl='down';climb=cWall=cPipe=false;jy=vy=0;PL.set(${x},0,${z});tryClimb();gwStep(9,1,0)`);
    ok("σκάλα στο " + x + "," + z + ": το κεφάλι μένει κάτω από το ταβάνι", G.ev("climb&&cw==='G'") && G.ev("PL.y") + 2.2 <= top && G.ev("PL.y") > 2.5 && G.ev("outReach()"), G.ev("PL.y"));
    G.ev("letGo();climb=cWall=false;jy=vy=0");
  }
  G.ev(calm + "lvl='up';climb=cWall=cPipe=false;PL.set(26.5,IY,11.5);jy=0.001;vy=7.2"); let hi = 0; for (let i = 0; i < 30; i++) { G.ev(calm); await G.run(0.033); hi = Math.max(hi, G.ev("jy")); }
  ok("άλμα στον διάδρομο: κάτω από το ταβάνι των 3 μέτρων", hi > 0.5 && hi <= 0.96, hi);
  g = await at(9, 10); ok("  δίπλα στη σκάλα του εξώστη: η σκάλα", g.ic === "🪜" && g.dn, JSON.stringify(g));
  done(G);
};

T["δώρα"] = async () => {
  const G = await start();
  G.ev("var WH=0;{const p=VOICE.play;VOICE.play=function(k){if(k==='whisper')WH++;return p.apply(this,arguments)}}");
  // σημάδι μόνο στα καταραμένα, από κοντά
  G.ev("TK.s=3;reset();lvl='down';TK.s=3;kills=0");
  let lit = 0, wrong = 0, right = 0, far = 0, shake = [0, 0];
  const cu = G.J("CU");
  for (let i = 0; i < 5; i++) {
    G.ev(`var A${i}=Math.atan2(gifts[${i}].position.z-TZ,gifts[${i}].position.x-TX)`);
    let mx = 0;
    for (let f = 0; f < 200; f++) { G.ev(calm + `lvl='down';climb=false;jy=vy=0;PL.set(TX+Math.cos(A${i})*6.4,0,TZ+Math.sin(A${i})*6.4)`); G.frame(); mx = Math.max(mx, G.ev(`Math.abs(gifts[${i}].rotation.z)`)); if (G.ev(`gifts.some((g,k)=>!CU[k]&&(POLE.at[k]||g.rotation.z))`)) wrong++; }
    shake[cu[i]] = Math.max(shake[cu[i]], mx); if (cu[i] && G.ev(`POLE.at[${i}]`) && mx > 0.03) right++; if (cu[i] && G.ev("POLE.breath.some((s)=>s.visible&&s.material.opacity>0.3)")) lit++;
  }
  ok("τρέμουν ακριβώς τα δύο καταραμένα", right === 2 && !wrong && lit === 2 && shake[0] === 0, [cu.join(""), "τρέμουλο " + shake[1].toFixed(3), "λάθος " + wrong]);
  ok("ψιθυρίζουν", G.ev("WH") > 2, G.ev("WH"));
  for (let f = 0; f < 60; f++) { G.ev(calm + "PL.set(0,0,5)"); G.frame(); } far = G.ev("POLE.at.some(Boolean)||POLE.breath.some((s)=>s.visible)"); ok("από μακριά δεν φαίνεται τίποτα", !far, far);
  // ο Στρατηγός τα επισκέπτεται σε κάθε του είσοδο, από όποια πόρτα κι αν μπει
  let vis = 0, n = 0, stuck = 0; const near = {};
  let steps = 0, inOb = 0;
  for (let k = 0; k < 14; k++) {
    G.ev(quiet + "lvl='up';climb=false;jy=0;PL.set(24,IY,11.5);AL=null;st='out';tm=0;TK.s=3");
    let ok1 = false, t = 0, solid = 0;
    for (; t < 3600; t++) { G.ev("hurt=0;scareT=blackT=1e9"); G.frame(); if (G.ev("POLE.look>0")) { ok1 = true; near[G.ev("POLE.li")] = 1; } if (G.ev("st==='in'&&evzObs(santa.position.x,santa.position.z)>0")) solid++; if (t > 60 && G.ev("st") === "out") break; }
    steps += t; inOb += solid;
    n++; if (ok1) vis++; if (t >= 3600) stuck++;
  }
  ok("ο Στρατηγός πηγαίνει εκεί κάθε φορά που μπαίνει", vis === n && !stuck, [vis + "/" + n, "δώρα " + Object.keys(near).join("+")]);
  ok("  χωρίς να περνά μέσα από έπιπλα", inOb / steps < 0.02, inOb + " από " + steps + " καρέ");
  ok("  και στα δύο, όχι σε άλλα", Object.keys(near).length === 2 && Object.keys(near).every((i) => cu[i]), Object.keys(near));
  // το παίρνει όποτε θέλει: με τον Στρατηγό έξω, μέσα, πάνω από το δώρο
  const c2 = [0, 1, 2, 3, 4].filter((i) => cu[i]);
  const take = async (i) => { const g0 = G.ev("got"); G.ev(`lvl='down';climb=false;jy=0;PL.set(TX+Math.cos(A${i})*4.73,0,TZ+Math.sin(A${i})*4.73);var CUR=0;{const c=curse;curse=function(){CUR++;return c.apply(this,arguments)}}`); await G.run(0.1); return G.ev(`got===${g0}+1&&!gifts[${i}].visible&&CUR>0`); };
  G.ev(calm + "PW.off=false"); ok("το παίρνει όταν λείπει ο Στρατηγός, με την κατάρα του", await take(c2[0]), c2[0]);
  G.ev(quiet + "PW.off=false;state='play';lvl='up';PL.set(24,IY,11.5);AL=null;st='out';tm=0"); for (let t = 0; t < 3000 && !G.ev("POLE.look>0"); t++) { G.ev("hurt=0"); G.frame(); }
  const w = G.ev("POLE.li"); ok("μόνο το δεύτερο τον τραβά τώρα", w === c2[1], w);
  ok("  και παίρνεται ακόμη κι ενώ στέκεται από πάνω του", await take(c2[1]), c2[1]);
  G.ev(quiet + "PW.off=false;state='play';lvl='up';PL.set(24,IY,11.5);AL=null;st='out';tm=0"); let any = 0; for (let t = 0; t < 1500; t++) { G.ev("hurt=0"); G.frame(); if (G.ev("POLE.to>=0||POLE.look>0")) any++; } ok("όταν τα πάρει και τα δύο, δεν τον τραβά τίποτα", !any, any);
  G.ev("TK.s=3;kills=4;got=0;elves.forEach((e)=>(e.dead=e.rescued=true));CARRY=null;PW.off=false;mbSt=0;gifts.forEach((g)=>g.visible=true);lvl='down';PL.set(0,0,5);st='out';tm=1e9;santa.visible=false"); await G.run(0.2); ok("ο οδηγός κρατά τη σειρά του (πρώτα το αρκουδάκι)", G.J("GUIDE.now").ic === "gift:1", G.J("GUIDE.now").ic);
  done(G);
};

T["κελί"] = async () => {
  const G = await start();
  // παίζει το κελί· hide(n): κρύβει την μπάρα στην επιθεώρηση n;
  const run = async (hide) => {
    G.ev("startPrison()"); G.ev("var IN=0,TALKS=0;"); const L = [];
    let ph = -1, t0 = 0, bent = 0, n = 0, wait = 99, dur = [], open = 0, minWarn = 99, hurt = 0, heard = 0, vis = 0;
    for (let f = 0; f < 60 * 300; f++) {
      const s = G.J("[PRI.vph,PRI.bb,PRI.free,TLK.on,PRI.hold,POLE.cell,santa.visible,hurt,PRI.g.some((f)=>Math.abs(f.g.position.z+201)<7)]"), now = f / 60;
      hurt = Math.max(hurt, s[7]);
      if (s[0] !== ph) { if (s[0] === 5) { n++; t0 = now; if (bent) { L.push("επιθεώρηση " + (now - bent).toFixed(2) + "″ μετά"); } heard = now; } if (s[0] === 6 && t0) dur.push(+(now - t0).toFixed(1)); ph = s[0]; }
      if (s[5] && s[0] === 1 && !vis) vis = now;
      if (s[5] && s[0] === 2 && vis) { minWarn = Math.min(minWarn, now - bent); vis = 0; }
      if (s[2]) { open = now; break; }
      if (s[3]) { if (f % 60 === 0) G.ev("advanceDlg()"); }
      else if (!s[4]) { G.ev("PL.set(PRI.tp[0]+0.4,0,PRI.tp[1]+0.5);prGrab()"); }
      else if (s[0] === 5 || s[0] === 1) { if (s[5]) G.ev(hide(n) ? "PL.set(POLE.B[0],0,POLE.B[1])" : "PL.set(-4,0,-200)"); }
      else if (s[0] === 0 && !s[8] && f % 30 === 0) { G.ev("PL.set(-2.6,0,-201);prGrab()"); if (G.ev("PRI.bb") === 1 && s[1] === 0) bent = now; }
      G.frame();
    }
    return { n, dur, open, L, minWarn: +minWarn.toFixed(1), hurt, tries: G.ev("POLE.tries") };
  };
  let r = await run(() => true);
  ok("την κρύβει: μία επιθεώρηση και μετά η δεύτερη μπάρα", r.open > 0 && r.n === 1 && r.tries === 1 && !r.hurt, JSON.stringify(r));
  const d1 = r.dur[0];
  ok("  έρχεται αμέσως μετά τον θόρυβο", /^επιθεώρηση 0\.[01]/.test(r.L[0]), r.L[0]);
  r = await run((n) => n > 1);
  ok("δεν την κρύβει: ισιώνει, ξαναρχίζει μία φορά, χωρίς χαμένη ζωή", r.open > 0 && r.n === 2 && r.tries === 2 && !r.hurt, JSON.stringify(r));
  ok("  η δεύτερη φορά είναι πιο σύντομη", r.dur[1] < r.dur[0] * 0.8, r.dur);
  r = await run(() => false);
  ok("δεν την κρύβει ποτέ: δεν εγκλωβίζεται", r.open > 0 && r.n === 2 && !r.hurt, JSON.stringify(r));
  ok("  χρόνος από τον θόρυβο ως το βλέμμα", r.minWarn > 5, r.minWarn + "″");
  // προλαβαίνει με τα πόδια, από την πιο μακρινή γωνιά, και ο οδηγός δείχνει πού
  G.ev("startPrison();PRI.hold=true;PRI.g.forEach((f,i)=>f.g.position.set(i?-10:0,0,i?-177.7:-187));PL.set(-2.6,0,-201)"); G.frame(); G.ev("bendBar();PL.set(-3.9,0,-199.75)"); await G.run(0.1);
  const g = G.J("GUIDE.now"); ok("ο οδηγός δείχνει πού να σταθεί", g.ic === "🫣" && Math.abs(g.x + 2.5) < 0.01, JSON.stringify(g));
  let t = 0; for (; t < 600 && !G.ev("POLE.hides()"); t++) { G.ev("camYaw=Math.atan2(POLE.B[0]-PL.x,POLE.B[1]-PL.z);manualT=99;STICK.on=true;STICK.x=0;STICK.y=1"); G.frame(); } G.ev("STICK.on=false"); G.frame();
  ok("  φτάνει περπατώντας πολύ πριν από το βλέμμα", t < 150 && [1, 5].includes(G.ev("PRI.vph")), (t / 60).toFixed(1) + "″"); ok("  και τότε το σημάδι γίνεται ✔", G.J("GUIDE.now").ic === "✔️", G.J("GUIDE.now").ic);
  done(G);
};

T["στρατηγός"] = async () => {
  const G = await start();
  G.ev("var LG=[];{const s0=GUIDE.say;GUIDE.say=function(t){if(/has left/.test(t))LG.push('gone');return s0.apply(this,arguments)};const n0=snd;snd=function(f,d,ty){if(f===92&&ty==='square')LG.push('shut');return n0.apply(this,arguments)}}");
  const gaps = { 1: [], 2: [] }, fakes = [], warn = []; let unread = 0, seenOut = 0, noisy = 0, badDoor = 0;
  for (let night = 1; night <= 5; night++) {
    // ο παίκτης κάθεται στον εξώστη· 6 λεπτά κάθε νύχτα
    G.ev(quiet + `dif=${night};reset();dif=${night};tStart=performance.now();TK.s=${night > 1 ? 10 : 3};state='play';lvl='up';PL.set(4,IY,12.5);LG.length=0`);
    let last = 0, was = "out", nf = 0, inT = 0, fk = false, lastDoor = "", outAt = 0;
    for (let f = 0; f < 60 * 360; f++) {
      if (f % 20 === 0) G.ev(quiet + "scareT=blackT=1e9;PL.set(4,IY,12.5)");
      G.frame();
      const s = G.J("[st,santa.position.x,!!POLE.fake,santa.visible,door[0],LG]"), now = f / 60;
      if (s[0] === "enter" && was === "out") { if (last) gaps[night > 1 ? 2 : 1].push(+(now - last).toFixed(1)); last = inT = now; if (now - outAt < 5 && outAt && s[4] === lastDoor) badDoor++; }
      if (inT && Math.abs(s[1]) < 14) { warn.push(+(now - inT).toFixed(2)); inT = 0; }
      if (s[2] && !fk) { nf++; G.ev("LG.length=0"); }
      if (s[2] && fk) { if (s[5].length) noisy++; if (!s[3] || G.ev("POLE.eyes.filter((q)=>q.visible&&q.material.opacity>0.9).length") !== 2) unread++; }
      if (s[0] === "out" && was === "leave") { outAt = now; lastDoor = s[4]; if (!s[5].includes("gone") || !s[5].includes("shut")) seenOut++; G.ev("LG.length=0"); }
      fk = s[2]; was = s[0];
    }
    fakes.push(nf);
  }
  const st = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length + " είσοδοι: " + b[0] + " / " + b[b.length >> 1] + " / " + b[b.length - 1] + "″"; };
  ok("νύχτα 1: όπως πριν, σταθερός", Math.max(...gaps[1]) < 60, st(gaps[1]));
  ok("από τη νύχτα 2: όχι πια ρολόι (μικρότερο / μεσαίο / μεγαλύτερο)", Math.max(...gaps[2]) - Math.min(...gaps[2]) > 25, st(gaps[2]));
  ok("η προειδοποίηση δεν είναι ποτέ μικρότερη από πριν", Math.min(...warn) >= 3 / (1.9 * 1.48) - 0.05, [Math.min(...warn), Math.max(...warn)]);
  ok("αν ξαναμπεί αμέσως, έρχεται από την άλλη πόρτα", !badDoor, badDoor);
  ok("ψεύτικη έξοδος: ποτέ τη νύχτα 1, το πολύ μία κάθε νύχτα", fakes[0] === 0 && Math.max(...fakes) === 1, fakes.join(""));
  ok("  χωρίς ήχο πόρτας και χωρίς σήμα, με μάτια που φέγγουν", !unread && !noisy, [unread, noisy]);
  ok("αληθινή έξοδος: πάντα και ήχος και σήμα", !seenOut, seenOut);
  // μικρά πρόσωπα: ίδια αφορμή κάθε 25″ για 20 λεπτά
  G.ev("var FC=0,FD=0;{const s0=screamSnd;screamSnd=function(b){if(!b)FC++;return s0.apply(this,arguments)}}");
  G.ev(calm + "lvl='up';PL.set(4,IY,12.5)"); for (let i = 0; i < 48; i++) { G.ev(calm + "scareT=blackT=1e9;scareCd=0;maybeScare(1,0)"); await G.run(25); }
  const c = G.ev("FC"); ok("τα τυχαία μικρά πρόσωπα πέφτουν γύρω στο ένα τρίτο", c >= 9 && c <= 18, c + " από 48 αφορμές");
  G.ev("FC=0;lvl='down';PL.set(-30,0,-8);scareCd=0;maybeScare(1,1)"); G.frame(); await G.run(1); G.ev("scareCd=0;maybeScare(1,1)"); ok("η αίθουσα των τεράτων μένει ίδια", G.ev("FC") === 2, G.ev("FC"));
  done(G);
};
T["παλιό"] = async () => {
  // αποθήκευση από την προηγούμενη έκδοση, σε κάθε βήμα της ιστορίας
  const pl = (chap) => JSON.stringify({ active: "p1", list: [{ id: "p1", name: "A", best: 0, last: 0, games: 1, chap, hist: [], keys: {} }] });
  let n = 0, fail = [];
  for (const s of [1, 3, 4, 7, 10, 11, 12, 13, 14, 16, 17, 19, "φυλακή", "τέλος"]) {
    const chap = s === "φυλακή" ? 1 : s === "τέλος" ? 2 : 0, v = chap ? 19 : s;
    const store = new Map([["sg_players", pl(chap)], ["sg_ck", JSON.stringify({ s: v, d: v > 10 ? 3 : v > 3 ? 2 : 1, k: [1, 1, 1, 0], r: [true, v > 5, v > 8, false], n: [v > 2, v > 6, v > 9, false, false, false, v > 9], g: v > 16 ? 5 : 0, l: [0, 1, 2, 3, 4].map(() => v === 16), w: v > 14 })]]);
    const G = await start(store); await G.run(6);
    const r = G.J("[TK.s,PRI.on,state,PRI.bb]"), good = r[2] === "play" && (chap === 1 ? r[1] : chap === 2 ? r[0] === 22 : r[0] >= v);
    if (good && !G.stats.errors.length) n++; else fail.push(s + ":" + r); done(G);
  }
  ok("παλιές αποθηκεύσεις φορτώνουν από κάθε σημείο", !fail.length, n + "/14 " + fail.join(" "));
};

(async () => {
  for (const k in T) if (!only || only === k) { console.log("— " + k); await T[k](); }
  ok("κανένα σφάλμα στον κώδικα", !errs.length, errs.slice(0, 2).join(" | ") || 0);
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
