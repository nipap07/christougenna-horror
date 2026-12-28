// Κίνητρα: μορφές που κερδίζονται και τρεις προκλήσεις σε κάθε πίστα.
//
// ΜΟΡΦΕΣ. Ανοιχτές από την αρχή: Survivor, Cleaner, Grandpa. Οι έξι κακοί κερδίζονται όταν τους ξεφύγεις: στο τέλος
// ενός κυνηγητού ανοίγει εκείνος που σε πλησίασε περισσότερο και δεν τον έχεις ήδη. Ο General ανοίγει με την
// κατάκτηση του Βόρειου Πόλου, η Shadow με της Λαπωνίας. Η κλειδωμένη μορφή φαίνεται στη βιτρίνα, αλλά δεν παίζεται.
//
// ΠΡΟΚΛΗΣΕΙΣ, σε ένα πέρασμα της πίστας από την αρχή ως τον στόχο της:
//   👁 κανείς δεν σε πήρε στο κυνήγι   ❤ κανένα χτύπημα   ⏱ μέσα στον χρόνο (PAR)
// Καθεμία που πετυχαίνει δίνει 250 πόντους και μένει για πάντα στην καρτέλα της πίστας. Δεν χρειάζεται να γίνουν μαζί.
//
// Όλα γράφονται στον ενεργό παίκτη (js/14b-players.js): p.won = μορφές, p.run[πίστα] = το πέρασμα που παίζεται τώρα,
// p.lv[πίστα].md = προκλήσεις που πέτυχε (bit 1, 2, 4), p.lv[πίστα].tm = ο καλύτερος χρόνος του σε δευτερόλεπτα.
const REW = (() => {
  const FREE = ["survivor", "elf", "reindeer"],
    MONS = ["nutcracker", "giatros", "archiereas", "chasapis", "thermastis", "plasma"], // ίδια σειρά με το MON.KINDS
    BY = { santa: "pole", shade: "lapland" }, // μορφή που ανοίγει όταν κατακτηθεί μια πίστα
    PAR = { pole: 1800, lapland: 270, iceland: 420 }, // δευτερόλεπτα· Λαπωνία: ο Πέτρος, που την ήξερε, έκανε περίπου 5:00. Οι άλλες δύο είναι εκτίμηση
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
    own = (k) => FREE.includes(k) || (P().won || []).includes(k) || (!!BY[k] && LV.rec(BY[k]).done);
  const give = (k) => {
    const p = P();
    if ((p.won = p.won || []).includes(k)) return false;
    p.won.push(k);
    put();
    paint();
    return true;
  };
  // μικρή χρυσή κάρτα στο πάνω μέρος: 🔓 και η μορφή
  let box = null,
    boxT = 0;
  const toast = (k) => {
    if (!box) {
      box = document.createElement("div");
      box.id = "won";
      document.body.appendChild(box);
    }
    box.innerHTML = ICONS.html("🔓" + ic(k));
    box.classList.add("on");
    clearTimeout(boxT);
    boxT = setTimeout(() => box.classList.remove("on"), 4200);
    if (typeof snd === "function") {
      snd(392, 1.2, "sine", 0.16, 0);
      setTimeout(() => snd(587, 1.8, "sine", 0.14, 0), 170);
    }
  };
  // Όσο κρατά ένα κυνηγητό θυμάται πόσο κοντά έφτασε το κάθε τέρας· όταν γυρίσουν στη θέση τους, ανοίγει ένα.
  let close = {},
    hunted = false;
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
        .filter((q) => close[q] < NEAR && MONS[q] && !has(MONS[q]))
        .sort((a, b) => close[a] - close[b])[0];
      close = {};
      hunted = false;
      if (k !== undefined && state === "play" && give(MONS[k])) toast(MONS[k]);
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
    return "<div class=\"dRow mdR\"><span>" + badges(r.md || 0, lost) + "</span><b>" + (r.tm ? mmss(r.tm) + " / " : "") + mmss(PAR[id]) + "</b></div>";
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
      rec.md = (rec.md || 0) | m;
      if (!r.old) rec.tm = Math.min(rec.tm || 1e9, Math.round(t));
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
    $("aBack").addEventListener("click", back);
    document.querySelectorAll("#aTabs [data-t]").forEach((b) => b.addEventListener("click", back));
  });

  // ---- Οθόνη εμφάνισης ----
  const how = document.createElement("div");
  how.id = "aHow";
  $("aPanel").appendChild(how);
  let peek = null; // κλειδωμένη μορφή που φαίνεται τώρα στη βιτρίνα
  function paint() {
    document.querySelectorAll(".fm").forEach((b) => {
      const lk = !has(b.dataset.f);
      b.classList.toggle("lk", lk);
      b.classList.toggle("pk", peek === b.dataset.f);
      const q = b.querySelector(".lkI");
      if (lk && !q) b.insertAdjacentHTML("beforeend", "<i class=\"lkI\">" + ICONS.html("🔒") + "</i>");
      else if (!lk && q) q.remove();
    });
    how.style.display = peek ? "flex" : "none";
    if (peek) how.innerHTML = window.SG_FORM.all[peek].of ? ICONS.svg("footsteps") + ICONS.html("➜") + GIFTS.box(1) : ICONS.html((BY[peek] ? "🗺" + LV.get(BY[peek]).goal[0] : ic(peek) + "🏃") + "➜🔓");
  }
  function back() {
    if (!peek) return;
    peek = null;
    window.SG_FORM.set(window.SG_FORM.now());
    paint();
  }
  window.SG_PICK = (k) => {
    if (has(k)) {
      peek = null;
      window.SG_FORM.set(k);
    } else {
      peek = k;
      window.SG_FORM.show(k);
    }
    paint();
  };
  return { has, give, fresh, row, paint, tick, back, mask, run, PAR, MONS, get peek() { return peek; } };
})();
