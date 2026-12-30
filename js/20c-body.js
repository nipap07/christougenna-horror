// Το σώμα του παίκτη δεν μπαίνει ούτε λίγο μέσα σε τοίχο, σκάλα, πόρτα ή έπιπλο.
//
// Κάθε χώρος έχει τα δικά του όρια κίνησης (js/10, js/15, js/19, js/20b, js/31) και τα ορθογώνια εμπόδια του OB.
// Εδώ μπαίνουν όσα δεν είναι ίσια κουτιά: φύλλα πόρτας που ανοίγουν, και ό,τι έλειπε. Δοκιμή ότι οι τοίχοι κρατούν
// και ότι κανένα πέρασμα δεν έκλεισε: tools/sim/body.test.js.
const BODY = (() => {
  // ---- Εμπόδια που έλειπαν ----
  // σκάλες του ισογείου
  LAD.F.forEach((x) => ob(x, 7.62, 0.64, 0.1));
  // καρέκλες της τραπεζαρίας (js/05-hall-furniture.js)
  [6, 8, 10].forEach((x, i) => {
    ob(x, -4.4 - (i === 1 ? 0.25 : 0), 0.46, 0.46, false, 1.3);
    ob(x, -1.6 + (i === 2 ? 0.2 : 0), 0.46, 0.46, false, 1.3); // η πλάτη της καρέκλας δεν αφήνει να ανέβεις
  });
  // οι σκάλες του ορόφου
  LAD.S.forEach((x) => ob(x, 14.75, 0.6, 0.5, true));
  ob(-14.75, 5.85, 0.5, 0.6, true);
  // οι βάσεις δίπλα στην εξώπορτα, στον όροφο
  [-1.2, 1.15].forEach((x) => ob(x, 14.5, 0.46, 0.3, true));

  // σύνεργα γύρω από τον φούρνο, ρολά και σκουπίδια στο πάτωμα του εργαστηρίου
  [
    [17.2, -53.3, 1.0, 0.6, 1.6],
    [18.1, -50.5, 0.8, 0.2, 0.5],
    [-12.9, -49.0, 0.6, 0.25, 0.5],
    [-7.3, -45.7, 0.25, 0.4, 0.5],
  ].forEach((q) => ob(q[0], q[1], q[2], q[3], false, q[4]));

  // ---- Φύλλα πόρτας: ευθύγραμμα τμήματα [όροφος, x, z μεντεσέ, μήκος, γωνία()] ----
  const LEAF = [
    [0, hdoor.position.x, hdoor.position.z, 1.8, () => hdoor.rotation.y - Math.PI / 2, 0.33],
    [0, wdoor.position.x, wdoor.position.z, 1, () => wdoor.rotation.y, 0.25],
    [1, 14.95, 12.46, 1.8, () => 3.0, 0.4], // η πόρτα του πάνω διαδρόμου, ανοιχτή στον τοίχο
  ];
  ROOMS.forEach((r) => LEAF.push([1, r.g.position.x, r.g.position.z, 1, () => r.g.rotation.y, 0.25]));
  CAGES.forEach((d) => LEAF.push([0, d.position.x, d.position.z, d.userData.len, () => d.rotation.y, 0.33]));

  // σπρώχνει το σημείο έξω από ένα φύλλο
  function leafs(up) {
    for (const f of LEAF) {
      if (f[0] !== up) continue;
      const dx = PL.x - f[1],
        dz = PL.z - f[2],
        l = Math.abs(f[3]);
      if (dx * dx + dz * dz > (l + 1) * (l + 1)) continue;
      const a = f[4](),
        s = Math.sign(f[3]),
        ux = Math.cos(a) * s,
        uz = -Math.sin(a) * s,
        t = clamp(dx * ux + dz * uz, 0, l),
        ex = dx - ux * t,
        ez = dz - uz * t,
        d = Math.hypot(ex, ez);
      if (d < f[5] && d > 1e-4) {
        PL.x += (ex / d) * (f[5] - d);
        PL.z += (ez / d) * (f[5] - d);
      }
    }
  }
  const ease = (v, to, m) => v + clamp(to - v, -m, m);
  // Κάθε καρέ στο σπίτι, όταν ο παίκτης πατά στο πάτωμα: και ακίνητος, γιατί μια πόρτα μπορεί να ανοίξει πάνω του.
  let stuck = 0;
  function tick(dt) {
    leafs(lvl === "up" ? 1 : 0);
    // Δίχτυ ασφαλείας: όποιος βρεθεί εκεί που δεν χωρά (έπεσε από την άκρη ενός επίπλου, τον έσπρωξε μια πόρτα), βγαίνει ήρεμα
    // στο κοντινότερο ελεύθερο σημείο. Αν δεν υπάρχει κανένα κοντά, ανεβαίνει πάνω στο έπιπλο.
    if (onR || slipOut(homeFree, dt)) stuck = 0;
    else if ((stuck += dt) > 0.35) {
      const o = OB.find((q) => !!q[4] === (lvl === "up") && jy < q[5] - 0.05 && Math.abs(PL.x - q[0]) < q[2] && Math.abs(PL.z - q[1]) < q[3]);
      if (o && o[5] < 2) (jy = o[5] + 0.01), (vy = stuck = 0);
    }
    const m = 5 * dt;
    if (lvl === "down") {
      if (PL.z > 7.3 && jy < 2.5) PL.z = ease(PL.z, 7.3, m);
    } else if (!onR && jy < 0.5) {
      // απόσταση από την κουπαστή· με άλμα περνιέται, όπως πριν
      if (PL.x < -12.6 && PL.z < 8.2) PL.x = ease(PL.x, Math.min(PL.x, -13.05), m);
      else if (PL.x > -12.9 && PL.x < 14.4) PL.z = ease(PL.z, Math.max(PL.z, 8.5), m);
    }
  }
  // ---- Άνθρωποι και τέρατα ----
  // Κανείς δεν περνά μέσα από άλλον. Στους ανθρώπους ο παίκτης σταματά ή γλιστρά γύρω τους· όσοι μπορούν να κινηθούν
  // κάνουν λίγο στην άκρη, για να μην κλείνουν μια πόρτα. Τα τέρατα και οι φρουροί δεν τον εγκλωβίζουν: μένουν αυτοί
  // σε απόσταση ενός σώματος. Όλοι οι χαρακτήρες περνούν από το NPCQ (js/02-characters.js).
  const R = 0.66,
    was = new THREE.Vector3(),
    w = new THREE.Vector3();
  let had = false;
  const shown = (g) => {
    for (let p = g; p; p = p.parent) if (!p.visible) return false;
    return true;
  };
  // μπορεί να σταθεί κάποιος εδώ;
  const free = (x, z) => {
    if (typeof LVL !== "undefined" && LVL.on) return LVL.walk(x, z - 400, 0.3);
    if (PRI.on) return prOK(x, z, 0.3) && !prBlk(x, z);
    if (INT.on) return true;
    if (lvl !== "down" || evzObs(x, z)) return false;
    if (z < ZN - 0.6) return x > -19.3 && x < 19.3 && z > -69.5; // εργαστήριο
    if (z < ZN + 0.7) return Math.abs(x - 9) < 0.2; // η πόρτα του
    if (x < -14.3) return x < -15.6 ? z > -11.4 && z < -4.6 : z > -8.6 && z < -7.5; // αίθουσα των τεράτων
    return x < 14.3 && z < 7.3;
  };
  function people(dt) {
    const step = had ? Math.hypot(PL.x - was.x, PL.z - was.z) : 9;
    if (!climb && !cPipe && !TLK.on && !INT.enter && step < 0.6) {
      for (const q of NPCQ) {
        const g = q.g;
        if (g === player || !g.parent || !g.visible || Math.abs(g.rotation.x) > 0.6) continue;
        const P = g.parent === scene ? g.position : g.getWorldPosition(w),
          px = P.x,
          pz = P.z;
        let dx = PL.x - px,
          dz = PL.z - pz,
          d = Math.hypot(dx, dz);
        if (d >= R || d < 1e-3 || Math.abs(PL.y - P.y) > 1.2 || !shown(g)) continue;
        const foe = !!q.nc || g === santa,
          e = elves.find((o) => o.g === g);
        if (foe || (e && !e.dead)) {
          // τραβιέται πίσω: το τέρας αμέσως, ο εργάτης ήρεμα
          const m = foe ? R - d : Math.min(R - d, 2.2 * dt),
            x = px - (dx / d) * m,
            z = pz - (dz / d) * m;
          if (g.parent === scene && free(x, z)) {
            g.position.x = x;
            g.position.z = z;
          }
          if (foe) continue;
        }
        // δεν πλησιάζει περισσότερο απ' όσο ήταν στο προηγούμενο καρέ
        const d0 = Math.min(R, Math.hypot(was.x - px, was.z - pz));
        if (d < d0) {
          const x = px + (dx / d) * d0,
            z = pz + (dz / d) * d0;
          // στους ορόφους και στα στενά, όπου ο τοίχος είναι δίπλα, μένει απλώς εκεί που ήταν
          if (free(x, z)) (PL.x = x), (PL.z = z);
          else (PL.x = was.x), (PL.z = was.z);
        }
      }
    }
    was.copy(PL);
    had = true;
  }
  return { tick, people, LEAF, free, leafs };
})();
