// Αναβάθμιση των παικτών, επίπεδα 1 ως 7 (js/33b1-grow.js).   node tools/sim/grow.test.js
const boot = require("./boot.js");
let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + JSON.stringify(x) + "]"); };
const J = (G) => ((G.J = (x) => JSON.parse(G.ev("JSON.stringify(" + x + ")"))), G);
const quiet = "tm=1e9;pwT=musT=scareT=blackT=1e9;WATCH.on=false;WATCH.next=1e9;st='out';santa.visible=false;";
const eq = (a, b, e = 1e-6) => Math.abs(a - b) < e;
(async () => {
  const S = new Map();
  const G = J(boot({ patch: [], store: S }));
  await G.run(0.5);
  let v = G.J("Object.keys(SG_FORM.all).map(GROW.of)");
  ok("όλοι ξεκινούν από το 1, πιο αδύναμοι", v.length > 8 && v.every((n) => n === 1) && eq(G.ev("GROW.pace('giatros')"), 0.96) && eq(G.ev("GROW.ease()"), 0.96) && (G.ev("PLAYERS.cur().gl={giatros:5}"), eq(G.ev("GROW.pace('giatros')"), 1)) && G.ev("JSON.stringify(GROW.lift('giatros',POW.eff('giatros')))===JSON.stringify(POW.eff('giatros'))"), v);
  G.ev("PLAYERS.cur().gl={}");
  ok("χωρίς πόντους δεν ανεβαίνει", G.ev("GROW.up('survivor')") === false && G.ev("GROW.of('survivor')") === 1, "");
  // οι πόντοι πάνε μόνο σε όποιον φορά, και ο δρόμος παίρνει όσα έπαιρνε
  G.ev("ROAD.data().gf.got.push('form.giatros','look.giatros2');ROAD.data().gf.at.push(1,2);PLAYERS.save()");
  G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.5); G.ev("if(INT.on)endIntro();PLAYERS.cur().mercy=1;SHOCK.go=()=>-1"); await G.run(0.3);
  const chase = async (d) => { G.ev(`TK.s=14;lvl='down';PL.set(6,0,-8);{const f=HALL.mk(0,6+${d},-8);f.gd=false;AW.push(f)}awT=60`); for (let i = 0; i < 6; i++) { G.ev(quiet + `hurt=0;PL.set(6,0,-8);AW.forEach((f)=>f.g.position.set(6+${d},0,-8))`); await G.run(0.1); } G.ev("AW.forEach(HALL.free);AW.length=0"); await G.run(0.4); };
  const p0 = G.ev("ROAD.pts()"), x0 = G.ev("GROW.xp('survivor')"); await chase(4); const won = G.ev("ROAD.pts()") - p0;
  ok("οι πόντοι μετρούν και για τον ήρωα που φορά, μόνο γι' αυτόν", won > 0 && G.ev("GROW.xp('survivor')") - x0 === won && G.ev("GROW.xp('giatros')") === 0, [won, G.J("PLAYERS.cur().gx")]);
  G.ev("SG_FORM.set('giatros2');GROW.add(1000)"); ok("Legendary και Mythic έχουν το ίδιο επίπεδο", G.ev("GROW.xp('giatros')") === 1000 && G.ev("GROW.ready('giatros')&&GROW.ready('giatros2')"), G.J("PLAYERS.cur().gx"));
  const pts = G.ev("ROAD.pts()"); ok("μία αναβάθμιση τη φορά, χωρίς να ξοδευτούν αστέρια", G.ev("GROW.up('giatros2')") && G.ev("GROW.of('giatros')") === 2 && !G.ev("GROW.up('giatros')") && G.ev("ROAD.pts()") === pts && G.ev("GROW.xp('giatros')") === 1000, G.J("PLAYERS.cur().gl"));
  // αξίες: κάθε επίπεδο λίγο καλύτερο, η Mythic πάντα πάνω από τη Legendary της
  const rows = []; let fast = 0;
  for (const k of G.J("Object.keys(POWERS).filter((k)=>!/2$/.test(k))")) {
    let was = null;
    for (let n = 1; n <= 7; n++) {
      G.ev(`PLAYERS.cur().gl={${k}:${n}}`);
      const [a, b, p] = G.J(`[GROW.lift('${k}',POW.eff('${k}')),GROW.lift('${k}2',POW.eff('${k}2')),GROW.pace('${k}')]`);
      if (!eq(p, 1 + 0.01 * (n - 5))) rows.push(k + n + " ταχύτητα " + p);
      for (const q of ["cd", "miss"]) if (a[q] && (b[q] > a[q] || (was && was[q] <= a[q]))) rows.push(k + n + q);
      for (const q of ["t", "gone", "life", "far", "v", "last"]) if (a[q] && b[q] < a[q]) rows.push(k + n + q);
      if (was && !["t", "gone", "life", "far"].some((q) => a[q] > was[q])) rows.push(k + n + " δεν μεγάλωσε");
      if (a.n && a.n !== 24) rows.push("λάδι " + a.n);
      fast = Math.max(fast, 4.2 * (a.k || 1) * p);
      was = a;
    }
  }
  ok("σε κάθε επίπεδο γεμίζει πιο γρήγορα και δρα πιο πολύ, και η Mythic μένει πάνω", !rows.length, rows.slice(0, 6));
  // στ' αλήθεια μέσα στο παιχνίδι
  const run = async (form, n) => { G.ev(`POW.clear();POW.cd=0;PLAYERS.cur().gl={${form}:${n}};SG_FORM.set('${form}');state='play';lvl='down';climb=false;jy=vy=0;crouchAmt=0;PL.set(9,0,-5);camYaw=Math.PI;KEYS.has.fill(0);hurt=0`); G.ev(quiet); await G.run(0.1); G.ev("KEYS.has[KeyW=87]=0;jx=0;jz=0"); return [G.ev("POW.pace()"), G.ev("POW.life"), G.$("hpn").textContent]; };
  const a = await run("survivor", 1), b = await run("survivor", 7), c = await run("chasapis", 7);
  ok("Survivor: 96% στο 1, 102% στο 7, ζωή 100", eq(a[0], 0.96) && eq(b[0], 1.02) && b[1] === 100, [a, b]); ok("Butcher 7: ζωή 212", eq(c[0], 0.9 * 1.02) && c[1] === 212 && c[2] === "212", c);
  G.ev("PLAYERS.cur().gl={chasapis:5}"); await G.run(0.1); ok("  η αλλαγή επιπέδου φαίνεται αμέσως", G.ev("POW.life") === 200, G.ev("POW.life"));
  // η σελίδα του
  G.ev("PLAYERS.cur().gl={};PLAYERS.cur().gx={giatros:1200,survivor:40};PLAYERS.save();SG_FORM.set('survivor');HEROES.go('giatros')");
  v = G.ev("GROW.html('giatros')"); ok("πινακάκι: δύο αριθμοί για το καθένα και κουμπί αναμμένο", /class="gw go"/.test(v) && (v.match(/<li>/g) || []).length === 3 && /Upgrade/.test(v) && !/disabled/.test(v), "");
  v = G.ev("GROW.html('survivor')"); ok("  χωρίς ιδιότητα: μόνο η ταχύτητα, και το κουμπί σβηστό", (v.match(/<li>/g) || []).length === 1 && /disabled/.test(v) && /96%/.test(v) && /97%/.test(v) && /40 \/ 1,000/.test(v), "");
  G.ev("PLAYERS.cur().gl={giatros:7}"); v = G.ev("GROW.html('giatros')"); ok("  στο 7: Max, χωρίς μπάρα", />Max</.test(v) && !/gwB/.test(v) && G.ev("GROW.up('giatros')") === false, "");
  // αποθήκευση
  G.ev("PLAYERS.cur().gl={giatros:3};PLAYERS.save()"); const H = J(boot({ patch: [], store: new Map(S) })); await H.run(0.5); ok("μένει μετά το κλείσιμο", H.ev("GROW.of('giatros2')") === 3 && H.ev("GROW.xp('giatros')") === 1200, H.J("[PLAYERS.cur().gl,PLAYERS.cur().gx]"));
  // κλειδί δοκιμών
  H.ev("LV.test=true;GROW.add&&0"); const keep = H.ev("JSON.stringify(PLAYERS.cur().gl)"); for (let i = 0; i < 9; i++) H.ev("GROW.up('santa')"); ok("με το κλειδί δοκιμών ως το 7, χωρίς να γραφτεί τίποτα", H.ev("GROW.of('santa')") === 7 && H.ev("JSON.stringify(PLAYERS.cur().gl)") === keep, keep); H.ev("LV.test=false"); ok("  και όταν κλείσει γυρίζει στο δικό του", H.ev("GROW.of('santa')") === 1, "");
  console.log(bad ? bad + " λάθη" : "όλα καλά"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log("FAIL", e.stack); process.exit(1); });
