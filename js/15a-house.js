// Το σπίτι του Στρατηγού, όπως φαίνεται απ' έξω στην εισαγωγή: παλιό ξύλινο αρχοντικό με πύργο,
// απότομη χιονισμένη στέγη, βεράντα, καρφωμένα παράθυρα, μια σκιά σε φωτισμένο παράθυρο, γυμνά
// δέντρα και ταφόπλακες στην αυλή.
//
// Φτιάχνεται ολόκληρο από τον κώδικα, με τις υφές που υπάρχουν ήδη στο assets/textures (παλιό ξύλο,
// πέτρα). Η πρόσοψη μένει στο z = 125 και η πόρτα στο κέντρο, όπως τα περιμένει το js/15-intro.js.
//   introHouse(NP, lcv)  χτίζει το σπίτι μέσα στην ομάδα NP
//   houseTick(t)         τρεμοπαίζει τα φώτα (καλείται σε κάθε καρέ της εισαγωγής)
const HOUSE = { flick: [], red: null, floor: 0.35, a: 0, gy: 0, leaf: [], solid: [] };
// Ύψος του δαπέδου κάτω από τον παίκτη κοντά στο σπίτι: σκαλί, βεράντα, κατώφλι.
function porchH(x, z) {
  if (Math.abs(x) < 3.2 && z > 122.4 && z < 129) return HOUSE.floor;
  if (Math.abs(x) < 2.6 && z > 121.9 && z <= 122.4) return 0.2;
  return 0;
}
// Απόλυτο ύψος του εδάφους: χιόνι έξω, σταθερό δάπεδο στη βεράντα και μέσα.
function groundAt(x, z) {
  const p = porchH(x, z);
  return p > 0 ? p : SNH(x, z);
}
// Η πόρτα: `want` 0 = κλειστή, 1 = ανοιχτή. Ανοίγει προς τα μέσα τρίζοντας και κλείνει με γδούπο.
function houseDoor(want, dt) {
  const was = HOUSE.a;
  HOUSE.a += (want - HOUSE.a) * Math.min(1, dt * (want ? 3 : 2.6));
  if (want && was < 0.03 && !HOUSE.creak) {
    HOUSE.creak = true;
    snd(190, 1.1, "sawtooth", 0.1, 120);
    snd(96, 1.3, "square", 0.05, 70);
    setTimeout(() => snd(240, 0.5, "sawtooth", 0.07, -90), 500);
  }
  if (!want && HOUSE.creak && HOUSE.a < 0.06) {
    HOUSE.creak = false;
    HOUSE.a = 0;
    noise(0.22, 0.55);
    snd(58, 0.35, "sine", 0.5, -25);
  }
  HOUSE.leaf.forEach((g, i) => (g.rotation.y = (i ? 1 : -1) * 1.45 * HOUSE.a));
}
function introHouse(NP, lcv) {
  const tex = (name, rx, ry, lift, base) => {
    const m = new THREE.MeshStandardMaterial({ color: dim(base), roughness: 0.9, metalness: 0.02 });
    if (typeof useTex === "function") useTex(m, name, rx, ry, lift);
    return m;
  };
  const WOOD = tex("floor", 5, 3, 0.3, 0x2a2420), // σανίδες της πρόσοψης
    WOOD2 = tex("floor", 1.4, 5, 0.24, 0x221d1a), // πύργος
    TRIM = new THREE.MeshStandardMaterial({ color: 0x040303, roughness: 0.85 }),
    ROOF = tex("floor", 0.35, 0.35, 0.1, 0x0c0d10),
    STONE = tex("prison_wall", 5, 0.5, 0.3, 0x2c2c2c),
    STONE2 = tex("prison_wall", 0.6, 2.2, 0.32, 0x2a2a2a),
    SNOW = new THREE.MeshStandardMaterial({ color: 0x9aa6ba, roughness: 0.95 }),
    DARK = new THREE.MeshBasicMaterial({ color: 0x030304 }),
    BARK = new THREE.MeshStandardMaterial({ color: 0x0e0b0a, roughness: 1 }),
    // λερωμένος σοβάς/πέτρα για τα νεοκλασικά πλαίσια
    PLAST = tex("room_wall", 0.5, 0.5, 0.42, 0x34322e);
  const add = (geo, m, x, y, z, rx, ry, rz) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
    NP.add(o);
    return o;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // Τριγωνικό πρίσμα (δίρριχτη στέγη): πλάτος κατά x, βάθος κατά z, ύψος κορυφής h.
  const prism = (len, depth, h) => {
    const s = new THREE.Shape();
    s.moveTo(-depth / 2, 0);
    s.lineTo(depth / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
    g.translate(0, 0, -len / 2);
    g.rotateY(Math.PI / 2);
    return g;
  };
  const ZF = 125, // πρόσοψη
    ZC = 130;

  // --- κυρίως σπίτι: πέτρινη βάση, δύο όροφοι, απότομη στέγη με χιόνι ---
  // Η πέτρινη βάση είναι κι αυτή σε κομμάτια: αν ήταν ενιαία, θα γέμιζε τον διάδρομο της εισόδου ως
  // το 1,1 m και ο ήρωας θα φαινόταν βουλιαγμένος ως τους μηρούς.
  [-1, 1].forEach((s) => add(box(7, 1.1, 10.5), STONE, s * 4.75, 0.55, ZC));
  add(box(2.5, 1.1, 3.85), STONE, 0, 0.55, ZC + 3.325);
  // Ο κύριος όγκος είναι σε κομμάτια, ώστε πίσω από την πόρτα να υπάρχει πραγματικό άνοιγμα:
  // αριστερά, δεξιά, πάνω από την είσοδο, και πίσω από τον διάδρομο της εισόδου.
  [-1, 1].forEach((s) => add(box(6.75, 9, 10), WOOD, s * 4.625, 4.5, ZC));
  add(box(2.5, 4.4, 10), WOOD, 0, 6.8, ZC);
  add(box(2.5, 4.6, 3.6), WOOD, 0, 2.3, ZC + 3.2);
  // Ο διάδρομος της εισόδου, που φαίνεται όταν ανοίγει η πόρτα: ζεστό φως, κόκκινο χαλί, σκάλα που
  // ανεβαίνει, κηροπήγια και ένα πορτρέτο στο βάθος. Πρέπει να τραβάει τον παίκτη μέσα.
  {
    const Y0 = HOUSE.floor,
      RUG = new THREE.MeshStandardMaterial({ color: 0x5a0a10, roughness: 0.95 }),
      FLOOR = tex("floor", 1, 3, 0.5, 0x2a1c12),
      STEP = tex("floor", 1, 0.3, 0.42, 0x24170f),
      GOLDM = new THREE.MeshStandardMaterial({ color: 0x8a6a1e, roughness: 0.4, metalness: 0.8 }),
      FLAME = new THREE.MeshBasicMaterial({ color: 0xffc060 });
    add(box(2.5, 0.1, 6.4), FLOOR, 0, Y0 - 0.05, ZF + 3.2);
    add(box(1.3, 0.02, 3.6), RUG, 0, Y0 + 0.01, ZF + 1.9);
    // σκάλα προς το βάθος, με το χαλί να συνεχίζει πάνω της
    for (let i = 0; i < 7; i++) {
      add(box(2.4, 0.24, 0.42), STEP, 0, Y0 + 0.12 + i * 0.24, ZF + 3.6 + i * 0.4);
      add(box(1.3, 0.02, 0.42), RUG, 0, Y0 + 0.25 + i * 0.24, ZF + 3.6 + i * 0.4);
      add(box(2.4, i * 0.24 + 0.01, 0.42), STEP, 0, Y0 + (i * 0.24) / 2, ZF + 3.6 + i * 0.4);
    }
    // κουπαστές
    [-1, 1].forEach((sd) => {
      add(box(0.08, 0.08, 3.4), GOLDM, sd * 1.12, Y0 + 1.75, ZF + 4.9, -0.54, 0, 0);
      for (let i = 0; i < 7; i += 2)
        add(box(0.06, 0.9, 0.06), GOLDM, sd * 1.12, Y0 + 0.7 + i * 0.24, ZF + 3.6 + i * 0.4);
    });
    // πορτρέτο στο πλατύσκαλο: χρυσή κορνίζα, σκοτεινή μορφή, δύο μάτια που φέγγουν αχνά
    add(box(1.3, 1.7, 0.08), GOLDM, 0, Y0 + 3.2, ZC + 1.35);
    add(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ color: 0x1a0d0a }), 0, Y0 + 3.2, ZC + 1.3, 0, Math.PI, 0);
    add(new THREE.CircleGeometry(0.26, 16), DARK, 0, Y0 + 3.45, ZC + 1.29, 0, Math.PI, 0);
    add(new THREE.PlaneGeometry(0.8, 0.8), DARK, 0, Y0 + 2.86, ZC + 1.29, 0, Math.PI, 0);
    const pe = new THREE.MeshBasicMaterial({ color: 0xb01810 });
    HOUSE.flick.push({ m: pe, c: new THREE.Color(0xb01810), ph: 7 });
    [-1, 1].forEach((sd) => add(new THREE.CircleGeometry(0.025, 8), pe, sd * 0.08, Y0 + 3.48, ZC + 1.28, 0, Math.PI, 0));
    // κηροπήγια στους τοίχους και πολυέλαιος
    [1.4, 3.0].forEach((dz) =>
      [-1, 1].forEach((sd) => {
        add(box(0.06, 0.3, 0.06), GOLDM, sd * 1.18, Y0 + 2.0, ZF + dz);
        add(new THREE.SphereGeometry(0.05, 8, 6), FLAME, sd * 1.18, Y0 + 2.22, ZF + dz).scale.y = 1.7;
      }),
    );
    add(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), GOLDM, 0, Y0 + 3.9, ZF + 2);
    add(new THREE.TorusGeometry(0.32, 0.025, 6, 18), GOLDM, 0, Y0 + 3.5, ZF + 2, Math.PI / 2, 0, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      add(new THREE.SphereGeometry(0.04, 8, 6), FLAME, Math.cos(a) * 0.32, Y0 + 3.6, ZF + 2 + Math.sin(a) * 0.32).scale.y = 1.7;
    }
    HOUSE.flick.push({ m: FLAME, c: new THREE.Color(0xffc060), ph: 1 });
    const hl = new THREE.PointLight(0xffa850, 1.6, 9, 1.6);
    hl.position.set(0, Y0 + 3.2, ZF + 2);
    NP.add(hl);
    HOUSE.hallL = hl;
  }
  add(box(16.3, 0.25, 10.3), TRIM, 0, 4.6, ZC); // ζωνάρι ανάμεσα στους ορόφους
  add(prism(17.6, 12, 6.2), ROOF, 0, 9, ZC);
  add(prism(16.6, 8.2, 4.3), SNOW, 0, 11.25, ZC); // το χιόνι κάθεται ψηλά, οι άκρες μένουν σκούρες
  [-1, 1].forEach((s) => {
    const sh = new THREE.Shape();
    sh.moveTo(-5, 0);
    sh.lineTo(5, 0);
    sh.lineTo(0, 5.15);
    sh.closePath();
    add(new THREE.ShapeGeometry(sh), WOOD, s * 8.02, 9, ZC, 0, (s * Math.PI) / 2, 0);
  });
  // γωνιακά δοκάρια
  [-8, 8].forEach((x) => add(box(0.35, 9, 0.35), TRIM, x, 4.5, ZF - 0.02));

  // --- πύργος αριστερά ---
  const TX0 = -8.6;
  add(box(4.9, 1.1, 4.9), STONE, TX0, 0.55, ZF + 2.2);
  add(box(4.4, 15.5, 4.4), WOOD2, TX0, 7.75, ZF + 2.2);
  add(box(5, 0.3, 5), TRIM, TX0, 15.5, ZF + 2.2);
  const tr = add(new THREE.ConeGeometry(3.9, 7, 4), ROOF, TX0, 19.1, ZF + 2.2, 0, Math.PI / 4, 0);
  tr.scale.z = 1;
  add(new THREE.ConeGeometry(2.2, 4, 4), SNOW, TX0, 20.85, ZF + 2.2, 0, Math.PI / 4, 0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 5), TRIM, TX0, 23.6, ZF + 2.2); // αλεξικέραυνο

  // --- καμινάδα, λίγο γερμένη ---
  add(box(1.5, 6.5, 1.5), STONE2, 5.2, 13.2, ZC + 1.5, 0, 0, -0.05);
  add(box(1.8, 0.3, 1.8), TRIM, 5.36, 16.5, ZC + 1.5, 0, 0, -0.05);
  add(box(1.7, 0.2, 1.7), SNOW, 5.37, 16.75, ZC + 1.5, 0, 0, -0.05);

  // --- παράθυρα ---
  // lit: χρώμα φωτός ή null για σκοτεινό· boards: καρφωμένες σανίδες· fig: σκιά ανθρώπου
  // Νεοκλασικό παράθυρο παλιού αρχοντικού: ψηλό, με τοξωτή κορυφή, πέτρινο πλαίσιο με παραστάδες,
  // «κλειδί» στην κορυφή του τόξου και περβάζι πάνω σε φουρούσια.
  const win = (x, y, w, h, lit, boards, fig, z) => {
    z = z == null ? ZF : z;
    const gm = lit ? new THREE.MeshBasicMaterial({ color: lit }) : DARK,
      top = y + h / 2,
      r = w / 2;
    if (lit) HOUSE.flick.push({ m: gm, c: new THREE.Color(lit), ph: Math.random() * 9 });
    // πέτρινο πλαίσιο πίσω από το άνοιγμα και παραστάδες δεξιά-αριστερά
    add(box(w + 0.9, h + 0.3, 0.14), PLAST, x, y, z - 0.02);
    [-1, 1].forEach((s) => {
      add(box(0.24, h + 0.1, 0.24), PLAST, x + s * (r + 0.3), y, z - 0.1);
      add(box(0.34, 0.16, 0.3), PLAST, x + s * (r + 0.3), top + 0.02, z - 0.12);
      add(box(0.34, 0.2, 0.3), PLAST, x + s * (r + 0.3), y - h / 2 + 0.05, z - 0.12);
    });
    // τζάμι: ορθογώνιο και από πάνω μισός κύκλος
    add(new THREE.PlaneGeometry(w, h), gm, x, y, z - 0.13, 0, Math.PI, 0);
    add(new THREE.CircleGeometry(r, 20, 0, Math.PI), gm, x, top, z - 0.13, 0, Math.PI, 0);
    // τόξο και κλειδί
    add(new THREE.TorusGeometry(r + 0.14, 0.13, 6, 18, Math.PI), PLAST, x, top, z - 0.1);
    add(box(0.26, 0.42, 0.3), PLAST, x, top + r + 0.2, z - 0.12);
    // καΐτια: κάθετο, οριζόντιο, και ακτίνες στο τόξο
    add(box(0.08, h, 0.06), TRIM, x, y, z - 0.15);
    add(box(w, 0.08, 0.06), TRIM, x, y + h * 0.12, z - 0.15);
    add(box(w, 0.1, 0.06), TRIM, x, top, z - 0.15);
    [-0.9, 0, 0.9].forEach((a) =>
      add(box(0.06, r, 0.05), TRIM, x + Math.sin(a) * r * 0.5, top + Math.cos(a) * r * 0.5, z - 0.15, 0, 0, -a),
    );
    // περβάζι με χιόνι, πάνω σε δύο φουρούσια
    add(box(w + 1.1, 0.16, 0.5), PLAST, x, y - h / 2 - 0.2, z - 0.2);
    add(box(w + 1.0, 0.1, 0.44), SNOW, x, y - h / 2 - 0.08, z - 0.22);
    [-1, 1].forEach((s) => add(box(0.18, 0.34, 0.3), PLAST, x + s * (r + 0.1), y - h / 2 - 0.44, z - 0.14));
    if (fig) {
      // ακίνητη σκιά πίσω από το τζάμι: κεφάλι, ώμοι, κορμός
      add(new THREE.CircleGeometry(0.2, 14), DARK, x + 0.15, y + 0.25, z - 0.14, 0, Math.PI, 0);
      add(new THREE.PlaneGeometry(0.75, 1.3), DARK, x + 0.15, y - h / 2 + 0.65, z - 0.14, 0, Math.PI, 0);
      add(new THREE.PlaneGeometry(0.16, 0.2), DARK, x + 0.15, y + 0.02, z - 0.14, 0, Math.PI, 0);
    }
    if (boards)
      [-0.32, 0.05, 0.36].forEach((k, i) =>
        add(
          box(w + 0.7, 0.26, 0.06),
          WOOD2,
          x + (i - 1) * 0.06,
          y + k * h,
          z - 0.22,
          0,
          0,
          [0.14, -0.2, 0.09][i],
        ),
      );
    else
      [-1, 1].forEach((s) =>
        // παντζούρια· το ένα κρέμεται στραβά
        add(
          box(w * 0.48, h, 0.07),
          TRIM,
          x + s * (w * 0.76 + 0.42),
          y - (s > 0 && fig ? 0.25 : 0),
          z - 0.08,
          0,
          0,
          s > 0 && fig ? -0.16 : 0,
        ),
      );
  };
  win(-4.6, 2.6, 1.6, 2.8, 0x33260c, false, false); // ισόγειο αριστερά: θαμπό φως
  win(4.6, 2.6, 1.6, 2.8, null, true, false); // ισόγειο δεξιά: καρφωμένο
  win(-4.2, 6.9, 1.4, 2.4, null, true, false); // όροφος αριστερά: καρφωμένο
  win(0, 6.9, 1.6, 2.6, 0x353c26, false, true); // όροφος κέντρο: φως και σκιά
  win(4.6, 6.9, 1.4, 2.4, null, false, false); // όροφος δεξιά: σκοτεινό
  win(TX0, 5.2, 1.1, 2.6, null, false, false, ZF); // πύργος χαμηλά
  win(TX0, 12.6, 1.1, 2.4, 0x8a1a12, false, false, ZF); // πύργος ψηλά: κόκκινο
  // στρογγυλός φεγγίτης στο αέτωμα της σοφίτας, με κόκκινο φως από μέσα
  {
    const m = new THREE.MeshBasicMaterial({ color: 0xb01810 });
    HOUSE.red = m;
    add(box(3.4, 3.2, 0.3), WOOD, 0, 11.4, ZF + 1.6);
    add(prism(0.3, 3.9, 1.9), ROOF, 0, 13, ZF + 1.6, 0, Math.PI / 2, 0);
    add(new THREE.TorusGeometry(0.62, 0.1, 8, 20), TRIM, 0, 11.6, ZF + 1.42);
    add(new THREE.CircleGeometry(0.62, 20), m, 0, 11.6, ZF + 1.43, 0, Math.PI, 0);
    add(box(0.07, 1.24, 0.05), TRIM, 0, 11.6, ZF + 1.4);
    add(box(1.24, 0.07, 0.05), TRIM, 0, 11.6, ZF + 1.4);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: GLOW,
        color: 0xff2a18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    sp.position.set(0, 11.6, ZF + 1.2);
    sp.scale.set(5, 5, 1);
    NP.add(sp);
    HOUSE.glow = sp;
  }

  // --- είσοδος: παραστάδες με κιονόκρανα, τοξωτός φεγγίτης, δίφυλλη πόρτα που ανοίγει προς τα μέσα ---
  {
    const Y0 = HOUSE.floor, // το δάπεδο της βεράντας
      DH = 3.1,
      spring = Y0 + DH;
    [-1, 1].forEach((s) => {
      add(box(0.42, DH, 0.4), PLAST, s * 1.2, Y0 + DH / 2, ZF - 0.12);
      add(box(0.56, 0.22, 0.52), PLAST, s * 1.2, Y0 + 0.11, ZF - 0.14);
      add(box(0.6, 0.2, 0.54), PLAST, s * 1.2, spring + 0.02, ZF - 0.14);
      add(box(0.5, 0.12, 0.46), PLAST, s * 1.2, spring - 0.2, ZF - 0.13);
    });
    add(new THREE.TorusGeometry(1.08, 0.17, 6, 22, Math.PI), PLAST, 0, spring + 0.1, ZF - 0.1);
    add(box(0.32, 0.5, 0.36), PLAST, 0, spring + 1.25, ZF - 0.14);
    const fm = new THREE.MeshBasicMaterial({ color: 0x3a240c });
    HOUSE.flick.push({ m: fm, c: new THREE.Color(0x3a240c), ph: 5 });
    add(new THREE.CircleGeometry(0.93, 22, 0, Math.PI), fm, 0, spring + 0.1, ZF - 0.02, 0, Math.PI, 0);
    add(box(1.9, 0.12, 0.12), TRIM, 0, spring + 0.08, ZF - 0.06);
    [-1.2, -0.6, 0, 0.6, 1.2].forEach((a) =>
      add(box(0.05, 0.93, 0.05), TRIM, Math.sin(a) * 0.46, spring + 0.1 + Math.cos(a) * 0.46, ZF - 0.05, 0, 0, -a),
    );
    // τα δύο φύλλα: ταμπλάδες, σιδερένιοι μεντεσέδες, ρόπτρο
    const DOOR = tex("floor", 0.5, 1.6, 0.16, 0x090a09), // παλιό, μαυρισμένο ξύλο
      PANEL = tex("floor", 0.4, 0.8, 0.09, 0x050605),
      IRON = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.45, metalness: 0.8 });
    HOUSE.leaf = [-1, 1].map((s) => {
      const g = new THREE.Group(),
        m = (geo, mt, x, y, z) => {
          const o = new THREE.Mesh(geo, mt);
          o.position.set(x, y, z);
          g.add(o);
          return o;
        },
        cx = -s * 0.45; // το φύλλο απλώνεται από τον μεντεσέ προς το κέντρο
      g.position.set(s * 0.9, Y0, ZF - 0.1);
      m(box(0.9, DH, 0.1), DOOR, cx, DH / 2, 0);
      [
        [2.25, 1.2],
        [1.2, 0.6],
        [0.45, 0.6],
      ].forEach((q) => {
        m(box(0.62, q[1], 0.04), PANEL, cx, q[0], -0.06);
        m(box(0.5, q[1] - 0.14, 0.03), DOOR, cx, q[0], -0.085);
      });
      [0.5, 1.55, 2.7].forEach((y) => m(box(0.5, 0.07, 0.03), IRON, -s * 0.25, y, -0.07));
      const k = m(new THREE.TorusGeometry(0.09, 0.02, 6, 14), IRON, -s * 0.74, 1.55, -0.09);
      k.rotation.x = 0.25;
      m(new THREE.SphereGeometry(0.035, 8, 6), IRON, -s * 0.74, 1.66, -0.08);
      NP.add(g);
      return g;
    });
  }

  // --- βεράντα: σκαλιά, κολόνες, στεγάκι με χιόνι ---
  add(box(6.4, 0.35, 2.6), STONE, 0, 0.17, ZF - 1.3);
  add(box(5.2, 0.2, 0.6), STONE, 0, 0.1, ZF - 2.8);
  [-2.7, 2.7].forEach((x) => {
    add(box(0.28, 3.9, 0.28), TRIM, x, 2.1, ZF - 2.3);
    add(box(0.5, 0.2, 0.5), TRIM, x, 3.95, ZF - 2.3);
  });
  add(box(6.6, 0.22, 3), ROOF, 0, 4.45, ZF - 1.4, 0.2, 0, 0);
  add(box(6.2, 0.14, 2.5), SNOW, 0, 4.62, ZF - 1.35, 0.2, 0, 0);
  // κάγκελα της βεράντας, με σπασμένα κομμάτια
  [-1, 1].forEach((s) => {
    add(box(0.1, 0.1, 2.3), TRIM, s * 2.7, 1.2, ZF - 1.15);
    for (let i = 0; i < 5; i++)
      if (!(s > 0 && i === 2))
        add(box(0.07, 1, 0.07), TRIM, s * 2.7, 0.75, ZF - 0.25 - i * 0.48, 0, 0, i === 3 ? 0.18 : 0);
  });
  // φανάρι που κρέμεται πάνω από την πόρτα
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4), TRIM, 0, 3.95, ZF - 1.2);
  {
    const lm = new THREE.MeshBasicMaterial({ color: 0xa85c1a });
    add(box(0.26, 0.34, 0.26), lm, 0, 3.45, ZF - 1.2);
    HOUSE.flick.push({ m: lm, c: new THREE.Color(0xa85c1a), ph: 3 });
    const pl = new THREE.PointLight(0xff9a40, 0.5, 10, 2);
    pl.position.set(0, 3.3, ZF - 1.4);
    NP.add(pl);
    HOUSE.lamp = pl;
  }

  // --- γυμνά δέντρα: κορμός και κλαδιά που διακλαδίζονται ---
  const branch = (p, len, r, depth, seed) => {
    const g = new THREE.Group(),
      m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r, len, 6), BARK);
    m.position.y = len / 2;
    g.add(m);
    p.add(g);
    if (depth > 0)
      for (let i = 0; i < 2 + (depth > 2 ? 1 : 0); i++) {
        const k = Math.sin(seed * 12.9 + i * 78.2 + depth * 3.1) * 43758.5,
          f = k - Math.floor(k),
          c = branch(g, len * (0.62 + f * 0.14), r * 0.58, depth - 1, seed + i * 1.7 + f);
        c.position.y = len * (0.7 + f * 0.3);
        c.rotation.set((f - 0.5) * 1.5, i * 2.3 + f * 3, 0.55 + f * 0.5 * (i % 2 ? 1 : -1));
      }
    return g;
  };
  [
    [-15.5, 121, 4.2, 1],
    [13.5, 124, 3.6, 2.3],
    [17, 133, 4.8, 3.9],
    [-43.4, 79.2, 5.2, 1.3], // μοναχικό ξερό δέντρο στην κορυφή, πίσω από το κλειδί
  ].forEach((t) => {
    HOUSE.solid.push([t[0], t[1], 0.68]);
    const g = branch(NP, t[2], 0.32, 4, t[3]);
    g.position.set(t[0], typeof SNH === "function" ? SNH(t[0], t[1]) - 0.2 : 0, t[1]);
    g.rotation.y = t[3];
  });

  // --- ταφόπλακες και σταυροί στην αυλή, μακριά από το μονοπάτι ---
  [
    [-7.5, 117.5, 0.08, 0],
    [-9.8, 115.6, -0.14, 1],
    [-6.4, 113.8, 0.2, 0],
    [-11.4, 119.2, 0.05, 1],
    [8.2, 116.4, -0.1, 0],
    [10.6, 119, 0.16, 1],
    [-40.6, 81.4, 0.13, 1], // ο σταυρός του κλειδιού
  ].forEach((s) => {
    HOUSE.solid.push([s[0], s[1], 0.66]);
    const y = typeof SNH === "function" ? SNH(s[0], s[1]) : 0,
      g = new THREE.Group();
    g.position.set(s[0], y, s[1]);
    g.rotation.set(0.04, s[2] * 3, s[2]);
    if (s[3]) {
      const a = new THREE.Mesh(box(0.16, 1.5, 0.14), STONE2),
        b = new THREE.Mesh(box(0.8, 0.16, 0.14), STONE2);
      a.position.y = 0.7;
      b.position.y = 1.05;
      g.add(a, b);
    } else {
      const a = new THREE.Mesh(box(0.75, 1.0, 0.16), STONE2),
        b = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.16, 14, 1, false, 0, Math.PI), STONE2);
      a.position.y = 0.45;
      b.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      b.rotation.set(Math.PI / 2, Math.PI / 2, 0);
      b.position.y = 0.95;
      g.add(a, b);
    }
    const sn = new THREE.Mesh(box(0.9, 0.1, 0.5), SNOW);
    sn.position.y = 0.02;
    g.add(sn);
    NP.add(g);
  });
}
// Τα φωτισμένα παράθυρα και το φανάρι τρεμοπαίζουν· το κόκκινο της σοφίτας ανασαίνει αργά.
function houseTick(t) {
  for (const f of HOUSE.flick) {
    const k =
      0.72 +
      0.2 * Math.sin(t * 2.1 + f.ph) +
      0.08 * Math.sin(t * 13 + f.ph * 3) -
      (Math.sin(t * 0.7 + f.ph * 5) > 0.985 ? 0.6 : 0);
    // όταν ο παίκτης ξαναβγεί έξω, όλα τα φώτα του σπιτιού γίνονται κόκκινα
    if (HOUSE.panic) f.m.color.setRGB(0.75 * Math.max(0.15, k), 0.02, 0.02);
    else f.m.color.copy(f.c).multiplyScalar(Math.max(0.08, k));
  }
  if (HOUSE.red) {
    const k = 0.55 + 0.45 * Math.sin(t * 0.9);
    HOUSE.red.color.setRGB(0.69 * k + 0.1, 0.09 * k, 0.06 * k);
    if (HOUSE.glow) HOUSE.glow.material.opacity = 0.25 + 0.6 * k;
  }
  if (HOUSE.hallL) HOUSE.hallL.color.setHex(HOUSE.panic ? 0xff2010 : 0xffa850);
  if (HOUSE.lamp) HOUSE.lamp.intensity = 0.4 + 0.2 * Math.sin(t * 9) * Math.sin(t * 2.3);
}

