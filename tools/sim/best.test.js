// Το καλύτερο ποσοστό στον χάρτη: μένει μετά από ήττα, «από την αρχή» και επανεκκίνηση.   node tools/sim/best.test.js
const boot = require("./boot.js");
let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + x + "]"); };
const pin = (G) => G.$("pole").querySelector("small").textContent;
(async () => {
  const S = new Map();
  let G = boot({ patch: [], store: S }); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.5);
  G.ev("if (INT.on) endIntro();TK.s=14"); await G.run(5); G.ev("finish(false)"); await G.run(2.5);
  ok("ήττα στο 40%: το ποσοστό μένει", G.ev("LV.best('pole')") === 40, G.ev("LV.best('pole')"));
  G = boot({ patch: [], store: S }); await G.run(0.5); ok("μετά από επανεκκίνηση, στην πινέζα", pin(G) === "40%", pin(G));
  G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.5); G.ev("if (INT.on) endIntro();TK.s=4"); await G.run(5);
  ok("από την αρχή, χειρότερη προσπάθεια: δείχνει το καλύτερο", pin(G) === "40%" && +S.get("sg_prog") < 20, pin(G) + ", τώρα " + S.get("sg_prog") + "%");
  G = boot({ patch: [], store: S }); await G.run(0.5); G.click("#bMap"); G.click("#pole"); const t = G.$("dCard").textContent;
  ok("καρτέλα: πάνω το καλύτερο, στο Continue ως πού έφτασε τώρα", /40%/.test(t) && /Continue1\d%/.test(t), t.slice(0, 90));
  G.click("#dCont"); await G.run(1); G.ev("TK.s=17"); await G.run(5); ok("καλύτερη προσπάθεια: ανεβαίνει", G.ev("LV.best('pole')") === 49, G.ev("LV.best('pole')"));
  // παλιά αποθήκευση, πριν υπάρξει το «καλύτερο»
  G = boot({ patch: [], store: new Map([["sg_prog", "37"], ["nk_best", "1450"]]) }); await G.run(0.5); G.click("#bMap"); G.click("#pole");
  ok("παλιός παίκτης: κρατά ποσοστό και ρεκόρ", pin(G) === "37%" && /1450/.test(G.$("dCard").textContent), pin(G));
  // Πόλος, άλλη πίστα στη μέση, και ξανά Πόλος «από την αρχή»: η σελίδα φρεσκάρεται και το επόμενο PLAY ανήκει στον Πόλο
  { const st = new Map(); G = boot({ patch: [], store: st }); await G.run(0.5); G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.5); G.ev("if (INT.on) endIntro();state='paused';SG_HOLD_GAME()"); G.ev("LV.cur='iceland';localStorage.setItem('sg_at','iceland')");
    G.click("#bMap"); G.click("#pole"); G.click("#dNew"); ok("Πόλος ξανά από την αρχή: το PLAY δεν γυρίζει στην προηγούμενη πίστα", st.get("sg_at") === "pole", st.get("sg_at")); }
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
