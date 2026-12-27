// Τα τμήματα του εργαστηρίου: από άδεια αίθουσα γίνεται χώρος δουλειάς που κάποιος άφησε στη μέση.
//
//   κάτοψη (x δεξιά, z προς τα πάνω = βορράς)
//     ραφή, επισκευή     τάξη με κούκλες      βάψιμο             κασόνια
//     γραμμή που κυλά    ψηλά ράφια           ψηλά ράφια         απορρίμματα για τη φωτιά
//     πάγκος, ιμάντας    μεγάλο τραπέζι       κύριος διάδρομος   φούρνος
//     δέσιμο, ράντζο     αποθήκη (ράφια)      πόρτα (x = 9)      γραφείο εργοδηγού
//
// Ο κύριος διάδρομος (x = 9), ο δρόμος ως τον φούρνο και ο δρόμος δυτικά (z = -45,5) μένουν ανοιχτοί. Κάθε στέρεο πράγμα
// γράφει το εμπόδιό του δίπλα του (solid), και κάθε πέρασμα έχει πλάτος τουλάχιστον 1,3 μ. (tools/sim/body.test.js).
// Λίγες εντολές σχεδίασης: κούκλες και κεφάλια σε αντίγραφα, τα μικροπράγματα κάθε τμήματος ένα σχήμα.
{
  const { put, lathe, std, BLACK, STEEL } = PROPS,
    MT = KIT.mats(),
    C = WORKS.C,
    R = KIT.rnd(47),
    VM = WORKS.vmat(0.72, 0),
    // εμπόδιο: κέντρο, μισό πλάτος, μισό βάθος, ύψος (το 0,34 είναι το σώμα του παίκτη)
    solid = (x, z, hw, hd, h) => OB.push([x, z, hw + 0.34, hd + 0.34, 0, h || 9]),
    pick = (a) => a[Math.floor(R() * a.length)],
    group = (g, x, y, z, ry) => {
      const q = new THREE.Group();
      q.position.set(x, y, z);
      q.rotation.y = ry || 0;
      g.add(q);
      return q;
    },
    // λίγα τρίγωνα: είναι πολλά και μικρά
    ball = (g, r, m, x, y, z, sx, sy, sz) => put(g, new THREE.SphereGeometry(r, 9, 7), m, x, y, z).scale.set(sx || 1, sy || 1, sz || 1),
    rod = (g, r, h, m, x, y, z, rx, rz, r2) => put(g, new THREE.CylinderGeometry(r2 || r, r, h, 7), m, x, y, z, rx, 0, rz),
    box = (g, w, h, d, m, x, y, z, rx, ry, rz) => put(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz),
    // ξύλο με νερά: το ενώνει μόνο του το js/40-speed.js
    plank = (g, w, h, d, m, x, y, z) => boxUV(box(g, w, h, d, m, x, y, z), 1.4);
  // Αόρατος όγκος για την ακτίνα της κάμερας (js/09b-camera-walls.js): δεν μπαίνει μέσα σε γεμάτο ράφι ή μηχανή.
  const screen = (x, y, z, w, h, d) => {
    const o = box(scene, w, h, d, BLACK, x, y, z);
    o.castShadow = o.receiveShadow = false;
    o.layers.set(3);
  };
  const PALE = std(0x94866c, 0.75),
    SKIN = std(0x7d705d, 0.7),
    CRACK = std(0x2a211b, 0.9),
    CARD = [0x6b5236, 0x5c4630, 0x7a6143, 0x4c4336, 0x5a3228, 0x35423a].map((c) => std(c, 0.9)),
    RAGS = [0x5a2626, 0x2f3b4a, 0x6e6552, 0x3a4636, 0x4a3524, 0x59485a].map((c) => std(c, 0.95));

  // ---- Τα κομμάτια των κούκλων ----
  // κεφάλι: η αρχή του στον λαιμό, κοιτάζει προς το +z. Με μάτια που λείπουν, ή χωρίς πρόσωπο.
  const headGeo = (face) => {
      const g = new THREE.Group();
      put(g, new THREE.SphereGeometry(0.13, 12, 8), PALE, 0, 0.155, 0).scale.set(0.92, 1.08, 0.96);
      rod(g, 0.045, 0.06, SKIN, 0, 0.02, 0);
      put(g, new THREE.TorusGeometry(0.124, 0.0035, 3, 18), CRACK, 0, 0.17, -0.004, 0, Math.PI / 2 - 0.12, 0); // η ένωση των δύο μισών
      if (face) {
        [-1, 1].forEach((s) => ball(g, 0.027, BLACK, s * 0.045, 0.175, 0.103, 1, 1.15, 0.5));
        ball(g, 0.014, PALE, 0, 0.14, 0.126);
        box(g, 0.05, 0.007, 0.01, CRACK, 0, 0.095, 0.108);
        [-1, 1].forEach((s) => box(g, 0.004, 0.05, 0.01, CRACK, s * 0.026, 0.073, 0.095, 0.25, 0, 0)); // σαγόνι με κλωστές
      }
      return WORKS.bakeGeo(g);
    },
    limb = (g, r, L, x, y, z, rx, rz, foot) => {
      const q = new THREE.Group();
      q.position.set(x, y, z);
      q.rotation.set(rx || 0, 0, rz || 0);
      g.add(q);
      const S = (a, h, b, y) => put(q, new THREE.CylinderGeometry(b, a, h, 5, 1, true), SKIN, 0, y, 0),
        J = (k, m, y, z) => put(q, new THREE.SphereGeometry(r * k, 6, 4), m, 0, y, z);
      S(r * 0.85, L * 0.46, r, -L * 0.24);
      J(1.05, CRACK, -L * 0.5, 0);
      S(r * 0.7, L * 0.44, r * 0.85, -L * 0.74);
      if (foot) J(1.3, BLACK, -L, r * 0.8).scale.set(0.9, 0.75, 1.7);
      else J(1.05, PALE, -L, 0).scale.set(0.8, 1.25, 0.6);
    },
    // καθιστή, πόδια τεντωμένα μπροστά· η αρχή στο κάθισμα, ο λαιμός στο y = 0,44
    sitGeo = () => {
      const g = new THREE.Group();
      put(g, lathe([[0, 0], [0.17, 0], [0.165, 0.06], [0.1, 0.2], [0.105, 0.33], [0.06, 0.42], [0, 0.43]], 10), std(0x4a2622, 0.95));
      [-1, 1].forEach((s) => (limb(g, 0.038, 0.4, s * 0.115, 0.37, 0, -0.35, s * 0.22), limb(g, 0.05, 0.46, s * 0.08, 0.06, 0.08, -1.5, s * 0.1, 1)));
      return WORKS.bakeGeo(g);
    },
    // κρεμασμένη από γάντζο, χωρίς κεφάλι· η αρχή στον γάντζο
    hangGeo = () => {
      const g = new THREE.Group();
      rod(g, 0.008, 0.16, STEEL, 0, -0.08, 0);
      put(g, new THREE.TorusGeometry(0.03, 0.008, 4, 9, 4.6), STEEL, 0, 0.0, 0);
      put(g, lathe([[0, -0.56], [0.1, -0.54], [0.11, -0.44], [0.085, -0.32], [0.11, -0.22], [0.05, -0.15], [0, -0.14]], 12), SKIN);
      [-1, 1].forEach((s) => (limb(g, 0.034, 0.4, s * 0.125, -0.22, 0, 0, s * 0.08), limb(g, 0.045, 0.46, s * 0.055, -0.54, 0, s * 0.06, s * 0.03, 1)));
      return WORKS.bakeGeo(g);
    };
  const HEAD = [[], []], // [με μάτια, χωρίς πρόσωπο]: [x, y, z, στροφή, μέγεθος, κλίση x, κλίση z]
    SIT = [],
    HANG = [],
    o3 = new THREE.Object3D(),
    v3 = new THREE.Vector3(),
    place = (m, i, q) => {
      o3.position.set(q[0], q[1], q[2]);
      o3.rotation.set(q[5] || 0, q[3] || 0, q[6] || 0, "YXZ");
      o3.scale.setScalar(q[4] || 1);
      o3.updateMatrix();
      m.setMatrixAt(i, o3.matrix);
    },
    // πολλά αντίγραφα ενός σχήματος, με σωστά όρια για να κόβονται όταν δεν φαίνονται
    many = (geo, L) => {
      const m = new THREE.InstancedMesh(geo, VM, L.length),
        c = new THREE.Color(),
        b = new THREE.Box3();
      L.forEach((q, i) => {
        place(m, i, q);
        m.setColorAt(i, c.setScalar(0.6 + R() * 0.4));
        b.expandByPoint(v3.set(q[0], q[1], q[2]));
      });
      geo.boundingSphere = b.expandByScalar(1.2).getBoundingSphere(new THREE.Sphere());
      m.castShadow = m.receiveShadow = true;
      m.userData.dyn = true;
      scene.add(m);
      return m;
    };
  // ολόκληρη καθιστή κούκλα· γυρίζει το κεφάλι της, για όποιο πρέπει να κινηθεί
  const doll = (x, y, z, ry, s, face, tilt) => {
    SIT.push([x, y, z, ry, s]);
    const h = [x, y + 0.425 * s, z, ry, s, 0.05, tilt || 0];
    HEAD[face ? 0 : 1].push(h);
    return h;
  };
  // τα μικροπράγματα όλων των τμημάτων γίνονται δύο σχήματα: δυτικά (0) και ανατολικά (1)
  const LOT = [new THREE.Group(), new THREE.Group()],
    lot = (k, f) => f(LOT[k]);
  const carton = (g, x, y, z, w, h, d, ry) => {
      const q = group(g, x, y, z, ry),
        m = pick(CARD);
      box(q, w, h, d, m, 0, h / 2, 0);
      box(q, w + 0.012, 0.035, d + 0.012, CRACK, 0, h * 0.8, 0);
    },
    arm = (g, x, y, z, a, b, leg) => {
      const q = group(g, x, y, z, a);
      q.rotation.x = b;
      limb(q, leg ? 0.045 : 0.036, 0.42, 0, 0.2, 0, 0, 0, leg);
    },
    pot = (g, x, y, z, k) => {
      const m = k == null ? pick([C.red, C.blue, C.green, C.gold, C.cream]) : k;
      rod(g, 0.075, 0.16, MT.iron, x, y + 0.08, z);
      rod(g, 0.066, 0.012, m, x, y + 0.162, z);
      box(g, 0.018, 0.1, 0.02, m, x + 0.03, y + 0.11, z + 0.072);
    };

  // ==== Ψηλά ράφια ====
  // Διπλής όψης, 3 μ.: κόβουν τη ματιά και φτιάχνουν διαδρόμους. kinds: τι έχει κάθε σανίδα, από κάτω προς τα πάνω.
  const stack = (g, x, z, alongZ, kinds) => {
    const W = 2.4,
      q = group(scene, x, 0, z, alongZ ? Math.PI / 2 : 0),
      b = group(g, x, 0, z, alongZ ? Math.PI / 2 : 0),
      ca = alongZ ? 0 : 1;
    plank(q, W - 0.06, 2.95, 0.03, woodD, 0, 1.5, 0);
    [-1, 1].forEach((s) => plank(q, 0.06, 3.05, 0.7, woodM, s * (W / 2 - 0.03), 1.525, 0));
    const Y = [0.12, 0.88, 1.64, 2.34];
    Y.concat(2.98).forEach((y) => plank(q, W - 0.1, 0.045, 0.68, woodM, 0, y - 0.0225, 0));
    solid(x, z, alongZ ? 0.35 : W / 2, alongZ ? W / 2 : 0.35);
    screen(x, 1.6, z, alongZ ? 0.7 : W, 3.2, alongZ ? W : 0.7);
    // σημείο του ραφιού σε θέση του κόσμου (για όσα είναι αντίγραφα)
    const at = (u, d) => (ca ? [x + u, z + d] : [x + d, z - u]);
    [-1, 1].forEach((s) =>
      Y.forEach((y, i) => {
        const k0 = kinds[(i + (s > 0 ? 0 : 1)) % kinds.length],
          k = k0 === "doll" && y < 1.6 ? "head" : k0, // τα πόδια τους εξέχουν: μόνο πάνω από το ύψος του σώματος
          D = s * 0.19,
          yaw = (alongZ ? Math.PI / 2 : 0) + (s > 0 ? 0 : Math.PI);
        if (k === "box")
          for (let u = -1.08; u < 0.85; ) {
            const w = Math.min(0.26 + R() * 0.3, 1.13 - u),
              h = 0.2 + R() * 0.34;
            if (R() > 0.12) carton(b, u + w / 2, y, D, w, h, 0.22 + R() * 0.08, (R() - 0.5) * 0.12);
            u += w + 0.04;
          }
        else if (k === "head")
          for (let j = 0; j < 6; j++) {
            const p = at(-0.93 + j * 0.37, D);
            if (R() > 0.14) HEAD[R() < 0.45 ? 0 : 1].push([p[0], y, p[1], yaw + (R() - 0.5) * 0.35, 1.05]);
          }
        else if (k === "limb")
          [-0.75, 0, 0.75].forEach((u) => {
            box(b, 0.62, 0.16, 0.28, pick(CARD), u, y + 0.08, D);
            for (let j = 0; j < 4; j++) arm(b, u - 0.2 + j * 0.13, y + 0.2, D, R() * 3, (R() - 0.5) * 0.7, j % 2);
          });
        else if (k === "pot") for (let j = 0; j < 11; j++) R() > 0.2 && pot(b, -1.0 + j * 0.2, y + (0), D + (R() - 0.5) * 0.08);
        else if (k === "bolt")
          for (let j = 0; j < 9; j++) {
            const m = pick(RAGS);
            rod(b, 0.105, 0.31, m, -0.95 + j * 0.235, y + 0.105, D, Math.PI / 2);
            if (j < 8 && R() > 0.35) rod(b, 0.1, 0.3, pick(RAGS), -0.83 + j * 0.235, y + 0.29, D, Math.PI / 2);
          }
        else if (k === "doll")
          for (let j = 0; j < 3; j++) {
            const p = at(-0.75 + j * 0.75, D * 0.55);
            if (R() > 0.15) doll(p[0], y, p[1], yaw + (R() - 0.5) * 0.2, 0.8, R() < 0.6, (R() - 0.5) * 0.5);
          }
        else if (k === "toy")
          for (let j = 0; j < 4; j++) {
            const p = at(-0.84 + j * 0.56, D);
            if (R() > 0.2) WSHOP.toys.push([p[0], y, p[1], yaw + (R() - 0.5) * 0.9, 1.05 + R() * 0.35]);
          }
      }),
    );
    for (let u = -0.8; u < 0.9; u += 0.62) if (R() > 0.3) carton(b, u, 2.98, (R() - 0.5) * 0.1, 0.5, 0.25 + R() * 0.3, 0.5, (R() - 0.5) * 0.4);
  };

  // ==== Αποθήκη και δέσιμο (νοτιοδυτικά) ====
  lot(1, (g) => {
    stack(g, 5.6, -39.4, 1, ["box", "toy", "box", "box"]);
    stack(g, 5.6, -41.9, 1, ["box", "box", "head", "box"]);
    stack(g, 2.2, -39.4, 1, ["box", "box", "doll", "box"]);
    stack(g, 2.2, -41.9, 1, ["limb", "box", "box", "box"]);
  });
  lot(0, (g) => {
    stack(g, -1.2, -39.4, 1, ["box", "box", "toy", "box"]);
    stack(g, -1.2, -41.9, 1, ["box", "head", "box", "box"]);
    // καρότσι με δέματα, παρατημένο
    const t = group(g, -4.3, 0, -41.2, 0.12);
    box(t, 0.8, 0.06, 1.4, C.wood, 0, 0.3, 0);
    [-1, 1].forEach((a) => ([-1, 1].forEach((b) => put(t, new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), BLACK, a * 0.34, 0.11, b * 0.5, 0, 0, Math.PI / 2)), rod(t, 0.02, 0.85, MT.iron, a * 0.34, 0.72, 0.68)));
    rod(t, 0.02, 0.72, MT.iron, 0, 1.12, 0.68, 0, Math.PI / 2);
    carton(t, 0, 0.33, -0.3, 0.6, 0.42, 0.55, 0.1);
    carton(t, 0.05, 0.75, -0.28, 0.42, 0.28, 0.4, -0.2);
    carton(t, 0, 0.33, 0.35, 0.5, 0.3, 0.45, -0.1);
    solid(-4.3, -41.2, 0.48, 0.8, 1.1);
    // πάνω στον πάγκο: σπάγκος, ψαλίδι, χαρτιά
    [[-13.2, -40.2], [-13.0, -40.55]].forEach((q) => ball(g, 0.08, C.pad, q[0], 1.02, q[1]));
    [0.4, -0.4].forEach((a) => (box(g, 0.02, 0.012, 0.26, STEEL, -11.6 + a * 0.12, 0.965, -40.05, 0, a, 0), put(g, new THREE.TorusGeometry(0.035, 0.01, 4, 9), BLACK, -11.6 - a * 0.2, 0.965, -39.9, Math.PI / 2, 0, 0)));
    // το κρυφό ράντζο: φλιτζάνι, βιβλίο, ένα ζευγάρι μπότες, μια κούκλα στο μαξιλάρι
    box(g, 0.4, 0.42, 0.36, C.wood, -12.05, 0.21, -35.8);
    rod(g, 0.04, 0.09, C.cream, -12.1, 0.465, -35.8);
    box(g, 0.16, 0.04, 0.22, RAGS[0], -11.95, 0.44, -35.75, 0, 0.4, 0);
    [-0.09, 0.09].forEach((a) => (rod(g, 0.05, 0.24, BLACK, -10.2 + a, 0.12, -36.55), ball(g, 0.055, BLACK, -10.2 + a, 0.045, -36.62, 0.9, 0.8, 1.7)));
  });
  table(3.4, 0.95, 1.2, -12, 0, -40.4);
  solid(-12, -40.4, 1.7, 0.6);
  WORKS.stool(scene, -12.6, -41.55, 0.5);
  solid(-12.6, -41.55, 0.2, 0.2, 0.5);
  [[0, -10.9, 0.95, -40.4, 0.5, 0.4, 0.46], [1, -10.9, 1.35, -40.4, 0.34, 0.26, 0.34], [2, -12.3, 0.95, -40.5, 0.44, 0.22, 0.36], [1, -15.2, 0, -37.2, 0.95, 0.75, 0.9], [0, -15.15, 0.75, -37.2, 0.7, 0.6, 0.66], [2, -15.25, 1.35, -37.15, 0.46, 0.4, 0.44], [2, -16.4, 0, -37.0, 0.8, 0.55, 0.8]].forEach((q, i) =>
    WORKS.gift(scene, q[0], q[1], q[2], q[3], q[4], q[5], q[6], (R() - 0.5) * 0.4 + i * 0.05),
  );
  solid(-15.7, -37.1, 1.15, 0.55, 2);
  WORKS.roll(scene, 2, -12.6, 1.05, -40.7, 0.9, Math.PI / 2);
  WORKS.cot(LOT[0], -10.7, -35.75, Math.PI / 2, 0x3a2a24);
  solid(-10.9, -35.75, 1.35, 0.45, 0.5);
  KIT.crate(scene, 1.1, 1.1, 1.1, MT.wood, -8.4, 0.55, -36.0);
  KIT.crate(scene, 0.9, 0.9, 0.9, MT.wood, -8.45, 1.55, -36.05);
  KIT.crate(scene, 1.0, 0.8, 1.0, MT.wood, -8.4, 0.4, -37.1);
  solid(-8.4, -36.0, 0.55, 0.55);
  solid(-8.4, -37.1, 0.5, 0.5, 0.8);

  // ==== Γραμμή παραγωγής (δυτικά) ====
  // Ο πρώτος ιμάντας στέκει. Ο δεύτερος κυλά ακόμη, αργά, με κούκλες που δεν τις περιμένει κανείς.
  const LINE = { x0: -13.7, x1: -6.3, z: -57.5, y: 0.92, n: 6, u: 0, map: WORKS.belt(scene, 7.6, 1.2, 0.9, -10, -57.5, true), s: [], h: [] };
  lot(0, (g) => {
    // τα δύο στόμια: από το σκοτάδι στο σκοτάδι
    [LINE.x0, LINE.x1].forEach((x, i) => {
      const s = i ? 1 : -1;
      [-0.72, 0.72].forEach((d) => box(g, 1.2, 2.0, 0.1, MT.green, x, 1.0, LINE.z + d));
      box(g, 1.24, 0.12, 1.6, MT.green, x, 2.04, LINE.z);
      box(g, 0.08, 2.0, 1.44, MT.green, x + s * 0.56, 1.0, LINE.z);
      box(g, 0.05, 1.2, 1.36, BLACK, x + s * 0.3, 1.45, LINE.z);
      box(g, 0.05, 0.62, 1.44, MT.green, x - s * 0.58, 0.31, LINE.z);
      for (let k = 0; k < 7; k++) box(g, 0.02, 0.44, 0.17, BLACK, x - s * 0.58, 1.76, LINE.z - 0.57 + k * 0.19, 0, 0, (R() - 0.5) * 0.12);
      put(g, new THREE.CylinderGeometry(0.14, 0.14, 0.7, 10), MT.rust, x + s * 0.2, 2.42, LINE.z);
    });
    // πάγκος συναρμολόγησης: άκρα στη σειρά, κεφάλια που περιμένουν σώμα
    for (let i = 0; i < 9; i++) arm(g, -12.7 + i * 0.26, 0.99, -54.3, 0, Math.PI / 2 + (R() - 0.5) * 0.1, i > 4);
    [-9.6, -8.6].forEach((x) => (box(g, 0.7, 0.14, 0.5, CARD[1], x, 1.02, -54.2), box(g, 0.62, 0.02, 0.42, CRACK, x, 1.092, -54.2)));
    for (let i = 0; i < 26; i++) ball(g, 0.026, i % 5 ? C.cream : BLACK, -9.85 + (i % 9) * 0.06 + R() * 0.02, 1.115, -54.35 + Math.floor(i / 9) * 0.1);
    for (let i = 0; i < 4; i++) arm(g, -8.8 + i * 0.13, 1.12, -54.2, R(), Math.PI / 2 - 0.2, 0);
    // ράγα με γάντζους πάνω από τον πρώτο ιμάντα
    box(g, 9.4, 0.09, 0.07, MT.iron, -10, 2.98, -50);
    [-14.4, -10, -5.6].forEach((x) => rod(g, 0.018, 1.7, MT.iron, x, 3.86, -50));
  });
  [LINE.x0, LINE.x1].forEach((x) => screen(x, 1.05, LINE.z, 1.24, 2.1, 1.6));
  solid(-10, LINE.z, 4.32, 0.8); // ένα ίσιο κουτί: σε εσοχή ανάμεσα στα στόμια θα πηγαινοερχόταν όποιος κυνηγά
  table(5, 0.95, 1.2, -10.5, 0, -54);
  solid(-10.5, -54, 2.5, 0.6);
  [-12.2, -10.4, -8.7].forEach((x, i) => {
    WORKS.stool(scene, x, -52.95 + (i === 1 ? 0.12 : 0), 0.5);
    solid(x, -52.95, 0.22, 0.22, 0.5);
  });
  [-11.0, -10.6, -10.2].forEach((x, i) => HEAD[i % 2].push([x, 0.95, -53.75, 0.2 - i * 0.3, 1, 0, i === 2 ? 1.3 : 0]));
  [-13.6, -12.5, -11.4, -9.2, -8.1, -6.4].forEach((x, i) => HANG.push([x, 2.92, -50, 1.57 + (R() - 0.5) * 0.8, 1.05]));
  for (let i = 0; i < LINE.n; i++) {
    LINE.s.push(SIT.length);
    LINE.h.push(i % 3 === 1 ? -1 : HEAD[1].length); // σε μερικές δεν πρόλαβαν να βάλουν κεφάλι
    SIT.push([0, LINE.y, LINE.z, 0, 0.95]);
    if (i % 3 !== 1) HEAD[1].push([0, 0, 0, 0, 0.95]);
  }

  // ==== Ψηλά ράφια στη μέση, τάξη με κούκλες πίσω τους ====
  const WATCH_ME = []; // κεφάλια που γυρίζουν όταν δεν τα κοιτάς
  lot(0, (g) => {
    stack(g, -1.85, -56.6, 0, ["box", "doll", "toy", "box"]);
    stack(g, 0.6, -56.6, 0, ["limb", "head", "box", "box"]);
    // μικρές καρέκλες, όλες στραμμένες προς όποιον έρχεται· μία λείπει από τη σειρά της
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 4; c++) {
        const x = -2.05 + c * 1.1 + (r % 2) * 0.12,
          z = -62.3 - r * 1.15,
          gone = r === 0 && c === 2,
          q = group(g, x + (gone ? 0.15 : 0), gone ? 0.17 : 0, z + (gone ? 0.2 : 0), gone ? 0.7 : (R() - 0.5) * 0.12);
        if (gone) q.rotation.z = Math.PI / 2;
        box(q, 0.4, 0.035, 0.38, C.wood, 0, 0.36, 0);
        [-1, 1].forEach((a) => (rod(q, 0.018, 0.36, C.wood, a * 0.17, 0.18, 0.16), rod(q, 0.018, 0.8, C.wood, a * 0.17, 0.4, -0.17)));
        [0.55, 0.74].forEach((y) => box(q, 0.34, 0.05, 0.02, C.wood, 0, y, -0.17));
        if (gone) continue;
        const h = doll(x, 0.38, z, 0, 1.05, (r + c) % 3 === 0, r === 1 && c === 1 ? 0.5 : (R() - 0.5) * 0.16);
        if ((r === 0 && c === 1) || (r === 2 && c === 3)) WATCH_ME.push(h);
      }
  });
  solid(-0.35, -63.45, 2.0, 1.5);

  // ==== Βάψιμο (βόρεια, στο τέλος του κύριου διαδρόμου) ====
  lot(1, (g) => {
    stack(g, 5.6, -58.7, 1, ["pot", "box", "toy", "box"]);
    stack(g, 5.6, -61.2, 1, ["pot", "pot", "head", "box"]);
    // σανίδα με καρφιά: κεφάλια που στεγνώνουν, από το άβαφο ως το τελειωμένο
    box(g, 2.6, 0.06, 0.75, C.wood, 6, 0.85, -65);
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => rod(g, 0.035, 0.84, C.wood, 6 + a * 1.18, 0.42, -65 + b * 0.3)));
    for (let i = 0; i < 12; i++) {
      const x = 4.95 + (i % 6) * 0.42,
        z = -65.18 + Math.floor(i / 6) * 0.36;
      rod(g, 0.012, 0.2, C.wood, x, 0.97, z);
      if (i !== 8) HEAD[i % 6 > 2 ? 0 : 1].push([x, 1.03, z, 0.25 + (R() - 0.5) * 0.3, 0.95]);
      else ball(g, 0.02, C.red, x, 0.89, z);
    }
    // στοίβα κουτιά μπογιάς ανάμεσα στους πάγκους
    [6, 5, 4, 2].forEach((n, r) => {
      for (let i = 0; i < n; i++) rod(g, 0.115, 0.23, MT.iron, 6 + (i - (n - 1) / 2) * 0.25, 0.115 + r * 0.235, -69.35), rod(g, 0.1, 0.012, pick([C.red, C.blue, C.gold, C.green]), 6 + (i - (n - 1) / 2) * 0.25, 0.236 + r * 0.235, -69.35);
    });
    // περιστρεφόμενη βάση με ένα μεγάλο κεφάλι, μισοβαμμένο
    rod(g, 0.24, 0.05, C.wood, 11, 0.78, -65.4);
    rod(g, 0.05, 0.74, MT.iron, 11, 0.38, -65.4);
    rod(g, 0.24, 0.04, MT.iron, 11, 0.02, -65.4);
    ball(g, 0.055, C.red, 11.11, 1.225, -65.13, 1, 1, 0.4);
    [[10.4, -65.0, C.red], [10.55, -65.75, C.cream], [11.5, -65.9, C.blue]].forEach((q) => pot(g, q[0], 0, q[1], q[2]));
  });
  solid(6, -65, 1.3, 0.38);
  solid(6, -69.35, 0.75, 0.2);
  solid(11, -65.4, 0.28, 0.28);
  HEAD[0].push([11, 0.8, -65.4, 0.4, 2.3]);

  // ==== Ραφή και επισκευή (βορειοδυτικά) ====
  lot(0, (g) => {
    stack(g, -7.4, -62.6, 1, ["bolt", "bolt", "doll", "bolt"]);
    stack(g, -7.4, -65.1, 1, ["bolt", "limb", "bolt", "box"]);
    // δύο ραπτομηχανές
    [-14.7, -12.4].forEach((x, i) => {
      const s = group(g, x, 0.85, -62.3, i ? 0.15 : -0.1);
      box(s, 0.44, 0.05, 0.18, BLACK, 0, 0.025, 0);
      rod(s, 0.045, 0.22, BLACK, 0.14, 0.15, 0);
      rod(s, 0.034, 0.32, BLACK, 0, 0.27, 0, 0, Math.PI / 2);
      box(s, 0.05, 0.14, 0.055, BLACK, -0.15, 0.22, 0);
      put(s, new THREE.TorusGeometry(0.062, 0.011, 5, 14), STEEL, 0.19, 0.27, 0, 0, Math.PI / 2, 0);
      [0.03, 0.08].forEach((u) => rod(s, 0.013, 0.05, RAGS[i], u, 0.32, 0));
      box(g, 0.5, 0.02, 0.34, RAGS[i * 3], x - 0.36, 0.865, -62.25, 0, 0.3, 0);
    });
    // σωροί από κουρέλια
    [[-16.2, -60.2, 0], [-9.6, -66.6, 3], [-11.3, -61.5, 1]].forEach((q) => {
      for (let i = 0; i < 5; i++) ball(g, 0.24, RAGS[(q[2] + i) % 6], q[0] + (R() - 0.5) * 0.4, 0.07 + i * 0.035, q[1] + (R() - 0.5) * 0.4, 1.1, 0.42, 0.9);
    });
    // κούκλες ραψίματος σε ανθρώπινο ύψος: από μακριά μοιάζουν με ανθρώπους που στέκονται
    [[-9.9, -63.7, 0.5, 1], [-10.6, -64.8, 0.9, 3]].forEach((q) => {
      const m = group(g, q[0], 0, q[1], q[2]);
      put(m, lathe([[0, 0], [0.2, 0], [0.19, 0.03], [0.03, 0.07], [0.025, 0.85]], 10), C.wood);
      put(m, lathe([[0.27, 0.72], [0.17, 1.02], [0.14, 1.12], [0.18, 1.34], [0.17, 1.44], [0.06, 1.5], [0.05, 1.58], [0, 1.6]], 14), RAGS[q[3]]).scale.z = 0.72;
      solid(q[0], q[1], 0.25, 0.25);
    });
    // καλάθι με άκρα για επισκευή
    put(g, new THREE.CylinderGeometry(0.42, 0.34, 0.6, 12, 1, true), C.wood, -17.3, 0.3, -64.2);
    put(g, new THREE.CylinderGeometry(0.4, 0.4, 0.02, 12), CRACK, -17.3, 0.48, -64.2);
    for (let i = 0; i < 9; i++) arm(g, -17.3 + (R() - 0.5) * 0.45, 0.58 + R() * 0.12, -64.2 + (R() - 0.5) * 0.45, R() * 6, (R() - 0.5) * 1.6, i % 2);
  });
  table(3.6, 0.85, 1.1, -13.6, 0, -62.4);
  solid(-13.6, -62.4, 1.8, 0.55);
  solid(-17.3, -64.2, 0.42, 0.42, 0.7);
  [-14.7, -12.4].forEach((x) => (WORKS.stool(scene, x, -63.35, 0.5), solid(x, -63.35, 0.2, 0.2, 0.5)));
  // η ασθενής: μισοραμμένη, ξαπλωμένη στη μέση του πάγκου
  SIT.push([-13.45, 0.98, -62.62, 1.57, 1.25, -1.45, 0]);
  HEAD[0].push([-13.95, 0.97, -62.1, 0.5, 1.25, -1.2, 0]);

  // ==== Απορρίμματα για τη φωτιά (δίπλα στον φούρνο) και κασόνια ====
  const bin = (x, z, ry) => {
    const q = group(scene, x, 0, z, ry);
    [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => (plank(q, 1.2, 0.24, 0.04, woodM, 0, 0.14 + i * 0.27, s * 0.43), plank(q, 0.04, 0.24, 0.84, woodM, s * 0.58, 0.14 + i * 0.27, 0))));
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => plank(q, 0.07, 0.86, 0.07, woodD, a * 0.56, 0.43, b * 0.4)));
    solid(x, z, 0.64, 0.5, 1.05);
  };
  lot(1, (g) => {
    stack(g, 12.4, -59.0, 1, ["box", "toy", "pot", "box"]);
    stack(g, 12.4, -61.5, 1, ["box", "box", "doll", "box"]);
    [[16.5, -56.5], [18.4, -56.7]].forEach((q, k) => {
      box(g, 1.1, 0.02, 0.8, CRACK, q[0], 0.55, q[1]);
      for (let i = 0; i < 13; i++) arm(g, q[0] + (R() - 0.5) * 0.85, 0.66 + R() * 0.22, q[1] + (R() - 0.5) * 0.55, R() * 6, (R() - 0.5) * 2, i % 2);
      for (let i = 0; i < 4; i++) HEAD[(i + k) % 2].push([q[0] - 0.36 + i * 0.24, 0.68 + R() * 0.12, q[1] + (R() - 0.5) * 0.4, R() * 6, 1, (R() - 0.5) * 2, R() - 0.5]);
    });
    // ξύλα για τον φούρνο
    [5, 4, 3, 2].forEach((n, r) => {
      for (let i = 0; i < n; i++) rod(g, 0.13, 1.3, i % 2 ? C.wood : CARD[1], 18.5, 0.13 + r * 0.225, -59.1 + (i - (n - 1) / 2) * 0.262, 0, Math.PI / 2);
    });
    // το χέρι που βγαίνει από το κασόνι
    arm(g, 15.0, 1.95, -65.3, 0.1, 0.5, 0);
  });
  bin(16.5, -56.5, 0);
  bin(18.4, -56.7, 0);
  solid(18.5, -59.1, 0.68, 0.7, 1);
  // το πορτάκι, τα σίδερα και τα ξύλα του φούρνου ως τον τοίχο
  solid(18.4, -53.5, 0.95, 0.4);
  solid(18.9, -50.45, 0.55, 0.3, 0.6);
  KIT.crate(scene, 1.35, 1.2, 1.35, MT.wood, 15.3, 0.6, -66);
  KIT.crate(scene, 1.05, 0.95, 1.05, MT.wood, 15.25, 1.68, -65.95);
  solid(15.3, -66, 0.68, 0.68);

  // ==== Γραφείο του εργοδηγού (νοτιοανατολικά) ====
  // Χαμηλό χώρισμα με κάγκελα χωρίς τζάμια: από την πόρτα φαίνεται κάποιος να κάθεται στο φως της λάμπας.
  const wallLow = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0),
      q = group(scene, (x0 + x1) / 2, 0, (z0 + z1) / 2, x0 === x1 ? Math.PI / 2 : 0),
      n = Math.max(2, Math.round(L / 1.1));
    plank(q, L, 1.0, 0.07, woodD, 0, 0.5, 0);
    plank(q, L, 0.06, 0.16, woodM, 0, 1.03, 0);
    plank(q, L, 0.1, 0.12, woodM, 0, 2.4, 0);
    plank(q, L, 0.04, 0.05, woodD, 0, 1.75, 0);
    for (let i = 0; i <= n; i++) plank(q, 0.08, i % n ? 1.4 : 2.45, 0.1, woodD, -L / 2 + (L * i) / n, i % n ? 1.75 : 1.22, 0);
    solid((x0 + x1) / 2, (z0 + z1) / 2, x0 === x1 ? 0.08 : L / 2, x0 === x1 ? L / 2 : 0.08);
  };
  wallLow(12.6, -42.3, 12.6, -35.2);
  wallLow(12.6, -42.3, 14.5, -42.3);
  wallLow(16.4, -42.3, 19.0, -42.3);
  table(2.0, 0.85, 0.95, 14.0, 0, -38.7);
  solid(14.0, -38.7, 1.0, 0.48);
  WORKS.locker(LOT[1], 18.2, -35.6, Math.PI, true);
  solid(18.0, -35.75, 0.8, 0.45);
  const BOSS = doll(14.0, 0.56, -37.45, Math.PI, 1.55, true, 0.12);
  WATCH_ME.push(BOSS);
  solid(14.0, -37.45, 0.36, 0.4);
  lot(1, (g) => {
    // η πολυθρόνα του
    box(g, 0.66, 0.08, 0.62, C.wood, 14, 0.51, -37.4);
    box(g, 0.66, 1.0, 0.06, C.wood, 14, 1.0, -37.06);
    [-1, 1].forEach((a) => (box(g, 0.05, 0.05, 0.56, C.wood, 14 + a * 0.33, 0.8, -37.4), [-1, 1].forEach((b) => rod(g, 0.03, 0.5, C.wood, 14 + a * 0.28, 0.25, -37.4 + b * 0.26))));
    // στο γραφείο: στοίβες χαρτιά, φλιτζάνι, κουδούνι, λάμπα με πράσινο καπέλο
    [[13.3, -38.75, 0.16], [13.65, -38.95, 0.05], [14.55, -38.9, 0.09]].forEach((q) => box(g, 0.24, q[2], 0.32, C.cream, q[0], 0.85 + q[2] / 2, q[1], 0, (R() - 0.5) * 0.5, 0));
    rod(g, 0.04, 0.09, C.cream, 14.35, 0.895, -38.5);
    put(g, lathe([[0.06, 0], [0.055, 0.03], [0.02, 0.06], [0, 0.065]], 10), MT.brass, 13.9, 0.85, -38.95);
    rod(g, 0.09, 0.03, MT.brass, 14.75, 0.865, -38.55);
    rod(g, 0.012, 0.34, MT.brass, 14.75, 1.03, -38.55);
    put(g, lathe([[0.15, 0], [0.13, 0.05], [0.04, 0.1], [0, 0.1]], 12), MT.green, 14.75, 1.17, -38.55);
    // παλτά και ποδιές στα καρφιά, σαν σειρά από πλάτες
    box(g, 1.5, 0.1, 0.03, C.wood, 16.3, 1.78, -35.36);
    [0, 1, 2].forEach((i) => {
      const x = 15.8 + i * 0.48;
      rod(g, 0.012, 0.1, MT.brass, x, 1.76, -35.42, Math.PI / 2);
      put(g, lathe([[0.2, 0.72], [0.17, 1.2], [0.16, 1.5], [0.05, 1.68], [0, 1.7]], 10), RAGS[[1, 4, 3][i]], x, 0, -35.5).scale.z = 0.45;
      [-1, 1].forEach((s) => rod(g, 0.05, 0.62, RAGS[[1, 4, 3][i]], x + s * 0.18, 1.2, -35.48, 0, s * 0.12));
    });
    // θυρίδες με καρτέλες
    box(g, 1.3, 1.0, 0.05, C.wood, 13.9, 1.75, -35.36);
    for (let i = 0; i < 24; i++) (box(g, 0.13, 0.16, 0.03, CRACK, 13.35 + (i % 8) * 0.157, 1.42 + Math.floor(i / 8) * 0.3, -35.4), R() > 0.4 && box(g, 0.09, 0.13, 0.02, C.cream, 13.35 + (i % 8) * 0.157, 1.47 + Math.floor(i / 8) * 0.3, -35.42));
    // ρολόι τοίχου σταματημένο: μόνο χαρακιές, χωρίς αριθμούς
    put(g, new THREE.CylinderGeometry(0.26, 0.26, 0.06, 20), C.wood, 15.15, 2.75, -35.38, Math.PI / 2);
    put(g, new THREE.CylinderGeometry(0.22, 0.22, 0.02, 20), C.cream, 15.15, 2.75, -35.42, Math.PI / 2);
    for (let i = 0; i < 12; i++) box(g, 0.012, 0.045, 0.01, BLACK, 15.15 + Math.sin(i * 0.5236) * 0.18, 2.75 + Math.cos(i * 0.5236) * 0.18, -35.435, 0, 0, -i * 0.5236);
    [[0.1, 0.5], [0.16, 0.06]].forEach((q) => box(g, 0.016, q[0], 0.01, BLACK, 15.15 + Math.sin(q[1]) * q[0] * 0.5, 2.75 + Math.cos(q[1]) * q[0] * 0.5, -35.44, 0, 0, -q[1]));
  });
  {
    const b = put(scene, new THREE.SphereGeometry(0.045, 9, 7), MT.bulb, 14.75, 1.17, -38.55);
    b.castShadow = false;
  }

  // ==== Κολόνες που κρατούν τη στέγη ====
  // κάτω από τα δοκάρια, και ποτέ μισό μέτρο από κάτι άλλο: εκεί θα σφήνωνε όποιος κυνηγά
  [[5, -49], [-4, -49], [-5, -63], [5.45, -62.95], [15, -63], [-16.2, -56]].forEach((q) => {
    const k = group(scene, q[0], 0, q[1]);
    plank(k, 0.26, 4.5, 0.26, woodD, 0, 2.25, 0);
    plank(k, 0.36, 0.3, 0.36, woodD, 0, 0.15, 0);
    [-1, 1].forEach((s) => (plank(k, 0.12, 0.95, 0.12, woodD, 0, 4.15, s * 0.36).rotation.x = s * 0.78));
    solid(q[0], q[1], 0.18, 0.18);
  });
  // σχοινιά με άπλυτες στολές κούκλας και αλυσίδες ανάμεσα στις κολόνες
  lot(0, (g) => {
    [[-4, -49.2, -55.9], [5, -49.2, -57]].forEach((q, j) => {
      const L = Math.abs(q[2] - q[1]),
        sag = (u) => 4.05 - 0.35 * (1 - (2 * u - 1) * (2 * u - 1));
      for (let i = 0; i < 8; i++) {
        const a = i / 8,
          b = (i + 1) / 8,
          h = sag(b) - sag(a);
        rod(g, 0.007, Math.hypot(L / 8, h), CRACK, q[0], (sag(a) + sag(b)) / 2, q[1] - L * (a + b) / 2, -Math.PI / 2 + Math.atan2(h, L / 8));
      }
      for (let i = 0; i < 6; i++) {
        const u = 0.12 + i * 0.15,
          m = RAGS[(i + j) % 6];
        if (i === 3 - j) continue;
        const t = put(g, lathe([[0.2, -0.62], [0.12, -0.28], [0.13, -0.05], [0.05, 0]], 8), m, q[0], sag(u), q[1] - L * u, 0, Math.PI / 2 + (R() - 0.5) * 0.5, 0);
        t.scale.z = 0.35;
      }
    });
  });

  // ==== Δείγματα σε μέγεθος ανθρώπου, δίπλα στον δρόμο προς τα δυτικά ====
  WSHOP.toys.push([1.9, 0, -48.1, 2.95, 5.2, 5], [-1.6, 0, -47.9, 0.35, 4.8, 4]);
  solid(1.9, -48.1, 1.15, 0.42);
  solid(-1.72, -48.15, 0.58, 0.72); // μαζί με το ανοιχτό καπάκι του
  lot(0, (g) => {
    // παλέτα με δέματα που δεν έφυγαν ποτέ
    [-0.45, 0, 0.45].forEach((x) => box(g, 0.1, 0.1, 0.85, C.wood, -11.6 + x, 0.05, -43.7));
    [-0.3, 0, 0.3].forEach((z) => box(g, 1.2, 0.03, 0.24, C.wood, -11.6, 0.115, -43.7 + z));
    [[-0.28, 0.13, 0.56, 0.5, 0.7], [0.3, 0.13, 0.5, 0.36, 0.74], [-0.2, 0.63, 0.46, 0.3, 0.5], [0.32, 0.49, 0.42, 0.3, 0.44]].forEach((q) => carton(g, -11.6 + q[0], q[1], -43.7, q[2], q[3], q[4], (R() - 0.5) * 0.16));
  });
  solid(-11.6, -43.7, 0.62, 0.44, 1.1);

  // ==== Σακιά με γράμματα στον δρόμο προς τον φούρνο: όσα πρόλαβαν να κάψουν λείπουν ====
  lot(1, (g) => {
    const sack = (x, y, z, h, a, lean) => {
      const q = group(g, x, y, z, a);
      q.rotation.z = lean || 0;
      put(q, lathe([[0, 0], [0.27, 0.01], [0.33, 0.16], [0.31, 0.42], [0.2, 0.62], [0.1, 0.7], [0.15, 0.8], [0.13, 0.81]].map((p) => [p[0], p[1] * h]), 11), RAGS[lean ? 4 : 2]).scale.z = 0.85;
      put(q, new THREE.TorusGeometry(0.105, 0.016, 4, 10), CRACK, 0, 0.7 * h, 0, Math.PI / 2);
    };
    [[12.7, -47.2, 1.15], [13.4, -47.0, 1.35], [13.95, -47.45, 1.1], [13.2, -47.75, 0.95]].forEach((q, i) => sack(q[0], 0, q[1], q[2], i));
    // καρότσι με τα τελευταία
    box(g, 0.8, 0.06, 1.4, C.wood, 6.7, 0.3, -51.6);
    [-1, 1].forEach((a) => ([-1, 1].forEach((b) => put(g, new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), BLACK, 6.7 + a * 0.34, 0.11, -51.6 + b * 0.5, 0, 0, Math.PI / 2)), rod(g, 0.02, 0.85, MT.iron, 6.7 + a * 0.34, 0.72, -52.28)));
    rod(g, 0.02, 0.72, MT.iron, 6.7, 1.12, -52.28, 0, Math.PI / 2);
    sack(6.65, 0.33, -51.95, 1.1, 0.4);
    sack(6.8, 0.33, -51.3, 0.95, 1.4);
    // φάκελοι που έπεσαν στον δρόμο
    for (let i = 0; i < 34; i++) {
      const u = Math.pow(R(), 0.7);
      box(g, 0.2, 0.008, 0.13, C.cream, 12.6 + u * 4.2 + (R() - 0.5) * 0.7, 0.026 + i * 0.0006, -48.2 - u * 3.2 + (R() - 0.5) * 1.3, 0, R() * 6.3, 0);
    }
  });
  solid(13.3, -47.35, 1.0, 0.72, 1.1);
  solid(6.7, -51.6, 0.46, 0.76, 1.2);

  // ==== Μαριονέτες πάνω από την αποθήκη ====
  // Κρέμονται ψηλά, ανάμεσα στα δοκάρια· το κεφάλι τους σκύβει προς τον διάδρομο.
  lot(1, (g) =>
    [[3.9, -40.6, 1.2], [0.5, -41.6, -0.6], [7.2, -56.2, 2.6], [-4.6, -55, 0.4], [3.2, -59.6, 2.2]].forEach((q) => {
      HANG.push([q[0], 3.72, q[1], q[2], 1.1]);
      HEAD[1].push([q[0], 3.5, q[1], q[2], 1.05, 0.55, 0.2]);
      [-1, 1].forEach((s) => rod(g, 0.004, 1.1, C.cream, q[0] + s * 0.18 * Math.cos(q[2]), 4.05, q[1] - s * 0.18 * Math.sin(q[2])));
      rod(g, 0.006, 0.8, C.cream, q[0], 4.1, q[1]);
      box(g, 0.5, 0.03, 0.05, C.wood, q[0], 4.5, q[1], 0, q[2], 0);
    }),
  );

  // ==== Πάτωμα: πατημένος δρόμος ως τον φούρνο, μπογιές, πριονίδι ====
  {
    const X = (x) => ((x + 20) / 40) * 1024,
      Z = (z) => ((z + 70) / 35) * 1024,
      m = PROPS.canvas(1024, 1024, (x) => {
        const blot = (a, b, r, c, al) => {
          const g = x.createRadialGradient(X(a), Z(b), 0, X(a), Z(b), r);
          g.addColorStop(0, "rgba(" + c + "," + al + ")");
          g.addColorStop(1, "rgba(" + c + ",0)");
          x.fillStyle = g;
          x.fillRect(X(a) - r, Z(b) - r, r * 2, r * 2);
        };
        for (let i = 0; i < 150; i++) blot(-20 + R() * 40, -70 + R() * 35, 20 + R() * 70, "14,9,6", 0.1 + R() * 0.22);
        // σκουραίνει κάτω από κάθε έπιπλο
        OB.forEach((o) => {
          if (o[4] || o[1] > ZN || o[1] < -70 || o[5] < 0.5) return;
          x.fillStyle = "rgba(8,5,3,.2)";
          [0, 3, 6].forEach((e) => x.fillRect(X(o[0] - o[2] + 0.2) - e, Z(o[1] - o[3] + 0.2) - e, ((o[2] - 0.2) * 2 * 1024) / 40 + e * 2, ((o[3] - 0.2) * 2 * 1024) / 35 + e * 2));
        });
        // καπνιά και ίχνη από κάτι που το έσερναν στη φωτιά
        for (let i = 0; i < 60; i++) blot(18 - R() * R() * 6, -52 + (R() - 0.5) * 3.4, 12 + R() * 34, "4,3,3", 0.28);
        x.lineCap = "round";
        for (let i = 0; i < 22; i++) {
          x.strokeStyle = "rgba(14,9,6," + (0.07 + R() * 0.12) + ")";
          x.lineWidth = 1 + R() * 3;
          x.setLineDash([20 + R() * 90, 10 + R() * 60]); // διακόπτονται: κάτι βαρύ, που αντιστεκόταν
          const a = (R() - 0.5) * 1.5;
          x.beginPath();
          x.moveTo(X(9 + a), Z(-38 - R() * 5));
          x.quadraticCurveTo(X(9.3 + a), Z(-50.5 + a), X(17), Z(-52 + a));
          x.stroke();
        }
        x.setLineDash([]);
        // μπογιές
        ["110,26,22", "36,62,96", "134,100,34", "44,74,52", "150,138,112"].forEach((c, k) => {
          for (let i = 0; i < 26; i++) {
            const a = 8.4 + (R() - 0.5) * 9,
              b = -65.6 + (R() - 0.5) * 6,
              r = 1 + R() * R() * 8;
            x.fillStyle = "rgba(" + c + ",.75)";
            x.beginPath();
            x.ellipse(X(a), Z(b), r, r * (0.7 + R() * 0.5), k, 0, 6.3);
            x.fill();
          }
        });
        // πριονίδι γύρω από τους πάγκους
        [[-10.5, -53, 3.4], [2, -67.6, 3], [-6, -67.6, 3], [-12, -39.4, 2.4]].forEach((q) => {
          for (let i = 0; i < 420; i++) {
            x.fillStyle = "rgba(168,132,84," + (0.2 + R() * 0.4) + ")";
            x.fillRect(X(q[0] + (R() + R() - 1) * q[2]), Z(q[1] + (R() + R() - 1) * 1.3), 1 + R() * 2, 1 + R() * 2);
          }
        });
      }, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      f = put(scene, new THREE.PlaneGeometry(39.8, 34.8), m, 0, 0.018, -52.5, -Math.PI / 2);
    f.castShadow = false;
  }

  // ==== Παιχνίδια πεσμένα στο πάτωμα ====
  // Μόνο δίπλα σε έπιπλα, ποτέ μέσα τους ή στη μέση ενός περάσματος. Τα προσπερνάς ή τα πηδάς.
  {
    const S = OB.filter((o) => !o[4] && o[1] < ZN && o[1] > -70),
      gap = (x, z) => Math.min(...S.map((o) => Math.max(Math.abs(x - o[0]) - o[2], Math.abs(z - o[1]) - o[3])));
    for (let i = 0, n = 0; i < 900 && n < 24; i++) {
      const x = -18 + R() * 36,
        z = -68 + R() * 31,
        d = gap(x, z);
      if (d < -0.15 || d > -0.04 || // κολλητά στο έπιπλο: ο παίκτης σπρώχνεται πάντα προς τα έξω
         Math.abs(x - 9) < 1.7 || Math.abs(z + 45.5) < 1.6 || (x > 10 && z > -55.4 && z < -47) || (x < -14.2 && z > -60) || Math.hypot(x, z + 69) < 1.8 || Math.hypot(x + 5.8, z + 36) < 1.9) continue;
      WSHOP.toys.push([x, 0.02, z, R() * 6.3, 0.95 + R() * 0.3]);
      OB.push([x, z, 0.34, 0.34, 0, 0.45]);
      n++;
    }
  }
  WORKS.toys(WSHOP.toys);
  LOT.forEach((g) => {
    // το σχήμα κρατά μόνο χρώματα: όσα είχαν ζωγραφιστή υφή παίρνουν ένα θαμπό υφασμάτινο
    g.traverse((o) => o.isMesh && o.material.map && o.material.color.r > 0.95 && (o.material = RAGS[2]));
    scene.add(WORKS.bake(g, VM));
  });
  const mSit = many(sitGeo(), SIT),
    mHead = HEAD.map((L, k) => many(headGeo(!k), L));
  many(hangGeo(), HANG).castShadow = false; // κρέμονται ψηλά: η σκιά τους δεν φαίνεται

  // ==== Λάμπες: νησιά από φως, σκοτάδι ανάμεσα ====
  // [x, y, z, ένταση, τρεμόπαιγμα]. Τα φώτα είναι «ιδεατά» (LIGHTS, js/01-core.js): οι πραγματικές λάμπες μένουν οκτώ.
  const LAMP = [
    [9, 3.7, -44.6, 1.15, 0],
    [-2.6, 3.7, -45.4, 0.8, 0.5],
    [-11.5, 3.7, -45.6, 0.95, 0],
    [-10.4, 3.5, -55.7, 0.95, 0],
    [9, 3.7, -57.6, 0.9, 0],
    [10.6, 3.2, -66.4, 1.0, 0],
    [-13.6, 3.0, -61.6, 0.95, 0.25],
  ].map((q) => {
    WORKS.lamp(scene, q[0], q[1], q[2], 5);
    const sp = WORKS.spr(0xffa840, 2.4, 0.75, true),
      l = new THREE.PointLight(0xffb060, q[3], 9.5, 1.5);
    sp.position.set(q[0], q[1] - 0.03, q[2]);
    l.position.set(q[0], q[1] - 0.25, q[2]);
    scene.add(sp, l);
    return { l, sp, k: q[3], fl: q[4] };
  });
  // πάνω από την τάξη: κρέμεται από μακρύ καλώδιο και κουνιέται, χωρίς αέρα
  const SW = group(scene, -0.35, 4.75, -61.6);
  {
    const g = new THREE.Group();
    put(g, new THREE.CylinderGeometry(0.008, 0.008, 1.5, 4), BLACK, 0, -0.75, 0);
    put(g, lathe([[0.26, -1.7], [0.24, -1.65], [0.12, -1.57], [0.045, -1.53], [0.045, -1.48], [0, -1.48]], 16), MT.iron);
    const m = WORKS.bake(g, WORKS.vmat(0.5, 0.3)),
      b = put(SW, new THREE.SphereGeometry(0.06, 9, 7), MT.bulb, 0, -1.69, 0),
      sp = WORKS.spr(0xffa840, 2.2, 0.7, true),
      l = new THREE.PointLight(0xffb060, 1, 8.5, 1.5);
    m.material.side = THREE.DoubleSide;
    m.castShadow = b.castShadow = false;
    sp.position.y = -1.72;
    l.position.y = -1.95;
    SW.add(m, sp, l);
    SW.traverse((o) => (o.userData.dyn = true));
    LAMP.push({ l, sp, k: 1, fl: 0 });
  }
  {
    // η λάμπα του γραφείου
    const l = new THREE.PointLight(0xffc070, 0.75, 6, 1.5),
      sp = WORKS.spr(0xffa840, 0.9, 0.6, true);
    l.position.set(14.75, 1.35, -38.75);
    sp.position.set(14.75, 1.17, -38.55);
    scene.add(l, sp);
    LAMP.push({ l, sp, k: 0.75, fl: 0.15 });
  }

  // ==== Κάθε καρέ, μόνο όταν το εργαστήριο υπάρχει για τον παίκτη ====
  const look = new THREE.Vector3(),
    M0 = mHead[0].instanceMatrix,
    M1 = mHead[1].instanceMatrix;
  let t = 0,
    tw = 0;
  WSHOP.watch = WATCH_ME;
  WSHOP.line = LINE;
  function line() {
    const L = LINE.x1 - LINE.x0;
    for (let i = 0; i < LINE.n; i++) {
      const x = LINE.x0 + ((LINE.u + (i * L) / LINE.n) % L),
        q = SIT[LINE.s[i]],
        h = LINE.h[i];
      q[0] = x;
      q[3] = [0.1, -0.2, 0, 0.3, -0.1, 0.15][i];
      place(mSit, LINE.s[i], q);
      if (h >= 0) place(mHead[1], h, [x, LINE.y + 0.425 * 0.95, LINE.z, q[3], 0.95, 0.12, i === 3 ? 0.55 : 0]);
    }
    mSit.instanceMatrix.needsUpdate = M1.needsUpdate = true;
  }
  line();
  WSHOP.tick = (dt) => {
    if (INT.on || PRI.on || !(WS.open || PL.z < ZN)) return;
    t += dt;
    LAMP.forEach((q, i) => {
      const a = t + i * 7.3;
      let f = 1 + 0.03 * Math.sin(a * 9);
      if (q.fl && Math.sin(a * 0.9) + Math.sin(a * 2.3 + 1) > 2 - q.fl) f = Math.sin(a * 53) > 0 ? 0.2 : 0.9;
      if (PW.off) f = 0;
      q.l.intensity = q.k * f;
      q.sp.material.opacity = 0.75 * f;
    });
    if (PL.z > ZN) return;
    SW.rotation.z = 0.16 * Math.sin(t * 1.35);
    SW.rotation.x = 0.05 * Math.sin(t * 1.1 + 1);
    if (!PW.off) {
      LINE.u += dt * 0.11;
      LINE.map.offset.x = -LINE.u / 0.3;
      line();
    }
    // Γυρίζουν προς τον παίκτη μόνο όσο είναι έξω από το κάδρο: η κίνηση δεν φαίνεται ποτέ, φαίνεται ότι έγινε.
    if ((tw -= dt) > 0) return;
    tw = 0.5;
    cam.getWorldDirection(look);
    WATCH_ME.forEach((h) => {
      const dx = h[0] - cam.position.x,
        dz = h[2] - cam.position.z,
        d = Math.hypot(dx, dz) || 1;
      if (d < 22 && (dx * look.x + dz * look.z) / d > 0.3) return;
      if (h[7] === undefined) h[7] = h[3];
      const a = Math.atan2(PL.x - h[0], PL.z - h[2]) - h[7],
        w = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.9, 1.9);
      h[3] = h[7] + w;
      const k = HEAD[0].indexOf(h);
      place(mHead[k < 0 ? 1 : 0], k < 0 ? HEAD[1].indexOf(h) : k, h);
      (k < 0 ? M1 : M0).needsUpdate = true;
    });
  };
}
