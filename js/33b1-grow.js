// Αναβάθμιση των παικτών της ιστορίας (ιδέα και αποφάσεις του Πέτρου, 1/1/2027). Κάθε παίκτης ξεκινά από το 1 και φτάνει στο 7.
//
//   Κερδίζεται μόνο παίζοντας ΜΕ ΑΥΤΟΝ: όσους πόντους δίνει ο δρόμος (js/33-road.js) τους μετρά και για τον ήρωα που φοράς. Οι πόντοι
//   του δρόμου δεν ξοδεύονται, και τίποτα δεν αγοράζεται. Οι δύο εμφανίσεις του (giatros, giatros2) έχουν το ίδιο επίπεδο.
//   Το 100% είναι το επίπεδο 5 (δεύτερη απόφαση του Πέτρου την ίδια μέρα): από κάτω είναι πιο αδύναμος, στο 6 και στο 7 πιο δυνατός.
//   Κάθε επίπεδο δίνει λίγο: 1% ταχύτητα, και 3% στην ιδιότητά του (γεμίζει πιο γρήγορα, δρα πιο πολύ). Στο ίδιο επίπεδο μια Legendary
//   μένει πίσω από τη Mythic της, και κανείς δεν τρέχει πιο γρήγορα από τον πιο γρήγορο διώκτη (5,3 μ/δ).
//   GROW.ease()  όσο ο ήρωας είναι κάτω από το 5, όσοι τον κυνηγούν σε δρόμο είναι τόσο πιο αργοί όσο κι αυτός: κάθε πίστα βγαίνει από το 1
//
//   GROW.of(k) επίπεδο 1-7   GROW.add(n) πόντοι για τον ήρωα που φορά τώρα   GROW.ready(k) γίνεται αναβάθμιση;   GROW.up(k)
//   GROW.pace(k) φορές πιο γρήγορα   GROW.lift(k, E) οι τιμές μιας ιδιότητας στο επίπεδό του   GROW.html(k) το πινακάκι (js/33c-heroes.js)
// Αποθήκευση στο προφίλ: p.gx = { κλειδί: πόντοι }, p.gl = { κλειδί: επίπεδο }. Με το κλειδί δοκιμών ανεβαίνει ελεύθερα και δεν γράφεται τίποτα.
// Δοκιμή: tools/sim/grow.test.js
const GROW = (() => {
  const NEED = [0, 0, 1000, 2500, 5000, 8500, 13000, 18000], // σύνολο πόντων για κάθε επίπεδο· το 7 θέλει όσο ολόκληρος ο δρόμος (js/33-road.js)
    MAX = 7,
    FULL = 5, // το επίπεδο με την πλήρη δύναμη, 100%
    SPEED = 0.01,
    POWER = 0.03,
    base = (k) => String(k || "survivor").replace(/2$/, ""),
    P = () => PLAYERS.cur(),
    xp = (k) => (P().gx || {})[base(k)] || 0,
    tmp = {}; // επίπεδα του κλειδιού δοκιμών
  const of = (k) => {
    k = base(k);
    const n = (LV.test && tmp[k]) || (P().gl || {})[k] || 1;
    return Math.max(1, Math.min(MAX, n));
  };
  const ready = (k) => of(k) < MAX && (LV.test || xp(k) >= NEED[of(k) + 1]);
  // ό,τι μεγαλώνει η ιδιότητα του καθενός. Το ύψος του άλματος και το μήκος του λαδιού μένουν: τα ορίζουν τα ταβάνια και η μνήμη
  const MORE = { plasma: ["t"], archiereas: ["t"], chasapis: ["life"], giatros: ["gone"], nutcracker: ["far", "v"], thermastis: ["t"], santa: ["t"], shade: ["t", "last"] };
  const lift = (k, E) => {
    const n = of(k) - FULL;
    if (!n) return E;
    (MORE[base(k)] || []).forEach((q) => E[q] && (E[q] *= 1 + POWER * n));
    if (E.life) E.life = Math.round(E.life);
    ["cd", "miss"].forEach((q) => E[q] && (E[q] /= 1 + POWER * n));
    return E;
  };
  const pc = (v) => Math.round(100 + v * 100) + "%";
  const pace = (k) => 1 + SPEED * (of(k) - FULL);
  const html = (k) => {
    k = base(k);
    const n = of(k),
      top = n >= MAX,
      go = ready(k),
      w = typeof POWERS === "undefined" ? null : POWERS[k],
      row = (ic, f) => "<li>" + ic + "<b>" + f(n - FULL) + "</b>" + (top ? "" : ICONS.svg("next") + "<u>" + f(n + 1 - FULL) + "</u>") + "</li>",
      a = NEED[n],
      b = NEED[Math.min(MAX, n + 1)],
      x = top ? 1 : Math.max(0, Math.min(1, (xp(k) - a) / (b - a)));
    return (
      "<div class=\"gw" + (go ? " go" : "") + (top ? " top" : "") + "\"><div class=\"gwT\"><em>" + n + "</em><span>" + Array.from({ length: MAX }, (_, i) => "<i" + (i < n ? " class=\"on\"" : "") + "></i>").join("") + "</span></div><ul>" +
      row(ICONS.svg("run"), (m) => pc(SPEED * m)) +
      (w ? (w.cd ? row(ICONS.svg("stopwatch"), (m) => pc(POWER * m)) : "") + row(w.i, (m) => pc(POWER * m)) : "") +
      "</ul>" +
      (top ? "" : "<div class=\"gwB\" style=\"--x:" + x.toFixed(3) + "\"><s></s><span>" + ICONS.svg("round-star") + Math.min(xp(k), b).toLocaleString("en-US") + " / " + b.toLocaleString("en-US") + "</span></div>") +
      "<button class=\"gwU\"" + (go ? "" : " disabled") + ">" + (top ? "Max" : ICONS.svg("up") + "Upgrade") + "</button></div>"
    );
  };
  return {
    NEED, MAX, FULL, of, xp, ready, lift, html,
    pace,
    ease: () => Math.min(1, pace(window.SG_FORM ? SG_FORM.now() : "")),
    add(n) {
      const k = base(window.SG_FORM ? SG_FORM.now() : ""),
        g = (P().gx = P().gx || {});
      if (n > 0) g[k] = (g[k] || 0) + n;
    },
    up(k) {
      k = base(k);
      if (!ready(k)) return false;
      const n = of(k) + 1;
      if (LV.test) tmp[k] = n;
      else ((P().gl = P().gl || {})[k] = n), PLAYERS.save();
      return true;
    },
  };
})();
