// Όπλα του παίκτη (Appearance ➜ Weapon): τα εργαλεία των έξι κακών και τέσσερα καινούργια, όλα δώρα-έκπληξη
// (js/33a-gifts.js, είδος «knife»). Μόνο εμφάνιση: ίδια κίνηση, ίδιο χτύπημα, ίδια απόσταση με το απλό μαχαίρι.
//
// Τα εργαλεία των κακών χτίζονται από τα ΙΔΙΑ σημεία με τα οποία έγιναν τα μοντέλα τους (tools/monsters: cleaver, syringe,
// mace, hook, tongs), μικρότερα και με τη λαβή στο χέρι του παίκτη. Έτσι δεν περιμένουν να κατέβει το μοντέλο του τέρατος.
// Το Πλάσμα δεν κρατά τίποτα, γι' αυτό έχει δικό του: τρία από τα νύχια του δεμένα σε ένα κόκαλο.
//
// ΑΞΟΝΕΣ. +z η μύτη, +y η κόψη (προς τα δάχτυλα), x το πάχος. Το χέρι πιάνει γύρω από το z = -0.06. Όρια, ώστε να μη βρίσκουν
// στο πάτωμα και στο σώμα: μπροστά ως 0.40, πίσω ως -0.24.
//
// Καινούργιο όπλο: μία γραμμή στο POOL, το σχήμα του στο MAKE και η εικόνα του στο ART. Στην οθόνη μπαίνει μόνο του.
const ARMS = (() => {
  const { V, melt, rod, ball, skull, svg } = GIFTS.kit;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) & 0xffff) / 0xffff;
  // σώμα εκ περιστροφής γύρω από το z· P: [z, ακτίνα]
  const lathe = (P, n) => new THREE.LatheGeometry(P.map((q) => new THREE.Vector2(Math.max(0.00001, q[1]), q[0])), n || 10).rotateX(Math.PI / 2),
    // επίπεδο κομμάτι από σίδερο· P: [z, y], w πάχος, b πόσο λοξές οι άκρες
    plate = (P, w, b, holes) => {
      const s = new THREE.Shape(P.map((q) => new THREE.Vector2(q[0], q[1])));
      (holes || []).forEach((h) => s.holes.push(new THREE.Path(h.map((q) => new THREE.Vector2(q[0], q[1])))));
      return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: !!b, bevelSize: b || 0, bevelThickness: b || 0, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2);
    },
    // σωλήνας πάνω σε καμπύλη· r(t) ακτίνα, flat: πόσο λεπτός στο x
    pipe = (pts, r, n, seg, flat) => {
      const c = new THREE.CatmullRomCurve3(pts),
        S = seg || 18,
        N = n || 7,
        P = [],
        I = [],
        X = V(1, 0, 0);
      for (let i = 0; i <= S; i++) {
        const o = c.getPoint(i / S),
          d = c.getTangent(i / S),
          u = V().crossVectors(d, X).normalize(),
          s = V().crossVectors(u, d).normalize(),
          k = typeof r === "function" ? r(i / S) : r;
        for (let j = 0; j < N; j++) {
          const a = (j / N) * Math.PI * 2,
            q = o.clone().addScaledVector(s, Math.cos(a) * k * (flat || 1)).addScaledVector(u, Math.sin(a) * k);
          P.push(q.x, q.y, q.z);
          if (i < S) I.push(i * N + j, (i + 1) * N + j, i * N + ((j + 1) % N), i * N + ((j + 1) % N), (i + 1) * N + j, (i + 1) * N + ((j + 1) % N));
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      return g;
    },
    ringZ = (r, w, z, n) => new THREE.TorusGeometry(r, w, 5, n || 12).translate(0, 0, z),
    // κοφτές έδρες
    facet = (g) => ((g = g.index ? g.toNonIndexed() : g), g.computeVertexNormals(), g),
    // σκοινί ή δέρμα τυλιγμένο στη λαβή, από το a ως το b
    wrap = (a, b, r, w, c, c2) => Array.from({ length: Math.round((b - a) / (w * 1.75)) + 1 }, (_, i) => [ringZ(r, w, a + i * w * 1.75, 10).rotateY(0), i % 2 ? c : c2 || c]),
    // κρίκοι που κρέμονται από τη λαβή προς τα κάτω, όταν το χέρι είναι δίπλα στο σώμα
    links = (z, y, n, s, c) => Array.from({ length: n }, (_, i) => [new THREE.TorusGeometry(s, s * 0.3, 5, 9).scale(0.72, 1, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(0, y + s + i * s * 1.55, z), c]);

  const IRON = 0x57534f,
    DARK = 0x2a2624,
    EDGE = 0xb9b4ac,
    WOOD = 0x3a2116,
    BRASS = 0x9a7334,
    BONE = 0xc9bb98;

  const MAKE = {
    // ---- Δήμιος: ο φαρδύς μπαλτάς ----
    cleaver() {
      const k = 0.7,
        m = (P) => P.map((q) => [q[0] * k - 0.06, q[1] * k]),
        edge = Array.from({ length: 15 }, (_, i) => {
          const x = 0.488 - (0.388 * i) / 14;
          return [x, 0.157 + 0.021 * Math.sin(Math.PI * Math.pow(Math.min(1, (0.5 - x) / 0.42), 0.8)) - (i === 4 || i === 9 || i === 10 ? 0.012 : 0)];
        }),
        ins = edge.map((q) => [q[0], q[1] - 0.03]),
        hole = Array.from({ length: 12 }, (_, i) => [0.455 + 0.0165 * Math.cos((i / 12) * 6.283), -0.012 + 0.0165 * Math.sin((i / 12) * 6.283)]);
      return [
        [plate(m([[0.082, -0.03], [0.13, -0.044], [0.3, -0.05], [0.47, -0.058], [0.497, -0.05], [0.505, 0.02], [0.5, 0.127], ...ins, [0.093, 0.127], [0.088, 0.05], [0.08, 0.024]]), 0.005, 0.0012, [m(hole)]), 0x4b4644],
        // η ακονισμένη λωρίδα, πιο λεπτή και πιο φωτεινή
        [plate(m([[0.5, 0.127], [0.5, 0.157], ...edge, [0.093, 0.145], [0.093, 0.127], ...ins.slice().reverse()]), 0.0022, 0), EDGE],
        // σκουριά κοντά στη ράχη
        [plate(m([[0.13, -0.036], [0.3, -0.042], [0.4, -0.046], [0.37, -0.012], [0.24, 0.004], [0.15, -0.01]]), 0.0078, 0), 0x5e3018],
        [lathe([[-0.14, 0], [-0.138, 0.012], [-0.13, 0.016], [-0.115, 0.0145], [-0.08, 0.012], [-0.035, 0.0125], [-0.005, 0.0145], [0.002, 0.0145], [0.002, 0]], 10), WOOD],
        [lathe([[-0.012, 0.0155], [-0.009, 0.0175], [0, 0.0175], [0.004, 0.0155]], 12), IRON],
        [lathe([[-0.132, 0.0155], [-0.129, 0.018], [-0.121, 0.018], [-0.118, 0.0155]], 12), IRON],
        ...[-0.09, -0.06, -0.03].map((z) => [new THREE.CylinderGeometry(0.0035, 0.0035, 0.029, 6).rotateZ(Math.PI / 2).translate(0, 0, z), EDGE]),
      ];
    },
    // ---- Γιατρός: η παλιά γυάλινη σύριγγα που φέγγει ----
    syringe() {
      const z = (x) => x * 0.92 - 0.045,
        P = (Q, n) => lathe(Q.map((q) => [z(q[0]), q[1] * 1.22]), n || 12);
      return [
        [P([[0.052, 0], [0.052, 0.0195], [0.215, 0.0195], [0.215, 0]]), 0x25430c, 0x3f7d08],
        // η στάθμη: πιο φωτεινό υγρό στη μέση
        [P([[0.07, 0.0199], [0.14, 0.0201], [0.145, 0.0198]]), 0x35600c, 0x7fc414],
        [P([[0.04, 0], [0.04, 0.025], [0.056, 0.025], [0.058, 0.0205]]), BRASS],
        [P([[0.205, 0.0205], [0.207, 0.0245], [0.225, 0.0245], [0.236, 0.012], [0.25, 0.006], [0.27, 0.005], [0.27, 0]]), BRASS],
        ...[0.6, 2.7, 4.8].map((a) => [rod(V(Math.cos(a) * 0.0262, Math.sin(a) * 0.0262, z(0.05)), V(Math.cos(a) * 0.0262, Math.sin(a) * 0.0262, z(0.215)), 0.003, 0.003, 5), BRASS]),
        // έμβολο: χοντρό όσο χρειάζεται για να το κλείνει η παλάμη
        [lathe([[-0.128, 0], [-0.126, 0.009], [-0.1, 0.0095], [-0.02, 0.0095], [-0.006, 0.012], [-0.006, 0]], 9), 0x6f665a],
        [new THREE.TorusGeometry(0.024, 0.0052, 6, 16).rotateY(Math.PI / 2).translate(0, 0, -0.15), BRASS],
        [rod(V(0, 0, z(0.262)), V(0, 0, z(0.42)), 0.0036, 0.0007, 6), 0xd4d8dc],
        [ball(0.0052, 0, 0.0015, z(0.42), 1, 1.3, 1, 7), 0x35600c, 0x9ae020],
      ];
    },
    // ---- Αρχιερέας: το βαρύ σκήπτρο, με κοντύτερο κοντάρι ----
    sceptre() {
      const k = 0.92,
        z = (x) => (x - 0.355) * k + 0.18, // το κεφάλι αρχίζει στα 18 εκατοστά
        P = (Q, n) => lathe(Q.map((q) => [z(q[0]), q[1] * k]), n || 10),
        gold = 0xa8843a,
        L = [
          [lathe([[-0.215, 0], [-0.212, 0.009], [-0.205, 0.011], [0.19, 0.0115], [0.19, 0]], 9), 0x3b2c1e],
          [lathe([[-0.205, 0.0115], [-0.2, 0.019], [-0.212, 0.021], [-0.232, 0.014], [-0.246, 0]], 9), gold],
          ...[-0.13, 0.015].map((q) => [lathe([[q - 0.012, 0.0115], [q - 0.007, 0.017], [q + 0.007, 0.017], [q + 0.012, 0.0115]], 10), gold]),
          [P([[0.3, 0.0125], [0.306, 0.02], [0.32, 0.016], [0.335, 0.024], [0.35, 0.024], [0.362, 0.015]]), gold],
          // μέσα στα πέταλα κάτι φέγγει, στο χρώμα των ματιών του
          [P([[0.355, 0.014], [0.37, 0.034], [0.4, 0.047], [0.43, 0.05], [0.46, 0.047], [0.49, 0.034], [0.505, 0.016], [0.515, 0.02], [0.53, 0.011], [0.555, 0]], 14), 0x241812, 0x4a1604],
        ];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283,
          prof = [[0.372, 0.03], [0.392, 0.062], [0.41, 0.066], [0.428, 0.084], [0.445, 0.066], [0.468, 0.06], [0.488, 0.03], [0.488, 0.012], [0.372, 0.012]].map((q) => [z(q[0]), q[1] * k]);
        L.push([plate(prof, 0.006, 0.0014).rotateZ(a), gold], [ball(0.0095, 0, 0, 0, 1, 1, 1, 7).translate(0, 0.086 * k, z(0.428)).rotateZ(a), 0xd0a850]);
      }
      return L;
    },
    // ---- Χασάπης: ο γάντζος ----
    hook() {
      const q = (x, y) => V(0, y * 0.92, x * 0.78 - 0.045);
      return [
        [pipe([q(0.05, 0), q(0.16, 0), q(0.29, 0), q(0.38, 0.018), q(0.43, 0.075), q(0.4, 0.14), q(0.325, 0.152), q(0.268, 0.112), q(0.262, 0.078)], (t) => 0.0098 * (t < 0.7 ? 1 : 1 - (t - 0.7) * 3.1), 8, 34), 0x837d78],
        [rod(V(0, 0, -0.108), V(0, 0, 0.004), 0.0145, 0.0155, 10), WOOD],
        [ball(0.0165, 0, 0, -0.11, 1, 1, 0.7, 10), WOOD],
        ...[-0.104, 0.002].map((z) => [lathe([[z - 0.006, 0.0165], [z - 0.003, 0.019], [z + 0.004, 0.019], [z + 0.007, 0.0165]], 10), IRON]),
        ...wrap(0.018, 0.05, 0.0105, 0.0032, 0x7a6448, 0x5d4a34),
      ];
    },
    // ---- Θερμαστής: η τσιμπίδα της φωτιάς, με τις δαγκάνες ακόμη πυρωμένες ----
    tongs() {
      const k = 0.74,
        L = [];
      [1, -1].forEach((s) => {
        const P = [[-0.12, 0.02], [0, 0.0105], [0.16, 0.012], [0.24, 0], [0.33, -0.045], [0.43, -0.062], [0.51, -0.03], [0.535, -0.004]].map((q, i) => V(s * 0.0042 * (i > 1 ? 1 : 0.4), s * q[1] * (i > 3 ? 0.98 : 0.9), q[0] * k - 0.06)),
          c = new THREE.CatmullRomCurve3(P),
          part = (a, b) => Array.from({ length: 8 }, (_, i) => c.getPoint(a + ((b - a) * i) / 7));
        L.push([pipe(part(0, 0.62), 0.0085, 6, 16, 0.6), 0x3b3634], [pipe(part(0.62, 0.84), 0.0092, 6, 8, 0.6), 0x4a2a1c, 0x3a0c00], [pipe(part(0.84, 1), (t) => 0.0092 - t * 0.004, 6, 8, 0.6), 0x501c08, 0xc8400a]);
        [[0.47, -0.05], [0.505, -0.03]].forEach(([x, y]) => L.push([rod(V(s * 0.004, s * y, x * k - 0.06), V(s * 0.004, s * (y + 0.026), x * k - 0.06), 0.0062, 0.0006, 5), 0x501c08, 0xe05a14]));
      });
      L.push([new THREE.CylinderGeometry(0.014, 0.014, 0.026, 10).rotateZ(Math.PI / 2).translate(0, 0, 0.24 * k - 0.06), 0x6a635e], [new THREE.CylinderGeometry(0.0075, 0.0075, 0.031, 6).rotateZ(Math.PI / 2).translate(0, 0, 0.24 * k - 0.06), 0x9a928a]);
      L.push([rod(V(0, 0, -0.105), V(0, 0, -0.015), 0.0135, 0.0125, 8), 0x1d1512], ...wrap(-0.1, -0.02, 0.0125, 0.0045, 0x3a2820, 0x2b1d17));
      return L;
    },
    // ---- Πλάσμα: τρία νύχια του, δεμένα σε κόκαλο ----
    claw() {
      const L = [
        [pipe([V(0, -0.006, -0.135), V(0, 0.002, -0.09), V(0, 0, -0.04), V(0, -0.004, 0.02)], (t) => 0.0125 + 0.004 * Math.pow(Math.abs(t - 0.5) * 2, 3), 8, 12), 0xa99c80],
        [ball(0.0165, 0.006, -0.012, -0.14, 1, 1, 1, 9), 0xb8ab8c], [ball(0.0165, -0.004, 0.008, -0.143, 1, 1, 1, 9), 0xb8ab8c],
        [ball(0.026, 0, 0.002, 0.03, 0.75, 1.35, 0.95, 10), 0x8d8069],
      ];
      [[-0.03, -0.055, 0.2, 0.02], [0.004, 0.0, 0.25, 0.065], [0.036, 0.05, 0.215, 0.125]].forEach(([y0, y1, l, y2], i) => {
        const x = (i - 1) * 0.009;
        L.push([pipe([V(x * 0.4, y0, 0.03), V(x, y1 - 0.012, 0.03 + l * 0.36), V(x, y1 - 0.004, 0.03 + l * 0.72), V(x, y2, 0.05 + l)], (t) => 0.0175 * Math.pow(1 - t, 0.7) + 0.0004, 7, 16, 0.62), [0x3a2c30, 0x2a1f23, 0x3a2c30][i], 0x060203]);
        L.push([ball(0.0165, x * 0.4, y0, 0.036, 0.8, 1, 1.1, 8), BONE]);
        // κόκκινη νυχιά: μια λεπτή ρωγμή που καίει στη ρίζα
        L.push([rod(V(x * 0.8 + 0.0085, y0 * 0.7 + y1 * 0.3 - 0.004, 0.05), V(x + 0.0072, y1 - 0.01, 0.03 + l * 0.42), 0.0018, 0.0005, 4), 0x2a0402, 0xb01808]);
      });
      return L.concat(wrap(-0.012, 0.012, 0.0165, 0.004, 0x4d2a20, 0x37201a), wrap(-0.1, -0.082, 0.0145, 0.0036, 0x4d2a20, 0x37201a));
    },

    // ==== Τέσσερα καινούργια ====
    // ---- Θραύσμα από μαύρο πάγο, δεμένο με σκοινί ----
    shard() {
      const L = [],
        spike = (o, d, l, r, c, e) => {
          // ακανόνιστο κρύσταλλο με πέντε έδρες και κοφτή μύτη
          const g = new THREE.CylinderGeometry(r * 0.72, r, l * 0.62, 5, 1).translate(0, l * 0.31, 0),
            t = new THREE.ConeGeometry(r * 0.72, l * 0.38, 5, 1).translate(0, l * 0.81, 0),
            q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
          [g, t].forEach((h) => L.push([facet(h.scale(0.5, 1, 1).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)).translate(o.x, o.y, o.z)), c, e]));
        };
      spike(V(0, 0, -0.03), V(0, 0.05, 1), 0.38, 0.043, 0x101f2d, 0x020910);
      spike(V(0.004, 0.02, 0.02), V(0.03, 0.42, 1), 0.2, 0.027, 0x1a3345, 0x030d16);
      spike(V(-0.004, -0.018, 0.015), V(-0.03, -0.36, 1), 0.15, 0.024, 0x172d3e, 0x030d16);
      spike(V(0, 0.015, 0.0), V(0.05, 1, 0.75), 0.085, 0.015, 0x27495c, 0x04121c);
      // φλέβες παγωμένου φωτός μέσα του
      [[0.0135, 0.004, 0.03, 0.0095, 0.016, 0.19], [0.0135, 0.018, 0.1, 0.0125, -0.006, 0.17], [-0.0135, 0.004, 0.05, -0.0095, 0.012, 0.21], [-0.0135, -0.014, 0.08, -0.012, 0.01, 0.14]].forEach((q) => L.push([rod(V(q[0] * 1.25, q[1], q[2]), V(q[3] * 1.25, q[4], q[5]), 0.0032, 0.001, 4), 0x0c2c40, 0x3fb4dc]));
      L.push([rod(V(0, 0, -0.125), V(0, 0, 0), 0.0105, 0.013, 7), 0x0f2030]);
      spike(V(0, 0, -0.115), V(0, -0.1, -1), 0.05, 0.013, 0x132a3e, 0x020a14);
      L.push(...wrap(-0.108, 0.012, 0.0145, 0.0046, 0x8d7550, 0x6f5a3c));
      // η άκρη του σκοινιού, ξεφτισμένη
      L.push([pipe([V(0, 0.016, -0.1), V(0.004, 0.036, -0.112), V(0.002, 0.062, -0.108), V(0.004, 0.086, -0.114)], 0.0042, 5, 10), 0x8d7550]);
      for (let i = 0; i < 5; i++) L.push([rod(V(0.004, 0.084, -0.114), V(0.004 + (rnd() - 0.5) * 0.02, 0.106 + rnd() * 0.012, -0.114 + (rnd() - 0.5) * 0.024), 0.0016, 0.0006, 4), 0xa88f66]);
      return L;
    },
    // ---- Το σπασμένο γλωσσίδι μιας καμπάνας ----
    clapper() {
      const G = 0x3f5a4c, // πράσινη πατίνα
        B = 0x6b5230,
        L = [
          [lathe([[-0.125, 0], [-0.123, 0.01], [-0.1, 0.0115], [0.02, 0.0105], [0.13, 0.014], [0.17, 0.022], [0.17, 0]], 9), 0x4a4038],
          // βαρύ αχλάδι από μπρούντζο
          [lathe([[0.15, 0.019], [0.178, 0.029], [0.205, 0.05], [0.232, 0.0605], [0.256, 0.057], [0.274, 0.04], [0.282, 0.024], [0.3, 0.0195], [0.318, 0.0225], [0.328, 0.016], [0.332, 0]], 16), B],
          [lathe([[0.196, 0.0435], [0.2, 0.049], [0.208, 0.0535], [0.213, 0.0525]], 16), G],
          [lathe([[0.146, 0.018], [0.15, 0.0245], [0.16, 0.0245], [0.165, 0.021]], 12), G],
          // ο κρίκος που έσπασε: μισός
          [new THREE.TorusGeometry(0.021, 0.0068, 6, 14, 4.1).rotateY(Math.PI / 2).rotateX(-0.6).translate(0, 0, -0.146), 0x4a4038],
        ];
      // κομμάτι από το χείλος της καμπάνας, σφηνωμένο πάνω του
      L.push([facet(plate([[0.2, 0.045], [0.222, 0.1], [0.25, 0.112], [0.262, 0.088], [0.29, 0.094], [0.276, 0.04]], 0.008, 0.0018)), 0x7a6136], [plate([[0.226, 0.086], [0.246, 0.1], [0.256, 0.08], [0.24, 0.07]], 0.0128, 0), G]);
      // ρωγμή που την κατέβασε στα δύο
      [[0.6, 0.212, 0.9, 0.236], [0.9, 0.236, 0.55, 0.252], [0.55, 0.252, 0.85, 0.272]].forEach(([a, z0, b, z1]) => {
        const r = (z) => (z < 0.232 ? 0.0525 + (z - 0.21) * 0.36 : z < 0.258 ? 0.0592 : 0.045);
        [0, Math.PI].forEach((p) => L.push([rod(V(Math.cos(a + p) * r(z0), Math.sin(a + p) * r(z0), z0), V(Math.cos(b + p) * r(z1), Math.sin(b + p) * r(z1), z1), 0.0034, 0.0028, 4), 0x050302]));
      });
      return L.concat(wrap(-0.1, -0.012, 0.013, 0.0046, 0x33201a, 0x281813), links(-0.158, 0.016, 3, 0.013, 0x4a4038));
    },
    // ---- Δρεπάνι από κόκαλο ----
    sickle() {
      const L = [],
        R = 0.128,
        c = V(0, 0.105, 0.125), // κέντρο του τόξου
        A = (t) => -2.0 + t * 3.75, // από τη λαβή ως τη μύτη
        at = (t, r) => V(0, c.y + Math.sin(A(t)) * r, c.z + Math.cos(A(t)) * r),
        N = 22,
        P = [];
      // λεπίδα: παχιά ράχη έξω, κόψη μέσα
      for (let i = 0; i <= N; i++) P.push([at(i / N, R), at(i / N, R - 0.043 * Math.pow(1 - i / N, 0.62) - 0.0015)]);
      const pos = [],
        th = (i) => 0.0088 * (1 - (i / N) * 0.8);
      for (let i = 0; i < N; i++) {
        const [a, b] = P[i],
          [d, e] = P[i + 1],
          s = th(i),
          q = th(i + 1),
          v = (p, x) => [x, p.y, p.z];
        [[v(a, s), v(d, q), v(b, 0)], [v(b, 0), v(d, q), v(e, 0)], [v(d, -q), v(a, -s), v(b, 0)], [v(d, -q), v(b, 0), v(e, 0)], [v(a, -s), v(d, q), v(a, s)], [v(a, -s), v(d, -q), v(d, q)]].forEach((t) => t.forEach((p) => pos.push(...p)));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      L.push([g, 0xd6c9a8]);
      // σπόνδυλοι στη ράχη, που μικραίνουν ως τη μύτη
      for (let i = 0; i < 9; i++) {
        const t = 0.05 + i * 0.085,
          k = 1 - i * 0.075,
          o = at(t, R + 0.002),
          e = at(t - 0.02, R + 0.03 * k);
        L.push([ball(0.0125 * k, o.x, o.y, o.z, 1.15, 1, 1, 8), 0xb5a684], [rod(o, e, 0.0065 * k, 0.0012, 5), 0xc9bb98]);
      }
      // λαβή: ένα μηριαίο, δεμένο με δέρμα
      L.push([pipe([V(0, 0.004, -0.15), V(0, 0, -0.1), V(0, 0, -0.03), V(0, 0.004, 0.03), V(0, -0.002, 0.078)], (t) => 0.0125 + 0.0035 * Math.pow(Math.abs(t - 0.5) * 2, 3), 8, 14), 0xb8aa88]);
      [[0.007, 0.012], [-0.005, -0.008]].forEach(([x, y]) => L.push([ball(0.0165, x, y, -0.156, 1, 1, 1, 9), 0xc9bb98]));
      return L.concat(wrap(-0.095, -0.03, 0.014, 0.0042, 0x4a1712, 0x35110e), wrap(0.034, 0.066, 0.0145, 0.004, 0x4a1712, 0x35110e));
    },
    // ---- Σιδερένιος γάντζος· το φανάρι του είναι χωριστό κομμάτι (LAMP) που κρέμεται πάντα κατακόρυφα ----
    lantern() {
      const I = 0x4b4541,
        q = (z, y) => V(0, y, z);
      return [
        [pipe([q(-0.15, 0), q(-0.05, 0), q(0.08, 0), q(0.2, -0.004), q(0.285, -0.03), q(0.345, -0.02), q(0.36, 0.03), q(0.325, 0.062), q(0.288, 0.05), q(0.29, 0.03)], (t) => 0.0088 * (t < 0.75 ? 1 : 1 - (t - 0.75) * 2.6), 8, 40), I],
        [ball(0.016, 0, 0, -0.156, 1, 1, 1, 9), 0x6a625c],
        [rod(q(-0.106, 0), q(-0.012, 0), 0.0128, 0.0128, 9), 0x231712],
        ...[-0.106, -0.012].map((z) => [lathe([[z - 0.005, 0.0125], [z - 0.002, 0.0165], [z + 0.003, 0.0165], [z + 0.006, 0.0125]], 10), 0x6a625c]),
        // στριμμένο σίδερο
        ...Array.from({ length: 9 }, (_, i) => [new THREE.TorusGeometry(0.0092, 0.0026, 4, 10).rotateX(0.5).translate(0, 0, 0.02 + i * 0.017), 0x5b534e]),
        [rod(q(0.345, -0.022), q(0.4, -0.05), 0.0075, 0.0006, 6), 0x8a827a],
      ];
    },
  };
  // Το φανάρι: κρέμεται από το (0,0,0) προς το -y. Κλουβί με αιχμές και ένα κερί που φέγγει μόνο του, χωρίς να φωτίζει.
  const LAMP_AT = V(0, -0.024, 0.318),
    lamp = () => {
      const I = 0x3d3733,
        L = [[new THREE.TorusGeometry(0.012, 0.003, 5, 10).translate(0, -0.012, 0), I]],
        cone = (y0, r0, y1, r1) => new THREE.CylinderGeometry(r1, r0, Math.abs(y1 - y0), 6, 1).translate(0, (y0 + y1) / 2, 0);
      L.push([facet(cone(-0.052, 0.036, -0.024, 0.006)), 0x4b4541], [facet(cone(-0.143, 0.031, -0.136, 0.034)), 0x4b4541], [cone(-0.172, 0.0005, -0.143, 0.012), 0x4b4541]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283,
          x = Math.sin(a),
          z = Math.cos(a);
        L.push([rod(V(x * 0.031, -0.05, z * 0.031), V(x * 0.03, -0.138, z * 0.03), 0.0025, 0.0025, 4), I], [rod(V(x * 0.034, -0.05, z * 0.034), V(x * 0.048, -0.066, z * 0.048), 0.003, 0.0005, 4), 0x5b534e]);
      }
      L.push([rod(V(0, -0.136, 0), V(0, -0.105, 0), 0.0115, 0.0105, 8), 0xb9a98a, 0x3a1a04], [ball(0.0088, 0, -0.092, 0, 1, 1.75, 1, 8), 0, 0xf09030], [ball(0.0195, 0, -0.095, 0, 1, 1.35, 1, 10), 0x180c04, 0x8a3c08]);
      return L;
    };

  // ---- Το απλό μαχαίρι, που το έχουν όλοι: δουλεμένο ατσάλι, φαγωμένη κόψη, δέρμα τυλιγμένο στη λαβή, λίγη σκουριά ----
  const bare = () => {
    const spine = [[0.004, -0.0135], [0.06, -0.0145], [0.13, -0.014], [0.178, -0.0095], [0.21, 0.0005], [0.232, 0.0105]],
      cut = Array.from({ length: 13 }, (_, i) => {
        const z = 0.232 - (0.222 * i) / 12;
        return [z, 0.0105 + 0.0085 * Math.sin(Math.PI * 0.5 * Math.min(1, i / 5)) - (i === 6 || i === 9 ? 0.0016 : 0) - 0.002 * Math.max(0, i - 9)];
      }),
      ins = cut.map((q, i) => [q[0] - (i ? 0 : 0.006), q[1] - (i ? 0.0068 : 0.002)]);
    return [
      [plate([...spine.slice(0, 5), ...ins], 0.0042, 0.0008), 0x6b7178],
      [plate([spine[4], ...cut, ...ins.slice().reverse()], 0.0016, 0), 0xd3d8da], // η ακονισμένη λωρίδα
      [plate([[0.02, -0.0105], [0.13, -0.0108], [0.172, -0.0065], [0.13, -0.0062], [0.02, -0.0058]], 0.0064, 0), 0x33373d], // αυλάκι
      [plate([[0.008, -0.002], [0.026, -0.004], [0.034, 0.002], [0.022, 0.0065], [0.009, 0.006]], 0.0064, 0), 0x6f3d1f], // σκουριά στη ρίζα
      [plate([[0.092, -0.0135], [0.112, -0.0138], [0.106, -0.0112], [0.095, -0.0115]], 0.0064, 0), 0x7d4a28],
      [plate([[0.142, 0.004], [0.15, 0.0025], [0.153, 0.0055], [0.146, 0.007]], 0.0062, 0), 0x5e4433],
      [ball(0.0095, 0, 0.002, 0.0, 0.85, 2.5, 0.55, 10), 0x5d5348], // φυλακτήρας
      [ball(0.0055, 0, 0.0245, 0.0, 1, 1, 1, 7), 0x8b7a60], [ball(0.0055, 0, -0.0205, 0.0, 1, 1, 1, 7), 0x8b7a60],
      [rod(V(0, 0, -0.112), V(0, 0, -0.004), 0.0108, 0.0102, 9), 0x20140d],
      ...wrap(-0.104, -0.01, 0.0112, 0.0036, 0x5b3a22, 0x44291a),
      [lathe([[-0.128, 0], [-0.127, 0.009], [-0.12, 0.0142], [-0.112, 0.0142], [-0.107, 0.0112]], 10), 0x5d5348],
      [pipe([V(0.008, 0.01, -0.1), V(0.013, 0.026, -0.106), V(0.011, 0.045, -0.102)], 0.0026, 5, 8), 0x5b3a22], // η άκρη του δέρματος
    ];
  };

  const geo = {},
    // Όσα είναι πλακέ γέρνουν γύρω από τη λαβή: στο τρέξιμο η κάμερα τον βλέπει από πίσω, και αλλιώς θα φαινόταν μόνο η κόψη τους
    ROLL = { cleaver: -0.55, claw: -0.5, hook: -0.45, tongs: -0.45, sickle: -0.45, shard: -0.5 },
    build = (id) => geo[id] || (geo[id] = melt(MAKE[id]()).rotateZ(ROLL[id] || 0));

  // ---- Στο χέρι ----
  // Στο παιχνίδι το `knife` μπαίνει στο χέρι από το js/02b-human.js. Στην αρχική οθόνη ο ήρωας παίρνει εδώ δικό του, με το ίδιο
  // σχήμα και υλικό, ώστε ό,τι διαλέγεται να φαίνεται αμέσως στο βάθρο.
  const down = V(0, -1, 0),
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    va = V(),
    vb = V(),
    one = V(1, 1, 1);
  // Το φανάρι κρέμεται σαν εκκρεμές: μένει κατακόρυφο όπως κι αν γυρίσει το χέρι, και καθυστερεί λίγο πίσω από την κίνηση.
  const hang = () => {
    const m = new THREE.Mesh((geo.lamp = geo.lamp || melt(lamp()).scale(1.05, 1.05, 1.05)), LOOKS.trim(false)),
      p = V(),
      v = V();
    let t0 = 0;
    m.position.copy(LAMP_AT);
    m.userData.dyn = true;
    m.updateMatrixWorld = function (f) {
      THREE.Object3D.prototype.updateMatrixWorld.call(m, f);
      if (!m.parent) return;
      const n = performance.now() / 1000,
        dt = Math.min(0.05, n - t0);
      va.setFromMatrixPosition(m.matrixWorld);
      if (n - t0 > 0.4 || p.distanceTo(va) > 1) p.copy(va).addScaledVector(down, 0.1), v.set(0, 0, 0);
      else if (dt > 0) {
        // το βαρίδι: ελατήριο προς το σημείο κάτω από τον γάντζο, με αρκετή τριβή ώστε να μη στριφογυρίζει
        vb.copy(va).addScaledVector(down, 0.1).sub(p);
        v.addScaledVector(vb, 150 * dt).multiplyScalar(Math.max(0, 1 - 9 * dt));
        p.addScaledVector(v, dt);
      }
      t0 = n;
      vb.copy(p).sub(va).normalize();
      if (vb.y > -0.6) (vb.y = -0.6), vb.normalize(); // ποτέ πάνω από 53 μοίρες
      qa.setFromUnitVectors(down, vb);
      m.parent.getWorldQuaternion(qb);
      const w = Math.atan2(2 * (qb.w * qb.y + qb.x * qb.z), 1 - 2 * (qb.y * qb.y + qb.x * qb.x));
      qb.setFromAxisAngle(down, -w);
      m.matrixWorld.compose(va, qa.multiply(qb), one);
    };
    return m;
  };
  const holds = [knife],
    lampOf = (k) => {
      const on = ROAD.on("knife") === "lantern";
      if (on && !k.userData.lamp) k.add((k.userData.lamp = hang()));
      if (k.userData.lamp) k.userData.lamp.visible = on;
    },
    // δίνει σε όσα κρατούν οι ήρωες το σχήμα και το υλικό του διαλεγμένου
    put = () => {
      HUMAN.list.forEach((I) => {
        if (I.arm || !I.bones || HUMAN.dbg.wrap.children.includes(I.root)) return;
        const h = new THREE.Group();
        h.position.set(0, 0.09, 0.03);
        I.arm = new THREE.Mesh(knife.geometry, knife.material);
        I.arm.position.set(0, 0, 0.1);
        I.arm.castShadow = true;
        I.arm.frustumCulled = false;
        h.add(I.arm);
        I.bones.hand_r.add(h);
        holds.push(I.arm);
      });
      holds.forEach((k) => {
        k.geometry = knife.geometry;
        k.material = knife.material;
        lampOf(k);
      });
    };

  // ==== Εικόνες 64×64: η μύτη πάνω δεξιά, όπως στα άλλα μαχαίρια ====
  const G = (s) => "<g transform='rotate(45 32 32) translate(3.2 4.6) scale(.9)' stroke-linejoin='round' stroke-linecap='round'>" + s + "</g>",
    grip = (c, y, h) => "<rect x='28.500' y='" + y + "' width='7' height='" + h + "' rx='2.500' fill='" + c + "' stroke='#120b08' stroke-width='1'/>";
  Object.assign(GIFTS.art_, {
    "knife.cleaver": G("<path d='M27 38V-6l22 1q3 20 0 40l-15 3z' fill='#6d6663' stroke='#191312' stroke-width='1.400'/><path d='M43-5l6 .3q3 20 0 40l-6 1.200z' fill='#d8d3cb'/><path d='M30 8q6 2 4 10t-5 8z' fill='#7a3c1c' opacity='.75'/><circle cx='32' cy='-1' r='2.200' fill='#120c0c'/>" + grip("#5a3320", 38, 25) + "<path d='M27 40h10M27 60h10' stroke='#9a928a' stroke-width='2.600'/>"),
    "knife.syringe": G("<path d='M32-13V6' stroke='#e6ebee' stroke-width='2'/><path d='M29 4h6l2 6H27z' fill='#c39544' stroke='#2a1c0c'/><rect x='25' y='10' width='14' height='27' rx='2' fill='#26440c' stroke='#c39544' stroke-width='1.800'/><path d='M27.500 18h9v17h-9z' fill='#8fd81a'/><path d='M29 20v12' stroke='#e6ffb0' stroke-width='1.600' opacity='.8'/><rect x='23' y='36' width='18' height='4.500' rx='1.500' fill='#c39544' stroke='#2a1c0c'/><path d='M32 41v15' stroke='#8d8272' stroke-width='4'/><circle cx='32' cy='61' r='5' fill='none' stroke='#c39544' stroke-width='2.600'/>"),
    "knife.sceptre": G("<path d='M32 20v44' stroke='#6a4e30' stroke-width='5'/><path d='M27 44h10M27 23h10M28 64h8' stroke='#d6aa4c' stroke-width='3.400'/><path d='M32-13l4 7 9 5 5 8-5 7-9 5h-8l-9-5-5-7 5-8 9-5z' fill='#a47d32' stroke='#241608' stroke-width='1.400'/><path d='M32-7q8 5 7 12t-7 11q-6-4-7-11t7-12z' fill='#3a1c10' stroke='#e8c566' stroke-width='1.400'/><path d='M32-2q4 4 3.500 7.500T32 11q-3-2-3.500-5.500T32-2z' fill='#ff7a2a'/><circle cx='14' cy='7' r='2.600' fill='#e8c566'/><circle cx='50' cy='7' r='2.600' fill='#e8c566'/>"),
    "knife.hook": G("<path d='M32 40V10Q32-9 43-9T53 4Q53 13 45 16' fill='none' stroke='#1a1514' stroke-width='7'/><path d='M32 40V10Q32-9 43-9T53 4Q53 13 45 16' fill='none' stroke='#a8a19a' stroke-width='4.200'/><path d='M46 13l-6 5 7 1z' fill='#d8d2ca'/>" + grip("#5a3320", 39, 24) + "<path d='M27 41h10M27 62h10' stroke='#9a928a' stroke-width='3'/>"),
    "knife.tongs": G("<path d='M29 62Q31 40 32 27 43 18 42 4 41-7 33-9M35 62Q33 40 32 27 21 18 22 4 23-7 31-9' fill='none' stroke='#8a807a' stroke-width='4.200'/><path d='M42.500 8Q42-6 33-9M21.500 8Q22-6 31-9' fill='none' stroke='#ff6a1c' stroke-width='4.200'/><path d='M41-1l-6 1M23-1l6 1' stroke='#ffc070' stroke-width='2.400'/><circle cx='32' cy='27' r='4' fill='#b5aca4' stroke='#1a1514'/><path d='M28 44h8M28 49h8M28 54h8' stroke='#4a2f22' stroke-width='3.600'/>"),
    "knife.claw": G("<path d='M25 30Q10 12 19-9 21 10 30 26zM29 27Q23 4 34-15 33 6 36 26zM34 27Q37 10 52-4 45 14 40 30z' fill='#2b2026' stroke='#a5928f' stroke-width='1.300'/><path d='M22 21q-3-6-3-10M31 18q-1-6 0-11M39 20q2-6 5-10' stroke='#ff3a1c' stroke-width='1.700' fill='none'/><path d='M22 27q10-6 20 0l-4 9H26z' fill='#c9bb98' stroke='#2a2018' stroke-width='1.200'/><path d='M29 35h6l-1 22h-4z' fill='#d8cba8' stroke='#2a2018'/><circle cx='29.500' cy='60' r='4' fill='#d8cba8' stroke='#2a2018'/><circle cx='34.500' cy='60' r='4' fill='#d8cba8' stroke='#2a2018'/><path d='M28 38h8M28 42h8' stroke='#6d3427' stroke-width='3'/>"),
    "knife.shard": G("<path d='M24 38L16 15l10 9L31-14 41 6l-1 14 9-11-9 29z' fill='#17324a' stroke='#8fd4ee' stroke-width='1.500'/><path d='M31-14l2 30-4 21M41 6l-8 10M26 24l7-8' stroke='#5cc4e8' stroke-width='1.300' fill='none'/><path d='M31-14l10 20-8 10z' fill='#4d8fb0' opacity='.7'/>" + grip("#8d7550", 37, 23) + "<path d='M27 41l10-2M27 46l10-2M27 51l10-2M27 56l10-2' stroke='#c9ae7c' stroke-width='2.400'/><path d='M36 58q6 0 6 6' stroke='#c9ae7c' stroke-width='2.400' fill='none'/>"),
    "knife.clapper": G("<path d='M32 14v44' stroke='#74665a' stroke-width='5.600'/><path d='M44 2l9-8 5 8-4 3 3 9-11 2z' fill='#a5834a' stroke='#241608' stroke-width='1.200'/><path d='M28 17Q15 12 16 1T27-9h10Q49-8 48 1T36 17z' fill='#8c6c3c' stroke='#241608' stroke-width='1.400'/><path d='M17 3q15 6 30 0' stroke='#5f9078' stroke-width='3.400' fill='none'/><path d='M33-9l-4 7 5 5-4 6 3 8' stroke='#120a06' stroke-width='1.900' fill='none'/><path d='M28-9h8l-1-5h-6z' fill='#8c6c3c' stroke='#241608'/><path d='M28 38h8M28 43h8M28 48h8' stroke='#4a2f22' stroke-width='3.800'/><path d='M36 60a5 5 0 1 0-1 5' stroke='#8a7a6c' stroke-width='2.800' fill='none'/>"),
    "knife.sickle": G("<path d='M29 31Q22 6 38-6T64 6Q52-1 42 5T36 31z' transform='translate(-3 0)' fill='#e2d6b6' stroke='#3a2a1c' stroke-width='1.400'/><path d='M23 22l-6 1M22 13l-6-2M25 4l-5-5M32-3l-2-6M42-7l0-6' stroke='#c9bb98' stroke-width='3'/><path d='M35 28Q33 12 40 5T57 4' stroke='#fff8e2' stroke-width='1.300' fill='none'/>" + "<path d='M29 31h6l-1 27h-4z' fill='#cbbd9a' stroke='#2a2018'/><circle cx='29.500' cy='60' r='4.200' fill='#d8cba8' stroke='#2a2018'/><circle cx='35' cy='60' r='4.200' fill='#d8cba8' stroke='#2a2018'/><path d='M27.500 33h9M27.500 41h9M27.500 45h9M27.500 49h9' stroke='#8a2a20' stroke-width='3'/>"),
    "knife.lantern": "<g stroke-linecap='round' stroke-linejoin='round'><path d='M7 59 33 24Q42 8 53 13T50 25' fill='none' stroke='#1a1514' stroke-width='7'/><path d='M7 59 33 24Q42 8 53 13T50 25' fill='none' stroke='#9a918a' stroke-width='4'/><path d='M9 56l9-12' stroke='#5a3320' stroke-width='6.500'/><circle cx='47' cy='44' r='17' fill='#ff9a2a' opacity='.2'/><path d='M47 24l10 10H37z' fill='#7d746d' stroke='#1a1514'/><path d='M39 34h16l-1 19H40z' fill='#5a2a08' stroke='#8a8078' stroke-width='1.800'/><path d='M47 36q4.500 6 2.500 9.500-2.500 3-5 0Q42.500 42 47 36z' fill='#ffd070'/><path d='M43.500 34v19M50.500 34v19' stroke='#8a8078' stroke-width='1.600'/><path d='M38 53h18l-9 8z' fill='#7d746d' stroke='#1a1514'/><path d='M37 34l-4 4M57 34l4 4' stroke='#8a8078' stroke-width='2'/></g>",
  });
  // το απλό μαχαίρι, που το έχουν όλοι
  const PLAIN = svg(G("<path d='M27.5 37V5Q28-5 35.500-13 40 3 38.500 20L37 37z' fill='#6b7178' stroke='#1b1e22' stroke-width='1.300'/><path d='M35.500-13Q40 3 38.500 20L37 37h-2.600L35.600 19Q36.400 5 33.800-9z' fill='#d3d8da'/><path d='M30.500 6v27' stroke='#33373d' stroke-width='1.800'/><path d='M29 36l4 0-1-6z' fill='#7d4a28'/><rect x='28' y='39' width='8.500' height='21' rx='2.500' fill='#5b3a22' stroke='#120b08' stroke-width='1'/><path d='M28.500 45l7.500-3M28.500 50l7.500-3M28.500 55l7.500-3' stroke='#2a170d' stroke-width='1.500'/><rect x='23.500' y='35.500' width='17' height='4.500' rx='2.200' fill='#8b7a60' stroke='#1c140c'/><rect x='27.500' y='58' width='9.500' height='5' rx='2.300' fill='#6d6152' stroke='#1c140c'/>"));

  Object.keys(MAKE).forEach((k) => (ROAD.KNIFE[k] = { own: true }));
  return {
    MAKE, PLAIN, bare: () => (geo.bare = geo.bare || melt(bare())), build, put, holds, LAMP_AT, lamp: () => (geo.lamp = geo.lamp || melt(lamp()).scale(1.05, 1.05, 1.05)),
    // όσα έχει η οθόνη WEAPON, με τη σειρά της: δρόμος, δώρα, εργαλεία των κακών, καινούργια
    list: () => ROAD.S.concat(GIFTS.POOL).filter((g) => g.slot === "knife"),
  };
})();
