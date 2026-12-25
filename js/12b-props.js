// Σκηνικά του σπιτιού: ό,τι διηγείται την ιστορία χωρίς λέξεις.
//
// Τα τέσσερα δωμάτια του πάνω ορόφου ήταν ίδια: ένα τραπέζι και μια καρέκλα. Τώρα το καθένα είναι ο χώρος αυτού
// που έγραψε το σημείωμα, και δείχνει με εικόνες ό,τι λέει το γράμμα του:
//   1  ο Peter      κοιμώνας των εργατών: κουκέτες, παλτά, χαρακιές στον τοίχο που μετρούν νύχτες
//   2  η Marta      ραφτάδικο: η κούκλα με τη στολή του χασάπη, τόπια ύφασμα, ραπτομηχανή, σπασμένος καθρέφτης
//   3  ο Tobias     τα γράμματα: σακιά, σωρός από φακέλους, και το διάγραμμα που κάθε χρόνο μικραίνει
//   4  (κλειδωμένο) η μηχανή: ο πάγκος με το κεφάλι του Imposter, που ανάβει τα μάτια του όταν μπεις
// Όλα είναι δικά μας σχήματα με κοινά υλικά, ώστε το js/40-speed.js να τα ενώνει σε λίγες εντολές σχεδίασης.
const PROPS = (() => {
  const MT = KIT.mats(),
    WO = (c) => CLOTH.mat("wool", c),
    V2 = (L) => L.map((p) => new THREE.Vector2(p[0], p[1])),
    lathe = (L, n) => new THREE.LatheGeometry(V2(L), n || 18),
    std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c).convertSRGBToLinear(), roughness: r, metalness: m || 0 }, o)),
    BLACK = std(0x0c0c0e, 0.35, 0.3),
    STEEL = std(0x8d949c, 0.34, 0.92),
    GLASS = std(0x9fb0b4, 0.08, 0, { transparent: true, opacity: 0.22, depthWrite: false }),
    R = KIT.rnd(77),
    put = (g, geo, m, x, y, z, rx, ry, rz) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x || 0, y || 0, z || 0);
      if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
      return o;
    },
    bx = (g, w, h, d, m, x, y, z, rx, ry, rz) => put(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz),
    cy = (g, a, b, h, m, x, y, z, rx, ry, rz) => put(g, new THREE.CylinderGeometry(a, b, h, 14), m, x, y, z, rx, ry, rz),
    // ύφασμα με πυκνή ύφανση: τα UV του κουτιού ανάλογα με το μέγεθός του
    soft = (g, w, h, d, c, x, y, z, rx, ry, rz) => {
      const o = bx(g, w, h, d, WO(c), x, y, z, rx, ry, rz);
      return boxUV(o, 0.16);
    },
    canvas = (w, h, f, o) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      f(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 4;
      return new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.92 }, o));
    },
    decal = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const PROPS_soot = canvas(64, 128, (x) => {
    const gr = x.createRadialGradient(32, 122, 2, 32, 86, 86);
    gr.addColorStop(0, "rgba(6,4,3,.72)");
    gr.addColorStop(0.45, "rgba(6,4,3,.3)");
    gr.addColorStop(1, "rgba(6,4,3,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 128);
  }, decal);
  // ένα κομμένο καλώδιο που κρέμεται κάτω από τον πίνακα
  const wireOut = (g) => {
    [[0.16, -0.45, 0.02, 0.3], [0.05, -0.45, 0.02, -0.1]].forEach((q, i) => put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[q[0], q[1], 0], [q[0] + 0.02, -0.62, 0.05], [q[0] + q[3] * 0.5, -0.86, 0.04], [q[0] + q[3], -0.95 - i * 0.12, 0.07]].map((p) => new THREE.Vector3(...p))), 18, 0.009, 6), i ? BLACK : std(0x5a1210, 0.5)));
  };
  // γρανάζι: δόντια, τρύπα άξονα και πέντε ανοίγματα
  const gear = (r, n, h) => {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2,
        q = i % 4 < 2 ? r : r * 0.84;
      s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q);
    }
    const c = new THREE.Path();
    c.absarc(0, 0, r * 0.22, 0, 6.29, true);
    s.holes.push(c);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283,
        p = new THREE.Path();
      p.absarc(Math.cos(a) * r * 0.53, Math.sin(a) * r * 0.53, r * 0.16, 0, 6.29, true);
      s.holes.push(p);
    }
    return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 10 });
  };
  // Κάθε δωμάτιο σε δικούς του άξονες: u δεξιά, y πάνω, d βάθος από την πόρτα προς τα μέσα (0 ως 7).
  const room = (k) => {
      const r = ROOMS[k],
        g = new THREE.Group();
      g.position.set(r.x, IY, r.s < 0 ? CZ0 : CZ1);
      if (r.s > 0) g.rotation.y = Math.PI;
      scene.add(g);
      // εμπόδιο: κέντρο (u, d), πλάτος, βάθος, ύψος
      g.block = (u, d, w, dp, h) => OB.push([r.x + (r.s < 0 ? u : -u), (r.s < 0 ? CZ0 : CZ1) + r.s * d, w / 2 + 0.34, dp / 2 + 0.34, 1, h || 9]);
      return g;
    };

  // ---- 1. Κοιμώνας ----
  {
    const g = room(0),
      tick = canvas(128, 128, (x) => {
        x.fillStyle = "#8d8570";
        x.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 8; i++) {
          x.fillStyle = i % 2 ? "rgba(40,48,70,.75)" : "rgba(40,48,70,.35)";
          x.fillRect(i * 16 + 4, 0, i % 2 ? 5 : 2, 128);
        }
        for (let i = 0; i < 9; i++) {
          x.fillStyle = "rgba(70,50,25," + (0.08 + R() * 0.12) + ")";
          x.beginPath();
          x.ellipse(R() * 128, R() * 128, 8 + R() * 20, 6 + R() * 14, 0, 0, 6.3);
          x.fill();
        }
      });
    tick.map.wrapS = tick.map.wrapT = THREE.RepeatWrapping;
    const bunk = (u, side) => {
      const b = new THREE.Group();
      b.position.set(u, 0, -4.1);
      g.add(b);
      [-1, 1].forEach((a) =>
        [-1, 1].forEach((c) => {
          cy(b, 0.024, 0.024, 1.86, MT.iron, a * 0.41, 0.93, c * 0.98);
          put(b, new THREE.SphereGeometry(0.036, 10, 8), MT.iron, a * 0.41, 1.88, c * 0.98);
        }),
      );
      [0.42, 1.26].forEach((y, i) => {
        [-1, 1].forEach((a) => bx(b, 0.03, 0.05, 1.96, MT.iron, a * 0.41, y, 0));
        [-1, 1].forEach((c) => {
          bx(b, 0.82, 0.04, 0.03, MT.iron, 0, y, c * 0.98);
          bx(b, 0.82, 0.025, 0.025, MT.iron, 0, y + 0.36, c * 0.98);
          [-0.25, 0, 0.25].forEach((q) => cy(b, 0.01, 0.01, 0.36, MT.iron, q, y + 0.18, c * 0.98));
        });
        boxUV(bx(b, 0.78, 0.13, 1.9, tick, 0, y + 0.09, 0), 0.34);
        // μαξιλάρι και κουβέρτα· η μία πεταμένη στην άκρη, σαν να σηκώθηκε κάποιος τρέχοντας
        const pil = put(b, new THREE.SphereGeometry(0.2, 14, 10), WO(0x8f8a7c), 0.02 * side, y + 0.2, -0.76);
        pil.scale.set(1.45, 0.34, 0.8);
        const mess = i === 0 && side < 0;
        const n = 14,
          bl = new THREE.PlaneGeometry(0.92, mess ? 0.8 : 1.34, n, n);
        bl.rotateX(-Math.PI / 2);
        const p = bl.attributes.position;
        for (let q = 0; q < p.count; q++) {
          const x = p.getX(q),
            z = p.getZ(q),
            e = Math.max(0, Math.abs(x) - 0.38) * 7,
            f = mess ? 0.09 * Math.abs(Math.sin(x * 9 + z * 7) * Math.sin(z * 11 - x * 4)) : 0.012 * Math.sin(x * 14 + z * 5) + 0.045 * Math.exp(-Math.pow(x / 0.17, 2)) * (i ? 0.2 : 1);
          p.setXYZ(q, x - Math.sign(x) * e * 0.05, f - e * e * 0.55, z);
        }
        bl.computeVertexNormals();
        const uv = bl.attributes.uv;
        for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 6, uv.getY(q) * 9);
        put(b, bl, WO(i ? 0x2e3a34 : 0x33394a), mess ? 0.18 * side : 0, y + 0.168, mess ? 0.42 : 0.28, 0, mess ? 0.3 : 0, 0);
      });
      // σκαλάκι στην άκρη
      [0.62, 0.9].forEach((y) => bx(b, 0.03, 0.025, 0.36, MT.iron, -side * 0.41, y, 0.76));
      g.block(u, 4.1, 0.85, 2, 1.9);
    };
    bunk(-2.42, -1);
    bunk(2.42, 1);
    // κρεμάστρα με παλτά και καπέλο
    bx(g, 0.03, 0.12, 1.5, woodM, 2.83, 1.72, -1.7);
    [-0.55, -0.18, 0.2, 0.56].forEach((q, i) => {
      put(g, new THREE.TorusGeometry(0.035, 0.007, 6, 10, 4), MT.brass, 2.79, 1.69, -1.7 + q, 0, 0, 0.6);
      if (i === 3) return;
      const c = [0x2f2a24, 0x26303a, 0x3a2a22][i],
        k = 0.92 + i * 0.05;
      put(g, CLOTH.drape([{ y: 0, x: 0.035, z: 0.035 }, { y: -0.05, x: 0.06, z: 0.1, f: 0.02 }, { y: -0.2, x: 0.075, z: 0.18, f: 0.03 }, { y: -0.6, x: 0.08, z: 0.17, f: 0.06, open: 0 }, { y: -1.02, x: 0.095, z: 0.2, f: 0.1 }], { n: 40, rows: 3, k: [5, 8, 13], seed: 4 + i, w: 5 }), WO(c), 2.73, 1.7, -1.7 + q).scale.set(1, k, 1);
      [-1, 1].forEach((s) => put(g, CLOTH.drape([{ y: 0, x: 0.03, z: 0.05 }, { y: -0.25, x: 0.042, z: 0.052, f: 0.05 }, { y: -0.58, x: 0.045, z: 0.05, f: 0.06 }], { n: 20, rows: 3, seed: i, w: 3 }), WO(c), 2.72, 1.62, -1.7 + q + s * 0.17, s * 0.13, 0, 0));
    });
    // μπότες από κάτω και ένα μπαούλο
    [[-1.95, 0.25], [-1.78, 0.1], [-1.35, -0.3], [-1.18, -0.2]].forEach((q) => {
      const b = new THREE.Group();
      b.position.set(2.62, 0, q[0]);
      b.rotation.y = -Math.PI / 2 + q[1];
      g.add(b);
      put(b, lathe([[0.052, 0], [0.056, 0.1], [0.062, 0.26], [0.066, 0.3], [0.058, 0.3], [0.05, 0.12]], 14), CLOTH.mat("leather", 0x1c130d), 0, 0.03, 0);
      const f = put(b, new THREE.SphereGeometry(0.06, 14, 10), CLOTH.mat("leather", 0x1c130d), 0, 0.045, 0.075);
      f.scale.set(0.92, 0.75, 1.9);
      bx(b, 0.1, 0.02, 0.27, BLACK, 0, 0.01, 0.06);
    });
    KIT.crate(g, 0.95, 0.5, 0.55, woodD, -2.45, 0.25, -5.75);
    g.block(-2.45, 5.75, 0.95, 0.55, 0.5);
    // χαρακιές: πεντάδες, σαράντα μία νύχτες
    const scr = canvas(512, 256, (x) => {
      let n = 41;
      x.lineCap = "round";
      for (let r = 0; r < 3 && n > 0; r++)
        for (let q = 0; q < 3 && n > 0; q++) {
          const X = 34 + q * 160 + R() * 10,
            Y = 26 + r * 78 + R() * 8;
          for (let i = 0; i < 5 && n > 0; i++, n--) {
            const a = i < 4 ? [X + i * 22 + R() * 5, Y, X + i * 22 + R() * 7 - 3, Y + 52 + R() * 6] : [X - 12, Y + 40, X + 82, Y + 10 + R() * 8];
            for (let k = 0; k < 3; k++) {
              x.strokeStyle = k ? "rgba(214,200,170,.75)" : "rgba(20,14,8,.8)";
              x.lineWidth = k ? 2 : 6;
              x.beginPath();
              x.moveTo(a[0] + k, a[1] + R() * 2);
              x.lineTo(a[2] + k + R() * 2, a[3]);
              x.stroke();
            }
          }
        }
    }, decal);
    put(g, new THREE.PlaneGeometry(1.5, 0.75), scr, -2.835, 0.98, -4.0, 0, Math.PI / 2, 0).castShadow = false;
  }

  // ---- 2. Ραφτάδικο ----
  {
    const g = room(1),
      // κούκλα ραψίματος με τη στολή του χασάπη: στο σκοτάδι μοιάζει με άνθρωπο που περιμένει
      d = new THREE.Group();
    d.position.set(2.15, 0, -4.6);
    d.rotation.y = -0.85;
    g.add(d);
    put(d, lathe([[0, 0], [0.2, 0], [0.19, 0.03], [0.05, 0.07], [0.024, 0.12], [0.022, 0.84]], 18), woodM);
    put(d, CLOTH.drape([{ y: 1.62, x: 0.05, z: 0.05 }, { y: 1.56, x: 0.056, z: 0.058, c: -0.01 }, { y: 1.5, x: 0.13, z: 0.09, c: -0.02 }, { y: 1.44, x: 0.185, z: 0.115, c: -0.01 }, { y: 1.3, x: 0.175, z: 0.13, c: 0.01 }, { y: 1.12, x: 0.145, z: 0.112 }, { y: 0.98, x: 0.17, z: 0.13, c: -0.01 }, { y: 0.86, x: 0.165, z: 0.13, c: -0.01 }], { n: 36, rows: 3, w: 6 }), WO(0x8f8570));
    put(d, lathe([[0.052, 0], [0.05, 0.02], [0.02, 0.045], [0.024, 0.065], [0, 0.08]], 14), woodM, 0, 1.615, 0);
    put(d, CLOTH.drape([{ y: 1.505, x: 0.12, z: 0.1, c: -0.02, open: 0.5 }, { y: 1.44, x: 0.2, z: 0.13, c: -0.01, open: 0.34 }, { y: 1.3, x: 0.19, z: 0.145, c: 0.01, open: 0.3 }, { y: 1.1, x: 0.162, z: 0.128, open: 0.36 }], { n: 40, rows: 3, w: 6 }), WO(0x4a4038));
    put(d, CLOTH.drape([{ y: 1.08, x: 0.158, z: 0.122, f: 0.02 }, { y: 1.0, x: 0.2, z: 0.17, f: 0.045 }, { y: 0.88, x: 0.26, z: 0.235, f: 0.06 }, { y: 0.73, x: 0.315, z: 0.29, f: 0.065 }], { n: 60, rows: 2, w: 12, k: [5, 9, 14] }), WO(0x9c8a6c));
    put(d, CLOTH.drape([{ y: 1.11, x: 0.166, z: 0.13 }, { y: 1.07, x: 0.172, z: 0.134 }, { y: 1.03, x: 0.178, z: 0.14 }], { rows: 1, n: 30 }), WO(0x2a1c14));
    // το σακί της μάσκας, με δύο τρύπες για μάτια
    put(d, CLOTH.drape([{ y: 1.93, x: 0.01, z: 0.01 }, { y: 1.91, x: 0.055, z: 0.065, f: 0.02 }, { y: 1.84, x: 0.092, z: 0.11, f: 0.02 }, { y: 1.74, x: 0.096, z: 0.115, f: 0.03 }, { y: 1.65, x: 0.082, z: 0.1, f: 0.05 }, { y: 1.6, x: 0.1, z: 0.115, f: 0.1 }], { rows: 3, n: 40, k: [5, 9, 14], seed: 4 }), WO(0x8f7a58));
    [-1, 1].forEach((q) => put(d, new THREE.SphereGeometry(0.02, 10, 8), BLACK, q * 0.036, 1.79, 0.103).scale.set(1, 1.1, 0.3));
    g.block(2.15, 4.6, 0.55, 0.55, 1.9);
    // ράφι με τόπια
    const shelfAt = [0.35, 0.95, 1.55, 2.15];
    [-1, 1].forEach((s) => bx(g, 0.42, 2.3, 0.05, woodM, -2.7, 1.15, -4.5 + s * 0.98));
    shelfAt.forEach((y) => bx(g, 0.42, 0.04, 1.96, woodM, -2.7, y, -4.5));
    [0x5a1018, 0x1d2b48, 0xb0a890, 0x4a3524, 0x26382c, 0x7a6a4a, 0x3a1420, 0x2a2e36].forEach((c, i) => {
      const y = shelfAt[i % 3] + 0.1,
        z = -5.2 + Math.floor(i / 3) * 0.62 + (i % 3) * 0.06;
      const t = cy(g, 0.078, 0.078, 0.4, WO(c), -2.68, y, z, 0, 0, Math.PI / 2);
      t.geometry.attributes.uv.array.forEach((v, k, a) => (a[k] = v * (k % 2 ? 4 : 5)));
      cy(g, 0.018, 0.018, 0.46, woodM, -2.68, y, z, 0, 0, Math.PI / 2);
      if (i % 4 === 0) put(g, new THREE.PlaneGeometry(0.36, 0.3, 1, 4), WO(c), -2.475, y - 0.17, z, 0, Math.PI / 2, 0);
    });
    g.block(-2.7, 4.5, 0.42, 2, 2.3);
    // ραπτομηχανή πάνω στο τραπέζι: μαύρο σμάλτο, χρυσές λεπτομέρειες, τροχός
    const s = new THREE.Group();
    s.position.set(-0.5, 0.8, -6.12);
    s.rotation.y = 0.25;
    g.add(s);
    bx(s, 0.42, 0.05, 0.18, woodM, 0, 0.025, 0);
    bx(s, 0.4, 0.035, 0.15, BLACK, 0, 0.066, 0);
    put(s, lathe([[0.055, 0], [0.05, 0.04], [0.034, 0.1], [0.036, 0.2]], 12), BLACK, 0.13, 0.08, 0);
    cy(s, 0.034, 0.03, 0.3, BLACK, 0, 0.28, 0, 0, 0, Math.PI / 2);
    bx(s, 0.05, 0.13, 0.055, BLACK, -0.15, 0.245, 0);
    cy(s, 0.004, 0.004, 0.12, STEEL, -0.15, 0.135, 0);
    put(s, new THREE.TorusGeometry(0.062, 0.011, 8, 22), STEEL, 0.185, 0.28, 0, 0, Math.PI / 2, 0);
    [0, 1.05, 2.1].forEach((a) => bx(s, 0.008, 0.12, 0.01, STEEL, 0.185, 0.28, 0, a, 0, 0));
    [0.03, 0.08].forEach((x) => cy(s, 0.012, 0.012, 0.045, WO(x < 0.05 ? 0x5a1018 : 0xb0a890), x, 0.335, 0));
    put(s, new THREE.TorusGeometry(0.0365, 0.0022, 5, 16), MT.brass, 0.05, 0.28, 0, 0, Math.PI / 2, 0);
    // όρθιος καθρέφτης με σπασμένο τζάμι
    const m = new THREE.Group();
    m.position.set(-2.35, 0, -1.55);
    m.rotation.y = 0.9;
    g.add(m);
    [-1, 1].forEach((q) => {
      bx(m, 0.05, 1.72, 0.05, woodM, q * 0.37, 0.88, 0);
      bx(m, 0.05, 0.05, 0.42, woodM, q * 0.37, 0.03, 0);
      put(m, new THREE.SphereGeometry(0.035, 10, 8), woodM, q * 0.37, 1.76, 0);
    });
    const crack = canvas(256, 512, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, "#5a666e");
      gr.addColorStop(0.5, "#2c343a");
      gr.addColorStop(1, "#46525a");
      x.fillStyle = gr;
      x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(230,240,245,.8)";
      for (let i = 0; i < 15; i++) {
        let a = (i / 15) * 6.28 + R() * 0.3,
          px = 150,
          py = 180;
        x.lineWidth = 0.8 + R() * 1.6;
        x.beginPath();
        x.moveTo(px, py);
        for (let k = 0; k < 6; k++) {
          a += (R() - 0.5) * 0.5;
          px += Math.cos(a) * (20 + R() * 34);
          py += Math.sin(a) * (20 + R() * 34);
          x.lineTo(px, py);
        }
        x.stroke();
      }
      [16, 34, 60].forEach((r) => {
        x.beginPath();
        for (let i = 0; i <= 15; i++) x.lineTo(150 + Math.cos((i / 15) * 6.28) * r * (0.8 + R() * 0.4), 180 + Math.sin((i / 15) * 6.28) * r * (0.8 + R() * 0.4));
        x.stroke();
      });
      x.fillStyle = "#080a0c";
      x.beginPath();
      x.moveTo(150, 180);
      x.lineTo(196, 150);
      x.lineTo(206, 204);
      x.lineTo(166, 214);
      x.fill();
    }, { roughness: 0.12, metalness: 0.85 });
    const fr = new THREE.Group();
    fr.position.y = 1.0;
    fr.rotation.x = -0.1;
    m.add(fr);
    put(fr, new THREE.PlaneGeometry(0.6, 1.36), crack, 0, 0, 0.012);
    bx(fr, 0.66, 1.42, 0.02, woodM);
    [-1, 1].forEach((q) => (bx(fr, 0.04, 1.44, 0.04, woodM, q * 0.32, 0, 0.005), bx(fr, 0.68, 0.04, 0.04, woodM, 0, q * 0.7, 0.005)));
    g.block(-2.35, 1.55, 0.8, 0.5, 1.8);
  }

  // ---- 3. Τα γράμματα ----
  {
    const g = room(2),
      env = canvas(256, 176, (x, w, h) => {
        x.fillStyle = "#d9cba6";
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) {
          x.fillStyle = "rgba(" + (R() < 0.5 ? "120,90,50," : "250,240,215,") + R() * 0.1 + ")";
          x.fillRect(R() * w, R() * h, 2 + R() * 20, 1 + R() * 2);
        }
        x.strokeStyle = "rgba(90,62,30,.65)";
        x.lineWidth = 2;
        x.strokeRect(2, 2, w - 4, h - 4);
        x.beginPath();
        x.moveTo(4, 4);
        x.lineTo(w / 2, h * 0.58);
        x.lineTo(w - 4, 4);
        x.stroke();
        x.fillStyle = "#7a1016";
        x.beginPath();
        x.arc(w / 2, h * 0.56, 15, 0, 6.3);
        x.fill();
        x.fillStyle = "rgba(255,160,150,.35)";
        x.beginPath();
        x.arc(w / 2 - 4, h * 0.56 - 5, 5, 0, 6.3);
        x.fill();
      });
    // σωρός από φακέλους στη γωνία, που ξεχειλίζει προς τη μέση
    const N = 240,
      pile = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.006, 0.165), env, N),
      o = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const a = R() * 6.28,
        q = Math.pow(R(), 0.62) * 1.25,
        u = 2.15 + Math.cos(a) * q * 0.78,
        d = 4.35 + Math.sin(a) * q * 1.15,
        top = 0.62 * Math.exp(-Math.pow(q / 0.62, 2));
      o.position.set(Math.min(2.85, u), 0.01 + top * (0.35 + R() * 0.65), -d);
      const k = top > 0.06 ? 0.55 : 0.05;
      o.rotation.set((R() - 0.5) * k * 2, R() * 6.28, (R() - 0.5) * k * 2);
      o.updateMatrix();
      pile.setMatrixAt(i, o.matrix);
    }
    pile.castShadow = pile.receiveShadow = true;
    g.add(pile);
    put(g, new THREE.SphereGeometry(0.8, 18, 8, 0, 6.3, 0, 1.5), WO(0x9a8c6a), 2.15, -0.14, -4.35).scale.set(0.95, 0.72, 1.3);
    g.block(2.15, 4.35, 1.1, 1.7, 0.7);
    // σακιά του ταχυδρομείου, ένα ανοιχτό
    [[1.0, 3.05, 1, 0.2], [2.45, 2.75, 1.12, 0.9], [2.5, 5.95, 0.95, 2]].forEach((q, i) => {
      const s = put(g, CLOTH.drape((i ? [{ y: 0.83, x: 0.09, z: 0.09, f: 0.3 }, { y: 0.74, x: 0.045, z: 0.045, f: 0.1 }] : [{ y: 0.72, x: 0.2, z: 0.18, f: 0.12 }]).concat([{ y: 0.62, x: 0.17, z: 0.16, f: 0.08 }, { y: 0.42, x: 0.25, z: 0.23, f: 0.05 }, { y: 0.16, x: 0.285, z: 0.265, f: 0.05 }, { y: 0.02, x: 0.23, z: 0.21, f: 0.03 }]), { n: 48, rows: 4, k: [5, 9, 15], seed: 3 + i, w: 7 }), WO(0x6b5b40), q[0], 0, -q[1], 0, q[3], 0);
      s.scale.setScalar(q[2]);
      if (i) put(g, new THREE.TorusGeometry(0.05, 0.012, 6, 14), WO(0x2a1c10), q[0], 0.74 * q[2], -q[1], Math.PI / 2, 0, 0);
      else for (let k = 0; k < 7; k++) bx(g, 0.24, 0.006, 0.165, env, q[0] + (R() - 0.5) * 0.14, 0.6 + k * 0.024, -q[1] + (R() - 0.5) * 0.12, 1.1 + R() * 0.5, R() * 2, R() * 0.5);
      g.block(q[0], q[1], 0.45, 0.45, 0.8);
    });
    // βιβλιοθήκη
    const sh = new THREE.Group();
    sh.position.set(-2.59, 1.3, -4.4);
    sh.rotation.y = Math.PI / 2;
    g.add(sh);
    bx(sh, 2.2, 2.6, 0.45, woodM);
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.42), new THREE.MeshLambertMaterial({ map: BT }));
    bk.position.z = 0.232;
    sh.add(bk);
    useModel(sh, "bookshelf.glb", [2.2, 2.6, 0.45], { base: -1.3, fit: "stretch", keep: [bk], done: () => (bk.position.z = -0.14) });
    g.block(-2.6, 4.4, 0.45, 2.2, 2.6);
    // κασόνι με το υστερόγραφο του Tobias πάνω του
    KIT.crate(g, 0.72, 0.76, 0.6, MT.wood, -2.25, 0.38, -6.15);
    g.block(-2.25, 6.15, 0.72, 0.6, 0.76);
    // πίνακας ανακοινώσεων: κάθε χρόνο λιγότερα γράμματα, ως το μηδέν
    const board = canvas(512, 340, (x, w, h) => {
      x.fillStyle = "#5e4428";
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        x.fillStyle = "rgba(" + (R() < 0.5 ? "30,18,8," : "150,115,70,") + R() * 0.25 + ")";
        x.fillRect(R() * w, R() * h, 2, 2);
      }
      const L = [1, 0.93, 0.8, 0.72, 0.55, 0.4, 0.27, 0.12, 0.03, 0];
      x.save();
      x.translate(256, 170);
      x.rotate(-0.02);
      x.fillStyle = "#e6dab8";
      x.fillRect(-190, -140, 380, 280);
      L.forEach((v, i) => {
        x.fillStyle = v ? "rgba(" + (60 + i * 14) + ",30,24,.9)" : "#a01016";
        const X = -158 + i * 33;
        if (v) x.fillRect(X, 108 - v * 170, 21, v * 170);
        else {
          x.lineWidth = 5;
          x.strokeStyle = "#a01016";
          x.beginPath();
          x.moveTo(X, 86);
          x.lineTo(X + 22, 108);
          x.moveTo(X + 22, 86);
          x.lineTo(X, 108);
          x.stroke();
        }
      });
      x.strokeStyle = "#33241a";
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(-170, -110);
      x.lineTo(-170, 110);
      x.lineTo(174, 110);
      x.stroke();
      ICONS.draw(x, "✉️", 120, -96, 62, "#33241a");
      x.restore();
      [[70, 34], [440, 30], [72, 308], [442, 304]].forEach((p) => {
        x.fillStyle = "#c0a050";
        x.beginPath();
        x.arc(p[0], p[1], 6, 0, 6.3);
        x.fill();
      });
    }, { color: 0x8c8c8c });
    put(g, new THREE.PlaneGeometry(1.5, 1.0), board, 2.835, 1.55, -1.75, 0, -Math.PI / 2, 0).castShadow = false;
    [-1, 1].forEach((q) => (bx(g, 0.05, 0.06, 1.6, woodM, 2.83, 1.55 + q * 0.52, -1.75), bx(g, 0.05, 1.1, 0.06, woodM, 2.83, 1.55, -1.75 + q * 0.77)));
  }

  // ---- 4. Η μηχανή ----
  const HEAD = new THREE.Group();
  {
    const g = room(3);
    [[2.72, 0.42, 4.7, 0.42, 14], [2.6, 0.26, 3.95, 0.26, 11], [-2.7, 0.33, 5.6, 0.33, 12]].forEach((q, i) => put(g, gear(q[3], q[4], 0.05), i === 1 ? MT.brass : MT.rust, q[0], q[1], -q[2], 0, q[0] > 0 ? -Math.PI / 2 + 0.2 : Math.PI / 2 - 0.2, i));
    g.block(2.7, 4.5, 0.4, 1.3, 0.9);
    // Το κεφάλι: χαλύβδινο κρανίο με μισή ανθρώπινη μάσκα. Κοιτάζει την πόρτα.
    HEAD.position.set(-0.42, 0.98, -6.02);
    g.add(HEAD);
    const H = HEAD,
      SK = std(0xb08a70, 0.62);
    put(H, new THREE.SphereGeometry(0.115, 24, 18), STEEL, 0, 0.13, 0).scale.set(0.86, 1.08, 1);
    put(H, lathe([[0.03, 0], [0.066, 0.004], [0.074, 0.05], [0.07, 0.085], [0.03, 0.095]], 18), STEEL, 0, 0.0, 0.026).scale.set(0.95, 1, 1.12);
    [-0.035, -0.0175, 0, 0.0175, 0.035].forEach((x) => bx(H, 0.013, 0.02, 0.012, std(0xd8d0bc, 0.4), x, 0.066, 0.1 - Math.abs(x) * 0.35));
    [-0.035, -0.0175, 0, 0.0175, 0.035].forEach((x) => bx(H, 0.013, 0.018, 0.012, H.children[2].material, x, 0.043, 0.098 - Math.abs(x) * 0.35));
    [-1, 1].forEach((q) => {
      put(H, new THREE.TorusGeometry(0.026, 0.007, 8, 20), BLACK, q * 0.038, 0.142, 0.094, 0, q * 0.22, 0);
      put(H, new THREE.CylinderGeometry(0.024, 0.024, 0.03, 16), MT.iron, q * 0.1, 0.12, 0, 0, 0, Math.PI / 2);
      put(H, new THREE.TorusGeometry(0.05, 0.006, 6, 14, 2), MT.brass, q * 0.09, 0.06, 0.01, 0.2, Math.PI / 2, 0);
    });
    // μάσκα: μισό πρόσωπο, κομμένο στη μέση, με βίδες στην άκρη
    put(H, new THREE.SphereGeometry(0.1195, 22, 16, Math.PI * 0.5, Math.PI * 0.5, 0.55, 1.62), SK, 0, 0.13, 0.0015).scale.set(0.87, 1.08, 1.01);
    put(H, new THREE.ConeGeometry(0.014, 0.045, 8), SK, -0.004, 0.112, 0.118, 0.25, 0, 0);
    [0.05, 0.1, 0.16, 0.2].forEach((y) => put(H, new THREE.SphereGeometry(0.0045, 6, 5), MT.brass, 0.004, y, 0.121 - Math.pow((y - 0.13) / 0.09, 2) * 0.05));
    // λαιμός με δαχτυλίδια και καλώδια που πέφτουν στο τραπέζι
    cy(H, 0.03, 0.036, 0.16, MT.iron, 0, -0.07, -0.01);
    [-0.02, -0.055, -0.09].forEach((y) => put(H, new THREE.TorusGeometry(0.038, 0.007, 6, 16), STEEL, 0, y, -0.01, Math.PI / 2, 0, 0));
    const wire = (p, m, r, G) => put(G || g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), 26, r || 0.007, 6), m);
    const RW = std(0x5a1210, 0.5),
      YW = std(0x7a6418, 0.5);
    wire([[-0.44, 0.9, -6.05], [-0.62, 0.84, -5.98], [-0.72, 0.815, -6.2], [-0.95, 0.6, -6.42], [-1.4, 0.3, -6.7], [-1.55, 2.6, -6.86]], BLACK, 0.011);
    wire([[-0.4, 0.9, -6.03], [-0.24, 0.83, -5.9], [-0.1, 0.815, -6.0], [0.1, 0.815, -5.86]], RW);
    wire([[-0.42, 0.89, -6.06], [-0.34, 0.83, -6.2], [-0.12, 0.815, -6.24], [0.12, 0.815, -6.1]], YW);
    put(g, lathe([[0, 0], [0.15, 0], [0.15, 0.025], [0.05, 0.045], [0.042, 0.1]], 20), MT.iron, -0.42, 0.8, -6.02);
    // μάτια: σβηστά, ανάβουν όταν μπει ο παίκτης (PROPS.tick)
    H.eyes = [-1, 1].map((q) => {
      const m = new THREE.MeshBasicMaterial({ color: 0x100404, fog: false }),
        e = put(H, new THREE.SphereGeometry(0.0185, 12, 10), m, q * 0.038, 0.142, 0.094);
      e.castShadow = e.receiveShadow = false;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff2410, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
      s.scale.set(0.2, 0.2, 1);
      s.position.set(q * 0.038, 0.142, 0.12);
      H.add(s);
      return { m, s };
    });
    HEAD.userData.dyn = true;
    // ένα χέρι του ακουμπισμένο δίπλα, με τα δάχτυλα ανοιχτά
    const hand = new THREE.Group();
    hand.position.set(0.52, 0.835, -6.05);
    hand.rotation.set(0, 0.5, 0);
    g.add(hand);
    cy(hand, 0.026, 0.032, 0.3, MT.iron, 0, 0, -0.22, Math.PI / 2, 0, 0);
    [-0.28, -0.16].forEach((z) => put(hand, new THREE.TorusGeometry(0.036, 0.007, 6, 16), STEEL, 0, 0, z));
    bx(hand, 0.09, 0.028, 0.1, STEEL, 0, 0, 0);
    [-0.036, -0.012, 0.012, 0.036].forEach((x, i) => {
      const f = 0.05 + (i === 1 || i === 2 ? 0.012 : 0);
      cy(hand, 0.0085, 0.0085, f, STEEL, x * 1.1, 0.012, 0.075, Math.PI / 2 - 0.35, x * 4, 0);
      cy(hand, 0.0075, 0.0085, f, STEEL, x * 1.45, 0.012, 0.075 + f * 0.95, Math.PI / 2 + 0.5, x * 4, 0);
    });
    cy(hand, 0.0085, 0.0085, 0.055, STEEL, -0.062, 0, 0.02, Math.PI / 2, -0.8, 0);
    // σχέδιο κατασκευής στον τοίχο, πάνω από τον πάγκο
    const bp = canvas(512, 384, (x, w, h) => {
      x.fillStyle = "#12304e";
      x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(160,200,235,.14)";
      x.lineWidth = 1;
      for (let i = 0; i < w; i += 16) (x.beginPath(), x.moveTo(i, 0), x.lineTo(i, h), x.stroke());
      for (let i = 0; i < h; i += 16) (x.beginPath(), x.moveTo(0, i), x.lineTo(w, i), x.stroke());
      x.strokeStyle = "rgba(215,232,248,.85)";
      x.lineWidth = 2.2;
      const P = (p) => (x.beginPath(), p.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))), x.stroke());
      // η μορφή με την κουκούλα και, μέσα της, τα γρανάζια
      x.beginPath();
      x.moveTo(170, 60);
      x.bezierCurveTo(206, 74, 212, 110, 206, 130);
      x.bezierCurveTo(246, 142, 256, 176, 260, 226);
      x.lineTo(282, 350);
      x.lineTo(58, 350);
      x.lineTo(80, 226);
      x.bezierCurveTo(84, 176, 94, 142, 134, 130);
      x.bezierCurveTo(128, 110, 134, 74, 170, 60);
      x.stroke();
      [[156, 104, 6], [184, 104, 6]].forEach((e) => (x.beginPath(), x.arc(e[0], e[1], e[2], 0, 6.3), x.stroke()));
      const G = (cx, cy2, r, n) => {
        x.beginPath();
        for (let i = 0; i <= n * 4; i++) {
          const a = (i / (n * 4)) * 6.283,
            q = i % 4 < 2 ? r : r * 0.82;
          x.lineTo(cx + Math.cos(a) * q, cy2 + Math.sin(a) * q);
        }
        x.stroke();
        x.beginPath();
        x.arc(cx, cy2, r * 0.25, 0, 6.3);
        x.stroke();
      };
      G(170, 196, 34, 12);
      G(208, 236, 22, 9);
      G(140, 244, 18, 8);
      G(396, 110, 58, 16);
      x.beginPath();
      x.arc(396, 266, 44, 0, 6.3);
      x.arc(396, 266, 20, 0, 6.3);
      x.stroke();
      x.fillStyle = "#c8201a";
      x.beginPath();
      x.arc(396, 266, 9, 0, 6.3);
      x.fill();
      x.lineWidth = 1.2;
      P([[190, 104], [300, 104], [340, 266], [350, 266]]);
      P([[204, 196], [320, 196], [340, 130]]);
      P([[44, 60], [44, 350]]);
      P([[38, 60], [50, 60]]);
      P([[38, 350], [50, 350]]);
      for (let i = 0; i < 60; i++) {
        x.fillStyle = "rgba(5,12,20," + R() * 0.25 + ")";
        x.fillRect(R() * w, R() * h, R() * 40, 1 + R() * 3);
      }
    });
    put(g, new THREE.PlaneGeometry(1.7, 1.25), bp, 0.2, 1.75, -6.835, 0, 0, -0.02).castShadow = false;
    // κορμός σε βάση: ράβδοι σαν πλευρά, καρδιά από κόκκινο γυαλί
    const t = new THREE.Group();
    t.position.set(-2.15, 0, -3.6);
    t.rotation.y = 0.75;
    g.add(t);
    put(t, lathe([[0, 0], [0.24, 0], [0.24, 0.03], [0.06, 0.07], [0.03, 0.12], [0.028, 1.5]], 18), MT.iron);
    [0, 1, 2, 3, 4].forEach((i) => {
      const r = [0.2, 0.215, 0.21, 0.19, 0.16][i];
      put(t, new THREE.TorusGeometry(r, 0.011, 6, 28, 5.5), STEEL, 0, 1.42 - i * 0.085, 0.01, Math.PI / 2, 0, Math.PI / 2 + 0.39).scale.set(1, 0.74, 1);
    });
    bx(t, 0.46, 0.04, 0.06, MT.iron, 0, 1.52, 0);
    [-1, 1].forEach((q) => put(t, new THREE.SphereGeometry(0.055, 14, 10), STEEL, q * 0.25, 1.5, 0));
    cy(t, 0.026, 0.026, 0.3, MT.iron, 0.25, 1.32, 0);
    bx(t, 0.3, 0.05, 0.12, MT.iron, 0, 0.99, 0);
    put(t, new THREE.SphereGeometry(0.05, 14, 12), std(0x4a0608, 0.12), 0.02, 1.28, 0.05);
    wire([[0.02, 1.24, 0.05], [0.1, 1.15, 0.1], [0.02, 1.05, 0.08], [0.16, 0.8, 0.12], [0.1, 0.5, 0.2], [0.3, 0.02, 0.35]], RW, 0.007, t);
    wire([[-0.02, 1.4, 0], [-0.12, 1.2, 0.08], [-0.06, 1.0, 0.1], [-0.14, 0.7, 0.05], [-0.2, 0.02, 0.3]], YW, 0.007, t);
    g.block(-2.15, 3.6, 0.55, 0.55, 1.6);
    KIT.crate(g, 0.7, 0.6, 0.6, MT.wood, 2.5, 0.3, -5.95);
    KIT.crate(g, 0.5, 0.42, 0.45, MT.wood, 2.55, 0.81, -5.98);
    g.block(2.5, 5.95, 0.7, 0.6, 1.0);
  }

  // ---- Διάδρομος: μπρούντζινες απλίκες με κερί, ανάμεσα στις πόρτες ----
  const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.1, 0.015], [0, -0.14, 0.09], [0, -0.07, 0.17], [0, 0, 0.18]].map((p) => new THREE.Vector3(...p))), 14, 0.011, 7),
    plate = lathe([[0, 0.022], [0.03, 0.02], [0.05, 0.008], [0.062, 0.012], [0.066, 0]], 20);
  [[CZ0, 0, [16.8, 21.7, 26.1, 30.7, 35.4]], [CZ1, Math.PI, [17.6, 26.6, 31.2, 35.6]]].forEach(([z, ry, L]) =>
    L.forEach((x) => {
      const g = new THREE.Group();
      g.position.set(x, IY + 1.95, z);
      g.rotation.y = ry;
      scene.add(g);
      put(g, plate, CANDLE.brass, 0, -0.06, 0, Math.PI / 2, 0, 0).scale.set(1, 1, 1.7);
      put(g, arm, CANDLE.brass);
      candle(0, 0, 0.18, 0.17, g, true);
      // καπνιά στην ταπετσαρία πάνω από τη φλόγα
      const s = put(g, new THREE.PlaneGeometry(0.42, 0.75), PROPS_soot, 0, 0.62, 0.006);
      s.castShadow = s.receiveShadow = false;
    }),
  );

  // ---- Χολ ----
  // ηλεκτρικός πίνακας: μεταλλικό ντουλάπι με πόρτα, μοχλό, σήμα κινδύνου και σωλήνες που ανεβαίνουν στον τοίχο
  {
    const g = new THREE.Group(),
      BOXM = std(0x5b625f, 0.55, 0.55);
    g.rotation.y = Math.PI / 2; // η όψη του κοιτάζει προς το χολ (+x)
    FB.add(g);
    bx(g, 0.6, 0.9, 0.2, BOXM);
    bx(g, 0.54, 0.84, 0.016, BOXM, 0, 0, 0.108);
    bx(g, 0.5, 0.012, 0.012, BLACK, 0, 0.424, 0.112);
    [-0.32, 0, 0.32].forEach((y) => cy(g, 0.012, 0.012, 0.09, STEEL, -0.282, y, 0.108));
    [0, 1, 2, 3, 4].forEach((i) => bx(g, 0.2, 0.012, 0.012, BLACK, -0.1, 0.36 - i * 0.03, 0.115));
    cy(g, 0.034, 0.034, 0.02, STEEL, 0.17, 0.33, 0.112, Math.PI / 2, 0, 0);
    // κίτρινο τρίγωνο με κεραυνό
    const tri = new THREE.Shape();
    tri.moveTo(0, 0.115);
    tri.lineTo(-0.115, -0.085);
    tri.lineTo(0.115, -0.085);
    tri.closePath();
    put(g, new THREE.ShapeGeometry(tri), std(0xc79a1e, 0.6), -0.06, 0.03, 0.1175);
    const b = new THREE.Shape();
    [[0.012, 0.075], [-0.04, -0.012], [-0.004, -0.012], [-0.02, -0.07], [0.036, 0.018], [0.002, 0.018]].forEach((p, i) => b[i ? "lineTo" : "moveTo"](p[0], p[1]));
    put(g, new THREE.ShapeGeometry(b), BLACK, -0.06, 0.02, 0.119);
    // μοχλός
    bx(g, 0.05, 0.2, 0.02, BLACK, 0.2, -0.12, 0.118);
    cy(g, 0.012, 0.012, 0.17, STEEL, 0.2, -0.06, 0.17, 0.85, 0, 0);
    put(g, new THREE.SphereGeometry(0.026, 12, 10), std(0x7a1010, 0.4), 0.2, -0.004, 0.236);
    // σωλήνες με σφιγκτήρες
    [[-0.18, 0.022], [-0.08, 0.016], [0.1, 0.022]].forEach((q, i) => {
      const h = [2.6, 3.2, 1.9][i];
      cy(g, q[1], q[1], h, MT.iron, q[0], 0.45 + h / 2, -0.05);
      for (let y = 0.75; y < h; y += 0.8) bx(g, q[1] * 3.4, 0.03, 0.05, STEEL, q[0], y, -0.06);
    });
    wireOut(g);
  }
  // κάλτσες στο τζάκι: τσόχα με γούνινο ρέλι, μαυρισμένες από τον καπνό
  {
    const s = new THREE.Shape();
    s.moveTo(-0.075, 0.2);
    s.lineTo(0.075, 0.2);
    s.lineTo(0.072, -0.04);
    s.bezierCurveTo(0.08, -0.12, 0.2, -0.13, 0.205, -0.2);
    s.bezierCurveTo(0.2, -0.275, 0.09, -0.28, 0.01, -0.255);
    s.bezierCurveTo(-0.07, -0.23, -0.085, -0.13, -0.075, 0);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 10 });
    [-1.6, 0, 1.6].forEach((x, i) => {
      const g = new THREE.Group();
      g.position.set(x, 2.68, -33.64);
      g.rotation.z = [0.05, -0.04, 0.07][i];
      scene.add(g);
      const m = put(g, geo, WO([0x5e1016, 0x1d3a26, 0x5a5248][i]), 0, 0, 0);
      m.geometry.attributes.uv.needsUpdate = true;
      const c = put(g, new THREE.TorusGeometry(0.066, 0.036, 8, 20), WO(0xa39a88), 0, 0.2, 0.015, Math.PI / 2, 0, 0);
      c.scale.set(1.25, 0.72, 1.15);
      put(g, new THREE.TorusGeometry(0.022, 0.004, 5, 12), CANDLE.black, 0, 0.26, 0.01);
    });
  }
  // τραπεζαρία: στρωμένη για έξι που δεν ήρθαν ποτέ
  {
    const g = new THREE.Group();
    g.position.set(8, 0.9, -3);
    scene.add(g);
    const PL8 = lathe([[0, 0.012], [0.07, 0.012], [0.085, 0.018], [0.125, 0.03], [0.128, 0.034], [0.085, 0.024], [0.07, 0.019], [0, 0.019]].slice().reverse().map((p) => p), 26),
      CHINA = std(0xa8a294, 0.35),
      PEW = std(0x6d6a63, 0.42, 0.85),
      CUP = lathe([[0, 0], [0.036, 0], [0.034, 0.008], [0.009, 0.02], [0.008, 0.07], [0.03, 0.09], [0.041, 0.13], [0.038, 0.17], [0.034, 0.17], [0.036, 0.13], [0.026, 0.098], [0, 0.094]], 18);
    CHINA.side = THREE.DoubleSide;
    [-2, 0, 2].forEach((x, i) =>
      [-1, 1].forEach((s) => {
        put(g, PL8, CHINA, x + 0.03 * s, 0, s * 0.52);
        [-0.17, 0.17].forEach((q, k) => {
          bx(g, 0.012, 0.004, 0.13, PEW, x + q, 0.004, s * 0.53);
          if (k) bx(g, 0.018, 0.004, 0.09, PEW, x + q, 0.004, s * 0.43);
          else [-0.008, 0, 0.008].forEach((e) => bx(g, 0.004, 0.004, 0.05, PEW, x + q + e, 0.004, s * 0.44));
        });
        if (i === 1 && s > 0) put(g, CUP, PEW, x + 0.27, 0.036, s * 0.3, 0, 0.6, Math.PI / 2); // πεσμένο ποτήρι
        else put(g, CUP, PEW, x + 0.21 * s, 0, s * 0.31);
      }),
    );
    // χυμένο κρασί
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), BLOODM[1]);
    w.rotation.set(-Math.PI / 2, 0, 0.4);
    w.position.set(0.5, 0.003, 0.36);
    g.add(w);
    // μπουκάλι
    put(g, lathe([[0, 0], [0.042, 0], [0.043, 0.16], [0.036, 0.19], [0.014, 0.225], [0.013, 0.29], [0.016, 0.292], [0.016, 0.305], [0, 0.305]], 18), std(0x10180f, 0.1), 0.32, 0, -0.16);
  }

  // ---- Το κεφάλι ξυπνά ----
  let woke = 0,
    seenT = 0;
  const v = new THREE.Vector3(),
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    mm = new THREE.Matrix4();
  const tick = (dt) => {
    const r = ROOMS[3],
      here = !INT.on && !PRI.on && lvl === "up" && r.open && Math.abs(PL.x - r.x) < 3.2 && PL.z > CZ1 + 0.3;
    if (!here && woke <= 0) return;
    woke = clamp(woke + (here ? dt * 1.4 : -dt * 0.8), 0, 1);
    if (here && !seenT) {
      seenT = 1;
      snd(70, 1.1, "sawtooth", 0.16, 120); // σερβοκινητήρας
      later(() => snd(520, 0.12, "square", 0.08, -200), 700);
    }
    if (!here && woke <= 0) seenT = 0;
    const k = woke * woke * (0.82 + 0.18 * Math.sin(performance.now() / 130)) * (woke < 0.6 && Math.random() < 0.3 ? 0.2 : 1);
    HEAD.eyes.forEach((e, i) => {
      e.m.color.setRGB(0.02 + (i ? 3.4 : 3.0) * k, 0.01 + (i ? 0.16 : 2.0) * k, 0.01 + 0.08 * k);
      e.s.material.color.setHex(i ? 0xff2410 : 0xffc020);
      e.s.material.opacity = 0.65 * k;
    });
    // γυρίζει αργά προς τον παίκτη
    HEAD.updateMatrixWorld();
    v.set(PL.x, PL.y + 1.5, PL.z);
    HEAD.parent.worldToLocal(v);
    mm.lookAt(v, HEAD.position, HEAD.up);
    q1.setFromRotationMatrix(mm);
    q0.identity().slerp(q1, 0.75);
    HEAD.quaternion.slerp(q0, Math.min(1, dt * 1.8 * woke));
  };
  return { tick, HEAD, put, bx, cy, soft, gear, lathe, std, WO, BLACK, STEEL, GLASS, canvas, decal, wake: () => woke };
})();
