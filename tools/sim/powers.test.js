// Ιδιότητες των ηρώων (js/34-powers.js), με εικονικό ρολόι 60 βημάτων το δευτερόλεπτο.
// node tools/sim/powers.test.js [κουμπί|creature|τέσσερα|priest|butcher|doctor|leap|leap2|fire|general|θάνατος|φύλακας|mythic|τοίχοι|πίστες2|ρεκόρ]   (THREE_DIR=φάκελος του three r128)
const boot = require("./boot.js"), { open } = require("./levels-bot.js");
const only = process.argv[2];
let bad = 0;
const errs = [];
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + (x === undefined ? "" : typeof x === "string" ? x : JSON.stringify(x)) + "]"); };
const quiet = "pwT=musT=scareT=blackT=1e9;WATCH.on=false;WATCH.g.visible=false;WATCH.next=1e9;dr.t=1e9;";
const calm = quiet + "st='out';tm=1e9;santa.visible=false;AW.forEach(HALL.free);AW.length=0;SUM.q=[];hurt=0;";
const J = (G) => (G.J = (s) => JSON.parse(G.ev("JSON.stringify(" + s + ")")), G);
// οι αριθμοί εδώ είναι του Level 5, το 100% (js/33b1-grow.js). GL=1 node tools/sim/powers.test.js πίστες2: οι πίστες με τον πιο αδύναμο
const grown = (G) => G.ev(`PLAYERS.cur().gl=Object.fromEntries(Object.keys(SG_FORM.all).map((k)=>[k.replace(/2$/,""),${process.env.GL || 5}]))`);
const start = async (form, store) => { // PLAYERS mercy: η χάρη του πρώτου πιασίματος έχει ήδη δοθεί, εδώ ελέγχονται οι κανόνες μετά από αυτήν (js/34c-first.js, first.test.js)
  const G = J(boot({ patch: [], store })); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click(G.$("dCont") ? "#dCont" : "#dNew"); await G.run(0.5);
  G.ev(`if (INT.on) endIntro();PLAYERS.cur().mercy=1;SHOCK.go=()=>-1`); grown(G); G.ev(`SG_FORM.set('${form}')`); // το τυχαίο ξάφνιασμα κλειδώνει το κουμπί για μια στιγμή, όπως πρέπει
  await G.run(0.6); G.ev(calm + "lvl='down';jy=vy=0;PL.set(9,0,-6);camYaw=Math.PI;manualT=1e9"); await G.run(0.1); return G;
};
const level = async (id, form, i, x, z) => { const G = J(await open(id)); grown(G); G.ev(`SG_FORM.set('${form}')`); if (i !== undefined) G.ev(`LVL.i=${i};LVL.objs.slice(0,${i}).forEach((q)=>{q.pts.forEach((p)=>p.got=true);q.o.gives&&LVL.keys.add(q.o.gives)})`); if (x !== undefined) G.ev(`PL.set(${x},0,${z}+400)`); await G.run(0.5); return G; };
const tap = (G) => G.$("bPw").dispatchEvent({ type: "pointerdown", pointerId: 9, pointerType: "touch", clientX: 0, clientY: 0, preventDefault() {} });
const walk = (G, a) => G.ev(`camYaw=${a};manualT=1e9;STICK.on=true;STICK.x=0;STICK.y=1`), stand = (G) => G.ev("STICK.on=false;STICK.x=STICK.y=0;MOVE.k=0");
const done = (G) => errs.push(...G.stats.errors);
// κύκλος με τα πόδια γύρω από το σημείο όπου στέκεται, ώσπου να κλείσει, και πίσω στη μέση
const ring = async (G, r, keep) => {
  const [x, z] = G.J("[PL.x,PL.z]");
  G.ev("POW.oil.length=0");
  for (let k = 0; k <= 26; k++) { const a = (k / 24) * 6.283; for (let n = 0; n < 5; n++) { G.ev((keep || "") + `PL.x=${x}+Math.cos(${a - 0.26 + (n + 1) * 0.0524})*${r};PL.z=${z}+Math.sin(${a - 0.26 + (n + 1) * 0.0524})*${r}`); G.frame(); } }
  // το λάδι που πέφτει στον δρόμο προς τη μέση δεν πειράζει
  for (let n = 1; n <= 12; n++) { G.ev((keep || "") + `PL.x+=(${x}-PL.x)*${n / 12};PL.z+=(${z}-PL.z)*${n / 12}`); G.frame(); }
  return [x, z];
};
const T = {};

T["κουμπί"] = async () => {
  const G = await start("survivor");
  const shown = {};
  for (const f of G.J("Object.keys(SG_FORM.all)")) { G.ev(`SG_FORM.set('${f}')`); await G.run(0.1); shown[f] = G.ev("$('bPw').style.display") === "flex"; }
  const yes = Object.keys(shown).filter((k) => shown[k]).sort().join();
  ok("κουμπί μόνο όπου υπάρχει ενεργή ιδιότητα", yes === "archiereas,archiereas2,giatros,giatros2,nutcracker,nutcracker2,plasma,plasma2,santa,santa2,shade,shade2,thermastis,thermastis2", yes);
  ok("POWERS: εικόνα για κάθε ήρωα με ιδιότητα, και για τον Butcher", G.ev("Object.keys(POWERS).length===16&&Object.values(POWERS).every((p)=>/^<svg/.test(p.i))&&!POWERS.survivor&&!POWERS.elf&&!POWERS.reindeer"), G.J("Object.keys(POWERS)"));
  // σελίδα του παίκτη (js/33c-heroes.js)
  { const Q = J(boot({ patch: [] })); await Q.run(0.5); Q.click("#bApp"); Q.click("#aTabs [data-t=f]"); const got = []; for (const k of ["survivor", "shade", "santa", "nutcracker", "giatros", "archiereas", "chasapis", "thermastis", "plasma"]) { Q.click(`[data-f=${k}]`); if (Q.D.document.querySelector("#aForms .pw svg")) got.push(k); Q.click("#aForms .hB"); } ok("η εικόνα της ιδιότητας φαίνεται στη σελίδα του παίκτη", got.join() === "shade,santa,nutcracker,giatros,archiereas,chasapis,thermastis,plasma", got); done(Q); }
  G.ev("SG_FORM.set('survivor')"); await G.run(0.1); tap(G); await G.run(0.2); ok("χωρίς ιδιότητα δεν γίνεται τίποτα", G.ev("POW.log.length===0&&POW.pace()===1&&POW.wd(1)===1"), "");
  G.ev("SG_FORM.set('plasma');startPrison()"); await G.run(1.2); ok("στο κελί φαίνεται", G.ev("$('bPw').style.display") === "flex", "");
  done(G);
};

T["creature"] = async () => {
  const G = await start("plasma");
  const speed = async () => { G.ev(calm + "PL.set(9,0,-6)"); walk(G, Math.PI); await G.run(0.4); const a = G.J("[PL.x,PL.z]"); await G.run(1); const b = G.J("[PL.x,PL.z]"); stand(G); return +Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(2); };
  const v0 = await speed(); tap(G); const v1 = await speed();
  ok("τρέχει 1,65 φορές πιο γρήγορα", Math.abs(v0 - 4.2) < 0.1 && Math.abs(v1 - 6.93) < 0.15, [v0, v1]);
  let t = 1.4; while (G.ev("POW.on>0") && t < 9) { await G.run(0.1); t += 0.1; } ok("για έξι δευτερόλεπτα", Math.abs(t - 6) < 0.3, t.toFixed(1));
  const v2 = await speed(); ok("μετά γυρίζει στο κανονικό", Math.abs(v2 - 4.2) < 0.1, v2);
  tap(G); ok("στην αναμονή δεν ξανανάβει", G.ev("POW.on") === 0 && G.ev("POW.cd") > 30, G.ev("POW.cd"));
  // παύση
  const c0 = G.ev("POW.cd"); G.click("#exBtn"); await G.run(5); ok("στην παύση η αναμονή στέκεται", G.ev("state") === "paused" && Math.abs(G.ev("POW.cd") - c0) < 0.1, [c0, G.ev("POW.cd")]); G.ev("document.getElementById('pause').lastChild.onclick()"); await G.run(0.2);
  G.ev(calm); let w = 0; while (G.ev("POW.cd>0") && w < 60) { G.ev(calm); await G.run(0.5); w += 0.5; } ok("ξαναγεμίζει σε 35 δευτερόλεπτα", Math.abs(w + 1.6 - 35) < 1.5, w);
  // αρχική και πίσω
  tap(G); await G.run(0.5); G.click("#exBtn"); await G.run(0.2); const o0 = G.ev("POW.on"); G.click("#hm"); await G.run(3); G.click("#bPlay"); await G.run(0.2);
  ok("Home και πίσω: συνεχίζει από εκεί που ήταν", G.ev("state") === "play" && o0 - G.ev("POW.on") < 0.5 && G.ev("POW.on") > 3, [o0, G.ev("POW.on"), G.ev("state")]);
  // θάνατος και καινούργιο ξεκίνημα
  G.ev("finish(false)"); await G.run(2); ok("όταν χάσει σταματά", G.ev("POW.on") === 0 && G.ev("POW.pace()") === 1, ""); G.ev("$('go').onclick()"); await G.run(0.5); ok("και το επόμενο ξεκίνημα τη βρίσκει έτοιμη", G.ev("state==='play'&&POW.cd===0"), G.J("[state,POW.cd]"));
  G.ev(calm + "POW.cd=0;SHOCK.on=true;SHOCK.t=0;SHOCK.kind=3;SHOCK.dark=1"); tap(G); ok("την ώρα του ξαφνιάσματος δεν ανάβει και δεν ξοδεύεται", G.ev("POW.on===0&&POW.cd===0"), ""); G.ev("SHOCK.stop()");
  // αλλαγή τόπου
  G.ev(calm); tap(G); await G.run(0.3); G.ev("startPrison()"); await G.run(1); ok("αλλαγή τόπου: σταματά, και μένει σε αναμονή", G.ev("POW.on") === 0 && G.ev("POW.cd") > 30, G.ev("POW.cd"));
  done(G);
};

T["τέσσερα"] = async () => {
  // τα αληθινά μοντέλα και ο αληθινός σκελετός: πατήματα, ύψη, πέρασμα, και το κατοικίδιο έξω από το σώμα
  const M = require("./pets-motion.js");
  for (const girl of [0, 1]) {
    const G = J(await M.load(girl)), who = girl ? "γυναίκα" : "άντρας"; G.ctx.PETMclock = () => { G.clock.now += 1000 / 60; };
    for (const form of ["plasma", "plasma2"]) {
      G.ev(`HUMAN.setForm("${form}");crouchAmt=atk=0;PRI.on=INT.on=false;climb=cPipe=false;jy=vy=0;var FR0=BODY.free;BODY.free=()=>true;
        var QT=(sp,n,skip)=>{const I=PETM.I,B=I.bones,v=new THREE.Vector3(),o={slip:0,low:9,head:0,back:0,jump:0,knife:0},pv={};let lh=null;for(let i=0;i<n;i++){player.position.z+=sp/60;PETMclock();HUMAN.tick(1/60,sp>0);player.updateMatrixWorld(true);
          const hy=B.Head.getWorldPosition(v).y;if(lh!==null)o.jump=Math.max(o.jump,Math.abs(hy-lh));lh=hy;if(i<skip)continue;o.head=Math.max(o.head,hy);o.fwd=v.z-player.position.z;if(knife.visible)o.knife++;
          QUAD.limb.forEach((L,j)=>{const e=B[["foot_l","foot_r","hand_l","hand_r"][j]].getWorldPosition(v);if(L.down&&pv[j]&&pv[j][2])o.slip=Math.max(o.slip,Math.hypot(e.x-pv[j][0],e.z-pv[j][1]));pv[j]=[e.x,e.z,L.down]});
          ["middle_04_leaf_l","middle_04_leaf_r","ball_l","ball_r"].forEach((q)=>B[q]&&(o.low=Math.min(o.low,B[q].getWorldPosition(v).y)))}return o}`);
      G.ev("player.position.set(-6,0,2);player.rotation.set(0,0,0);POW.fast=false"); G.ev("QT(4.2,60,0)");
      const V = form === "plasma" ? 6.93 : 7.28; G.ev("POW.fast=true"); const T0 = G.J(`QT(${V},30,29)`), R = G.J(`QT(${V},240,30)`), W = G.J("QT(2,240,60)"), S = G.J("QT(0,120,60)");
      const n = who + ", " + form + ": ";
      const y4 = G.ev("PETM.I.bones.Head.getWorldPosition(new THREE.Vector3()).y"); G.ev("HUMAN.tick(0,false);player.updateMatrixWorld(true)"); ok(n + "όταν ο χρόνος στέκεται (δτ = 0) μένει στη στάση του", Math.abs(G.ev("PETM.I.bones.Head.getWorldPosition(new THREE.Vector3()).y") - y4) < 0.02, y4);
      ok(n + "κατεβαίνει ομαλά στα τέσσερα", G.ev("QUAD.w") === 1 && T0.jump < 0.13, "μεγαλύτερο βήμα κεφαλιού " + T0.jump.toFixed(3) + " μ. ανά καρέ");
      ok(n + "χαμηλά, με το κεφάλι μέσα στο σώμα που σταματά στους τοίχους", R.head < 1.15 && R.fwd < 0.5, [R.head, R.fwd].map((v) => +v.toFixed(2)));
      ok(n + "ό,τι πατά μένει στη θέση του", R.slip < 0.055 && W.slip < 0.02 && S.slip < 0.01, "ανά καρέ: τρέξιμο " + (R.slip * 100).toFixed(1) + ", αργά " + (W.slip * 100).toFixed(1) + ", ακίνητος " + (S.slip * 100).toFixed(1) + " εκ.");
      ok(n + "δεν χώνεται στο πάτωμα", Math.min(R.low, W.low, S.low) > -0.07, [R.low, W.low, S.low].map((v) => +v.toFixed(3)));
      ok(n + "το όπλο δεν φαίνεται", !R.knife && !S.knife, "");
      G.ev("POW.fast=false"); const E = G.J("QT(4.2,40,39)"); ok(n + "ξανασηκώνεται ομαλά, με το όπλο στο χέρι", G.ev("QUAD.w===0&&knife.visible") && E.jump < 0.13 && E.head > 1.3, E.jump.toFixed(3));
      for (const [id, r] of M.run(G, form, { eye: 10, gap: 3, act: [["όρθιος", 0.5, "climb=cPipe=cWall=false;jy=vy=0;go(0)"], ["στα τέσσερα", 3, `POW.fast=true;go(${V})`], ["αργά στα τέσσερα", 2, "go(2)"], ["ξανά όρθιος", 0.8, "POW.fast=false;go(3.6)"]] })) {
        const s = M.sum(r); ok(n + id + " έξω από το σώμα" + (id === "spider" ? "" : ", όρθιο"), s.ins === 0 && (id === "spider" || (s.hit < 0.02 && s.up < 12)), "ακουμπά " + (s.hit * 100).toFixed(1) + "%, κλίση " + s.up.toFixed(1) + "°");
      }
      G.ev("BODY.free=FR0");
    }
    done(G);
  }
};

