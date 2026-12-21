// Ο Παρατηρητής: δεύτερη σκοτεινή φιγούρα, στο ύφος του Στρατηγού (εμφάνιση "shade" στο
// js/02c-npc.js). Δεν κυνηγά και δεν κάνει ζημιά: εμφανίζεται κάθε τόσο ακίνητος σε μια γωνιά
// του χολ, κοιτάζει τον παίκτη, και χάνεται μόλις εκείνος πλησιάσει ή περάσουν λίγα δευτερόλεπτα.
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
  const W = { g, q, on: false, t: 0, next: 18, min: 28, max: 50 };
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
    if (typeof snd === "function") snd(46, 1.4, "sine", 0.22, -6);
    return true;
  };
  W.tick = function (dt) {
    // μόνο μέσα στο χολ, την ώρα του κανονικού παιχνιδιού
    const hall = state === "play" && !INT.on && !PRI.on && PL.z > ZN && PL.z < 15 && Math.abs(PL.x) < 15;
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
    // γυρίζει αργά το κεφάλι του προς τον παίκτη
    const a = Math.atan2(PL.x - g.position.x, PL.z - g.position.z);
    let d = a - g.rotation.y;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    g.rotation.y += d * Math.min(1, dt * 1.5);
    if (W.t > 10 || Math.hypot(PL.x - g.position.x, PL.z - g.position.z) < 7) hide();
  };
  return W;
})();
