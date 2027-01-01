// Κίνητρα: μορφές που κερδίζονται και τρεις προκλήσεις σε κάθε πίστα.
//
// ΜΟΡΦΕΣ. Ανοιχτές από την αρχή: Survivor, Cleaner, Grandpa. Οι έξι κακοί και οι οκτώ σκοτεινές εμφανίσεις (των έξι, του General και του Deathbringer) βγαίνουν
// μόνο από τα δώρα-έκπληξη του δρόμου (js/33a-gifts.js), ποτέ από απόδραση· όσοι είχαν ανοίξει παλιότερα μένουν (p.won).
// Ο General ανοίγει με την κατάκτηση του Βόρειου Πόλου, η Shadow με της Λαπωνίας. Η κλειδωμένη μορφή φαίνεται στη
// βιτρίνα, αλλά δεν παίζεται.
//
// ΚΑΤΟΙΚΙΔΙΑ (Appearance ➜ Pet). Βγαίνουν κι αυτά από τα κουτιά του δρόμου· εδώ διαλέγεται ποιο φαίνεται μαζί του.
//
// ΟΠΛΑ (Appearance ➜ Weapon). Όλα τα μαχαίρια του δρόμου, των δώρων και των κακών μαζί, με όποια μορφή κι αν παίζει.
//
// ΑΠΟΔΡΑΣΕΙΣ. Στο τέλος ενός κυνηγητού γράφεται σιωπηλά από ποιον ξέφυγες (p.esc): η πρώτη φορά για τον καθένα δίνει
// 150 πόντους στον δρόμο (js/33-road.js), και τίποτα άλλο.
//
// ΠΡΟΚΛΗΣΕΙΣ, σε ένα πέρασμα της πίστας από την αρχή ως τον στόχο της:
//   👁 κανείς δεν σε πήρε στο κυνήγι   ❤ κανένα χτύπημα   ⏱ μέσα στον χρόνο (PAR)
// Καθεμία που πετυχαίνει δίνει 250 πόντους και μένει για πάντα στην καρτέλα της πίστας. Δεν χρειάζεται να γίνουν μαζί.
//
// Όλα γράφονται στον ενεργό παίκτη (js/14b-players.js): p.won = μορφές, p.esc = αποδράσεις, p.run[πίστα] = το πέρασμα που παίζεται τώρα,
// p.lv[πίστα].md = προκλήσεις που πέτυχε (bit 1, 2, 4), p.lv[πίστα].tm = ο καλύτερος χρόνος του σε δευτερόλεπτα.
const REW = (() => {
  const FREE = ["survivor", "elf", "reindeer"],
    MONS = ["nutcracker", "giatros", "archiereas", "chasapis", "thermastis", "plasma"], // ίδια σειρά με το MON.KINDS
    BY = { santa: "pole", shade: "lapland" }, // μορφή που ανοίγει όταν κατακτηθεί μια πίστα
    PAR = { pole: 1800, lapland: 270, iceland: 420, greenland: 220, alaska: 345, siberia: 260 }, // δευτερόλεπτα· Γροιλανδία: 1,6 φορές ο χρόνος του ρομπότ, όπως στη Λαπωνία· Λαπωνία: ο Πέτρος, που την ήξερε, έκανε περίπου 5:00. Οι άλλες δύο είναι εκτίμηση
    MD = ["👁", "❤", "⏱"],
    PTS = 250,
    NEAR = 7; // τόσο κοντά πρέπει να σε φτάσει ένα τέρας για να μετρήσει ότι του ξέφυγες
  const P = () => PLAYERS.cur(),
    put = () => PLAYERS.save(),
    lvId = () => (LVL.on ? LVL.id : LV.cur),
    ic = (k) => window.SG_FORM.all[k].i,
    mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

  // ---- Μορφές ----
  const has = (k) => LV.test || (window.SG_FORM.all[k].of ? GIFTS.has("look." + k) : own(k)),
    own = (k) => GIFTS.has("form." + k) || FREE.includes(k) || (P().won || []).includes(k) || (!!BY[k] && LV.rec(BY[k]).done);
  const give = (k) => {
    const p = P();
    if ((p.won = p.won || []).includes(k)) return false;
    p.won.push(k);
    put();
    paint();
    return true;
  };
  // Όσο κρατά ένα κυνηγητό θυμάται πόσο κοντά έφτασε το κάθε τέρας· όταν γυρίσουν στη θέση τους, γράφεται μία απόδραση.
  let close = {},
    hunted = false;
  const fled = (k) => (P().esc || []).includes(k) || (P().won || []).includes(k);
  function hunt() {
    if (AW.length) {
      hunted = true;
      AW.forEach((f) => {
        if (!f.g.visible || lvl !== "down") return;
        const d = Math.hypot(PL.x - f.g.position.x, PL.z - f.g.position.z);
        if (d < (close[f.k] || 99)) close[f.k] = d;
      });
    } else if (hunted) {
      const k = Object.keys(close)
        .filter((q) => close[q] < NEAR && MONS[q] && !fled(MONS[q]))
        .sort((a, b) => close[a] - close[b])[0];
      close = {};
      hunted = false;
      if (k !== undefined && state === "play" && !LV.test) {
        const p = P();
        (p.esc = p.esc || []).push(MONS[k]);
        put();
      }
    }
  }

  // ---- Το πέρασμα που παίζεται τώρα: t χρόνος, s σε κυνήγησαν, h χτυπήθηκες, old άρχισε πριν υπάρξουν οι προκλήσεις ----
  const runs = () => (P().run = P().run || {}),
    fresh = (id) => {
      runs()[id] = { t: 0 };
      put();
    };
  const run = (id) => {
    const R = runs();
    if (!R[id]) R[id] = { t: 0, old: id === "pole" ? TK.s > 1 || PRI.on : LVL.i > 0 };
    return R[id];
  };
  let last = 0,
    h0 = 0,
    saveT = 0;
  function tick() {
    const n = performance.now(),
      dt = Math.min(0.5, (n - last) / 1000);
    last = n;
    if (state !== "play" || document.hidden || dt <= 0) return void (h0 = hurt);
    const id = lvId();
    if (!PAR[id] || (id !== "pole" && !LVL.on)) return;
    const r = run(id);
    r.t += dt;
    if (!r.pw && POW.hero()) r.pw = 1; // παίζεται με ήρωα που έχει ιδιότητα
    // απότομη απώλεια ζωής = χτύπημα ή πτώση· το κρύο, που τη ρίχνει αργά, δεν μετρά
    if (hurt - h0 > 0.015 && (hurt - h0) / dt > 0.1) r.h = 1;
    h0 = hurt;
    // στον Πόλο ο Στρατηγός· το τελευταίο του κυνηγητό (TK.s 22) είναι μέρος της ιστορίας και δεν μετρά
    if (id === "pole" ? st === "chase" && !INT.on && !PRI.on && TK.s < 20 : LVL.foes.some((f) => f.g.visible && f.chase > 0)) r.s = 1;
    if (!LVL.on) hunt();
    if (n - saveT > 4000) (saveT = n), put();
  }
  setInterval(tick, 100);

  // ---- Τέλος πίστας ----
  const mask = (id, r) => (r.old ? 0 : (r.s ? 0 : 1) | (r.h ? 0 : 2) | (r.t <= PAR[id] ? 4 : 0));
  // τρία εικονίδια: χρυσό όποια έχει πετύχει, σβηστό όποια μένει, κόκκινο όποια χάθηκε ήδη σε αυτό το πέρασμα
  const badges = (md, lost) => MD.map((e, i) => "<i class=\"md" + (md & (1 << i) ? " on" : lost & (1 << i) ? " no" : "") + "\">" + ICONS.html(e) + "</i>").join("");
  const row = (id) => {
    if (!PAR[id]) return "";
    const r = LV.rec(id),
      u = (P().run || {})[id],
      lost = u ? 7 & ~mask(id, u) : 0;
    return "<div class=\"dRow mdR\"><span>" + badges(r.md || 0, lost) + "</span><b>" + (r.tm ? mmss(r.tm) + " / " : "") + mmss(PAR[id]) + "</b></div>" +
      // τα ρεκόρ με ιδιότητα, σε δική τους σειρά: ⚡ πόντοι, αστέρια, χρόνος
      (r.pb || r.pstars || r.ptm ? "<div class=\"dRow pwR\"><span>" + ICONS.html("⚡🏆" + (r.pb || 0) + (r.pstars ? " ⭐" + r.pstars : "")) + "</span><b>" + (r.ptm ? mmss(r.ptm) : "") + "</b></div>" : "");
  };
  addEventListener("DOMContentLoaded", () => {
    const f0 = finish;
    finish = function (win) {
      const id = lvId(),
        full = win && !!PAR[id] && (id === "pole" ? P8.end : true),
        r = PAR[id] ? run(id) : null;
      close = {};
      hunted = false;
      if (r && !win) (r.h = 1), put();
      if (!full) return f0.apply(this, arguments);
      const m = mask(id, r),
        t = r.t,
        was = Object.keys(BY).filter(has);
      score += PTS * MD.filter((_, i) => m & (1 << i)).length;
      const out = f0.apply(this, arguments),
        rec = LV.rec(id),
        ow = $("op");
      const pw = r.pw || POW.hero() ? "p" : ""; // με ιδιότητα: pmd, ptm
      rec[pw + "md"] = (rec[pw + "md"] || 0) | m;
      if (!r.old) rec[pw + "tm"] = Math.min(rec[pw + "tm"] || 1e9, Math.round(t));
      delete runs()[id];
      put();
      const nw = Object.keys(BY).filter((k) => BY[k] === id && !was.includes(k));
      nw.forEach(give);
      ow.insertAdjacentHTML(
        "beforeend",
        "<span class=\"mdE\">" + badges(m, 7 & ~m) + "<b>" + mmss(t) + " / " + mmss(PAR[id]) + "</b></span>" + nw.map((k) => "<span class=\"wonE\">" + ICONS.html("🔓" + ic(k)) + "</span>").join(""),
      );
      paint();
      return out;
    };
    // μια κλειδωμένη μορφή που είχε διαλεχτεί παλιότερα γυρίζει στον Survivor
    if (!has(window.SG_FORM.now())) window.SG_FORM.set("survivor");
    paint();
    const out = () => (HEROES.shut(), back());
    $("aBack").addEventListener("click", out);
    document.querySelectorAll("#aTabs [data-t]").forEach((b) => b.addEventListener("click", out));
  });

  // ---- Οθόνη εμφάνισης ----
  const how = $("aHow"); // κάτω από τον ήρωα: πώς κερδίζεται το κατοικίδιο ή το όπλο που πάτησε
  let peek = null, // κλειδωμένη μορφή που φαίνεται τώρα στη βιτρίνα
    lockQ = null; // κλειδωμένο κατοικίδιο ή όπλο που μόλις πατήθηκε
  // Δύο ράφια με πλακίδια, κατοικίδια και όπλα. Το πρώτο πλακίδιο είναι το «κανένα»: χωρίς συντροφιά, ή το απλό μαχαίρι. Η επιλογή
  // είναι του δρόμου (ROAD.use), άρα εδώ και στην κάρτα του δώρου φαίνεται πάντα το ίδιο.
  const SHELF = {
    p: { slot: "pal", box: "aPets", none: "no pet", pic: () => ICONS.svg("no"), list: () => GIFTS.POOL.filter((g) => g.slot === "pal") },
    w: { slot: "knife", box: "aArms", none: "plain knife", pic: () => ARMS.PLAIN, list: () => ARMS.list() },
  };
  const won = (g) => (g.gift ? GIFTS.has(g.key) : ROAD.has(g));
  function paintShelf(H) {
    if (!H.b)
      H.b = [null].concat(H.list()).map((g) => {
        const b = document.createElement("button");
        b.className = "pt r" + RARITY.of(g);
        b.dataset.p = g ? g.id : "";
        b.setAttribute("aria-label", (g ? g.id : H.none) + ", " + RARITY.NAME[RARITY.of(g)]);
        b.innerHTML = (g ? ROADV.pic(g) : H.pic()) + (g || H === SHELF.w ? RARITY.stars(RARITY.of(g)) : "");
        b.onclick = () => pickIt(H, g);
        $(H.box).appendChild(b);
        return { b, g };
      });
    const on = ROAD.on(H.slot);
    H.b.forEach(({ b, g }) => {
      const lk = !!g && !won(g),
        q = b.querySelector(".lkI");
      b.classList.toggle("on", b.dataset.p === on);
      b.classList.toggle("lk", lk);
      b.classList.toggle("pk", lockQ === g && lk);
      if (lk && !q) b.insertAdjacentHTML("beforeend", "<i class=\"lkI\">" + ICONS.html("🔒") + "</i>");
      else if (!lk && q) q.remove();
    });
  }
  function pickIt(H, g) {
    lockQ = g && !won(g) ? g : null;
    if (lockQ) return paint();
    const now = H.list().find((q) => q.id === ROAD.on(H.slot));
    if (g) ROAD.use(g);
    else if (now) ROAD.use(now, true);
    turn();
    paint();
  }
  // στην οθόνη PET ο ήρωας στρίβει ώστε να φαίνεται ο σύντροφός του, ακόμη και αν κάθεται στην πλάτη· στην οθόνη WEAPON δείχνει
  // το δεξί του χέρι από το πλάι, και η κάμερα έρχεται πιο κοντά
  const turn = () => {
    const t = document.querySelector("#aTabs .on"),
      k = t && t.dataset.t,
      id = ROAD.on("pal");
    window.SG_TURN(k === "w" ? 1.05 : k === "p" && id ? GIFTS.TURN(id) : null, k === "w");
  };
  // πώς κερδίζεται: βήμα του δρόμου με τους πόντους του, ή κουτί
  const where = (g) => ICONS.svg("footsteps") + ICONS.html("➜") + (g && !g.gift ? "<b>" + String(g.at).replace(/\B(?=(\d{3})+$)/g, " ") + "</b>" + ICONS.html("⭐") : GIFTS.box(1)) + ICONS.html("➜🔓");
  function paint() {
    if (typeof HEROES !== "undefined") HEROES.paint(); // φορτώνει μετά
    paintShelf(SHELF.p);
    paintShelf(SHELF.w);
    how.style.display = lockQ ? "flex" : "none";
    if (lockQ) how.innerHTML = where(lockQ);
  }
  function back() {
    lockQ = null;
    turn();
    if (!peek) return paint();
    peek = null;
    window.SG_FORM.show(window.SG_FORM.now()); // με τα χρώματά του: το set θα τα γύριζε στα αρχικά
    paint();
  }
  // μόνο στη βιτρίνα, κερδισμένη ή όχι
  const show = (k) => {
    peek = k;
    window.SG_FORM.show(k);
    paint();
  };
  window.SG_PICK = (k) => {
    if (has(k)) {
      peek = null;
      window.SG_FORM.set(k);
      paint();
    } else show(k);
  };
  return { has, show, how: (k) => (BY[k] ? ICONS.html("🗺" + LV.get(BY[k]).goal[0] + "➜🔓") : where()), give, fresh, row, paint, tick, back, mask, run, PAR, MONS, get peek() { return peek; } };
})();
