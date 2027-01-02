// Μηχανή πιστών: χτίζει και τρέχει μια πίστα από το σχέδιό της (levels/<id>.json).
// Το ίδιο αρχείο που ελέγχουν τα εργαλεία του φακέλου tools/ γίνεται εδώ τρισδιάστατος χώρος:
// πατώματα, τοίχοι με ανοίγματα, πόρτες που ξεκλειδώνουν, εμπόδια, ζεστές ζώνες, στόχοι, εχθρός.
// Η πίστα στήνεται μακριά από το σπίτι του Πόλου (μετατόπιση OZ) και «δανείζεται» τη λειτουργία
// του εξωτερικού χώρου (INT.on), ώστε να μην τρέχει τίποτα από τη λογική του Πόλου όσο παίζεται.
const LVL = (() => {
  const OZ = 400, // η πίστα χτίζεται στο z + 400 του κόσμου
    WH = 3.6, // ύψος τοίχων
    BODY = 0.35,
    L = { on: false, id: null, d: null, grp: null, i: 0, open: new Set(), cache: {}, block: [] }; // block: ό,τι έπεσε και έκλεισε δρόμο (js/31b-scares.js)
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
  const icon = KIT.badge; // εικονίδιο σε χρυσό κύκλο που κοιτάζει πάντα την κάμερα (js/11c-kit.js)

  // ---- Γεωμετρία βαδίσματος (ίδιοι κανόνες με το tools/level-lib.js) ----
  const inR = (r, x, z, m) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
  // Το άνοιγμα μιας ανοιχτής πόρτας: στενό κατά μήκος του τοίχου, pad μέτρα βάθος εκατέρωθεν.
  const doorAt = (x, z, pad) =>
    (L.d.doors || []).find((d) => {
      if (d.locked && !L.open.has(d.locked)) return false;
      const hw = (d.w || 1.4) / 2 - 0.15;
      return d.v ? Math.abs(z - d.z) <= hw && Math.abs(x - d.x) <= pad : Math.abs(x - d.x) <= hw && Math.abs(z - d.z) <= pad;
    });
  // Γροιλανδία: κομμάτια πάνω στο νερό (pads), λευκά νησιά μέσα στον λεπτό πάγο (isles). Ίδιοι τύποι με το tools/level-lib.js.
  const inPad = (L.inPad = (p, x, z, more) => {
    if (p.rx === undefined) {
      const e = (more || 0) * 4;
      return x > p.x0 - e && x < p.x1 + e && z > p.z0 - e && z < p.z1 + e;
    }
    const dx = (x - p.x) / p.rx,
      dz = (z - p.z) / p.rz,
      a = Math.atan2(dz, dx);
    return Math.hypot(dx, dz) * (1 + 0.05 * Math.sin(3 * a + p.x) + 0.03 * Math.sin(7 * a + p.z)) < 1 + (more || 0);
  });
  const at0 = (x, z) => L.d.rooms.find((r) => inR(r, x, z, 0)),
    dry = (x, z) => {
      const r = at0(x, z);
      return !r || !r.pads || r.pads.some((p) => !p.off && inPad(p, x, z, 0.035)) || !!doorAt(x, z, 0.5); // λίγο μέσα στο χείλος: καμία χαραμάδα ανάμεσα σε δύο πλάκες
    };
  // είναι λεπτός ο πάγος εδώ;
  L.thin = (x, z) => {
    const r = at0(x, z);
    if (!r) return false;
    if (r.ice) return !L.d.isles.some((p) => inPad(p, x, z));
    if (!r.pads) return false;
    let t = false;
    for (const p of r.pads)
      if (!p.off && inPad(p, x, z)) {
        if (!p.thin) return false;
        t = true;
      }
    return t;
  };
  // πατιέται το (x, z); m = πόσο μακριά από τοίχους και εμπόδια
  const walk = (x, z, m) => {
    if (!L.d.rooms.some((r) => inR(r, x, z, m)) && !doorAt(x, z, 0.5)) return false;
    if (L.d.wet && !dry(x, z)) return false;
    const hits = (s) => !s.off && x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m;
    return !(L.d.solids || []).some(hits) && !L.block.some(hits);
  };
  L.walk = walk;
  // Το ίδιο για το σώμα του παίκτη: οι τοίχοι έχουν πάχος και παράθυρα που προεξέχουν, οι φωτιές είναι στερεές.
  const near = (r) => (r.outside && L.d.mechanic.type === "noise" ? 0.98 : 0.6), // στη σπηλιά προεξέχουν πάγοι
    door = (L.doorAt = (x, z) =>
      (L.d.doors || []).find((d) => {
        if (d.locked && !L.open.has(d.locked)) return false;
        const hw = (d.w || 1.4) / 2 - 0.34;
        return d.v ? Math.abs(z - d.z) <= hw && Math.abs(x - d.x) <= 1.05 : Math.abs(x - d.x) <= hw && Math.abs(z - d.z) <= 1.05; // λίγο βαθύτερα από το near της σπηλιάς, αλλιώς κολλούσε στην έξοδο της στοάς
      })),
    body = (x, z) =>
      walk(x, z, 0.3) &&
      (L.d.rooms.some((r) => inR(r, x, z, near(r))) || !!door(x, z)) &&
      !(L.d.solids || []).some((s) => !s.off && x > s.x0 - 0.37 && x < s.x1 + 0.37 && z > s.z0 - 0.37 && z < s.z1 + 0.37) &&
      !L.warm.some((w) => Math.hypot(x - w.w.x, z - w.w.z) < 0.85) &&
      !(L.d.posts || []).some((q) => Math.hypot(x - q[0], z - q[1]) < 0.45) &&
      !(L.d.doors || []).some((q) => q.locked === "ice-wall" && !L.open.has(q.locked) && Math.hypot(x - q.x, z - q.z) < 1.0);
  L.body = body;

  // ---- Χτίσιμο ----
  function build(d) {
    const g = new THREE.Group();
    g.position.z = OZ;
    // Χώροι του τέλους (late στο σχέδιο): δική τους ομάδα, που ζωγραφίζεται μόνο όταν ανοίξουν (js/31b-scares.js)
    const main = g,
      late = (L.late = new THREE.Group());
    late.userData.zone = true;
    late.visible = false;
    g.add(late);
    d.wet = d.rooms.some((r) => r.pads);
    const own = { ice: GREEN, dark: typeof MINE !== "undefined" && MINE, timer: typeof SIB !== "undefined" && SIB }[d.mechanic.type]; // πίστες με δικό τους χτίσιμο
    if (own) {
      // Η Γροιλανδία χτίζει μόνη της τους χώρους της (js/31d-greenland-build.js)· στόχοι, αστέρια, άνθρωποι και εχθρός είναι κοινά
      const roomAt = (x, z) => d.rooms.find((r) => inR(r, x, z, 0)),
        iron = M(0x30343a, 0.5);
      d.doors.forEach((o) => {
        const a = d.rooms.find((r) => r.id === o.a);
        o.v = Math.abs(a.x0 - o.x) < 0.01 || Math.abs(a.x1 - o.x) < 0.01;
      });
      L.doorM = [];
      L.lint = d.doors.filter((o) => o.v).map((o) => ["x", o.x, o.z - (o.w || 1.4) / 2 + OZ, o.z + (o.w || 1.4) / 2 + OZ, 2.05, 0]).concat(d.doors.filter((o) => !o.v).map((o) => ["z", o.z + OZ, o.x - (o.w || 1.4) / 2, o.x + (o.w || 1.4) / 2, 2.05, 0]));
      own.build(d, g, L);
      late.visible = false;
      things(d, g, main, late, roomAt, iron);
      return zones(d, g, main);
    }
    const wood = M(0x3a2a1e),
      plank = M(0x2e2118),
      snow = M(0xb9c4d0, 1),
      wall = M(0x33261d),
      fence = M(0x1c1612),
      iron = M(0x30343a, 0.5),
      red = M(0x5a1010, 0.7);
    // Φωτογραφικές υφές 1024×1024 με ανάγλυφο (normal) και τραχύτητα, σε πραγματική κλίμακα. Κάθε
    // πίστα διαλέγει τις δικές της: ξύλινο εργαστήρι για το κρύο, πέτρα και μέταλλο για τον σταθμό.
    const ceilM = M(0x15110e);
    if (typeof useTex === "function") {
      const T =
        d.mechanic.type === "noise"
          ? { floor: "factory_floor", wall: "prison_wall", ceil: "factory_wall", wood: "prison_floor", fence: "prison_wall" }
          : { floor: "floor", wall: "floor", ceil: "floor", wood: "floor", fence: "floor" };
      const use = (m, n, lift) => {
        useTex(m, n, 1, 1, lift);
        sharpTex(m, n); // 2K στο παρασκήνιο: χιόνι, πέτρα, ξύλο
      };
      const cold = d.mechanic.type !== "noise";
      use(plank, T.floor, cold ? 1.05 : 1.2);
      use(wall, T.wall, cold ? [1.15, 0.86, 0.62] : [0.72, 0.8, 0.92]);
      use(ceilM, T.ceil, cold ? [0.55, 0.42, 0.32] : 0.6);
      use(wood, T.wood, cold ? [0.95, 0.72, 0.52] : 0.9);
      use(fence, T.fence, cold ? [0.6, 0.5, 0.44] : [0.55, 0.62, 0.74]);
      useTex(snow, "snow", 0.26, 0.26, [0.84, 0.96, 1.12]); // μια επανάληψη κάθε 8 μέτρα, όπως στην αυλή του Πόλου
      sharpTex(snow, "snow");
      use(iron, "pipe", 0.42);
    }
    const cold = d.mechanic.type !== "noise",
      nearSolid = (x, z, m, h) => (d.solids || []).some((q) => (q.h || 1) > h && x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m),
      roomAt = (x, z) => d.rooms.find((r) => inR(r, x, z, 0));
    let wi = 0; // μετρητής τοίχων, για σταθερή «τύχη»
    d.doors.forEach((o) => {
      const a = d.rooms.find((r) => r.id === o.a);
      o.v = Math.abs(a.x0 - o.x) < 0.01 || Math.abs(a.x1 - o.x) < 0.01; // η πόρτα είναι σε κάθετο τοίχο;
    });
    // πατώματα και ταβάνια
    d.rooms.forEach((r) => {
      const g = r.late ? late : main,
        w = r.x1 - r.x0,
        h = r.z1 - r.z0,
        f = box(g, w, 0.1, h, r.outside ? snow : plank, (r.x0 + r.x1) / 2, -0.05, (r.z0 + r.z1) / 2);
      f.receiveShadow = true;
      if (!r.outside) {
        box(g, w, 0.12, h, ceilM, (r.x0 + r.x1) / 2, WH + 0.06, (r.z0 + r.z1) / 2);
        // δοκάρια στο ταβάνι κάθε 3 μέτρα και σοβατεπί γύρω-γύρω: μικρές λεπτομέρειες που «δένουν» τον χώρο
        if (w >= h) for (let t = r.x0 + 1.5; t < r.x1 - 0.5; t += 3) box(g, 0.2, 0.26, h - 0.3, wood, t, WH - 0.13, (r.z0 + r.z1) / 2);
        else for (let t = r.z0 + 1.5; t < r.z1 - 0.5; t += 3) box(g, w - 0.3, 0.26, 0.2, wood, (r.x0 + r.x1) / 2, WH - 0.13, t);
        if (cold) KIT.roof(g, r, WH + 0.14, wall, r.x0 * 7 + r.z0, (x, z) => !(roomAt(x, z) || r).x0 || !!(roomAt(x, z) || {}).outside);
      }
    });
    if (d.rooms.some((r) => r.outside)) {
      KIT.ground(g, d.bounds, snow);
      // και στα κενά ανάμεσα στους χώρους, ώστε οι δρόμοι να περνούν μέσα από δάσος
      KIT.forest(g, d.bounds, 41, 90, null, cold && ((x, z) => !d.rooms.some((r) => inR(r, x, z, r.outside ? -1.9 : -3.8)))); // στα κτίρια πιο μακριά: τα κλαδιά έμπαιναν από τον τοίχο
      if (!cold) KIT.hill(g, d, snow, WH + 0.45);
    }
    // Τοίχοι. Κάθε ευθεία (x = σταθερό ή z = σταθερό) κόβεται στα σημεία όπου αλλάζει κάτι, ώστε δύο
    // γειτονικά δωμάτια να μοιράζονται ΕΝΑΝ τοίχο (δύο τοίχοι στο ίδιο σημείο θα τρεμόπαιζαν).
    const lines = {};
    const edge = (v, c, a, b, out, lt) => (lines[(v ? "v" : "h") + c] = lines[(v ? "v" : "h") + c] || { v, c, segs: [] }).segs.push([a, b, out, lt]);
    d.rooms.forEach((r) => {
      edge(true, r.x0, r.z0, r.z1, !!r.outside, r.late);
      edge(true, r.x1, r.z0, r.z1, !!r.outside, r.late);
      edge(false, r.z0, r.x0, r.x1, !!r.outside, r.late);
      edge(false, r.z1, r.x0, r.x1, !!r.outside, r.late);
    });
    L.doorM = [];
    L.lint = []; // πόρτες με πρέκι, για την κάμερα (js/09b-camera-walls.js)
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
        const g = cov.every((s) => s[3]) ? late : main,
          tall = cov.some((s) => !s[2]),
          gap = gaps.find((q) => m > q[0] && m < q[1]),
          len = b - a,
          put = (h, y, mat, th) => (ln.v ? box(g, th, h, len, mat, ln.c, y, m) : box(g, len, h, th, mat, m, y, ln.c));
        if (gap) {
          if (tall) {
            L.lint.push(ln.v ? ["x", ln.c, a + OZ, b + OZ, 2.36, 0] : ["z", ln.c + OZ, a, b, 2.36, 0]);
            put(WH - 2.4, 2.4 + (WH - 2.4) / 2, wall, 0.24); // υπέρθυρο πάνω από το άνοιγμα
            // ξύλινη κάσα: δύο ορθοστάτες και πρέκι
            [a + 0.06, b - 0.06].forEach((e) => (ln.v ? box(g, 0.32, 2.4, 0.12, wood, ln.c, 1.2, e) : box(g, 0.12, 2.4, 0.32, wood, e, 1.2, ln.c)));
            ln.v ? box(g, 0.32, 0.12, len, wood, ln.c, 2.42, m) : box(g, len, 0.12, 0.32, wood, m, 2.42, ln.c);
          }
          if (gap[2].locked) {
            // κλειδωμένη πόρτα: βαριά κόκκινη, με λουκέτο· ανοίγει όταν ο παίκτης έχει το κλειδί
            const leaf = gap[2].locked === "ice-wall" ? new THREE.Group() : KIT.door(len - 0.2, 2.36, 0.1),
              lock = icon("🔒", 0.8);
            if (!leaf.children.length) {
              // τοίχος από πάγο: κρύσταλλοι που γεμίζουν το άνοιγμα
              KIT.crystals(leaf, -len / 2, -0.3, len / 2, 0.3, 2.5, 9);
              leaf.traverse((o) => (o.userData.dyn = true));
              leaf.children.forEach((o) => (o.position.y -= 1.2));
            }
            if (ln.v) leaf.rotation.y = Math.PI / 2;
            leaf.position.set(ln.v ? ln.c : m, 1.2, ln.v ? m : ln.c);
            SPEED.fuse(leaf); // σανίδες, λάμες και καρφιά: ένα σχήμα ανά υλικό αντί για σαράντα
            leaf.traverse((o) => (o.userData.dyn = true));
            g.add(leaf);
            lock.material.depthTest = true; // φαίνεται μόνο όταν βλέπεις την πόρτα, όχι μέσα από τοίχους
            lock.position.set(ln.v ? ln.c : m, 1.55, ln.v ? m : ln.c);
            g.add(lock);
            L.doorM.push({ o: gap[2], leaf, lock, a: 0 });
          }
        } else if (tall) {
          put(WH, WH / 2, wall, 0.24);
          wi++;
          const P2 = (k, s, y) => (ln.v ? [ln.c + s, y, k] : [k, y, ln.c + s]), // σημείο στον τοίχο: k κατά μήκος, s προς τα έξω
            S = [-1, 1].map((q) => roomAt(...(ln.v ? [ln.c + q * 0.4, m] : [m, ln.c + q * 0.4])));
          [-1, 1].forEach((q, qi) => {
            const me = S[qi],
              ot = S[1 - qi],
              ry = ln.v ? (q * Math.PI) / 2 : q > 0 ? 0 : Math.PI;
            if (!me) return;
            const n = len > 2.6 ? Math.max(1, Math.floor(len / 4.2)) : 0;
            if (cold && me.outside) {
              // η πρόσοψη που βλέπει στην αυλή: γωνιές, χιόνι στη βάση, φωτισμένα παράθυρα
              [a + 0.1, b - 0.1].forEach((e) => (ln.v ? box(g, 0.34, WH, 0.24, wood, ln.c, WH / 2, e) : box(g, 0.24, WH, 0.34, wood, e, WH / 2, ln.c)));
              const c = P2(m, q * 0.42, 0);
              const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, len, 8, 1, false, 0, Math.PI), snow);
              sn.rotation.set(0, 0, Math.PI / 2);
              const sg = new THREE.Group();
              sg.add(sn);
              sg.position.set(c[0], -0.12, c[2]);
              if (ln.v) sg.rotation.y = Math.PI / 2;
              g.add(sg);
              for (let i = 0; i < n; i++) KIT.window(g, ...P2(a + (len * (i + 0.5)) / n, q * 0.14, 1.85), ry, 1.05, 1.3, true);
            } else if (cold && (!ot || ot.outside))
              for (let i = 0; i < n; i++) {
                const k = a + (len * (i + 0.5)) / n,
                  c = P2(k, q * 0.5, 0);
                if (!nearSolid(c[0], c[2], 0.5, 1.2)) KIT.window(g, ...P2(k, q * 0.135, 1.85), ry, 1.05, 1.3, false);
              }
            else if (!cold && !me.outside && len > 2) {
              const u = P2(a + 0.1, q * 0.12, 0),
                v = P2(b - 0.1, q * 0.12, 0);
              if ((wi + qi) % 2 && me.id !== "icehall" && me.id !== "tunnel") KIT.pipes(g, u[0], u[2], v[0], v[2], ln.v ? q : 0, ln.v ? 0 : q, WH - 0.55, wi);
              if (me.id === "icehall" || me.id === "tunnel" || me.id === "gallery") KIT.icicles(g, u[0] + (ln.v ? q * 0.15 : 0), u[2] + (ln.v ? 0 : q * 0.15), v[0] + (ln.v ? q * 0.15 : 0), v[2] + (ln.v ? 0 : q * 0.15), WH, wi, true);
              if (len > 3) KIT.cage(g, ...P2(m, q * 0.12, 2.35), ln.v ? q : 0, ln.v ? 0 : q, (wi + qi) % 3 === 0 ? 0.7 : 0);
            }
          });
        } else if (cold) {
          const p0 = ln.v ? [ln.c, a] : [a, ln.c],
            p1 = ln.v ? [ln.c, b] : [b, ln.c];
          KIT.fence(g, p0[0], p0[1], p1[0], p1[1], fence, i + ln.c);
        } else {
          // ο εξωτερικός χώρος κλείνει με σκοτεινό φράχτη και δέντρα πίσω του
          put(1.9, 0.75, fence, 0.5);
          // βράχια με πάγο πάνω στο χαμηλό τοίχωμα της σπηλιάς
          const p0 = ln.v ? [ln.c - 0.7, a] : [a, ln.c - 0.7],
            p1 = ln.v ? [ln.c + 0.7, b] : [b, ln.c + 0.7];
          KIT.crystals(g, p0[0], p0[1], p1[0], p1[1], 1.7, i + 3);
        }
      }
    });
    // εμπόδια: το «kind» δίνει τη μορφή (πάγκος, ράφια, λέβητας, ξύλα, γραφείο, έλκηθρο, σωλήνας, ...)
    const toy = [0x6e1c1c, 0x1f4562, 0x8c6f24, 0x2a5834, 0xa09a8a].map((c) => M(c, 0.55)),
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
        // δική του ομάδα, γιατί στο τέλος φεύγει (js/31b-scares.js)
        const sg = new THREE.Group();
        [-1, 1].forEach((q) => {
          box(sg, w, 0.1, 0.12, iron, 0, 0.07, q * (dp / 2 - 0.3));
          box(sg, 0.12, 0.7, 0.12, iron, -w / 2 + 0.06, 0.4, q * (dp / 2 - 0.3));
          for (let t = -1; t <= 1; t++) box(sg, 0.1, 0.42, 0.1, iron, t * w * 0.3, 0.3, q * (dp / 2 - 0.3));
        });
        box(sg, w * 0.82, 0.16, dp - 0.4, red, 0, 0.58, 0);
        box(sg, 0.16, 1.0, dp - 0.4, red, w * 0.4, 1.05, 0);
        box(sg, w * 0.5, 0.3, dp - 0.9, toy[2], 0.2, 0.82, 0);
        SPEED.fuse(sg);
        sg.traverse((o) => (o.userData.dyn = true));
        sg.position.set(cx, 0, cz);
        g.add(sg);
        L.sled = sg;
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
        const M2 = KIT.mats(),
          fd = new THREE.Group();
        [0.12, 0.5, 0.88].forEach((q) => {
          const t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.01, 0.045, 6, 30), M2.iron);
          t.rotation.x = Math.PI / 2;
          t.position.set(cx, h * q, cz);
          g.add(t);
        });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 8, 0, 6.3, 0, 1.571).scale(1, 0.28, 1), iron);
        dome.position.set(cx, h, cz);
        g.add(dome);
        // πορτάκι της φωτιάς με σχισμές που φέγγουν, και πάνω του ένα μανόμετρο
        KIT.B(fd, 0.62, 0.52, 0.08, M2.iron, 0, 0.75, r + 0.02);
        [-0.12, 0, 0.12].forEach((y) => KIT.B(fd, 0.42, 0.05, 0.03, M2.ember, 0, 0.75 + y, r + 0.065));
        const ga = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 18), M2.brass),
          gf = new THREE.Mesh(new THREE.CircleGeometry(0.105, 18), toy[4]);
        ga.rotation.x = Math.PI / 2;
        ga.position.set(0, 1.45, r + 0.04);
        gf.position.set(0, 1.45, r + 0.075);
        fd.add(ga, gf);
        KIT.B(fd, 0.012, 0.08, 0.01, M2.red, 0.02, 1.48, r + 0.08).rotation.z = -0.6;
        fd.position.set(cx, 0, cz);
        fd.rotation.y = Math.PI / 4;
        g.add(fd);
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
        KIT.crystals(g, s.x0, s.z0, s.x1, s.z1, h, si);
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
      } else KIT.crate(g, w, h, dp, plank, cx, h / 2, cz);
    });
    things(d, g, main, late, roomAt, iron);
    // κρεμαστές λάμπες: μία ανά δωμάτιο, δύο στα μεγάλα· φανοστάτες στην αυλή
    // Κάθε λάμπα ανήκει σε έναν χώρο: ανάβει μόνο όταν ο παίκτης είναι εκεί ή σε γειτονικό (L.near).
    L.lit = [];
    d.rooms.forEach((r) => {
      const w = r.x1 - r.x0,
        h = r.z1 - r.z0,
        cx = (r.x0 + r.x1) / 2,
        cz = (r.z0 + r.z1) / 2,
        g = r.late ? late : main;
      if (r.outside) {
        for (let i = 0; i < Math.round(w / 15); i++) {
          const x = r.x0 + 6 + i * 15,
            z = i % 2 ? r.z1 - 1.6 : r.z0 + 2.2;
          if (!d.warm || !d.warm.some((q) => Math.hypot(q.x - x, q.z - z) < 4)) {
            KIT.post(g, x, z, x < cx ? 1 : -1);
            (d.posts = d.posts || []).push([x, z]);
          }
        }
        return;
      }
      if (!cold && (r.id === "tunnel" || r.id === "icehall")) return; // οι σπηλιές φωτίζονται μόνο από τα κλουβιά
      const n = Math.max(w, h) > 13 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const o = n > 1 ? (i - 0.5) * Math.max(w, h) * 0.5 : 0;
        KIT.lamp(g, cx + (w >= h ? o : 0), cz + (w >= h ? 0 : o), WH, { k: cold ? 0.95 : 0.8 });
      }
    });
    return zones(d, g, main);
  }
  // Ό,τι έχουν όλες οι πίστες πάνω στο χτισμένο σκηνικό: άνθρωποι, φωτιές, ατμοί, στόχοι, αστέρια, κίνδυνοι, έξοδος.
  function things(d, g, main, late, roomAt, iron) {
    // σε πίστα με πολλούς χώρους (L.area) κάθε πράγμα ανήκει στον δικό του και κρύβεται μαζί του
    const own = (q) => (L.area && L.area[(roomAt(q.x, q.z) || {}).area]) || g;
    // άνθρωποι που περιμένουν να ελευθερωθούν (π.χ. οι μάστορες στο κελί): στέκονται ακίνητοι
    L.folk = (d.people || []).map((q, qi) => {
      const fg = new THREE.Group();
      fg.userData.body = new THREE.Group();
      fg.position.set(q.x, 0, q.z + OZ);
      fg.rotation.y = q.ry || 0;
      fg.visible = false;
      scene.add(fg);
      if (typeof NPCQ !== "undefined")
        NPCQ.push({ g: fg, o: { coat: [0x4a6a3a, 0x6a4a2a, 0x3a4a6a][qi % 3], pants: 0x3a3a3a, boots: 0x1a1a1a, skin: 0xd0a888, hair: [0x2a1c12, 0x9a9a9a, 0x5a3a1a][qi % 3], s: 1, who: "maker" + ((qi % 3) + 1) } });
      return fg;
    });
    // ζεστές ζώνες: μαγκάλι με φλόγες και πορτοκαλί φως
    L.warm = (d.warm || []).map((w) => {
      const g = (roomAt(w.x, w.z) || {}).late ? late : main,
        fl = KIT.brazier(g, w.x, w.z),
        li = new THREE.PointLight(0xff8a3a, 0, w.r * 2.8, 1.5);
      li.position.set(w.x, 1.5, w.z);
      g.add(li);
      return { w, fl, li, on: !w.after };
    });
    // ατμός που σκεπάζει τον θόρυβο
    L.cover = (d.cover || []).map((c) => {
      box(g, c.r * 0.7, 0.06, c.r * 0.7, iron, c.x, 0.03, c.z);
      return { c, m: KIT.steam(g, c.x, c.z, c.r, 3, 0xaebac8) };
    });
    // στόχοι: φωτεινή στήλη και εικονίδιο· φαίνεται μόνο ο τρέχων
    // Ένας στόχος μπορεί να έχει πολλά κομμάτια (parts) που μαζεύονται με όποια σειρά θέλει ο παίκτης.
    L.objs = [];
    d.chapters.forEach((ch, ci) =>
      ch.objectives.forEach((o) => {
        const pts = o.parts ? o.parts.map((q) => ({ x: q[0], z: q[1] })) : [{ x: o.x, z: o.z }];
        pts.forEach((q) => {
          const mk = new THREE.Group(),
            beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 7, 8), new THREE.MeshBasicMaterial({ color: 0xe0b860, transparent: true, opacity: 0.5, depthTest: false })),
            ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.028, 8, 40), new THREE.MeshBasicMaterial({ color: 0xe0b860 })),
            ic = icon(o.icon, pts.length > 1 ? 0.95 : 1.15);
          beam.position.y = 3.5;
          beam.renderOrder = 998;
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.06;
          ic.position.y = 2.3;
          mk.add(beam, ring, ic);
          mk.position.set(q.x, 0, q.z);
          mk.visible = false;
          own(q).add(mk);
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
        ic.material.depthTest = true; // προαιρετικά: φαίνονται μόνο όταν τα βλέπεις μπροστά σου
        ic.position.y = 1.2;
        m.add(ic);
        m.position.set(q.x, 0, q.z);
        own(q).add(m);
        return { q, m, got: false };
      });
    L.stars = pick(d.stars, "⭐", 0.8);
    L.heals = pick(d.heals, "☕", 0.7);
    const spike = M(0x7a7f88, 0.4),
      hot = new THREE.MeshBasicMaterial({ color: 0xc83a18 });
    L.haz = (d.hazards || []).map((h) => {
      const m = new THREE.Group();
      m.position.set(h.x, 0, h.z);
      let col = null;
      if (h.kind === "vent") {
        // σχάρα στο πάτωμα με πυρωμένες μπάρες· όταν «φυσάει», κόκκινη στήλη καυτού ατμού
        box(m, h.r * 1.5, 0.05, h.r * 1.5, iron, 0, 0.025, 0);
        for (let t = -3; t <= 3; t++) box(m, h.r * 1.3, 0.03, 0.05, t % 2 ? iron : hot, 0, 0.06, t * h.r * 0.18);
        col = KIT.steam(m, 0, 0, h.r, 3, 0xff8a6a);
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
    own(d.exit).add(L.exitM);
  }
  // Ποια φώτα και ποιοι χώροι φαίνονται από πού, και οι εχθροί.
  function zones(d, g, main) {
    const roomAt = (x, z) => d.rooms.find((r) => inR(r, x, z, 0));
    L.lit = [];
    LIGHTS.src.forEach((l) => {
      let o = l;
      while (o && o !== main) o = o.parent; // μόνο όσα ανήκουν σε αυτή την πίστα
      if (!o || L.warm.some((w) => w.li === l)) return;
      const r = roomAt(l.position.x, l.position.z);
      if (r) L.lit.push({ l, r: r.id });
    });
    d.near = {};
    d.rooms.forEach((r) => (d.near[r.id] = new Set([r.id])));
    d.doors.forEach((o) => (d.near[o.a].add(o.b), d.near[o.b].add(o.a)));
    // ο εχθρός της πίστας: η Σκιά, ή το Πλάσμα εκεί όπου ο εχθρός ακούει (ίδιες εμφανίσεις με του Πόλου, δικά τους αντίγραφα)
    L.foes = (d.enemies || []).map((e) => {
      const fg = new THREE.Group();
      fg.position.set(e.x, 0, e.z + OZ);
      fg.visible = false;
      scene.add(fg);
      const own = e.kind === "drowned" ? GREEN.body(fg) : e.kind === "conductor" ? SIB.body(fg) : e.kind === "miner" ? MINE.body(fg) : undefined; // ο Πνιγμένος φέρνει δικό του σώμα (js/31e-greenland.js)
      if (own) NPCQ.push(own);
      else if (own === undefined && typeof NPCQ !== "undefined") NPCQ.push(e.kind === "listener" && FEAR.has(d.id) ? { g: fg, nc: {}, k: 5 } : { g: fg, nc: {}, k: 0, shade: true });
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
  // Το κρύο μαθαίνεται με εικόνα: όσο παγώνεις, μια φωτιά δείχνει προς την κοντινότερη αναμμένη· δίπλα της, 🔥 ➜ ❤.
  const fireEl = document.createElement("div");
  fireEl.id = "lvFire";
  fireEl.innerHTML = "<i></i><b>" + ICONS.html("🔥") + "</b><s>" + ICONS.html("➜❤") + "</s>";
  document.body.appendChild(fireEl);
  const fv = new THREE.Vector3();
  function fireGuide(warm) {
    const near = L.warm.filter((w) => w.on).sort((a, b) => Math.hypot(PL.x - a.w.x, PL.z - OZ - a.w.z) - Math.hypot(PL.x - b.w.x, PL.z - OZ - b.w.z))[0],
      on = state === "play" && L.d.mechanic.type === "cold" && near && hurt > (warm ? 0.05 : 0.15);
    fireEl.style.display = on ? "block" : "none";
    if (!on) return;
    fireEl.classList.toggle("in", warm);
    fireEl.classList.toggle("bad", !warm && hurt > 0.55);
    let ax = 0.5,
      ay = 0.3;
    if (!warm) {
      fv.set(near.w.x, 1.2, near.w.z + OZ).project(cam);
      const back = fv.z > 1,
        off = back || Math.abs(fv.x) > 0.85 || Math.abs(fv.y) > 0.75;
      let x = back ? -fv.x : fv.x,
        y = back ? -fv.y : fv.y;
      const m = Math.max(Math.abs(x) / 0.62, Math.abs(y) / 0.5, 1e-3); // πιο μέσα από το βέλος του στόχου, για να μη συμπίπτουν
      if (off) (x /= m), (y /= m);
      ax = clamp(0.5 + x * 0.5, 0.2, 0.78);
      ay = clamp(0.5 - y * 0.5, 0.24, 0.7);
      if (ay > 0.46) ax = clamp(ax, 0.34, 0.6); // μακριά από τον μοχλό και τα κουμπιά
      const g = document.getElementById("gArrow");
      if (g && g.style.display !== "none" && Math.abs(parseFloat(g.style.left) / 100 - ax) < 0.08 && Math.abs(parseFloat(g.style.top) / 100 - ay) < 0.16) ay = ay > 0.4 ? ay - 0.18 : ay + 0.18;
      fireEl.children[0].style.transform = "rotate(" + Math.atan2(x, y) + "rad)";
      fireEl.children[0].style.visibility = off ? "visible" : "hidden";
    }
    fireEl.style.left = ax * 100 + "%";
    fireEl.style.top = ay * 100 + "%";
  }
  const paintChip = () => {
    const d = L.d,
      cur = L.objs[L.i];
    let dots = "";
    d.chapters.forEach((ch, ci) => (dots += "<b class=\"" + (cur ? (ci < cur.ch ? "ok" : ci === cur.ch ? "now" : "") : "ok") + "\"></b>"));
    const n = cur ? cur.pts.filter((q) => q.got).length : 0,
      cnt = cur && cur.pts.length > 1 ? "<span class=\"n\">" + n + "/" + cur.pts.length + "</span>" : "",
      st = (L.stars || []).length ? "<span class=\"s\">⭐" + L.stars.filter((q) => q.got).length + "</span>" : "";
    chip.innerHTML = ICONS.html("<span class=\"c\">" + (cur ? cur.o.icon : "🏁") + "</span>" + cnt + "<span class=\"a\">➜</span><span class=\"g\">" + d.goal.icon + "</span><span class=\"d\">" + dots + "</span>" + st);
  };

  // ---- Ξεκίνημα και σταμάτημα ----
  // Μια πίστα που χτίστηκε μένει έτοιμη, αλλά όσο δεν παίζεται δεν πιάνει την κάρτα γραφικών: τα σχήματά της σβήνουν από
  // εκεί (τα ξαναστέλνει το three μόνο του) και οι υφές 2K κοιμούνται (js/01c-texmem.js).
  let bed = 0;
  const sharp = (ks) => [...new Set(ks)].flatMap((k) => (TEXS[k] && TEXS[k].ok ? Object.values(TEXS[k].t) : []));
  // keep: η πίστα που παίζεται, ή τίποτα
  L.rest = (keep) => {
    clearTimeout(bed);
    const used = new Set(keep && L.cache[keep].rt ? L.cache[keep].rt.sharp : []);
    for (const id in L.cache) {
      const r = L.cache[id].rt;
      if (id === keep || !r || r.nap) continue;
      r.nap = true;
      const geo = new Set();
      r.grp.traverse((o) => o.geometry && !o.isSprite && geo.add(o.geometry));
      geo.forEach((g) => g.dispose());
      STAGE.forget(id, geo);
      TEXMEM.sleep(sharp(r.sharp.filter((k) => !used.has(k))));
    }
    if (keep && !STAGE.off) TEXMEM.polar(Object.values(ZONES).filter((z) => z && z.isObject3D).concat(NP));
  };
  L.rouse = (id) => {
    const r = L.cache[id].rt;
    clearTimeout(bed);
    if (!r || !r.nap) return null;
    r.nap = false;
    return TEXMEM.wake(sharp(r.sharp));
  };
  let saved = null,
    yard = null; // πώς ήταν η αυλή του Πόλου (NP) πριν από την πίστα
  L.start = async function (id) {
    let d = L.cache[id];
    L.area = null;
    if (!d) {
      d = await (await fetch("levels/" + id + ".json")).json();
      L.cache[id] = d;
      L.d = d;
      SHARP.clear();
      L.sled = null; // έμενε το έλκηθρο της Λαπωνίας: η Ισλανδία μετά από αυτήν έβγαζε λάθος και ξαναφόρτωνε όλη η σελίδα
      const grp = build(d);
      grp.userData.zone = true; // ό,τι είναι ακίνητο ενώνεται μέσα στην ομάδα της πίστας
      SPEED.pass(grp);
      d.rt = { grp, objs: L.objs, doorM: L.doorM, warm: L.warm, foes: L.foes, exitM: L.exitM, folk: L.folk, cover: L.cover, stars: L.stars, heals: L.heals, haz: L.haz, lit: L.lit, sled: L.sled, late: L.late, lint: L.lint, area: L.area, sharp: [...SHARP] };
      await TEXMEM.wake(sharp(d.rt.sharp)); // αν κάποια κοιμόταν από προηγούμενη πίστα
    } else await L.rouse(id);
    L.rest(id);
    L.d = d;
    Object.assign(L, d.rt);
    L.id = id;
    L.i = 0;
    L.open = new Set();
    L.won = false;
    L.here = null;
    L.grp.visible = true;
    L.ride = null;
    L.outro = false;
    L.doorM.forEach((m) => ((m.a = 0), (m.leaf.visible = true), m.move ? m.move(0) : (m.leaf.position.y = 1.2), (m.lock.visible = !m.move)));
    L.warm.forEach((w) => (w.on = !w.w.after));
    L.foes.forEach((f) => (f.g.position.set(f.e.x, 0, f.e.z + OZ), (f.g.visible = false), (f.chase = 0), (f.cool = 0), (f.heard = null)));
    L.folk.forEach((f) => (f.visible = true));
    L.objs.forEach((q) => q.pts.forEach((p) => ((p.got = false), (p.h = 0))));
    L.stars.concat(L.heals).forEach((q) => ((q.got = false), (q.m.visible = true)));
    L.haz.forEach((q) => (q.cool = 0));
    tStart = performance.now();
    L.exitM.visible = false;
    L.noise = 0;
    saved = saved || { fog: scene.fog.density, amb: amb.color.getHex(), ai: amb.intensity };
    scene.fog.density = 0.045;
    amb.color.setHex(0x5a6a88);
    amb.intensity = POST.on ? 0.24 : 0.5;
    // «δανειζόμαστε» τη λειτουργία του εξωτερικού χώρου: έτσι δεν τρέχει τίποτα από τον Πόλο
    PRI.on = AMB.on = TLK.on = PW.off = false;
    TK.s = 0;
    rend.toneMappingExposure = 1.2;
    moon.intensity = POST.on ? 1.5 : 1.1;
    scene.fog.color.setHex(0x0e1a38);
    scene.background.setHex(0x0e1a38);
    INT.on = true;
    stopIntroMusic(); // η μουσική της εισαγωγής έμενε ανοιχτή σε όλη την πίστα και έτρωγε τις σιωπές (31/12)
    INT.p = 99;
    INT.dlgOn = false;
    INT.enter = false;
    INT.mv = false;
    L.on = true;
    // Η αυλή του Πόλου ζωγραφιζόταν πίσω από κάθε πίστα (ως 48.000 τρίγωνα). Ουρανός, φεγγάρι και φώτα δεν είναι μέσα της.
    if (yard === null) yard = NP.visible;
    NP.visible = false;
    FEAR.start(id);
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
    $("fade").style.opacity = 0;
    paintChip();
    if (typeof hud === "function") hud();
  };
  L.stop = function () {
    if (!L.on) return;
    L.on = false;
    if (yard !== null) (NP.visible = yard), (yard = null);
    if (L.ride) (L.ride = null), (climb = false), ($("fade").style.transition = ""), ($("fade").style.opacity = 0);
    FEAR.stop();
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
    fireEl.style.display = "none";
    document.documentElement.classList.remove("inLevel", "lvOut");
    if (typeof LV !== "undefined") LV.cur = "pole";
    L.left = performance.now();
    clearTimeout(bed);
    bed = setTimeout(() => L.on || L.wait || L.rest(), 10000); // όχι αμέσως: μετά από ήττα ξεκινά πάλι η ίδια
  };

  // ---- Κάθε καρέ ----
  let tt = 0;
  L.step = function (dt) {
    const d = L.d,
      wd = POW.wd(dt); // ο χρόνος του κόσμου (js/34-powers.js)
    tt += wd;
    L.tt = tt;
    if (L.ride) return ride(dt);
    if (L.outro) return FEAR.outro(dt) && ((L.won = true), (score += 200), finish(true));
    const here = d.rooms.find((r) => inR(r, PL.x, PL.z - OZ, 0));
    if (here && here !== L.here) {
      L.here = here;
      L.lit.forEach((q) => (q.l.visible = d.near[here.id].has(q.r)));
      // πόρτες που είναι δύο δωμάτια μακριά, και το έλκηθρο, δεν φαίνονται από εδώ: δεν ζωγραφίζονται
      L.doorM.forEach((m) => m.a < 1 && ((m.far = !d.near[here.id].has(m.o.a) && !d.near[here.id].has(m.o.b)), (m.leaf.visible = !m.far), (m.lock.visible = !m.far && !m.a)));
      if (L.area) for (const k in L.area) L.area[k].visible = k === here.area;
      if (L.sled) L.sled.visible = !L.objs[L.i] || d.near[here.id].has("garage");
    }
    // κίνηση: ίδια ταχύτητα, σκύψιμο και άλμα με το υπόλοιπο παιχνίδι
    crouchAmt += (((keys.KeyC || keys.ShiftLeft) ? 1 : 0) - crouchAmt) * Math.min(1, dt * 10);
    if (keys.ArrowUp) pitch = Math.min(1, pitch + 1.4 * dt);
    if (keys.ArrowDown) pitch = Math.max(-1.1, pitch - 1.4 * dt);
    const mvi = moveIn(dt),
      fw = mvi.fw,
      sd = mvi.sd;
    const fly = POW.fly(dt); // άλμα του Executioner
    if (!fly) slipOut((x, z) => body(x, z - OZ) || walk(x, z - OZ, 0.3), dt, 5); // αν κάτι έπεσε εκεί που στεκόταν (js/31b-scares.js)
    let px = PL.x,
      pz = PL.z - OZ,
      mv = false;
    if (!fly && (fw || sd) && !(L.lock > 0)) {
      const dx0 = Math.sin(camYaw) * fw - Math.cos(camYaw) * sd,
        dz0 = Math.cos(camYaw) * fw + Math.sin(camYaw) * sd,
        dd = Math.hypot(dx0, dz0) || 1,
        sp = runSpeed(mvi) * (1 - crouchAmt * 0.5) * (1 - hurt * 0.3) * (L.slow || 1), // slow: μέσα σε νερό (Αλάσκα)
        n = hops(sp * dt), // js/10-main-loop.js
        go = (sp * dt) / n;
      const ok = body(px, pz) ? body : (x, z) => walk(x, z, BODY); // αν βρεθεί ήδη πιο κοντά, βγαίνει χωρίς να κολλήσει
      const rim = L.d.wet && L.here && L.here.pads; // πάνω σε πλάκες οι άκρες είναι στρογγυλές
      for (let i = 0; i < n; i++) {
        const nx = px + (dx0 / dd) * go,
          nz = pz + (dz0 / dd) * go;
        if (ok(nx, nz)) (px = nx), (pz = nz);
        else {
          // μπροστά σε ανοιχτή πόρτα γλιστρά προς τη μέση της, αντί να σκαλώνει στην κάσα
          const d = (L.d.doors || []).find((q) => (!q.locked || L.open.has(q.locked)) && Math.abs(q.v ? pz - q.z : px - q.x) < (q.w || 1.4) / 2 + 0.1 && Math.abs(q.v ? px - q.x : pz - q.z) < 1.1 && Math.abs(q.v ? dx0 : dz0) > Math.abs(q.v ? dz0 : dx0)),
            s = go * 0.8;
          if (d && d.v && ok(px, pz + clamp(d.z - pz, -s, s))) pz += clamp(d.z - pz, -s, s);
          else if (d && !d.v && ok(px + clamp(d.x - px, -s, s), pz)) px += clamp(d.x - px, -s, s);
          else if ((!rim || Math.abs(dx0) > 0.35 * dd) && ok(nx, pz)) px = nx;
          else if ((!rim || Math.abs(dz0) > 0.35 * dd) && ok(px, nz)) pz = nz;
          else if (rim)
            // στρογγυλές άκρες: γλιστρά κατά μήκος τους, όσο στραβά κι αν τις πάρει
            for (const a of [0.6, -0.6, 1.1, -1.1, 1.5, -1.5]) {
              const c = Math.cos(a),
                e = Math.sin(a),
                qx = px + ((dx0 * c - dz0 * e) / dd) * s,
                qz = pz + ((dx0 * e + dz0 * c) / dd) * s;
              if (!ok(qx, qz)) continue;
              (px = qx), (pz = qz);
              break;
            }
        }
      }
      player.rotation.y += ad(player.rotation.y, Math.atan2(dx0, dz0)) * Math.min(1, dt * 10);
      mv = true;
    }
    if (!fly && (vy !== 0 || jy > 0)) {
      jy += vy * dt;
      vy -= 22 * dt;
      if (jy <= 0) jy = vy = 0;
    }
    const landed = L.wasAir && jy === 0;
    L.wasAir = jy > 0;
    L.sp = dt > 0 ? Math.hypot(px - PL.x, pz + OZ - PL.z) / dt : 0; // πόσο γρήγορα πάει στ' αλήθεια
    L.landed = landed;
    L.lock = Math.max(0, (L.lock || 0) - dt); // το κλειδώνει για λίγο η σκηνοθεσία
    PL.set(px, jy, pz + OZ);
    INT.mv = mv;
    if (d.links && links(dt, px, pz, fw || sd)) return;
    if (d.mechanic.type === "noise") {
      const hear = d.mechanic.hear,
        inCover = L.cover.some((c) => Math.hypot(px - c.c.x, pz - c.c.z) < c.c.r) || FEAR.deaf(px, pz), // ατμός, ή ο σταθμός που φυσάει
        want = inCover ? 0 : landed ? hear * 1.4 : mv ? hear * (crouchAmt > 0.5 ? 0.2 : 0.25 + 0.75 * mvi.k * mvi.k) : 0; // όσο πιο αργά πατάς, τόσο λιγότερο ακούγεσαι
      L.noise = Math.max(want, L.noise - hear * 1.5 * dt); // ο θόρυβος σβήνει σε λιγότερο από δευτερόλεπτο
      L.cover.forEach((c, k) => KIT.steamTick(c.m, tt + k * 0.7, 0.42));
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
        if (m.move) m.move(m.a);
        else m.leaf.position.y = 1.2 + m.a * 2.6; // η πόρτα σηκώνεται σαν ρολό
        if (m.a >= 1 && !m.stay) m.leaf.visible = false;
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
        if (cur.o.hold) p.mk.children[0].visible = p.mk.children[2].visible = Math.hypot(px - p.x, pz - p.z) > 1.8; // από κοντά μένει μόνο ο δακτύλιος
        if (Math.hypot(px - p.x, pz - p.z) < 1.3) {
          if (cur.o.hold) {
            // θέλει να μείνει εκεί: ο δακτύλιος κλείνει όσο κρατά (γεννήτρια, πάγος στην πόρτα, σήμα)
            p.h = (p.h || 0) + dt;
            p.ring.scale.setScalar(1.45 - 0.95 * Math.min(1, p.h / cur.o.hold));
            if (p.h < cur.o.hold) return;
          }
          p.got = true;
          score += 25;
          if (typeof snd === "function") snd(540, 0.15, "sine", 0.17, 10);
          paintChip();
        }
      });
      if (cur.pts.every((p) => p.got)) {
        if (cur.o.gives) L.keys.add(cur.o.gives);
        L.warm.forEach((w) => w.w.after === cur.o.id && (w.on = true));
        (d.people || []).forEach((q, k) => q.free === cur.o.id && (L.folk[k].visible = false));
        score += 50;
        L.i++;
        L.save();
        if (typeof snd === "function") snd(660, 0.25, "sine", 0.2, 12);
        paintChip();
        if (typeof hud === "function") hud();
      }
    } else {
      // ο στόχος της πίστας κατακτήθηκε: μένει μόνο η έξοδος
      L.exitM.visible = true;
      if (FEAR.outro && Math.hypot(px - d.exit.x, pz - d.exit.z) < 1.6) return void ((L.outro = true), (L.exitM.visible = false), document.documentElement.classList.add("lvOut")); // το τέλος έχει δική του σκηνή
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
        if (typeof snd === "function") snd(880, 0.3, "triangle", 0.2, 20);
        paintChip();
        if (typeof hud === "function") hud();
      }
    });
    L.heals.forEach((q) => {
      if (q.got || hurt < 0.05) return;
      if (Math.hypot(px - q.q.x, pz - q.q.z) < 1.2) {
        q.got = true;
        q.m.visible = false;
        hurt = Math.max(0, hurt - POW.heal(0.3));
        if (typeof snd === "function") snd(500, 0.3, "sine", 0.2, 8);
      }
    });
    // κίνδυνοι: η παγίδα δαγκώνει όποιον την πατήσει (το άλμα την περνά)· ο ατμός καίει όσο φυσάει
    L.haz.forEach((q) => {
      const h = q.h,
        near = Math.hypot(px - h.x, pz - h.z) < h.r;
      q.cool = Math.max(0, q.cool - wd);
      if (h.kind === "vent") {
        const ph = (tt + (h.shift || 0)) % h.period,
          on = ph < h.on,
          soon = ph > h.period - 0.8; // προειδοποίηση: η στήλη αχνοφαίνεται λίγο πριν φυσήξει
        q.col.visible = on || soon;
        if (q.col.visible) KIT.steamTick(q.col, tt, on ? 0.6 : 0.16, on ? 1.6 : 0.5);
        if (on && near && jy < 2) hurt = Math.min(1, hurt + POW.hp(0.35) * wd);
      } else if (near && jy < 0.35 && !q.cool && !POW.stop) {
        hurt = Math.min(1, hurt + POW.hp(0.2));
        q.cool = 2;
        if (typeof snd === "function") snd(140, 0.25, "square", 0.4, -40);
      }
    });

    // ζεστασιά και κρύο
    let warm = false;
    L.warm.forEach((w) => {
      w.fl.visible = w.fl.userData.em.visible = w.on;
      w.li.intensity = w.on ? (1.5 + Math.sin(tt * 9 + w.w.x) * 0.22 + Math.sin(tt * 23) * 0.12) * (0.3 + 0.7 * w.k) : 0; // k: πόσο δυνατή είναι (js/31b-scares.js)
      w.fl.scale.x = w.fl.scale.z = 0.45 + 0.55 * w.k;
      w.fl.scale.y = (1 + Math.sin(tt * 11 + w.w.z) * 0.12 + Math.sin(tt * 27) * 0.05) * (0.3 + 0.7 * w.k);
      w.fl.rotation.y = Math.sin(tt * 1.7 + w.w.x) * 0.12;
      if (w.on && Math.hypot(px - w.w.x, pz - w.w.z) < w.w.r * (0.5 + 0.5 * w.k)) warm = true;
    });
    if (d.mechanic.type === "cold") {
      hurt = warm ? Math.max(0, hurt - POW.heal(d.mechanic.regen || 0.05) * wd) : hurt + (POW.heat() ? 0 : POW.hp(d.mechanic.drain) * FEAR.drain * wd);
      L.cold += ((warm ? 0 : 1) - L.cold) * Math.min(1, dt * 1.5);
      frost.style.opacity = Math.min(0.85, L.cold * (0.25 + hurt * 0.75));
      chip.classList.toggle("warm", warm);
      fireGuide(warm);
    }

    // εχθροί, σκηνές φόβου, φώτα που σβήνουν: js/31b-scares.js
    if (FEAR.on) FEAR.step(dt, px, pz, mv);
    else patrol(wd, px, pz, cur);
    if (hurt >= 0.999) {
      hurt = 1;
      if (typeof hud === "function") hud();
      finish(false);
    }
  };
  // ---- Σκάλες που ενώνουν χώρους (links στο σχέδιο) ----
  // Κάθε χώρος έχει το δικό του πάτωμα. Στη σκάλα ο ήρωας σκαρφαλώνει με την κανονική του κίνηση, στη μέση η εικόνα
  // σκοτεινιάζει ήρεμα, και βγαίνει στον άλλο χώρο, πάλι σκαρφαλώνοντας. a: κάτω, b: πάνω· ry: προς τα πού κοιτά όταν ανεβαίνει.
  const isOpen = (l) => (!l.locked || L.keys.has(l.locked)) && !(l.until && L.objs.findIndex((q) => q.o.id === l.until) < L.i);
  L.linkOpen = isOpen;
  let armed = true,
    lt = 0;
  L.arm = () => (armed = true); // ξαναρχίζει πάνω στη διαδρομή, όπου δεν έχει χώρο να απομακρυνθεί (Αλάσκα)
  function links(dt, px, pz, push) {
    let on = null;
    for (const l of L.d.links)
      for (const k of ["a", "b"]) {
        const r = Math.hypot(px - l[k].x, pz - l[k].z);
        if (r < 1.25 && (!on || r < on.r)) on = { l, k, r };
      }
    if (!on) return void ((armed = true), (lt = 0));
    if (!armed || on.r > 0.62 || !isOpen(on.l) || jy > 0) return void (lt = 0);
    if ((lt += dt) < 0.12) return;
    armed = false;
    lt = 0;
    const up = on.k === "a",
      l = on.l,
      to = up ? l.b : l.a;
    L.ride = { kind: l.kind || "ladder", t: 0, up, l, x0: px, z0: pz, r0: player.rotation.y, to: { x: to.x, z: to.z }, sw: false };
    if (FEAR.climb) FEAR.climb(l, up);
    return true;
  }
  const BACK = 0.95, // από το σκαλοπάτι ως εκεί που πατά όταν βγει πάνω
    mixA = (a, b, k) => a + ad(a, b) * k;
  const e3 = (k) => k * k * (3 - 2 * k),
    seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  function ride(dt) {
    const R = L.ride,
      l = R.l,
      fade = $("fade");
    R.t += dt;
    INT.mv = false;
    crouchAmt += -crouchAmt * Math.min(1, dt * 10);
    MOVE.k = 0;
    if (R.kind !== "ladder") {
      if (FEAR.ride(R, dt)) L.ride = null;
      return;
    }
    const at = (q, off, y, ry) => (PL.set(q.x + Math.sin(ry) * off, y, q.z + Math.cos(ry) * off + OZ), (player.rotation.y = ry)),
      t = R.t,
      A = l.a,
      B = l.b;
    jy = vy = 0;
    if (t < 0.35) {
      // στη θέση του, μπροστά στα σκαλιά
      const k = e3(t / 0.35),
        q = R.up ? [A.x, A.z, A.ry] : [B.x - Math.sin(B.ry) * BACK, B.z - Math.cos(B.ry) * BACK, B.ry];
      PL.set(R.x0 + (q[0] - R.x0) * k, 0, R.z0 + (q[1] - R.z0) * k + OZ);
      player.rotation.y = mixA(R.r0, q[2], k);
    } else if (t < 1.55) {
      climb = true;
      const y = 1.9 * seg(t, 0.35, 1.55);
      R.up ? at(A, 0, y, A.ry) : at(B, -BACK, -y, B.ry);
    } else if (!R.sw) {
      R.sw = true;
      R.up ? at(B, -BACK, -1.75, B.ry) : at(A, 0, 1.5, A.ry);
      camYaw = player.rotation.y;
      cut(300);
      const h = L.d.rooms.find((r) => inR(r, R.to.x, R.to.z, 0));
      if (h && L.area) for (const k in L.area) L.area[k].visible = k === h.area;
      if (h) (L.here = h), L.lit.forEach((q) => (q.l.visible = L.d.near[h.id].has(q.r)));
      if (FEAR.arrive) FEAR.arrive(l, R.up, h);
    } else if (R.up) {
      if (t < 2.65) at(B, -BACK, -1.75 * (1 - seg(t, 1.55, 2.65)), B.ry);
      else {
        climb = false;
        at(B, -BACK * (1 - e3(seg(t, 2.65, 3.05))), 0, B.ry);
      }
    } else if (t < 2.45) at(A, 0, 1.5 * (1 - seg(t, 1.6, 2.45)), A.ry);
    else {
      climb = false;
      player.rotation.y = mixA(A.ry, A.ry + Math.PI, e3(seg(t, 2.45, 2.95)));
      PL.set(A.x - Math.sin(A.ry) * 0.25 * seg(t, 2.45, 2.95), 0, A.z - Math.cos(A.ry) * 0.25 * seg(t, 2.45, 2.95) + OZ);
      camYaw = player.rotation.y;
    }
    const f = t < 1.55 ? seg(t, 1.0, 1.5) : 1 - seg(t, 1.7, 2.3);
    fade.style.transition = "none";
    fade.style.opacity = f;
    if (FEAR.on) FEAR.step(dt, PL.x, PL.z - OZ, false);
    if (t >= (R.up ? 3.05 : 2.95)) {
      L.ride = null;
      climb = false;
      fade.style.opacity = 0;
      fade.style.transition = "";
      if (!R.up) (camYaw = player.rotation.y = A.ry + Math.PI), L.d.links && (armed = false);
      L.save();
    }
  }
  // Σε ποιον χώρο είναι ένα σημείο, και από ποια σκάλα πρέπει να φύγει ο παίκτης για να φτάσει εκεί: το βέλος δείχνει τη σκάλα.
  L.via = (p) => {
    if (!L.d.links || !L.here) return p;
    const area = (x, z) => (at0(x, z) || {}).area,
      to = area(p.x, p.z - OZ),
      me = L.here.area;
    if (!to || to === me) return p;
    const Q = [[me, null]],
      was = new Set([me]);
    while (Q.length) {
      const [a, first] = Q.shift();
      if (a === to) return first ? { x: first.x, z: first.z + OZ, y: 0, ic: first.ic || "🪜", link: true } : p;
      for (const l of L.d.links) {
        if (!isOpen(l)) continue;
        for (const [s, e] of [[l.a, l.b], [l.b, l.a]]) {
          const n = area(e.x, e.z);
          if (area(s.x, s.z) === a && !was.has(n)) was.add(n), Q.push([n, first || s]);
        }
      }
    }
    return p;
  };
  // Οι απλοί εχθροί, για πίστα χωρίς δικές της σκηνές φόβου (FEAR.on): περιπολία και κυνήγι.
  function patrol(dt, px, pz, cur) {
    const d = L.d;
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
      if (dp < 1.1 && jy < 1 && !f.cool && !POW.safe(f.g)) {
        hurt = Math.min(1, hurt + POW.hp(0.25));
        if (hurt >= 0.999) CAUGHT.by(f.g);
        f.cool = 5;
        f.chase = 0;
        if (typeof snd === "function") snd(55, 0.7, "sawtooth", 0.5, -30);
      }
    });
  }
  L.keys = new Set();
  L.cold = 0;

  // ---- Συνέχεια από εκεί που έμεινε ο παίκτης ----
  // Κάθε πίστα κρατά στη συσκευή μια εικόνα της στιγμής: στόχους, κλειδιά, πόρτες, αστέρια, ζωή, πόντους και θέση
  // (localStorage "sg_lv", χωριστά για κάθε παίκτη). Τη γράφει το js/14b-players.js κάθε 4 δευτερόλεπτα, στο Home
  // και όταν η εφαρμογή πάει στο παρασκήνιο. Σβήνει με τη νίκη ή με το «από την αρχή».
  const SV = "sg_lv",
    all = () => {
      try {
        return JSON.parse(localStorage.getItem(SV)) || {};
      } catch (e) {
        return {};
      }
    },
    write = (id, s) => {
      const a = all();
      if (s) a[id] = s;
      else delete a[id];
      try {
        localStorage.setItem(SV, JSON.stringify(a));
      } catch (e) {}
    },
    bits = (A) => A.map((q) => (q.got ? 1 : 0)).join(""),
    pct = (n) => Math.round((100 * n) / L.objs.reduce((k, q) => k + q.pts.length, 1)); // το ένα είναι η έξοδος
  L.saved = (id) => all()[id] || null;
  L.forget = (id) => write(id, null);
  // το ποσοστό αυτής της στιγμής, αν είναι το καλύτερο ως τώρα
  const top = () => PLAYERS.pct(L.id, pct(L.objs.reduce((k, q) => k + q.pts.filter((p) => p.got).length, 0)));
  L.save = () => {
    if (!L.on || L.won || hurt >= 0.999) return;
    const cur = L.objs[L.i],
      at = L.ride ? L.ride.to : { x: PL.x, z: PL.z - OZ };
    top();
    write(L.id, {
      v: 2, // από τότε που η έξοδος απέκτησε κυνηγητό
      fl: FEAR.fails,
      n: L.objs.length,
      i: L.i,
      got: cur ? bits(cur.pts) : "",
      keys: [...L.keys],
      open: [...L.open],
      st: bits(L.stars),
      he: bits(L.heals),
      hurt: +hurt.toFixed(3),
      score,
      t: Math.round(performance.now() - tStart),
      x: +at.x.toFixed(2),
      z: +at.z.toFixed(2),
      yaw: +camYaw.toFixed(3),
      pc: pct(L.objs.reduce((k, q) => k + q.pts.filter((p) => p.got).length, 0)),
      ex: FEAR.extra ? FEAR.extra() : undefined, // κάτι δικό της (Σιβηρία: πόσος χρόνος μένει)
    });
  };
  // Έχασε: οι πόντοι μηδενίζονται, το κεφάλαιο μένει, όπως στον Πόλο. Ξαναρχίζει εκεί όπου τελείωσε το προηγούμενο.
  const checkpoint = () => {
    // Το κυνηγητό του τέλους έχει δικό του σημείο: δεν ξαναπαίζεται όλο το κεφάλαιο.
    const end = L.i >= L.objs.length,
      ch = (L.objs[L.i] || L.objs[L.objs.length - 1]).ch,
      i = end ? L.objs.length : Math.max(L.objs.findIndex((q) => q.ch === ch), L.objs.reduce((m, q, k) => (q.o.again && k <= L.i ? k : m), 0)), // again στο σχέδιο: δικό του σημείο επιστροφής (Αλάσκα)
      before = L.objs.slice(0, i),
      keys = before.map((q) => q.o.gives).filter(Boolean),
      at = i ? before[i - 1].pts[0] : L.d.spawn;
    if (!i && !L.stars.some((q) => q.got)) return L.forget(L.id);
    write(L.id, {
      v: 2,
      fl: FEAR.fails + 1, // όποιος χάνει ξανά στο ίδιο σημείο παίρνει λίγο περισσότερο χρόνο
      n: L.objs.length,
      i,
      got: "",
      keys,
      open: [...L.open].filter((k) => keys.includes(k)),
      st: bits(L.stars),
      he: "",
      hurt: 0,
      score: 0,
      t: 0,
      x: at.x,
      z: at.z,
      yaw: Math.PI,
      pc: pct(before.reduce((k, q) => k + q.pts.length, 0)),
    });
  };
  const load = (s) => {
    if (s.n !== L.objs.length || !(s.i >= 0 && s.i <= s.n)) return; // το σχέδιο της πίστας άλλαξε από τότε
    const done = L.objs.slice(0, s.i).map((q) => q.o.id),
      mark = (A, b) => A.forEach((q, k) => b[k] === "1" && ((q.got = true), q.m && (q.m.visible = false)));
    L.i = s.i;
    L.keys = new Set(s.keys.concat(L.objs.slice(0, s.i).map((q) => q.o.gives).filter(Boolean))); // και όσα κλειδιά μπήκαν στο σχέδιο αργότερα
    L.open = new Set(s.open);
    L.objs.forEach((q, k) => q.pts.forEach((p) => (p.got = k < s.i)));
    if (L.objs[s.i]) mark(L.objs[s.i].pts, s.got);
    mark(L.stars, s.st);
    mark(L.heals, s.he);
    L.warm.forEach((w) => (w.on = !w.w.after || done.includes(w.w.after)));
    (L.d.people || []).forEach((q, k) => done.includes(q.free) && (L.folk[k].visible = false));
    L.doorM.forEach((m) => L.open.has(m.o.locked) && ((m.a = 1), m.stay ? m.move(1) : (m.leaf.visible = m.lock.visible = false)));
    hurt = Math.min(0.85, s.hurt);
    score = s.score;
    tStart = performance.now() - s.t;
    // παλιά αποθήκευση μετά τον τελευταίο στόχο: η έξοδος άλλαξε θέση, ξεκινά από τον στόχο
    const p = s.i === s.n && !s.v ? L.objs[s.n - 1].pts[0] : s;
    if (walk(p.x, p.z, BODY)) PL.set(p.x, 0, p.z + OZ);
    camYaw = player.rotation.y = s.yaw;
    paintChip();
    hud();
  };
  const apart = (s) => {
    // οι εχθροί ξεκινούν από το πιο μακρινό σημείο της περιπολίας τους, και για λίγο δεν κυνηγούν
    L.foes.forEach((f) => {
      const far = (q) => Math.hypot(q[0] - s.x, q[1] - s.z);
      f.pi = f.e.patrol.reduce((b, q, k) => (far(q) > far(f.e.patrol[b]) ? k : b), 0);
      f.g.position.set(f.e.patrol[f.pi][0], 0, f.e.patrol[f.pi][1] + OZ);
      f.cool = 3;
    });
  };
  const st0 = L.start;
  L.start = async function (id, s) {
    L.keys = new Set();
    L.cold = 0;
    await st0(id);
    if (s) load(s);
    FEAR.ready(s);
    if (s && !FEAR.on) apart(s);
    try {
      localStorage.setItem("sg_at", id);
    } catch (e) {}
    cut(700); // η κάμερα είναι ήδη πίσω του, δεν ταξιδεύει ως εκεί μέσα από τους τοίχους
  };
  // Η κάμερα δεν βγαίνει έξω από τους τοίχους: πλησιάζει τον παίκτη μέχρι να χωρέσει.
  L.cam = function (want) {
    const top = (L.here && L.here.h) || WH;
    if (L.ride || L.eye) return void (L.eye ? L.eye(want) : L.ride.cam && L.ride.cam(want)); // eye: κάδρο που το ορίζει η σκηνή
    for (let q = 0; q < 12 && !(L.d.rooms.some((r) => inR(r, want.x, want.z - OZ, L.d.mechanic.type === "dark" ? 0.62 : 0.25)) || doorAt(want.x, want.z - OZ, 0.8)); q++) {
      want.x = PL.x + (want.x - PL.x) * 0.78;
      want.z = PL.z + (want.z - PL.z) * 0.78;
    }
    want.y = Math.min(want.y + 0.45 * (L.zoom || 0), top - 0.3 + 0.3 * (L.zoom || 0));
    // λίγο πιο κοντά και πιο ψηλά, όταν η πίστα θέλει να δείξει κάτι στα πόδια του
    if (L.zoom > 0.001) (want.x += (PL.x - want.x) * 0.22 * L.zoom), (want.z += (PL.z - want.z) * 0.22 * L.zoom);
    if (FEAR.cam) FEAR.cam(want);
  };

  // ---- Οθόνη τέλους: εικόνες αντί για την ιστορία του Πόλου ----
  const f0 = finish;
  finish = function (win) {
    const lv = L.on && typeof LV !== "undefined" ? LV.get(L.id) : null,
      r = f0.apply(this, arguments);
    fireEl.style.display = "none";
    document.documentElement.classList.remove("lvOut");
    if (!lv) return r;
    FEAR.quiet();
    const nx = LV.list[lv.order + 1],
      got = L.stars.filter((q) => q.got).length;
    if (win && typeof PLAYERS !== "undefined" && PLAYERS.stars) PLAYERS.stars(lv.id, got);
    if (win) L.forget(lv.id);
    else top(), checkpoint();
    $("ov").classList.toggle("lost", !win);
    $("ot").innerHTML = ICONS.html(win ? lv.goal[0] + " ✓" : hurt >= 0.999 && L.d.mechanic.type === "cold" && !CAUGHT.on ? "❄️" : FEAR.lost || "💀");
    $("op").innerHTML = ICONS.html(
      "<span>★ " + score + "</span><span>" + (POW.marked(lv.id) ? "⚡🏆 " + (LV.rec(lv.id).pb || 0) : "🏆 " + LV.rec(lv.id).best) + "</span>" +
        (L.stars.length ? "<span>" + "⭐".repeat(got) + "☆".repeat(L.stars.length - got) + "</span>" : "") +
        (win && nx ? "<span class=\"lvEnd\"><span class=\"lvNext\">🔓 " + nx.goal[0] + "</span></span>" : ""),
    );
    $("go").innerHTML = ICONS.html(win ? "▶" : "↺") + (win ? "Continue" : "Retry"); // τα κουμπιά κρατούν τις λέξεις τους
    $("go").onclick = ((old) => () => {
      $("go").onclick = old;
      $("ov").style.display = "none";
      // αν έχασε, ξανά από την αρχή του κεφαλαίου· αν κέρδισε, πίσω στον χάρτη για την επόμενη
      if (win) return LV.next(lv.id);
      const id = L.id;
      L.stop();
      LV.cur = id;
      hurt = 0;
      old(); // το κανονικό ξεκίνημα του παιχνιδιού· μόλις «τρέξει», η πίστα παίρνει πάλι τη θέση του
      const t = setInterval(() => {
        if (state !== "play") return;
        clearInterval(t);
        L.start(id, L.saved(id)).catch((e) => console.error(e));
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
  const t0 = tryClimb; // στις πίστες οι σκάλες δουλεύουν μόνες τους (links)
  tryClimb = function () {
    if (L.on) return; // στις πίστες δεν υπάρχει (ακόμη) σκαρφάλωμα
    return t0.apply(this, arguments);
  };
  // Ξεκίνημα από τον χάρτη: το παιχνίδι ξεκινά κανονικά και, μόλις «τρέξει», η πίστα παίρνει τη θέση του.
  // cont: συνέχεια από εκεί που έμεινε. Αν περιμένει παγωμένη πίσω από την αρχική, απλώς ξεπαγώνει.
  L.play = function (id, cont) {
    if (typeof window.SG_START !== "function") return;
    if (cont && window.SG_HELD() === id) return window.SG_WAKE();
    const s = cont ? L.saved(id) : null;
    if (!cont) L.forget(id), REW.fresh(id);
    window.SG_START(id);
    const t = setInterval(() => {
      if (state !== "play") return;
      clearInterval(t);
      L.start(id, s).catch(() => location.reload());
    }, 120);
  };
  return L;
})();
