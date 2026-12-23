// Οι υπόλοιποι χαρακτήρες με ρεαλιστικό σώμα: ο Στρατηγός, οι εργάτες, οι κρατούμενοι και οι τσολιάδες.
//
// Όλοι μοιράζονται ΕΝΑ μοντέλο σώματος και τις ίδιες έτοιμες κινήσεις με τον ήρωα (αρχεία hero*.glb).
// Το μοντέλο φορτώνει μία φορά και αντιγράφεται· αλλάζουν μόνο τα χρώματα των ρούχων (ίδια μέθοδος
// με το js/02b-human.js) και τα εξαρτήματα που κρέμονται στα κόκαλα (πηλήκιο, μάσκα, φέσι...).
//
// Το παιχνίδι συνεχίζει να κινεί τις παλιές φιγούρες όπως πάντα (θέση, στροφή, walk()). Εδώ απλώς
// κρύβονται τα παλιά σχήματα και πάνω στην ίδια ομάδα κρέμεται το νέο σώμα. Αν τα αρχεία δεν
// φορτώσουν, μένουν οι παλιές φιγούρες. Με ?oldnpc στη διεύθυνση φαίνονται οι παλιές, για σύγκριση.
const NPC = { list: [], ready: false, on: !/[?&]oldnpc\b/.test(location.search) };
(function () {
  if (!NPC.on || !THREE.GLTFLoader || !THREE.SkeletonUtils || typeof NPCQ === "undefined") return;
  const GL = new THREE.GLTFLoader(),
    SKIN0 = 0xc68d62, // ο τόνος δέρματος που έχει ήδη η εικόνα του σώματος
    GREY = 205,
    N = 512, // οι εικόνες των αντιγράφων είναι μικρότερες από του ήρωα, για οικονομία μνήμης
    TEX = {},
    HAIR = {},
    MATS = {};
  let base = null,
    bodyMat = null,
    srcData = null,
    hairMesh = null,
    clips = null,
    mask = null,
    maskN = 0;
  const ok = () => {
    if (base && clips && mask && srcData && hairMesh) NPC.ready = true;
  };
  const mi = new Image();
  mi.onload = () => {
    const c = document.createElement("canvas");
    c.width = c.height = maskN = mi.width;
    const x = c.getContext("2d");
    x.drawImage(mi, 0, 0);
    mask = x.getImageData(0, 0, maskN, maskN).data;
    ok();
  };
  mi.src = "assets/models/hero_mask.png";
  GL.load("assets/models/hero.glb", (g) => {
    g.scene.traverse((o) => {
      if (o.isSkinnedMesh && /Superhero/.test(o.material.name)) {
        bodyMat = o.material;
        const c = document.createElement("canvas");
        c.width = c.height = N;
        const x = c.getContext("2d");
        x.drawImage(o.material.map.image, 0, 0, N, N);
        srcData = x.getImageData(0, 0, N, N);
      }
    });
    base = g.scene;
    GL.load("assets/models/hero_hair.glb", (h) => {
      h.scene.traverse((o) => o.isSkinnedMesh && (hairMesh = o));
      ok();
    });
    GL.load("assets/models/hero_anims.glb", (a) => {
      const pelvis = base.getObjectByName("pelvis"),
        src = a.scene.getObjectByName("pelvis"),
        k = pelvis.position.length() / ((src && src.position.length()) || 1);
      clips = {};
      a.animations.forEach((c) => {
        c.tracks = c.tracks.filter(
          (t) => /\.quaternion$/.test(t.name) || t.name === "pelvis.position",
        );
        const pt = c.tracks.find((t) => t.name === "pelvis.position");
        if (pt) for (let i = 0; i < pt.values.length; i++) pt.values[i] *= k;
        clips[c.name] = c;
      });
      ok();
    });
  });

  // Σκουραίνει ένα χρώμα (k: 0 μαύρο, 1 όπως είναι).
  const dark = (c, k) =>
    (Math.round(((c >> 16) & 255) * k) << 16) |
    (Math.round(((c >> 8) & 255) * k) << 8) |
    Math.round((c & 255) * k);
  // Ξεθωριάζει ένα χρώμα προς το γκρι (k: 0 όπως είναι, 1 τελείως γκρι).
  const grey = (c, k) => {
    const r = (c >> 16) & 255,
      g = (c >> 8) & 255,
      b = c & 255,
      m = (r + g + b) / 3;
    return (
      (Math.round(r + (m - r) * k) << 16) |
      (Math.round(g + (m - g) * k) << 8) |
      Math.round(b + (m - b) * k)
    );
  };
  // Η εικόνα του σώματος βαμμένη για μια συγκεκριμένη εμφάνιση. Όσοι έχουν ίδια χρώματα τη μοιράζονται.
  function texOf(L) {
    const key = [L.coat, L.pants, L.skin, L.boots || 0].join("_");
    if (TEX[key]) return TEX[key];
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const d = new ImageData(new Uint8ClampedArray(srcData.data), N, N),
      p = d.data,
      ch = (v, s) => ((v >> s) & 255) / 255,
      coat = [ch(L.coat, 16), ch(L.coat, 8), ch(L.coat, 0)],
      pants = [ch(L.pants, 16), ch(L.pants, 8), ch(L.pants, 0)],
      skin = [16, 8, 0].map((s) => ch(L.skin, s) / ch(SKIN0, s)),
      boots = L.boots == null ? null : [ch(L.boots, 16), ch(L.boots, 8), ch(L.boots, 0)],
      k = maskN / N;
    for (let y = 0; y < N; y++) {
      const my = Math.floor(y * k) * maskN;
      for (let x = 0; x < N; x++) {
        const i = (y * N + x) * 4,
          m = mask[(my + Math.floor(x * k)) * 4];
        if (m < 43) {
          p[i] = p[i] * skin[0];
          p[i + 1] = p[i + 1] * skin[1];
          p[i + 2] = p[i + 2] * skin[2];
        } else if (m < 213) {
          const q = m < 128 ? coat : pants,
            g = p[i] / GREY;
          p[i] = 255 * q[0] * g;
          p[i + 1] = 255 * q[1] * g;
          p[i + 2] = 255 * q[2] * g;
        } else if (boots) {
          const g = (p[i] + p[i + 1] + p[i + 2]) / 300;
          p[i] = 255 * boots[0] * g;
          p[i + 1] = 255 * boots[1] * g;
          p[i + 2] = 255 * boots[2] * g;
        }
      }
    }
    c.getContext("2d").putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.flipY = false;
    t.encoding = THREE.sRGBEncoding;
    t.wrapS = bodyMat.map.wrapS;
    t.wrapT = bodyMat.map.wrapT;
    t.anisotropy = 2;
    const m = bodyMat.clone();
    m.map = t;
    return (TEX[key] = m);
  }
  // μαλλιά ή φρύδια (src: το αρχικό τους υλικό) στο χρώμα του χαρακτήρα
  function hairOf(c, src) {
    const k = c + (src ? "b" : "");
    if (HAIR[k]) return HAIR[k];
    const m = (src || hairMesh.material).clone();
    m.color.setHex(c).multiplyScalar(src ? 0.35 : 0.7);
    return (HAIR[k] = m);
  }
  const mat = (c, r, me, em) =>
    MATS[c + "_" + r + "_" + me + "_" + em] ||
    (MATS[c + "_" + r + "_" + me + "_" + em] = em
      ? new THREE.MeshBasicMaterial({ color: c, fog: false })
      : new THREE.MeshStandardMaterial({
          // ίδια απόδοση χρώματος με την εικόνα του σώματος, αλλιώς τα εξαρτήματα βγαίνουν ξεπλυμένα
          color: new THREE.Color(c).convertSRGBToLinear(),
          roughness: r,
          metalness: me || 0,
        }));

  // Η εμφάνιση κάθε χαρακτήρα. Τα χρώματα είναι πιο σκοτεινά από τα παλιά και το δέρμα πιο χλωμό.
  const NCU = [0x141d38, 0x18243f, 0x0f172e];
  function lookOf(q) {
    const o = q.o;
    if (q.shade)
      return {
        kind: "shade",
        wear: { coat: 0x101016, pants: 0x08080b, boots: 0x060607, noHead: true, fabric: { coat: "wool" } },
        coat: 0x0a0a0f,
        pants: 0x050507,
        boots: 0x030304,
        skin: 0x0b0b0e,
        hair: null,
        noFace: true,
        vis: 2.2 / 1.81, // ψηλότερος από άνθρωπο
        wide: 0.88, // και πιο λιγνός
      };
    if (q.nc)
      return {
        kind: "evz",
        wear: { coat: 0xb4ae9c, pants: null, boots: 0x5a0d12, vest: NCU[q.k % 3], trim: 0xb8902f, fabric: { coat: "wool" } },
        coat: 0xb4ae9c,
        pants: 0xb9b4a6,
        boots: 0x5a0d12,
        skin: 0x9c9a94,
        hair: 0x0c0c0c,
        vis: 3.9 / 1.81, // το ύψος που είχαν οι ξύλινες φιγούρες
        wide: 1.12,
      };
    if (o.santa)
      return {
        kind: "gen",
        wear: { coat: 0x2c070d, pants: 0x0c0a0d, boots: 0x0a0707, noHead: true, fabric: { coat: "wool" } },
        coat: 0x26060b,
        pants: 0x08090c,
        boots: 0x050506,
        skin: 0x0e0e12, // χέρια τυλιγμένα σε σκούρους επιδέσμους
        hair: null,
        noFace: true,
        shadow: true,
        wide: 1.22,
      };
    if (o.gen)
      return {
        kind: "old",
        wear: { coat: 0x3c4a30, pants: 0x2a3122, boots: 0x15110e, fabric: { coat: "wool" } },
        coat: dark(o.coat, 0.8),
        pants: dark(o.pants, 0.8),
        boots: 0x121212,
        skin: o.skin,
        hair: 0xe6e6e6,
        wide: 1.15,
      };
    return {
      kind: "worker",
      wear: { coat: dark(grey(o.coat, 0.4), 0.72), pants: dark(grey(o.pants, 0.45), 0.6), boots: 0x2a1c12, fabric: { coat: q.o.coat % 2 ? "knit" : "wool" } },
      coat: dark(grey(o.coat, 0.45), 0.42),
      pants: dark(grey(o.pants, 0.5), 0.36),
      boots: dark(o.boots, 0.7),
      skin: dark(o.skin, 0.86),
      hair: o.hair == null ? 0x2a1c12 : o.hair,
      // Οι παλιοί «εργάτες» ήταν μικροσκοπικοί (0,66). Με ανθρώπινες αναλογίες θα έμοιαζαν με
      // μινιατούρες δίπλα στον ήρωα, γι' αυτό το νέο σώμα έχει ύψος κοντού ενήλικα.
      vis: (o.s || 1) < 0.8 ? 0.88 / (o.s || 1) : 1 / (o.s || 1),
    };
  }

  // ---- Σχήματα για τις στολές ----
  // Κουκούλα: μυτερή κορυφή που γέρνει πίσω, άνοιγμα σαν γοτθική αψίδα (op: μισό πλάτος σε ακτίνια).
  const VOID = new THREE.MeshBasicMaterial({ color: 0x000000, fog: true }),
    SHAPE = {},
    once = (k, f) => {
      if (!SHAPE[k]) {
        SHAPE[k] = f();
        SHAPE[k].userData.keep = true; // κοινό σχήμα ή υλικό: δεν σβήνεται όταν αλλάζει στολή ο ήρωας
      }
      return SHAPE[k];
    },
    hoodGeo = (op, dy) =>
      once("hood" + op, () =>
        CLOTH.drape(
          [
            { y: 1.938 + (dy || 0), x: 0.018, z: 0.026, c: -0.098 },
            { y: 1.906 + (dy || 0) * 0.6, x: 0.074, z: 0.086, c: -0.062, f: 0.02 },
            { y: 1.848, x: 0.112, z: 0.148, c: -0.014, f: 0.03 },
            { y: 1.785, x: 0.131, z: 0.18, c: 0.004, open: op * 0.42, f: 0.035 },
            { y: 1.71, x: 0.139, z: 0.176, c: 0.002, open: op, f: 0.04 },
            { y: 1.63, x: 0.137, z: 0.164, c: -0.002, open: op * 0.98, f: 0.045 },
            { y: 1.555, x: 0.14, z: 0.156, c: -0.006, open: op * 0.7, f: 0.05 },
            { y: 1.485, x: 0.172, z: 0.162, c: -0.012, open: op * 0.22, f: 0.06 },
          ],
          { rows: 4, n: 64, k: [5, 9, 16], seed: 4, w: 7 },
        ),
      ),
    mantleGeo = (rag) =>
      once("mantle" + rag, () =>
        CLOTH.drape(
          [
            { y: 1.59, x: 0.118, z: 0.122, c: -0.022 },
            { y: 1.53, x: 0.192, z: 0.154, c: -0.022, f: 0.02 },
            { y: 1.48, x: 0.262, z: 0.18, c: -0.026, f: 0.03 },
            { y: 1.41, x: 0.312, z: 0.2, c: -0.026, f: 0.045 },
            { y: 1.31, x: 0.338, z: 0.215, c: -0.024, f: 0.07 },
            { y: 1.2, x: 0.348, z: 0.226, c: -0.022, f: 0.1 },
          ],
          { rows: 4, n: 88, k: [6, 11, 19], seed: 9, rag, w: 12 },
        ),
      ),
    robeGeo = (hem, rag, open) =>
      once("robe" + hem, () =>
        CLOTH.drape(
          [
            { y: 1.36, x: 0.206, z: 0.162, c: -0.018 },
            { y: 1.2, x: 0.194, z: 0.164, c: -0.008, f: 0.02 },
            { y: 1.07, x: 0.183, z: 0.16, c: -0.012, f: 0.03 },
            { y: 0.93, x: 0.222, z: 0.202, c: -0.022, f: 0.05 },
            { y: 0.72, x: 0.278, z: 0.268, c: -0.024, open: open ? 0.06 : 0, f: 0.075 },
            { y: lerp2(0.72, hem, 0.55), x: 0.335, z: 0.33, c: -0.028, open: open ? 0.2 : 0, f: 0.095 },
            { y: hem, x: 0.392, z: 0.392, c: -0.034, open: open ? 0.34 : 0, f: 0.11 },
          ],
          { rows: 4, n: 96, k: [6, 13, 21], seed: 14, rag, w: 14 },
        ),
      ),
    lerp2 = (a, b, k) => a + (b - a) * k,
    // φαρδύ μανίκι που ανοίγει στον καρπό· κρέμεται από τον πήχη
    cuffGeo = (r) =>
      once("cuff" + r, () =>
        CLOTH.drape(
          [
            { y: -0.03, x: 0.062, z: 0.062, f: 0.02 },
            { y: -0.12, x: 0.068, z: 0.07, f: 0.05 },
            { y: -0.2, x: r * 0.86, z: r * 0.92, c: 0.006, f: 0.09 },
            { y: -0.265, x: r, z: r * 1.12, c: 0.014, f: 0.12 },
          ],
          { rows: 3, n: 36, k: [4, 7, 12], seed: 3, rag: 0.05, w: 4 },
        ),
      ),
    cuff = (n, q, m, r) => {
      const b = n.bones["lowerarm_" + q];
      if (!b) return;
      const o = new THREE.Mesh(cuffGeo(r), m);
      o.scale.y = -1; // στο κόκαλο του πήχη ο καρπός είναι προς το +y
      b.add(o);
      return o;
    },
    glow = (r, g, b) => once("glow" + r + g + b, () => { const m = new THREE.MeshBasicMaterial({ fog: false }); m.color.setRGB(r, g, b); return m; }),
    // άλως γύρω από τα μάτια, για να ξεχωρίζουν από μακριά μέσα στην ομίχλη
    halo = (p, c, size, op, y) => {
      const s = new THREE.Sprite(once("halo" + c, () => new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
      s.position.set(0, y, 0.15);
      s.scale.set(size, size * 0.62, 1);
      p.add(s);
    },
    bladeGeo = () =>
      once("blade", () => {
        const s = new THREE.Shape();
        s.moveTo(0.09, -0.018);
        s.quadraticCurveTo(0.34, -0.05, 0.62, 0.075);
        s.quadraticCurveTo(0.36, 0.006, 0.09, 0.02);
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 14 });
        g.rotateY(-Math.PI / 2);
        return g;
      }),
    stockGeo = () =>
      once("stock", () => {
        const s = new THREE.Shape();
        s.moveTo(-0.32, -0.075);
        s.lineTo(-0.32, 0.012);
        s.quadraticCurveTo(-0.14, 0.022, -0.04, 0.014);
        s.lineTo(0.52, 0.012);
        s.lineTo(0.52, -0.012);
        s.lineTo(0.14, -0.022);
        s.quadraticCurveTo(-0.02, -0.024, -0.08, -0.036);
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 8 });
        g.translate(0, 0, -0.01);
        g.rotateY(-Math.PI / 2);
        return g;
      });

  // Εξαρτήματα πάνω στα κόκαλα. Οι συντεταγμένες είναι του μοντέλου σε όρθια στάση: ύψος σε μέτρα
  // από το πάτωμα (κορυφή κεφαλιού 1,81, μάτια 1,695), +z μπροστά, +x το αριστερό χέρι του.
  function dress(n, A) {
    const add = (p, geo, m, x, y, z, sx, sy, sz) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x || 0, y || 0, z || 0);
      if (sx != null) o.scale.set(sx, sy, sz);
      p.add(o);
      return o;
    };
    const S = (r) => new THREE.SphereGeometry(r, 14, 10),
      C = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 18),
      Bx = (x, y, z) => new THREE.BoxGeometry(x, y, z),
      GOLD = mat(0xd4af37, 0.35, 0.8),
      BLK = mat(0x0b0b0c, 0.5, 0.1),
      STEEL = mat(0x8a929c, 0.32, 0.9),
      k = n.L.kind;
    if (k === "clean") {
      // ο καθαριστής: τραγιάσκα και λερωμένη ποδιά
      const hd = A("Head"),
        CAP = mat(0x2c4f78, 0.9, 0),
        AP = mat(0xb9b29c, 0.95, 0);
      AP.side = THREE.DoubleSide;
      add(hd, S(0.118), CAP, 0, 1.772, -0.012, 1, 0.56, 1.08);
      add(hd, C(0.112, 0.112, 0.022), CAP, 0, 1.752, -0.01, 1, 1, 1.05);
      add(hd, C(0.1, 0.1, 0.012, 18), mat(0x1c3350, 0.8, 0), 0, 1.75, 0.075, 0.92, 1, 0.72);
      add(hd, S(0.012), CAP, 0, 1.84, -0.012);
      const sp = A("spine_03"),
        pv = A("pelvis");
      add(sp, new THREE.CylinderGeometry(0.168, 0.166, 0.3, 14, 1, true, -0.78, 1.56), AP, 0, 1.2, -0.012, 1, 1, 0.9);
      [-1, 1].forEach((s) => (add(sp, Bx(0.022, 0.2, 0.008), AP, s * 0.098, 1.42, 0.085).rotation.x = -0.35));
      add(pv, new THREE.CylinderGeometry(0.178, 0.235, 0.46, 16, 1, true, -1.05, 2.1), AP, 0, 0.83, 0.004, 1, 1, 0.98);
      add(pv, C(0.176, 0.176, 0.03, 22), AP, 0, 1.055, -0.008);
      add(pv, Bx(0.1, 0.09, 0.006), mat(0x9a937e, 0.95, 0), 0.07, 0.86, 0.212).rotation.x = -0.1;
    }
    if (k === "old") {
      const sh = A("spine_03");
      [-1, 1].forEach((s) => {
        add(sh, Bx(0.13, 0.022, 0.09), GOLD, s * 0.17, 1.492, -0.03);
        add(sh, S(0.012), GOLD, s * 0.05, 1.33, 0.118);
        add(sh, S(0.012), GOLD, s * 0.05, 1.23, 0.112);
      });
      const hd = A("Head"),
        cloth = mat(k === "gen" ? 0x262d20 : 0x323d25, 0.85, 0);
      // πηλήκιο: στεφάνι, φαρδύς δίσκος, γείσο, σήμα
      add(hd, C(0.098, 0.094, 0.05), cloth, 0, 1.8, -0.01);
      add(hd, C(0.135, 0.1, 0.05), cloth, 0, 1.845, -0.01);
      add(hd, C(0.1, 0.1, 0.012, 18), BLK, 0, 1.778, 0.06, 1, 1, 0.75);
      add(hd, C(0.099, 0.099, 0.014), mat(0x5a0d12, 0.6, 0), 0, 1.79, -0.01);
      add(hd, S(0.016), GOLD, 0, 1.815, 0.09, 1, 1.2, 0.5);
    }
    if (k === "gen") {
      // Ο Στρατηγός: σκοτεινή φιγούρα με βαθυκόκκινη κουκούλα και σκισμένη κάπα. Δικό μας σχέδιο.
      const hd = A("Head"),
        sp = A("spine_03"),
        pv = A("pelvis"),
        RED = CLOTH.mat("wool", 0x3e0a12),
        ROBE = CLOTH.mat("wool", 0x27090e);
      add(hd, S(0.125), VOID, 0, 1.69, -0.002, 0.93, 1.25, 0.95); // μαύρο κενό στη θέση του προσώπου
      add(hd, hoodGeo(0.62), RED);
      // τα δύο μάτια του παιχνιδιού γίνονται κόκκινες λοξές σχισμές που καίνε
      const EYE = glow(3.4, 0.16, 0.06);
      n.eyes.forEach((e) => {
        const l = e.userData.eye === "y";
        hd.add(e);
        e.material = EYE;
        e.position.set(l ? -0.036 : 0.036, 1.7, 0.127);
        e.scale.set(0.62, 0.2, 0.3);
        e.rotation.set(0, 0, l ? -0.38 : 0.38);
        e.visible = true;
      });
      halo(hd, 0xff2a10, 0.3, 0.5, 1.7);
      // κάπα στους ώμους, με σκισμένη άκρη και σιδερένια πόρπη
      add(sp, mantleGeo(0.1), RED);
      [-1, 1].forEach((d) => add(sp, C(0.021, 0.021, 0.012, 14), STEEL, d * 0.055, 1.452, 0.178).rotation.set(1.35, 0, 0));
      add(sp, Bx(0.1, 0.008, 0.006), STEEL, 0, 1.452, 0.184);
      // ρόμπα ως τη γάμπα, ανοιχτή μπροστά για να περπατά, και δερμάτινη ζώνη
      add(pv, robeGeo(0.3, 0.2, 5), ROBE);
      add(pv, CLOTH.drape([{ y: 1.105, x: 0.187, z: 0.163, c: -0.012 }, { y: 1.07, x: 0.195, z: 0.171, c: -0.012 }, { y: 1.035, x: 0.194, z: 0.172, c: -0.012 }], { rows: 1, n: 40 }), CLOTH.mat("leather", 0x1a0f0a));
      add(pv, Bx(0.062, 0.05, 0.014), STEEL, 0, 1.07, 0.163);
      ["l", "r"].forEach((q) => cuff(n, q, RED, 0.095));
      // σκοτεινή κυρτή λεπίδα στο δεξί χέρι (ο ήρωας με αυτή τη μορφή κρατά τα δικά του)
      if (n.L.hero) return;
      const hold = new THREE.Group();
      hold.position.set(0, 0.09, 0.03);
      n.bones.hand_r.add(hold);
      add(hold, bladeGeo(), mat(0x7a828c, 0.28, 0.95));
      add(hold, C(0.014, 0.012, 0.15, 10), CLOTH.mat("leather", 0x120b08), 0, 0, 0.01).rotation.x = Math.PI / 2;
      add(hold, Bx(0.012, 0.085, 0.016), STEEL, 0, 0.004, 0.088);
    }
    if (k === "shade") {
      // Ο Παρατηρητής: ψηλή, λιγνή, κατάμαυρη φιγούρα με βαθιά κουκούλα και δύο λευκά μάτια.
      // Ίδιο ύφος με τον Στρατηγό, αλλά χωρίς όπλο: μακριά νύχια και ρόμπα ως το πάτωμα.
      const hd = A("Head"),
        sp = A("spine_03"),
        pv = A("pelvis"),
        CL = CLOTH.mat("wool", 0x17171e),
        EYE = glow(2.1, 2.5, 2.9);
      add(hd, S(0.125), VOID, 0, 1.69, -0.004, 0.93, 1.27, 0.93);
      add(hd, hoodGeo(0.46, -0.018), CL);
      [-1, 1].forEach((d) => add(hd, S(0.011), EYE, d * 0.034, 1.695, 0.122, 1.25, 0.7, 0.4));
      halo(hd, 0x9fc4ff, 0.22, 0.3, 1.695);
      add(sp, mantleGeo(0.24), CL);
      add(pv, robeGeo(0.06, 0.16, 0), CL);
      ["l", "r"].forEach((q) => cuff(n, q, CL, 0.12));
      // μακριά νύχια στα δύο χέρια
      const NAIL = mat(0x1a1a20, 0.5, 0.3);
      ["hand_l", "hand_r"].forEach((h) => {
        const b = n.bones[h];
        if (!b) return;
        for (let i = -1; i <= 1; i++) {
          const c = add(b, new THREE.ConeGeometry(0.008, 0.16, 5), NAIL, i * 0.02, 0.17, 0.01);
          c.rotation.z = -i * 0.18;
        }
      });
    }
    if (k === "grandpa") {
      // γυαλιά με λεπτό σκελετό
      const hd = A("Head");
      [-1, 1].forEach((s) => {
        add(hd, new THREE.TorusGeometry(0.027, 0.0035, 6, 20), GOLD, s * 0.035, 1.692, 0.1);
        add(hd, Bx(0.004, 0.004, 0.1), GOLD, s * 0.066, 1.695, 0.052).rotation.y = -s * 0.12;
      });
      add(hd, Bx(0.018, 0.004, 0.004), GOLD, 0, 1.697, 0.104);
    }
    if (k === "old" || k === "grandpa") {
      const hd = A("Head"),
        W = mat(0xe8e8e8, 0.9, 0);
      add(hd, S(0.06), W, 0, 1.615, 0.055, 1.05, 1.25, 0.75);
      add(hd, S(0.03), W, 0, 1.652, 0.098, 1.7, 0.4, 0.5);
    }
    if (k === "evz") {
      const hd = A("Head"),
        pv = A("pelvis"),
        FELT = mat(0x7a0f16, 0.95, 0),
        SILK = mat(0x0b0b0e, 0.6, 0);
      // φέσι με στρογγυλεμένη κορυφή, λίγο γερτό, και μακριά μεταξωτή φούντα ως τον ώμο
      const fez = add(hd, new THREE.LatheGeometry([[0, 0.112], [0.05, 0.112], [0.07, 0.108], [0.079, 0.096], [0.086, 0.05], [0.096, 0], [0.09, -0.002]].map((p) => new THREE.Vector2(...p)), 28), FELT, 0, 1.768, 0.004, 1.1, 1.2, 1.22);
      fez.rotation.set(-0.1, 0, -0.05);
      add(hd, S(0.009), SILK, 0.006, 1.876, -0.014);
      add(hd, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.006, 1.876, -0.014], [0.07, 1.884, -0.03], [0.128, 1.84, -0.042], [0.142, 1.74, -0.048]].map((p) => new THREE.Vector3(...p))), 14, 0.0045, 6), SILK);
      add(hd, CLOTH.drape([{ y: 1.77, x: 0.007, z: 0.007 }, { y: 1.745, x: 0.017, z: 0.017 }, { y: 1.66, x: 0.02, z: 0.02, f: 0.12 }, { y: 1.55, x: 0.026, z: 0.024, f: 0.2 }], { n: 22, rows: 2, k: [5, 8, 11] }), SILK, 0.142, -0.02, -0.048);
      // μάτια που φέγγουν μέσα από τις κόγχες
      if (!n.L.hero) [-1, 1].forEach((s) => add(hd, S(0.0105), glow(0.75, 1.5, 2.3), s * 0.0325, 1.6955, 0.083, 1.2, 0.62, 0.5));
      // φουστανέλα με δίπλες και ζώνη
      add(pv, CLOTH.drape([{ y: 1.075, x: 0.172, z: 0.152, c: -0.014, f: 0.02 }, { y: 1.0, x: 0.21, z: 0.19, c: -0.016, f: 0.045 }, { y: 0.88, x: 0.27, z: 0.25, c: -0.018, f: 0.06 }, { y: 0.73, x: 0.325, z: 0.305, c: -0.018, f: 0.065 }], { pleat: 38, n: 152, rows: 2, w: 12 }), CLOTH.mat("wool", 0xc2bba8));
      add(pv, CLOTH.drape([{ y: 1.1, x: 0.182, z: 0.162, c: -0.012 }, { y: 1.07, x: 0.186, z: 0.167, c: -0.012 }, { y: 1.04, x: 0.187, z: 0.168, c: -0.012 }], { rows: 1, n: 36 }), CLOTH.mat("leather", 0x140d0a));
      add(pv, Bx(0.056, 0.044, 0.012), GOLD, 0, 1.07, 0.158);
      // μαύρες φούντες στα τσαρούχια
      ["l", "r"].forEach((q) => {
        const J = n.J["ball_" + q];
        add(A("ball_" + q), S(0.036), SILK, J.x * 1.02, J.y + 0.03, J.z + 0.034, 1.05, 0.8, 1);
      });
      // ξιφολόγχη στο δεξί χέρι
      if (n.L.hero) return;
      const hold = new THREE.Group();
      hold.position.set(0, 0.09, 0.03);
      n.bones.hand_r.add(hold);
      n.hold = hold;
      const WOOD = mat(0x3a2010, 0.55, 0),
        IRON = mat(0x23262b, 0.38, 0.85);
      add(hold, stockGeo(), WOOD);
      add(hold, C(0.0095, 0.012, 0.62, 10), IRON, 0, 0.018, 0.44).rotation.x = Math.PI / 2;
      add(hold, Bx(0.02, 0.032, 0.13), IRON, 0, 0.02, 0.1);
      add(hold, C(0.005, 0.005, 0.05, 8), IRON, 0.026, 0.026, 0.07).rotation.z = 1.2;
      add(hold, Bx(0.004, 0.022, 0.3), STEEL, 0, 0.0, 0.86);
      add(hold, Bx(0.014, 0.034, 0.02), STEEL, 0, 0.008, 0.71);
    }
  }

  NPC.dress = dress; // τις ίδιες στολές φορά και ο ήρωας, από το μενού εμφάνισης (HUMAN.setForm)

  const fuse = [];
  function build(q) {
    const g = q.g,
      L = lookOf(q),
      wrap = new THREE.Group(),
      root = THREE.SkeletonUtils.clone(base),
      n = { g, q, L, wrap, bones: {}, eyes: [], acts: {}, cur: null, sp: 0 };
    let body = null;
    if (L.wear && L.wear.coat != null && L.kind !== "evz") L.coat = L.wear.coat; // το λίγο ζωγραφιστό ρούχο που φαίνεται στον λαιμό και στον καρπό
    root.traverse((m) => {
      if (m.isBone) {
        n.bones[m.name] = m;
        m.userData.q0 = m.quaternion.clone(); // όρθια στάση, για τις δικές μας πόζες (χαιρετισμός)
      }
      if (!m.isSkinnedMesh) return;
      m.castShadow = !!L.shadow;
      if (/Superhero/.test(m.material.name)) {
        body = m;
        m.material = texOf(L);
      } else if (L.noFace) m.visible = false;
      else if (/^MI_Hair/.test(m.material.name) && L.hair != null) m.material = hairOf(L.hair, m.material);
    });
    // πραγματικά ρούχα, κομμένα από το ίδιο σώμα (js/02a-cloth.js)
    const T = CLOTH.tailor(body, "hero");
    n.J = T.J;
    if (L.wear) n.wear = CLOTH.put(body, T, L.wear);
    if (L.hair != null && hairMesh) {
      const h = new THREE.SkinnedMesh(hairMesh.geometry, hairOf(L.hair));
      body.parent.add(h);
      h.bind(body.skeleton, body.bindMatrix);
    }
    // Τα παλιά σχήματα φεύγουν από τη σκηνή (μένουν μόνο οι αρθρώσεις, που τις στρίβει η λογική)· τα
    // φωτεινά μάτια του Στρατηγού κρατιούνται για το νέο κεφάλι.
    const old = [];
    (q.nc ? g : g.userData.body).traverse((m) => {
      if (!m.isMesh || m.userData.keep) return;
      if (m.userData.eye) n.eyes.push(m);
      else old.push(m);
      m.visible = false;
    });
    old.forEach((m) => !m.children.length && m.parent.remove(m));
    const v = L.vis || 1,
      w = v * (L.wide || 1);
    wrap.scale.set(w, v, w);
    wrap.add(root);
    g.add(wrap);
    g.updateMatrixWorld(true);
    // Βοηθητικός κόμβος κάτω από ένα κόκαλο, με άξονες ίδιους με του μοντέλου σε όρθια στάση.
    const A = (name) => {
      const b = n.bones[name],
        a = new THREE.Group();
      new THREE.Matrix4()
        .copy(b.matrixWorld)
        .invert()
        .multiply(wrap.matrixWorld)
        .decompose(a.position, a.quaternion, a.scale);
      b.add(a);
      return a;
    };
    dress(n, A);
    // τα εξαρτήματα κάθε κόκαλου γίνονται ένα σχήμα ανά υλικό (ο Στρατηγός είχε 35, μένουν 9)
    wrap.traverse((o) => o.isGroup && o.children.length > 1 && o !== root && fuse.push(o));
    fuse.splice(0).forEach((o) => SPEED.fuse(o, (m) => n.eyes.includes(m)));
    n.mixer = new THREE.AnimationMixer(root);
    n.h = v * g.scale.y; // ύψος σε σχέση με κανονικό άνθρωπο
    n.px = g.position.x;
    n.pz = g.position.z;
    play(n, "Idle_Loop", 1, 0);
    n.mixer.update(Math.random() * 2);
    NPC.list.push(n);
    q.n = n;
  }
  function play(n, name, rate, fade) {
    let a = n.acts[name];
    if (!a) {
      if (!clips[name]) return;
      a = n.acts[name] = n.mixer.clipAction(clips[name]);
    }
    a.timeScale = rate;
    if (a === n.cur) return;
    a.reset().fadeIn(fade).play();
    if (n.cur) n.cur.fadeOut(fade);
    n.cur = a;
  }
  // Στρατιωτικός χαιρετισμός στην επιθεώρηση: το δεξί χέρι ανεβαίνει στο μέτωπο, το όπλο περνά στο αριστερό.
  // Το χέρι λύνεται σαν τρίγωνο ώμος-αγκώνας-καρπός, οπότε ταιριάζει σε κάθε ύψος σώματος.
  NPC.salute = function (g, on) {
    const n = NPC.list.find((q) => q.g === g);
    if (!n) return false;
    n.salute = on;
    if (n.hold) n.bones[on ? "hand_l" : "hand_r"].add(n.hold);
    return true;
  };
  const v1 = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    qc = new THREE.Quaternion(),
    at = (n, x, y, z) => n.wrap.localToWorld(new THREE.Vector3(x, y, z));
  // στρίβει το κόκαλο b ώστε ο επόμενος κόμβος c να κοιτάζει προς το σημείο to (k: 0 καθόλου, 1 τελείως)
  function aim(b, c, to, k) {
    b.parent.getWorldQuaternion(qa);
    b.getWorldPosition(v1);
    v2.copy(c.position).normalize().applyQuaternion(b.userData.q0).applyQuaternion(qa);
    qb.setFromUnitVectors(v2, v1.subVectors(to, v1).normalize());
    qc.copy(qa).invert().multiply(qb).multiply(qa).multiply(b.userData.q0);
    b.quaternion.slerp(qc, k);
    b.updateMatrixWorld(true);
  }
  function saluteArm(n, k) {
    const B = n.bones,
      up = B.upperarm_r,
      lo = B.lowerarm_r,
      ha = B.hand_r,
      fi = B.middle_01_r || ha.children.find((c) => c.isBone);
    n.wrap.updateMatrixWorld(true);
    const S = up.getWorldPosition(new THREE.Vector3()),
      tip = at(n, -0.08, 1.735, 0.115),
      W = at(n, -0.215, 1.655, 0.12),
      a = lo.getWorldPosition(new THREE.Vector3()).distanceTo(S),
      b = ha.getWorldPosition(new THREE.Vector3()).distanceTo(lo.getWorldPosition(new THREE.Vector3())),
      u = W.clone().sub(S),
      d = Math.min(u.length(), (a + b) * 0.999),
      x = (a * a - b * b + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, a * a - x * x));
    u.normalize();
    // ο αγκώνας βγαίνει προς τα έξω
    const o = at(n, -1, 1.2, 0.25).sub(at(n, 0, 1.2, 0));
    o.addScaledVector(u, -o.dot(u)).normalize();
    aim(up, lo, S.clone().addScaledVector(u, x).addScaledVector(o, h), k);
    aim(lo, ha, W, k);
    if (fi) aim(ha, fi, tip, k);
  }
  const seen = (g) => {
    for (let o = g; o; o = o.parent) {
      if (!o.visible) return false;
      if (o === scene) return true;
    }
    return false;
  };
  const still = () => {};
  const far = (g, d) => {
    const dx = g.position.x - cam.position.x,
      dz = g.position.z - cam.position.z;
    return dx * dx + dz * dz > d * d;
  };

  // Όλα τα σώματα μαζί, πίσω από την οθόνη φόρτωσης, για να μη φτιάχνονται την ώρα που παίζεις.
  NPC.buildOne = build; // για το φωτογραφείο χαρακτήρων των δοκιμών
  NPC.buildAll = function () {
    if (!NPC.ready) return;
    NPCQ.forEach((q) => {
      if (q.done) return;
      q.done = true;
      try {
        build(q);
      } catch (e) {
        console.error(e);
      }
    });
  };
  NPC.tick = function (dt) {
    if (!NPC.ready) return;
    // Τα αντίγραφα φτιάχνονται όταν ο χαρακτήρας πλησιάσει, ένα σε κάθε καρέ, για να μην κολλάει.
    for (let i = 0; i < NPCQ.length; i++) {
      const q = NPCQ[i];
      if (q.done || !q.g.visible || !q.g.parent || far(q.g, 70)) continue;
      q.done = true;
      try {
        build(q);
      } catch (e) {
        console.error(e);
      }
      break;
    }
    for (const n of NPC.list) {
      const g = n.g,
        p = g.position;
      let v = dt > 0 ? Math.hypot(p.x - n.px, p.z - n.pz) / dt : 0;
      if (v > 14) v = 0; // τηλεμεταφορά, όχι περπάτημα
      n.px = p.x;
      n.pz = p.z;
      if (!seen(g) || far(g, Math.min(60, SPEED.fogFar() + 3))) {
        // χαμένος στην ομίχλη ή σε άλλη ζώνη: ούτε ζωγραφίζεται, ούτε κινείται, ούτε υπολογίζεται ο σκελετός του
        if (n.wrap.visible) {
          n.wrap.visible = false;
          n.wrap.updateMatrixWorld = still;
        }
        continue;
      }
      if (!n.wrap.visible) {
        n.wrap.visible = true;
        delete n.wrap.updateMatrixWorld;
      }
      n.sp += (v - n.sp) * Math.min(1, dt * 8);
      const s = n.sp / n.h,
        moving = n.q.nc ? n.sp > 0.12 : (g.userData.wAmt || 0) > 0.05;
      if (moving) {
        n.still = false;
        n.sal = 0;
        if (s > 2.5) play(n, "Jog_Fwd_Loop", clamp(s / 3.4, 0.8, 1.5), 0.2);
        else play(n, "Walk_Loop", clamp(s / 1.4, 0.6, 1.7), 0.2);
        n.mixer.update(dt);
      } else if (n.salute || n.sal > 0) {
        n.still = false;
        n.sal = clamp((n.sal || 0) + (n.salute ? dt : -dt) * 3.5, 0, 1);
        play(n, "Idle_Loop", 1, 0.25);
        n.mixer.update(dt);
        saluteArm(n, n.sal * n.sal * (3 - 2 * n.sal));
      } else if (n.q.nc) {
        // οι τσολιάδες παγώνουν στη θέση τους όταν δεν κινούνται, σαν αγάλματα
        if (!n.still) n.mixer.update(0);
        n.still = true;
      } else {
        play(n, "Idle_Loop", 1, 0.3);
        n.mixer.update(dt);
      }
    }
  };
})();
