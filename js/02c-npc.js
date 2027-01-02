// Οι υπόλοιποι χαρακτήρες με ρεαλιστικό σώμα: ο Στρατηγός, οι εργάτες και οι κρατούμενοι. Τα έξι τέρατα που φυλάνε
// τον τόπο έχουν δικά τους σώματα (js/02e-monsters.js) και εδώ μόνο κινούνται.
//
// Τέσσερις άνθρωποι σε ΕΝΑ αρχείο (assets/models/folk_c.glb, από το tools/lady/people.py): νέος, μεγάλος, γυναίκα και ο
// Στρατηγός. Έχουν τα ίδια τρίγωνα και τον ίδιο χάρτη υφής· ο καθένας φέρνει μόνο το σχήμα και το πρόσωπό του. Τα ρούχα
// κόβονται από το σώμα τους (js/02a-cloth.js) και τα εξαρτήματα κρέμονται στα κόκαλα (πηλήκιο, μάσκα...). Τόνος δέρματος,
// χρώμα και χτένισμα μαλλιών αλλάζουν από άνθρωπο σε άνθρωπο (PEOPLE). Οι κινήσεις είναι οι έτοιμες του ήρωα, με το ίδιο
// όρθιο παράστημα (HUMAN.stance).
//
// Το παιχνίδι συνεχίζει να κινεί τις παλιές φιγούρες όπως πάντα (θέση, στροφή, walk()). Εδώ απλώς
// κρύβονται τα παλιά σχήματα και πάνω στην ίδια ομάδα κρέμεται το νέο σώμα. Αν τα αρχεία δεν
// φορτώσουν, μένουν οι παλιές φιγούρες. Με ?oldnpc στη διεύθυνση φαίνονται οι παλιές, για σύγκριση.
const NPC = { list: [], ready: false, on: !/[?&]oldnpc\b/.test(location.search) };
(function () {
  if (!NPC.on || !THREE.GLTFLoader || !THREE.SkeletonUtils || typeof NPCQ === "undefined") return;
  const GL = new THREE.GLTFLoader(),
    SKIN = {},
    HAIR = {},
    MATS = {},
    BODY = {}, // άνθρωπος ➜ { root, geo: σχήματα, clips, x: μέτρα }
    HAIRS = {}, // χτένισμα ➜ υφή
    PART = {}; // κοινές υφές: brow, eye
  let base = null, // ο αρχικός σκελετός, για τα τέρατα
    names = null,
    clips = null,
    anims = null;
  const ok = () => {
    if (!base || !anims || NPC.ready) return;
    clips = fit(base.getObjectByName("pelvis").position.length());
    MON.rig(base, clips, names);
    for (const k in BODY) {
      const B = BODY[k],
        b = {},
        C = fit(B.x.pel);
      B.root.traverse((o) => o.isBone && (b[o.name] = o));
      B.clips = { Idle_Loop: C.Idle_Loop, Walk_Loop: C.Walk_Loop, Jog_Fwd_Loop: C.Jog_Fwd_Loop };
      HUMAN.stance(B.clips, b, B.root, [B.x.foot, B.x.ball], B.x.man ? 0.7 : 1);
    }
    NPC.ready = true;
  };
  // Το σώμα του Grandpa (HUMAN.old, js/02b-human.js), με τα ίδια κομμάτια που έχουν και οι άλλοι. false: δεν ήρθε ακόμη.
  function elder() {
    if (BODY.pappous) return true;
    const o = HUMAN.old;
    if (!NPC.ready || !HUMAN.oldSkin || !HUMAN.oldSkin() || !CLOTH.ready(o.body, "man")) return false;
    const b = {},
      root = o.scene,
      sk = o.body.skeleton;
    root.traverse((m) => m.isBone && (b[m.name] = m));
    [...root.children, ...o.body.parent.children].forEach((m) => m.isMesh && m.parent.remove(m));
    root.updateMatrixWorld(true);
    const C = fit(b.pelvis.position.length()),
      tall = CLOTH.tailor(o.body, "man").tall,
      z = 1.06 * tall;
    HUMAN.stance((C.k = { Idle_Loop: C.Idle_Loop, Walk_Loop: C.Walk_Loop, Jog_Fwd_Loop: C.Jog_Fwd_Loop }), b, root, [0.099, 0.026], 0.6);
    BODY.pappous = {
      root,
      x: { man: true },
      own: "man", // τα ρούχα του ήρωα, ίδια με της μορφής
      names: sk.bones.map((q) => q.name),
      inv: sk.boneInverses.map((m) => m.clone()),
      mat: { body: o.bodyM, brow: o.browM, eyes: o.eyesM, hair: o.hairM },
      geo: { body: o.geo, brow: o.brow, eyes: o.eyes },
      hair: { own: o.hair },
      hat: new THREE.Matrix4().compose(new THREE.Vector3(0, -0.088 * tall, 0.059 * tall), new THREE.Quaternion(), new THREE.Vector3(z, z, z)), // όπως τα καπέλα του ήρωα
      trim: (h, q) => [h * tall, q],
      clips: C.k,
    };
    return true;
  }
  const noMan = () => HUMAN.old === false || ["man_c", "man_hair_c"].some((f) => (LOAD.files["assets/models/" + f + ".glb"] || {}).st === "bad");
  // Ο Στρατηγός περιμένει το σώμα του Grandpa· αν δεν κατέβηκε, μένει το παλιό του (stratigos)
  const waits = (q) => {
    const o = q.o;
    if (!o || !o.gen || o.santa || elder() || noMan()) return false;
    const u = q.g.userData.body;
    if (u) u.visible = false;
    return true;
  };
  // αντίγραφο των κινήσεων για σκελετό με λεκάνη σε ύψος h
  const fit = (h) => {
    const out = {},
      src = anims.scene.getObjectByName("pelvis"),
      k = h / ((src && src.position.length()) || 1);
    anims.animations.forEach((a) => {
      const c = a.clone();
      c.tracks = c.tracks.filter((t) => /\.quaternion$/.test(t.name) || t.name === "pelvis.position");
      const pt = c.tracks.find((t) => t.name === "pelvis.position");
      if (pt) for (let i = 0; i < pt.values.length; i++) pt.values[i] *= k;
      out[c.name] = c;
    });
    return out;
  };
  GL.load("assets/models/hero_anims.glb", (a) => {
    anims = a;
    ok();
  });
  // Κάθε πίνακας του αρχείου είναι γραμμένος στήλη στήλη, ως διαφορά από την προηγούμενη τιμή, σε 8 ή 16 bit (έτσι
  // συμπιέζεται πολύ καλύτερα). Εδώ γίνεται πάλι κανονικό σχήμα, σε μέτρα.
  GL.load("assets/models/folk_c.glb", async (g) => {
    const X = g.scene.userData,
      F = X.folk,
      P = g.parser,
      raw = {},
      need = new Set(),
      IDX = ["p", "n", "uv", "ix", "j", "w"],
      scan = (o) => {
        for (const k in o) if (IDX.includes(k) && typeof o[k] === "number") need.add(o[k]);
          else if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) scan(o[k]);
      };
    scan(F);
    await Promise.all([...need].map((i) => P.getDependency("accessor", i).then((a) => {
      const v = a.array.slice();
      for (let q = 1; q < v.length; q++) v[q] += v[q - 1];
      raw[i] = v;
    })));
    const tex = async (i, an) => {
        const t = await P.getDependency("texture", i);
        t.encoding = THREE.sRGBEncoding;
        t.anisotropy = an || 2;
        return t;
      },
      // στήλες ➜ γραμμές
      col = (i, k, T, f) => {
        const v = raw[i],
          n = v.length / k,
          o = new T(v.length);
        for (let c = 0; c < k; c++) for (let q = 0; q < n; q++) o[q * k + c] = f(v[c * n + q], c);
        return o;
      },
      pos = (i) => col(i, 3, Float32Array, (v, c) => (v / 32767) * X.s + X.c[c]),
      nor = (i) => col(i, 3, Float32Array, (v) => v / 127),
      uvs = (i) => col(i, 2, Float32Array, (v) => v / 16384),
      ids = (i) => col(i, 3, Uint16Array, (v) => v),
      set = (g, n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k)),
      head = X.names.indexOf("Head"),
      // m: σχήμα του ανθρώπου, t: κοινά τρίγωνα. Χωρίς βάρη ακολουθεί ολόκληρο το κεφάλι.
      shape = (m, t) => {
        const g = new THREE.BufferGeometry(),
          p = pos(m.p),
          n = p.length / 3;
        set(g, "position", p, 3);
        set(g, "normal", nor(m.n), 3);
        set(g, "uv", uvs(t.uv), 2);
        const J = m.j != null ? m : t,
          has = J.j != null;
        set(g, "skinIndex", has ? col(J.j, 4, Uint16Array, (v) => v) : new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : head)), 4);
        set(g, "skinWeight", has ? col(J.w, 4, Float32Array, (v) => v / 255) : new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4);
        g.setIndex(new THREE.BufferAttribute(ids(t.ix), 1));
        return g;
      },
      join = (a, b) => {
        const g = new THREE.BufferGeometry(),
          n = a.attributes.position.count;
        for (const k in a.attributes) {
          const u = a.attributes[k].array,
            v = b.attributes[k].array,
            o = new u.constructor(u.length + v.length);
          o.set(u);
          o.set(v, u.length);
          set(g, k, o, a.attributes[k].itemSize);
        }
        g.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + n)]);
        return g;
      };
    for (const k in F.hair) HAIRS[k] = await tex(F.hair[k].tex);
    PART.brow = await tex(F.brow);
    PART.eye = await tex(F.eye);
    const E0 = new THREE.Vector3(...X.eye0);
    for (const k in F.folk) {
      const x = F.folk[k],
        root = g.scene.clone(true),
        hair = {},
        E1 = new THREE.Vector3(...x.eye);
      root.traverse((o) => o.isBone && x.J[o.name] && o.position.fromArray(x.J[o.name]));
      for (const h in x.hair) hair[h] = shape(x.hair[h], F.hair[h]);
      // τα καπέλα σχεδιάστηκαν για άλλο, πιο φαρδύ κεφάλι: μικραίνουν, με σταθερό σημείο τα μάτια
      const z = x.hs * 0.93;
      BODY[k] = {
        root,
        x,
        hair,
        tex: await tex(x.tex, 4),
        geo: { body: join(shape(x.body, F.body), shape(x.boot, F.boot)), brow: shape(x.brow, x.brow), eyes: shape(x.eyes, x.eyes) },
        hat: new THREE.Matrix4().compose(E1.clone().addScaledVector(E0, -z), new THREE.Quaternion(), new THREE.Vector3(z, z, z)),
        trim: (h, q) => [E1.y + z * (h - E0.y + q * E0.z) - q * E1.z, q],
      };
    }
    names = X.names;
    base = g.scene;
    ok();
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
  // Ο ίδιος άνθρωπος με άλλο τόνο δέρματος: ίδια εικόνα, άλλος συντελεστής. (Στον λαιμό και στον καρπό η εικόνα δείχνει μια σκούρα φανέλα.)
  function skinOf(b, t) {
    const k = b + t;
    if (SKIN[k]) return SKIN[k];
    const m = new THREE.MeshStandardMaterial({ map: BODY[b].tex, roughness: 0.6, metalness: 0, skinning: true });
    m.color.setRGB(...t).convertSRGBToLinear();
    return (SKIN[k] = m);
  }
  // μαλλιά (st: ποιο χτένισμα) ή φρύδια και βλεφαρίδες, στο χρώμα του χαρακτήρα
  function hairOf(c, st) {
    const k = c + (st || "");
    if (HAIR[k]) return HAIR[k];
    const m = st
      ? new THREE.MeshStandardMaterial({ map: HAIRS[st], alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.62, metalness: 0, skinning: true })
      : new THREE.MeshStandardMaterial({ map: PART.brow, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, skinning: true });
    m.color.setHex(c).convertSRGBToLinear().multiplyScalar(st ? 1.7 : 1.1);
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
  // b: ποιος από τους τέσσερις, tall: ύψος σε μέτρα, skin: τόνος (1,1,1: όπως η εικόνα), hair: χρώμα, st: χτένισμα.
  const PEOPLE = {
    dave: { b: "neos", tall: 1.75, skin: [1, 1, 1], hair: 0x3a2417, st: "short04" },
    worker1: { b: "geros", tall: 1.7, skin: [1, 0.98, 0.96], hair: 0x8d8983, st: "short02" },
    worker2: { b: "gynaika", tall: 1.65, skin: [0.9, 0.84, 0.79], hair: 0x1d1512, st: "ponytail01" },
    worker3: { b: "neos", tall: 1.72, skin: [0.62, 0.57, 0.55], hair: 0x120e0c, st: "short02" },
    alex: { b: "geros", tall: 1.76, skin: [0.96, 0.95, 0.95], hair: 0xc4c0b8, st: "short02" },
    peter: { b: "geros", tall: 1.72, skin: [0.95, 0.87, 0.8], hair: 0x5a4636, st: "short02" },
    marta: { b: "gynaika", tall: 1.67, skin: [1, 0.98, 0.97], hair: 0x7a4526, st: "ponytail01" },
    tobias: { b: "neos", tall: 1.78, skin: [0.93, 0.86, 0.8], hair: 0x5b3a1e, st: "short02" },
    maker1: { b: "neos", tall: 1.76, skin: [0.95, 0.9, 0.86], hair: 0x2a1c12, st: "short02" },
    maker2: { b: "geros", tall: 1.71, skin: [1, 0.97, 0.94], hair: 0x9a9a9a, st: "short02" },
    maker3: { b: "gynaika", tall: 1.66, skin: [0.96, 0.92, 0.89], hair: 0x5a3a1a, st: "ponytail01" },
    general: { b: "pappous", tall: 2.02, skin: [1, 1, 1], hair: 0xb9b5ad, st: "own" }, // ο Grandpa του μενού, με στολή· ο πιο ψηλός άνθρωπος του παιχνιδιού
    general0: { b: "stratigos", tall: 2.02, skin: [1, 1, 1], hair: 0xb9b5ad, st: "short02" }, // εφεδρικό, αν δεν κατέβει το μοντέλο του άντρα
  };
  const DARK = [0.075, 0.08, 0.12]; // χέρια τυλιγμένα σε σκούρους επιδέσμους
  let crowd = 0;
  function lookOf(q) {
    const o = q.o;
    if (q.shade)
      return {
        kind: "shade",
        wear: { style: 3, coat: 0x101016, pants: 0x08080b, boots: 0x060607, noHead: true, fabric: { coat: "wool" } },
        b: "neos",
        skin: DARK,
        noFace: true,
        tall: 2.2, // ψηλότερος από άνθρωπο
        wide: 0.88, // και πιο λιγνός
      };
    if (o.santa)
      return {
        kind: "gen",
        wear: { style: 3, coat: 0x2c070d, pants: 0x0c0a0d, boots: 0x0a0707, noHead: true, fabric: { coat: "wool" } },
        b: "neos",
        skin: DARK,
        noFace: true,
        tall: 1.81 * (o.s || 1),
        shadow: true,
        wide: 1.22,
      };
    if (o.gen)
      return Object.assign({
        kind: "old",
        wear: { style: 2, coat: 0x3c4a30, pants: 0x2a3122, boots: 0x15110e, epaul: 0x8a6a24, beard: 0xcfcabf, fabric: { coat: "wool" } },
        wide: BODY.pappous ? 1 : 1.05,
      }, BODY.pappous ? PEOPLE.general : PEOPLE.general0);
    // Εργάτες και κρατούμενοι: ίδιο σώμα, αλλά όχι ίδια εμφάνιση. Σκούφος, τραγιάσκα, ποδιά ή τίποτα, ανάλογα με
    // τη σειρά τους, ώστε δύο διπλανοί να μη μοιάζουν.
    const i = (q.i = q.i === undefined ? crowd++ : q.i), // ο αριθμός του (NPC.number) δεν εξαρτάται από το πότε χτίστηκε
      odd = i % 5;
    // Οι τέσσερις κάτω από τη στοίβα (elves, js/02-characters.js) είναι οι καθαριστές: η μορφή CLEANER, ο καθένας με το πρόσωπό του
    if (/^(worker\d|dave)$/.test(o.who))
      return Object.assign({ kind: "clean", wear: { style: 1, coat: 0x5a8fc0, pants: 0x3b4f66, boots: 0x15120f, fabric: { coat: "wool" } } }, PEOPLE[o.who]);
    return Object.assign({
      kind: "worker",
      wear: { style: [0, 5, 4][i % 3], coat: dark(grey(o.coat, 0.4), 0.72), pants: dark(grey(o.pants, 0.45), 0.6), boots: 0x2a1c12, fabric: { coat: i % 2 ? "knit" : "wool" } },
      cap: odd === 1 ? [0x3a342c, 0x2d3238, 0x40352a][i % 3] : 0,
      beanie: odd === 3 ? [0x30363c, 0x4a2622, 0x2f3a30][i % 3] : 0,
      apron: odd === 2 || odd === 3 ? [0x5a4632, 0x4c4a42][i % 2] : 0,
    }, PEOPLE[o.who] || PEOPLE["maker" + ((i % 3) + 1)], o.as); // as: δικά του ρούχα (οι ναύτες της Γροιλανδίας)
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
            { y: 1.945 + (dy || 0), x: 0.0005, z: 0.0005, c: -0.104 }, // κλειστή κορυφή, χωρίς τρύπα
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
    // Ζιβάγκο των καθαριστών: διπλωμένος γιακάς στα μέτρα του λαιμού αυτού του σώματος, πιο ψηλός πίσω.
    poloGeo = (n) =>
      once("polo" + n.L.b, () => {
        const J = n.J,
          a = n.body.geometry.attributes.position,
          y0 = J.neck_01.y,
          h = (J.Head.y - y0) * 0.94,
          tilt = (z) => 0.38 * (z - lerp2(J.neck_01.z, J.Head.z, 0.5)),
          // περίμετρος του λαιμού σε κάθε ύψος, πάνω στο ίδιο γερμένο επίπεδο
          at = (k, more) => {
            const y = y0 + h * k;
            let x = 0.03, b = 9, f = -9;
            for (let i = 0; i < a.count; i++) {
              const X = Math.abs(a.getX(i)),
                Z = a.getZ(i);
              if (X > 0.085 || Math.abs(a.getY(i) + tilt(Z) - y) > 0.011) continue;
              x = Math.max(x, X);
              b = Math.min(b, Z);
              f = Math.max(f, Z);
            }
            return { y, x: x + more, z: (f - b) / 2 + more, c: (f + b) / 2 };
          },
          mid = at(0.55, 0),
          ring = (k, more, w) => ({ y: y0 + h * k, x: mid.x * w + more, z: mid.z * w + more, c: mid.c - 0.012 * (0.55 - k), f: 0.012 }),
          g = CLOTH.drape([ring(0.78, 0.004, 1), ring(0.82, 0.009, 1), ring(0.78, 0.014, 1), ring(0.4, 0.016, 1.02), ring(0.08, 0.018, 1.08), ring(-0.2, 0.02, 1.3)], { rows: 3, n: 44, k: [3, 5, 9], w: 5 }),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - tilt(p.getZ(i)));
        g.computeVertexNormals();
        return g;
      }),
    // Καλάμι της μπότας των καθαριστών, πάνω από το παντελόνι (της γυναίκας οι μπότες είναι ήδη ψηλές)
    shaftGeo = (n, q) =>
      once("shaft" + n.L.b + q, () => {
        const a = n.J["calf" + q],
          b = n.J["foot" + q],
          at = (y) => (a.y - y) / (a.y - b.y),
          ring = (y, x, z, dz) => ({ y, x, z, c: lerp2(a.z, b.z, at(y)) + dz, f: 0.01 }),
          g = CLOTH.drape([ring(0.345, 0.063, 0.069, -0.006), ring(0.35, 0.069, 0.076, -0.006), ring(0.342, 0.074, 0.081, -0.006), ring(0.27, 0.069, 0.076, -0.005), ring(0.18, 0.056, 0.064, 0), ring(0.1, 0.054, 0.068, 0.006)], { rows: 3, n: 32, k: [3, 5, 9], w: 4 }),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + lerp2(a.x, b.x, at(p.getY(i))));
        g.computeVertexNormals();
        return g;
      }),
    onNeck = (J) => (x, y) => {
      const k = sm(J.neck_01.y - 0.03, J.neck_01.y + 0.05, y);
      return [["neck_01", k], ["spine_03", 1 - k]];
    },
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
    const wide = n.T.lady && n.L.hero ? 1.08 : 1; // τα μαλλιά της κοπέλας πιάνουν πιο πολύ χώρο κάτω από το καπέλο
    // κρεμαστό ύφασμα: γράφεται στη λίστα και το ράβει το CLOTH.put μαζί με τα υπόλοιπα ρούχα
    const hang = (geo, color, w, o) => n.cloth.push(Object.assign({ geo, color, w }, o)),
      // Ζώνη (και ό,τι δένεται με αυτήν) στην περίμετρο αυτού του σώματος. Σχεδιάστηκε με μισό πλάτος 0,194, πίσω -0,184, μπροστά 0,16.
      snug = (more) => {
        if (n.L.hero || !n.hat) return null;
        const t = n.T.tall,
          [x, b, f] = n.T.girth(n.T.coat, 1.07 * t),
          k = (f + more - b + 0.008) / 0.344;
        n.buckle = (f + more) / t;
        return new THREE.Matrix4().makeScale((x + 0.01) / 0.194, t, k).setPosition(0, 0, f + more - 0.16 * k);
      },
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
      // η ηρωίδα έχει στενότερους γοφούς: με την ποδιά του άντρα η φούστα φούσκωνε και κατάπινε τα χέρια της (Πέτρος, 31/12)
      const t = n.T.tall,
        girl = n.L.hero && n.T.lady ? new THREE.Matrix4().makeScale(t * 0.93, t, t * 1.03) : null;
      hang(apronGeo(), c, n.L.hero ? onLegs(1.04, 0.88, 0.94) : onLegs(1.04, 0.8, 0.86), { under: 1, fit: girl || snug(0.016), hips: n.L.hero ? 0 : n.T.lady ? 0.17 : 0.05 });
      hang(beltGeo(1.02), dark(c, 0.7), onWaist, { fit: snug(0.02) });
    }
    if (n.L.polo) hang(poloGeo(n), n.wear.coat, onNeck(n.J), { fit: new THREE.Matrix4(), raw: 1 }); // ψηλός πλεκτός γιακάς
    if (k === "clean" && !n.L.hero) {
      const raw = { fit: new THREE.Matrix4(), raw: 1 },
        sh = A("spine_03"),
        y = n.J.upperarm_l.y / n.T.tall - 0.068;
      hang(poloGeo(n), n.wear.coat, onNeck(n.J), raw);
      if (!n.T.lady) ["_l", "_r"].forEach((q) => hang(shaftGeo(n, q), n.wear.boots, (x, y) => [["calf" + q, 1 - 0.6 * sm(0.15, 0.09, y)], ["foot" + q, 0.6 * sm(0.15, 0.09, y)]], raw));
      // τα κουμπιά της ποδιάς
      [-1, 1].forEach((s) => add(sh, S(0.012), mat(0x4a4234, 0.5), s * 0.088, y, chest(s * 0.088, y) + 0.02, 1, 1, 0.5));
    }
    if (n.L.beanie) {
      hang(beanieGeo(), n.L.beanie, onHead, { fit: n.hat });
      n.trim = [1.752, 0];
    }
    if (k === "old") {
      const sh = A("spine_03"),
        hd = A("Head"),
        cloth = CLOTH.mat("wool", 0x2c3722);
      // δύο σειρές κουμπιά, επωμίδες (κομμένες πάνω στον ώμο) και δερμάτινη ζώνη
      [-1, 1].forEach((s) => [1.38, 1.29, 1.2].forEach((y) => add(sh, S(0.011), GOLD, s * 0.05, y, chest(s * 0.05, y) + 0.003, 1, 1, 0.6)));
      hang(beltGeo(1.05), 0x1a0f0a, onWaist, { fit: snug(0.008) });
      add(A("pelvis"), Bx(0.058, 0.046, 0.012), GOLD, 0, 1.07, (n.buckle || 0.163) + 0.01);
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
      add(hd, S(0.125), VOID, 0, 1.68, 0.002, 0.9, 1.14, 0.9); // μαύρο κενό στη θέση του προσώπου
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
      [-1, 1].forEach((d) => add(sp, C(0.021, 0.021, 0.012, 14), STEEL, d * 0.055, 1.452, n.L.hero ? 0.205 : 0.178).rotation.set(1.35, 0, 0));
      add(sp, Bx(0.1, 0.008, 0.006), STEEL, 0, 1.452, n.L.hero ? 0.211 : 0.184);
      // ρόμπα ως τη γάμπα, ανοιχτή μπροστά για να περπατά, και δερμάτινη ζώνη
      hang(robeGeo(0.3, 0.2, 5), ROBE, n.L.hero ? onLegs(1.04, 0.86, 0.95) : onLegs(1.04, 0.76, 0.9), { under: 1, k: 0.66 });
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
      add(hd, S(0.125), VOID, 0, 1.68, 0.002, 0.9, 1.14, 0.9);
      add(hd, S(0.1), VOID, 0, 1.55, -0.02, 1.02, 0.9, 1.05);
      hang(hoodGeo(0.46, -0.018), CL, onHead);
      [-1, 1].forEach((d) => add(hd, S(0.011), EYE, d * 0.034, 1.695, 0.122, 1.25, 0.7, 0.4));
      halo(hd, 0x9fc4ff, 0.22, 0.3, 1.695);
      hang(mantleGeo(0.24), CL, onArms, { ref: armsDown });
      hang(robeGeo(0.06, 0.16, 0), CL, n.L.hero ? onLegs(1.03, 0.86, 0.95) : onLegs(1.03, 0.7, 0.8), { under: 1 });
      cuffs(CL, 0.12);
      // μακριά νύχια στα δύο χέρια
      const NAIL = mat(0x4a3f33, 0.45, 0.1); // κέρατο, πιο ανοιχτό από το ύφασμα
      ["hand_l", "hand_r"].forEach((h) => {
        const b = n.bones[h];
        if (!b) return;
        for (let i = -1; i <= 1; i++) {
          const c = add(b, new THREE.ConeGeometry(0.008, 0.16, 5), NAIL, i * 0.02, 0.17, 0.01);
          c.rotation.z = -i * 0.18;
        }
      });
    }
    if (k === "grandpa" || n.L.b === "pappous") {
      // γυαλιά με λεπτό σκελετό
      const hd = A("Head");
      [-1, 1].forEach((s) => {
        add(hd, new THREE.TorusGeometry(0.027, 0.0026, 6, 24), GOLD, s * 0.035, 1.692, 0.103);
        add(hd, Bx(0.003, 0.003, 0.1), GOLD, s * 0.068, 1.697, 0.054).rotation.y = -s * 0.14;
      });
      add(hd, Bx(0.018, 0.003, 0.003), GOLD, 0, 1.697, 0.107);
    }
  }

  NPC.dress = dress; // τις ίδιες στολές φορά και ο ήρωας, από το μενού εμφάνισης (HUMAN.setForm)

  // ---- Ένα κομμάτι αντί για εννιά ----
  // Κουμπιά, πόρπες, γείσα, μαλλιά: κάθε εξάρτημα ήταν δική του εντολή σχεδίασης. Εδώ γίνονται ένα σχήμα που ακολουθεί τον σκελετό· χρώμα, τραχύτητα και μέταλλο γράφονται σε κάθε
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
    n.wrap.traverse((o) => {
      if (!o.isMesh || !o.visible || n.eyes.includes(o) || o.material.map || o.children.length) return;
      if (o.isSkinnedMesh) {
        if (!sk.bones.every((b, i) => o.skeleton.bones[i] === b)) return;
      } else {
        let p = o.parent;
        while (p && !p.isBone) p = p.parent;
        if (!p) return;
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
  // ρούχα για ένα σώμα· clean: των καθαριστών, με ψηλό λαιμό και παντελόνι μέσα στις μπότες
  const SEW = (b, clean) => ["folk_" + b + (clean ? "_polo" : ""), { lady: !BODY[b].x.man, collar: clean ? 0.012 : 0.034, tuck: clean, loose: true, eye: BODY[b].x.eye }];
  // Μπορεί να χτιστεί τώρα; Τα τέρατα περιμένουν όλα τα αρχεία τους, οι άνθρωποι τα ρούχα του σώματός τους.
  NPC.can = (q) => {
    if (!NPC.ready) return false;
    if (q.nc && !q.shade) return MON.done;
    // Ο Στρατηγός φορά τα ρούχα του ήρωα. Στο κορίτσι το σώμα του έρχεται αργότερα (waits): η ετοιμασία της φυλακής δεν τον περιμένει
    const o = q.o || {};
    if (o.gen && !o.santa && !noMan()) return HUMAN.girl || elder();
    const b = q.shade || q.o.santa ? "neos" : (PEOPLE[q.o.gen ? "general0" : q.o.who] || PEOPLE["maker" + ((q.i % 3) + 1)] || PEOPLE.maker1).b,
      B = BODY[b];
    if (!B.sk) {
      const by = {};
      B.root.traverse((o) => o.isBone && (by[o.name] = o));
      B.root.updateMatrixWorld(true);
      B.sk = new THREE.Skeleton(names.map((k) => by[k]));
    }
    return CLOTH.ready({ geometry: B.geo.body, skeleton: B.sk }, ...SEW(b, /^(worker\d|dave)$/.test(o.who)));
  };
  // Μοιράζει αριθμούς με τη σειρά που γράφτηκαν στο παιχνίδι: σκούφος, τραγιάσκα και ποδιά μένουν πάντα στον ίδιο άνθρωπο.
  NPC.number = () => NPCQ.forEach((q) => !q.nc && !q.o.santa && !q.o.gen && q.i === undefined && (q.i = crowd++));
  NPC.one = (q) => {
    if (q.done || waits(q)) return;
    q.done = true;
    try {
      build(q);
    } catch (e) {
      console.error(e);
    }
  };
  function build(q) {
    if (q.nc && !q.shade) {
      const n = MON.build(q);
      if (!n) return; // μένει η σκοτεινή φιγούρα του js/11
      q.nc.stand && q.g.remove(q.nc.stand);
      n.px = q.g.position.x;
      n.pz = q.g.position.z;
      play(n, "Idle_Loop", 1, 0);
      MON.step(n, Math.random() * 2);
      NPC.list.push(n);
      q.n = n;
      return;
    }
    const g = q.g;
    if (g.userData.body) g.userData.body.visible = true;
    const L = lookOf(q),
      wrap = new THREE.Group(),
      B = BODY[L.b],
      root = B.root.clone(true),
      n = { g, q, L, wrap, bones: {}, eyes: [], acts: {}, cur: null, sp: 0, clips: B.clips, hat: B.hat };
    root.traverse((m) => m.isBone && (n.bones[m.name] = m));
    root.updateMatrixWorld(true);
    const sk = new THREE.Skeleton((B.names || names).map((k) => n.bones[k]), B.inv),
      put = (geo, m) => {
        const o = new THREE.SkinnedMesh(geo, m);
        o.castShadow = !!L.shadow;
        root.add(o);
        o.bind(sk, new THREE.Matrix4());
        return o;
      };
    B.inv = sk.boneInverses;
    const M = B.mat,
      body = put(B.geo.body, M ? M.body : skinOf(L.b, L.skin));
    if (!L.noFace) {
      put(B.geo.brow, M ? M.brow : hairOf(L.hair));
      put(B.geo.eyes, M ? M.eyes : (PART.eyes = PART.eyes || new THREE.MeshStandardMaterial({ map: PART.eye, roughness: 0.2, metalness: 0, skinning: true })));
    }
    // πραγματικά ρούχα, κομμένα από το ίδιο σώμα (js/02a-cloth.js)
    n.T = B.own ? CLOTH.tailor(body, B.own) : CLOTH.tailor(body, ...SEW(L.b, L.kind === "clean"));
    n.J = n.T.J;
    n.body = body;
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
    // στο ζητούμενο ύψος (tall), όσο μεγάλη κι αν είναι η ομάδα που τον κρατά
    const v = L.tall / (1.81 * n.T.tall) / g.scale.y,
      w = v * (L.wide || 1);
    wrap.scale.set(w, v, w);
    wrap.add(root);
    g.add(wrap);
    g.updateMatrixWorld(true);
    // Βοηθητικός κόμβος κάτω από ένα κόκαλο, με άξονες ίδιους με του μοντέλου σε όρθια στάση. Οι στολές σχεδιάστηκαν σε
    // ύψος 1,81: μικραίνουν όσο κι ο άνθρωπος, και τα καπέλα κάθονται στα μέτρα του δικού του κεφαλιού.
    const size = new THREE.Matrix4().makeScale(n.T.tall, n.T.tall, n.T.tall);
    const A = (name) => {
      const b = n.bones[name],
        a = new THREE.Group();
      new THREE.Matrix4()
        .copy(b.matrixWorld)
        .invert()
        .multiply(wrap.matrixWorld)
        .multiply(name === "Head" && !L.noFace ? B.hat : size)
        .decompose(a.position, a.quaternion, a.scale);
      b.add(a);
      return a;
    };
    dress(n, A);
    CLOTH.put(body, n.T, n.wear, false, n.cloth);
    if (!L.noFace) put(n.trim ? CLOTH.trimHair(B.hair[L.st], ...B.trim(...n.trim)) : B.hair[L.st], M ? M.hair : hairOf(L.hair, L.st));
    pack(n, body, [L.kind, L.cap, L.beanie, L.apron, L.wide, L.b, L.polo || 0].join("_"));
    // όσα έχουν δική τους υφή (τραγιάσκα): ένα σχήμα ανά υλικό
    wrap.traverse((o) => o.isGroup && o.children.length > 1 && o !== root && fuse.push(o));
    fuse.splice(0).forEach((o) => SPEED.fuse(o, (m) => n.eyes.includes(m)));
    n.mixer = new THREE.AnimationMixer(root);
    n.h = L.tall / 1.81; // ύψος σε σχέση με κανονικό άνθρωπο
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
      const C = n.clips || clips;
      if (!C[name]) return;
      a = n.acts[name] = n.mixer.clipAction(C[name]);
    }
    a.timeScale = rate;
    if (a === n.cur) return;
    a.reset().fadeIn(fade).play();
    if (n.cur) n.cur.fadeOut(fade);
    n.cur = a;
  }
  // Επιθεώρηση: οι φρουροί σκύβουν μπροστά στον Imposter (η πόζα στο js/02e-monsters.js).
  NPC.salute = function (g, on) {
    const n = NPC.list.find((q) => q.g === g);
    if (n) n.salute = on;
    return !!n;
  };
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
  NPC.clipOf = (n, k) => (n.clips || clips)[k];
  NPC.buildOne = build; // για το φωτογραφείο χαρακτήρων των δοκιμών
  NPC.parts = { BODY, hairOf, skinOf, SEW, names: () => names }; // τα σώματα για τα πλάσματα των πιστών (js/31i-beings.js)
  NPC.buildAll = function () {
    if (!NPC.ready) return;
    NPCQ.forEach(NPC.one);
  };
  // Τα τέρατα. Όποιο κοιτάς παγώνει αμέσως, εκτός από το Πλάσμα, στη μέση του βήματος (η λογική απλώς δεν το μετακινεί)· στη φυλακή
  // όσα στέκονται ανασαίνουν, εκτός αν παίζει το μουσικό κουτί.
  function guard(n, v, dt) {
    const s = n.sp / n.h;
    if (v > 0.03) {
      n.still = false;
      n.sal = 0;
      if (s > (n.gait.run || 2.3)) play(n, n.gait.jog || "Jog_Fwd_Loop", clamp(s / 3.4, 0.7, 1.5), 0.2);
      else play(n, n.gait.walk || "Walk_Loop", clamp(s / (n.gait.pace || 1.4), 0.5, n.gait.max || 1.7), 0.2);
      MON.step(n, dt);
    } else if (n.salute || n.sal > 0 || (PRI.on && !PRI.mbOn)) {
      n.still = false;
      n.sal = clamp(n.sal + (n.salute ? dt : -dt) * 2.2, 0, 1);
      play(n, n.gait.idle || "Idle_Loop", 0.7, 0.3);
      MON.step(n, dt);
    } else if (!n.still) {
      n.still = true;
      MON.step(n, 0);
    }
  }
  NPC.tick = function (dt) {
    if (!NPC.ready) return;
    if (TK.s >= 9) HUMAN.needOld(); // λίγο πριν τη φυλακή (μόνο όταν παίζει κορίτσι, δες js/02b-human.js)
    // Τα αντίγραφα φτιάχνονται όταν ο χαρακτήρας πλησιάσει, ένα σε κάθε καρέ, για να μην κολλάει.
    for (let i = 0; i < NPCQ.length; i++) {
      const q = NPCQ[i];
      if (q.done || !q.g.visible || !q.g.parent || far(q.g, 70) || STAGE.has(q) || !NPC.can(q) || waits(q)) continue; // όσους ετοιμάζει το js/40b δεν τους αγγίζει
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
      if (n.mon) {
        guard(n, v, dt);
        continue;
      }
      const s = n.sp / n.h,
        moving = n.q.nc ? n.sp > 0.12 : (g.userData.wAmt || 0) > 0.05;
      if (moving) {
        n.still = false;
        if (s > 2.5) play(n, "Jog_Fwd_Loop", clamp(s / 3.4, 0.8, 1.5), 0.2);
        else play(n, "Walk_Loop", clamp(s / 1.4, 0.6, 1.7), 0.2);
        n.mixer.update(dt);
      } else if (n.q.nc) {
        // η σκιά (js/02d-watcher.js) στέκεται ακίνητη όταν δεν κυνηγά
        if (!n.still) n.mixer.update(0);
        n.still = true;
      } else {
        play(n, "Idle_Loop", 1, 0.3);
        n.mixer.update(dt);
      }
    }
  };
})();
