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
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