// Η εξώπορτα όπως φαίνεται από μέσα, στον τοίχο πίσω από το σημείο εκκίνησης του χολ. Περπατώντας
// πάνω της ο παίκτης βγαίνει στην αυλή (frontDoorStep στο js/15-intro.js).
function hallDoor() {
  const g = new THREE.Group(),
    wood = woodM,
    dark = new THREE.MeshStandardMaterial({ map: woodM.map, color: 0x6a5a4e, roughness: 0.5 }),
    stone = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.9 }),
    iron = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.45, metalness: 0.8 }),
    add = (geo, m, x, y, z, rz) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      if (rz) o.rotation.z = rz;
      g.add(o);
      return o;
    },
    B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  useTex(stone, "room_wall", 0.5, 1.2, [0.34, 0.34, 0.33]); // ίδιος λερωμένος σοβάς με την πρόσοψη
  [-1, 1].forEach((s) => {
    add(B(0.9, 3.1, 0.1), wood, s * 0.45, 1.55, 0);
    [2.25, 1.2, 0.45].forEach((y, i) => add(B(0.62, i ? 0.6 : 1.2, 0.04), dark, s * 0.45, y, 0.06));
    add(new THREE.TorusGeometry(0.09, 0.02, 6, 14), iron, s * 0.16, 1.55, 0.09);
    add(B(0.42, 3.1, 0.3), stone, s * 1.2, 1.55, 0.05);
    add(B(0.58, 0.2, 0.4), stone, s * 1.2, 3.12, 0.07);
  });
  add(new THREE.TorusGeometry(1.08, 0.17, 6, 22, Math.PI), stone, 0, 3.2, 0.05);
  add(B(0.32, 0.5, 0.3), stone, 0, 4.35, 0.07);
  add(new THREE.CircleGeometry(0.93, 22, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x0a1226 }), 0, 3.2, 0.02);
  [-1.2, -0.6, 0, 0.6, 1.2].forEach((a) =>
    add(B(0.05, 0.93, 0.05), dark, Math.sin(a) * 0.46, 3.2 + Math.cos(a) * 0.46, 0.04, -a),
  );
  // αχνό φεγγαρόφωτο από τον φεγγίτη, για να ξεχωρίζει η πόρτα μέσα στο σκοτάδι του χολ
  const ml = new THREE.PointLight(0x5878b8, 0.9, 7, 1.5);
  ml.position.set(0, 2.6, 1.2);
  g.add(ml);
  g.position.set(0, IY, 14.72);
  g.rotation.y = Math.PI; // κοιτάζει προς το εσωτερικό του χολ
  scene.add(g);
  HOUSE.hall = g;
}
