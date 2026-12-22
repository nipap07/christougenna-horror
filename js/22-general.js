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

{
  const k = tree.userData.keep;
  tree.children.slice().forEach((c) => {
    if (!c.isLight && k && !k.has(c)) tree.remove(c);
  });
}

const GN = { sees: false, lost: 0, target: null, cd: 0 };
function gDlg(n, t) {
  if (typeof GUIDE !== "undefined" && GUIDE.on) return void GUIDE.say("General: " + t);
  let d = document.getElementById("gdlg");
  if (!d) {
    d = document.createElement("div");
    d.id = "gdlg";
    d.style.cssText =
      "position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;width:min(560px,calc(84 * var(--vw)));padding:10px 16px 12px;background:rgba(10,4,6,.86);border:1px solid #d9b25a;border-radius:8px;color:#f3e6c4;font:1rem Georgia,serif;pointer-events:none;display:none;box-shadow:0 0 18px #000";
    document.body.appendChild(d);
  }
  d.innerHTML =
    '<b style="color:#d9b25a;letter-spacing:.1em;font-size:.8rem">' + n + "</b><br>" + t;
  d.style.display = "block";
  clearTimeout(gDlg.t);
  gDlg.t = setTimeout(() => {
    d.style.display = "none";
  }, 4200);
}
function callEvz() {
  if (GN.cd > 0) return;
  GN.cd = 1;
  setTimeout(() => {
    GN.cd = 0;
  }, 25000);
  gDlg("GENERAL", "Evzones! An intruder in the house! To me, all of you!");
  try {
    speak("GENERAL", "Evzones! An intruder in the house! To me!");
  } catch (e) {}
  if (AW.filter((f) => f.gd).length < 10)
    for (let i = 0; i < 10; i++) {
      // γύρω από τον Στρατηγό, αλλά ποτέ πάνω στον παίκτη (τουλάχιστον 5 μ. μακριά του)
      let x,
        z,
        k = 0;
      do {
        const a = Math.random() * 6.283,
          rad = 6 + Math.random() * 7;
        x = clamp(santa.position.x + Math.cos(a) * rad, -13, 13);
        z = clamp(santa.position.z + Math.sin(a) * rad, ZN + 2, 7);
      } while (Math.hypot(PL.x - x, PL.z - z) < 5 && ++k < 30);
      const f = HALL.mk(i % 3, x, z);
      f.gd = true;
      AW.push(f);
    }
  awT = Math.max(awT, 40);
  noise(0.8, 0.5);
  snd(60, 1, "sawtooth", 0.4, -30);
}
// Οι τσολιάδες δεν περνούν μέσα από έπιπλα: τα χαμηλά (καναπέδες, τραπέζια, κουτιά) τα πηδούν και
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
    // Ψηλό εμπόδιο μπροστά: πλάγιο βήμα κατά μήκος του, πάντα προς την ίδια πλευρά, μέχρι να το περάσει.
    f.sd = f.sd || (Math.random() < 0.5 ? 1 : -1);
    const alongX = Math.abs(uz) >= Math.abs(ux);
    nx = g.position.x + (alongX ? f.sd * sp * dt : 0);
    nz = g.position.z + (alongX ? 0 : f.sd * sp * dt);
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
      f.j.rotation.x = Math.abs(Math.sin(performance.now() / 300 + i)) * 0.9;
      evzMove(f, dx, dz, dd, 2.7, dt);
    }
  }
  if (
    state === "play" &&
    Math.hypot(PL.x - f.g.position.x, PL.z - f.g.position.z) < 1.4 &&
    lvl === "down" &&
    !climb &&
    !cPipe &&
    PL.y < 2.5
  )
    finish(false);
}
