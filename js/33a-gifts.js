// Δώρα-έκπληξη: ό,τι έρχεται μετά το τέλος του δρόμου (js/33-road.js). Η οθόνη τους είναι στο js/33b-road-view.js.
//
// Τρία κλειστά κουτιά κρέμονται μέσα στον δρόμο, ένα στο τέλος κάθε τόπου, και μετά τους 18.000 πόντους ένα κάθε 1.500. Μόνο παίζοντας: ούτε χρήματα, ούτε χρόνος που
// τελειώνει, και κανένα κουτί δεν χάνεται. Είναι ακριβώς όσα και τα δώρα που λείπουν από τον παίκτη: όταν ανοίξουν
// όλα, τελείωσαν.
//
// ΜΟΡΦΕΣ. Τα έξι τέρατα κερδίζονται ΜΟΝΟ από εδώ, ποτέ επειδή τους ξέφυγες: έξι κανονικές μορφές και έξι σκοτεινές
// (js/02f-looks.js), δώδεκα χωριστά δώρα. Μαζί τους οι σκοτεινές του General και του Deathbringer (js/02h-mythic.js), που η κανονική
// τους μορφή ανοίγει με πίστα (js/32-rewards.js): δεκατέσσερα μεγάλα δώρα, οκτώ από αυτά Mythic.
// Η σκοτεινή μπορεί να έρθει και πριν από την κανονική, και φοριέται μόνη της.
// Όποιος είχε ανοίξει μια μορφή με τον παλιό κανόνα (p.won) την κρατά, και δεν του ξαναβγαίνει.
// Η μορφή κρατά το μαχαίρι που έχει διαλέξει ο παίκτης. Το εργαλείο του κακού είναι χωριστό δώρο.
//
// ΠΙΘΑΝΟΤΗΤΕΣ. Το chances() δίνει ακέραια ποσοστά ανά σπανιότητα (js/31f-rarity.js), που κάνουν πάντα 100. Τα ΙΔΙΑ νούμερα
// δείχνει η κάρτα και με τα ΙΔΙΑ κληρώνει το draw(): δεν υπάρχει δεύτερος πίνακας πουθενά. Μέσα σε μια βαθμίδα, όσα μένουν
// είναι ισόποσα.
//   Common 60, Legendary 30, Mythic 10. Όποια βαθμίδα τελειώσει, το μερίδιό της μοιράζεται στις άλλες με την ίδια αναλογία
//   σε κάθε κλήρωση, ένα πιο σπάνιο δώρο βγαίνει ΠΑΝΤΑ πιο δύσκολα από κάθε λιγότερο σπάνιο που μένει: όταν μια βαθμίδα έχει
//   πια λίγα μέσα, το ποσοστό της μικραίνει, ώστε το τελευταίο Mythic να μη γίνει πιο εύκολο από ένα Common
//   το πέμπτο κουτί από την τελευταία μορφή τέρατος είναι σίγουρα μορφή: 75 κανονική (Legendary), 25 σκοτεινή (Mythic)
// Ό,τι έχει ήδη ο παίκτης δεν ξαναβγαίνει ποτέ.
//
// Η κλήρωση γίνεται ΜΙΑ φορά και γράφεται πριν αρχίσει η σκηνή του ανοίγματος. Αν κλείσει η σελίδα στη μέση, το κουτί
// φαίνεται ακόμη κλειστό και ανοίγει στο ίδιο ακριβώς δώρο.
//
// Αποθήκευση, στον ενεργό παίκτη: p.road.gf = { got: [κλειδιά με τη σειρά που βγήκαν], at: [από ποιο κουτί βγήκε το καθένα, σε
// πόντους], now: 1 όσο το τελευταίο δεν έχει φανεί,
// tl: [εργαλεία που κράτησε από τον παλιό κανόνα] }. Το κουτί γράφεται με τους πόντους του και όχι με τη σειρά του, ώστε ένα
// καινούργιο κουτί στη μέση του δρόμου να μη μετακινεί ό,τι έχει ήδη ανοιχτεί.
const GIFTS = (() => {
  const SURE = 5, // το πολύ κάθε τόσα κουτιά, μία μορφή
    DARK8 = [...REW.MONS, "santa", "shade"], // όσοι έχουν σκοτεινή εμφάνιση
    MON6 = REW.MONS, // η σειρά τους είναι και η σειρά στα πορτρέτα
    // το εργαλείο κάθε κακού: χωριστό δώρο, η μορφή του έρχεται με το μαχαίρι του Survivor (js/33a1-weapons.js)
    TOOL = { nutcracker: "cleaver", giatros: "syringe", archiereas: "sceptre", chasapis: "hook", thermastis: "tongs", plasma: "claw" },
    POOL = [
      ...MON6.map((k) => ["form", k]),
      ...DARK8.map((k) => ["look", k + "2"]),
      ["pal", "raven"], ["pal", "skull"], ["pal", "spider"],
      ["hat", "crown"], ["hat", "candles"], ["hat", "eye"],
      ["aura", "moths"], ["aura", "ash"], ["aura", "mist"],
      ["altar", "skulls"], ["altar", "roses"],
      ["knife", "bone"], ["knife", "key"],
      ...MON6.map((k) => ["knife", TOOL[k]]),
      ["knife", "shard"], ["knife", "clapper"], ["knife", "sickle"], ["knife", "lantern"],
      ["trail", "eye"],
    ].map((a) => ({ slot: a[0], id: a[1], key: a[0] + "." + a[1], big: a[0] === "form" || a[0] === "look", gift: true })).map((g) => ((g.r = RARITY.of(g)), g)),
    KINDS = [...new Set(POOL.map((g) => g.slot))],
    // Σε πόσους πόντους κρέμεται κάθε κουτί: ο ΜΟΝΟΣ πίνακας. Πρώτα ένα στο τέλος κάθε τόπου, ανάμεσα στα γνωστά δώρα, και
    // μετά ένα κάθε 1.500. Η σειρά πρέπει να ανεβαίνει, και να είναι τόσα όσα και τα δώρα του POOL.
    EARLY = [9250, 13750, 17650],
    AT = POOL.map((_, k) => (k < EARLY.length ? EARLY[k] : 19500 + 1500 * (k - EARLY.length))),
    BOX = AT.map((at, k) => ({ slot: "box", id: "" + k, key: "box." + k, box: k, at }));
  const D = () => {
      const r = ROAD.data(),
        d = (r.gf = r.gf || { got: [], at: [] });
      if (!d.tl) d.tl = tools(d.got);
      return d.at && d.at.length === d.got.length ? d : place(d);
    },
    // Ως τις 29/12 η μορφή ενός κακού κρατούσε και το εργαλείο του. Όποιος την είχε κερδίσει ως τότε, κανονική ή σκοτεινή, κρατά και το
    // εργαλείο: γράφεται ΜΙΑ φορά στο gf.tl, την πρώτη φορά που διαβάζεται ο παίκτης, και δεν ξαναβγαίνει από κουτί. Από εκεί και
    // πέρα η μορφή δεν φέρνει τίποτα μαζί της.
    tools = (got) => MON6.filter((k) => (PLAYERS.cur().won || []).includes(k) || got.includes("form." + k) || got.includes("look." + k + "2")).map((k) => "knife." + TOOL[k]),
    old = () => (ROAD.data().gf || {}).tl || [],
    // Ως τις 28/12 δεν γραφόταν από ποιο κουτί βγήκε το κάθε δώρο: το νιοστό ήταν στους 19.500 + 1.500·ν. Μένει εκεί ακριβώς, και
    // τα τρία πρώτα κουτιά τον περιμένουν κλειστά. Όποιος είχε ανοίξει και τα τελευταία, που δεν υπάρχουν πια, τα βρίσκει στα πρώτα.
    place = (d) => {
      const old = !d.at,
        size = d.got.length + left(d.got).length,
        A = (d.at = (d.at || []).slice(0, d.got.length));
      for (let k = A.length; k < d.got.length; k++) {
        const b = old ? EARLY.length + k : -1;
        A.push(b > 0 && b < size ? AT[b] : AT.find((v) => !A.includes(v)));
      }
      return d;
    },
    of = (k) => POOL.find((g) => g.key === k);

  // ---- Πόσα κουτιά ----
  // Όσα άνοιξε και όσα δώρα του λείπουν ακόμη: κουτί χωρίς δώρο μέσα δεν υπάρχει.
  const size = () => D().got.length + left(D().got).length,
    earned = (pts) => Math.min(size(), AT.filter((v) => v <= pts).length),
    opened = () => D().got.length - (D().now ? 1 : 0),
    owed = () => Math.max(0, earned(ROAD.pts()) - opened()),
    // το δώρο που βγήκε από το κουτί b, αν έχει ανοίξει· και το κουτί ενός δώρου
    inside = (b) => {
      const i = D().at.indexOf(b.at);
      return i >= 0 && i < opened() ? of(D().got[i]) : null;
    },
    whence = (key) => {
      const i = D().got.indexOf(key);
      return i >= 0 && i < opened() ? BOX.find((b) => b.at === D().at[i]) : null;
    },
    // ποιο ανοίγει τώρα: εκείνο που κληρώθηκε και δεν φάνηκε, αλλιώς το πρώτο κλειστό του δρόμου
    turn = () => (D().now ? BOX.find((b) => b.at === D().at[D().got.length - 1]) : BOX.slice(0, size()).find((b) => !D().at.includes(b.at))),
    next = (pts) => BOX.slice(0, size()).find((b) => b.at > pts) || null;

  // ---- Πιθανότητες ----
  const left = (G) => POOL.filter((g) => !G.includes(g.key) && !old().includes(g.key) && !(g.slot === "form" && (PLAYERS.cur().won || []).includes(g.id)));
  // σε πόσα κουτιά το πολύ έρχεται σίγουρα μορφή τέρατος· 1: στο επόμενο, 0: τις έχει όλες
  const sure = (G) => {
    if (!left(G).some((g) => g.big)) return 0;
    let n = 0;
    for (let i = G.length - 1; i >= 0 && !of(G[i]).big; i--) n++;
    return Math.max(1, SURE - n);
  };
  // [{ r: βαθμίδα, items: όσα μπορούν να βγουν τώρα, pc: ακέραιο ποσοστό της βαθμίδας }]· G: όσα έχει ήδη
  const table = (G) => {
    const L = left(G),
      only = sure(G) === 1, // το σίγουρο κουτί: μόνο μορφές τεράτων
      T = [1, 2, 3].map((r) => ({ r, items: L.filter((g) => g.r === r && (!only || g.big)), pc: 0 })),
      on = T.filter((t) => t.items.length),
      sum = on.reduce((k, t) => k + RARITY.ODDS[t.r], 0);
    if (!on.length) return T;
    on.forEach((t) => (t.pc = Math.round((100 * RARITY.ODDS[t.r]) / sum)));
    on[0].pc += 100 - on.reduce((k, t) => k + t.pc, 0);
    // και κάθε δώρο και κάθε βαθμίδα αυστηρά πιο σπάνια από την προηγούμενη· ό,τι κόβεται πάει στην πιο συνηθισμένη
    const each = (t) => t.pc / t.items.length;
    for (let i = 1; i < on.length; i++) while (on[i].pc > 1 && (each(on[i]) >= each(on[i - 1]) || on[i].pc >= on[i - 1].pc)) on[i].pc--, on[0].pc++;
    return T;
  };
  const dice = () => {
    try {
      return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    } catch (e) {
      return Math.random();
    }
  };
  const draw = (G, rnd) => {
    let r = Math.floor(rnd() * 100); // 0 ως 99: κάθε μονάδα του πίνακα είναι ένας λαχνός
    const t = table(G).find((q) => (r -= q.pc) < 0);
    return t && t.items[Math.floor(rnd() * t.items.length)];
  };

  // ---- Άνοιγμα ----
  // Κληρώνει και γράφει, ή δίνει πάλι το δώρο που είχε ήδη κληρωθεί και δεν πρόλαβε να φανεί.
  const open = () => {
      const d = D();
      if (d.now) return of(d.got[d.got.length - 1]);
      if (!owed()) return null;
      const g = draw(d.got, dice);
      if (!g) return null;
      const b = turn();
      d.got.push(g.key);
      d.at.push(b.at);
      d.now = 1;
      ROAD.put();
      return g;
    },
    seen = () => {
      delete D().now;
      ROAD.put();
      REW.paint();
    };
  // δικό του μόνο αφού ανοίξει το κουτί μπροστά του
  // (οι μορφές του παλιού κανόνα είναι στο p.won: τις μετρά το REW.has)
  // Το εργαλείο μιας μορφής που κληρώθηκε πριν από την αλλαγή και δεν έχει φανεί ακόμη περιμένει κι αυτό.
  const shown = () => D().got.slice(0, opened()),
    mine = (key) => shown().includes(key) || (D().tl.includes(key) && tools(shown()).includes(key)),
    has = (key) => LV.test || mine(key);

  // ==== Τα μικρά δώρα πάνω στο παιχνίδι ====
  // Όλα φτιάχνονται εδώ με πράξεις. Κανένα δεν φωτίζει, δεν κρύβει εχθρό και δεν αλλάζει τίποτα στο παιχνίδι.
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    col = (h) => new THREE.Color(h || 0).convertSRGBToLinear();
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) & 0xffff) / 0xffff;
  // Ενώνει κομμάτια [σχήμα, χρώμα, φως] σε ένα· το υλικό είναι κοινό με τις σκοτεινές εμφανίσεις.
  const melt = (parts) => {
    const P = parts.map(([g, c, e]) => ({ g: g.index ? g.toNonIndexed() : g, c: col(c), e: col(e) })),
      n = P.reduce((k, q) => k + q.g.attributes.position.count, 0),
      A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), aGlow: new Float32Array(n * 3) },
      out = new THREE.BufferGeometry();
    let o = 0;
    out.userData.cut = P.map((q) => q.g.attributes.position.count); // πόσες κορυφές έχει κάθε κομμάτι, με τη σειρά
    P.forEach(({ g, c, e }) => {
      A.position.set(g.attributes.position.array, o);
      A.normal.set(g.attributes.normal.array, o);
      for (let i = 0; i < g.attributes.position.count; i++) c.toArray(A.color, o + i * 3), e.toArray(A.aGlow, o + i * 3);
      o += g.attributes.position.array.length;
    });
    for (const k in A) out.setAttribute(k, new THREE.BufferAttribute(A[k], 3));
    return out;
  };
  const geo = {}, // ένα από το καθένα, για αρχική και παιχνίδι μαζί
    piece = (k, make) => {
      const m = new THREE.Mesh((geo[k] = geo[k] || TONES.pet(k, melt(make()))), LOOKS.trim(false));
      m.castShadow = true;
      m.frustumCulled = false;
      m.userData.dyn = true;
      m.userData.nm = k;
      return m;
    },
    ball = (r, x, y, z, sx, sy, sz, d) => new THREE.SphereGeometry(r, d || 12, Math.round((d || 12) * 0.7)).scale(sx || 1, sy || 1, sz || 1).translate(x, y, z),
    // κώνος ή κύλινδρος από το a ως το b
    rod = (a, b, r0, r1, n) => {
      const d = b.clone().sub(a),
        g = new THREE.CylinderGeometry(r1, r0, d.length(), n || 6);
      return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)));
    },
    hoop = (r, w, y) => new THREE.TorusGeometry(r, w, 7, 28).rotateX(Math.PI / 2).translate(0, y, 0);
  // κρανίο ύψους 1 περίπου, κοιτάζει προς το +z· g: φως μέσα στις κόγχες
  const skull = (g, s, m) => {
    const bone = 0xa89a7a,
      L = [
        [ball(0.42, 0, 0.12, -0.06, 0.92, 0.95, 1.08, 16), bone],
        [ball(0.24, 0, -0.16, 0.2, 1.05, 0.9, 0.9), bone],
        [new THREE.BoxGeometry(0.34, 0.1, 0.26).translate(0, -0.4, 0.17), 0x8f8161],
        [ball(0.13, -0.155, 0.02, 0.31, 1, 0.95, 0.7), 0x080404],
        [ball(0.13, 0.155, 0.02, 0.31, 1, 0.95, 0.7), 0x080404],
        [new THREE.ConeGeometry(0.055, 0.12, 3).translate(0, -0.13, 0.41), 0x080404],
      ];
    [-1, 1].forEach((q) => L.push([ball(0.09, q * 0.29, -0.13, 0.17, 0.8, 0.6, 1.3), bone]));
    if (g) [-1, 1].forEach((q) => L.push([ball(0.048, q * 0.155, 0.02, 0.41, 1, 1, 0.6, 8), 0, g]));
    for (let i = -3; i <= 3; i++) L.push([new THREE.BoxGeometry(0.036, 0.085, 0.03).translate(i * 0.044, -0.315, 0.355 - Math.abs(i) * 0.012), 0xd9cdaa]);
    return L.map(([q, c, e]) => [q.clone().scale(s, s, s).applyMatrix4(m || new THREE.Matrix4()), c, e]);
  };
  const flame = (x, y, z, h, r, c) => [[new THREE.ConeGeometry(r, h, 7).translate(x, y + h * 0.5, z), 0, c || 0xff9a2a], [ball(r, x, y, z, 1, 0.7, 1, 7), 0, c || 0xff7a12]];

  // Κάθε κομμάτι: πού δένεται, και πώς ζει (t: δευτερόλεπτα). Οι θέσεις είναι σε μέτρα, στο όρθιο σώμα με τα πόδια στο 0.
  const MAKE = {
    // ---- συντροφιά ----
    "pal.raven": {
      turn: 0.35,
      make() {
        const g = new THREE.Group(),
          B = 0x1a1e2c, // μπλε-μαύρο, αλλιώς χάνεται στο σκοτάδι
          F = [0x3d4866, 0x0a0e19], // ανοιχτό φτερό: μόλις που ξεχωρίζει στο σκοτάδι, σαν να το βρίσκει φεγγάρι
          // φτερά: πεπλατυσμένοι κώνοι ο ένας πάνω στον άλλο
          quill = (a, b, r, fl, c) => {
            const d = b.clone().sub(a),
              q = new THREE.ConeGeometry(r, d.length(), 5, 1).scale(1, 1, fl);
            return [q.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)))].concat(c);
          },
          body = piece("raven", () => {
            const L = [[rod(V(0, 0.045, -0.055), V(0, 0.085, 0.01), 0.022, 0.043, 8), B], [rod(V(0, 0.085, 0.01), V(0, 0.145, 0.045), 0.043, 0.024, 8), B]];
            [-1, 1].forEach((s) => {
              L.push([rod(V(s * 0.018, 0.05, 0), V(s * 0.02, 0.002, 0.012), 0.008, 0.0035, 5), 0x1c1714]);
              for (let i = -1; i <= 1; i++) L.push([rod(V(s * 0.02, 0.004, 0.012), V(s * 0.02 + i * 0.012, -0.004, 0.036), 0.0035, 0.001, 4), 0x2a2420]);
            });
            for (let i = -2; i <= 2; i++) L.push(quill(V(0, 0.055, -0.06), V(i * 0.016, 0.042 - Math.abs(i) * 0.004, -0.17), 0.014, 0.4, i % 2 ? F : 0x141824));
            for (let i = 0; i < 9; i++) L.push(quill(V((i - 4) * 0.007, 0.142 - (i % 3) * 0.016, 0.054 - Math.abs(i - 4) * 0.004), V((i - 4) * 0.011, 0.088 - (i % 3) * 0.018, 0.066 - Math.abs(i - 4) * 0.007), 0.011, 0.6, 0x232a3e));
            return L;
          }),
          fold = piece("ravenF", () => {
            const L = [];
            [-1, 1].forEach((s) => {
              for (let i = 0; i < 6; i++) L.push(quill(V(s * (0.036 - i * 0.002), 0.118 - i * 0.011, 0.025 - i * 0.012), V(s * (0.026 - i * 0.003), 0.03 - i * 0.004, -0.095 - i * 0.011), 0.023, 0.35, i % 2 ? F : 0x161a26));
            });
            return L;
          }),
          // ανοιχτή φτερούγα: κόκαλο προς τα έξω και μια βεντάλια από φτερά, επίπεδη
          wings = [-1, 1].map((s) => {
            const m = piece("ravenW" + s, () => {
              const L = [[rod(V(0, 0, 0), V(s * 0.095, 0.004, 0.022), 0.014, 0.008, 6), B]];
              for (let i = 0; i < 9; i++) {
                const k = i / 8,
                  a = 0.12 + k * k * 1.15, // το πρώτο κοιτά πίσω, το τελευταίο σχεδόν έξω
                  d = V(s * Math.sin(a), 0, -Math.cos(a)),
                  o = V(s * (0.012 + k * 0.083), i % 2 ? 0.003 : -0.002, 0.004 + k * 0.018),
                  l = 0.085 + 0.055 * Math.sin(k * 2.2),
                  side = V(d.z, 0, -d.x),
                  put = (r, len, h, c) => L.push([new THREE.ConeGeometry(r, len, 5, 1).scale(1, 1, 0.22).applyMatrix4(new THREE.Matrix4().makeBasis(side, d, V(0, 1, 0)).setPosition(o.clone().addScaledVector(d, len * 0.42).add(V(0, h, 0))))].concat(c));
                put(0.019, l, 0, i % 2 ? F : 0x161a26);
                put(0.015, l * 0.45, 0.005, 0x232a3e);
              }
              return L;
            });
            m.position.set(s * 0.03, 0.118, 0.012);
            m.visible = false;
            return m;
          }),
          head = piece("ravenH", () => {
            const L = [[ball(0.03, 0, 0, 0.004, 0.92, 0.95, 1.2, 8), B], [rod(V(0, 0.004, 0.026), V(0, -0.012, 0.098), 0.0145, 0.0015, 6), 0x4a4a52], [rod(V(0, -0.01, 0.024), V(0, -0.018, 0.082), 0.009, 0.001, 5), 0x54525a]];
            [-1, 1].forEach((s) => L.push([ball(0.0062, s * 0.0245, 0.007, 0.02, 1, 1, 1, 6), 0, 0xff2a10]));
            for (let i = -1; i <= 1; i++) L.push(quill(V(i * 0.01, 0.018, 0), V(i * 0.016, 0.014, -0.055), 0.012, 0.6, F));
            return L;
          });
        head.position.set(0, 0.162, 0.05);
        g.add(body, head, fold, ...wings);
        g.scale.setScalar(1.35);
        // air: 0 πατά με κλειστά φτερά, 1 πετά στη θέση του με αργά χτυπήματα
        return [g, (t, air) => {
          const k = Math.floor(t * 0.55), // στρίβει απότομα το κεφάλι και μένει, όπως τα πουλιά
            f = Math.min(1, (t * 0.55 - k) * 9),
            a = (i) => (i % 2 ? Math.sin(i * 12.9) * 0.42 : 0), // ως 25 μοίρες, και μετά πάλι μπροστά
            w = Math.sin(t * 8.2);
          head.rotation.y = a(k) * f + a(k - 1) * (1 - f);
          head.rotation.z = Math.sin(k * 7.7) * 0.15 * f;
          body.rotation.x = Math.sin(t * 1.7) * 0.03 * (1 - air);
          g.rotation.z = Math.sin(t * 0.9) * 0.035; // κρατά την ισορροπία του
          fold.rotation.x = body.rotation.x;
          fold.visible = air < 0.3;
          wings.forEach((m, i) => {
            m.visible = !fold.visible;
            m.scale.setScalar(Math.min(1, 0.45 + air * 0.7));
            m.rotation.set(0, 0, (i ? 1 : -1) * (0.42 + 0.5 * w));
          });
          g.position.y = -0.012 * w * air;
        }];
      },
    },
    "pal.skull": {
      turn: 0.2,
      make() {
        const g = new THREE.Group(),
          m = piece("ghost", () => {
            const L = skull(0x49f0ff, 0.21);
            // παγωμένη φλόγα που γέρνει προς τα πίσω
            for (let i = 0; i < 15; i++) {
              const a = (i / 15) * 6.28,
                r = 0.05 + 0.025 * (i % 2),
                o = V(Math.cos(a) * r, 0.035 + Math.sin(a) * r * 0.8, -0.03),
                q = V(Math.cos(a) * r * 1.35, 0.13 + Math.sin(a) * r + rnd() * 0.05, -0.1 - rnd() * 0.05);
              L.push([rod(o, q, 0.027, 0.017, 6), 0, 0x0b5f78], [rod(q, V(q.x * 0.9, q.y + 0.09 + rnd() * 0.09, q.z - 0.07), 0.017, 0.0008, 6), 0, 0x37c4e0]);
            }
            return L;
          });
        g.add(m);
        return [g, (t) => {
          m.position.set(Math.sin(t * 0.7) * 0.03, Math.sin(t * 1.5) * 0.05, Math.cos(t * 0.5) * 0.04);
          m.rotation.set(Math.sin(t * 1.1) * 0.07, Math.sin(t * 0.43) * 0.35, Math.sin(t * 0.8) * 0.08); // κοιτά κι αυτό μπροστά
        }];
      },
    },
    "pal.spider": {
      back: true, // δεν ακολουθεί τον ώμο: σκαρφαλώνει πάνω στην πλάτη
      turn: 2.65,
      make() {
        const g = new THREE.Group(),
          H = 0x0e0a0a,
          body = piece("spider", () => {
            const L = [[ball(0.055, 0, 0, -0.065, 1, 0.8, 1.25), H], [ball(0.034, 0, 0, 0.02, 1, 0.75, 1), 0x171010]];
            [[-0.012, 0.012], [0.012, 0.012], [-0.022, 0.004], [0.022, 0.004]].forEach((q) => L.push([ball(0.0055, q[0], q[1] + 0.006, 0.049, 1, 1, 1, 6), 0, 0xff2410]));
            [[-0.055], [-0.085], [-0.03]].forEach((q, i) => L.push([ball(0.013 - i * 0.003, 0, 0.042 - i * 0.004, q[0], 1, 0.35, 1.3, 7), 0x500606, 0x6a0503]));
            return L;
          }),
          legs = [0, 1].map((k) => {
            const m = piece("spiderL" + k, () => {
              const L = [];
              for (let i = k; i < 4; i += 2)
                [-1, 1].forEach((s) => {
                  const a = -0.95 + i * 0.6,
                    d = V(s * Math.cos(a), 0, -Math.sin(a)),
                    o = V(s * 0.022, 0.003, 0.03 - i * 0.012),
                    kn = o.clone().addScaledVector(d, 0.07).add(V(0, 0.055, 0));
                  L.push([rod(o, kn, 0.0065, 0.0055, 5), H], [rod(kn, o.clone().addScaledVector(d, 0.155).add(V(0, -0.05, 0)), 0.0055, 0.001, 5), 0x1c1212]);
                });
              return L;
            });
            return m;
          });
        g.add(body, ...legs);
        g.scale.setScalar(1.5);
        return [g, (t) => {
          // ανεβαίνει ως τον ώμο, σταματά, ξανακατεβαίνει στην πλάτη
          const c = (t % 14) / 14,
            u = c < 0.12 ? c / 0.12 : c < 0.5 ? 1 : c < 0.62 ? 1 - (c - 0.5) / 0.12 : 0,
            k = u * u * (3 - 2 * u),
            go = u > 0 && u < 1 ? 1 : 0;
          const s = g.userData.seat || [-0.05, 1.25, -0.15, -0.12, 1.43, -0.12];
          g.position.set(...[0, 1, 2].map((i) => s[i] + (s[i + 3] - s[i]) * k));
          g.position.z -= 0.078; // στέκεται στα πόδια της: η κοιλιά δεν αγγίζει την πλάτη
          g.rotation.set(-1.45 + 0.35 * k, 0, 0); // το κεφάλι της δείχνει πάντα προς το κεφάλι του ήρωα· κατεβαίνει με την όπισθεν
          legs.forEach((m, i) => ((m.rotation.y = Math.sin(t * 26 + i * 3.14) * 0.16 * go), (m.position.y = go ? 0 : Math.max(0, Math.sin(t * 0.9 + i * 2)) * 0.003)));
        }];
      },
    },
    // ---- πάνω από το κεφάλι ----
    "hat.crown": {
      at: "Head",
      make() {
        const m = piece("crown", () => {
          const L = [[hoop(0.105, 0.009, 0), 0x241e1c], [hoop(0.108, 0.006, 0.022), 0x3a2c22]];
          for (let i = 0; i < 13; i++) {
            const a = (i / 13) * 6.283,
              l = i % 2 ? 0.07 : 0.135,
              o = V(Math.sin(a) * 0.106, 0, Math.cos(a) * 0.106);
            L.push([rod(o, V(o.x * 1.32, l, o.z * 1.32), 0.012, 0.001, 5), 0x2c2523]);
            if (i % 2 === 0) L.push([ball(0.0115, o.x * 1.07, 0.012, o.z * 1.07, 1, 1.3, 1, 7), 0x5a0208, 0xc20812]);
            L.push([rod(o, V(o.x * 1.3 + 0.02, -0.018, o.z * 1.3), 0.005, 0.0008, 4), 0x2c2523]);
          }
          return L;
        });
        return [m, null];
      },
    },
    "hat.candles": {
      at: "Head",
      make() {
        const m = piece("wreath", () => {
            const L = [[hoop(0.108, 0.011, 0), 0x191310]];
            for (let i = 0; i < 26; i++) {
              const a = (i / 26) * 6.283 + rnd() * 0.1,
                o = V(Math.sin(a) * 0.108, 0, Math.cos(a) * 0.108);
              L.push([rod(o, V(o.x * (1.22 + rnd() * 0.18), (rnd() - 0.4) * 0.05, o.z * (1.22 + rnd() * 0.18)), 0.006, 0.0008, 4), 0x231812]);
            }
            for (let i = 0; i < 7; i++) {
              const a = (i / 7) * 6.283,
                x = Math.sin(a) * 0.106,
                z = Math.cos(a) * 0.106,
                h = 0.055 + 0.03 * ((i * 3) % 4) * 0.5;
              L.push([rod(V(x, 0, z), V(x, h, z), 0.014, 0.0125, 8), 0xb9a98a, 0x160a02], [ball(0.0145, x + 0.004, h - 0.012, z, 1, 1.4, 1, 7), 0xc7b896], [rod(V(x, h * 0.4, z), V(x * 1.12, -0.02, z * 1.12), 0.007, 0.002, 5), 0xb9a98a]);
            }
            return L;
          }),
          f = piece("wreathF", () => [].concat(...Array.from({ length: 7 }, (_, i) => flame(Math.sin((i / 7) * 6.283) * 0.106, 0.064 + 0.03 * ((i * 3) % 4) * 0.5, Math.cos((i / 7) * 6.283) * 0.106, 0.044, 0.0085))));
        const g = new THREE.Group();
        f.castShadow = false;
        g.add(m, f);
        return [g, (t) => f.scale.set(1, 1 + Math.sin(t * 5.3) * 0.045 + Math.sin(t * 3.1) * 0.04, 1)]; // γέρνει μαλακά, δεν τρεμοπαίζει
      },
    },
    "hat.eye": {
      at: "Head",
      make() {
        const g = new THREE.Group(),
          b = piece("eyeB", () => {
            const L = [[ball(0.07, 0, 0, 0, 1, 1, 1, 20), 0xd9cdb8, 0x0d0605], [ball(0.041, 0, 0, 0.041, 1, 1, 0.82, 16), 0x3a0502, 0xc92008], [ball(0.028, 0, 0, 0.0565, 0.32, 1, 0.7, 10), 0x000000]];
            // φλέβες που σέρνονται πίσω του
            for (let i = 0; i < 9; i++) {
              const a = i * 2.4,
                o = V(Math.sin(a) * 0.05, Math.cos(a) * 0.05, -0.045),
                q = V(Math.sin(a) * 0.05, Math.cos(a) * 0.04 - 0.02, -0.12);
              L.push([rod(o, q, 0.006, 0.004, 5), 0x5a0a08], [rod(q, V(Math.sin(a) * 0.03, -0.07 - rnd() * 0.05, -0.17 - rnd() * 0.05), 0.004, 0.001, 5), 0x3a0605]);
            }
            return L;
          }),
          lid = [0, 1].map((k) => piece("lid" + k, () => [[new THREE.SphereGeometry(0.076, 18, 8, 0, 6.283, 0, 1.5).rotateX(k ? Math.PI : 0), 0x3b1412]]));
        g.add(b, ...lid);
        const w = new THREE.Group();
        w.add(g);
        return [w, (t) => {
          const k = Math.floor(t * 0.45),
            f = Math.min(1, (t * 0.45 - k) * 5),
            e = f * f * (3 - 2 * f),
            a = (i) => Math.sin(i * 7.3) * 0.75,
            q = t % 5.3,
            s = q < 0.32 ? Math.sin((q / 0.32) * 3.1416) : 0; // κλείνει αργά
          g.position.y = 0.17 + Math.sin(t * 1.2) * 0.02;
          g.rotation.y = a(k) * e + a(k - 1) * (1 - e);
          lid[0].rotation.x = -0.75 + 0.78 * s;
          lid[1].rotation.x = 0.8 - 0.8 * s;
        }];
      },
    },
    // ---- γύρω από το βάθρο της αρχικής οθόνης ----
    "altar.skulls": {
      make() {
        const E = new THREE.Euler();
        return [piece("skulls", () => {
          const L = [];
          for (let i = 0; i < 15; i++) {
            const a = 0.62 + (i / 14) * 5.05, // μπροστά μένει ανοιχτό
              r = 0.845 + (i % 2) * 0.03,
              m = new THREE.Matrix4().makeRotationFromEuler(E.set((rnd() - 0.5) * 0.3, a + (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.4)).setPosition(Math.sin(a) * r, 0.072, Math.cos(a) * r);
            L.push(...skull(i % 3 === 0 ? 0xff3a12 : 0, 0.16 + rnd() * 0.03, m));
            if (i % 3 === 1) {
              const x = Math.sin(a) * (r - 0.13),
                z = Math.cos(a) * (r - 0.13),
                h = 0.09 + rnd() * 0.08;
              L.push([rod(V(x, 0, z), V(x, h, z), 0.024, 0.019, 9), 0xa8987a], [ball(0.03, x, 0.005, z, 1.3, 0.35, 1.2, 8), 0xa8987a], ...flame(x, h + 0.008, z, 0.06, 0.011));
            }
          }
          return L;
        }), null];
      },
    },
    "altar.roses": {
      make() {
        return [piece("roses", () => {
          const L = [];
          // δύο κλαδιά με αγκάθια πλεγμένα γύρω από το στεφάνι
          [0, 1].forEach((k) => {
            const P = Array.from({ length: 65 }, (_, i) => {
              const a = (i / 64) * 6.283,
                q = a * 9 + k * 3.14;
              return V(Math.sin(a) * (0.93 + Math.sin(q) * 0.035), 0.03 + Math.cos(q) * 0.028, Math.cos(a) * (0.93 + Math.sin(q) * 0.035));
            });
            for (let i = 0; i < 64; i++) {
              L.push([rod(P[i], P[i + 1], 0.011, 0.011, 5), k ? 0x14100c : 0x1d1712]);
              if (i % 2) L.push([rod(P[i], P[i].clone().multiplyScalar(1.035).add(V(0, 0.05 * (i % 4 ? 1 : 0.4), 0)), 0.007, 0.0006, 4), 0x33271c]);
            }
          });
          for (let i = 0; i < 9; i++) {
            const a = 0.35 + (i / 9) * 6.283,
              o = V(Math.sin(a) * 0.9, 0.055, Math.cos(a) * 0.9),
              s = 0.85 + rnd() * 0.45,
              T = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.cos(a) * 0.55, rnd() * 6, -Math.sin(a) * 0.55)).setPosition(o);
            for (let j = 0; j < 15; j++) {
              const l = j < 3 ? 0 : j < 8 ? 1 : 2, // τρεις σειρές πέταλα
                b = j * 2.4,
                R = [0.012, 0.03, 0.05][l] * s,
                p = new THREE.SphereGeometry(0.036 * s, 7, 5, 0, 3.14, 0.2, 1.5).scale(1, 1.25 - l * 0.2, 0.55).rotateX(-0.12 - l * 0.38).translate(0, [0.03, 0.018, 0][l] * s, R).rotateY(b);
              L.push([p.applyMatrix4(T), [0x5a0610, 0x3d040b, 0x240308][l], [0x2a0104, 0x120002, 0][l]]);
            }
            [0.9, -0.9].forEach((q) => L.push([new THREE.ConeGeometry(0.026, 0.1, 4).scale(1, 1, 0.2).rotateX(1.35).translate(0, -0.012, 0.085).rotateY(q + i).applyMatrix4(T), 0x101a10]));
          }
          return L;
        }), null];
      },
    },
  };
  // Σωματίδια γύρω από το σώμα: ένα σχήμα, όλη η κίνηση στην κάρτα γραφικών. aS: τέσσερις τυχαίοι αριθμοί ανά κομμάτι.
  const AIR = {
    // νυχτοπεταλούδες: δύο φτερά που ανοιγοκλείνουν, σε αργές κλειστές τροχιές
    moths: { n: 13, c: 0xbfae93, tex: "wing", op: 0.95, add: false,
      v: "float q=uT*(.35+aS.x*.35)+aS.y*6.283;vec3 o=vec3(sin(q)*(.42+aS.z*.3),.75+aS.w*1.05+sin(q*1.9+aS.x*9.)*.16,cos(q*1.13+aS.z*3.)*(.4+aS.x*.28));float fl=.35+.85*abs(sin(uT*(5.+aS.x*3.)+aS.w*9.));float yw=-q*1.05+aS.y;vec3 p=position*(.075+aS.w*.035);p=vec3(p.x*cos(fl),abs(p.x)*sin(fl),p.y);p=vec3(p.x*cos(yw)+p.z*sin(yw),p.y,p.z*cos(yw)-p.x*sin(yw));transformed=o+p;" },
    // μαύρη στάχτη με αναμμένες άκρες, ανεβαίνει και σβήνει μικραίνοντας
    ash: { n: 34, c: 0xff6a22, tex: "ash", op: 0.95, add: false,
      v: "float f=fract(uT*(.09+aS.x*.08)+aS.y),a=aS.z*6.283+f*(1.5+aS.w*2.);vec3 o=vec3(sin(a)*(.24+aS.w*.34),.05+f*1.95,cos(a)*(.24+aS.w*.34));board=o;boardS=(.016+aS.x*.026)*sin(f*3.1416)*1.5;spin=uT*(aS.y-.5)*2.+aS.x*6.;" },
    // ομίχλη που σέρνεται στα πόδια
    mist: { n: 15, c: 0xb4c8d8, tex: "puff", op: 0.42, add: false,
      v: "float a=aS.x*6.283+uT*(.1+aS.y*.12)*(aS.z>.5?1.:-1.),r=.2+aS.w*.52;board=vec3(sin(a)*r,.09+aS.y*.13+sin(uT*.6+aS.x*9.)*.03,cos(a)*r);boardS=.27+aS.z*.2;spin=uT*.12*(aS.y-.5)+aS.w*6.;" },
  };
  const uT = { value: 0 },
    TEX = {
      wing: (x) => {
        // δύο φτερά με μάτι, η γραμμή του σώματος στη μέση
        [-1, 1].forEach((s) => {
          x.save();
          x.translate(32, 32);
          x.scale(s, 1);
          const g = x.createRadialGradient(4, -2, 2, 6, 0, 30);
          g.addColorStop(0, "#fff");
          g.addColorStop(0.55, "#a08c6e");
          g.addColorStop(1, "#4a3a2a");
          x.fillStyle = g;
          x.beginPath();
          x.moveTo(1, -4);
          x.quadraticCurveTo(18, -30, 30, -20);
          x.quadraticCurveTo(30, -2, 14, 2);
          x.quadraticCurveTo(26, 14, 15, 26);
          x.quadraticCurveTo(4, 20, 1, 6);
          x.fill();
          x.fillStyle = "#120a06";
          x.beginPath();
          x.arc(19, -13, 4.4, 0, 7);
          x.fill();
          x.fillStyle = "#ff8a3a";
          x.beginPath();
          x.arc(19, -13, 1.8, 0, 7);
          x.fill();
          x.restore();
        });
        x.fillStyle = "#1a120c";
        x.beginPath();
        x.ellipse(32, 32, 2.4, 12, 0, 0, 7);
        x.fill();
      },
      ash: (x) => {
        // νιφάδα στάχτης: ακανόνιστη, με καρδιά που καίει ακόμη
        const g = x.createRadialGradient(34, 30, 1, 32, 32, 25);
        g.addColorStop(0, "#fff");
        g.addColorStop(0.3, "#c86a4a");
        g.addColorStop(0.62, "#3a1610");
        g.addColorStop(1, "#120a0a");
        x.fillStyle = g;
        x.beginPath();
        [[8, 26], [20, 22], [24, 8], [33, 17], [46, 6], [44, 22], [60, 27], [47, 34], [52, 50], [37, 44], [26, 60], [25, 45], [11, 46], [18, 35]].forEach((p) => x.lineTo(p[0], p[1]));
        x.fill();
      },
      puff: (x) => {
        const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(0.45, "rgba(255,255,255,.45)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
      },
    };
  const air = (k) => {
    const Q = AIR[k];
    if (!Q.geo) {
      const P = [],
        U = [],
        A = [],
        c = document.createElement("canvas");
      for (let i = 0; i < Q.n; i++) {
        const s = [rnd(), rnd(), rnd(), rnd()];
        // το φτερό διπλώνει στη μέση: δύο ορθογώνια ανά κομμάτι
        [[-1, 0], [0, 1]].forEach(([a, b]) =>
          [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]].forEach(([x, y]) => (P.push(x, y, 0), U.push((x + 1) / 2, (y + 1) / 2), A.push(...s))),
        );
      }
      Q.geo = new THREE.BufferGeometry();
      Q.geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      Q.geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      Q.geo.setAttribute("aS", new THREE.Float32BufferAttribute(A, 4));
      c.width = c.height = 64;
      TEX[Q.tex](c.getContext("2d"));
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      Q.mat = new THREE.MeshBasicMaterial({ map: t, color: col(Q.c), transparent: true, opacity: Q.op, depthWrite: false, side: THREE.DoubleSide, fog: false });
      Q.mat.onBeforeCompile = (s) => {
        s.uniforms.uT = uT;
        s.vertexShader =
          "attribute vec4 aS;uniform float uT;\n" +
          s.vertexShader
            .replace("#include <begin_vertex>", "vec3 transformed=position,board=vec3(0.);float boardS=0.,spin=0.;" + Q.v)
            // όσα είναι επίπεδα κοιτούν πάντα την κάμερα
            .replace("#include <project_vertex>", "if(boardS>0.)transformed=board;\n#include <project_vertex>\nif(boardS>0.){vec2 b=position.xy*boardS;mvPosition.xy+=vec2(b.x*cos(spin)-b.y*sin(spin),b.x*sin(spin)+b.y*cos(spin));gl_Position=projectionMatrix*mvPosition;}");
      };
      Q.mat.customProgramCacheKey = () => "air-" + k;
    }
    const m = new THREE.Mesh(Q.geo, Q.mat);
    m.frustumCulled = false;
    m.renderOrder = 3;
    m.userData.dyn = true;
    return m;
  };
  ["moths", "ash", "mist"].forEach((k) => (MAKE["aura." + k] = { at: "root", make: () => [air(k), null] }));

  // Κορυφή του κεφαλιού και πλάτος, σε κάθε μορφή: εκεί κάθονται όσα μπαίνουν πάνω του [ύψος, κλίμακα, μπρος-πίσω]
  const TOP = {
    survivor: [1.755, 1, 0], elf: [1.815, 1.1, 0], santa: [1.85, 1.15, 0], reindeer: [1.765, 1, 0], shade: [1.83, 1.05, 0],
    nutcracker: [1.83, 1.12, 0.02], giatros: [1.88, 1, -0.03], archiereas: [1.91, 0.9, 0], chasapis: [1.77, 0.95, 0], thermastis: [1.88, 1.35, 0], plasma: [1.82, 0.9, 0],
    santa2: [1.86, 1.12, 0], shade2: [1.945, 0.95, 0.01],
  };
  // ---- Πού κάθεται το κατοικίδιο ----
  // Το κοράκι και το κρανίο δεν κρέμονται από κόκαλο: σε κάθε καρέ μπαίνουν δίπλα στην ΑΡΘΡΩΣΗ του αριστερού ώμου, αφού τελειώσει
  // η κίνηση του σώματος. Η απόσταση από αυτήν (μέτρα: έξω, πάνω, μπροστά) είναι στον πίνακα SEAT, μία για κάθε μορφή, διαλεγμένη
  // με μέτρηση πάνω στο σώμα σε κίνηση (tools/sim/pets-motion.js: όλες οι κινήσεις, κάθε κορυφή).
  // Ως τις 28/12 η θέση έβγαινε από μία ακίνητη στάση και ήταν δεμένη στο στήθος: με το πρώτο βήμα ο ώμος ανέβαινε και το κεφάλι
  // έγερνε μέσα στο κοράκι.
  // Μόνο η ΘΕΣΗ έρχεται από το σώμα: το πουλί στέκεται πάντα όρθιο και κοιτά όπου πάει ο ήρωας, όσο κι αν γέρνει η πλάτη του.
  // Πέντε θέσεις ανά μορφή, σε εκατοστά: όρθιος | σκυφτός | άλμα | σκάλα | σωλήνας | πόσο ανεβαίνει στο τρέξιμο. Με ~ πετά δίπλα του, αλλιώς πατά: στον ώμο,
  // στην ωμοπλάτη όταν σκύβει, ή πάνω σε κέρατο όπου ο ώμος δεν έχει χώρο. Στο άλμα, στη σκάλα και στον σωλήνα πετά πάντα.
  // Ο πίνακας βγαίνει από το tools/sim/pets-seat.py· _f: το σώμα του κοριτσιού.
  // Η αράχνη μένει δεμένη στην πλάτη, με το κεφάλι προς το κεφάλι του ήρωα: δύο σημεία, χαμηλά | στον ώμο, στους άξονες του μοντέλου.
  // Καινούργιο κατοικίδιο: μία γραμμή στο POOL, το σχήμα του στο MAKE, οι θέσεις του στο SEAT, η εικόνα του στο ART.
  //   turn   προς τα πού στρίβει ο ήρωας στο βάθρο για να φανεί
  const SEAT = {
    /*SEAT*/
    raven: {
      survivor: "6 4 -2|-2 8 -10|30 28 -14|35 24 -26|5 53 -9|1",
      survivor_f: "6 4 -4|-2 12 -10|30 28 -14|35 24 -26|5 45 -9|7",
      elf: "6 4 -2|-2 8 -10|30 28 -14|35 24 -26|5 45 -14|1",
      elf_f: "8 2 -2|-2 12 -10|30 28 -19|35 24 -26|5 45 -9|8",
      santa: "8 6 -6|5 26 -10|30 28 -14|35 24 -26|5 45 -9|4",
      santa_f: "12 4 -10|0 28 -13|30 32 -14|35 24 -26|5 45 -9|2",
      reindeer: "6 4 -2|-2 8 -10|30 28 -14|35 24 -26|5 45 -14|1",
      reindeer_f: "6 4 -4|-2 12 -10|30 28 -14|35 24 -26|5 45 -9|7",
      shade: "8 6 -6|5 26 -10|30 28 -14|35 24 -26|5 49 -19|4",
      shade_f: "12 4 -10|0 28 -13|30 32 -14|35 24 -26|9 53 -9|2",
      nutcracker: "6 6 -4|3 18 -10|30 28 -14|35 24 -26|5 45 -9|8",
      nutcracker_f: "12 4 -2|5 18 -13|30 28 -14|35 24 -26|5 45 -9|8",
      nutcracker2: "14 16 6|3 18 -10|30 28 -19|35 24 -26|5 53 -9|7",
      nutcracker2_f: "18 16 6|5 18 -13|34 28 -19|35 20 -26|9 49 -14|7",
      giatros: "6 12 -8|8 8 -13|30 28 -14|35 24 -26|13 45 -14|5",
      giatros_f: "12 12 -4|-2 18 -7|34 28 -14|35 24 -26|5 49 -14|5",
      giatros2: "~39 10 1|8 8 -13|30 40 -14|39 28 -16|5 57 -9|0",
      giatros2_f: "~47 10 6|8 18 -10|30 40 -14|35 32 -36|5 53 -14|0",
      archiereas: "6 12 -16|8 6 -13|30 28 -19|35 24 -26|5 45 -9|8",
      archiereas_f: "10 14 -16|-2 18 -13|30 28 -19|35 24 -26|5 45 -9|8",
      archiereas2: "~67 14 -29|8 6 -13|38 24 -39|39 20 -41|5 61 -19|0",
      archiereas2_f: "~67 18 -34|-2 18 -13|38 24 -39|47 20 -36|5 61 -14|0",
      chasapis: "8 12 -8|3 20 -10|30 28 -14|35 24 -26|5 45 -9|5",
      chasapis_f: "14 12 -2|0 20 -10|30 28 -14|35 24 -26|5 45 -9|5",
      chasapis2: "~49 22 -19|3 20 -10|34 28 -19|35 24 -26|13 53 -9|0",
      chasapis2_f: "~53 26 -19|0 18 -19|30 36 -19|43 24 -21|1 53 -14|0",
      thermastis: "6 6 -2|0 20 -10|30 28 -14|35 24 -26|13 45 -14|4",
      thermastis_f: "10 6 -6|3 18 -10|30 32 -14|35 24 -26|5 45 -19|6",
      thermastis2: "8 16 -20|3 20 -7|30 28 -14|35 24 -26|13 49 -9|5",
      thermastis2_f: "18 12 -24|5 24 -16|34 28 -14|35 24 -31|17 45 -14|5",
      plasma: "4 4 -2|0 14 -10|30 28 -14|35 24 -26|5 45 -9|4",
      plasma_f: "8 4 -6|-2 14 -7|30 28 -14|35 24 -26|5 45 -9|6",
      plasma2: "4 4 -2|0 14 -10|30 24 -24|35 24 -26|-3 65 -9|4",
      plasma2_f: "8 4 -6|0 14 -7|30 28 -24|35 24 -26|-3 61 -24|6",
      santa2: "14 6 -6|5 30 -12|34 32 -14|35 24 -26|5 53 -9|4",
      santa2_f: "14 2 -18|3 29 -14|34 28 -14|35 24 -31|5 45 -9|8",
      shade2: "~50 15 1|-2 34 -14|30 28 -14|35 28 -26|5 45 -14|0",
      shade2_f: "~47 10 1|-2 28 -10|30 28 -14|35 28 -26|5 45 -9|0",
    },
    skull: {
      survivor: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -24|0",
      survivor_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      elf: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      elf_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      santa: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 54 -19|0",
      santa_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 54 -19|0",
      reindeer: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      reindeer_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      shade: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 54 -24|0",
      shade_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 54 -24|0",
      nutcracker: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      nutcracker_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      nutcracker2: "36 32 -9|25 35 -9|38 33 -14|42 30 -24|13 50 -24|0",
      nutcracker2_f: "36 32 -14|25 35 -9|38 33 -14|42 30 -24|17 50 -19|0",
      giatros: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -24|0",
      giatros_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -24|0",
      giatros2: "44 24 -19|25 35 -9|42 33 -14|46 30 -24|21 58 -24|0",
      giatros2_f: "44 24 -14|29 35 -9|46 33 -14|42 26 -29|25 58 -24|0",
      archiereas: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      archiereas_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -24|0",
      archiereas2: "52 24 -24|25 35 -14|50 29 -24|50 30 -34|17 74 -34|0",
      archiereas2_f: "56 28 -24|25 35 -14|54 29 -24|54 26 -34|21 74 -34|0",
      chasapis: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -24|0",
      chasapis_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      chasapis2: "44 40 -9|25 35 -9|42 33 -14|46 34 -24|17 62 -29|0",
      chasapis2_f: "48 36 -9|21 35 -9|42 33 -14|46 34 -29|5 54 -39|0",
      thermastis: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -24|0",
      thermastis_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -24|0",
      thermastis2: "36 32 -9|25 35 -9|38 33 -14|42 30 -24|13 50 -24|0",
      thermastis2_f: "36 32 -9|25 35 -9|38 33 -14|42 30 -24|9 54 -24|0",
      plasma: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      plasma_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 50 -19|0",
      plasma2: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|33 46 -34|0",
      plasma2_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|33 42 -34|0",
      santa2: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|5 58 -19|0",
      santa2_f: "36 28 -9|25 35 -9|38 33 -14|42 30 -24|9 54 -19|0",
      shade2: "36 32 -9|37 43 -9|38 33 -14|42 30 -24|-3 62 -24|0",
      shade2_f: "44 28 -9|41 43 -9|38 33 -14|46 30 -24|5 62 -24|0",
    },
    spider: {
      survivor: "-4 134 -8|-6 142 -8",
      survivor_f: "-2 130 -15|-8 146 -15",
      elf: "-4 134 -8|-6 142 -8",
      elf_f: "-6 136 -14|-6 146 -14",
      santa: "-6 130 -26|-6 138 -26",
      santa_f: "-6 130 -26|-6 138 -26",
      reindeer: "-4 134 -8|-6 142 -8",
      reindeer_f: "-2 130 -15|-8 146 -15",
      shade: "-6 130 -26|-6 138 -26",
      shade_f: "-6 132 -26|-6 140 -26",
      nutcracker: "2 136 -27|-2 148 -26",
      nutcracker_f: "0 128 -22|-10 146 -24",
      nutcracker2: "2 136 -30|-2 148 -30",
      nutcracker2_f: "0 128 -26|-12 146 -28",
      giatros: "-4 140 -24|-6 148 -24",
      giatros_f: "-6 140 -19|-14 148 -18",
      giatros2: "-8 138 -28|-4 146 -37",
      giatros2_f: "-8 140 -22|-4 148 -31",
      archiereas: "-4 130 -22|-6 146 -25",
      archiereas_f: "-2 128 -17|-8 146 -20",
      archiereas2: "-4 130 -25|-6 146 -28",
      archiereas2_f: "-4 140 -26|-6 152 -23",
      chasapis: "-2 138 -25|-8 146 -27",
      chasapis_f: "-4 140 -21|-10 148 -22",
      chasapis2: "8 123 -29|8 128 -31",
      chasapis2_f: "8 123 -25|8 128 -26",
      thermastis: "-2 138 -25|-4 146 -25",
      thermastis_f: "-4 140 -20|-10 148 -20",
      thermastis2: "2 140 -32|-4 148 -40",
      thermastis2_f: "0 138 -29|0 146 -30",
      plasma: "-4 138 -19|-8 146 -20",
      plasma_f: "-4 140 -14|-8 148 -15",
      plasma2: "-10 140 -24|-10 148 -26",
      plasma2_f: "-10 140 -20|-10 148 -20",
      santa2: "-4 128 -33|-6 136 -33",
      santa2_f: "-2 130 -33|-6 140 -32",
      shade2: "-4 130 -32|-8 138 -31",
      shade2_f: "-4 128 -31|0 136 -29",
    },
    /*END*/
  };
  const seatOf = (id, I, tall) => {
    const A = SEAT[id],
      k = (A[HUMAN.form + (HUMAN.girl ? "_f" : "")] || A[HUMAN.form] || A["survivor" + (HUMAN.girl ? "_f" : "")]).split("|");
    return k.map((q, i) => {
      const v = q.replace("~", "").split(" ").map((n) => (n / 100) * (tall || I.T.tall));
      return { p: V(v[0], v[1] || 0, v[2] || 0), air: i > 1 || q[0] === "~" ? 1 : 0 };
    });
  };
  const qA = new THREE.Quaternion(),
    qB = new THREE.Quaternion(),
    vA = V(),
    vB = V(),
    vC = V(),
    mA = new THREE.Matrix4(),
    ease = (k) => k * k * (3 - 2 * k),
    lim = (k) => Math.max(0, Math.min(1, k)),
    MODE = { Jog_Fwd_Loop: 1, Run_Loop: 1, Jump_Start: 2, Jump_Loop: 2, Swim_Fwd_Loop: 4, Sword_Attack: 5 };
  // mode: 1 τρέξιμο, 2 άλμα, 3 σκάλα, 4 σωλήνας, 5 χτύπημα, 0 ό,τι άλλο (το σκύψιμο το δείχνει η ίδια η κλίση του στήθους). dt 0: κατευθείαν στη θέση του
  function follow(I, dt, mode) {
    const p = I.pal;
    if (!p) return;
    const up = I.bones.upperarm_l,
      S = p.seat;
    up.updateWorldMatrix(true, false);
    mA.copy(I.root.matrixWorld).invert();
    vA.setFromMatrixPosition(up.matrixWorld).applyMatrix4(mA); // η άρθρωση του ώμου, στους άξονες του ήρωα
    I.bones.spine_03.getWorldQuaternion(qA).multiply(I.at.spine_03.quaternion).premultiply(I.root.getWorldQuaternion(qB).invert()); // το στήθος
    const low = ease(lim((0.95 - vC.set(0, 1, 0).applyQuaternion(qA).y) / 0.65));
    // όρθιος, και από εκεί προς ό,τι κάνει τώρα το σώμα
    vB.copy(S[0].p).applyQuaternion(qB.identity().slerp(qA, 0.5)).lerp(S[1].p, low);
    // περνώντας από τη μία θέση στην άλλη κάνει μια μικρή καμπύλη πάνω και πίσω, μακριά από το χέρι που περνά μπροστά
    vB.y += 0.6 * low * (1 - low);
    vB.z -= 0.5 * low * (1 - low);
    let air = S[0].air + (S[1].air - S[0].air) * low;
    // στον σωλήνα το σώμα ξαπλώνει αμέσως, άρα κι εκείνο αλλάζει θέση αμέσως
    for (let i = 2; i < 5; i++) {
      const k = p.k[i];
      p.k[i] = dt ? lim(k + (mode === i ? dt / (i === 4 ? 0.02 : 0.1) : -dt / (i === 4 ? 0.3 : 0.45))) : mode === i ? 1 : 0;
      const e = ease(p.k[i]);
      vB.lerp(S[i].p, e);
      if (i === 2) vB.y += 0.35 * e * (1 - e);
      if (i === 4) (vB.y += 1.2 * e * (1 - e)), (vB.z -= e * (1 - e));
      air += (1 - air) * e;
    }
    // στο χτύπημα ο ώμος τινάζεται: ένα μικρό πήδημα στη θέση του
    p.hop = dt ? lim(p.hop + (mode === 5 ? dt / 0.04 : -dt / 0.35)) : 0;
    // στο τρέξιμο ο ώμος ανεβαίνει σε κάθε βήμα: πατά πιο ανάλαφρα, όσο ψηλότερα χρειάζεται η μορφή
    p.run = dt ? lim(p.run + (mode === 1 ? dt : -dt) / 0.2) : 0;
    vB.y += 0.17 * ease(p.hop) + S[5].p.x * p.run;
    vB.x += 0.05 * ease(p.hop) + 0.4 * S[5].p.x * p.run;
    // Όσο πατά είναι κολλημένο πάνω του. Όταν πετά, το τράνταγμα του βήματος φτάνει μαλακωμένο: το ύψος του ώμου περνά από φίλτρο.
    if (!dt || p.y === null) p.y = vA.y;
    p.y += (vA.y - p.y) * Math.min(1, dt * 14);
    vA.y += (p.y - vA.y) * Math.max(p.id === "raven" ? air : 1, 0);
    p.root.position.copy(vA.add(vB));
    // το σώμα γέρνει όταν ξεκινά, φρενάρει και στρίβει (js/02b-human.js)· το κατοικίδιο μένει όρθιο
    if (I.root.parent === HUMAN.dbg.wrap) p.root.quaternion.copy(I.root.parent.quaternion).invert();
    p.air = air;
  }
  const clock = () => (performance.now() / 1000) % 3600;
  // Βγάζει ό,τι φορούσε το σώμα I και του βάζει ό,τι είναι διαλεγμένο τώρα.
  function wear(I) {
    if (!I.at) return;
    (I.gf || []).forEach((o) => o.parent && o.parent.remove(o));
    I.gf = [];
    I.pal = null;
    ["pal", "hat", "aura"].forEach((slot) => {
      const id = ROAD.on(slot),
        Q = id && MAKE[slot + "." + id];
      if (!Q) return;
      const [o, live] = Q.make(),
        first = o.isMesh ? o : o.children.find((c) => c.isMesh) || o.children[0].children[0];
      let root = o;
      if (Q.back) o.userData.seat = seatOf(id, I, 1).flatMap((q) => q.p.toArray()); // κινείται ανάμεσα στα δύο σημεία, το ξέρει ο ίδιος
      else if (slot === "pal") {
        root = new THREE.Group();
        root.add(o);
        o.scale.multiplyScalar(I.T.tall);
        I.pal = { id, root, k: [0, 0, 0, 0, 0], hop: 0, run: 0, y: null, air: 0, seat: seatOf(id, I) };
      }
      const pal = slot === "pal" ? I.pal : null;
      const T = TOP[HUMAN.form] || TOP[HUMAN.form.replace("2", "")] || TOP.survivor;
      if (Q.at === "root" || I.pal && I.pal.root === root) I.root.add(root);
      else {
        const seat = root;
        root = I.at[Q.back ? "spine_03" : Q.at].clone(false);
        root.add(seat);
        I.bones[Q.back ? "spine_03" : Q.at].add(root);
        if (Q.at === "Head") {
          o.position.set(0, T[0], T[2]);
          o.scale.multiplyScalar(T[1]);
        }
      }
      first.onBeforeRender = () => {
        const t = clock();
        uT.value = t;
        if (live) live(t, pal ? pal.air : 0);
      };
      if (live) live(0, 0);
      I.gf.push(root);
    });
  }
  // Μετά την κίνηση του σώματος, σε κάθε καρέ: στο παιχνίδι μετά το HUMAN.tick, στην αρχική οθόνη μετά τον μίκτη των κινήσεων.
  {
    const t0 = HUMAN.tick;
    let me = null;
    if (t0)
      HUMAN.tick = function (dt) {
        t0.apply(this, arguments);
        if (!me) me = HUMAN.list.find((I) => HUMAN.dbg.wrap.children.includes(I.root));
        if (!me || !me.pal) return;
        const on = climb && !cPipe && !(typeof LAD !== "undefined" && (LAD.on || LAD.over));
        follow(me, dt, (me.mode = on ? 3 : QUAD.w > 0.15 ? 4 : MODE[HUMAN.dbg.cur()] || 0)); // στα τέσσερα πετά πάνω από τη ράχη, όπως στον σωλήνα
      };
  }
  const guide = (I) => {
    const m = I.mixer,
      f = m.update;
    if (I.led || HUMAN.dbg.wrap.children.includes(I.root)) return;
    I.led = true;
    m.update = function (dt) {
      const r = f.apply(this, arguments);
      follow(I, dt, 0);
      return r;
    };
  };
  let altar = null,
    was = null;
  const dress = (force) => {
    const k = ["pal", "hat", "aura"].map(ROAD.on).join() + HUMAN.form;
    HUMAN.list.forEach((I) => (force || I.gfK !== k) && ((I.gfK = k), wear(I), guide(I), follow(I, 0, 0)));
    const id = ROAD.on("altar"),
      S = window.SG_STAGE && SG_STAGE();
    if (!S || id === was) return;
    was = id;
    if (altar) S.scene.remove(altar);
    altar = null;
    if (id) {
      altar = MAKE["altar." + id].make()[0];
      altar.scale.setScalar(S.r / 0.925);
      altar.receiveShadow = true;
      S.scene.add(altar);
    }
  };
  {
    const f = HUMAN.setForm;
    if (f)
      HUMAN.setForm = function () {
        const r = f.apply(this, arguments);
        dress(true);
        return r;
      };
    let n = 0;
    const t = setInterval(() => {
      if (HUMAN.list.length > n) (n = HUMAN.list.length), dress(true);
      if (n > 1 || performance.now() > 180000) clearInterval(t);
    }, 150);
  }

  // ---- Τα δύο μαχαίρια: ίδιο μήκος με τα άλλα, δικό τους σχήμα. Η λεπίδα δείχνει προς το +z ----
  const knife = (id) => {
    if (id !== "bone" && id !== "key") return ARMS.build(id);
    const L = [];
    if (id === "bone") {
      // στιλέτο από κόκαλο: κυρτό, με δόντια, και ένα μικρό κρανίο στη λαβή
      const P = Array.from({ length: 9 }, (_, i) => V(0, Math.pow(i / 8, 1.8) * 0.045, i * 0.031));
      for (let i = 0; i < 8; i++) {
        L.push([rod(P[i], P[i + 1], 0.0165 * (1 - i / 8.6), 0.0165 * (1 - (i + 1) / 8.6), 6).scale(0.5, 1, 1), i % 2 ? 0xcdbf9f : 0xd9ceb2]);
        if (i > 0 && i < 7) L.push([rod(P[i].clone().add(V(0, -0.008, 0)), P[i].clone().add(V(0, -0.03 + i * 0.002, 0.016)), 0.006, 0.0006, 4), 0xe4dabf]);
      }
      L.push([rod(V(0, 0, -0.005), V(0, 0, -0.095), 0.011, 0.0125, 8), 0x2a1712]);
      [-0.02, -0.045, -0.07].forEach((z) => L.push([new THREE.TorusGeometry(0.0125, 0.003, 5, 10).translate(0, 0, z), 0x6a0f10]));
      L.push(...skull(0xff2a10, 0.052, new THREE.Matrix4().makeRotationX(-1.2).setPosition(0, 0.004, -0.115)));
      L.push([rod(V(-0.034, 0.012, 0.004), V(0.034, 0.012, 0.004), 0.008, 0.008, 6), 0xb7a888]);
    } else {
      // παλιό κλειδί φυλακής, ακονισμένο
      const I = 0x4b4038,
        R = 0x7a4a26;
      L.push([rod(V(0, 0, -0.06), V(0, 0, 0.2), 0.0095, 0.0085, 8), I], [rod(V(0, 0, 0.2), V(0, 0, 0.25), 0.0085, 0.0006, 8), 0x9a9088]);
      L.push([new THREE.TorusGeometry(0.034, 0.0085, 7, 18).rotateY(Math.PI / 2).translate(0, 0, -0.1), I], [new THREE.TorusGeometry(0.014, 0.005, 6, 12).rotateY(Math.PI / 2).translate(0, 0.03, -0.07), R], [new THREE.TorusGeometry(0.014, 0.005, 6, 12).rotateY(Math.PI / 2).translate(0, -0.03, -0.07), R]);
      [[0.185, 0.062], [0.162, 0.04], [0.139, 0.062]].forEach(([z, h]) => L.push([new THREE.BoxGeometry(0.011, h, 0.0135).translate(0, -h / 2, z), I]));
      L.push([new THREE.BoxGeometry(0.011, 0.012, 0.055).translate(0, -0.03, 0.162), I]);
      [-0.045, 0.02, 0.1].forEach((z) => L.push([new THREE.TorusGeometry(0.0105, 0.004, 5, 12).translate(0, 0, z), R]));
    }
    return melt(L);
  };

  // ==== Εικόνες 64×64 ====
  const svg = (s, d) => "<svg class=\"rdP\" viewBox=\"0 0 64 64\" aria-hidden=\"true\">" + (d ? "<defs>" + d + "</defs>" : "") + s.replace(/'/g, "\"") + "</svg>",
    eye = (x, y, r) => "<circle cx='" + x + "' cy='" + y + "' r='" + r * 2 + "' fill='#ff2a10' opacity='.3'/><circle cx='" + x + "' cy='" + y + "' r='" + r + "' fill='#ff4a2a'/>",
    SK = (x, y, s, g) => "<g transform='translate(" + x + " " + y + ") scale(" + s + ")'><path d='M0-14Q14-14 14 0 14 7 9 9L8 16H-8L-9 9Q-14 7-14 0-14-14 0-14z' fill='#d3c5a4' stroke='#1a1210' stroke-width='1.2'/><circle cx='-5.6' cy='1' r='4' fill='#0c0606'/><circle cx='5.6' cy='1' r='4' fill='#0c0606'/><path d='M0 5l2 4h-4z' fill='#0c0606'/><path d='M-4 11v5M0 11v5M4 11v5' stroke='#0c0606' stroke-width='1.1'/>" + (g ? "<circle cx='-5.6' cy='1' r='1.7' fill='" + g + "'/><circle cx='5.6' cy='1' r='1.7' fill='" + g + "'/>" : "") + "</g>",
    FL = (x, y, s) => "<g transform='translate(" + x + " " + y + ") scale(" + s + ")'><path d='M0-9Q5-2 3.4 1.6 2 5 0 5-2 5-3.4 1.6-5-2 0-9z' fill='#ff8a1e'/><path d='M0-4Q2.4 0 1.6 2 0 4-1.6 2-2.4 0 0-4z' fill='#ffe6a0'/></g>";
  const ART = {
    "pal.raven": "<path d='M9 47Q14 25 32 20 32 9 42 9 50 9 52 16L62 21 51 23Q52 40 37 47L24 50 5 60z' fill='#14141d' stroke='#7484ad' stroke-width='1.3'/><path d='M17 45Q24 32 40 29 40 41 28 46z' fill='#232434'/><path d='M36 47v11M30 49v9M27 60h13' stroke='#8a7a66' stroke-width='2'/>" + eye(44, 16, 1.8),
    "pal.skull": "<path d='M18 34Q2 28 7 6 14 16 20 14 20 4 30 1 28 11 36 12 44 8 45 2 54 14 50 26 60 26 59 40 52 34 46 40z' fill='#0f93ab' opacity='.8'/><path d='M21 32Q11 26 14 15 20 22 26 19 30 13 34 19 42 20 43 28z' fill='#8ff4ff' opacity='.75'/>" + SK(33, 41, 1.25, "#7cf6ff"),
    "pal.spider": "<path d='M32 0v18' stroke='#cfd6e8' stroke-width='1' opacity='.7'/><path d='M26 34 13 22 5 30M25 38 10 34 3 45M26 43 13 47 9 59M28 46 21 55 22 63M38 34l13-12 8 8M39 38l15-4 7 11M38 43l13 4 4 12M36 46l7 9-1 8' stroke='#8d7d7d' stroke-width='2.4' fill='none' stroke-linejoin='round'/><ellipse cx='32' cy='29' rx='11' ry='13' fill='#120c0d' stroke='#7d6a6a' stroke-width='1.2'/><path d='M32 21l4 6-4 6-4-6zM32 34l3 4-3 3-3-3z' fill='#c81810'/><circle cx='32' cy='45' r='6.6' fill='#1d1415' stroke='#7d6a6a' stroke-width='1.2'/>" + [[29.6, 47], [34.4, 47], [28, 44], [36, 44]].map((q) => "<circle cx='" + q[0] + "' cy='" + q[1] + "' r='1.3' fill='#ff4a2a'/>").join(""),
    "hat.crown": "<path d='M8 48 3 20l10 14L16 9l9 22L32 2l7 29 9-22 3 25 10-14-5 28z' fill='#352c2b' stroke='#a08f80' stroke-width='1.5' stroke-linejoin='round'/><path d='M7 46h50v9H7z' fill='#4a3a30' stroke='#a08f80' stroke-width='1.3'/><path d='M4 57l6-4M60 57l-6-4M20 60l1-5M43 60l-1-5' stroke='#a08f80' stroke-width='1.6'/>" + [16, 32, 48].map((x) => "<ellipse cx='" + x + "' cy='50.5' rx='3.4' ry='3.8' fill='#e01624'/><circle cx='" + (x - 1) + "' cy='49' r='1' fill='#ffb0a8'/>").join(""),
    "hat.candles": "<path d='M4 50q4-7 28-7t28 7q-3 9-28 9T4 50z' fill='#1d1512' stroke='#6d543f' stroke-width='1.6'/><path d='M4 46l5 4M12 40l4 5M60 46l-5 4M52 40l-4 5M16 61l3-5M45 61l-3-5' stroke='#8a6c50' stroke-width='1.7'/>" + [[11, 30], [21, 24], [32, 19], [43, 24], [53, 30]].map((q) => "<path d='M" + (q[0] - 3.2) + " " + q[1] + "h6.4V48h-6.4z' fill='#d8c7a3' stroke='#5a4834' stroke-width='.8'/>" + FL(q[0], q[1] - 5, 1.25)).join(""),
    "hat.eye": "<path d='M32 46Q30 56 23 62M36 46q2 8 9 14M27 45q-4 8-13 11M42 44q3 6 11 7' stroke='#8f1d18' stroke-width='2.2' fill='none'/><circle cx='32' cy='28' r='20' fill='#e6dac4'/><path d='M14 22l9 3M16 36l8-3M49 20l-8 4M50 35l-8-2M30 47l1-7' stroke='#c23a30' stroke-width='1.2'/><circle cx='32' cy='28' r='11.5' fill='#d42a0e'/><circle cx='32' cy='28' r='8' fill='#ff7a26'/><ellipse cx='32' cy='28' rx='2.8' ry='9' fill='#120404'/><path d='M10 27Q14 5 32 5t22 22Q46 13 32 13T10 27zM10 30q5 20 22 20t22-20Q46 43 32 43T10 30z' fill='#4a1a17' stroke='#a5574c' stroke-width='1'/>",
    "aura.moths": [[20, 22, 1.05, -20], [45, 15, 0.7, 25], [44, 45, 0.95, 12], [15, 50, 0.6, -35]].map((q) => "<g transform='translate(" + q[0] + " " + q[1] + ") rotate(" + q[3] + ") scale(" + q[2] + ")'><path d='M0-3Q8-17 17-11 17 0 7 1 13 8 7 14 1 10 0 3-1 10-7 14-13 8-7 1-17 0-17-11-8-17 0-3z' fill='#b9a37f' stroke='#3a2a1c'/><circle cx='-10' cy='-7' r='2.7' fill='#1a0e08'/><circle cx='10' cy='-7' r='2.7' fill='#1a0e08'/><circle cx='-10' cy='-7' r='1.1' fill='#ff8a3a'/><circle cx='10' cy='-7' r='1.1' fill='#ff8a3a'/><path d='M0-7V8' stroke='#1a120c' stroke-width='2.6' stroke-linecap='round'/></g>").join(""),
    "aura.ash": "<path d='M32 60q-11-1-10-13 1-7 6-9-1-5 4-6 5 1 4 6 5 2 6 9 1 12-10 13z' fill='#0a0709' stroke='#6d3a22' stroke-width='1'/>" + [[12, 48, 4], [20, 32, 3], [10, 22, 2.6], [24, 12, 3.4], [40, 20, 4], [52, 34, 3], [46, 50, 3.6], [55, 14, 2.4], [35, 5, 2]].map((q, i) => "<path transform='translate(" + q[0] + " " + q[1] + ") rotate(" + i * 47 + ") scale(" + q[2] / 4 + ")' d='M-6-2-1-7 6-3 5 4-2 7z' fill='#160b08' stroke='#ff7a26' stroke-width='2.2'/>").join(""),
    "aura.mist": "<path d='M27 8q5-3 10 0l2 12-1 30h-5l-1-18-1 18h-5l-1-30z' fill='#0a0a10' stroke='#53607c' stroke-width='1'/>" + [[2, 50, 44, 0.55], [14, 57, 48, 0.8], [8, 43, 34, 0.35], [30, 47, 30, 0.45]].map((q) => "<path d='M" + q[0] + " " + q[1] + "q" + q[2] / 4 + "-8 " + q[2] / 2 + "-1t" + q[2] / 2 + "-1' stroke='#c4d6e6' stroke-width='6.5' stroke-linecap='round' fill='none' opacity='" + q[3] + "'/>").join(""),
    "altar.skulls": "<ellipse cx='32' cy='46' rx='30' ry='12' fill='#2c2a30' stroke='#0c0a0d'/><ellipse cx='32' cy='44' rx='24' ry='8' fill='none' stroke='#ff3a22' stroke-width='1.6'/>" + "<path d='M29 14h6v14h-6z' fill='#cbb994'/>" + FL(32, 9, 1.2) + SK(12, 40, 0.68) + SK(52, 40, 0.68) + SK(24, 48, 0.8, "#ff5a2a") + SK(42, 49, 0.8),
    "altar.roses": "<path d='M4 45Q18 58 32 50T60 42M4 50q14-12 28-3t28 6' fill='none' stroke='#5a4a34' stroke-width='3'/><path d='M10 50l-4 7M20 54l0 7M46 48l5 6M55 44l6-4M28 50l-3-7' stroke='#8a7452' stroke-width='2'/>" + [[32, 26, 1.5], [13, 38, 0.85], [51, 36, 0.9]].map((q) => "<g transform='translate(" + q[0] + " " + q[1] + ") scale(" + q[2] + ")'><path d='M0-12Q9-13 11-5 14 4 5 10-5 13-10 6-14-3-7-9-4-12 0-12z' fill='#6d0914' stroke='#1d0205'/><path d='M-10-3Q-3 6 10-3M-7 7Q2 9 9 3' stroke='#2a0308' stroke-width='1.6' fill='none'/><path d='M0-7q6 0 5 5-4 5-8 1-1-5 3-6zM-2-3q3-2 4 1' fill='#a5101e' stroke='#2a0308'/></g>").join(""),
    "knife.bone": "<g transform='rotate(45 32 32)'><path d='M27 36Q24 12 36-8 40 14 37 36z' fill='#dccfae' stroke='#4a3a28'/><path d='M27 31l-6-3 6-3M27 23l-5-4 6-2M29 14l-4-4 6-1' fill='#dccfae' stroke='#4a3a28'/><rect x='21' y='36' width='22' height='5' rx='2.4' fill='#b7a57f' stroke='#2a1c12'/><rect x='28' y='41' width='8' height='14' rx='2' fill='#3a1914'/><path d='M28 45h8M28 50h8' stroke='#b01c18' stroke-width='1.6'/>" + SK(32, 61, 0.55, "#ff4a2a") + "</g>",
    "knife.key": "<g transform='rotate(45 32 32)' stroke='#1a1210' stroke-width='1'><path d='M29.5 42V4L32-9 34.5 4V42z' fill='#8c7c6c'/><path d='M34 2h12v5h-6v4h4v4h-4v4h6v5H34z' fill='#776757'/><rect x='27' y='38' width='10' height='4' rx='1.5' fill='#a5652f'/><path fill-rule='evenodd' d='M32 41q12 0 12 12T32 66 20 53t12-12zm0 6q-6 0-6 6.5t6 6.5 6-6.5-6-6.5z' fill='#8c7c6c'/></g>",
  };
  // Πορτρέτο μορφής (assets/ui/looks_c.webp: πάνω οι έξι κανονικές, κάτω οι σκοτεινές, φωτογραφίες των ίδιων των σχημάτων)
  // General και Deathbringer: assets/ui/mythic_c.webp, πάνω άντρας και κάτω γυναίκα
  const two = (id) => ["santa2", "shade2"].indexOf(id),
    face = (id) => (two(id) < 0 ? "--i:" + MON6.indexOf(id.replace("2", "")) + ";--r:" + (/2$/.test(id) ? 1 : 0) : "--i:" + two(id) + ";--r:" + (HUMAN.girl ? 1 : 0)),
    art = (g) =>
      g.big ? "<picture class=\"rdP " + (two(g.id) < 0 ? "lkP" : "myP") + "\" style=\"" + face(g.id) + "\"></picture>"
        : g.key === "trail.eye" ? ""
          : svg(ART[g.key]);
  // Το κουτί: σιδερένιο, με αλυσίδες. st 0 δεν κερδήθηκε ακόμη, 1 περιμένει να ανοίξει (φως στις χαραμάδες), 2 ανοιχτό
  let gid = 0;
  const box = (st) => {
    const g = "bx" + ++gid,
      I = st ? "#8f7a5a" : "#56607a",
      F = st ? "#33231d" : "#171b28";
    return svg(
      (st ? "<ellipse cx='32' cy='36' rx='31' ry='27' fill='url(#" + g + ")'/>" : "") +
        (st === 2 ? "<path d='M8 28 15 9h34l7 19z' fill='#1a110e' stroke='" + I + "' stroke-width='2'/><path d='M12 28h40l-4-3H16z' fill='#ffb04a'/>" : "<path d='M8 28 12 14q20-7 40 0l4 14z' fill='" + F + "' stroke='" + I + "' stroke-width='2'/><path d='M20 12v16M44 12v16' stroke='" + I + "' stroke-width='3.4'/>") +
        "<path d='M8 29h48v27H8z' fill='" + F + "' stroke='" + I + "' stroke-width='2'/><path d='M20 29v27M44 29v27M8 51h48' stroke='" + I + "' stroke-width='3.4'/>" +
        (st === 1 ? "<path d='M9 28.500h46' stroke='#ffcf78' stroke-width='2.4'/><path d='M24 33v15M40 33v15' stroke='#ff9a3a' stroke-width='1' opacity='.8'/>" : "") +
        // κλειδαριά: ένα μάτι
        "<circle cx='32' cy='39' r='8.500' fill='#0b080a' stroke='" + I + "' stroke-width='2.2'/>" +
        (st ? "<path d='M25.500 39q6.500-6 13 0-6.500 6-13 0z' fill='#ff5a22'/><ellipse cx='32' cy='39' rx='1.300' ry='3.200' fill='#120404'/>" : "<path d='M25.500 39q6.500 3.500 13 0' stroke='#7d89a8' stroke-width='1.600' fill='none'/>"),
      st ? "<radialGradient id=\"" + g + "\"><stop stop-color=\"#ffb04a\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#ff7a1a\" stop-opacity=\"0\"/></radialGradient>" : "",
    );
  };

  return {
    POOL, KINDS, BOX, AT, SURE, TOOL, mine,
    kit: { V, melt, rod, ball, skull, svg }, // τα εργαλεία του σχεδιασμού, για το js/33a1-weapons.js
    art_: ART,
    size, TURN: (id) => MAKE["pal." + id].turn,
    earned, opened, owed, next, inside, whence, turn, table, sure, draw, open, seen, has, SEAT, dress, follow, knife, art, box, of,
    got: () => D().got,
    waiting: () => !!D().now, // κληρώθηκε, αλλά η σκηνή του δεν τελείωσε
    chances: () => table(D().now ? D().got.slice(0, -1) : D().got), // όσο δεν έχει φανεί, τα νούμερα με τα οποία κληρώθηκε
    certain: () => sure(D().now ? D().got.slice(0, -1) : D().got),
    all: () => opened() >= size(),
  };
})();
