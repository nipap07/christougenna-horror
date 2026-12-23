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
  let crowd = 0;
  function lookOf(q) {
    const o = q.o;
    if (q.shade)
      return {
        kind: "shade",
        wear: { coat: 0x101016, pants: 0x08080b, boots: 0x060607, noHead: true, fabric: { coat: "wool" } },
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
        skin: 0x0e0e12, // χέρια τυλιγμένα σε σκούρους επιδέσμους
        hair: null,
        noFace: true,
        shadow: true,
        wide: 1.22,
      };
    if (o.gen)
      return {
        kind: "old",
        wear: { coat: 0x3c4a30, pants: 0x2a3122, boots: 0x15110e, epaul: 0x8a6a24, beard: 0xcfcabf, fabric: { coat: "wool" } },
        skin: o.skin,
        hair: 0xe6e6e6,
        wide: 1.15,
      };
    // Εργάτες και κρατούμενοι: ίδιο σώμα, αλλά όχι ίδια εμφάνιση. Σκούφος, τραγιάσκα, ποδιά ή τίποτα, ανάλογα με
    // τη σειρά τους, ώστε δύο διπλανοί να μη μοιάζουν.
    const i = q.i = crowd++,
      odd = i % 5;
    return {
      kind: "worker",
      wear: { coat: dark(grey(o.coat, 0.4), 0.72), pants: dark(grey(o.pants, 0.45), 0.6), boots: 0x2a1c12, fabric: { coat: i % 2 ? "knit" : "wool" } },
      cap: odd === 1 ? [0x3a342c, 0x2d3238, 0x40352a][i % 3] : 0,
      beanie: odd === 3 ? [0x30363c, 0x4a2622, 0x2f3a30][i % 3] : 0,
      apron: odd === 2 || odd === 3 ? [0x5a4632, 0x4c4a42][i % 2] : 0,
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
            { y: 1.54, x: 0.21, z: 0.163, c: -0.024, f: 0.02 },
            { y: 1.495, x: 0.29, z: 0.198, c: -0.03, f: 0.028 },
            { y: 1.42, x: 0.345, z: 0.222, c: -0.03, f: 0.04 },
            { y: 1.31, x: 0.366, z: 0.234, c: -0.027, f: 0.065 },
            { y: 1.2, x: 0.374, z: 0.244, c: -0.024, f: 0.095 },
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
            { y: 0.72, x: 0.285, z: 0.286, c: -0.018, open: open ? 0.06 : 0, f: 0.07 },
            { y: lerp2(0.72, hem, 0.45), x: 0.336, z: 0.344, c: -0.02, open: open ? 0.2 : 0, f: 0.085 },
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
    // Ποιο κόκαλο κρατά κάθε σημείο ενός κρεμαστού ρούχου (δες hang στο js/02a-cloth.js).
    sm = CLOTH.smooth,
    onHead = (x, y) => {
      const k = sm(1.47, 1.6, y);
      return [["Head", k], ["spine_03", 1 - k]];
    },
    onArms = (x, y) => {
      const k = sm(0.12, 0.3, Math.abs(x)) * sm(1.56, 1.42, y) * 0.62;
      return [[x > 0 ? "upperarm_l" : "upperarm_r", k], ["spine_03", 1 - k]];
    },
    onWaist = () => [["pelvis", 0.6], ["spine_01", 0.4]],
    onLegs = (top, low, k) => (x, y) => {
      const w = sm(top, low, y) * k,
        s = sm(-0.1, 0.1, x),
        c = sm(0.52, 0.24, y) * 0.4,
        u = sm(1.04, 1.3, y);
      return [["thigh_l", w * s * (1 - c)], ["calf_l", w * s * c], ["thigh_r", w * (1 - s) * (1 - c)], ["calf_r", w * (1 - s) * c], ["pelvis", (1 - w) * (1 - u)], ["spine_02", (1 - w) * u]];
    },
    // η κάπα σχεδιάστηκε με τα χέρια κατεβασμένα 62 μοίρες από την οριζόντια στάση του μοντέλου
    armsDown = (bone, J) =>
      once("down" + bone + J.upperarm_l.x, () => {
        const m = new THREE.Matrix4();
        if (!/^upperarm/.test(bone)) return { m, userData: {} };
        const j = J[bone],
          t = new THREE.Matrix4().makeTranslation(j.x, j.y, j.z);
        m.makeRotationZ(/_l$/.test(bone) ? -1.08 : 1.08).premultiply(t).multiply(t.clone().invert());
        return { m, userData: {} };
      }).m,
    beltGeo = (r) =>
      once("belt" + r, () =>
        CLOTH.drape(
          [
            { y: 1.103, x: 0.187 * r, z: 0.163 * r, c: -0.012 },
            { y: 1.07, x: 0.194 * r, z: 0.171 * r, c: -0.012 },
            { y: 1.037, x: 0.194 * r, z: 0.172 * r, c: -0.012 },
          ],
          { rows: 1, n: 40 },
        ),
      ),
    beanieGeo = () =>
      once("beanie", () =>
        CLOTH.drape(
          [
            { y: 1.862, x: 0.012, z: 0.014, c: -0.022 },
            { y: 1.856, x: 0.05, z: 0.062, c: -0.02 },
            { y: 1.826, x: 0.088, z: 0.108, c: -0.014, f: 0.012 },
            { y: 1.782, x: 0.1, z: 0.12, c: -0.008, f: 0.01 },
            { y: 1.768, x: 0.107, z: 0.128, c: -0.007 },
            { y: 1.727, x: 0.105, z: 0.126, c: -0.008 },
            { y: 1.724, x: 0.095, z: 0.114, c: -0.008 },
          ],
          { rows: 3, n: 40, k: [7, 12, 19], w: 8 },
        ),
      ),
    // ποδιά από τη μέση ως το γόνατο, δεμένη πίσω (το άνοιγμα γυρίζει στην πλάτη)
    apronGeo = () =>
      once("apron", () =>
        CLOTH.drape(
          [
            { y: 1.075, x: 0.186, z: 0.17, c: 0.012, open: 0.95 },
            { y: 1.0, x: 0.2, z: 0.186, c: 0.014, open: 0.95, f: 0.012 },
            { y: 0.85, x: 0.226, z: 0.214, c: 0.016, open: 1.0, f: 0.025 },
            { y: 0.6, x: 0.25, z: 0.244, c: 0.018, open: 1.1, f: 0.04 },
          ],
          { rows: 4, n: 56, k: [5, 9, 14], seed: 6, w: 10 },
        ).rotateY(Math.PI),
      ),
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
      // καπέλα: η ύφανση πιο πυκνή από ό,τι στα ρούχα
      fine = (g) => {
        const a = g.attributes.uv;
        for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * 5, a.getY(i) * 1.6);
        return g;
      },
      lathe = (P, seg) => new THREE.LatheGeometry(P.reverse().map((p) => new THREE.Vector2(...p)), seg), // P: από πάνω προς τα κάτω
      GOLD = mat(0xd4af37, 0.35, 0.8),
      BLK = mat(0x0b0b0c, 0.5, 0.1),
      STEEL = mat(0x8a929c, 0.32, 0.9),
      k = n.L.kind;
    const wide = n.T.tall < 0.99 ? 1.08 : 1; // τα μαλλιά της κοπέλας πιάνουν πιο πολύ χώρο κάτω από το καπέλο
    // κρεμαστό ύφασμα: γράφεται στη λίστα και το ράβει το CLOTH.put μαζί με τα υπόλοιπα ρούχα
    const hang = (geo, color, w, o) => n.cloth.push(Object.assign({ geo, color, w }, o)),
      cuffs = (c, r, o) => ["l", "r"].forEach((q) => hang(cuffGeo(r), c, null, Object.assign({ bone: "lowerarm_" + q }, o))),
      // σημείο πάνω στο πουλόβερ (κουμπιά, πόρπες)
      chest = (x, y) => n.T.front(n.T.coat, x * n.T.tall, y * n.T.tall) / n.T.tall;
    if (k === "clean" || n.L.cap) {
      // τραγιάσκα: φουσκωτή, γερμένη μπροστά, με σκληρό γείσο
      const hd = A("Head"),
        c = n.L.cap || 0x2c4f78,
        CAP = CLOTH.mat("wool", c),
        cap = new THREE.Group();
      cap.position.set(0, 1.768, -0.004);
      cap.rotation.x = 0.1;
      cap.scale.set(wide, 1, wide);
      hd.add(cap);
      add(cap, fine(lathe([[0, 0.078], [0.05, 0.075], [0.094, 0.06], [0.119, 0.034], [0.12, 0.012], [0.106, -0.006], [0.101, -0.022], [0.095, -0.023]], 26)), CAP, 0, 0, -0.006, 1, 1, 1.17);
      add(cap, C(0.105, 0.108, 0.007, 24), CLOTH.mat("wool", dark(c, 0.75)), 0, -0.012, 0.056, 0.88, 1, 0.92).rotation.x = 0.16;
      add(cap, S(0.0085), CAP, 0, 0.078, -0.006, 1, 0.6, 1);
      n.trim = [1.764, -0.1];
    }
    if (k === "clean" || n.L.apron) {
      // λερωμένη ποδιά με στήθος: το στήθος κόβεται πάνω στο πουλόβερ, η φούστα της ακολουθεί τα πόδια
      const c = n.L.apron || 0x8f8771;
      n.wear.bib = c;
      hang(apronGeo(), c, onLegs(1.04, 0.8, 0.86));
      hang(beltGeo(1.02), dark(c, 0.7), onWaist);
    }
    if (n.L.beanie) {
      hang(beanieGeo(), n.L.beanie, onHead);
      n.trim = [1.752, 0];
    }
    if (k === "old") {
      const sh = A("spine_03"),
        hd = A("Head"),
        cloth = CLOTH.mat("wool", 0x2c3722);
      // δύο σειρές κουμπιά, επωμίδες (κομμένες πάνω στον ώμο) και δερμάτινη ζώνη
      [-1, 1].forEach((s) => [1.38, 1.29, 1.2].forEach((y) => add(sh, S(0.011), GOLD, s * 0.05, y, chest(s * 0.05, y) + 0.003, 1, 1, 0.6)));
      hang(beltGeo(1.05), 0x1a0f0a, onWaist);
      add(A("pelvis"), Bx(0.058, 0.046, 0.012), GOLD, 0, 1.07, 0.171);
      // πηλήκιο: στεφάνι, φαρδύς δίσκος που γέρνει μπροστά, γείσο, σήμα
      const cap = new THREE.Group();
      cap.position.set(0, 1.79, -0.008);
      cap.rotation.x = 0.06;
      hd.add(cap);
      add(cap, fine(C(0.103, 0.101, 0.05, 28)), cloth, 0, 0, 0, 1, 1, 1.18);
      add(cap, fine(lathe([[0, 0.07], [0.09, 0.068], [0.135, 0.056], [0.139, 0.05], [0.103, 0.02]], 30)), cloth, 0, 0, 0, 1, 1, 1.12);
      add(cap, C(0.107, 0.11, 0.006, 26), BLK, 0, -0.022, 0.058, 0.92, 1, 0.94).rotation.x = 0.3;
      add(cap, C(0.1045, 0.1045, 0.014, 28), mat(0x5a0d12, 0.6, 0), 0, -0.014, 0, 1, 1, 1.18);
      add(cap, S(0.015), GOLD, 0, 0.012, 0.121, 1, 1.25, 0.4);
      n.trim = [1.79, -0.06];
    }
    if (k === "gen") {
      // Ο Στρατηγός: σκοτεινή φιγούρα με βαθυκόκκινη κουκούλα και σκισμένη κάπα. Δικό μας σχέδιο.
      const hd = A("Head"),
        sp = A("spine_03"),
        pv = A("pelvis"),
        RED = 0x3e0a12,
        ROBE = 0x27090e;
      add(hd, S(0.125), VOID, 0, 1.69, -0.002, 0.93, 1.25, 0.95); // μαύρο κενό στη θέση του προσώπου
      add(hd, S(0.1), VOID, 0, 1.55, -0.02, 1.02, 0.9, 1.05);
      hang(hoodGeo(0.62), RED, onHead, { k: 1 });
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
      hang(mantleGeo(0.1), RED, onArms, { k: 1, ref: armsDown });
      [-1, 1].forEach((d) => add(sp, C(0.021, 0.021, 0.012, 14), STEEL, d * 0.055, 1.452, 0.178).rotation.set(1.35, 0, 0));
      add(sp, Bx(0.1, 0.008, 0.006), STEEL, 0, 1.452, 0.184);
      // ρόμπα ως τη γάμπα, ανοιχτή μπροστά για να περπατά, και δερμάτινη ζώνη
      hang(robeGeo(0.3, 0.2, 5), ROBE, onLegs(1.04, 0.76, 0.9), { k: 0.66 });
      hang(beltGeo(1), 0x1a0f0a, onWaist);
      add(pv, Bx(0.062, 0.05, 0.014), STEEL, 0, 1.07, 0.163);
      cuffs(RED, 0.095, { k: 1 });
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
        CL = 0x17171e,
        EYE = glow(2.1, 2.5, 2.9);
      add(hd, S(0.125), VOID, 0, 1.69, -0.004, 0.93, 1.27, 0.93);
      add(hd, S(0.1), VOID, 0, 1.55, -0.02, 1.02, 0.9, 1.05);
      hang(hoodGeo(0.46, -0.018), CL, onHead);
      [-1, 1].forEach((d) => add(hd, S(0.011), EYE, d * 0.034, 1.695, 0.122, 1.25, 0.7, 0.4));
      halo(hd, 0x9fc4ff, 0.22, 0.3, 1.695);
      hang(mantleGeo(0.24), CL, onArms, { ref: armsDown });
      hang(robeGeo(0.06, 0.16, 0), CL, onLegs(1.03, 0.7, 0.8));
      cuffs(CL, 0.12);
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
        add(hd, new THREE.TorusGeometry(0.027, 0.0026, 6, 24), GOLD, s * 0.035, 1.692, 0.103);
        add(hd, Bx(0.003, 0.003, 0.1), GOLD, s * 0.068, 1.697, 0.054).rotation.y = -s * 0.14;
      });
      add(hd, Bx(0.018, 0.003, 0.003), GOLD, 0, 1.697, 0.107);
    }
    if (k === "evz") {
      const hd = A("Head"),
        pv = A("pelvis"),
        FELT = mat(0x640c12, 0.98, 0),
        SILK = mat(0x0b0b0e, 0.6, 0);
      // φέσι με στρογγυλεμένη κορυφή, λίγο γερτό, και μακριά μεταξωτή φούντα ως τον ώμο
      const fez = add(hd, lathe([[0, 0.112], [0.05, 0.112], [0.07, 0.108], [0.079, 0.096], [0.086, 0.05], [0.096, 0], [0.09, -0.002]], 28), FELT, 0, 1.742, -0.004, 1.03 * wide, 1.12, 1.2 * wide);
      fez.rotation.set(-0.12, 0, -0.05);
      n.trim = [1.757, 0.12];
      add(hd, S(0.009), SILK, 0.006, 1.868, -0.018);
      add(hd, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.006, 1.868, -0.018], [0.07, 1.872, -0.032], [0.118, 1.83, -0.042], [0.13, 1.73, -0.046]].map((p) => new THREE.Vector3(...p))), 14, 0.0045, 6), SILK);
      add(hd, CLOTH.drape([{ y: 1.77, x: 0.007, z: 0.007 }, { y: 1.745, x: 0.017, z: 0.017 }, { y: 1.66, x: 0.02, z: 0.02, f: 0.12 }, { y: 1.55, x: 0.026, z: 0.024, f: 0.2 }], { n: 22, rows: 2, k: [5, 8, 11] }), SILK, 0.13, -0.03, -0.046);
      // μάτια που φέγγουν μέσα από τις κόγχες
      if (!n.L.hero) [-1, 1].forEach((s) => add(hd, S(0.0105), glow(0.75, 1.5, 2.3), s * 0.0325, 1.6955, 0.083, 1.2, 0.62, 0.5));
      // φουστανέλα με δίπλες που ακολουθεί τα πόδια, και ζώνη
      hang(once("skirt", () => CLOTH.drape([{ y: 1.075, x: 0.172, z: 0.152, c: -0.014, f: 0.02 }, { y: 1.0, x: 0.21, z: 0.19, c: -0.016, f: 0.045 }, { y: 0.88, x: 0.27, z: 0.25, c: -0.018, f: 0.06 }, { y: 0.73, x: 0.325, z: 0.305, c: -0.018, f: 0.065 }], { pleat: 38, n: 152, rows: 2, w: 12 })), 0xc2bba8, onLegs(1.02, 0.72, 0.5));
      hang(beltGeo(0.97), 0x140d0a, onWaist);
      add(pv, Bx(0.056, 0.044, 0.012), GOLD, 0, 1.07, 0.157);
      // μαύρες φούντες στα τσαρούχια
      ["l", "r"].forEach((q) => {
        const J = n.J["ball_" + q],
          t = n.T.tall;
        add(A("ball_" + q), S(0.034), SILK, J.x / t, (J.y + 0.048) / t, (J.z + 0.09) / t, 1.1, 0.85, 1);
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

  // ---- Ένα κομμάτι αντί για εννιά ----
  // Φέσι, φούντα, κουμπιά, πόρπες, τσαρούχια, μαλλιά: κάθε εξάρτημα ήταν δική του εντολή σχεδίασης, και δέκα τσολιάδες
  // μαζί έκαναν 140. Εδώ γίνονται ένα σχήμα που ακολουθεί τον σκελετό· χρώμα, τραχύτητα και μέταλλο γράφονται σε κάθε
  // κορυφή. Όσοι φορούν τα ίδια μοιράζονται και το ίδιο σχήμα.
  const PACK = {},
    pbr = (skinning) => {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, skinning });
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 pbr;\nvarying vec2 vPbr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPbr = pbr;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec2 vPbr;")
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vPbr.x;")
          .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vPbr.y;");
      };
      m.customProgramCacheKey = () => "pbr";
      return m;
    },
    PBR = [pbr(false), pbr(true)],
    BAS = [false, true].map((fog) => new THREE.MeshBasicMaterial({ vertexColors: true, skinning: true, fog })),
    // τιμή ενός χαρακτηριστικού, όποια μορφή κι αν έχει στο αρχείο (Int16 με κλίμακα, διαπλεγμένα)
    val = (a, i, c) => {
      const d = a.isInterleavedBufferAttribute ? a.data.array : a.array,
        v = a.isInterleavedBufferAttribute ? d[i * a.data.stride + a.offset + c] : d[i * a.itemSize + c];
      return !a.normalized ? v : d instanceof Int16Array ? Math.max(v / 32767, -1) : d instanceof Uint16Array ? v / 65535 : d instanceof Int8Array ? Math.max(v / 127, -1) : v / 255;
    };
  function gather(list, sk, matOf) {
    const P = [], Q = [], CO = [], RM = [], SI = [], SW = [], IX = [],
      v = new THREE.Vector3(),
      N = new THREE.Matrix3();
    list.forEach((o) => {
      const g = o.geometry,
        a = g.attributes,
        M = matOf(o),
        m = o.material,
        n0 = P.length / 3,
        bone = o.isSkinnedMesh || !sk ? -1 : sk.bones.indexOf(o.userData.on);
      N.getNormalMatrix(M);
      for (let i = 0; i < a.position.count; i++) {
        v.set(val(a.position, i, 0), val(a.position, i, 1), val(a.position, i, 2)).applyMatrix4(M);
        P.push(v.x, v.y, v.z);
        v.set(val(a.normal, i, 0), val(a.normal, i, 1), val(a.normal, i, 2)).applyMatrix3(N).normalize();
        Q.push(v.x, v.y, v.z);
        CO.push(m.color.r, m.color.g, m.color.b);
        RM.push(m.roughness == null ? 1 : m.roughness, m.metalness || 0);
        if (bone >= 0) SI.push(bone, 0, 0, 0), SW.push(1, 0, 0, 0);
        else if (sk) for (let c = 0; c < 4; c++) SI.push(val(a.skinIndex, i, c)), SW.push(val(a.skinWeight, i, c));
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) IX.push(g.index.getX(i) + n0);
      else for (let i = 0; i < a.position.count; i++) IX.push(i + n0);
    });
    const G = new THREE.BufferGeometry(),
      F = (n, A, k) => G.setAttribute(n, new THREE.Float32BufferAttribute(A, k));
    F("position", P, 3);
    F("normal", Q, 3);
    F("color", CO, 3);
    F("pbr", RM, 2);
    if (sk) {
      G.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4));
      F("skinWeight", SW, 4);
    }
    G.setIndex(IX);
    return G;
  }
  function pack(n, body, key) {
    const sk = body.skeleton,
      sets = { s: [], b0: [], b1: [] },
      inv = new THREE.Matrix4(),
      M = new THREE.Matrix4();
    n.wrap.updateMatrixWorld(true);
    // το όπλο αλλάζει χέρι στον χαιρετισμό: μένει χωριστό, αλλά ένα κομμάτι κι αυτό
    if (n.hold) {
      const L = n.hold.children.slice(),
        G = PACK[key + "hold"] || (PACK[key + "hold"] = gather(L, null, (o) => (o.updateMatrix(), o.matrix)));
      L.forEach((o) => n.hold.remove(o));
      n.hold.add(new THREE.Mesh(G, PBR[0]));
    }
    n.wrap.traverse((o) => {
      if (!o.isMesh || !o.visible || n.eyes.includes(o) || o.material.map && !(o.isSkinnedMesh && n.L.kind === "evz" && /^MI_Hair/.test(o.material.name)) || o.children.length) return;
      if (o.isSkinnedMesh) {
        // μαύρα μαλλιά κάτω από το φέσι: η υφή τους δεν φαίνεται, αρκεί το χρώμα
        if (!sk.bones.every((b, i) => o.skeleton.bones[i] === b)) return;
      } else {
        let p = o.parent;
        while (p && !p.isBone && p !== n.hold) p = p.parent;
        if (!p || p === n.hold) return;
        o.userData.on = p;
      }
      const m = o.material;
      sets[m.isMeshBasicMaterial ? (m.fog ? "b1" : "b0") : "s"].push(o);
    });
    for (const k in sets) {
      const L = sets[k];
      if (!L.length) continue;
      const G = PACK[key + k] || (PACK[key + k] = gather(L, sk, (o) => {
        // ώστε στη στάση που ράφτηκε να βρίσκεται ακριβώς εκεί που ήταν το εξάρτημα
        if (o.isSkinnedMesh) M.multiplyMatrices(o.skeleton.boneInverses[0], o.bindMatrix).premultiply(inv.copy(sk.boneInverses[0]).invert());
        else M.multiplyMatrices(o.userData.on.matrixWorld, sk.boneInverses[sk.bones.indexOf(o.userData.on)]).invert().multiply(o.matrixWorld);
        return M.premultiply(inv.copy(body.bindMatrix).invert()).clone();
      })),
        s = new THREE.SkinnedMesh(G, k === "s" ? PBR[1] : BAS[k === "b1" ? 1 : 0]);
      body.parent.add(s);
      s.bind(sk, body.bindMatrix);
      s.frustumCulled = false; // κρύβεται μαζί με ολόκληρο το σώμα (δες NPC.tick)
      s.castShadow = k === "s" && !!n.L.shadow;
      L.forEach((o) => o.parent.remove(o));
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
    // Από το ζωγραφιστό ρούχο του σώματος φαίνεται μόνο λίγο στον λαιμό και στον καρπό: μια σκούρα φανέλα, ίδια
    // για όλους. Έτσι όσοι έχουν ίδιο δέρμα μοιράζονται μία εικόνα.
    if (L.coat == null) L.coat = L.pants = L.boots = 0x17171a;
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
    n.T = CLOTH.tailor(body, "hero");
    n.J = n.T.J;
    n.wear = Object.assign({}, L.wear);
    n.cloth = [];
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
    CLOTH.put(body, n.T, n.wear, false, n.cloth);
    if (L.hair != null && hairMesh) {
      const h = new THREE.SkinnedMesh(n.trim ? CLOTH.trimHair(hairMesh.geometry, ...n.trim) : hairMesh.geometry, hairOf(L.hair));
      body.parent.add(h);
      h.bind(body.skeleton, body.bindMatrix);
    }
    pack(n, body, [L.kind, L.cap, L.beanie, L.apron, L.wide, n.T.tall].join("_"));
    // όσα έχουν δική τους υφή (τραγιάσκα): ένα σχήμα ανά υλικό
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
  const still = () => {},
    FR = new THREE.Frustum(),
    FM = new THREE.Matrix4(),
    ball = new THREE.Sphere();
  // Είναι μέσα στην εικόνα; Σφαίρα γύρω από ολόκληρο το σώμα μαζί με το όπλο. Όποιος ρίχνει σκιά μένει πάντα.
  const inView = (n) => {
    if (n.L.shadow) return true;
    ball.center.copy(n.g.position);
    ball.center.y += 0.95 * n.h;
    ball.radius = 1.7 * n.h;
    return FR.intersectsSphere(ball);
  };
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
    FR.setFromProjectionMatrix(FM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const n of NPC.list) {
      const g = n.g,
        p = g.position;
      let v = dt > 0 ? Math.hypot(p.x - n.px, p.z - n.pz) / dt : 0;
      if (v > 14) v = 0; // τηλεμεταφορά, όχι περπάτημα
      n.px = p.x;
      n.pz = p.z;
      if (!seen(g) || far(g, Math.min(60, SPEED.fogFar() + 3)) || !inView(n)) {
        // πίσω από την κάμερα, χαμένος στην ομίχλη ή σε άλλη ζώνη: ούτε ζωγραφίζεται, ούτε κινείται, ούτε υπολογίζεται ο σκελετός του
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
