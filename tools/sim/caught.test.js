// Η οθόνη της ήττας: ποιος έπιασε τον παίκτη (js/21b-caught.js), με τα αληθινά μοντέλα.
//   node tools/sim/caught.test.js        (THREE_DIR=φάκελος του three r128)
"use strict";
const boot = require("./boot.js");
let fail = 0;
const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const quiet = "st='out';tm=1e9;santa.visible=false;blackT=scareT=1e9;pwT=musT=1e9;dr.t=1e9;";
// εννιά κινητά στο πλάι, και πόσο κόβει η εγκοπή δεξιά και αριστερά
const PHONES = [[568, 320, 0], [667, 375, 0], [736, 414, 0], [812, 375, 62], [844, 390, 62], [852, 393, 62], [896, 414, 62], [932, 430, 62], [956, 440, 62]];
(async () => {
  const G = boot({ stages: true, models: true, patch: [] });
  G.J = (s) => JSON.parse(G.ev("JSON.stringify(" + s + ")"));
  for (let i = 0; i < 1200 && !G.ev("SPEED.ready&&NPC.ready&&MON.done"); i++) await G.run(0.1);
  ok("το παιχνίδι άνοιξε", G.ev("SPEED.ready&&MON.done"));
  G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(1);
  const w = G.D.document.querySelector("#warnOk"); if (w && G.ev("state") !== "play") G.click("#warnOk");
  for (let i = 0; i < 600 && G.ev("state") !== "play"; i++) await G.run(0.1);
  G.ev("endIntro();PLAYERS.cur().mercy=1"); // η χάρη του πρώτου πιασίματος έχει ήδη δοθεί (js/34c-first.js)
  for (let i = 0; i < 900 && !G.ev("STAGE.all()"); i++) { G.ev(quiet + "WATCH.next=1e9;hurt=0"); await G.run(0.1); }
  ok("μέσα στο σπίτι", G.ev("state==='play'&&!INT.on&&STAGE.all()"));
  // δίσκος του τι έπαιξε, ήχοι, και τι είναι στη σκηνή
  G.ev(`var EYE=0,SCR=0;{const a=drawFace;drawFace=function(...q){EYE++;return a(...q)};const b=screamSnd;screamSnd=function(...q){SCR++;return b(...q)}}
    var BUILT=(q)=>{for(let i=0;i<40&&!q.done;i++)NPC.one(q);return q.done};
    var FACE=()=>CAUGHT.scene.children.filter((o)=>o.type==='Group').length;
    var OV=()=>$('ov').style.display==='flex'`);
  const house = "TK.s=14;lvl='down';climb=cPipe=falling=false;cPipe=false;jy=vy=0;hurt=.5;PL.set(9,0,-12);WATCH.next=1e9;WATCH.on=false;WATCH.g.visible=false;";
  // περιμένει ώσπου να φανούν τα κουμπιά· σε πόση ώρα
  const wait = async () => { const t0 = G.clock.now; for (let i = 0; i < 300 && !G.ev("OV()"); i++) G.frame(); return (G.clock.now - t0) / 1000; };
  const retry = async () => { G.click("#go"); G.frame(); const r = G.J("[state,CAUGHT.on,FACE(),document.documentElement.classList.contains('caught'),scene.children.length,OV()]"); return r; };
  const NAMES = { demios: "Δήμιος", giatros: "Γιατρός", archiereas: "Αρχιερέας", chasapis: "Χασάπης", thermastis: "Θερμαστής", plasma: "Πλάσμα", shade: "Σκιά", gen: "Στρατηγός", drowned: "Πνιγμένος" };
  const KINDS = G.J("MON.KINDS");
  // τι κρατά: όσα τρίγωνα είναι δεμένα στο χέρι πέρα από τα δάχτυλα, και αν φαίνονται στην εικόνα μαζί με το πρόσωπο
  G.ev(`var VIEW=(t,W,H,cut)=>{const a=innerWidth,b=innerHeight;innerWidth=W;innerHeight=H;CAUGHT.cut=cut||0;CAUGHT.frame(t);const v=new THREE.Vector3(),box=()=>[9,9,-9,-9],R={head:box(),r:box(),l:box(),far:0,bad:0},e=CAUGHT.eye;
    e.updateMatrixWorld(true);CAUGHT.scene.updateMatrixWorld(true);const put=(q)=>{const x=(v.x+1)/2,y=(1-v.y)/2;q[0]=Math.min(q[0],x);q[1]=Math.min(q[1],y);q[2]=Math.max(q[2],x);q[3]=Math.max(q[3],y)};
    CAUGHT.scene.traverse((o)=>{if(o.isSkinnedMesh){const B=o.skeleton.bones,g=o.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,use=new Set(g.index.array);o.skeleton.update();
        for(const i of use){let best=0,bn=0,sum=0;for(const c of ['X','Y','Z','W']){const s=sw['get'+c](i);sum+=s;if(s>best)best=s,bn=si['get'+c](i)}
          const n=(B[bn]||{}).name||'';const k=n==='Head'?'head':/_r$/.test(n)&&/hand|index|middle|ring|pinky|thumb/.test(n)?'r':/_l$/.test(n)&&/hand|index|middle|ring|pinky|thumb/.test(n)?'l':'';if(!k)continue;
          v.fromBufferAttribute(p,i);o.boneTransform(i,v);v.divideScalar(sum);v.applyMatrix4(o.matrixWorld);if(!isFinite(v.x+v.y+v.z)){R.bad++;continue}v.project(e);put(R[k])}}
      else if(o.isMesh&&o.parent){let q=o.parent;while(q&&!q.isBone)q=q.parent;const k=q&&(/hand_r/.test(q.name)?'r':/hand_l/.test(q.name)?'l':'');if(!k)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(e);put(R[k])}}});
    innerWidth=a;innerHeight=b;for(const k of ['head','r','l'])R[k]=R[k].map((x)=>+x.toFixed(3));return R}`);
  const room = (k, who) => {
    const rows = [];
    for (const [W, H, ins] of PHONES) for (const [t, cut] of [[2.2, 0], [3, 1.9]]) {
      const r = G.J(`VIEW(${t},${W},${H},${cut})`), s = ins / W, lim = cut ? 0.71 : 1 - s;
      const hx = (r.head[0] + r.head[2]) / 2, why = [];
      if (r.bad) why.push("NaN");
      if (r.head[0] < s || r.head[2] > lim) why.push("πρόσωπο x " + r.head[0] + "–" + r.head[2]);
      if (r.head[1] < -0.03) why.push("κορυφή " + r.head[1]);
      if (r.r[0] < 9 && r.r[0] < s * 0.5 - 0.02) why.push("δεξί χέρι x " + r.r[0]);
      if (r.r[1] < -0.02 && r.r[1] !== 9) why.push("όπλο πάνω " + r.r[1]);
      if (r.r[2] > lim + 0.02) why.push("δεξί ως " + r.r[2]);
      if (r.l[2] > lim + 0.03 && r.l[1] < 1) why.push("αριστερό χέρι x " + r.l[2]);
      if (r.l[1] < -0.02) why.push("αριστερό πάνω " + r.l[1]);
      if (r.head[3] - r.head[1] < 0.38) why.push("μικρό πρόσωπο " + (r.head[3] - r.head[1]).toFixed(2));
      if (why.length) rows.push(W + (cut ? "·κουμπιά " : " ") + why.join(", "));
    }
    ok(who + ": πρόσωπο και όπλο χωρούν στα εννιά μεγέθη, έξω από τα κουμπιά", !rows.length, rows.slice(0, 6).join(" | ") || "18 εικόνες");
  };
  // ---- Πόλος: καθένας από τους έξι τον πιάνει στ' αλήθεια ----
  const n0 = G.ev(house + "scene.children.length");
  for (let i = 0; i < KINDS.length; i++) {
    const k = KINDS[i];
    G.ev(quiet + house + `AW.forEach(HALL.free);AW.length=0;SUM.q=[];awT=99;EYE=SCR=0;FF=HALL.mk(${i},PL.x+5,PL.z);BUILT(NPCQ.find((q)=>q.g===FF.g));AW.push(FF);camYaw=${i % 2 ? 0 : 3.14}`);
    G.frame();
    const kids = G.ev("scene.children.length");
    G.ev("FF.g.position.set(PL.x+.9,0,PL.z)");
    let j = 0; for (; j < 240 && G.ev("state") === "play"; j++) { G.ev(quiet); G.frame(); }
    const r = G.J("[state,CAUGHT.on,CAUGHT.kind,FACE(),EYE,SCR]");
    ok(NAMES[k] + ": αυτός που τον έπιασε", r[0] === "over" && r[1] && r[2] === k && r[3] === 1 && r[4] === 0, r.join());
    G.frame(); ok("  πρώτα σκοτάδι και σιωπή", r[5] === 0 && !G.ev("CAUGHT.scene.children.find((o)=>o.type==='Group').visible||SCR"));
    const t = await wait(), s = G.J("[EYE,SCR,CAUGHT.t]");
    ok("  τα κουμπιά στον ίδιο χρόνο με πριν, ένας ήχος, κανένα μάτι", t > 1.7 && t <= 1.95 && s[0] === 0 && s[1] === 1, t.toFixed(2) + " δευτ.");
    room(k, "  " + NAMES[k]);
    const arms = G.J("(()=>{const o={};CAUGHT.scene.traverse((m)=>m.isSkinnedMesh&&(o[(m.geometry===MON.G[CAUGHT.kind].geo||m.geometry===MON.G[CAUGHT.kind].trunk)?'body':m.geometry===MON.G.demios.iron?'cleaver':'x']=m.geometry.index.count/3));return o})()");
    ok("  με το δικό του όπλο", !!arms.body && (/chasapis|demios/.test(k) ? arms.cleaver === 808 : !arms.cleaver), JSON.stringify(arms));
    await G.run(1.5);
    const q = await retry();
    ok("  Retry αμέσως, και δεν μένει τίποτα", q[0] === "play" && !q[1] && q[2] === 0 && !q[3] && q[4] === kids && !q[5], q.join());
    await G.run(0.2);
    G.ev("if(INT.on)endIntro()");
  }
  // ---- Δεύτερη φορά ο ίδιος ----
  const grab = (i) => { G.ev(quiet + house + `AW.forEach(HALL.free);AW.length=0;EYE=SCR=0;FF=HALL.mk(${i},PL.x+.9,PL.z);AW.push(FF)`); G.ev("finish(false)"); };
  grab(5); let t = await wait(); const a1 = G.J("[CAUGHT.kind,CAUGHT.short]");
  ok("ο ίδιος στη σειρά: πιο σύντομα", a1[0] === "plasma" && a1[1] && t < 1.25, t.toFixed(2)); room("plasma", "  δεύτερη εκδοχή, Πλάσμα"); await retry();
  for (const i of [0, 1, 2, 3, 4]) { G.ev("CAUGHT.kind=MON.KINDS[" + i + "];CAUGHT.alt=0"); grab(i); G.frame(); room(KINDS[i], "  δεύτερη εκδοχή, " + NAMES[KINDS[i]]); await retry(); }
  // ---- Άγγιγμα ----
  grab(3); await G.run(0.1); G.ev("CAUGHT.tap()"); ok("το κουμπί που κρατούσε τη στιγμή που πιάστηκε δεν το προσπερνά", !G.ev("OV()"));
  await G.run(0.3); G.ev("CAUGHT.tap()"); ok("ένα άγγιγμα φέρνει τα κουμπιά αμέσως", G.ev("OV()&&CAUGHT.on")); ok("  που πατιούνται μια στιγμή αργότερα, όχι με το ίδιο άγγιγμα", G.ev("$('ov').style.pointerEvents") === "none");
  await G.run(0.3); ok("  (0,22 δευτ.)", G.ev("$('ov').style.pointerEvents") === ""); await G.run(3); ok("  και δεν ανοίγουν δεύτερη φορά", G.ev("OV()")); await retry();
  // ---- Η Σκιά ----
  G.ev(quiet + house + "AW.forEach(HALL.free);AW.length=0;EYE=0;BUILT(WATCH.q);hurt=.9;PL.set(9,0,-12);WATCH.on=true;WATCH.t=3;WATCH.g.visible=true;WATCH.g.position.set(9.8,0,-12)");
  for (let i = 0; i < 200 && G.ev("state") === "play"; i++) G.frame();
  ok("Σκιά: αυτή του πήρε την τελευταία ζωή", G.ev("state==='over'&&CAUGHT.on&&CAUGHT.kind==='shade'"), G.ev("CAUGHT.kind+hurt")); await wait(); room("shade", "  Σκιά"); ok("  δέκα νύχια, ένα σε κάθε δάχτυλο", G.ev("(()=>{let n=0;CAUGHT.scene.traverse((o)=>{if(o.isSkinnedMesh&&o.geometry.attributes.pbr&&o.geometry.attributes.position.count<400)n=new Set(Array.from(o.geometry.attributes.skinIndex.array).filter((v,i)=>i%4===0)).size});return n})()") === 10); await retry();
  // ---- Κανείς ----
  for (const [n, c, eye] of [["πτώση", "PL.set(9,0,-12);hurt=.9;fallHit(9)", 0], ["βόμβα", "deathBy='bomb';finish(false)", 0], ["κανείς κοντά του", "finish(false)", 1]]) {
    G.ev(quiet + house + "AW.forEach(HALL.free);AW.length=0;EYE=0;WATCH.g.position.set(-9,0,9)"); G.ev(c); await G.run(2.2);
    ok("χωρίς τέρας, " + n + ": όπως πριν", G.ev("state==='over'&&!CAUGHT.on&&OV()") && (G.ev("EYE") > 0) === !!eye, "μάτι " + G.ev("EYE")); await retry();
  }
  // ---- Σκάλα, σωλήνας ----
  for (const [n, c] of [["σε σκάλα", "climb=true;cw='F'"], ["σε σωλήνα", "climb=true;cPipe=true;pu=2"]]) {
    G.ev(quiet + house + "AW.forEach(HALL.free);AW.length=0;EYE=0;FF=HALL.mk(4,PL.x+.8,PL.z);AW.push(FF);" + c); G.ev("finish(false)"); await G.run(2.1);
    ok(n + ": το ίδιο", G.ev("CAUGHT.on&&CAUGHT.kind==='thermastis'&&OV()&&!EYE")); G.ev("climb=cPipe=false"); await retry();
  }
  // ---- Ο Στρατηγός τον αρπάζει: φυλακή και αυλή ----
  G.ev("BUILT(NPCQ.find((q)=>q.g===santa))");
  G.ev(quiet + house + "EYE=0;var DONE=0;santa.visible=true;CAUGHT.show(()=>DONE++,santa)"); await G.run(1); ok("Στρατηγός: φαίνεται ο ίδιος", G.ev("CAUGHT.on&&CAUGHT.kind==='gen'&&!DONE"));
  G.ev("CAUGHT.brief=false"); room("gen", "  Στρατηγός"); G.ev("CAUGHT.cut=0;CAUGHT.brief=true"); await G.run(1.1); ok("  και μετά συνεχίζει η ιστορία μόνη της", G.ev("DONE===1&&!CAUGHT.on&&FACE()===0&&state==='play'"));
  // ---- Πίστες ----
  G.ev("MON.ask('greenland')"); for (let i = 0; i < 600 && !G.ev("MON.G.drowned"); i++) await G.run(0.1);
  // στο κυνηγητό του τέλους, όπου ο διώκτης φτάνει όποιον στέκεται· στη Γροιλανδία και με το χτύπημα κάτω από τον λεπτό πάγο
  const thin = "{const s=GREEN.state(),A=LVL.d.spawn;if(!LVL.ride){for(let r=0,ok=LVL.thin(PL.x,PL.z-400);r<60&&!ok;r+=.5)for(let a=0;a<6.3&&!ok;a+=.3){const x=A.x+Math.cos(a)*r,z=A.z+Math.sin(a)*r;if(LVL.thin(x,z)&&LVL.walk(x,z,.3)){PL.set(x,0,z+400);ok=true}}s.safe=s.cool=0;LVL.lock=0;s.st=s.st||{x:PL.x,z:PL.z-400,t:.05};s.st.x=PL.x;s.st.z=PL.z-400}}";
  for (const [id, k, act] of [["lapland", "shade"], ["iceland", "plasma"], ["greenland", "drowned"], ["greenland", "drowned", thin], ["alaska", "miner"], ["siberia", "conductor"]]) {
    G.ev(`var LS=0;(async()=>{await LVL.start('${id}');${act ? "" : `const n=LVL.objs.length,p=LVL.objs[n-1].pts[0];LVL.stop();await LVL.start('${id}',{v:2,fl:0,n,i:n,got:'',keys:LVL.objs.map((q)=>q.o.gives).filter(Boolean),open:[],st:'',he:'',hurt:0,score:0,t:0,x:p.x,z:p.z,yaw:3.14})`}})().then(()=>LS=1,(e)=>LS=String(e))`);
    for (let i = 0; i < 1800 && !G.ev("LS"); i++) await G.run(0.1);
    await G.run(0.5); G.ev("EYE=0;CAUGHT.kind=''");
    let i = 0; for (; i < 5400 && G.ev("state") === "play"; i++) { G.ev(`hurt=.97;${act || ""}`); G.frame(); if (G.ev("state") === "play") G.ev("EYE=0"); if (i % 60 === 0) await G.micro(); }
    const r = G.J("[LVL.id,state,CAUGHT.on,CAUGHT.kind,FACE(),EYE,+hurt.toFixed(2)]");
    if (!r[2]) console.log(G.ev("JSON.stringify([LS,LVL.i,LVL.objs&&LVL.objs.length,FEAR.info&&FEAR.info(),LVL.foes.map((f)=>[f.g.visible,f.g.position.x-PL.x,f.g.position.z-PL.z])])").slice(0, 500));
    ok(id + (act ? ", από κάτω από τον πάγο" : "") + ": ο διώκτης της πίστας", r[1] === "over" && r[2] && r[3] === k && r[4] === 1 && !r[5], r.join());
    const u = await wait(); ok("  κουμπιά στην ώρα τους", u <= 1.95, u.toFixed(2)); if (k === "drowned" && r[2]) room(k, "  Πνιγμένος");
    G.click("#go"); await G.run(1); ok("  Retry: δεν μένει τίποτα", !G.ev("CAUGHT.on") && G.ev("FACE()") === 0 && G.ev("state") !== "over");
    for (let i = 0; i < 600 && !G.ev(`LVL.on&&LVL.id==='${id}'`); i++) await G.run(0.1);
    // κρύο, πάγος, παγίδα: κανείς δεν τον έπιασε
    await G.run(0.5); G.ev("EYE=0;hurt=1;finish(false)"); await G.run(2.2); ok("  χωρίς χτύπημα από τέρας: το κόκκινο μάτι", !G.ev("CAUGHT.on") && G.ev("EYE") > 0 && G.ev("OV()"));
    // τον χτύπησε, σώθηκε, και αργότερα χάθηκε αλλιώς
    G.ev("$('ov').style.display='none';state='play';hurt=0;CAUGHT.stop();CAUGHT.by(LVL.foes[0].g)"); await G.run(1); G.ev('EYE=0'); G.ev("hurt=1;finish(false)"); ok("  παλιό χτύπημα δεν μετρά", !G.ev("CAUGHT.on") && G.ev("EYE") > 0);
    G.ev("LVL.stop();$('ov').style.display='none';state='play';hurt=0");
  }
  ok("κανένα λάθος", !G.stats.errors.length, [...new Set(G.stats.errors)].slice(0, 3).join(" || ").slice(0, 600));
  console.log(fail ? fail + " FAIL" : "ALL PASS");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
