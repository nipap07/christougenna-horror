// Αλάσκα: ο κανόνας του σκοταδιού, οι νεκροί μεταλλωρύχοι, το καναρίνι, και ο σκηνοθέτης της πίστας. Δένει στο js/31b-scares.js.
//
// Ο ΚΑΝΟΝΑΣ. Μέσα στη δέσμη του φακού, ή σε αναμμένη λάμπα, είναι αγάλματα. Έξω από αυτήν έρχονται με βήματα, και ακούς μόνο τις
// μπότες. Χτυπούν μόνο όποιον τους άφησε αφώτιστους πάνω από S.miner.grace δευτερόλεπτα.
// ΤΟ ΚΑΝΑΡΙΝΙ λέει πόσο κοντά είναι ο πιο κοντινός: κελαηδά, κομπιάζει, σωπαίνει. Το ίδιο δείχνει το εικονίδιο πάνω.
// Η ΜΠΑΤΑΡΙΑ αδειάζει μόνο εδώ. Γεμίζει στα ράφια με τις λάμπες και με όσες βρεις. Άδεια δεν σβήνει: φτάνει μόνο 4,5 μέτρα.
// Πέντε σώματα για όλη την πίστα: το post τα στήνει όπου τα θέλει κάθε κομμάτι της.
MINE.body = (fg) => {
  const i = MINE.foe.length % 5;
  MINE.foe.push(fg);
  let b = null;
  try {
    b = typeof MINER !== "undefined" ? MINER.make(i) : null;
  } catch (e) {
    console.error(e);
  }
  if (!b) {
    // σκούρα σιλουέτα, ώσπου να υπάρξει το σώμα του
    const g = new THREE.Group(),
      m = GREEN.std(0x17150f, 1);
    GREEN.cyl(g, 0.2, 0.28, 1.1, m, 0, 0.95, 0);
    GREEN.cyl(g, 0.24, 0.24, 0.5, m, 0, 0.25, 0);
    GREEN.add(g, new THREE.SphereGeometry(0.15, 12, 9), m, 0, 1.64, 0);
    b = { g, pose() {}, look() {}, lamp() {}, tick() {}, dispose() {} };
  }
  b.g.traverse((o) => {
    o.userData.dyn = true;
    // κορυφή χωρίς κατεύθυνση δίνει «μη αριθμό» στον σχεδιαστή, και η λάμψη την απλώνει σαν άσπρη κηλίδα πάνω στο πρόσωπο
    const n = o.geometry && o.geometry.attributes.normal,
      a = n && n.array;
    if (a) for (let j = 0; j < a.length; j += 3) if (!a[j] && !a[j + 1] && !a[j + 2]) a[j + 2] = n.normalized && !(a instanceof Float32Array) ? 127 : 1;
  });
  fg.add(b.g);
  fg.userData.miner = b;
  return null; // κανένα άλλο σώμα από το js/02c-npc.js
};