T["priest"] = async () => {
  let G = await start("archiereas");
  // κυνηγητό με όλα τα τέρατα γύρω του
  G.ev(quiet + "TK.s=14;PL.set(9,0,-14);santa.visible=true;santa.position.set(6,0,-24);st='in';tm=9;startChase();SUM.q=[];awT=40;for(let k=0;k<4;k++){const f=HALL.mk(k,9+Math.cos(k*1.5)*3.4,-14+Math.sin(k*1.5)*3.4);f.gd=true;AW.push(f)}WATCH.g.position.set(12,0,-12);WATCH.g.visible=WATCH.on=true;WATCH.t=5;elves.forEach((e)=>(e.wait=0))");
  await G.run(0.05); tap(G); await G.run(0.05);
  const snap = "[...AW.map((f)=>f.g),santa,WATCH.g,...elves.map((e)=>e.g)].map((g)=>[g.position.x,g.position.y,g.position.z,g.rotation.y])", a = G.ev("JSON.stringify(" + snap + ")"), c0 = G.J("[tm,awT,hurt,bat,GN.lost]"), run0 = G.ev("PLAYERS.cur().run.pole.t");
  ok("ο χρόνος σταμάτησε", G.ev("POW.stop"), "");
  G.ev("var LTR=0;later(()=>LTR=1,500)");
  // περνά μέσα από τα παγωμένα τέρατα· όσα ακουμπά τα παραμερίζει (js/20c), γι' αυτό πρώτα ακίνητος
  await G.run(2); const b = G.ev("JSON.stringify(" + snap + ")"), c1 = G.J("[tm,awT,hurt,bat,GN.lost]");
  ok("Στρατηγός, τέρατα, Σκιά και εργάτες ακίνητοι", a === b, a === b ? "" : [a.slice(0, 200), b.slice(0, 200)]); ok("χρονόμετρα, ζωή και μπαταρία σταματημένα", JSON.stringify(c0) === JSON.stringify(c1) && !G.ev("LTR"), [c0, c1]);
  ok("το ρολόι της αποστολής συνεχίζει", G.ev("PLAYERS.cur().run.pole.t") - run0 > 1.8, G.ev("PLAYERS.cur().run.pole.t") - run0);
  const p0 = G.ev("PL.z"); walk(G, 0); await G.run(1.5); stand(G); ok("ο παίκτης κινείται ανάμεσά τους χωρίς να τον πιάσουν", G.ev("state") === "play" && G.ev("PL.z") - p0 > 4, [G.ev("state"), G.ev("PL.z") - p0]);
  await G.run(0.6); ok("ξαναρχίζει μετά από τέσσερα", !G.ev("POW.stop") && G.ev("LTR") === 0, ""); G.ev("hurt=0"); await G.run(0.6); ok("και το κυνηγητό συνεχίζει", G.ev("state!=='play'||AW.some((f)=>Math.hypot(f.g.position.x-9,f.g.position.z+14)<9)") && G.ev("JSON.stringify(" + snap + ")") !== b, "");
  ok("αναμονή ενός λεπτού", G.ev("POW.cd") > 58, G.ev("POW.cd"));
  // βόμβα
  G.ev("state='play';hurt=0;" + calm + "startHome()"); await G.run(1); G.ev("POW.cd=0"); const d0 = G.ev("P8.dl-performance.now()"); tap(G); await G.run(3); const d1 = G.ev("P8.dl-performance.now()"); ok("η βόμβα περιμένει", d0 - d1 < 120, [d0, d1]);
  G.ev("finish(false)"); await G.run(0.2); ok("αν χάσει μέσα στο πάγωμα, ο χρόνος ελευθερώνεται", !G.ev("POW.stop") && G.ev("POW.wd(1)") === 1, "");
  done(G);
  // φυλακή, στον συναγερμό
  G = await start("archiereas"); G.ev("startPrison();PRI.free=true;PRI.hold=true;PRI.gp=0"); await G.run(1.2); G.ev("PL.set(0,0,-186);santa.visible=true;santa.position.set(0,0,-180);alarmStart()"); await G.run(0.3); tap(G); await G.run(0.05);
  const s = "[santa,...PRI.g.map((f)=>f.g),...PRI.st.map((q)=>q.f.g)].map((g)=>[g.position.x,g.position.z])", q0 = G.ev("JSON.stringify(" + s + ")"); await G.run(3); ok("φυλακή: φρουροί και Imposter παγωμένοι, δεν τον αρπάζουν", G.ev("JSON.stringify(" + s + ")") === q0 && G.ev("PL.z") === -186, G.ev("PL.z")); done(G);
  // πίστες
  for (const [id, i, x, z] of [["lapland", 6, 0, 3], ["iceland", 4, 6, 10], ["greenland", 0, 0, 60], ["alaska", 5, -8, -8], ["siberia", 3, 0, 46]]) {
    G = await level(id, "archiereas", i, x, z); G.ev("hurt=0.2;LVL.foes.forEach((f)=>{f.g.visible=true;f.g.position.set(PL.x+0.8,f.g.position.y,PL.z+0.4)})"); tap(G); await G.run(0.05);
    const q = "[hurt,LVL.noise>-1,FEAR.t,LVL.foes.map((f)=>[f.g.position.x,f.g.position.z])]", a1 = G.ev("JSON.stringify(" + q + ")"); await G.run(3.5); ok(id + ": τέρας, κρύο και κανόνες της πίστας παγωμένα, χωρίς χτύπημα", G.ev("POW.stop") && G.ev("JSON.stringify(" + q + ")") === a1, a1); await G.run(1); ok("  και ξαναρχίζουν", G.ev("FEAR.t") > JSON.parse(a1)[2] + 0.3, ""); done(G);
  }
};

T["butcher"] = async () => {
  let G = await start("chasapis");
  G.ev(calm + "PL.set(9,0,-6)"); walk(G, Math.PI); await G.run(0.4); const a = G.ev("PL.z"); await G.run(1); const v = a - G.ev("PL.z"); stand(G);
  ok("περπατά λίγο πιο αργά", Math.abs(v - 3.78) < 0.1, v.toFixed(2)); ok("ζωή 200, χωρίς κουμπί", G.$("hpn").textContent === "200" && G.ev("$('bPw').style.display") === "none", G.$("hpn").textContent);
  const grab = (gd) => G.ev(quiet + `st=${gd ? "'chase'" : "'out'"};GN.target=[PL.x,PL.z];santa.visible=${gd};santa.position.set(-9,0,-25);awT=40;{const f=HALL.mk(1,PL.x+1,PL.z);f.gd=${gd};AW.push(f)}`);
  G.ev("PL.set(9,0,-14)"); grab(true); await G.run(0.2); ok("τον πιάνουν: χάνει 90 και μένει όρθιος", G.ev("state") === "play" && Math.abs(G.ev("hurt") - 0.45) < 0.01 && G.$("hpn").textContent === "110", [G.ev("hurt"), G.$("hpn").textContent]);
  await G.run(2.5); ok("  τρία δευτερόλεπτα για να φύγει", G.ev("state") === "play" && Math.abs(G.ev("hurt") - 0.45) < 0.01, G.ev("POW.grace")); await G.run(1.5); ok("  τη δεύτερη φορά του μένουν 20", G.ev("state") === "play" && Math.abs(G.ev("hurt") - 0.9) < 0.01, G.ev("hurt")); await G.run(3); ok("  την τρίτη χάνει", G.ev("state") === "over", G.ev("hurt"));
  G.ev("$('go').onclick()"); await G.run(0.5); G.ev(calm + "lvl='down';jy=vy=0;PL.set(9,0,-14);camYaw=0;hurt=0.55"); grab(false); G.ev("hurt=0.55"); await G.run(0.6); ok("αν του μένουν λιγότερα από 90, πεθαίνει αμέσως", G.ev("state") === "over", G.ev("hurt"));
  G.ev("$('go').onclick()"); await G.run(0.5); G.ev(calm + "lvl='down';jy=vy=0;PL.set(9,0,-14)"); G.ev("WATCH.g.visible=WATCH.on=true;WATCH.t=3;WATCH.g.position.set(9.9,0,-14)"); await G.run(0.1); ok("η Σκιά του κόβει 25 από τις 200", Math.abs(G.ev("hurt") - 0.125) < 0.01, G.ev("hurt"));
  G.ev("SG_FORM.set('chasapis2')"); await G.run(0.1); ok("η σκοτεινή μορφή έχει την ίδια", G.ev("POW.two"), ""); done(G);
  G = await start("survivor"); G.ev("PL.set(9,0,-14)"); G.ev(quiet + "st='out';awT=40;{const f=HALL.mk(1,PL.x+1,PL.z);f.gd=false;AW.push(f)};camYaw=Math.PI"); await G.run(1); ok("όλοι οι άλλοι: 90, και μένουν με 10", G.ev("state") === "play" && G.$("hpn").textContent === "10", G.$("hpn").textContent); await G.run(1.8); ok("  τρία δευτερόλεπτα για να φύγουν", G.ev("state") === "play", G.ev("hurt")); await G.run(1.5); ok("  και το δεύτερο τους σκοτώνει", G.ev("state") === "over", ""); done(G);
  G = await level("lapland", "chasapis", 6, 0, 3); G.ev("hurt=0;POW.two&&0;{const f=LVL.foes[1];f.g.visible=true;f.cool=0;f.un=9;f.gaze=0;f.g.position.set(PL.x,0,PL.z+0.9);camYaw=Math.PI}"); await G.run(0.1); const h = G.ev("hurt"); ok("Λαπωνία: χτύπημα 25 από 200", Math.abs(h - 0.125) < 0.01, h); done(G);
};

T["doctor"] = async () => {
  let G = await start("giatros");
  const put = "PL.set(9,0,-6);camYaw=Math.PI;manualT=1e9;pitch=0.1;st='in';tm=5;santa.visible=true;santa.position.set(9,0,-16);santa.rotation.y=Math.PI;seen=0;hurt=0;AL=null;";
  G.ev(calm); await G.run(0.3); ok("χωρίς Στρατηγό το κουμπί είναι σβηστό", !G.ev("POW.can()"), ""); tap(G); ok("  και δεν ξοδεύεται", G.ev("POW.cd") === 0, "");
  G.ev(put); await G.run(0.3); G.ev("cam.updateMatrixWorld(true)"); ok("ο κύκλος ανάβει όταν τον σημαδεύει", G.$("pwAim").className === "on hit", G.$("pwAim").className); tap(G); await G.run(0.8);
  ok("τον πέτυχε", G.J("POW.log").includes("hit") && G.ev("POW.wound") === 1, G.J("POW.log")); const z0 = G.ev("santa.position.z"); await G.run(0.4); ok("τρεκλίζει για λίγο", G.ev("santa.position.z") === z0, "");
  let out = 0; for (let t = 0; t < 60 && !out; t++) { G.ev(quiet + "seen=0;hurt=0;PL.set(9,IY,12.5);lvl='up'"); await G.run(0.5); if (G.ev("st") === "out") out = G.ev("tm"); } ok("φεύγει, και αργεί πολύ να ξαναφανεί (κανονικά 8 έως 13 δευτ.)", out > 75, out.toFixed(1));
  // αστοχία
  G.ev("POW.cd=0;lvl='down';" + put + "camYaw=Math.PI+0.9"); await G.run(0.4); G.ev("camYaw=Math.PI+0.9"); await G.run(0.5); tap(G); await G.run(1.2); ok("αστοχεί όταν δεν σημαδεύει, με μικρή αναμονή", G.ev("POW.wound") === 0 && G.ev("POW.cd") < 15 && G.ev("POW.cd") > 10, G.ev("POW.cd"));
  G.ev(calm + "TK.s=12;POW.wound=1"); ok("στο βήμα όπου η ιστορία τον περιμένει δεν αργεί", G.ev("POW.away()") === 0, ""); done(G);
  G = await start("giatros"); G.ev("startPrison();PRI.free=true;PRI.gp=0"); await G.run(1.2); G.ev("PL.set(0,0,-184);camYaw=0;manualT=1e9;santa.visible=true;santa.position.set(0,0,-175);santa.rotation.y=0;alarmStart();PRI.st.forEach((q)=>q.f.g.visible=false)"); await G.run(0.25); G.ev("cam.updateMatrixWorld(true)"); tap(G); await G.run(0.8); ok("φυλακή: σημαδεύει το ρομπότ στον συναγερμό", G.ev("POW.wound") === 1, G.J("[POW.log,PRI.vph]")); G.ev("PL.set(-3.5,0,-201);PRI.alT=6"); for (let i = 0; i < 40 && G.ev("PRI.vph") !== 0; i++) await G.run(0.5); ok("  και η επόμενη επιθεώρηση αργεί", G.ev("PRI.vt") > 70, G.ev("PRI.vt")); done(G);
  for (const [id, i, x, z, f] of [["lapland", 6, 0, 3, 1], ["iceland", 4, 6, 10, 0]]) {
    G = await level(id, "giatros", i, x, z); const at = G.J(`(()=>{for(let a=0;a<6.28;a+=.2){const x=PL.x+Math.sin(a)*4,z=PL.z-400+Math.cos(a)*4;if(LVL.walk(x,z,.4)&&FEAR.nav.clear(x,z,PL.x,PL.z-400,.1))return[x,z,a]}})()`);
    G.ev(`LVL.foes.forEach((f)=>f.g.visible=false);{const f=LVL.foes[${f}];f.cool=0;f.g.visible=true;f.wait=0;f.gaze=f.un=0;f.g.position.set(${at[0]},0,${at[1]}+400)};camYaw=${at[2]};manualT=1e9`); for (let k = 0; k < 36; k++) { G.ev(`{const f=LVL.foes[${f}];f.g.visible=true;f.gaze=0;f.g.position.set(${at[0]},0,${at[1]}+400)}`); G.frame(); } /* μένει εκεί όσο σημαδεύει */ G.ev("cam.updateMatrixWorld(true)"); tap(G); await G.run(0.8);
    ok(id + ": το τέρας της πίστας φεύγει για πολύ", G.J("POW.log").includes("hit") && (id === "lapland" ? G.ev(`!LVL.foes[${f}].g.visible&&LVL.foes[${f}].wait>25`) : G.ev(`LVL.foes[${f}].cool>20`)), G.J(`[POW.log,LVL.foes[${f}].wait,LVL.foes[${f}].cool]`)); done(G);
  }
};

