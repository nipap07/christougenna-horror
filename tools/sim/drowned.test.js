// Ο Πνιγμένος (js/02g-drowned.js) μέσα στο πραγματικό παιχνίδι, με το αληθινό του αρχείο.
//   node tools/sim/drowned.test.js
"use strict";
const boot = require("./boot.js");
let fail = 0;
const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
(async () => {
  const G = boot({ stages: true, models: true, patch: [] });
  for (let i = 0; i < 900 && !(G.ev("SPEED.ready&&NPC.ready&&MON.done")); i++) await G.run(0.1);
  ok("το παιχνίδι άνοιξε", G.ev("SPEED.ready&&MON.done"));
  ok("δεν κατεβαίνει στο ξεκίνημα", !G.ev("Object.keys(LOAD.files).some(u=>/drowned/.test(u))"));
  ok("δεν είναι στις μορφές ούτε στα δώρα", !G.ev("MON.KINDS.includes('drowned')||REW.MONS.includes('drowned')"));
  ok("πριν ζητηθεί δεν φτιάχνεται", G.ev("MON.actor('drowned')") === null);
  G.ev("MON.ask('greenland')");
  for (let i = 0; i < 600 && !G.ev("MON.G.drowned"); i++) await G.run(0.1);
  ok("κατεβαίνει όταν το ζητά η πίστα", G.ev("!!MON.G.drowned") && G.ev("Object.keys(LOAD.files).filter(u=>/drowned/.test(u)).length") === 1);
  const q = G.ev("MON.G.drowned.geo.index.count/3");
  ok("ως 20.000 τρίγωνα", q <= 20000, q);
  const r = JSON.parse(G.ev(`(()=>{
    const d=MON.actor('drowned'),R={},V=()=>new THREE.Vector3(),at=(n)=>{d.g.updateMatrixWorld(true);return d.bones[n].getWorldPosition(V())},H=1/60;scene.add(d.g);
    R.clips=Object.keys(d.info).join();
    // σε κάθε κίνηση: ούτε NaN, ούτε κόκαλο μακριά από το σώμα, και οι κύκλοι κλείνουν
    R.bad=[];
    for(const n in d.info){d.g.position.set(0,0,0);d.play(n,{fade:0});d.settle();for(let t=0;t<d.info[n].t+.3;t+=H){d.g.position.z+=d.info[n].v*H;d.tick(H)}
      const c=d.bones.pelvis.getWorldPosition(V());for(const b in d.bones){const p=at(b),l=p.distanceTo(c);if(b!=='root'&&!(l<2.6))R.bad.push(n+' '+b+' '+l)}}
    // οι παλάμες του crawl μένουν καρφωμένες όσο πατούν, με την ταχύτητα που γράφει το αρχείο
    d.g.position.set(0,0,0);d.g.rotation.y=.7;d.play('idle',{fade:0});d.play('crawl',{fade:0});let slip=0,low=9;const last={};
    for(let i=0;i<180;i++){const v=d.info.crawl.v*H;d.g.position.x+=Math.sin(.7)*v;d.g.position.z+=Math.cos(.7)*v;d.tick(H);for(const s of ['l','r']){const p=at('hand_'+s);low=Math.min(low,p.y);if(last[s]&&p.y<.027&&last[s].y<.027)slip=Math.max(slip,Math.hypot(p.x-last[s].x,p.z-last[s].z));last[s]=p}}
    R.slip=slip*1000;R.low=low;d.g.rotation.y=0;
    // burst ➜ climb ➜ crawl χωρίς πήδημα
    d.g.position.set(3,0,5);d.play('idle',{fade:0});d.play('burst',{fade:0,next:'climb'});let jump=0,p0=null,seen=[];
    for(let i=0;i<60*5;i++){d.tick(H);if(d.name==='climb'&&d.over)d.play('crawl');if(d.name!==seen[seen.length-1])seen.push(d.name);const p=at('pelvis');if(p0)jump=Math.max(jump,p.distanceTo(p0));p0=p.clone();if(d.name==='crawl')break}
    d.tick(H);jump=Math.max(jump,at('pelvis').distanceTo(p0));R.seen=seen.join();R.jump=jump;R.z=d.g.position.z-5;
    // reach: η παλάμη φτάνει στον πάγο και μένει εκεί στο drag
    d.g.position.set(0,0,0);d.play('swim',{fade:0});d.play('reach',{fade:0,next:'drag'});let hi=-9,dr=[9,-9];for(let i=0;i<60*4;i++){d.tick(H);const y=at('hand_r').y;hi=Math.max(hi,y);if(d.name==='drag')dr=[Math.min(dr[0],y),Math.max(dr[1],y)]}
    R.hi=hi;R.dr=dr;R.touch=[at('hand_r').toArray(),MON.G.drowned.x.touch];
    const t0=Date.now();for(let i=0;i<300;i++)d.tick(H);R.ms=(Date.now()-t0)/300;
    const v=VOICE.make('drowned').a;let m=0,nan=false;v.forEach(x=>{m=Math.max(m,Math.abs(x));if(x!==x)nan=true});R.voice=[v.length/VOICE.SR,m,nan];
    d.free();R.left=MON.actors.length;return JSON.stringify(R)})()`));
  ok("όλες οι κινήσεις", ["idle", "swim", "reach", "drag", "strike", "hang", "look", "burst", "climb", "crawl"].every((k) => r.clips.includes(k)), r.clips);
  ok("κανένα κόκαλο δεν ξεφεύγει", r.bad.length === 0, r.bad.slice(0, 3).join("; "));
  ok("crawl: οι παλάμες δεν γλιστρούν", r.slip < 6, r.slip.toFixed(1) + " χιλ. ανά καρέ");
  ok("crawl: δεν βουλιάζουν στο πάτωμα", r.low > 0.015, r.low.toFixed(3));
  ok("burst ➜ climb ➜ crawl χωρίς πήδημα", r.seen === "burst,climb,crawl" && r.jump < 0.09 && r.z > 1, r.seen + " " + r.jump.toFixed(3) + " z+" + r.z.toFixed(2));
  ok("reach και drag: η παλάμη κολλημένη κάτω από τον πάγο", r.hi < -0.015 && r.dr[0] > -0.035, r.hi.toFixed(3) + " " + r.dr.map((v) => v.toFixed(3)));
  ok("το σημείο της παλάμης είναι αυτό που γράφει το αρχείο", Math.hypot(r.touch[0][0] - r.touch[1][1], r.touch[0][2] - r.touch[1][3]) < 0.02, JSON.stringify(r.touch));
  ok("φωνή", r.voice[0] > 3 && r.voice[1] > 0.2 && !r.voice[2], r.voice.join());
  ok("φεύγει καθαρά", r.left === 0);
  console.log("χρόνος ανά καρέ " + r.ms.toFixed(2) + " ms (Node)");
  console.log(fail ? fail + " FAIL" : "ALL PASS");
  process.exit(fail ? 1 : 0);
})();
