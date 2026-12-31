// Ο ΦΥΛΑΚΑΣ (ιδέα του Πέτρου, 30/12): αφού διώξει τους κακούς, ο Θάνατος δεν χάνεται. Μένει δίπλα στον παίκτη ώσπου να ξανάρθουν.
//
//   GUARD.start(x, y, z, real)   τον παραλαμβάνει τη στιγμή που βγαίνει (js/34-powers.js)· real: το αληθινό σώμα, όχι η σιλουέτα
//   GUARD.step(dt)               κάθε καρέ, αφού κινηθεί ο παίκτης και πριν από την κάμερα (js/10-main-loop.js)
//   GUARD.hide()  GUARD.stop()   χάνεται στη στιγμή: παύση, σκηνή / τέλος της δύναμης ή του χώρου
//   GUARD.spot(x, z, yaw)        πρώτη θέση για την κλήση: με χώρο γύρω του, έξω από τον παίκτη και από τη γραμμή της κάμερας
//   GUARD.mode                   "" | "cmd" βγαίνει και διατάζει | "on" φυλάει | "out" διαλύεται | "away" περιμένει χώρο | "end" φεύγει | "sil" σιλουέτα
//
// ΘΕΣΗ: ορίζεται ως προς την κάμερα (αυτή στέκεται πίσω και 0,8 δεξιά από τον ήρωα), για να φαίνεται ολόκληρος χωρίς να κρύβει
// τον δρόμο. Καλύτερη: μπροστά αριστερά. Σε στενό χώρο πάει πιο μπροστά ή πιο κοντά. Ποτέ ανάμεσα στην κάμερα και στον παίκτη: από εκεί γεμίζει την οθόνη. Αν δεν χωρά πουθενά, γίνεται καπνός.
// ΣΩΜΑ: ο παίκτης δεν περνά από μέσα του. Αν όμως τον σπρώξει, ο Θάνατος γλιστρά στο πλάι· αν δεν έχει πού, διαλύεται σε κλάσμα
// του δευτερολέπτου. Έτσι δεν κλείνει ποτέ πόρτα, διάδρομο ή γωνία.
// ΚΟΣΤΟΣ: κάθε καρέ μόνο αριθμοί, χωρίς καινούργια αντικείμενα. Οι έλεγχοι του χώρου γίνονται δέκα φορές το δευτερόλεπτο, ένας ακόμη μπροστά του είκοσι,
// οι ακτίνες για το ταβάνι δύο.
// Δοκιμή: tools/sim/powers.test.js φύλακας
const GUARD = (() => {
  const hyp = Math.hypot,
    OZ = 400,
    R = 0.9, // τόσο κοντά φτάνει ο παίκτης: μισό σώμα ο ένας, μισό ράσο ο άλλος
    FAR = 4.2, // πιο μακριά από αυτό δεν τρέχει πίσω του: διαλύεται και ξαναβγαίνει δίπλα
    // [δεξιά, μπροστά, πόσο την αποφεύγει]
    SLOT = [[-1.55, 0.75, 0], [-1.65, 0, 0.35], [2, 0.55, 0.6], [1.8, -0.1, 0.9], [-1.15, 0.45, 1], [-1.05, 1.6, 1.1], [-1.55, -0.6, 1.4], [-2.25, 0.4, 1.3], [2.1, -0.55, 1.5], [-0.75, 2.05, 1.6]],
    G = { on: false, mode: "", solid: false, real: false, x: 0, y: 0, z: 0, yaw: 0, slot: -1, push: 0, R, SLOT, log: { out: 0, push: 0 } };
  let t = 0, tick = 0, tFit = 0, tBest = 0, bad = 0, wait = 0, cover = 0, vx = 0, vz = 0, pvx = 0, pvz = 0, ox = 0, oz = 0, // ox, oz: ο παίκτης στο προηγούμενο καρέ
    hx = 0, hz = 1, yT = 0, yx = 0, yz = 0, avoid = 0, ready = 0, outT = 0, feel = 0, last = -1;

  // ---- Χώρος ----
  // Χωρά ο Θάνατος στο (x, z); m: πόσο μακριά από τοίχους και έπιπλα
  const leaf = (x, z, m) => {
    const up = lvl === "up" ? 1 : 0;
    for (const f of BODY.LEAF) {
      if (f[0] !== up) continue;
      const l = Math.abs(f[3]), s = Math.sign(f[3]), dx = x - f[1], dz = z - f[2];
      if (dx * dx + dz * dz > (l + 1) * (l + 1)) continue;
      const a = f[4](), ux = Math.cos(a) * s, uz = -Math.sin(a) * s, k = clamp(dx * ux + dz * uz, 0, l);
      if (hyp(dx - ux * k, dz - uz * k) < m) return true;
    }
    return false;
  };
  const home1 = (x, z) => homeFree(x, z, 0) && (lvl === "up" || BODY.free(x, z));
  const free = (G.free = (x, z, m = 0.5) => {
    if (LVL.on) return LVL.body(x, z - OZ) && LVL.walk(x, z - OZ, m);
    if (PRI.on) {
      if (!prOK(x, z, m) || PRI.cells.hit(x, z, m)) return false;
      for (const o of PRI.ob) if (Math.abs(x - o[0]) < o[2] + m && Math.abs(z - o[1]) < o[3] + m) return false;
      return true;
    }
    if (INT.on) return false;
    // στο σπίτι τα όρια έχουν ήδη μέσα τους το σώμα του παίκτη (0,35)
    const e = Math.max(0, m - 0.32);
    return home1(x, z) && (e < 0.02 || (home1(x + e, z) && home1(x - e, z) && home1(x, z + e) && home1(x, z - e))) && !leaf(x, z, m);
  });
  const line = (ax, az, bx, bz) => {
    const d = hyp(bx - ax, bz - az);
    for (let s = 0.4; s < d; s += 0.35) if (!free(ax + ((bx - ax) * s) / d, az + ((bz - az) * s) / d)) return false;
    return true;
  };
  // Χωρά ο παίκτης στο (x, z); Οι ίδιοι κανόνες που σταματούν το βάδισμά του
  const his = (x, z) => {
    if (LVL.on) return LVL.body(x, z - OZ) || (!LVL.body(ox, oz - OZ) && LVL.walk(x, z - OZ, 0.35));
    if (PRI.on) return prOK(x, z, 0.3) && !prBlk(x, z, 0.3);
    return homeFree(x, z);
  };
  // άνθρωπος ή τέρας πάνω στο σημείο
  const crowd = (G.crowd = (x, z, r) => {
    for (const q of NPCQ) {
      const g = q.g;
      if (g === player || !g.visible || g.parent !== scene) continue;
      if (Math.abs(g.position.x - x) < r && Math.abs(g.position.z - z) < r && Math.abs(g.position.y - G.y) < 1.5) return true;
    }
    return false;
  });
  // απόσταση του (x, z) από το ευθύγραμμο τμήμα a ➜ b
  const seg = (x, z, ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, k = l ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0;
    return hyp(x - ax - dx * k, z - az - dz * k);
  };
  // Μπροστά σε πόρτα, σκάλα, ή στον στόχο της αποστολής δεν στέκεται ποτέ
  const near = (x, z, a, b, r) => Math.abs(x - a) < r && Math.abs(z - b) < r;
  const blocks = (x, z) => {
    for (const q of LVL.on ? LVL.lint : LINTELS) {
      if (Math.abs(G.y - q[5]) > 1.5) continue;
      const p = q[0] === "x" ? x : z, a = q[0] === "x" ? z : x;
      if (Math.abs(p - q[1]) < 1.25 && a > q[2] - 0.35 && a < q[3] + 0.35) return true;
    }
    if (LVL.on) {
      if (LVL.d.links) for (const q of LVL.d.links) if (near(x, z, q.a.x, q.a.z + OZ, 1.2) || near(x, z, q.b.x, q.b.z + OZ, 1.2)) return true;
    } else if (!PRI.on) {
      if (lvl === "up") {
        for (const q of LAD.S) if (near(x, z, q, 14.3, 1.1)) return true;
        for (const q of LAD.F) if (near(x, z, q, 8.7, 1.1)) return true;
      } else for (const q of LAD.F) if (near(x, z, q, 7.2, 1.1)) return true;
    }
    if (GUIDE.grp) {
      const g = GUIDE.grp.position, c = cam.position, d = hyp(g.x - x, g.z - z);
      if (d < 1.3 || (d < 26 && hyp(g.x - c.x, g.z - c.z) > 1 && seg(x, z, c.x, c.z, g.x, g.z) < 0.6)) return true;
    }
    return false;
  };

  // ---- Θέσεις ----
  const sx = (i) => PL.x - Math.cos(camYaw) * SLOT[i][0] + Math.sin(camYaw) * SLOT[i][1],
    sz = (i) => PL.z + Math.sin(camYaw) * SLOT[i][0] + Math.cos(camYaw) * SLOT[i][1];
  // κόστος μιας θέσης, ή 99 αν δεν γίνεται
  const cost = (i, from) => {
    const x = sx(i), z = sz(i), v = hyp(pvx, pvz), dx = x - PL.x, dz = z - PL.z, d = hyp(dx, dz);
    if (avoid > 0 && dx * hx + dz * hz > d * 0.7) return 99; // από εκεί σπρώχνει ο παίκτης
    if (!free(x, z) || (v > 0.5 && !free(x + pvx * 0.25, z + pvz * 0.25)) || crowd(x, z, 0.8)) return 99;
    if (!line(PL.x + dx * 0.3, PL.z + dz * 0.3, x, z) || (from && !line(G.x, G.z, x, z))) return 99; // ούτε από την άλλη μεριά ενός τοίχου
    const c = cam.position;
    if (hyp(x - c.x, z - c.z) < 1.3 || seg(x, z, c.x, c.z, PL.x, PL.z) < 0.7) return 99;
    if (v < 1.5 && blocks(x, z)) return 99;
    return SLOT[i][2] + (from ? 0.3 * hyp(x - G.x, z - G.z) : 0);
  };
  const best = (from) => {
    let b = -1, bc = 90;
    for (let i = 0; i < SLOT.length; i++) {
      const c = cost(i, from) - (i === last ? 0.45 : 0);
      if (c < bc) (bc = c), (b = i);
    }
    return b;
  };
  G.spot = (yaw) => {
    G.y = PL.y - jy;
    if (climb || cPipe || onR) return null;
    const c = cam.position;
    for (const [a, r] of [[-0.75, 1.9], [0.75, 1.9], [-1.3, 1.7], [1.3, 1.7], [0, 2.3], [-0.4, 1.5], [0.4, 1.5], [2, 1.6], [-2, 1.6], [3.1, 1.5]]) {
      const x = PL.x + Math.sin(yaw + a) * r, z = PL.z + Math.cos(yaw + a) * r;
      if (free(x, z) && line(PL.x, PL.z, x, z) && !crowd(x, z, 0.7) && hyp(x - c.x, z - c.z) > 1.3 && seg(x, z, c.x, c.z, PL.x, PL.z) > 0.7) return [x, z];
    }
    return null;
  };

  // ---- Ζωή ----
  const list = () => CAMW.list;
  const put = () => DEATH.at(G.x, G.z, G.yaw, vx, vz);
  // διαλύεται εκεί που είναι και ξαναβγαίνει αλλού· s: πόσο γρήγορα
  const out = (s, w) => {
    if (G.mode === "out" || G.mode === "end") return;
    if (G.mode === "sil") return POW.silOut(), (G.solid = false);
    G.mode = "out";
    G.log.out++;
    outT = s * 0.5;
    wait = w;
    vx = vz = 0;
    DEATH.leave(s);
  };
  const rise = (i) => {
    G.y = PL.y - jy;
    G.x = sx(i);
    G.z = sz(i);
    G.slot = last = i;
    G.yaw = face();
    vx = pvx;
    vz = pvz;
    DEATH.calm = true;
    if (!DEATH.spawn(G.x, G.z, G.yaw, { y: G.y, t: 0, auto: false, hush: true, rise: 0.55, list: list() }) || DEATH.gone) return void (wait = 0.5);
    G.mode = "on";
    G.solid = true;
    bad = cover = G.push = 0;
  };
  // κοιτά λοξά προς τον παίκτη και τον δρόμο πίσω του: από την κάμερα φαίνονται το πρόσωπο και το δρεπάνι
  const face = () => {
    const s = G.slot < 0 ? 1 : -Math.sign(SLOT[G.slot][0]), v = Math.min(1, hyp(pvx, pvz) / 3);
    return camYaw - s * (2.25 - 0.55 * v);
  };
  // late: τόσο αργότερα αρχίζουν οι κακοί να φεύγουν (η χάρη του πρώτου πιασίματος, POW.mercy)
  G.start = (x, y, z, real, late = 0) => {
    Object.assign(G, { on: true, mode: real ? "cmd" : "sil", solid: true, real, x, y, z, slot: -1, push: 0 });
    if (real === null) (G.mode = "away"), (G.solid = false);
    t = -late;
    tick = tFit = tBest = bad = cover = vx = vz = pvx = pvz = yT = avoid = ready = 0;
    wait = real === null ? 0.3 : 0;
    last = -1;
    ox = PL.x;
    oz = PL.z;
    G.yaw = real && DEATH.g ? DEATH.g.rotation.y : 0;
    DEATH.calm = false;
    DEATH.keep = true; // όσο φυλάει μένει στη σκηνή, αλλιώς η κάμερα θα ξαναμετρούσε όλους τους τοίχους κάθε φορά που διαλύεται
  };
  G.hide = () => {
    if (!G.on || G.mode === "sil") return;
    if (DEATH.clear) DEATH.clear();
    G.solid = false;
    if (G.mode !== "end") G.mode = "away";
    wait = 0.25;
    ready = 0;
  };
  G.stop = () => {
    G.on = G.solid = false;
    G.mode = "";
    DEATH.keep = DEATH.calm = false;
    if (DEATH.clear) DEATH.clear();
  };

  // ---- Ο παίκτης πέφτει πάνω του ----
  function solid(dt) {
    if (!G.solid || climb || cPipe || Math.abs(PL.y - G.y) > 2.2) return void (G.push = 0);
    const dx = PL.x - G.x, dz = PL.z - G.z, d = hyp(dx, dz), mx = PL.x - ox, mz = PL.z - oz, m = hyp(mx, mz);
    if (d >= R) return void (G.push = Math.max(0, G.push - dt * 0.6));
    if (m > 0.6 || d < 0.05) return G.hide(); // βρέθηκε εκεί με άλμα ή αλλαγή χώρου
    // μένει έξω από αυτόν, και γλιστρά γύρω του
    const x = G.x + (dx / d) * R, z = G.z + (dz / d) * R;
    if (his(x, z)) (PL.x = x), (PL.z = z);
    else if (hyp(ox - G.x, oz - G.z) >= R - 0.002) (PL.x = ox), (PL.z = oz);
    else return G.hide();
    if (m < 0.004) return;
    hx = mx / m;
    hz = mz / m;
    if (hx * dx + hz * dz > 0) return; // απομακρύνεται
    G.push += dt;
    G.log.push++;
    avoid = 1.2;
    if (yT > 0) {
      if (G.push > 0.3) out(0.26, 0.45); // δεν πρόλαβε να κάνει στην άκρη
      return;
    }
    if (G.mode === "sil") return void (G.push > 0.2 && out());
    if (G.mode === "end" || G.mode === "out") return;
    // στο πλάι, από τη μεριά όπου ήδη γέρνει
    const c = hz * (G.x - PL.x) - hx * (G.z - PL.z), s = c >= 0 ? 1 : -1;
    for (let k = 0; k < 2; k++) {
      const q = k ? -s : s, a = PL.x + hz * q * 1.55 + hx * 0.35, b = PL.z - hx * q * 1.55 + hz * 0.35;
      if (!free(a, b) || !line(G.x, G.z, a, b)) continue;
      yx = a;
      yz = b;
      yT = 0.6;
      return;
    }
    if (G.push > 0.1) out(0.26, 0.45); // στενά: γίνεται καπνός
  }

  // ---- Δέκα φορές το δευτερόλεπτο: πού χωρά, τι κρύβει, αν έμεινε πίσω ----
  function check() {
    if (POW.hold) return; // η σκηνή του πρώτου πιασίματος
    if (POW.scene()) return G.hide();
    const up = climb || cPipe || !!onR, lost = up || Math.abs(PL.y - jy - G.y) > 0.5, here = G.mode === "on" || G.mode === "cmd", d = hyp(PL.x - G.x, PL.z - G.z);
    if (here && POW.left() < 0.95) {
      G.mode = "end";
      outT = 0.35;
      return DEATH.leave();
    }
    if (here) {
      if (DEATH.gone) return void ((G.mode = "away"), (G.solid = false), (wait = 0.5));
      if (G.mode === "cmd" && (t > POW.N.shade.flee || (t > 1.95 && (d > 2.7 || lost)))) (G.mode = "on"), (DEATH.calm = true);
      if (G.mode === "cmd") return;
      if (lost || d > FAR || !free(G.x, G.z, 0.34)) return out(0.35, 0.3);
      if (crowd(G.x, G.z, 0.5)) return out(0.3, 0.4);
      const c = cam.position;
      if (hyp(G.x - c.x, G.z - c.z) < 1.1) return out(0.2, 0.3);
      cover = seg(G.x, G.z, c.x, c.z, PL.x, PL.z) < 0.55 ? cover + 0.1 : 0;
      if (cover > 0.35) return out(0.3, 0.3);
      if (yT > 0) return;
      const now = G.slot < 0 ? 99 : cost(G.slot, true);
      if (now > 90 || (tBest += 0.1) > 0.6) (tBest = 0), (G.slot = best(true)), G.slot >= 0 && (last = G.slot);
      bad = G.slot < 0 ? bad + 0.1 : 0;
      if (bad > 0.25) return out(0.35, 0.3);
      if ((tFit += 0.1) > 0.5) (tFit = 0), DEATH.fit(DEATH.room(G.x, G.y, G.z, G.yaw, list()));
      return;
    }
    if (G.mode !== "away" || POW.left() < 1.8 || up || t < POW.N.shade.flee || (wait -= 0.1) > 0) return void (ready = 0);
    if (DEATH.state !== "ready" || POW.sil()) return; // το μοντέλο κατεβαίνει ακόμη, ή η σιλουέτα δεν έχει φύγει
    G.y = PL.y - jy;
    const i = best(false);
    if (i < 0) return void (ready = 0);
    if (ready++) rise(i);
  }

  // ---- Κάθε καρέ ----
  G.step = (dt) => {
    if (!G.on || dt <= 0) return;
    t += dt;
    {
      const k = Math.min(1, dt * 12), a = (PL.x - ox) / dt, b = (PL.z - oz) / dt;
      if (hyp(a, b) < 12) (pvx += (a - pvx) * k), (pvz += (b - pvz) * k);
      else pvx = pvz = tick = 0; // άλλαξε θέση με μιας: ελέγχεται αμέσως
    }
    if (avoid > 0) avoid -= dt;
    if (yT > 0) yT -= dt;
    solid(dt);
    ox = PL.x;
    oz = PL.z;
    if ((tick -= dt) <= 0) (tick = 0.1), check();
    if (G.mode === "sil") return void (POW.sil() ? (G.solid = G.solid && t < POW.N.shade.flee + 1.1) : ((G.mode = "away"), (G.solid = false), (wait = 0.2)));
    if (G.mode === "out" || G.mode === "end") {
      if ((outT -= dt) <= 0) G.solid = false;
      if (DEATH.gone) (G.solid = false), G.mode === "out" && (G.mode = "away");
      return;
    }
    if (G.mode !== "on" && G.mode !== "cmd") return;
    // στόχος: στην άκρη όταν τον σπρώχνουν, αλλιώς η θέση του. Κρίσιμα αποσβεσμένο ελατήριο, με την ταχύτητα του παίκτη από πριν
    // Αν ο παίκτης έρχεται ίσια πάνω του, δεν οπισθοχωρεί μαζί του: κρατά τη θέση του ώσπου να τον αγγίξει, και τότε κάνει στην άκρη
    const pv = hyp(pvx, pvz), gx = G.x - PL.x, gz = G.z - PL.z, gd = hyp(gx, gz) || 1,
      hold = G.slot >= 0 && pv > 0.8 && gd < 2.6 && pvx * gx + pvz * gz > 0.88 * pv * gd && pvx * (sx(G.slot) - PL.x) + pvz * (sz(G.slot) - PL.z) > 0.7 * pv * gd,
      w = yT > 0 ? 10 : 7, move = G.mode === "on" && G.slot >= 0 && yT <= 0 && !hold, ff = move && !(avoid > 0) ? 2 / w : 0,
      tx = yT > 0 ? yx : move ? sx(G.slot) + pvx * ff : G.x,
      tz = yT > 0 ? yz : move ? sz(G.slot) + pvz * ff : G.z;
    vx += (w * w * (tx - G.x) - 2 * w * vx) * dt;
    vz += (w * w * (tz - G.z) - 2 * w * vz) * dt;
    const v = hyp(vx, vz), c = v > 7.5 ? 7.5 / v : 1;
    // πάει να ακουμπήσει κάτι: σταματά και διαλέγει άλλη θέση (ένας έλεγχος κάθε 0,05 δευτ., μόνο όσο κινείται)
    if (v > 0.4 && (feel -= dt) <= 0) {
      feel = 0.045;
      if (!free(G.x + vx * 0.07, G.z + vz * 0.07, 0.32)) (vx = vz = yT = 0), (G.slot = -1), (tick = Math.min(tick, 0.02));
    }
    const x0 = G.x, z0 = G.z;
    G.x += (vx *= c) * dt;
    G.z += (vz *= c) * dt;
    // ανάμεσα σε δύο ελέγχους μπορούσε να ξύσει τοίχο για λίγα καρέ: μένει στο προηγούμενο, ελεύθερο σημείο
    if (v > 0.02 && !free(G.x, G.z, 0.3) && free(x0, z0, 0.3)) (G.x = x0), (G.z = z0), (vx = vz = yT = 0), (G.slot = -1), (tick = Math.min(tick, 0.02));
    // ούτε αυτός μπαίνει μέσα στον παίκτη: περνά γύρω του
    const dx = G.x - PL.x, dz = G.z - PL.z, d = hyp(dx, dz);
    if (d < R + 0.02 && d > 0.01 && Math.abs(PL.y - G.y) < 2.2) {
      const a = dx / d, b = dz / d, q = Math.min(0, vx * a + vz * b);
      G.x = PL.x + a * (R + 0.02);
      G.z = PL.z + b * (R + 0.02);
      vx -= a * q;
      vz -= b * q;
      if (!free(G.x, G.z, 0.3)) out(0.2, 0.4); // στριμώχτηκε ανάμεσα στον παίκτη και σε κάτι (μόνο όταν αγγίζονται, άρα σπάνια)
    }
    if (G.mode === "on") G.yaw += clamp(ad(G.yaw, face()) * Math.min(1, dt * 4), -3.2 * dt, 3.2 * dt);
    put();
  };
  return G;
})();
