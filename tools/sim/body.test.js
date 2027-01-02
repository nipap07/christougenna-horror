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
  p = await walk(G, [[9, -32], [9, -38], [8.6, -45], [0, -45.5], [-15, -44], [-15, -57], [-18.2, -57]]); ok("εργαστήριο: φτάνει ως τα αριστερά, χωρίς να πεταχτεί αλλού", at(p, [-18.2, -57]), p);
  p = await walk(G, [[9, -38], [9, -32]]); ok("εργαστήριο: βγαίνει ξανά στην αίθουσα", at(p, [9, -32]), p);
  // τα περάσματα ανάμεσα στα τμήματα (js/12g-workshop-zones.js)
  for (const [n, P] of [
    ["κύριος διάδρομος ως το βάψιμο", [[9, -38], [9, -50], [9, -64], [8.6, -67.2]]],
    ["ως τον φούρνο", [[9, -38], [9, -47], [13, -51.5], [17, -52]]],
    ["ανάμεσα στα ράφια της αποθήκης", [[3.9, -45], [3.9, -37.2], [0.5, -37], [0.5, -45]]],
    ["δέσιμο και σκάλα του νότιου τοίχου", [[-2.8, -45], [-2.8, -38], [-5.8, -36.6], [-6.6, -39], [-7, -45]]],
    ["πίσω από τον πάγκο δεσίματος, ως τον μαυροπίνακα", [[-8.6, -44], [-9, -38.7], [-14, -38.6], [-18, -38.6], [-17, -43.6]]],
    ["πάγκος συναρμολόγησης, ανάμεσα στους ιμάντες", [[-3.9, -51.5], [-7.2, -51.7], [-14.6, -51.7], [-14.8, -55.6], [-9, -55.7], [-4, -55.4]]],
    ["ραφή", [[-15, -59.3], [-8.9, -59.6], [-8.9, -64.6], [-12.2, -66.4], [-15.9, -65], [-16.1, -67.2]]],
    ["γύρω από την τάξη", [[-4, -59.5], [-4, -65.9], [0, -66.4], [3.2, -65], [3.2, -59.5], [-3.6, -59.5]]],
    ["πίνακας ρεύματος", [[8.6, -45.5], [-15, -45.5], [-18.4, -51]]],
    ["απορρίμματα και κασόνια", [[14, -54.6], [14.6, -60], [17, -61.5], [17.2, -64], [13.6, -64.4], [13.6, -67.6]]],
    ["γραφείο του εργοδηγού, μέσα και έξω", [[13, -44], [15.45, -43.2], [15.6, -40.5], [16.6, -37.2], [15.45, -41], [15.45, -44]]],
  ]) { p = await walk(G, P); ok("εργαστήριο, " + n, at(p, P[P.length - 1]), p); }
  // κανένας σκλαβωμένος: ό,τι ελεύθερο υπάρχει στο δωμάτιο ενώνεται με την πόρτα
  p = G.ev(`(()=>{const s=0.15,k=(x,z)=>x+","+z,F=(i,j)=>{const x=i*s,z=-35.7-j*s;return Math.abs(x)<=19.3&&z>-69.5&&!OB.some(o=>!o[4]&&o[5]>0.5&&Math.abs(x-o[0])<o[2]&&Math.abs(z-o[1])<o[3])},S=new Set([k(60,3)]),Q=[[60,3]];while(Q.length){const [i,j]=Q.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(j+b>=0&&!S.has(k(i+a,j+b))&&F(i+a,j+b))S.add(k(i+a,j+b)),Q.push([i+a,j+b])}let n=0,m=[];for(let i=-129;i<130;i++)for(let j=0;j<226;j++)if(F(i,j)&&!S.has(k(i,j)))n++,m.length<6&&m.push([(i*s).toFixed(1),(-35.7-j*s).toFixed(1)]);return [n,S.size,JSON.stringify(m)]})()`); ok("εργαστήριο: κανένα κλειστό σημείο", p[0] === 0, p);
  // ό,τι κυνηγά δεν κολλά στα ψηλά ράφια
  for (const [a, b] of [[[9, -37], [-17, -51]], [[0.5, -37], [0, -60.5]], [[9, -66], [-3.9, -47]], [[-15, -66], [16, -52]], [[-9, -59.5], [13, -45]], [[16, -61], [-12, -46]], [[3.9, -37], [-9, -66.8]]]) for (const sd of [1, -1]) { p = G.ev(`(()=>{const f={sd:${sd},g:{position:new THREE.Vector3(${a[0]},0,${a[1]})}};let d=9;for(let i=0;i<1800&&d>1.2;i++){const x=${b[0]}-f.g.position.x,z=${b[1]}-f.g.position.z;d=Math.hypot(x,z);evzMove(f,x,z,d,2.6,1/30)}return [d,f.g.position.x,f.g.position.z].map(v=>+v.toFixed(2))})()`); ok("κυνηγός " + a + " → " + b + (sd > 0 ? " δεξιά" : " αριστερά"), p[0] < 1.3, p); }
  p = await walk(G, [[-12, -8], [-20, -8], [-45, -8], [-70, -8]]); ok("αίθουσα τεράτων: ανοιχτός δρόμος ως το τέλος", at(p, [-70, -8]), p);
  p = await walk(G, [[-40, -8], [-12, -8]]); ok("αίθουσα τεράτων: και πίσω", at(p, [-12, -8]), p);
  p = await walk(G, [[0, 12], [0, 6]], "up"); ok("κουπαστή: μισό μέτρο απόσταση", p[1] > 8.4, p);
  for (const [i, r] of [[19, -1], [28, -1], [24, 1], [33, 1]].entries()) { p = await walk(G, [[13, 11.3], [16, 11.3], [r[0], 11.5], [r[0], 11.5 + r[1] * 3.4]], "up"); ok("δωμάτιο " + (i + 1) + ": μπαίνει", at(p, [r[0], 11.5 + r[1] * 3.4]), p); }
  p = await walk(G, [[24, 14.9], [24, 11.5], [13, 11.3]], "up"); ok("δωμάτιο: βγαίνει ξανά στον εξώστη", at(p, [13, 11.3]), p);
  // δωμάτιο με τραπέζι: πάνω του δεν σκαρφαλώνει στον τοίχο, δεν βυθίζεται και μπορεί να φύγει
  G.ev("lvl='up';climb=false;PL.set(19,IY,3.9);jy=0.8;vy=0"); await G.run(0.3); const j0 = G.ev("jy");
  { G.ev("var CLN=0;{const s0=GUIDE.say;GUIDE.say=function(t){if(/climb|ladder/i.test(t))CLN++;return s0.apply(this,arguments)}}"); for (let i = 0; i < 5; i++) { G.ev("tryClimb()"); await G.run(0.3); } ok("σβηστό Climb: δεν δείχνει τίποτα", G.ev("CLN") === 0, G.ev("CLN")); }
  G.ev("tryClimb()"); await G.run(0.5); ok("τραπέζι δωματίου: η άρνηση δεν τον βάζει μέσα", !G.ev("climb") && Math.abs(G.ev("jy") - j0) < 0.05 && j0 > 0.7, [j0, G.ev("jy")]);
  ok("εκεί το Climb είναι σβηστό", !G.ev("LAD.can()"), "");
  p = await walk(G, [[19, 4], [17.2, 4.6], [17.2, 8]], "up"); ok("και φεύγει από το τραπέζι", p[1] > 7.5, p);
  G.ev("lvl='up';PL.set(19,IY,3.7);jy=0;vy=0"); for (let i = 0; i < 8; i++) { G.ev(calm); await G.run(0.1); } ok("αν βρεθεί μέσα σε τραπέζι, βγαίνει μόνος του", G.ev("jy > 0.7 || !OB.some((q)=>q[4]&&Math.abs(PL.x-q[0])<q[2]-0.06&&Math.abs(PL.z-q[1])<q[3]-0.06)"), [G.ev("jy"), G.ev("PL.z")]); ok("και βγαίνει προς το δωμάτιο, όχι προς τον τοίχο", G.ev("jy > 0.7 || PL.z > 4.5"), G.ev("PL.z"));
  G.ev("lvl='down';PL.set(9,0,7.25);jy=0"); ok("δίπλα σε σκάλα το Climb είναι αναμμένο", G.ev("LAD.can()"), "");
  // στοίβα: σε όλη την ανάβαση το σώμα μένει έξω από τα κουτιά
  { let mn = 9; for (let a = 0; a < 6.28; a += 0.35) { G.ev(`lvl='down';climb=true;cWall=false;cPipe=false;ta=${a};cy=0.2;STK.t=0;PL.set(TX+Math.sin(ta)*5,0.2,TZ+Math.cos(ta)*5)`); G.ev("STICK.on=true;STICK.x=0;STICK.y=1"); for (let i = 0; i < 16; i++) { G.ev(calm); await G.run(0.2); if (!G.ev("climb") || G.ev("cPipe") || G.ev("cy") > 6) break; mn = Math.min(mn, G.ev("Math.hypot(PL.x-TX,PL.z-TZ)-STK.out(ta,cy)")); } } G.ev("STICK.on=false;climb=false;cPipe=false"); ok("στοίβα με κουτιά: ποτέ μέσα τους", mn > 0.2, mn.toFixed(2)); }
  // σωλήνας πάνω από την εξώπορτα: βγαίνει στη σκάλα δίπλα της, όχι μπροστά στην πόρτα
  G.ev("lvl='up';startPipe(1,14.2,-1,1)"); await G.run(0.2); G.ev(calm + "pipeToWall()"); await G.run(1.2);
  p = [G.ev("cx"), G.ev("LAD.S[0]")]; ok("από τον σωλήνα στη σκάλα", Math.abs(p[0] - p[1]) < 0.02 && G.ev("cWall && cw === 'S'"), p);
  G.ev("cy=WTOP;STICK.on=true;STICK.x=0;STICK.y=1"); for (let i = 0; i < 15 && !G.ev("cPipe"); i++) { G.ev(calm); await G.run(0.1); }
  p = G.ev("cPipe"); G.ev("STICK.on=false"); ok("και από τη σκάλα ξανά στον σωλήνα", p, p);
  // άνθρωποι: δεν τους διαπερνά, γλιστρά γύρω τους, και δεν μένει εγκλωβισμένος
  {
    G.ev("climb=cPipe=cWall=false;jy=vy=0;TK.s=9;WS.open=true;elves.forEach((e,i)=>{e.dead=false;e.carried=false;e.wait=1e9;e.g.visible=true;e.g.rotation.x=0;e.g.position.set(-12+i*0.01,0,6)})");
    const gap = "Math.min(...NPCQ.filter((q)=>q.g.visible&&q.g!==player&&Math.abs(q.g.position.y-PL.y)<1).map((q)=>Math.hypot(q.g.position.x-PL.x,q.g.position.z-PL.z)))";
    const through = async (from, to, put) => { let mn = 9; G.ev(`lvl='down';PL.set(${from[0]},0,${from[1]})`); await G.run(0.1); G.ev(put); G.ev("STICK.on=true;STICK.x=0;STICK.y=1"); let done = false; for (let i = 0; i < 160 && !done; i++) { G.ev(calm + `elves[0].wait=1e9;camYaw=Math.atan2(${to[0]}-PL.x,${to[1]}-PL.z)`); await G.run(0.05); mn = Math.min(mn, G.ev(gap)); done = G.ev(`Math.hypot(PL.x-(${to[0]}),PL.z-(${to[1]}))`) < 0.5; } G.ev("STICK.on=false"); return [done, +mn.toFixed(2)]; };
    p = await through([6, -9], [6, -15], "elves[0].g.position.set(6.02,0,-12)"); ok("εργάτης στον δρόμο: δεν τον διαπερνά και προχωρά", p[0] && p[1] > 0.55, p);
    p = await through([0, -40], [0, -47], "elves[0].g.position.set(0,0,-43.5)"); ok("το ίδιο μέσα στο εργαστήριο", p[0] && p[1] > 0.55, p);
    p = await through([9, -32.5], [9, -38], "elves[0].g.position.set(9,0,-35)"); ok("εργάτης μέσα στην πόρτα του εργαστηρίου: δεν την κλείνει", p[0], p);
  }
  G = await start(); G.ev("startPrison();PRI.vt=PRI.gt=1e9;TLK.on=false;PRI.free=PRI.key=true"); await G.run(1);
  const pr = "PRI.vt=PRI.gt=1e9;TLK.on=false;PRI.vph=0;";
  for (const [n, P] of [["κελί → διάδρομος → αίθουσα", [[-3.5, -201], [0, -201], [0, -188]]], ["αναρρωτήριο", [[-10, -184.6], [-17.5, -184.6], [-10, -184.6]]], ["γραφείο", [[10, -184.6], [16.5, -184.6], [10, -184.6]]], ["εργοστάσιο", [[0, -174], [0, -162], [0, -174]]]]) { p = await walk(G, P, "down", pr); ok("φυλακή: " + n, at(p, P[P.length - 1]), p); }
  // ιμάντες του εργοστασίου: παίρνουν μαζί τους όποιον στέκεται πάνω, ίδια ταχύτητα με τα κομμάτια
  {
    const wk = pr + calm + "PRI.gp=1e9;";
    p = await walk(G, [[0, -174], [0, -162]], "down", wk); ok("μπαίνει στο εργοστάσιο", G.ev("PRI.fac"), p);
    for (const i of [0, 1, 2]) {
      G.ev(`STICK.on=false;FAC.stop=false;PL.set(-6,0.75,FAC.belt[${i}].z);jy=0.75;vy=0;` + wk); await G.run(0.1);
      const a = G.ev("PL.x"), m = G.ev(`FAC.it[${i}*6].m.position.x`); for (let k = 0; k < 10; k++) { G.ev(wk); await G.run(0.2); }
      const d = G.ev("PL.x") - a, e = (G.ev(`FAC.it[${i}*6].m.position.x`) - m + 24) % 24; ok("ιμάντας " + (i + 1) + ": τον παίρνει μαζί, όσο και τα κομμάτια", d > 1.5 && Math.abs(d - e) < 0.05 && G.ev("jy") === 0.75, [d.toFixed(2), e.toFixed(2)]);
    }
    G.ev("PL.set(0,0.75,-147);jy=0.75;vy=0;camYaw=-Math.PI/2;STICK.on=true;STICK.x=0;STICK.y=1"); for (let k = 0; k < 10; k++) { G.ev(wk + "camYaw=-Math.PI/2"); await G.run(0.1); }
    ok("περπατώντας αντίθετα, προχωρά", G.ev("PL.x") < -0.8, G.ev("PL.x")); G.ev("STICK.on=false");
    G.ev("PL.set(11,0.75,-147);jy=0.75;vy=0"); for (let k = 0; k < 20; k++) { G.ev(wk); await G.run(0.2); }
    p = [G.ev("PL.x"), G.ev("jy")]; ok("στην άκρη πέφτει στο πάτωμα και σταματά", p[1] === 0 && p[0] > 12.25 && p[0] < 13.5, p);
    p = await walk(G, [p[0] > 12.25 ? [p[0], -147] : [13, -147], [13.3, -151]], "down", wk); ok("και φεύγει από εκεί", at(p, [13.3, -151]), p);
    G.ev("FAC.stop=true;PL.set(0,0.75,-147);jy=0.75;vy=0;" + wk); await G.run(1); ok("σταματημένος ιμάντας: μένει στη θέση του", Math.abs(G.ev("PL.x")) < 0.05, G.ev("PL.x"));
  }
  // ---- Πάντα υπάρχει δρόμος να φύγει περπατώντας ----
  // Από κάθε σημείο όπου μπορεί να βρεθεί (και με άλμα, και πάνω σε έπιπλα) ψάχνουμε δρόμο χωρίς άλμα ως την είσοδο του χώρου,
  // με τους ίδιους κανόνες που σταματούν τον παίκτη. trapped: σημεία από όπου δεν φεύγει.
  const REACH = `function REACH(x0,z0,B,g,free,sup,off){const N=new Map(),k=(i,j,h)=>i+","+j+","+h.toFixed(2),set=(i,j,h)=>{PL.x=i*g;PL.z=j*g;jy=h};
    const land=(i,j,h)=>{set(i,j,h);let S=0;for(let q=0;q<4;q++){S=sup();if(S>=jy-.001)break;jy=S}
      if(free(i*g,j*g,S))return [i,j,S];jy=S;const p=nearFree((x,z)=>free(x,z,S),i*g,j*g,off||1.2);if(!p)return [i,j,S];
      const a=Math.round(p[0]/g),b=Math.round(p[1]/g);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)if(free((a+u)*g,(b+v)*g,S))return [a+u,b+v,S];return [i,j,S]};
    const s=land(Math.round(x0/g),Math.round(z0/g),0),Q=[s];N.set(k(...s),{s,to:[]});
    while(Q.length){const c=Q.pop(),n=N.get(k(...c));for(const up of [0,1.12])for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const i=c[0]+a,j=c[1]+b,x=i*g,z=j*g;
      if(x<B[0]||x>B[1]||z<B[2]||z>B[3])continue;set(...c);jy=c[2]+up;if(!free(x,z,jy))continue;
      const t=land(i,j,c[2]+up),q=k(...t);if(!up)n.to.push(q);if(!N.has(q))N.set(q,{s:t,to:[]}),Q.push(t)}}
    const rev=new Map();for(const [q,n] of N)for(const t of n.to)(rev.get(t)||rev.set(t,[]).get(t)).push(q);
    const ok=new Set([k(...s)]),W=[k(...s)];while(W.length)for(const f of rev.get(W.pop())||[])if(!ok.has(f))ok.add(f),W.push(f);
    const T=[...N.values()].filter((n)=>!ok.has(k(...n.s))).map((n)=>[+(n.s[0]*g).toFixed(2),+(n.s[1]*g).toFixed(2),n.s[2]]);return JSON.stringify([N.size,T.length,T.slice(0,4)])}
    var freeH=(x,z,h)=>homeFree(x,z,h),freeP=(x,z,h)=>{const o=jy;jy=h;const v=prOK(x,z,.3)&&!prBlk(x,z,.3);jy=o;return v};`;
  const roam = (G, n, min, x, z, B, g, fr, sup, pre) => { const r = JSON.parse(G.ev(`${pre || ""};climb=false;onR=0;REACH(${x},${z},${JSON.stringify(B)},${g},${fr},${sup})`)); ok("φεύγει πάντα περπατώντας: " + n, r[0] > min && r[1] === 0, JSON.stringify(r)); };
  {
    G = await start(); G.ev("TK.s=8;WS.open=true;HALL.on=true;ROOMS.forEach((r)=>r.open=true)"); await G.run(1); G.ev(REACH);
    // το ίδιο το σημείο του Πέτρου: γωνία με το σακί στο δωμάτιο με τα γράμματα (και στην απέναντι), από πολλές κατευθύνσεις
    for (const [rx, sx] of [[24, -1], [33, -1], [24, 1], [33, 1]]) {
      let stuck = [];
      for (const [mode, k, h] of [["τρέχει", 1, 0], ["περπατά", 0.45, 0], ["σκύβει", 1, 0], ["πέφτει από άλμα", 1, 1.1]]) for (let a = -60; a <= 60; a += 20) {
        const x0 = rx + sx * 1.55, z0 = 19.38, y = sx * (90 + a) * Math.PI / 180;
        G.ev(`lvl='up';climb=false;onR=0;PL.set(${x0},IY+${h},${z0});jy=${h};vy=0;STICK.on=true;STICK.x=0;STICK.y=${k};keys.KeyC=${mode === "σκύβει"}`);
        for (let i = 0; i < 70; i++) { G.ev(calm + "camYaw=" + y); G.frame(); }
        const p = G.ev("[PL.x,PL.z]"); let out = false; G.ev("STICK.y=1;keys.KeyC=false");
        for (const q of [Math.PI, Math.PI - sx, Math.PI + sx, -sx * Math.PI / 2]) { for (let i = 0; i < 45; i++) { G.ev(calm + "camYaw=" + q); G.frame(); } if (G.ev(`Math.hypot(PL.x-(${p[0]}),PL.z-(${p[1]}))`) > 0.8) { out = true; break; } }
        if (!out) stuck.push(mode + " " + a + "° " + p.map((v) => v.toFixed(2)));
      }
      ok("γωνία πίσω στο δωμάτιο x=" + rx + (sx < 0 ? " αριστερά" : " δεξιά") + ": δεν κολλά ποτέ", !stuck.length, stuck.length + " " + stuck.slice(0, 3).join(" | "));
    }
    G.ev("STICK.on=false");
    for (const [n, x, z, B] of [["κοιμώνας", 19, 9, [16.4, 21.6, 3.5, 11.5]], ["δωμάτιο 2", 28, 9, [25.4, 30.6, 3.5, 11.5]], ["δωμάτιο με τα γράμματα", 24, 14, [21.4, 26.6, 11.5, 19.6]], ["δωμάτιο 4", 33, 14, [30.4, 35.6, 11.5, 19.6]], ["πάνω διάδρομος", 20, 11.5, [14.45, 40, 9, 14]], ["εξώστης", 0, 12, [-14.4, 14.3, 8.3, 14.4]], ["δυτικός εξώστης", -13.5, 0, [-14.4, -12.75, -17, 14.4]]]) roam(G, n, 250, x, z, B, n === "εξώστης" ? 0.2 : 0.12, "freeH", "supportH", "lvl='up'");
    roam(G, "αίθουσα", 9000, 6, -8, [-14.3, 14.3, -34.4, 7.3], 0.2, "freeH", "supportH", "lvl='down'");
    roam(G, "εργαστήριο", 9000, 9, -45.5, [-19.4, 19.4, -69.6, -35.8], 0.2, "freeH", "supportH", "lvl='down'");
    roam(G, "αίθουσα τεράτων", 4000, -20, -8, [-74, -15.7, -11.6, -4.4], 0.2, "freeH", "supportH", "lvl='down'");
    G.ev("startPrison();PRI.vt=PRI.gt=1e9;TLK.on=false;PRI.free=PRI.key=true;CEL.forEach((c)=>c.fr=true);PRI.cells.sync(true)"); await G.run(0.2);
    roam(G, "φυλακή, με όλα τα κελιά ανοιχτά", 6000, 0, -188, [-22, 22, -219, -170.8], 0.17, "freeP", "()=>prGround(PL.x,PL.z)");
    p = G.ev("PRI.cells.D.filter((q)=>q.want).every((q)=>{const L=[[0,q.z],[q.s*2,q.z],[q.s*3.4,q.z]];jy=0;return L.every((a)=>prOK(...a,.3)&&!prBlk(...a,.3))})"); ok("και στα πέντε ανοιχτά κελιά μπαίνει και βγαίνει", p, p);
    roam(G, "εργοστάσιο", 9000, 0, -166, [-17, 17, -170.5, -130.7], 0.2, "freeP", "()=>prGround(PL.x,PL.z)");
    // άγαλμα που κινήθηκε πάνω του: βγαίνει μόνος του
    G.ev("PRI.vt=PRI.gt=PRI.gp=1e9;PL.set(PRI.st[0].o[0]+.1,0,PRI.st[0].o[1]+.1);jy=vy=0"); await G.run(1); ok("άγαλμα πάνω στον παίκτη: βγαίνει", G.ev("prOK(PL.x,PL.z,.3)&&!prBlk(PL.x,PL.z,.3)"), [G.ev("PL.x"), G.ev("PL.z")]);
  }
  // ---- Αυλή ----
  {
    G = boot({ patch: [] }); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click(G.$("dCont") ? "#dCont" : "#dNew"); await G.run(0.5);
    let n = 0, worst = [], inHouse = 0; const T = JSON.parse(G.ev("JSON.stringify(TRE)")).filter((t) => t[1] > 50 && t[1] < 130 && Math.abs(t[0]) < 48);
    for (const [ti, t] of T.entries()) for (let a = 0; a < 6; a++) {
      const w = a + ti * 0.37, x = t[0] + Math.cos(w) * (t[2] + 0.3), z = t[1] + Math.sin(w) * (t[2] + 0.3);
      if (Math.abs(x) > 44.5 || z < 55.5 || z > 124 || T.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2])) continue;
      G.ev(`INT.p=0;INT.dlgOn=INT.enter=false;PL.set(${x},PL.y,${z});STICK.on=true;STICK.x=0;STICK.y=1`);
      for (let i = 0; i < 40; i++) { G.ev(`INT.dlgOn=false;camYaw=Math.atan2(${t[0]}+Math.sin(${i / 9})-PL.x,${t[1]}-PL.z)`); G.frame(); if (G.ev("PL.z") > 124.21) inHouse++; }
      const p = G.ev("[PL.x,PL.z]"); let mv = 0;
      for (let b = 0; b < 8 && mv < 0.5; b++) { for (let i = 0; i < 22; i++) { G.ev(`INT.dlgOn=false;camYaw=${b * Math.PI / 4 + 0.2}`); G.frame(); } mv = Math.max(mv, G.ev(`Math.hypot(PL.x-(${p[0]}),PL.z-(${p[1]}))`)); }
      n++; if (mv < 0.5) worst.push(p.map((v) => v.toFixed(1)).join());
    }
    ok("αυλή: φεύγει από κάθε δέντρο, στύλο και ταφόπλακα", n > 60 && !worst.length, n + " δοκιμές, " + worst.slice(0, 4).join(" ")); ok("αυλή: τα δέντρα δεν τον σπρώχνουν μέσα στον τοίχο του σπιτιού", inHouse === 0, inHouse);
  }
  // ---- Λαπωνία, Ισλανδία, Γροιλανδία: κάτι πέφτει ακριβώς εκεί που στέκεται ----
  for (const id of ["lapland", "iceland", "greenland", "alaska", "siberia"]) {
    G = await require("./levels-bot.js").open(id); await G.run(0.5);
    const put = "(()=>{const x=PL.x,z=PL.z-400;LVL.block.push({x0:x-.8,x1:x+.8,z0:z-.8,z1:z+.8})})()"; G.ev("STICK.on=false;" + put); const a = G.ev("LVL.walk(PL.x,PL.z-400,.3)"); await G.run(1.5);
    ok(id + ": αντικείμενο πάνω στον παίκτη, βγαίνει μόνος του", !a && G.ev("LVL.walk(PL.x,PL.z-400,.3)"), [G.ev("PL.x"), G.ev("PL.z-400")]);
  }
  // ---- Πόρτες των κελιών ----
  {
    G = await start(); const quiet = "PRI.vt=PRI.gt=1e9;PRI.gp=1e9;PRI.mbT=1e9;"; G.ev("startPrison();TLK.on=false;" + quiet); await G.run(0.5);
    ok("κελιά: στην αρχή όλες κλειστές", G.ev("PRI.cells.D.every((q)=>q.a===0&&!q.want)"), "");
    p = await walk(G, [[-3.5, -201], [0.5, -201]], "down", quiet + "PRI.g.forEach((f)=>f.g.position.z=-216);"); ok("κλειστό κελί: δεν βγαίνει", p[0] < -2.2, p);
    G.ev("PRI.bb=1"); await G.run(0.2); ok("λυγισμένη μπάρα: φαίνεται, και η πόρτα μένει κλειστή", G.ev("PRI.cells.D[4].bend===1&&PRI.cells.D[4].a===0"), "");
    G.ev("PRI.bb=2;PRI.free=true;PL.set(-2.7,0,-201)"); let lo = 9; for (let i = 0; i < 24; i++) { G.ev(quiet); await G.run(0.1); lo = Math.min(lo, G.ev("PRI.cells.far(PRI.cells.D[4],PL.x,PL.z)")); }
    ok("το κελί του παίκτη ανοίγει ολόκληρο", G.ev("PRI.cells.D[4].a") === 1, G.ev("PRI.cells.D[4].a"));
    p = await walk(G, [[-3.5, -201], [0, -201], [0, -204], [-0.8, -204], [-0.6, -198]], "down", quiet + "PRI.g.forEach((f)=>f.g.position.z=-216);"); ok("και βγαίνει από την πόρτα", at(p, [-0.6, -198]), p);
    G.ev("PRI.key=PRI.lever=PRI.mbGot=PRI.mbOn=true;PRI.g.forEach((f)=>f.g.position.set(0,0,-216))");
    for (let c = 0; c < 4; c++) {
      let near = 9, wall = 0, walls = 0, t = 0, seenHalf = false, thru = 0; const s = G.ev(`Math.sign(CEL[${c}].x)`), z = G.ev(`CEL[${c}].z`);
      for (const [dx, dz] of [[1.5, 0], [1.45, -1.2], [1.5, 0.9], [0.2, 0]]) { // όπου κι αν στέκεται ο παίκτης
        G.ev(`CEL[${c}].fr=false;CEL[${c}].go=null;{const g=CEL[${c}].pr>=0?PRI.pr[CEL[${c}].pr].g:PRI.gs;g.position.set(${s * 3.6},0,${z})};PRI.cells.sync(true);TLK.on=PRI.done=false;state='play';PRI.nfree=0;PL.set(${s * dx},0,${z + dz});${quiet}freeCell(CEL[${c}])`);
        t = 0; for (; t < 120 && G.ev(`!!CEL[${c}].go`); t++) {
          G.ev(quiet + "PRI.g.forEach((f)=>f.g.position.set(0,0,-216))"); await G.run(0.1);
          const r = JSON.parse(G.ev(`(()=>{const c=CEL[${c}],q=PRI.cells.D.find((o)=>o.s*c.x>0&&Math.abs(o.z-c.z)<.1),g=(c.pr>=0?PRI.pr[c.pr].g:PRI.gs).position;return JSON.stringify([q.a,PRI.cells.far(q,PL.x,PL.z),prOK(PL.x,PL.z,.3),PRI.cells.far(q,g.x,g.z),Math.hypot(g.x-PL.x,g.z-PL.z)])})()`));
          if (r[0] > 0.2 && r[0] < 0.8) seenHalf = true; near = Math.min(near, r[1]); if (!r[2]) wall++; if (r[3] < 0.22) thru++; if (r[4] < 0.5) walls++;
        }
        if (t >= 120) wall += 1000;
      }
      ok("κελί " + (c + 1) + ": ανοίγει σταδιακά, δεν αγγίζει τον παίκτη, δεν τον βάζει σε τοίχο, και βγαίνουν", seenHalf && near > 0.27 && !wall && !thru && !walls, [near.toFixed(2), wall, thru, walls, t]);
      p = G.ev(`(()=>{const q=PRI.cells.D.find((o)=>o.s*CEL[${c}].x>0&&Math.abs(o.z-CEL[${c}].z)<.1),m=[q.hx+q.ux*.7,q.hz+q.uz*.7];jy=0;return prBlk(m[0],m[1],.3)&&Math.abs(q.ux)<.13&&Math.abs(q.uz)>.98})()`); ok("κελί " + (c + 1) + ": ανοιχτή ακουμπά στα διπλανά κάγκελα και είναι στερεή", p, p);
    }
    G.ev("TLK.on=PRI.done=false;state='play';startPrison()"); await G.run(0.2); ok("καινούργια αρχή: όλα ξανά κλειστά, όλοι μέσα", G.ev("PRI.cells.D.every((q)=>q.a===0)&&CEL.every((c)=>!c.fr)&&PRI.pr.every((q)=>!q.free&&q.g.visible&&Math.abs(q.g.position.x)>3)"), "");
    G.ev("PRI.on=false;TK.s=22;p8ToPrison()"); await G.run(0.2); ok("τελευταία νύχτα (και από αποθήκευση): ανοιχτές πόρτες, άδεια κελιά", G.ev("PRI.cells.D.filter((q)=>q.a===1).length===5&&PRI.pr.every((q)=>!q.g.visible)"), "");
  }
  // ---- Ο Στρατηγός είναι ο Grandpa, οι άνθρωποι της στοίβας οι καθαριστές ----
  for (const girl of [false, true]) {
    G = boot({ stages: true, models: true, patch: [], store: new Map(girl ? [["sg_girl", "1"], ["sg_lady", "survivor,elf,reindeer"]] : []) }); for (let i = 0; i < 60 && !G.ev("STAGE.all()"); i++) await G.run(0.5);
    const files = "Object.keys(LOAD.files).filter((u)=>/models.man/.test(u)).length", n0 = G.ev(files), gen = "NPC.list.some((n)=>n.g===PRI.gs&&n.L.b==='pappous'&&n.T.key==='man'&&n.L.kind==='old')";
    G.click("#bPlay"); await G.run(0.5); G.ev("startPrison();PRI.vt=PRI.gt=1e9"); for (let i = 0; i < 30; i++) { await G.run(0.2); G.ev("TLK.on=false"); }
    ok((girl ? "κορίτσι" : "αγόρι") + ": ο Στρατηγός έχει το σώμα του Grandpa", G.ev(gen) && (girl ? n0 === 0 : n0 === G.ev(files)), [n0, G.ev(files)]);
    ok("και οι τέσσερις της στοίβας είναι καθαριστές, με τα δικά τους πρόσωπα", G.ev("elves.every((e)=>NPC.list.some((n)=>n.g===e.g&&n.L.kind==='clean'))&&new Set(elves.map((e)=>{const L=NPC.list.find((n)=>n.g===e.g).L;return L.b+L.skin})).size===4"), "");
  }
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
