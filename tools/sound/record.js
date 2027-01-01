// Παίζει το πραγματικό παιχνίδι με ρομπότ και γράφει ό,τι ζητά από το ηχείο, ανά χώρο.
//   node tools/sound/record.js ΦΑΚΕΛΟΣ [χώροι με κόμμα] [σπόρος]        χώροι: yard house west workshop prison factory lapland iceland greenland
"use strict";
const fs = require("fs"), path = require("path"), boot = require("../sim/boot.js"), { tape, ROOT } = require("./tape.js"), bot = require("../sim/levels-bot.js");
const out = process.argv[2], only = (process.argv[3] || "yard,house,west,workshop,prison,factory,lapland,iceland,greenland,alaska").split(","), seed = +(process.argv[4] || 7);
fs.mkdirSync(out, { recursive: true });
const SEED = `(()=>{let s=${seed * 7919 + 13};Math.random=()=>((s=(s*16807)%2147483647),(s-1)/2147483646)})()`;
// Οι ήχοι του Πέτρου κατεβαίνουν στο παιχνίδι από το LOAD· εδώ δίνονται κατευθείαν από τον δίσκο.
const petros = (G) => { if (!G.ev("typeof DREAD!=='undefined'")) return; G.ctx.__R = Object.fromEntries(G.ev("DREAD.LIST").map((k) => [k, { file: path.join(ROOT, "assets/sounds/" + k + ".mp3") }])); G.ev("DREAD.raw=__R"); };
const WATCH_ = "[state,typeof SCORE!=='undefined'?SCORE.mode:'',hush>0?1:0,typeof LVL!=='undefined'&&LVL.on&&LVL.here?LVL.here.id:'',typeof LVL!=='undefined'&&LVL.on?FEAR.log.length:0,PRI.al?1:0]";
const done = (G, T, id, t0, extra) => { T.names(G.ev('SCORE.I')); T.names(G.ev('VOICE.B')); T.save(path.join(out, id), Object.assign({ id, t0, end: G.clock.now / 1000 + 1, seed }, extra)); console.log(id + " " + (G.clock.now / 1000 - t0).toFixed(0) + " s, κόμβοι " + T.N.length + (G.stats.errors.length ? " ΛΑΘΗ " + G.stats.errors[0].slice(0, 300) : "")); };
const LV3 = ["lapland", "iceland", "greenland", "alaska"];
(async () => {
  for (const id of only.filter((q) => LV3.includes(q))) {
    // ο ίδιος ο έλεγχος των πιστών ανοίγει το παιχνίδι· εδώ του δίνουμε το μαγνητόφωνο
    const T = tape({ who: true }); process.env.TAPE = "1"; bot.AC = T.AC;
    const G = await bot.open(id); G.ev(SEED); petros(G);
    const t0 = G.clock.now / 1000, W = []; let n = 0;
    const r = await bot.play(G, { quiet: true }, 420, (t) => { if (n++ % 15 === 0) W.push([+(G.clock.now / 1000).toFixed(2), ...G.ev(WATCH_)]); });
    await G.run(4);
    done(G, T, id, t0, { won: r.won, W, log: JSON.parse(G.ev("JSON.stringify(FEAR.log)")), ft: t0 });
  }
  const pole = only.filter((q) => !LV3.includes(q));
  for (const id of pole) {
    const T = tape({ who: true }), G = boot({ AC: T.AC, models: true, stages: true, patch: [] });
    for (let i = 0; i < 1500 && !G.ev("SPEED.ready&&NPC.ready&&MON.done"); i++) await G.run(0.1);
    G.click("#bMap"); G.click("#pole"); G.click(G.$("dCont") ? "#dCont" : "#dNew"); await G.run(0.5);
    G.ev(SEED); petros(G);
    let t0 = G.clock.now / 1000, W = [], n = 0, dur = 180, go = () => {}, box = null;
    const wander = `(()=>{const w=window.__w=window.__w||{x:PL.x,z:PL.z,t:0,a:camYaw,k:0};w.t+=1/60;w.k-=1/60;if(w.t>.5){if(Math.hypot(PL.x-w.x,PL.z-w.z)<.35)w.a+=1.9+Math.random()*2;w.x=PL.x;w.z=PL.z;w.t=0}if(w.k<0){w.a+=(Math.random()-.5)*1.6;w.k=1.5+Math.random()*3}camYaw+=Math.atan2(Math.sin(w.a-camYaw),Math.cos(w.a-camYaw))*.1;keys.KeyW=w.s===undefined?true:w.s;hurt=0;bat=1;if(!PRI.on&&santa.visible&&Math.hypot(santa.position.x-PL.x,santa.position.z-PL.z)<3){st='out';tm=9;santa.visible=false}})()`;
    const pen = (x0, x1, z0, z1) => `if(PL.x<${x0}||PL.x>${x1}||PL.z<${z0}||PL.z>${z1}){PL.x=Math.min(${x1},Math.max(${x0},PL.x));PL.z=Math.min(${z1},Math.max(${z0},PL.z));__w.a+=2.4}`;
    G.ev("finish=()=>{AW.forEach(HALL.free);AW.length=0;st='out';tm=9;AL=null;santa.visible=false;hurt=0}"); // δεν χάνει ποτέ: ο ήχος μετριέται ως το τέλος
    if (id === "yard") (dur = 75), (go = () => G.ev("hurt=0;bat=1;camYaw=Math.PI;keys.KeyW=true;if(TLK.on||INT.dlgOn)tryClimb();"));
    else {
      G.ev("if(INT.on)endIntro()"); await G.run(0.5);
      if (id === "house") G.ev("TK.s=7;dif=2;PL.set(4,0,0);lvl='down'"), (box = pen(-13, 13, -30, 12));
      if (id === "west") (dur = 90), G.ev("TK.s=14;dif=2;HALL.on=true;PL.set(-9,0,-8);lvl='down'"), (go = () => G.ev("hurt=0;bat=1;tm=Math.max(tm,3);camYaw=" + (n < 60 * 45 ? "-Math.PI/2" : "Math.PI/2") + ";PL.x+=" + (n < 60 * 45 ? -1.2 : 1.2) + "/60;PL.z=-8;"));
      if (id === "workshop") G.ev("TK.s=11;dif=2;WS.open=true;PL.set(0,0,-45);lvl='down'"), (box = pen(-15, 15, -70, -37));
      if (id === "prison") G.ev("startPrison();PRI.free=true;TLK.on=false;PL.set(0,0,-201)"), (box = pen(-20, 20, -217, -173));
      if (id === "factory") (dur = 120), G.ev("startPrison();PRI.free=PRI.key=true;TLK.on=false;PL.set(0,0,-162)"), (box = pen(-12, 12, -166, -130));
      if (box) go = () => { G.ev(wander + ";" + box + (id === "prison" || id === "factory" ? ";PRI.gp=9" : "")); if (id === "factory" && n === 60 * 70) G.ev("PL.set(0,0,-133);pullLever()"); if (G.ev("TLK.on")) G.ev("tryClimb()"); };
    }
    await G.run(0.3); T.N.length && (t0 = G.clock.now / 1000);
    await G.run(dur, () => { go(); if (n++ % 15 === 0) W.push([+(G.clock.now / 1000).toFixed(2), ...G.ev(WATCH_), G.ev("[PL.x,PL.z,st,VOICE.d].join()")]); return G.ev("state") !== "over"; });
    done(G, T, id, t0, { W });
  }
})().catch((e) => { console.log(e); process.exit(1); });
