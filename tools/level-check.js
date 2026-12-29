#!/usr/bin/env node
// Έλεγχος σχεδίου πίστας:  node tools/level-check.js levels/lapland.json
// Βρίσκει λάθη ΠΡΙΝ χτιστεί η πίστα στο παιχνίδι: στόχους που δεν φτάνονται, κλειδωμένες πόρτες
// χωρίς κλειδί, εχθρούς πάνω στον παίκτη, διαδρομές που δεν βγαίνουν με τον μηχανισμό της πίστας.
// Κωδικός εξόδου 0 = κανένα σφάλμα, 1 = υπάρχουν σφάλματα.
"use strict";
const T = require("./level-lib.js");

const MECH = {
  // κρύο: έξω από ζεστή ζώνη η ζωή πέφτει κατά drain το δευτερόλεπτο
  cold: ["drain"],
  // θόρυβος: ο εχθρός ακούει το τρέξιμο ως hear μέτρα
  noise: ["hear"],
  // ρεύμα: οι πόρτες με power ανοίγουν όταν ανάψει η γεννήτρια
  power: [],
  // σκοτάδι: ο φακός κρατά battery δευτερόλεπτα
  dark: ["battery"],
  // χρόνος: όλη η πίστα σε limit δευτερόλεπτα
  timer: ["limit"],
  // λεπτός πάγος: run δευτερόλεπτα τρεξίματος ή still ακινησίας ως το ράγισμα, warn προειδοποίηση πριν σπάσει
  ice: ["run", "still", "warn"],
  none: [],
};

