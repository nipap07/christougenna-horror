// Οι ήχοι του Πέτρου (js/08e-dread.js) μέσα στο πραγματικό παιχνίδι: ούτε δύο μαζί, ούτε ο ίδιος ξανά, οι σιωπές, η κορυφή.
//   node tools/sim/sound.test.js        (THREE_DIR όπως στο play.test.js· για την κορυφή και το .mp3 θέλει και Chromium)
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), boot = require("./boot.js"), bot = require("./levels-bot.js"), { tape, render, ROOT } = require("../sound/tape.js");
let fail = 0;
const ok = (n, c, x) => { if (!c) fail++; console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]")); };
const DIR = path.join(ROOT, "assets/sounds/"), GAP = 60;
// Απότομα περάσματα από ησυχία σε ήχο, πάνω από 200 Hz: +15 dB μέσα σε 0,25 δευτ., ύστερα από ένα δευτερόλεπτο ησυχίας (ίδιος κανόνας με το tools/sound/jumps.py)
const jumps = (x, sr, from) => {
  const H = Math.round(sr / 40), n = Math.floor(x.length / 2 / H) - 1, e = new Float64Array(n + 1), w = Math.tan((Math.PI * 200) / sr);
  let y = Float64Array.from({ length: x.length / 2 }, (_, i) => (x[2 * i] + x[2 * i + 1]) / 2);
  for (const q of [0.518, 0.707, 1.932]) { const k = 1 / (1 + w / q + w * w), b1 = 2 * (w * w - 1) * k, b2 = (1 - w / q + w * w) * k; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; y = y.map((v) => { const o = k * (v - 2 * x1 + x2) - b1 * y1 - b2 * y2; x2 = x1; x1 = v; y2 = y1; return (y1 = o); }); }
  for (let i = 0; i <= n; i++) for (let j = i * H; j < (i + 1) * H; j++) e[i] += y[j] * y[j];
  const L = Array.from({ length: n }, (_, i) => Math.max(-55, 10 * Math.log10((e[i] + e[i + 1]) / 2 / H + 1e-12))), out = [], mx = (a, b) => Math.max(...L.slice(Math.max(0, a), b));
  for (let i = Math.round(from * 40); i < n - 10; i++) { const p = mx(i + 1, i + 11); if (p - L[i] <= 15 || p <= -38) continue; let j = i; while (L[j + 1] <= L[i] + 6) j++; if (p - mx(j - 40, j + 1) > 15) out.push([(j * H) / sr + 0.05, p - L[i], p]); i = i + 1 + L.slice(i + 1, i + 11).indexOf(p) + 7; }
  return out;
};
const give = async (G) => { G.ctx.__R = Object.fromEntries(G.ev("DREAD.LIST").map((k) => [k, { file: DIR + k + ".mp3" }])); G.ev("DREAD.raw=__R;DREAD.log=[]"); };
const seed = (G, s) => G.ev(`(()=>{let s=${s};Math.random=()=>((s=(s*16807)%2147483647),(s-1)/2147483646)})()`);
const house = async (o) => { const T = tape({ who: true }), G = boot(Object.assign({ AC: T.AC, patch: [] }, o)); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.3); G.ev("if(INT.on)endIntro()"); await G.run(0.2); G.T = T; return G; };
const HOLD = "hurt=0;bat=1;finish=()=>{};st='out';tm=1e9;santa.visible=false;WATCH.next=1e9;";
const judge = (L) => {
  const S = L.slice().sort((a, b) => a[0] - b[0]);
  let over = 0, rep = 0;
  S.forEach((a, i) => S.slice(i + 1).forEach((b) => { if (b[0] < a[2] - 0.05 && !(a[3] && a[3] === b[3])) over++; if (a[1] === b[1] && b[0] - a[0] < GAP && a[2] > a[0]) rep++; }));
  return { over, rep, text: S.map((q) => q[1]).join(" ") };
};
// πόσο μέρος του χρόνου δεν ηχεί κανένας κόμβος: με τους ήχους του Πέτρου, και αν λείψουν
const hush = (T, t0, t1, mine) => {
  const n = Math.ceil((t1 - t0) * 10), a = new Uint8Array(n);
  T.N.forEach((q) => { if (q.t0 === undefined || (!mine && q.name)) return; for (let i = Math.max(0, Math.floor((q.t0 - t0) * 10)); i < Math.min(n, (q.t1 - t0) * 10); i++) a[i] = 1; });
  let run = 0, top = 0, z = 0; a.forEach((v) => { if (v) run = 0; else z++, (top = Math.max(top, ++run)); });
  return [Math.round((100 * z) / n), top / 10];
};
(async () => {
  const kb = fs.readdirSync(DIR).filter((f) => !f.startsWith("death-voice")).reduce((s, f) => s + fs.statSync(DIR + f).size, 0) / 1024;
  ok("οι ήχοι μαζί κάτω από 250 KB (χωρίς τη φωνή του Θανάτου)", kb < 250, kb.toFixed(0));
  // χωρίς τα αρχεία: όπως πριν
  let G = await house();
  G.ev("DEATH.sound('breath');DEATH.sound('bell');SCORE.start()"); await G.run(20, () => G.ev(HOLD));
  ok("χωρίς αρχεία: μένει το συνθεσάιζερ, κανένα σφάλμα", !G.T.N.some((n) => n.name) && G.T.N.filter((n) => n.type === "osc").length >= 7 && !G.stats.errors.length, G.stats.errors[0] || "");
  ok("κατεβαίνουν μετά το PLAY", G.ev("!Object.keys(LOAD.files).some(u=>/sounds/.test(u))") && /DREAD\.load\(\); \/\/ μετά το PLAY/.test(fs.readFileSync(ROOT + "/js/40b-stages.js", "utf8")) && G.ev("LOAD.rank('assets/sounds/bell.mp3')") > 3);
  // οκτώ λεπτά στο σπίτι, από χώρο σε χώρο
  G = await house(); seed(G, 11); await give(G); const t0 = G.clock.now / 1000; let n = 0;
  await G.run(480, () => { G.ev(HOLD + ["lvl='down';PL.set(2,0,-5);", "lvl='down';PL.set(0,0,-45);", "lvl='up';PL.set(20,IY,11.5);", "lvl='down';PL.set(-6,0,-20);"][Math.floor(n++ / 3600) % 4] + "jy=vy=0;TLK.on=false;" + (n % 3000 === 0 ? "scareT=0;" : "") + (n % 5000 === 0 ? "SCORE.bang();" : "")); });
  const HT = { T: G.T, t0, end: G.clock.now / 1000 };
  let L = JSON.parse(G.ev("JSON.stringify(DREAD.log)")), J = judge(L), a = hush(G.T, t0, G.clock.now / 1000, false), b = hush(G.T, t0, G.clock.now / 1000, true);
  ok("σπίτι, 8 λεπτά: ποτέ δύο μαζί, ποτέ ο ίδιος μέσα σε 60 δευτ.", L.length > 3 && !J.over && !J.rep, J.text);
  ok("σπίτι: οι ήχοι του Πέτρου είναι λίγοι και δεν τρώνε τη σιωπή", L.length <= 16 && a[0] - b[0] <= 9 && b[1] >= 8, "σιωπή " + a[0] + "% χωρίς, " + b[0] + "% με αυτούς, η μεγαλύτερη " + b[1] + " δευτ.");
  ok("κανένα σφάλμα", !G.stats.errors.length, G.stats.errors[0] || "");
  // το μεγάλο χτύπημα, η σίγαση, η παύση, το παγωμένο ρολόι
  G.ev("DREAD.reset();DREAD.play('wind',.5)"); await G.run(0.5, () => G.ev(HOLD)); const w = G.T.N.filter((q) => q.name === "wind").pop(); G.ev("SCORE.bang()");
  ok("το μεγάλο χτύπημα μένει μόνο του", w.t1 - G.clock.now / 1000 < 0.1 && G.ev("DREAD.can('thud')") === false);
  G.ev("DREAD.reset();mMute=true"); ok("σίγαση: τίποτα", G.ev("DREAD.play('thud',1)+DREAD.play('bell',1,{own:1})") === 0 && !G.ev("DREAD.charge()")); G.ev("mMute=false;state='paused'");
  ok("παύση: τίποτα καινούργιο", G.ev("DREAD.play('thud',1)+DREAD.play('bell',1,{own:1})") === 0); G.ev("state='play';AC.state='interrupted'");
  ok("διακοπή του iPhone (κλήση): τίποτα, κανένα σφάλμα", G.ev("DREAD.play('thud',1)") === 0); G.ev("AC.state='running'");
  { let e = ""; try { G.ev("SHOCK.go=()=>undefined;SCORE.note('hit',NaN,NaN,NaN);SCORE.note('pulse',undefined,.5,undefined);SCORE.mode='chase';SCORE.next=NaN;SCORE.tick()"); for (let i = 0; i < 40; i++) { G.ev("SCORE.mode='calm';SCORE.next=0;SCORE.end=NaN;SCORE.tick()"); G.clock.now += 60000; } } catch (x) { e = x.message; } ok("μουσική με παγωμένο ρολόι: κανένα «non-finite»", !e, e); }
  // ο αληθινός Θάνατος: η καμπάνα στο καρέ της διαταγής
  G = await house({ models: /death/ }); await give(G); G.ev("DEATH.load()"); for (let i = 0; i < 200 && G.ev("DEATH.state") !== "ready"; i++) await G.run(0.1);
  await G.run(8, () => G.ev(HOLD)); G.ev("DREAD.log=[];DEATH.spawn(PL.x,PL.z-4,0,{top:6})"); const d0 = G.clock.now / 1000; let hit = 0; await G.run(6, () => { G.ev(HOLD); if (!hit && G.ev("DEATH.hit") === 1) hit = G.clock.now / 1000; });
  L = JSON.parse(G.ev("JSON.stringify(DREAD.log)")).filter((q) => q[3] === "death"); const at = (k) => (L.find((q) => q[1] === k) || [0])[0] - d0;
  ok("Θάνατος: ανάσα, δρεπάνι, καμπάνα στα 1,75, φεύγει", L.map((q) => q[1]).join() === "breath,sweep,bell,scythe,hit" && Math.abs(at("bell") - 1.75) < 0.035 && Math.abs(at("bell") + d0 - hit) < 0.018, L.map((q) => q[1] + " " + (q[0] - d0).toFixed(2)).join(", "));
  // μια ολόκληρη πίστα με το τελικό της κυνηγητό
  { const T = tape(); bot.AC = T.AC; const g = await bot.open("lapland"); bot.AC = undefined; seed(g, 5); await give(g); const s0 = g.clock.now / 1000, r = await bot.play(g, { quiet: true }, 420); await g.run(1);
    L = JSON.parse(g.ev("JSON.stringify(DREAD.log)")); J = judge(L); const F = JSON.parse(g.ev("JSON.stringify(FEAR.log)")), run = F.find((e) => e[1] === "run"), c = L.filter((q) => q[3] === "run");
    ok("Λαπωνία: ποτέ δύο μαζί, ποτέ ο ίδιος ξανά", !J.over && !J.rep && !g.stats.errors.length, J.text + " " + (g.stats.errors[0] || ""));
    ok("Λαπωνία: δρεπάνι και χτύπημα στην αρχή του κυνηγητού, μία φορά", !run || c.length === 2, c.map((q) => q[1] + " " + (q[0] - s0).toFixed(1)).join(", "));
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "snd-")), "lap"); T.save(f, { end: g.clock.now / 1000 });
    const f2 = path.join(path.dirname(f), "house"); HT.T.save(f2, { end: HT.end });
    try {
      const R = await render([f, f2], { page: async (p, url) => { await p.goto(url + "/x"); return p.evaluate(async (L) => { const C = new OfflineAudioContext(1, 10, 44100), o = {}; for (const k of L) { const b = await C.decodeAudioData(await (await fetch("/game/assets/sounds/" + k + ".mp3")).arrayBuffer()), a = b.getChannelData(0); let top = 0, i = 0; a.forEach((v) => (top = Math.max(top, Math.abs(v)))); while (Math.abs(a[i]) < top * 0.06) i++; o[k] = [b.duration, i / 44100, top]; } return o; }, ["breath", "exhale", "sweep", "scythe", "bell", "hit", "thud", "wind", "wind2"]); } });
      const b = fs.readFileSync(f + ".f32"), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v));
      ok("κορυφή στο μίγμα κάτω από −1 dBFS", top > 0.1 && top < 0.892, (20 * Math.log10(top)).toFixed(2) + " dBFS");
      // κανένα απότομο πέρασμα από ησυχία, εκτός από όσα σημαίνουν κάτι
      for (const [name, q, N, t0, len] of [["σπίτι", f2, HT.T.N, HT.t0, 480], ["Λαπωνία", f, T.N, s0, g.clock.now / 1000 - s0]]) {
        const b = fs.readFileSync(q + ".f32"), J = jumps(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), 22050, t0), near = (t) => N.filter((n) => n.t0 >= t - 0.12 && n.t0 <= t + 0.25); 
        const bad = J.filter((j) => { const c = near(j[0]).map((n) => n.cls || "?"); return !c.some((k) => /keep|big|beat|step|own|death|run/.test(k)); });
        // ο στόχος είναι ένα στα 4,5 λεπτά· σε μία εγγραφή οκτώ λεπτών πέφτουν από τύχη 0 έως 3 (επτά μετρήσεις, 31/12). Πριν από τη διόρθωση ήταν 24
        ok(name + ": απότομα χωρίς νόημα, το πολύ τρία στα οκτώ λεπτά", bad.length <= Math.max(1, Math.ceil(len / 160)), bad.length + " από " + J.length + " απότομα σε " + len.toFixed(0) + " δευτ. " + bad.map((j) => (j[0] - t0).toFixed(0) + "s +" + j[1].toFixed(0) + " ως " + j[2].toFixed(0) + " " + [...new Set(near(j[0]).map((n) => (n.who || "?") + ":" + (n.cls || "?")))].join("+")).join(" · "));
      }
      { const x = new Float32Array(22050 * 10); for (let i = 22050 * 3; i < x.length / 2; i++) x[2 * i] = x[2 * i + 1] = Math.sin(i * 0.2) * 0.2; ok("ο ίδιος ο έλεγχος πιάνει έναν απότομο ήχο", jumps(x, 22050, 0).length === 1); }
      ok("ο Chromium ανοίγει τα .mp3, η καμπάνα αρχίζει αμέσως", Object.values(R.page).every((q) => q[0] > 1 && q[2] < 0.95) && R.page.bell[1] < 0.2, "καμπάνα στα " + (R.page.bell[1] * 1000).toFixed(1) + " ms, το παιχνίδι τα πηδά");
    } catch (e) { ok("Chromium", false, String(e).slice(0, 200)); } }
  console.log(fail ? fail + " FAILED" : "ALL PASS");
  process.exit(fail ? 1 : 0);
})();
