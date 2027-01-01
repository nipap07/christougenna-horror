// Σιβηρία, το σκηνικό: υλικά, μικρά εργαλεία, και ό,τι τρέχει έξω από το τρένο.
//
// Η ΚΙΝΗΣΗ. Το τρένο δεν κουνιέται ποτέ· κουνιέται ο κόσμος γύρω του (SIB.world). Έδαφος, γραμμές, δέντρα, στύλοι, σήραγγα και
// γέφυρα είναι μία ομάδα που γλιστρά προς τα πίσω (+z), γιατί το τρένο πάει προς το -z. Τίποτα δεν φτιάχνεται την ώρα του
// παιχνιδιού: ό,τι περνά, ξαναγυρίζει μπροστά. Υφές από αρχείο: μόνο χιόνι, ξύλο, σωλήνας και έλατα, που τα έχει το παιχνίδι.
const SIB = (() => {
  const S = { ship: {} },
    PI = Math.PI,
    { add, B, cyl, rod, V, sagRope, glow, quiet, std, lin } = GREEN;
  let T = null,
    M = null;
  const CUT = (S.cut = { value: -1e5 }); // z του κόσμου όπου τελειώνει η γη: ο γκρεμός

  // ---- Υφές με κώδικα ----
  const canvas = (w, h, f, rep, srgb) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb !== false) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  };
  const speck = (x, w, h, n, seed, cols, s) => {
    const R = KIT.rnd(seed);
    for (let i = 0; i < n; i++) (x.fillStyle = cols[(R() * cols.length) | 0]), x.fillRect(R() * w, R() * h, 1 + R() * s, 1 + R() * s);
  };
  const textures = () => {
    if (T) return T;
    T = {};
    // βελούδο των καθισμάτων: πυκνό πλέγμα από ρόμβους, φθαρμένο
    T.plush = canvas(128, 128, (x) => {
      x.fillStyle = "#7a7a7a";
      x.fillRect(0, 0, 128, 128);
      for (let i = -1; i < 5; i++)
        for (let j = -1; j < 5; j++) {
          const a = i * 32 + (j & 1 ? 16 : 0),
            b = j * 32;
          x.strokeStyle = "rgba(205,190,150,.5)";
          x.lineWidth = 2;
          x.beginPath();
          x.moveTo(a, b - 15);
          x.quadraticCurveTo(a + 4, b - 4, a + 13, b);
          x.quadraticCurveTo(a + 4, b + 4, a, b + 15);
          x.quadraticCurveTo(a - 4, b + 4, a - 13, b);
          x.quadraticCurveTo(a - 4, b - 4, a, b - 15);
          x.stroke();
          x.fillStyle = "rgba(40,40,40,.6)";
          x.fillRect(a - 2, b - 2, 4, 4);
        }
      speck(x, 128, 128, 1500, 3, ["rgba(20,20,20,.25)", "rgba(220,220,220,.12)"], 2);
    }, true);
    // διάδρομος στο πάτωμα: σκούρο κόκκινο με χρυσή μπορντούρα, φαγωμένος στη μέση
    T.runner = canvas(128, 256, (x, w, h) => {
      x.fillStyle = "#4c1512";
      x.fillRect(0, 0, w, h);
      [[6, 3, "#9a7a3a"], [13, 1.5, "#9a7a3a"], [20, 5, "#26100e"]].forEach(([a, l, c]) => ((x.fillStyle = c), x.fillRect(a, 0, l, h), x.fillRect(w - a - l, 0, l, h)));
      for (let j = 0; j < 4; j++) {
        x.save();
        x.translate(w / 2, 32 + j * 64);
        x.strokeStyle = "rgba(160,120,64,.75)";
        x.lineWidth = 2;
        for (let k = 0; k < 4; k++) (x.rotate(PI / 2), x.beginPath(), x.moveTo(0, 4), x.quadraticCurveTo(15, 10, 0, 27), x.quadraticCurveTo(-15, 10, 0, 4), x.stroke());
        x.restore();
      }
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0.25, "rgba(30,22,18,0)");
      g.addColorStop(0.5, "rgba(30,22,18,.5)");
      g.addColorStop(0.75, "rgba(30,22,18,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      speck(x, w, h, 2600, 8, ["rgba(0,0,0,.3)", "rgba(200,160,120,.1)"], 2);
    }, true);
    // παγωμένο τζάμι: πάχνη που μπαίνει από τις άκρες, καθαρό στη μέση
    T.pane = canvas(256, 256, (x) => {
      const R = KIT.rnd(21);
      x.clearRect(0, 0, 256, 256);
      x.fillStyle = "rgba(120,150,180,.1)";
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        const s = (R() * 4) | 0,
          u = R() * 256,
          d = R() * R() * 84,
          p = s === 0 ? [u, d] : s === 1 ? [u, 256 - d] : s === 2 ? [d, u] : [256 - d, u],
          r = 8 + R() * 22,
          g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
        g.addColorStop(0, "rgba(206,224,240," + 0.17 * (1 - d / 100) + ")");
        g.addColorStop(1, "rgba(206,224,240,0)");
        x.fillStyle = g;
        x.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
      }
      x.strokeStyle = "rgba(226,240,252,.34)";
      for (let i = 0; i < 46; i++) {
        let a = R() * 6.28,
          p = [R() < 0.5 ? R() * 40 : 216 + R() * 40, R() * 256];
        x.lineWidth = 0.8 + R();
        x.beginPath();
        x.moveTo(...p);
        for (let k = 0; k < 7; k++) (a += (R() - 0.5) * 0.9), (p = [p[0] + Math.cos(a) * 9, p[1] + Math.sin(a) * 9]), x.lineTo(...p);
        x.stroke();
      }
    });
    // ταβάνι: στενές βαμμένες σανίδες, καπνιά γύρω από τις λάμπες, μια λεπτή μπορντούρα
    T.ceil = canvas(256, 256, (x, w, h) => {
      const R = KIT.rnd(52);
      for (let i = 0; i < 16; i++) {
        const v = 118 + R() * 26;
        x.fillStyle = "rgb(" + v + "," + (v * 0.9) + "," + v * 0.7 + ")";
        x.fillRect(0, i * 16, w, 16);
        x.fillStyle = "rgba(20,14,8,.7)";
        x.fillRect(0, i * 16, w, 1.6);
        x.fillStyle = "rgba(255,240,205,.14)";
        x.fillRect(0, i * 16 + 2, w, 1);
      }
      for (let i = 0; i < 40; i++) {
        const a = R() * w,
          b = R() * h,
          r = 12 + R() * 46,
          g = x.createRadialGradient(a, b, 0, a, b, r);
        g.addColorStop(0, "rgba(44,30,16,.24)");
        g.addColorStop(1, "rgba(44,30,16,0)");
        x.fillStyle = g;
        x.fillRect(a - r, b - r, r * 2, r * 2);
      }
      speck(x, w, h, 900, 6, ["rgba(20,12,6,.3)"], 3);
    }, true);
    // γραμμές: χαλίκι με χιόνι, τραβέρσες
    T.bed = canvas(256, 128, (x, w, h) => {
      x.fillStyle = "#8d97a4";
      x.fillRect(0, 0, w, h);
      speck(x, w, h, 2600, 5, ["rgba(40,44,52,.55)", "rgba(232,240,250,.5)", "rgba(80,84,92,.5)"], 4);
      [16, 80].forEach((y) => {
        x.fillStyle = "#231a14";
        x.fillRect(26, y, 204, 26);
        x.fillStyle = "rgba(226,236,248,.5)";
        x.fillRect(26, y, 204, 6);
      });
    }, true);
    // τοίχος σήραγγας: μεγάλες πέτρες, καπνιά, πάγος που έτρεξε
    T.stone = canvas(256, 256, (x, w, h) => {
      const R = KIT.rnd(44);
      x.fillStyle = "#17181b";
      x.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++)
        for (let i = -1; i < 5; i++) {
          const v = 34 + R() * 26;
          x.fillStyle = "rgb(" + v + "," + (v + 1) + "," + (v + 5) + ")";
          x.fillRect(i * 64 + (j & 1 ? 32 : 0) + 2, j * 32 + 2, 60, 28);
        }
      speck(x, w, h, 2400, 7, ["rgba(0,0,0,.35)", "rgba(150,160,176,.13)"], 4);
      for (let i = 0; i < 15; i++) {
        const a = R() * w,
          g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "rgba(168,190,210,.34)");
        g.addColorStop(1, "rgba(168,190,210,0)");
        x.fillStyle = g;
        x.fillRect(a, 0, 2 + R() * 7, h);
      }
    }, true);
    // κάρβουνο
    T.coal = canvas(128, 128, (x) => {
      const R = KIT.rnd(15);
      x.fillStyle = "#08090b";
      x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 240; i++) {
        const a = R() * 128,
          b = R() * 128,
          r = 4 + R() * 9,
          v = 10 + R() * 44;
        x.fillStyle = "rgb(" + v + "," + (v + 1) + "," + (v + 5) + ")";
        x.beginPath();
        for (let k = 0; k < 6; k++) x.lineTo(a + Math.cos(k + R()) * r, b + Math.sin(k + R()) * r);
        x.fill();
      }
    }, true);
    T.coal.repeat.set(1, 1);
    // καντράν πίεσης, χωρίς αριθμούς
    T.dial = canvas(128, 128, (x) => {
      x.fillStyle = "#d9cfae";
      x.beginPath();
      x.arc(64, 64, 62, 0, 6.3);
      x.fill();
      for (let i = 0; i <= 20; i++) {
        const a = 2.4 + (i / 20) * 4.6,
          r = i % 5 ? 48 : 40;
        x.strokeStyle = i > 15 ? "#8a1710" : "#1c1712";
        x.lineWidth = i % 5 ? 2 : 4;
        x.beginPath();
        x.moveTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
        x.lineTo(64 + Math.cos(a) * 55, 64 + Math.sin(a) * 55);
        x.stroke();
      }
    });
    // ουρά από φως: προβολέας της μηχανής, φανάρι
    T.beam = canvas(8, 128, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.25, "rgba(255,255,255,.4)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 8, 128);
    });
    // τζάμι που κάποιος ακούμπησε από έξω: αχνός από ανάσα, εκεί που πιέζει το δέρμα, και σερνάμενες παλάμες. Τέσσερις εκδοχές
    T.press = [0, 1, 2, 3].map((n) =>
      canvas(256, 256, (x) => {
        const R = KIT.rnd(300 + n * 7),
          dab = (px, py, rx, ry, a, o, c) => {
            x.save();
            x.translate(px, py);
            x.rotate(a);
            x.scale(rx, ry);
            const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
            g.addColorStop(0, "rgba(" + c + "," + o + ")");
            g.addColorStop(0.5, "rgba(" + c + "," + o * 0.72 + ")");
            g.addColorStop(1, "rgba(" + c + ",0)");
            x.fillStyle = g;
            x.beginPath();
            x.arc(0, 0, 1, 0, 6.3);
            x.fill();
            x.restore();
          },
          FOG = "150,164,176",
          SKIN = "142,150,150";
        const fx = 92 + R() * 70,
          fy = 84 + R() * 30;
        for (let i = 0; i < 9; i++) dab(fx + (R() - 0.5) * 70, fy + 20 + (R() - 0.5) * 50, 26 + R() * 34, 20 + R() * 26, R() * 3, 0.13, FOG);
        // μέτωπο και μάγουλο κολλημένα
        dab(fx - 4, fy - 20, 17, 11, 0.1, 0.34, SKIN);
        dab(fx + (n % 2 ? 15 : -15), fy + 8, 9, 14, 0.2, 0.26, SKIN);
        const palm = (px, py, a, s, o, slide) => {
          x.save();
          x.translate(px, py);
          x.rotate(a);
          x.scale(s, s);
          for (let k = 0; k < slide; k++) dab(0, 8 + k * 7, 15 - k * 0.6, 14, 0, 0.07, SKIN);
          dab(-7, 9, 9, 13, 0.2, o, SKIN);
          dab(9, 7, 8, 14, -0.2, o * 0.9, SKIN);
          dab(1, -5, 16, 6, 0, o * 0.85, SKIN);
          [[-15, -0.3], [-5, -0.1], [5, 0.07], [14, 0.25]].forEach(([q, t], f) => {
            const L = [0.85, 1, 0.95, 0.78][f];
            for (let k = 0; k < slide; k++) dab(q + Math.sin(t) * 30, -30 * L + k * 7, 3.4, 9, t, 0.08, SKIN);
            [14, 24, 34].forEach((d, e) => dab(q + Math.sin(t) * d * L, -d * L - 3, e === 2 ? 4.8 : 3.7, e === 2 ? 5.6 : 5, t, o * (e === 2 ? 1.1 : 0.72), SKIN));
          });
          dab(22, 0, 4.6, 8, 0.9, o * 0.8, SKIN);
          x.restore();
        };
        palm(44 + R() * 22, 160 + R() * 34, -0.35 + R() * 0.3, 1.3 + R() * 0.25, 0.8, 9);
        palm(204 + R() * 22, 128 + R() * 44, 0.1 + R() * 0.5, 1.2 + R() * 0.3, 0.72, n % 2 ? 3 : 12);
        if (n > 1) palm(150 + R() * 40, 226, 0.6, 0.85, 0.3, 2);
        // λίγδα και νερό που έτρεξε
        for (let i = 0; i < 16; i++) { const q = R() * 256, t = R() * 190, g = x.createLinearGradient(0, t, 0, t + 60); g.addColorStop(0, "rgba(150,162,172,.16)"); g.addColorStop(1, "rgba(150,162,172,0)"); x.fillStyle = g; x.fillRect(q, t, 1 + R() * 2, 60); }
      }));
    return T;
  };

  // ---- Υλικά ----
  const cutZ = (m) => {
    if (m.userData.cut) return m;
    m.userData.cut = true;
    const was = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      was && was.call(m, sh, r);
      sh.uniforms.uCut = CUT;
      sh.vertexShader = sh.vertexShader.replace("void main() {", "varying float vCut;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\n#ifdef USE_INSTANCING\nvCut = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).z;\n#else\nvCut = (modelMatrix * vec4(transformed, 1.0)).z;\n#endif");
      sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying float vCut;\nuniform float uCut;\nvoid main() {\nif (vCut < uCut) discard;");
    };
    m.customProgramCacheKey = () => key + "cut";
    m.needsUpdate = true;
    return m;
  };
  const materials = () => {
    if (M) return M;
    const t = textures(),
      K = KIT.mats();
    M = {
      wood: std(0x4a2f1c, 0.55),
      dark: std(0x21140c, 0.6),
      floor: std(0x2b1c12, 0.8),
      green: std(0x15231f, 0.5, 0.15), // λάκα στους τοίχους
      cream: std(0x62666a, 0.8),
      body: std(0x0c1a17, 0.6, 0.3), // το τρένο απ' έξω
      roofM: std(0x23282c, 0.7, 0.4),
      brass: K.brass,
      iron: std(0x2c3036, 0.5, 0.7),
      black: std(0x0b0c0e, 0.55, 0.5),
      rust: std(0x33211a, 0.65, 0.5),
      red: std(0x6a1712, 0.5, 0.2),
      plush: std(0x5a1a1c, 0.95),
      plushG: std(0x274a3a, 0.95),
      linen: std(0x77746c, 0.95),
      shade: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.3, 0.1), side: THREE.DoubleSide }), // καπέλο μικρής λάμπας
      china: std(0xcfc9ba, 0.3),
      steel: std(0x6d747c, 0.35, 0.85),
      sack: std(0x463a28, 1),
      paper: std(0xa89a78, 1),
      runner: std(0x9a9090, 0.98),
      curtain: std(0x3c1012, 1, 0, { side: THREE.DoubleSide }),
      coal: std(0xffffff, 0.42, 0.3, { flatShading: true }),
      snow: std(0xb4bfce, 1),
      ground: std(0x9aa6b6, 1),
      bed: std(0xffffff, 1),
      stone: std(0xffffff, 0.95, 0, { side: THREE.DoubleSide }),
      rock: std(0x23272e, 1, 0, { flatShading: true }),
      dial: std(0x77736a, 0.95, 0, { map: t.dial, emissive: 0xffffff, emissiveMap: t.dial, emissiveIntensity: 0.16 }),
      // τζάμι: πάχνη, και πίσω της περνά ο κόσμος
      pane: new THREE.MeshStandardMaterial({ map: t.pane, transparent: true, depthWrite: false, roughness: 0.25, metalness: 0, side: THREE.DoubleSide, emissive: 0x1a2430, emissiveIntensity: 0.5 }),
      clear: new THREE.MeshStandardMaterial({ color: 0x8fa4b8, transparent: true, opacity: 0.1, depthWrite: false, roughness: 0.15, side: THREE.DoubleSide }), // τζάμι πόρτας: βλέπεις μέσα από αυτό
      lit: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.78, 0.34) }), // φωτισμένο παράθυρο, από μακριά
      dim: new THREE.MeshBasicMaterial({ color: 0x0c1016 }),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.66), fog: false }),
      bulbOff: std(0x2a221a, 0.35),
      amber: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.06, 0.035, 0.015) }), // η πινακίδα της σήραγγας, σβηστή· την ανάβει ο σκηνοθέτης
      fire: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 0.8, 0.18) }),
    };
    M.runner.map = t.runner;
    M.coal.map = t.coal;
    M.cream.map = t.ceil;
    M.bed.map = t.bed;
    M.stone.map = t.stone;
    t.bed.repeat.set(1, 1);
    [M.plush, M.plushG].forEach((m) => ((m.map = t.plush), m.color.multiplyScalar(1.15)));
    if (typeof useTex === "function") {
      const use = (m, n, l, s) => (useTex(m, n, s || 1, s || 1, l), sharpTex(m, n));
      use(M.wood, "floor", [0.33, 0.205, 0.15]);
      use(M.dark, "floor", [0.2, 0.125, 0.09]);
      use(M.floor, "floor", [0.3, 0.22, 0.17]);
      use(M.snow, "snow", [0.84, 0.94, 1.1], 0.26);
      use(M.ground, "snow", [0.62, 0.72, 0.9], 1);
      useTex(M.iron, "pipe", 1, 1, [0.3, 0.35, 0.42]);
      useTex(M.black, "pipe", 1, 1, [0.12, 0.145, 0.18]);
      useTex(M.roofM, "pipe", 1, 1, [0.3, 0.34, 0.38]);
    }
    // ό,τι κυλάει μαζί με το τοπίο κόβεται στον γκρεμό: δικά του αντίγραφα
    M.wDark = std(0x17100b, 0.9);
    M.wSnow = std(0xa9b6c8, 1);
    [M.wDark, M.wSnow].forEach(cutZ);
    cutZ(M.ground);
    cutZ(M.bed);
    Object.keys(M).forEach((k) => (M[k].userData.keep = true)); // κοινά υλικά: δεν σβήνουν με το παιχνίδι (js/31b-scares.js)
    return M;
  };

  // ---- Μικρά εργαλεία ----
  const light = (g, c, k, d, x, y, z) => {
    const l = new THREE.PointLight(c, k, d, 1.6);
    l.position.set(x, y, z);
    g.add(l);
    return l;
  };
  const dyn = (o) => (o.traverse((q) => (q.userData.dyn = true)), o);
  // καμπύλη επιφάνεια που τρέχει κατά μήκος του z: P = σημεία [x, y] της τομής, in: οι κάθετες προς τα μέσα
  const sweep = (g, P, z0, z1, m, inn, tile) => {
    const pos = [],
      nor = [],
      uv = [],
      n = Math.max(1, Math.round((z1 - z0) / 8));
    let u = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = [P[i], P[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        s = inn ? -1 : 1,
        N = (k) => { // στρογγυλή κάθετη: μέσος όρος με το διπλανό κομμάτι, εκτός από τις γωνίες
          const e = P[k - 1] || P[k],
            f = P[k + 1] || P[k],
            x0 = ((b[1] - a[1]) / l) * s,
            y0 = (-(b[0] - a[0]) / l) * s,
            m = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1,
            x1 = ((f[1] - e[1]) / m) * s,
            y1 = (-(f[0] - e[0]) / m) * s;
          return x0 * x1 + y0 * y1 > 0.86 ? [x1, y1] : [x0, y0];
        },
        na = N(i),
        nb = N(i + 1),
        u1 = u + l / (tile || 2);
      for (let k = 0; k < n; k++) {
        const za = z0 + ((z1 - z0) * k) / n,
          zb = z0 + ((z1 - z0) * (k + 1)) / n,
          q = [[a, za, u], [b, za, u1], [b, zb, u1], [a, zb, u]];
        (s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).forEach((e) => (pos.push(q[e][0][0], q[e][0][1], q[e][1]), nor.push(...(q[e][0] === a ? na : nb), 0), uv.push(q[e][1] / (tile || 2), q[e][2])));
        
      }
      u = u1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return add(g, geo, m);
  };
  // σάκος από λινάτσα: ζάρες, βουλιαγμένη κοιλιά, δεμένος λαιμός
  const SK = [];
  const sack = (g, x, y, z, s, ry, tilt) => {
    if (!SK.length)
      for (let n = 0; n < 3; n++) {
        const geo = new THREE.SphereGeometry(0.4, 18, 14),
          p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const a = p.getX(i),
            b = p.getY(i),
            c = p.getZ(i),
            an = Math.atan2(c, a),
            k = (b + 0.4) / 0.8,
            w = 1 + 0.07 * Math.sin(an * 7 + n * 2 + b * 9) * k + 0.05 * Math.sin(an * 3 + n) + 0.05 * Math.sin(b * 22 + an * 2),
            q = (k < 0.5 ? 1.08 : 1.08 - 0.75 * ((k - 0.5) * 2) ** 2.2) * w;
          p.setXYZ(i, a * q * (1 + 0.16 * n), Math.max(-0.3, b * 1.05 + (k > 0.9 ? 0.12 : 0)), c * q);
        }
        geo.computeVertexNormals();
        SK.push(geo);
      }
    const o = add(g, SK[Math.abs(Math.round(x * 7 + z * 5)) % 3], M.sack, x, y, z, tilt || 0, ry || 0, (tilt || 0) * 0.6);
    o.scale.setScalar(s || 1);
    return o;
  };
  // χιόνι που το στοίβαξε ο άνεμος: ακανόνιστο περίγραμμα, απότομη η μία πλαγιά, αυλάκια επάνω. Ακτίνα 1, ύψος ως 1
  const SN = [];
  const snowGeo = (S.snowGeo = (i) => {
    if (!SN.length)
      for (let n = 0; n < 5; n++) {
        const R = KIT.rnd(140 + n),
          A = 22,
          K = 6,
          ph = [R() * 6, R() * 6, R() * 6],
          V2 = [],
          pos = [],
          uv = [];
        for (let k = 0; k <= K; k++)
          for (let a = 0; a < A; a++) {
            const t = (a / A) * 2 * PI,
              e = 1 + 0.26 * Math.sin(2 * t + ph[0]) + 0.17 * Math.sin(3 * t + ph[1]) + 0.1 * Math.sin(7 * t + ph[2]),
              q = k / K,
              x = Math.cos(t) * q * e,
              z = Math.sin(t) * q * e * 0.7,
              crest = 0.5 + 0.5 * Math.tanh((x + 0.25 + 0.3 * Math.sin(z * 4 + ph[1])) * 4),
              y = k === K ? -0.06 : (1 - q * q) * (0.35 + 0.5 * crest) + 0.07 * Math.sin(x * 9 + z * 5 + ph[0]) * (1 - q) + (R() - 0.5) * 0.06 * (1 - q);
            V2.push([x, y, z]);
          }
        const tri = (...I) => I.forEach((i) => (pos.push(...V2[i]), uv.push(V2[i][0] * 1.4, V2[i][2] * 1.4)));
        for (let k = 0; k < K; k++) for (let a = 0; a < A; a++) { const b = (a + 1) % A, p = k * A + a, q = k * A + b; tri(p, q + A, p + A); k && tri(p, q, q + A); }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.computeVertexNormals();
        // στρογγυλές κάθετες: μέσος όρος σε κάθε κοινή κορυφή
        const N = geo.attributes.normal, H = new Map();
        for (let j = 0; j < N.count; j++) { const key = pos[j * 3].toFixed(4) + pos[j * 3 + 2].toFixed(4), h = H.get(key) || H.set(key, [0, 0, 0]).get(key); h[0] += N.getX(j); h[1] += N.getY(j); h[2] += N.getZ(j); }
        for (let j = 0; j < N.count; j++) { const h = H.get(pos[j * 3].toFixed(4) + pos[j * 3 + 2].toFixed(4)), l = Math.hypot(...h) || 1; N.setXYZ(j, h[0] / l, h[1] / l, h[2] / l); }
        SN.push(geo);
      }
    return SN[Math.abs(i | 0) % 5];
  });
  // σκάλα τοίχου
  const ladder = (g, x, z, ry, y0, y1) => {
    const q = new THREE.Group();
    [-0.27, 0.27].forEach((s) => B(q, 0.05, y1 - y0, 0.07, M.iron, s, (y0 + y1) / 2, 0));
    for (let y = y0 + 0.28; y < y1 - 0.06; y += 0.34) cyl(q, 0.018, 0.018, 0.54, M.steel, 0, y, 0, 0, PI / 2, 6);
    q.position.set(x + Math.sin(ry) * 0.43, 0, z + Math.cos(ry) * 0.43);
    q.rotation.y = ry;
    g.add(q);
    return q;
  };
  // πινακίδα με εικονίδιο, ζωγραφισμένη σε εμαγιέ: κανένα γράμμα
  const SG = {};
  const sign = (g, ch, x, y, z, ry, s, glowK) => {
    if (!SG[ch]) {
      const t = canvas(128, 128, (c) => {
        c.fillStyle = "#16130f";
        c.fillRect(0, 0, 128, 128);
        c.strokeStyle = "#b08a44";
        c.lineWidth = 6;
        c.strokeRect(7, 7, 114, 114);
        if (ch === "tunnel") tunnelArt(c, 64, 66, 40, "#e6cf98");
        else if (ch === "bridge") bridgeArt(c, 64, 64, 44, "#e6cf98");
        else ICONS.draw(c, ch, 64, 64, 78, "#e6cf98");
      });
      SG[ch] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glowK || 0.35 });
      SG[ch].userData.keep = true;
    }
    const m = quiet(add(g, new THREE.PlaneGeometry(s, s), SG[ch], x, y, z, 0, ry));
    return m;
  };
  const tunnelArt = (c, x, y, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, PI, 0);
    c.lineTo(x + r, y + r * 0.9);
    c.lineTo(x + r * 0.62, y + r * 0.9);
    c.lineTo(x + r * 0.62, y);
    c.arc(x, y, r * 0.62, 0, PI, true);
    c.lineTo(x - r * 0.62, y + r * 0.9);
    c.lineTo(x - r, y + r * 0.9);
    c.fill();
    c.fillRect(x - r * 0.18, y + r * 0.45, r * 0.1, r * 0.45);
    c.fillRect(x + r * 0.08, y + r * 0.45, r * 0.1, r * 0.45);
  };
  const bridgeArt = (c, x, y, r, col) => {
    c.fillStyle = col;
    c.fillRect(x - r, y - r * 0.2, r * 0.72, r * 0.2);
    c.fillRect(x + r * 0.34, y - r * 0.2, r * 0.66, r * 0.2);
    [-0.85, -0.5, 0.5, 0.85].forEach((k) => c.fillRect(x + r * k - 3, y, 6, r * 0.8));
    c.save();
    c.translate(x - r * 0.2, y + r * 0.1);
    c.rotate(0.9);
    c.fillRect(-r * 0.1, -4, r * 0.5, 7);
    c.restore();
  };

  // ---- Ο κόσμος που τρέχει ----
  // Μία ομάδα για όλες τις πλευρές του τρένου· seat(x, y, z) τη φέρνει κάτω από τον χώρο που παίζεται. s: πόσα μέτρα έχουν περάσει.
  const L = 84; // κάθε τόσα μέτρα το τοπίο επαναλαμβάνεται
  const W = (S.world = { s: 0, v: 26, tun: null, x: 0, y: -1.3, z: 0 });
  W.build = (root) => {
    const g = (W.g = new THREE.Group()),
      R = KIT.rnd(63);
    g.userData.dyn = true;
    // έδαφος: δύο λωρίδες χιόνι, στη μέση οι γραμμές
    const plane = (w, l, m, x, y) => {
      const q = add(g, new THREE.PlaneGeometry(w, l, 1, 1).rotateX(-PI / 2), m, x, y, -20);
      q.castShadow = false;
      return q;
    };
    W.gr = plane(150, 300, M.ground, 0, -0.02);
    { const u = W.gr.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 18.75, u.getY(i) * 37.5); }
    W.bed = plane(4.6, 300, M.bed, 0, 0.03);
    { const u = W.bed.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i) * 125); }
    const rails = new THREE.Group();
    [-0.8, 0.8].forEach((x) => B(rails, 0.08, 0.13, 300, M.steel, x, 0.11, -20));
    SPEED.fuse(rails);
    g.add(rails);
    W.rails = rails;
    // ό,τι περνά: δέντρα, στύλοι με σύρματα, χιονισμένοι όγκοι
    const mv = (W.mv = new THREE.Group());
    g.add(mv);
    const list = [];
    for (let i = 0; i < 46; i++) {
      const s = i % 2 ? 1 : -1,
        x = s * (10.5 + R() * R() * 32),
        z = R() * L,
        h = 6.5 + R() * 6;
      for (let k = -2; k <= 1; k++) list.push([x, -0.3, z + k * L, h]);
    }
    // με σειρά ώστε κάθε αντίγραφο να έχει το ίδιο είδος δέντρου (η λίστα μοιράζεται σε τρία)
    const fir = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 45; i++) fir.push(list[i * 4 + k]);
    useTreeCards(mv, ["fir_1.webp", "fir_2.webp", "fir_3.webp"], fir, []);
    const P = new THREE.Group();
    for (let k = -2; k <= 1; k++)
      for (let i = 0; i < 2; i++) {
        const z = k * L + i * 42 + 12;
        cyl(P, 0.09, 0.14, 7.4, M.wDark, 5.4, 3.5, z, 0, 0, 6);
        B(P, 1.7, 0.1, 0.1, M.wDark, 5.4, 6.6, z);
        B(P, 1.2, 0.1, 0.1, M.wDark, 5.4, 6.1, z);
        [-0.75, 0.75].forEach((e) => sagRope(P, V(5.4 + e, 6.72, z), V(5.4 + e, 6.72, z + 42), 0.9, 0.014, M.wDark, 6));
      }
    const mound = snowGeo;
    for (let i = 0; i < 9; i++) {
      const x = (i % 2 ? 1 : -1) * (5.2 + R() * 12),
        z = R() * L,
        w = 1 + R() * 2.6,
        h = 0.3 + R() * 0.9;
      for (let k = -2; k <= 1; k++) add(P, mound(i), M.wSnow, x, -0.04, z + k * L, 0, i * 1.9).scale.set(w * 1.5, h * 0.9, w * 1.1);
    }
    P.children.forEach((o) => (o.castShadow = false));
    SPEED.fuse(P);
    mv.add(P);
    // η σήραγγα: στόμιο από πέτρα, σωλήνας 150 μέτρων γύρω από το τρένο
    const t = (W.tun = new THREE.Group()),
      prof = (S.prof = []);
    prof.push([5.3, -0.2], [5.3, 2.6]);
    for (let i = 0; i <= 14; i++) prof.push([Math.cos((i / 14) * PI) * 5.3, 2.6 + Math.sin((i / 14) * PI) * 3.85]);
    prof.push([-5.3, 2.6], [-5.3, -0.2]);
    const tube = sweep(t, prof, -134, 0, M.stone, true, 3.4);
    tube.castShadow = false;
    const face = new THREE.Shape();
    face.moveTo(-26, -0.3);
    face.lineTo(-22, 7);
    face.lineTo(-10, 11.5);
    face.lineTo(-4, 8.6);
    face.lineTo(4, 8.8);
    face.lineTo(11, 12);
    face.lineTo(23, 6);
    face.lineTo(27, -0.3);
    face.lineTo(-26, -0.3);
    const hole = new THREE.Path();
    prof.forEach((p, i) => (i ? hole.lineTo(...p) : hole.moveTo(...p)));
    hole.lineTo(5.3, -0.2);
    face.holes.push(hole);
    [0, -134].forEach((z) => {
      const f = quiet(add(t, new THREE.ShapeGeometry(face), M.rock, 0, 0, z + (z ? -0.1 : 0.1)));
      if (z) f.rotation.y = 0;
    });
    for (let i = 0; i < 17; i++) {
      const a = (i / 16) * PI,
        b = B(t, 1.0, 0.84, 0.7, M.stone, Math.cos(a) * 5.8, 2.7 + Math.sin(a) * 4.35, 0.3);
      b.rotation.z = Math.atan2(Math.sin(a) * 4.35, Math.cos(a) * 5.8);
    }
    [-1, 1].forEach((s) => [0.4, 1.25, 2.1].forEach((y) => B(t, 1.0, 0.82, 0.7, M.stone, s * 5.8, y, 0.3)));
    // βράχια γύρω από το στόμιο: όχι επίπεδο βουνό
    for (let i = 0; i < 30; i++) {
      const a = (i / 29) * PI,
        q = 7.6 + (i % 3) * 2.6 + R() * 1.6,
        x = Math.cos(a) * q * 1.3,
        y = Math.sin(a) * q * 0.86 - 0.4,
        w = 1.5 + R() * 1.8,
        b = add(t, new THREE.DodecahedronGeometry(1, 0), M.rock, x, y, -0.6 - R() * 1.2, R() * 3, R() * 3, 0);
      b.scale.set(w, w * 0.8, w * 0.8);
      b.castShadow = false;
    }
    // φανάρι πάνω από το στόμιο, να φαίνεται από μακριά
    W.tl = glow(t, 0, 8.1, 0.9, 3.4, 0xffa03c, 0.95);
    SPEED.fuse(t);
    t.visible = false;
    g.add(t);
    // δοκάρι με κόκκινα φανάρια που περνά χαμηλά πάνω από τις οροφές
    const a = (W.arm = new THREE.Group());
    [-1, 1].forEach((s) => cyl(a, 0.12, 0.16, 6.9, M.iron, s * 5.1, 3.4, 0, 0, 0, 8));
    B(a, 10.4, 0.3, 0.3, M.iron, 0, 6.15, 0);
    for (let i = -5; i <= 4; i++) rod(a, V(i, 6.3, 0), V(i + 0.5, 6.9, 0), 0.03, M.iron, 4);
    B(a, 10.4, 0.14, 0.2, M.iron, 0, 6.95, 0);
    [-1.3, 1.3].forEach((x) => (quiet(add(a, new THREE.SphereGeometry(0.13, 10, 8), M.fire, x, 5.9, 0.15)), glow(a, x, 5.9, 0.3, 2.2, 0xff5a28, 0.9)));
    SPEED.fuse(a);
    a.visible = false;
    g.add(a);
    gorge(g);
    g.traverse((o) => (o.userData.dyn = true));
    // χιόνι που έρχεται καταπάνω: ένα σχήμα, όλη η κίνηση στην κάρτα γραφικών
    const n = 2200,
      ps = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) ps[i] = R();
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(ps, 3));
    W.snow = new THREE.Points(pg, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { c: { value: new THREE.Vector3() }, off: { value: new THREE.Vector3() }, px: { value: 1 }, k: { value: 1 }, in0: { value: new THREE.Vector4(9999, 9999, 0, 0) } },
      // in0: το ορθογώνιο του βαγονιού (x0, x1, z0, z1)· μέσα του δεν χιονίζει
      vertexShader: `uniform float px,k;uniform vec3 c,off;uniform vec4 in0;varying float a;
        void main(){vec3 B=vec3(22.,10.,34.);vec3 p=mod(position*B+off*(.75+.5*fract(position.x*37.)),B)-B*.5+c;
        float i=step(in0.x,p.x)*step(p.x,in0.y)*step(in0.z,p.z)*step(p.z,in0.w);
        vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float d=-q.z;
        a=(1.-i)*smoothstep(.6,2.4,d)*smoothstep(17.,7.,d)*step(fract(position.z*91.),k);gl_PointSize=px*(.03+.055*fract(position.y*53.))*(1.+.5*k)/max(.5,d);}`,
      fragmentShader: `varying float a;void main(){vec2 p=gl_PointCoord-.5;float o=exp(-dot(p,p)*22.);if(a*o<.01)discard;gl_FragColor=vec4(vec3(.6,.7,.84)*.8,o*a*.85);}`,
    }));
    W.snow.frustumCulled = false;
    W.snow.renderOrder = 5;
    W.snow.userData.dyn = true;
    g.visible = W.snow.visible = false;
    root.add(g, W.snow);
  };
  // το φαράγγι και η σπασμένη γέφυρα: η άκρη της γης είναι στο z = 0 της ομάδας
  const gorge = (g) => {
    const b = (W.gap = new THREE.Group()),
      R = KIT.rnd(77);
    const cliff = (z, s) => {
      for (let i = 0; i < 26; i++) {
        const w = 5 + R() * 6,
          m = add(b, new THREE.DodecahedronGeometry(1, 0), M.rock, -48 + i * 3.8 + R() * 2, -5 - R() * 17, z - s * (1.6 + R() * 2.4), R() * 3, R() * 3, 0);
        m.scale.set(w * 0.6, 4 + R() * 7, 2.4 + R() * 1.6);
        m.castShadow = false;
      }
      B(b, 320, 3, 4, M.snow, 0, -1.55, z + s * 1.9).castShadow = false;
      B(b, 320, 36, 3, M.rock, 0, -20, z + s * 1.2).castShadow = false;
    };
    cliff(0, 1);
    for (let i = 0; i < 26; i++) { const m = add(b, snowGeo(i), M.snow, -75 + i * 6 + R() * 4, -0.15, -60 - R() * 7); m.scale.set(3 + R() * 6, 0.5 + R() * 2.2, 2 + R() * 3); m.castShadow = false; } // η απέναντι άκρη δεν είναι ίσια γραμμή
    cliff(-58, -1);
    add(b, new THREE.PlaneGeometry(320, 70).rotateX(-PI / 2), M.snow, 0, -0.06, -94).castShadow = false;
    add(b, new THREE.PlaneGeometry(110, 62).rotateX(-PI / 2), M.dim, 0, -34, -29).castShadow = false;
    // ξύλινα πόδια γέφυρας, από τις δύο μεριές· στη μέση κενό
    const leg = (z, top, broke) => {
      [-1.5, 1.5].forEach((x) => rod(b, V(x * 1.9, -34, z), V(x, top, z), 0.2, M.dark, 6));
      for (let y = -30; y < top - 2; y += 6) B(b, 5.6 - (y + 34) * 0.06, 0.24, 0.24, M.dark, 0, y, z), rod(b, V(-2.2, y, z), V(2.0, Math.min(top, y + 6), z), 0.1, M.dark, 4);
      if (!broke) B(b, 3.9, 0.4, 0.4, M.dark, 0, -0.3, z);
    };
    leg(-3, -0.4);
    leg(-46, -0.4);
    leg(-40, -3, true);
    leg(-52, -0.4);
    const tie = (z, y, t) => B(b, 2.9, 0.2, 0.26, M.dark, (R() - 0.5) * t, y - 0.12, z, t * (R() - 0.5), t * (R() - 0.5), t * (R() - 0.5) * 0.7);
    for (let i = 0; i < 8; i++) tie(-0.5 - i * 0.62, -i * i * 0.012, i * 0.06);
    for (let i = 0; i < 26; i++) tie(-57.5 + i * 0.62, -(Math.max(0, i - 18) ** 2) * 0.03, Math.max(0, i - 18) * 0.08);
    // ράγες που κρέμονται στο κενό
    [-0.8, 0.8].forEach((x, k) => {
      let p = V(x, 0.11, 0);
      for (let i = 1; i < 9; i++) {
        const q = V(x + (k ? 0.1 : -0.06) * i * i * 0.1, 0.11 - i * i * (k ? 0.05 : 0.034), -i * 0.95);
        rod(b, p, q, 0.055, M.steel, 5);
        p = q;
      }
      let u = V(x, 0.11, -58);
      for (let i = 1; i < 12; i++) {
        const q = V(x + (k ? -0.02 : 0.05) * (Math.max(0, i - 6) ** 2), 0.11 - (Math.max(0, i - 7) ** 2) * 0.1, -58 + i * 1.45);
        rod(b, u, q, 0.055, M.steel, 5);
        u = q;
      }
    });
    SPEED.fuse(b);
    b.visible = false;
    g.add(b);
  };
  W.seat = (x, y, z, car) => {
    W.x = x;
    W.y = y;
    W.z = z;
    W.g.position.set(x, y, z);
    W.snow.material.uniforms.in0.value.set(...(car ? [car[0], car[1], car[2] + 400, car[3] + 400] : [9999, 9999, 0, 0])); // σε μέτρα του κόσμου
  };
  // at: πόσα μέτρα μπροστά (−) ή πίσω (+) από το (0, 0, z0) είναι το στόμιο, ή null
  W.put = (o, at) => {
    o.visible = at !== null;
    if (o.visible) o.position.z = at - W.z;
  };
  // Μέσα στο τρένο το φεγγάρι δεν ρίχνει σκιές (μισές εντολές σχεδίασης): το χιόνι έξω φέγγει μόνο του, όσο χρειάζεται
  W.inside = (on) => {
    // από μέσα η νύχτα έξω είναι πιο σκοτεινή (οι λάμπες του βαγονιού δεν φωτίζουν το χιόνι)
    on ? (M.ground.color.setRGB(0.17, 0.21, 0.29), M.wSnow.color.setRGB(0.11, 0.14, 0.2)) : (M.ground.color.setRGB(0.62, 0.72, 0.9), M.wSnow.color.setRGB(0.4, 0.47, 0.57));
    if (W.in === on) return;
    W.in = on;
    [M.ground, M.wSnow].forEach((m) => m.emissive.setHex(on ? 0x080f1b : 0));
    W.mv.children.forEach((o) => o.isInstancedMesh && (o.material.emissiveIntensity = on ? 0.26 : 0.2));
  };
  W.tick = (dt, v) => {
    const d = v * dt;
    W.s += d;
    const k = W.s % L;
    W.mv.position.z = k - 0;
    // οι γραμμές και το χιόνι κυλούν μαζί: 8 μέτρα ανά επανάληψη το χιόνι, 2,4 οι τραβέρσες
    [[M.ground, 8], [M.bed, 2.4]].forEach(([m, r]) => {
      const o = (W.s / r) % 1;
      if (m.map) m.map.offset.y = o;
      if (m.normalMap) m.normalMap.offset.y = o;
      if (m.roughnessMap) m.roughnessMap.offset.y = o;
    });
    // τα δέντρα έρχονται λίγο αργότερα από τον δίσκο: όταν φτάσουν, τελειώνουν κι αυτά στον γκρεμό
    W.mv.children.forEach((o) => o.isInstancedMesh && !o.material.userData.cut && ((o.castShadow = false), (o.userData.dyn = true), cutZ(o.material)));
    const U = W.snow.material.uniforms;
    U.c.value.copy(cam.position);
    U.c.value.y += 1.2;
    W.sx = ((W.sx || 0) + dt * 1.6) % 2200;
    W.sy = ((W.sy || 0) + dt * 2.4) % 1000;
    W.sz = ((W.sz || 0) + d * 0.55 + dt * 0.8) % 3400;
    U.off.value.set(W.sx - cam.position.x, -W.sy - cam.position.y, W.sz - cam.position.z);
    U.px.value = VH() * (POST.on ? QUAL.pr() : 1);
  };

  // ---- Ως να έρθουν τα σώματα (js/31i-beings.js): σκούρες φιγούρες με τις ίδιες στάσεις ----
  const dummy = (h, w) => {
    const g = new THREE.Group(),
      b = new THREE.Group(),
      m = std(0x14161a, 0.9),
      f = std(0x9a8c78, 0.7),
      torso = add(b, new THREE.CylinderGeometry(w * 0.72, w, h * 0.46, 10), m, 0, h * 0.62, 0),
      legs = add(b, new THREE.CylinderGeometry(w * 0.9, w * 0.7, h * 0.44, 8), m, 0, h * 0.22, 0),
      head = new THREE.Group();
    add(head, new THREE.SphereGeometry(h * 0.066, 14, 10), f, 0, 0, 0).scale.y = 1.25;
    add(head, new THREE.CylinderGeometry(h * 0.062, h * 0.07, h * 0.05, 12), m, 0, h * 0.065, 0);
    head.position.y = h * 0.92;
    b.add(head);
    const arm = [-1, 1].map((s) => {
      const q = new THREE.Group();
      add(q, new THREE.CylinderGeometry(0.05, 0.045, h * 0.4, 6), m, 0, -h * 0.2, 0);
      q.position.set(s * w * 0.95, h * 0.8, 0);
      b.add(q);
      return q;
    });
    g.add(b);
    dyn(g);
    const P = { stand: [0, 0, 0], lean: [0, 0.3, 0.5], reach: [0, 0.16, 1.5], sit: [-0.42, 0, 0.5], sitTurn: [-0.42, 0, 0.5], walk: [0, 0.06, 0.2], listen: [0, 0.12, 0.1], punch: [0, 0.05, 1], run: [0, 0.35, 0.8] };
    return {
      g,
      pose(n) {
        const q = P[n] || P.stand;
        b.position.y = q[0];
        b.rotation.x = q[1];
        legs.visible = q[0] === 0;
        arm.forEach((a, i) => (a.rotation.x = -q[2] * (i || n !== "punch" ? 1 : 0.2)));
        void torso;
      },
      look: (x, z) => (head.rotation.y = clamp(ad(g.rotation.y, Math.atan2(x - g.position.x, z - g.position.z)), -1.5, 1.5)),
      walk() {}, lantern() {}, tick() {}, dispose() {},
    };
  };
  S.rider = (i) => (typeof RIDER !== "undefined" ? RIDER.make(i) : dummy(1.62 + (i % 4) * 0.06, 0.24));
  S.boss = () => (typeof CONDUCTOR !== "undefined" ? CONDUCTOR.make() : dummy(2.25, 0.3));

  Object.assign(S, { T: textures, M: materials, add, B, cyl, rod, V, sagRope, glow, quiet, std, lin, light, dyn, sweep, sack, ladder, sign, canvas, tunnelArt, bridgeArt, cutZ });
  return S;
})();
