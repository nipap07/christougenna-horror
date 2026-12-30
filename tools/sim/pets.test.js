// Τα κατοικίδια πάνω στον ήρωα σε κίνηση (js/33a-gifts.js): ποτέ μέσα στο σώμα, πάντα όρθια και μπροστά, και φαίνονται από την κάμερα.
//   node tools/sim/pets.test.js          μερικές δύσκολες μορφές, λίγα λεπτά   (THREE_DIR όπως στο play.test.js)
//   node tools/sim/pets-motion.js both all -,crown,candles,eye 8 3      η ολόκληρη απόδειξη: 17 μορφές, δύο σώματα, καπέλα
const M = require("./pets-motion.js");
let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + x + "]"); };
const pc = (v) => (v * 100).toFixed(1) + "%", cm = (v) => (v * 100).toFixed(1) + " εκ.";
(async () => {
  for (const [girl, L] of [[0, [["survivor", ""], ["santa", "crown"], ["chasapis2", ""], ["archiereas2", "eye"], ["santa2", ""], ["shade2", ""]]], [1, [["survivor", "candles"], ["nutcracker2", ""], ["giatros2", ""], ["plasma", ""], ["santa2", ""], ["shade2", ""]]]]) {
    const G = await M.load(girl); G.ctx.PETMclock = () => { G.clock.now += 1000 / 60; };
    G.ctx.PETMnow = () => performance.now();
    const T = JSON.parse(G.ev("JSON.stringify(GIFTS.SEAT)"));
    if (!girl) for (const id in T) ok(id + ": δική του θέση σε κάθε μορφή, στα δύο σώματα", M.FORMS.every((f) => [f, f + "_f"].every((k) => T[id][k] && T[id][k].split("|").length === (id === "spider" ? 2 : 6))), Object.keys(T[id]).length);
    for (const [f, hat] of L)
      for (const [id, r] of M.run(G, f, { hat, eye: 10, gap: 4 })) {
        const s = M.sum(r), n = (girl ? "κορίτσι " : "αγόρι ") + f + (hat ? "+" + hat : "") + ", " + id;
        ok(n + ": δεν μπαίνει στο σώμα", s.ins === 0 && (id === "spider" || s.hit < 0.01), "ακουμπά " + pc(s.hit) + " του χρόνου, πιο κοντά " + cm(s.min) + " (" + s.at + ")");
        ok(n + ": φαίνεται από πίσω", s.hid < 0.1, "κρυμμένο " + pc(s.hid));
        if (id === "spider") ok(n + ": το κεφάλι της προς το κεφάλι του ήρωα", s.yaw < 70, s.yaw.toFixed(0) + "°");
        else ok(n + ": όρθιο, και κοιτά μπροστά", s.up < 12 && s.yaw < 30, s.up.toFixed(1) + "°, " + s.yaw.toFixed(1) + "°");
      }
    const ms = G.ev(`(()=>{ROAD.data().on.pal="raven";GIFTS.dress(true);const I=PETM.I,t=NOW();for(let i=0;i<3000;i++)GIFTS.follow(I,1/60,0);return (NOW()-t)/3000})()`.replace(/NOW/g, "PETMnow"));
    ok("κόστος ανά καρέ αμελητέο", ms < 0.1, ms.toFixed(4) + " ms");
    ok("κανένα σφάλμα", !G.stats.errors.length, G.stats.errors[0] || 0);
  }
  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
