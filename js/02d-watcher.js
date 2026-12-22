// Η Σκιά: δεύτερος εχθρός, στο ύφος του Στρατηγού (εμφάνιση "shade" στο js/02c-npc.js).
// Εμφανίζεται κάθε τόσο σε μια γωνιά του χολ, κοιτάζει τον παίκτη για λίγο και μετά τον κυνηγά.
// Είναι πιο αργή από τον παίκτη που περπατά όρθιος· αν τον φτάσει, του παίρνει το ένα τέταρτο της
// ζωής και χάνεται. Δεν ανεβαίνει σκάλες: όποιος είναι ψηλά (εξέδρα, πάνω όροφος) είναι ασφαλής.
const WATCH = (() => {
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);
  const q = { g, nc: {}, k: 0, shade: true };
  NPCQ.push(q);
  // σημεία του ισογείου μακριά από έπιπλα και από τη στοίβα με τα κουτιά
  const SPOTS = [
    [-11, -29], [11, -29], [-11, -9], [11, -9], [-7, 3], [7, 3], [0, -31],
  ];
  const W = { g, q, on: false, t: 0, next: 18, min: 28, max: 50, sp: 2.7, hit: 0.25, lap: 0 };
  const hide = () => {
    g.visible = false;
    W.on = false;
    W.next = W.min + Math.random() * (W.max - W.min);
  };
  W.show = function () {
    // διαλέγει σημείο σε απόσταση 11–26 μ. από τον παίκτη
    const ok = SPOTS.filter((s) => {
      const d = Math.hypot(s[0] - PL.x, s[1] - PL.z);
      return d > 11 && d < 26;
    });
    if (!ok.length) return false;
    const s = ok[Math.floor(Math.random() * ok.length)];
    g.position.set(s[0], 0, s[1]);
    g.rotation.y = Math.atan2(PL.x - s[0], PL.z - s[1]);
    g.visible = true;
    W.on = true;
    W.t = 0;
    W.lap = 0;
    if (typeof snd === "function") snd(46, 1.4, "sine", 0.22, -6);
    return true;
  };
  W.tick = function (dt) {
    // μόνο μέσα στο χολ, την ώρα του κανονικού παιχνιδιού
    const hall = state === "play" && !INT.on && !PRI.on && PL.z > ZN && PL.z < 15 && Math.abs(PL.x) < 15;
    if (state === "paused") return; // στην παύση μένει εκεί που είναι
    if (!hall) {
      if (W.on) hide();
      return;
    }
    if (!W.on) {
      W.next -= dt;
      if (W.next <= 0 && !W.show()) W.next = 5;
      return;
    }
    W.t += dt;
    const p = g.position,
      dx = PL.x - p.x,
      dz = PL.z - p.z,
      d = Math.hypot(dx, dz),
      low = PL.y < 2.5; // ο παίκτης είναι στο πάτωμα του ισογείου
    let tx = dx,
      tz = dz;
    if (W.t > 2.5 && low && d > 0.9) {
      // γύρω από τη στοίβα με τα κουτιά: αν ο δρόμος περνά από μέσα της, την παρακάμπτει κυκλικά
      const R = 4.4,
        ox = p.x - TX,
        oz = p.z - TZ,
        u = Math.max(0, Math.min(1, -(ox * dx + oz * dz) / (d * d || 1)));
      if (Math.hypot(ox + dx * u, oz + dz * u) < R) {
        if (!W.lap) W.lap = ox * dz - oz * dx >= 0 ? 1 : -1;
        const a = Math.atan2(oz, ox) + W.lap * 0.6;
        tx = TX + Math.cos(a) * (R + 0.3) - p.x;
        tz = TZ + Math.sin(a) * (R + 0.3) - p.z;
      } else W.lap = 0;
      const tl = Math.hypot(tx, tz) || 1;
      p.x = Math.max(-14, Math.min(14, p.x + (tx / tl) * W.sp * dt));
      p.z = Math.max(ZN + 1, Math.min(14, p.z + (tz / tl) * W.sp * dt));
    }
    // κοιτάζει πάντα τον παίκτη (ή προς τα εκεί που πηγαίνει)
    let da = Math.atan2(tx, tz) - g.rotation.y;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    g.rotation.y += da * Math.min(1, dt * 3);
    if (low && d < 1.2 && W.t > 2.5) {
      // τον έφτασε: παίρνει ζωή και χάνεται
      hurt = Math.min(1, hurt + W.hit);
      if (typeof snd === "function") snd(55, 0.7, "sawtooth", 0.5, -30);
      hide();
      if (hurt >= 0.999) {
        hurt = 1;
        hud();
        finish(false);
      } else if (typeof hud === "function") hud();
      return;
    }
    if (W.t > 22) hide();
  };
  return W;
})();
