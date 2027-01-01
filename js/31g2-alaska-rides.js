// Αλάσκα: οι δύο διαδρομές. Το βαγονέτο στις γραμμές και ο ανελκυστήρας στο φρεάτιο.
//
// Ο παίκτης δεν ταξιδεύει: στέκεται στην περιοχή «ride» (ORIGIN) και περνά δίπλα του ο κόσμος. Η στοά είναι 24 ίδια κομμάτια που
// ξαναμπαίνουν μπροστά μόλις μείνουν πίσω (InstancedMesh), και στρίβει γιατί κάθε κομμάτι μετατοπίζεται όσο το τετράγωνο της
// απόστασής του. Τίποτα δεν κουνά την κάμερα.
//   Βαγονέτο: δύο διακλαδώσεις, διαλέγεις στρίβοντας τον μοχλό. Αριστερά χαμηλά δοκάρια (σκύβεις), δεξιά κάποιος τρέχει πίσω σου
//   (γυρίζεις τον φακό πάνω του). Οι πινακίδες πάνω από κάθε άνοιγμα το λένε πριν.
//   Ανελκυστήρας: σκαρφαλώνουν στο πλέγμα. Όποιον φωτίσεις λίγο, αφήνει και πέφτει.
MINE.rides = (() => {
  const { add, B, cyl, rod, V, glow, quiet } = GREEN,
    { log, rocks, light, sheet } = MINE,
    PI = Math.PI,
    OZ = 400,
    R = { ORIGIN: [0, -150] },
    [OX, OZ0] = R.ORIGIN,
    LEN = 2.6, // μήκος ενός κομματιού στοάς
    N = 24,
    BACK = 5,
    CH = 15.6, // μήκος της διακλάδωσης
    SIDE = 2.7,
    ss = (a, b, v) => {
      const k = clamp((v - a) / (b - a), 0, 1);
      return k * k * (3 - 2 * k);
    },
    mix = (a, b, k) => a + (b - a) * k;
  // Τι έχει η διαδρομή, σε μέτρα από την αρχή. L, R: μόνο σε εκείνον τον κλάδο
  const TRACK = {
    end: 236,
    v: 7.6,
    forks: [62.4, 150.8], // πολλαπλάσια του LEN, για να μη μένει κενό
    beams: [{ s: 42, soft: true }, { s: 94, b: [0, -1] }, { s: 108, b: [0, -1] }, { s: 124, b: [0, -1] }, { s: 194, b: [1, -1] }, { s: 212, b: [1, -1] }],
    figs: [[22, 1], [33, -1], [84, 1, 0, 1], [100, -1, 0, 1], [117, 1, 0, 1], [90, 1, 0, -1], [136, -1], [143, 1], [172, -1, 1, 1], [186, 1, 1, 1], [200, -1, 1, 1], [186, 1, 1, -1], [204, -1, 1, -1]],
    runs: [{ s: 88, b: [0, 1] }, { s: 176, b: [1, 1] }], // αρχίζει να τρέχει πίσω από το βαγονέτο
    rack: 178, // μόνο αριστερά, στη δεύτερη: γεμίζει τη μπαταρία
    signs: [["🧎", "👣"], ["🔋", "👣"]],
  };
  R.TRACK = TRACK;
  let M = null,
    W = null; // ό,τι χτίστηκε

  // πολλά σχήματα του ίδιου υλικού ➜ ένα InstancedMesh ανά υλικό
  const pour = (src, n) => {
    const by = new Map();
    src.updateMatrixWorld(true);
    src.traverse((o) => {
      if (!o.isMesh) return;
      const k = o.material;
      if (!by.has(k)) by.set(k, []);
      const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      by.get(k).push(q.applyMatrix4(o.matrixWorld));
    });
    return [...by].map(([m, L]) => {
      const g = new THREE.BufferGeometry();
      [["position", 3], ["normal", 3], ["uv", 2]].forEach(([k, d]) => {
        const a = new Float32Array(L.reduce((s, q) => s + q.attributes[k].array.length, 0));
        let i = 0;
        L.forEach((q) => (a.set(q.attributes[k].array, i), (i += q.attributes[k].array.length)));
        g.setAttribute(k, new THREE.BufferAttribute(a, d));
      });
      const o = new THREE.InstancedMesh(g, m, n);
      o.frustumCulled = false;
      o.castShadow = o.receiveShadow = true;
      o.userData.dyn = true;
      return o;
    });
  };
  // ένα κομμάτι στοάς, από z = 0 ως −LEN
  const piece = () => {
    const q = new THREE.Group(),
      K = MINE.rnd(77),
      w = 1.62,
      h = 2.62;
    // προφίλ: αριστερό τοίχωμα, καμάρα, δεξί. Οι δύο άκρες ίδιες και συμμετρικές: κάθε δεύτερο κομμάτι μπαίνει γυρισμένο ανάποδα
    sheet(q, 4, 14, (u, v) => {
      const a = PI * (1 - v),
        e = Math.sin(u * PI),
        b = 0.24 * (MINE.noise(Math.abs(v - 0.5) * 18, 2, 5) - 0.5) + e * 0.3 * (MINE.noise(v * 7, u * 3, 9) - 0.5),
        x = Math.cos(a) * (w + b) * (1 + 0.16 * Math.sin(a)),
        y = Math.pow(Math.max(0, Math.sin(a)), 0.42) * (h + b) - 0.06;
      return [x, y, 0.14 - u * (LEN + 0.28), u * 2, v * 5]; // λίγο μακρύτερο: στη στροφή τα κομμάτια ανοίγουν
    }, M.rockR);
    const f = add(q, new THREE.PlaneGeometry(3.7, LEN).rotateX(-PI / 2), M.mud, 0, -0.03, -LEN / 2);
    for (let i = 0, u = f.geometry.attributes.uv; i < u.count; i++) u.setX(i, u.getX(i) * 1.5);
    f.castShadow = false;
    [-1, 1].forEach((k) => log(q, V(k * 1.36, -0.05, -0.5), V(k * 1.26, 2.3, -0.5), 0.115));
    log(q, V(-1.5, 2.4, -0.5), V(1.5, 2.4, -0.5), 0.12);
    for (let i = 0; i < 7; i++) if (K() > 0.3) quiet(B(q, 0.22, 0.03, LEN * 0.98, M.wood, -1.05 + i * 0.35, 2.52, -LEN / 2));
    for (let i = 0; i < 4; i++) quiet(B(q, 1.2, 0.07, 0.18, M.beam, 0, -0.01, -0.3 - i * 0.65));
    [-0.36, 0.36].forEach((x) => quiet(B(q, 0.055, 0.08, LEN + 0.02, M.rail, x, 0.055, -LEN / 2)));
    return q;
  };
  // η διακλάδωση: θάλαμος με δύο ανοίγματα στο βάθος
  const fork = (g) => {
    const H = 4.8,
      X = 5.6;
    [-X, X].forEach((c) => MINE.wall(g, true, c, -CH, 0, -0.1, H));
    sheet(g, 18, 26, (u, v) => [-X + 2 * X * u, H - 0.3 + 0.5 * Math.sin(u * PI), -CH * v, u * 4, v * 6], M.ceil, 0.5);
    const f = add(g, new THREE.PlaneGeometry(2 * X, CH).rotateX(-PI / 2), M.mud, 0, -0.03, -CH / 2);
    for (let i = 0, u = f.geometry.attributes.uv; i < u.count; i++) u.setXY(i, u.getX(i) * 5, u.getY(i) * 7);
    f.castShadow = false;
    // τοίχοι μπροστά και πίσω, με τα ανοίγματα
    [[0, [[-X, -1.45], [1.45, X]], [[-1.45, 1.45]]], [-CH, [[-X, -SIDE - 1.45], [-SIDE + 1.45, SIDE - 1.45], [SIDE + 1.45, X]], [[-SIDE - 1.45, -SIDE + 1.45], [SIDE - 1.45, SIDE + 1.45]]]].forEach(([z, full, top]) => {
      full.forEach((q) => MINE.wall(g, false, z, q[0], q[1], -0.1, H));
      top.forEach((q) => (MINE.wall(g, false, z, q[0], q[1], 2.95, H), [-1, 1].forEach((k) => log(g, V((q[0] + q[1]) / 2 + k * 1.4, -0.05, z + 0.25), V((q[0] + q[1]) / 2 + k * 1.34, 2.95, z + 0.25), 0.15)), log(g, V(q[0] - 0.2, 3.02, z + 0.25), V(q[1] + 0.2, 3.02, z + 0.25), 0.16)));
    });
    // οι γραμμές που χωρίζουν
    for (const s of [-1, 1]) {
      let a = null;
      for (let i = 0; i <= 16; i++) {
        const k = i / 16,
          p = [s * SIDE * ss(0.12, 0.92, k), -CH * k];
        if (a) {
          const l = Math.hypot(p[0] - a[0], p[1] - a[1]),
            r = Math.atan2(p[0] - a[0], p[1] - a[1]);
          [-0.36, 0.36].forEach((x) => quiet(B(g, 0.055, 0.08, l + 0.03, M.rail, (a[0] + p[0]) / 2 + x, 0.055, (a[1] + p[1]) / 2, 0, r, 0)));
          quiet(B(g, 1.2, 0.06, 0.18, M.beam, (a[0] + p[0]) / 2, -0.012, (a[1] + p[1]) / 2, 0, r, 0));
        }
        a = p;
      }
    }
    rocks(g, -5.4, -15.4, -4.5, -11, 0.9, 61);
    rocks(g, 4.4, -9, 5.4, -3, 0.8, 62);
    [[-4.6, -5], [4.7, -12.6]].forEach((q) => log(g, V(q[0], 0, q[1]), V(q[0], 4.5, q[1]), 0.15));
    log(g, V(-5.4, 4.3, -5), V(5.4, 4.3, -5), 0.16), log(g, V(-5.4, 4.3, -11), V(5.4, 4.3, -11), 0.16);
  };
  // πινακίδα: ξύλινη πλάκα με την εικόνα του κινδύνου
  const sign = (g, x, ch) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const k = c.getContext("2d");
    k.fillStyle = "#1d150e";
    k.fillRect(0, 0, 128, 128);
    k.strokeStyle = "#8a6a34";
    k.lineWidth = 7;
    k.strokeRect(8, 8, 112, 112);
    ICONS.draw(k, ch, 64, 64, 82, "#f0d49a");
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    const m = new THREE.MeshBasicMaterial({ map: t });
    m.userData.keep = true;
    const q = quiet(add(g, new THREE.PlaneGeometry(1.5, 1.5), m, x, 3.86, -CH + 0.5));
    quiet(B(g, 1.64, 1.64, 0.05, M.beam, x, 3.86, -CH + 0.46));
    q.userData.dyn = true;
    return q;
  };

  R.build = (g) => {
    M = MINE.M();
    W = { g, inst: pour(piece(), N + 7) };
    const T = (W.T = new THREE.Group()); // ό,τι ανήκει στο βαγονέτο
    T.position.set(OX, 0, OZ0);
    T.userData.zone = true;
    g.add(T);
    W.inst.forEach((o) => T.add(o));
    W.fork = [0, 1].map((n) => {
      const q = new THREE.Group();
      q.userData.dyn = true;
      fork(q);
      MINE.melt(q);
      TRACK.signs[n].forEach((c, i) => sign(q, i ? SIDE : -SIDE, c));
      q.userData.lamps = [-1, 1].map((k) => {
        const b = quiet(add(q, new THREE.SphereGeometry(0.14, 12, 8), M.signal, k * SIDE + 1.08, 3.72, -CH + 0.5));
        b.userData.dyn = true;
        b.userData.gl = glow(q, k * SIDE + 1.08, 3.72, -CH + 0.6, 1.5, 0xff5030, 0.7);
        return b;
      });
      T.add(q);
      return q;
    });
    W.beams = [0, 1, 2].map(() => {
      // σπασμένο πλαίσιο: ο δοκός κρέμεται στο ύψος του κεφαλιού, με κόκκινο φανάρι
      const q = new THREE.Group();
      log(q, V(-1.6, 1.52, 0), V(1.6, 1.68, 0), 0.17);
      log(q, V(-1.5, 1.95, 0.2), V(1.5, 1.82, 0.16), 0.11);
      for (let i = 0; i < 6; i++) B(q, 0.2, 0.03, 0.9 + (i % 3) * 0.2, M.wood, -1.1 + i * 0.44, 2.0 - (i % 2) * 0.12, 0.1, 0.3 - i * 0.1, 0.1 * i, 0);
      cyl(q, 0.06, 0.06, 0.16, M.signal, 0.62, 1.34, 0.2, 0, 0, 10);
      [0.1, -0.1].forEach((y) => cyl(q, 0.08, 0.08, 0.03, M.iron, 0.62, 1.34 + y, 0.2, 0, 0, 10));
      MINE.melt(q);
      glow(q, 0.62, 1.34, 0.3, 1.5, 0xff4a28, 0.8);
      q.traverse((o) => (o.userData.dyn = true));
      T.add(q);
      return q;
    });
    const k = (W.rack = new THREE.Group());
    for (let i = 0; i < 12; i++) B(k, 0.1, 0.17, 0.1, M.dark, -1.34, 0.9 + (i % 3) * 0.42, -0.9 + Math.floor(i / 3) * 0.6), cyl(k, 0.04, 0.04, 0.03, M.cell, -1.27, 1.03 + (i % 3) * 0.42, -0.9 + Math.floor(i / 3) * 0.6, 0, PI / 2, 10);
    for (let i = 0; i < 3; i++) B(k, 0.24, 0.04, 2.3, M.wood, -1.38, 0.79 + i * 0.42, 0);
    MINE.melt(k);
    glow(k, -1.1, 1.5, 0, 2.2, 0xbfe6b0, 0.5);
    k.traverse((o) => (o.userData.dyn = true));
    T.add(k);
    W.cart = MINE.cart(T, 0, 0, 0);
    W.cart.userData.dyn = true;
    // φανάρι στη μύτη του βαγονέτου
    cyl(W.cart, 0.07, 0.07, 0.14, M.brass, 0, 1.2, -0.84, 0, 0, 12);
    quiet(cyl(W.cart, 0.05, 0.05, 0.02, M.flame, 0, 1.2, -0.92, PI / 2, 0, 12));
    MINE.melt(W.cart);
    glow(W.cart, 0, 1.2, -1.0, 1.1, 0xffc070, 0.7);
    W.cartL = light(T, 0xffb870, 1.1, 8, 0, 1.5, -1.7);
    W.signL = light(T, 0xffc890, 0, 11, 0, 3.0, -4);

    // ---- Το φρεάτιο: δέκα ίδιοι δακτύλιοι που κατεβαίνουν
    const S = (W.S = new THREE.Group());
    S.position.set(OX, 0, OZ0);
    S.userData.zone = true;
    g.add(S);
    const q = (W.rings = new THREE.Group()),
      RH = 2.4,
      e = 2.35;
    q.userData.dyn = true;
    for (let n = -3; n < 6; n++) {
      const y = n * RH;
      for (let s = 0; s < 4; s++) {
        // η πέτρα επαναλαμβάνεται ακριβώς κάθε δακτύλιο, ώστε να μη φαίνεται το άλμα
        sheet(q, 7, 4, (u, v) => {
          const a = (u - 0.5) * 2 * e,
            b = 0.42 * (MINE.noise(u * 5 + s * 9, Math.sin(v * 2 * PI) * 0.8 + 3, Math.cos(v * 2 * PI) * 0.8 + 3) - 0.5) * Math.sin(u * PI);
          return s === 0 ? [a, y + v * RH, -e + b, u * 1.8, v] : s === 1 ? [a, y + v * RH, e + b, u * 1.8, v] : s === 2 ? [-e + b, y + v * RH, a, u * 1.8, v] : [e + b, y + v * RH, a, u * 1.8, v];
        }, M.rock);
      }
      [-1, 1].forEach((k) => (B(q, 2 * e, 0.2, 0.18, M.beam, 0, y, k * (e - 0.2)), B(q, 0.18, 0.2, 2 * e, M.beam, k * (e - 0.2), y, 0)));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c) => B(q, 0.18, RH, 0.18, M.beam, c[0] * (e - 0.2), y + RH / 2, c[1] * (e - 0.2)));
      [-1, 1].forEach((k) => B(q, 0.1, RH, 0.08, M.rail, k * (e - 0.36), y + RH / 2, 0));
      cyl(q, 0.06, 0.06, RH, M.rust, 1.7, y + RH / 2, -1.95, 0, 0, 8);
    }
    MINE.melt(q);
    S.add(q);
    const c = (W.car = new THREE.Group());
    c.userData.dyn = true;
    MINE.melt(c, MINE.liftCar(c, 2.9));
    S.add(c);
    cyl(c, 0.07, 0.07, 0.12, M.brass, 0.9, 2.36, 0.9, 0, 0, 12);
    quiet(add(c, new THREE.SphereGeometry(0.05, 10, 8), M.flame, 0.9, 2.27, 0.9));
    glow(c, 0.9, 2.26, 0.9, 1, 0xffb860, 0.6);
    W.carL = light(S, 0xffb870, 0.75, 6, 0.5, 2.1, 0.5);
    // η μέρα από πάνω: ένα χλωμό τετράγωνο που μεγαλώνει
    W.day = quiet(add(S, new THREE.PlaneGeometry(4.4, 4.4).rotateX(PI / 2), M.dawn, 0, 60, 0));
    W.day.userData.dyn = true;
    W.dayL = light(S, 0xb8c4e0, 0, 16, 0, 5, 0);
    T.visible = S.visible = false;
    W.inst.forEach((o) => o.material === M.rockR && (o.castShadow = false)); // το φως πέφτει σχεδόν παράλληλα: η σκιά της πέτρας πάνω στην ίδια έσκιζε την εικόνα
    g.traverse((o) => (o.userData.occ = false)); // ο κόσμος κινείται: η κάμερα δεν πρέπει να τρομάζει από αυτόν (js/09b-camera-walls.js)
  };
  R.show = (k) => {
    if (!W) return;
    W.T.visible = k === "cart";
    W.S.visible = k === "lift";
    Object.values(LVL.area).forEach((g) => (g.visible = false));
    LVL.area.ride.visible = true;
    LVL.here = null;
    // τα φώτα που ανήκουν εδώ· τα άλλα σβήνουν μαζί με τον χώρο τους
    LVL.lit.forEach((q) => (q.l.visible = false));
  };

  // ---- Το βαγονέτο ----
  const m4 = new THREE.Matrix4(),
    q4 = new THREE.Quaternion(),
    e4 = new THREE.Euler(),
    p4 = new THREE.Vector3(),
    tall = new THREE.Vector3(1, 1.2, 1), // ψηλότερη στοά: χωρά την κάμερα πάνω από το κεφάλι του
    nil = new THREE.Matrix4().makeScale(0, 0, 0);
  // πόσο πλάι είναι η γραμμή στο σημείο s, για τις επιλογές b
  const lane = (s, b) => {
    let x = 0;
    for (let n = 0; n < 2; n++) if (b[n]) x += b[n] * SIDE * ss(0.12, 0.92, clamp((s - TRACK.forks[n]) / CH, 0, 1));
    return x;
  };
  const inFork = (s) => TRACK.forks.findIndex((f) => s > f && s < f + CH);
  const mine = (q, b) => !q.b || b[q.b[0]] === q.b[1];
  // A: ο σκηνοθέτης (js/31b-scares.js), H: lit, foe, drain, log
  R.make = (A, H) => {
    const { F, play, once, after, hyp } = A;
    const place = (o, s, x, r, y) => {
      const d = s - r.S;
      o.position.set(x - r.x + r.bend * d * Math.abs(d), y || 0, -d);
      return d;
    };
    const cart = (r, dt) => {
      if (!r.on) {
        r.on = true;
        Object.assign(r, { S: 0, x: 0, v: 0, b: [0, 0], pick: -1, bend: 0, beams: TRACK.beams.map((q) => ({ q })), figs: TRACK.figs.map((q) => ({ q })), runs: TRACK.runs.map((q) => ({ q, d: 11, l: 0 })), cr: 0, tk: 0 });
        R.show("cart");
        PL.set(OX, 0.42, OZ0 + OZ);
        player.rotation.y = camYaw = PI;
        pitch = -0.06;
        once("cart");
        H.snd("cart", 0.9, OX, OZ0);
        r.loop = H.loop("cart");
        r.cam = (w) => {
          // ψηλά πίσω του, μέσα στη στοά· δεν την αγγίζουν ούτε δοκάρια ούτε τοίχοι
          const k = Math.abs(Math.cos(camYaw));
          w.set(OX - Math.sin(camYaw) * 1.5 - Math.cos(camYaw) * 0.45 * k, 2.66 - crouchAmt * 0.25, OZ0 + OZ - Math.cos(camYaw) * 2.7);
        };
        cut(600);
      }
      const t = r.t,
        mv = moveIn(dt),
        T = TRACK;
      // ταχύτητα: ξεκινά ήρεμα, σταματά στο τέρμα
      const want = T.v * (1 - 0.94 * ss(T.end - 22, T.end, r.S)) * (r.S > 60 && r.S < 66 ? 0.8 : 1);
      r.v += (Math.max(0.5, want) - r.v) * Math.min(1, dt * 0.9);
      r.S += r.v * dt;
      r.loop.vol(0.16 + 0.5 * (r.v / T.v));
      r.loop.rate(0.55 + 0.5 * (r.v / T.v));
      // σκύψιμο
      r.cr += (((keys.KeyC || keys.ShiftLeft) ? 1 : 0) - r.cr) * Math.min(1, dt * 10);
      crouchAmt = r.cr;
      // ποιον κλάδο: τελευταίο σπρώξιμο του μοχλού, ως πέντε μέτρα πριν χωρίσουν
      const n = T.forks.findIndex((f, i) => !r.b[i] && r.S > f - 44);
      if (n >= 0) {
        const f = T.forks[n];
        if (Math.abs(mv.sd) > 0.3) {
          const k = mv.sd > 0 ? 1 : -1;
          if (k !== r.pick) (r.pick = k), H.snd("points", 0.7, OX + k * 2, OZ0 - 4);
        }
        W.fork[n].userData.lamps.forEach((q, i) => {
          const on = (i ? 1 : -1) === r.pick;
          q.material = on ? M.cell : M.signal;
          q.userData.gl.material.color.setHex(on ? 0x60ff90 : 0xff5030);
        });
        if (r.S > f - 42) once("sign" + (n + 1), () => H.snd("bell", 0.4, OX, OZ0 - 12));
        if (r.S > f - 1) (r.b[n] = r.pick), F.log.push([+F.t.toFixed(2), r.pick < 0 ? "left" : "right"]), H.snd("points", 1, OX, OZ0 - 2, true);
      }
      // οι στροφές: ποτέ μέσα στη διακλάδωση
      const quietS = T.forks.reduce((k, f) => k * (1 - ss(f - 26, f - 12, r.S) * (1 - ss(f + CH, f + CH + 14, r.S))), 1) * ss(4, 20, r.S) * (1 - ss(T.end - 40, T.end - 22, r.S));
      r.bend = 0.0125 * Math.sin(r.S * 0.052 + 0.6) * quietS;
      r.x = lane(r.S, r.b);
      // κομμάτια στοάς
      const k0 = Math.floor(r.S / LEN) - BACK;
      let c = 0;
      const set = (s, x, flip) => {
        const d = s - r.S,
          X = x - r.x + r.bend * d * Math.abs(d),
          a = Math.atan(2 * r.bend * Math.abs(d));
        m4.compose(flip ? p4.set(X + Math.sin(-a) * LEN, 0, -d - LEN) : p4.set(X, 0, -d), q4.setFromEuler(e4.set(0, -a + (flip ? PI : 0), 0)), tall);
        for (const o of W.inst) o.setMatrixAt(c, m4);
        c++;
      };
      for (let i = 0; i < N; i++) {
        const s = (k0 + i) * LEN,
          f = T.forks.findIndex((q) => s + LEN > q + 0.1 && s < q + CH - 0.1);
        if (f >= 0) continue;
        const nx = T.forks.findIndex((q, j) => !r.b[j] && s >= q + CH - 0.1); // πίσω από διακλάδωση που δεν διάλεξε ακόμη
        set(s, lane(s, r.b) + (nx >= 0 ? -SIDE : 0), i + k0 & 1);
      }
      // ο άλλος κλάδος, λίγα μέτρα μέσα
      T.forks.forEach((q, j) => {
        if (Math.abs(r.S - q - CH) > 42 || c > N + 2) return;
        const b = r.b.slice();
        b[j] = r.b[j] ? -r.b[j] : 1;
        for (let i = 0; i < 4 && c < N + 7; i++) {
          const s = (Math.ceil((q + CH - 0.1) / LEN) + i) * LEN;
          set(s, lane(s, b), i & 1);
        }
      });
      for (let i = c; i < N + 7; i++) for (const o of W.inst) o.setMatrixAt(i, nil);
      for (const o of W.inst) o.instanceMatrix.needsUpdate = true;
      W.signL.intensity = 0;
      W.fork.forEach((g, i) => {
        const d = T.forks[i] - r.S;
        g.visible = d < 46 && d > -CH - 12;
        if (!g.visible) return;
        g.position.set(lane(T.forks[i], r.b) - r.x + r.bend * d * Math.abs(d), 0, -d);
        W.signL.position.set(g.position.x, 2.9, -d - CH + 2.6);
        W.signL.intensity = 1.5 * ss(44, 30, d);
      });
      // χαμηλά δοκάρια
      let duck = false,
        nb = 0;
      W.beams.forEach((g) => (g.visible = false));
      r.beams.forEach((e) => {
        const d = e.q.s - r.S;
        if (e.q.b && !r.b[e.q.b[0]] ? true : !mine(e.q, r.b)) return;
        if (d < 46 && d > -1.1 && nb < 3) (W.beams[nb].visible = true), place(W.beams[nb++], e.q.s, lane(e.q.s, r.b), r, 0.34);
        if (d < r.v * 2.1 && d > -0.4) duck = true;
        if (d < r.v * 2.1 && !e.w) (e.w = true), H.snd("timber", 0.9, OX, OZ0 - 9, true);
        if (d < 0.2 && !e.ok) {
          e.ok = true;
          if (r.cr > 0.45 || POW.stop) return;
          F.log.push([+F.t.toFixed(2), "bump"]);
          play("fall", 0.8, OX, OZ0 - 1);
          A.dustAt(OX, OZ0 - 1.2);
          if (!e.q.soft) hurt = Math.min(1, hurt + POW.hp(A.S.cart.beam)); // το πρώτο μόνο σκόνη: έτσι μαθαίνεται
        }
      });
      H.sign(duck ? "duck" : n >= 0 && r.S > T.forks[n] - 42 ? "steer" + n + (r.pick < 0 ? "l" : "r") : r.chase ? "back" : "");
      // σταθμός με λάμπες: γεμίζει η μπαταρία καθώς περνά
      const rd = T.rack - r.S;
      W.rack.visible = r.b[1] === -1 && rd < 46 && rd > -12;
      if (W.rack.visible) place(W.rack, T.rack, lane(T.rack, r.b), r), Math.abs(rd) < 5 && H.charge(dt * 0.9);
      // όσοι στέκονται δίπλα στις γραμμές: τέσσερα σώματα, όποια είναι μπροστά
      let nf = 1;
      LVL.foes.forEach((f) => (f.g.visible = false));
      r.figs.forEach((e) => {
        const [s, side, fk, b] = e.q,
          d = s - r.S;
        if (fk !== undefined && r.b[fk] !== b) return;
        if (d > 34 || d < -9 || nf > 4) return;
        const f = LVL.foes[nf++],
          x = lane(s, r.b) - r.x + r.bend * d * Math.abs(d) + side * 1.5;
        f.g.position.set(OX + x, 0, OZ0 - d + OZ);
        f.g.rotation.y = Math.atan2(-x, d + 0.01);
        f.g.visible = true;
        const on = H.lit(OX + x, OZ0 - d, true);
        H.pose(f, e.p || (e.p = ["stand", "lean", "turn", "stand"][(s * 7) % 4 | 0]), on ? 0 : dt);
        if (!on && d < 6 && !e.r) (e.r = true), (e.p = "reach"); // στο σκοτάδι απλώνει το χέρι. Δεν φτάνει
      });
      // κάποιος τρέχει πίσω από το βαγονέτο
      r.chase = null;
      r.runs.forEach((e) => {
        if (!mine(e.q, r.b) || e.end || r.S < e.q.s) return;
        r.chase = e;
        const f = LVL.foes[0],
          on = H.lit(OX + 0.25, OZ0 + e.d, true);
        if (!e.a) (e.a = true), once("behind"), H.snd("boots", 1, OX, OZ0 + 6, true);
        if (on) e.l += dt;
        else (e.l = Math.max(0, e.l - dt * 0.3)), (e.d -= dt * A.S.cart.run * (POW.scared ? 0 : 1));
        if ((r.tk -= dt) <= 0 && !on) (r.tk = 0.42), (e.st = !e.st), H.snd("boots", 1, OX + (e.st ? 0.5 : -0.5), OZ0 + e.d, true);
        f.g.position.set(OX + (lane(r.S - e.d, r.b) - r.x) + 0.25, 0, OZ0 + e.d + OZ);
        f.g.rotation.y = PI;
        f.g.visible = true;
        H.pose(f, on ? "lean" : e.d < 3 ? "reach" : e.st ? "step1" : "step2", on ? 0 : dt);
        if (e.l > 0.55) {
          e.d += dt * 9; // τον φώτισε: μένει άγαλμα πάνω στις γραμμές και χάνεται πίσω
          if (e.d > 26) (e.end = true), F.log.push([+F.t.toFixed(2), "shaken"]);
        } else if (e.d < 1.35 && !POW.safe(f.g)) {
          H.strike(f, A.S.cart.hit);
          e.end = true;
        }
      });
      W.cartL.intensity = 1.1;
      // το σώμα: όρθιος μέσα στο βαγονέτο, χωρίς να τον κουνά τίποτα
      PL.set(OX, 0.42, OZ0 + OZ);
      if (manualT <= 0) camYaw += ad(camYaw, PI) * Math.min(1, dt * 1.6);
      player.rotation.y += ad(player.rotation.y, camYaw) * Math.min(1, dt * 7);
      if (r.S > T.end - 20) once("stop", () => play("scrape", 0.8, OX, OZ0 - 2));
      const fade = $("fade"),
        k = ss(T.end - 3.2, T.end - 0.6, r.S);
      fade.style.transition = "";
      fade.style.opacity = k;
      void t;
      void hyp;
      void after;
      return r.S >= T.end;
    };

    // ---- Ο ανελκυστήρας ----
    // Τέσσερις πλευρές. Σε καθεμία το πολύ ένας: c = πόσο έχει ανέβει (0 ως 1). Στο φως μένει ακίνητος· λίγο ακόμη και αφήνει.
    const ANG = [0, PI / 2, PI, -PI / 2]; // +z, +x, −z, −x
    const lift = (r, dt) => {
      const Q = A.S.lift;
      if (!r.on) {
        r.on = true;
        Object.assign(r, { y: 0, v: 0, side: ANG.map((a, i) => ({ a, i, c: -1, w: [3.2, 11, 6.5, 15][i], l: 0, tk: 0, fall: 0 })), cr: 0 });
        R.show("lift");
        PL.set(OX, 0, OZ0 + OZ);
        camYaw = player.rotation.y = 0;
        r.cam = (w) => {
          // μέσα στο κλουβί: κοντά στον ώμο του, ποτέ έξω από το πλέγμα
          const fx = Math.sin(camYaw),
            fz = Math.cos(camYaw);
          w.set(OX - fx * 1.12 - fz * 0.42, 1.95 - crouchAmt * 0.4, OZ0 + OZ - fz * 1.12 + fx * 0.42);
        };
        r.loop = H.loop("lift");
        once("climb");
        H.snd("mesh", 0.8, OX, OZ0);
        cut(600);
      }
      const T = Q.time,
        t = (r.tt = (r.tt || 0) + dt),
        top = ss(T - 7, T, t);
      r.v += (Q.v * (1 - 0.9 * ss(T - 2.5, T, t)) - r.v) * Math.min(1, dt * 0.7);
      r.y += r.v * dt;
      W.rings.position.y = -(r.y % 2.4);
      r.loop.vol(0.4 + 0.25 * (r.v / Q.v));
      r.loop.rate(0.7 + 0.3 * (r.v / Q.v));
      W.day.position.y = mix(70, 7, ss(T - 12, T, t));
      W.dayL.intensity = 2.2 * top;
      W.carL.intensity = 0.75 * (1 - 0.6 * ss(4, 16, t)); // το φως του κλουβιού χάνει δύναμη· μένει ο φακός
      LVL.foes.forEach((f) => (f.g.visible = false));
      const busy = r.side.filter((s) => s.c >= 0 && !s.fall).length,
        most = t < Q.two ? 1 : t < Q.three ? 2 : 3;
      let near = 0;
      r.side.forEach((s) => {
        const f = LVL.foes[s.i],
          dx = Math.sin(s.a),
          dz = Math.cos(s.a);
        if (s.c < 0 && !s.fall) {
          s.w -= dt;
          if (s.w > 0 || busy >= most || t > T - 6) return;
          s.c = s.l = s.fall = s.wait = 0;
          s.tk = 0.2;
          once("hand" + (A.done.has("hand1") ? 2 : 1));
          H.snd("mesh", 1, OX + dx * 2, OZ0 + dz * 2, true);
        }
        const on = H.lit(OX + dx * 1.7, OZ0 + dz * 1.7, true, 0.72);
        if (s.fall) {
          s.fall += dt;
          s.c -= dt * s.fall * 4;
          if (s.c < -2.2) return void ((s.c = -1), (s.fall = 0), (s.w = A.U(Q.rest[0], Q.rest[1])));
        } else if (on) {
          s.l += dt;
          if (s.l > Q.hold) (s.fall = 0.01), H.snd("mesh", 0.9, OX + dx * 2, OZ0 + dz * 2), F.log.push([+F.t.toFixed(2), "letgo"]);
        } else if (!POW.scared) {
          s.l = Math.max(0, s.l - dt * 0.4);
          // ανεβαίνει με τραβήγματα, όχι ομαλά
          s.tk -= dt;
          if (s.tk < 0.24) s.c += (dt / 0.24) * Q.pull;
          if (s.tk <= 0) (s.tk = Q.beat), (s.n = (s.n || 0) + 1), H.snd("mesh", 0.5 + 0.4 * s.c, OX + dx * 2, OZ0 + dz * 2, true);
          if (s.c >= 1) {
            s.c = 1;
            s.wait = (s.wait || 0) + dt;
            if (s.wait > 0.9 && !POW.safe(f.g)) H.strike(f, Q.hit), (s.wait = 0), (s.fall = 0.01);
          }
        }
        near = Math.max(near, s.c);
        f.g.position.set(OX + dx * 1.83, -1.75 + 1.75 * Math.min(1, s.c), OZ0 + dz * 1.83 + OZ);
        f.g.rotation.y = s.a + PI;
        f.g.visible = s.c > -2.2;
        H.pose(f, s.c > 0.94 && !on ? "reach" : "climb", on && !s.fall ? 0 : dt);
      });
      r.near = near;
      H.sign("");
      PL.set(OX, 0, OZ0 + OZ);
      player.rotation.y += ad(player.rotation.y, camYaw) * Math.min(1, dt * 7);
      if (t > T - 9) once("dawn", () => play("gust", 0.5, OX, OZ0 - 6));
      const k = ss(T - 1.2, T - 0.1, t);
      $("fade").style.transition = "";
      $("fade").style.opacity = k;
      return t >= T;
    };
    return { cart, lift };
  };
  // Τι θα έκανε ένας προσεκτικός παίκτης. Μόνο για τις δοκιμές (tools/sim/levels-bot.js)
  R.hint = (r) => {
    if (r.kind === "cart" && r.on) {
      const b = r.beams.find((e) => mine(e.q, r.b) && !e.ok && e.q.s - r.S < 6);
      return { duck: !!b, yaw: r.chase && !r.chase.end && r.chase.l <= 0.55 ? 0 : PI };
    }
    if (r.kind === "lift" && r.on) {
      const s = r.side.filter((q) => q.c >= 0 && !q.fall).sort((a, b) => b.c + b.l - a.c - a.l)[0];
      return { yaw: s ? s.a : null };
    }
    return {};
  };
  void rod;
  void inFork;
  return R;
})();
