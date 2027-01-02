// Αλάσκα: χτίσιμο των χώρων, πράγμα πράγμα. Υλικά, πέτρα και ξυλεία: js/31g-alaska-look.js.
// Κάθε εμπόδιο του levels/alaska.json (solids) έχει εδώ τη μορφή του (PROP)· ό,τι άλλο είναι διακόσμηση έξω από τον δρόμο.
(() => {
  const { add, B, cyl, rod, V, sagRope, glow, quiet } = GREEN,
    { log, frame, lagging, rails, rocks, light, sheet, noise, geoOf } = MINE,
    PI = Math.PI;
  let M = null;
  const at = (g, x, y, z, ry) => {
    const q = new THREE.Group();
    q.position.set(x, y, z);
    q.rotation.y = ry || 0;
    g.add(q);
    return q;
  };
  const mid = (s) => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0];
  const crate = (g, w, h, d, x, y, z, ry) => KIT.crate(at(g, x, y, z, ry), w, h, d, M.wood, 0, 0, 0);
  // χιόνι που μαζεύτηκε, και σκάλα με σκαλιά κάθε 0,34 μ., όπως τα πιάνει ο ήρωας
  const drift = (g, x, z, r, h, ry) => {
    const geo = new THREE.SphereGeometry(1, 14, 5, 0, 6.3, 0, 1.5708),
      p = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.4, p.getZ(i) * 0.4);
    const o = quiet(add(g, geo, M.snow, x, -0.04, z, 0, ry || 0, 0));
    o.scale.set(r, h, r * 0.72);
    return o;
  };
  const ladder = (g, x, z, ry, y0, y1) => {
    const q = at(g, x + Math.sin(ry) * 0.43, 0, z + Math.cos(ry) * 0.43, ry);
    [-0.27, 0.27].forEach((s) => B(q, 0.07, y1 - y0, 0.09, M.beam, s, (y0 + y1) / 2, 0));
    for (let y = 0.3 + Math.ceil((y0 - 0.3) / 0.34) * 0.34; y < y1 - 0.1; y += 0.34) cyl(q, 0.02, 0.02, 0.56, M.iron, 0, y, 0, 0, PI / 2, 6);
  };
  const coil = (g, x, z, r, y) => [0, 1, 2, 3].forEach((i) => quiet(add(g, new THREE.TorusGeometry(r - (i % 2) * 0.03, 0.024, 5, 16), M.rope, x, (y || 0) + 0.03 + i * 0.045, z, PI / 2)));
  const wheel = (g, r, x, y, z, ry, m) => {
    const q = at(g, x, y, z, ry);
    add(q, new THREE.TorusGeometry(r, r * 0.11, 6, 20), m || M.iron);
    for (let i = 0; i < 3; i++) cyl(q, r * 0.06, r * 0.06, r * 2, m || M.iron, 0, 0, 0, 0, (i * PI) / 3, 6);
    cyl(q, r * 0.2, r * 0.2, r * 0.3, m || M.iron, 0, 0, 0, PI / 2, 0, 10);
    return q;
  };
  const pick = (g, x, y, z, rx, ry, rz) => {
    const q = at(g, x, y, z);
    q.rotation.set(rx, ry, rz);
    cyl(q, 0.016, 0.022, 0.86, M.wood, 0, 0, 0, 0, 0, 7);
    const h = add(q, new THREE.TorusGeometry(0.42, 0.024, 6, 12, 1.25), M.iron, 0, 0.03, 0);
    h.rotation.z = PI / 2 - 0.625;
    return q;
  };
  // βαγονέτο: τραπέζιος κάδος από λαμαρίνα, χείλος, τροχοί. load: τι κουβαλά
  const cart = (g, x, z, ry, load) => {
    const q = at(g, x, 0, z, ry),
      L = 1.7;
    const tub = (w0, w1, h, y, l, m) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w0 / 2, 0);
      sh.lineTo(w0 / 2, 0);
      sh.lineTo(w1 / 2, h);
      sh.lineTo(w1 / 2 - 0.05, h);
      sh.lineTo(w0 / 2 - 0.05, 0.05);
      sh.lineTo(-w0 / 2 + 0.05, 0.05);
      sh.lineTo(-w1 / 2 + 0.05, h);
      sh.lineTo(-w1 / 2, h);
      add(q, new THREE.ExtrudeGeometry(sh, { depth: l, bevelEnabled: false }), m, 0, y, -l / 2);
    };
    tub(0.72, 1.16, 0.74, 0.36, L, M.rust);
    [-1, 1].forEach((k) => {
      const sh = new THREE.Shape();
      sh.moveTo(-0.36, 0);
      sh.lineTo(0.36, 0);
      sh.lineTo(0.58, 0.74);
      sh.lineTo(-0.58, 0.74);
      add(q, new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: false }), M.rust, 0, 0.36, k * (L / 2) - 0.022);
      rod(q, V(k * 0.58, 1.11, -L / 2), V(k * 0.58, 1.11, L / 2), 0.028, M.iron, 7);
      rod(q, V(-0.58, 1.11, k * L / 2), V(0.58, 1.11, k * L / 2), 0.028, M.iron, 7);
      B(q, 0.07, 0.1, L + 0.3, M.iron, k * 0.3, 0.31, 0);
      [-0.5, 0.5].forEach((t) => {
        cyl(q, 0.2, 0.2, 0.07, M.iron, k * 0.38, 0.235, t, 0, PI / 2, 16);
        cyl(q, 0.24, 0.24, 0.025, M.iron, k * 0.335, 0.235, t, 0, PI / 2, 16);
        cyl(q, 0.06, 0.06, 0.12, M.brass, k * 0.42, 0.235, t, 0, PI / 2, 8);
      });
      for (let i = 0; i < 7; i++) quiet(add(q, new THREE.SphereGeometry(0.016, 5, 4), M.iron, k * 0.5, 0.82, -0.75 + i * 0.25));
      cyl(q, 0.07, 0.07, 0.16, M.iron, 0, 0.36, k * (L / 2 + 0.12), PI / 2, 0, 10);
    });
    if (load) rocks(at(q, 0, 0.72, 0), -0.45, -0.72, 0.45, 0.72, 0.6, load, load % 2 ? M.stone : undefined);
    return q;
  };
  MINE.cart = cart;
  const lampHead = (g, x, y, z, on) => {
    const q = at(g, x, y, z);
    cyl(q, 0.045, 0.045, 0.05, M.brass, 0, 0, 0, PI / 2, 0, 10);
    quiet(cyl(q, 0.034, 0.034, 0.012, on ? M.cell : M.glass, 0, 0, 0.03, PI / 2, 0, 10));
    return q;
  };
  // ράφι με λάμπες κεφαλής που φορτίζουν: εδώ γεμίζει ο φακός
  const rack = (g, w, h) => {
    [-1, 1].forEach((k) => B(g, 0.07, h, 0.3, M.beam, k * (w / 2 - 0.035), h / 2, 0.15));
    const n = Math.max(3, Math.round(w / 0.3));
    for (let y = 0; y < 3; y++) {
      B(g, w, 0.045, 0.28, M.wood, 0, 0.75 + y * 0.44, 0.15);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w * (i + 0.5)) / n;
        if ((i * 7 + y * 5) % 6 === 0) continue;
        B(g, 0.11, 0.17, 0.07, M.dark, x, 0.86 + y * 0.44, 0.14);
        lampHead(g, x, 1.0 + y * 0.44, 0.2, (i * 3 + y) % 4 !== 1);
      }
    }
    B(g, w, 0.02, 0.02, M.iron, 0, 1.94, 0.28);
    B(g, w * 0.96, h * 0.9, 0.03, M.wood, 0, h * 0.5, 0.01);
  };

  const PROP = {
    bars(g, s) {
      const x = (s.x0 + s.x1) / 2;
      for (let z = s.z0 + 0.1; z < s.z1; z += 0.2) cyl(g, 0.018, 0.018, 2.5, M.iron, x, 1.2, z, 0, 0, 7);
      [0.12, 1.15, 2.2].forEach((y) => B(g, 0.05, 0.07, s.z1 - s.z0, M.iron, x, y, (s.z0 + s.z1) / 2));
      B(g, 0.12, 0.24, 0.2, M.rust, x + 0.05, 1.15, s.z1 - 0.5);
      for (let i = 0; i < 6; i++) quiet(add(g, new THREE.TorusGeometry(0.045, 0.011, 5, 8), M.iron, x + 0.07, 1.34 - i * 0.07, s.z1 - 0.42 + (i % 2) * 0.03, 0, i % 2 ? PI / 2 : 0));
    },
    // η είσοδος: σανίδες καρφωμένες, και ανάμεσά τους χιόνι και γαλάζιο φως
    boards(g, s) {
      const R = MINE.rnd(5),
        z = s.z0 + 0.3;
      for (let i = 0; i < 9; i++) B(g, 4.3, 0.24, 0.05, M.wood, (R() - 0.5) * 0.2, 0.2 + i * 0.33, z + R() * 0.05, 0, 0, (R() - 0.5) * 0.09);
      [-1.2, 1.1].forEach((x) => B(g, 0.22, 3.1, 0.06, M.beam, x, 1.5, z - 0.08, 0, 0, 0.04));
      quiet(B(g, 4.2, 3.2, 0.02, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.34, 0.55) }), 0, 1.6, z + 0.14));
      drift(g, -0.8, z - 0.3, 1.5, 0.42);
      drift(g, 1.1, z - 0.2, 1.1, 0.3);
      light(g, 0x7aa4dc, 1.5, 9, 0, 1.9, z - 0.8);
    },
    crates(g, s, i) {
      const [x, z, w, d] = mid(s);
      crate(g, w * 0.9, 0.6, d * 0.55, x, 0.3, s.z0 + d * 0.3, 0.06);
      crate(g, w * 0.66, 0.44, d * 0.36, x + 0.03, 0.22, s.z1 - d * 0.2, -0.2);
      if (i % 2) crate(g, w * 0.55, 0.36, d * 0.34, x, 0.78, s.z0 + d * 0.3, 0.5);
      coil(g, x, s.z1 - d * 0.2, 0.15, 0.44);
    },
    barrels(g, s) {
      const [x, z, w, d] = mid(s);
      KIT.barrel(g, x, s.z0 + d * 0.28, Math.min(w, d) * 0.38, 0.9);
      KIT.barrel(g, x + 0.05, s.z1 - d * 0.22, Math.min(w, d) * 0.34, 0.84);
      void z;
    },
    bench(g, s) {
      const [x, z, w, d] = mid(s);
      B(g, w, 0.07, d, M.wood, x, 0.84, z);
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => B(g, 0.1, 0.82, 0.1, M.beam, x + a * (w / 2 - 0.1), 0.41, z + b * (d / 2 - 0.1))));
      B(g, w - 0.2, 0.05, d - 0.15, M.wood, x, 0.22, z);
      const q = at(g, x - w * 0.28, 0.9, z); // μέγγενη
      B(q, 0.14, 0.12, 0.3, M.iron, 0, 0.06, 0);
      cyl(q, 0.014, 0.014, 0.34, M.iron, 0, 0.06, 0.2, 0, PI / 2, 6);
      pick(g, x + w * 0.1, 0.9, z, PI / 2, 0, 1.3);
      cyl(g, 0.07, 0.08, 0.16, M.copper, x + w * 0.34, 0.95, z + 0.05, 0, 0, 12);
      crate(g, 0.4, 0.26, 0.3, x + 0.1, 0.38, z, 0.2);
    },
    lamprack(g, s) {
      const [x, , w, d] = mid(s),
        up = s.z0 < 40 && s.z0 > 30;
      rack(at(g, x, 0, up ? s.z0 : s.z0 + 0.02, 0), w, 2.05);
      void d;
    },
    lockers(g, s) {
      const [x, z, w, d] = mid(s),
        n = Math.round(d / 0.5),
        face = x > 0 && z > 30 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const c = s.z0 + (d * (i + 0.5)) / n,
          open = i % 4 === 2;
        B(g, w, 1.9, d / n - 0.02, M.iron, x, 0.95, c);
        const q = at(g, x + (face * w) / 2, 0.95, c - d / n / 2 + 0.03, open ? -face * 0.9 : 0);
        B(q, 0.025, 1.78, d / n - 0.07, M.rust, face * 0.02, 0, d / n / 2 - 0.03);
        [0.55, 0.62, 0.69].forEach((y) => B(q, 0.03, 0.02, d / n - 0.24, M.dark, face * 0.025, y, d / n / 2 - 0.03));
        if (open) quiet(B(g, 0.02, 1.7, d / n - 0.1, M.black, x + face * (w / 2 + 0.005), 0.95, c));
      }
      coil(g, x, s.z0 + 0.4, 0.17, 1.9);
    },
    table(g, s) {
      const [x, z, w, d] = mid(s);
      for (let i = 0; i < 6; i++) B(g, w, 0.05, d / 6 - 0.012, M.wood, x, 0.76, s.z0 + (d * (i + 0.5)) / 6);
      [-1, 1].forEach((a) => (log(g, V(x + a * w * 0.36, 0, s.z0 + 0.1), V(x + a * w * 0.36, 0.74, s.z1 - 0.2), 0.045), log(g, V(x + a * w * 0.36, 0, s.z1 - 0.1), V(x + a * w * 0.36, 0.74, s.z0 + 0.2), 0.045)));
      [[-0.7, 0.2], [0.1, -0.35], [0.75, 0.25]].forEach((q, i) => {
        cyl(g, 0.13, 0.1, 0.025, M.iron, x + q[0], 0.8, z + q[1], 0, 0, 16);
        cyl(g, 0.045, 0.04, 0.1, i % 2 ? M.copper : M.iron, x + q[0] + 0.2, 0.835, z + q[1] + 0.06, 0, 0, 12);
      });
      cyl(g, 0.24, 0.24, 0.46, M.beam, x - w * 0.2, 0.23, s.z0 - 0.42, 0, 0, 10);
      const q = at(g, x + w * 0.25, 0.16, s.z1 + 0.45, 0.5); // ένα σκαμνί πεσμένο
      q.rotation.z = PI / 2;
      cyl(q, 0.17, 0.17, 0.04, M.wood, 0, 0.2, 0, 0, 0, 12);
      for (let i = 0; i < 3; i++) cyl(q, 0.018, 0.018, 0.42, M.wood, Math.cos(i * 2.1) * 0.11, 0, Math.sin(i * 2.1) * 0.11, 0, 0, 6);
    },
    stove(g, s) {
      const [x, z] = mid(s);
      const p = [[0.3, 0], [0.34, 0.06], [0.26, 0.12], [0.33, 0.35], [0.36, 0.6], [0.3, 0.86], [0.22, 0.95], [0, 0.97]].map((q) => new THREE.Vector2(...q));
      add(g, new THREE.LatheGeometry(p, 20), M.iron, x, 0.1, z);
      cyl(g, 0.085, 0.085, 2.3, M.rust, x, 2.15, z, 0, 0, 12);
      [1.6, 2.5].forEach((y) => cyl(g, 0.1, 0.1, 0.05, M.iron, x, y, z, 0, 0, 12));
      B(g, 0.2, 0.18, 0.05, M.rust, x + 0.24, 0.52, z + 0.24, 0, PI / 4);
      rocks(g, s.x0, s.z1 - 0.1, s.x0 + 0.6, s.z1 + 0.5, 0.3, 4);
    },
    // το άνοιγμα της σκάλας: κάσα από δοκάρια, σκοτάδι, και η κορφή της σκάλας
    hole(g, s) {
      const [x, z, w, d] = mid(s);
      quiet(B(g, w - 0.1, 0.02, d - 0.1, M.black, x, 0.015, z));
      [-1, 1].forEach((k) => (B(g, 0.16, 0.18, d + 0.3, M.beam, x + k * w * 0.5, 0.06, z), B(g, w + 0.3, 0.18, 0.16, M.beam, x, 0.05, z + k * d * 0.5)));
      ladder(g, x, z - 0.02, PI, -0.2, 1.15);
      const a = [-1, 1].map((k) => V(x + k * 0.9, 0, z + 0.3)); // τρίποδο με τροχαλία
      a.push(V(x, 0, z + 1.2));
      const t = V(x, 2.9, z + 0.25);
      a.forEach((q) => log(g, q, t, 0.07));
      wheel(g, 0.16, x, 2.6, z + 0.2, PI / 2);
      rod(g, V(x + 0.02, 2.44, z + 0.2), V(x + 0.02, 0, z + 0.2), 0.014, M.rope, 5);
    },
    props(g, s, i) {
      const [x, z, w, d] = mid(s),
        R = MINE.rnd(i + 3),
        long = d > w;
      for (let k = 0; k < 7; k++) {
        const o = ((k % 3) - 1) * 0.24,
          y = 0.13 + Math.floor(k / 3) * 0.2;
        long ? log(g, V(x + o, y, s.z0 + R() * 0.15), V(x + o + (R() - 0.5) * 0.08, y, s.z1 - R() * 0.15), 0.1) : log(g, V(s.x0, y, z + o), V(s.x1, y, z + o), 0.1);
      }
    },
    rocks: (g, s, i) => rocks(g, s.x0, s.z0, s.x1, s.z1, s.h, i),
    pipes(g, s) {
      const [x, z, , d] = mid(s);
      [0.3, 0.62, 0.9].forEach((y, i) => cyl(g, 0.13 - i * 0.02, 0.13 - i * 0.02, d, i === 1 ? M.rust : M.pipe, x - 0.1 + i * 0.07, y, z, PI / 2, 0, 12));
      for (let t = s.z0 + 0.4; t < s.z1; t += 1.3) B(g, 0.6, 0.06, 0.08, M.beam, x, 0.14, t), B(g, 0.08, 1.05, 0.08, M.beam, x + 0.24, 0.5, t);
    },
    // η αντλία: ατμοκίνητη, με σφόνδυλο που γυρίζει, δύο κυλίνδρους και βάνα
    pump(g, s) {
      const [x, z, w, d] = mid(s);
      B(g, w, 0.22, d, M.stone, x, 0.11, z, 0, 0, 0, 2);
      [-0.55, 0.55].forEach((k) => {
        cyl(g, 0.36, 0.36, 1.1, M.pipe, x + k * 1.5, 0.85, z + 0.35, 0, 0, 20);
        [0.34, 1.36].forEach((y) => cyl(g, 0.44, 0.44, 0.08, M.iron, x + k * 1.5, y, z + 0.35, 0, 0, 20));
        cyl(g, 0.04, 0.04, 0.7, M.rail, x + k * 1.5, 1.7, z + 0.35, 0, 0, 8);
        cyl(g, 0.16, 0.16, 1.3, M.rust, x + k * 1.5, 0.5, z - 0.5, PI / 2, 0, 12);
      });
      B(g, 2.2, 0.14, 0.18, M.iron, x, 2.05, z + 0.35);
      B(g, 0.16, 1.9, 0.16, M.iron, x, 1.1, z + 0.75);
      const q = at(g, x + w / 2 - 0.35, 1.0, z - 0.1, PI / 2);
      q.userData.dyn = true;
      const fly = wheel(q, 0.72, 0, 0, 0, 0, M.iron);
      MINE.melt(fly);
      MINE.fx.fly = fly;
      const v = wheel(g, 0.24, x - 0.05, 1.18, s.z0 - 0.06, 0, M.red);
      MINE.fx.valve = v;
      v.userData.dyn = true;
      cyl(g, 0.05, 0.05, 0.4, M.brass, x - 0.05, 1.18, s.z0 + 0.12, PI / 2, 0, 8);
      cyl(g, 0.17, 0.17, 2.3, M.pipe, s.x0 + 0.1, 2.1, z + 0.5, 0, 0, 14);
      cyl(g, 0.11, 0.11, 0.05, M.brass, x + 0.5, 1.3, s.z0 + 0.1, PI / 2, 0, 16);
      quiet(cyl(g, 0.09, 0.09, 0.02, M.canvas, x + 0.5, 1.3, s.z0 + 0.07, PI / 2, 0, 16));
    },
    stalls(g, s) {
      const [x, z, w, d] = mid(s);
      for (let i = 0; i < 4; i++) {
        const X = s.x0 + (w * i) / 3;
        log(g, V(X, 0, s.z0), V(X, 1.7, s.z0), 0.09);
        for (let y = 0; y < 4; y++) B(g, 0.045, 0.2, d, M.wood, X, 0.35 + y * 0.28, z);
      }
      B(g, w, 0.34, 0.06, M.wood, x, 0.55, s.z1 - 0.5);
      B(g, w, 0.05, 0.4, M.wood, x, 0.4, s.z1 - 0.3);
      for (let i = 0; i < 5; i++) quiet(add(g, new THREE.TorusGeometry(0.1, 0.013, 5, 12, 4.6), M.iron, s.x0 + 0.05, 1.3 - i * 0.02, s.z0 + 0.1 + i * 0.03, 0, PI / 2));
    },
    hay(g, s) {
      const [x, z, w, d] = mid(s);
      [[-0.3, 0.3, -0.1], [0.28, 0.3, 0.1], [0, 0.78, 0.25]].forEach((q) => {
        const o = at(g, x + q[0] * w, q[1] - 0.04, z + q[0] * d * 0.3, q[2]);
        B(o, w * 0.5, 0.5, d * 0.62, M.hay, 0, 0, 0);
        [-0.2, 0.2].forEach((k) => B(o, 0.02, 0.52, d * 0.64, M.rope, k * w, 0, 0));
      });
    },
    cartold: (g, s, i) => {
      const [x, z, w, d] = mid(s);
      cart(g, x, z, w > d ? PI / 2 : 0.04, i + 2);
    },
    orecar: (g, s) => (rails(g, s.x0 - 1, (s.z0 + s.z1) / 2, s.x1 + 0.9, (s.z0 + s.z1) / 2), cart(g, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, PI / 2, 9)),
    cartsnow(g, s) {
      const [x, z] = mid(s);
      cart(g, x, z, 0.3);
      const o = drift(g, x, z, 0.62, 0.5, 0.3);
      o.position.y = 0.85;
      o.scale.z = 0.8;
      drift(g, x + 0.5, z + 0.7, 1.1, 0.3);
    },
    powder(g, s) {
      const [x, z] = mid(s);
      for (let i = 0; i < 5; i++) crate(g, 0.8, 0.46, 0.56, s.x0 + 0.45 + (i % 3) * 0.9, 0.23 + Math.floor(i / 3) * 0.47, z + (i % 2) * 0.08, (i % 3) * 0.07);
      const q = at(g, s.x1 - 0.6, 0.47, z + 0.1, 0.4);
      for (let i = 0; i < 7; i++) cyl(q, 0.024, 0.024, 0.24, M.red, (i % 4) * 0.055 - 0.08, 0.03 + Math.floor(i / 4) * 0.045, 0, PI / 2, 0, 8);
      B(q, 0.24, 0.014, 0.03, M.rope, 0, 0.1, 0);
      void x;
    },
    shelf(g, s, i) {
      const [x, z, w, d] = mid(s),
        R = MINE.rnd(i);
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => B(g, 0.07, 2, 0.07, M.beam, x + a * (w / 2 - 0.04), 1, z + b * (d / 2 - 0.04))));
      for (let y = 0; y < 4; y++) {
        B(g, w, 0.04, d, M.wood, x, 0.2 + y * 0.56, z);
        for (let k = 0; k < 7 && y < 3; k++) {
          const X = s.x0 + 0.25 + k * ((w - 0.5) / 6),
            t = (R() * 4) | 0;
          if (t === 0) cyl(g, 0.09, 0.09, 0.22, M.copper, X, 0.33 + y * 0.56, z, 0, 0, 12);
          else if (t === 1) B(g, 0.24, 0.2, 0.3, M.wood, X, 0.32 + y * 0.56, z, 0, R() * 0.4);
          else if (t === 2) coil(g, X, z, 0.12, 0.22 + y * 0.56);
          else add(g, new THREE.SphereGeometry(0.15, 9, 7).scale(1, 1.15, 0.8), M.burlap, X, 0.36 + y * 0.56, z);
        }
      }
    },
    buffer(g, s) {
      const [x, z, w] = mid(s);
      [-1, 1].forEach((k) => (log(g, V(x + k * w * 0.3, 0, z + 0.3), V(x + k * w * 0.3, 1, z), 0.11), log(g, V(x + k * w * 0.3, 0, z - 0.3), V(x + k * w * 0.3, 1, z), 0.1)));
      B(g, w, 0.3, 0.26, M.beam, x, 0.86, z);
      B(g, w * 0.8, 0.12, 0.05, M.red, x, 0.86, z + (z > -25 ? 0.15 : -0.15));
    },
    pillar(g, s, i) {
      // πέτρινη κολόνα που άφησαν για να κρατά το ταβάνι
      const [x, z, w] = mid(s);
      sheet(g, 14, 9, (u, v) => {
        const a = -u * 2 * PI,
          r = w * (0.5 + 0.34 * Math.pow(Math.abs(v * 2 - 1), 2.2));
        return [x + Math.cos(a) * r, v * 5.6, z + Math.sin(a) * r, u * 1.6, v * 2.1];
      }, M.rock, 0.5);
      add(g, new THREE.TorusGeometry(w * 0.62, 0.03, 5, 22), M.iron, x, 1.35, z, PI / 2);
      void i;
    },
    // το βαρούλκο: μεγάλο τύμπανο με συρματόσχοινο, γρανάζια, μοχλοί
    winch(g, s) {
      const [x, z, w, d] = mid(s);
      B(g, w, 0.24, d, M.stone, x, 0.12, z, 0, 0, 0, 2);
      [-1, 1].forEach((k) => {
        B(g, 0.22, 1.5, 0.5, M.iron, x + k * w * 0.4, 0.95, z);
        log(g, V(x + k * w * 0.4, 0.2, z - 1.2), V(x + k * w * 0.4, 1.5, z), 0.1, M.iron);
      });
      const q = at(g, x, 1.45, z);
      q.userData.dyn = true;
      cyl(q, 0.62, 0.62, w * 0.56, M.rope, 0, 0, 0, 0, PI / 2, 24);
      for (let i = 0; i < 17; i++) quiet(add(q, new THREE.TorusGeometry(0.635, 0.03, 5, 24), M.iron, -w * 0.26 + i * w * 0.0325, 0, 0, 0, PI / 2));
      [-1, 1].forEach((k) => {
        cyl(q, 0.95, 0.95, 0.07, M.iron, k * w * 0.3, 0, 0, 0, PI / 2, 28);
        for (let i = 0; i < 6; i++) cyl(q, 0.05, 0.05, 1.5, M.rust, k * w * 0.315, 0, 0, (i * PI) / 6, 0, 6);
      });
      cyl(q, 0.09, 0.09, w * 0.86, M.rail, 0, 0, 0, 0, PI / 2, 12);
      MINE.melt(q);
      MINE.fx.drum = q;
      rod(g, V(x, 2.0, z + 0.2), V(x - 2.6, 4.2, z + 2.8), 0.03, M.iron, 6);
      [0, 1, 2].forEach((i) => (rod(g, V(x - w * 0.2 + i * 0.3, 0.2, s.z1 - 0.1), V(x - w * 0.2 + i * 0.3, 1.25, s.z1 + 0.12 - i * 0.1), 0.02, M.rail, 6), add(g, new THREE.SphereGeometry(0.045, 8, 6), M.red, x - w * 0.2 + i * 0.3, 1.27, s.z1 + 0.12 - i * 0.1)));
    },
    // πίνακας ρεύματος: μαρμάρινη πλάκα, μαχαιρωτοί διακόπτες, όργανα
    board(g, s) {
      const [x, , w] = mid(s),
        z = s.z1 - 0.06,
        q = at(g, x, 0, z, PI);
      B(q, w, 2.1, 0.1, M.iron, 0, 1.15, 0.02);
      B(q, w * 0.9, 1.3, 0.04, M.glass, 0, 1.35, 0.09);
      [-1, 0, 1].forEach((k) => {
        cyl(q, 0.15, 0.15, 0.06, M.brass, k * 0.85, 1.75, 0.13, PI / 2, 0, 20);
        quiet(cyl(q, 0.12, 0.12, 0.02, M.canvas, k * 0.85, 1.75, 0.165, PI / 2, 0, 20));
        B(q, 0.012, 0.1, 0.01, M.red, k * 0.85 + 0.02, 1.78, 0.18, 0, 0, -0.6);
        [-0.06, 0.06].forEach((e) => B(q, 0.02, 0.3, 0.04, M.copper, k * 0.85 + e, 1.2, 0.14));
      });
      const h = at(q, 0, 1.05, 0.16);
      h.userData.dyn = true;
      B(h, 2.0, 0.04, 0.04, M.dark, 0, 0.28, 0.06);
      [-0.85, 0, 0.85].forEach((k) => B(h, 0.03, 0.28, 0.025, M.copper, k, 0.14, 0.03));
      cyl(h, 0.022, 0.022, 0.3, M.red, 0, 0.36, 0.1, 0.6, 0, 8);
      MINE.melt(h);
      MINE.fx.knife = h;
      [-1.2, -0.4, 0.4, 1.2].forEach((k) => cyl(g, 0.03, 0.03, 1.9, M.rust, x + k, 3.0, z - 0.03, 0, 0, 8));
    },
    tank(g, s) {
      const [x, z, w, d] = mid(s),
        r = w * 0.48;
      cyl(g, r, r, d * 0.9, M.rust, x, 0.95, z, PI / 2, 0, 20);
      [-0.3, 0, 0.3].forEach((k) => add(g, new THREE.TorusGeometry(r + 0.01, 0.025, 5, 22), M.iron, x, 0.95, z + k * d));
      [-0.3, 0.3].forEach((k) => B(g, w * 0.9, 0.4, 0.16, M.beam, x, 0.2, z + k * d));
    },
    headframe() {},
    shack(g, s) {
      const [x, z, w, d] = mid(s);
      for (let i = 0; i < 12; i++) [-1, 1].forEach((k) => (B(g, w, 0.22, 0.06, M.wood, x, 0.12 + i * 0.225, z + (k * d) / 2, 0, 0, 0), B(g, 0.06, 0.22, d, M.wood, x + (k * w) / 2, 0.12 + i * 0.225, z)));
      [-1, 1].forEach((k) => {
        const q = at(g, x + k * w * 0.27, 3.15, z);
        q.rotation.z = -k * 0.5;
        B(q, w * 0.68, 0.06, d + 0.7, M.wood, 0, 0, 0);
        B(q, w * 0.67, 0.22, d + 0.66, M.snow, 0, 0.13, 0);
      });
      quiet(B(g, 0.03, 0.8, 1.0, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.85, 0.34) }), s.x1 + 0.02, 1.6, z + 1));
      B(g, 0.06, 0.05, 1.1, M.beam, s.x1 + 0.05, 1.6, z + 1), B(g, 0.06, 0.9, 0.05, M.beam, s.x1 + 0.05, 1.6, z + 1);
      B(g, 0.08, 2, 0.95, M.beam, s.x1 + 0.02, 1, z - 1.3);
      light(g, 0xffb060, 1.2, 8, s.x1 + 1, 1.6, z + 1);
      drift(g, s.x1, z - 2.6, 1.6, 0.6);
      drift(g, x, s.z1, 2.6, 0.7);
    },
    // το φορτηγό που ήρθε για τους ζωντανούς, με τα φανάρια αναμμένα
    truck(g, s) {
      const [x, z, w, d] = mid(s),
        q = at(g, x, 0, z, 0.25);
      B(q, w * 0.5, 0.5, d * 0.86, M.iron, 0, 0.65, 0);
      B(q, w * 0.56, 0.95, 1.6, M.red, 0, 1.45, 0.5);
      B(q, w * 0.5, 0.6, 0.05, M.glass, 0, 1.6, 1.32);
      B(q, w * 0.46, 0.55, 1.2, M.red, 0, 1.05, 1.9);
      B(q, w * 0.6, 0.7, 2.6, M.wood, 0, 1.2, -1.5);
      B(q, w * 0.58, 0.16, 1.6, M.snow, 0, 1.98, 0.5);
      [-1, 1].forEach((a) => [-1.7, 1.7].forEach((t) => (cyl(q, 0.45, 0.45, 0.26, M.dark, a * w * 0.28, 0.45, t, 0, PI / 2, 18), cyl(q, 0.2, 0.2, 0.28, M.rust, a * w * 0.28, 0.45, t, 0, PI / 2, 12))));
      [-1, 1].forEach((k) => (quiet(cyl(q, 0.13, 0.13, 0.05, M.flame, k * 0.62, 1.1, 2.52, PI / 2, 0, 14)), glow(q, k * 0.62, 1.1, 2.62, 1.6, 0xffdca0, 0.8)));
      light(g, 0xffdca8, 1.6, 14, x - 0.8, 1.6, z + 4.6);
    },
  };

  // ---- Λάμπες ----
  // λάμπα καρβιδίου στον τοίχο: μπρούντζινο σώμα, κάτοπτρο, φλόγα. Σβηστή ώσπου να την ανάψει ο παίκτης.
  const carbide = (g, x, z, nx, nz) => {
    const q = at(g, x, 1.72, z, Math.atan2(nx, nz));
    B(q, 0.16, 0.34, 0.05, M.beam, 0, 0.02, 0.04);
    cyl(q, 0.05, 0.062, 0.15, M.brass, 0, -0.02, 0.15, 0, 0, 14);
    cyl(q, 0.028, 0.05, 0.06, M.brass, 0, 0.085, 0.15, 0, 0, 12);
    const d = add(q, new THREE.SphereGeometry(0.13, 18, 6, 0, 6.3, 0, 0.95), M.brass, 0, 0.1, 0.13);
    d.scale.set(1, 0.55, 1);
    d.rotation.x = -PI / 2;
    M.brass.side = THREE.DoubleSide;
    rod(q, V(0, 0.12, 0.05), V(0, 0.06, 0.12), 0.012, M.iron, 5);
    const X = x + nx * 0.25,
      Z = z + nz * 0.25;
    quiet(add(g, new THREE.SphereGeometry(0.026, 8, 6), KIT.mats().bulb, X, 1.83, Z)).scale.y = 1.5;
    glow(g, X + nx * 0.05, 1.83, Z + nz * 0.05, 1.5, 0xffc070, 0.75);
    return { x, z, nx, nz, l: light(g, 0xffc080, 1.7, 8.5, x + nx * 0.7, 1.9, z + nz * 0.7) };
  };
  const station = (g, x, z, nx, nz, own) => {
    if (!own) rack(at(g, x - nx * 0.42, 0, z - nz * 0.42, Math.atan2(nx, nz)), 1.3, 2.05);
    const X = x + nx * 0.15,
      Z = z + nz * 0.15;
    rod(g, V(X, 3, Z), V(X, 2.42, Z), 0.01, M.dark, 4);
    add(g, new THREE.CylinderGeometry(0.04, 0.2, 0.13, 16, 1, true), M.iron, X, 2.42, Z);
    quiet(add(g, new THREE.SphereGeometry(0.05, 10, 8), KIT.mats().bulb, X, 2.35, Z));
    glow(g, X, 2.33, Z, 1.3, 0xbfe6b0, 0.55);
    // το σημάδι του ασφαλούς φωτός: η ίδια ασπίδα και στην οθόνη
    const b = KIT.badge("🛡", 0.62, "#7fc98b");
    b.material.depthTest = true;
    b.position.set(X, 2.78, Z);
    b.userData.dyn = true;
    g.add(b);
    return { x, z, badge: b, l: light(g, 0xcfe8b8, 1.25, 7, X, 2.2, Z) };
  };
  // κρεμαστή λάμπα του θαλάμου: ανάβει μόνο με το ρεύμα
  const work = (g, x, z, h) => {
    rod(g, V(x, h + 1, z), V(x, h, z), 0.012, M.dark, 4);
    add(g, new THREE.CylinderGeometry(0.06, 0.34, 0.2, 18, 1, true), M.iron, x, h, z);
    quiet(add(g, new THREE.SphereGeometry(0.075, 10, 8), KIT.mats().bulb, x, h - 0.07, z));
    glow(g, x, h - 0.1, z, 2, 0xffb868, 0.7);
    return { x, z, l: light(g, 0xffbe7c, 2.1, 13, x, h - 0.3, z) };
  };
  const battery = (g, x, z) => {
    const q = new THREE.Group();
    B(q, 0.3, 0.2, 0.2, M.dark, 0, 0.16, 0);
    [-0.09, 0.09].forEach((k) => cyl(q, 0.022, 0.022, 0.05, M.brass, k, 0.28, 0, 0, 0, 8));
    quiet(B(q, 0.2, 0.05, 0.01, M.cell, 0, 0.17, 0.103));
    MINE.melt(q);
    const b = KIT.badge("🔋", 0.55);
    b.material.depthTest = true;
    b.position.y = 0.95;
    q.add(b);
    q.traverse((o) => (o.userData.dyn = true));
    q.position.set(x, 0, z);
    g.add(q);
    return { x, z, g: q, badge: b, got: false };
  };

  // ---- Στοές ----
  const near = (d, x, z, m) => d.doors.some((o) => Math.hypot(o.x - x, o.z - z) < m + o.w / 2);
  const timbers = (g, d, r) => {
    const w = r.x1 - r.x0,
      l = r.z1 - r.z0,
      v = l >= w,
      n = Math.max(2, Math.round((v ? l : w) / 2.3)),
      R = MINE.rnd(((r.x0 * 31 + r.z0 * 17) | 0) + 900),
      W = v ? w : l,
      L = v ? l : w;
    for (let i = 0; i < n; i++) {
      const k = (v ? r.z0 : r.x0) + (L * (i + 0.5)) / n,
        x = v ? (r.x0 + r.x1) / 2 : k,
        z = v ? k : (r.z0 + r.z1) / 2;
      if (d.doors.some((o) => o.v === v && Math.abs((v ? o.z : o.x) - k) < o.w / 2 + 0.3 && (v ? o.x >= r.x0 - 0.1 && o.x <= r.x1 + 0.1 : o.z >= r.z0 - 0.1 && o.z <= r.z1 + 0.1))) continue; // όχι μπροστά σε άνοιγμα
      frame(g, v, x, z, W, r.h, R);
      lagging(g, v, x, z, W, r.h, L / n, R);
    }
  };
  // μεγάλος χώρος: δοκάρια στο ταβάνι πάνω σε κορμούς στις γωνίες
  const chamber = (g, d, r) => {
    const w = r.x1 - r.x0,
      l = r.z1 - r.z0,
      v = w <= l,
      n = Math.max(2, Math.round((v ? l : w) / 3.4)),
      R = MINE.rnd(((r.x0 * 11 + r.z0 * 29) | 0) + 700);
    for (let i = 0; i < n; i++) {
      const k = (v ? r.z0 : r.x0) + ((v ? l : w) * (i + 0.5)) / n,
        A = v ? V(r.x0 + 0.42, 0, k) : V(k, 0, r.z0 + 0.42),
        C = v ? V(r.x1 - 0.42, 0, k) : V(k, 0, r.z1 - 0.42);
      [A, C].forEach((p) => !near(d, p.x, p.z, 0.2) && log(g, p, V(p.x, r.h - 0.1, p.z), 0.13 + R() * 0.03));
      log(g, V(A.x, r.h, A.z), V(C.x, r.h, C.z), 0.16);
    }
  };
  // μπάζα στη βάση των τοίχων και πέτρες που ξεπροβάλλουν: καμία γυμνή γωνία ανάμεσα σε τοίχο και πάτωμα
  const rubble = (g, d, r) => {
    const R = MINE.rnd(((r.x0 * 13 + r.z0 * 7) | 0) + 500),
      S = [[true, r.x0, 1, r.z0, r.z1], [true, r.x1, -1, r.z0, r.z1], [false, r.z0, 1, r.x0, r.x1], [false, r.z1, -1, r.x0, r.x1]];
    S.forEach(([v, c, n, a, b], i) => {
      for (let k = a + 0.5; k < b - 0.4; k += 0.8 + R() * 1.5) {
        const x = v ? c + n * 0.2 : k,
          z = v ? k : c + n * 0.2;
        if (near(d, x, z, 0.35)) continue;
        const l = 0.3 + R() * 0.5;
        rocks(g, v ? x - 0.25 : x - l, v ? z - l : z - 0.25, v ? x + 0.3 : x + l, v ? z + l : z + 0.3, 0.16 + R() * 0.34, k * 10 + i * 99, undefined, 4);
      }
    });
  };
  const arch = (g, o) => {
    // το άνοιγμα ανάμεσα σε δύο χώρους: διπλός ορθοστάτης και βαρύ πρέκι
    const e = o.w / 2 + 0.02,
      P = (s, y, t) => (o.v ? V(o.x + t, y, o.z + s) : V(o.x + s, y, o.z + t));
    [-1, 1].forEach((k) => [-0.2, 0.2].forEach((t) => log(g, P(k * e, -0.05, t), P(k * e, 2.36, t), 0.12)));
    [-0.2, 0.2].forEach((t) => log(g, P(-e - 0.28, 2.42, t), P(e + 0.28, 2.42, t), 0.14));
  };
  // καλώδιο στον τοίχο, με κοιλιές ανάμεσα στα καρφιά
  const wire = (g, x0, z0, x1, z1, y) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.3));
    for (let i = 0; i < n; i++) sagRope(g, V(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n), V(x0 + ((x1 - x0) * (i + 1)) / n, y, z0 + ((z1 - z0) * (i + 1)) / n), 0.13, 0.016, M.dark, 4);
  };
  // η πλάκα με την εικόνα του μοχλού των γραμμών
  const lever = (g, x, z, ry) => {
    const q = at(g, x, 0, z, ry);
    B(q, 0.7, 0.1, 0.34, M.beam, 0, 0.05, 0);
    cyl(q, 0.11, 0.13, 0.22, M.iron, 0, 0.2, 0, 0, 0, 12);
    const h = at(q, 0, 0.26, 0);
    h.userData.dyn = true;
    h.rotation.z = 0.55;
    cyl(h, 0.02, 0.026, 1.0, M.rail, 0, 0.5, 0, 0, 0, 8);
    add(h, new THREE.SphereGeometry(0.06, 10, 8), M.red, 0, 1.0, 0);
    MINE.melt(h);
    return h;
  };

  // ---- Το κλουβί του ανελκυστήρα ----
  // (0,0) στη μέση του. Τρεις πλευρές πλέγμα, μπροστά (+z) συρόμενη πόρτα.
  const mesh4 = (q, w, h, m, step) => {
    for (let x = -w / 2; x <= w / 2 + 0.001; x += step) quiet(B(q, 0.012, h, 0.012, m, x, h / 2, 0));
    for (let y = 0; y <= h + 0.001; y += step) quiet(B(q, w, 0.012, 0.012, m, 0, y, 0));
  };
  MINE.liftCar = (g, S) => {
    const s = S || 2.7,
      h = 2.5;
    B(g, s, 0.1, s, M.iron, 0, -0.03, 0);
    for (let i = 0; i < 9; i++) quiet(B(g, s / 9 - 0.03, 0.02, s - 0.1, M.wood, -s / 2 + (s * (i + 0.5)) / 9, 0.025, 0));
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => B(g, 0.1, h, 0.1, M.rust, (a * s) / 2, h / 2, (b * s) / 2)));
    [0.98, h].forEach((y) => [-1, 1].forEach((k) => (B(g, 0.07, 0.07, s, M.rust, (k * s) / 2, y, 0), B(g, s, 0.07, 0.07, M.rust, 0, y, (k * s) / 2))));
    [[0, -s / 2, 0], [-s / 2, 0, PI / 2], [s / 2, 0, PI / 2]].forEach((q) => mesh4(at(g, q[0], 0, q[1], q[2]), s, h, M.iron, 0.19));
    for (let x = -s / 2; x <= s / 2 + 0.01; x += 0.3) quiet(B(g, 0.02, 0.02, s, M.iron, x, h + 0.04, 0)), quiet(B(g, s, 0.02, 0.02, M.iron, 0, h + 0.04, x));
    [-1, 1].forEach((k) => rod(g, V((k * s) / 2, h, 0), V(0, h + 1.0, 0), 0.03, M.iron, 7));
    cyl(g, 0.05, 0.05, 6, M.iron, 0, h + 4, 0, 0, 0, 8);
    const gate = at(g, 0, 0, s / 2);
    gate.userData.dyn = true;
    for (let i = 0; i < 12; i++) B(gate, 0.03, h - 0.1, 0.03, M.iron, -s / 2 + (s * (i + 0.5)) / 12, h / 2, 0);
    [0.4, 1.3, 2.2].forEach((y) => B(gate, s, 0.05, 0.02, M.rust, 0, y, 0.02));
    MINE.melt(gate);
    return gate;
  };
  // πύργος πάνω από το πηγάδι, στο χιόνι
  const headframe = (g) => {
    const T = V(0, 10.4, -74.4),
      L = [[-3, -75.4], [3, -75.4], [-3, -73.2], [3, -73.2]];
    L.forEach((q) => log(g, V(q[0], 0, q[1]), V(q[0] * 0.42, 10, q[1] * 0.35 - 74.4 * 0.65), 0.19));
    [2.6, 5.2, 7.8].forEach((y, i) => {
      const k = 1 - (0.58 * y) / 10;
      [-1, 1].forEach((s) => log(g, V(-3 * k, y, -74.4 + s * 1.0 * k), V(3 * k, y, -74.4 + s * 1.0 * k), 0.1));
      if (i < 2) [-1, 1].forEach((s) => (log(g, V(-3 * k, y, -74.4 + s), V(2.0 * k, y + 2.6, -74.4 + s * 0.8), 0.07), log(g, V(3 * k, y, -74.4 + s), V(-2.0 * k, y + 2.6, -74.4 + s * 0.8), 0.07)));
    });
    B(g, 3, 0.14, 2, M.wood, 0, 10.0, -74.4);
    wheel(g, 0.95, 0, 11.1, T.z, PI / 2);
    B(g, 3.4, 0.2, 2.4, M.snow, 0, 12.3, -74.4), B(g, 3.6, 0.1, 2.6, M.wood, 0, 12.15, -74.4);
    [-1.3, 1.3].forEach((x) => log(g, V(x, 10, -74.4), V(x, 12.1, -74.4), 0.08));
    log(g, V(0.5, 9.8, -75.2), V(5.5, 0, -86.5), 0.16), log(g, V(-0.5, 9.8, -75.2), V(-5.2, 0, -84), 0.16);
  };

  // ---- Τι έχει κάθε περιοχή, πέρα από στοές και εμπόδια ----
  const AREA = {
    adit(g, d) {
      const F = MINE.fx;
      rails(g, 0, 69, 0, 38.9);
      wire(g, -1.5, 69, -1.5, 57.4, 2.3);
      // ο φακός σε ένα κασόνι, και τρία πανωφόρια στα καρφιά
      crate(g, 0.62, 0.5, 0.5, 1.25, 0.25, 62.6, 0.2);
      const t = (F.torch = at(g, 1.1, 0.55, 62.6, 2.1));
      cyl(t, 0.035, 0.035, 0.2, M.dark, 0, 0.035, 0, PI / 2, 0, 12);
      cyl(t, 0.055, 0.038, 0.07, M.brass, 0, 0.035, 0.13, PI / 2, 0, 14);
      quiet(cyl(t, 0.045, 0.045, 0.01, M.flame, 0, 0.035, 0.168, PI / 2, 0, 14));
      glow(t, 0, 0.04, 0.26, 0.7, 0xffe0a0, 0.6);
      t.traverse((o) => (o.userData.dyn = true));
      for (let i = 0; i < 4; i++) {
        const q = at(g, 6.55 - 0.1, 1.62, 47.3 + i * 0.5, -PI / 2);
        B(q, 0.03, 0.03, 0.1, M.iron, 0, 0.32, 0.05);
        const c = add(q, new THREE.CylinderGeometry(0.06, 0.24, 0.95, 9, 4, true), M.canvas, 0, -0.16, 0.13);
        c.scale.z = 0.45;
        if (i % 2) add(q, new THREE.SphereGeometry(0.14, 14, 7, 0, 6.3, 0, 1.6), M.red, 0, 0.36, 0.12), B(q, 0.06, 0.05, 0.05, M.brass, 0, 0.42, 0.25);
      }
      [0, 1, 2].forEach((i) => pick(g, -5.72, 0.5, 45 + i * 0.35, 0.12, 1.4, 0.16));
      // ο γάντζος όπου κρεμόταν το κλουβί του πουλιού
      const p = V(3.4, 0, 40.6);
      rod(g, V(p.x, 3.2, p.z), V(p.x, 1.74, p.z), 0.01, M.iron, 5);
      F.hook = [p.x, 1.62, p.z];
      F.fill = [light(g, 0xffb070, 0.85, 8, -4.3, 1.1, 40.4)]; // η σόμπα κρατά ακόμη κάρβουνα
      quiet(B(g, 0.2, 0.05, 0.02, KIT.mats().ember, -4.72, 0.62, 39.28, 0, PI / 4));
    },
    gallery(g, d) {
      const F = MINE.fx,
        Q = MINE.rooms;
      ladder(Q.landing, -16, 19.1, 0, 0, 4.4);
      B(Q.landing, 1.5, 0.05, 1.3, M.black, -16, 3.62, 19.2);
      rails(Q.main, -17, -8, 23.6, -8);
      rails(Q.siding, 4, -8.4, 4, -19);
      rails(Q.east, 21.2, -6.5, 21.2, 13.5);
      wire(Q.west, -17.5, 11.6, -17.5, -5.6, 2.3);
      wire(Q.main, -14, -9.5, 23, -9.5, 2.35);
      KIT.pipes(Q.pump, -11.7, 11.1, -3.2, 11.1, 0, 1, 2.3, 3);
      KIT.pipes(Q.sump, -2.6, 17.5, 13.6, 17.5, 0, -1, 2.2, 5);
      // το νερό της πλημμυρισμένης στοάς: κατεβαίνει μόλις δουλέψει η αντλία
      const w = quiet(add(g, new THREE.PlaneGeometry(17.2, 3.9).rotateX(-PI / 2), M.water, 5.5, 0.9, 15.8));
      w.userData.dyn = true;
      w.renderOrder = 2;
      F.water = w;
      F.lever = [lever(Q.main, 12.6, -9.5, 0), lever(Q.main, 1.4, -9.55, 0)];
      F.cart = cart(Q.siding, 4, -17.5, 0);
      F.cart.userData.dyn = true;
      MINE.melt(F.cart);
      // οι ζωντανοί είχαν ανάψει ένα κερί
      const c = at(g, 24.9, 0, 18.1);
      cyl(c, 0.035, 0.04, 0.12, M.canvas, 0, 0.06, 0, 0, 0, 10);
      F.fill = [light(g, 0xffa850, 1.0, 6, 24.7, 0.9, 18)];
      quiet(add(g, new THREE.SphereGeometry(0.022, 8, 6), KIT.mats().bulb, 24.9, 0.16, 18.1)).scale.y = 1.8;
      glow(g, 24.9, 0.18, 18.1, 0.8, 0xffb060, 0.7);
      [[14.6, 13.4], [14.5, 18.6]].forEach((q) => add(Q.stable, new THREE.SphereGeometry(0.34, 10, 8).scale(1, 0.7, 0.8), M.burlap, q[0] + 0.1, 0.2, q[1]));
      rocks(Q.stable, 24.6, 13.8, 26, 17, 0.5, 31);
      rocks(Q.powder, -28, -5.6, -26.9, -4, 0.8, 33);
    },
    shaft(g, d) {
      const F = MINE.fx,
        Q = MINE.rooms;
      rails(Q.hall, -7, -27.8, -7, -45.6);
      rails(Q.north, 7, -46, 7, -59.6);
      rails(Q.hall, -7, -38, 7.6, -45.8);
      wire(Q.north, 5.5, -46.4, 5.5, -59, 2.3);
      // αλυσίδες και τροχαλίες από τα δοκάρια, σκάλες ακουμπισμένες, λάσπη και μετάλλευμα στις γωνίες
      [[-9.4, -36.4, 2.4], [-1.6, -33.4, 1.9], [4.6, -42.6, 2.2], [10, -37.2, 2.6], [-4.4, -43.2, 1.6]].forEach((q, n) => {
        for (let i = 0; i * 0.1 < q[2]; i++) quiet(add(Q.hall, new THREE.TorusGeometry(0.055, 0.014, 4, 8), M.iron, q[0], 5 - i * 0.1, q[1], 0, i % 2 ? PI / 2 : 0));
        n % 2 ? add(Q.hall, new THREE.TorusGeometry(0.13, 0.028, 6, 14, 4.4), M.iron, q[0], 4.86 - q[2], q[1]) : wheel(Q.hall, 0.17, q[0], 4.8 - q[2], q[1], n);
      });
      [[-11.4, -31, 0.12], [11.3, -41.4, -0.12]].forEach((q) => [-0.25, 0.25].forEach((k) => (rod(Q.hall, V(q[0], 0, q[1] + k), V(q[0] - q[2], 3.6, q[1] + k), 0.035, M.beam, 6), k > 0 && Array.from({ length: 9 }, (_, i) => rod(Q.hall, V(q[0] - (q[2] * i) / 10, 0.3 + i * 0.36, q[1] - 0.25), V(q[0] - (q[2] * i) / 10, 0.3 + i * 0.36, q[1] + 0.25), 0.022, M.beam, 5)))));
      KIT.pipes(Q.hall, -11.5, -45.6, -4.8, -45.6, 0, 1, 2.9, 7);
      KIT.pipes(Q.hall, 11.6, -45.5, 11.6, -40.4, -1, 0, 3.1, 8);
      KIT.pipes(Q.hall, 11.6, -37.6, 11.6, -28.5, -1, 0, 3.1, 9);
      F.work = [work(g, -7, -34, 4.3), work(g, 0, -40.6, 4.3), work(g, 7.6, -35, 4.3), work(g, 17, -38.6, 3.5)];
      // πάνω από το κλουβί: δείκτης με βέλος που ανεβαίνει, σαν ρολόι με έναν δείκτη, και λάμπα
      const q = at(g, -3, 3.45, -45.7);
      cyl(q, 0.52, 0.52, 0.1, M.brass, 0, 0, 0, PI / 2, 0, 32);
      quiet(cyl(q, 0.46, 0.46, 0.02, M.canvas, 0, 0, 0.05, PI / 2, 0, 32));
      for (let i = 0; i < 9; i++) quiet(B(q, 0.02, i % 4 ? 0.06 : 0.11, 0.01, M.dark, -Math.cos((i * PI) / 8) * 0.38, Math.sin((i * PI) / 8) * 0.38 - 0.08, 0.065, 0, 0, PI / 2 - (i * PI) / 8));
      F.hand = at(q, 0, -0.08, 0.08);
      F.hand.userData.dyn = true;
      quiet(B(F.hand, 0.03, 0.4, 0.012, M.red, 0, 0.18, 0));
      F.bulb = quiet(add(q, new THREE.SphereGeometry(0.07, 12, 8), M.signal, 0.82, 0, 0.06));
      F.bulb.userData.dyn = true;
      F.bulbG = glow(q, 0.82, 0, 0.14, 1.1, 0xff5030, 0.7);
      F.bulbG.userData.dyn = true;
      // κουδούνι με σκοινί
      const b = at(g, -0.3, 2.05, -45.6);
      const p = [[0, 0.2], [0.06, 0.19], [0.1, 0.12], [0.13, 0.02], [0.18, -0.06], [0.16, -0.06]].map((e) => new THREE.Vector2(...e));
      add(b, new THREE.LatheGeometry(p, 20), M.brass, 0, 0, 0.16);
      B(b, 0.05, 0.05, 0.3, M.iron, 0, 0.24, 0.05);
      F.cord = at(b, 0.1, -0.05, 0.16);
      F.cord.userData.dyn = true;
      rod(F.cord, V(0, 0, 0), V(0, -0.72, 0), 0.012, M.rope, 5);
      // το κλουβί που έρχεται, και η θύρα του φρεατίου
      F.car = at(g, -3, -6, -47.7);
      F.car.userData.dyn = true;
      F.carGate = MINE.liftCar(F.car);
      MINE.melt(F.car, F.carGate);
      F.car.visible = false;
      F.gate = at(g, -3, 0, -45.86);
      F.gate.userData.dyn = true;
      for (let i = 0; i < 11; i++) B(F.gate, 0.035, 2.25, 0.035, M.iron, -1.15 + i * 0.23, 1.15, 0);
      [0.25, 1.15, 2.1].forEach((y) => B(F.gate, 2.4, 0.06, 0.03, M.rust, 0, y, 0.03));
      MINE.melt(F.gate);
      quiet(B(g, 3.3, 0.02, 3.3, M.black, -3, 0.012, -47.7));
      F.pit = g.children[g.children.length - 1];
      F.pit.userData.dyn = true;
      rocks(Q.stope, 14.6, -60, 18, -58.4, 1, 44, M.gold);
    },
    top(g, d) {
      const b = { x0: -14, z0: -102, x1: 14, z1: -72 };
      KIT.ground(g, b, M.snow);
      quiet(B(g, 46, 0.1, 46, M.snow, 0, -0.055, -87, 0, 0, 0, 7.7)).receiveShadow = true;
      KIT.forest(g, b, 52, 64, (x, z) => Math.abs(x - 3) > 6 || z > -70);
      headframe(g);
      const c = at(g, 0, 0, -75.2, PI);
      const up = MINE.liftCar(c);
      up.scale.x = 0.14;
      MINE.melt(c, up);
      const R = MINE.rnd(8);
      for (let i = 0; i < 16; i++) {
        drift(g, (R() - 0.5) * 30, -72 - R() * 31, 0.8 + R() * 2, 0.12 + R() * 0.3, R() * 3);
        }
      // το βουνό πίσω του
      sheet(g, 26, 9, (u, v) => {
        const a = (u - 0.5) * 2.5,
          r = 21 + v * 24;
        return [Math.sin(a) * r * 1.5, v * 21 * (0.7 + 0.5 * noise(u * 7, 3, v * 2)) - 0.6, -82 + Math.cos(a) * r, u * 22, v * 9];
      }, M.snow, 2.2);
      // ο ήλιος που δεν έχει βγει ακόμη: θαμπή λάμψη πίσω από τα δέντρα
      [[-12, 13, -156, 120, 0xff7a44, 0.75], [-12, 7, -154, 46, 0xffb070, 0.8], [-7, 7.5, -152, 11, 0xfff0d0, 1]].forEach((q) => (glow(g, ...q).renderOrder = -5));
      MINE.fx.cageL = light(g, 0xffc890, 0, 4, 0, 0.9, -92); // ζεσταίνει μόνο το κλουβί, στο τέλος
      MINE.fx.sunL = light(g, 0xffb890, 0.9, 30, 4, 7, -96);
    },
  };

  // ---- Το χτίσιμο ----
  MINE.build = (d, g, L) => {
    M = MINE.M();
    L.area = {};
    MINE.rooms = {};
    ["adit", "gallery", "shaft", "top", "ride"].forEach((k) => {
      const q = (L.area[k] = new THREE.Group());
      q.name = "area-" + k;
      q.userData.zone = true;
      g.add(q);
      const R = d.rooms.filter((r) => r.area === k && !r.outside),
        D = d.doors.filter((o) => R.some((r) => r.id === o.a));
      if (R.length) {
        // κάθε χώρος έχει δική του ομάδα: όσοι δεν φαίνονται από εκεί που στέκεσαι δεν ζωγραφίζονται (js/31g3-alaska.js)
        R.forEach((r) => {
          const o = (MINE.rooms[r.id] = new THREE.Group());
          o.userData.zone = true;
          q.add(o);
        });
        MINE.shell(q, R, D, (r) => MINE.rooms[r.id]);
        D.forEach((o) => o.b !== "barred" && arch(MINE.rooms[o.a], o));
        R.forEach((r) => rubble(MINE.rooms[r.id], d, r));
        R.forEach((r) => (Math.min(r.x1 - r.x0, r.z1 - r.z0) < 4.4 ? r.id !== "barred" && r.id !== "cage" && timbers(MINE.rooms[r.id], d, r) : chamber(MINE.rooms[r.id], d, r)));
      }
      if (AREA[k]) AREA[k](q, d);
    });
    const areaAt = (x, z) => L.area[(d.rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) || {}).area];
    d.solids.forEach((s, i) => {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        r = d.rooms.find((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1);
      if (PROP[s.kind]) PROP[s.kind](MINE.rooms[r.id] || L.area[r.area], s, i);
    });
    for (const k in MINE.rooms) MINE.melt(MINE.rooms[k], "dyn"); // κάθε χώρος: ένα σχήμα ανά υλικό
    MINE.carb = d.carbide.map((q) => carbide(areaAt(q[0], q[1]), ...q));
    MINE.racks = d.racks.map((q, i) => station(areaAt(q[0], q[1]), ...q, !i));
    MINE.cells = d.cells.map((q) => battery(areaAt(q[0], q[1]), q[0], q[1]));
    L.area.ride && MINE.rides && MINE.rides.build(L.area.ride);
    // σιδερένια πόρτα της πλημμυρισμένης στοάς: γυρίζει μόλις φύγει το νερό
    d.doors.forEach((o) => {
      if (!o.locked) return;
      const leaf = new THREE.Group(),
        h = at(leaf, -o.w / 2 + 0.1, 0, 0);
      B(h, o.w - 0.2, 2.2, 0.08, M.rust, (o.w - 0.2) / 2, 1.14, 0);
      [0.3, 1.1, 1.95].forEach((y) => B(h, o.w - 0.24, 0.1, 0.13, M.iron, (o.w - 0.2) / 2, y, 0));
      [-1, 1].forEach((k) => wheel(h, 0.26, (o.w - 0.2) / 2, 1.35, k * 0.1, 0, M.red));
      MINE.melt(h);
      leaf.position.set(o.x, 0, o.z);
      if (o.v) leaf.rotation.y = -PI / 2;
      leaf.traverse((q) => (q.userData.dyn = true));
      areaAt(o.x + 0.5, o.z).add(leaf);
      const move = (a) => (h.rotation.y = -1.7 * a * a * (3 - 2 * a));
      L.doorM.push({ o, leaf, lock: new THREE.Group(), a: 0, move, stay: true });
      move(0);
    });
  };
  void geoOf;
  void near;
})();
