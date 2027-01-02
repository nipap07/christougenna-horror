// Ο δρόμος των ανταμοιβών: πόντοι που μαζεύονται για πάντα, και τι κερδίζεις με αυτούς. Η οθόνη του είναι στο
// js/33b-road-view.js.
//
// ΠΟΝΤΟΙ. Δεν είναι το σκορ ★ ενός παιχνιδιού: είναι το σύνολο του παίκτη και δεν μηδενίζεται ποτέ. Κάθε πράγμα που
// κάνει ο παίκτης έχει ένα κλειδί (π.χ. «g1.3»: το τρίτο ενθύμιο της πρώτης συλλογής) και δίνει πόντους:
//   πρώτη φορά στη ζωή του          όλη την αξία, αμέσως
//   ξανά, σε καινούργιο πέρασμα      το 20% αμέσως και το 30% μόνο αν τελειώσει την πίστα
//   ξανά, στο ίδιο πέρασμα           τίποτα (Home, συνέχεια, κλείσιμο της σελίδας)
// Έτσι ένα δεύτερο παιχνίδι πληρώνει το μισό, αλλά το να ξαναρχίζεις για να πάρεις το ίδιο πρώτο πράγμα πληρώνει
// λιγότερο από το να συνεχίσεις. Κανένα σύνολο πίστας δεν είναι γραμμένο εδώ: στόχοι, σημεία και αστέρια μετριούνται
// ζωντανά, και ό,τι άλλο ανεβάζει το ★ πιάνεται από τη διαφορά του.
//
// ΔΩΡΑ. Μόνο εμφάνιση: κανένα δεν κάνει το παιχνίδι ευκολότερο. Φαίνονται όλα από πριν. Στο τέλος κάθε
// τόπου, και μετά το τέλος του S κάθε 1.500 πόντους, έρχεται ένα δώρο-έκπληξη (js/33a-gifts.js), και μόνο από εκεί βγαίνουν οι μορφές των τεράτων.
// Οι σιλουέτες τους δίπλα στον δρόμο είναι σκέτο τοπίο. Η πρώτη φορά που ξεφεύγεις από το καθένα δίνει 150 πόντους (p.esc).
//
// Αποθήκευση, στον ενεργό παίκτη: p.road = { v, pts, first: {πίστα: [κλειδιά]}, run: {πίστα: {k, u, b, x}}, old, on, seen }
const ROAD = (() => {
  // ---- Τα βήματα: [πόντοι, είδος, όνομα, μεγάλο;] ----
  const S = [
      [100, "torch", "amber"], [250, "trail", "frost"], [450, "knife", "ice"], [700, "frame", "thorn"],
      [1000, "cloth", "plaid", 1],
      [1350, "torch", "ice"], [1750, "podium", "blue"], [2200, "trail", "paw"], [2700, "knife", "blood"],
      [3200, "mood", "storm", 1],
      [3700, "frame", "gold"], [4200, "torch", "green"], [4700, "cloth", "nordic"], [5250, "trail", "raven"],
      [5800, "mood", "moon", 1],
      [6300, "podium", "violet"], [6800, "torch", "violet"], [7300, "cloth", "patch"], [7850, "knife", "obsidian"], [8400, "frame", "chain"],
      [9000, "cloth", "rune", 1],
      // Λαπωνία
      [9500, "trail", "flake"], [10000, "podium", "green"], [10500, "torch", "rose"], [11050, "cloth", "camo"], [11600, "knife", "gold"],
      [12200, "mood", "lights", 1],
      [12800, "frame", "aurora"], [13500, "cloth", "aurora", 1],
      // Ισλανδία
      [14000, "torch", "moon"], [14500, "trail", "ember"], [15050, "podium", "lava"], [15600, "cloth", "scale"], [16150, "knife", "lava"], [16700, "frame", "lava"],
      [17300, "mood", "volcano", 1], [18000, "cloth", "magma", 1],
    ].map((a, i) => ({ i, at: a[0], slot: a[1], id: a[2], big: !!a[3], key: a[1] + "." + a[2] })).map((s) => ((s.r = RARITY.of(s)), s)),
    // ποια πίστα δείχνει το κάθε κομμάτι του δρόμου· η επόμενη που δεν έχει χτιστεί φαίνεται στην ομίχλη
    LAND = [["pole", 0], ["lapland", 9000], ["iceland", 13500]],
    AGAIN = 0.2, // ξανά, αμέσως
    BANK = 0.3, // ξανά, στο τέλος της πίστας
    MANY = 6; // περισσότερα κλειδιά μαζί δεν γίνονται παίζοντας: είναι φόρτωμα ή πέρασμα κεφαλαίου για δοκιμή
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // ---- Τι έχει κάνει ο παίκτης ως αυτή τη στιγμή: [κλειδί, πόντοι του δρόμου, πόντοι ★] ----
  const TASK = (n) => (n === 4 || n === 11 ? 500 : n === 18 || n === 20 ? 0 : 100); // 4 και 11: τέλος μιας νύχτας
  const pole = (s, f, cut) => {
    const a = [];
    for (let n = 1; n <= Math.min(21, s); n++) if (TASK(n)) a.push(["t" + n, TASK(n), 0]);
    [[3, 1, 4], [10, 2, 4], [11, 3, 3]].forEach(([end, d, w]) => {
      if (s <= end) return;
      for (let i = 1; i <= 5; i++) a.push(["g" + d + "." + i, 100, 100]);
      for (let i = 1; i <= w; i++) a.push(["w" + d + "." + i, 200, 200]);
    });
    if (s > 16) for (let i = 1; i <= 5; i++) a.push(["l" + i, 50, 0]);
    f.forEach((v, i) => v && a.push(["f" + i, 150, 0]));
    for (let i = 1; i <= cut; i++) a.push(["c" + i, 200, 0]);
    return a;
  };
  const jail = () => [PRI.hold, PRI.bb >= 2 || PRI.free, PRI.key, PRI.fac || PRI.lever, PRI.lever, PRI.mbGot, PRI.mbOn, PRI.nfree > 0, PRI.nfree > 1, PRI.nfree > 2, PRI.nfree > 3, PRI.done];
  const live = (id, over) => {
    if (id !== "pole") {
      const a = [],
        n = LVL.objs.reduce((k, q) => k + q.pts.filter((p) => p.got).length, 0),
        st_ = LVL.stars.filter((q) => q.got).length;
      for (let i = 1; i <= n; i++) a.push(["p" + i, 25, 25]);
      for (let i = 1; i <= LVL.i; i++) a.push(["o" + i, 50, 50]);
      for (let i = 1; i <= st_; i++) a.push(["s" + i, 150, 150]);
      return a;
    }
    const s = TK.s,
      a = pole(s, s === 21 ? jail() : [], s === 22 ? CAB.cut : 0);
    if (INT.done) a.push(["in", 50, 0]);
    NT.got.forEach((v, i) => v && a.push(["n" + i, 50, 50]));
    if (s === 16) for (let i = 1; i <= LT.got; i++) a.push(["l" + i, 50, 0]);
    if (!over && s <= 11) {
      // ενθύμια και εργάτες της συλλογής που τρέχει τώρα
      const d = s <= 3 ? 1 : s <= 10 ? 2 : 3;
      for (let i = 1; i <= got; i++) a.push(["g" + d + "." + i, 100, 100]);
      for (let i = 1; i <= kills; i++) a.push(["w" + d + "." + i, 200, 200]);
    }
    return a;
  };

  // ---- Αποθήκευση ----
  const P = () => PLAYERS.cur();
  let demo = null; // με το κλειδί δοκιμών τίποτα δεν γράφεται στον παίκτη
  const R = () => {
    if (LV.test) return demo || (demo = Object.assign(JSON.parse(JSON.stringify(P().road || blank())), { demo: true }));
    demo = null;
    const p = P();
    if (!p.road) (p.road = convert(p)), PLAYERS.save();
    return p.road;
  };
  const blank = () => ({ v: 1, pts: 0, first: {}, run: {}, old: {}, on: {}, seen: 0 }),
    put = () => LV.test || PLAYERS.save();

  // Από ποια τέρατα έχει ξεφύγει. Ως τις 28/12 η απόδραση χάριζε και τη μορφή, και γραφόταν μόνο εκεί (p.won).
  const fled = (p) => REW.MONS.filter((k) => (p.esc || []).includes(k) || (p.won || []).includes(k));

  // Παλιός παίκτης, πριν υπάρξει ο δρόμος: παίρνει μία φορά ό,τι αποδεικνύει η αποθήκευσή του, με τις ίδιες αξίες.
  function convert(p) {
    const r = blank(),
      lv = p.lv || {},
      add = (id, a) => {
        const F = (r.first[id] = r.first[id] || []);
        a.forEach((q) => F.includes(q[0]) || (F.push(q[0]), (r.pts += q[1])));
      };
    LV.list.forEach((l) => {
      const q = lv[l.id] || {},
        pc = q.done ? 100 : Math.max(q.pc || 0, l.id === "pole" ? [0, 60, 80][p.chap] || 0 : 0);
      if (l.id === "pole") {
        const f = (pc - 60) / 20,
          s = pc >= 80 ? 22 : pc >= 60 ? 21 : Math.floor((pc * 21) / 60 + 0.01);
        if (pc) add("pole", pole(s, [0.08, 0.16, 0.24, 0.32, 0.42, 0.6, 0.7, 0.77, 0.85, 0.92, 1, 1].map((v) => f >= v - 0.001), pc >= 100 ? 3 : Math.floor(Math.max(0, pc - 80) / 6.3)).concat([["in", 50]]));
        try {
          // ποια σημειώματα έχει διαβάσει, αν είναι γραμμένα· αλλιώς όσα απαιτεί η ιστορία ως εκεί
          const n = JSON.parse(localStorage.getItem("sg_ck") || "{}").n || [];
          add("pole", [0, 1, 2, 3, 4, 5, 6].filter((i) => n[i] || (i === 0 && s >= 3) || (i === 1 && s >= 7) || ((i === 2 || i === 6) && s >= 10)).map((i) => ["n" + i, 50]));
        } catch (e) {}
      } else if (pc) {
        // πόσα σημεία έχει η πίστα θα φανεί μόλις φορτώσει (settle)· ως τότε μετρά το ποσοστό
        r.old[l.id] = pc;
        r.pts += Math.round(pc * 9);
      }
      add(l.id, Array.from({ length: q.stars || 0 }, (_, i) => ["s" + (i + 1), 150]));
      add(l.id, [1, 2, 4].filter((b) => (q.md || 0) & b).map((b) => ["m" + b, 250]));
      if (q.done) add(l.id, [["win", l.id === "pole" ? 500 : 700]]);
    });
    add("all", fled(p).map((k) => ["e." + k, 150]));
    // ποτέ λιγότερα από τα ρεκόρ του
    r.pts = Math.max(r.pts, Object.keys(lv).reduce((k, id) => k + (lv[id].best || 0), 0), p.best || 0);
    r.from = r.seen = r.pts;
    return r;
  }
  // Η πρώτη φορά που παίζεται μια πίστα μετά τη μετατροπή: ό,τι πληρώθηκε με το ποσοστό σημειώνεται ως γνωστό.
  function settle(r, id) {
    if (!r.old[id]) return;
    const F = (r.first[id] = r.first[id] || []),
      N = LVL.objs.reduce((k, q) => k + q.pts.length, 1),
      n = Math.round((r.old[id] / 100) * N);
    let k = 0;
    LVL.objs.forEach((q, i) => {
      q.pts.forEach(() => ++k <= n && F.push("p" + k));
      if (k <= n) F.push("o" + (i + 1));
    });
    delete r.old[id];
    r.first[id] = [...new Set(F)];
  }

  // ---- Πληρωμή ----
  const rank = (n) => S.filter((s) => s.at <= n).length,
    queue = [];
  function gain(r, n) {
    n = Math.round(n);
    if (!(n > 0)) return;
    const a = rank(r.pts);
    r.pts += n;
    GROW.add(n); // και για τον ήρωα που τους κέρδισε (js/33b1-grow.js)
    const b0 = GIFTS.earned(r.pts - n),
      q0 = queue.length;
    if (!queue.length && GIFTS.earned(r.pts) > b0) quiet = performance.now();
    for (let i = b0; i < GIFTS.earned(r.pts); i++) queue.push(GIFTS.BOX[i]);
    for (let i = a; i < rank(r.pts); i++) {
      if (!queue.length) quiet = performance.now();
      queue.push(S[i]);
      // το πρώτο δώρο κάθε είδους φοριέται μόνο του, ώστε να φαίνεται αμέσως ότι κάτι άλλαξε
      if (!own(r.on, S[i].slot)) (r.on[S[i].slot] = S[i].id), dress();
    }
    if (queue.length > q0 + 1) queue.push(...queue.splice(q0).sort((s, t) => s.at - t.at)); // με τη σειρά του δρόμου
  }
  const pay = (r, id, u, key, val, whole) => {
    const F = (r.first[id] = r.first[id] || []);
    if (!F.includes(key)) return F.push(key), gain(r, val);
    if (whole) return gain(r, val * (AGAIN + BANK));
    gain(r, val * AGAIN);
    if (u && !u.u.includes(key)) u.u.push(key), (u.b += val * BANK);
  };
  const runOf = (r, id) => (r.run[id] = r.run[id] || { k: [], u: [], b: 0, x: {} });

  // ---- Παρακολούθηση: πέντε φορές το δευτερόλεπτο, ποτέ ανά καρέ ----
  let base = null, // πόντοι όταν άρχισε αυτή η προσπάθεια
    was = null, // τι ίσχυε στο προηγούμενο κοίταγμα
    dirty = {}; // παίχτηκε με το κλειδί δοκιμών: ό,τι βρεθεί έτοιμο δεν πληρώνεται
  const place = () => (LVL.on ? LVL.id : LV.cur);
  function look(over) {
    const id = place();
    if (id !== "pole" && !LVL.on) return void (was = null);
    if (LV.test) return void ((dirty[id] = true), (was = null));
    const r = R(),
      u = runOf(r, id),
      p0 = r.pts;
    if (base === null) base = r.pts;
    if (id !== "pole") settle(r, id);
    const L = live(id, over);
    if (u.lost) {
      // μετά από ήττα το κεφάλαιο ξαναρχίζει: ό,τι χάθηκε μπορεί να ξαναμαζευτεί, με την αξία της επανάληψης
      const now = L.map((q) => q[0]);
      u.k = u.k.filter((k) => now.includes(k));
      u.x = {};
      delete u.lost;
      put();
    }
    const nw = L.filter((q) => !u.k.includes(q[0]));
    let known = 0,
      wrote = false;
    if (nw.length > MANY || dirty[id]) {
      nw.forEach((q) => u.k.push(q[0]));
      delete dirty[id];
      was = null;
      wrote = nw.length > 0;
    } else
      nw.forEach((q) => {
        u.k.push(q[0]);
        known += q[2];
        pay(r, id, u, q[0], q[1]);
        wrote = true;
      });
    // Ό,τι άλλο ανέβασε το ★: ρεύμα και μουσικό κουτί στον Πόλο, καινούργιες πηγές στις πίστες.
    const w = { id, score, t: tStart, pw: PW.off, mb: mbSt },
      at = id === "pole" ? 0 : LVL.i;
    if (was && !LVL.won && was.id === id && was.t === tStart && (id !== "pole" || (was.pw && !PW.off) || (was.mb && !mbSt))) {
      const unit = id === "pole" ? 50 : 25,
        more = Math.min(500, score - was.score - known);
      for (let k = 1; k <= Math.floor(more / unit); k++) {
        const n = u.x[at] || 0;
        if (n >= (id === "pole" ? 8 : 20)) break;
        u.x[at] = n + 1;
        pay(r, id, u, "x" + at + "." + (n + 1), unit);
        wrote = true;
      }
    }
    was = w;
    // τέρατα που ξέφυγε: μία φορά το καθένα
    fled(P()).forEach((k) => !(r.first.all || []).includes("e." + k) && (pay(r, "all", null, "e." + k, 150), (wrote = true)));
    if (wrote || r.pts !== p0) put();
  }
  const tick = () => {
    if (state === "play" && !document.hidden) {
      look();
      step();
      toast();
    }
  };
  setInterval(tick, 200);
  const fresh0 = REW.fresh;
  REW.fresh = (id) => {
    if (!LV.test) delete R().run[id];
    was = null;
    return fresh0(id);
  };

  addEventListener("DOMContentLoaded", () => {
    const f0 = finish;
    finish = function (win) {
      if (state === "over") return f0.apply(this, arguments);
      const id = place(),
        real = !LV.test && (id === "pole" || LVL.on);
      if (state === "play") look(); // ό,τι έγινε στο τελευταίο πέμπτο του δευτερολέπτου
      const full = win && (id === "pole" ? !!P8.end : true),
        m = full && REW.PAR[id] ? REW.mask(id, REW.run(id)) : 0,
        out = f0.apply(this, arguments);
      if (real) {
        const r = R(),
          u = runOf(r, id);
        if (full) {
          pay(r, id, null, "win", id === "pole" ? 500 : 700, true);
          [1, 2, 4].forEach((b) => m & b && pay(r, id, null, "m" + b, 250, true));
          gain(r, u.b);
          delete r.run[id];
        } else if (win) look(true); // τέλος νύχτας
        else u.lost = 1;
        put();
      }
      was = null;
      queue.length = 0; // τα δείχνει η οθόνη τέλους
      if (real) ROADV.end(base === null ? R().pts : base, R().pts);
      base = null;
      return out;
    };
    const h0 = window.__showHome;
    window.__showHome = function () {
      h0.apply(this, arguments);
      ROADV.home();
    };
    const t0 = LV.setTest;
    LV.setTest = (on) => {
      t0(on);
      if (!REW.has(window.SG_FORM.now())) window.SG_FORM.set("survivor");
      dress();
      ROADV.home();
    };
    dress();
    ROADV.home();
  });

  // ---- Διακριτικό μήνυμα μέσα στο παιχνίδι: μόνο σε ήσυχη στιγμή ----
  const calm = () =>
    !AW.length && !SUM.q.length && st !== "chase" && !(st !== "out" && seen > 0) && !SHOCK.on && !TLK.on && !INT.dlgOn && !WATCH.on && !PRI.al && !PRI.vph && !PRI.kp && hurt < 0.75 &&
    $("scare").style.display !== "block" && !(LVL.on && LVL.foes.some((f) => f.g.visible && (f.chase > 0 || Math.hypot(f.g.position.x - PL.x, f.g.position.z - PL.z) < 9)));
  let quiet = 0,
    busy = 0;
  function toast() {
    if (!queue.length) return;
    const n = performance.now();
    if (!calm()) return void (quiet = n);
    if (n - quiet < 4000 || n < busy) return; // τέσσερα ήσυχα δευτερόλεπτα στη σειρά: ένα χαρούμενο σήμα χαλάει τον φόβο
    busy = n + 5200;
    ROADV.toast(queue.shift());
  }

  // ---- Τα δώρα πάνω στο παιχνίδι ----
  const has = (s) => LV.test || (s.at ? R().pts >= s.at : GIFTS.has(s.key)),
    on = (slot) => {
      const is = (q) => q.slot === slot && q.id === R().on[slot],
        s = S.find(is) || (typeof GIFTS === "undefined" ? null : GIFTS.POOL.find(is)); // ένα σώμα μπορεί να φορτώσει πριν από το επόμενο script
      return s && has(s) ? s.id : "";
    };
  // Χρώματα του φακού με την ίδια φωτεινότητα με το αρχικό: κανένα δεν δείχνει περισσότερα
  const TORCH = { amber: [1.42, 0.79, 0.28], ice: [0.62, 0.93, 1.3], green: [0.62, 1.03, 0.45], violet: [1.12, 0.77, 1.5], rose: [1.62, 0.72, 0.6], moon: [0.86, 0.9, 1.02] },
    torch0 = torch.color.clone(),
    lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const PODIUM = { blue: [0x1e7bff, 0x86b4ff], violet: [0x9a35ff, 0xc79bff], green: [0x17e07a, 0x8dffc0], lava: [0xff7a08, 0xffc070] };

  // Μοτίβα στο ρούχο: ένα κομμάτι σκίασης πάνω στο ίδιο ύφασμα. Το χρώμα που διάλεξε ο παίκτης μένει από κάτω.
  // p: σημείο του ρούχου σε μέτρα, με το σώμα στη στάση του μοντέλου. c: χρώμα, e: φως που βγάζει το ίδιο το ρούχο.
  const GL = {
    plaid: "vec2 q=p.xy*vec2(11.,10.);vec2 s=step(.5,fract(q));c*=.38+.62*(s.x+s.y);vec2 t=abs(fract(q+.25)-.5);c=mix(c,vec3(.75,.6,.28),(1.-smoothstep(.03,.05,min(t.x,t.y)))*.75);",
    nordic:
      "float y=p.y*13.,r=floor(y),v=fract(y)-.5,u=abs(fract(p.x*13.+z*3.)-.5);float a=1.-smoothstep(.05,.1,abs(v-(u-.25)*1.3)),b=1.-smoothstep(.1,.15,length(vec2(u-.25,v)*vec2(1.,1.)));float k=mod(r,3.);float m=k<.5?a:k<1.5?b:(1.-smoothstep(.07,.12,abs(v)))*step(.25,fract(p.x*26.));c=mix(c*.62,vec3(.8,.79,.74),m);",
    patch:
      "vec2 q=vec2(p.x*7.+z,p.y*7.5),i=floor(q),f=fract(q);float h=rdH(i);c*=.42+1.1*h;c=mix(c,c.gbr,step(.66,rdH(i+7.))*.55);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float s=step(.5,fract((min(f.x,1.-f.x)<min(f.y,1.-f.y)?f.y:f.x)*7.));c=mix(c,vec3(.72,.66,.52),(1.-smoothstep(.05,.075,abs(d-.09)))*s*.9);c*=.35+.65*smoothstep(0.,.03,d);",
    rune:
      "vec2 q=vec2(p.x*12.+z*4.,p.y*9.),i=floor(q),f=fract(q)-.5;float h=rdH(i),g=rdH(i+3.);float d=abs(f.x);d=min(d,abs(f.y-(h-.5)*.5-f.x*(g>.5?.9:-.9)));d=min(d,h>.5?abs(length(f-vec2(0.,.12))-.16):abs(f.y+.2+abs(f.x)*.8));float in_=step(max(abs(f.x)*1.35,abs(f.y)),.36)*step(.24,rdH(i+11.));c*=.3;float l=(1.-smoothstep(.02,.055,d))*in_;e+=vec3(.05,.75,.85)*l*1.1+vec3(.01,.1,.13)*(1.-smoothstep(.0,.2,d))*in_;",
    camo: "float n=rdN(p*9.+3.)*.65+rdN(p*21.)*.35;c=n<.4?vec3(.5,.53,.56):n<.52?vec3(.2,.23,.27):n<.66?vec3(.72,.75,.78):vec3(.07,.09,.12);",
    aurora: "float w=sin(p.x*9.+sin(p.y*7.)*1.6+z*5.)*.5+.5,v=smoothstep(.75,1.45,p.y);vec3 g=mix(vec3(.02,.75,.42),vec3(.42,.12,.85),v);c=c*.22+g*.12;e+=g*pow(w,3.)*.62;",
    scale: "vec2 q=vec2(p.x*16.+z*8.,p.y*17.);q.x+=mod(floor(q.y),2.)*.5;vec2 f=vec2(fract(q.x)-.5,fract(q.y));float d=length(vec2(f.x,f.y-1.)*vec2(1.,.62));float h=rdH(floor(q));c=c*(.28+.5*h)*(.35+1.15*f.y);c+=vec3(.16,.2,.24)*(1.-smoothstep(.03,.09,abs(d-.56)))*.55;",
    magma:
      "float n=abs(rdN(p*8.+1.7)-.5)+abs(rdN(p*17.+5.)-.5)*.45;float l=1.-smoothstep(.03,.17,n);c=vec3(.035,.026,.024)*(.6+rdN(p*40.));e+=mix(vec3(.85,.1,.01),vec3(1.5,.75,.16),l*l)*l*1.05;",
  };
  const HEAD =
    "varying vec3 vRd;float rdH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}" +
    "float rdN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.z*17.,b=a+17.;vec2 j=i.xy;return mix(mix(mix(rdH(j+a),rdH(j+vec2(1.,0.)+a),f.x),mix(rdH(j+vec2(0.,1.)+a),rdH(j+1.+a),f.x),f.y),mix(mix(rdH(j+b),rdH(j+vec2(1.,0.)+b),f.x),mix(rdH(j+vec2(0.,1.)+b),rdH(j+1.+b),f.x),f.y),f.z);}\n";
  const weave = (m, k) => {
    const u = m.userData;
    if ((u.rd || "") === k) return;
    if (!own(u, "rd0")) u.rd0 = m.onBeforeCompile;
    u.rd = k;
    m.onBeforeCompile = !k
      ? u.rd0
      : (s, r) => {
          u.rd0.call(m, s, r);
          s.vertexShader = "varying vec3 vRd;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvRd=position;");
          s.fragmentShader =
            HEAD +
            s.fragmentShader
              .replace("#include <color_fragment>", "#include <color_fragment>\nvec3 rdE=vec3(0.);{vec3 p=vRd,c=diffuseColor.rgb,e=vec3(0.);float z=p.z;" + GL[k] + "diffuseColor.rgb=c;rdE=e;}")
              .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=rdE;");
        };
    m.customProgramCacheKey = () => "road-" + k + (u.tone || "");
    m.needsUpdate = true;
  };
  const wearCloth = () => {
    const k = on("cloth");
    HUMAN.list.forEach((I) => I.cloth && ["coat", "hung"].forEach((q) => I.cloth[q] && weave(I.cloth[q].material, k)));
  };
  ["setForm", "setLook"].forEach((n) => {
    const f = HUMAN[n];
    if (!f) return;
    HUMAN[n] = function () {
      const r = f.apply(this, arguments);
      wearCloth(); // κάθε αλλαγή μορφής ράβει καινούργια ρούχα
      return r;
    };
  });
  {
    // τα δύο σώματα (αρχική και παιχνίδι) κατεβαίνουν με τη σειρά τους
    if (HUMAN.onSwap) HUMAN.onSwap(() => (wearCloth(), wearKnife()));
    let n = 0;
    const t = setInterval(() => {
      if (HUMAN.list.length > n) (n = HUMAN.list.length), wearCloth(), wearKnife();
      if (n > 1 || performance.now() > 180000) clearInterval(t);
    }, 150);
  }

  // Μαχαίρια: δικό τους σχήμα (κυρτή λάμα, φύλακας, λαβή), ίδιο μέγεθος με το απλό
  const KNIFE = {
      ice: { c: 0x9fd8ff, e: 0x1a5f8a, m: 0.2, r: 0.12, h: 0x26405a },
      blood: { c: 0xb3202a, e: 0x2a0205, m: 0.7, r: 0.25, h: 0x2a1410 },
      obsidian: { c: 0x17131f, e: 0x09040f, m: 0.5, r: 0.08, h: 0x5a4a6a },
      gold: { c: 0xe0ac42, e: 0x1c1000, m: 0.95, r: 0.22, h: 0x3a1a12 },
      lava: { c: 0x2a120c, e: 0xff4a08, m: 0.3, r: 0.5, h: 0x120c0a },
      // δώρα-έκπληξη, με δικό τους σχήμα (js/33a-gifts.js)· τα υπόλοιπα τα προσθέτει το js/33a1-weapons.js
      bone: { own: true },
      key: { own: true },
    },
    knife0 = { g: knife.geometry, m: knife.material };
  const blade = () => {
    if (blade.g) return blade.g;
    const sh = new THREE.Shape();
    sh.moveTo(-0.017, 0);
    sh.lineTo(0.016, 0);
    sh.quadraticCurveTo(0.03, 0.1, 0.004, 0.21);
    sh.quadraticCurveTo(-0.012, 0.12, -0.017, 0);
    const parts = [
        [new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -0.002).rotateX(Math.PI / 2), 1],
        [new THREE.BoxGeometry(0.075, 0.022, 0.014).translate(0, 0, -0.005), 0.55],
        [new THREE.CylinderGeometry(0.011, 0.013, 0.1, 8).rotateX(Math.PI / 2).translate(0, 0, -0.06), 0],
        [new THREE.SphereGeometry(0.017, 8, 6).translate(0, 0, -0.115), 0.55],
      ].map(([g, k]) => [g.index ? g.toNonIndexed() : g, k]),
      out = new THREE.BufferGeometry();
    ["position", "normal"].forEach((a) => {
      const L = parts.map((q) => q[0].attributes[a].array),
        A = new Float32Array(L.reduce((n, q) => n + q.length, 0));
      let o = 0;
      L.forEach((q) => (A.set(q, o), (o += q.length)));
      out.setAttribute(a, new THREE.BufferAttribute(A, 3));
    });
    out.userData.k = [].concat(...parts.map((q) => Array(q[0].attributes.position.count).fill(q[1])));
    return (blade.g = out);
  };
  const wearKnife = () => {
    if (typeof ARMS === "undefined") return; // το σώμα φόρτωσε πριν από το script των όπλων: θα ξαναέρθει με το dress()
    const q = KNIFE[on("knife")];
    if (!q) return (knife.geometry = ARMS.bare()), (knife.material = LOOKS.trim(false)), ARMS.put();
    if (q.own && !q.mat) (q.geo = GIFTS.knife(on("knife"))), (q.mat = LOOKS.trim(false));
    if (!q.mat) {
      const col = [],
        a = new THREE.Color(q.c).convertSRGBToLinear(),
        b = new THREE.Color(q.h).convertSRGBToLinear();
      q.geo = blade().clone();
      blade().userData.k.forEach((k) => {
        const c = b.clone().lerp(a, k);
        col.push(c.r, c.g, c.b);
      });
      q.geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      q.mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: q.m, roughness: q.r, emissive: q.e, emissiveIntensity: 0.5 });
    }
    knife.geometry = q.geo;
    knife.material = q.mat;
    ARMS.put(); // και στο χέρι του ήρωα της αρχικής
  };

  // Ίχνη πίσω από τον παίκτη: ένα InstancedMesh, αλλάζει μόνο όταν γίνει βήμα
  const TRAIL = { frost: 0x7fd0ff, paw: 0xf0dcb4, raven: 0xb9a6ff, flake: 0xe8f6ff, ember: 0xff6a1c, eye: 0xff3a22 },
    KEEP = 34;
  let tr = null,
    tn = 0,
    foot = 1;
  const tp = new THREE.Vector3(1e9, 0, 0),
    td = new THREE.Object3D(),
    flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  // σχήμα ενός ίχνους σε καμβά 128×128, η μύτη προς τα πάνω· το ίδιο σχέδιο φαίνεται και στην εικόνα του δώρου
  const PRINT = {
    frost: (x) => (el(x, 64, 42, 21, 32), el(x, 64, 98, 16, 18)),
    paw: (x) => (el(x, 64, 82, 27, 23), el(x, 30, 50, 10, 15), el(x, 52, 30, 10, 16), el(x, 77, 30, 10, 16), el(x, 99, 50, 10, 15)),
    raven: (x) => [[64, 12], [22, 32], [106, 32], [64, 120]].forEach((q) => ln(x, 64, 80, q[0], q[1], 9)),
    flake: (x) => {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3,
          c = Math.cos(a),
          s = Math.sin(a);
        ln(x, 64, 64, 64 + c * 52, 64 + s * 52, 7);
        [-0.55, 0.55].forEach((d) => ln(x, 64 + c * 30, 64 + s * 30, 64 + c * 30 + Math.cos(a + d) * 19, 64 + s * 30 + Math.sin(a + d) * 19, 6));
      }
    },
    // ένα μάτι σε κάθε βήμα, με σχισμή για κόρη
    eye: (x) => {
      x.beginPath();
      x.moveTo(6, 64);
      x.quadraticCurveTo(64, 8, 122, 64);
      x.quadraticCurveTo(64, 120, 6, 64);
      x.arc(64, 64, 25, 0, 7, true);
      x.fill("evenodd");
      el(x, 64, 64, 6, 21);
      [[24, 34, 14, 18], [46, 20, 40, 3], [82, 20, 88, 3], [104, 34, 114, 18]].forEach((q) => ln(x, ...q, 5));
    },
    ember: (x) => (el(x, 64, 42, 21, 32), el(x, 64, 98, 16, 18), [[20, 30, 5], [104, 52, 6], [28, 92, 4], [98, 104, 4], [110, 18, 3]].forEach((q) => el(x, q[0], q[1], q[2], q[2]))),
  };
  function el(x, a, b, w, h) {
    x.beginPath();
    x.ellipse(a, b, w, h, 0, 0, 7);
    x.fill();
  }
  function ln(x, a, b, c, d, w) {
    x.lineWidth = w;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(a, b);
    x.lineTo(c, d);
    x.stroke();
  }
  const print = (k, col, glow) => {
    const c = document.createElement("canvas"),
      x = c.getContext("2d");
    c.width = c.height = 128;
    x.fillStyle = x.strokeStyle = col;
    if (glow) (x.shadowColor = col), (x.shadowBlur = glow);
    PRINT[k](x);
    return c;
  };
  const wearTrail = () => {
    const k = on("trail");
    if (tr) tr.visible = !!k;
    if (!k) return;
    if (!tr) {
      tr = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), KEEP);
      tr.frustumCulled = false;
      tr.userData.dyn = true;
      td.scale.setScalar(0);
      td.updateMatrix();
      for (let i = 0; i < KEEP; i++) tr.setMatrixAt(i, td.matrix);
      tr.count = KEEP;
      scene.add(tr);
    }
    if (tr.userData.k === k) return;
    tr.userData.k = k;
    if (tr.material.map) tr.material.map.dispose();
    tr.material.map = new THREE.CanvasTexture(print(k, "#fff", 6));
    tr.material.color.setHex(TRAIL[k]).convertSRGBToLinear();
    tr.material.needsUpdate = true;
  };
  const marks = []; // τα τελευταία ίχνη· τα πιο παλιά μικραίνουν ώσπου να σβήσουν
  function step() {
    if (!tr || !tr.visible || climb || cPipe || jy > 0 || !player.visible) return;
    const dx = PL.x - tp.x,
      dz = PL.z - tp.z,
      d = Math.hypot(dx, dz);
    if (d < 0.6) return;
    tp.copy(PL);
    if (d > 4) return void (marks.length = 0); // βρέθηκε αλλού
    const a = Math.atan2(dx, dz),
      yard = INT.on && !LVL.on,
      x = PL.x - Math.cos(a) * 0.11 * foot,
      z = PL.z + Math.sin(a) * 0.11 * foot;
    foot = -foot;
    if (yard) press(td, x, z, a + Math.PI), td.quaternion.multiply(flat);
    else {
      td.position.set(x, PL.y + 0.02, z);
      td.rotation.set(-Math.PI / 2, 0, a + Math.PI);
    }
    marks.push({ i: tn, p: td.position.clone(), q: td.quaternion.clone() });
    tn = (tn + 1) % KEEP;
    if (marks.length > KEEP) marks.shift();
    marks.forEach((m, k) => {
      const left = k + KEEP - marks.length;
      if (k < marks.length - 1 && left > 11) return;
      td.position.copy(m.p);
      td.quaternion.copy(m.q);
      td.scale.setScalar(Math.min(1, (left + 1) / 12));
      td.updateMatrix();
      tr.setMatrixAt(m.i, td.matrix);
    });
    tr.instanceMatrix.needsUpdate = true;
  }

  function dress() {
    const t = TORCH[on("torch")];
    torch.color.copy(torch0);
    if (t) torch.color.setRGB(...t), torch.color.multiplyScalar(lum(torch0) / lum(torch.color));
    if (POST.beamC) t ? POST.beamC.copy(torch.color).multiplyScalar(0.98) : POST.beamC.setRGB(1, 0.9, 0.74);
    wearCloth();
    wearKnife();
    wearTrail();
    GIFTS.dress();
    const p = PODIUM[on("podium")] || [];
    if (window.SG_PODIUM) SG_PODIUM(p[0], p[1]);
    $("home").dataset.mood = on("mood");
    $("home").dataset.frame = on("frame");
  }
  return {
    S,
    LAND,
    has,
    on,
    rank,
    dress,
    print,
    tick,
    TORCH,
    TRAIL,
    KNIFE,
    PODIUM,
    data: R,
    pts: () => R().pts,
    put,
    next: () => [S.find((s) => s.at > R().pts), GIFTS.next(R().pts)].filter(Boolean).sort((a, b) => a.at - b.at)[0] || null,
    nextBig: () => S.find((s) => s.big && s.at > R().pts) || null,
    // βάζει ή βγάζει ένα κερδισμένο δώρο
    use(s, off) {
      if (!has(s)) return false;
      R().on[s.slot] = off ? "" : s.id;
      put();
      dress();
      REW.paint(); // οι οθόνες PET και WEAPON δείχνουν το ίδιο
      return true;
    },
    saw: (n) => {
      R().seen = n;
      put();
    },
  };
})();