const LEAP = (form, cap, hi, wait) => async () => {
  // Ο ελεγκτής είναι ανεξάρτητος: βάδισμα με τους κανόνες του παιχνιδιού (πλέγμα 25 εκ.) από την αρχή σε όλο τον προσβάσιμο χώρο.
  const FLOOD = `var FL_=(ok,x0,z0,g,max)=>{const k=(i,j)=>i+","+j,S=new Set([k(0,0)]),Q=[[0,0]];for(let h=0;h<Q.length&&h<max;h++){const[i,j]=Q[h],x=x0+i*g,z=z0+j*g;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=k(i+u,j+v);if(S.has(n)||!ok(x,z,x+u*g,z+v*g))continue;S.add(n);Q.push([i+u,j+v])}}
    return{n:S.size,Q,hit:(x,z)=>{const a=Math.round((x-x0)/g),b=Math.round((z-z0)/g);return S.has(k(a,b))&&Math.hypot(x0+a*g-x,z0+b*g-z)<.09},has:(x,z)=>{const a=Math.round((x-x0)/g),b=Math.round((z-z0)/g);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)if(S.has(k(a+u,b+v)))return true;return false}}};
    // στενό πέρασμα που το πλέγμα των 25 εκ. δεν το πιάνει: βάδισμα από το σημείο προς τα πίσω, με βήμα 8 εκ., ώσπου να βρει τον χώρο
    var BACK_=(ok,x0,z0)=>{const k=(i,j)=>i+","+j,S=new Set([k(0,0)]),Q=[[0,0]];for(let h=0;h<Q.length&&h<6000;h++){const[i,j]=Q[h],x=x0+i*.08,z=z0+j*.08;if(FLD.hit(x,z))return true;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=k(i+u,j+v);if(S.has(n)||!ok(x,z,x+u*.08,z+v*.08))continue;S.add(n);Q.push([i+u,j+v])}}return false};`;
  let all = 0, far = [], G;
  const batch = async (name, n, setup, okS, y, reset) => {
    G.ev(FLOOD + "SHOCK.go=()=>-1;SHOCK.stop();" + setup); const cells = G.ev(`(OK_=(ax,az,x,z)=>{${okS}},onR=0,jy=0,FLD=FL_(OK_,PL.x,PL.z,0.25,60000)).n`); let real = 0, why = ""; let badN = 0, w = "", long = 0, over = 0;
    for (let i = 0; i < n * 3 && real < n; i++) {
      // σημείο στην τύχη μέσα στον χώρο που πατιέται, κατεύθυνση στην τύχη
      G.ev(`{${reset || ""};const q=FLD.Q[Math.floor(Math.random()*FLD.Q.length)],x=${"FLX"}+q[0]*.25,z=FLZ+q[1]*.25;PL.set(x,${y},z);jy=vy=0;hurt=0;climb=false;onR=0;crouchAmt=0;player.rotation.y=Math.random()*6.283;MOVE.k=0;STICK.on=false;POW.cd=0;POW.jump=null;POW.air=false;LV0=lvl}`);
      G.frame(); const a = G.J("[PL.x,PL.z]"); if (!G.ev("POW.use()")) { why = G.J("[state,TLK.on,AMB.on,+$('fade').style.opacity,P8.end,PRI.kp,jy,vy,onR,climb,LVL.on&&LVL.lock,SHOCK.on,PRI.vph,PRI.done,hurt]"); continue; } real++;
      let t = 0; for (; t < 150 && G.ev("!!POW.jump"); t++) { G.ev(reset || ""); G.frame(); }
      const e = G.J("[PL.x,PL.z,jy,lvl===LV0,state,climb,FLD.has(PL.x,PL.z)||BACK_(OK_,PL.x,PL.z),onR]"), d = Math.hypot(e[0] - a[0], e[1] - a[1]); all++; far.push(d); if (d > 3) long++;
      G.frame(); const s = G.J("[PL.x,PL.z]"), slip = Math.hypot(s[0] - e[0], s[1] - e[1]); // αν το σημείο δεν ήταν καλό, το δίχτυ ασφαλείας θα τον μετακινούσε
      if (e[2] !== 0 || !e[3] || e[4] !== "play" || e[5] || !e[6] || e[7] || slip > 0.03 || d > cap) { badN++; w = JSON.stringify([a, e, +slip.toFixed(3)]); } void over;
    }
    ok(name + ": πάντα σε πάτωμα όπου φτάνει και με τα πόδια", !badN && cells > 60 && real > n * 0.8, real + " άλματα, " + cells + " κελιά, " + long + " πάνω από 3 μ. " + w + (real < n * 0.8 ? JSON.stringify(why) : ""));
  };
  const HK = "const X=PL.x,Z=PL.z;PL.x=ax;PL.z=az;const r=homeFree(x,z,0);PL.x=X;PL.z=Z;return r";
  G = await start(form); const R = calm + "manualT=1e9";
  G.ev("var OK_,FLD,LV0,FLX,FLZ;frontDoorStep=()=>{}"); // η εξώπορτα βγάζει στην αυλή όποιον την πλησιάσει, και με τα πόδια
  await batch("αίθουσα (κλειδωμένο εργαστήριο και δυτική αίθουσα)", 160, "WS.open=false;TK.s=0;dif=1;HALL.on=false;lvl='down';PL.set(FLX=9,0,FLZ=-6);", HK, 0, R);
  ok("  δεν πέρασε ποτέ στο εργαστήριο", G.ev("PL.z>ZN"), "");
  await batch("εξώστης και διάδρομος, κλειδωμένα δωμάτια", 130, "lvl='up';ROOMS.forEach((r)=>r.open=false);PL.set(FLX=4,IY,FLZ=12.5);", HK, "IY", R + ";TK.s=0");
  await batch("διάδρομος με ανοιχτά δωμάτια", 60, "lvl='up';ROOMS.forEach((r)=>r.open=true);PL.set(FLX=22,IY,FLZ=11.5);", HK, "IY", R);
  await batch("εργαστήριο", 110, "lvl='down';TK.s=15;TK.talk=true;WS.open=true;PL.set(FLX=9,0,FLZ=-40);", HK, 0, R + ";TLK.on=false");
  done(G);
  G = await start(form); G.ev("startPrison();PRI.free=true;var OK_,FLD,LV0,FLX,FLZ"); await G.run(1.2);
  const PK = "return prOK(x,z,0.3)&&!prBlk(x,z,0.3)", PR = "PRI.gp=99;PRI.vt=1e9;PRI.gt=1e9;PRI.gsI=99;PRI.vph=0;santa.visible=false;PRI.g.forEach((f)=>f.g.visible=false);TLK.on=false;PRI.pr.forEach((p)=>p.g.visible=false)";
  await batch("φυλακή χωρίς κλειδί", 150, "PL.set(FLX=0,0,FLZ=-197);PRI.key=false;", PK, 0, PR); ok("  δεν πέρασε ποτέ στο εργοστάσιο ή σε κλειστό κελί", !G.ev("PRI.fac") && G.ev("Math.abs(PL.x)<22"), "");
  await batch("εργοστάσιο", 90, "PRI.key=true;PL.set(FLX=0,0,FLZ=-160);enterFactory();", PK + "&&z>-170.2", 0, PR + ";PRI.lever=true"); done(G);
  G = await start(form); G.ev("startPrison()"); await G.run(1.2); ok("μέσα στο κελί δεν γίνεται άλμα", !G.ev("POW.use()"), ""); done(G);
  for (const [id, i] of [["lapland", 0], ["lapland", 9], ["iceland", 0], ["iceland", 8], ["greenland", 0], ["greenland", 11], ["siberia", 0], ["siberia", 11]]) {
    G = await level(id, form, i); G.ev("var OK_,FLD,LV0,FLX,FLZ;FEAR.step=()=>{}");
    if (id === "greenland" && i) G.ev("LVL.d.exit={x:999,z:999};LVL.d.links=[];PL.set(46,0,413)");
    if (id === "lapland" && i) G.ev("PL.set(0,0,403)"); if (id === "iceland" && i) G.ev("PL.set(6,0,403)"); await G.run(0.3);
    await batch(id + ", στόχος " + i, 90, "FLX=PL.x;FLZ=PL.z;", "return LVL.body(x,z-400)", 0, "manualT=1e9;LVL.foes.forEach((f)=>f.g.visible=false)"); done(G);
  }
  const m = far.slice().sort((a, b) => a - b); console.log("   σύνολο " + all + " άλματα, μεσαίο " + m[m.length >> 1].toFixed(1) + " μ., μεγαλύτερο " + m[m.length - 1].toFixed(1) + " μ.");
  // το άλμα μοιάζει με άλμα, και σώζει
  G = await start(form); G.ev(calm + "PL.set(9,0,-7);player.rotation.y=Math.PI;camYaw=Math.PI"); await G.run(0.1); tap(G); let top = 0, dip = 0, t = 0; for (; t < 200 && G.ev("!!POW.jump"); t++) { G.frame(); top = Math.max(top, G.ev("jy")); dip = Math.max(dip, G.ev("crouchAmt")); } ok("μαζεύεται, πετάει ψηλά, πέφτει βαριά", Math.abs(top - hi) < 0.05 && dip > 0.6 && t > 70, [top.toFixed(2) + " μ.", (t / 60).toFixed(2) + "″"]); ok("αναμονή " + wait + " δευτερολέπτων", G.ev("POW.cd") > wait - 1 && G.ev("POW.cd") <= wait, G.ev("POW.cd"));
  G.ev(quiet + "POW.cd=0;PL.set(9,0,-7);player.rotation.y=Math.PI;st='chase';santa.visible=true;santa.position.set(-9,0,-25);awT=40;{const f=HALL.mk(1,9,-9.6);f.gd=true;AW.push(f)}GN.target=[9,-7]"); G.ev("POW.use()"); for (t = 0; t < 70; t++) G.frame(); ok("πηδά πάνω από το τέρας που του κλείνει τον δρόμο", G.ev("state") === "play" && G.ev("PL.z") < -11, G.J("[state,PL.z]"));
  G.ev("finish(false)"); await G.run(0.3); ok("θάνατος στη μέση: το άλμα σβήνει", !G.ev("POW.jump") && !G.ev("POW.air"), ""); done(G);
};
T["leap"] = LEAP("nutcracker", 8.7, 3.8, 20);
T["leap2"] = LEAP("nutcracker2", 10.8, 4.75, 15); // Mythic: ψηλότερα και μακρύτερα, με τον ίδιο ελεγκτή

T["fire"] = async () => {
  let G = await start("thermastis");
  const hold = async (name, foes, keep, sec) => {
    // όσο καίει: κανείς μέσα στον κύκλο, κανένα χτύπημα
    const h0 = G.ev("hurt"), c = G.J("[PL.x,PL.z]"); let inn = 0, close = 99, t = 0; tap(G); const lit = G.ev("POW.burn");
    for (; t < sec * 60 && G.ev("POW.burn>0"); t++) { G.ev(keep || ""); G.frame(); for (const q of G.J(foes)) { const d = Math.hypot(q[0] - c[0], q[1] - c[1]); close = Math.min(close, d); if (d < 1.2) inn++; } if (G.ev("state") !== "play") break; }
    ok(name + ": ασφαλής όσο καίει (" + (t / 60).toFixed(1) + "″)", lit === 8 && !inn && G.ev("state") === "play" && G.ev("hurt") <= h0 + 0.002 && t > 470, "πιο κοντά " + close.toFixed(2) + " μ., " + G.ev("state") + ", ζωή " + G.ev("hurt").toFixed(2)); return close;
  };
  G.ev(quiet + "PL.set(8,0,-22)"); await ring(G, 1.25, calm); ok("το λάδι έχει όριο", G.ev("POW.oil.length") <= 24 && G.ev("POW.oil.length") > 14, G.ev("POW.oil.length"));
  G.ev(quiet + "TK.s=14;santa.visible=true;santa.position.set(4,0,-30);st='chase';GN.lost=0;GN.target=[PL.x,PL.z];awT=60;AW.length=0;for(let k=0;k<6;k++){const f=HALL.mk(k,8+Math.cos(k)*4.5,-22+Math.sin(k)*4.5);f.gd=k<4;AW.push(f)}WATCH.g.position.set(12,0,-20);WATCH.g.visible=WATCH.on=true;WATCH.t=5");
  const c0 = await hold("σπίτι, έξι τέρατα και Σκιά", "[...AW.map((f)=>f.g),WATCH.g,santa].filter((g)=>g.visible).map((g)=>[g.position.x,g.position.z])", "st='chase';GN.lost=0;GN.target=[PL.x,PL.z];scareT=1e9;awT=60;camYaw+=0.01", 9); ok("  φτάνουν ως τη φωτιά και τριγυρίζουν", c0 < 2.4, c0);
  for (let i = 0; i < 300 && G.ev("state") === "play"; i++) { G.ev("st='chase';GN.lost=0;GN.target=[PL.x,PL.z];awT=60"); G.frame(); } ok("  μόλις σβήσει συνεχίζουν: κανείς δεν κόλλησε", G.ev("state") === "over", ""); ok("  και τίποτα δεν μένει αναμμένο", G.ev("POW.burn") === 0 && G.ev("scene.children.filter((o)=>o.isPointLight&&o.color.getHex()===0xff7a2a).every((l)=>l.intensity===0)"), "");
  // γραμμή στη μέση: την παρακάμπτουν
  G.ev("$('go').onclick()"); await G.run(0.5); G.ev(calm + "lvl='down';jy=vy=0;POW.cd=0;PL.set(6,0,-20)"); walk(G, Math.PI / 2); for (let i = 0; i < 90; i++) { G.ev(calm); G.frame(); } stand(G); G.ev("PL.set(9,0,-17)"); G.frame(); G.ev(quiet + "POW.oil=POW.oil.filter((q)=>q.z<-19);st='chase';santa.visible=true;santa.position.set(-9,0,-28);GN.target=[9,-17];GN.lost=0;awT=60;{const f=HALL.mk(2,9,-24);f.gd=true;AW.push(f)}"); G.ev("POW.use()"); let t = 0; for (; t < 470 && G.ev("hurt") < 0.5; t++) { G.ev("st='chase';GN.lost=0;GN.target=[PL.x,PL.z];awT=60"); G.frame(); } ok("ανοιχτή φωτιά: τη γυρίζουν γύρω γύρω και τον βρίσκουν", G.ev("hurt") >= 0.89 && t > 60, (t / 60).toFixed(1) + "″");
  // δεν πέφτει λάδι στον αέρα ή σε σκάλα
  G.ev("$('go').onclick()"); await G.run(0.5); G.ev(calm + "lvl='down';PL.set(9,0,7.2);jy=vy=0"); await G.run(0.2); const n0 = G.ev("POW.oil.length"); G.ev("tryClimb();keys.KeyW=true"); await G.run(1.2); G.ev("keys.KeyW=false"); ok("στη σκάλα δεν αφήνει λάδι", G.ev("climb") && G.ev("POW.oil.length") === n0, [n0, G.ev("POW.oil.length")]);
  // ο Στρατηγός φεύγει κανονικά
  G.ev(calm + "climb=cWall=false;lvl='down';jy=vy=0;POW.cd=0;PL.set(12,0,-8)"); walk(G, -Math.PI / 2 + 6.283); G.ev("st='out'"); await G.run(0.2); stand(G); G.ev("st='leave';santa.visible=true;door=D[1];santa.position.set(8,0,D[1][1]);POW.use()"); let left = 0; for (let i = 0; i < 1800; i++) { G.ev("seen=0;hurt=0;scareT=1e9;PL.set(24,IY,11.5);lvl='up'"); G.frame(); if (G.ev("st") === "out") { left = i / 60; break; } } ok("ο Στρατηγός τελικά φεύγει", left > 0, left.toFixed(1) + "″");
  // η αρπαγή στη φυλακή δεν σταματά σε φωτιά
  G.ev(calm + "TK.s=19;lvl='down';POW.cd=0;PL.set(5,0,-12);jy=vy=0"); await ring(G, 1.2, calm); G.ev("POW.use()"); await G.run(0.5); G.ev("AMB.on=true;AMB.ph=0;AMB.t=0"); for (let i = 0; i < 20 && !G.ev("PRI.on"); i++) await G.run(0.5); ok("η αρπαγή της ιστορίας δεν χαλά", G.ev("PRI.on&&POW.burn===0"), ""); done(G);
  G = await start("thermastis"); G.ev("startPrison();PRI.free=true;PRI.gp=0;PRI.lever=true;PRI.gsI=99"); await G.run(1.2); const pk = "PRI.gp=9;PRI.vt=1e9;"; G.ev("PL.set(-3,0,-187)"); await ring(G, 1.2, pk); G.ev("santa.visible=true;santa.position.set(-3,0,-181);alarmStart();PRI.gp=0");
  await hold("φυλακή, συναγερμός", "[santa,...PRI.g.map((f)=>f.g)].map((g)=>[g.position.x,g.position.z])", "PRI.alT=1", 9); G.ev("PRI.gp=0"); let r = 0; for (; r < 900 && G.ev("PL.z") < -180 && G.ev("PL.x") > -3.4; r++) { G.ev("PRI.alT=1"); G.frame(); } ok("  μετά ο Imposter συνεχίζει", r < 900, (r / 60).toFixed(1) + "″"); done(G);
  // πίστες, με τους πιο γρήγορους διώκτες τους
  G = await level("lapland", "thermastis", 6, 0, 3); await ring(G, 1.2, "LVL.foes.forEach((f)=>{f.wait=9;f.g.visible=false});"); G.ev("hurt=0.3;LVL.foes.forEach((f,i)=>{f.cool=0;f.wait=0;f.gaze=0;f.un=9;f.g.visible=true;f.g.position.set(PL.x+(i?3:-3),0,PL.z)})"); await hold("Λαπωνία, Σκιά, και το κρύο δεν δαγκώνει δίπλα στη φωτιά", "LVL.foes.filter((f)=>f.g.visible).map((f)=>[f.g.position.x,f.g.position.z])", "camYaw=Math.PI/2+(POW.burn>4?0:3.14);LVL.foes[1].gaze=0", 9); done(G);
  G = await level("iceland", "thermastis", 4, 6, 12); await ring(G, 1.2, "LVL.foes.forEach((f)=>{f.cool=9;f.g.visible=false});"); G.ev("LVL.foes.forEach((f)=>f.cool=0);LVL.foes[0].g.position.set(PL.x+3,0,PL.z)"); await hold("Ισλανδία, Πλάσμα, με θόρυβο", "LVL.foes.filter((f)=>f.g.visible).map((f)=>[f.g.position.x,f.g.position.z])", "LVL.noise=30", 9); done(G);
  G = await level("greenland", "thermastis", 11, 46, 22); await G.run(1); G.ev("LVL.foes[0].cool=9"); const fk = "hurt=0;FEAR.info().run&&(FEAR.info().run.seen=9);LVL.foes[0].cool=5;"; await ring(G, 1.1, fk); G.ev("LVL.foes[0].cool=0;LVL.foes[0].rest=0;LVL.foes[0].g.visible=true;LVL.foes[0].g.position.set(46,0,412)"); await hold("Γροιλανδία, Πνιγμένος στις πλάκες", "LVL.foes.filter((f)=>f.g.visible&&f.g.position.y>-0.3).map((f)=>[f.g.position.x,f.g.position.z])", "FEAR.info().run&&(FEAR.info().run.seen=9)", 9); done(G);
  G = await level("greenland", "thermastis", 0); const thin = G.J("(()=>{for(let z=62;z>20;z-=.5)for(let x=-6;x<6;x+=.5)if([0,1,2,3].every((k)=>LVL.thin(x+[1.5,-1.5,0,0][k],z+[0,0,1.5,-1.5][k]))&&LVL.body(x,z))return[x,z]})()"); G.ev(`POW.oil.length=0;PL.set(${thin[0]},0,${thin[1]}+400)`); for (let i = 0; i < 40; i++) { G.ev(`PL.x=${thin[0]}+Math.sin(${i}*.3)`); G.frame(); } ok("στον λεπτό πάγο δεν αφήνει λάδι", G.ev("POW.oil.length") <= 1, [thin, G.ev("POW.oil.length")]); done(G);
};

