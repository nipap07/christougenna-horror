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
    ob(x, -4.4 - (i === 1 ? 0.25 : 0), 0.46, 0.46, false, 0.5);
    ob(x, -1.6 + (i === 2 ? 0.2 : 0), 0.46, 0.46, false, 0.5);
  });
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
    [1, 15, 12.28, 2.02, () => 3.01, 0.33], // η πόρτα του πάνω διαδρόμου, ανοιχτή στον τοίχο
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
  function tick(dt) {
    leafs(lvl === "up" ? 1 : 0);
    const m = 5 * dt;
    if (lvl === "down") {
      if (PL.z > 7.3 && jy < 2.5) PL.z = ease(PL.z, 7.3, m);
    } else if (!onR && jy < 0.5) {
      // απόσταση από την κουπαστή· με άλμα περνιέται, όπως πριν
      if (PL.x < -12.6 && PL.z < 8.2) PL.x = ease(PL.x, Math.min(PL.x, -13.05), m);
      else if (PL.x > -12.9 && PL.x < 14.4) PL.z = ease(PL.z, Math.max(PL.z, 8.5), m);
    }
  }
  return { tick, LEAF };
})();
