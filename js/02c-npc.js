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
  function hairOf(c) {
    if (HAIR[c]) return HAIR[c];
    const m = hairMesh.material.clone();
    m.color.setHex(c).multiplyScalar(0.7);
    return (HAIR[c] = m);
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
        coat: NCU[q.k % 3],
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
        coat: dark(o.coat, 0.8),
        pants: dark(o.pants, 0.8),
        boots: 0x121212,
        skin: o.skin,
        hair: 0xe6e6e6,
        wide: 1.15,
      };
    return {
      kind: "worker",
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

  // Εξαρτήματα πάνω στα κόκαλα. Οι συντεταγμένες είναι του μοντέλου σε όρθια στάση: ύψος σε μέτρα
  // από το πάτωμα (κορυφή κεφαλιού 1,81, μάτια 1,695), +z μπροστά, +x το αριστερό χέρι του.
  function dress(n, A) {
    const add = (p, geo, m, x, y, z, sx, sy, sz) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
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
      // Ο Στρατηγός: σκοτεινή φιγούρα με βαθυκόκκινη κουκούλα, μαύρο κενό στη θέση του προσώπου
      // και δύο κόκκινα μάτια που καίνε. Δικό μας σχέδιο από απλά σχήματα, όχι αντίγραφο εικόνας.
      const hd = A("Head"),
        HOOD = mat(0x26060b, 0.95, 0),
        VOID = new THREE.MeshBasicMaterial({ color: 0x000000 });
      HOOD.side = THREE.DoubleSide;
      // το μαύρο κενό μέσα στην κουκούλα
      add(hd, S(0.128), VOID, 0, 1.69, 0.0, 0.9, 1.22, 1.0);
      // η κουκούλα: κέλυφος ανοιχτό μπροστά, που προεξέχει πάνω από το μέτωπο και μυτερό πίσω
      const O = 1.5;
      add(hd, new THREE.SphereGeometry(0.15, 28, 18, Math.PI / 2 + O / 2, Math.PI * 2 - O), HOOD, 0, 1.715, -0.01, 1.08, 1.25, 1.42);
      add(hd, new THREE.SphereGeometry(0.152, 28, 8, 0, Math.PI * 2, 0, 0.95), HOOD, 0, 1.724, 0.03, 1.08, 1.25, 1.42);
      // τα δύο μάτια του παιχνιδιού γίνονται κόκκινες λοξές σχισμές
      const RED = mat(0xff1808, 0, 0, 1);
      n.eyes.forEach((e) => {
        const l = e.userData.eye === "y";
        hd.add(e);
        e.material = RED;
        e.position.set(l ? -0.036 : 0.036, 1.7, 0.127);
        e.scale.set(0.62, 0.2, 0.3);
        e.rotation.set(0, 0, l ? -0.38 : 0.38);
        e.visible = true;
      });
      // η κουκούλα απλώνεται στους ώμους σαν κάπα
      const sp = A("spine_03");
      add(sp, C(0.1, 0.32, 0.3, 24), HOOD, 0, 1.46, -0.01, 1, 1, 0.8);
      // δύο λουριά χιαστί στο στήθος
      [-1, 1].forEach((d) => {
        add(sp, Bx(0.035, 0.46, 0.012), BLK, 0, 1.27, 0.128).rotation.z = d * 0.5;
      });
      add(sp, Bx(0.05, 0.04, 0.016), STEEL, 0, 1.27, 0.134);
      // μακριά σκισμένη ρόμπα ως κάτω από το γόνατο, που ακολουθεί τη λεκάνη
      const pv = A("pelvis"),
        robe = mat(0x1a0609, 0.95, 0);
      robe.side = THREE.DoubleSide;
      add(pv, C(0.18, 0.38, 0.62, 22, 1), robe, 0, 0.76, 0, 1, 1, 1.05);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2,
          t = add(pv, new THREE.ConeGeometry(0.09, 0.22 + (i % 3) * 0.07, 4), robe, Math.sin(a) * 0.33, 0.36, Math.cos(a) * 0.35);
        t.rotation.x = Math.PI;
      }
      add(pv, C(0.185, 0.185, 0.05), BLK, 0, 1.07, -0.01, 1, 1, 0.92);
      // σκοτεινή λεπίδα στο δεξί χέρι
      const hold = new THREE.Group();
      hold.position.set(0, 0.09, 0.03);
      n.bones.hand_r.add(hold);
      add(hold, Bx(0.012, 0.035, 0.46), mat(0x5a6068, 0.3, 0.9), 0, 0, 0.26);
    }
    if (k === "shade") {
      // Ο Παρατηρητής: ψηλή, λιγνή, κατάμαυρη φιγούρα με βαθιά κουκούλα και δύο λευκά μάτια.
      // Ίδιο ύφος με τον Στρατηγό, αλλά χωρίς όπλο: μακριά νύχια και ρόμπα ως το πάτωμα.
      const hd = A("Head"),
        CL = mat(0x0a0a0f, 0.97, 0),
        VOID = new THREE.MeshBasicMaterial({ color: 0x000000 }),
        EYE = mat(0xe8f4ff, 0, 0, 1);
      CL.side = THREE.DoubleSide;
      add(hd, S(0.128), VOID, 0, 1.69, 0.0, 0.9, 1.25, 1.0);
      const O = 1.25;
      add(hd, new THREE.SphereGeometry(0.15, 28, 18, Math.PI / 2 + O / 2, Math.PI * 2 - O), CL, 0, 1.71, -0.01, 1.06, 1.3, 1.5);
      add(hd, new THREE.SphereGeometry(0.152, 28, 8, 0, Math.PI * 2, 0, 1.05), CL, 0, 1.72, 0.045, 1.06, 1.3, 1.5);
      [-1, 1].forEach((d) => add(hd, S(0.011), EYE, d * 0.034, 1.695, 0.128, 1.25, 0.8, 0.4));
      // κάπα στους ώμους με κρεμαστές λωρίδες
      const sp = A("spine_03");
      add(sp, C(0.1, 0.3, 0.34, 24), CL, 0, 1.45, -0.01, 1, 1, 0.8);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2,
          t = add(sp, new THREE.ConeGeometry(0.07, 0.2 + (i % 3) * 0.09, 4), CL, Math.sin(a) * 0.27, 1.22, Math.cos(a) * 0.21 - 0.01);
        t.rotation.x = Math.PI;
      }
      // ρόμπα ως το πάτωμα, σκισμένη στο κάτω μέρος
      const pv = A("pelvis");
      add(pv, C(0.17, 0.36, 0.95, 24), CL, 0, 0.62, 0, 1, 1, 1.05);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2,
          t = add(pv, new THREE.ConeGeometry(0.085, 0.16 + (i % 4) * 0.05, 4), CL, Math.sin(a) * 0.32, 0.09, Math.cos(a) * 0.34);
        t.rotation.x = Math.PI;
      }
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
    if (k === "old") {
      const hd = A("Head"),
        W = mat(0xe8e8e8, 0.9, 0);
      add(hd, S(0.06), W, 0, 1.615, 0.055, 1.05, 1.25, 0.75);
      add(hd, S(0.03), W, 0, 1.652, 0.098, 1.7, 0.4, 0.5);
    }
    if (k === "evz") {
      const hd = A("Head"),
        RED = mat(0x7a0f16, 0.8, 0);
      // φέσι με φούντα
      add(hd, C(0.085, 0.1, 0.11), RED, 0, 1.845, -0.015);
      add(hd, C(0.004, 0.004, 0.2, 6), BLK, 0.07, 1.8, -0.06).rotation.z = 0.25;
      add(hd, S(0.022), BLK, 0.095, 1.7, -0.06, 1, 1.6, 1);
      // μάτια που φέγγουν
      [-1, 1].forEach((s) => add(hd, S(0.011), mat(0x8fd0ff, 0, 0, 1), s * 0.033, 1.697, 0.09));
      // φουστανέλα και ζώνη
      const pv = A("pelvis");
      add(pv, C(0.17, 0.33, 0.3, 22), mat(0xc9c4b4, 0.9, 0), 0, 0.9, -0.02);
      add(pv, C(0.172, 0.172, 0.05, 22), BLK, 0, 1.06, -0.01);
      add(pv, Bx(0.05, 0.04, 0.01), GOLD, 0, 1.06, 0.165);
      const sh = A("spine_03");
      for (let i = 0; i < 3; i++) add(sh, Bx(0.2, 0.012, 0.008), GOLD, 0, 1.2 + i * 0.08, 0.118);
      // ξιφολόγχη στο δεξί χέρι
      const hold = new THREE.Group();
      hold.position.set(0, 0.09, 0.03);
      n.bones.hand_r.add(hold);
      n.hold = hold;
      add(hold, C(0.012, 0.012, 0.9, 8), mat(0x3a2414, 0.7, 0), 0, 0, 0.2).rotation.x = Math.PI / 2;
      add(hold, Bx(0.008, 0.02, 0.26), STEEL, 0, 0, 0.78);
    }
  }

  const fuse = [];
  function build(q) {
    const g = q.g,
      L = lookOf(q),
      wrap = new THREE.Group(),
      root = THREE.SkeletonUtils.clone(base),
      n = { g, q, L, wrap, bones: {}, eyes: [], acts: {}, cur: null, sp: 0 };
    let body = null;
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
    });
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
