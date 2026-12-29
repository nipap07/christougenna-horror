// Γροιλανδία: χτίσιμο των χώρων, πράγμα πράγμα. Υλικά και μικρά εργαλεία: js/31c-greenland-look.js.
// Κάθε εμπόδιο του levels/greenland.json (solids) έχει εδώ τη μορφή του (PROP)· ό,τι άλλο είναι διακόσμηση έξω από τον δρόμο.
(() => {
  const { add, B, cyl, rod, V, sagRope, glow, shard, ridge, drift, icicles, isle, ladder, quiet } = GREEN,
    PI = Math.PI,
    HEEL = 0.075; // πόσο γέρνει το πλοίο: ό,τι κρέμεται, κρέμεται λοξά ως προς το πάτωμα
  let M = null;
  const light = (g, c, k, d, x, y, z) => {
    const l = new THREE.PointLight(c, k, d, 1.6);
    l.position.set(x, y, z);
    g.add(l);
    return l;
  };

  // ---- Πράγματα ----
  // κρεμαστό φανάρι: γέρνει με το πλοίο, όχι με το πάτωμα
  const lantern = (g, x, z, top, k, len) => {
    const q = new THREE.Group(),
      L = len || 0.55;
    q.position.set(x, top, z);
    q.rotation.z = HEEL * 1.6;
    rod(q, V(0, 0, 0), V(0, -L, 0), 0.008, M.dark, 4);
    cyl(q, 0.05, 0.11, 0.07, M.iron, 0, -L, 0, 0, 0, 10);
    cyl(q, 0.1, 0.1, 0.03, M.iron, 0, -L - 0.25, 0, 0, 0, 10);
    [0, 1.57, 3.14, 4.71].forEach((a) => rod(q, V(Math.cos(a) * 0.09, -L - 0.02, Math.sin(a) * 0.09), V(Math.cos(a) * 0.09, -L - 0.25, Math.sin(a) * 0.09), 0.006, M.iron, 4));
    q.traverse((o) => (o.castShadow = false));
    g.add(q);
    const s = Math.sin(HEEL * 1.6) * (L + 0.13),
      by = top - L - 0.13,
      bulb = quiet(add(g, new THREE.SphereGeometry(0.055, 10, 8), KIT.mats().bulb, x + s, by, z));
    bulb.scale.y = 1.4;
    glow(g, x + s, by, z, 1.25, 0xffa850, 0.6);
    return light(g, 0xffb878, k || 0.9, 9.5, x + s, by - 0.05, z);
  };
  const crate = (g, w, h, d, x, y, z, ry, tilt) => {
    const q = new THREE.Group();
    KIT.crate(q, w, h, d, M.wood, 0, 0, 0);
    q.position.set(x, y, z);
    q.rotation.set(0, ry || 0, tilt || 0);
    g.add(q);
    return q;
  };
  const barrel = (g, x, z, r, h, y) => {
    const q = new THREE.Group();
    q.position.y = y || 0;
    KIT.barrel(q, x, z, r, h);
    g.add(q);
  };
  const coil = (g, x, z, r, y) => [0, 1, 2, 3].forEach((i) => quiet(add(g, new THREE.TorusGeometry(r - (i % 2) * 0.03, 0.028, 5, 18), M.rope, x, (y || 0) + 0.03 + i * 0.05, z, PI / 2)));
  const valve = (g, x, y, z, ry, r) => {
    const q = new THREE.Group();
    add(q, new THREE.TorusGeometry(r, r * 0.13, 6, 18), M.valve, 0, 0, 0.1);
    [0, 1.05, 2.1].forEach((a) => cyl(q, r * 0.07, r * 0.07, r * 2, M.valve, 0, 0, 0.1, 0, a, 5));
    cyl(q, 0.025, 0.025, 0.16, M.iron, 0, 0, 0.04, PI / 2, 0, 6);
    q.position.set(x, y, z);
    q.rotation.y = ry;
    g.add(q);
    return q;
  };
  const dial = (g, x, y, z, ry, r) => {
    const q = new THREE.Group();
    cyl(q, r * 1.15, r * 1.15, 0.05, M.brass, 0, 0, 0, PI / 2, 0, 16);
    const f = quiet(add(q, new THREE.CircleGeometry(r, 18), M.dial, 0, 0, 0.03));
    f.userData.dyn = false;
    q.position.set(x, y, z);
    q.rotation.y = ry;
    g.add(q);
  };
  const PROP = {
    ridge: (g, s, i) => ridge(g, s.x0, s.z0, s.x1, s.z1, s.h, i * 7 + 2),
    gcrates(g, s, i) {
      const R = KIT.rnd(i + 5),
        w = s.x1 - s.x0,
        d = s.z1 - s.z0;
      crate(g, w * 0.62, 0.62, d * 0.62, s.x0 + w * 0.36, 0.31, s.z0 + d * 0.4, 0.12);
      crate(g, w * 0.42, 0.4, d * 0.42, s.x0 + w * 0.72, 0.2, s.z0 + d * 0.74, -0.4);
      if (s.h > 0.9) crate(g, w * 0.44, 0.4, d * 0.44, s.x0 + w * 0.42, 0.83, s.z0 + d * 0.42, 0.6);
      drift(g, s.x0 + w * 0.3, s.z1 - 0.05, w * 0.6, 0.18);
      coil(g, s.x1 - 0.3, s.z0 + 0.3, 0.2 + R() * 0.05);
    },
    // έλκηθρο αποστολής, σπασμένο: το ένα πέδιλο έχει φύγει και γέρνει
    gsled(g, s) {
      const q = new THREE.Group(),
        L = 2.7;
      [-1, 1].forEach((k) => {
        const a = V(-L / 2, 0.06, k * 0.42),
          b = V(L / 2 - 0.3, 0.06, k * 0.42);
        if (k > 0) rod(q, a, b, 0.035, M.wood, 6), rod(q, b, V(L / 2 + 0.05, 0.42, k * 0.42), 0.035, M.wood, 6);
        else rod(q, V(-L / 2, 0.06, k * 0.42), V(-0.3, 0.06, k * 0.42), 0.035, M.wood, 6), rod(q, V(0.1, 0.05, k * 0.62), V(L / 2 + 0.2, 0.09, k * 1.0), 0.035, M.wood, 6);
        [-1.1, -0.35, 0.4, 0.95].forEach((x, n) => (k > 0 || n < 2) && rod(q, V(x, 0.06, k * 0.42), V(x + 0.05, 0.42, k * 0.36), 0.028, M.wood, 5));
      });
      for (let i = 0; i < 6; i++) B(q, L * 0.86, 0.03, 0.1, M.wood, -0.1, 0.44, -0.36 + i * 0.145);
      [-1.1, -0.35, 0.4, 0.95].forEach((x) => rod(q, V(x, 0.42, -0.45), V(x, 0.42, 0.45), 0.026, M.wood, 5));
      [-1, 1].forEach((k) => rod(q, V(-L / 2 + 0.12, 0.42, k * 0.36), V(-L / 2 - 0.28, 1.12, k * 0.3), 0.03, M.wood, 6));
      rod(q, V(-L / 2 - 0.28, 1.12, -0.36), V(-L / 2 - 0.28, 1.12, 0.36), 0.03, M.wood, 6);
      const tarp = add(q, new THREE.SphereGeometry(0.62, 14, 8, 0, 6.3, 0, 1.6), M.cloth, -0.35, 0.42, 0);
      tarp.scale.set(1.45, 0.62, 0.68);
      [-0.9, -0.2, 0.35].forEach((x) => sagRope(q, V(x, 0.46, -0.45), V(x, 0.46, 0.45), -0.42, 0.012, M.rope, 6));
      q.position.set((s.x0 + s.x1) / 2, 0.02, (s.z0 + s.z1) / 2);
      q.rotation.set(-0.13, 0.12, 0.02);
      g.add(q);
      drift(g, s.x0 + 0.5, s.z0 + 0.2, 1.3, 0.3);
      sagRope(g, V(s.x1, 0.3, s.z0 + 0.8), V(s.x1 + 1.5, 0.03, s.z0 - 0.4), 0.1, 0.014, M.rope);
    },
    gtent(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0 - 0.3,
        L = s.z1 - s.z0,
        h = 1.75,
        pos = [],
        N = 9;
      // πανί που έχει βουλιάξει από το χιόνι· η μια μεριά σκισμένη
      const P = (u, v) => {
        const k = Math.abs(v * 2 - 1),
          y = h * (1 - Math.pow(k, 1.15)) * (0.86 + 0.14 * Math.cos(u * 9.5)) - 0.22 * Math.sin(u * PI) * (1 - k);
        return [x + (v - 0.5) * w * (1 + 0.05 * Math.sin(u * 12)), Math.max(0, y), z - L / 2 + u * L];
      };
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const q = [P(i / N, j / N), P((i + 1) / N, j / N), P((i + 1) / N, (j + 1) / N), P(i / N, (j + 1) / N)];
          if (i > N - 3 && j > 3 && j < 6) continue;
          pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      M.tent = M.tent || GREEN.rime(GREEN.std(0x6a4a2c, 0.95, 0, { side: THREE.DoubleSide }), 0.9);
      add(g, geo, M.tent);
      [z - L / 2 + 0.1, z + L / 2 - 0.1].forEach((q) => [-1, 1].forEach((k) => rod(g, V(x + k * w * 0.46, 0, q), V(x - k * 0.12, h + 0.2, q), 0.025, M.wood, 6)));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((k) => rod(g, V(x + k[0] * w * 0.4, 0.5, z + k[1] * L * 0.45), V(x + k[0] * (w * 0.5 + 0.75), 0.02, z + k[1] * (L * 0.5 + 0.35)), 0.009, M.rope, 4));
      drift(g, x - w * 0.5, z, 1.2, 0.5, PI / 2);
      drift(g, x + w * 0.45, z - L * 0.3, 0.9, 0.36);
    },
    winch(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0;
      B(g, w, 0.12, s.z1 - s.z0, M.iron, x, 0.06, z);
      [-1, 1].forEach((k) => {
        B(g, 0.12, 1.0, 0.9, M.iron, x + k * w * 0.36, 0.55, z);
        cyl(g, 0.5, 0.5, 0.09, M.iron, x + k * w * 0.27, 0.72, z, 0, PI / 2, 20);
        cyl(g, 0.17, 0.24, 0.34, M.iron, x + k * w * 0.45, 0.72, z, 0, PI / 2, 12);
      });
      cyl(g, 0.27, 0.27, w * 0.5, M.rope, x, 0.72, z, 0, PI / 2, 14);
      for (let i = 0; i < 9; i++) quiet(add(g, new THREE.TorusGeometry(0.29, 0.028, 5, 16), M.rope, x - w * 0.21 + i * w * 0.053, 0.72, z, 0, PI / 2));
      cyl(g, 0.08, 0.08, w * 0.95, M.iron, x, 0.72, z, 0, PI / 2, 8);
      drift(g, x, s.z0 + 0.2, w * 0.55, 0.3);
    },
    mast(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        r = 0.26;
      cyl(g, r * 0.72, r, 11, M.wood, x, 5.5, z, 0, 0, 14);
      [0.16, 1.2, 2.5, 4.2].forEach((y) => cyl(g, r + 0.035, r + 0.035, 0.12, M.iron, x, y, z, 0, 0, 16));
      add(g, new THREE.TorusGeometry(0.56, 0.05, 6, 20), M.iron, x, 0.85, z, PI / 2); // στεφάνι με καβίλιες
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628;
        cyl(g, 0.02, 0.028, 0.34, M.wood, x + Math.cos(a) * 0.56, 0.88, z + Math.sin(a) * 0.56, 0, 0, 5);
        if (i % 2) rod(g, V(x + Math.cos(a) * 0.56, 0.85, z + Math.sin(a) * 0.56), V(x + Math.cos(a) * 0.2, 8.5, z + Math.sin(a) * 0.2), 0.013, M.rope, 4), coil(g, x + Math.cos(a) * 0.62, z + Math.sin(a) * 0.62, 0.13, 0.4);
      }
      rod(g, V(x, 2.3, z), V(x + (x < 0 ? 6.5 : -5.2), 4.1, z + 0.3), 0.11, M.wood, 8); // μπούμα
      rod(g, V(x + (x < 0 ? 6.5 : -5.2), 4.1, z + 0.3), V(x, 9.5, z), 0.018, M.rope, 4);
      // ξάρτια ως την κουπαστή, με σχοινένια σκαλιά
      [-1, 1].forEach((k) => {
        const E = [-0.9, 0, 0.9].map((d) => V(x + d, 0.95, k < 0 ? -9.05 : 0.05)),
          top = V(x, 9.8, z);
        E.forEach((e) => rod(g, e, top, 0.02, M.rope, 4));
        for (let i = 1; i < 13; i++) {
          const q = i / 16;
          rod(g, E[0].clone().lerp(top, q), E[2].clone().lerp(top, q), 0.011, M.rope, 3);
        }
      });
      icicles(g, x - 0.1, 4.0, z, x + (x < 0 ? 5 : -4), z + 0.3, 9, x + 40);
    },
    // υπερκατασκευή με τη γέφυρα από πάνω
    house(g, s) {
      const w = s.x1 - s.x0,
        d = s.z1 - s.z0,
        x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      B(g, w, 3.4, d, M.white, x, 1.7, z);
      B(g, w + 0.3, 0.14, d + 0.5, M.iron, x, 3.45, z);
      B(g, w * 0.8, 2.2, d * 0.86, M.white, x + 0.4, 4.6, z);
      B(g, w * 0.8 + 0.4, 0.12, d * 0.86 + 0.4, M.iron, x + 0.4, 5.75, z);
      for (let i = 0; i < 4; i++) quiet(B(g, 0.05, 0.75, 0.82, M.moonGlass, x + 0.4 - w * 0.4 - 0.03, 4.8, z - 1.75 + i * 1.17)), B(g, 0.09, 0.95, 0.08, M.iron, x + 0.4 - w * 0.4 - 0.03, 4.8, z - 2.33 + i * 1.17);
      [-1.9, 1.9].forEach((k) => porthole(g, s.x0 - 0.02, 1.85, z + k, -PI / 2));
      // πόρτα παγωμένη, και η σκάλα για τη γέφυρα δίπλα της
      hatchDoor(g, s.x0 - 0.05, z + 1.0, -PI / 2, 0);
      ladder(g, 7.2, -4.5, PI / 2, 0, 4.4);
      for (let y = 0; y < 2; y++) rod(g, V(s.x0 - 0.1, 3.95 + y * 0.45, s.z0 - 0.2), V(s.x0 - 0.1, 3.95 + y * 0.45, z - 0.5), 0.022, M.iron, 6), rod(g, V(s.x0 - 0.1, 3.95 + y * 0.45, z + 0.5), V(s.x0 - 0.1, 3.95 + y * 0.45, s.z1 + 0.2), 0.022, M.iron, 6);
      icicles(g, s.x0 - 0.16, 3.4, s.z0 - 0.2, s.x0 - 0.16, s.z1 + 0.2, 34, 9, 1.3);
      icicles(g, s.x0, 3.4, s.z1 + 0.24, s.x1, s.z1 + 0.24, 30, 12, 1.2);
      cyl(g, 0.75, 0.85, 4.2, M.hull, x + 2.4, 7.6, z, 0, 0, 18); // φουγάρο
      cyl(g, 0.78, 0.78, 0.5, M.red, x + 2.4, 8.9, z, 0, 0, 18);
      drift(g, s.x0 - 0.1, s.z0 + 0.5, 0.9, 0.5);
      drift(g, x, s.z1 + 0.1, 2.2, 0.42);
    },
    boat(g, s) {
      const q = new THREE.Group(),
        L = s.x1 - s.x0,
        N = 14,
        pos = [];
      const P = (u, v) => {
        const b = 0.72 * Math.pow(Math.sin(PI * (0.06 + 0.88 * u)), 0.55),
          a = v * PI;
        return [(u - 0.5) * L, 0.75 - Math.sin(a) * 0.62 + 0.24 * Math.pow(Math.abs(u * 2 - 1), 2.5), -Math.cos(a) * b];
      };
      for (let i = 0; i < N; i++)
        for (let j = 0; j < 8; j++) {
          const a = P(i / N, j / 8),
            b = P((i + 1) / N, j / 8),
            c = P((i + 1) / N, (j + 1) / 8),
            d = P(i / N, (j + 1) / 8);
          pos.push(...a, ...b, ...c, ...a, ...c, ...d);
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      M.boat = M.boat || GREEN.rime(GREEN.std(0x9a9a92, 0.8, 0, { side: THREE.DoubleSide }), 0.9);
      add(q, geo, M.boat);
      const t = add(q, new THREE.SphereGeometry(1, 18, 6, 0, 6.3, 0, 1.57), M.cloth, 0, 0.74, 0);
      t.scale.set(L * 0.47, 0.34, 0.74);
      for (let i = -3; i <= 3; i++) sagRope(q, V(i * L * 0.12, 0.72, -0.75), V(i * L * 0.12, 0.72, 0.75), -0.36, 0.012, M.rope, 6);
      [-0.3, 0.3].forEach((k) => B(q, 0.14, 0.42, 1.3, M.wood, k * L, 0.2, 0));
      q.position.set((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2);
      q.rotation.x = 0.1;
      g.add(q);
      drift(g, (s.x0 + s.x1) / 2, s.z1 + 0.05, L * 0.5, 0.34);
    },
    vent(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      cyl(g, 0.28, 0.32, 1.3, M.white, x, 0.65, z, 0, 0, 14);
      const c = add(g, new THREE.SphereGeometry(0.44, 16, 10, 0, 6.3, 0, 2.0), M.white, x, 1.5, z, 0, 0, 1.1);
      c.material = M.white;
      quiet(add(g, new THREE.CircleGeometry(0.38, 16), M.black, x - 0.17, 1.42, z, 0, -PI / 2, 0));
      add(g, new THREE.TorusGeometry(0.4, 0.035, 6, 18), M.red, x - 0.19, 1.42, z, 0, PI / 2);
    },
    rack(g, s, i) {
      // ράφια με κονσέρβες, κουτιά, εργαλεία και σχοινιά, με πηχάκι για να μην πέφτουν
      const R = KIT.rnd(i + 21),
        w = s.x1 - s.x0,
        d = s.z1 - s.z0,
        long = w > d,
        L = long ? w : d,
        D = long ? d : w,
        q = new THREE.Group(),
        n = Math.max(1, Math.round(s.h / 0.55));
      [-1, 1].forEach((k) => [-1, 1].forEach((e) => B(q, 0.06, s.h, 0.06, M.iron, k * (L / 2 - 0.03), s.h / 2, e * (D / 2 - 0.03))));
      for (let t = 0; t <= n; t++) {
        const y = 0.12 + (t * (s.h - 0.16)) / n;
        B(q, L, 0.035, D, M.wood, 0, y, 0);
        B(q, L, 0.05, 0.02, M.wood, 0, y + 0.1, D / 2);
        if (t === n && s.h > 1.4) continue;
        for (let x = -L / 2 + 0.16; x < L / 2 - 0.12; ) {
          const k = R(),
            r = 0.05 + R() * 0.045;
          if (k < 0.5) {
            const m = M.tint[(R() * 5) | 0],
              c = 1 + ((R() * 2) | 0);
            for (let u = 0; u < c; u++) quiet(cyl(q, r, r, 0.14, m, x + r * 0.6, y + 0.09 + u * 0.145, (R() - 0.3) * D * 0.4, 0, 0, 9));
            x += r * 2.3;
          } else if (k < 0.74) {
            const bw = 0.2 + R() * 0.16;
            B(q, bw, 0.16 + R() * 0.14, D * 0.62, R() < 0.5 ? M.wood : M.tint[(R() * 5) | 0], x + bw / 2, y + 0.12, 0, 0, (R() - 0.5) * 0.3);
            x += bw + 0.05;
          } else if (k < 0.87) coil(q, x + 0.13, 0, 0.13, y), (x += 0.32);
          else x += 0.22;
        }
      }
      q.position.set((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2);
      if (!long) q.rotation.y = PI / 2;
      g.add(q);
    },
    barrels(g, s) {
      barrel(g, s.x0 + 0.42, s.z0 + 0.45, 0.32, 0.9);
      barrel(g, s.x1 - 0.36, s.z0 + 0.4, 0.3, 0.84);
      barrel(g, s.x1 - 0.42, s.z1 - 0.38, 0.32, 0.9);
      drift(g, s.x0 + 0.3, s.z1, 0.6, 0.16);
    },
    mtable(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0;
      B(g, w, 0.06, 0.95, M.wood, x, 0.76, z);
      [-1, 1].forEach((k) => (B(g, w, 0.07, 0.03, M.wood, x, 0.82, z + k * 0.47), B(g, 0.1, 0.74, 0.6, M.wood, x + k * w * 0.36, 0.37, z)));
      [-1, 1].forEach((k) => (B(g, w * 0.94, 0.05, 0.3, M.wood, x, 0.44, z + k * (d / 2 - 0.02)), [-1, 1].forEach((e) => B(g, 0.08, 0.42, 0.24, M.wood, x + e * w * 0.38, 0.21, z + k * (d / 2 - 0.02)))));
      // γεύμα που δεν τελείωσε: όλα γλίστρησαν προς τη χαμηλή μεριά
      const R = KIT.rnd(3);
      for (let i = 0; i < 6; i++) {
        const px = x - w * 0.42 + i * w * 0.155,
          pz = z + 0.28 - (i % 2) * 0.5;
        quiet(cyl(g, 0.13, 0.09, 0.025, M.linen, px, 0.805, pz, 0, 0, 16));
        quiet(cyl(g, 0.042, 0.036, 0.09, M.tint[i % 5], px + 0.2, 0.835, pz + (R() - 0.5) * 0.1, i === 3 ? 1.5 : 0, 0, 10));
        quiet(B(g, 0.02, 0.008, 0.17, M.brass, px - 0.17, 0.797, pz, 0, (R() - 0.5) * 0.8));
      }
      cyl(g, 0.17, 0.14, 0.2, M.iron, x + 0.1, 0.89, z, 0, 0, 14);
      cyl(g, 0.05, 0.06, 0.25, M.moonGlass, x + w * 0.4, 0.92, z + 0.1, 0, 0, 8);
    },
    stove(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0;
      B(g, w * 0.62, 0.86, d * 0.85, M.iron, x - w * 0.18, 0.43, z);
      B(g, w * 0.66, 0.05, d * 0.92, M.dark, x - w * 0.18, 0.88, z);
      [[-0.4, 0.42], [0.05, 0.42]].forEach((k) => B(g, 0.38, 0.4, 0.03, M.dark, x - w * 0.18 + k[0] + 0.17, k[1], z - d * 0.43));
      cyl(g, 0.09, 0.09, 1.7, M.iron, x - w * 0.38, 1.7, z + 0.2, 0, 0, 10);
      cyl(g, 0.2, 0.18, 0.26, M.dark, x - 0.25, 1.03, z, 0, 0, 14);
      cyl(g, 0.14, 0.12, 0.13, M.brass, x - w * 0.36, 0.97, z - 0.2, 0, 0, 12);
      B(g, w * 0.34, 0.9, d * 0.85, M.wood, x + w * 0.33, 0.45, z);
      rod(g, V(s.x0, 1.65, s.z1 - 0.1), V(s.x1, 1.65, s.z1 - 0.1), 0.012, M.iron, 5);
      [0.2, 0.45, 0.75, 1.0, 1.4].forEach((k, i) => (rod(g, V(s.x0 + k, 1.65, s.z1 - 0.1), V(s.x0 + k + 0.03, 1.36, s.z1 - 0.12), 0.01, M.iron, 4), quiet(cyl(g, 0.07 + (i % 3) * 0.02, 0.05, 0.05, i % 2 ? M.brass : M.iron, s.x0 + k + 0.03, 1.33, s.z1 - 0.12, 0, 0, 10))));
    },
    // ο πάγος που μπήκε από το σκίσιμο και έφραξε τον διάδρομο
    icefall(g, s) {
      const R = KIT.rnd(40);
      for (let i = 0; i < 26; i++) {
        const y = R() * 2.3;
        shard(g, 0.8 + R() * 0.9, 0.5 + R() * 0.8, 0.8 + R() * 0.8, s.x0 + 0.2 + R() * (s.x1 - s.x0 - 0.4), y, s.z0 + 0.3 + R() * (s.z1 - s.z0 - 0.6), R, R() * 0.8, R() * 3, R() * 0.8);
      }
      icicles(g, s.x0, 2.5, s.z0 + 0.2, s.x1, s.z1 - 0.2, 26, 8, 1.6);
      [[s.x0 - 0.5, s.z0 + 0.7], [s.x1 + 0.4, s.z1 - 0.8]].forEach((q) => drift(g, q[0], q[1], 0.8, 0.26));
    },
    bunk(g, s, i) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0,
        R = KIT.rnd(i);
      [-1, 1].forEach((k) => (B(g, 0.07, 1.85, d, M.wood, x + k * (w / 2 - 0.035), 0.92, z)));
      [0.36, 1.22].forEach((y, t) => {
        B(g, w, 0.06, d, M.wood, x, y, z);
        B(g, w, 0.2, 0.04, M.wood, x, y + 0.1, z + d / 2 - 0.02);
        const m = B(g, w - 0.2, 0.13, d - 0.14, M.linen, x, y + 0.1, z);
        m.castShadow = false;
        const bl = add(g, new THREE.SphereGeometry(0.5, 12, 6, 0, 6.3, 0, 1.57), t ? M.wool2 : M.wool, x + 0.12, y + 0.14, z);
        bl.scale.set(w * (0.62 + R() * 0.2), 0.24 + R() * 0.16, d * 0.92);
        const p = add(g, new THREE.SphereGeometry(0.22, 10, 6), M.linen, x - w * 0.36, y + 0.2, z);
        p.scale.set(0.7, 0.4, 1.2);
      });
      // κουρτίνα μισοτραβηγμένη
      for (let k = 0; k < 7; k++) cyl(g, 0.035, 0.045, 0.78, M.wool2, x + w * 0.12 + k * 0.075, 1.63, z + d / 2 + 0.02 * (k % 2), 0, 0, 5);
      rod(g, V(s.x0, 2.04, z + d / 2), V(s.x1, 2.04, z + d / 2), 0.012, M.brass, 5);
      B(g, w * 0.5, 0.26, 0.4, M.wood, x - 0.2, 0.14, z + d / 2 + 0.1);
    },
    locker(g, s) {
      const w = s.x1 - s.x0,
        d = s.z1 - s.z0,
        long = w > d,
        n = Math.max(2, Math.round((long ? w : d) / 0.55)),
        q = new THREE.Group(),
        L = long ? w : d,
        D = long ? d : w,
        out = s.z0 < -10 && s.z1 < -17 ? -1 : -1;
      for (let i = 0; i < n; i++) {
        const x = -L / 2 + (L * (i + 0.5)) / n;
        B(q, L / n - 0.02, s.h, D, M.dado, x, s.h / 2, 0);
        const open = i === 1;
        B(q, L / n - 0.07, s.h - 0.16, 0.03, M.white, open ? x - L / n / 2 : x, s.h / 2, out * (D / 2 + (open ? 0.24 : 0.015)), 0, open ? 1.2 : 0);
        if (open) quiet(B(q, L / n - 0.1, s.h - 0.2, 0.012, M.black, x, s.h / 2, out * (D / 2 + 0.008)));
        [0, 1, 2].forEach((k) => !open && quiet(B(q, 0.22, 0.015, 0.01, M.dark, x, s.h - 0.3 - k * 0.06, out * (D / 2 + 0.034))));
      }
      q.position.set((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2);
      if (!long) q.rotation.y = PI / 2;
      g.add(q);
    },
    // γεννήτρια: μηχανή με έξι κυλίνδρους, σφόνδυλος, δυναμό, σωλήνες
    genset(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0;
      B(g, w, 0.22, 1.7, M.iron, x, 0.11, z);
      B(g, 2.5, 0.62, 0.95, M.dado, x - 0.75, 0.55, z);
      for (let i = 0; i < 6; i++) {
        const px = x - 1.8 + i * 0.42;
        cyl(g, 0.17, 0.19, 0.5, M.iron, px, 1.1, z, 0, 0, 12);
        [0.94, 1.04, 1.14, 1.24].forEach((y) => cyl(g, 0.205, 0.205, 0.025, M.iron, px, y, z, 0, 0, 12));
        cyl(g, 0.035, 0.035, 0.2, M.brass, px, 1.44, z, 0, 0, 6);
        rod(g, V(px, 1.2, z + 0.18), V(px, 1.42, z + 0.42), 0.035, M.pipe, 6);
        quiet(cyl(g, 0.05, 0.05, 0.03, M.brass, px, 0.72, z + 0.49, PI / 2, 0, 8));
      }
      rod(g, V(x - 2.0, 1.44, z + 0.44), V(x + 0.5, 1.44, z + 0.44), 0.075, M.pipe, 10);
      rod(g, V(x - 2.0, 1.44, z + 0.44), V(x - 2.0, 2.5, z + 0.44), 0.09, M.pipe, 10);
      rod(g, V(x - 2.0, 1.36, z - 0.2), V(x + 0.4, 1.36, z - 0.2), 0.022, M.brass, 6);
      const f = new THREE.Group();
      cyl(f, 0.66, 0.66, 0.14, M.iron, 0, 0, 0, 0, PI / 2, 26);
      cyl(f, 0.52, 0.52, 0.16, M.dark, 0, 0, 0, 0, PI / 2, 22);
      [0, 1.05, 2.1].forEach((a) => B(f, 0.17, 1.1, 0.1, M.iron, 0, 0, 0, a));
      cyl(f, 0.12, 0.12, 0.26, M.brass, 0, 0, 0, 0, PI / 2, 12);
      f.position.set(x + 0.72, 0.8, z);
      SPEED.fuse(f);
      f.traverse((o) => (o.userData.dyn = true));
      g.add(f);
      GREEN.ship.wheel = f;
      cyl(g, 0.5, 0.5, 1.15, M.dado, x + 1.65, 0.78, z, 0, PI / 2, 22);
      [-0.4, 0, 0.4].forEach((k) => cyl(g, 0.53, 0.53, 0.05, M.iron, x + 1.65 + k, 0.78, z, 0, PI / 2, 22));
      B(g, 0.5, 0.34, 0.5, M.iron, x + 1.6, 1.38, z);
      dial(g, x + 0.05, 1.0, z + 0.52, 0, 0.1);
      dial(g, x - 0.25, 1.0, z + 0.52, 0, 0.1);
      valve(g, x - 1.95, 0.75, z + 0.48, 0, 0.14);
      // μανιβέλα, εκεί που στέκεται ο παίκτης
      rod(g, V(x + 0.3, 0.8, z + 0.5), V(x + 0.3, 0.8, z + 0.72), 0.03, M.iron, 6);
      rod(g, V(x + 0.3, 0.8, z + 0.72), V(x + 0.3, 1.14, z + 0.72), 0.03, M.iron, 6);
      rod(g, V(x + 0.3, 1.14, z + 0.72), V(x + 0.3, 1.14, z + 0.92), 0.028, M.wood, 6);
    },
    board(g, s) {
      const x = s.x1 - 0.12,
        z = (s.z0 + s.z1) / 2,
        L = s.z1 - s.z0;
      B(g, 0.2, 1.7, L, M.dark, x, 1.15, z);
      B(g, 0.6, 0.12, L, M.iron, x - 0.2, 0.06, z);
      for (let i = 0; i < 5; i++) dial(g, x - 0.12, 1.72, z - L / 2 + 0.4 + i * ((L - 0.8) / 4), -PI / 2, 0.14);
      for (let i = 0; i < 7; i++) {
        const q = z - L / 2 + 0.3 + i * ((L - 0.6) / 6);
        B(g, 0.05, 0.34, 0.16, M.linen, x - 0.12, 1.15, q);
        rod(g, V(x - 0.14, 1.1, q), V(x - 0.3, 1.1 + (i % 3 ? 0.14 : -0.14), q), 0.018, M.brass, 5);
        quiet(add(g, new THREE.SphereGeometry(0.03, 8, 6), M.dark, x - 0.3, 1.1 + (i % 3 ? 0.14 : -0.14), q));
        rod(g, V(x, 0.3, q), V(x, 0.02, q + 0.1), 0.02, M.dark, 5);
      }
    },
    tank(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        L = s.z1 - s.z0;
      cyl(g, 0.68, 0.68, L - 0.2, M.red, x, 1.05, z, PI / 2, 0, 20);
      [-1, 0, 1].forEach((k) => cyl(g, 0.71, 0.71, 0.07, M.iron, x, 1.05, z + k * L * 0.36, PI / 2, 0, 20));
      [-1, 1].forEach((k) => B(g, 1.2, 0.5, 0.18, M.iron, x, 0.25, z + k * L * 0.3));
      rod(g, V(x, 1.7, z), V(x, 2.5, z), 0.06, M.pipe, 8);
      valve(g, x + 0.7, 0.9, z + 0.5, PI / 2, 0.16);
      rod(g, V(x + 0.6, 0.5, z), V(x + 1.4, 0.12, z), 0.045, M.pipe, 6);
    },
    cot(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      [-0.75, 0.75].forEach((k) => {
        B(g, 1.6, 0.14, 0.9, M.linen, x, 0.12, z + k);
        const b = add(g, new THREE.SphereGeometry(0.5, 12, 6, 0, 6.3, 0, 1.57), k > 0 ? M.wool2 : M.wool, x + 0.1, 0.18, z + k);
        b.scale.set(1.3, 0.35, 0.8);
      });
    },
    helm(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2 + 0.15;
      B(g, 0.4, 1.0, 0.34, M.wood, x, 0.5, z - 0.2);
      const q = new THREE.Group();
      add(q, new THREE.TorusGeometry(0.46, 0.038, 8, 28), M.wood, 0, 0, 0);
      add(q, new THREE.TorusGeometry(0.44, 0.014, 6, 28), M.brass, 0, 0, 0.034);
      cyl(q, 0.1, 0.1, 0.12, M.brass, 0, 0, 0, PI / 2, 0, 14);
      for (let i = 0; i < 4; i++) cyl(q, 0.018, 0.018, 1.24, M.wood, 0, 0, 0, 0, (i * PI) / 4, 6);
      q.position.set(x, 1.18, z + 0.06);
      q.rotation.z = 0.3;
      g.add(q);
    },
    binnacle(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      cyl(g, 0.17, 0.26, 0.95, M.wood, x, 0.48, z, 0, 0, 12);
      add(g, new THREE.SphereGeometry(0.21, 16, 8, 0, 6.3, 0, 1.57), M.brass, x, 1.0, z);
      quiet(add(g, new THREE.CircleGeometry(0.13, 16), M.dial, x, 1.12, z + 0.16, -0.7));
      [-1, 1].forEach((k) => add(g, new THREE.SphereGeometry(0.085, 10, 8), M.iron, x + k * 0.3, 0.95, z));
      // τηλέγραφος μηχανής
      cyl(g, 0.05, 0.08, 1.0, M.brass, x + 4.6, 0.5, z + 0.1, 0, 0, 10);
      cyl(g, 0.21, 0.21, 0.1, M.brass, x + 4.6, 1.15, z + 0.1, PI / 2, 0, 20);
      quiet(add(g, new THREE.CircleGeometry(0.17, 18), M.dial, x + 4.6, 1.15, z + 0.16));
      rod(g, V(x + 4.6, 1.15, z + 0.18), V(x + 4.76, 1.42, z + 0.18), 0.016, M.brass, 6);
    },
    chart(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0;
      B(g, w, 0.06, d, M.wood, x, 0.93, z);
      for (let i = 0; i < 4; i++) B(g, w - 0.1, 0.17, d - 0.1, M.wood, x, 0.16 + i * 0.2, z), [-0.6, 0.6].forEach((k) => quiet(B(g, 0.14, 0.02, 0.03, M.brass, x + k, 0.16 + i * 0.2, z - d / 2 + 0.03)));
      const c = quiet(add(g, new THREE.PlaneGeometry(1.7, 1.15), M.chart, x - 0.1, 0.968, z, -PI / 2, 0, 0.08));
      c.castShadow = false;
      quiet(add(g, new THREE.PlaneGeometry(0.9, 0.7), M.chart, x + 0.85, 0.964, z - 0.1, -PI / 2, 0, -0.4));
      rod(g, V(x - 0.3, 1.0, z - 0.2), V(x + 0.15, 0.98, z + 0.15), 0.01, M.brass, 5);
      rod(g, V(x - 0.3, 1.0, z - 0.2), V(x + 0.05, 0.98, z - 0.3), 0.01, M.brass, 5);
      cyl(g, 0.05, 0.07, 0.03, M.iron, x + 1.1, 0.98, z + 0.4, 0, 0, 10);
      [0, 1, 2].forEach((i) => cyl(g, 0.045, 0.045, 0.8, M.linen, x - 1.1 + i * 0.05, 1.0 + (i % 2) * 0.05, z + 0.45, 0, PI / 2, 8));
    },
    // ο ασύρματος: πάγκος, πίνακες με λυχνίες και καντράν, κλειδί μορς, ακουστικά, και η λάμπα που χτυπά τον ρυθμό
    wireless(g, s) {
      const z = (s.z0 + s.z1) / 2,
        L = s.z1 - s.z0,
        x1 = s.x1;
      B(g, 0.85, 0.06, L, M.wood, x1 - 0.42, 0.78, z);
      [-1, 0, 1].forEach((k) => B(g, 0.7, 0.75, 0.05, M.wood, x1 - 0.4, 0.38, z + k * (L / 2 - 0.05)));
      [[-1.35, 1.2, 1.2], [0, 1.35, 1.15], [1.35, 1.05, 1.2]].forEach(([o, h, w], n) => {
        const X = x1 - 0.3;
        B(g, 0.44, h, w, M.dark, X, 0.81 + h / 2, z + o);
        B(g, 0.02, h - 0.08, w - 0.08, M.iron, X - 0.23, 0.81 + h / 2, z + o);
        for (let i = 0; i < 3; i++) dial(g, X - 0.25, 0.81 + h - 0.24, z + o - 0.36 + i * 0.36, -PI / 2, i === 1 ? 0.13 : 0.09);
        for (let i = 0; i < 4; i++) quiet(cyl(g, 0.042, 0.042, 0.05, M.brass, X - 0.26, 1.12, z + o - 0.42 + i * 0.28, 0, PI / 2, 12));
        for (let i = 0; i < 6; i++) quiet(cyl(g, 0.012, 0.012, 0.06, M.brass, X - 0.26, 0.93, z + o - 0.45 + i * 0.18, 0, PI / 2, 6));
        if (n === 1) for (let i = 0; i < 4; i++) cyl(g, 0.035, 0.045, 0.16, M.moonGlass, X, 0.81 + h + 0.08, z - 0.4 + i * 0.27, 0, 0, 8);
      });
      B(g, 0.2, 0.03, 0.12, M.wood, x1 - 0.7, 0.83, z + 0.15); // κλειδί
      rod(g, V(x1 - 0.78, 0.88, z + 0.15), V(x1 - 0.6, 0.86, z + 0.15), 0.012, M.brass, 6);
      cyl(g, 0.035, 0.035, 0.02, M.dark, x1 - 0.79, 0.9, z + 0.15, 0, 0, 10);
      add(g, new THREE.TorusGeometry(0.09, 0.012, 6, 14, PI), M.dark, x1 - 0.66, 0.84, z - 0.45, 0, 0.4, 0);
      [-1, 1].forEach((k) => cyl(g, 0.045, 0.045, 0.03, M.dark, x1 - 0.66 + k * 0.085, 0.84, z - 0.45, 0, PI / 2, 10));
      quiet(add(g, new THREE.PlaneGeometry(0.3, 0.24), M.chart, x1 - 0.68, 0.815, z + 0.6, -PI / 2, 0, 0.3));
      const lm = new THREE.MeshBasicMaterial({ color: 0x201005, fog: false }),
        b = quiet(add(g, new THREE.SphereGeometry(0.06, 12, 10), lm, x1 - 0.56, 2.34, z));
      cyl(g, 0.05, 0.09, 0.05, M.brass, x1 - 0.36, 2.34, z, 0, PI / 2, 10);
      b.userData.dyn = true;
      const gl = glow(g, x1 - 0.6, 2.34, z, 1.7, 0xff9a40, 0);
      gl.userData.dyn = true;
      GREEN.ship.key = { m: lm, gl, l: light(g, 0xff9a50, 0, 8, x1 - 1.0, 2.2, z), k: 0 };
    },
  };
  // φινιστρίνι σε τοίχο που κοιτά προς ry
  const porthole = (g, x, y, z, ry, warm) => {
    const q = new THREE.Group();
    add(q, new THREE.TorusGeometry(0.2, 0.035, 8, 22), M.brass, 0, 0, 0.03);
    quiet(add(q, new THREE.CircleGeometry(0.19, 20), warm ? M.warmGlass : M.moonGlass, 0, 0, 0.02));
    for (let i = 0; i < 6; i++) quiet(add(q, new THREE.SphereGeometry(0.017, 6, 5), M.brass, Math.cos(i * 1.047) * 0.245, Math.sin(i * 1.047) * 0.245, 0.03));
    q.position.set(x, y, z);
    q.rotation.y = ry;
    g.add(q);
    return q;
  };
  // σιδερένια πόρτα πλοίου με στρογγυλές γωνίες και έξι μάνταλα· a: άνοιγμα
  const hatchDoor = (g, x, z, ry, a, w) => {
    const q = new THREE.Group(),
      l = new THREE.Group();
    w = w || 1;
    B(l, w, 1.86, 0.05, M.white, w / 2, 1.0, 0);
    B(l, w - 0.2, 1.62, 0.03, M.white, w / 2, 1.0, 0.03);
    [0.4, 1.0, 1.6].forEach((y) => [0.1, w - 0.1].forEach((k) => (cyl(l, 0.022, 0.022, 0.12, M.iron, k, y, 0.05, PI / 2, 0, 6), B(l, 0.04, 0.2, 0.03, M.iron, k, y + 0.05, 0.1, 0, 0, 0.5))));
    valve(l, w / 2, 1.0, 0.04, 0, 0.17);
    l.rotation.y = -a;
    l.position.set(-w / 2, 0, 0);
    q.add(l);
    q.position.set(x, 0, z);
    q.rotation.y = ry;
    g.add(q);
    return q;
  };

  // ---- Εσωτερικοί χώροι ----
  // Κάθε δωμάτιο ντύνεται από μέσα: λαμαρίνα, νομείς κάθε 1,7 μ., σοβατεπί, σωλήνες στο ταβάνι, άνοιγμα με κάσα στις πόρτες.
  const shell = (g, d, r, o) => {
    const h = (r.h = o.h),
      E = 0.1,
      cx = (r.x0 + r.x1) / 2,
      cz = (r.z0 + r.z1) / 2,
      w = r.x1 - r.x0,
      dp = r.z1 - r.z0;
    if (o.floor !== null) B(g, w, 0.1, dp, o.floor || M.floorIn, cx, -0.05, cz, 0, 0, 0, 2);
    B(g, w, 0.1, dp, M.ceil, cx, h + 0.05, cz, 0, 0, 0, 1.7);
    [[true, r.x0, 1], [true, r.x1, -1], [false, r.z0, 1], [false, r.z1, -1]].forEach(([v, c, s], wi) => {
      const a0 = v ? r.z0 : r.x0,
        a1 = v ? r.z1 : r.x1,
        ry = v ? (s * PI) / 2 : s > 0 ? 0 : PI,
        P = (k, off, y) => (v ? [c + s * off, y, k] : [k, y, c + s * off]),
        gaps = d.doors.filter((q) => q.v === v && Math.abs((v ? q.x : q.z) - c) < 0.01 && (v ? q.z : q.x) > a0 && (v ? q.z : q.x) < a1).map((q) => [(v ? q.z : q.x) - (q.w || 1.4) / 2, (v ? q.z : q.x) + (q.w || 1.4) / 2, q]).sort((p, q) => p[0] - q[0]);
      const put = (m, k0, k1, y0, y1, off, th) => {
        if (k1 - k0 < 0.02) return;
        const p = P((k0 + k1) / 2, off, (y0 + y1) / 2);
        return v ? B(g, th, y1 - y0, k1 - k0, m, p[0], p[1], p[2], 0, 0, 0, 1.7) : B(g, k1 - k0, y1 - y0, th, m, p[0], p[1], p[2], 0, 0, 0, 1.7);
      };
      const skip = o.open && o.open.includes(wi);
      let at = a0;
      gaps.concat([[a1, a1, null]]).forEach(([p, q, D]) => {
        if (!skip) {
          put(o.wall || M.wall, at, p, 0, h, E / 2, E);
          put(o.dado || M.dado, at, p, 0, 0.95, E + 0.012, 0.024);
          put(M.iron, at, p, 0.95, 1.0, E + 0.02, 0.05);
          put(M.iron, at, p, 0, 0.1, E + 0.03, 0.06);
        }
        if (D) {
          put(o.wall || M.wall, p, q, 2.08, h, E / 2, E);
          // κάσα: πλαίσιο με κομμένες πάνω γωνίες και χαμηλό κατώφλι
          put(M.iron, p, p + 0.09, 0, 2.08, E * 0.6, 0.26);
          put(M.iron, q - 0.09, q, 0, 2.08, E * 0.6, 0.26);
          put(M.iron, p, q, 2.0, 2.1, E * 0.6, 0.26);
          put(M.iron, p, q, 0, 0.035, E * 0.4, 0.2);
          [[p + 0.17, PI / 4], [q - 0.17, -PI / 4]].forEach(([k, a]) => {
            const c3 = P(k, E * 0.6, 1.93);
            v ? B(g, 0.2, 0.09, 0.32, M.iron, c3[0], c3[1], c3[2], a) : B(g, 0.32, 0.09, 0.2, M.iron, c3[0], c3[1], c3[2], 0, 0, -a);
          });
          // το φύλλο, ανοιχτό και ακουμπισμένο στον τοίχο (από τη μια μεριά μόνο)
          if (!D.locked && s > 0 && q + 1.1 < a1) {
            const c4 = P(q + 0.62, E + 0.09, 0);
            hatchDoor(g, c4[0], c4[2], ry, 0, 1.0);
          }
        }
        at = q;
      });
      // νομείς
      if (!skip)
        for (let k = a0 + 0.85; k < a1 - 0.3; k += 1.7) {
          if (gaps.some((q) => k > q[0] - 0.2 && k < q[1] + 0.2)) continue;
          put(M.iron, k - 0.03, k + 0.03, 0.1, h, E + 0.07, 0.14);
          put(M.iron, k - 0.07, k + 0.07, 0.1, h, E + 0.145, 0.02);
        }
      // σωλήνες κατά μήκος, ψηλά
      if (!skip && o.pipes !== false && (wi + (o.seed || 0)) % 2 === 0) {
        [[0.05, 0.26, 0.3], [0.03, 0.4, 0.22]].forEach(([rr, y, off], i) => {
          const a = P(a0 + 0.1, off, h - y),
            b = P(a1 - 0.1, off, h - y);
          rod(g, V(...a), V(...b), rr, i ? M.brass : M.pipe, 8);
        });
        icicles(g, ...[P(a0 + 0.2, 0.3, 0)[0], h - 0.3, P(a0 + 0.2, 0.3, 0)[2], P(a1 - 0.2, 0.3, 0)[0], P(a1 - 0.2, 0.3, 0)[2]], Math.round((a1 - a0) * 2.2), wi + (o.seed || 0) * 5, 0.8);
      }
    });
    // ζυγά στο ταβάνι
    for (let k = r.x0 + 0.85; k < r.x1 - 0.2; k += 1.7) B(g, 0.09, 0.17, dp - 0.2, M.iron, k, h - 0.085, cz), B(g, 0.17, 0.02, dp - 0.2, M.iron, k, h - 0.17, cz);
    // χιόνι και πάχνη που μαζεύτηκαν στη χαμηλή μεριά
    const R = KIT.rnd((o.seed || 1) * 13);
    if (o.floor === undefined) for (let i = 0; i < Math.round((w * dp) / 26); i++) drift(g, r.x1 - 0.12 - R() * 0.12, r.z0 + 0.5 + R() * (dp - 1), 0.4 + R() * 0.5, 0.12 + R() * 0.2, PI / 2);
  };

  // ---- Το πλοίο απ' έξω ----
  const HULL = (g, o) => {
    // [x, μισό πλάτος στο κατάστρωμα, μισό πλάτος στην ίσαλο, ύψος καταστρώματος]
    const S = [[-24.5, 0.06, 0.02, 6.5], [-23, 0.9, 0.25, 6.1], [-20.5, 2.3, 1.1, 5.6], [-17, 3.6, 2.5, 5.1], [-12, 4.5, 3.9, 4.75], [-5, 4.9, 4.5, 4.6], [4, 4.9, 4.5, 4.6], [12, 4.6, 4.0, 4.8], [18, 3.9, 2.8, 5.2], [22, 2.9, 1.2, 5.7], [24, 2.0, 0.3, 6.0]],
      N = 11,
      P = (i, v) => {
        const [x, b, w, h] = S[i];
        return v < 9 ? [x + (i < 3 ? (1 - v / 9) * (3 - i) * 0.55 : 0), -1.4 + ((h + 1.4) * v) / 9, w + (b - w) * Math.pow(v / 9, 1.35)] : [x, h + (v - 9) * 0.5, b + 0.02];
      },
      mk = (side, v0, v1, m) => {
        const pos = [],
          uv = [];
        for (let i = 0; i < S.length - 1; i++)
          for (let v = v0; v < v1; v++) {
            const q = [P(i, v), P(i + 1, v), P(i + 1, v + 1), P(i, v + 1)].map((p) => [p[0], p[1], p[2] * side]),
              t = side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
            t.forEach((k) => (pos.push(...q[k]), uv.push(q[k][0] / 2.6, q[k][1] / 2.6)));
          }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.computeVertexNormals();
        return add(g, geo, m);
      };
    [1, -1].forEach((s) => (mk(s, 0, 3, M.red), mk(s, 3, N, M.hull)));
    // κατάστρωμα, κουπαστή
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i],
        b = S[i + 1],
        w = b[0] - a[0],
        k = Math.min(a[1], b[1]);
      B(g, w, 0.1, k * 2, M.snow, (a[0] + b[0]) / 2, (a[3] + b[3]) / 2, 0);
      [-1, 1].forEach((s) => rod(g, V(a[0], a[3] + 1.02, a[1] * s), V(b[0], b[3] + 1.02, b[1] * s), 0.07, M.wood, 6));
      if (o.full) icicles(g, a[0], (a[3] + b[3]) / 2 - 0.02, a[1] + 0.06, b[0], b[1] + 0.06, Math.round(w * 2.4), i + 60, 1.7);
    }
    // μια σειρά φινιστρίνια, σκοτεινά, και τα δύο μάτια της άγκυρας
    for (let x = -15; x < 19; x += 2.6) {
      const b = 4.62 - Math.max(0, (Math.abs(x - 0) - 9) * 0.13);
      quiet(cyl(g, 0.17, 0.17, 0.05, M.dark, x, 3.3, b * 0.955, PI / 2, 0, 12));
      add(g, new THREE.TorusGeometry(0.19, 0.03, 6, 14), M.iron, x, 3.3, b * 0.96 + 0.03);
    }
    cyl(g, 0.3, 0.34, 0.12, M.iron, -20.2, 4.3, 2.08, PI / 2 - 0.5, 0.4, 14);
    // πρόστεγο, υπερκατασκευή πρύμης, γέφυρα, φουγάρο
    B(g, 6.4, 1.8, 5.6, M.white, -17.4, 5.9, 0);
    B(g, 11, 2.6, 6.4, M.white, 12.6, 6.0, 0);
    B(g, 7.2, 2.4, 5.6, M.white, 11, 8.5, 0);
    B(g, 8.0, 0.16, 6.6, M.iron, 11, 9.8, 0);
    B(g, 11.8, 0.16, 7.4, M.iron, 12.6, 7.35, 0);
    for (let i = 0; i < 6; i++) quiet(B(g, 0.8, 0.8, 0.05, i === 4 ? M.warmGlass : M.black, 8.1 + i * 1.12, 8.7, 2.83));
    for (let i = 0; i < 7; i++) quiet(cyl(g, 0.19, 0.19, 0.05, M.black, 8 + i * 1.5, 6.2, 3.23, PI / 2, 0, 12));
    cyl(g, 1.05, 1.15, 5, M.hull, 15.6, 11.6, 0, 0, -0.08, 20);
    cyl(g, 1.09, 1.09, 0.8, M.red, 15.6, 12.9, 0, 0, -0.08, 20);
    // κατάρτια, κεραίες, ξάρτια, σχοινιά
    [[-12.6, 17.5, 4.4], [2.2, 19, 4.8]].forEach(([x, h, b], n) => {
      cyl(g, 0.13, 0.32, h, M.wood, x, 4.6 + h / 2, 0, 0, 0, 9);
      rod(g, V(x, 15.2, -4.6), V(x, 15.0, 4.6), 0.11, M.wood, 6);
      rod(g, V(x, 18.6, -2.9), V(x, 18.5, 2.9), 0.08, M.wood, 6);
      rod(g, V(x, 7.2, 0), V(x + 7.4, 9.0, 0.5), 0.14, M.wood, 6);
      cyl(g, 0.62, 0.5, 0.75, M.wood, x, 13.4, 0, 0, 0, 12);
      [-1, 1].forEach((s) => {
        const top = V(x, 14.8, 0),
          e = [-1.3, 0, 1.3].map((k) => V(x + k, 5.5, b * s));
        e.forEach((q) => rod(g, q, top, 0.034, M.rope, 4));
        for (let i = 1; i < 12; i++) rod(g, e[0].clone().lerp(top, i / 13), e[2].clone().lerp(top, i / 13), 0.022, M.rope, 3);
        rod(g, V(x, 15.1, s * 4.5), V(x + 3.4, 6.2, s * b), 0.024, M.rope, 3);
      });
      if (n) sagRope(g, V(-12.6, 21.6, 0), V(2.2, 23, 0), 1.0, 0.028, M.rope, 9), sagRope(g, V(2.2, 23, 0), V(15.6, 14, 0), 0.9, 0.028, M.rope, 9);
      else rod(g, V(x, 21.6, 0), V(-24.2, 7.3, 0), 0.03, M.rope, 4);
      if (o.full) icicles(g, x, 15.0, -4.4, x, 4.4, 16, n + 5, 2.4);
    });
    // λωρίδα από σκισμένο πανί που έμεινε στην κεραία
    [[-12.6, -3.4], [-12.6, 2.2], [2.2, 3.1]].forEach(([x, z], i) => {
      const t = add(g, new THREE.PlaneGeometry(1.3, 2.4 + i * 0.6, 3, 6), M.sail || (M.sail = GREEN.rime(GREEN.std(0x6c6a62, 0.95, 0, { side: THREE.DoubleSide }), 0.6)), x + 0.05, 13.9 - i * 0.2, z, 0, PI / 2, 0.06),
        p = t.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getY(k) * 2 + i) * 0.22 * (1.2 - p.getY(k))), p.getY(k) < -0.9 && p.setX(k, p.getX(k) * 0.4 + 0.2);
      t.geometry.computeVertexNormals();
    });
  };

  // ---- Χιόνι και λόφοι γύρω από τον πάγο, με άνοιγμα εκεί που παίζεται ----
  const around = (g, hole, y0) => {
    const S = 6,
      cx = (hole.x0 + hole.x1) / 2,
      cz = (hole.z0 + hole.z1) / 2,
      X = [],
      Z = [];
    const ax = (a, b) => {
      const L = [];
      for (let q = a - 72; q < a - 0.01; q += S) L.push(q);
      const n = Math.max(1, Math.round((b - a) / S));
      for (let i = 0; i <= n; i++) L.push(a + ((b - a) * i) / n);
      for (let q = b + S; q <= b + 72; q += S) L.push(q);
      return L;
    };
    X.push(...ax(hole.x0, hole.x1));
    Z.push(...ax(hole.z0, hole.z1));
    const pos = [],
      uv = [],
      ix = [];
    Z.forEach((z) =>
      X.forEach((x) => {
        const dx = Math.max(hole.x0 - x, x - hole.x1, 0),
          dz = Math.max(hole.z0 - z, z - hole.z1, 0),
          r = Math.hypot(dx, dz),
          k = Math.min(1, r / 40);
        pos.push(x, y0 + 0.02 + (r > 0 ? 0.16 * Math.sin(x * 0.9) * Math.cos(z * 0.8) : 0) + k * k * (1.4 + 1.3 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.13)), z);
        uv.push(x / 2, z / 2);
      }),
    );
    for (let j = 0; j < Z.length - 1; j++)
      for (let i = 0; i < X.length - 1; i++) {
        const x = (X[i] + X[i + 1]) / 2,
          z = (Z[j] + Z[j + 1]) / 2;
        if (x > hole.x0 && x < hole.x1 && z > hole.z0 && z < hole.z1) continue;
        const a = j * X.length + i,
          c = a + X.length;
        ix.push(a, c, a + 1, a + 1, c, c + 1);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    quiet(add(g, geo, M.snow));
    void cx, cz;
  };
  const flat = (g, w, d, m, x, y, z, seg) => {
    const o = quiet(add(g, new THREE.PlaneGeometry(w, d, seg || 1, seg || 1).rotateX(-PI / 2), m, x, y, z)),
      uv = o.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    return o;
  };

  // ==== ΧΩΡΟΙ ====
  const AREA = {
    pack(g, d) {
      const S = GREEN.ship;
      quiet(flat(g, 56, 62, M.deep, 0, -2.4, 46));
      const ice = flat(g, 50.4, 62, M.thin, 0, -0.03, 46);
      const mk = flat(g, 50.4, 62, M.murk, 0, -0.62, 46);
      mk.userData.dyn = true;
      ice.renderOrder = 1;
      ice.userData.dyn = true;
      d.isles.forEach((p) => isle(g, p));
      around(g, { x0: -24.6, x1: 24.6, z0: 14.6, z1: 76.6 }, 0);
      // το πλοίο, μπηγμένο στον πάγο και γερμένο προς τον παίκτη
      const q = new THREE.Group();
      q.position.set(0, -0.35, 12.3);
      q.rotation.set(0.1, 0, 0.022);
      HULL(q, { full: true });
      SPEED.fuse(q);
      g.add(q);
      S.hull = q;
      // πλάκες που στοιβάχτηκαν πάνω στο σκαρί (όχι μπροστά στη σκάλα)
      const R = KIT.rnd(17);
      for (let i = 0; i < 46; i++) {
        const x = -25 + R() * 50;
        if (Math.abs(x - 5.6) < 1.7) continue;
        const s = 0.8 + R() * 1.5;
        shard(g, s * 1.3, 0.25 + R() * 0.3, s, x, 0.2 + R() * 0.7, 17.1 + R() * 0.7, R, 0.7 + R() * 0.7, R() * 0.8 - 0.4, (R() - 0.5) * 0.7);
      }
      // σκάλα από σχοινί: ξετυλίγεται όταν ο παίκτης ρίξει τον γάντζο
      const l = ladder(g, 5.6, 18.4, PI, 0, 5.6, true);
      l.position.z = 17.62;
      l.rotation.x = -0.06;
      SPEED.fuse(l);
      l.traverse((o) => (o.userData.dyn = true));
      S.rope = l;
      // σημαιάκια της αποστολής: δείχνουν τον χοντρό πάγο γύρω γύρω
      [[9, 65], [14.8, 60.5], [18.6, 54.6], [19.6, 47], [18.4, 40.4], [13.4, 36.6], [3.4, 34.4], [-4.6, 52.4]].forEach(([x, z], i) => {
        const t = (i % 3) * 0.06 - 0.05;
        cyl(g, 0.018, 0.024, 1.9, M.wood, x, 0.93, z, t, t * 1.4, 6);
        const f = add(g, new THREE.PlaneGeometry(0.44, 0.26, 4, 1), M.flag || (M.flag = GREEN.std(0x7a1a14, 0.9, 0, { side: THREE.DoubleSide })), x + 0.23, 1.72, z, 0, 0.3 * (i % 3), -0.08),
          p = f.geometry.attributes.position;
        for (let k = 0; k < p.count; k++) p.setZ(k, 0.05 * Math.sin(p.getX(k) * 13 + i));
        drift(g, x, z, 0.3, 0.12);
      });
      // ό,τι έμεινε από την αποστολή, μισοθαμμένο
      [[-6.8, 66.4], [4.6, 71.6], [-19, 60], [8.4, 26.2]].forEach(([x, z], i) => (crate(g, 0.6, 0.5, 0.5, x, 0.12, z, i, 0.35), drift(g, x + 0.2, z + 0.1, 0.7, 0.2)));
      [[-10, 25], [12, 24.4], [-7, 21.4], [16, 22]].forEach((q, i) => drift(g, q[0], q[1], 1.6 + i * 0.3, 0.4));
      S.lamp = light(g, 0xffb060, 1.6, 26, 12.6, 8.2, 16.6);
      S.lampG = glow(g, 12.6, 8.75, 16.0, 5.5, 0xffa040, 0.85);
      S.lampG.userData.dyn = true;
    },
    deck(g, d) {
      B(g, 46, 0.1, 9.4, M.deck, 2, -0.05, -4.5, 0, 0, 0, 2);
      // κουπαστή με νομείς, και οι δύο πλευρές, με άνοιγμα στη σκάλα
      [-9.25, 0.25].forEach((z, s) => {
        [[-20, s ? 5.0 : 25], [s ? 6.2 : 25, 25]].forEach(([a, b]) => {
          if (b - a < 0.1) return;
          B(g, b - a, 0.95, 0.07, M.white, (a + b) / 2, 0.5, z, 0, 0, 0, 1.7);
          B(g, b - a, 0.08, 0.22, M.wood, (a + b) / 2, 1.02, z);
          for (let x = a + 0.6; x < b; x += 1.5) B(g, 0.05, 0.9, 0.24, M.iron, x, 0.48, z + (s ? -0.13 : 0.13));
          icicles(g, a, 0.98, z + (s ? -0.1 : 0.1), b, z + (s ? -0.1 : 0.1), Math.round((b - a) * 2), s + 3, 0.7);
        });
      });
      // πλώρη: πρόστεγο με σκαλάκι
      B(g, 5, 1.7, 9.4, M.white, -19, 0.85, -4.5);
      B(g, 5, 0.12, 9.6, M.snow, -19, 1.75, -4.5);
      hatchDoor(g, -16.45, -3.1, PI / 2, 0);
      porthole(g, -16.46, 1.2, -6.4, PI / 2);
      icicles(g, -16.4, 1.68, -9, -16.4, 0, 26, 4, 1.4);
      // η καταπακτή προς τα κάτω: άνοιγμα με χείλος και σκάλα
      const hx = -9.35,
        hz = -4.5;
      quiet(B(g, 0.94, 0.02, 0.94, M.black, hx, 0.012, hz));
      [[0, -0.55, 1.2, 0.1], [0, 0.55, 1.2, 0.1], [-0.55, 0, 0.1, 1.0]].forEach((q) => B(g, q[2], 0.42, q[3], M.iron, hx + q[0], 0.21, hz + q[1]));
      ladder(g, hx, hz, PI / 2, -0.4, 1.3);
      const lid = new THREE.Group();
      B(lid, 1.2, 0.07, 1.2, M.iron, 0.6, 0, 0);
      valve(lid, 0.6, 0.04, 0, 0, 0.2).rotation.x = -PI / 2;
      SPEED.fuse(lid);
      lid.position.set(hx - 0.6, 0.45, hz);
      lid.traverse((o) => (o.userData.dyn = true));
      g.add(lid);
      GREEN.ship.lid = lid;
      // αμπάρι σκεπασμένο με πανί, σχοινιά, κουτιά στη χαμηλή μεριά
      B(g, 3.6, 0.5, 3.2, M.iron, 5.2, 0.0, -4.6);
      [[-14.9, -0.9], [-6.4, -0.8], [6.8, -0.9]].forEach((q) => coil(g, q[0], q[1], 0.34));
      [[-14, -8.3, 1.2], [-7, -8.6, 1.8], [0, -8.7, 2.2], [9, -8.7, 1.5], [-11, -0.35, 1.6], [4, -0.3, 1]].forEach((q, i) => drift(g, q[0], q[1], q[2], 0.26 + (i % 3) * 0.08));
      // ο πάγος πέντε μέτρα πιο κάτω· κάτω του γυρίζει μια σκιά
      flat(g, 180, 180, M.sheet, 0, -5, -4, 1);
      M.sheet.map && (M.sheet.map.repeat.set(1 / 34, 1 / 34));
      const sh = quiet(add(g, new THREE.CircleGeometry(1, 20).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: GLOW, color: 0x000000, transparent: true, depthWrite: false, opacity: 0 }), 0, -4.94, 6));
      sh.scale.set(4.6, 1, 2.0);
      sh.renderOrder = 2;
      sh.userData.dyn = true;
      GREEN.ship.circle = sh;
      GREEN.ship.deckLamp = lantern(g, 1.0, -4.5, 3.4, 0.9);
      quiet(B(g, 0.08, 0.08, 2.4, M.iron, 1.0, 3.42, -4.5));
    },
    below(g, d) {
      const R = (id) => d.rooms.find((r) => r.id === id);
      shell(g, d, R("stairs"), { h: 2.55, seed: 1 });
      shell(g, d, R("mess"), { h: 2.55, seed: 2, dado: M.woodIn, floor: M.woodIn });
      shell(g, d, R("passage"), { h: 2.4, seed: 3 });
      shell(g, d, R("bunks"), { h: 2.4, seed: 4, wall: M.woodIn, dado: M.woodIn, floor: M.woodIn });
      shell(g, d, R("engine"), { h: 3.3, seed: 5, wall: M.wall });
      shell(g, d, R("store"), { h: 2.5, seed: 6 });
      shell(g, d, R("hold"), { h: 4.3, seed: 7, floor: null, wall: M.red, dado: M.red, pipes: true });
      // ---- σκάλα από το κατάστρωμα, με λίγο φως από πάνω
      ladder(g, -12, -15.1, 0, 0, 3.2);
      quiet(B(g, 0.95, 0.03, 0.95, M.moonGlass, -12, 2.54, -15.1));
      GREEN.ship.hatchL = light(g, 0x7fa6d8, 0.8, 7, -12, 2.2, -15.2);
      crate(g, 0.8, 0.7, 0.7, -9.0, 0.35, -20.9, 0.3);
      crate(g, 0.5, 0.45, 0.5, -9.0, 0.93, -20.8, 0.8);
      coil(g, -10.2, -21.3, 0.3);
      cyl(g, 0.15, 0.15, 0.42, M.valve, -14.9, 0.21, -21.1, 0, 0, 14); // βαρελάκι καυσίμου
      // ---- τραπεζαρία: το πλήρωμα μέσα στον πάγο, στον ανατολικό τοίχο
      const wx = 0.95;
      const W = quiet(add(g, new THREE.PlaneGeometry(5.9, 2.55, 10, 5).rotateY(-PI / 2), M.wallIce, wx, 1.275, -19.75)),
        p = W.geometry.attributes.position,
        K = KIT.rnd(8);
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (K() - 0.5) * 0.2 - 0.12 * Math.sin((p.getY(i) + 1.3) * 1.2));
      W.geometry.computeVertexNormals();
      W.renderOrder = 1;
      W.userData.dyn = true;
      quiet(B(g, 0.05, 2.55, 5.9, M.deep, 1.86, 1.275, -19.75));
      for (let i = 0; i < 26; i++) shard(g, 0.4 + K() * 0.5, 0.3 + K() * 0.4, 0.4 + K() * 0.5, wx + 0.15 + K() * 0.3, i % 2 ? 0.1 + K() * 0.2 : 2.4 - K() * 0.12, -22.6 + (i / 25) * 5.7, K, K(), K() * 3, K());
      icicles(g, wx - 0.05, 2.5, -22.6, wx - 0.1, -16.9, 34, 6, 1.5);
      d.solids.push({ name: "το πλήρωμα", h: 2.5, x0: 0.8, z0: -22.7, x1: 2, z1: -16.8, made: true });
      // εκεί που ήταν ο ένας: σπασμένος πάγος και μαύρο κενό (κρυμμένα ως τη γεννήτρια)
      const gap = new THREE.Group(),
        hole = new THREE.Shape();
      // το σχήμα του, με το χέρι ακόμα σηκωμένο
      const man = [[-0.3, 0.03], [-0.27, 0.5], [-0.25, 0.95], [-0.3, 1.3], [-0.5, 1.42], [-0.62, 1.66], [-0.63, 1.92], [-0.55, 2.03], [-0.44, 1.95], [-0.42, 1.72], [-0.3, 1.56], [-0.16, 1.55], [-0.17, 1.74], [-0.1, 1.89], [0.03, 1.93], [0.15, 1.87], [0.19, 1.72], [0.15, 1.55], [0.3, 1.48], [0.42, 1.3], [0.5, 0.98], [0.47, 0.76], [0.35, 0.8], [0.29, 1.0], [0.28, 0.5], [0.3, 0.03]];
      man.forEach((q, i) => (i ? hole.lineTo(...q) : hole.moveTo(...q)));
      quiet(add(gap, new THREE.ShapeGeometry(hole), M.black, wx - 0.2, 0, -19.05, 0, -PI / 2, 0));
      // παγωμένο χείλος γύρω γύρω, για να διαβάζεται το σχήμα και από μακριά
      quiet(add(gap, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(man.map((q) => new THREE.Vector3(wx - 0.21, q[1], -19.05 + q[0])), true, "catmullrom", 0.3), 78, 0.03, 5, true), M.sheet));
      for (let i = 0; i < 12; i++) {
        const q = man[(i * 2 + 1) % man.length];
        shard(gap, 0.07 + K() * 0.08, 0.1 + K() * 0.12, 0.05, wx - 0.2, q[1] + (K() - 0.5) * 0.1, -19.05 + q[0] * 1.12, K, 0, 0, K() * 6);
      }
      for (let i = 0; i < 9; i++) shard(gap, 0.14 + K() * 0.2, 0.08, 0.14 + K() * 0.14, wx - 0.4 - K() * 0.7, 0.04, -19.05 + (K() - 0.5) * 1.3, K, 0, K() * 3, 0);
      gap.children.forEach((o) => (o.renderOrder = 2));
      SPEED.fuse(gap);
      gap.traverse((o) => (o.userData.dyn = true));
      gap.visible = false;
      g.add(gap);
      GREEN.ship.gap = gap;
      cyl(g, 0.15, 0.15, 0.42, M.valve, 0.15, 0.21, -22.3, 0, 0, 14);
      [[-7.75, -21.4], [-7.75, -15.6]].forEach((q) => porthole(g, q[0], 1.6, q[1], PI / 2));
      B(g, 1.6, 0.9, 0.35, M.wood, -6.6, 1.5, -22.75);
      for (let i = 0; i < 9; i++) quiet(B(g, 0.05 + (i % 3) * 0.02, 0.24, 0.18, M.tint[i % 5], -7.2 + i * 0.12, 1.45, -22.55, 0, 0, i === 6 ? 0.3 : 0));
      // ---- διάδρομος: φινιστρίνια προς τη θάλασσα, σωσίβια, μάνικα
      for (let x = 4.6; x < 21; x += 3.2) if (x < 6 || x > 8.6) porthole(g, x, 1.5, -14.14, PI);
      [[12.2, -16.86, 0], [19.4, -16.86, 0]].forEach((q) => (add(g, new THREE.TorusGeometry(0.27, 0.07, 8, 22), M.valve, q[0], 1.45, q[1]), [0, 1.57, 3.14, 4.71].forEach((a) => quiet(B(g, 0.1, 0.16, 0.16, M.linen, q[0] + Math.cos(a) * 0.27, 1.45 + Math.sin(a) * 0.27, q[1])))));
      valve(g, 14.6, 1.2, -16.85, 0, 0.2);
      GREEN.ship.seaL = [5.6, 11.4, 18].map((x) => light(g, 0x6f9ad0, 0.5, 5.5, x, 1.5, -14.8));
      // ---- κουκέτες: αρβύλες, φωτογραφίες στον τοίχο
      [[3.0, -21.2], [6.5, -21.15], [9.7, -21.2]].forEach((q, i) => [0, 0.16].forEach((k) => (B(g, 0.1, 0.12, 0.26, M.dark, q[0] + k, 0.06, q[1], 0, 0.2 * i), cyl(g, 0.055, 0.06, 0.2, M.dark, q[0] + k, 0.2, q[1] - 0.06, 0, 0, 8))));
      sagRope(g, V(2.2, 2.05, -19.4), V(5.6, 2.05, -18.4), 0.22, 0.01, M.rope, 6);
      [0.25, 0.5, 0.72].forEach((k, i) => quiet(B(g, 0.32, 0.42, 0.03, [M.wool, M.linen, M.wool2][i], 2.2 + 3.4 * k, 1.66, -19.4 + k, 0, -0.28)));
      // ---- μηχανοστάσιο
      [[12.4, -30.5], [13.1, -24]].forEach((q, i) => barrel(g, q[0], q[1], 0.33, 0.95));
      rod(g, V(12.4, 3.0, -31.6), V(21.6, 3.0, -31.6), 0.13, M.pipe, 10);
      rod(g, V(15, 0.1, -31.7), V(15, 3.0, -31.7), 0.1, M.pipe, 10);
      rod(g, V(19.6, 0.1, -31.7), V(19.6, 3.0, -31.7), 0.07, M.brass, 8);
      valve(g, 15, 1.7, -31.6, 0, 0.24);
      valve(g, 19.6, 1.35, -31.6, 0, 0.17);
      coil(g, 20.6, -28.2, 0.32);
      // ---- ψυγείο: άγκιστρα, τσουβάλια, και μια τρύπα στο πάτωμα με μαύρο νερό
      rod(g, V(-15.6, 2.25, -26), V(-8.4, 2.25, -26), 0.03, M.iron, 6);
      [0.2, 0.36, 0.62, 0.8].forEach((k) => (rod(g, V(-15.6 + 7.2 * k, 2.25, -26), V(-15.6 + 7.2 * k + 0.04, 1.9, -26), 0.012, M.iron, 5), add(g, new THREE.TorusGeometry(0.06, 0.012, 5, 10, 4), M.iron, -15.6 + 7.2 * k + 0.04, 1.85, -26)));
      [[-15.2, -23.2], [-14.6, -23.0], [-15.0, -22.7]].forEach((q, i) => {
        const o = add(g, new THREE.SphereGeometry(0.36, 12, 8), M.linen, q[0], 0.24 + (i === 2 ? 0.34 : 0), q[1]);
        o.scale.set(1.15, 0.72, 0.85);
      });
      quiet(add(g, new THREE.CircleGeometry(0.62, 9).rotateX(-PI / 2), M.black, -9.3, 0.012, -24.2));
      for (let i = 0; i < 9; i++) B(g, 0.5, 0.05, 0.13, M.wood, -9.3 + Math.cos(i * 0.7) * 0.72, 0.03 + (i % 3) * 0.03, -24.2 + Math.sin(i * 0.7) * 0.72, 0, -i * 0.7 + 0.4, 0.12);
      d.solids.push({ name: "τρύπα", h: 0.2, x0: -10, z0: -24.9, x1: -8.6, z1: -23.5, made: true });
      // ---- αμπάρι
      holdRoom(g, d, R("hold"));
      // ---- φανάρια: ανάβουν με τη γεννήτρια
      [["stairs", -13.4, -19.6, 2.55], ["mess", -3.6, -18.6, 2.55], ["passage", 4.2, -15.4, 2.4], ["passage", 13.6, -15.5, 2.4], ["passage", 19.8, -15.5, 2.4], ["bunks", 7.0, -19.8, 2.4], ["engine", 17, -25.6, 3.3], ["engine", 14.6, -20, 3.3], ["store", -12, -28.6, 2.5], ["hold", 1.2, -25.2, 4.3], ["hold", 9.6, -28, 4.3]].forEach((q) => lantern(g, q[1], q[2], q[3], q[0] === "hold" ? 1.0 : 0.85, q[3] > 3 ? 1.1 : 0.42));
    },
    bridge(g, d) {
      const R = (id) => d.rooms.find((r) => r.id === id);
      shell(g, d, R("bridge"), { h: 2.7, seed: 8, wall: M.woodIn, dado: M.woodIn, floor: M.woodIn, open: [2, 3], pipes: false });
      shell(g, d, R("radio"), { h: 2.7, seed: 9, wall: M.woodIn, dado: M.woodIn, floor: M.woodIn });
      // τζάμια μπροστά και πίσω: χαμηλό τοίχωμα, σειρά από παράθυρα, κουτί από πάνω
      [[-8.95, 1], [-0.05, -1]].forEach(([z, s], n) => {
        const door = n === 1; // στην πίσω πλευρά βγαίνει η σκάλα προς τον πάγο
        [[24, door ? 30.2 : 36], door ? [31.8, 36] : null].forEach((q) => q && (B(g, q[1] - q[0], 0.95, 0.12, M.wood, (q[0] + q[1]) / 2, 0.475, z), B(g, q[1] - q[0], 0.07, 0.3, M.wood, (q[0] + q[1]) / 2, 0.98, z + s * 0.1)));
        B(g, 12, 0.55, 0.12, M.wood, 30, 2.43, z);
        for (let x = 24; x <= 36.01; x += 1.2) if (!door || x < 30.1 || x > 31.9) B(g, 0.12, 1.3, 0.14, M.iron, x, 1.55, z);
        for (let x = 24.6; x < 36; x += 1.2) {
          if (door && x > 30.1 && x < 31.9) continue;
          const f = quiet(add(g, new THREE.PlaneGeometry(1.1, 1.18, 1, 1), M.pane || (M.pane = paneM()), x, 1.57, z + s * 0.02, 0, s > 0 ? 0 : PI, 0));
          f.renderOrder = 3;
          f.userData.dyn = true;
        }
      });
      SPEED.fuse(g, (o) => o.material !== M.pane);
      hatchDoor(g, 32.35, -0.02, PI, 0, 1.0);
      ladder(g, 25.45, -4.5, PI / 2, -0.4, 1.2);
      quiet(B(g, 0.94, 0.02, 0.94, M.black, 25.45, 0.012, -4.5));
      ladder(g, 31, -1.05, PI, -0.4, 1.2);
      quiet(B(g, 1.4, 0.02, 0.9, M.black, 31, 0.012, -0.95));
      dial(g, 35.84, 1.7, -6.8, -PI / 2, 0.16);
      dial(g, 35.84, 1.7, -7.3, -PI / 2, 0.16);
      B(g, 0.14, 0.9, 1.1, M.dark, 33.4, 1.4, -8.75, 0, PI / 2);
      for (let i = 0; i < 4; i++) rod(g, V(33.05 + i * 0.24, 1.35, -8.66), V(33.05 + i * 0.24, 1.5, -8.5), 0.018, M.brass, 5);
      cyl(g, 0.03, 0.03, 1.6, M.brass, 25.2, 1.9, -8.2, 0, 0, 8);
      // παλτό και σκούφος στο καρφί, μια καρέκλα πεσμένη
      const c = add(g, new THREE.CylinderGeometry(0.16, 0.3, 1.0, 10, 3), M.wool, 24.34, 1.25, -2.4);
      c.scale.z = 1.3;
      add(g, new THREE.SphereGeometry(0.13, 10, 6, 0, 6.3, 0, 1.7), M.wool2, 24.36, 1.85, -2.4);
      const ch = new THREE.Group();
      B(ch, 0.42, 0.04, 0.42, M.wood, 0, 0.44, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((k) => cyl(ch, 0.018, 0.022, 0.44, M.wood, k[0] * 0.18, 0.22, k[1] * 0.18, 0, 0, 6));
      B(ch, 0.42, 0.5, 0.03, M.wood, 0, 0.72, -0.2);
      const c2 = ch.clone();
      ch.position.set(28.6, 0.2, -2.6);
      ch.rotation.set(1.57, 0, 0.9);
      c2.position.set(40.4, 0, -5.9);
      c2.rotation.y = 0.9;
      g.add(ch, c2);
      // κουκέτα του ασυρματιστή, χάρτης στον τοίχο
      B(g, 1.6, 0.4, 0.8, M.wood, 38.4, 0.2, -8.4);
      const b = add(g, new THREE.SphereGeometry(0.5, 12, 6, 0, 6.3, 0, 1.57), M.wool, 38.4, 0.4, -8.4);
      b.scale.set(1.5, 0.35, 0.75);
      quiet(add(g, new THREE.PlaneGeometry(1.5, 1.1), M.chart, 38.6, 1.65, -8.87));
      porthole(g, 40.6, 1.6, -8.87, 0);
      porthole(g, 40.2, 1.6, -0.13, PI);
      GREEN.ship.glassL = light(g, 0x7fa6d8, 0.7, 9, 30, 2.0, -7.4);
      // το νερό που ανεβαίνει, όταν κάποιος αργεί να φύγει (aboard, js/31e-greenland.js)
      const fl = quiet(add(g, new THREE.PlaneGeometry(17.9, 8.9).rotateX(-PI / 2), M.sea, 33, -0.2, -4.5, 0, 0, 0.014));
      fl.userData.dyn = true;
      fl.visible = false;
      GREEN.ship.flood = fl;
      GREEN.ship.radioL = light(g, 0x7fa6d8, 0.45, 6, 39.6, 1.8, -7.8);
      lantern(g, 28.4, -4.6, 2.7, 0.8, 0.4);
      lantern(g, 33.6, -4.2, 2.7, 0.7, 0.4);
      lantern(g, 38.2, -2.0, 2.7, 0.7, 0.4);
      flat(g, 200, 200, M.sheet, 30, -9, -4, 1);
      // πλώρη και κατάρτια, όπως φαίνονται από ψηλά μέσα από τα τζάμια
      B(g, 1.2, 0.3, 8, M.snow, 21.8, -3.6, -4.5);
      [[27, -13], [36, -14]].forEach((q) => rod(g, V(q[0], -9, q[1]), V(q[0] + 0.6, 8, q[1] + 0.8), 0.16, M.wood, 8));
    },
    floes(g, d) {
      const S = GREEN.ship,
        r = d.rooms.find((q) => q.id === "floes");
      const sea = flat(g, 150, 190, M.sea, 46, -0.42, 60, 1);
      M.sea.bumpMap && (M.sea.bumpMap.repeat.set(1, 1));
      sea.userData.dyn = true;
      r.pads.forEach((p) => !p.thin && isle(g, p, { deep: 0.6 }));
      // η λεπτή γέφυρα: ένα φύλλο διάφανου πάγου, που σπάει πίσω του
      const t = r.pads.find((p) => p.thin),
        br = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const z0 = t.z0 + ((t.z1 - t.z0) * i) / 4,
          z1 = t.z0 + ((t.z1 - t.z0) * (i + 1)) / 4,
          sh = new THREE.Shape(),
          K = KIT.rnd(i + 3);
        const L = [];
        for (let k = 0; k <= 5; k++) L.push([t.x0 - 0.3 + (K() - 0.5) * 0.4, z0 + ((z1 - z0) * k) / 5]);
        for (let k = 5; k >= 0; k--) L.push([t.x1 + 0.3 + (K() - 0.5) * 0.4, z0 + ((z1 - z0) * k) / 5]);
        L.forEach((q, k) => (k ? sh.lineTo(q[0] - 46, -(q[1] - (z0 + z1) / 2)) : sh.moveTo(q[0] - 46, -(q[1] - (z0 + z1) / 2))));
        const m = quiet(add(br, new THREE.ShapeGeometry(sh).rotateX(-PI / 2), M.thin, 46, -0.02, (z0 + z1) / 2));
        m.renderOrder = 1;
      }
      br.traverse((o) => (o.userData.dyn = true));
      g.add(br);
      S.bridge = br;
      // σπασμένα κομμάτια που επιπλέουν ανάμεσα
      const R = KIT.rnd(23);
      for (let i = 0, n = 0; i < 400 && n < 110; i++) {
        const x = 28 + R() * 38,
          z = 4 + R() * 122;
        if (r.pads.some((p) => (p.rx ? Math.hypot((x - p.x) / (p.rx + 0.7), (z - p.z) / (p.rz + 0.7)) < 1 : x > p.x0 - 0.8 && x < p.x1 + 0.8 && z > p.z0 && z < p.z1))) continue;
        n++;
        const s = 0.5 + R() * R() * 2.4;
        shard(g, s * 1.2, 0.3, s, x, -0.34 + R() * 0.12, z, R, (R() - 0.5) * 0.22, R() * 3, (R() - 0.5) * 0.22, R() < 0.55 ? M.snow : M.slab);
      }
      // εκεί που ανεβαίνει και φαίνεται ολόκληρος (PERCH, js/31e-greenland.js): μικρή πλάκα και πίσω της όρθιος φωτεινός πάγος
      [[41.2, 28.6], [36.5, 78], [54.8, 97]].forEach(([x, z], n) => {
        isle(g, { x, z, rx: 0.95, rz: 0.95 }, { deep: 0.6 });
        const a = [-0.25, -0.5, 0.5][n];
        for (let k = -2; k < 3; k++) shard(g, 1.5 + R() * 0.5, (n ? 3.6 : 4.8) + R() * 1.1 - Math.abs(k) * 0.6, 0.7, x + Math.sin(a) * 3.1 + Math.cos(a) * k * 1.05, 0.6, z + Math.cos(a) * 3.1 - Math.sin(a) * k * 1.05, R, 0.1, a + (R() - 0.5) * 0.3, (R() - 0.5) * 0.2, M.snow);
      });
      // παγόβουνα στο βάθος
      [[18, 40, 7], [76, 62, 9], [12, 108, 7], [78, 26, 6], [74, 104, 7]].forEach(([x, z, h], i) => {
        for (let k = 0; k < 7; k++) shard(g, h * (0.8 + R() * 0.7), h * (0.6 + R() * 0.8), h * (0.8 + R() * 0.6), x + (R() - 0.5) * h, h * 0.2, z + (R() - 0.5) * h, R, R() * 0.6, R() * 3, R() * 0.6, k % 3 ? M.slab : M.snow);
      });
      // το πλοίο πίσω, πιο γερμένο
      const q = S.hull.clone();
      q.position.set(40.4, -0.6, 2.6);
      q.rotation.set(0.2, 0, 0.05);
      q.traverse((o) => (o.userData.dyn = true)); // στο τέλος μετακινείται ολόκληρο
      g.add(q);
      S.hull2 = q;
      ladder(g, 46, 9.6, PI, 0, 6.4, true).rotation.x = -0.16;
      // το πλοίο που ήρθε: πλώρη παγοθραυστικού, ράμπα, προβολέας
      const RS = new THREE.Group(),
        BW = [];
      for (let i = 0; i < 7; i++) BW.push([i * 1.7, 0.25 + 4.6 * Math.pow(i / 6, 0.6)]);
      [-1, 1].forEach((s) => {
        const pos = [],
          uv = [];
        for (let i = 0; i < 6; i++) {
          const [a, wa] = BW[i],
            [b, wb] = BW[i + 1],
            Q = [[wa * 0.55 * s, -1, a + 2.6], [wb * 0.7 * s, -1, b + 2.2], [wb * s, 6.2, b], [wa * s, 6.6, a]];
          (s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).forEach((k) => (pos.push(...Q[k]), uv.push(Q[k][2] / 2.6, Q[k][1] / 2.6)));
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.computeVertexNormals();
        M.res = M.res || GREEN.rime(GREEN.std(0x6a2015, 0.6, 0.2, { map: GREEN.T().plate, bumpMap: GREEN.T().plateB, bumpScale: 0.01, side: THREE.DoubleSide }), 0.35);
        add(RS, geo, M.res);
        rod(RS, V(0.2 * s, 7.5, 0.1), V(4.8 * s, 7.1, 10), 0.05, M.iron, 6);
        for (let i = 0; i < 7; i++) rod(RS, V(BW[i][1] * s, 6.3, BW[i][0]), V(BW[i][1] * s, 7.4, BW[i][0]), 0.035, M.iron, 5);
      });
      B(RS, 0.66, 8.4, 0.5, M.res, 0, 2.7, 1.35, -0.33); // στείρα
      B(RS, 8, 3.4, 5, M.white, 0, 8.2, 11);
      for (let i = 0; i < 6; i++) quiet(B(RS, 0.9, 0.7, 0.05, M.warmGlass, -3.1 + i * 1.24, 8.7, 8.47));
      cyl(RS, 0.09, 0.13, 7, M.iron, 0, 12, 11, 0, 0, 8);
      B(RS, 1.5, 0.12, 6.4, M.wood, 2.9, 2.6, 1.1, 0.82, 0, 0); // ράμπα ως τον πάγο
      [-0.75, 0.75].forEach((k) => rod(RS, V(2.9 + k, 1.4, -1.0), V(2.9 + k, 5.8, 3.4), 0.025, M.rope, 5));
      RS.position.set(46, -0.4, 118.4);
      g.add(RS);
      S.beamL = light(g, 0xe8f2ff, 0, 22, 46, 5, 111);
      const cone = quiet(add(g, new THREE.CylinderGeometry(0.35, 3.4, 26, 20, 1, true).translate(0, -13, 0), new THREE.MeshBasicMaterial({ map: beamTex(), color: 0xcfe2ff, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), 46, 8.2, 119.4));
      cone.userData.dyn = true;
      cone.frustumCulled = false;
      S.cone = cone;
      S.beamG = glow(g, 46, 8.2, 119.2, 5, 0xe8f2ff, 0.9);
      S.beamG.userData.dyn = true;
      S.pool = quiet(add(g, new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: GLOW, color: 0xcfe2ff, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }), 46, 0.07, 100));
      S.pool.renderOrder = 3;
      S.pool.userData.dyn = true;
      [[-2.6, 9.6, 0xffb060], [3.4, 9.6, 0xffb060], [0, 15.6, 0xff4030]].forEach((q) => glow(g, 46 + q[0], q[1], 126, 2.2, q[2], 0.8));
      light(g, 0xffb878, 1.1, 16, 46, 6, 114);
    },
  };
  const beamTex = () => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 128;
    const x = c.getContext("2d"),
      g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, "#6a6a6a");
    g.addColorStop(1, "#000000");
    x.fillStyle = g;
    x.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  };
  // τζάμι γέφυρας: πάχνη στις άκρες, καθαρό στη μέση
  const paneM = () => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d"),
      R = KIT.rnd(4);
    for (let i = 0; i < 900; i++) {
      const e = Math.pow(R(), 1.9) * 58,
        s = (R() * 4) | 0,
        u = R() * 128,
        px = s === 0 ? e : s === 1 ? 128 - e : u,
        py = s === 2 ? e * 0.7 : s === 3 ? 128 - e : u;
      x.fillStyle = "rgba(196,220,238," + (0.05 + R() * 0.2) + ")";
      x.beginPath();
      x.ellipse(px, py, 1 + R() * 7, 1 + R() * 3, R() * 3, 0, 6.3);
      x.fill();
    }
    return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, roughness: 0.4 });
  };
  function holdRoom(g, d, r) {
    // νερό που γέρνει: στη δυτική μεριά πιο ψηλά
    const w = flat(g, 19.8, 10.8, M.sea, 2, -0.5, -28.5, 1);
    w.rotation.z = 0.012;
    w.userData.dyn = true;
    quiet(B(g, 20, 0.1, 11, M.black, 2, -2.6, -28.5));
    // χαμηλά τοιχώματα κάτω από το 0
    [[2, -23.05, 20, 0.1], [2, -33.95, 20, 0.1], [-7.95, -28.5, 0.1, 11], [11.95, -28.5, 0.1, 11]].forEach((q) => B(g, q[2], 2.2, q[3], M.red, q[0], -1.1, q[1], 0, 0, 0, 1.7));
    const R = KIT.rnd(70);
    r.pads.forEach((p, i) => {
      const cx = (p.x0 + p.x1) / 2,
        cz = (p.z0 + p.z1) / 2,
        W = p.x1 - p.x0,
        D = p.z1 - p.z0;
      if (p.thin) {
        const sh = new THREE.Shape(),
          n = 22;
        for (let k = 0; k <= n; k++) {
          const a = (k / n) * 6.283,
            m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))),
            q = (0.98 + (k % n ? (R() - 0.5) * 0.1 : 0)) / m,
            X = Math.cos(a) * q * (W / 2 + 0.3),
            Y = Math.sin(a) * q * (D / 2 + 0.3);
          k ? sh.lineTo(X, Y) : sh.moveTo(X, Y);
        }
        const m = quiet(add(g, new THREE.ShapeGeometry(sh).rotateX(-PI / 2), M.thin, cx, -0.02, cz));
        m.renderOrder = 1;
        m.userData.dyn = true;
      } else if (p.m === "iron") {
        // πλατφόρμα με σχάρα και κουπαστή
        B(g, W, 0.05, D, M.iron, cx, -0.03, cz);
        for (let x = p.x0 + 0.12; x < p.x1; x += 0.24) quiet(B(g, 0.03, 0.03, D, M.iron, x, 0.005, cz));
        [[p.x0 + 0.1, p.z0 + 0.1], [p.x1 - 0.1, p.z0 + 0.1], [p.x0 + 0.1, p.z1 - 0.1], [p.x1 - 0.1, p.z1 - 0.1]].forEach((q) => cyl(g, 0.06, 0.06, 2, M.iron, q[0], -1, q[1], 0, 0, 8));
      } else {
        // κιβώτια που σφήνωσαν στον πάγο: τα πάνω τους στο ύψος του πατώματος
        const nx = Math.max(1, Math.round(W / 1.25)),
          nz = Math.max(1, Math.round(D / 1.25));
        for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) crate(g, W / nx - 0.02, 0.9, D / nz - 0.02, p.x0 + (W * (a + 0.5)) / nx, -0.455 - R() * 0.02, p.z0 + (D * (b + 0.5)) / nz, (R() - 0.5) * 0.05);
      }
    });
    // στοίβες στις άκρες, βαρέλια που επιπλέουν, αλυσίδες, σωλήνας που διασχίζει
    [[-7.2, -24.2, 1.2], [-7.2, -25.6, 1.1], [10.6, -32.8, 1.4], [9.0, -33.0, 1.2], [6.8, -23.8, 1.2], [8.2, -23.8, 1.0]].forEach((q, i) => {
      crate(g, q[2], 1.1, q[2] * 0.9, q[0], 0.1, q[1], (R() - 0.5) * 0.3, 0.05);
      if (i % 2 === 0) crate(g, q[2] * 0.8, 0.8, q[2] * 0.7, q[0] + 0.05, 1.05, q[1], (R() - 0.5) * 0.7, 0.07);
    });
    [[1.0, -32.2], [3.6, -31.8], [6.6, -31.4], [2.4, -24.6]].forEach((q, i) => {
      const b = new THREE.Group();
      KIT.barrel(b, 0, 0, 0.32, 0.9);
      b.position.set(q[0], -0.42, q[1]);
      b.rotation.set(1.45, i, 0.2);
      g.add(b);
    });
    rod(g, V(-8, 0.9, -33.4), V(12, 0.9, -33.4), 0.17, M.pipe, 12);
    [-5, 0, 5, 10].forEach((x) => add(g, new THREE.TorusGeometry(0.19, 0.04, 6, 14), M.iron, x, 0.9, -33.4, 0, PI / 2));
    [[-3, -30.4], [4.4, -31.4], [8, -26.6]].forEach(([x, z], n) => {
      for (let i = 0; i < 9; i++) quiet(add(g, new THREE.TorusGeometry(0.07, 0.018, 5, 9), M.iron, x + i * 0.012, 4.2 - i * 0.115, z, 0, i % 2 ? PI / 2 : 0));
      add(g, new THREE.TorusGeometry(0.12, 0.026, 6, 12, 4.4), M.iron, x + 0.12, 3.05 - 0.02 * n, z);
    });
    for (let i = 0; i < 24; i++) shard(g, 0.4 + R() * 0.9, 0.16, 0.3 + R() * 0.7, -7.5 + R() * 19, -0.44, -33.6 + R() * 10.2, R, 0, R() * 3, 0);
    icicles(g, -7.6, 4.1, -33.4, 11.6, -33.4, 40, 14, 2.2);
    // κρύο φως από το σκισμένο αμπάρι, ψηλά
    quiet(B(g, 3, 0.04, 2.2, M.moonGlass, 0.8, 4.28, -29.2));
    GREEN.ship.holdL = light(g, 0x86b0e0, 1.5, 11, 0.8, 3.4, -28.6);
    const c = quiet(add(g, new THREE.CylinderGeometry(1.1, 2.3, 4.4, 16, 1, true), new THREE.MeshBasicMaterial({ map: beamTex(), color: 0x6f94c4, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 1.0, 2.05, -28.8));
    c.rotation.z = -HEEL;
    c.renderOrder = 4;
  }

  // ---- Το χτίσιμο ----
  GREEN.build = (d, g, L) => {
    M = GREEN.M();
    L.area = {};
    for (const k in AREA) {
      const q = (L.area[k] = new THREE.Group());
      q.name = "area-" + k;
      q.userData.zone = true;
      g.add(q);
    }
    d.solids = d.solids.filter((s) => !s.made); // όσα προσθέτει το χτίσιμο, μία φορά
    const S = d.solids.slice();
    for (const k in AREA) AREA[k](L.area[k], d);
    S.forEach((s, i) => {
      const r = d.rooms.find((q) => (s.x0 + s.x1) / 2 > q.x0 && (s.x0 + s.x1) / 2 < q.x1 && (s.z0 + s.z1) / 2 > q.z0 && (s.z0 + s.z1) / 2 < q.z1);
      if (r && PROP[s.kind]) PROP[s.kind](L.area[r.area], s, i);
    });
    // η πόρτα από πάγο του ψυγείου: κομμάτια που πέφτουν όταν λιώσει
    d.doors.forEach((o) => {
      if (!o.locked) return;
      const leaf = new THREE.Group(),
        A = L.area[d.rooms.find((r) => r.id === o.a).area];
      let move;
      if (o.locked === "ice-door") {
        const R = KIT.rnd(50),
          pane = quiet(add(leaf, new THREE.PlaneGeometry(1.5, 2.06, 6, 8), M.wallIce, 0, 1.03, 0)),
          p = pane.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, (R() - 0.5) * 0.1);
        pane.geometry.computeVertexNormals();
        pane.renderOrder = 1;
        const E = [];
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * 6.283,
            c = shard(leaf, 0.24 + R() * 0.22, 0.24 + R() * 0.28, 0.16 + R() * 0.14, Math.max(-0.66, Math.min(0.66, Math.cos(a) * 0.95)), 1.02 + Math.max(-0.94, Math.min(0.94, Math.sin(a) * 1.35)), 0, R, R(), R(), a);
          E.push([c, c.position.clone(), R() * 0.4, (R() - 0.5) * 1.4]);
        }
        move = (a) => {
          pane.visible = a < 0.12;
          E.forEach(([c, q, k, v]) => {
            const t = Math.max(0, a * 1.5 - k);
            c.position.set(q.x + v * t * 0.6, Math.max(0.05, q.y - t * t * 6), q.z + t * 0.7);
            c.rotation.x = t * 3;
          });
        };
      } else {
        const l = hatchDoor(leaf, 0, 0, 0, 0, (o.w || 1.4) - 0.16);
        SPEED.fuse(l.children[0]);
        const h = l.children[0];
        move = (a) => (h.rotation.y = -1.75 * a * a * (3 - 2 * a));
      }
      leaf.position.set(o.x, 0, o.z);
      if (o.v) leaf.rotation.y = -PI / 2;
      leaf.traverse((q) => (q.userData.dyn = true));
      A.add(leaf);
      L.doorM.push({ o, leaf, lock: new THREE.Group(), a: 0, move, stay: true });
      move(0);
    });
  };
})();
