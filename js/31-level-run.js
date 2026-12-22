// Μηχανή πιστών: χτίζει και τρέχει μια πίστα από το σχέδιό της (levels/<id>.json).
// Το ίδιο αρχείο που ελέγχουν τα εργαλεία του φακέλου tools/ γίνεται εδώ τρισδιάστατος χώρος:
// πατώματα, τοίχοι με ανοίγματα, πόρτες που ξεκλειδώνουν, εμπόδια, ζεστές ζώνες, στόχοι, εχθρός.
// Η πίστα στήνεται μακριά από το σπίτι του Πόλου (μετατόπιση OZ) και «δανείζεται» τη λειτουργία
// του εξωτερικού χώρου (INT.on), ώστε να μην τρέχει τίποτα από τη λογική του Πόλου όσο παίζεται.
const LVL = (() => {
  const OZ = 400, // η πίστα χτίζεται στο z + 400 του κόσμου
    WH = 3.6, // ύψος τοίχων
    BODY = 0.35,
    L = { on: false, id: null, d: null, grp: null, i: 0, open: new Set(), cache: {} };
  const lin = (c) => new THREE.Color(c).convertSRGBToLinear();
  const M = (c, r, e) =>
    new THREE.MeshStandardMaterial({ color: lin(c), roughness: r == null ? 0.9 : r, emissive: e ? lin(e) : 0x000000 });
  // Κουτί με υφή σε πραγματική κλίμακα: η εικόνα της υφής επαναλαμβάνεται κάθε TILE μέτρα, όσο μεγάλο
  // κι αν είναι το κουτί. Έτσι ένας τοίχος 20 μέτρων έχει την ίδια ευκρίνεια με έναν πάγκο και όλα τα
  // κουτιά μοιράζονται το ίδιο υλικό (μία μόνο υφή στη μνήμη).
  const TILE = 2;
  const box = (g, w, h, d, m, x, y, z) => {
    const geo = new THREE.BoxGeometry(w, h, d),
      uv = geo.attributes.uv,
      dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // πλευρές: +x, -x, +y, -y, +z, -z
    for (let f = 0; f < 6; f++)
      for (let k = 0; k < 4; k++) {
        const i = f * 4 + k;
        uv.setXY(i, (uv.getX(i) * dims[f][0]) / TILE, (uv.getY(i) * dims[f][1]) / TILE);
      }
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  // Υφές 2K (2048×2048) για χιόνι, πέτρα και ξύλο. Η πίστα ανοίγει αμέσως με τις υφές 1K που έχει
  // ήδη το παιχνίδι· οι 2K κατεβαίνουν στο παρασκήνιο και παίρνουν τη θέση τους μόλις φτάσουν, ώστε
  // το ξεκίνημα να μην καθυστερεί. Όλες οι υφές παίρνουν και το μέγιστο φιλτράρισμα της κάρτας.
  const HD = { snow: 1, prison_wall: 1, floor: 1 },
    hdCache = {};
  const sharpen = (m, name) => {
    let n = 0;
    const iv = setInterval(() => {
      if (++n > 80) return clearInterval(iv);
      if (!m.map || !m.normalMap) return; // η υφή 1K δεν έφτασε ακόμα
      clearInterval(iv);
      const an = rend.capabilities.getMaxAnisotropy();
      [m.map, m.normalMap, m.roughnessMap].forEach((t) => t && ((t.anisotropy = an), (t.needsUpdate = true)));
      if (!HD[name]) return;
      ["diff", "nor"].forEach((k) => {
        const key = name + k,
          put = (t) => {
            const old = k === "diff" ? m.map : m.normalMap,
              c = t.clone();
            c.wrapS = c.wrapT = THREE.RepeatWrapping;
            c.repeat.copy(old.repeat);
            c.anisotropy = an;
            if (k === "diff") (c.encoding = THREE.sRGBEncoding), (m.map = c);
            else m.normalMap = c;
            c.needsUpdate = true;
            m.needsUpdate = true;
            m.userData.hd = (m.userData.hd || 0) + 1;
          };
        if (hdCache[key]) return hdCache[key].image ? put(hdCache[key]) : hdCache[key].wait.push(put);
        const w = [put];
        hdCache[key] = new THREE.TextureLoader().load("assets/textures/" + name + "_2k_" + k + ".jpg", (t) => w.splice(0).forEach((f) => f(t)));
        hdCache[key].wait = w;
      });
    }, 250);
  };

  // εικονίδιο (emoji) σαν ταμπέλα που κοιτάζει πάντα την κάμερα και φαίνεται μέσα από τοίχους
  const icon = (ch, size) => {
    const c = document.createElement("canvas");
    c.width = c.height = 256; // διπλή ανάλυση, για να μένουν καθαρά τα εικονίδια και από κοντά
    const x = c.getContext("2d");
    x.font = "192px serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(ch, 128, 140);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
    s.scale.set(size, size, 1);
    s.renderOrder = 999;
    return s;
  };

  // ---- Γεωμετρία βαδίσματος (ίδιοι κανόνες με το tools/level-lib.js) ----
  const inR = (r, x, z, m) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
  // Το άνοιγμα μιας ανοιχτής πόρτας: στενό κατά μήκος του τοίχου, pad μέτρα βάθος εκατέρωθεν.
  const doorAt = (x, z, pad) =>
    (L.d.doors || []).find((d) => {
      if (d.locked && !L.open.has(d.locked)) return false;
      const hw = (d.w || 1.4) / 2 - 0.15;
      return d.v ? Math.abs(z - d.z) <= hw && Math.abs(x - d.x) <= pad : Math.abs(x - d.x) <= hw && Math.abs(z - d.z) <= pad;
    });
  // πατιέται το (x, z); m = πόσο μακριά από τοίχους και εμπόδια
  const walk = (x, z, m) => {
    if (!L.d.rooms.some((r) => inR(r, x, z, m)) && !doorAt(x, z, 0.5)) return false;
    return !(L.d.solids || []).some((s) => x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m);
  };
  L.walk = walk;

  // ---- Χτίσιμο ----
  function build(d) {
    const g = new THREE.Group();
    g.position.z = OZ;
    const wood = M(0x3a2a1e),
      plank = M(0x2e2118),
      snow = M(0xb9c4d0, 1),
      wall = M(0x33261d),
      fence = M(0x1c1612),
      dark = M(0x15110e),
      iron = M(0x30343a, 0.5),
      red = M(0x5a1010, 0.7);
    // Φωτογραφικές υφές 1024×1024 με ανάγλυφο (normal) και τραχύτητα, σε πραγματική κλίμακα. Κάθε
    // πίστα διαλέγει τις δικές της: ξύλινο εργαστήρι για το κρύο, πέτρα και μέταλλο για τον σταθμό.
    const ceilM = M(0x15110e);
    if (typeof useTex === "function") {
      const T =
        d.mechanic.type === "noise"
          ? { floor: "factory_floor", wall: "prison_wall", ceil: "factory_wall", wood: "prison_floor", fence: "prison_wall" }
          : { floor: "floor", wall: "room_wall", ceil: "ceiling", wood: "floor", fence: "floor" };
      const use = (m, n, lift) => {
        useTex(m, n, 1, 1, lift);
        sharpen(m, n);
      };
      use(plank, T.floor, 1.25);
      use(wall, T.wall, 1.15);
      use(ceilM, T.ceil, 0.9);
      use(wood, T.wood, 1.0);
      use(fence, T.fence, 0.55);
      use(snow, "snow", 1.0);
      use(iron, "pipe", 1.0);
    }
    d.doors.forEach((o) => {
      const a = d.rooms.find((r) => r.id === o.a);
      o.v = Math.abs(a.x0 - o.x) < 0.01 || Math.abs(a.x1 - o.x) < 0.01; // η πόρτα είναι σε κάθετο τοίχο;
    });
    // πατώματα και ταβάνια
    d.rooms.forEach((r) => {
      const w = r.x1 - r.x0,
        h = r.z1 - r.z0,
        f = box(g, w, 0.1, h, r.outside ? snow : plank, (r.x0 + r.x1) / 2, -0.05, (r.z0 + r.z1) / 2);
      f.receiveShadow = true;
      if (!r.outside) {
        box(g, w, 0.12, h, ceilM, (r.x0 + r.x1) / 2, WH + 0.06, (r.z0 + r.z1) / 2);
        // δοκάρια στο ταβάνι κάθε 3 μέτρα και σοβατεπί γύρω-γύρω: μικρές λεπτομέρειες που «δένουν» τον χώρο
        if (w >= h) for (let t = r.x0 + 1.5; t < r.x1 - 0.5; t += 3) box(g, 0.2, 0.26, h - 0.3, wood, t, WH - 0.13, (r.z0 + r.z1) / 2);
        else for (let t = r.z0 + 1.5; t < r.z1 - 0.5; t += 3) box(g, w - 0.3, 0.26, 0.2, wood, (r.x0 + r.x1) / 2, WH - 0.13, t);
      }
    });
    // Τοίχοι. Κάθε ευθεία (x = σταθερό ή z = σταθερό) κόβεται στα σημεία όπου αλλάζει κάτι, ώστε δύο
    // γειτονικά δωμάτια να μοιράζονται ΕΝΑΝ τοίχο (δύο τοίχοι στο ίδιο σημείο θα τρεμόπαιζαν).
    const lines = {};
    const edge = (v, c, a, b, out) => (lines[(v ? "v" : "h") + c] = lines[(v ? "v" : "h") + c] || { v, c, segs: [] }).segs.push([a, b, out]);
    d.rooms.forEach((r) => {
      edge(true, r.x0, r.z0, r.z1, !!r.outside);
      edge(true, r.x1, r.z0, r.z1, !!r.outside);
      edge(false, r.z0, r.x0, r.x1, !!r.outside);
      edge(false, r.z1, r.x0, r.x1, !!r.outside);
    });
    L.doorM = [];
    Object.values(lines).forEach((ln) => {
      const gaps = d.doors.filter((o) => o.v === ln.v && Math.abs((ln.v ? o.x : o.z) - ln.c) < 0.01).map((o) => [(ln.v ? o.z : o.x) - (o.w || 1.4) / 2, (ln.v ? o.z : o.x) + (o.w || 1.4) / 2, o]);
      const cuts = new Set();
      ln.segs.forEach((s) => (cuts.add(s[0]), cuts.add(s[1])));
      gaps.forEach((q) => (cuts.add(q[0]), cuts.add(q[1])));
      const P = [...cuts].sort((a, b) => a - b);
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i],
          b = P[i + 1],
          m = (a + b) / 2,
          cov = ln.segs.filter((s) => m > s[0] && m < s[1]);
        if (!cov.length || b - a < 0.01) continue;
        const tall = cov.some((s) => !s[2]),
          gap = gaps.find((q) => m > q[0] && m < q[1]),
          len = b - a,
          put = (h, y, mat, th) => (ln.v ? box(g, th, h, len, mat, ln.c, y, m) : box(g, len, h, th, mat, m, y, ln.c));
        if (gap) {
          if (tall) {
            put(WH - 2.4, 2.4 + (WH - 2.4) / 2, wall, 0.24); // υπέρθυρο πάνω από το άνοιγμα
            // ξύλινη κάσα: δύο ορθοστάτες και πρέκι
            [a + 0.06, b - 0.06].forEach((e) => (ln.v ? box(g, 0.32, 2.4, 0.12, wood, ln.c, 1.2, e) : box(g, 0.12, 2.4, 0.32, wood, e, 1.2, ln.c)));
            ln.v ? box(g, 0.32, 0.12, len, wood, ln.c, 2.42, m) : box(g, len, 0.12, 0.32, wood, m, 2.42, ln.c);
          }
          if (gap[2].locked) {
            // κλειδωμένη πόρτα: βαριά κόκκινη, με λουκέτο· ανοίγει όταν ο παίκτης έχει το κλειδί
            const leaf = put(2.4, 1.2, red, 0.14),
              lock = icon("🔒", 0.7);
            lock.position.set(ln.v ? ln.c : m, 1.5, ln.v ? m : ln.c);
            g.add(lock);
            L.doorM.push({ o: gap[2], leaf, lock, a: 0 });
          }
        } else if (tall) put(WH, WH / 2, wall, 0.24);
        else {
          // ο εξωτερικός χώρος κλείνει με σκοτεινό φράχτη και δέντρα πίσω του
          put(1.5, 0.75, fence, 0.16);
          for (let t = a + 1.2; t < b; t += 3.4) {
            const out = ln.c + (ln.c > (ln.v ? 0 : 10) ? 1.6 : -1.6),
              tx = ln.v ? out : t,
              tz = ln.v ? t : out,
              hh = 5 + ((t * 7.3) % 3);
            const tr = new THREE.Mesh(new THREE.ConeGeometry(1.5, hh, 14), dark);
            tr.position.set(tx, hh / 2 + 0.6, tz);
            g.add(tr);
          }
        }
      }
    });
    // εμπόδια: το «kind» δίνει τη μορφή (πάγκος, ράφια, λέβητας, ξύλα, γραφείο, έλκηθρο, σωλήνας, ...)
    const toy = [0x8a1c1c, 0x1c5a8a, 0xc9a227, 0x2f7a3a, 0xd8d2c4].map((c) => M(c, 0.6)),
      ice = new THREE.MeshStandardMaterial({ color: lin(0x9fd0ea), roughness: 0.15, transparent: true, opacity: 0.8 }),
      glow = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
    (d.solids || []).forEach((s, si) => {
      const w = s.x1 - s.x0,
        dp = s.z1 - s.z0,
        cx = (s.x0 + s.x1) / 2,
        cz = (s.z0 + s.z1) / 2,
        h = s.h || 1,
        long = w >= dp,
        k = s.kind || "box";
      if (k === "sled") {
        // το έλκηθρο: δύο σιδερένια πέδιλα που γυρίζουν μπροστά, κάθισμα, πλάτη και λουριά
        [-1, 1].forEach((q) => {
          box(g, w, 0.1, 0.12, iron, cx, 0.07, cz + q * (dp / 2 - 0.3));
          box(g, 0.12, 0.7, 0.12, iron, cx - w / 2 + 0.06, 0.4, cz + q * (dp / 2 - 0.3));
          for (let t = -1; t <= 1; t++) box(g, 0.1, 0.42, 0.1, iron, cx + t * w * 0.3, 0.3, cz + q * (dp / 2 - 0.3));
        });
        box(g, w * 0.82, 0.16, dp - 0.4, red, cx, 0.58, cz);
        box(g, 0.16, 1.0, dp - 0.4, red, cx + w * 0.4, 1.05, cz);
        box(g, w * 0.5, 0.3, dp - 0.9, toy[2], cx + 0.2, 0.82, cz);
      } else if (k === "bench") {
        // πάγκος εργασίας: τάβλα, τέσσερα πόδια, μισοτελειωμένα παιχνίδια από πάνω
        box(g, w, 0.1, dp, wood, cx, h - 0.05, cz).castShadow = true;
        [-1, 1].forEach((a) => [-1, 1].forEach((b) => box(g, 0.14, h - 0.1, 0.14, wood, cx + a * (w / 2 - 0.15), (h - 0.1) / 2, cz + b * (dp / 2 - 0.15))));
        box(g, w - 0.4, 0.08, dp - 0.4, wood, cx, 0.25, cz);
        for (let t = 0; t < 5; t++) {
          const tx = cx - w / 2 + 0.5 + ((t * 1.27 + si) % (w - 1)),
            tz = cz + (((t * 0.61 + si * 0.3) % 1) - 0.5) * (dp - 0.6),
            m = toy[(t + si) % 5];
          if (t % 2) box(g, 0.28, 0.2, 0.2, m, tx, h + 0.1, tz);
          else {
            const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 8), m);
            c.position.set(tx, h + 0.17, tz);
            g.add(c);
          }
        }
      } else if (k === "shelf") {
        // ράφια με κουτιά
        const n = Math.max(2, Math.round(h / 0.6));
        for (let t = 0; t <= n; t++) box(g, w, 0.06, dp, wood, cx, 0.1 + (t * (h - 0.15)) / n, cz);
        [-1, 1].forEach((a) => (long ? box(g, 0.08, h, dp, wood, cx + a * (w / 2 - 0.04), h / 2, cz) : box(g, w, h, 0.08, wood, cx, h / 2, cz + a * (dp / 2 - 0.04))));
        for (let t = 0; t < n; t++)
          for (let u = 0; u < 3; u++) {
            const along = ((u + 0.5) / 3 - 0.5) * ((long ? w : dp) - 0.4);
            box(g, long ? 0.5 : w * 0.7, 0.32, long ? dp * 0.7 : 0.5, toy[(t + u + si) % 5], cx + (long ? along : 0), 0.3 + (t * (h - 0.15)) / n, cz + (long ? 0 : along));
          }
      } else if (k === "boiler" || k === "metal") {
        // λέβητας: όρθιος κύλινδρος με πορτάκι που φέγγει και καπνοδόχο ως το ταβάνι
        const r = Math.min(w, dp) / 2,
          c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), iron);
        c.position.set(cx, h / 2, cz);
        g.add(c);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, WH - h, 10), iron);
        pipe.position.set(cx, h + (WH - h) / 2, cz);
        g.add(pipe);
        box(g, 0.5, 0.4, 0.06, glow, cx + r * 0.72, 0.7, cz + r * 0.72).rotation.y = -Math.PI / 4;
      } else if (k === "logs") {
        // στοίβα κορμών
        const rows = Math.max(2, Math.round(h / 0.32));
        for (let t = 0; t < rows; t++)
          for (let u = 0; u < Math.round((long ? dp : w) / 0.34); u++) {
            const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, (long ? w : dp) - 0.1, 8), wood);
            l.rotation[long ? "z" : "x"] = Math.PI / 2;
            l.position.set(cx + (long ? 0 : s.x0 - cx + 0.18 + u * 0.34), 0.16 + t * 0.31, cz + (long ? s.z0 - cz + 0.18 + u * 0.34 : 0));
            g.add(l);
          }
      } else if (k === "desk") {
        box(g, w, 0.08, dp, wood, cx, h - 0.04, cz);
        [-1, 1].forEach((a) => box(g, long ? 0.1 : w, h - 0.08, long ? dp : 0.1, wood, cx + (long ? a * (w / 2 - 0.05) : 0), (h - 0.08) / 2, cz + (long ? 0 : a * (dp / 2 - 0.05))));
        box(g, 0.5, 0.04, 0.36, toy[4], cx - 0.5, h + 0.02, cz);
        const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 10), toy[3]);
        lamp.position.set(cx + w / 2 - 0.4, h + 0.4, cz);
        g.add(lamp);
        box(g, 0.04, 0.4, 0.04, iron, cx + w / 2 - 0.4, h + 0.2, cz);
      } else if (k === "pipe") {
        // χοντρός σωλήνας πάνω σε βάσεις, με φλάντζες
        const len = long ? w : dp,
          r = Math.min(Math.min(w, dp) / 2, h / 2),
          c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), iron);
        c.rotation[long ? "z" : "x"] = Math.PI / 2;
        c.position.set(cx, h - r, cz);
        g.add(c);
        for (let t = -1; t <= 1; t++) {
          const f = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.12, 14), iron);
          f.rotation[long ? "z" : "x"] = Math.PI / 2;
          f.position.set(cx + (long ? (t * len) / 3 : 0), h - r, cz + (long ? 0 : (t * len) / 3));
          g.add(f);
          box(g, long ? 0.2 : w * 0.6, h - r, long ? dp * 0.6 : 0.2, wood, cx + (long ? (t * len) / 3 : 0), (h - r) / 2, cz + (long ? 0 : (t * len) / 3));
        }
      } else if (k === "ice") {
        // όγκος πάγου με αιχμές
        box(g, w, h * 0.6, dp, ice, cx, h * 0.3, cz);
        for (let t = 0; t < 4; t++) {
          const c = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, dp) * 0.28, h * (0.7 + (t % 2) * 0.5), 5), ice);
          c.position.set(cx + (((t * 0.37 + si * 0.2) % 1) - 0.5) * w * 0.6, h * 0.75, cz + (((t * 0.71) % 1) - 0.5) * dp * 0.6);
          g.add(c);
        }
      } else if (k === "turbine") {
        // στρόβιλος: ξαπλωτός κύλινδρος με περίβλημα και πίνακα
        const r = Math.min(dp, h) / 2,
          c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w * 0.9, 20), iron);
        c.rotation.z = Math.PI / 2;
        c.position.set(cx, r + 0.2, cz);
        g.add(c);
        box(g, w, 0.2, dp, iron, cx, 0.1, cz);
        [-1, 0, 1].forEach((t) => {
          const f = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, 0.07, 8, 24), toy[2]);
          f.rotation.y = Math.PI / 2;
          f.position.set(cx + t * w * 0.3, r + 0.2, cz);
          g.add(f);
        });
      } else if (k === "console") {
        box(g, w, h * 0.6, dp, iron, cx, h * 0.3, cz);
        const top = box(g, w, 0.1, dp, iron, cx, h * 0.68, cz);
        top.rotation[long ? "x" : "z"] = long ? -0.5 : 0.5;
        for (let t = 0; t < 6; t++) box(g, 0.12, 0.05, 0.12, t % 3 ? glow : toy[t % 5], cx + (long ? ((t + 0.5) / 6 - 0.5) * (w - 0.3) : 0), h * 0.76, cz + (long ? 0 : ((t + 0.5) / 6 - 0.5) * (dp - 0.3)));
      } else box(g, w, h, dp, wood, cx, h / 2, cz).castShadow = true;
    });
    // άνθρωποι που περιμένουν να ελευθερωθούν (π.χ. οι μάστορες στο κελί): στέκονται ακίνητοι
    L.folk = (d.people || []).map((q, qi) => {
      const fg = new THREE.Group();
      fg.userData.body = new THREE.Group();
      fg.position.set(q.x, 0, q.z + OZ);
      fg.rotation.y = q.ry || 0;
      fg.visible = false;
      scene.add(fg);
      if (typeof NPCQ !== "undefined")
        NPCQ.push({ g: fg, o: { coat: [0x4a6a3a, 0x6a4a2a, 0x3a4a6a][qi % 3], pants: 0x3a3a3a, boots: 0x1a1a1a, skin: 0xd0a888, hair: [0x2a1c12, 0x9a9a9a, 0x5a3a1a][qi % 3], s: 1 } });
      return fg;
    });
    // ζεστές ζώνες: φωτιά που αναπνέει και πορτοκαλί φως
    L.warm = (d.warm || []).map((w) => {
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 7), new THREE.MeshBasicMaterial({ color: 0xff7a1a })),
        li = new THREE.PointLight(0xff8a3a, 0, w.r * 2.6, 1.6);
      fl.position.set(w.x, 0.6, w.z);
      li.position.set(w.x, 1.4, w.z);
      box(g, 0.9, 0.25, 0.9, iron, w.x, 0.12, w.z);
      g.add(fl, li);
      return { w, fl, li, on: !w.after };
    });
    // ατμός που σκεπάζει τον θόρυβο: άσπρη στήλη που ανεβοκατεβαίνει
    L.cover = (d.cover || []).map((c) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(c.r * 0.5, c.r, 3, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xdfe8f0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
      m.position.set(c.x, 1.5, c.z);
      g.add(m);
      box(g, 0.5, 0.12, 0.5, iron, c.x, 0.06, c.z);
      return { c, m };
    });
    // στόχοι: φωτεινή στήλη και εικονίδιο· φαίνεται μόνο ο τρέχων
    // Ένας στόχος μπορεί να έχει πολλά κομμάτια (parts) που μαζεύονται με όποια σειρά θέλει ο παίκτης.
    L.objs = [];
    d.chapters.forEach((ch, ci) =>
      ch.objectives.forEach((o) => {
        const pts = o.parts ? o.parts.map((q) => ({ x: q[0], z: q[1] })) : [{ x: o.x, z: o.z }];
        pts.forEach((q) => {
          const mk = new THREE.Group(),
            beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7, 8), new THREE.MeshBasicMaterial({ color: 0xe0b860, transparent: true, opacity: 0.55, depthTest: false })),
            ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: 0xe0b860 })),
            ic = icon(o.icon, pts.length > 1 ? 0.9 : 1.1);
          beam.position.y = 3.5;
          beam.renderOrder = 998;
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.06;
          ic.position.y = 2.3;
          mk.add(beam, ring, ic);
          mk.position.set(q.x, 0, q.z);
          mk.visible = false;
          g.add(mk);
          q.mk = mk;
          q.ring = ring;
          q.got = false;
        });
        L.objs.push({ o, ch: ci, pts });
      }),
    );
    // προαιρετικά αστέρια, ζεστά ροφήματα που δίνουν ζωή, και κίνδυνοι (παγίδες, καυτός ατμός)
    const pick = (list, ch, size) =>
      (list || []).map((q) => {
        const m = new THREE.Group(),
          ic = icon(ch, size);
        ic.position.y = 1.2;
        m.add(ic);
        m.position.set(q.x, 0, q.z);
        g.add(m);
        return { q, m, got: false };
      });
    L.stars = pick(d.stars, "⭐", 0.8);
    L.heals = pick(d.heals, "☕", 0.7);
    const spike = M(0x7a7f88, 0.4),
      hot = new THREE.MeshBasicMaterial({ color: 0xff5a3a, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
    L.haz = (d.hazards || []).map((h) => {
      const m = new THREE.Group();
      m.position.set(h.x, 0, h.z);
      let col = null;
      if (h.kind === "vent") {
        // σχάρα στο πάτωμα· όταν «φυσάει», κόκκινη στήλη καυτού ατμού
        box(m, h.r * 1.5, 0.08, h.r * 1.5, iron, 0, 0.04, 0);
        col = new THREE.Mesh(new THREE.CylinderGeometry(h.r * 0.7, h.r, 3.2, 12, 1, true), hot);
        col.position.y = 1.6;
        m.add(col);
      } else {
        // παγίδα: δόντια από σίδερο σε κύκλο· φαίνεται, αρκεί να κοιτάς πού πατάς
        const base = new THREE.Mesh(new THREE.CylinderGeometry(h.r, h.r, 0.05, 14), iron);
        base.position.y = 0.03;
        m.add(base);
        for (let t = 0; t < 10; t++) {
          const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 4), spike),
            a = (t / 10) * 6.283;
          c.position.set(Math.cos(a) * h.r * 0.8, 0.2, Math.sin(a) * h.r * 0.8);
          m.add(c);
        }
      }
      g.add(m);
      return { h, m, col, cool: 0 };
    });
    // η έξοδος: ανοίγει μόνο όταν κατακτηθεί ο στόχος της πίστας
    L.exitM = new THREE.Group();
    const ei = icon(d.goal.icon, 1.4),
      er = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 30), new THREE.MeshBasicMaterial({ color: 0x7be08a }));
    ei.position.y = 2.4;
    er.rotation.x = Math.PI / 2;
    er.position.y = 0.06;
    L.exitM.add(ei, er);
    L.exitM.position.set(d.exit.x, 0, d.exit.z);
    L.exitM.visible = false;
    g.add(L.exitM);
    // λίγα σταθερά φώτα μέσα, για να μη στηρίζεται όλη η πίστα στον φακό
    d.rooms
      .filter((r) => !r.outside && (r.x1 - r.x0) * (r.z1 - r.z0) > 90)
      .forEach((r) => {
        const li = new THREE.PointLight(0xffc890, 0.55, 16, 1.8);
        li.position.set((r.x0 + r.x1) / 2, WH - 0.5, (r.z0 + r.z1) / 2);
        g.add(li);
      });
    // ο εχθρός της πίστας: η Σκιά (ίδια εμφάνιση με του Πόλου, δικό της αντίγραφο)
    L.foes = (d.enemies || []).map((e) => {
      const fg = new THREE.Group();
      fg.position.set(e.x, 0, e.z + OZ);
      fg.visible = false;
      scene.add(fg);
      if (typeof NPCQ !== "undefined") NPCQ.push({ g: fg, nc: {}, k: 0, shade: true });
      return { e, g: fg, pi: 0, chase: 0, cool: 0 };
    });
    g.visible = false;
    scene.add(g);
    return g;
  }

  // ---- Ενδείξεις στην οθόνη: τρέχων στόχος → στόχος της πίστας ----
  const chip = document.createElement("div");
  chip.id = "lvChip";
  document.body.appendChild(chip);
  const frost = document.createElement("div");
  frost.id = "lvFrost";
  document.body.appendChild(frost);
  const paintChip = () => {
    const d = L.d,
      cur = L.objs[L.i];
    let dots = "";
    d.chapters.forEach((ch, ci) => (dots += "<b class=\"" + (cur ? (ci < cur.ch ? "ok" : ci === cur.ch ? "now" : "") : "ok") + "\"></b>"));
    const n = cur ? cur.pts.filter((q) => q.got).length : 0,
      cnt = cur && cur.pts.length > 1 ? "<span class=\"n\">" + n + "/" + cur.pts.length + "</span>" : "",
      st = (L.stars || []).length ? "<span class=\"s\">⭐" + L.stars.filter((q) => q.got).length + "</span>" : "";
    chip.innerHTML = "<span class=\"c\">" + (cur ? cur.o.icon : "⚑") + "</span>" + cnt + "<span class=\"a\">➜</span><span class=\"g\">" + d.goal.icon + "</span><span class=\"d\">" + dots + "</span>" + st;
  };

  // ---- Ποιότητα εικόνας στις πίστες ----
  // Ξεκινάμε από το μέγιστο που δίνει η οθόνη (ως 3 εικονοστοιχεία ανά σημείο, π.χ. όλη η ανάλυση
  // ενός iPhone) και με σκιές από τον φακό. Αν η εικόνα «σέρνεται» για πάνω από 2,5 δευτερόλεπτα,
  // κατεβαίνουμε ένα σκαλί τη φορά: πρώτα φεύγουν οι σκιές, μετά πέφτει η ανάλυση — ποτέ κάτω από
  // την ποιότητα που έχει το υπόλοιπο παιχνίδι.
  const Q = { base: 0, pr: 0, sh: false, t: 0, ms: 16, last: 0, stage: 0 };
  const setPR = (pr) => {
    Q.pr = pr;
    rend.setPixelRatio(pr);
    if (typeof comp !== "undefined" && comp) comp.setPixelRatio(pr);
    if (typeof fitView === "function") fitView(true);
  };
  const setShadow = (on) => {
    Q.sh = on;
    if (typeof torch === "undefined") return;
    torch.castShadow = on;
    if (on) {
      torch.shadow.mapSize.set(1024, 1024);
      torch.shadow.bias = -0.0015;
      torch.shadow.camera.near = 0.3;
      torch.shadow.camera.far = 30;
      if (torch.shadow.map) {
        torch.shadow.map.dispose();
        torch.shadow.map = null;
      }
    }
  };
  Q.start = () => {
    Q.base = rend.getPixelRatio();
    Q.stage = 0;
    Q.t = 0;
    Q.ms = 16;
    Q.last = 0;
    Q.wasSh = typeof torch !== "undefined" && torch.castShadow;
    setPR(Math.max(Q.base, Math.min(window.devicePixelRatio || 1, 3)));
    setShadow(true);
    Q.show();
  };
  Q.stop = () => {
    if (!Q.base) return;
    setPR(Q.base);
    setShadow(!!Q.wasSh);
    Q.base = 0;
    Q.show();
  };
  // Με το κλειδί δοκιμών ανοιχτό, μια ένδειξη πάνω δεξιά, κάτω από την μπαταρία, δείχνει την τρέχουσα ποιότητα (π.χ. «🧪 3× ☀» = πλήρης
  // ανάλυση με σκιές, «🧪 2×» = έπεσε), για να φαίνεται στο κινητό αν η δικλείδα έκοψε κάτι.
  Q.show = () => {
    let el = document.getElementById("lvQ");
    if (!el) {
      el = document.createElement("div");
      el.id = "lvQ";
      document.body.appendChild(el);
    }
    const on = Q.base && typeof LV !== "undefined" && LV.test;
    el.style.display = on ? "block" : "none";
    if (on) el.textContent = "🧪 " + Q.pr + "×" + (Q.sh ? " ☀" : "");
  };
  Q.tick = () => {
    const now = performance.now();
    if (Q.last) Q.ms += (Math.min(200, now - Q.last) - Q.ms) * 0.05;
    if (!Q.last) Q.t = now;
    Q.last = now;
    if (now - Q.t < 2500) return;
    Q.t = now;
    if (Q.ms < 27) return; // πάνω από 37 καρέ το δευτερόλεπτο: μένουμε εδώ
    if (Q.sh) setShadow(false);
    else if (Q.pr > Q.base + 0.01) setPR(Math.max(Q.base, Q.pr - 0.5));
    else return;
    Q.stage++;
    Q.ms = 16;
    Q.show();
  };
  L.quality = Q;

  // ---- Ξεκίνημα και σταμάτημα ----
  let saved = null;
  L.start = async function (id) {
    let d = L.cache[id];
    if (!d) {
      d = await (await fetch("levels/" + id + ".json")).json();
      L.cache[id] = d;
      L.d = d;
      const grp = build(d);
      d.rt = { grp, objs: L.objs, doorM: L.doorM, warm: L.warm, foes: L.foes, exitM: L.exitM, folk: L.folk, cover: L.cover, stars: L.stars, heals: L.heals, haz: L.haz };
    }
    L.d = d;
    Object.assign(L, d.rt);
    L.id = id;
    L.i = 0;
    L.open = new Set();
    L.won = false;
    L.grp.visible = true;
    L.doorM.forEach((m) => ((m.a = 0), (m.leaf.visible = true), (m.leaf.position.y = 1.2), (m.lock.visible = true)));
    L.warm.forEach((w) => (w.on = !w.w.after));
    L.foes.forEach((f) => (f.g.position.set(f.e.x, 0, f.e.z + OZ), (f.g.visible = false), (f.chase = 0), (f.cool = 0), (f.heard = null)));
    L.folk.forEach((f) => (f.visible = true));
    L.objs.forEach((q) => q.pts.forEach((p) => (p.got = false)));
    L.stars.concat(L.heals).forEach((q) => ((q.got = false), (q.m.visible = true)));
    L.haz.forEach((q) => (q.cool = 0));
    tStart = performance.now();
    L.exitM.visible = false;
    L.noise = 0;
    saved = saved || { fog: scene.fog.density, amb: amb.color.getHex(), ai: amb.intensity };
    scene.fog.density = 0.045;
    amb.color.setHex(0x5a6a88);
    amb.intensity = 0.5;
    // «δανειζόμαστε» τη λειτουργία του εξωτερικού χώρου: έτσι δεν τρέχει τίποτα από τον Πόλο
    INT.on = true;
    INT.p = 99;
    INT.dlgOn = false;
    INT.enter = false;
    INT.mv = false;
    L.on = true;
    if (typeof LV !== "undefined") LV.cur = id;
    hurt = 0;
    score = 0;
    climb = false;
    cPipe = false;
    cWall = false;
    lvl = "down";
    jy = vy = 0;
    PL.set(d.spawn.x, 0, d.spawn.z + OZ);
    player.rotation.y = Math.PI;
    camYaw = Math.PI;
    document.documentElement.classList.add("inLevel");
    Q.start();
    $("fade").style.opacity = 0;
    paintChip();
    if (typeof hud === "function") hud();
  };
  L.stop = function () {
    if (!L.on) return;
    L.on = false;
    if (L.grp) L.grp.visible = false;
    (L.foes || []).forEach((f) => (f.g.visible = false));
    (L.folk || []).forEach((f) => (f.visible = false));
    if (saved) {
      scene.fog.density = saved.fog;
      amb.color.setHex(saved.amb);
      amb.intensity = saved.ai;
      saved = null;
    }
    frost.style.opacity = 0;
    Q.stop();
    document.documentElement.classList.remove("inLevel");
    if (typeof LV !== "undefined") LV.cur = "pole";
  };

  // ---- Κάθε καρέ ----
  let tt = 0;
  L.step = function (dt) {
    const d = L.d;
    tt += dt;
    Q.tick();
    // κίνηση: ίδια ταχύτητα, σκύψιμο και άλμα με το υπόλοιπο παιχνίδι
    crouchAmt += (((keys.KeyC || keys.ShiftLeft) ? 1 : 0) - crouchAmt) * Math.min(1, dt * 10);
    if (keys.ArrowUp) pitch = Math.min(1, pitch + 1.4 * dt);
    if (keys.ArrowDown) pitch = Math.max(-1.1, pitch - 1.4 * dt);
    const fw = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0),
      sd = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    let px = PL.x,
      pz = PL.z - OZ,
      mv = false;
    if (fw || sd) {
      const dx0 = Math.sin(camYaw) * fw - Math.cos(camYaw) * sd,
        dz0 = Math.cos(camYaw) * fw + Math.sin(camYaw) * sd,
        dd = Math.hypot(dx0, dz0) || 1,
        sp = (fw < 0 && !sd ? 3.2 : 4.2) * (1 - crouchAmt * 0.5) * (1 - hurt * 0.3),
        nx = px + (dx0 / dd) * sp * dt,
        nz = pz + (dz0 / dd) * sp * dt;
      if (walk(nx, nz, BODY)) (px = nx), (pz = nz);
      else if (walk(nx, pz, BODY)) px = nx;
      else if (walk(px, nz, BODY)) pz = nz;
      player.rotation.y += ad(player.rotation.y, Math.atan2(dx0, dz0)) * Math.min(1, dt * 10);
      mv = true;
    }
    if (vy !== 0 || jy > 0) {
      jy += vy * dt;
      vy -= 22 * dt;
      if (jy <= 0) jy = vy = 0;
    }
    const landed = L.wasAir && jy === 0;
    L.wasAir = jy > 0;
    PL.set(px, jy, pz + OZ);
    INT.mv = mv;
    if (d.mechanic.type === "noise") {
      const hear = d.mechanic.hear,
        inCover = L.cover.some((c) => Math.hypot(px - c.c.x, pz - c.c.z) < c.c.r),
        want = inCover ? 0 : landed ? hear * 1.4 : mv ? (crouchAmt > 0.5 ? hear * 0.2 : hear) : 0;
      L.noise = Math.max(want, L.noise - hear * 1.5 * dt); // ο θόρυβος σβήνει σε λιγότερο από δευτερόλεπτο
      L.cover.forEach((c, k) => ((c.m.scale.y = 1 + Math.sin(tt * 3 + k) * 0.25), (c.m.material.opacity = 0.16 + Math.sin(tt * 5 + k) * 0.06)));
      chip.classList.toggle("loud", L.noise > hear * 0.5);
      chip.classList.toggle("warm", inCover);
    }

    // πόρτες: ανοίγουν μόνες τους όταν ο παίκτης έχει το κλειδί τους και πλησιάσει
    L.doorM.forEach((m) => {
      const near = Math.hypot(px - m.o.x, pz - m.o.z) < 2.6;
      if (!L.open.has(m.o.locked) && L.keys.has(m.o.locked) && near) {
        L.open.add(m.o.locked);
        if (typeof snd === "function") snd(70, 0.9, "sawtooth", 0.25, -20);
      }
      if (L.open.has(m.o.locked) && m.a < 1) {
        m.a = Math.min(1, m.a + dt * 1.2);
        m.leaf.position.y = 1.2 + m.a * 2.6; // η πόρτα σηκώνεται σαν ρολό
        if (m.a >= 1) m.leaf.visible = false;
        m.lock.visible = false;
      }
    });

    // στόχοι: μαζεύονται περπατώντας πάνω τους, με τη σειρά
    const cur = L.objs[L.i];
    L.objs.forEach((q, k) => q.pts.forEach((p) => (p.mk.visible = k === L.i && !p.got)));
    if (cur) {
      cur.pts.forEach((p) => {
        if (p.got) return;
        p.ring.scale.setScalar(1 + Math.sin(tt * 4) * 0.15);
        if (Math.hypot(px - p.x, pz - p.z) < 1.3) {
          p.got = true;
          score += 25;
          if (typeof snd === "function") snd(540, 0.15, "sine", 0.25, 10);
          paintChip();
        }
      });
      if (cur.pts.every((p) => p.got)) {
        if (cur.o.gives) L.keys.add(cur.o.gives);
        L.warm.forEach((w) => w.w.after === cur.o.id && (w.on = true));
        (d.people || []).forEach((q, k) => q.free === cur.o.id && (L.folk[k].visible = false));
        score += 50;
        L.i++;
        if (typeof snd === "function") snd(660, 0.25, "sine", 0.3, 12);
        paintChip();
        if (typeof hud === "function") hud();
      }
    } else {
      // ο στόχος της πίστας κατακτήθηκε: μένει μόνο η έξοδος
      L.exitM.visible = true;
      if (!L.won && Math.hypot(px - d.exit.x, pz - d.exit.z) < 1.6) {
        L.won = true;
        score += 200;
        finish(true);
        return;
      }
    }

    // αστέρια (προαιρετικά, για πόντους) και ζεστά ροφήματα (δίνουν πίσω ζωή)
    L.stars.forEach((q) => {
      if (q.got) return;
      q.m.rotation.y += dt * 2;
      q.m.position.y = 0.15 * Math.sin(tt * 3 + q.q.x);
      if (Math.hypot(px - q.q.x, pz - q.q.z) < 1.2) {
        q.got = true;
        q.m.visible = false;
        score += 150;
        if (typeof snd === "function") snd(880, 0.3, "triangle", 0.3, 20);
        paintChip();
        if (typeof hud === "function") hud();
      }
    });
    L.heals.forEach((q) => {
      if (q.got || hurt < 0.05) return;
      if (Math.hypot(px - q.q.x, pz - q.q.z) < 1.2) {
        q.got = true;
        q.m.visible = false;
        hurt = Math.max(0, hurt - 0.3);
        if (typeof snd === "function") snd(500, 0.3, "sine", 0.3, 8);
      }
    });
    // κίνδυνοι: η παγίδα δαγκώνει όποιον την πατήσει (το άλμα την περνά)· ο ατμός καίει όσο φυσάει
    L.haz.forEach((q) => {
      const h = q.h,
        near = Math.hypot(px - h.x, pz - h.z) < h.r;
      q.cool = Math.max(0, q.cool - dt);
      if (h.kind === "vent") {
        const ph = (tt + (h.shift || 0)) % h.period,
          on = ph < h.on,
          soon = ph > h.period - 0.8; // προειδοποίηση: η στήλη αχνοφαίνεται λίγο πριν φυσήξει
        q.col.visible = on || soon;
        q.col.material.opacity = on ? 0.42 + Math.sin(tt * 20) * 0.08 : 0.1;
        q.col.scale.y = on ? 1 : 0.35;
        if (on && near && jy < 2) hurt = Math.min(1, hurt + 0.35 * dt);
      } else if (near && jy < 0.35 && !q.cool) {
        hurt = Math.min(1, hurt + 0.2);
        q.cool = 2;
        if (typeof snd === "function") snd(140, 0.25, "square", 0.4, -40);
      }
    });

    // ζεστασιά και κρύο
    let warm = false;
    L.warm.forEach((w) => {
      w.fl.visible = w.on;
      w.li.intensity = w.on ? 1.5 + Math.sin(tt * 9 + w.w.x) * 0.3 : 0;
      w.fl.scale.y = 1 + Math.sin(tt * 11 + w.w.z) * 0.18;
      if (w.on && Math.hypot(px - w.w.x, pz - w.w.z) < w.w.r) warm = true;
    });
    if (d.mechanic.type === "cold") {
      hurt = warm ? Math.max(0, hurt - (d.mechanic.regen || 0.05) * dt) : hurt + d.mechanic.drain * dt;
      L.cold += ((warm ? 0 : 1) - L.cold) * Math.min(1, dt * 1.5);
      frost.style.opacity = Math.min(0.85, L.cold * (0.25 + hurt * 0.75));
      chip.classList.toggle("warm", warm);
    }

    // ο εχθρός: κάνει περιπολία, κυνηγά όποιον δει κοντά του, παίρνει ζωή αν τον φτάσει
    const chNow = cur ? cur.ch : 99;
    L.foes.forEach((f) => {
      const from = f.e.from ? d.chapters.findIndex((c) => c.id === f.e.from) : 0;
      f.g.visible = chNow >= from;
      if (!f.g.visible) return;
      f.cool = Math.max(0, f.cool - dt);
      const ex = f.g.position.x,
        ez = f.g.position.z - OZ,
        dp = Math.hypot(px - ex, pz - ez);
      if (f.e.kind === "listener") {
        // τυφλός: πηγαίνει εκεί όπου άκουσε τελευταία φορά θόρυβο, όχι εκεί όπου είναι ο παίκτης
        if (L.noise >= dp && !f.cool) (f.heard = [px, pz]), (f.chase = 8);
      } else if (dp < (crouchAmt > 0.5 ? 5 : 9) && !f.cool) f.chase = 6;
      f.chase = Math.max(0, f.chase - dt);
      let tx, tz, sp;
      const chId = cur ? d.chapters[cur.ch].id : "",
        fast = (f.e.boost && f.e.boost[chId]) || f.e.speed; // σε κάποια κεφάλαια ο εχθρός γίνεται πιο γρήγορος
      if (f.chase > 0 && f.heard) {
        (tx = f.heard[0]), (tz = f.heard[1]), (sp = fast || 3.4);
        if (Math.hypot(tx - ex, tz - ez) < 0.7) (f.heard = null), (f.chase = Math.min(f.chase, 1.5));
      } else if (f.chase > 0 && f.e.kind !== "listener") (tx = px), (tz = pz), (sp = fast || 2.7);
      else {
        const p = f.e.patrol[f.pi % f.e.patrol.length];
        (tx = p[0]), (tz = p[1]), (sp = 1.3);
        if (Math.hypot(tx - ex, tz - ez) < 0.6) f.pi++;
      }
      const vx = tx - ex,
        vz = tz - ez,
        vl = Math.hypot(vx, vz) || 1,
        nx = ex + (vx / vl) * sp * dt,
        nz = ez + (vz / vl) * sp * dt;
      // περνά μέσα από έπιπλα σαν φάντασμα, αλλά όχι μέσα από τοίχους
      if (d.rooms.some((r) => inR(r, nx, nz, 0.2)) || doorAt(nx, nz, 0.6)) f.g.position.set(nx, 0, nz + OZ);
      else if (d.rooms.some((r) => inR(r, nx, ez, 0.2))) f.g.position.x = nx;
      else if (d.rooms.some((r) => inR(r, ex, nz, 0.2))) f.g.position.z = nz + OZ;
      f.g.rotation.y += ad(f.g.rotation.y, Math.atan2(vx, vz)) * Math.min(1, dt * 4);
      if (dp < 1.1 && jy < 1 && !f.cool) {
        hurt = Math.min(1, hurt + 0.25);
        f.cool = 5;
        f.chase = 0;
        if (typeof snd === "function") snd(55, 0.7, "sawtooth", 0.5, -30);
      }
    });
    if (hurt >= 0.999) {
      hurt = 1;
      if (typeof hud === "function") hud();
      finish(false);
    }
  };
  L.keys = new Set();
  L.cold = 0;
  const st0 = L.start;
  L.start = function (id) {
    L.keys = new Set();
    L.cold = 0;
    return st0(id);
  };
  // Η κάμερα δεν βγαίνει έξω από τους τοίχους: πλησιάζει τον παίκτη μέχρι να χωρέσει.
  L.cam = function (want) {
    for (let q = 0; q < 12 && !(L.d.rooms.some((r) => inR(r, want.x, want.z - OZ, 0.25)) || doorAt(want.x, want.z - OZ, 0.8)); q++) {
      want.x = PL.x + (want.x - PL.x) * 0.78;
      want.z = PL.z + (want.z - PL.z) * 0.78;
    }
    want.y = Math.min(want.y, WH - 0.3);
  };

  // ---- Οθόνη τέλους: εικόνες αντί για την ιστορία του Πόλου ----
  const f0 = finish;
  finish = function (win) {
    const lv = L.on && typeof LV !== "undefined" ? LV.get(L.id) : null,
      r = f0.apply(this, arguments);
    if (!lv) return r;
    const nx = LV.list[lv.order + 1],
      got = L.stars.filter((q) => q.got).length;
    if (win && typeof PLAYERS !== "undefined" && PLAYERS.stars) PLAYERS.stars(lv.id, got);
    $("ot").textContent = win ? lv.goal[0] + " ✓" : hurt >= 0.999 && L.d.mechanic.type === "cold" ? "❄️" : "💀";
    $("op").innerHTML =
      "<span class=\"lvEnd\">" + lv.goal[0] + " " + lv.name + "</span><br><b>★ " + score + "</b> &nbsp;·&nbsp; 🏆 " + LV.rec(lv.id).best +
      (L.stars.length ? " &nbsp;·&nbsp; " + "⭐".repeat(got) + "☆".repeat(L.stars.length - got) : "") +
      (win && nx ? "<br><span class=\"lvNext\">🔓 " + nx.goal[0] + " " + nx.name + "</span>" : "");
    $("go").textContent = win ? "Continue" : "Retry"; // τα κουμπιά κρατούν τις λέξεις τους
    $("go").onclick = ((old) => () => {
      $("go").onclick = old;
      $("ov").style.display = "none";
      // ξανά η ίδια πίστα αν έχασε· αν κέρδισε, πίσω στον χάρτη για την επόμενη
      if (win) return $("hm").onclick();
      const id = L.id;
      old(); // το κανονικό ξεκίνημα του παιχνιδιού· μόλις «τρέξει», η πίστα παίρνει πάλι τη θέση του
      const t = setInterval(() => {
        if (state !== "play") return;
        clearInterval(t);
        L.start(id).catch((e) => console.error(e));
      }, 120);
    })($("go").onclick);
    $("hm").style.display = "";
    return r;
  };

  // ---- Σύνδεση με το υπόλοιπο παιχνίδι ----
  const i0 = introStep;
  introStep = function (dt) {
    return L.on ? L.step(dt) : i0(dt);
  };
  const r0 = reset;
  reset = function () {
    L.stop();
    return r0.apply(this, arguments);
  };
  const t0 = tryClimb;
  tryClimb = function () {
    if (L.on) return; // στις πίστες δεν υπάρχει (ακόμη) σκαρφάλωμα
    return t0.apply(this, arguments);
  };
  // Ξεκίνημα από τον χάρτη: το παιχνίδι ξεκινά κανονικά και, μόλις «τρέξει», η πίστα παίρνει τη θέση του.
  L.play = function (id) {
    if (typeof window.SG_START !== "function") return;
    window.SG_START();
    const t = setInterval(() => {
      if (state !== "play") return;
      clearInterval(t);
      L.start(id).catch((e) => console.error(e));
    }, 120);
  };
  return L;
})();
