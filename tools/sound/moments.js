// Κάθε ηχητική στιγμή μόνη της, δέκα δευτερόλεπτα η μία από την άλλη.   node tools/sound/moments.js ΦΑΚΕΛΟΣ
"use strict";
const path = require("path"), boot = require("../sim/boot.js"), { tape, render, ROOT } = require("./tape.js");
(async () => {
  require("fs").mkdirSync(process.argv[2], { recursive: true });
  const T = tape(), G = boot({ AC: T.AC, patch: [] });
  await G.run(0.5);
  G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.3);
  G.ev("if(INT.on)endIntro()"); await G.run(0.3);
  G.clock.raf = []; G.clock.timers = [];
  if (G.ev("typeof DREAD!=='undefined'")) { G.ctx.__R = Object.fromEntries(G.ev("DREAD.LIST").map((k) => [k, { file: path.join(ROOT, "assets/sounds/" + k + ".mp3") }])); G.ev("DREAD.raw=__R;state='play';for(let i=0;i<40;i++)DREAD.tick(.6)"); await G.micro(); G.ev("for(let i=0;i<40;i++)DREAD.tick(.6)"); await G.micro(); }
  G.ev("state='play';SHOCK.go=()=>0;FEAR.prime&&0"); // το σκοτάδι του χτυπήματος δεν χρειάζεται εδώ
  const L = [], at = (name, code) => { G.clock.now += 11000; G.clock.timers = G.clock.timers.filter((t) => { if (t.at > G.clock.now) return true; try { t.f(); } catch (e) {} return false; }); const t = G.clock.now / 1000; try { G.ev(code); L.push([name, t]); } catch (e) { console.log(name, e.message); } };
  const D = G.ev("typeof DREAD!=='undefined'");
  // όπως ακούγονται μέσα στο παιχνίδι, ύστερα από έντεκα δευτερόλεπτα σιωπή
  if (D) {
    at("στο παιχνίδι: μακρινός γδούπος", `DREAD.reset();DREAD.instead("thud",typeof SOFT==='undefined'?1.25:.9)`);
    at("στο παιχνίδι: η Σκιά", `DREAD.reset();DREAD.instead("exhale")`);
  }
  // κομμάτια των ήχων όπως είναι στον κώδικα σήμερα
  at("φιγούρα στο χολ (βήμα πίσω σου)", "snd(45,1.2,'sine',.4,-10);noise(.9,.08)");
  at("μακρινός γδούπος στο σπίτι", "noise(.6,.7);snd(60,.5,'sawtooth',.5,-20)");
  at("χτύπημα στην πόρτα του διαδρόμου", "noise(.5,.8)");
  at("η πόρτα της δυτικής αίθουσας ανοίγει", "snd(110,.9,'sawtooth',.3,-60)");
  at("η Σκιά εμφανίζεται", "snd(46,1.4,'sine',.22,-6)");
  at("μπλακ άουτ", "snd(80,.7,'sawtooth',.25,-50)");
  // η παλιά καρδιά έπαιζε τον δεύτερο χτύπο 170 ms μετά, με setTimeout
  const beat = (k) => { const N = G.ev("typeof heartSnd==='function'"); G.ev(N ? `heartSnd(${k})` : `snd(55,.16,'sine',.35+${k}*.5,-15)`); G.clock.now += 170; if (!N) G.ev(`snd(48,.14,'sine',.3+${k}*.4,-12)`); };
  for (const k of [0.15, 0.5, 1]) at("καρδιά, κίνδυνος " + k, "0"), beat(k);
  for (const d of [20, 10, 4]) at("βήμα του Στρατηγού, " + d + " μ.", `typeof stepSnd==='function'?stepSnd(${d}):snd(65,.28,'triangle',(1-${d}/26)*.8,-30)`);
  at("μοχλός του εργοστασίου", "snd(80,.6,'sawtooth',.35,-30);noise(.5,.5)");
  at("μικρή κραυγή", "screamSnd(false)");
  at("μεγάλη κραυγή (ήττα)", "screamSnd(true)");
  for (const k of ["strings", "under", "bow", "piano", "heart", "rev", "stab", "pulse"]) at("μουσική: " + k, `SCORE.note("${k}",AC.currentTime+.02,${{ strings: 0.85, under: 0.8, bow: 0.8, piano: 0.75, heart: 0.9, rev: 0.9, stab: 0.75, pulse: 0.62 }[k]},1)`);
  at("ΤΟ ΜΕΓΑΛΟ ΧΤΥΠΗΜΑ", "SCORE.force=true;SCORE.bang()");
  for (const k of ["demios", "giatros", "archiereas", "chasapis", "thermastis", "plasma", "drowned"]) at("φωνή στα 5 μ.: " + k, `VOICE.on=0;VOICE.play("${k}",.25,0)`);
  if (G.ev("typeof DREAD!=='undefined'")) for (const [k, v] of Object.entries(JSON.parse(G.ev("JSON.stringify(DREAD.V)")))) at("του Πέτρου: " + k, `DREAD.clear();DREAD.play("${k}",${v},{own:"test"})`);
  if (D) at("μακρινός γδούπος, νέος", `DREAD.clear();DREAD.play("thud",1.25,{own:"test"})`);
  at("στο παιχνίδι: ο Στρατηγός ανοίγει την πόρτα", "snd(140,.8,'sawtooth',.18,-70)");
  at("στο παιχνίδι: χτύπος από μακριά", "snd(90,.35,'square',.25,-30);noise(.3,.12)");
  const run = (name, n, f, step) => { at(name, "0"); for (let i = 0; i < n; i++) { G.ev(f(i / (n - 1))); G.clock.now += step(i / (n - 1)) * 1000; } };
  at("σειρά: καρδιά", "0"); for (let i = 0; i < 9; i++) beat(0.1 + 0.9 * i / 8), (G.clock.now += 900 - 90 * i);
  run("σειρά: βήματα", 9, (k) => `typeof stepSnd==='function'?stepSnd(${20 - 17 * k}):snd(65,.28,'triangle',(1-${20 - 17 * k}/26)*.8,-30)`, () => 0.63);
  // ο Θάνατος: ολόκληρη η εμφάνιση
  G.clock.now += 12000; const t = G.clock.now / 1000;
  L.push(["Θάνατος: ανάσα", t], ["Θάνατος: διαταγή", t + 1.75], ["Θάνατος: φεύγει", t + 3.4]);
  if (D) G.ev("DREAD.clear()");
  G.ev("DEATH.sound('breath')"); G.clock.now += 1750; G.ev("DEATH.sound('bell')"); G.clock.now += 1650; G.ev("DEATH.sound('sink')"); G.clock.now += 5000;
  T.save(path.join(process.argv[2], "moments"), { L, end: G.clock.now / 1000, t0: 0, W: [] });
  await render([path.join(process.argv[2], "moments")]);
  console.log("στιγμές " + L.length);
})().catch((e) => { console.log(e); process.exit(1); });
