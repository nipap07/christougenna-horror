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
    const body=()=>Object.values(NPC.parts.BODY).map(b=>['position','normal','uv'].map(k=>b.geo.body.attributes[k].array.reduce((s,v,i)=>s+v*(1+i%97),0).toFixed(3)).join()).join('|'),body0=body();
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
    // μηδενική κατεύθυνση σε κορυφή που ζωγραφίζεται = NaN στον πίνακα HDR: άσπρη κηλίδα σε όλη την εικόνα
    R.normals=[];for(const [n,f] of [...[0,1,2,3,4].map(i=>['miner'+i,()=>MINER.make(i)]),...[0,1,2,3,4,5,6,7].map(i=>['rider'+i,()=>RIDER.make(i)]),['conductor',()=>CONDUCTOR.make()],['canary',()=>CANARY.make()]]){const a=f();a.g.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.normal)return;const N=o.geometry.attributes.normal,I=o.geometry.index,P=o.geometry.attributes.position,seen=new Set();let b=0;for(let j=0;j<(I?I.count:N.count);j++){const i=I?I.getX(j):j;if(seen.has(i))continue;seen.add(i);const l=Math.hypot(N.getX(i),N.getY(i),N.getZ(i));if(!(l>.5)||!(Math.abs(P.getX(i)+P.getY(i)+P.getZ(i))<9))b++}if(b)R.normals.push(n+' '+b)});a.dispose()}
    const c=CANARY.make();R.cost.canary=count(c.g);for(const v of [1,.5,0]){c.mood(v);for(let t=0;t<3;t+=H)c.tick(H)}c.g.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(c.g);R.silent=c.level;c.dispose();
    R.same=body()===body0;
    R.snd={};for(const k in SND9.MK){const q=SND9.make(k).a;let m=0,s=0,n=false;q.forEach(v=>{m=Math.max(m,Math.abs(v));s+=v*v;if(v!==v)n=true});R.snd[k]=[q.length/VOICE.SR,m,Math.sqrt(s/q.length),n]}
    // ένταση στο ηχείο του κινητού: πάνω από 300 Hz, το πιο δυνατό εικοστό του δευτερολέπτου
    const SR=VOICE.SR,lev=(a)=>{let y=Float64Array.from(a);const w=Math.tan(Math.PI*300/SR);for(const q of [.541,1.307]){const k=1/(1+w/q+w*w),b1=2*(w*w-1)*k,b2=(1-w/q+w*w)*k;let x1=0,x2=0,y1=0,y2=0;y=y.map(v=>{const o=k*(v-2*x1+x2)-b1*y1-b2*y2;x2=x1;x1=v;y2=y1;return y1=o})}const H=Math.round(SR*.05);let top=0;for(let i=0;i+H<=y.length;i+=H>>1){let e=0;for(let j=i;j<i+H;j++)e+=y[j]*y[j];top=Math.max(top,e/H)}return 10*Math.log10(top+1e-9)};
    R.loud={};for(const k in SND9.MK)R.loud[k]=+lev(SND9.make(k).a).toFixed(1);
    return R`);
  ok("όλα τα ονόματα και οι στάσεις, τίποτα σπασμένο", !r.bad.length, r.bad.slice(0, 5).join("; "));
  ok("όποιος πατά, πατά στο πάτωμα", !r.low.length, r.low.slice(0, 6).join("; "));
  ok("χέρια έξω από το σώμα", !r.inside.length, r.inside.slice(0, 8).join("; "));
  ok("look και πάλι ευθεία: καμία αλλαγή", !r.still.length, r.still.slice(0, 4).join());
  ok("τα κοινά σώματα των ζωντανών δεν άλλαξαν", r.same);
  ok("καμία κορυφή χωρίς κατεύθυνση", !r.normals.length, r.normals.join(", "));
  ok("5 μεταλλωρύχοι: ως 20 εντολές και 75.000 τρίγωνα", r.cost.miner[0] <= 20 && r.cost.miner[1] <= 75000, r.cost.miner);
  ok("8 επιβάτες: ως 20 εντολές και 120.000 τρίγωνα", r.cost.rider[0] <= 20 && r.cost.rider[1] <= 120000, r.cost.rider);
  ok("ελεγκτής και καναρίνι", r.cost.conductor[0] <= 5 && r.cost.conductor[1] <= 20000 && r.cost.canary[1] <= 6000, r.cost.conductor + " / " + r.cost.canary);
  ok("το καναρίνι σωπαίνει", r.silent < 0.02, r.silent);
  const want = "chirp trill hop boots pick drip timber cart points water lampOn lift mesh bell wheels whistle tunnelIn tunnelOut punch doorSlide wind brake steamOut coal latch breathAll".split(" ");
  ok("όλοι οι ήχοι", want.every((k) => r.snd[k]), want.filter((k) => !r.snd[k]).join());
  const off = Object.keys(r.snd).filter((k) => r.snd[k][3] || r.snd[k][1] > 0.9 || r.snd[k][1] < 0.08);
  ok("ούτε ψαλιδισμένοι ούτε άδειοι", !off.length, off.map((k) => k + " " + r.snd[k][1].toFixed(2)).join());
  const warn = ["boots", "pick", "mesh", "whistle", "punch", "timber", "breathAll", "tunnelIn", "brake"], bed = ["chirp", "trill", "hop", "drip", "water", "cart", "lift", "wheels", "wind"];
  ok("οι προειδοποιήσεις ακούγονται στο ηχείο του κινητού", warn.every((k) => r.loud[k] > -17 && r.loud[k] < -11), warn.map((k) => k + " " + r.loud[k]).join(", "));
  ok("ό,τι υπάρχει γύρω μένει πιο σιγά", bed.every((k) => r.loud[k] < -15.5 && r.loud[k] > -24), bed.map((k) => k + " " + r.loud[k]).join(", "));
  // συνεχόμενοι: ξεκινούν, σβήνουν στην παύση, σταματούν
  const lp = J("if(!AC)initAudio();const s0=state;state='play';const l=SND9.loop('wheels');l.tick();const a=l.live;l.vol(.5).rate(1.2);const b=l.live;state='paused';for(let i=0;i<4;i++)l.tick();const c=l.live;state='play';l.tick();const d=l.live;l.stop();state=s0;return [a,b,c,d,l.live,SND9.on.length]");
  ok("loop: σιωπηλό στην αρχή, παίζει, σωπαίνει στην παύση, σταματά", lp.join() === "false,true,false,true,false,0", lp.join());
  // οθόνη της ήττας: καθένας έχει τη δική του, σε καθαρό αντίγραφο που φεύγει μαζί της· το σώμα του κόσμου δεν αγγίζεται
  const lose = J("const R=[];for(const [f,p] of [[()=>MINER.make(2),'climb'],[()=>RIDER.make(4),'sit'],[()=>CONDUCTOR.make(),'run']]){const a=f();scene.add(a.g);a.pose(p);a.g.updateMatrixWorld(true);const h=a.bones.Head.quaternion.clone();const ok=CAUGHT.show(()=>{},a.g),two=BEING.live.length;let nan=false;if(ok){for(const t of [.5,1.5,3])CAUGHT.frame(t);CAUGHT.scene.traverse(o=>{if(o.isBone&&o.matrixWorld.elements.some(v=>v!==v))nan=true})}CAUGHT.stop();R.push([ok,CAUGHT.kind,two,BEING.live.length,nan,a.bones.Head.quaternion.angleTo(h)<1e-6&&a.name===p]);a.dispose()}return R");
  ok("οθόνη της ήττας: miner, rider, conductor", lose.map((q) => q.join()).join(" ") === "true,miner,2,1,false,true true,rider,2,1,false,true true,conductor,2,1,false,true", lose.map((q) => q.join()).join(" "));
  ok("κανένα σφάλμα", !G.stats.errors.length, G.stats.errors[0]);
  console.log(fail ? fail + " FAIL" : "ALL PASS");
  process.exit(fail ? 1 : 0);
})();
