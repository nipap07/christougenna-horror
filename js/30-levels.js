// Κατάλογος πιστών. Κάθε προορισμός του χάρτη είναι μία πίστα με ΕΝΑΝ ξεκάθαρο στόχο: όποιος τον
// κατακτήσει ξεκλειδώνει την επόμενη. Εδώ ορίζονται η σειρά, ο στόχος και ο μηχανισμός κάθε πίστας·
// ο χάρτης δείχνει για καθεμία αν είναι ανοιχτή, κλειδωμένη ή αν δεν έχει χτιστεί ακόμη.
// Το σχέδιο κάθε πίστας (δωμάτια, στόχοι, εχθροί) ζει στο levels/<id>.json και ελέγχεται με τα
// εργαλεία του φακέλου tools/ — βλ. docs/LEVELS.md.
const LV = (() => {
  // [id, όνομα στον χάρτη, εικονίδιο στόχου, στόχος σε λίγες λέξεις, εικονίδιο μηχανισμού, χτισμένη;]
  const LIST = [
    ["pole", "North Pole", "✂️", "Cut the three wires", "🏠", true],
    ["lapland", "Lapland", "🛷", "Escape on the sled", "❄️", true],
    ["iceland", "Iceland", "🌋", "Restart the power plant", "🤫", true],
    ["greenland", "Greenland", "📡", "Send the distress signal", "🧊", true],
    ["alaska", "Alaska", "🛗", "Ride the lift to the surface", "🔦", false],
    ["siberia", "Siberia", "🚂", "Stop the train", "⏱️", false],
    ["canada", "Canada", "🗝️", "Open the last door", "💀", false],
  ].map((a, i) => ({ id: a[0], name: a[1], goal: [a[2], a[3]], mech: a[4], built: a[5], order: i, requires: i ? null : null }));
  LIST.forEach((l, i) => (l.requires = i ? LIST[i - 1].id : null));
  const L = { list: LIST, cur: "pole" };
  L.get = (id) => LIST.find((l) => l.id === id);
  L.byName = (n) => LIST.find((l) => l.name === n);
  const rec = (id) => {
    const p = typeof PLAYERS !== "undefined" ? PLAYERS.cur() : null;
    return (p && p.lv && p.lv[id]) || { best: 0, last: 0, games: 0, done: false };
  };
  L.rec = rec;
  // το καλύτερο ποσοστό που έχει φτάσει ο παίκτης στην πίστα· κατακτημένη = 100
  L.best = (id) => (rec(id).done ? 100 : rec(id).pc || 0);
  // open: παίζεται τώρα · locked: θέλει πρώτα την προηγούμενη · soon: ξεκλείδωτη αλλά δεν έχει χτιστεί
  // Κλειδί δοκιμών: πέντε γρήγορα πατήματα στο λογότυπο της αρχικής ανοίγουν όλες τις πίστες, για να
  // δοκιμάζονται χωρίς να τελειώνει κάθε φορά ο Πόλος. Άλλα πέντε το κλείνουν. Μένει στη συσκευή.
  L.test = false;
  try {
    L.test = localStorage.getItem("sg_test") === "1";
  } catch (e) {}
  L.state = (id) => {
    const l = L.get(id);
    if (!l) return "far";
    if (!L.test && l.requires && !rec(l.requires).done) return "locked";
    return l.built ? "open" : "soon";
  };

  // Τέλος πίστας με νίκη: πίσω στην αρχική, με τον χάρτη ανοιχτό στην επόμενη πίστα
  L.next = (id) => {
    const l = L.get(id);
    try {
      sessionStorage.setItem("sg_next", (LIST[l.order + 1] || l).id);
    } catch (e) {}
    document.getElementById("hm").onclick();
  };

  // ---- Ο χάρτης: κάθε κλειδωμένος προορισμός δείχνει καρτέλα με τον στόχο του και τι του λείπει ----
  addEventListener("DOMContentLoaded", () => {
    const wm = document.getElementById("wmap"),
      card = document.getElementById("dCard");
    if (!wm || !card) return;
    // Κάθε πινέζα δείχνει το εικονίδιο του στόχου της. Κατάσταση: open, locked, soon, done και next
    // (η επόμενη που περιμένει τον παίκτη: αυτή αναβοσβήνει).
    const paint = () => {
      let next = null;
      // η διαδρομή φωτίζεται ως εκεί που έχει φτάσει ο παίκτης
      wm.querySelectorAll(".rt").forEach((p, i) => p.setAttribute("opacity", rec(LIST[i].id).done ? 0.95 : 0.3));
      wm.querySelectorAll(".pin").forEach((g) => {
        const l = L.byName(g.dataset.n),
          st = L.state(l.id),
          r = rec(l.id),
          i = g.querySelector("i");
        g.classList.remove("open", "locked", "soon", "done", "next");
        g.classList.add(st);
        if (st === "open" && r.done) g.classList.add("done");
        else if (st === "open" && !next) (next = g), g.classList.add("next");
        i.innerHTML = ICONS.html(st === "locked" ? "🔒" : l.goal[0]);
        g.setAttribute("aria-label", l.name + ", " + { open: r.done ? "completed" : "open", locked: "locked", soon: "coming soon" }[st]);
        if (g.id === "pole") return; // το ποσοστό του Πόλου το γράφει το SG_POLE (js/14-home-menu.js)
        let sm = g.querySelector("small");
        if (!sm) g.appendChild((sm = document.createElement("small")));
        sm.innerHTML = st === "open" && (r.games || L.best(l.id)) ? "<em>" + L.best(l.id) + "%</em>" + ICONS.html("⭐".repeat(r.stars || 0) + "☆".repeat(3 - (r.stars || 0))) : "";
      });
    };
    // όσα είχαν γραφτεί πριν υπάρξει το «καλύτερο ποσοστό»
    try {
      if (typeof PLAYERS !== "undefined") {
        PLAYERS.pct("pole", localStorage.getItem("sg_prog"));
        LIST.forEach((q) => q.id !== "pole" && LVL.saved(q.id) && PLAYERS.pct(q.id, LVL.saved(q.id).pc));
      }
    } catch (e) {}
    paint();
    if (L.best("pole") && window.SG_POLE) window.SG_POLE();
    L.paint = paint;
    L.openNext = () => {
      const g = wm.querySelector(".pin.next");
      if (g) g.onclick();
    };
    const logo = document.getElementById("hLogo"),
      flag = document.createElement("div");
    flag.id = "lvTest";
    flag.innerHTML = ICONS.html("🧪");
    flag.style.display = L.test ? "block" : "none";
    document.getElementById("home").appendChild(flag);
    L.setTest = (on) => {
      L.test = on;
      try {
        localStorage.setItem("sg_test", on ? "1" : "0");
      } catch (e) {}
      flag.style.display = on ? "block" : "none";
      paint();
    };
    if (logo) {
      let taps = [];
      logo.style.pointerEvents = "auto";
      // πέντε γρήγορα πατήματα, και το πέμπτο μένει πατημένο δύο δευτερόλεπτα: κανείς δεν το βρίσκει κατά λάθος
      let hold = 0;
      logo.addEventListener("pointerdown", () => {
        const t = performance.now();
        taps = taps.filter((x) => t - x < 2500).concat([t]);
        clearTimeout(hold);
        if (taps.length >= 5) hold = setTimeout(() => ((taps = []), L.setTest(!L.test)), 2000);
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach((e) => logo.addEventListener(e, () => clearTimeout(hold)));
    }
    wm.querySelectorAll(".lk").forEach((g) => {
      g.onclick = () => {
        const l = L.byName(g.dataset.n),
          st = L.state(l.id),
          r0 = rec(l.id),
          need = l.requires ? L.get(l.requires) : null,
          sv = st === "open" ? LVL.saved(l.id) : null, // την άφησε στη μέση: ποσοστό, πόντοι, «συνέχεια» ή «από την αρχή»
          pc = L.best(l.id);
        // καρτέλα: ο μηχανισμός της πίστας ➜ ο στόχος της. Κλειδωμένη: ποια πρέπει να τελειώσει πρώτα.
        card.innerHTML =
          "<button class=\"cls\" aria-label=\"Close\">" + ICONS.html("✕") + "</button><div class=\"dT\">" + l.name + "</div>" +
          "<div class=\"dGoal\" title=\"" + l.goal[1] + "\">" + ICONS.html(l.mech + " ➜ " + l.goal[0]) + "</div>" +
          (st === "open"
            ? "<div class=\"dBar\"><i style=\"width:" + pc + "%\"></i></div>" +
              "<div class=\"dRow\"><span class=\"dTop\">" + pc + "%</span>" + (sv ? "<b>" + ICONS.html("💾") + sv.score + "</b>" : "") + "</div>" +
              "<div class=\"dRow\"><span>" + ICONS.html("🏆") + "</span><b>" + r0.best + "</b></div>" +
              "<div class=\"dRow\"><span></span><b>" + ICONS.html("⭐".repeat(r0.stars || 0) + "☆".repeat(3 - (r0.stars || 0))) + "</b></div>" +
              REW.row(l.id) +
              "<div class=\"dBtns\">" + (sv ? "<button class=\"dGo\" id=\"dLvC\">" + ICONS.html("▶") + "Continue<em>" + sv.pc + "%</em></button>" : "") +
              "<button class=\"" + (sv ? "dAlt" : "dGo") + "\" id=\"dLv\">" + ICONS.html(sv ? "↺" : "▶") + (sv ? "Start from the beginning" : "Start") + "</button></div>"
            : "<div class=\"dRow\"><span>" + ICONS.html(st === "locked" ? "🔒" : "🚧") + "</span><b>" + (st === "locked" ? ICONS.html(need.goal[0]) + need.name : "") + "</b></div>");
        card.style.display = "block";
        const r = bRect(g),
          W = VW(),
          H = VH(),
          cw_ = card.offsetWidth,
          ch_ = card.offsetHeight;
        let x = r.right + 14;
        if (x + cw_ > W - 10) x = r.left - cw_ - 14;
        const y = Math.max(10, Math.min(H - ch_ - 10, (r.top + r.bottom) / 2 - ch_ / 2)),
          bk = bRect(document.getElementById("mBack"));
        if (y < bk.bottom + 8) x = Math.max(x, bk.right + 8); // δεν ακουμπά το BACK
        card.style.left = Math.max(10, Math.min(W - cw_ - 10, x)) + "px";
        card.style.top = y + "px";
        card.querySelector(".cls").onclick = () => (card.style.display = "none");
        const b = card.querySelector("#dLv");
        if (b) b.onclick = () => window.SG_GATE(() => LVL.play(l.id));
        const c = card.querySelector("#dLvC");
        if (c) c.onclick = () => window.SG_GATE(() => LVL.play(l.id, true));
      };
    });
    // «Continue» μετά από νίκη: μόλις ξαναφορτώσει η αρχική, ανοίγει ο χάρτης με την καρτέλα της επόμενης πίστας
    let nx = null;
    try {
      nx = sessionStorage.getItem("sg_next");
      sessionStorage.removeItem("sg_next");
    } catch (e) {}
    const to = nx && L.get(nx),
      pin = to && [...wm.querySelectorAll(".pin")].find((g) => g.dataset.n === to.name);
    if (pin) {
      document.getElementById("bMap").onclick();
      pin.onclick();
    }
    // όταν τελειώνει ένα παιχνίδι, ο χάρτης ξαναβάφεται (ίσως ξεκλείδωσε η επόμενη πίστα)
    if (typeof finish === "function") {
      const f0 = finish;
      finish = function () {
        const r = f0.apply(this, arguments);
        paint();
        return r;
      };
    }
  });
  return L;
})();
