// Εργαλειοθήκη για τους «χώρους δουλειάς»: εργαστήριο παιχνιδιών, φυλακή, εργοστάσιο.
//
// Εδώ είναι το πώς φαίνεται κάθε πράγμα (παιχνίδια, μηχανές, κρεβάτια, χρηματοκιβώτιο). Το πού μπαίνει και τι
// κάνει το γράφουν τα αρχεία του κάθε χώρου: js/12 (εργαστήριο), js/17 και js/19 (φυλακή), js/18 (εργοστάσιο).
//   WORKS.bake(ομάδα, υλικό)  πολλά κομμάτια ➜ ένα σχήμα με τα χρώματα στις κορυφές (μία εντολή σχεδίασης)
//   WORKS.sign(εικονίδια…)    πινακίδα χωρίς γράμματα
const WORKS = (() => {
  const W = {},
    P = PROPS,
    { put, bx, cy, gear, lathe, std, WO, BLACK, STEEL, canvas } = P,
    MT = KIT.mats(),
    R = KIT.rnd(31),
    ball = (r, a, b) => new THREE.SphereGeometry(r, a || 14, b || 10),
    tube = (L, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L.map((q) => new THREE.Vector3(...q))), n || 20, r, 6),
    dyn = (g) => ((g.userData.dyn = true), g),
    spr = (c, sz, op, fog) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op || 1, fog: !!fog }));
      s.scale.set(sz, sz, 1);
      return s;
    };
  W.spr = spr;

  // ---- Πολλά κομμάτια σε ένα ----
  const VC = {};
  W.vmat = (r, m) => VC[r + "_" + m] || (VC[r + "_" + m] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: m }));
  W.bakeGeo = (g) => {
    const pos = [],
      nor = [],
      col = [],
      ix = [],
      v = new THREE.Vector3(),
      M = new THREE.Matrix4(),
      N = new THREE.Matrix3();
    g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    g.traverse((o) => {
      if (!o.isMesh) return;
      const q = o.geometry,
        a = q.attributes,
        n0 = pos.length / 3,
        c = o.material.color;
      M.multiplyMatrices(inv, o.matrixWorld);
      N.getNormalMatrix(M);
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(M);
        pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.normal, i).applyMatrix3(N).normalize();
        nor.push(v.x, v.y, v.z);
        col.push(c.r, c.g, c.b);
      }
      if (q.index) for (const i of q.index.array) ix.push(i + n0);
      else for (let i = 0; i < a.position.count; i++) ix.push(i + n0);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    G.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    G.setIndex(ix);
    return G;
  };
  W.bake = (g, m) => {
    const o = new THREE.Mesh(W.bakeGeo(g), m || W.vmat(0.6, 0));
    o.castShadow = o.receiveShadow = true;
    return o;
  };

  // ---- Πινακίδες με εικόνες ----
  W.signTex = (icons, o) => {
    o = Object.assign({ w: 256, h: 64, bg: "#2a1a10", line: "#d9b25a", ink: "#ffd890", s: 0.74 }, o);
    const c = document.createElement("canvas");
    c.width = o.w * 2;
    c.height = o.h * 2;
    const x = c.getContext("2d");
    x.scale(2, 2);
    x.fillStyle = o.bg;
    x.fillRect(0, 0, o.w, o.h);
    x.strokeStyle = o.line;
    x.lineWidth = o.h * 0.05;
    x.strokeRect(o.h * 0.07, o.h * 0.07, o.w - o.h * 0.14, o.h * 0.86);
    if (o.glow) {
      x.shadowColor = o.line;
      x.shadowBlur = 14;
    }
    icons.forEach((e, i) => ICONS.draw(x, e, o.w / 2 + (i - (icons.length - 1) / 2) * o.h * 1.05, o.h / 2, o.h * o.s, o.ink));
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  };

  // ==== Παιχνίδια ====
  // Κάθε είδος ένα σχήμα, σε πολλά αντίγραφα. Παλιά και σκονισμένα: τα χρώματα είναι ξεθωριασμένα.
  const C = { red: std(0x7e221d, 0.6), green: std(0x2e4c36, 0.6), blue: std(0x2b4263, 0.6), gold: std(0xa27a26, 0.6), cream: std(0xb9ab8b, 0.7), wood: std(0x7d5c3a, 0.7), black: std(0x17161a, 0.6), fur: std(0x76502c, 1), pad: std(0xb09470, 1) };
  W.C = C;
  // λίγα τρίγωνα: είναι εκατοντάδες και μικρά στην οθόνη, οπότε οι γωνίες τους δεν φαίνονται
  const tb = (r) => new THREE.SphereGeometry(r, r > 0.045 ? 10 : r > 0.02 ? 7 : 5, r > 0.045 ? 7 : r > 0.02 ? 5 : 3),
    tc = (g, a, b, h, m, x, y, z, rx, ry, rz) => put(g, new THREE.CylinderGeometry(a, b, h, Math.max(a, b) > 0.05 ? 14 : Math.max(a, b) > 0.02 ? 9 : 5), m, x, y, z, rx, ry, rz),
    tt = (q, r, arc) => new THREE.TorusGeometry(q, r, 4, q > 0.08 ? 16 : 10, arc || Math.PI * 2);
  const TOY = [
    // τρενάκι
    (g) => {
      bx(g, 0.26, 0.035, 0.11, C.black, 0, 0.055, 0);
      tc(g, 0.046, 0.046, 0.14, C.red, 0.035, 0.12, 0, 0, 0, Math.PI / 2);
      tc(g, 0.05, 0.05, 0.02, C.gold, 0.11, 0.12, 0, 0, 0, Math.PI / 2);
      bx(g, 0.09, 0.12, 0.11, C.green, -0.08, 0.135, 0);
      bx(g, 0.115, 0.018, 0.135, C.black, -0.08, 0.205, 0);
      put(g, lathe([[0.013, 0], [0.013, 0.05], [0.026, 0.075], [0.02, 0.08]], 12), C.black, 0.075, 0.155, 0);
      put(g, tb(0.018), C.gold, 0.02, 0.168, 0);
      [-1, 1].forEach((s) => [-0.08, 0.0, 0.075].forEach((x, i) => (tc(g, i ? 0.03 : 0.042, i ? 0.03 : 0.042, 0.016, C.red, x, i ? 0.03 : 0.042, s * 0.058, Math.PI / 2, 0, 0), tc(g, 0.011, 0.011, 0.02, C.gold, x, i ? 0.03 : 0.042, s * 0.06, Math.PI / 2, 0, 0))));
    },
    // ταμπούρλο με μπαγκέτες
    (g) => {
      tc(g, 0.105, 0.105, 0.12, C.blue, 0, 0.07, 0);
      [0.012, 0.13].forEach((y) => (put(g, tt(0.106, 0.011), C.gold, 0, y, 0, Math.PI / 2, 0, 0)));
      tc(g, 0.1, 0.1, 0.004, C.cream, 0, 0.133, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283;
        tc(g, 0.003, 0.003, 0.122, C.cream, Math.cos(a) * 0.108, 0.07, Math.sin(a) * 0.108, 0, -a, i % 2 ? 0.42 : -0.42);
      }
      [0.5, -0.4].forEach((a) => (tc(g, 0.005, 0.005, 0.17, C.wood, 0.01, 0.144, a * 0.05, Math.PI / 2, 0, a), put(g, tb(0.011), C.wood, 0.01 - Math.sin(a) * 0.085, 0.146, a * 0.05 + Math.cos(a) * 0.085)));
    },
    // αρκουδάκι
    (g) => {
      const b = (r, m, x, y, z, k) => (put(g, tb(r), m, x, y, z).scale.y = k || 1);
      b(0.082, C.fur, 0, 0.085, 0, 1.1);
      b(0.054, C.pad, 0, 0.082, 0.042);
      b(0.066, C.fur, 0, 0.215, 0.006);
      b(0.03, C.pad, 0, 0.2, 0.056);
      b(0.01, C.black, 0, 0.21, 0.084);
      [-1, 1].forEach((s) => (b(0.026, C.fur, s * 0.05, 0.268, 0), b(0.033, C.fur, s * 0.088, 0.112, 0.028, 1.35), b(0.039, C.fur, s * 0.054, 0.032, 0.072), b(0.022, C.pad, s * 0.056, 0.034, 0.096), b(0.008, C.black, s * 0.025, 0.232, 0.062)));
      [-1, 1].forEach((s) => put(g, new THREE.ConeGeometry(0.022, 0.044, 8), C.red, s * 0.026, 0.158, 0.056, 0, 0, s * 1.57));
    },
    // κύβοι στοιβαγμένοι
    (g) => {
      const cube = (x, y, z, s, r, a, b) => {
        const k = new THREE.Group();
        k.position.set(x, y + s / 2, z);
        k.rotation.y = r;
        g.add(k);
        bx(k, s, s, s, a);
        [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]].forEach((d, i) => {
          const f = bx(k, d[0] ? 0.005 : s * 0.72, d[1] ? 0.005 : s * 0.72, d[2] ? 0.005 : s * 0.72, C.cream, (d[0] * s) / 2, (d[1] * s) / 2, (d[2] * s) / 2);
          f.rotation.set(0, 0, 0);
          put(k, i % 2 ? tt(s * 0.17, s * 0.045) : tb(s * 0.16), b, (d[0] * s) / 2, (d[1] * s) / 2, (d[2] * s) / 2, d[1] ? Math.PI / 2 : 0, d[0] ? Math.PI / 2 : 0, 0).scale.set(d[0] && !(i % 2) ? 0.3 : 1, d[1] ? 0.3 : 1, d[2] && !(i % 2) ? 0.3 : 1);
        });
      };
      cube(-0.062, 0, 0, 0.115, 0.2, C.red, C.red);
      cube(0.066, 0, 0.02, 0.115, -0.15, C.blue, C.blue);
      cube(0.004, 0.115, 0.01, 0.115, 0.6, C.green, C.green);
    },
    // κλόουν στο κουτί, πεταγμένος έξω
    (g) => {
      bx(g, 0.17, 0.15, 0.17, C.red, 0, 0.075, 0);
      [-1, 1].forEach((s) => (bx(g, 0.178, 0.014, 0.178, C.gold, 0, 0.075 + s * 0.068, 0)));
      bx(g, 0.17, 0.012, 0.17, C.red, 0, 0.235, -0.088, -1.25, 0, 0);
      for (let i = 0; i < 5; i++) put(g, tt(0.04, 0.006), C.black, 0.004 * i, 0.165 + i * 0.024, 0, Math.PI / 2 + 0.12, 0, 0);
      put(g, tb(0.052), C.cream, 0.026, 0.322, 0);
      put(g, tb(0.013), C.red, 0.026, 0.32, 0.052);
      [-1, 1].forEach((s) => (put(g, tb(0.008), C.black, 0.026 + s * 0.02, 0.338, 0.045), put(g, tb(0.026), C.red, 0.026 + s * 0.052, 0.325, -0.008)));
      put(g, tt(0.024, 0.005, 2.4), C.red, 0.026, 0.312, 0.043, 0, 0, Math.PI + 0.37);
      put(g, new THREE.ConeGeometry(0.036, 0.095, 12), C.blue, 0.03, 0.405, 0, 0, 0, -0.12);
      put(g, tb(0.012), C.gold, 0.036, 0.454, 0);
    },
    // κουνιστό αλογάκι
    (g) => {
      put(g, tb(0.07), C.wood, 0, 0.17, 0).scale.set(1.6, 0.86, 0.8);
      put(g, tb(0.05), C.wood, 0.115, 0.235, 0, 0, 0, 0.7).scale.set(1.1, 1.6, 0.8);
      put(g, tb(0.038), C.wood, 0.165, 0.302, 0, 0, 0, -0.5).scale.set(1.75, 0.95, 0.85);
      [-1, 1].forEach((s) => {
        put(g, new THREE.ConeGeometry(0.01, 0.032, 6), C.wood, 0.135, 0.348, s * 0.018);
        put(g, tb(0.006), C.black, 0.176, 0.314, s * 0.031);
        [[0.075, -0.28], [-0.075, 0.28]].forEach((q) => tc(g, 0.013, 0.016, 0.15, C.wood, q[0] * 1.15, 0.085, s * 0.036, s * -0.1, 0, q[1]));
        put(g, tt(0.36, 0.0095, 0.86), C.red, 0, 0.372, s * 0.046, 0, 0, -Math.PI / 2 - 0.43);
      });
      [0, 1, 2, 3, 4].forEach((i) => put(g, tb(0.018), C.black, 0.1 + i * 0.014 - (i > 3 ? 0.01 : 0), 0.26 + i * 0.022, 0));
      tc(g, 0.008, 0.02, 0.1, C.black, -0.12, 0.17, 0, 0, 0, 0.5);
      put(g, tb(0.05), C.red, 0, 0.225, 0).scale.set(1, 0.32, 1.1);
    },
    // σβούρα
    (g) => {
      const t = new THREE.Group();
      t.rotation.z = 0.42;
      t.position.set(0, 0.012, 0);
      g.add(t);
      put(t, lathe([[0, 0], [0.012, 0.015], [0.05, 0.05]], 12), C.black);
      put(t, lathe([[0.05, 0.05], [0.092, 0.082]], 12), C.gold);
      put(t, lathe([[0.092, 0.082], [0.1, 0.1], [0.085, 0.12]], 12), C.red);
      put(t, lathe([[0.085, 0.12], [0.034, 0.142], [0.01, 0.15], [0.008, 0.2], [0.014, 0.212], [0, 0.216]], 12), C.blue);
    },
    // μπάλα με λωρίδες
    (g) => [C.red, C.cream, C.blue, C.cream, C.gold, C.cream].forEach((m, i) => put(g, new THREE.SphereGeometry(0.1, 3, 10, (i * Math.PI) / 3, Math.PI / 3), m, 0, 0.1, 0, 0.5, 0, 0.3)),
  ];
  // L: [[x, y, z, στροφή, μέγεθος, είδος;], …]
  W.toys = (L) => {
    const d = new THREE.Object3D(),
      c = new THREE.Color(),
      b = new THREE.Box3(),
      p = new THREE.Vector3(),
      by = TOY.map(() => []);
    L.forEach((q) => by[q[5] == null ? Math.floor(R() * 7.99) : q[5]].push(q));
    TOY.forEach((f, k) => {
      if (!by[k].length) return;
      const g = new THREE.Group();
      f(g);
      const m = new THREE.InstancedMesh(W.bakeGeo(g), W.vmat(0.62, 0), by[k].length);
      b.makeEmpty();
      by[k].forEach((q, i) => {
        d.position.set(q[0], q[1], q[2]);
        b.expandByPoint(p.copy(d.position));
        d.rotation.set(0, q[3], 0);
        d.scale.setScalar(q[4]);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
        m.setColorAt(i, c.setScalar(0.62 + R() * 0.45));
      });
      m.castShadow = m.receiveShadow = true;
      m.geometry.boundingSphere = b.expandByScalar(1).getBoundingSphere(new THREE.Sphere()); // τα όρια όλων των αντιγράφων
      scene.add(m);
    });
  };

  // ==== Έπιπλα και εργαλεία ====
  W.stool = (g, x, z, h) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    g.add(t);
    put(t, lathe([[0, 0], [0.17, 0], [0.185, 0.02], [0.18, 0.045], [0, 0.04]], 20), woodM, 0, h - 0.045, 0);
    [0, 2.094, 4.189].forEach((a) => cy(t, 0.017, 0.022, h, woodD, Math.cos(a) * 0.13, h / 2 - 0.02, Math.sin(a) * 0.13, Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14));
    put(t, new THREE.TorusGeometry(0.128, 0.011, 6, 20), woodD, 0, h * 0.42, 0, Math.PI / 2, 0, 0);
  };
  // σφυρί, πριόνι, πλάνη, μέγγενη, πινέλα
  const TOOL = [
    (g) => (cy(g, 0.013, 0.016, 0.3, C.wood, 0, 0.018, 0, 0, 0, Math.PI / 2), bx(g, 0.035, 0.036, 0.12, STEEL, 0.15, 0.022, 0), bx(g, 0.02, 0.026, 0.05, STEEL, 0.15, 0.022, -0.08)),
    (g) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.05);
      s.lineTo(0.34, 0.03);
      s.lineTo(0.34, 0);
      for (let i = 0; i < 17; i++) (s.lineTo(0.34 - i * 0.02 - 0.01, -0.008), s.lineTo(0.34 - (i + 1) * 0.02, 0));
      s.closePath();
      put(g, new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }), STEEL, -0.12, 0.004, -0.02, -Math.PI / 2, 0, 0);
      put(g, new THREE.TorusGeometry(0.036, 0.013, 8, 16), C.wood, -0.15, 0.014, -0.04, Math.PI / 2, 0, 0).scale.set(1, 1.35, 1);
    },
    (g) => (bx(g, 0.24, 0.055, 0.065, C.wood, 0, 0.028, 0), bx(g, 0.05, 0.07, 0.006, STEEL, 0.01, 0.075, 0, 0, 0, 0.6), put(g, ball(0.022, 10, 8), C.wood, 0.085, 0.07, 0), bx(g, 0.02, 0.07, 0.03, C.wood, -0.08, 0.085, 0, 0, 0, -0.25)),
    (g) => (bx(g, 0.12, 0.03, 0.1, MT.iron, 0, 0.015, 0), bx(g, 0.05, 0.1, 0.13, MT.iron, -0.045, 0.08, 0), bx(g, 0.045, 0.08, 0.13, MT.iron, 0.055, 0.09, 0), cy(g, 0.011, 0.011, 0.24, STEEL, 0.09, 0.075, 0, 0, 0, Math.PI / 2), cy(g, 0.006, 0.006, 0.14, STEEL, 0.2, 0.075, 0, Math.PI / 2, 0, 0)),
    (g) => {
      put(g, lathe([[0, 0], [0.042, 0], [0.046, 0.1], [0.042, 0.1], [0.038, 0.01], [0, 0.01]], 16), C.cream);
      [[0.2, 0.1, C.red], [-0.25, 0.3, C.blue], [0.05, -0.3, C.gold], [-0.1, -0.1, C.green]].forEach((q) => {
        const t = new THREE.Group();
        t.rotation.set(q[0], 0, q[1]);
        t.position.y = 0.02;
        g.add(t);
        cy(t, 0.005, 0.006, 0.17, C.wood, 0, 0.09, 0);
        cy(t, 0.009, 0.006, 0.03, q[2], 0, 0.19, 0);
      });
    },
  ];
  W.tool = (g, k, x, y, z, r) => {
    const t = new THREE.Group();
    TOOL[k % TOOL.length](t);
    const m = W.bake(t, W.vmat(0.5, 0.2));
    m.position.set(x, y, z);
    m.rotation.y = r || 0;
    g.add(m);
  };
  // κρεμαστή λάμπα με εμαγιέ καπέλο. Το φως της το βάζει το W.light
  W.lamp = (g, x, y, z, top) => {
    cy(g, 0.008, 0.008, top - y, BLACK, x, (top + y) / 2, z).castShadow = false;
    put(g, lathe([[0.26, 0], [0.24, 0.05], [0.12, 0.13], [0.045, 0.17], [0.045, 0.22], [0, 0.22]], 22), MT.green, x, y, z).castShadow = false;
    MT.green.side = THREE.DoubleSide;
    put(g, ball(0.06, 12, 9), MT.bulb, x, y + 0.02, z).castShadow = false;
  };
  // Το φως μιας λάμπας: κρέμεται από τη λάμψη της, ώστε να σβήνει μαζί με τη ζώνη της. fl: πόσο συχνά
  // τρεμοπαίζει (0 ποτέ). Την ένταση τη γράφει κάθε καρέ το W.shine.
  W.lamps = { pr: [], fac: [] };
  W.light = (where, sp, col, k, dist, fl) => {
    const l = new THREE.PointLight(col, 0, dist, 1.6);
    l.position.y = where === "fac" ? -0.32 : -0.2; // λίγο κάτω από το καπέλο, για να μην ασπρίζει το ταβάνι
    Object.assign(l.userData, { k, fl: fl || 0, o: sp.material.opacity });
    sp.add(l);
    W.lamps[where].push(l);
  };
  W.shine = (where, gain) => {
    const t = performance.now() / 1000;
    W.lamps[where].forEach((l, i) => {
      const q = l.userData,
        a = t + i * 7.3;
      let f = 1 + 0.025 * Math.sin(a * 9);
      if (q.fl && Math.sin(a * 0.9) + Math.sin(a * 2.3 + 1) > 2 - q.fl) f = Math.sin(a * 53) > 0 ? 0.22 : 0.9;
      l.intensity = q.k * f * gain;
      l.parent.material.opacity = q.o * Math.min(1, f * (0.25 + 0.75 * gain));
    });
  };

  // ==== Ιμάντας ====
  // Σιδερένιος σκελετός με πόδια, κύλινδροι στις άκρες, λαστιχένιος ιμάντας με νευρώσεις. Κατά μήκος του x.
  const rubber = canvas(64, 64, (x) => {
    x.fillStyle = "#1b1a1a";
    x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 240; i++) {
      x.fillStyle = "rgba(" + (R() < 0.5 ? "0,0,0," : "120,110,100,") + R() * 0.16 + ")";
      x.fillRect(R() * 64, R() * 64, 1 + R() * 6, 1);
    }
    x.fillStyle = "#343131";
    x.fillRect(0, 0, 9, 64);
    x.fillStyle = "#0a0a0a";
    x.fillRect(9, 0, 4, 64);
  }, { roughness: 0.75 });
  rubber.map.wrapS = rubber.map.wrapT = THREE.RepeatWrapping;
  W.rubber = rubber;
  const uvBox = (o, t) => boxUV(o, t);
  W.belt = (g, len, w, h, x, z, own) => {
    const b = new THREE.Group(),
      rub = own ? rubber.clone() : rubber;
    if (own) {
      rub.map = rubber.map.clone();
      rub.map.needsUpdate = true;
    }
    b.position.set(x, 0, z);
    g.add(b);
    uvBox(bx(b, len - 0.1, 0.035, w - 0.24, rub, 0, h - 0.02, 0), 0.3);
    uvBox(bx(b, len - 0.1, 0.03, w - 0.24, rubber, 0, h - 0.26, 0), 0.3);
    [-1, 1].forEach((s) => {
      bx(b, len, 0.2, 0.07, MT.green, 0, h - 0.13, s * (w / 2 - 0.08));
      bx(b, len, 0.03, 0.1, STEEL, 0, h + 0.03, s * (w / 2 - 0.08));
      cy(b, 0.13, 0.13, w - 0.24, STEEL, s * (len / 2 - 0.12), h - 0.135, 0, Math.PI / 2, 0, 0);
      cy(b, 0.03, 0.03, w - 0.02, BLACK, s * (len / 2 - 0.12), h - 0.135, 0, Math.PI / 2, 0, 0);
    });
    for (let i = 0, n = Math.max(2, Math.round(len / 2.6)); i <= n; i++) {
      const X = -len / 2 + 0.35 + ((len - 0.7) * i) / n;
      [-1, 1].forEach((s) => (bx(b, 0.08, h - 0.2, 0.08, MT.iron, X, (h - 0.2) / 2, s * (w / 2 - 0.12)), bx(b, 0.16, 0.02, 0.16, MT.iron, X, 0.01, s * (w / 2 - 0.12))));
      bx(b, 0.05, 0.05, w - 0.3, MT.iron, X, 0.22, 0);
      for (let k = 1; k < 3 && i < n; k++) cy(b, 0.035, 0.035, w - 0.22, STEEL, X + ((len - 0.7) / n) * (k / 3), h - 0.07, 0, Math.PI / 2, 0, 0).castShadow = false;
    }
    return rub.map; // όσο μεγαλώνει το offset.x κατά 1, το λάστιχο κυλά 0,3 m
  };
  // ρολό περιτυλίγματος και μισοτυλιγμένα κουτιά
  const PAPER = [["#5e1a1a", "#a88a44"], ["#22402e", "#a8a088"], ["#24344e", "#a8987a"]].map((c, k) => {
    const m = canvas(64, 64, (x) => {
      x.fillStyle = c[0];
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = c[1];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const X = i * 16 + (j % 2) * 8 + 4,
            Y = j * 16 + 8;
          x.beginPath();
          if (k === 0) x.arc(X, Y, 3, 0, 6.3);
          else for (let a = 0; a < 10; a++) x.lineTo(X + Math.cos(a * 0.628) * (a % 2 ? 2 : 5), Y + Math.sin(a * 0.628) * (a % 2 ? 2 : 5));
          x.fill();
        }
    }, { roughness: 0.55 });
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
    return m;
  });
  W.roll = (g, k, x, y, z, l, ry) => {
    const r = cy(g, 0.1, 0.1, l, PAPER[k % 3], x, y, z, Math.PI / 2, 0, ry || 0),
      uv = r.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * l * 5);
    cy(g, 0.03, 0.03, l + 0.12, C.wood, x, y, z, Math.PI / 2, 0, ry || 0);
  };
  W.gift = (g, k, x, y, z, w, h, d, ry) => {
    const b = new THREE.Group(),
      rib = k % 2 ? C.red : C.gold;
    b.position.set(x, y, z);
    b.rotation.y = ry || 0;
    g.add(b);
    uvBox(bx(b, w, h, d, PAPER[k % 3], 0, h / 2, 0), 0.22);
    bx(b, w + 0.008, h + 0.008, 0.035, rib, 0, h / 2, 0);
    bx(b, 0.035, h + 0.008, d + 0.008, rib, 0, h / 2, 0);
    [-1, 1].forEach((s) => put(b, new THREE.TorusGeometry(0.032, 0.01, 6, 14), rib, s * 0.036, h + 0.026, 0, 0.5, 0, s * 0.5).scale.set(1.2, 0.8, 1));
  };

  // ==== Φούρνος ====
  W.furnace = (g) => {
    // κοιτάζει προς το +z του g, πλάτος 2,4, ύψος 2,2, βάθος 2
    const br = new THREE.MeshStandardMaterial({ color: 0x3a2018, roughness: 0.95 });
    useTex(br, "brick", 1, 1, 0.8);
    const B = (w, h, d, x, y, z) => boxUV(bx(g, w, h, d, br, x, y, z), 2.2);
    B(0.65, 2.2, 2, -0.875, 1.1, 0);
    B(0.65, 2.2, 2, 0.875, 1.1, 0);
    B(1.1, 0.85, 2, 0, 1.775, 0);
    B(1.1, 0.32, 2, 0, 0.16, 0);
    B(1.1, 1.1, 0.7, 0, 0.87, -0.65);
    B(2.6, 0.14, 2.15, 0, 2.27, 0);
    B(1, 2.9, 1, 0, 3.75, -0.2);
    // τόξο πάνω από το στόμιο
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * ((i + 0.5) / 9);
      bx(g, 0.2, 0.26, 0.14, br, -Math.cos(a) * 0.66, 0.92 + Math.sin(a) * 0.62, 1.02, 0, 0, Math.PI / 2 - a + 0);
    }
    // μαυρισμένο εσωτερικό, κάρβουνα, φλόγες
    bx(g, 1.08, 0.02, 1.3, CANDLE.black, 0, 0.335, 0.32).castShadow = false;
    const em = put(g, new THREE.PlaneGeometry(0.95, 1.0), MT.ember, 0, 0.36, 0.25, -Math.PI / 2, 0, 0);
    em.castShadow = em.receiveShadow = false;
    [[-0.22, 0.2, 0.3], [0.2, 0.32, -0.25], [0, 0.12, 0.1]].forEach((q, i) => put(g, lathe([[0, 0], [0.075, 0], [0.082, 0.35], [0.07, 0.8], [0, 0.8]], 10), i === 1 ? woodD : CANDLE.black, q[0] - 0.4, 0.42 + i * 0.05, q[1], 0, q[2], -Math.PI / 2 + 0.06 * i));
    [[0, 0.02, 1.05, 1.0], [-0.12, 0.22, 0.8, 0.8], [0.18, 0.36, 0.7, 0.66]].forEach((q) => {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.95).translate(0, 0.47, 0), fireM());
      if (HDR_OK) f.material.color.setRGB(2, 1.5, 1.2);
      f.position.set(q[0], 0.36, q[1]);
      f.scale.set(q[2], q[3], 1);
      f.userData.dyn = true;
      g.add(f);
      FLK.push(f);
      f.userData.flat = q[3];
    });
    // σιδερένιο πλαίσιο και μισάνοιχτο πορτάκι
    [-1, 1].forEach((s) => bx(g, 0.06, 0.66, 0.07, MT.iron, s * 0.57, 0.62, 1.02));
    put(g, new THREE.TorusGeometry(0.57, 0.032, 8, 24, Math.PI), MT.iron, 0, 0.93, 1.02);
    bx(g, 1.3, 0.05, 0.34, MT.iron, 0, 0.32, 1.1);
    const d = new THREE.Group();
    d.position.set(-0.57, 0, 1.06);
    d.rotation.y = -2.1;
    g.add(d);
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.33);
    sh.lineTo(0, 0.93);
    sh.absarc(0.55, 0.93, 0.55, Math.PI, 0, true);
    sh.lineTo(1.1, 0.33);
    sh.closePath();
    put(d, new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 18 }), CANDLE.black); // μαντέμι μαυρισμένο από τη φωτιά
    [0.5, 1.05].forEach((y) => (bx(d, 1.0, 0.07, 0.02, MT.rust, 0.5, y, 0.05), bx(d, 1.0, 0.07, 0.02, MT.rust, 0.5, y, -0.018), [0.12, 0.36, 0.6, 0.84].forEach((x) => put(d, ball(0.017, 8, 6), STEEL, x, y, 0.062))));
    put(d, new THREE.TorusGeometry(0.06, 0.012, 6, 16), STEEL, 0.98, 0.78, 0.07);
    // στοίβα ξύλα και σιδερικά δίπλα
    [[1.62, 0.1, 0.5], [1.84, 0.1, 0.45], [1.73, 0.28, 0.48], [1.52, 0.29, 0.52], [1.95, 0.27, 0.5], [1.7, 0.46, 0.46]].forEach((q, i) => cy(g, 0.095, 0.1, 0.72, i % 2 ? woodD : woodM, q[0], q[1], q[2], Math.PI / 2, 0, 0.05 * i));
    [[-1.42, 0.12], [-1.55, 0.2]].forEach((q, i) => (cy(g, 0.012, 0.012, 1.25, MT.iron, q[0], 0.62, 0.82, -0.18, 0, q[1]), i ? bx(g, 0.13, 0.16, 0.012, MT.iron, q[0] + 0.13, 0.05, 0.93, -0.18, 0, q[1]) : put(g, new THREE.TorusGeometry(0.035, 0.009, 6, 12), MT.iron, q[0] - 0.07, 1.26, 0.71)));
    const l = new THREE.PointLight(0xff8a3a, 1.5, 12, 1.5);
    l.position.set(0, 1.0, 1.7);
    g.add(l);
  };

  // ==== Φυλακή ====
  const ticking = (() => {
    const m = canvas(64, 64, (x) => {
      x.fillStyle = "#7d7664";
      x.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 4; i++) {
        x.fillStyle = "rgba(38,42,52,.55)";
        x.fillRect(i * 16 + 6, 0, 3, 64);
      }
      for (let i = 0; i < 6; i++) {
        x.fillStyle = "rgba(60,38,16," + R() * 0.2 + ")";
        x.beginPath();
        x.ellipse(R() * 64, R() * 64, 5 + R() * 14, 4 + R() * 9, 0, 0, 6.3);
        x.fill();
      }
    });
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
    return m;
  })();
  const blanket = (g, w, l, c, y, z, ph) => {
    const n = 12,
      G = new THREE.PlaneGeometry(w + 0.16, l, n, n);
    G.rotateX(-Math.PI / 2);
    const p = G.attributes.position,
      uv = G.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        q = p.getZ(i),
        e = Math.max(0, Math.abs(x) - w / 2) * 9;
      p.setXYZ(i, x - Math.sign(x) * e * 0.02, 0.014 * Math.sin(x * 13 + q * 6 + ph) + 0.012 * Math.sin(q * 17 - x * 5 + ph) - e * e * 0.28, q);
      uv.setXY(i, uv.getX(i) * w * 6, uv.getY(i) * l * 6);
    }
    G.computeVertexNormals();
    put(g, G, WO(c), 0, y, z);
  };
  // σιδερένιο ράντζο κελιού: στρώμα, κουβέρτα, μαξιλάρι. Κατά μήκος του z.
  W.cot = (g, x, z, ry, c) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    b.rotation.y = ry || 0;
    g.add(b);
    [-1, 1].forEach((s) => {
      bx(b, 0.03, 0.05, 1.9, MT.iron, s * 0.42, 0.3, 0);
      [-1, 1].forEach((q) => cy(b, 0.018, 0.018, q < 0 ? 0.72 : 0.5, MT.iron, s * 0.42, q < 0 ? 0.36 : 0.25, q * 0.94));
    });
    [-1, 1].forEach((q) => bx(b, 0.86, 0.03, 0.03, MT.iron, 0, q < 0 ? 0.7 : 0.48, q * 0.94));
    [-0.2, 0, 0.2].forEach((q) => cy(b, 0.009, 0.009, 0.4, MT.iron, q, 0.5, -0.94));
    boxUV(bx(b, 0.8, 0.1, 1.84, ticking, 0, 0.36, 0), 0.3);
    blanket(b, 0.8, 1.15, c || 0x2f3230, 0.425, 0.3, x * 3 + z);
    put(b, ball(0.18, 12, 9), WO(0x7f7a6c), 0, 0.44, -0.7).scale.set(1.5, 0.32, 0.78);
  };
  W.bucket = (g, x, z) => {
    put(g, lathe([[0, 0.01], [0.1, 0.01], [0.135, 0.25], [0.142, 0.25], [0.142, 0.262], [0.13, 0.262], [0.098, 0.02], [0, 0.02]], 18), MT.rust, x, 0, z);
    put(g, new THREE.TorusGeometry(0.13, 0.005, 5, 18, Math.PI), STEEL, x, 0.24, z, -0.7, 0.4, 0);
  };
  // αλυσίδα που κρέμεται από τον τοίχο, με χειροπέδα στην άκρη
  W.chain = (g, x, y, z, n, ry) => {
    const c = new THREE.Group();
    c.position.set(x, y, z);
    c.rotation.y = ry || 0;
    put(c, new THREE.TorusGeometry(0.04, 0.01, 6, 14), MT.iron, 0, 0, 0.02);
    for (let i = 0; i < n; i++) put(c, new THREE.TorusGeometry(0.024, 0.0065, 5, 10), MT.iron, 0.005 * Math.sin(i), -0.05 - i * 0.036, 0.03, 0, i % 2 ? Math.PI / 2 : 0, 0).scale.set(0.72, 1, 1);
    put(c, new THREE.TorusGeometry(0.05, 0.013, 7, 18, 5.6), MT.rust, 0, -0.1 - n * 0.036, 0.03, 0.2, 0, 0.3);
    const m = W.bake(c, W.vmat(0.55, 0.7));
    m.position.copy(c.position);
    m.rotation.copy(c.rotation);
    g.add(m);
  };
  // καγκελόφραχτο παράθυρο με φεγγαρόφωτο
  W.cellWindow = (g, x, y, z, ry) => {
    const w = new THREE.Group();
    w.position.set(x, y, z);
    w.rotation.y = ry;
    g.add(w);
    const m = new THREE.MeshBasicMaterial({ color: 0x4a6cb0 });
    if (HDR_OK) m.color.setRGB(0.16, 0.3, 0.72);
    put(w, new THREE.PlaneGeometry(0.62, 0.8), W.moonM || (W.moonM = m), 0, 0, 0.012).castShadow = false;
    [-1, 1].forEach((s) => (bx(w, 0.09, 0.98, 0.14, MT.iron, s * 0.35, 0, 0.03), bx(w, 0.8, 0.09, 0.16, MT.iron, 0, s * 0.45, 0.03)));
    [-0.18, 0, 0.18].forEach((q) => cy(w, 0.014, 0.014, 0.84, MT.iron, q, 0, 0.05));
    cy(w, 0.012, 0.012, 0.64, MT.iron, 0, 0.02, 0.052, 0, 0, Math.PI / 2);
  };
  // φωτιστικό οροφής σε κλουβί
  W.cage = (g, x, y, z) => {
    cy(g, 0.012, 0.012, 0.36, BLACK, x, y + 0.36, z).castShadow = false;
    put(g, lathe([[0.075, 0], [0.085, 0.03], [0.05, 0.09], [0, 0.1]], 14), MT.iron, x, y + 0.1, z).castShadow = false;
    put(g, ball(0.055, 12, 9), MT.bulb, x, y + 0.055, z).castShadow = false;
    [0.0, -0.05, 0.05].forEach((d, i) => (put(g, new THREE.TorusGeometry([0.095, 0.075, 0.09][i], 0.006, 5, 16), MT.iron, x, y + 0.03 + d, z, Math.PI / 2, 0, 0).castShadow = false));
    [0, 1.57].forEach((a) => (put(g, new THREE.TorusGeometry(0.095, 0.006, 5, 14, Math.PI), MT.iron, x, y + 0.08, z, Math.PI, a, 0).castShadow = false));
  };
  // μεταλλικό ντουλάπι φρουρών
  W.locker = (g, x, z, ry, open) => {
    const l = new THREE.Group(),
      M = W.lockM || (W.lockM = std(0x3f4a48, 0.5, 0.5));
    l.position.set(x, 0, z);
    l.rotation.y = ry;
    g.add(l);
    bx(l, 1.04, 2.1, 0.02, M, 0, 1.08, -0.27);
    [-0.51, 0, 0.51].forEach((q) => bx(l, 0.02, 2.1, 0.54, M, q, 1.08, 0));
    [0.04, 2.13].forEach((y) => bx(l, 1.06, 0.03, 0.56, M, 0, y, 0));
    [-1, 1].forEach((s) => {
      const d = new THREE.Group();
      d.position.set(s * 0.5, 1.08, 0.275);
      d.rotation.y = s > 0 && open ? 2.75 : 0;
      l.add(d);
      bx(d, 0.485, 2.04, 0.02, M, -s * 0.245, 0, 0);
      for (let i = 0; i < 4; i++) bx(d, 0.2, 0.012, 0.012, BLACK, -s * 0.245, 0.86 - i * 0.04, 0.008);
      cy(d, 0.012, 0.012, 0.11, STEEL, -s * 0.42, 0, 0.03);
      put(d, new THREE.PlaneGeometry(0.1, 0.06), C.cream, -s * 0.245, 0.62, 0.0115);
    });
    if (open) {
      bx(l, 0.48, 0.015, 0.5, M, 0.25, 1.75, 0);
      put(l, CLOTH.drape([{ y: 0, x: 0.03, z: 0.03 }, { y: -0.06, x: 0.12, z: 0.06, f: 0.03 }, { y: -0.5, x: 0.15, z: 0.08, f: 0.06 }, { y: -1.0, x: 0.17, z: 0.09, f: 0.09 }], { n: 32, rows: 3, seed: 5, w: 4 }), WO(0x18243f), 0.25, 1.68, -0.02);
    }
  };
  W.bench = (g, x, z, l) => {
    boxUV(bx(g, l, 0.05, 0.34, woodD, x, 0.47, z), 1.1);
    [-1, 1].forEach((s) => (bx(g, 0.05, 0.45, 0.3, woodD, x + s * (l / 2 - 0.25), 0.225, z), 0));
    bx(g, l - 0.5, 0.05, 0.03, woodD, x, 0.22, z);
  };
  // κρεβάτι αναρρωτηρίου με ιμάντες, και ορός δίπλα
  W.ward = (g, x, z, ry, drip) => {
    const b = new THREE.Group(),
      E2 = std(0x9a9d94, 0.45, 0.2);
    b.position.set(x, 0, z);
    b.rotation.y = ry;
    g.add(b);
    [-1, 1].forEach((q) => {
      const h = q < 0 ? 1.05 : 0.82;
      [-1, 1].forEach((s) => (cy(b, 0.018, 0.018, h, E2, s * 0.42, h / 2, q * 0.98), put(b, new THREE.TorusGeometry(0.035, 0.012, 6, 12), BLACK, s * 0.42, 0.035, q * 0.98, 0, 0.4, 0)));
      put(b, tube([[-0.42, h, q * 0.98], [-0.4, h + 0.06, q * 0.98], [0.4, h + 0.06, q * 0.98], [0.42, h, q * 0.98]], 0.018, 16), E2);
      [-0.25, -0.08, 0.08, 0.25].forEach((u) => cy(b, 0.008, 0.008, h - 0.42, E2, u, 0.45 + (h - 0.42) / 2, q * 0.98));
    });
    [-1, 1].forEach((s) => bx(b, 0.03, 0.05, 1.96, E2, s * 0.42, 0.45, 0));
    boxUV(bx(b, 0.8, 0.13, 1.88, W.sheet || (W.sheet = canvas(128, 128, (c) => {
      c.fillStyle = "#a9a596";
      c.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 12; i++) {
        c.fillStyle = (R() < 0.4 ? "rgba(86,18,14," : "rgba(98,82,50,") + (0.05 + R() * 0.16) + ")";
        c.beginPath();
        c.ellipse(R() * 128, R() * 128, 5 + R() * 24, 4 + R() * 16, R() * 3, 0, 6.3);
        c.fill();
      }
    })), 0, 0.54, 0), 0.95);
    put(b, ball(0.18, 12, 9), WO(0x9b978a), 0, 0.64, -0.72).scale.set(1.5, 0.32, 0.76);
    // ιμάντες με αγκράφες
    [-0.32, 0.12, 0.6].forEach((q, i) => {
      put(b, tube([[-0.43, 0.42, q], [-0.41, 0.6, q], [-0.2, 0.625, q], [0.2, 0.625, q], [0.41, 0.6, q], [0.43, 0.42, q]], 0.004, 20), CLOTH.mat("leather", 0x2a1810)).scale.set(1, 1, 1);
      bx(b, 0.74, 0.008, 0.055, CLOTH.mat("leather", 0x2a1810), 0, 0.612, q);
      bx(b, 0.05, 0.016, 0.07, STEEL, 0.12 - i * 0.05, 0.618, q);
    });
    if (!drip) return;
    cy(b, 0.011, 0.011, 1.75, STEEL, 0.66, 0.9, -0.7);
    [0, 2.1, 4.2].forEach((a) => cy(b, 0.009, 0.009, 0.24, STEEL, 0.66 + Math.cos(a) * 0.11, 0.04, -0.7 + Math.sin(a) * 0.11, Math.PI / 2, 0, a + 1.57));
    cy(b, 0.007, 0.007, 0.2, STEEL, 0.6, 1.77, -0.7, 0, 0, Math.PI / 2);
    put(b, lathe([[0, 0], [0.012, 0.01], [0.045, 0.05], [0.048, 0.17], [0.02, 0.2], [0, 0.2]], 14), std(0x7a1c18, 0.15, 0, { transparent: true, opacity: 0.8 }), 0.52, 1.52, -0.7);
    put(b, tube([[0.52, 1.52, -0.7], [0.56, 1.2, -0.66], [0.46, 0.85, -0.5], [0.3, 0.64, -0.35]], 0.004, 24), C.red);
  };
  // ντουλάπι φαρμάκων με τζάμια και μπουκάλια
  W.medicine = (g, x, z, ry) => {
    const m = new THREE.Group(),
      E2 = std(0x8f938a, 0.45, 0.25);
    m.position.set(x, 0, z);
    m.rotation.y = ry;
    g.add(m);
    bx(m, 1.5, 0.7, 0.42, E2, 0, 0.4, 0);
    [-0.37, 0.37].forEach((q) => (bx(m, 0.7, 0.6, 0.02, E2, q, 0.4, 0.215), cy(m, 0.01, 0.01, 0.1, STEEL, q * 0.2, 0.45, 0.235)));
    bx(m, 1.5, 1.06, 0.02, E2, 0, 1.29, -0.2);
    [-0.74, 0, 0.74].forEach((q) => bx(m, 0.02, 1.06, 0.4, E2, q, 1.29, 0));
    [0.77, 1.14, 1.5, 1.82].forEach((y) => bx(m, 1.5, 0.02, 0.4, E2, 0, y, 0));
    [-1, 1].forEach((s) => put(m, new THREE.PlaneGeometry(0.7, 1.02), P.GLASS, s * 0.37, 1.29, 0.2).castShadow = false);
    const bot = [lathe([[0, 0], [0.03, 0], [0.03, 0.09], [0.012, 0.11], [0.012, 0.14], [0.016, 0.142], [0.016, 0.155], [0, 0.155]], 12), lathe([[0, 0], [0.042, 0], [0.042, 0.1], [0.036, 0.11], [0.036, 0.128], [0, 0.128]], 12)],
      col = [std(0x4a2408, 0.15), std(0x1d3a2c, 0.15), std(0x6a1210, 0.2), std(0x8a8674, 0.4)];
    for (let i = 0; i < 26; i++) put(m, bot[i % 2], col[Math.floor(R() * 4)], -0.66 + (i % 9) * 0.165 + (R() - 0.5) * 0.05, [0.78, 1.15, 1.51][Math.floor(i / 9)], (R() - 0.5) * 0.18).castShadow = false;
    // κόκκινος σταυρός
    [[0.16, 0.05], [0.05, 0.16]].forEach((q) => bx(m, q[0], q[1], 0.012, C.red, 0, 1.94, 0.1));
  };
  // χρηματοκιβώτιο: χοντρή πόρτα, στροφέας, τιμόνι, μεντεσέδες
  W.safe = (g, x, z, ry) => {
    const s = new THREE.Group(),
      M = std(0x242a28, 0.42, 0.55);
    s.position.set(x, 0, z);
    s.rotation.y = ry;
    g.add(s);
    bx(s, 1.16, 1.12, 1.08, M, 0, 0.64, 0);
    [-1, 1].forEach((q) => [-1, 1].forEach((k) => cy(s, 0.05, 0.05, 0.1, BLACK, q * 0.45, 0.05, k * 0.4)));
    bx(s, 0.98, 0.94, 0.09, M, 0, 0.64, 0.57);
    bx(s, 0.86, 0.82, 0.02, std(0x1a1f1e, 0.5, 0.5), 0, 0.64, 0.622);
    [[0.44, 0.012], [0.012, 0.42]].forEach((q, i) => [-1, 1].forEach((k) => bx(s, i ? 0.012 : 0.82, i ? 0.78 : 0.012, 0.012, MT.brass, i ? k * 0.41 : 0, i ? 0.64 : 0.64 + k * 0.39, 0.634)));
    [0.32, 0.96].forEach((y) => cy(s, 0.04, 0.04, 0.2, STEEL, -0.52, y, 0.58));
    // στροφέας με χαραγές
    put(s, lathe([[0, 0.05], [0.05, 0.05], [0.055, 0.03], [0.085, 0.02], [0.092, 0]].slice().reverse(), 26), STEEL, -0.13, 0.76, 0.632, Math.PI / 2, 0, 0);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283;
      bx(s, 0.004, i % 4 ? 0.012 : 0.02, 0.002, BLACK, -0.13 + Math.cos(a) * 0.078, 0.76 + Math.sin(a) * 0.078, 0.656, 0, 0, a + 1.57).castShadow = false;
    }
    // τιμόνι
    const w = new THREE.Group();
    w.position.set(0.18, 0.6, 0.66);
    w.rotation.z = 0.3;
    s.add(w);
    put(w, new THREE.TorusGeometry(0.115, 0.013, 8, 26), MT.brass);
    [0, 1.047, 2.094].forEach((a) => cy(w, 0.009, 0.009, 0.23, MT.brass, 0, 0, 0, 0, 0, a));
    cy(w, 0.028, 0.028, 0.08, STEEL, 0, 0, -0.02, Math.PI / 2, 0, 0);
  };
  W.cabinet = (g, x, z, ry) => {
    const c = new THREE.Group(),
      M = W.lockM || (W.lockM = std(0x3f4a48, 0.5, 0.5));
    c.position.set(x, 0, z);
    c.rotation.y = ry;
    g.add(c);
    bx(c, 0.78, 1.46, 0.52, M, 0, 0.75, 0);
    [0.24, 0.6, 0.96, 1.3].forEach((y, i) => {
      const o = i === 2 ? 0.2 : 0;
      bx(c, 0.7, 0.32, 0.03 + o, M, 0, y, 0.265 + o / 2);
      bx(c, 0.16, 0.05, 0.014, C.cream, 0, y + 0.07, 0.287 + o);
      cy(c, 0.009, 0.009, 0.2, STEEL, 0, y - 0.05, 0.31 + o, 0, 0, Math.PI / 2);
      if (o) for (let k = 0; k < 9; k++) bx(c, 0.6, 0.2, 0.004, C.cream, 0, y + 0.1 + R() * 0.03, 0.29 + k * 0.02).castShadow = false;
    });
  };

  // ==== Εργοστάσιο ====
  // Κομμάτια του Imposter πάνω στον ιμάντα: κεφάλι, κορμός, χέρι. Ένα σχήμα το καθένα, κοινό για όλα τα αντίγραφα.
  const part = {},
    STM = () => W.vmat(0.36, 0.85),
    piece = (k, f) => {
      if (!part[k]) {
        const g = new THREE.Group();
        f(g);
        part[k] = W.bakeGeo(g);
      }
      const m = new THREE.Mesh(part[k], STM());
      m.castShadow = m.receiveShadow = true;
      return m;
    };
  // τα δύο μάτια (κίτρινο, κόκκινο) σε ένα σχήμα· τα χρώματα πάνω από 1 «ανθίζουν» στη λάμψη
  const EYEC = HDR_OK ? [[3.0, 1.9, 0.12], [3.2, 0.2, 0.08]] : [[1, 0.82, 0.22], [1, 0.16, 0.1]],
    EYEM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
    eyeGeo = (dx, r) => {
      const g = new THREE.Group();
      EYEC.forEach((c, i) => {
        const m = new THREE.MeshBasicMaterial();
        m.color.setRGB(...c);
        put(g, ball(r, 10, 8), m, i ? dx : -dx, 0, 0);
      });
      return W.bakeGeo(g);
    };
  let eyeG = null;
  const lamps = (g, y, z, dx, sz, r) => {
    const o = put(g, (eyeG = eyeG || eyeGeo(dx, r)), EYEM, 0, y, z);
    o.castShadow = o.receiveShadow = false;
    [0xffd23a, 0xff2a1a].forEach((c, i) => {
      const q = spr(c, sz, 0.7);
      q.position.set(i ? dx : -dx, y, z + 0.03);
      g.add(q);
    });
  };
  const skull = (g) => {
    put(g, ball(0.17, 22, 16), STEEL, 0, 0.2, 0).scale.set(0.86, 1.08, 1);
    put(g, lathe([[0.05, 0], [0.1, 0.006], [0.112, 0.075], [0.105, 0.13], [0.04, 0.14]], 18), STEEL, 0, 0, 0.04).scale.set(0.95, 1, 1.12);
    [-0.05, -0.025, 0, 0.025, 0.05].forEach((x) => [0.068, 0.1].forEach((y) => bx(g, 0.019, 0.028, 0.018, C.cream, x, y, 0.152 - Math.abs(x) * 0.35)));
    [-1, 1].forEach((q) => {
      put(g, new THREE.TorusGeometry(0.039, 0.011, 8, 18), BLACK, q * 0.056, 0.215, 0.14, 0, q * 0.22, 0);
      cy(g, 0.036, 0.036, 0.045, MT.iron, q * 0.15, 0.18, 0, 0, 0, Math.PI / 2);
    });
    put(g, new THREE.TorusGeometry(0.168, 0.006, 6, 26, Math.PI), MT.iron, 0, 0.21, 0, 0, Math.PI / 2, 0).scale.set(1, 1.06, 1);
  };
  W.head = () => {
    const g = new THREE.Group();
    g.add(piece("head", skull));
    lamps(g, 0.215, 0.14, 0.056, 0.42, 0.027);
    return g;
  };
  const ribs = (g) => {
    [0, 1, 2, 3, 4].forEach((i) => put(g, new THREE.TorusGeometry([0.2, 0.215, 0.21, 0.19, 0.16][i], 0.013, 6, 26, 5.5), STEEL, 0, 0.5 - i * 0.085, 0, Math.PI / 2, 0, Math.PI / 2 + 0.39).scale.set(1, 0.74, 1));
    cy(g, 0.03, 0.036, 0.56, MT.iron, 0, 0.3, -0.12);
    for (let i = 0; i < 6; i++) cy(g, 0.044, 0.044, 0.03, STEEL, 0, 0.06 + i * 0.09, -0.12);
    bx(g, 0.5, 0.045, 0.07, MT.iron, 0, 0.58, -0.05);
    [-1, 1].forEach((q) => put(g, ball(0.062, 14, 10), STEEL, q * 0.27, 0.56, -0.04));
    bx(g, 0.3, 0.09, 0.16, MT.iron, 0, 0.03, -0.04);
    put(g, ball(0.055, 14, 10), C.red, 0.02, 0.4, 0.02);
    put(g, tube([[0.02, 0.36, 0.02], [0.09, 0.26, 0.08], [0.01, 0.16, 0.06], [0.07, 0.05, 0.02]], 0.008), C.red);
    put(g, tube([[-0.03, 0.44, 0.0], [-0.1, 0.3, 0.07], [-0.04, 0.18, 0.08], [-0.08, 0.05, 0.02]], 0.008), C.gold);
  };
  W.torso = () => {
    const g = new THREE.Group(),
      m = piece("torso", ribs);
    m.rotation.x = -Math.PI / 2 + 0.05; // ξαπλωμένος στον ιμάντα
    m.position.set(0, 0.16, 0.3);
    g.add(m);
    return g;
  };
  const armP = (g) => {
    cy(g, 0.032, 0.04, 0.42, MT.iron, 0, 0, -0.24, Math.PI / 2, 0, 0);
    [-0.4, -0.24, -0.08].forEach((z) => put(g, new THREE.TorusGeometry(0.045, 0.011, 6, 16), STEEL, 0, 0, z));
    put(g, ball(0.056, 12, 9), STEEL, 0, 0, -0.47);
    bx(g, 0.13, 0.04, 0.14, STEEL, 0, 0, 0.03);
    [-0.051, -0.017, 0.017, 0.051].forEach((x, i) => {
      const f = 0.07 + (i % 3 ? 0.016 : 0);
      cy(g, 0.012, 0.012, f, STEEL, x * 1.1, 0.02, 0.13, Math.PI / 2 - 0.4, x * 3, 0);
      cy(g, 0.01, 0.012, f, STEEL, x * 1.4, 0.02, 0.13 + f * 0.95, Math.PI / 2 + 0.6, x * 3, 0);
    });
    cy(g, 0.012, 0.012, 0.08, STEEL, -0.088, 0, 0.05, Math.PI / 2, -0.8, 0);
  };
  W.arm = () => {
    const g = new THREE.Group(),
      m = piece("arm", armP);
    m.rotation.y = 1.2;
    m.position.y = 0.05;
    g.add(m);
    return g;
  };
  // Μισοτελειωμένος Imposter κρεμασμένος από αλυσίδες: σκελετός, κουκούλα και κάπα, αναμμένα μάτια. Η αρχή του
  // άξονα είναι στο ταβάνι (y = 0), ώστε να αιωρείται σαν εκκρεμές.
  W.hanging = () => {
    const g = new THREE.Group(),
      b = new THREE.Group();
    b.position.y = -4.15;
    g.add(b);
    const k = piece("body", (q) => {
      const h = new THREE.Group();
      h.position.set(0, 1.5, 0.03);
      h.rotation.x = 0.42; // το κεφάλι γέρνει μπροστά
      q.add(h);
      skull(h);
      cy(q, 0.032, 0.038, 0.24, MT.iron, 0, 1.44, -0.03);
      const t = new THREE.Group();
      t.position.y = 0.82;
      q.add(t);
      ribs(t);
      bx(q, 0.3, 0.12, 0.16, MT.iron, 0, 0.8, -0.04);
      // πόδια σαν κρεμασμένα, χέρια κάτω
      [-1, 1].forEach((s) => {
        cy(q, 0.036, 0.042, 0.4, MT.iron, s * 0.1, 0.55, -0.02, 0.05 * s, 0, 0);
        put(q, ball(0.05, 12, 9), STEEL, s * 0.1, 0.34, -0.03);
        cy(q, 0.028, 0.036, 0.36, MT.iron, s * 0.1, 0.14, -0.06, 0.12, 0, 0);
        cy(q, 0.032, 0.036, 0.3, MT.iron, s * 0.3, 1.2, -0.03, 0.08, 0, s * 0.14);
        put(q, ball(0.045, 12, 9), STEEL, s * 0.325, 1.03, -0.02);
        cy(q, 0.026, 0.032, 0.28, MT.iron, s * 0.335, 0.87, 0.02, -0.25, 0, s * 0.04);
        bx(q, 0.06, 0.1, 0.03, STEEL, s * 0.34, 0.69, 0.06, -0.25, 0, 0);
        [-0.02, 0, 0.02].forEach((x) => cy(q, 0.008, 0.007, 0.11, STEEL, s * 0.34 + x, 0.6, 0.085, -0.3, 0, 0));
      });
      // αλυσίδες ως το ταβάνι
      [-1, 1].forEach((s) => {
        for (let i = 0; i < 62; i++) put(q, new THREE.TorusGeometry(0.026, 0.0075, 4, 8), MT.iron, s * (0.27 - i * 0.0012), 1.42 + i * 0.044, -0.04, 0, i % 2 ? Math.PI / 2 : 0, 0).scale.set(0.72, 1, 1);
      });
    });
    b.add(k);
    const RED = WO(0x3e0a12);
    put(b, CLOTH.drape([{ y: 1.965, x: 0.03, z: 0.04, c: -0.06 }, { y: 1.93, x: 0.1, z: 0.12, c: -0.02 }, { y: 1.85, x: 0.165, z: 0.2, c: 0.04, open: 0.3, f: 0.03 }, { y: 1.74, x: 0.18, z: 0.215, c: 0.05, open: 0.6, f: 0.04 }, { y: 1.6, x: 0.17, z: 0.19, c: 0.02, open: 0.5, f: 0.05 }, { y: 1.47, x: 0.17, z: 0.16, c: -0.02, open: 0.2, f: 0.05 }], { rows: 3, n: 48, k: [5, 9, 15], seed: 4, w: 6 }), RED);
    put(b, CLOTH.drape([{ y: 1.52, x: 0.13, z: 0.13, c: -0.03, open: 0.2 }, { y: 1.44, x: 0.27, z: 0.18, c: -0.04, open: 0.34, f: 0.03 }, { y: 1.25, x: 0.37, z: 0.24, c: -0.06, open: 0.6, f: 0.07 }, { y: 0.8, x: 0.4, z: 0.27, c: -0.09, open: 0.85, f: 0.12 }, { y: 0.3, x: 0.42, z: 0.29, c: -0.12, open: 1.0, f: 0.16 }], { rows: 4, n: 72, k: [6, 11, 19], seed: 9, rag: 0.22, w: 10 }), RED);
    const e = new THREE.Group();
    e.position.set(0, 1.5, 0.03);
    e.rotation.x = 0.42;
    b.add(e);
    lamps(e, 0.215, 0.145, 0.056, 0.5, 0.027);
    g.userData.eyes = e;
    return dyn(g);
  };
  // Πρέσα: βάση, κολόνες, κεφαλή, σωλήνες, μανόμετρο, κίτρινες-μαύρες λωρίδες. Κοιτάζει προς το +x (s = 1) ή −x.
  const hazard = canvas(128, 32, (x) => {
    x.fillStyle = "#a07c18";
    x.fillRect(0, 0, 128, 32);
    x.fillStyle = "#121110";
    for (let i = -1; i < 5; i++) {
      x.beginPath();
      x.moveTo(i * 32, 32);
      x.lineTo(i * 32 + 16, 32);
      x.lineTo(i * 32 + 48, 0);
      x.lineTo(i * 32 + 32, 0);
      x.fill();
    }
    for (let i = 0; i < 300; i++) {
      x.fillStyle = "rgba(20,14,8," + R() * 0.35 + ")";
      x.fillRect(R() * 128, R() * 32, R() * 9, 1 + R() * 2);
    }
  }, { roughness: 0.7 });
  hazard.map.wrapS = hazard.map.wrapT = THREE.RepeatWrapping;
  W.hazard = hazard;
  const enamel = std(0x26332e, 0.45, 0.45);
  W.press = (g, x, z, s) => {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    m.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(m);
    bx(m, 2.1, 0.7, 2.7, enamel, 0, 0.35, 0);
    boxUV(bx(m, 0.03, 0.12, 2.7, hazard, 1.06, 0.62, 0), 0.5);
    bx(m, 1.1, 1.75, 2.7, enamel, -0.48, 1.55, 0);
    bx(m, 2.1, 0.55, 2.7, enamel, 0, 2.72, 0);
    [-1, 1].forEach((q) => {
      cy(m, 0.09, 0.09, 1.8, STEEL, 0.75, 1.55, q * 1.05);
      [0.74, 2.38].forEach((y) => cy(m, 0.14, 0.14, 0.09, MT.iron, 0.75, y, q * 1.05));
      for (let i = 0; i < 5; i++) put(m, ball(0.024, 8, 6), STEEL, 1.06, 2.54 + (i % 2) * 0.36, q * (0.25 + i * 0.22));
    });
    bx(m, 0.9, 0.05, 1.7, STEEL, 0.5, 0.73, 0);
    // πυρωμένο κομμάτι μέταλλο κάτω από το έμβολο
    if (!W.hot) {
      W.hot = new THREE.MeshBasicMaterial({ color: 0xff6a20 });
      if (HDR_OK) W.hot.color.setRGB(2.4, 0.55, 0.08);
    }
    bx(m, 0.4, 0.05, 0.74, W.hot, 0.5, 0.77, 0).castShadow = false;
    const hs = spr(0xff6a20, 1.5, 0.45, true);
    hs.position.set(0.62, 0.86, 0);
    m.add(hs);
    // βάση των γραναζιών πάνω από την κεφαλή
    bx(m, 0.07, 1.0, 1.7, MT.iron, 0.06, 3.46, 0.1);
    // μανόμετρο
    cy(m, 0.15, 0.15, 0.06, MT.brass, 1.07, 2.72, 0, 0, 0, Math.PI / 2);
    cy(m, 0.125, 0.125, 0.01, C.cream, 1.103, 2.72, 0, 0, 0, Math.PI / 2);
    bx(m, 0.006, 0.1, 0.012, C.red, 1.11, 2.75, 0.02, 0.6, 0, 0);
    // σωλήνες στο πίσω μέρος, ως το ταβάνι
    [[-0.85, -0.9, 0.09], [-0.85, -0.6, 0.06], [-0.8, 0.8, 0.11]].forEach((q) => {
      cy(m, q[2], q[2], 3.6, MT.rust, q[0], 4.7, q[1]);
      cy(m, q[2] + 0.04, q[2] + 0.04, 0.08, MT.iron, q[0], 3.15, q[1]);
    });
    return m;
  };
  // το έμβολο της πρέσας, που ανεβοκατεβαίνει (το στέλεχός του βγαίνει πάνω από την κεφαλή)
  W.ram = () => {
    const g = new THREE.Group(),
      t = new THREE.Group();
    cy(t, 0.12, 0.12, 1.65, STEEL, 0, 0.88, 0);
    cy(t, 0.2, 0.2, 0.09, MT.iron, 0, 0.1, 0);
    bx(t, 0.62, 0.16, 1.15, MT.iron, 0, 0, 0);
    bx(t, 0.5, 0.05, 0.95, STEEL, 0, -0.1, 0);
    g.add(W.bake(t, STM()));
    return dyn(g);
  };
  W.gear = (r, n, h) => {
    const g = new THREE.Group(),
      t = new THREE.Group();
    put(t, gear(r, n, h), MT.rust, 0, 0, -h / 2);
    cy(t, r * 0.2, r * 0.2, h + 0.12, STEEL, 0, 0, 0, Math.PI / 2, 0, 0);
    const m = W.bake(t, W.vmat(0.55, 0.65));
    m.rotation.y = Math.PI / 2; // γυρίζει γύρω από τον άξονα x
    g.add(m);
    return dyn(g);
  };
  // πίνακας ρεύματος: όργανα, λυχνίες, σωλήνες καλωδίων ως το ταβάνι
  W.panel = (g, x, y, z, ry) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    p.rotation.y = ry || 0;
    g.add(p);
    bx(p, 1.5, 1.7, 0.3, enamel, 0, 0.85, 0);
    boxUV(bx(p, 1.5, 0.12, 0.02, hazard, 0, 1.62, 0.155), 0.5);
    boxUV(bx(p, 1.5, 0.12, 0.02, hazard, 0, 0.1, 0.155), 0.5);
    [-0.09, 0.09].forEach((q) => bx(p, 0.035, 0.74, 0.05, STEEL, q, 0.95, 0.165));
    bx(p, 0.15, 0.74, 0.03, BLACK, 0, 0.95, 0.155);
    [-1, 1].forEach((s) => {
      cy(p, 0.12, 0.12, 0.04, MT.brass, s * 0.48, 1.24, 0.16, Math.PI / 2, 0, 0);
      cy(p, 0.1, 0.1, 0.008, C.cream, s * 0.48, 1.24, 0.183, Math.PI / 2, 0, 0);
      bx(p, 0.008, 0.08, 0.005, C.red, s * 0.48 + 0.015, 1.265, 0.189, 0, 0, -0.5);
      [0.85, 0.7, 0.55].forEach((yy, i) => (cy(p, 0.028, 0.028, 0.03, BLACK, s * 0.48 - 0.1, yy, 0.16, Math.PI / 2, 0, 0), put(p, ball(0.02, 10, 7), i === 1 ? C.red : C.green, s * 0.48 - 0.1, yy, 0.175), bx(p, 0.09, 0.03, 0.02, STEEL, s * 0.48 + 0.08, yy, 0.16)));
      cy(p, 0.05, 0.05, 4.8, MT.iron, s * 0.55, 4.1, -0.04);
    });
    cy(p, 0.075, 0.075, 4.8, MT.iron, 0, 4.1, -0.04);
  };
  // ο μοχλός: δύο ατσάλινες λάμες με κόκκινη λαβή που φέγγει. Ο άξονάς του είναι στη βάση του.
  W.lever = () => {
    const g = new THREE.Group(),
      t = new THREE.Group();
    [-0.09, 0.09].forEach((q) => bx(t, 0.022, 0.62, 0.05, STEEL, q, 0.3, 0));
    cy(t, 0.03, 0.03, 0.26, BLACK, 0, 0, 0, 0, 0, Math.PI / 2);
    bx(t, 0.2, 0.05, 0.045, BLACK, 0, 0.42, 0);
    g.add(W.bake(t, STM()));
    const m = new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false });
    if (HDR_OK) m.color.setRGB(1.7, 0.14, 0.08);
    cy(g, 0.042, 0.042, 0.3, m, 0, 0.62, 0, 0, 0, Math.PI / 2).castShadow = false;
    const q = spr(0xff2010, 0.95);
    q.position.y = 0.62;
    g.add(q);
    return dyn(g);
  };
  // Η σειρά των έτοιμων: κουκουλοφόροι όρθιοι στον τοίχο, με αναμμένα μάτια. Όλοι μαζί τρεις εντολές σχεδίασης.
  // L: [[x, z, στροφή, ύψος], …] από τον πιο μακρινό στον πιο κοντινό στον μοχλό· όταν κόβεται το ρεύμα σβήνουν με
  // την αντίστροφη σειρά, ένας ένας.
  W.row = (L) => {
    const g = new THREE.Group(),
      RED = std(0x2c070c, 0.95),
      DK = std(0x0b0a0c, 0.9);
    // κάπα ως το πάτωμα, κουκούλα, σκοτάδι στο πρόσωπο με το μεταλλικό πηγούνι να φαίνεται
    put(g, CLOTH.drape([{ y: 1.52, x: 0.13, z: 0.13, c: -0.03, open: 0.1 }, { y: 1.44, x: 0.27, z: 0.18, c: -0.03, open: 0.14, f: 0.03 }, { y: 1.2, x: 0.33, z: 0.22, c: -0.03, open: 0.16, f: 0.06 }, { y: 0.6, x: 0.36, z: 0.26, c: -0.03, open: 0.18, f: 0.1 }, { y: 0.02, x: 0.4, z: 0.3, c: -0.03, open: 0.2, f: 0.14 }], { rows: 2, n: 44, k: [6, 11, 19], seed: 9, w: 8 }), RED);
    put(g, CLOTH.drape([{ y: 1.965, x: 0.03, z: 0.04, c: -0.06 }, { y: 1.93, x: 0.1, z: 0.12, c: -0.02 }, { y: 1.85, x: 0.165, z: 0.2, c: 0.04, open: 0.3, f: 0.03 }, { y: 1.74, x: 0.18, z: 0.215, c: 0.05, open: 0.6, f: 0.04 }, { y: 1.6, x: 0.17, z: 0.19, c: 0.02, open: 0.5, f: 0.05 }, { y: 1.47, x: 0.17, z: 0.16, c: -0.02, open: 0.2, f: 0.05 }], { rows: 2, n: 36, k: [5, 9, 15], seed: 4, w: 6 }), RED);
    put(g, ball(0.15, 12, 9), DK, 0, 1.7, 0.02).scale.set(0.86, 1.08, 0.95);
    put(g, lathe([[0.05, 0], [0.1, 0.006], [0.112, 0.075], [0.1, 0.12]], 14), STEEL, 0, 1.52, 0.055).scale.set(0.95, 1, 1.1);
    [-0.04, -0.013, 0.013, 0.04].forEach((x) => bx(g, 0.019, 0.04, 0.012, C.cream, x, 1.6, 0.172 - Math.abs(x) * 0.35));
    put(g, new THREE.CylinderGeometry(0.26, 0.24, 1.4, 14), DK, 0, 0.74, -0.03).scale.z = 0.7;
    const n = L.length,
      body = new THREE.InstancedMesh(W.bakeGeo(g), W.vmat(0.85, 0.1), n),
      eye = new THREE.InstancedMesh(eyeGeo(0.056, 0.024), EYEM, n),
      d = new THREE.Object3D(),
      v = new THREE.Vector3(),
      pos = [],
      col = [];
    L.forEach((q, i) => {
      d.position.set(q[0], 0, q[1]);
      d.rotation.set(0, q[2], 0);
      d.scale.setScalar(q[3]);
      d.updateMatrix();
      body.setMatrixAt(i, d.matrix);
      d.translateY(1.725 * q[3]).translateZ(0.15 * q[3]);
      d.updateMatrix();
      eye.setMatrixAt(i, d.matrix);
      [-1, 1].forEach((s) => {
        v.set(s * 0.056, 0, 0.03).applyMatrix4(d.matrix);
        pos.push(v.x, v.y, v.z);
        col.push(...(s < 0 ? [1, 0.62, 0.1] : [1, 0.06, 0.03]));
      });
    });
    body.castShadow = body.receiveShadow = true;
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    pg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const glow = new THREE.Points(pg, new THREE.PointsMaterial({ map: GLOW, size: 0.5, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8, fog: false }));
    [body, eye, glow].forEach((o) => ((o.frustumCulled = false), (o.userData.dyn = true), scene.add(o)));
    let k = n;
    const tick = (on, dt) => {
      k = on ? n : Math.max(0, k - dt * 9);
      const c = Math.ceil(k);
      if (eye.count !== c) {
        eye.count = c;
        eye.visible = glow.visible = c > 0;
        pg.setDrawRange(0, c * 2);
      }
    };
    tick.awake = () => eye.count; // πόσοι έχουν ακόμα αναμμένα μάτια
    return tick;
  };
  // Ο πίνακας ρεύματος της τελευταίας νύχτας: κουτί με πορτάκι, τρία χρωματιστά καλώδια μέσα (ολόκληρα ή κομμένα),
  // λαμπάκι από πάνω, και δίπλα ένα χαρτί με το χρώμα που πρέπει να κοπεί. Κοιτάζει προς το +z, η πλάτη του στο z = 0.
  const warn = canvas(128, 128, (x) => {
    x.clearRect(0, 0, 128, 128);
    x.lineJoin = "round";
    x.fillStyle = "#c79a1e";
    x.strokeStyle = "#14110c";
    x.lineWidth = 9;
    x.beginPath();
    x.moveTo(64, 12);
    x.lineTo(118, 112);
    x.lineTo(10, 112);
    x.closePath();
    x.fill();
    x.stroke();
    ICONS.draw(x, "⚡", 64, 78, 58, "#14110c");
  }, { transparent: true, roughness: 0.6 });
  W.power = (COL) => {
    const g = new THREE.Group(),
      M = W.lockM || (W.lockM = std(0x3f4a48, 0.5, 0.5)),
      IN = std(0x15181a, 0.9),
      CU = std(0xb06a34, 0.3, 0.9);
    bx(g, 0.92, 1.32, 0.02, IN, 0, 1.45, 0.012);
    [-1, 1].forEach((s) => (bx(g, 0.02, 1.32, 0.2, M, s * 0.45, 1.45, 0.1), bx(g, 0.92, 0.02, 0.2, M, 0, 1.45 + s * 0.65, 0.1)));
    [-1, 1].forEach((s) => (bx(g, 0.03, 1.32, 0.012, M, s * 0.445, 1.45, 0.196), bx(g, 0.92, 0.03, 0.012, M, 0, 1.45 + s * 0.645, 0.196)));
    // σωλήνες καλωδίων ως πάνω, με κολάρα
    [-0.26, 0.26].forEach((x) => {
      cy(g, 0.032, 0.032, 1.0, MT.iron, x, 2.6, 0.08);
      [2.16, 2.62, 3.02].forEach((y) => cy(g, 0.043, 0.043, 0.05, MT.rust, x, y, 0.08));
    });
    // χάλκινες μπάρες και πορσελάνινοι ακροδέκτες
    [1.99, 0.91].forEach((y) => (bx(g, 0.66, 0.035, 0.012, CU, 0, y, 0.035), [-0.22, 0, 0.22].forEach((x) => (cy(g, 0.036, 0.042, 0.05, C.cream, x, y, 0.055, Math.PI / 2, 0, 0), cy(g, 0.014, 0.014, 0.03, MT.brass, x, y, 0.09, Math.PI / 2, 0, 0)))));
    const wires = COL.map((c, i) => {
      const x = [-0.22, 0, 0.22][i],
        q = new THREE.Color(c).convertSRGBToLinear(),
        m = new THREE.MeshStandardMaterial({ color: q, emissive: q, emissiveIntensity: 0.4, roughness: 0.42 }),
        full = new THREE.Group(),
        cut = new THREE.Group(),
        k = (i - 1) * 0.02 + 0.03,
        tip = (X, y, z, a, b) => cy(cut, 0.014, 0.01, 0.05, CU, X, y, z, a, 0, b);
      put(full, tube([[x, 1.99, 0.09], [x + k, 1.86, 0.115], [x - k, 1.52, 0.125], [x + k * 0.8, 1.2, 0.12], [x, 0.91, 0.09]], 0.026, 26), m);
      put(cut, tube([[x, 1.99, 0.09], [x + k, 1.86, 0.115], [x - k, 1.68, 0.14], [x - k * 2, 1.6, 0.2]], 0.026, 14), m);
      put(cut, tube([[x, 0.91, 0.09], [x + k * 0.8, 1.1, 0.12], [x + k * 2, 1.24, 0.16], [x + k * 3.4, 1.27, 0.23]], 0.026, 14), m);
      tip(x - k * 2.1, 1.585, 0.225, 1.1, 0);
      tip(x + k * 3.7, 1.272, 0.255, 1.4, 0);
      full.visible = cut.visible = false;
      g.add(full, cut);
      return { full, cut };
    });
    // πορτάκι: μεντεσέδες αριστερά, περσίδες, χερούλι, σήμα κινδύνου
    const dg = new THREE.Group();
    dg.position.set(-0.45, 1.45, 0.212);
    g.add(dg);
    bx(dg, 0.9, 1.3, 0.018, M, 0.45, 0, 0);
    bx(dg, 0.76, 1.16, 0.012, M, 0.45, 0, 0.013);
    [0, 1, 2, 3].forEach((i) => bx(dg, 0.34, 0.016, 0.014, BLACK, 0.45, -0.36 - i * 0.045, 0.019, 0.5, 0, 0));
    [-0.45, 0.45].forEach((y) => cy(dg, 0.016, 0.016, 0.13, STEEL, 0, y, 0.004));
    cy(dg, 0.028, 0.028, 0.02, STEEL, 0.81, 0, 0.026, Math.PI / 2, 0, 0);
    bx(dg, 0.026, 0.12, 0.02, STEEL, 0.81, -0.04, 0.042);
    const w = put(dg, new THREE.PlaneGeometry(0.4, 0.4), warn, 0.45, 0.24, 0.022);
    w.castShadow = false;
    // λαμπάκι σε δαχτυλίδι
    cy(g, 0.055, 0.06, 0.03, MT.iron, 0, 2.13, 0.12);
    const lamp = put(g, ball(0.042, 12, 9), new THREE.MeshBasicMaterial({ color: 0xff3322, fog: false }), 0, 2.165, 0.12);
    lamp.castShadow = lamp.receiveShadow = false;
    const glow = spr(0xff3a2a, 1.25, 0.75);
    glow.position.set(0, 2.17, 0.16);
    g.add(glow);
    // το χαρτί με την απάντηση, καρφιτσωμένο δίπλα
    const nc = document.createElement("canvas");
    nc.width = 256;
    nc.height = 180;
    const nt = new THREE.CanvasTexture(nc);
    nt.encoding = THREE.sRGBEncoding;
    const np = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.39), new THREE.MeshBasicMaterial({ map: nt }));
    np.position.set(-1.0, 1.6, 0.11);
    np.rotation.z = 0.04;
    g.add(np);
    put(g, ball(0.014, 8, 6), C.red, -1.0, 1.77, 0.115);
    return { g, dg, wires, lamp, glow, nc, nt };
  };
  // Η βόμβα στην κορυφή της στοίβας: δεσμίδα με λουριά, ρολόι με λαμπάκι που αναβοσβήνει, καλώδια
  W.bomb = () => {
    const g = new THREE.Group(),
      S = std(0x7a1a16, 0.75),
      paper = std(0x9c8c68, 0.9),
      strap = std(0x121012, 0.6);
    [[0, 0], [1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]].forEach((q, i) => {
      const X = q[0] * 0.24,
        Z = q[1] * 0.24;
      cy(g, 0.118, 0.118, 1.0, S, X, 0.5, Z);
      cy(g, 0.12, 0.12, 0.16, paper, X, 0.5, Z);
      [0.01, 0.99].forEach((y) => cy(g, 0.1, 0.1, 0.03, paper, X, y, Z));
      put(g, tube([[X, 1.0, Z], [X * 1.1, 1.12, Z * 1.1], [X * 0.4, 1.2 + (i % 3) * 0.05, Z * 0.4 + 0.08], [0.06 * (i - 3), 1.05, 0.34], [0.03 * (i - 3), 0.72, 0.42]], 0.012, 18), [C.red, C.blue, C.gold][i % 3]);
    });
    [0.24, 0.76].forEach((y) => put(g, new THREE.TorusGeometry(0.365, 0.03, 6, 22), strap, 0, y, 0, Math.PI / 2, 0, 0));
    bx(g, 0.44, 0.3, 0.14, std(0x1c1f21, 0.5, 0.4), 0, 0.5, 0.42);
    cy(g, 0.105, 0.105, 0.02, C.cream, -0.08, 0.5, 0.495, Math.PI / 2, 0, 0);
    put(g, new THREE.TorusGeometry(0.108, 0.012, 6, 20), MT.brass, -0.08, 0.5, 0.5);
    bx(g, 0.01, 0.08, 0.006, BLACK, -0.08, 0.53, 0.51);
    bx(g, 0.055, 0.01, 0.006, BLACK, -0.06, 0.5, 0.51);
    const m = new THREE.MeshBasicMaterial({ color: 0xff2010, fog: false }),
      led = new THREE.Group();
    if (HDR_OK) m.color.setRGB(3, 0.2, 0.1);
    put(led, ball(0.04, 10, 8), m, 0.13, 0.5, 0.5).castShadow = false;
    const h = spr(0xff2010, 3.4, 0.9);
    h.position.set(0.13, 0.5, 0.52);
    led.add(h);
    g.add(led);
    g.userData.led = led;
    return dyn(g);
  };
  // κασόνι ξέχειλο με γράμματα
  W.letters = (g, x, z, w, h) => {
    KIT.crate(g, w, h, w, MT.wood, x, h / 2, z);
    const n = 26;
    for (let i = 0; i < n; i++) bx(g, 0.24, 0.006, 0.165, W.envM || (W.envM = std(0xb8a888, 0.9)), x + (R() - 0.5) * (w - 0.24), h + 0.01 + R() * 0.07, z + (R() - 0.5) * (w - 0.24), (R() - 0.5) * 0.9, R() * 6.3, (R() - 0.5) * 0.9).castShadow = false;
  };
  return W;
})();