T["general"] = async () => {
  let G = await start("santa");
  G.ev(calm); await G.run(0.2); ok("χωρίς κυνηγητό το κουμπί είναι σβηστό", !G.ev("POW.can()"), "");
  G.ev(quiet + "TK.s=14;PL.set(9,0,-12);santa.visible=true;santa.position.set(-8,0,-22);santa.rotation.y=Math.PI;st='chase';GN.lost=0;GN.target=[9,-12];awT=40;for(let k=0;k<4;k++){const f=HALL.mk(k,9-k*1.2,-15.5);f.gd=k<3;AW.push(f)}"); await G.run(0.05); tap(G); const d0 = G.J("AW.map((f)=>Math.hypot(f.g.position.x-santa.position.x,f.g.position.z-santa.position.z))"); await G.run(6);
  const d1 = G.J("AW.map((f)=>Math.hypot(f.g.position.x-santa.position.x,f.g.position.z-santa.position.z))"), me = G.J("AW.map((f)=>Math.hypot(f.g.position.x-PL.x,f.g.position.z-PL.z))");
  ok("όλοι πάνε στον αληθινό Στρατηγό", G.ev("state") === "play" && d1.every((d, i) => d < 5 && d < d0[i]), d1.map((d) => +d.toFixed(1))); ok("ο παίκτης έχει χρόνο", Math.min(...me) > 9, Math.min(...me).toFixed(1) + " μ.");
  await G.run(1.2); ok("μετά ο Στρατηγός τον έχει σχεδόν χάσει", G.ev("POW.order") === 0 && (G.ev("st") !== "chase" || G.ev("GN.lost") > 4 || G.ev("GN.sees")), G.J("[st,GN.lost,GN.sees]")); ok("αναμονή 45", G.ev("POW.cd") > 43, G.ev("POW.cd"));
  G.ev(calm + "POW.cd=0;PL.set(9,0,-12);awT=30;{const f=HALL.mk(1,9,-14.5);f.gd=false;AW.push(f)}"); G.frame(); tap(G); await G.run(6.6); ok("αν λείπει, τρέχουν στην πόρτα απ' όπου έφυγε", G.ev("AW.length&&Math.abs(AW[0].g.position.x-door[0]*.82)<4"), G.J("[AW[0].g.position.x,door[0]]")); done(G);
  G = await start("santa"); G.ev("startPrison();PRI.free=true;PRI.gp=0"); await G.run(1.2); G.ev("PL.set(-3,0,-187);santa.visible=true;santa.position.set(-3,0,-183.5);alarmStart()"); G.frame(); tap(G); const x0 = G.J("PRI.g.map((f)=>[f.g.position.x,f.g.position.z])"); await G.run(5); ok("φυλακή: το ρομπότ σταματά και κανείς δεν τον αρπάζει", G.ev("PL.z") === -187, G.ev("PL.z")); G.ev("PL.set(-3.5,0,-201);PRI.alT=6"); await G.run(25); ok("  οι φρουροί γυρίζουν στη δουλειά τους", G.ev("PRI.vph") === 0 && G.ev("PRI.g.every((f)=>Math.abs(f.g.position.x)<14&&f.g.position.z<-170&&f.g.position.z>-219)"), [x0, G.J("PRI.g.map((f)=>[f.g.position.x,f.g.position.z])")]); done(G);
  for (const [id, i, x, z] of [["lapland", 6, 0, 3], ["iceland", 4, 6, 10]]) { G = await level(id, "santa", i, x, z); G.ev("hurt=0;{const f=LVL.foes[" + (id === "lapland" ? 1 : 0) + "];window.F0=f;f.cool=0;f.wait=0;f.un=9;f.gaze=0;f.g.visible=true;f.g.position.set(PL.x+1.6,0,PL.z)}camYaw=-Math.PI/2;manualT=1e9"); G.ev("FEAR.log.length=0;POW.use()"); const keep = id === "iceland" ? "LVL.noise=30" : "F0.gaze=0"; for (let k = 0; k < 180; k++) { G.ev(keep); G.frame(); } const d = G.ev("Math.hypot(F0.g.position.x-PL.x,F0.g.position.z-PL.z)"); ok(id + ": το τέρας υπακούει στη στολή και απομακρύνεται", d > 3.5 && !G.J("FEAR.log").some((q) => q[1] === "hit"), d.toFixed(1) + " μ."); done(G); }
};

