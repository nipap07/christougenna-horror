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
    ["greenland", "Greenland", "📡", "Send the distress signal", "⚡", false],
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
  // open: παίζεται τώρα · locked: θέλει πρώτα την προηγούμενη · soon: ξεκλείδωτη αλλά δεν έχει χτιστεί
  // · far: εκτός καταλόγου (οι μακρινοί προορισμοί του χάρτη)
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

  // ---- Ο χάρτης: κάθε κλειδωμένος προορισμός δείχνει καρτέλα με τον στόχο του και τι του λείπει ----
  addEventListener("DOMContentLoaded", () => {
    const wm = document.getElementById("wmap"),
      card = document.getElementById("dCard");
    if (!wm || !card) return;
    const paint = () =>
      wm.querySelectorAll(".lk").forEach((g) => {
        const l = L.byName(g.dataset.n),
          st = l ? L.state(l.id) : "far",
          c = g.querySelector("circle"),
          t = g.querySelector("text");
        if (!c) return;
        // η επόμενη πίστα ξεχωρίζει: χρυσό περίγραμμα και το εικονίδιο του στόχου της
        c.setAttribute("stroke", st === "soon" ? "#e0b860" : st === "locked" ? "#7a6a45" : "#555");
        c.setAttribute("stroke-width", st === "soon" ? 2.5 : 1);
        if (t && l) t.textContent = st === "soon" || st === "open" ? l.goal[0] : "🔒";
        if (st === "open") (c.setAttribute("stroke", "#e0b860"), c.setAttribute("stroke-width", 2.5), c.setAttribute("fill", "#3a2c12"));
      });
    paint();
    L.paint = paint;
    const logo = document.getElementById("hLogo"),
      flag = document.createElement("div");
    flag.id = "lvTest";
    flag.textContent = "🧪";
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
      logo.addEventListener("pointerdown", () => {
        const t = performance.now();
        taps = taps.filter((x) => t - x < 2500).concat([t]);
        if (taps.length >= 5) (taps = []), L.setTest(!L.test);
      });
    }
    wm.querySelectorAll(".lk").forEach((g) => {
      let dn = null;
      g.addEventListener("pointerdown", (e) => (dn = [cX(e), cY(e)]));
      g.onclick = (e) => {
        if (dn && e && Math.abs(cX(e) - dn[0]) + Math.abs(cY(e) - dn[1]) > 8) return;
        const l = L.byName(g.dataset.n),
          st = l ? L.state(l.id) : "far",
          need = l && l.requires ? L.get(l.requires) : null;
        card.innerHTML =
          "<button class=\"dX\" aria-label=\"Close\">✕</button><div class=\"dT\">" + g.dataset.n + "</div>" +
          (l
            ? "<div class=\"dGoal\"><i>" + l.goal[0] + "</i><span>" + l.goal[1] + "</span></div>" +
              (st === "open"
                ? "<div class=\"dRow\"><span>🏆 Record</span><b>★ " + L.rec(l.id).best + "</b></div>" +
                  "<div class=\"dRow\"><span>Last game</span><b>" + (L.rec(l.id).games ? "★ " + L.rec(l.id).last : "—") + "</b></div>" +
                  "<div class=\"dRow\"><span>⭐</span><b>" + "⭐".repeat(L.rec(l.id).stars || 0) + "☆".repeat(3 - (L.rec(l.id).stars || 0)) + "</b></div>" +
                  "<div class=\"dBtns\"><button class=\"dGo\" id=\"dLv\">▶ " + l.mech + " Start</button></div>"
                : "<div class=\"dRow\"><span>" + l.mech + "</span><b>" + (st === "locked" ? "🔒 " + need.goal[0] + " " + need.name : "🚧") + "</b></div>")
            : "<div class=\"dRow\"><span>🔒</span><b>🚧</b></div>");
        card.style.display = "block";
        const r = bRect(g),
          W = VW(),
          H = VH(),
          cw_ = card.offsetWidth,
          ch_ = card.offsetHeight;
        let x = r.right + 14;
        if (x + cw_ > W - 10) x = r.left - cw_ - 14;
        card.style.left = Math.max(10, Math.min(W - cw_ - 10, x)) + "px";
        card.style.top = Math.max(10, Math.min(H - ch_ - 10, (r.top + r.bottom) / 2 - ch_ / 2)) + "px";
        card.querySelector(".dX").onclick = () => (card.style.display = "none");
        const b = card.querySelector("#dLv");
        if (b) b.onclick = () => LVL.play(l.id);
      };
    });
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
