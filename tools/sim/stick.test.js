// Δοκιμές του μοχλού και της κίνησης: node tools/sim/stick.test.js   (THREE_DIR όπως στο play.test.js)
// Ελέγχει με πραγματικά αγγίγματα ότι κάθε κατεύθυνση και κάθε ταχύτητα δουλεύουν, σε όλους τους χώρους.
const boot = require("./boot.js");
let bad = 0;
const ok = (n, c, x) => {
  if (!c) bad++;
  console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]"));
};
const ev = (type, id, x, y) => ({ type, pointerId: id, pointerType: "touch", clientX: x, clientY: y, preventDefault() {} });
(async () => {
  const go = async (js) => {
    const G = boot({});
    await G.run(0.5);
    G.click("#bMap");
    G.click("#pole");
    G.click("#dNew");
    await G.run(0.6);
    G.ev(js);
    // χωρίς εχθρούς και τυχαία συμβάντα: εδώ δοκιμάζεται μόνο η κίνηση
    G.ev("st='out';tm=1e9;santa.visible=false;WATCH.on=false;WATCH.next=1e9;blackT=scareT=1e9;pwT=musT=1e9;dr.t=1e9;");
    await G.run(0.6);
    return G;
  };
  // μετατόπιση σε 1 δευτερόλεπτο με τον μοχλό σπρωγμένο κατά (dx, dy)
  const push = async (G, dx, dy, sec) => {
    const j = G.$("joy");
    j.dispatchEvent(ev("pointerdown", 7, 420, 200));
    j.dispatchEvent(ev("pointermove", 7, 420 + dx, 200 + dy));
    await G.run(0.5);
    const a = G.ev("[PL.x,PL.z]");
    await G.run(sec || 1);
    const b = G.ev("[PL.x,PL.z]"),
      k = G.ev("MOVE.k");
    j.dispatchEvent(ev("pointerup", 7, 420 + dx, 200 + dy));
    await G.run(0.6);
    const c = G.ev("[PL.x,PL.z]");
    await G.run(0.5);
    const d = G.ev("[PL.x,PL.z]");
    return { v: Math.hypot(b[0] - a[0], b[1] - a[1]) / (sec || 1), k, stop: Math.hypot(d[0] - c[0], d[1] - c[1]) };
  };
  {
    const G = await go("endIntro();lvl='down';jy=0;vy=0;PL.set(9,0,-6);camYaw=Math.PI;manualT=1e9;");
    const full = await push(G, 0, -60);
    ok("τέρμα μπροστά: τρέξιμο 4,03 μ/δ στο Level 1", Math.abs(full.v - 4.2 * 0.96) < 0.1, full.v.toFixed(2));
    ok("αφήνεις τον μοχλό: σταματά", full.stop < 0.02, full.stop.toFixed(3));
    G.ev("PL.set(9,0,-6);camYaw=Math.PI");
    const half = await push(G, 0, -24);
    ok("μισό σπρώξιμο: αργό βάδισμα", half.v > 1.2 && half.v < 2.9, half.v.toFixed(2));
    G.ev("PL.set(9,0,-6);camYaw=Math.PI");
    const dead = await push(G, 3, -4);
    ok("ελάχιστο άγγιγμα: μένει ακίνητος", dead.v < 0.01, dead.v.toFixed(3));
    G.ev("PL.set(9,0,-10);camYaw=Math.PI");
    const back = await push(G, 0, 60);
    ok("προς τα πίσω: πιο αργά (3,2)", Math.abs(back.v - 3.2) < 0.15, back.v.toFixed(2));
    G.ev("PL.set(9,0,-6);camYaw=Math.PI");
    const diag = await push(G, -45, -45);
    ok("διαγώνια: όχι πιο γρήγορα από ευθεία", diag.v < 4.35 && diag.v > 3.9, diag.v.toFixed(2));
    const y0 = (G.ev("PL.set(9,0,-6);camYaw=Math.PI;manualT=0"), G.ev("camYaw"));
    await push(G, 0, 60);
    ok("οπισθοχώρηση: η κάμερα δεν γυρίζει γύρω του", Math.abs(G.ev("camYaw") - y0) < 0.6, (G.ev("camYaw") - y0).toFixed(2));
  }
  {
    const G = await go("endIntro();startPrison();PRI.free=true;PRI.vt=PRI.gt=1e9;PL.set(0,0,-200);camYaw=0;manualT=1e9;");
    const f = await push(G, 0, -60);
    ok("φυλακή: 2,8 μ/δ", Math.abs(f.v - 2.8) < 0.15, f.v.toFixed(2));
    G.ev("PL.set(0,0,-200)");
    const h = await push(G, 0, -24);
    ok("φυλακή: αργό βάδισμα", h.v > 0.7 && h.v < 2, h.v.toFixed(2));
  }
  {
    const G = await go("PL.set(0,0,100);INT.p=1;camYaw=Math.PI;manualT=1e9;");
    const f = await push(G, 0, -60);
    ok("αυλή: 4,2 μ/δ", f.v > 3.9 && f.v < 4.4, f.v.toFixed(2));
  }
  {
    // το κλειδί στον λόφο: ο παίκτης ανεβαίνει περπατώντας ως εκεί, και ο εργάτης τον περιμένει κάτω
    const G = await go("PL.set(0,0,111);manualT=1e9;"),
      walkTo = async (x, z, near, max) => {
        for (let i = 0; i < max && G.ev(`Math.hypot(PL.x-(${x}),PL.z-(${z}))`) > near; i++) {
          G.ev(`camYaw=Math.atan2((${x})-PL.x,(${z})-PL.z)`);
          await push(G, 0, -60, 0.4);
        }
      };
    for (const t of [0.25, 0.5, 0.75]) await walkTo(`TRAIL(${t})[0]`, `TRAIL(${t})[1]`, 2, 30);
    await walkTo("KEY_AT[0]", "KEY_AT[1]", 1.6, 30);
    ok("λόφος: φτάνει στο κλειδί με τα πόδια", G.ev("INT.p >= 1 && PL.y > 11"), "ύψος " + G.ev("PL.y").toFixed(1));
    G.ev("$('note').onclick&&$('note').onclick()");
    await G.run(12);
    const e = G.ev("[elfN.position.x, elfN.position.z, INT.p]");
    ok("λόφος: ο εργάτης περιμένει στο μονοπάτι", e[2] === 1.5 && Math.abs(e[0]) < 6 && e[1] > 110, e.map((v) => v.toFixed(1)).join());
    for (const t of [0.75, 0.5, 0.25]) await walkTo(`TRAIL(${t})[0]`, `TRAIL(${t})[1]`, 2, 30);
    await walkTo("elfN.position.x", "elfN.position.z", 3.2, 30);
    await G.run(0.5);
    ok("λόφος: κατεβαίνει και του μιλά", G.ev("INT.p >= 2 && INT.dlgOn"), "βήμα " + G.ev("INT.p"));
  }
  {
    // σκάλα: μόνο καθαρά πάνω-κάτω· λοξό σπρώξιμο δεν τον πάει στο πλάι
    const G = await go("endIntro();lvl='down';jy=0;vy=0;PL.set(LAD.N?LAD.N[0]:0,0,ZN+0.9);camYaw=Math.PI;manualT=1e9;");
    G.ev("tryClimb()");
    await G.run(0.3);
    if (G.ev("climb")) {
      const x0 = G.ev("PL.x"),
        y0 = G.ev("PL.y");
      await push(G, 16, -58, 0.6);
      ok("σκάλα: ανεβαίνει ίσια", G.ev("PL.y") > y0 + 0.8 && Math.abs(G.ev("PL.x") - x0) < 0.05, (G.ev("PL.y") - y0).toFixed(2));
    } else ok("σκάλα: πιάνεται", false);
  }
  console.log(bad ? bad + " FAILED" : "ALL PASS");
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