T["θάνατος"] = async () => {
  let G = await start("shade");
  G.ev(calm); await G.run(0.2); ok("χωρίς κανέναν κακό το κουμπί είναι σβηστό", !G.ev("POW.can()"), "");
  // σπίτι, κυνηγητό: Στρατηγός, τέσσερα τέρατα και η Σκιά
  const hunt = (st) => quiet + "TK.s=14;SUM.q=[];AW.forEach(HALL.free);AW.length=0;hurt=0;lvl='down';jy=vy=0;PL.set(9,0,-14);camYaw=Math.PI;santa.visible=true;santa.position.set(4,0,-24);st='" + st + "';tm=9;AL=null;GN.lost=0;GN.target=[9,-14];awT=60;for(let k=0;k<4;k++){const f=HALL.mk(k,9+Math.cos(k*1.5)*2.4,-14+Math.sin(k*1.5)*2.4);f.gd=k<3;AW.push(f)}WATCH.g.position.set(11,0,-11);WATCH.g.visible=WATCH.on=true;WATCH.t=5;";
  G.ev(hunt("chase")); G.frame(); tap(G); await G.run(2.9);
  ok("υποχωρούν όλοι, κανείς δεν τον αγγίζει", G.ev("state") === "play" && G.ev("hurt") === 0 && G.ev("AW.every((f)=>f.g.visible&&Math.hypot(f.g.position.x-PL.x,f.g.position.z-PL.z)>4)"), G.J("AW.map((f)=>+Math.hypot(f.g.position.x-PL.x,f.g.position.z-PL.z).toFixed(1))"));
  ok("  με την πλάτη γυρισμένη", G.ev("AW.every((f)=>{const a=Math.atan2(PL.x-f.g.position.x,PL.z-f.g.position.z);return Math.cos(a-f.g.rotation.y)<0})"), "");
  await G.run(0.4); let seen = 0; for (let i = 0; i < 9.4 * 60; i++) { G.ev("scareT=blackT=1e9"); G.frame(); if (G.ev("santa.visible||WATCH.g.visible||AW.some((f)=>f.g.visible)")) seen++; } ok("και λείπουν δέκα δευτερόλεπτα", !seen && G.ev("POW.gone"), seen);
  await G.run(0.5); const back = G.J("[AW.map((f)=>Math.hypot(f.g.position.x-PL.x,f.g.position.z-PL.z)),santa.visible,Math.hypot(santa.position.x-PL.x,santa.position.z-PL.z),st,GN.lost]");
  ok("ξανάρχονται από μακριά, ποτέ πάνω του", back[0].length === 4 && Math.min(...back[0]) > 10 && back[1] && back[2] > 10, back.flat().map((v) => (typeof v === "number" ? +v.toFixed(1) : v))); ok("  και ο Στρατηγός τον έχει σχεδόν χάσει", back[3] === "chase" && (back[4] >= 4.4 || G.ev("GN.sees")), [back[4], G.ev("GN.sees")]); ok("αναμονή 75", G.ev("POW.cd") > 73, G.ev("POW.cd"));
  // κάθε κατάσταση του Στρατηγού συνεχίζει ως το τέλος της
  for (const s of ["enter", "in", "leave"]) { G.ev(calm + "POW.cd=0;door=D[1];" + hunt(s) + "AW.forEach(HALL.free);AW.length=0;WATCH.on=false;WATCH.g.visible=false;TK.s=12;TK.seen=false"); G.frame(); const u = G.ev("POW.use()"); let t = 0; for (; t < 80 && G.ev("st") !== "out"; t++) { G.ev(quiet + "seen=0;hurt=0;lvl='up';PL.set(24,IY,11.5)"); await G.run(1); } ok("ο Στρατηγός από «" + s + "» φεύγει κανονικά, και η ιστορία προχωρά", u && t < 80 && t > 11 && G.ev("TK.s") === 13, [t, G.ev("TK.s")]); }
  // μετά την τελευταία νύχτα: μικρότερο, και το κυνηγητό δεν χάνεται
  G.ev(calm + "startHome()"); await G.run(1.2); G.ev("POW.cd=0;" + hunt("chase").replace("TK.s=14", "TK.s=22")); G.frame(); G.ev("POW.use()"); ok("τελευταία νύχτα: λείπουν τέσσερα", Math.abs(G.ev("POW.on") - 7) < 0.1, G.ev("POW.on")); await G.run(7.3); ok("  και το κυνηγητό συνεχίζει", G.ev("st==='chase'&&GN.lost<1&&AW.length===4&&AW.every((f)=>f.g.visible)"), G.J("[st,GN.lost]"));
  // κόβεται στη μέση
  G.ev("POW.cd=0;" + hunt("chase").replace("TK.s=14", "TK.s=22")); G.frame(); G.ev("POW.use()"); await G.run(4); G.ev("finish(false)"); await G.run(0.3); ok("αν χάσει στη μέση, τίποτα δεν μένει", !G.ev("POW.scared||POW.gone") && !G.J("POW.hid").length, ""); done(G);
  G = await start("shade"); G.ev(hunt("chase")); G.frame(); tap(G); await G.run(4); G.ev("AMB.on=true;AMB.ph=0;AMB.t=0;AW.forEach(HALL.free);AW.length=0;WATCH.next=1e9;SUM.q=[]"); for (let i = 0; i < 24 && !G.ev("PRI.on"); i++) await G.run(0.5); ok("η αρπαγή της ιστορίας γίνεται κανονικά", G.ev("PRI.on&&!POW.scared"), "");
  // φυλακή
  G.ev("POW.cd=0;PRI.free=true;PRI.gp=0;PRI.gsI=99;PL.set(0,0,-196);PRI.g[0].g.position.set(0,0,-192.5)"); await G.run(1); G.ev("PRI.g[0].g.position.set(0,0,-192.5);PL.set(0,0,-196);jy=0"); G.ev("PRI.gp=0"); const u = G.ev("POW.use()"); await G.run(3.4); ok("φυλακή: ο φρουρός φεύγει, δεν τον αρπάζει, και το κλειδί του δεν κλέβεται όσο λείπει", u && G.ev("POW.gone&&PL.z===-196&&!PRI.g[0].g.visible&&!keyNear()"), G.J("[PL.z,POW.gone,PRI.g[0].g.visible]"));
  await G.run(9.9); ok("  ξαναγυρίζει από την άκρη, στη γραμμή του", G.ev("PRI.g.every((f)=>f.g.visible)&&Math.abs(PRI.g[0].g.position.x)<0.01&&Math.abs(PRI.g[0].g.position.z-PL.z)>9&&PRI.vph===0"), G.J("PRI.g.map((f)=>[f.g.position.x,f.g.position.z])"));
  G.ev("POW.cd=0;PL.set(-3,0,-187);santa.visible=true;santa.position.set(-3,0,-182.5);alarmStart()"); G.frame(); const u2 = G.ev("POW.use()"); await G.run(3.4); ok("  και το ρομπότ στον συναγερμό", u2 && G.ev("!santa.visible&&PL.z===-187"), ""); await G.run(9.9); ok("  που συνεχίζει μετά", G.ev("PRI.vph===7&&santa.visible&&Math.hypot(santa.position.x-PL.x,santa.position.z-PL.z)>9"), G.J("[PRI.vph,santa.position.x,santa.position.z]"));
  G.ev("PRI.vph=1;POW.cd=0;POW.on=0"); ok("  στην επιθεώρηση το κουμπί είναι κλειστό", !G.ev("POW.can()"), ""); done(G);
  // πίστες: κανονικό παιχνίδι
  for (const [id, i, x, z, k, keep] of [["lapland", 6, 0, 3, 1, ""], ["iceland", 4, 6, 12, 0, "LVL.noise=30;hurt=0;"]]) {
    G = await level(id, "shade", i, x, z); await G.run(1); G.ev(`hurt=0;FEAR.log.length=0;{const f=LVL.foes[${k}];f.cool=0;f.wait=0;f.un=9;f.gaze=0;f.g.visible=true;f.g.position.set(PL.x+2,0,PL.z)}camYaw=-Math.PI/2;manualT=1e9`); G.frame(); G.ev(`LVL.foes[${k}].g.visible=true`); const u = G.ev("POW.use()"); let vis = 0; for (let t = 0; t < 12.6 * 60; t++) { G.ev(keep); G.frame(); if (t > 185 && G.ev("LVL.foes.some((f)=>f.g.visible&&Math.hypot(f.g.position.x-PL.x,f.g.position.z-PL.z)<20)")) vis++; }
    ok(id + ": το τέρας χάνεται δέκα δευτερόλεπτα, χωρίς χτύπημα", u && !vis && !G.J("FEAR.log").some((q) => q[1] === "hit"), [u, vis]); let d = 0, t = 0; for (; t < 20 * 60 && !d; t++) { G.ev("hurt=0"); G.frame(); d = G.ev(`(LVL.foes.filter((f)=>f.g.visible).map((f)=>Math.hypot(f.g.position.x-PL.x,f.g.position.z-PL.z)).sort((a,b)=>a-b)[0])||0`); } ok("  και ξανάρχεται από μακριά", d > 7, d.toFixed(1) + " μ., σε " + (t / 60).toFixed(1) + "″"); done(G);
  }
  G = await level("lapland", "shade", 1); await G.run(0.5); ok("Λαπωνία: η φιγούρα στο φανάρι είναι σκηνή, δεν διώχνεται", !G.ev("POW.can()"), "");
  G.ev("LVL.i=3;LVL.objs.slice(0,3).forEach((q)=>q.pts.forEach((p)=>p.got=true));PL.set(0,0,403)"); await G.run(0.5); G.ev("{const f=LVL.foes[0];f.g.visible=true;f.g.position.set(PL.x+4,0,PL.z)}"); G.ev("POW.cd=0;POW.use()"); await G.run(4); G.ev("LVL.i=4"); let sh = 0; for (let t = 0; t < 60; t++) { G.frame(); if (G.ev("!!FEAR.info().sh&&FEAR.info().sh.f.g.visible")) sh++; } ok("  και το ένα ξάφνιασμα φαίνεται ακόμη κι όταν λείπουν", sh > 20, sh); done(G);
  // το ίδιο το κυνηγητό κάθε πίστας, με τη δύναμη στη μέση: τίποτα δεν χαλά, τίποτα δεν παραλείπεται
  const { play } = require("./levels-bot.js"), src = require("fs").readFileSync(__dirname + "/levels.test.js", "utf8"), ORDER = eval("(" + src.match(/ORDER = (\{[\s\S]*?\n?\s*\})[;,]/)[1] + ")");
  for (const id of ["lapland", "iceland", "greenland", "siberia"]) {
    let r, L, uses, i = 0; do { G = J(await open(id)); G.ev("SG_FORM.set('shade')"); uses = 0; const run = []; r = await play(G, { quiet: true }, 420, () => { if (G.ev("POW.can()") && G.ev("POW.use()")) { uses++; if (G.ev("POW.last")) run.push(1); } }); L = G.J("FEAR.log"); r.last = run.length; } while (!r.won && ++i < 3);
    const times = ORDER[id].map((k) => L.filter((e) => e[1] === k).length);
    ok(id + ": ολόκληρη η πίστα με τον Θάνατο κάθε φορά που γίνεται", r.won && uses > 0, r.t.toFixed(0) + "″, " + uses + " φορές, στο τέλος " + r.last + ", ζωή που χάθηκε " + r.hurt.toFixed(2) + ", προσπάθεια " + (i + 1)); ok("  κάθε σκηνή έγινε, μία φορά", times.every((n) => n === 1), ORDER[id].map((k, j) => k + times[j]).filter((q) => !/1$/.test(q)).join(" ") || times.length); done(G);
  }
  // το τελικό κυνηγητό, με τη δύναμη σε διάφορες στιγμές του
  const END = { lapland: ["run", "chase", "tree2", "tree3"], iceland: ["run", "chase", "icefall", "last"], greenland: ["run", "floes", "burst", "chase", "bridge"], siberia: ["run", "chase", "edge"] };
  for (const id of ["lapland", "iceland", "greenland", "siberia"]) {
    const base = await open(id), O = J(base).J("LVL.objs.map((q)=>[q.o.gives||0,q.pts[0].x,q.pts[0].z])"), n = O.length, keys = O.map((q) => q[0]).filter(Boolean), out = [];
    for (const at of [2, 6, 10, 14]) {
      const store = new Map([["sg_lv", JSON.stringify({ [id]: { v: 2, fl: 0, n, i: n, got: "", keys, open: keys.filter((q) => q !== "lane-gate"), st: "000", he: "00", hurt: 0, score: 100, t: 1000, x: O[n - 1][1], z: O[n - 1][2], yaw: 3.14, pc: 50 } })]]);
      G = J(await open(id, store)); G.ev("SG_FORM.set('shade')"); let used = 0, vis = 0, near = 99, ret = 99;
      const r = await play(G, { quiet: true, late: 0.7, wob: 0.15 }, 90, (t) => { if (!used && t > at && G.ev("POW.use()")) { used = t; } if (used && G.ev("POW.gone") && G.ev("LVL.foes.some((f)=>f.g.visible&&POW.hid.some((h)=>h.g===f.g)&&!(FEAR.info().run||{}).per)")) vis++; if (used && ret === 99 && !G.ev("POW.scared")) ret = G.ev("Math.min(99,...LVL.foes.filter((f)=>f.g.visible&&f.g.position.y>-.3).map((f)=>Math.hypot(f.g.position.x-PL.x,f.g.position.z-PL.z)))"); });
      const L = G.J("FEAR.log"), miss = END[id].filter((k) => L.filter((e) => e[1] === k).length !== 1); void near;
      if (!r.won || vis || miss.length || (used && ret < 7)) out.push([at, r.won, vis, miss.join("+"), +ret.toFixed(1)].join()); else out.push(""); if (!used) out[out.length - 1] += "δεν χρειάστηκε "; done(G);
    }
    ok(id + ": τελικό κυνηγητό, κλήση στα 2, 6, 10, 14 δευτερόλεπτα", out.every((q) => !q || /^δεν/.test(q)) && out.some((q) => !q), out.map((q) => q || "ναι").join(" | "));
  }
  // το αληθινό σώμα, όταν υπάρχει
  G = await start("survivor"); G.ev("globalThis.DTH=[];if(typeof DEATH==='undefined')globalThis.DEATH={};DEATH.state='ready';DEATH.load=()=>DTH.push('load');DEATH.spawn=(x,z,a,o)=>(DTH.push([x,z,a,o.y]),true);DEATH.clear=()=>DTH.push('clear');SG_FORM.set('shade')"); await G.run(0.2); G.ev(hunt("chase")); G.frame(); G.ev("POW.use()"); await G.run(1); const D = G.J("DTH").filter((q) => q !== "load"); ok("DEATH: βγαίνει μία φορά, κοντά του, σε ελεύθερο σημείο, στο ύψος του πατώματος", D.length === 1 && Math.hypot(D[0][0] - 9, D[0][1] + 14) < 2.6 && D[0][3] === 0 && G.ev(`BODY.free(${D[0][0]},${D[0][1]})`), D); G.ev("finish(false)"); await G.run(0.2); ok("  και φεύγει στη στιγμή αν χάσει", G.J("DTH").includes("clear"), "");
  G = await start("shade"); G.ev("if(typeof DEATH==='undefined')globalThis.DEATH={load(){}};DEATH.spawn=()=>false;" + hunt("chase")); G.frame(); ok("αν το μοντέλο δεν έχει κατέβει, η δύναμη δουλεύει με τη σιλουέτα", G.ev("POW.use()&&POW.scared"), ""); done(G);
};

// Ο Θάνατος με το αληθινό του αρχείο. Χωρίς το js/02h-death.js δεν έχει τι να ελέγξει.
// Ολόκληρο το «θάνατος» με αυτόν: SIM_MODELS=models/death node tools/sim/powers.test.js θάνατος
T["αληθινός"] = async () => {
  if (!require("fs").existsSync(__dirname + "/../../js/02h-death.js")) return console.log("     δεν υπάρχει εδώ");
  const was = process.env.SIM_MODELS; process.env.SIM_MODELS = "models/death";
  const ready = async (G) => { for (let i = 0; i < 100 && G.ev("DEATH.state") !== "ready"; i++) await G.run(0.1); return G.ev("DEATH.state"); };
  const count = "(()=>{let n=0;scene.traverse(()=>n++);return n})()";
  // μία κλήση από την αρχή ως το τέλος: πότε βγαίνει, πότε απλώνει το χέρι, πότε φεύγει, πότε ξανάρχονται
  const call = async (G, foes, keep) => {
    const n0 = G.ev(count), used = G.ev("POW.cd=0;POW.use()"), r = { used, real: G.ev("!DEATH.gone&&DEATH.phase==='rise'"), hit: 0, flee: 0, hid: 0, gone: 0, back: 0, sil: 0, d0: G.ev(`Math.min(...${foes}.filter((g)=>g.visible).map((g)=>Math.hypot(g.position.x-DEATH.g.position.x,g.position.z-DEATH.g.position.z)))`), on: G.ev("scene.children.includes(DEATH.g)") };
    for (let t = 1 / 60; t < 40 && !(r.gone && r.back); t += 1 / 60) {
      if (keep) G.ev(keep); G.ev("hurt=0"); G.frame();
      const [h, gone, sc, g, v] = G.J(`[DEATH.hit,DEATH.gone,POW.scared,POW.gone,${foes}.some((g)=>g.visible)]`);
      if (h >= 1 && !r.hit) r.hit = t; if (gone && !r.gone) r.gone = t; if (g && !v && !r.hid) r.hid = t; if (!sc && v && !r.back) r.back = t; if (!gone && G.ev("POW.sil()")) r.sil++;
    }
    r.left = G.ev(count) - n0; for (const k in r) if (typeof r[k] === "number") r[k] = +r[k].toFixed(2); return r;
  };
  const good = (r) => r.used && r.real && r.on && r.hit > 1.5 && r.hit < 2 && r.hid > r.hit && r.hid < 3.2 && r.gone > 12.2 && r.back - r.gone < 1.2 && r.back >= r.gone && r.back >= 13 && !r.sil && r.left <= 0;
  let G = await start("shade"); ok("φορτώνει μόλις φορεθεί η μορφή", (await ready(G)) === "ready", G.ev("DEATH.state"));
  const hunt = quiet + "TK.s=14;SUM.q=[];AW.forEach(HALL.free);AW.length=0;lvl='down';jy=vy=0;PL.set(9,0,-14);camYaw=Math.PI;santa.visible=true;santa.position.set(4,0,-24);st='chase';tm=9;AL=null;GN.lost=0;GN.target=[9,-14];awT=60;for(let k=0;k<3;k++){const f=HALL.mk(k,9+Math.cos(k*1.5)*2.4,-14+Math.sin(k*1.5)*2.4);f.gd=true;AW.push(f)}";
  for (const k of ["πρώτη", "δεύτερη"]) { G.ev(hunt); G.frame(); const r = await call(G, "[santa,...AW.map((f)=>f.g)]", "scareT=blackT=1e9"); ok("Πόλος, " + k + " κλήση: βγαίνει, απλώνει το χέρι, χάνονται, φυλάει, φεύγει λίγο πριν ξανάρθουν, τίποτα δεν μένει", good(r), r); }
  G.ev(hunt); G.frame(); G.ev("POW.cd=0;POW.use()"); await G.run(1); G.ev("finish(false)"); await G.run(0.2); ok("αν χάσει στη μέση, φεύγει στη στιγμή", G.ev("DEATH.gone&&!scene.children.includes(DEATH.g)"), ""); done(G);
  G = await level("lapland", "shade", 6, 0, 3); await ready(G); await G.run(1); G.ev("{const f=LVL.foes[1];f.cool=0;f.wait=0;f.un=9;f.gaze=0;f.g.visible=true;f.g.position.set(PL.x+3,0,PL.z)}camYaw=-Math.PI/2;manualT=1e9"); G.frame(); G.ev("LVL.foes[1].g.visible=true");
  const r = await call(G, "LVL.foes.map((f)=>f.g)"); ok("Λαπωνία: το ίδιο", good(r), r); G.ev("LVL.stop()"); await G.run(0.2); ok("  και στο τέλος της πίστας δεν μένει", G.ev("DEATH.gone"), ""); done(G);
  if (was === undefined) delete process.env.SIM_MODELS; else process.env.SIM_MODELS = was;
};

