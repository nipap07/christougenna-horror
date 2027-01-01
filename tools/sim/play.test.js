const boot = require("./boot.js"), patch = [];
let fail = 0; const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const btn = (G, t) => G.D.document.querySelectorAll("button").find((b) => b.textContent === t && b.id !== "hm" && b.id !== "go");
const tap = (G, b) => { b.dispatchEvent({ type: "click", clientX: 420, clientY: 200 }); G.D.flushMO(); };
const start = async (o) => { const G = boot(Object.assign({ patch }, o || {})); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click(G.$("dCont") ? "#dCont" : "#dNew"); await G.run(0.5); return G; };
const house = async (o) => { const G = await start(o); G.ev("if (INT.on) endIntro();PLAYERS.cur().mercy=1"); await G.run(0.5); return G; }; // PLAYERS mercy: η χάρη του πρώτου πιασίματος έχει ήδη δοθεί, εδώ ελέγχονται οι κανόνες μετά από αυτήν (js/34c-first.js, first.test.js)
const lvl = (G, n) => { G.click("#bMap"); tap(G, G.D.document.querySelectorAll(".lk").find((g) => g.dataset.n === n)); G.click("#dLv"); };
const pl = (chap, x) => new Map(Object.entries(Object.assign({ sg_players: JSON.stringify({ active: "p1", list: [{ id: "p1", name: "P", best: 1450, last: 1450, games: 3, chap, hist: [], keys: {} }] }), sg_prog: "86", sg_pts: "1450" }, x || {})));
const quiet = "st='out';tm=1e9;santa.visible=false;WATCH.on=false;WATCH.next=1e9;blackT=scareT=1e9;dr.t=1e9;";
(async () => {
  let G = await house(), K;
  G.ev("startPrison(); PRI.hold=true; startHome();"); await G.run(0.5); G.ev("for (const c of CAB) { p8Panel(c); p8Pick(c.ok); }"); await G.run(5);
  ok("ending recorded, Lapland opens, Home visible", G.ev("LV.rec('pole').done") && G.ev("LV.state('lapland')") === "open" && G.$("ov").style.display === "flex");
  G.click("#hm"); ok("Home stores 100 %", G.store.get("sg_prog") === "100");
  K = boot({ store: G.store, patch }); await K.run(0.5); K.click("#bPlay"); await K.run(1); ok("finished Pole: PLAY opens the map on Lapland", K.$("wmap").style.display === "flex" && !!K.$("dLv") && K.$("dCard").textContent.includes("Lapland"));
  G = await start({ store: pl(2) }); await G.run(1); ok("Continue last night: score + rod", G.ev("score") === 1450 && G.ev("PRI.hold") === true, G.$("h2").textContent);
  G.ev("PL.set(24,IY,10.9);lvl='up';jy=0;vy=0;tryClimb()"); ok("panel opens", G.$("p8w") && G.$("p8w").style.display === "flex"); { const c = G.ev("P8.dl") - G.clock.now; await G.run(20); tap(G, G.$("p8w").querySelectorAll("button").slice(-1)[0]); ok("bomb clock stands still while the panel is open", Math.abs(G.ev("P8.dl") - G.clock.now - c) < 50 && G.ev("state") === "play"); }
  G = await start({ store: pl(1) }); await G.run(1); ok("Continue prison: score kept", G.ev("score") === 1450 && G.ev("PRI.on"));
  G = await house(); G.ev("TK.s=16;dif=3;lastWin=true"); await G.run(0.3); G.ev("finish(false)"); await G.run(2.6); G.click("#go"); await G.run(0.3); ok("hall of the guards open after a death", G.ev("HALL.on"));
  G = await house(); await G.run(2.5); G.ev(quiet + "pwT=musT=1e9;lvl='up';PL.set(24,IY,11.5);jy=0;vy=0"); await G.run(3); { const n = G.stats.toast.length, f = G.stats.forcedLayout, m = G.stats.moCalls; await G.run(4); ok("corridor: no per-frame toasts / observer work", G.stats.forcedLayout - f <= 3 && (G.stats.moCalls - m) / 240 < 0.1, (G.stats.forcedLayout - f) + " layouts, " + ((G.stats.moCalls - m) / 240).toFixed(2) + " observer calls/frame"); }
  { const store = new Map([["sg_test", "1"], ["sg_prog", "100"], ["sg_pts", "2100"]]); G = boot({ store, patch }); while (G.clock.now < 4930) G.frame(); await G.micro(); lvl(G, "Lapland"); await G.run(1.5);
    ok("starting a level keeps the Pole's numbers", store.get("sg_prog") === "100" && store.get("sg_pts") === "2100"); G.ev("hurt=0.9995"); await G.run(2.6); G.click("#go"); await G.run(1.5); ok("Retry in a level works at once", G.ev("state") === "play" && G.ev("LVL.on") && G.ev("LV.cur") === "lapland");
    G.ev("score=700;LVL.i=LVL.objs.length;PL.set(LVL.d.exit.x,0,LVL.d.exit.z+400)"); await G.run(0.5); ok("level end screen", /i-sled/.test(G.$("ot").innerHTML) && /i-padlock-open/.test(G.$("op").innerHTML) && !/[A-Za-z]/.test(G.$("op").textContent), G.$("op").textContent); }
  for (const s of ["startPrison();", "startPrison(); startHome();"]) { G = await house({ store: new Map([["sg_test", "1"]]) }); G.ev(s); await G.run(0.5); G.click("#exBtn"); tap(G, btn(G, "Home")); await G.run(0.2); lvl(G, "Lapland"); await G.run(1.5); ok("Lapland from a held game: camera, no bomb", G.ev("Math.hypot(cam.position.x-PL.x,cam.position.z-PL.z)") > 2 && (!G.$("p8c") || G.$("p8c").style.display === "none") && G.ev("AC.state") === "running", "audio " + G.ev("AC.state")); }
  G = boot({ patch, store: new Map([["sg_test", "1"]]), fetchFail: true }); await G.run(0.5); lvl(G, "Lapland"); await G.run(1); ok("level file missing: back to the home page", G.stats.reloads === 1);
  G = await house(); G.ev("TK.s=9;score=800"); await G.run(5); G.ev("finish(false)"); await G.run(2.5); G.click("#hm"); ok("death + Home: no old percentage", G.store.get("sg_prog") === "0", G.store.get("sg_prog"));
  G = await house(); G.ev("lvl='down';PL.set(6,0,-8);for(let i=0;i<4;i++){const f=HALL.mk(i,6+Math.cos(i*1.57),-8+Math.sin(i*1.57));f.gd=true;AW.push(f);}awT=40;hurt=.5"); await G.run(2.6); ok("one record per death", JSON.parse(G.store.get("sg_players")).list[0].games === 1 && G.$("ov").style.display === "flex");
  { G = await house(); G.ev("SCORE.log=[]"); let bad = 0; const modes = new Set(), q = quiet + "pwT=musT=mbT=1e9;VOICE.tick=()=>{};VOICE.d=99;TK.s=0;lvl='up';PL.set(24,IY,11.5);jy=0;vy=0;hurt=0;AW.length=0;SUM.q=[];"; await G.run(240, () => { G.ev(q + "st='out';tm=99;seen=0"); modes.add(G.ev("SCORE.mode")); }); const L = G.ev("SCORE.log"), T = L.map((e) => e[0]); for (let i = 1; i < T.length; i++) if (T[i] - T[i - 1] > 14) bad++;
    ok("music: scenes with long silences, no loop", L.length > 5 && L.length < 60 && bad >= 4, L.length + " notes, " + bad + " long gaps, " + [...modes]);
    G.ev("SCORE.log=[];const T0=SCORE.tick;SCORE.as='chase';SCORE.tick=()=>{const a=st;st=SCORE.as;T0();st=a}"); await G.run(9, () => G.ev(q)); const c = G.ev("SCORE.log.length"); G.ev("SCORE.as='out'"); await G.run(0.5, () => G.ev(q)); G.ev("SCORE.log=[]"); await G.run(8, () => G.ev(q)); ok("music: pulse in the chase, then dead silence", c > 20 && G.ev("SCORE.log.length") === 0, c + " / " + G.ev("SCORE.log.length")); }
  { G = await house(); const q = quiet + "pwT=musT=mbT=1e9;TK.s=14;lvl='down';PL.set(0,0,-8);jy=0;vy=0;hurt=0;AW.length=0;SUM.q=[];st='out';tm=99;seen=0;"; await G.run(3, () => G.ev(q)); G.ev(q + "const w0=NPC.ready;NPC.ready=true;SHOCK.go(2);NPC.ready=w0"); let seenIt = 0, near = 9; const h0 = G.ev("hurt"); await G.run(1.4, () => { G.ev(q); if (G.ev("!!(SHOCK.f&&SHOCK.f.g.visible)")) { seenIt++; near = Math.min(near, G.ev("Math.hypot(SHOCK.f.g.position.x-cam.position.x,SHOCK.f.g.position.z-cam.position.z)")); } });
    ok("jump scare: a face for half a second, no damage, then gone", seenIt > 20 && seenIt < 50 && near < 1.1 && !G.ev("SHOCK.on||!!SHOCK.f") && G.ev("hurt") === h0, seenIt + " frames, " + near.toFixed(2) + " m");
    G.ev(q + "SHOCK.go(1)"); await G.run(0.3, () => G.ev(q)); G.ev("st='chase'"); G.frame(); G.ev("SHOCK.tick(0.01)"); ok("jump scare stops when a chase starts", !G.ev("SHOCK.on")); }
  { G = await house(); const F = G.D.document.querySelectorAll("#aForms .fm").length; ok("Appearance ➜ Players: eleven cards", F === 11, F); }
  { const seen = []; for (const s of [0, 4, 7, 8, 11, 14]) { G = await house(); G.ev(quiet + `TK.s=${s};pwT=musT=1e9;st='chase';santa.position.set(0,0,-10);PL.set(6,8,-8);callEvz()`); const n0 = G.ev("AW.length"); let most = 1, was = n0; await G.run(26, (i) => { G.ev("hurt=0;st='chase';seen=0;PL.y=8;if(TK.s!==" + s + ")TK.s=" + s); const n = G.ev("AW.length"); most = Math.max(most, n - was); was = n; }); seen.push(n0 + ">" + was + (most > 1 ? "!" : "") + (G.ev("new Set(AW.map(f=>f.k)).size") === was ? "" : "?")); }
    ok("monsters answer the General one by one, more of them as the story goes on", seen.join(" ") === "1>2 1>2 1>3 1>4 1>5 1>6", seen.join(" ")); }
  { const out = (s, end) => async () => { G = await house(); const t = `TK.s=${s};lvl='down';jy=0;vy=0;hurt=0;scareCd=9;pwT=musT=1e9;`; let jump = 0, was = 0, n = 0; for (let x = -10; x > -71; x -= 0.05) { G.ev(quiet + t + `PL.set(${x},0,-8)`); G.frame(); n = G.ev("HALL.figs.filter(f=>f.g.visible).length"); jump = Math.max(jump, n - was); was = n; } if (end) for (let i = 0; i < 700; i++) { G.ev(quiet + t + `TK.s=${end};PL.set(-46,0,-8)`); G.frame(); } return [n, G.ev("HALL.figs.filter(f=>f.g.visible).length"), jump].join("/"); };
    const a = await out(7, 8)(), b = await out(14)(); ok("hall: they step out one at a time (3, a fourth after the key; all six late in the story)", a === "3/4/1" && b === "6/6/1", a + " " + b); }
  G = await house(); G.ev("startPrison();PRI.vt=PRI.gt=1e9"); { const c = () => G.ev("PRI.st.filter(q=>q.f.g.visible).length"), r = []; for (const f of ["", "PRI.free=true", "PRI.key=true", "PRI.lever=true", "PRI.mbGot=true"]) { G.ev(f + ";PL.set(0,0,-214);TLK.on=false;PRI.gp=9"); await G.run(0.2); r.push(c()); } ok("great hall of the prison fills guard by guard", r.join() === "0,1,2,3,4", r.join()); }
  G = await house(); G.ev(quiet + "lvl='up';PL.set(0,IY,14.1);player.rotation.y=0;"); { const o0 = G.stats.osc.length; await G.run(1.2); ok("front door: one low note", G.stats.osc.slice(o0).filter((x) => x.type === "sawtooth" && x.o.until - x.t > 2400).length === 1 && G.ev("INT.back")); }
  G = await house(); { let bad = 0; for (let i = 0; i < 100; i++) { G.ev(`PRI.on=false;AMB.on=false;AMB.ph=0;TLK.on=false;state='play';hurt=0;${quiet}dr.g.visible=false;pwT=1e9;musT=1e9;mbSt=0;AW.length=0;scareCd=0;hush=0;lvl='down';climb=false;cPipe=false;jy=0;vy=0;PL.set(5,0,-25);TK.s=19;elves.forEach(e=>{e.dead=true;e.rescued=true});blackT=${Math.random() * 24};scareT=${Math.random() * 55};`); await G.run(7); if (!G.ev("PRI.on")) bad++; } ok("capture always reaches the prison", !bad, bad + "/100"); }
  G = await house(); G.ev("startPrison();PRI.vt=PRI.gt=1e9"); await G.run(170, (i) => { if (i % 60 === 0) G.ev("PRI.vt=PRI.gt=1e9;TLK.on=false"); }); ok("no power cut in the prison", !G.ev("PW.off") && G.ev("mbSt") === 0);
  G.ev("alarmStart()"); await G.run(0.2); G.click("#exBtn"); ok("pause silences everything", G.ev("AC.state") === "suspended"); tap(G, btn(G, "Continue")); ok("continue brings sound back", G.ev("AC.state") === "running" && G.ev("state") === "play");
  G = await house(); G.ev("startPrison();PRI.hold=true;startHome()"); await G.run(0.3); { const c = G.ev("P8.dl") - G.clock.now; G.D.document.hidden = true; G.D.document.dispatchEvent({ type: "visibilitychange" }); G.frame(100000); G.D.document.hidden = false; await G.run(1); tap(G, btn(G, "Home")); await G.run(5); G.click("#bPlay"); await G.run(0.05); ok("bomb clock over 100 s in another app + Home", Math.abs(G.ev("P8.dl") - G.clock.now - c) < 100 && G.ev("state") === "play"); }
  G = await house(); G.ev("TK.s=9;dif=2;lastWin=true;KEYS.has=[1,1,1,0,0];ROOMS.forEach((r,i)=>r.open=i<3);score=900"); await G.run(5); K = boot({ store: G.store, patch }); await K.run(0.5); K.click("#bPlay"); await K.run(1); ok("first chapter survives a closed page", K.ev("TK.s") === 9 && K.ev("dif") === 2 && K.ev("score") === 900 && !K.ev("INT.on"));
  K.click("#exBtn"); tap(K, btn(K, "Home")); await K.run(0.2); K.click("#bPlayers"); K.$("plName").value = "Maria"; K.click("#plAdd"); K.click("#plAdd"); ok("double tap on Add: one player", JSON.parse(K.store.get("sg_players")).list.length === 2);
  K = boot({ store: K.store, patch }); await K.run(0.3); K.click("#bPlayers"); { const x = K.D.document.querySelectorAll("[data-del]")[0]; tap(K, x); K.frame(150); tap(K, x); const a = JSON.parse(K.store.get("sg_players")).list.length; K.frame(700); tap(K, x); ok("delete needs a deliberate second tap", a === 2 && JSON.parse(K.store.get("sg_players")).list.length === 1); }
  K.click("#plClose"); K.click("#bApp"); K.click("#aBack"); K.click("#bMap"); K.click("#pole"); ok("card shows the place name", K.D.document.querySelector("#dCard .dT").textContent === "North Pole");
  G = await house(); G.ev(quiet + "pwT=musT=1e9;lvl='down';PL.set(-13.4,0,-18);jy=0;vy=0;PW.off=true"); await G.run(0.3); ok("star counter follows the score", G.$("h2").textContent === "50", G.$("h2").textContent);
  G = boot({ patch }); await G.run(2); { const a = G.ev("rend.calls"); await G.run(2); ok("hidden main scene is throttled", (G.ev("rend.calls") - a) / 2 <= 3, (G.ev("rend.calls") - a) / 2 + "/s"); }
  // πρώτη εκκίνηση: μία κάρτα με εικόνες πριν από το πρώτο PLAY, και ποτέ ξανά
  K = boot({ patch, first: true }); await K.run(0.5); K.click("#bPlay"); ok("first PLAY: the notice card, no letters", K.$("warnCard").style.display === "flex" && !/[A-Za-z]{3}/.test(K.$("warnCard").textContent)); K.click("#warnOk"); ok("OK goes on to the game", K.$("warnCard").style.display === "none" && K.$("wmap").style.display === "flex");
  K = boot({ patch, first: true, store: K.store }); await K.run(0.5); K.click("#bPlay"); ok("second visit: no card", K.$("warnCard").style.display !== "flex" && K.$("wmap").style.display === "flex");
  K = boot({ patch, first: true }); await K.run(0.5); K.click("#bMap"); K.click("#pole"); K.click("#dNew"); ok("first start from the map: the same card first", K.$("warnCard").style.display === "flex" && K.ev("state") !== "play"); K.click("#warnOk"); await K.run(0.3); ok("OK starts the game", K.ev("state") === "play" && K.store.get("sg_warn") === "1");
  // το κλειδί μέσα στον σωλήνα: νότια σκάλα, σωλήνας, κλειδί, τέταρτο δωμάτιο, σημείωμα
  G = await house(); G.ev(quiet + "pwT=musT=1e9;TK.s=3;lvl='up';jy=0;vy=0;PL.set(LAD.S[0],IY,13.6);player.rotation.y=0;camYaw=0;tryClimb()"); ok("south ladder can be climbed", G.ev("climb&&cWall&&cw==='S'"));
  G.ev("keys.KeyW=true"); await G.run(9, (i) => G.ev(quiet + "AW.length=0;seen=0")); ok("it leads into the pipe", G.ev("cPipe&&pax===1"), G.ev("PL.y").toFixed(1)); await G.run(14, (i) => G.ev(quiet + "AW.length=0;seen=0;if(KEYS.has[3])keys.KeyW=false")); ok("pipe key found", G.ev("KEYS.has[3]") === 1);
  G.ev("keys.KeyW=false;climb=cWall=cPipe=false;falling=false;lvl='up';jy=vy=0;PL.set(ROOMS[3].x,IY,12.4);msgT=0"); await G.run(1, () => G.ev(quiet)); ok("room 4 opens", G.ev("ROOMS[3].open")); { const s0 = G.ev("score"); G.ev("PL.set(NT.pos[3][0],IY,NT.pos[3][1]-1.2)"); await G.run(0.4, () => G.ev(quiet)); ok("its note gives points", G.ev("NT.got[3]") === true && G.ev("score") === s0 + 50); }
  // ο κωδικός του χρηματοκιβωτίου αλλάζει, και τα σημειώματα λένε τον σωστό
  G = await house(); { const seen = new Set(); let same = true; for (let i = 0; i < 12; i++) { G.ev("startPrison()"); const c = G.ev("PRI.code"); seen.add(c); same = same && c === G.ev("PRI.pn.map(q=>/SAFE CODE.*?(\\d)/.exec(q.tx)).filter(Boolean).map(m=>m[1]).join('')"); } ok("safe code: new each time, notes agree", seen.size > 8 && same, seen.size + " διαφορετικοί"); }
  // όταν τον πιάνουν: μαύρο, και η κάμερα ήδη στο κελί
  G.ev("PRI.free=true;PRI.gp=0;PRI.vt=PRI.gt=1e9;PL.set(8,0,-175);PRI.g[0].g.position.set(8,0,-174);PRI.g[0].g.rotation.y=Math.PI;PRI.g[0].ax='z';PRI.g[0].dir=-1"); await G.run(0.05); ok("caught: cut to the cell", Math.abs(G.ev("PL.x") + 3.5) < 0.6 && +G.$("fade").style.opacity === 1 && G.ev("Math.hypot(cam.position.x-PL.x,cam.position.z-PL.z)") < 2.6); await G.run(1.2, () => G.ev("PRI.vt=PRI.gt=1e9")); ok("and back to the picture", +G.$("fade").style.opacity === 0);
  // συναγερμός: ο Στρατηγός ψάχνει χωρίς να περνά από τοίχους
  { let out = 0, n = 0; for (const p of [[-18, -180], [-20, -190], [19, -181], [20, -190], [0, -217], [-12, -172]]) for (const w of [0, 3]) { G.ev("startPrison();PRI.free=true;TLK.on=false;santa.visible=true;alarmStart();PRI.wi=" + w + ";santa.position.set(" + p[0] + ",0," + p[1] + ");PL.set(0,3,-215)"); await G.run(14, () => { if (G.ev("PRI.vph") !== 7) return; n++; G.ev("PRI.alT=0;jy=3;vy=0"); if (!G.ev("PRA.some(r=>santa.position.x>=r[0]-.3&&santa.position.x<=r[1]+.3&&santa.position.z>=r[2]-.3&&santa.position.z<=r[3]+.3)")) out++; }); } ok("alarm: the General does not cross walls", out === 0 && n > 1000, out + "/" + n); }
  // κανείς δεν περνά μέσα από τραπέζι, κρεβάτι, πρέσα ή ιμάντα: περιπολία, κυνηγητό, επιστροφή στη θέση του
  {
    const chk = `(() => { let n = 0; const L = PRI.g.map((f) => f.g.position); if (santa.visible) L.push(santa.position); L.forEach((p) => PRI.ob.forEach((o) => { if (o[4] > 0.3 && !PRI.st.some((q) => q.o === o) && Math.abs(p.x - o[0]) < o[2] + 0.1 && Math.abs(p.z - o[1]) < o[3] + 0.1) n++; })); return n; })()`;
    let hit = 0, n = 0;
    for (const p of [[-6, -183], [-6, -179], [12, -188], [-18, -189.9], [18, -184], [9, -173.6]]) { G.ev("startPrison();PRI.free=true;TLK.on=false;PRI.g[1].g.position.set(-9,0,-177.7);PRI.g[1].ax='x';santa.visible=true;alarmStart();santa.position.set(0,0,-186);santa.rotation.y=" + Math.atan2(p[0], p[1] + 186)); await G.run(9, () => { if (G.ev("PRI.vph") !== 7) return; n++; G.ev(`PRI.alT=0;PL.set(${p[0]},0,${p[1]});jy=0;vy=0;hurt=0;PRI.gp=9`); hit += G.ev(chk); }); }
    ok("prison: nobody walks through furniture", hit === 0 && n > 600, hit + " / " + n);
    G.ev("startPrison();PRI.free=PRI.key=true;TLK.on=false;PL.set(0,0,-168)"); await G.run(0.3); ok("walking in: factory drawn, prison hidden", G.ev("PRI.fac && ZONES.fac.visible && !ZONES.pr.visible"));
    G.ev("PL.set(-3,0,-162)"); await G.run(1); ok("factory running, eighteen awake", G.ev("FAC.row.awake()") === 18 && G.ev("FAC.bots[0].userData.eyes.visible")); { const a = G.ev("FAC.lv.rotation.x"); G.ev("PL.set(0,0,-133);pullLever()"); hit = n = 0; await G.run(16, (i) => { G.ev("PRI.alT=0;hurt=0;bat=1;santa.visible=true;PL.set(" + [[0, -163], [0, -151], [12.8, -145]][Math.floor(i / 160) % 3] + ")"); if (G.ev("PRI.vph") === 7) { n++; hit += G.ev(chk); } }); ok("power cut: they fall asleep, the lever is down", G.ev("FAC.row.awake()") === 0 && !G.ev("FAC.bots[0].userData.eyes.visible") && a > -0.7 && G.ev("FAC.lv.rotation.x") < -2.2); }
    ok("factory: the Imposter goes around the belts", hit === 0 && n > 300, hit + " / " + n);
    G.ev("PRI.al=false;PRI.vph=0;PRI.gp=9;PL.set(0,0,-172)"); await G.run(0.3); ok("walking out: prison drawn again", G.ev("!PRI.fac && ZONES.pr.visible"));
  }
  // η Σκιά φτάνει τον παίκτη από κάθε γωνιά, χωρίς να κολλά στη στοίβα και χωρίς να περνά μέσα από έπιπλα
  {
    G = await house(); let got = 0, n = 0, hit = 0;
    for (const [s, q] of [[[11, -9], [-3.5, -25]], [[-11, -9], [3.5, -26]], [[11, -29], [-9, -14]], [[-11, -29], [13, -20]], [[-7, 3], [8, -1]]]) {
      G.ev(quiet + `pwT=musT=1e9;state='play';lvl='down';PL.set(${q[0]},0,${q[1]});jy=0;vy=0;hurt=0;WATCH.on=false;WATCH.show();WATCH.g.position.set(${s[0]},0,${s[1]})`); n++;
      await G.run(21, () => { G.ev("st='out';tm=1e9;AL=null;santa.visible=false"); if (!G.ev("WATCH.on")) return; hit += G.ev(`(() => { PL.set(${q[0]},0,${q[1]}); let k = 0; const p = WATCH.g.position; OB.forEach((o) => { if (!o[4] && o[5] > 0.35 && p.y < o[5] - 0.12 && Math.abs(p.x - o[0]) < o[2] - 0.2 && Math.abs(p.z - o[1]) < o[3] - 0.2) k++; }); return k; })()`); });
      if (G.ev("hurt") > 0.2) got++;
    }
    ok("the Shade gets there, around the furniture", got === n && hit < 6, got + "/" + n + " μέσα σε έπιπλο " + hit);
  }
  // οι δύο μεγάλες πόρτες ανοίγουν για τον Στρατηγό, κλείνουν πίσω του, και δεν βλέπει τον παίκτη πριν μπει
  for (const k of [0, 1]) {
    G = await house(); G.ev(`${quiet}pwT=musT=1e9;lvl='down';PL.set(${k ? 8 : -8},0,-6);door=D[${k}];const s0=${k ? 1 : -1};santa.position.set(s0*17,0,door[1]);santa.rotation.y=s0<0?Math.PI/2:-Math.PI/2;santa.visible=true;st='enter'`);
    let open = 0, early = 0, thru = 0; const ang = k ? "Math.abs(EDOOR.rotation.y)" : "Math.abs(hdoor.rotation.y)";
    await G.run(9, () => { const x = Math.abs(G.ev("santa.position.x")), a = G.ev(ang); open = Math.max(open, a); if (x > 14 && G.ev("st") === "chase") early++; if (x > 14.6 && x < 15.2 && a < 0.9) thru++; G.ev("hurt=0"); });
    ok("door " + k + " opens for the General, he sees only once inside", open > 1.3 && !early && !thru && G.ev(ang) < 0.1, open.toFixed(2) + " / " + early + " / " + thru);
  }
  // διάλογοι: κάθε ατάκα στον κώδικα έχει τις εικόνες της, και καμία εικόνα δεν περισσεύει
  {
    const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../../js"), lines = [];
    fs.readdirSync(dir).filter((f) => f !== "01b-icons.js" && f !== "16-dialogue.js").forEach((f) => {
      const s = fs.readFileSync(path.join(dir, f), "utf8");
      for (const m of s.matchAll(/\[\s*"(?:ALEX|DAVE|PETER|MARTA|TOBIAS|GENERAL|IMPOSTER)",\s*"((?:[^"\\]|\\.)+)"/g)) lines.push(m[1]);
      for (const m of s.matchAll(/say\("Dave: ([^"]+)"/g)) lines.push(m[1]);
      for (const m of s.matchAll(/gDlg\("GENERAL", "([^"]+)"/g)) lines.push(m[1]);
    });
    G = await house(); lines.push(...JSON.parse(G.ev("JSON.stringify(DL)"))); G.ctx.__L = lines;
    const none = JSON.parse(G.ev(`JSON.stringify(__L.filter((t) => SAYS(t) === "💬"))`)), idle = JSON.parse(G.ev(`JSON.stringify(SAID.filter((q) => !__L.some((t) => q[0].test(t))).map((q) => String(q[0])))`)),
      odd = JSON.parse(G.ev(`JSON.stringify(SAID.map((q) => ICONS.html(q[1]).replace(/<svg.*?<\\/svg>/g, "")).filter((t) => /[^\\d\\s·%]/.test(t)))`));
    ok("every spoken line has its pictures", lines.length > 60 && !none.length && !idle.length && !odd.length, lines.length + " ατάκες" + none.concat(idle, odd).map((x) => " | " + x).join(""));
    ok("no synthetic voice left", G.ev("typeof speak + typeof stopSpeech + typeof speechSynthesis") === "undefinedundefinedundefined");
    G.ev("talk([['GENERAL','Yes, it is me.'],['PETER','We will help.']])"); await G.run(0.1); const d = G.$("idlg"); ok("dialogue: who speaks and what, in pictures, no letters", /i-police-officer-head/.test(d.innerHTML) && /i-crossed-chains/.test(d.innerHTML) && !/[A-Za-z]{2}/.test(d.textContent)); G.click("#idlg"); await G.run(0.1);
    ok("a tap brings the next line", /i-miner/.test(d.innerHTML) && /i-shaking-hands/.test(d.innerHTML)); G.click("#idlg"); await G.run(0.1); ok("and then closes it", d.style.display === "none" && !G.ev("TLK.on"));
  }
  // Λαπωνία: Home, κλείσιμο της εφαρμογής, ήττα, «από την αρχή», νίκη. Η συνέχεια βρίσκει τα πάντα όπως ήταν
  {
    const now = "JSON.stringify([LVL.on&&LVL.id,LVL.i,score,PL.x.toFixed(1),PL.z.toFixed(1),[...LVL.keys].join(),LVL.stars.filter((q)=>q.got).length])";
    const card = (G) => { G.click("#bMap"); tap(G, G.D.document.querySelectorAll(".lk").find((g) => g.dataset.n === "Lapland")); return G.D.document.querySelector("#dCard").textContent; };
    const next = async (G, k) => { while (k--) for (let i = 0, n = G.ev("LVL.objs[LVL.i].pts.length"); i < n; i++) { G.ev(`{ const q = LVL.objs[LVL.i].pts[${i}]; PL.set(q.x, 0, q.z + 400); hurt = 0.2; LVL.foes.forEach((f) => (f.cool = 9)); }`); await G.run(0.15); } };
    const home = async (G) => { G.click("#exBtn"); tap(G, btn(G, "Home")); await G.run(0.5); };
    G = boot({ patch, store: new Map([["sg_test", "1"], ["sg_prog", "37"], ["sg_pts", "1234"]]) }); await G.run(0.5); ok("Lapland card: 0 %, only Start", / 0%/.test(card(G)) && !G.$("dLvC")); G.click("#dLv"); await G.run(1.5);
    await next(G, 5); G.ev("{ const q = LVL.stars[0].q; PL.set(q.x, 0, q.z + 400); }"); await G.run(0.3); const was = G.ev(now); await home(G); G.click("#bPlay"); await G.run(0.3);
    ok("level + Home: PLAY goes on from the same spot", G.ev(now) === was && G.ev("state") === "play" && !G.stats.reloads, was); await home(G); const txt = card(G);
    ok("its card: percentage, Continue, Start", !!G.$("dLvC") && !!G.$("dLv") && /4\d%/.test(txt), txt.slice(0, 14)); K = boot({ patch, store: new Map(G.store) }); await K.run(0.5); K.click("#bPlay"); await K.run(1);
    ok("level + app closed: PLAY goes on from the same spot", K.ev(now) === was, K.ev(now)); K.ev("hurt=0.9995"); await K.run(2.6); K.click("#go"); await K.run(1);
    ok("level lost: same chapter, zero points, star kept", K.ev("LVL.on && LVL.i === LVL.objs.findIndex((q) => q.ch === 1) && score === 0 && LVL.stars[0].got && LVL.keys.has('workshop-key')"), K.ev(now)); await home(K); card(K); K.click("#dLv"); await K.run(1);
    ok("Start from the beginning clears it", K.ev("LVL.on && LVL.i === 0 && score === 0 && !LVL.keys.size && !LVL.stars[0].got")); { const b = K.ev("LV.best('lapland')"); ok("best percentage stays after death and a new start", b >= 40 && b < 50, b); } await next(K, 2); await home(K); K.click("#bMap"); K.click("#pole"); K.click("#dNew"); await K.run(1);
    ok("Pole after a waiting level: clean start", K.ev("!LVL.on && LV.cur === 'pole' && INT.on && INT.p === 0 && PL.z < 130 && !document.documentElement.classList.contains('inLevel')")); await home(K); card(K); K.click("#dLvC"); await K.run(1);
    ok("and the level still waits where it was", K.ev("LVL.on && LVL.i === 2"), K.ev(now)); await next(K, 9); K.ev("PL.set(LVL.d.exit.x,0,LVL.d.exit.z+400)"); await K.run(1);
    ok("level won: nothing left to continue", K.store.get("sg_lv") === "{}" && K.$("ov").style.display === "flex" && !K.stats.errors.length, K.stats.errors[0] || ""); ok("the Pole's own numbers stay", G.store.get("sg_prog") === "37" && G.store.get("sg_pts") === "1234");
  }
  // κάθε πόρτα και από τις δύο μεριές: η κάμερα περνά ομαλά, κάτω από το πρέκι, και δεν χάνει τον ήρωα
  for (const jail of [false, true]) {
    G = await house({ matrices: true }); G.ev(quiet + "pwT=musT=1e9;WS.open=true;TK.s=9;ROOMS.forEach((r)=>r.open=true)" + (jail ? ";startPrison();PRI.free=true;TLK.on=false" : "")); await G.run(0.3);
    let n = 0, mx = 0, over = 0, hid = 0; const bad = [];
    for (const [ax, c, lo, hi, top, fl] of JSON.parse(G.ev("JSON.stringify(LINTELS)"))) for (const s of [1, -1]) {
      const X = ax === "x", m = (lo + hi) / 2; if ((X ? lo : c) < -160 !== jail) continue;
      const at = c - s * 2.4, yaw = X ? (s * Math.PI) / 2 : s > 0 ? 0 : Math.PI, qt = quiet + `pwT=musT=1e9;AW.length=0;hurt=seen=0;${jail ? "PRI.vt=PRI.gt=1e9;PRI.gp=9;PRI.g.forEach((f)=>f.g.position.x=40);" : ""}`;
      G.ev(`${qt}keys.KeyW=false;lvl='${fl ? "up" : "down"}';jy=vy=0;PL.set(${X ? at : m},${fl},${X ? m : at});camYaw=player.rotation.y=${yaw};manualT=0`); await G.run(0.7, () => G.ev(qt)); G.ev("keys.KeyW=true");
      let p = null, far = 0, w = 0; const h0 = hid; n++;
      await G.run(jail ? 2 : 1.6, () => {
        const q = JSON.parse(G.ev(`${qt}JSON.stringify([cam.position.toArray(), PL.toArray(), player.visible])`)), k = X ? 0 : 2, d = p ? Math.hypot(q[0][0] - p[0], q[0][1] - p[1], q[0][2] - p[2]) : 0;
        w = Math.max(w, d * 60); p = q[0]; far = Math.max(far, (q[1][k] - c) * s); if (!q[2] && (q[1][k] - c) * s > 0) hid++;
        if ((q[1][k] - c) * s > 0.6 && (q[0][k] - c) * s < 0 && q[0][1] > fl + top - (fl ? fl : 0) - 0.15) over++;
      });
      mx = Math.max(mx, w); if (w > 14 || far < 2 || hid > h0) bad.push([ax, c, m, s, w.toFixed(0), far.toFixed(1), hid - h0].join(" "));
    }
    ok((jail ? "prison" : "house") + " doors: the camera follows smoothly, under the lintel", !bad.length && !over && !hid, n + " περάσματα, έως " + mx.toFixed(1) + " μ/δ, πάνω από πρέκι " + over + ", κρυμμένος " + hid + (bad.length ? " | " + bad.join(" | ") : ""));
  }
  console.log(fail ? fail + " FAILED" : "ALL PASS");
})();
