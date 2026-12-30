// Ο Θάνατος (js/02h-death.js) μέσα στο πραγματικό παιχνίδι, με το αληθινό του αρχείο.
//   node tools/sim/death.test.js
"use strict";
const boot = require("./boot.js"), fs = require("fs"), path = require("path");
let fail = 0;
const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
(async () => {
  const G = boot({ stages: true, models: true, patch: [] });
  for (let i = 0; i < 900 && !G.ev("SPEED.ready&&NPC.ready&&MON.done"); i++) await G.run(0.1);
  ok("το παιχνίδι άνοιξε", G.ev("SPEED.ready&&MON.done"));
  ok("δεν κατεβαίνει στο ξεκίνημα", G.ev("DEATH.state") === "no" && !G.ev("Object.keys(LOAD.files).some(u=>/death/.test(u))"));
  ok("πριν φορτώσει, το step δεν κάνει τίποτα", G.ev("DEATH.step(.016);DEATH.gone&&DEATH.g===null"));
  G.ev("DEATH.load()");
  for (let i = 0; i < 300 && G.ev("DEATH.state") === "loading"; i++) await G.run(0.1);
  ok("φορτώνει, μία φορά", G.ev("DEATH.state") === "ready" && G.ev("DEATH.load()===DEATH.load()&&Object.keys(LOAD.files).filter(u=>/death/.test(u)).length") === 1, G.ev("DEATH.state"));
  const tri = G.ev("DEATH.state==='ready'&&DEATH.g.children[0].geometry.index.count/3"), kb = fs.statSync(path.join(__dirname, "../../assets/models/death.glb.gz")).size / 1024;
  ok("ως 16.000 τρίγωνα", tri && tri <= 16000, tri);
  ok("αρχείο ως 700 KB", kb <= 700, Math.round(kb));
  const r = JSON.parse(G.ev(`(()=>{
    const R={runs:[]},H=1/60,V=()=>new THREE.Vector3(),n0=scene.children.length;
    const top=()=>{ // το ψηλότερο σημείο του σχήματος, με τον σκελετό, και αν κάτι έγινε NaN
      const b=DEATH.g.children[0],g=b.geometry,p=V();let hi=-9,bad=0;DEATH.g.updateMatrixWorld(true);b.skeleton.update();
      for(let i=0;i<g.attributes.position.count;i+=7){p.fromBufferAttribute(g.attributes.position,i);b.boneTransform(i,p);p.divideScalar(255);p.applyMatrix4(b.matrixWorld);if(!(Math.abs(p.x)+Math.abs(p.y)<1e3))bad++;hi=Math.max(hi,p.y)}return [hi,bad]};
    R.top=top;const go=(y,o)=>{const q={ph:[],hi:-9,bad:0,hit:0,ok:DEATH.spawn(3,4,.6,Object.assign({y,mute:true},o))},P=DEATH.g.position;q.size=DEATH.size;q.in=scene.children.length-n0;q.calls=DEATH.g.children.length;
      let t=0;for(;t<9&&!DEATH.gone;t+=H){if(DEATH.phase!==q.ph[q.ph.length-1])q.ph.push(DEATH.phase);q.hit=Math.max(q.hit,DEATH.hit);if(Math.round(t/H)%12===0){const k=top();q.hi=Math.max(q.hi,k[0]-y);q.bad+=k[1]}DEATH.step(H)}
      q.t=t;q.gone=DEATH.gone;q.out=scene.children.length-n0;q.at=[P.x,P.y,P.z].join();return q};
    R.runs.push(go(0,{top:6}),go(0,{top:6}),go(3.1,{top:2.6}),go(0,{top:2.3}));
    DEATH.spawn(0,0,0,{y:0,top:6,t:0,auto:false,mute:true});for(let i=0;i<600;i++)DEATH.step(H);R.stay=DEATH.phase+DEATH.hit;DEATH.gesture();for(let i=0;i<60;i++)DEATH.step(H);R.ges=DEATH.hit;
    DEATH.spawn(1,1,0,{top:6,mute:true});R.again=DEATH.phase+(scene.children.length-n0);DEATH.clear();R.clear=DEATH.gone&&scene.children.length===n0;
    const t0=Date.now();DEATH.spawn(0,0,0,{y:0,top:6,t:0,mute:true});for(let i=0;i<2000;i++)DEATH.step(H);R.ms=(Date.now()-t0)/2000;DEATH.clear();
    R.room=DEATH.room(PL.x,PL.y,PL.z,0);DEATH.top=0;return JSON.stringify(R)})()`));
  const [a, b, c, d] = r.runs;
  ok("βγαίνει, στέκεται, φεύγει", a.ok && a.gone && a.ph.join() === "rise,stand,sink", a.ph + " " + a.t.toFixed(2) + " δευτ.");
  ok("απλώνει το χέρι", a.hit === 1);
  ok("δύο φορές στη σειρά το ίδιο", b.ok && b.gone && b.ph.join() === a.ph.join() && Math.abs(a.t - b.t) < 0.02);
  ok("ένα πράγμα στη σκηνή, δύο εντολές, και μετά τίποτα", a.in === 1 && a.calls === 2 && r.runs.every((q) => q.out === 0));
  ok("κανένα σημείο δεν χάνεται", r.runs.every((q) => q.bad === 0));
  ok("σε ψηλό χώρο ολόκληρος", a.size === 1 && a.hi > 2.6 && a.hi < 3.05, a.hi.toFixed(2));
  ok("διάδρομος 2,60 μ.: χωρά", c.hi < 2.6 && c.hi > 2.2, c.hi.toFixed(2) + " μ., κλίμακα " + c.size.toFixed(2));
  ok("ταβάνι 2,30 μ.: χωρά", d.hi < 2.3, d.hi.toFixed(2));
  ok("μένει όσο θέλει ο κώδικας, και απλώνει το χέρι όταν το ζητήσει", r.stay === "stand0" && r.ges === 1, r.stay + " " + r.ges);
  ok("καινούργια κλήση όσο είναι εδώ, και άμεση αποχώρηση", r.again === "rise1" && r.clear);
  ok("βρίσκει ταβάνι και τοίχους χωρίς λάθος", r.room.top > 1.2 && r.room.side >= 0, JSON.stringify(r.room));
  console.log("χρόνος ανά καρέ " + r.ms.toFixed(3) + " ms (Node)");
  console.log(fail ? fail + " FAIL" : "ALL PASS");
  process.exit(fail ? 1 : 0);
})();