// LEGENDARY και MYTHIC δίπλα δίπλα, μετρημένα μέσα στο παιχνίδι και όχι διαβασμένα από τον πίνακα. [τώρα, Mythic]
T["mythic"] = async () => {
  const eq = (a, b, e) => Math.abs(a - b) <= (e || 0.06), both = (n, got, want, e, u) => ok(n, got.every((v, i) => eq(v, want[i], e)), got.map((v) => +(+v).toFixed(2)).join(" ➜ ") + (u || ""));
  const F = (k) => [k, k + "2"], until = async (G, c, max, keep) => { let n = 0; for (; n < max * 60 && !G.ev(c); n++) { if (keep) G.ev(keep); G.frame(); if (n % 30 === 0) await G.micro(); } return n / 60; };
  let G = await start("plasma"); G.ev("POLE.rest=()=>10"); const wear = async (f) => { G.ev(`SG_FORM.set('${f}')`); await G.run(0.1); G.ev("POW.cd=0"); }, wait = () => until(G, "POW.cd===0", 90, calm);
  // ---- αναμονή, και όσα κρατούν ----
  { const W = [], D = [], V = []; for (const f of F("plasma")) { await wear(f); G.ev(calm + "PL.set(9,0,-6)"); walk(G, Math.PI); tap(G); await G.run(0.3); const z = G.ev("PL.z"); await G.run(1); V.push(z - G.ev("PL.z")); stand(G); G.ev(calm + "PL.set(9,0,-6)"); D.push(1.3 + (await until(G, "POW.on<=0", 20, calm))); W.push(await wait()); }
    both("Creature: ταχύτητα", V, [6.93, 7.28], 0.1, " μ/δ"); both("  κρατά", D, [6, 7.2]); both("  αναμονή", W, [35, 26.25]); }
  { const W = [], D = []; for (const f of F("archiereas")) { await wear(f); tap(G); D.push(await until(G, "!POW.stop", 20, calm)); W.push(await wait()); } both("Priest: ο χρόνος στέκεται", D, [4, 5]); both("  αναμονή", W, [60, 45]); }
  { const W = [], D = []; for (const f of F("santa")) { await wear(f); G.ev(quiet + "TK.s=14;PL.set(9,0,-12);santa.visible=true;santa.position.set(-8,0,-22);st='chase';GN.lost=0;GN.target=[9,-12];awT=40"); G.frame(); tap(G); D.push(await until(G, "POW.order<=0", 20, "hurt=0;scareT=1e9")); G.ev(calm); W.push(await wait()); } both("General: η διαταγή", D, [7, 8.75]); both("  αναμονή", W, [45, 33.75]); }
  { const W = [], D = [], L = []; for (const f of F("shade")) { for (const last of [0, 1]) { await wear(f); if (last) G.ev("TK.s=22;P8.dl=performance.now()+1e7"); G.ev(quiet + (last ? "" : "TK.s=14;") + "SUM.q=[];hurt=0;lvl='down';PL.set(9,0,-14);AW.length=0;santa.visible=true;santa.position.set(4,0,-24);st='chase';tm=9;GN.lost=0;GN.target=[9,-14];awT=60;{const f=HALL.mk(1,11,-16);f.gd=true;AW.push(f)}"); G.frame(); tap(G); const k = "scareT=blackT=awT=1e9;hurt=0"; await until(G, "POW.gone", 9, k); (last ? L : D).push(await until(G, "!POW.gone", 30, k)); if (!last) { G.ev(calm); W.push(await wait()); } G.ev(calm + "TK.s=14"); } } both("Deathbringer: λείπουν", D, [10, 12.5], 0.08); both("  στο τελικό κυνηγητό", L, [4, 5], 0.08); both("  αναμονή", W, [75, 56.25]); }
  { const W = [], D = [], n = [], len = []; for (const f of F("thermastis")) { await wear(f); G.ev(calm + "PL.set(9,0,-6);POW.oil.length=0"); walk(G, Math.PI); for (let i = 0; i < 300; i++) { G.ev(calm); G.frame(); } stand(G); n.push(G.ev("POW.oil.length")); len.push(G.ev("POW.oil.reduce((a,q,i,L)=>a+(i?Math.hypot(q.x-L[i-1].x,q.z-L[i-1].z):0),0)")); tap(G); D.push(await until(G, "POW.burn<=0", 20, calm)); W.push(await wait()); } both("Stoker: σταγόνες λάδι", n, [24, 30], 0); both("  μήκος", len, [12.9, 16.2], 0.3, " μ."); both("  η φωτιά καίει", D, [8, 10]); both("  αναμονή", W, [40, 30]); }
  { const W = [], H = [], X = []; for (const f of F("nutcracker")) { await wear(f); G.ev(calm + "PL.set(9,0,-7);player.rotation.y=Math.PI;camYaw=Math.PI"); G.frame(); const z = G.ev("PL.z"); tap(G); let top = 0; while (G.ev("!!POW.jump")) { G.frame(); top = Math.max(top, G.ev("jy")); } H.push(top); X.push(z - G.ev("PL.z")); W.push(await wait()); } both("Executioner: ύψος", H, [3.8, 4.75], 0.02, " μ."); both("  μήκος", X, [8.5, 10.625], 0.13, " μ."); both("  αναμονή", W, [20, 15]); }
  { const W = [], D = [], M = []; for (const f of F("giatros")) { const put = "lvl='down';PL.set(9,0,-6);camYaw=Math.PI;manualT=1e9;pitch=0.1;st='in';tm=5;santa.visible=true;santa.position.set(9,0,-16);santa.rotation.y=Math.PI;seen=0;hurt=0;AL=null;TK.s=14;";
      await wear(f); G.ev(calm + put + "camYaw=Math.PI+0.9"); await G.run(0.8); G.ev("camYaw=Math.PI+0.9"); tap(G); M.push(await wait());
      G.ev(calm + put); await G.run(0.3); G.ev("cam.updateMatrixWorld(true)"); tap(G); const cd = G.ev("POW.cd"); await G.run(0.8); await until(G, "st==='out'", 60, quiet + "seen=0;hurt=0;PL.set(9,IY,12.5);lvl='up'"); D.push(await until(G, "st!=='out'", 130, quiet + "SUM.q=[];hurt=0")); G.ev(calm + put); await G.run(0.3); G.ev(`POW.cd=0;cam.updateMatrixWorld(true)`); tap(G); await G.run(0.8); W.push(0.8 + (await wait())); void cd; }
    both("Doctor: ο Στρατηγός λείπει (κανονικά 10)", D, [80, 100], 0.2); both("  αναμονή", W, [45, 33.75]); both("  αναμονή αν αστοχήσει", M, [15, 11.25]); }
  // ---- αλλαγή εμφάνισης στη μέση ----
  await wear("plasma2"); tap(G); await G.run(1); G.ev("SG_FORM.set('plasma')"); G.frame(); ok("Mythic ➜ Legendary όσο τρέχει: σταματά, και η αναμονή αρχίζει", G.ev("POW.on===0&&POW.pace()===1&&POW.cd>26&&POW.cd<=26.25"), G.ev("POW.cd"));
  G.ev("SG_FORM.set('plasma2')"); await G.run(5); ok("  και πίσω: ούτε γεμίζει ούτε μικραίνει", eq(G.ev("POW.cd"), 21.25, 0.1), G.ev("POW.cd"));
  G.ev("SG_FORM.set('survivor')"); await G.run(2); G.ev("SG_FORM.set('archiereas2')"); await G.run(0.1); ok("  ούτε από άλλον ήρωα", eq(G.ev("POW.cd"), 19.15, 0.15) && !G.ev("POW.can()"), G.ev("POW.cd"));
  G.ev("POW.cd=0;SG_FORM.set('chasapis2')"); await G.run(0.1); G.ev("hurt=0.36"); G.frame(); const h0 = G.$("hpn").textContent; G.ev("SG_FORM.set('survivor')"); await G.run(0.1); const h1 = G.$("hpn").textContent; G.ev("SG_FORM.set('chasapis2')"); await G.run(0.1); ok("η ζωή δεν γεμίζει αλλάζοντας", h0 === "160" && h1 === "64" && G.$("hpn").textContent === "160", [h0, h1, G.$("hpn").textContent]);
  G.ev("INT.on=true"); for (const f of ["plasma2", "nutcracker2", "archiereas2", "thermastis2"]) { G.ev(`SG_FORM.set('${f}');POW.cd=0`); G.ev("POW.tick(0.016)"); if (G.ev("POW.can()")) ok("στην αυλή δεν ανάβει " + f, false, ""); } G.ev("INT.on=false"); ok("στην αυλή καμία δύναμη δεν ανάβει", true, ""); done(G);
  // ---- Butcher ----
  G = await start("chasapis"); G.ev("SHOCK.go=()=>-1"); const life = () => (1 - G.ev("hurt")) * G.ev("POW.life"), R = {};
  for (const f of F("chasapis")) { const put = (k, v) => (R[k] = R[k] || []).push(v); await wear(f); G.ev(calm + "lvl='down';PL.set(9,0,-14);hurt=0"); await G.run(0.1); put("ζωή", +G.$("hpn").textContent); put("μπάρα", parseFloat(G.$("hp").style.width));
    G.ev("fallHit(4.2)"); put("πτώση 4,2 μ.", G.ev("POW.life") - life()); G.ev("hurt=0;WATCH.g.visible=WATCH.on=true;WATCH.t=3;WATCH.g.position.set(9.9,0,-14)"); await G.run(0.1); put("Σκιά", G.ev("POW.life") - life());
    G.ev(calm + "hurt=0"); let n = 0; while (G.ev("POW.caught()")) n++; put("πιασίματα που αντέχει", n); G.ev(calm + "hurt=0;POW.caught()"); put("πιάσιμο", G.ev("POW.life") - life()); await G.run(0.1); put("δείχνει μετά", +G.$("hpn").textContent); G.ev("POW.grace=0"); }
  both("Butcher: ζωή", R["ζωή"], [200, 250], 0); both("  η μπάρα είναι γεμάτη", R["μπάρα"], [100, 100], 0); both("  πτώση 4,2 μ.", R["πτώση 4,2 μ."], [33.33, 30], 0.1); both("  Σκιά", R["Σκιά"], [25, 22.5], 0.1); both("  πιάσιμο", R["πιάσιμο"], [90, 81], 0.1); both("  ο αριθμός μετά", R["δείχνει μετά"], [110, 169], 0); both("  πιασίματα που αντέχει", R["πιασίματα που αντέχει"], [2, 3], 0); done(G);
  { const cold = [], trap = [], heat = []; for (const f of F("chasapis")) { G = await level("lapland", f, 6, 0, 3); const far = "LVL.foes.forEach((q)=>{q.cool=q.wait=9;q.g.visible=false});"; G.ev(far + "hurt=0"); let t = 0; for (; t < 300; t++) { G.ev(far); G.frame(); } cold.push(G.ev("hurt*POW.life")); G.ev("hurt=0.8;{const w=LVL.warm[0];w.on=true;w.k=1;PL.set(w.w.x+1,0,w.w.z+400)}"); for (t = 0; t < 120; t++) { G.ev(far + "LVL.warm[0].on=true"); G.frame(); } heat.push((0.8 - G.ev("hurt")) * G.ev("POW.life")); G.ev("hurt=0;LVL.haz.push({h:{kind:'trap',x:PL.x,z:PL.z-400,r:.8},cool:0})"); const a = G.ev("hurt"); G.frame(); trap.push((G.ev("hurt") - a) * G.ev("POW.life")); done(G); }
    ok("  κρύο: 10% λιγότερο", eq(cold[1] / cold[0], 0.9, 0.02), cold); ok("  παγίδα: 20 ➜ 18", eq(trap[0], 20, 0.4) && eq(trap[1], 18, 0.4), trap); ok("  η φωτιά του δίνει την ίδια ζωή", heat[0] > 1 && eq(heat[1] / heat[0], 1, 0.04), heat); }
  // ---- πίστες και φυλακή: Doctor ----
  for (const [id, i, x, z, f, want] of [["lapland", 6, 0, 3, 1, [32, 32]], ["iceland", 4, 6, 10, 0, [25, 25]]]) { const D = []; for (const form of F("giatros")) { G = await level(id, form, i, x, z); const at = G.J(`(()=>{for(let a=0;a<6.28;a+=.2){const x=PL.x+Math.sin(a)*4,z=PL.z-400+Math.cos(a)*4;if(LVL.walk(x,z,.4)&&FEAR.nav.clear(x,z,PL.x,PL.z-400,.1))return[x,z,a]}})()`); G.ev(`LVL.foes.forEach((f)=>f.g.visible=false);camYaw=${at[2]};manualT=1e9`); for (let k = 0; k < 36; k++) { G.ev(`{const f=LVL.foes[${f}];f.cool=0;f.un=0;f.g.visible=true;f.wait=0;f.gaze=0;f.g.position.set(${at[0]},0,${at[1]}+400)}`); G.frame(); } G.ev("cam.updateMatrixWorld(true)"); tap(G); await until(G, "POW.log.includes('hit')", 3); D.push(await until(G, id === "lapland" ? `!(LVL.foes[${f}].wait>0)` : `!(LVL.foes[${f}].cool>0)`, 60, "hurt=0")); done(G); } both(id + ": το τέρας λείπει ή δεν ακούει", D, want, 0.4); }
  { const D = []; for (const form of F("giatros")) { G = await start(form); G.ev("startPrison();PRI.free=true;PRI.gp=0"); await G.run(1.2); G.ev("PRI.vph=0;PRI.vt=12;POW.wound=POW.now().gone"); G.frame(); D.push(G.ev("PRI.vt")); done(G); } both("φυλακή: η επόμενη επιθεώρηση", D, [82, 102.5], 0.1); }
  // ---- η σελίδα των εμφανίσεων ----
  { const Q = J(boot({ patch: [] })); await Q.run(0.5); Q.click("#bApp"); Q.click("#aTabs [data-t=f]"); const got = []; for (const k of ["shade", "santa", "nutcracker", "giatros", "archiereas", "chasapis", "thermastis", "plasma"]) { Q.click(`[data-f=${k}]`); Q.click("#aForms .hS"); const q = (s) => !!Q.D.document.querySelector(s); if (q(`[data-s=${k}2] .upP .pwI`) && q(`[data-s=${k}2] .upA`) && !q(`[data-s=${k}] .upP`)) got.push(k); Q.click("#aForms .hB"); Q.click("#aForms .hB"); } ok("το σημάδι της πιο δυνατής ιδιότητας: σε κάθε Mythic, σε καμία Legendary", got.length === 8, got); done(Q); }
};