FEAR.add(
  "alaska",
  {
    torch: { k: [0.9, 2.6], angle: [0.42, 0.62], reach: [4.5, 15], full: 0.34, rack: 0.3, cell: 0.4 }, // [άδεια, γεμάτη]
    // step: μήκος βήματος, beat: δευτερόλεπτα ανάμεσα [μακριά, κοντά], grace: πόση ώρα αφώτιστος πριν μπορέσει να χτυπήσει
    miner: { step: 0.78, go: 0.26, beat: [0.46, 0.78], grace: 0.9, touch: 1.05, hit: 0.24, wake: 7.5, lose: 19, rest: 7 },
    bird: { sing: 9.5, hush: 3.2 },
    carbide: { r: 3.1, hold: 1.1 },
    cart: { hit: 0.24, beam: 0.22, run: 1.95 },
    lift: { time: 36, v: 3.1, two: 9, three: 22, hold: 0.8, beat: 0.75, pull: 0.17, hit: 0.24, rest: [1.6, 3] },
    // το κλουβί: πότε φτάνει την πρώτη φορά, πόσο διαρκεί η αναμονή ως τη δεύτερη, πότε μπαίνει ο καθένας και από πού
    call: { come: 10.8, full: 12.8, hold: 1.0, wait: 30, in: [[1.5, -13.4, -39.5], [8, 7, -47.4], [14, 13.4, -39], [21, -13.4, -39.5]], out: [3, 9, 15], burn: [12, 19, 30.5], dark: 6 }, // dark: πόση ώρα στο σκοτάδι ώσπου το βέλος να δείξει το ράφι
    air: { adit: [0.03, 0x0a0d12], gallery: [0.036, 0x0a0b0c], shaft: [0.026, 0x0a0a0b], ride: [0.04, 0x080706], top: [0.012, 0xffc4b4] },
    run: { way: { hall: [[-3, -47.7]], cage: [[-3, -47.7]] } },
  },
  (A) => {
    const { F, play, after, once, hide, put, X, Z, hyp, U, of } = A,
      OZ = 400,
      PI = Math.PI,
      ss = (a, b, v) => {
        const k = clamp((v - a) / (b - a), 0, 1);
        return k * k * (3 - 2 * k);
      },
      mix = (a, b, k) => a + (b - a) * k,
      room = () => (LVL.here ? LVL.here.id : ""),
      area = () => (LVL.here ? LVL.here.area : LVL.ride ? "ride" : ""),
      foes = () => LVL.foes,
      fx = () => MINE.fx;
    let G = {},
      bird = null,
      rides = null;
    MINE.state = () => G;
    MINE.act = (f) => !!f.stage; // σκηνή που δεν διώχνει ο Θάνατος (js/34-powers.js)

    // ---- Ήχοι ----
    const ex = (t, a, d) => (t < 0 ? 0 : Math.min(1, t / a) * Math.exp(-t / d)),
      TAU = 2 * PI;
    const SOUNDS = {
      pump: [3.4, (t, n, b) => { const p = (t * (1.1 + 1.1 * Math.min(1, t / 2))) % 1; return (b(n, 420, 1.3) * 1.3 + Math.sin(TAU * 96 * t) * 0.6) * Math.exp(-p * 6) + b(n, 1400, 2) * ex(p - 0.5, 0.01, 0.05) * 0.6; }],
      knife: [0.9, (t, n, b) => b(n, 2600, 1.4) * ex(t, 0.001, 0.02) * 2 + (Math.sin(TAU * 520 * t) + 0.5 * Math.sin(TAU * 1210 * t)) * ex(t, 0.001, 0.09) + b(n, 900, 1.5) * ex(t - 0.16, 0.002, 0.05)],
      gate: [1.3, (t, n, b) => b(n, 1500, 3) * (0.3 + 0.7 * Math.abs(Math.sin(t * 46))) * Math.sin(PI * Math.min(1, t / 1.1)) * 0.8 + (Math.sin(TAU * 330 * t) + 0.6 * Math.sin(TAU * 745 * t)) * ex(t - 1.08, 0.001, 0.08) * 1.4],
      crash: [2.6, (t, n, b) => b(n, 300 + 900 * Math.exp(-t * 7), 1) * ex(t, 0.004, 0.3) * 1.5 + (Math.sin(TAU * 211 * t) + 0.7 * Math.sin(TAU * 397 * t) + 0.5 * Math.sin(TAU * 873 * t)) * ex(t, 0.002, 0.42) * 0.7 + b(n, 1900, 2) * ex(t - 0.35, 0.002, 0.06) + b(n, 1300, 2) * ex(t - 0.62, 0.002, 0.07)],
      cable: [2.1, (t, n, b) => b(n, 1900 - 500 * t, 4) * Math.min(1, t / 0.1) * Math.exp(-t / 0.8) + Math.sin(TAU * (680 * t - 120 * t * t)) * Math.exp(-t / 0.5) * 0.25],
      step: [0.2, (t, n, b) => b(n, 950, 1.5) * ex(t, 0.003, 0.03) + b(n, 2300, 2) * ex(t - 0.03, 0.002, 0.016) * 0.5],
      wade: [0.5, (t, n, b) => b(n, 820 - 520 * t, 1.5) * Math.sin(PI * Math.min(1, t / 0.5)) ** 0.7],
      morning: [8.5, (t) => [[196, 0], [293.7, 0.6], [392, 1.3], [493.9, 2.3], [587.3, 3.5]].reduce((v, [f, d], i) => v + (t > d ? Math.sin(TAU * f * t + 0.3 * Math.sin(TAU * 0.19 * t + i)) * Math.min(1, (t - d) / 1.7) * Math.min(1, (8.5 - t) / 2.6) * (0.5 / (1 + i * 0.4)) : 0), 0)],
    };
    const cue = (x, z, v) => {
      // η εικόνα του ήχου στην άκρη της οθόνης, όπως την κάνει το play του σκηνοθέτη
      const dx = x - A.px,
        dz = z - A.pz,
        r = hyp(dx, dz) || 1,
        pan = (dx * -Math.cos(camYaw) + dz * Math.sin(camYaw)) / r,
        back = (dx * Math.sin(camYaw) + dz * Math.cos(camYaw)) / r < -0.75,
        q = clamp(v * Math.pow(Math.max(0, 1 - r / 30), 1.2) * 1.5, 0.12, 0.8);
      if (pan > 0.12 || back) A.side[1].to = Math.max(A.side[1].to, q);
      if (pan < -0.12 || back) A.side[0].to = Math.max(A.side[0].to, q);
      F.cue = F.t;
      F.heard++;
    };
    const ALT = { boots: "crunch", points: "clang", timber: "crack", mesh: "clang", bell: "ring", cart: "scrape", water: "hiss", lampOn: "puff", drip: "drip", pick: "clang" };
    const snd9 = (k, v, x, z, danger) => {
      if (typeof SND9 === "undefined") return ALT[k] && play(ALT[k], v * 0.8, x, z, danger);
      SND9.play(k, v, x, z, danger);
      if (danger) cue(x, z, v);
    };
    const mute = { vol: () => mute, rate: () => mute, at: () => mute, stop() {} };
    const loop = (k) => (typeof SND9 === "undefined" ? mute : SND9.loop(k));

    // ---- Τι φωτίζεται ----
    // ευθεία χωρίς τοίχο ή ψηλό εμπόδιο· από χώρο σε χώρο μόνο μέσα από πόρτα
    const at = (x, z) => LVL.d.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
    // bare: μόνο οι τοίχοι μετρούν, όχι τα εμπόδια (για ό,τι ζωγραφίζεται)
    const sight = (ax, az, bx, bz, bare) => {
      const n = Math.ceil(hyp(bx - ax, bz - az) / 0.3);
      let was = at(ax, az);
      for (let i = 1; i <= n; i++) {
        const x = ax + ((bx - ax) * i) / n,
          z = az + ((bz - az) * i) / n,
          r = at(x, z);
        if (!r) return false;
        if (r !== was) {
          if (!LVL.d.doors.some((o) => (!o.locked || LVL.open.has(o.locked)) && hyp(x - o.x, z - o.z) < o.w / 2 + (bare ? 0.6 : 0.25))) return false;
          was = r;
        }
        if (!bare) for (const s of LVL.d.solids) if (!s.off && s.h > 1.5 && s.kind !== "bars" && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return false;
      }
      return true;
    };
    // Φαίνεται το σημείο από τα μάτια του ή από την κάμερα; Με περιθώριο δεξιά και αριστερά, ώστε τίποτα να μη σκάει μπροστά του.
    const shows = (x, z, m) => {
      const cx = cam.position.x,
        cz = cam.position.z - OZ,
        a = Math.atan2(x - A.px, z - A.pz),
        ox = Math.cos(a) * m,
        oz = -Math.sin(a) * m;
      for (const k of [0, 1, -1]) if (sight(A.px, A.pz, x + ox * k, z + oz * k, true) || (at(cx, cz) && sight(cx, cz, x + ox * k, z + oz * k, true))) return true;
      return false;
    };
    // Ποιοι χώροι ζωγραφίζονται: ο δικός του, και όσοι φαίνονται μέσα από πόρτες που βλέπει. Ό,τι είναι πίσω από πέτρα μένει έξω.
    const portals = () => {
      const V = new Set([room()]),
        c = at(cam.position.x, cam.position.z - OZ);
      if (c) V.add(c.id);
      for (let more = true; more; ) {
        more = false;
        for (const o of LVL.d.doors) {
          if (V.has(o.a) === V.has(o.b) || (o.locked && !LVL.open.has(o.locked))) continue;
          const w = o.w / 2 - 0.1,
            e = (k) => [o.v ? o.x : o.x + w * k, o.v ? o.z + w * k : o.z];
          if (hyp(o.x - A.px, o.z - A.pz) < 2.6 || [0, 1, -1].some((k) => shows(...e(k), 0))) V.add(o.a), V.add(o.b), (more = true);
        }
      }
      G.vis = V;
    };
    // και από αυτούς, όσοι πέφτουν μέσα στο κάδρο (με περιθώριο για γρήγορη στροφή)
    const wedge = (x, z) => {
      const dx = x - cam.position.x,
        dz = z - cam.position.z + OZ;
      return dx * dx + dz * dz < 9 || Math.abs(ad(camYaw, Math.atan2(dx, dz))) < 1.35;
    };
    const frameRooms = () => {
      for (const r of LVL.d.rooms) {
        const g = MINE.rooms[r.id];
        if (!g) continue;
        let on = G.vis.has(r.id);
        if (on && r !== LVL.here) {
          on = false;
          for (let i = 0; i < 9 && !on; i++) on = wedge(r.x0 + ((r.x1 - r.x0) * (i % 3)) / 2, r.z0 + ((r.z1 - r.z0) * ((i / 3) | 0)) / 2);
        }
        g.visible = on;
      }
    };
    // free: στις διαδρομές, χωρίς τοίχους. Η γωνία μετριέται από τον παίκτη
    const inBeam = (x, z, free, half) => {
      if (!G.on || !tOn) return false;
      const T = A.S.torch,
        b = Math.pow(G.bat, 0.7),
        px = PL.x + Math.sin(camYaw) * 0.3, // το φως βγαίνει από το χέρι του, όχι από την κάμερα
        pz = PL.z - OZ + Math.cos(camYaw) * 0.3,
        dx = x - px,
        dz = z - pz,
        r = hyp(dx, dz);
      if (!free && r > mix(T.reach[0], T.reach[1], b)) return false;
      const a = Math.abs(ad(camYaw, Math.atan2(dx, dz)));
      if (a > (half || mix(T.angle[0], T.angle[1], b) + (r < 1.5 ? 0.3 : 0.03)) || (pitch < -0.75 && r > 2)) return false;
      return free || sight(A.px, A.pz, x, z);
    };
    // λίμνες φωτός: λάμπες καρβιδίου, ράφια, λάμπες του θαλάμου όταν έχει ρεύμα
    const pools = [];
    const pool = (x, z) => {
      for (const p of pools) if (p.lamp.k > 0.35 && hyp(x - p.x, z - p.z) < p.r * p.lamp.k) return p;
      return null;
    };
    const bindLamps = () => {
      const L = A.lamps();
      pools.length = 0;
      const tie = (q, r, ox, oz) => {
        q.lamp = L.find((e) => e.l === q.l) || { k: 1, to: 1, v: 1 };
        pools.push({ x: q.x + (ox || 0), z: q.z + (oz || 0), r, lamp: q.lamp });
      };
      MINE.carb.forEach((q) => tie(q, A.S.carbide.r, q.nx * 0.9, q.nz * 0.9));
      MINE.racks.forEach((q) => tie(q, 2.5));
      fx().work.forEach((q) => tie(q, 4.2));
    };
    const burn = (q, on, fade) => ((q.lamp.to = on ? 1 : 0), (q.lamp.v = 1 / (fade || 0.8)));

    // ---- Οι μεταλλωρύχοι ----
    const P = (f) => f.g.userData.miner;
    const pose = (f, name, dt, fade) => {
      const b = P(f);
      if (LVL.ride) b.g.visible = true;
      if (f.pn !== name) (f.pn = name), b.pose(name, fade === undefined ? 0.22 : fade);
      if (dt > 0) b.tick(dt);
    };
    // το χτύπημα· αν ήταν το τελευταίο, η οθόνη της ήττας δείχνει το δικό του σώμα
    const strike = (f, v) => (A.hitBy(f, v), hurt >= 0.999 && CAUGHT.by(P(f).g));
    // στήνει τον k στο (x, z). o: { sleep: περιμένει να πλησιάσεις ή να τον φωτίσεις, hold: δεν κουνιέται, pen: μέχρι πού φτάνει }
    const post = (k, x, z, ry, name, o) => {
      const f = foes()[k];
      put(f, x, z);
      f.g.rotation.y = ry;
      f.g.visible = true;
      Object.assign(f, { act: true, sleep: false, hold: false, pen: null, stage: false, un: 0, bt: U(0.2, 0.6), mv: 0, sd: k & 1, rest: 0, cool: 0, lit: 0, back: null }, o || {});
      f.pn = name || "stand";
      P(f).g.visible = true;
      f.vis = true;
      P(f).lamp(k === 1 ? 0.2 : k === 3 ? 0.1 : 0); // σε δύο μένει μια στάλα ζωής στη λάμπα
      P(f).pose(f.pn);
      P(f).tick(0.05);
      return f;
    };
    const off = (f) => ((f.act = false), (f.stage = false), hide(f));
    const clearAll = () => foes().forEach(off);
    const miner = (f, dt) => {
      const Q = A.S.miner,
        x = X(f),
        z = Z(f),
        r = hyp(A.px - x, A.pz - z);
      f.cool = Math.max(0, (f.cool || 0) - dt);
      if ((f.vt = (f.vt || 0) - dt) <= 0) (f.vt = 0.1), (f.vis = r < 21 && (r < 4 || shows(x, z, 0.8)));
      P(f).g.visible = f.vis !== false && wedge(x, z); // μακριά ή πίσω από πέτρα δεν ζωγραφίζεται
      if (f.rest > 0) {
        // χτύπησε: τον κατάπιε το σκοτάδι, και ξαναβγαίνει από αλλού
        f.g.visible = false;
        if ((f.rest -= dt) <= 0) again(f);
        return;
      }
      if (inBeam(x, z) || pool(x, z)) {
        f.lit += dt;
        f.un = f.chase = f.mv = 0;
        if (f.sleep && f.lit > 0.4 && r < 11) f.sleep = false; // τον είδες· από εδώ και πέρα ξέρει πού είσαι
        return;
      }
      f.lit = 0;
      f.un += dt;
      if (f.sleep) {
        if (r < Q.wake && sight(x, z, A.px, A.pz)) f.sleep = false;
        return;
      }
      if (f.hold) return void P(f).tick(dt);
      if (r > Q.lose) return; // σε έχασε: στέκεται
      f.chase = r < 8 ? 1 : 0;
      // βήμα: μια ξαφνική δρασκελιά, και μετά ακίνητος
      if (f.mv > 0) {
        const m = Math.min(dt, f.mv);
        f.mv -= dt;
        if (r > 0.95) stride(f, (Q.step / Q.go) * m, dt);
        P(f).tick(dt);
        if (f.mv <= 0 && r < 3 && f.un > 0.5) pose(f, "reach", 0, 0.3);
      } else {
        f.bt -= dt;
        P(f).tick(dt * 0.6);
        if (f.bt <= 0 && f.un > (G.w > 0 ? 1.05 : 0.65)) {
          if (f.edge && pool(A.px, A.pz)) {
            // στέκεται στην άκρη του φωτός και απλώνει το χέρι: δεν περνά
            f.edge = false;
            f.bt = U(1.6, 2.6);
            pose(f, f.pn === "reach" ? "lean" : "reach", 0, 0.5);
            return;
          }
          f.mv = Q.go;
          f.bt = mix(Q.beat[1], Q.beat[0], ss(2.5, 9, r)) * U(0.9, 1.12) * (F.fails > 1 ? 1.15 : 1) * (G.w > 0 ? 1.25 : 1); // στην αναμονή έρχονται πολλοί: ο καθένας πιο αργός
          f.sd = !f.sd;
          pose(f, f.sd ? "step1" : "step2", 0, 0.16);
          snd9("boots", clamp(1.15 - r * 0.035, 0.45, 1), x, z, r < 10);
        }
      }
      if (r < Q.touch && f.un > Q.grace && !pool(A.px, A.pz) && jy < 1 && !f.cool && !f.pen && !POW.safe(f.g) && !LVL.ride) {
        strike(f, Q.hit);
        f.rest = Q.rest;
        foes().forEach((q) => (q.cool = Math.max(q.cool || 0, 2.2))); // ποτέ δύο μαζί
      }
    };
    const stride = (f, l, dt) => {
      const x = X(f),
        z = Z(f);
      if (f.pen) {
        // πίσω από το κάγκελο: μόνο ως εκεί
        const tx = clamp(A.px, f.pen[0], f.pen[2]),
          tz = clamp(A.pz, f.pen[1], f.pen[3]),
          d = hyp(tx - x, tz - z);
        if (d > 0.05) put(f, x + ((tx - x) / d) * Math.min(l, d), z + ((tz - z) / d) * Math.min(l, d));
        return void A.face(f, dt);
      }
      A.go(f, A.px, A.pz, l / dt, dt, F.info().PF);
      // στην άκρη του φωτός σταματά: δεν μπαίνει ποτέ μέσα σε λίμνη
      if (pool(X(f), Z(f))) put(f, x, z), (f.edge = true);
      // ούτε μέσα σε άλλον
      for (const q of foes()) if (q !== f && q.act && q.g.visible && hyp(X(q) - X(f), Z(q) - Z(f)) < 0.75 && hyp(X(q) - A.px, Z(q) - A.pz) < hyp(x - A.px, z - A.pz)) return void put(f, x, z);
    };
    // από πού ξαναβγαίνει: σημείο του ίδιου χώρου που δεν φαίνεται, αρκετά μακριά
    const LAIR = {
      adit: [[-23, 57], [-15, 43.8], [-4, 48.4], [5.4, 48.6], [0, 53]],
      gallery: [[-16.2, 9], [-16.2, -3], [-9, -7.6], [0, -8], [10, -9], [21, -8], [21.2, 5], [18, 15], [-24, -8], [6.6, -13]],
      shaft: [[-20, -40], [-9.6, -44], [9.6, -37.5], [7, -56], [16, -37.4], [0, -30], [9, -42]],
    };
    const again = (f) => {
      const k = foes().indexOf(f);
      if (f.back) return void post(k, f.back[0], f.back[1], 0, "stand", { back: f.back });
      const L = (LAIR[area()] || []).filter((q) => hyp(q[0] - A.px, q[1] - A.pz) > 9 && !inBeam(q[0], q[1]) && !pool(q[0], q[1]) && !foes().some((o) => o.act && o !== f && hyp(X(o) - q[0], Z(o) - q[1]) < 1.5));
      if (!L.length) return void (f.rest = 1);
      const q = of(L);
      post(k, q[0], q[1], Math.atan2(A.px - q[0], A.pz - q[1]), "stand");
    };

    // ---- Ενδείξεις: το πουλί, η μπαταρία, και μικρές πινακίδες ----
    const el = document.createElement("div");
    el.id = "lvMine";
    el.innerHTML = "<div><b>" + ICONS.html("🐤") + "<i>" + ICONS.html("♪") + "</i></b><u><s></s></u></div><p></p>";
    document.body.appendChild(el);
    const eCell = el.querySelector("u s"),
      eSign = el.querySelector("p");
    let shown = "",
      batW = -1,
      signK = "";
    const SIGN = {
      light: "<s>" + ICONS.html("🔦") + ICONS.html("👷") + "<u class=\"y\">" + ICONS.html("✓") + "</u></s><s>" + ICONS.html("👣") + ICONS.html("👷") + "<u>" + ICONS.html("✕") + "</u></s>",
      bird: "<s>" + ICONS.html("🐤♪") + "<u class=\"y\">" + ICONS.html("✓") + "</u></s><s class=\"q\">" + ICONS.html("🐤") + "<u>" + ICONS.html("👷") + "</u></s>",
      safe: "<s>" + ICONS.html("💡🛡") + "<u class=\"y\">" + ICONS.html("✓") + "</u></s>",
      battery: "<s>" + ICONS.html("🔋") + "<u>" + ICONS.html("⬇") + "</u></s>",
      duck: "<s class=\"n\">" + ICONS.html("🧎") + "</s>",
      back: "<s class=\"n\">" + ICONS.html("↩") + ICONS.html("🔦") + "</s>",
    };
    // διακλάδωση: τα ίδια σήματα με τις πινακίδες, μεγάλα και πριν φανούν εκείνες· φωτεινό όποιο είναι διαλεγμένο
    MINE.rides.TRACK.signs.forEach((q, n) =>
      ["l", "r"].forEach((k) => (SIGN["steer" + n + k] = "<s class=\"w" + (k === "l" ? " on" : "") + "\">" + ICONS.html("⬅" + q[0]) + "</s><s class=\"w" + (k === "r" ? " on" : "") + "\">" + ICONS.html(q[1] + "➜") + "</s>")),
    );
    const sign = (k) => {
      if (k === signK) return;
      signK = k;
      if (eSign) eSign.innerHTML = k ? SIGN[k] : "";
    };
    const hud9 = () => {
      const on = LVL.on && state === "play" && !LVL.outro,
        b = !G.has ? "" : G.m > 0.66 ? "sing" : G.m > 0.33 ? "shy" : "mute",
        k = on ? "on " + b + (G.on && area() !== "top" ? " lamp" : "") + (G.bat < A.S.torch.full * 0.75 ? " low" : "") : "",
        w = Math.round(G.bat * 50);
      if (k !== shown) el.className = shown = k;
      if (w !== batW && eCell) (batW = w), (eCell.style.width = w * 2 + "%");
    };

    // ---- Καναρίνι ----
    const makeBird = () => {
      if (bird) return bird;
      try {
        bird = typeof CANARY !== "undefined" ? CANARY.make() : null;
      } catch (e) {
        console.error(e);
      }
      if (!bird) {
        const M = MINE.M(),
          g = new THREE.Group();
        for (let i = 0; i < 8; i++) GREEN.cyl(g, 0.002, 0.002, 0.14, M.brass, Math.cos(i * 0.785) * 0.06, -0.13, Math.sin(i * 0.785) * 0.06, 0, 0, 4);
        GREEN.cyl(g, 0.065, 0.065, 0.014, M.brass, 0, -0.2, 0, 0, 0, 16);
        GREEN.add(g, new THREE.SphereGeometry(0.024, 10, 8), M.gold, 0, -0.14, 0);
        bird = { g, mood() {}, tick() {}, dispose() {} };
      }
      bird.g.traverse((o) => ((o.userData.dyn = true), (o.frustumCulled = false)));
      return bird;
    };
    // το αριστερό χέρι του σώματος που φορά ο παίκτης τώρα
    let hand = null,
      handT = 0;
    const look = (o) => {
      if (!o.visible) return null;
      if (o.name === "hand_l") return o;
      for (const c of o.children) {
        const q = look(c);
        if (q) return q;
      }
      return null;
    };
    const hv = new THREE.Vector3();
    const carry = (dt) => {
      const g = bird.g,
        C = typeof CANARY !== "undefined" && CANARY.carry;
      if (C) {
        // στο χέρι ή στη ζώνη του, σε όποια μορφή κι αν φορά (js/31i-beings.js)
        const want = G.has && !G.set;
        if (want && CANARY.held !== bird) scene.add(g), g.scale.setScalar(1), CANARY.carry(bird);
        else if (!want && CANARY.held === bird) CANARY.carry(), A.grp.add(g);
        if (want) return void (g.visible = player.visible);
      }
      if (!G.has) {
        g.visible = area() === "adit";
        g.position.set(fx().hook[0], fx().hook[1] + 0.12, fx().hook[2]);
        g.scale.setScalar(1.5);
        return;
      }
      if (G.set) {
        g.visible = true;
        g.scale.setScalar(1.3);
        g.rotation.set(0, 1.15, 0); // όρθιο, και το πουλί με το πλάι του σε εμάς
        return void g.position.set(G.set[0], G.set[1], G.set[2]);
      }
      g.visible = player.visible;
      if ((handT -= dt) <= 0) (handT = 1), (hand = look(player) || (HUMAN.dbg && HUMAN.dbg.wrap && look(HUMAN.dbg.wrap)) || null);
      const a = player.rotation.y,
        ox = Math.cos(a),
        oz = -Math.sin(a); // αριστερά του
      if (hand) hand.getWorldPosition(hv);
      if (!hand || hyp(hv.x - PL.x, hv.z - PL.z) > 1.2) hv.set(PL.x + ox * 0.34, PL.y + 0.86, PL.z + oz * 0.34);
      g.position.set(hv.x + ox * 0.1 + Math.sin(a) * 0.05, Math.max(PL.y + 0.34, hv.y - 0.05), hv.z - OZ + oz * 0.1 + Math.cos(a) * 0.05);
      g.rotation.y = a + 0.5;
      g.scale.setScalar(1.3);
    };
    // v: 1 κελαηδά, 0 σιωπή
    const lv = (q) => (q > 0.66 ? 2 : q > 0.33 ? 1 : 0);
    const birdTick = (v, dt) => {
      const was = G.m;
      G.m = mix(G.m, v, Math.min(1, dt * (v < G.m ? 3.2 : 1.1)));
      bird.mood(G.m);
      bird.tick(dt);
      if (!G.has || G.still) return;
      if (lv(G.m) < lv(was)) snd9("hop", 0.8, A.px, A.pz), lv(G.m) === 0 && once("silent");
      if ((G.bt -= dt) > 0) return;
      const n = lv(G.m);
      if (n === 2) (G.bt = U(2.6, 6.5)), snd9(Math.random() < 0.4 ? "trill" : "chirp", 0.42, A.px, A.pz);
      else if (n === 1) (G.bt = U(1.8, 3.2)), snd9(Math.random() < 0.6 ? "hop" : "chirp", 0.3, A.px, A.pz);
      else G.bt = 0.6;
    };
    const nearest = () => {
      let d = 99;
      foes().forEach((f) => {
        if (!f.act || !f.g.visible || f.stage) return;
        const r = hyp(X(f) - A.px, Z(f) - A.pz);
        if (r < 14) d = Math.min(d, sight(X(f), Z(f), A.px, A.pz) ? r : r * 1.45 + 1);
      });
      return d;
    };

    // ---- Φακός ----
    const lamp = (dt) => {
      const T = A.S.torch,
        a = area();
      if (G.on && tOn && a !== "top" && !G.calm) G.bat = Math.max(0, G.bat - (dt / LVL.d.mechanic.battery) * (G.w > 0 ? 1.25 : 1));
      const rk = a !== "ride" && MINE.racks.find((q) => q.lamp.k > 0.5 && hyp(q.x - A.px, q.z - A.pz) < 1.9);
      if (rk && G.on && G.bat < 1) charge(dt * T.rack);
      else if (a !== "ride") G.chg = 0;
      if (G.bat < T.full * 0.75 && G.on && once("low")) (G.sg = 5), (G.sk = "battery");
      const b = Math.pow(G.bat, 0.7),
        k = G.on && tOn && a !== "top" ? mix(T.k[0], T.k[1], b) : 0;
      torch.intensity = mix(torch.intensity, k, Math.min(1, dt * 7));
      torch.angle = mix(T.angle[0], T.angle[1], b) + 0.3; // η άκρη σβήνει μαλακά: το φως φαίνεται πιο πλατύ από όσο κρατά
      bat = Math.max(0.16, G.bat); // το κουμπί LIGHT και η μπάρα κάτω από τη ζωή δείχνουν την ίδια μπαταρία (js/12-rooms-items.js)
      cone.visible = false; // η παλιά δέσμη σκόνης ξεκινά από την κάμερα
    };
    // Ο φακός είναι παιδί της κάμερας, που στέκεται τρία μέτρα πίσω. Εδώ πηγαίνει στον ώμο του παίκτη, αφού μπει η κάμερα στη θέση της:
    // έτσι όποιος έρχεται από πίσω μένει στο σκοτάδι. Δύο μικρά φώτα δίνουν ό,τι αντανακλά: ένα γύρω του, ένα εκεί που πέφτει η δέσμη.
    const tv = new THREE.Vector3();
    let T0 = null,
      fill = null,
      bounce = null,
      np0 = null;
    const aimLamp = () => {
      if (!T0) return;
      const k = G.scene || 0,
        fx_ = Math.sin(camYaw),
        fz_ = Math.cos(camYaw);
      cam.updateMatrixWorld(true);
      tv.set(PL.x + fx_ * 0.3 - fz_ * 0.16, PL.y + 1.42 - crouchAmt * 0.5, PL.z + fz_ * 0.3 + fx_ * 0.16);
      cam.worldToLocal(tv).lerp(T0.p, k);
      torch.position.copy(tv);
      torch.target.position.set(tv.x * 0.4, tv.y * 0.4, tv.z - 10);
      [torch, torch.target].forEach((o) => (o.updateMatrix(), o.updateMatrixWorld(true)));
      const on = torch.intensity / 2.6;
      fill.position.set(PL.x - fx_ * 0.9 + fz_ * 0.5, PL.y + 2.0, PL.z - OZ - fz_ * 0.9 - fx_ * 0.5);
      fill.intensity = area() === "top" ? 0 : 1.5 + 0.3 * on;
      bounce.position.set(PL.x + fx_ * 2.6, PL.y + 1.5, PL.z - OZ + fz_ * 2.6);
      bounce.intensity = 1.05 * on;
    };
    const charge = (k) => {
      if (!G.chg && G.bat < 0.96) snd9("lampOn", 0.6, A.px, A.pz);
      G.chg = 1;
      G.bat = Math.min(1, G.bat + k);
    };
    const cells = (dt) => {
      MINE.cells.forEach((q) => {
        if (q.got) return;
        q.badge.position.y = 0.95 + 0.06 * Math.sin(F.t * 2.4 + q.x);
        if (!G.on || hyp(q.x - A.px, q.z - A.pz) > 1.15 || G.bat > 0.97) return;
        q.got = true;
        q.g.visible = false;
        snd9("lampOn", 0.8, q.x, q.z);
        G.bat = Math.min(1, G.bat + A.S.torch.cell);
        F.log.push([+F.t.toFixed(2), "cell"]);
      });
      // λάμπες στον τοίχο: στέκεσαι δίπλα, και ανάβουν. Ποτέ από μόνες τους καθώς περνάς τρέχοντας
      MINE.carb.forEach((q, i) => {
        if (q.lamp.to === 1 || !G.on || (i === 0 && LVL.i < 3) || q.out) return;
        const d = hyp(q.x - A.px, q.z - A.pz);
        q.h = d < 1.7 && (LVL.sp || 0) < 1.6 ? (q.h || 0) + dt : Math.max(0, (q.h || 0) - dt);
        if (q.h > 0.15 && !q.s) (q.s = 1), play("hiss", 0.22, q.x, q.z);
        if (q.h > A.S.carbide.hold) light(q);
      });
    };
    const light = (q) => {
      burn(q, true, 0.7);
      snd9("lampOn", 0.9, q.x, q.z);
      F.log.push([+F.t.toFixed(2), "wick"]);
    };

    // ---- Ό,τι φαίνεται και ακούγεται γύρω ----
    const night = (dt) => {
      const a = area() || G.area || "adit",
        q = A.S.air[a],
        cut = dt > 1 || a !== G.area,
        top = a === "top";
      G.area = a;
      moon.intensity = top ? 1.15 : 0;
      moon.color.setHex(top ? 0xffc2a0 : G.moon0);
      rend.toneMappingExposure = top ? 1.15 : 1.3;
      scene.fog.density = cut ? q[0] : mix(scene.fog.density, q[0], Math.min(1, dt));
      scene.fog.color.setHex(q[1]);
      amb.intensity = POST.on ? (top ? 0.42 : 0.055) : top ? 0.6 : 0.22;
      amb.color.setHex(top ? 0xa89cb4 : 0x6a6e78);
      LVL.veil = top ? 0.35 : 1;
      LVL.lights = 1;
    };
    const NOISE = { adit: ["drip", "timber", "drip"], gallery: ["drip", "drip", "timber", "pick"], shaft: ["drip", "timber", "pick"] };
    const world = (dt) => {
      if ((G.am -= dt) > 0 || LVL.outro || G.hush || LVL.ride) return;
      G.am = U(6, 12);
      const w = U(0, TAU),
        x = A.px + Math.sin(w) * 9,
        z = A.pz + Math.cos(w) * 9,
        L = NOISE[area()];
      L ? snd9(of(L), U(0.3, 0.52), x, z) : play("gust", 0.35, x, z);
    };
    const feet = (dt) => {
      G.ft += (LVL.sp || 0) * dt;
      if (jy > 0 || LVL.ride || G.ft < ((LVL.sp || 0) > 2.75 ? 1.15 : 0.72)) return;
      G.ft = 0;
      const k = G.wet ? "wade" : area() === "top" ? "crunch" : "step";
      play(k, (G.wet ? 0.5 : 0.22) * ((LVL.sp || 0) > 2.75 ? 1.2 : 0.8) * U(0.85, 1.1), A.px, A.pz);
    };
    const folkAt = (Q, ry) => LVL.folk.forEach((g, i) => (Q ? ((g.visible = true), g.position.set(Q[i][0], 0, Q[i][1] + OZ), (g.rotation.y = ry[i])) : (g.visible = false)));

    // ==== Η ΠΙΣΤΑ ====
    const CAST = {
      // ποιοι στέκονται πού σε κάθε περιοχή
      gallery(i) {
        clearAll();
        post(0, -16.2, -3.4, 0, "stand", { sleep: true });
        post(1, -6.4, -8.4, PI / 2, "lean", { sleep: true });
        post(2, 15.2, -7.2, -PI / 2, "stand", { sleep: true });
        if (i < 5) post(3, 20.6, 0.6, PI, "turn", { sleep: true });
      },
      shaft(i) {
        clearAll();
        if (i > 9) return;
        post(0, -15, -41.8, PI / 2, "lean", { sleep: true });
        post(1, 7.6, -58.2, 0, "stand", { sleep: true });
        post(2, 14.2, -42.6, 0.6, "turn", { sleep: true });
      },
    };
    const WHEN = { wind: 0, lamp: 1, bars: 1, frozen: 1, cage: 2, blind: 3, pool: 3, down: 3, drained: 4, timber: 4, knock: 4, freed: 5, points1: 6, points2: 6, cart: 7, hall: 7, power: 9, call: 10, ding: 10, shock: 10, drop: 10 };
    const CROWD = [[-3.7, -45.45], [-2.3, -45.5], [-3.0, -44.85], [-3.45, -46.2], [-2.55, -46.25]];
    const RACK = { x: 1.4, z: -28.9 };
    const GATE = { x0: -4.3, x1: -1.7, z0: -46.25, z1: -45.7 };
    const init = (i) => {
      const f0 = fx(),
        M = MINE.M();
      G = { on: i > 0, has: i > 1, bat: i ? 0.9 : 1, m: 1, bt: 1.5, am: 4, ft: 0, w: 0, sg: 0, moon0: G.moon0 === undefined ? moon.color.getHex() : G.moon0, area: "" };
      Object.keys(WHEN).forEach((k) => i > WHEN[k] && A.done.add(k));
      tOn = true;
      bindLamps();
      makeBird();
      A.grp.add(bird.g);
      if (typeof SND9 !== "undefined" && SND9.ready) SND9.ready("alaska");
      rides = MINE.rides.make(A, H);
      MINE.carb.forEach((q, k) => ((q.h = q.s = 0), (q.out = false), (q.lamp.to = (k === 0 && i > 2) || (k > 0 && k < 5 && i > 6) ? 1 : 0)));
      f0.work.forEach((q) => (q.lamp.to = i === 9 ? 1 : 0));
      if (i === 10) f0.work[3].lamp.to = 1;
      MINE.cells.forEach((q) => ((q.got = false), (q.g.visible = true)));
      f0.torch.visible = i < 1;
      f0.water.visible = true;
      f0.water.position.y = i < 4 ? 0.9 : 0.14;
      const pts = LVL.objs[5].pts;
      f0.lever.forEach((l, k) => (l.rotation.z = i > 5 || pts[k].got ? -0.55 : 0.55));
      f0.cart.visible = true;
      f0.knife.rotation.x = i > 8 ? 0 : 0.9;
      f0.hand.rotation.z = PI / 2;
      f0.bulb.material = M.signal;
      f0.bulbG.material.color.setHex(0xff5030);
      f0.bulb.visible = f0.bulbG.visible = i > 8;
      f0.carGate.scale.x = 1;
      f0.gate.position.y = 0;
      f0.car.visible = false;
      f0.car.position.y = -6;
      f0.pit.visible = true;
      LVL.block.length = 0;
      if (i < 11) LVL.block.push(GATE);
      else (f0.car.visible = true), (f0.car.position.y = 0), (f0.gate.position.y = 2.3), (f0.carGate.scale.x = 0.14), (f0.pit.visible = false);
      clearAll();
      foes().forEach((f) => (f.g.position.y = 0));
      if (i < 3) {
        if (i < 2) post(0, -5.6, 55, PI / 2, "stand", { hold: true, pen: [-6.3, 53.8, -2.95, 56.2] });
        if (i === 2) A.done.delete("blind");
      } else if (i < 7) CAST.gallery(i);
      else CAST.shaft(i);
      if (i === 10 && A.done.add("ding") && A.done.add("shock") && A.done.add("drop") && A.done.add("call")) G.w = 14.6; // σε συνέχεια: το γεμάτο κλουβί έχει ήδη πέσει
      if (i === 11) LVL.arm();
      G.cast = i < 3 ? "adit" : i < 7 ? "gallery" : "shaft";
      if (i === 2) G.cast = "";
      torch.intensity = 0;
      torch.shadow.camera.near = 0.45;
      if (!T0) T0 = { p: torch.position.clone(), t: torch.target.position.clone(), n: torch.penumbra };
      torch.penumbra = 1;
      if (np0 === null) (np0 = NP.visible), (NP.visible = false); // η αυλή του Πόλου: 45.000 τρίγωνα πίσω από την πέτρα
      fill = new THREE.PointLight(0xffd9b0, 0, 4.5, 1.4);
      bounce = new THREE.PointLight(0xffe2bc, 0, 8.5, 1.3);
      A.grp.add(fill, bounce);
      LVL.look = aimLamp;
      // η προειδοποίηση στην άκρη της οθόνης: στενή, σαν κρύα ανάσα, όχι γαλάζιο φως
      A.side.forEach((q, r) => ((q.css = q.css || q.e.style.cssText), (q.e.style.width = "11%"), (q.e.style.background = "radial-gradient(ellipse 100% 62% at " + (r ? "100%" : "0%") + " 50%,rgba(196,192,184,.34),rgba(120,116,110,.14) 45%,transparent 76%)")));
      LVL.slow = 1;
      LVL.refuge = null;
      night(99);
    };

    // ---- 3. Το κλουβί ----
    // Κουδούνι, σιωπή. Έρχεται. Είναι γεμάτο. Πέφτει. Και τότε έρχονται από παντού, ώσπου να ξανανέβει άδειο.
    const call = (dt) => {
      const Q = A.S.call,
        f = fx(),
        w0 = G.w,
        w = (G.w = w0 + dt),
        M = MINE.M(),
        hit = (t) => w0 < t && w >= t,
        green = (k) => ((f.bulb.material = k ? M.cell : M.signal), f.bulbG.material.color.setHex(k ? 0x60ff90 : 0xff5030)),
        T1 = Q.full + Q.hold, // έφυγε
        T2 = T1 + 2.2; // αρχίζει η αναμονή
      LVL.objs[10].pts[0].mk.visible = w > T2 && !LVL.refuge; // στη σιωπή καμία ένδειξη πάνω στη θύρα
      f.cord.rotation.x = 0.5 * Math.exp(-w * 2) * Math.sin(w * 9);
      if (w < T1) {
        G.hush = G.calm = true;
        F.mood = "off";
        f.hand.rotation.z = mix(PI / 2, -PI / 2, ss(0, Q.come, w));
        f.car.visible = w > 7;
        f.car.position.y = -6 * (1 - ss(7.2, Q.come, w));
        if (hit(Q.come)) once("ding"), snd9("bell", 0.55, -3, -45), green(true);
        if (w > Q.come) {
          // η κάμερα γυρίζει ήρεμα προς το κλουβί
          LVL.lock = 0.2;
          manualT = Math.max(manualT, 0.2);
          const a = Math.atan2(-3 - A.px, -47.6 - A.pz);
          camYaw += ad(camYaw, a) * Math.min(1, dt * 3.4);
          // και η ματιά προχωρά ως μπροστά στη θύρα
          if (!LVL.eye) {
            const e = new THREE.Vector3(-2.55, 1.62, -43.1 + OZ);
            const k = () => ss(Q.come + 0.2, Q.full - 0.3, G.w) * (1 - ss(T1 + 0.5, T1 + 1.6, G.w)),
              q0 = new THREE.Quaternion(),
              q1 = new THREE.Quaternion();
            LVL.eye = (q) => q.lerp(e, k());
            LVL.look = () => {
              G.scene = k();
              q0.copy(cam.quaternion);
              cam.lookAt(-3, 1.45, -46 + OZ);
              q1.copy(cam.quaternion);
              cam.quaternion.copy(q0).slerp(q1, k());
              aimLamp();
            };
          }
          pitch += (0.04 - pitch) * Math.min(1, dt * 3);
          player.rotation.y += ad(player.rotation.y, a) * Math.min(1, dt * 4);
          f.gate.position.y = 2.3 * ss(Q.come + 0.5, Q.come + 1.3, w);
          f.carGate.scale.x = 1 - 0.86 * ss(Q.come + 0.9, Q.full - 0.2, w);
          // για μια στιγμή δεν βλέπεις τι έχει μέσα
          torch.intensity = Math.min(torch.intensity, 2.6 * (1 - 0.93 * ss(Q.come + 0.5, Q.come + 1.2, w) * (1 - ss(Q.full - 0.04, Q.full, w))));
          if (w >= Q.full) torch.intensity = 2.6;
        }
        if (hit(Q.come + 0.5)) play("gate", 0.5, -3, -46);
        if (hit(Q.full)) {
          // ΤΟ ΕΝΑ ΞΑΦΝΙΑΣΜΑ: ώμο με ώμο, όλοι γυρισμένοι προς τα έξω
          once("shock");
          SCORE.bang && SCORE.bang();
          A.side[0].to = A.side[1].to = 0.8;
          CROWD.forEach((q, k) => post(k, q[0], q[1] - 1.5, Math.atan2(-2.55 - q[0], -43.1 - q[1]), k < 3 ? "reach" : "stand", { stage: true, hold: true }));
        }
        if (w > Q.full) {
          // ξεχύνονται ως το κατώφλι, και το κλουβί τους τραβά πίσω πριν πέσει
          const k = ss(Q.full, Q.full + 0.16, w) * (1 - ss(T1 - 0.16, T1, w));
          foes().forEach((f, n) => f.stage && put(f, CROWD[n][0], CROWD[n][1] - 1.5 * (1 - k)));
        }
      }
      if (hit(T1)) play("gate", 1, -3, -46, true), play("cable", 0.9, -3, -46);
      if (w >= T1 && w < T2) {
        const k = w - T1;
        f.gate.position.y = 2.3 * (1 - ss(0, 0.22, k));
        f.car.position.y = -11 * k * k;
        foes().forEach((q) => q.stage && ((q.g.position.y = -11 * k * k), k > 0.7 && (off(q), (q.g.position.y = 0))));
        if (hit(T1 + 1.3)) once("drop"), play("crash", 1, -3, -48, true), A.dustAt(-3, -45.4);
        f.hand.rotation.z = mix(-PI / 2, PI / 2, ss(0, 0.5, k));
        f.carGate.scale.x = 1;
        green(false);
      }
      if (w > T1 + 1.6 && LVL.eye) (LVL.eye = null), (LVL.look = aimLamp), (G.scene = 0);
      if (w < T2) return;
      // η μεγάλη αναμονή
      if (!G.wt) {
        G.wt = true;
        clearAll();
        foes().forEach((q) => (q.g.position.y = 0));
        f.car.visible = false;
        f.car.position.y = -6;
        G.hush = G.calm = false;
        once("wait");
        snd9("pick", 0.9, -14, -39.5, true);
      }
      const t = w - T2,
        t0 = w0 - T2,
        now = (q) => t0 < q && t >= q;
      F.mood = t < 2.5 ? "near" : "chase";
      f.hand.rotation.z = mix(PI / 2, -PI / 2, clamp(t / Q.wait, 0, 1));
      Q.in.forEach((q, k) => now(q[0]) && (post(k, q[1], q[2], 0, "stand", { back: [q[1], q[2]] }), snd9("boots", 1, q[1], q[2], true)));
      Q.out.forEach((q, k) => now(q) && (burn(f.work[k], false, 3.5), snd9("lampOn", 0.5, f.work[k].x, f.work[k].z), F.log.push([+F.t.toFixed(2), "dark" + (k + 1)])));
      // και οι λάμπες του παίκτη τελειώνουν, μία μία
      [MINE.carb[5], MINE.carb[6], MINE.racks[3]].forEach((q, k) => now(Q.burn[k]) && ((q.out = true), q.lamp.to === 1 && (burn(q, false, 4), play("puff", 0.7, q.x, q.z, true))));
      if (t > Q.wait - 8) {
        f.car.visible = true;
        f.car.position.y = -6 * (1 - ss(Q.wait - 7, Q.wait, t));
        if (!G.lp) (G.lp = loop("lift")), G.lp.at(-3, -48), F.log.push([+F.t.toFixed(2), "coming"]);
        G.lp.vol(0.55 * ss(Q.wait - 8, Q.wait - 2, t) * (1 - ss(Q.wait, Q.wait + 1, t)));
      }
      f.gate.position.y = 2.3 * ss(Q.wait + 0.1, Q.wait + 1, t);
      f.carGate.scale.x = 1 - 0.86 * ss(Q.wait + 0.1, Q.wait + 1, t);
      // πολλή ώρα στο σκοτάδι: το βέλος δείχνει το ράφι, ώσπου να σταθεί στο φως του
      G.dk = pool(A.px, A.pz) ? 0 : (G.dk || 0) + dt;
      LVL.refuge = t < Q.wait && G.dk > Q.dark ? RACK : null;
      if (LVL.refuge || t < 4) (G.sg = 0.3), (G.sk = "safe");
      if (now(Q.wait)) {
        snd9("bell", 0.9, -3, -45, true);
        play("gate", 0.7, -3, -46);
        green(true);
        once("open");
        f.pit.visible = false;
        LVL.block.length = 0;
        GUIDE.say && GUIDE.say("run");
      }
    };

    const tick = (dt, i) => {
      const f = fx(),
        a = area(),
        T = A.tI,
        x = A.px,
        z = A.pz,
        h = LVL.objs[i] ? LVL.objs[i].pts[0].h || 0 : 0;
      F.mood = "calm";
      sign(G.sg > 0 ? G.sk : "");
      G.sg = Math.max(0, G.sg - dt);
      if ((G.ff = (G.ff || 0) - dt) <= 0) (G.ff = 0.2), A.flow();
      if (room() && ((G.vt = (G.vt || 0) - dt) <= 0 || room() !== G.room)) (G.vt = 0.1), (G.room = room()), portals();
      if (G.vis && area() !== "top") frameRooms();
      // κάθε περιοχή στήνει τους δικούς της μόλις μπεις
      if (a && a !== G.cast) (G.cast = a), CAST[a] ? CAST[a](i) : a === "top" && clearAll();
      foes().forEach((q) => q.act && !q.stage && miner(q, dt));
      lamp(dt);
      cells(dt);
      const d = nearest();
      birdTick(G.hush ? 0.15 : a === "top" ? 1 : ss(A.S.bird.hush, A.S.bird.sing, d), dt);
      if (d < 5) F.mood = "near";
      feet(dt);
      world(dt);
      // στην πλημμυρισμένη στοά βαδίζεις πιο αργά, ακόμη κι όταν κατέβει το νερό
      G.wet = room() === "sump";
      LVL.slow = G.wet ? 0.72 : 1;
      f.drum.rotation.x += dt * (G.w > 0 && (G.w < 11 || G.w > 24) ? 1.4 : 0);

      // ---- 1. Η στοά
      if (i === 0 && T > 0.8) once("wind", () => play("gust", 0.8, x, z + 4));
      if (i === 1) {
        if (!G.on) {
          G.on = true;
          f.torch.visible = false;
        }
        once("lamp", () => play("knife", 0.35, x, z));
        // το μάθημα: κάποιος πίσω από το κάγκελο. Στο φως άγαλμα, αλλιώς πλησιάζει
        const q = foes()[0];
        if (z < 60.4 && once("bars")) (q.hold = false), (G.sg = 9), (G.sk = "light"), snd9("pick", 0.7, -5, 55, true);
        if (A.done.has("bars") && q.lit > 0.4) once("frozen");
        if (q.pen && q.un > 0.6 && X(q) > -3.1 && q.pn !== "reach") pose(q, "reach", 0, 0.5);
      }
      if (i >= 2 && !A.done.has("cage") && a === "adit") {
        G.has = true;
        once("cage", () => snd9("trill", 0.7, x, z));
        if (i === 2) (G.sg = 7), (G.sk = "bird");
      }
      if (i === 2) {
        // τη στιγμή που ανάβεις τη λάμπα, κάποιος έρχεται από την τυφλή στοά. Η λίμνη του φωτός τον σταματά
        if (room() === "drift" && foes()[1].act !== true) off(foes()[0]), post(1, -23, 57.4, PI, "stand", { hold: true });
        if (room() === "winze" && once("blind")) foes()[1].act || post(1, -23, 57.4, PI, "stand"), (foes()[1].hold = false), snd9("boots", 1, -23, 54, true);
        if (h > 0 && !G.hs) (G.hs = 1), play("hiss", 0.4, -26.6, 43);
      }
      if (i === 3 && a === "adit") {
        if (once("pool")) light(MINE.carb[0]), (G.sg = 0);
        if (T > 1.2) once("down", () => snd9("timber", 0.6, -23, 41));
      }

      // ---- 2. Η κύρια στοά
      if (i === 3 && h > 0) {
        f.valve.rotation.z += dt * 2.6;
        if ((G.pt = (G.pt || 0) - dt) <= 0) (G.pt = 3.3), play("pump", 0.7, -7.5, 18);
      }
      if (i >= 4 && a === "gallery") {
        if (once("drained")) (G.dr = 0), snd9("water", 1, -2, 15.8, true);
        if (G.dr != null) (G.dr += dt), (f.water.position.y = mix(0.9, 0.14, ss(0, 3.4, G.dr))), G.dr > 4 && (G.dr = null);
        f.fly.rotation.z += dt * 3.2;
        if (i === 4 && (G.pt = (G.pt || 0) - dt) <= 0 && hyp(x + 7, z - 17) < 12) (G.pt = 3.4), play("pump", 0.3, -7.5, 18);
      }
      if (i === 4 && a === "gallery") {
        // οι ζωντανοί χτυπούν την πέτρα: τρία χτυπήματα, από τη μεριά τους
        if (T > 2.5 && once("knock")) [0, 0.55, 1.1].forEach((t) => after(t + 0.01, () => snd9("pick", 0.8, 23, 18, true)));
        if (T > 4.5 && once("timber")) snd9("timber", 0.9, x, z - 5), A.dustAt(x + Math.sin(camYaw) * 4, z + Math.cos(camYaw) * 4);
      }
      if (i === 5 && once("freed")) play("breath", 0.5, 24, 19), post(3, 15.6, 12.9, 0.8, "stand", { sleep: true }), post(4, 20.4, -7.4, 0, "lean", { sleep: true });
      if (i === 5 || i === 6) LVL.objs[5].pts.forEach((p, k) => {
        G.lv = G.lv || {};
        if (p.got && G.lv[k] === undefined) (G.lv[k] = 0), once(A.done.has("points1") ? "points2" : "points1");
      });
      if (G.lv) for (const k in G.lv) if (G.lv[k] < 1) G.lv[k] === 0 && snd9("points", 1, LVL.objs[5].pts[k].x, LVL.objs[5].pts[k].z), (G.lv[k] = Math.min(1, G.lv[k] + dt * 2.2)), (f.lever[k].rotation.z = mix(0.55, -0.55, ss(0, 1, G.lv[k])));
      f.cart.visible = i < 7;
      // οι δύο ζωντανοί: στον στάβλο, και στο τέλος δίπλα στο φορτηγό
      if (a === "gallery" && i < 5 && MINE.rooms.stable.visible) folkAt([[24.8, 19.4], [23.2, 20.2]], [-2.4, 3]);
      else if (a === "top") folkAt([[6.4, -92.2], [5.4, -94.6]], [-1.9, -1.4]);
      else folkAt(null);

      // ---- 3. Ο θάλαμος
      if (a === "shaft") {
        if (once("hall")) (G.am = 7), snd9("drip", 0.8, 3, -38);
        // το ράφι με τις λάμπες είναι το ασφαλές φως: το δείχνει μόλις μπει, και ξανά την πρώτη φορά που σταθεί εκεί
        if (i < 10 && T > 1.2 && once("safe1")) (G.sg = 7), (G.sk = "safe"), (G.rf = 4.5);
        if (i < 10 && hyp(x - 1.4, z + 28.2) < 2.4 && once("safe2")) (G.sg = 4), (G.sk = "safe");
        G.rf = Math.max(0, (G.rf || 0) - dt);
        if (i < 10) LVL.refuge = G.rf > 0 && hyp(x - 1.4, z + 28.2) > 2.4 ? RACK : null;
        if (i === 8 && h > 0) f.knife.rotation.x = 0.9 * (1 - 0.35 * Math.min(1, h / 3));
        if (i === 9 && once("power")) {
          play("knife", 1, 17, -34.6);
          f.knife.rotation.x = 0;
          f.work.slice().sort((p, q) => hyp(p.x - 17, p.z + 36) - hyp(q.x - 17, q.z + 36)).forEach((q, k) => after(0.5 + k * 0.8, () => (burn(q, true, 0.6), snd9("lampOn", 0.8, q.x, q.z))));
          f.bulb.visible = f.bulbG.visible = true;
        }
        if (i === 10) {
          if (once("call")) snd9("bell", 1, -0.3, -45.4), clearAll();
          call(dt);
        }
      }
      if (i === 11 && a === "shaft") F.mood = "chase";
      if (a === "top") {
        if (once("top")) (A.run = null), (G.w = 0), play("gust", 0.6, 0, -80), after(1.5, () => snd9("trill", 0.6, A.px, A.pz));
        F.mood = "calm";
      }
    };

    // ---- Διαδρομές ----
    const H = { lit: inBeam, pose, strike, snd: snd9, loop, charge, sign };
    const quit = (R) => {
      sign("");
      if (R.loop) R.loop.stop();
      if (G.lp) G.lp.stop(), (G.lp = null);
      $("fade").style.opacity = 0;
      LVL.area.ride.visible = false;
      foes().forEach((f) => (off(f), (f.g.position.y = 0)));
      crouchAmt = 0;
    };
    const ride = (R, dt) => {
      LVL.refuge = null;
      const wd = POW.wd(dt),
        up = R.kind === "lift";
      climb = false;
      if (up) once("run"), (A.run = A.run || { t: 0 });
      F.step(wd, PL.x, PL.z - OZ, false);
      F.mood = up ? "chase" : (R.S || 0) > 50 ? "near" : "calm";
      const end = rides[R.kind](R, wd);
      lamp(wd);
      birdTick(up ? 1 - (R.near || 0) : R.chase && !R.chase.end ? ss(1, 11, R.chase.d) * 0.6 : 0.8, wd);
      carry(dt);
      hud9();
      const lost = hurt >= 0.999;
      if (!end && !lost) return false;
      quit(R);
      const b = lost ? R.l.a : R.l.b;
      LVL.here = null;
      for (const k in LVL.area) LVL.area[k].visible = false;
      PL.set(b.x, 0, b.z + OZ);
      if (lost) {
        LVL.ride = null;
        hud();
        finish(false);
        return false;
      }
      LVL.area[up ? "top" : "shaft"].visible = true;
      camYaw = player.rotation.y = b.ry;
      pitch = 0.1;
      once(up ? "up" : "stopped");
      if (up) A.run = null;
      cut(900);
      LVL.ride = null;
      LVL.save();
      return true;
    };

    // ---- Το τέλος: αυγή, το κλουβί στο χιόνι ----
    // Αφήνει το κλουβί, φεύγει προς το φορτηγό και γίνεται μικρός. Μένει το κλουβί μπροστά. Κελαηδά, ώρα. Και μετά σωπαίνει.
    const outro = (dt) => {
      const t = (G.o = (G.o || 0) + dt),
        f = fx();
      if (!G.oz) {
        G.oz = true;
        once("outro");
        F.hush = true;
        sign("");
        G.px = PL.x - 0.55;
        G.pz = PL.z - OZ - 0.45;
        G.fx = PL.x;
        G.fz = PL.z - OZ;
        const e = new THREE.Vector3(G.px + 0.3, 0.42, G.pz + OZ + 0.86),
          q0 = new THREE.Quaternion(),
          q1 = new THREE.Quaternion(),
          k = () => ss(1.6, 5, G.o);
        LVL.eye = (w) => w.lerp(e, k());
        LVL.look = () => {
          q0.copy(cam.quaternion);
          cam.lookAt(G.px + 0.42, 0.5, G.pz + OZ);
          q1.copy(cam.quaternion);
          cam.quaternion.copy(q0).slerp(q1, k());
          cam.updateMatrixWorld(true);
        };
        play("morning", 0.9, A.px, A.pz);
      }
      F.mood = "off";
      PL.y = jy = vy = 0;
      // σκύβει, αφήνει το κλουβί, σηκώνεται, και περπατά προς τους άλλους
      crouchAmt = ss(0.4, 1.1, t) * (1 - ss(1.6, 2.2, t));
      const far = [3.3, -98.6],
        dx = far[0] - G.fx,
        dz = far[1] - G.fz,
        l = hyp(dx, dz),
        w = clamp((t - 2.3) * 1.75, 0, l),
        go = w > 0 && w < l;
      INT.mv = go;
      LVL.sp = go ? 1.75 : 0;
      if (w > 0) PL.set(G.fx + (dx / l) * w, 0, G.fz + (dz / l) * w + OZ);
      player.rotation.y += ad(player.rotation.y, t < 2.2 ? PI + 0.8 : go ? Math.atan2(dx, dz) : 1.9) * Math.min(1, dt * 4);
      if (t > 1.5 && !G.set) G.set = [G.px, 0.36, G.pz];
      f.cageL.position.set(G.px + 0.5, 0.8, G.pz + 0.7);
      f.cageL.intensity = 0.9 * ss(2, 5, t);
      manualT = 1;
      camYaw += ad(camYaw, PI) * Math.min(1, dt * 1.6);
      pitch += (0.05 - pitch) * Math.min(1, dt * 1.1);
      const sing = t < 9.2;
      G.still = true;
      birdTick(sing ? 1 : 0, dt);
      if (sing && t > 2.6 && (G.ot = (G.ot || 0) - dt) <= 0) (G.ot = 1.9), snd9(G.ot2 ? "trill" : "chirp", 0.7, A.px, A.pz), (G.ot2 = !G.ot2);
      // σωπαίνει. Τίποτα άλλο δεν αλλάζει
      if (!sing) once("mute");
      if (t > 12.4) ($("fade").style.transition = ""), ($("fade").style.opacity = 1);
      F.step(dt, PL.x, PL.z - OZ, false);
      if (t <= 12.9) return false;
      $("fade").style.opacity = 0;
      return true;
    };

    return {
      sounds: SOUNDS,
      init,
      night,
      outro,
      ride,
      tick: (dt, i) => {
        if (!bird || (LVL.ride && LVL.ride.kind !== "ladder")) return;
        if (LVL.outro) return folkAt([[6.4, -92.2], [5.4, -94.6]], [-1.9, -1.4]), carry(dt), hud9();
        tick(dt, i);
        carry(dt);
        hud9();
      },
      climb(l) {
        if (!l.kind) [0.1, 0.6, 0.95, 1.3, 1.9, 2.3].forEach((t) => after(t, () => play("step", 0.4, A.px, A.pz)));
      },
      arrive() {
        foes().forEach((f) => (f.cool = Math.max(f.cool || 0, 1)));
      },
      stop() {
        el.className = shown = "";
        sign("");
        if (typeof SND9 !== "undefined") SND9.hush();
        if (bird) bird.g.parent && bird.g.parent.remove(bird.g), bird.dispose(), (bird = null);
        torch.intensity = 0;
        torch.angle = 0.6;
        cone.visible = false;
        LVL.veil = LVL.zoom = 0;
        LVL.eye = LVL.look = LVL.refuge = null;
        fx().cageL && (fx().cageL.intensity = 0);
        torch.shadow.camera.near = 0.5;
        if (np0 !== null) (NP.visible = np0), (np0 = null);
        if (T0) {
          torch.position.copy(T0.p);
          torch.target.position.copy(T0.t);
          torch.penumbra = T0.n;
          [torch, torch.target].forEach((o) => o.updateMatrix());
          T0 = null;
        }
        [fill, bounce].forEach((l) => l && LIGHTS.src.splice(LIGHTS.src.indexOf(l), 1));
        fill = bounce = null;
        A.side.forEach((q) => q.css && ((q.e.style.cssText = q.css), (q.css = null)));
        LVL.lights = LVL.slow = 1;
        if (G.moon0 !== undefined) moon.color.setHex(G.moon0);
        if (LVL.area && LVL.area.ride) LVL.area.ride.visible = false;
        (foes() || []).forEach((f) => ((f.g.position.y = 0), (f.act = f.stage = false), (f.pn = null)));
        hand = null;
        handT = 0;
        rides = null;
        G = {};
        climb = false;
      },
    };
  },
);
