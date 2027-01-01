// Τα πλάσματα και οι ήχοι της Αλάσκας και της Σιβηρίας (js/31i-beings.js, js/31i-sounds.js) με τα αληθινά αρχεία.
//   node tools/sim/beings.test.js
"use strict";
const boot = require("./boot.js");
let fail = 0;
const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
(async () => {
  const G = boot({ stages: true, models: true, patch: [] });
  for (let i = 0; i < 900 && !G.ev("SPEED.ready&&NPC.ready&&MON.done"); i++) await G.run(0.1);
  ok("το παιχνίδι άνοιξε, τίποτα δεν χτίστηκε από μόνο του", G.ev("NPC.ready&&!Object.keys(VOICE.B).some(k=>/^s9_/.test(k))"));
  const J = (code) => JSON.parse(G.ev("JSON.stringify((()=>{" + code + "})())"));
  const r = J(`
    const R={names:{},bad:[],low:[],cost:{},zero:[],still:[],inside:[]},V=()=>new THREE.Vector3(),H=1/60;
    const count=(g)=>{let d=0,t=0;g.traverse(o=>{if(o.isMesh){d++;t+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3}});return [d,Math.round(t)]};
    const W={miner:[MINER,5,['stand','lean','reach','step1','step2','climb','turn'],['look','lamp']],rider:[RIDER,8,['sit','sitTurn','stand','lean','reach','walk'],['look']],conductor:[CONDUCTOR,1,['walk','listen','punch','run','reach'],['walk','lantern','look']]};
    for(const k in W){const [X,n,P,F]=W[k];R.cost[k]=[0,0];
      for(let i=0;i<n;i++){const a=X.make(i);scene.add(a.g);if(!a.T)R.bad.push(k+i+' stub');
        for(const f of ['pose','tick','dispose',...F])if(typeof a[f]!=='function')R.bad.push(k+' '+f);
        const c=count(a.g);R.cost[k][0]+=c[0];R.cost[k][1]+=c[1];
        for(const p of P){a.pose(p);if(a.name!==p)R.bad.push(k+i+' '+p);a.g.updateMatrixWorld(true);const B=a.bones,at=(b)=>B[b].getWorldPosition(V());
          for(const b in B){const q=at(b);if(!(q.length()<3.5))R.bad.push(k+i+p+b)}
          const y=Math.min(at('ball_l').y,at('ball_r').y);if(p!=='climb'&&(y<0.0||y>0.09))R.low.push(k+i+p+' '+y.toFixed(3));
          // οι παλάμες έξω από τον κορμό: απόσταση του χεριού από τον άξονα λεκάνη-στήθος
          for(const s of ['l','r']){const h=at('middle_01_'+s),u=at('pelvis'),w=at('spine_03').sub(u),t=Math.max(0,Math.min(1.1,h.clone().sub(u).dot(w)/w.lengthSq())),d=h.distanceTo(u.addScaledVector(w,t));if(d<0.15)R.inside.push(k+i+p+s+' '+d.toFixed(2))}
          const q0=B.Head.quaternion.clone();a.look(5,1);a.look();if(B.Head.quaternion.angleTo(q0)>1e-3)R.still.push(k+p)}
        // πέρασμα από στάση σε στάση: κανένα NaN, καταλήγει ακριβώς εκεί
        a.pose(P[0]);a.pose(P[1],.3);for(let t=0;t<.5;t+=H)a.tick(H);a.g.updateMatrixWorld(true);if(a.bones.Head.matrixWorld.elements.some(v=>v!==v))R.bad.push(k+' NaN');
        a.dispose();if(a.g.parent)R.bad.push(k+' parent')}}
    const c=CANARY.make();R.cost.canary=count(c.g);for(const v of [1,.5,0]){c.mood(v);for(let t=0;t<3;t+=H)c.tick(H)}c.g.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(c.g);R.silent=c.level;c.dispose();
    R.snd={};for(const k in SND9.MK){const q=SND9.make(k).a;let m=0,s=0,n=false;q.forEach(v=>{m=Math.max(m,Math.abs(v));s+=v*v;if(v!==v)n=true});R.snd[k]=[q.length/VOICE.SR,m,Math.sqrt(s/q.length),n]}
    return R`);
  ok("όλα τα ονόματα και οι στάσεις, τίποτα σπασμένο", !r.bad.length, r.bad.slice(0, 5).join("; "));
  ok("όποιος πατά, πατά στο πάτωμα", !r.low.length, r.low.slice(0, 6).join("; "));
  ok("χέρια έξω από το σώμα", !r.inside.length, r.inside.slice(0, 8).join("; "));
  ok("look και πάλι ευθεία: καμία αλλαγή", !r.still.length, r.still.slice(0, 4).join());
  ok("5 μεταλλωρύχοι: ως 20 εντολές και 75.000 τρίγωνα", r.cost.miner[0] <= 20 && r.cost.miner[1] <= 75000, r.cost.miner);
  ok("8 επιβάτες: ως 20 εντολές και 120.000 τρίγωνα", r.cost.rider[0] <= 20 && r.cost.rider[1] <= 120000, r.cost.rider);
  ok("ελεγκτής και καναρίνι", r.cost.conductor[0] <= 5 && r.cost.conductor[1] <= 20000 && r.cost.canary[1] <= 6000, r.cost.conductor + " / " + r.cost.canary);
  ok("το καναρίνι σωπαίνει", r.silent < 0.02, r.silent);
  const want = "chirp trill hop boots pick drip timber cart points water lampOn lift mesh bell wheels whistle tunnelIn tunnelOut punch doorSlide wind brake steamOut coal latch breathAll".split(" ");
  ok("όλοι οι ήχοι", want.every((k) => r.snd[k]), want.filter((k) => !r.snd[k]).join());
  const off = Object.keys(r.snd).filter((k) => r.snd[k][3] || r.snd[k][1] > 0.9 || r.snd[k][1] < 0.08);
  ok("ούτε ψαλιδισμένοι ούτε άδειοι", !off.length, off.map((k) => k + " " + r.snd[k][1].toFixed(2)).join());
  ok("κανένα σφάλμα", !G.stats.errors.length, G.stats.errors[0]);
  console.log(fail ? fail + " FAIL" : "ALL PASS");
  process.exit(fail ? 1 : 0);
})();