// Ο Mythic Creature με όλη του την ταχύτητα πάνω σε τοίχους, κλειδωμένες πόρτες και έπιπλα, στα 60 και στα 20 καρέ. Ο ελεγκτής
// ξέρει μόνο πού φτάνει κανείς με τα πόδια (βάδισμα σε πλέγμα, με κλειστές πόρτες).
T["τοίχοι"] = async () => {
  const FL = `var FLX,FLZ,FLD,OK_;var FL_=(ok,x0,z0,g)=>{const k=(i,j)=>i+","+j,S=new Set([k(0,0)]),Q=[[0,0]];for(let h=0;h<Q.length&&h<60000;h++){const[i,j]=Q[h],x=x0+i*g,z=z0+j*g;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=k(i+u,j+v);if(S.has(n)||!ok(x,z,x+u*g,z+v*g))continue;S.add(n);Q.push([i+u,j+v])}}return{n:S.size,Q,has:(x,z)=>{const a=Math.round((x-x0)/g),b=Math.round((z-z0)/g);for(let u=-2;u<3;u++)for(let v=-2;v<3;v++)if(S.has(k(a+u,b+v)))return true;return false},hit:(x,z)=>{const a=Math.round((x-x0)/g),b=Math.round((z-z0)/g);return S.has(k(a,b))&&Math.hypot(x0+a*g-x,z0+b*g-z)<.09}}};
    var WAY_=(x0,z0)=>{const k=(i,j)=>i+","+j,S=new Set([k(0,0)]),Q=[[0,0]];for(let h=0;h<Q.length&&h<6000;h++){const[i,j]=Q[h],x=x0+i*.08,z=z0+j*.08;if(FLD.hit(x,z))return true;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=k(i+u,j+v);if(S.has(n)||!OK_(x,z,x+u*.08,z+v*.08))continue;S.add(n);Q.push([i+u,j+v])}}return false}; // στενή γωνία που το πλέγμα δεν πιάνει
    `;
  const robot = async (G, name, okS, y, keep, v) => {
    G.ev(FL + `FLX=PL.x;FLZ=PL.z;OK_=(ax,az,x,z)=>{${okS}};onR=0;jy=0;FLD=FL_(OK_,FLX,FLZ,.25)`); const cells = G.ev("FLD.n"); let badN = 0, w = "", out = 0, top = 0, walls = 0, cam = 0, n = 0, sum = 0;
    // στρίβοντας γύρω από έπιπλο γλιστρά ως 45 εκ. σε ένα καρέ, όπως όλοι οι ήρωες· στα 20 καρέ δύο φορές
    for (const ms of [1000 / 60, 50]) for (let r = 0; r < 26; r++) {
      G.ev(`{const q=FLD.Q[Math.floor(Math.random()*FLD.Q.length)];PL.set(FLX+q[0]*.25,${y},FLZ+q[1]*.25)};${keep};jy=vy=0;onR=0;climb=false;camPos.set(PL.x,PL.y+2,PL.z)`); walk(G, Math.random() * 6.283); G.frame();
      let p = G.J("[PL.x,PL.z]"), a = 0;
      for (let t = 0; t < 1500; t += ms) {
        G.ev(`${keep};POW.cd=0;POW.on=5;POW.fast=true;hurt=0`); G.frame(ms); const q = G.J(`[PL.x,PL.z,FLD.has(PL.x,PL.z)||WAY_(PL.x,PL.z),state,OK_(PL.x,PL.z,PL.x,PL.z),Math.hypot(cam.position.x-PL.x,cam.position.z-PL.z),jy]`), d = Math.hypot(q[0] - p[0], q[1] - p[1]) / (ms / 1000); p = q; n++;
        top = Math.max(top, d > 14 ? 0 : d); cam = Math.max(cam, t > 700 ? q[5] : 0); if (d < v * 0.5) { walls++; if (++a > 6) { a = 0; G.ev(`camYaw+=${1 + Math.random() * 4}`); } } else sum++;
        out = q[4] ? 0 : out + ms; if (!q[2] || out > 500 || /* μισό δευτερόλεπτο για να τον βγάλει το δίχτυ από κάτι που κινήθηκε πάνω του */ q[3] !== "play" || q[6] > 0.01 || d * ms > (ms > 40 ? 950 : 600)) { badN++; w = JSON.stringify([ms | 0, q, +d.toFixed(1)]); }
      }
    }
    stand(G); ok(name + ": ποτέ μέσα ή πέρα από τοίχο ή πόρτα", !badN && cells > 40 && walls > 40 && sum > 100, n + " καρέ, " + walls + " πάνω σε τοίχο, ως " + top.toFixed(1) + " μ/δ, κάμερα ως " + cam.toFixed(1) + " μ. πίσω " + (badN ? badN + " λάθη " + w : "")); ok("  η κάμερα τον προλαβαίνει", cam < 5.4, cam.toFixed(2));
  };
  const HK = "const X=PL.x,Z=PL.z;PL.x=ax;PL.z=az;const r=homeFree(x,z,0);PL.x=X;PL.z=Z;return r", R = calm + "manualT=1e9;TLK.on=false;SHOCK.on=false";
  let G = await start("plasma2"); G.ev("SHOCK.go=()=>-1;frontDoorStep=()=>{};WS.open=false;TK.s=0;dif=1;HALL.on=false;lvl='down';PL.set(9,0,-6)"); await robot(G, "αίθουσα, κλειδωμένο εργαστήριο", HK, 0, R, 7.28);
  G.ev("lvl='up';ROOMS.forEach((r)=>r.open=false);PL.set(4,IY,12.5)"); await robot(G, "εξώστης, κλειδωμένα δωμάτια", HK, "IY", R + ";TK.s=0;ROOMS.forEach((r)=>r.open=false)", 7.28);
  G.ev("lvl='up';ROOMS.forEach((r)=>r.open=true);PL.set(22,IY,11.5)"); await robot(G, "διάδρομος με ανοιχτά δωμάτια", HK, "IY", R, 7.28);
  G.ev("lvl='down';TK.s=15;TK.talk=true;WS.open=true;PL.set(9,0,-40)"); await robot(G, "εργαστήριο", HK, 0, R, 7.28); done(G);
  G = await start("plasma2"); G.ev("startPrison();PRI.free=true;PRI.key=false"); await G.run(1.2); G.ev("PL.set(0,0,-197)");
  const PK = "return prOK(x,z,.3)&&!prBlk(x,z,.3)", PR = "PRI.gp=99;PRI.vt=1e9;PRI.gt=1e9;PRI.gsI=99;PRI.vph=0;santa.visible=false;PRI.g.forEach((f)=>f.g.visible=false);TLK.on=false;PRI.pr.forEach((p)=>p.g.visible=false);SHOCK.on=false;manualT=1e9";
  await robot(G, "φυλακή χωρίς κλειδί", PK, 0, PR, 4.85); G.ev("PRI.key=true;PL.set(0,0,-160);enterFactory()"); await robot(G, "εργοστάσιο", PK, 0, PR + ";PRI.lever=true;FAC.w.forEach((w)=>w.f.g.visible=false)", 4.85); done(G);
  for (const [id, i, x, z] of [["lapland", 0], ["lapland", 9, 0, 3], ["iceland", 0], ["iceland", 8, 6, 3], ["greenland", 0], ["greenland", 11, 46, 13], ["siberia", 0], ["siberia", 11, 0, -25]]) { G = await level(id, "plasma2", i, x, z); G.ev("FEAR.step=()=>{};LVL.save=()=>{};LVL.d.exit={x:999,z:999};LVL.d.links=[];LVL.objs.forEach((q)=>q.pts.forEach((p)=>{p.x=999}));LVL.haz.length=0;LVL.keys.forEach((k)=>LVL.open.add(k))"); await G.run(2); await robot(G, id + ", στόχος " + i, "return LVL.body(x,z-400)", 0, "manualT=1e9;LVL.lock=0;LVL.foes.forEach((f)=>f.g.visible=false)", 7.28); done(G); }
};

// Ολόκληρες οι πίστες με τον Mythic Creature και τον Mythic Executioner, που χρησιμοποιούν τη δύναμη όποτε γεμίζει: κάθε σκηνή γίνεται, μία φορά.
T["πίστες2"] = async () => {
  const { play } = require("./levels-bot.js"), src = require("fs").readFileSync(__dirname + "/levels.test.js", "utf8"), ORDER = eval("(" + src.match(/ORDER = (\{[\s\S]*?\n?\s*\})[;,]/)[1] + ")");
  for (const form of ["plasma2", "nutcracker2"]) for (const id of ["lapland", "iceland", "greenland", "siberia"]) {
    let r, L, uses, i = 0; do { G = J(await open(id)); G.ev(`SG_FORM.set('${form}')`); uses = 0; let still = 0, back = 0, at = [0, 0]; r = await play(G, { quiet: true }, 420, (t, q) => {
      // το ρομπότ βαδίζει σε πλέγμα μισού μέτρου και μπορεί να σταθεί σε μια γωνία όπου έπεσε· ο παίκτης απλώς κάνει πίσω
      still = Math.hypot(q.x - at[0], q.z - at[1]) > 0.3 || !G.ev("keys.KeyW") ? ((at = [q.x, q.z]), 0) : still + 1; if (still > 120) (still = 0), (back = 45); if (back-- > 0) G.ev("camYaw+=Math.PI");
      if (t > 2 && G.ev("MOVE.k>0.5&&!LVL.ride&&POW.can()&&!keys.KeyC") && G.ev("POW.use()")) uses++; }); L = G.J("FEAR.log"); } while (!r.won && ++i < 3);
    const times = ORDER[id].map((k) => L.filter((e) => e[1] === k).length);
    ok(id + " με " + form, r.won && uses > 1, r.t.toFixed(0) + "″, " + uses + " φορές, ζωή που χάθηκε " + r.hurt.toFixed(2) + ", προσπάθεια " + (i + 1)); ok("  κάθε σκηνή έγινε, μία φορά", times.every((n) => n === 1), ORDER[id].map((k, j) => k + times[j]).filter((q) => !/1$/.test(q)).join(" ") || times.length); done(G);
  }
};
let G;

