// Τα πρώτα τρία λεπτά ενός καινούργιου παίκτη: node tools/sim/first.test.js   (THREE_DIR όπως στο play.test.js)
// Κάθε εικόνα που βλέπει πρέπει να λέει το ίδιο με τον στόχο του.
const boot = require("./boot.js");
let bad = 0;
const ok = (n, c, x) => {
  if (!c) bad++;
  console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]"));
};
(async () => {
  const G = boot({ first: true }),
    toast = () => (G.$("gToast").innerHTML.match(/i-[a-z-]+/g) || []).join(" "),
    clear = () => (G.$("gToast").innerHTML = ""),
    climbOff = () => G.$("bCl").classList.contains("off"),
    calm = "st='out';tm=1e9;santa.visible=false;WATCH.on=false;WATCH.next=1e9;blackT=scareT=1e9;pwT=musT=1e9;dr.t=1e9;";
  await G.run(0.5);
  G.click("#bPlay");
  G.click("#warnOk");
  G.click("#dNew");
  await G.run(0.6);
  // ---- αυλή ----
  ok("yard: Climb is dark, there is no ladder", G.ev("INT.on&&INT.p===0") && climbOff());
  clear();
  G.ev("PL.set(0,0,124)");
  await G.run(0.3);
  ok("door without the key: padlock and key", toast() === "i-padlock i-skeleton-key", toast());
  clear();
  await G.run(3);
  ok("only once per visit to the door", toast() === "", toast());
  G.ev("PL.set(0,0,110)");
  await G.run(90);
  ok("a minute and a half in the yard: torch still full, no torch message", G.ev("bat===1&&tOn") && toast() === "", G.ev("bat"));
  G.ev("PL.set(KY.position.x,0,KY.position.z)");
  await G.run(0.5);
  ok("the note opens and Climb can close it", G.$("note").style.display === "block" && !climbOff());
  // ---- είσοδος στο σπίτι ----
  G.ev("advanceDlg();INT.p=4;INT.open=true;PL.set(0,0,121);camPos.set(0,3,117)");
  clear();
  G.ev("endIntro()");
  const c0 = G.ev("Math.hypot(camPos.x-PL.x,camPos.z-PL.z)");
  ok("house: the camera is already inside, behind the hero", c0 < 3 && G.ev("camPos.z") < 15, c0.toFixed(1) + " m");
  await G.run(0.8, () => G.ev(calm));
  ok("first picture in the house: the key", toast() === "i-skeleton-key", toast());
  ok("the way down is the ladder", G.ev("GUIDE.dn"));
  clear();
  G.ev("PL.set(-5,IY,8.6)");
  await G.run(3, () => G.ev(calm));
  ok("at the rail, while the ladder is the goal: no picture says jump", toast() === "", toast());
  G.ev("PL.set(LAD.F[0],IY,8.6)");
  await G.run(0.5, () => G.ev(calm));
  ok("at the ladder: the ladder, and Climb is lit", toast() === "i-ladder" && !climbOff(), toast());
  // ---- Στρατηγός ----
  G.ev("st='out';enter()");
  const door = toast();
  ok("the General comes in: his hood, not just a door", /i-wooden-door/.test(door) && door.split(" ").length === 3, door);
  G.ev("say(\"The General can't reach you up there.\")");
  ok("safe upstairs: ladder and a tick", /^i-ladder /.test(toast()), toast());
  // ---- ήττα και Retry ----
  G.ev("st='out';santa.visible=false;finish(false)");
  await G.run(3);
  G.ev("camPos.set(9,2,-30)");
  clear();
  G.click("#go");
  G.frame();
  ok("Retry: no climbing picture, camera behind the hero", !/climbing/.test(toast()) && G.ev("Math.hypot(camPos.x-PL.x,camPos.z-PL.z)") < 3, toast());
  ok("no errors", G.stats.errors.length === 0, G.stats.errors[0]);
  await entry();
  await buttons();
  await marker();
  await mercy();
  console.log(bad ? "FAILED " + bad : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();

// ==== Οι αποφάσεις του Πέτρου για την πρώτη νύχτα (30/12): js/34c-first.js ====
const quiet = "WATCH.on=false;WATCH.g.visible=false;WATCH.next=1e9;blackT=scareT=1e9;pwT=musT=1e9;dr.t=1e9;scareCd=99;elves.forEach(e=>{e.alert=0});",
  none = quiet + "st='out';tm=1e9;santa.visible=false;SUM.q=[];AW.forEach(HALL.free);AW.length=0;seen=0;";
// μέσα στο σπίτι, καινούργιος παίκτης
async function inHouse(o) {
  const G = boot(Object.assign({}, o));
  await G.run(0.5);
  G.ev("document.getElementById('home').style.display='none';startIntro3D()");
  await G.run(0.3);
  G.ev("endIntro()");
  G.frame();
  return G;
}
// ---- Ο Στρατηγός στα 20 δευτερόλεπτα ----
async function entry() {
  const wait = async (G, max, each) => {
    let t = 0;
    for (; t < max && G.ev("st") === "out"; t += 1 / 60) {
      if (each) each(t);
      G.frame();
    }
    return t;
  };
  let G = await inHouse(),
    t = await wait(G, 40, () => G.ev(quiet));
  ok("night 1: the General first comes in at 20 s", Math.abs(t - 20) < 0.3, t.toFixed(1) + " s");
  await G.run(1, () => G.ev(quiet));
  G.ev("st='leave';door=D[0];santa.position.set(D[0][0]*1.12,0,D[0][1])");
  for (let i = 0; i < 300 && G.ev("st") !== "out"; i++) G.frame();
  const next = G.ev("tm");
  ok("  his later rhythm is the old one, 8 to 13 s", next > 7.4 && next < 14, next.toFixed(1));
  G = await inHouse();
  t = await wait(G, 40, (t) => (G.ev(quiet), t > 5 && t < 5.02 && G.ev("alertAt(PL)")));
  ok("  a scream in the first seconds does not bring him early", Math.abs(t - 20) < 0.3, t.toFixed(1) + " s");
  G = await inHouse();
  G.ev("dif=2;tStart++");
  t = await wait(G, 40, () => G.ev(quiet));
  ok("  night 2 keeps its own first entry, 6 to 20 s", t > 5.5 && t < 20.4, t.toFixed(1) + " s");
}
// ---- HELP και μοχλός ----
async function buttons() {
  const G = await inHouse(),
    off = () => G.$("bAtk").classList.contains("off");
  G.ev(none + "lvl='down';PL.set(-12,0,6)");
  await G.run(0.5, () => G.ev(none));
  ok("HELP is dark with no worker near", off());
  G.ev("elves[0].g.position.set(-11,0,5);elves[0].wait=9");
  await G.run(0.5, () => G.ev(none));
  ok("  and lit next to one", !off());
  const Y = boot({ first: true }),
    show = () => Y.$("joy").classList.contains("show");
  await Y.run(0.5);
  Y.ev("document.getElementById('home').style.display='none';startIntro3D()");
  await Y.run(3.5);
  const early = show();
  await Y.run(1.2);
  ok("the stick shows itself after 4 untouched seconds, not before", !early && show());
  Y.ev("STICK.on=true;STICK.y=1");
  await Y.run(0.5);
  Y.ev("STICK.on=false;STICK.y=0");
  const after = show();
  await Y.run(6);
  ok("  and never again once touched", !after && !show());
  const O = boot({ first: true });
  await O.run(0.5);
  O.ev("PLAYERS.cur().games=3;document.getElementById('home').style.display='none';startIntro3D()");
  await O.run(6);
  ok("  a player who has played before does not see it", !O.$("joy").classList.contains("show"));
}
// ---- Ο δείκτης στο πρώτο κυνηγητό ----
async function marker() {
  const G = await inHouse(),
    hunt = none + "st='chase';santa.visible=true;santa.position.set(PL.x>0?-12:12,0,PL.z>-14?-30:4);GN.lost=0;GN.target=[PL.x,PL.z];hurt=0;",
    seenBy = {};
  // σύγκριση με δεύτερο, ανεξάρτητο μέτρημα: βήματα του ίδιου του παίκτη στους κανόνες του σπιτιού (homeFree), χωρίς το πλέγμα του παιχνιδιού
  G.ev(none + "lvl='down';jy=0;PL.set(0,0,0)");
  G.ev(`globalThis.WALK=(x0,z0)=>{const q=.5,k=(i,j)=>i*1000+j,D=new Map([[k(0,0),0]]),L=[[0,0,0]],hit=(x,z)=>FIRST.ways.findIndex(w=>w.pipe?Math.hypot(x-w.x,z-w.z)<5.3:Math.hypot(x-w.x,z-w.z)<.95);
    let best=[1e9,-1];while(L.length){let m=0;for(let i=1;i<L.length;i++)if(L[i][2]<L[m][2])m=i;const [i,j,d]=L.splice(m,1)[0];if(d>D.get(k(i,j)))continue;const x=x0+i*q,z=z0+j*q,h=hit(x,z);if(h>=0)return[d,h];
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const n=k(i+a,j+b),e=d+q*Math.hypot(a,b);if(!homeFree(x+a*q,z+b*q,0)||(D.has(n)&&D.get(n)<=e))continue;D.set(n,e);L.push([i+a,j+b,e])}}return best}`);
  let n = 0, wrong = 0, worst = 0, say = "";
  for (let x = -13; x <= 13; x += 2.6)
    for (let z = -33; z <= 6; z += 2.6) {
      if (!G.ev(`PL.set(${x},0,${z});homeFree(PL.x,PL.z,0)`)) continue;
      const [a, b] = JSON.parse(G.ev(`JSON.stringify([FIRST.near(PL.x,PL.z),WALK(PL.x,PL.z)])`));
      n++;
      seenBy[a ? a.k : -1] = 1;
      const extra = a && b[1] >= 0 ? (a.k === b[1] ? 0 : Math.abs(a.d - b[0])) : 99;
      worst = Math.max(worst, extra);
      if (extra > 1.2) wrong++, (say = x + "," + z + " " + JSON.stringify([a, b]));
    }
  ok("nearest way of escape, on foot, from " + n + " places", n > 60 && !wrong, wrong + " wrong, largest difference " + worst.toFixed(1) + " m " + say);
  ok("  every ladder and the pipe are someone's nearest", Object.keys(seenBy).length === G.ev("FIRST.ways.length"), Object.keys(seenBy).join());
  const at = (x, z) => (G.ev(none), G.frame(), G.ev(`PLAYERS.cur().way=0;lvl='down';climb=cPipe=cWall=false;jy=vy=0;PL.set(${x},0,${z});player.rotation.y=0`), G.ev(hunt), G.frame(), G.ev(hunt), G.frame(), JSON.parse(G.ev("JSON.stringify({e:GUIDE.esc,x:GUIDE.grp.position.x,z:GUIDE.grp.position.z,v:GUIDE.grp.visible})")));
  let r = at(8, 5);
  ok("chase: the marker goes to the ladder of the balcony", r.e && r.e.ic === "🪜" && r.x === 9 && r.v && /i-run.*i-ladder/.test(G.$("gChip").innerHTML), JSON.stringify(r));
  r = at(5, -14);
  ok("chase: near the stack, to the pipe, with its own icon", r.e && r.e.ic === "🕳" && Math.hypot(r.x, r.z + 20) < 5 && /i-duct/.test(G.$("gChip").innerHTML), JSON.stringify(r));
  // μόνο με το κουμπί Climb, από εκεί που δείχνει: σώζεται, και ο δείκτης γυρίζει στον στόχο
  for (const [name, x, z, up] of [["ladder", 9, 7.2, "lvl==='up'"], ["pipe", 3.4, -16.6, "PL.y>=3.7"]]) {
    at(x, z);
    G.ev("tryClimb();keys.KeyW=true");
    const on = G.ev("climb");
    G.frame();
    const hid = G.ev("!GUIDE.grp.visible&&!!GUIDE.esc");
    let i = 0;
    for (; i < 400 && !G.ev(up); i++) G.ev("hurt=0;" + quiet), G.frame();
    G.ev("keys.KeyW=false");
    G.frame();
    G.frame();
    ok("  " + name + ": Climb works there, and once safe the marker is the goal again", on && hid && G.ev(up) && G.ev("GUIDE.esc===null&&PLAYERS.cur().way===1"), [on, hid, i].join());
  }
  G.ev("climb=cPipe=cWall=false;lvl='down';jy=0;PL.set(8,0,5)");
  G.ev(hunt);
  G.frame();
  ok("the second chase shows the goal only", G.ev("GUIDE.esc") === null && !/i-run/.test(G.$("gChip").innerHTML));
  at(8, 5);
  G.ev("st='in';tm=9");
  G.frame();
  ok("he lost the player: the goal again", G.ev("GUIDE.esc") === null && G.ev("PLAYERS.cur().way") === 1);
  G.ev("PLAYERS.cur().way=0;PLAYERS.cur().lv={pole:{best:1,last:1,games:1,done:true}}");
  G.ev(hunt);
  G.frame();
  ok("a player who finished the Pole gets no lesson", G.ev("GUIDE.esc") === null);
  ok("no errors in the marker", !G.stats.errors.length, G.stats.errors[0]);
}
// ---- Η χάρη του Θανάτου ----
async function mercy() {
  const G = await inHouse({ models: /models\/death/ });
  await G.run(1, () => G.ev(none));
  ok("mercy: nothing asked before the house has settled", G.ev("DEATH.state") === "no");
  for (let i = 0; i < 40 && G.ev("DEATH.state") !== "ready"; i++) await G.run(0.25, () => G.ev(none));
  ok("  Death and his voice are asked for in the house, long before 20 s", G.ev("DEATH.state") === "ready" && G.stats.fetches.some((u) => /death-voice/.test(u)), G.ev("DEATH.state"));
  // k: τέρας 0 ως 5 του Στρατηγού · "awake" άγαλμα που ξύπνησε · "watch" η Σκιά, με τελευταία ζωή
  const base = (o) => `POW.clear();POW.cd=0;${none}state='play';lvl='down';climb=cPipe=cWall=false;onR=0;jy=vy=0;crouchAmt=0;AMB.on=false;TK.s=${o.s === undefined ? 1 : o.s};TK.seen=TK.ext=false;KEYS.has.fill(0);PLAYERS.cur().mercy=${o.used ? 1 : 0};hurt=${o.hurt || 0};PL.set(${o.x},0,${o.z});player.rotation.y=${o.yaw || 0};camYaw=${o.yaw || 0};${o.pre || ""}`,
    foe = (o) => (o.k === "watch"
      ? `WATCH.on=true;WATCH.t=9;WATCH.g.visible=true;WATCH.g.position.set(PL.x+${o.dx || 0.9},0,PL.z+${o.dz || 0.5});hurt=.9;`
      : `{const f=HALL.mk(${o.k === "awake" ? 1 : o.k},PL.x+${o.dx || 0.9},PL.z+${o.dz || 0.5});f.gd=${o.k !== "awake"};f.vt=.1;AW.push(f);awT=30}` + (o.k === "awake" ? "" : "st='chase';santa.visible=true;santa.position.set(PL.x>0?-8:8,0,PL.z>-14?PL.z-9:PL.z+9);GN.lost=0;GN.target=[PL.x,PL.z];")),
    fix = "WATCH.next=1e9;blackT=scareT=1e9;pwT=musT=1e9;dr.t=1e9;elves.forEach(e=>{e.alert=0});SUM.q=[];";
  // παίζει τη σκηνή ως το τέλος της. Επιστρέφει ό,τι χρειάζεται για να κριθεί
  const scene = async (o) => {
    G.ev(base(o));
    G.frame();
    const p0 = G.ev("[PL.x,PL.y,PL.z].join()");
    G.ev(foe(o));
    const R = { p0, hit: 0, dead: false, free: 0, moved: 0, hidden: 0, near: 99, real: 0, hp: 9 };
    let started = false;
    for (let i = 0; i < 60 * (o.t || 16); i++) {
      if (o.each) o.each(i, R);
      G.ev(fix);
      G.frame();
      const q = JSON.parse(G.ev("JSON.stringify({s:state,m:POW.mer,h:POW.hold,d:DEATH.phase,g:GUARD.mode,hp:hurt,t:POW.mt,p:[PL.x,PL.y,PL.z].join(),n:AW.filter(f=>f.g.visible).length+(santa.visible?1:0)+(WATCH.on?1:0),hit:DEATH.hit,dd:DEATH.g&&DEATH.g.visible?Math.hypot(DEATH.g.position.x-PL.x,DEATH.g.position.z-PL.z):99})"));
      if (q.hp > 0.1 && !R.first) (R.first = q.hp), (R.ti = i);
      if (q.s === "over") { (R.dead = true), (R.gap = (i - R.ti) / 60); break; }
      if (q.m > 0 && !started) (started = true), (R.at = q.p), (R.hp = q.hp);
      if (!started) continue;
      if (q.d) R.real = 1;
      R.hit = Math.max(R.hit, q.hit);
      if (q.h) { R.free = q.t; if (q.p !== R.at) R.moved++; }
      if (q.t > 4.8 && q.m > 0 && !q.n) R.hidden++;
      if (q.t > 1 && q.t < 3) R.near = Math.min(R.near, q.dd);
      if (q.m <= 0) { R.end = 1; break; }
    }
    R.saved = started;
    return R;
  };
  const good = (r, o = {}) => r.saved && !r.dead && r.end && Math.abs(r.hp - (o.hp || 0.9)) < 0.0011 && !r.moved && r.free > 3 && r.free < 4 && r.hidden > 60 * (o.gone || 9) && r.real && r.hit === 1 && r.near < 1.6;
  const brief = (r) => JSON.stringify(r).slice(0, 230);
  // κάθε ήρωας, κάθε σκοτεινή μορφή
  const forms = ["survivor", "elf", "reindeer"].concat(JSON.parse(G.ev("JSON.stringify(Object.keys(POWERS))")));
  let miss = [];
  for (const f of forms) {
    G.ev(`SG_FORM.set('${f}')`);
    G.frame();
    const r = await scene({ k: 0, x: 6, z: 3 });
    if (!good(r, { hp: { chasapis: 90 / 176, chasapis2: 81 / 220 }[f] })) miss.push(f + " " + brief(r));
    if (G.ev("PLAYERS.cur().mercy") !== 1) miss.push(f + " not written");
  }
  ok("saved once in every form (" + forms.length + ")", !miss.length, miss[0]);
  G.ev("SG_FORM.set('survivor')");
  G.frame();
  // κάθε κακός
  miss = [];
  for (const k of [0, 1, 2, 3, 4, 5, "awake", "watch"]) {
    const r = await scene({ k, x: 6, z: 3 });
    if (!good(r)) miss.push(k + " " + brief(r));
  }
  ok("from every villain: the six of the General, a woken figure, the Watcher", !miss.length, miss[0]);
  // σε κάθε βήμα της ιστορίας μέσα στο σπίτι, και στην τελευταία νύχτα
  miss = [];
  for (let s = 0; s <= 22; s++) {
    if (s === 19 || s === 20 || s === 21) continue; // στο 19 αρχίζει η αρπαγή μόλις πατήσει στο χολ, μετά είναι φυλακή
    const r = await scene({ k: s % 6, x: s === 0 || s === 15 || s === 17 ? -6 : 6, z: s === 15 || s === 17 ? -12 : 3, s, pre: s === 22 ? "P8.dl=performance.now()+9e5;" : "" });
    if (!good(r, { gone: s === 22 ? 3 : 9 }) || G.ev("TK.s") !== s) miss.push(s + " " + G.ev("TK.s") + brief(r));
  }
  ok("in every state of the story, and the story stays where it was", !miss.length, miss.join(" | ").slice(0, 700));
  // δύσκολες θέσεις
  miss = [];
  const places = [["door of the workshop", 9, -34.2, 0.1, 0.9], ["west door", -13.6, -8, 0.9, 0.2], ["east door", 13.8, -8, -0.9, 0.2], ["corner", -13.9, 7, 0.8, -0.6], ["foot of the ladder", 9, 7.1, 0.3, -1], ["beside the stack", 0, -15.2, 0.9, 0.4], ["fireplace", 12.4, 5.6, -0.8, -0.5], ["north wall", -6, -34, 0.6, 0.8], ["workshop", 9, -45, 0.8, 0.6], ["west hall", -30, -8, 0.9, 0.3]];
  for (const [n, x, z, dx, dz] of places) {
    const r = await scene({ k: 2, x, z, dx, dz });
    if (!r.saved || r.dead || r.moved || !r.end || r.near > 1.6) miss.push(n + " " + brief(r));
  }
  ok("at doors, corners, ladders, walls (" + places.length + ")", !miss.length, miss.join(" | ").slice(0, 500));
  // πάνω στη σκάλα μόνο η Σκιά φτάνει κάποιον, χαμηλά. Στον σωλήνα και ψηλά κανείς
  let r = await scene({ k: "watch", x: 9, z: 7, dx: 0.2, dz: -0.6, pre: "setW('F',9,1.2,false);wallSet();" });
  ok("on the ladder: saved, and still on it", r.saved && !r.dead && !r.moved && r.end && G.ev("climb&&cWall"), brief(r));
  r = await scene({ k: 0, x: 0, z: -10, t: 4, pre: "startPipe(1,-10,1,1);PL.set(TX,PYf,-10);pu=-10;" });
  ok("in the pipe nobody catches him, and the mercy is kept", !r.saved && !r.dead && G.ev("PLAYERS.cur().mercy") === 0, brief(r));
  // τα λόγια του Θανάτου γραμμένα, και με κλειστό τον ήχο
  const said = [];
  G.ev("mMute=true");
  r = await scene({ k: 1, x: 6, z: 3, each: () => { const q = G.ev("(()=>{const e=document.getElementById('say');return e&&e.className==='on'?e.textContent:''})()"); if (q !== said[said.length - 1]) said.push(q); } });
  G.ev("mMute=false");
  ok("his words are written on the screen, also without sound", good(r) && said.filter(Boolean).join("|") === "This time...|I will protect you." && !G.ev("document.getElementById('say').className"), said.join("|"));
  // παύση στη μέση
  r = await scene({ k: 1, x: 6, z: 3, each: (i) => { if (i === 90) { const a = G.ev("state='paused';POW.mt"); for (let q = 0; q < 300; q++) G.frame(); r = [a, G.ev("POW.mt"), G.ev("DEATH.gone")]; G.ev("state='play'"); } } });
  ok("a pause in the middle stops it, and it goes on after", good(r), brief(r));
  // το κεντρικό: το δεύτερο πιάσιμο σκοτώνει
  G.ev(foe({ k: 0 }));
  G.ev("AW.forEach(f=>f.g.position.set(PL.x+.9,0,PL.z+.5));POW.grace=0");
  for (let i = 0; i < 300 && G.ev("state") === "play"; i++) G.ev(fix), G.frame();
  ok("the next catch kills", G.ev("state") === "over" && G.ev("deathBy") === "");
  await G.run(3);
  G.ev("$('ov').style.display='none'");
  r = await scene({ k: 0, x: 6, z: 3, used: true, t: 5 });
  ok("a player who has used it: 90 at the first touch, the second kills", r.dead && !r.saved && Math.abs(r.first - 0.9) < 0.001 && r.gap > 2.9 && r.gap < 3.6, brief(r) + r.first + " " + r.gap);
  G.ev("$('ov').style.display='none'");
  G.ev("PLAYERS.cur().lv={pole:{best:1,last:1,games:1,done:true}}");
  r = await scene({ k: 0, x: 6, z: 3, t: 5 });
  ok("a player who finished the Pole does not get it", r.dead && !r.saved && Math.abs(r.first - 0.9) < 0.001);
  G.ev("PLAYERS.cur().lv={}");
  // σκηνές της ιστορίας
  G.ev(base({ x: 6, z: 3, s: 20 }) + "AMB.on=true;AMB.ph=0;AMB.t=0");
  for (let i = 0; i < 900 && !G.ev("PRI.on"); i++) await G.run(1 / 60);
  ok("the kidnapping is a scene: it goes to the prison, the mercy is kept", G.ev("PRI.on") && G.ev("PLAYERS.cur().mercy") === 0);
  await G.run(1);
  G.ev("PRI.free=true;PRI.gp=0;TLK.on=false");
  ok("  and in the prison POW.mercy says no", G.ev("POW.mercy(PRI.g[0].g)") === false);
  // η δική του δύναμη
  const D = await inHouse({ models: /models\/death/ });
  D.ev("SG_FORM.set('shade')");
  for (let i = 0; i < 40 && D.ev("DEATH.state") !== "ready"; i++) await D.run(0.25, () => D.ev(none));
  D.ev(base({ x: 6, z: 3 }) + foe({ k: 0, dx: 2.4, dz: 1 }));
  D.frame();
  D.ev("POW.use()");
  D.ev("AW[0].g.position.set(PL.x+.9,0,PL.z+.5)");
  for (let i = 0; i < 60 * 9; i++) D.ev(fix), D.frame();
  ok("Deathbringer: his own Death saves him, the mercy is kept", D.ev("state") === "play" && D.ev("PLAYERS.cur().mercy") === 0 && D.ev("POW.mer") === 0 && D.ev("POW.on") > 0);
  D.ev(base({ x: 6, z: 3 }) + "POW.cd=40;" + foe({ k: 0 }));
  for (let i = 0; i < 60 * 5; i++) D.ev(fix), D.frame();
  const cd = D.ev("POW.cd"), can = D.ev("POW.cd=0,POW.can()");
  ok("  while it rests: saved, the wait runs on as usual, no second Death", D.ev("state") === "play" && D.ev("POW.mer") > 0 && Math.abs(cd - 35) < 0.3 && !can, cd.toFixed(1));
  for (let i = 0; i < 60 * 12; i++) D.ev(fix + "tm=9;AW.forEach(HALL.free);AW.length=0;st='out';"), D.frame();
  ok("  at the end his power is not charged for it", D.ev("POW.cd") === 0 && D.ev("POW.mer") === 0 && !D.ev("GUARD.on"), D.ev("POW.cd"));
  // το μοντέλο δεν ήρθε ποτέ
  const S = await inHouse();
  S.ev("DEATH.state='bad';DEATH.load=()=>Promise.resolve(false);DEATH.spawn=()=>false");
  S.ev(base({ x: 6, z: 3 }) + foe({ k: 0 }));
  let sil = 0;
  for (let i = 0; i < 60 * 15; i++) S.ev(fix), S.frame(), (sil += S.ev("POW.sil()") ? 1 : 0);
  ok("no model: the smoke silhouette, and he is saved all the same", S.ev("state") === "play" && S.ev("PLAYERS.cur().mercy") === 1 && sil > 200 && !S.ev("POW.sil()"), sil + " frames");
  ok("the sign without words is shown", G.stats && /i-aegis/.test(S.$("gToast").innerHTML));
  // αποθηκεύεται, μεταφέρεται, καινούργιος παίκτης το έχει
  const N = boot({ store: S.store });
  await N.run(0.3);
  ok("it is saved with the player", N.ev("PLAYERS.cur().mercy") === 1 && N.ev("FIRST.mercy()") === false);
  Object.assign(N.ctx, { CompressionStream, DecompressionStream, Blob, TextEncoder, TextDecoder, btoa, atob });
  N.ev("PLAYERS.cur().way=1;PASSCODE.code().then(c=>PASSCODE.read(c)).then(d=>globalThis.BACK=d)");
  for (let i = 0; i < 200 && !N.ev("typeof BACK!=='undefined'"); i++) await new Promise((q) => setTimeout(q, 5)), await N.micro();
  ok("  and travels in the transfer code", N.ev("typeof BACK!=='undefined'&&BACK&&BACK.list[0].mercy===1&&BACK.list[0].way===1"));
  N.ev("PLAYERS.add('NEW')");
  const M = boot({ store: N.store });
  await M.run(0.3);
  ok("  a new player on the same phone has it", M.ev("PLAYERS.cur().name") === "NEW" && M.ev("FIRST.mercy()") === true);
  for (const q of [G, D, S, N, M]) if (q.stats.errors.length) ok("no errors", false, q.stats.errors[0]);
}
