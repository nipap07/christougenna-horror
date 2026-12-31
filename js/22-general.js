{
  [
    [-12, -42],
    [10, -48],
    [-8, -62],
    [12, -64],
  ].forEach((p) => {
    const l = new THREE.PointLight(0xffe6b8, 1.5, 26, 1.4);
    l.position.set(p[0], 5.4, p[1]);
    scene.add(l);
  });
  const pl = new THREE.PointLight(0xfff2d8, 2.2, 16, 1.3);
  pl.position.set(-15.5, 3.4, -52);
  scene.add(pl);
}

const GN = { sees: false, lost: 0, target: null, cd: 0 };
function gDlg(n, t) {
  if (typeof GUIDE !== "undefined" && GUIDE.on) return void GUIDE.say("General: " + t);
  let d = document.getElementById("gdlg");
  if (!d) {
    d = document.createElement("div");
    d.id = "gdlg";
    document.body.appendChild(d);
  }
  d.innerHTML =
    "<b>" + n + "</b><p>" + t + "</p>";
  d.style.display = "block";
  clearTimeout(gDlg.t);
  gDlg.t = setTimeout(() => {
    d.style.display = "none";
  }, 4200);
}
// Πόσα από τα έξι τέρατα έχουν μπει στην ιστορία ως τώρα: δύο στην αρχή, όλα όταν βρεις το εργαστήριο.
const THREAT = () => 2 + [7, 8, 11, 14].filter((s) => TK.s >= s).length;
// Ποτέ όλα μαζί: το πιο καινούργιο έρχεται πρώτο και τα άλλα ακολουθούν ένα ένα, όλο και πιο γρήγορα όσο προχωράς.
const SUM = { q: [], t: 0, gd: false };
function summon(n, gd) {
  const T = THREAT();
  SUM.q = [];
  for (let k = T - 1; k >= 0 && SUM.q.length < n; k--) if (!AW.some((f) => f.k === k)) SUM.q.push(k);
  SUM.gd = gd;
  arrive();
}
function arrive() {
  if (!SUM.q.length) return;
  const c = SUM.gd ? santa.position : PL,
    look = cam.getWorldDirection(new THREE.Vector3());
  let x, z, far, front;
  // γύρω από τον Στρατηγό (ή γύρω από σένα, αν ξύπνησαν μόνα τους), πίσω από την πλάτη σου ή μακριά
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * 6.283,
      r = SUM.gd ? 6 + Math.random() * 7 : 16;
    x = clamp(c.x + Math.cos(a) * r, -13, 13);
    z = clamp(c.z + Math.sin(a) * r, ZN + 2, 7);
    far = Math.hypot(PL.x - x, PL.z - z);
    front = ((x - PL.x) * look.x + (z - PL.z) * look.z) / (far || 1) > 0.4;
    if (far > (front ? 11 : 6.5) && evzObs(x, z) < 0.1) break;
  }
  const f = HALL.mk(SUM.q.shift(), x, z);
  f.gd = SUM.gd;
  f.vt = 0.1;
  AW.push(f);
  SUM.t = 9 - THREAT();
}
function summonTick(dt) {
  if (SUM.q.length && (SUM.t -= dt) <= 0) arrive();
}
function callEvz() {
  if (GN.cd > 0) return;
  GN.cd = 1;
  setTimeout(() => {
    GN.cd = 0;
  }, 25000);
  gDlg("GENERAL", "Guards! An intruder in the house! To me, all of you!");
  summon(THREAT(), true);
  awT = Math.max(awT, 40);
  noise(0.8, 0.5);
  snd(60, 1, "sawtooth", 0.4, -30);
}
// Τα τέρατα δεν περνούν μέσα από έπιπλα: τα χαμηλά (καναπέδες, τραπέζια, κουτιά) τα πηδούν και
// τα ψηλά (βιβλιοθήκες, κολόνες) τα παρακάμπτουν. Τα εμπόδια είναι τα ίδια που σταματούν τον ήρωα (OB).
function evzObs(x, z) {
  let h = 0;
  for (const o of OB)
    if (!o[4] && Math.abs(x - o[0]) < o[2] - 0.15 && Math.abs(z - o[1]) < o[3] - 0.15)
      h = Math.max(h, o[5]);
  return h;
}
function evzMove(f, dx, dz, dd, sp, dt) {
  const g = f.g,
    ux = dx / dd,
    uz = dz / dd,
    TALL = 2.2,
    tall = (x, z) => evzObs(x, z) >= TALL;
  let nx = g.position.x + ux * sp * dt,
    nz = g.position.z + uz * sp * dt;
  if (tall(nx, nz)) {
    // Ψηλό εμπόδιο μπροστά: περπατά κατά μήκος της πλευράς που τον σταμάτησε, πάντα με το ίδιο χέρι προς αυτήν, ώσπου να
    // το περάσει. (Παλιά η πλευρά έβγαινε από την κατεύθυνσή του, και σε λοξό δρόμο πηγαινοερχόταν μπροστά σε ένα ράφι.)
    f.sd = f.sd || (Math.random() < 0.5 ? 1 : -1);
    const px = g.position.x,
      pz = g.position.z,
      bx = tall(nx, pz),
      bz = tall(px, nz),
      onX = bx === bz ? Math.abs(ux) > Math.abs(uz) : bx; // η πλευρά κοιτάζει κατά τον άξονα x
    if (!bx && !bz) onX ? (nz = pz) : (nx = px); // ακριβώς στη γωνία
    else {
      nx = px + (onX ? 0 : f.sd * Math.sign(uz) * sp * dt);
      nz = pz + (onX ? -f.sd * Math.sign(ux) * sp * dt : 0);
    }
    if (tall(nx, nz)) {
      f.sd = -f.sd;
      nx = g.position.x;
      nz = g.position.z;
    }
  }
  {
    // η στοίβα με τα κουτιά: γύρω της, όχι μέσα από αυτήν
    const tx = nx - TX,
      tz = nz - TZ;
    if (Math.hypot(tx, tz) < 4.1) {
      f.ld = f.ld || (tx * uz - tz * ux >= 0 ? 1 : -1);
      const a = Math.atan2(tz, tx) - (f.ld * sp * dt) / 4.1;
      nx = TX + Math.cos(a) * 4.1;
      nz = TZ + Math.sin(a) * 4.1;
    } else f.ld = 0;
  }
  g.position.x = nx;
  g.position.z = nz;
  const here = evzObs(nx, nz),
    ahead = evzObs(nx + ux * 0.9, nz + uz * 0.9),
    top = Math.max(here < TALL ? here : 0, ahead < TALL ? ahead : 0),
    want = top > 0 ? top + 0.3 : 0;
  g.position.y += (want - g.position.y) * Math.min(1, dt * (want > g.position.y ? 9 : 6));
}
function evzStep(f, i, dt) {
  const T = GN.target;
  if (T && st === "chase") {
    const R = 1 + (i % 4) * 0.6,
      gp = f.g.position;
    let tx = T[0] + Math.cos(i * 2.4) * R,
      tz = T[1] + Math.sin(i * 2.4) * R;
    if (gp.z < ZN !== tz < ZN) {
      // ο τοίχος ανάμεσα σε χολ και εργαστήριο περνιέται μόνο από την πόρτα (x = 9)
      const s = gp.z < ZN ? -1 : 1;
      tz = ZN + (Math.abs(gp.x - 9) > 0.65 ? s : -s) * 1.6;
      tx = 9;
    }
    const dx = tx - f.g.position.x,
      dz = tz - f.g.position.z,
      dd = Math.hypot(dx, dz);
    if (dd > 0.6) {
      f.g.rotation.y = Math.atan2(dx, dz);
      evzMove(f, dx, dz, dd, 2.25 + 0.1 * THREAT(), dt); // 2,45 στην αρχή, 2,85 στο τέλος
    }
  }
  if (
    state === "play" &&
    Math.hypot(PL.x - f.g.position.x, PL.z - f.g.position.z) < 1.4 &&
    lvl === "down" &&
    !climb &&
    !cPipe &&
    PL.y < 2.5 &&
    !POW.safe(f.g) &&
    !POW.caught(f.g)
  )
    finish(false);
}