// Ο Θάνατος ως φύλακας (js/34b-guard.js): μένει κοντά, δεν περνιέται, δεν εμποδίζει, δεν αφήνει τίποτα πίσω του.
T["φύλακας"] = async () => {
  if (!require("fs").existsSync(__dirname + "/../../js/02h-death.js")) return console.log("     δεν υπάρχει εδώ");
  const was = process.env.SIM_MODELS; process.env.SIM_MODELS = "models/death";
  const ready = async (G) => { for (let i = 0; i < 150 && G.ev("DEATH.state") !== "ready"; i++) await G.run(0.1); };
  const none = quiet + "st='out';tm=1e9;santa.visible=false;AW.forEach(HALL.free);AW.length=0;SUM.q=[];hurt=0;";
  const M = "[GUARD.mode,GUARD.solid,DEATH.gone,Math.hypot(PL.x-GUARD.x,PL.z-GUARD.z),GUARD.mode==='on'&&!GUARD.free(GUARD.x,GUARD.z,.3),Math.hypot(cam.position.x-GUARD.x,cam.position.z-GUARD.z),PL.x,PL.z,Math.abs(PL.y-jy-GUARD.y),GUARD.mode==='on'&&GUARD.crowd(GUARD.x,GUARD.z,.4)]";
  // κλήση: ένας κακός κοντά, και αμέσως μετά ο χώρος αδειάζει. sec: πόσο κοιτάμε μετά τη διαταγή
  const call = (G, x, z, yaw, up) => { G.ev("POW.clear();" + none + `lvl='${up ? "up" : "down"}';climb=cPipe=false;onR=0;jy=vy=0;PL.set(${x},${up ? "IY" : 0},${z});camYaw=${yaw};manualT=1e9`); stand(G); for (let i = 0; i < 40; i++) G.frame(); G.ev("santa.visible=true;st='in';tm=99;santa.position.set(PL.x+Math.sin(camYaw)*5,0,PL.z+Math.cos(camYaw)*5);POW.cd=0"); return G.ev("POW.use()"); };
  const watch = (G, sec, each) => {
    const r = { n: 0, near: 0, gone: 0, long: 0, far: 0, min: 9, wall: 0, cam: 9, crowd: 0, rises: 0 }; let run = 0, vis = !G.ev("DEATH.gone");
    for (let i = 0; i < sec * 60; i++) {
      if (each && each(i / 60) === false) break; G.ev("hurt=0"); G.frame(); const q = G.J(M); if (q[0] === "end" || !q[0]) break;
      r.n++; if (q[2]) (r.gone++, (r.long = Math.max(r.long, ++run))); else { run = 0; if (!vis) r.rises++; if (q[0] === "on" && q[3] < 2.8) r.near++; if (q[0] === "on") (r.far = Math.max(r.far, q[3])), (r.cam = Math.min(r.cam, q[5])); if (q[4]) r.wall++, (r.wallAt = G.J("[GUARD.x,GUARD.z,GUARD.slot,PL.x,PL.z].map((v)=>+v.toFixed(2))")); if (q[9]) r.crowd++; } vis = !q[2];
      if (q[1] && q[8] < 0.6) r.min = Math.min(r.min, q[3]);
    }
    r.near = +(r.near / r.n).toFixed(3); r.long = +(r.long / 60).toFixed(2); ["min", "far", "cam"].forEach((k) => (r[k] = +r[k].toFixed(2))); return r;
  };
  const fine = (r) => r.min >= 0.88 && !r.wall && r.cam > 0.9;
  let G = await start("shade"); await ready(G);
  // LEGENDARY και MYTHIC: φυλάει όσο λείπουν οι κακοί, ως το τέλος της απουσίας
  { const T = {}; for (const f of ["shade", "shade2"]) { G.ev(`SG_FORM.set('${f}')`); G.frame(); await ready(G); call(G, 9, -12, Math.PI); let gone = 0, on = 0, seen = 0, last = 0; for (let i = 0; i < 20 * 60 && G.ev("POW.on>0"); i++) { G.ev("hurt=0"); G.frame(); const q = G.J("[POW.gone,GUARD.mode,DEATH.gone,Math.hypot(PL.x-GUARD.x,PL.z-GUARD.z),POW.on]"); if (!q[0]) continue; gone++; if (q[1] === "on") { on++; last = q[4]; } if (!q[2] && q[3] < 2.8) seen++; } T[f] = [gone, on, seen, last * 60].map((v) => +(v / 60).toFixed(2)); }
    ok("φυλάει ως το τέλος: Legendary 10, Mythic 12,5 δευτερόλεπτα", Math.abs(T.shade[0] - 10) < 0.1 && Math.abs(T.shade2[0] - 12.5) < 0.1 && T.shade2[2] > 12.3 && T.shade[2] > 9.8 && Math.abs(T.shade2[1] - T.shade[1] - 2.5) < 0.2, T);
    G.ev("SG_FORM.set('shade')"); G.frame(); }
  // ανοιχτός χώρος
  let u = call(G, 9, -12, Math.PI); let r = watch(G, 3.2); ok("όσο διατάζει είναι στέρεος και δεν τον αγγίζει", u && r.min >= 0.88 && !r.gone, r);
  r = watch(G, 9); ok("στέκεται δίπλα του συνέχεια ώσπου να ξανάρθουν", fine(r) && r.near > 0.93 && !r.gone && r.far < 2.8, r);
  call(G, 9, 3, Math.PI); watch(G, 3.2); walk(G, Math.PI); r = watch(G, 5); stand(G); for (let i = 0; i < 20; i++) G.frame(); walk(G, 0); const e = watch(G, 1.5); stand(G); ok("στριμωγμένος ανάμεσα στις καρέκλες: δεν μπαίνει σε έπιπλο, και ξαναβγαίνει μόλις φύγει από εκεί", fine(r) && !r.crowd && !G.ev("DEATH.gone") && fine(e), [r, e.gone]);
  call(G, 9.5, -7, Math.PI); watch(G, 3.2); walk(G, Math.PI); r = watch(G, 5); stand(G); ok("τον ακολουθεί όταν τρέχει, χωρίς να μείνει πίσω", fine(r) && r.near > 0.85 && !r.crowd && r.far < 3 && G.ev("PL.z") < -25, r);
  call(G, 9, -12, Math.PI); watch(G, 3.2); r = watch(G, 9, (t) => G.ev(`camYaw=${Math.PI}+Math.sin(${t}*1.3)*3`)); ok("γυρίζει η κάμερα γύρω γύρω: ποτέ μέσα του, ποτέ πάνω στον παίκτη", fine(r) && r.near > 0.6, r);
  // ρομπότ που πέφτει ίσια πάνω του
  const ram = async (name, o) => {
    let worst = 0, hit = 0, w = null, all = [];
    for (let k = 0; k < (o.n || 4); k++) {
      call(G, o.x, o.z, o.yaw + (o.turn || 0) * k, o.up); watch(G, 3.3 + k * 0.37);
      if (o.at) G.ev(`PL.x=${o.x};PL.z=${o.z};GUARD.hide();DEATH.spawn(${o.at[0]},${o.at[1]},0,{y:GUARD.y,t:0,auto:false,mute:true,rise:.1});GUARD.mode='on';GUARD.solid=true;GUARD.x=${o.at[0]};GUARD.z=${o.at[1]};GUARD.slot=-1`);
      const [x, z, gx, gz] = G.J("[PL.x,PL.z,GUARD.x,GUARD.z]"), d = Math.hypot(gx - x, gz - z), a = Math.atan2(gx - x, gz - z), far = o.far || d + 1.2, c0 = G.ev("GUARD.log.push"); let t = 0;
      G.ev(`camYaw=${o.keep ? "camYaw" : a};manualT=1e9;STICK.on=true;STICK.x=Math.sin(camYaw-(${a}));STICK.y=Math.cos(camYaw-(${a}))`);
      const until = (s) => { t = s; const p = G.J("[PL.x,PL.z]"); return (p[0] - x) * Math.sin(a) + (p[1] - z) * Math.cos(a) < far; }, q = watch(G, 5, until), mine = t; stand(G);
      // ο ίδιος δρόμος χωρίς κανέναν: πόσο θα έκανε έτσι κι αλλιώς
      G.ev(`POW.clear();PL.x=${x};PL.z=${z}`); G.frame(); G.ev(`camYaw=${o.keep ? "camYaw" : a};STICK.on=true;STICK.x=Math.sin(camYaw-(${a}));STICK.y=Math.cos(camYaw-(${a}))`); watch(G, 0.01); for (let i = 0; i < 300 && until(i / 60); i++) G.frame(); stand(G);
      const late = mine - t; all.push(+late.toFixed(2)); if (t > 4.9) worst = 98; if (late > worst) (worst = late), (w = q); if (q.min < 0.88 || q.wall) (worst = 99), (w = q); if (G.ev("GUARD.log.push") > c0) hit++;
    }
    ok(name + ": περνά με το πολύ 0,7 δευτ. καθυστέρηση", worst < 0.7, [all, "επαφές " + hit, w]);
  };
  await ram("ίσια πάνω του, ανοιχτή αίθουσα", { x: 9, z: -12, yaw: Math.PI, turn: 1.57 });
  await ram("  με την κάμερα ακίνητη", { x: 9, z: -12, yaw: Math.PI, turn: 1.57, keep: 1 });
  G.ev("WS.open=true;TK.s=16");
  await ram("πόρτα του εργαστηρίου, στέκεται στο άνοιγμα", { x: 9, z: -31.5, yaw: Math.PI, at: [9, -33.6], far: 3 });
  await ram("διάδρομος του ορόφου", { x: 22, z: 11.5, yaw: Math.PI / 2, at: [24, 11.5], up: 1 });
  await ram("γωνία: ο παίκτης μέσα, εκείνος μπροστά του", { x: 13.8, z: -30.5, yaw: -Math.PI / 4, at: [12.9, -29.4], far: 2.6 });
  // περιπλάνηση: δύο λεπτά με τυχαία στροφή κάθε τόσο, ο φύλακας πάντα εδώ. Πόσο τον κράτησε το πολύ μία επαφή;
  for (const [name, x, z, up] of [["αίθουσα", 9, -12, 0], ["εργαστήριο", 9, -45, 0], ["όροφος: διάδρομος", 24, 11.5, 1], ["μπαλκόνι", -5, 11, 1], ["αίθουσα των τεράτων", -20, -8, 0]]) {
    let seed = 7, a = 0, next = 0, push = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const from = G.ev(up ? "'up'" : "'down'");
    call(G, 9, -12, Math.PI); watch(G, 3.2); G.ev(`lvl='${from}';PL.set(${x},${up ? "IY" : 0},${z});TK.s=16;HALL.on=true`);
    const q = watch(G, 60, (t) => { if (t > next) (a += (rnd() - 0.5) * 4), (next = t + 0.6 + rnd() * 1.6); push = Math.max(push, G.ev(`POW.on=9;HALL.figs.forEach((f)=>f.g.visible=false);camYaw=${a};STICK.on=true;STICK.x=0;STICK.y=1;GUARD.push`)); }); stand(G);
    ok("περιπλάνηση, " + name, fine({ ...q, cam: 9, wall: q.wall > 4 }) && push < 0.45 && q.near > 0.3, { ...q, push: +push.toFixed(2), at: G.J("[PL.x,PL.z].map((v)=>+v.toFixed(1))"), out: G.ev("GUARD.log.out"), st: G.J("[state,TLK.on,POW.on,TK.s,GUARD.mode]") });
  }
  // σωλήνας / σκάλα: λείπει, και ξαναβγαίνει
  call(G, 9, 3, Math.PI); watch(G, 4); G.ev("climb=true;PL.y=3;cy=3"); r = 0; for (let i = 0; i < 90; i++) { G.ev("climb=true;cWall=false;cy=3;STICK.on=false"); G.frame(); if (i > 30 && !G.ev("DEATH.gone")) r++; } G.ev("climb=false;lvl='down';jy=vy=0;PL.set(9,0,3)"); let b = 0; for (; b < 240 && G.ev("DEATH.gone"); b++) G.frame(); ok("στη σκάλα λείπει, και όταν πατήσει κάτω ξαναβγαίνει", !r && b < 90, [r, (b / 60).toFixed(2)]);
  call(G, 9, -12, Math.PI); watch(G, 4); G.ev("lvl='up';PL.set(-6,IY,11)"); G.frame(); r = watch(G, 5); ok("μπαλκόνι: ξαναβγαίνει δίπλα του, πάνω", G.ev("Math.abs(GUARD.y-IY)<.01") && r.near > 0.6 && fine(r), r);
  G.ev(none + "climb=false;lvl='down';jy=vy=0;PL.set(9,0,-12)"); await G.run(0.5);
  // χάνεται στη στιγμή
  const n0 = G.ev("scene.children.length"); call(G, 9, -12, Math.PI); watch(G, 5); G.click("#exBtn"); await G.run(0.1); ok("παύση: χάνεται", G.ev("state") === "paused" && G.ev("DEATH.gone&&!DEATH.g.visible"), ""); G.ev("document.getElementById('pause').lastChild.onclick()"); b = 0; for (; b < 200 && G.ev("DEATH.gone"); b++) G.frame(); ok("  και μετά ξαναβγαίνει", b < 60, b);
  G.ev("TLK.on=true"); await G.run(0.15); ok("διάλογος: χάνεται", G.ev("DEATH.gone&&!GUARD.solid"), ""); G.ev("TLK.on=false");
  G.ev("startPrison()"); await G.run(1.2); ok("αλλαγή τόπου: δεν τον ακολουθεί", G.ev("DEATH.gone&&!GUARD.on"), G.ev("GUARD.mode"));
  // φυλακή
  G.ev(none + "PRI.free=true;PRI.gp=0;PRI.gsI=99;PRI.vt=99;PL.set(0,0,-192);camYaw=0;jy=0;POW.cd=0;PRI.g[0].g.position.set(0,0,-188)"); await G.run(0.6); u = G.ev("POW.use()"); watch(G, 3.2); r = watch(G, 9); ok("φυλακή: φυλάει και εδώ", u && fine(r) && r.near > 0.6, r);
  await G.run(2); ok("δεν μένει τίποτα", G.ev("!GUARD.on&&DEATH.gone&&!DEATH.keep&&!scene.children.includes(DEATH.g)"), ""); void n0; done(G);
  // χωρίς μοντέλο: η σιλουέτα είναι κι αυτή στέρεη, κάνει στην άκρη, και φεύγει μόνη της
  G = await start("shade"); G.ev("DEATH.state='bad';DEATH.load=()=>Promise.resolve(false)"); u = call(G, 9, -12, Math.PI); for (let i = 0; i < 70; i++) G.frame(); { let min = 9, t = 0; const p = G.J("[GUARD.x,GUARD.z,PL.x,PL.z]"), a = Math.atan2(p[0] - p[2], p[1] - p[3]), sil = G.ev("POW.sil()"); walk(G, a); for (; t < 180; t++) { G.ev(`camYaw=${a}`); G.frame(); const m = G.J(M); if (m[1]) min = Math.min(min, m[3]); if ((m[6] - p[2]) * Math.sin(a) + (m[7] - p[3]) * Math.cos(a) > 3) break; } stand(G); await G.run(4); ok("σιλουέτα (το μοντέλο δεν κατέβηκε): στέρεη, δεν κλείνει τον δρόμο, φεύγει", u && sil && min >= 0.88 && t < 90 && !G.ev("POW.sil()") && G.ev("POW.gone"), [+min.toFixed(2), (t / 60).toFixed(2)]); } done(G);
  // πίστες: ρομπότ που παίζει ολόκληρη την πίστα με τον φύλακα δίπλα του όσο γίνεται
  const { play } = require("./levels-bot.js");
  if (!process.env.FAST) for (const id of ["lapland", "iceland", "greenland", "siberia"]) for (const form of id === "lapland" ? ["shade", "shade2"] : ["shade"]) {
    let rr, q, i = 0; do { G = J(await open(id)); G.ev(`SG_FORM.set('${form}')`); await ready(G); q = { n: 0, vis: 0, near: 0, min: 9, wall: 0, cam: 9, uses: 0, out: 0, wallAt: 0 };
      rr = await play(G, { quiet: true }, 420, () => { if (G.ev("POW.can()") && G.ev("POW.use()")) q.uses++; if (!G.ev("GUARD.on")) return; const m = G.J(M); if (m[0] === "end") return; q.n++; if (!m[2]) { q.vis++; if (m[3] < 2.8) q.near++; if (m[0] === "on") q.cam = Math.min(q.cam, m[5]); if (m[4]) (q.wall++, (q.wallAt = [m[6], m[7] - 400].map((v) => +v.toFixed(1)))); } if (m[1]) q.min = Math.min(q.min, m[3]); });
      q.out = G.ev("GUARD.log.out"); } while (!rr.won && ++i < 3);
    ["min", "cam"].forEach((k) => (q[k] = +q[k].toFixed(2))); q.vis = +(q.vis / q.n).toFixed(2); q.near = +(q.near / q.n).toFixed(2);
    ok(id + " (" + form + "): ολόκληρη η πίστα με φύλακα, ποτέ μέσα στον παίκτη ή σε τοίχο", rr.won && q.uses > 0 && q.min >= 0.88 && !q.wall && q.near > 0.35, [rr.t.toFixed(0) + "″", "προσπάθεια " + (i + 1), q]); await G.run(0.3); ok("  στο τέλος δεν μένει", G.ev("DEATH.gone&&!GUARD.on"), ""); done(G);
  }
  if (was === undefined) delete process.env.SIM_MODELS; else process.env.SIM_MODELS = was;
};

T["ρεκόρ"] = async () => {
  const S = new Map([["nk_best", "900"], ["sg_players", JSON.stringify({ active: "a", list: [{ id: "a", name: "A", best: 900, last: 100, games: 3, chap: 0, hist: [], keys: {}, lv: { pole: { best: 900, last: 100, games: 3, done: true, md: 2, tm: 1500, stars: 1 }, lapland: { best: 400, last: 1, games: 1, done: true, stars: 2, md: 1, tm: 300 } } }] })]]);
  let G = await start("plasma", S); await G.run(0.3); G.ev("score=5000;P8.end=true;finish(true)"); let r = G.J("[PLAYERS.cur().best,PLAYERS.cur().lv.pole]");
  ok("με ιδιότητα: τα παλιά ρεκόρ μένουν όπως ήταν", r[0] === 900 && r[1].best === 900 && r[1].tm === 1500 && r[1].md === 2 && r[1].stars === 1 && +S.get("nk_best") === 900, r); ok("  και το καινούργιο γράφεται χωριστά", r[1].pb >= 5000 && r[1].ptm < 1500 && r[1].pmd > 0 && r[1].done, r[1]);
  ok("  στην καρτέλα με ⚡, χωρίς λόγια", /pwR/.test(G.ev("REW.row('pole')")) && !/[a-z]{3,}/i.test(G.ev("REW.row('pole')").replace(/<[^>]*>/g, "")), "");
  G = await start("survivor", S); G.ev("score=1200;PLAYERS.cur().run.pole={t:10};P8.end=true;finish(true)"); r = G.J("[PLAYERS.cur().best,PLAYERS.cur().lv.pole]"); ok("χωρίς ιδιότητα γράφεται στα κανονικά", r[1].best >= 1200 && r[1].tm === 10 && r[1].pb >= 5000, r[1]);
  G = await start("survivor", S); G.ev("SG_FORM.set('chasapis')"); await G.run(0.5); G.ev("SG_FORM.set('survivor')"); await G.run(0.5); G.ev("score=90000;finish(false)"); r = G.J("PLAYERS.cur().lv.pole"); ok("όποιος αλλάζει ήρωα στη μέση δεν ξεγελά το ρεκόρ", r.best < 90000 && r.pb === 90000, r);
  G = J(await open("lapland", S)); G.ev("SG_FORM.set('plasma')"); await G.run(0.5); G.ev("LVL.stars.forEach((q)=>q.got=true);LVL.won=true;score=700;finish(true)"); r = G.J("PLAYERS.cur().lv.lapland"); ok("πίστα: πόντοι, αστέρια, χρόνος χωριστά", r.best === 400 && r.stars === 2 && r.tm === 300 && r.md === 1 && r.pstars === 3 && r.pb >= 700, r); ok("τίποτα άλλο δεν αποθηκεύεται", ![...S.keys()].some((k) => /pow|pw/i.test(k)), [...S.keys()]); done(G);
};

(async () => {
  for (const k in T) if (!only || only === k) { console.log("— " + k); await T[k](); }
  ok("κανένα σφάλμα στον κώδικα", !errs.length, errs.slice(0, 2).join(" | ") || "0");
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
