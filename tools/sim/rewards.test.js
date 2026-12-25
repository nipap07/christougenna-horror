// Μορφές που κερδίζονται και προκλήσεις (js/32-rewards.js).   node tools/sim/rewards.test.js
const boot = require("./boot.js");
let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + JSON.stringify(x) + "]"); };
const home = async (store) => { const G = boot({ patch: [], store }); await G.run(0.5); return G; };
const play = async (G) => { G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.5); G.ev("if (INT.on) endIntro()"); await G.run(0.5); };
const quiet = "tm=1e9;pwT=musT=scareT=blackT=1e9;WATCH.on=false;WATCH.next=1e9;";
(async () => {
  const S = new Map([["sg_app", JSON.stringify({ form: "giatros" })]]);
  let G = await home(S), v;
  v = G.ev("Object.keys(SG_FORM.all).filter(REW.has).join()"); ok("νέος παίκτης: τρεις ανοιχτές μορφές", v === "survivor,elf,reindeer", v);
  v = G.ev("SG_FORM.now()"); ok("κλειδωμένη μορφή που είχε διαλεχτεί παλιά γυρίζει στον Survivor", v === "survivor", v);
  G.ev("SG_PICK('santa')"); v = [G.ev("HUMAN.form"), G.ev("SG_FORM.now()"), JSON.parse(S.get("sg_app")).form]; ok("κλειδωμένη: φαίνεται στη βιτρίνα, δεν διαλέγεται", v.join() === "santa,survivor,survivor", v);
  G.click("#aBack"); v = G.ev("HUMAN.form"); ok("με το Done γυρίζει η κανονική μορφή", v === "survivor", v);
  await play(G);
  v = G.ev("JSON.stringify(PLAYERS.cur().run.pole)"); ok("από την αρχή: νέο πέρασμα", JSON.parse(v).t < 5 && !JSON.parse(v).old, v);
  const chase = async (dist) => {
    G.ev(`TK.s=14;lvl='down';PL.set(6,0,-8);${dist.map((d, k) => `{const f=HALL.mk(${k},6+${d},-8);f.gd=false;AW.push(f)}`).join("")}awT=60`);
    for (let i = 0; i < 6; i++) { G.ev(quiet + `st='out';santa.visible=false;hurt=0;PL.set(6,0,-8);AW.forEach((f,i)=>f.g.position.set(6+${JSON.stringify(dist)}[i],0,-8))`); await G.run(0.1); }
    G.ev("AW.forEach(HALL.free);AW.length=0"); await G.run(0.4);
    return G.ev("(PLAYERS.cur().won||[]).join()");
  };
  v = await chase([12, 9]); ok("τέρατα που έμειναν μακριά: δεν ανοίγει τίποτα", v === "", v);
  v = await chase([5, 3]); ok("ξέφυγε: ανοίγει μόνο εκείνο που ήρθε πιο κοντά (Doctor)", v === "giatros", v);
  v = await chase([5, 3]); ok("δεύτερο κυνηγητό: ανοίγει το επόμενο", v === "giatros,nutcracker", v);
  v = G.ev("document.getElementById('won')?1:1"); G.ev("SG_PICK('giatros')"); v = G.ev("SG_FORM.now()"); ok("κερδισμένη μορφή: διαλέγεται", v === "giatros", v);
  const R = () => JSON.parse(G.ev("JSON.stringify(PLAYERS.cur().run.pole||{})"));
  ok("ως εδώ ούτε χτύπημα ούτε κυνηγητό του Στρατηγού", !R().h && !R().s, R());
  G.ev("hurt=0"); await G.run(0.3); G.ev("hurt=0.2"); await G.run(0.3); ok("χτύπημα: χάνεται η ❤", R().h === 1 && !R().s, R());
  // ο στόχος της πίστας
  const before = G.ev("score"); G.ev("PLAYERS.cur().run.pole={t:900};P8.end=true;finish(true)");
  v = JSON.parse(G.ev("JSON.stringify([PLAYERS.cur().lv.pole.md,PLAYERS.cur().lv.pole.tm,REW.has('santa'),REW.has('shade'),PLAYERS.cur().run.pole||null])"));
  ok("Πόλος χωρίς χτύπημα, στον χρόνο: τρεις προκλήσεις και ο General", v[0] === 7 && v[1] >= 900 && v[2] && !v[3] && !v[4], v);
  ok("πόντοι προκλήσεων στο σκορ", G.ev("score") - before >= 750 + 500, G.ev("score") - before);
  G = await home(S); v = G.ev("Object.keys(SG_FORM.all).filter(REW.has).join()"); ok("μετά από επανεκκίνηση μένουν", v === "survivor,santa,nutcracker,reindeer,giatros".split(",").sort().join() || v.split(",").sort().join() === "elf,giatros,nutcracker,reindeer,santa,survivor", v);
  // παλιό παιχνίδι που είχε μείνει στη μέση πριν υπάρξουν οι προκλήσεις
  G = await home(new Map()); await play(G); G.ev("delete PLAYERS.cur().run.pole;TK.s=7"); await G.run(0.5); ok("παλιό πέρασμα στη μέση: δεν δίνει προκλήσεις", R().old === true, R());
  // πίστα κρύου: το κρύο δεν είναι χτύπημα
  G.ev("PLAYERS.cur().run.pole={t:0};hurt=0"); for (let i = 0; i < 30; i++) { G.ev("hurt+=0.003"); await G.run(0.1); } ok("αργή απώλεια ζωής (κρύο) δεν μετρά ως χτύπημα", !R().h, R());
  G.ev("finish(false)"); ok("ήττα: χάνεται η ❤", R().h === 1, R());
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