function check(L) {
  const err = [],
    warn = [],
    info = [];
  const E = (m) => err.push(m),
    W = (m) => warn.push(m);

  // 1. Δομή
  for (const k of ["id", "name", "order", "bounds", "rooms", "spawn", "exit", "chapters", "goal", "mechanic"])
    if (L[k] === undefined) E("Λείπει το πεδίο «" + k + "».");
  if (err.length) return { err, warn, info, route: [] };
  const ids = new Set();
  const uniq = (id, what) => {
    if (!id) E(what + " χωρίς id.");
    else if (ids.has(id)) E("Το id «" + id + "» υπάρχει δύο φορές.");
    ids.add(id);
  };
  L.rooms.forEach((r) => uniq(r.id, "Δωμάτιο"));
  const objs = T.objectives(L);
  objs.forEach((o) => uniq(o.id, "Στόχος"));
  if (L.chapters.length !== 3) W("Η πίστα έχει " + L.chapters.length + " κεφάλαια· ο κοινός σκελετός προβλέπει 3.");

  // 2. Ο ένας, ξεκάθαρος στόχος της πίστας
  const g = L.goal;
  if (!g.icon || !g.title) E("Ο στόχος της πίστας (goal) θέλει εικονίδιο (icon) και τίτλο (title).");
  if ((g.title || "").split(/\s+/).length > 6) W("Ο τίτλος του στόχου έχει πάνω από 6 λέξεις· πρέπει να διαβάζεται με μια ματιά.");
  const last = objs[objs.length - 1];
  if (!last) E("Η πίστα δεν έχει κανέναν στόχο.");
  else if (g.objective !== last.id) E("Ο στόχος της πίστας (goal.objective = «" + g.objective + "») πρέπει να είναι ο ΤΕΛΕΥΤΑΙΟΣ στόχος («" + last.id + "»).");
  objs.forEach((o) => {
    if (!o.icon) E("Ο στόχος «" + o.id + "» δεν έχει εικονίδιο· η καθοδήγηση γίνεται με εικόνες, όχι με λόγια.");
  });
  if (last && last.icon !== g.icon) W("Το εικονίδιο του τελευταίου στόχου (" + last.icon + ") διαφέρει από το εικονίδιο του στόχου της πίστας (" + g.icon + ").");

  // 3. Γεωμετρία
  const b = L.bounds;
  L.rooms.forEach((r) => {
    if (!(r.x1 > r.x0 && r.z1 > r.z0)) E("Το δωμάτιο «" + r.id + "» έχει ανάποδες ή μηδενικές διαστάσεις.");
    if (r.x0 < b.x0 || r.x1 > b.x1 || r.z0 < b.z0 || r.z1 > b.z1) E("Το δωμάτιο «" + r.id + "» βγαίνει έξω από τα όρια της πίστας.");
  });
  for (let i = 0; i < L.rooms.length; i++)
    for (let j = i + 1; j < L.rooms.length; j++) {
      const p = L.rooms[i],
        q = L.rooms[j];
      if (Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) > 0.01 && Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > 0.01)
        E("Τα δωμάτια «" + p.id + "» και «" + q.id + "» πέφτουν το ένα πάνω στο άλλο.");
    }
  const R = (id) => L.rooms.find((r) => r.id === id);
  const keys = new Set(objs.filter((o) => o.gives).map((o) => o.gives));
  (L.links || []).forEach((l) => l.locked && !keys.has(l.locked) && E("Η σκάλα «" + l.id + "» θέλει «" + l.locked + "», αλλά κανένας στόχος δεν το δίνει."));
  (L.doors || []).forEach((d) => {
    const p = R(d.a),
      q = R(d.b);
    if (!p || !q) return E("Η πόρτα στο (" + d.x + ", " + d.z + ") ενώνει δωμάτιο που δεν υπάρχει (" + d.a + " – " + d.b + ").");
    // πρέπει να βρίσκεται πάνω στον κοινό τοίχο των δύο δωματίων
    const onV = (Math.abs(p.x1 - q.x0) < 0.01 || Math.abs(q.x1 - p.x0) < 0.01) && Math.abs(d.x - (Math.abs(p.x1 - q.x0) < 0.01 ? p.x1 : p.x0)) < 0.01 && d.z > Math.max(p.z0, q.z0) && d.z < Math.min(p.z1, q.z1),
      onH = (Math.abs(p.z1 - q.z0) < 0.01 || Math.abs(q.z1 - p.z0) < 0.01) && Math.abs(d.z - (Math.abs(p.z1 - q.z0) < 0.01 ? p.z1 : p.z0)) < 0.01 && d.x > Math.max(p.x0, q.x0) && d.x < Math.min(p.x1, q.x1);
    if (!onV && !onH) E("Η πόρτα " + d.a + " – " + d.b + " στο (" + d.x + ", " + d.z + ") δεν βρίσκεται πάνω στον κοινό τους τοίχο.");
    if (d.locked && !keys.has(d.locked)) E("Η πόρτα " + d.a + " – " + d.b + " θέλει «" + d.locked + "», αλλά κανένας στόχος δεν το δίνει.");
  });
  (L.solids || []).forEach((s) => {
    if (!T.roomAt(L, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2)) W("Το εμπόδιο «" + (s.name || "?") + "» δεν βρίσκεται μέσα σε δωμάτιο.");
  });

  // 4. Μηχανισμός της πίστας
  const m = L.mechanic;
  if (!MECH[m.type]) E("Άγνωστος μηχανισμός «" + m.type + "». Επιτρέπονται: " + Object.keys(MECH).join(", ") + ".");
  else MECH[m.type].forEach((k) => m[k] === undefined && E("Ο μηχανισμός «" + m.type + "» θέλει την τιμή «" + k + "»."));

  // 5. Βάδισμα: παίζουμε την πίστα στόχο-στόχο, ανοίγοντας πόρτες όπως θα τις άνοιγε ο παίκτης
  // Η διαδρομή υπολογίζεται σαν να είναι οι παγίδες εμπόδια: πρέπει να υπάρχει δρόμος που δεν τις πατά.
  const traps = (L.hazards || []).filter((h) => h.kind !== "vent"),
    G0 = T.grid(L),
    G = T.grid(Object.assign({}, L, { solids: (L.solids || []).concat(traps.map((h) => ({ x0: h.x - h.r, x1: h.x + h.r, z0: h.z - h.r, z1: h.z + h.r }))) })),
    open = new Set(),
    done = new Set(),
    route = [];
  const walk = (x, z) => {
    const c = T.cellOf(G, x, z);
    return c >= 0 && G.room[c] >= 0;
  };
  if (!walk(L.spawn.x, L.spawn.z)) E("Η αφετηρία του παίκτη είναι μέσα σε τοίχο ή εμπόδιο.");
  let at = [L.spawn.x, L.spawn.z],
    total = 0;
  const leg = (name, x, z) => {
    if (!walk(x, z)) {
      E("«" + name + "» στο (" + x + ", " + z + ") είναι μέσα σε τοίχο ή εμπόδιο.");
      return false;
    }
    const r = T.dist(L, G, [at], open),
      d = r.D[T.cellOf(G, x, z)];
    if (!isFinite(d)) {
      E("«" + name + "» ΔΕΝ ΦΤΑΝΕΤΑΙ από το προηγούμενο σημείο (κλειστή πόρτα ή αποκομμένος χώρος).");
      return false;
    }
    route.push({ name, pts: T.pathTo(G, r, x, z), d });
    total += d;
    at = [x, z];
    return true;
  };
  for (const o of objs) {
    (o.needs || []).forEach((n) => !done.has(n) && E("Ο στόχος «" + o.id + "» χρειάζεται τον «" + n + "», που έρχεται αργότερα ή δεν υπάρχει."));
    const P = T.points(o);
    P.forEach((q, k) => leg(o.id + (P.length > 1 ? " #" + (k + 1) : ""), q.x, q.z));
    done.add(o.id);
    if (o.gives) open.add(o.gives);
  }
  leg("έξοδος", L.exit.x, L.exit.z);
  info.push("Διαδρομή: " + total.toFixed(0) + " μ. βάδισμα, περίπου " + Math.ceil(total / T.WALK / 6) / 10 + "′ χωρίς στάσεις και χωρίς εχθρούς.");
  if (total < 120) W("Η διαδρομή είναι πολύ σύντομη (" + total.toFixed(0) + " μ.)· η πίστα θα τελειώνει σε λιγότερο από μισό λεπτό βάδισμα.");

  // 5β. Αστέρια, ροφήματα, κίνδυνοι
  const base = (x, z) => {
    const c = T.cellOf(G0, x, z);
    return c >= 0 && G0.room[c] >= 0;
  };
  const stars = L.stars || [];
  if (stars.length !== 3) W("Η πίστα έχει " + stars.length + " αστέρια· ο κανόνας είναι ακριβώς 3.");
  if (stars.length) {
    const r = T.dist(L, G, [[L.spawn.x, L.spawn.z]], open);
    stars.forEach((q, k) => {
      const c = T.cellOf(G, q.x, q.z);
      if (c < 0 || !isFinite(r.D[c])) E("Το αστέρι #" + (k + 1) + " στο (" + q.x + ", " + q.z + ") δεν φτάνεται.");
      else if (route.some((g) => (g.pts || []).some((p) => Math.hypot(p[0] - q.x, p[1] - q.z) < 1.5))) W("Το αστέρι #" + (k + 1) + " είναι πάνω στη βασική διαδρομή· δεν θέλει καμία παράκαμψη.");
    });
  }
  (L.heals || []).forEach((q, k) => !base(q.x, q.z) && E("Το ρόφημα #" + (k + 1) + " είναι μέσα σε τοίχο ή εμπόδιο."));
  const targets = objs.flatMap((o) => T.points(o)).concat(stars, L.heals || [], [L.exit]);
  (L.hazards || []).forEach((h, k) => {
    const nm = (h.kind === "vent" ? "Ο ατμός" : "Η παγίδα") + " #" + (k + 1);
    if (!base(h.x, h.z)) E(nm + " στο (" + h.x + ", " + h.z + ") είναι μέσα σε τοίχο ή εμπόδιο.");
    if (Math.hypot(h.x - L.spawn.x, h.z - L.spawn.z) < 3) E(nm + " είναι πάνω στην αφετηρία του παίκτη.");
    if (h.kind === "vent") {
      if (!(h.period - h.on >= 1.5)) E(nm + " δεν αφήνει χρόνο να περάσεις (σβηστός μόνο " + (h.period - h.on).toFixed(1) + "″· θέλει τουλάχιστον 1,5″).");
    } else if (targets.some((t) => Math.hypot(t.x - h.x, t.z - h.z) < h.r + 0.9)) E(nm + " είναι πάνω σε στόχο, αστέρι ή έξοδο· δεν αποφεύγεται.");
  });

  // 6. Σκάλες, ζεστές ζώνες, εχθροί
  (L.links || []).forEach((l) => [l.a, l.b].forEach((q) => !walk(q.x, q.z) && E("Η σκάλα «" + l.id + "» στο (" + q.x + ", " + q.z + ") δεν έχει πάτημα μπροστά της.")));
  (L.ladders || []).forEach((l) => !walk(l.x, l.z) && E("Η σκάλα στο (" + l.x + ", " + l.z + ") δεν έχει πάτημα μπροστά της."));
  (L.enemies || []).forEach((e, i) => {
    const nm = e.kind + " #" + (i + 1);
    if (!walk(e.x, e.z)) E("Ο εχθρός " + nm + " ξεκινά μέσα σε τοίχο ή εμπόδιο.");
    const ds = Math.hypot(e.x - L.spawn.x, e.z - L.spawn.z);
    if (ds < 10) E("Ο εχθρός " + nm + " ξεκινά " + ds.toFixed(1) + " μ. από τον παίκτη· θέλει τουλάχιστον 10.");
    (e.patrol || []).forEach((p) => !walk(p[0], p[1]) && E("Σημείο περιπολίας του " + nm + " στο (" + p + ") είναι μέσα σε τοίχο."));
    if (e.speed >= T.WALK && !(L.hides || []).length) E("Ο εχθρός " + nm + " είναι πιο γρήγορος από τον παίκτη και η πίστα δεν έχει κρυψώνες (hides).");
  });

  // 7. Κρύο: βγαίνει κάθε στόχος πριν παγώσει ο παίκτης;
  if (m.type === "cold" && m.drain > 0) {
    const act = new Set(),
      op = new Set();
    let prev = [L.spawn.x, L.spawn.z],
      worst = 0;
    for (const o of objs) {
      // after: τον στόχο που την ανάβει, until: εκείνον που τη σβήνει, again: εκείνον που την ξανανάβει
      const warm = (L.warm || []).filter((w) => (!w.after || act.has(w.after)) && (!w.until || !act.has(w.until) || (w.again && act.has(w.again))));
      if (!warm.length) {
        E("Στον στόχο «" + o.id + "» δεν υπάρχει καμία ζεστή ζώνη ακόμη.");
        break;
      }
      // χειρότερη περίπτωση: από την πιο κοντινή ζεστασιά ως τον στόχο και πίσω
      const r = T.dist(L, G, warm.map((w) => [w.x, w.z]), op),
        d = Math.max(...T.points(o).map((q) => {
          const c = T.cellOf(G, q.x, q.z);
          return c >= 0 ? r.D[c] : Infinity;
        }));
      if (isFinite(d)) {
        const far = Math.max(0, d - Math.min(...warm.map((w) => w.r))),
          lost = ((far * 2) / T.WALK) * m.drain;
        worst = Math.max(worst, lost);
        if (lost > 0.8) E("Κρύο: ο στόχος «" + o.id + "» απέχει " + far.toFixed(0) + " μ. από ζεστασιά· πήγαινε-έλα κοστίζει " + Math.round(lost * 100) + "% ζωή (όριο 80%).");
        else if (lost > 0.55) W("Κρύο: ο στόχος «" + o.id + "» κοστίζει " + Math.round(lost * 100) + "% ζωή πήγαινε-έλα· είναι στο όριο.");
      }
      act.add(o.id);
      if (o.gives) op.add(o.gives);

    }
    info.push("Κρύο: ο πιο απαιτητικός στόχος κοστίζει " + Math.round(worst * 100) + "% ζωή πήγαινε-έλα από τη ζεστασιά.");
    if (worst < 0.15) W("Κρύο: κανένας στόχος δεν κοστίζει πάνω από 15% ζωή· ο μηχανισμός δεν θα γίνει αισθητός.");
  }
  // 8. Θόρυβος: υπάρχει κάλυψη; νιώθει ο παίκτης τον μηχανισμό; μπορεί να περάσει σκυφτός;
  if (m.type === "noise" && m.hear > 0) {
    const ears = (L.enemies || []).filter((e) => e.kind === "listener"),
      pts = ears.flatMap((e) => (e.patrol || []).concat([[e.x, e.z]]));
    if (!ears.length) E("Θόρυβος: η πίστα δεν έχει εχθρό που ακούει (kind: listener).");
    if (!(L.cover || []).length) E("Θόρυβος: η πίστα δεν έχει κανένα σημείο κάλυψης (cover), π.χ. ατμό.");
    (L.cover || []).forEach((c) => !walk(c.x, c.z) && E("Η κάλυψη στο (" + c.x + ", " + c.z + ") είναι μέσα σε τοίχο ή εμπόδιο."));
    ears.forEach((e) => e.speed >= T.WALK && E("Θόρυβος: ο εχθρός που ακούει είναι πιο γρήγορος από τον παίκτη (" + e.speed + " μ./δευτ.)."));
    const near = (x, z) => Math.min(...pts.map((p) => Math.hypot(p[0] - x, p[1] - z)));
    if (pts.length) {
      objs.forEach((o) => T.points(o).some((q) => near(q.x, q.z) < m.hear * 0.2) && W("Θόρυβος: ο στόχος «" + o.id + "» είναι πάνω στην περιπολία· ακούγεται ακόμη και σκυφτός."));
      let all = 0,
        loud = 0;
      route.forEach((leg) => (leg.pts || []).forEach((p) => (all++, near(p[0], p[1]) < m.hear && loud++)));
      const pc = all ? Math.round((loud / all) * 100) : 0;
      info.push("Θόρυβος: στο " + pc + "% της διαδρομής ο παίκτης ακούγεται αν περπατά όρθιος.");
      if (pc < 10) W("Θόρυβος: μόνο το " + pc + "% της διαδρομής είναι κοντά σε εχθρό· ο μηχανισμός δεν θα γίνει αισθητός.");
      if (pc > 75) W("Θόρυβος: το " + pc + "% της διαδρομής είναι κοντά σε εχθρό· η πίστα θα παίζεται σχεδόν όλη σκυφτά.");
    }
  }
  // 9. Λεπτός πάγος: προλαβαίνει να αντιδράσει; νιώθει τον μηχανισμό; πατά κάπου ασφαλής ανά λίγα μέτρα;
  if (m.type === "ice") {
    const thin = (x, z) => T.thinAt(L, x, z);
    if (m.warn < 0.9) E("Πάγος: η προειδοποίηση κρατά " + m.warn + "″· θέλει τουλάχιστον 0,9″.");
    if (m.still < 2) E("Πάγος: η ακινησία τιμωρείται σε " + m.still + "″· δεν προλαβαίνει κανείς να σκεφτεί.");
    if (thin(L.spawn.x, L.spawn.z)) E("Πάγος: η αφετηρία είναι πάνω σε λεπτό πάγο.");
    objs.forEach((o) => T.points(o).forEach((q) => thin(q.x, q.z) && E("Πάγος: ο στόχος «" + o.id + "» είναι πάνω σε λεπτό πάγο· εκεί δεν μπορεί να σταθεί.")));
    (L.links || []).forEach((l) => [l.a, l.b].forEach((q) => thin(q.x, q.z) && E("Πάγος: η σκάλα «" + l.id + "» ξεκινά από λεπτό πάγο.")));
    let far = 0,
      on = 0,
      all = 0;
    route.forEach((leg) => {
      let run = 0;
      (leg.pts || []).forEach((p, i) => {
        all++;
        if (thin(p[0], p[1])) on++, (run += i ? Math.hypot(p[0] - leg.pts[i - 1][0], p[1] - leg.pts[i - 1][1]) : 0);
        else run = 0;
        far = Math.max(far, run);
      });
    });
    info.push("Πάγος: " + Math.round((100 * on) / Math.max(1, all)) + "% της πιο σύντομης διαδρομής είναι λεπτός πάγος, το μακρύτερο κομμάτι " + far.toFixed(0) + " μ.");
    if (!on) W("Πάγος: η διαδρομή δεν περνά από λεπτό πάγο· ο μηχανισμός δεν θα γίνει αισθητός.");
    if (far > 14) W("Πάγος: " + far.toFixed(0) + " μ. χωρίς ασφαλές σημείο· θέλει ένα νησί στη μέση.");
  }
  if (m.type === "timer") {
    const need = total / T.WALK;
    if (need > m.limit * 0.8) E("Χρόνος: μόνο το βάδισμα θέλει " + need.toFixed(0) + "″ από τα " + m.limit + "″· δεν μένει περιθώριο.");
  }
  return { err, warn, info, route, G };
}

if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.log("Χρήση: node tools/level-check.js levels/<πίστα>.json [...]");
    process.exit(2);
  }
  let bad = 0;
  for (const f of files) {
    let L;
    try {
      L = T.load(f);
    } catch (e) {
      console.log("✗ " + f + ": δεν διαβάζεται (" + e.message + ")");
      bad++;
      continue;
    }
    const r = check(L);
    console.log((r.err.length ? "✗ " : "✓ ") + f + " — " + (L.name || "?") + ": " + r.err.length + " σφάλματα, " + r.warn.length + " προειδοποιήσεις");
    r.err.forEach((m) => console.log("   ΣΦΑΛΜΑ  " + m));
    r.warn.forEach((m) => console.log("   προσοχή " + m));
    r.info.forEach((m) => console.log("   · " + m));
    if (r.err.length) bad++;
  }
  process.exit(bad ? 1 : 0);
}
module.exports = { check };
