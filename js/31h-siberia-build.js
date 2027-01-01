// Σιβηρία: χτίσιμο των χώρων. Υλικά, εργαλεία και ο κόσμος που τρέχει έξω: js/31h-siberia-look.js.
// Κάθε εμπόδιο του levels/siberia.json (solids) έχει εδώ τη μορφή του (PROP)· ό,τι άλλο είναι διακόσμηση έξω από τον δρόμο.
// Χώροι (area): cars (τα πρώτα βαγόνια), roof (οι οροφές), under (η δεύτερη κλινάμαξα), engine (ταχυδρομείο, τέντερ, μηχανή).
// Στα cars κάθε βαγόνι είναι δική του ομάδα (SIB.ship.car) και ζωγραφίζονται μόνο όσα φαίνονται από εκεί που στέκεσαι.
(() => {
  const { add, B, cyl, rod, V, sagRope, glow, quiet, light, dyn, sweep, sack, ladder, sign, canvas } = SIB,
    PI = Math.PI,
    SH = SIB.ship;
  let M = null;

  // ---- Κοινά κομμάτια του βαγονιού ----
  // λάμπα οροφής: μπρούντζινη ροζέτα με γυάλινο καμπανάκι. Τη σβήνει και την ανάβει ο σκηνοθέτης (js/31b-scares.js, lampList)
  // k 0: νεκρή. Από βαγόνι σε βαγόνι ανάβουν λιγότερες, πιο αχνά και πιο κρύα
  const lamp = (g, x, z, top, k, c) => {
    cyl(g, 0.16, 0.2, 0.05, M.brass, x, top - 0.02, z, 0, 0, 14);
    cyl(g, 0.02, 0.02, 0.14, M.brass, x, top - 0.1, z, 0, 0, 6);
    const b = quiet(add(g, new THREE.SphereGeometry(0.1, 12, 8), k ? KIT.mats().bulb : M.bulbOff, x, top - 0.22, z));
    b.scale.y = 0.8;
    cyl(g, 0.115, 0.07, 0.07, M.brass, x, top - 0.16, z, 0, 0, 12);
    if (!k) return null;
    glow(g, x, top - 0.24, z, 1.1, c || 0xffa850, 0.2 + 0.28 * k);
    return light(g, c || 0xffb469, k, 10, x, top - 0.42, z);
  };
  // η νύχτα που μπαίνει από τα παράθυρα: γαλάζιο, χαμηλά. Σβήνει κι αυτή στη σήραγγα
  const night = (g, x, z, k) => light(g, 0x5c86d0, k || 0.55, 6.5, x, 1.45, z);
  // πάνω από κάθε πόρτα: η διαδρομή ως τη γέφυρα (λαμπάκια που σβήνουν ένα ένα) και το σήμα της σήραγγας
  const board = (g, x, y, z, ry) => {
    const q = new THREE.Group();
    B(q, 1.66, 0.3, 0.05, M.dark, 0, 0, 0);
    [-0.16, 0.16].forEach((e) => B(q, 1.7, 0.03, 0.07, M.brass, 0, e, 0.005));
    quiet(add(q, new THREE.PlaneGeometry(1.24, 0.25), SH.routeM, -0.17, 0, 0.03));
    quiet(add(q, new THREE.PlaneGeometry(0.27, 0.27), SH.tunM, 0.63, 0, 0.031));
    q.position.set(x, y, z);
    q.rotation.y = ry;
    g.add(q);
  };
  // η διαδρομή ζωγραφίζεται μία φορά κάθε φορά που σβήνει λαμπάκι: n από τα 12 μένουν αναμμένα
  const route = () => {
    const c = document.createElement("canvas");
    c.width = 496;
    c.height = 100;
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    SH.routeM = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.5, 1.5, 1.5) });
    SH.route = (n) => {
      const x = c.getContext("2d");
      x.fillStyle = "#0d0a08";
      x.fillRect(0, 0, 496, 100);
      x.fillStyle = "#3a2c1a";
      x.fillRect(40, 48, 380, 4);
      for (let i = 0; i < 12; i++) {
        const on = i >= 12 - n,
          a = 34 + i * 32;
        if (on) {
          const g = x.createRadialGradient(a, 50, 2, a, 50, 24);
          g.addColorStop(0, n < 4 ? "rgba(255,90,40,.9)" : "rgba(255,180,80,.9)");
          g.addColorStop(1, "rgba(255,140,40,0)");
          x.fillStyle = g;
          x.fillRect(a - 24, 26, 48, 48);
        }
        x.fillStyle = on ? (n < 4 ? "#ff9a70" : "#ffe2a8") : "#1f1912";
        x.beginPath();
        x.arc(a, 50, 8, 0, 6.3);
        x.fill();
      }
      SIB.bridgeArt(x, 450, 50, 34, n < 4 ? "#ff7a50" : "#c9a86a");
      t.needsUpdate = true;
    };
    SH.tunM = new THREE.MeshBasicMaterial({ map: canvas(128, 128, (x) => ((x.fillStyle = "#1a0f06"), x.fillRect(0, 0, 128, 128), SIB.tunnelArt(x, 64, 62, 42, "#ffc060"))), color: new THREE.Color(0.16, 0.16, 0.16) });
    SH.routeM.userData.keep = SH.tunM.userData.keep = true;
    SH.route(12);
  };
  // συρόμενη πόρτα με τζάμι· ανοίγει μόνη της όταν πλησιάζεις (js/31h-siberia.js)
  const slide = (g, o, mat, glass, big) => {
    const q = new THREE.Group(),
      w = (o.w || 1.4) - 0.1,
      h = 2.06;
    [-1, 1].forEach((s) => B(q, 0.13, h, 0.06, mat, s * (w / 2 - 0.065), h / 2, 0));
    B(q, w, 0.15, 0.06, mat, 0, h - 0.075, 0);
    B(q, w, big ? 0.34 : glass ? 0.78 : 1.0, 0.06, mat, 0, big ? 0.17 : glass ? 0.39 : 0.5, 0);
    if (!glass) B(q, w, 0.3, 0.06, mat, 0, 1.78, 0);
    const p = quiet(add(q, new THREE.PlaneGeometry(w - 0.24, big ? 1.58 : glass ? 1.14 : 0.62), glass ? M.clear : M.pane, 0, big ? 1.13 : glass ? 1.34 : 1.32, 0));
    p.renderOrder = 2;
    [-1, 1].forEach((s) => B(q, 0.03, 0.26, 0.05, M.brass, w / 2 - 0.1, 1.05, s * 0.045));
    SPEED.fuse(q);
    dyn(q);
    const m = new THREE.Group();
    m.add(q);
    m.position.set(o.x, 0, o.z);
    if (o.v) m.rotation.y = PI / 2;
    m.userData.dyn = true;
    g.add(m);
    return { o, q, a: 0, to: 0, w, move: (a) => (q.position.x = (o.dir || 1) * a * (w - 0.05)) };
  };

  // Τοίχος με παράθυρα κατά μήκος του z. s: −1 αριστερά, 1 δεξιά. wins: κέντρα παραθύρων
  const side = (g, x, s, z0, z1, wins, o) => {
    o = o || {};
    const lacq = o.iron ? M.black : M.green, // η καμπίνα είναι όλη σίδερο
      wd = o.iron ? M.iron : M.wood,
      len = z1 - z0,
      zc = (z0 + z1) / 2,
      W = o.ww || 1.16,
      lo = 0.95,
      hi = 2.02,
      inn = -s,
      put = (a, b, y0, y1, m, t) => b - a > 0.02 && B(g, t || 0.1, y1 - y0, b - a, m, x, (y0 + y1) / 2, (a + b) / 2);
    put(z0, z1, 0, lo, lacq);
    put(z0, z1, hi, 2.42, lacq);
    let a = z0;
    wins.forEach((w) => (put(a, w - W / 2, lo, hi, wd), (a = w + W / 2)));
    put(a, z1, lo, hi, wd);
    // σοβατεπί, κορνίζα, πηχάκια
    B(g, 0.05, 0.16, len, M.dark, x + inn * 0.07, 0.08, zc);
    B(g, 0.07, 0.05, len, wd, x + inn * 0.08, lo - 0.03, zc);
    B(g, 0.02, 0.018, len, M.brass, x + inn * 0.09, lo - 0.12, zc);
    B(g, 0.1, 0.07, len, wd, x + inn * 0.08, 2.4, zc);
    for (let z = z0 + 0.65; z < z1; z += 1.3) B(g, 0.03, 0.56, 0.9, lacq, x + inn * 0.06, 0.46, z), B(g, 0.025, 0.018, 0.84, M.brass, x + inn * 0.07, 0.7, z);
    wins.forEach((w, i) => {
      const p = quiet(add(g, new THREE.PlaneGeometry(W, hi - lo), M.pane, x, (lo + hi) / 2, w, 0, (inn * PI) / 2));
      p.renderOrder = 1;
      [-1, 1].forEach((e) => B(g, 0.15, hi - lo, 0.055, M.dark, x, (lo + hi) / 2, w + e * (W / 2 - 0.02)));
      B(g, 0.15, 0.05, W, M.dark, x, hi - 0.02, w);
      B(g, 0.05, 0.035, W, M.dark, x, 1.74, w);
      B(g, 0.24, 0.045, W + 0.1, wd, x + inn * 0.08, lo + 0.01, w);
      if (o.bare) return;
      // κουρτίνες: πτυχές από μισούς κυλίνδρους, άλλες ανοιχτές, άλλες μισόκλειστες
      rod(g, V(x + inn * 0.15, hi + 0.03, w - W / 2 - 0.12), V(x + inn * 0.15, hi + 0.03, w + W / 2 + 0.12), 0.012, M.brass, 5);
      const R = KIT.rnd(i * 13 + z0 * 7 + s),
        worn = o.worn || 0;
      // χιόνι που μπήκε από τις χαραμάδες
      if (worn > 3 && R() < 0.8) add(g, SIB.snowGeo(i), M.snow, x + inn * 0.16, -0.01, w + (R() - 0.5) * 0.5, 0, PI / 2).scale.set(0.55 + R() * 0.3, 0.14 + R() * 0.1, 0.3);
      if (worn > 1 && R() < worn * 0.14) B(g, 0.03, 0.14, W * 0.9, M.wood, x + inn * 0.14, 0.5 + R() * 0.2, w, 0.25 + R() * 0.3); // πηχάκι που ξεκόλλησε
      [-1, 1].forEach((e) => {
        if (R() < worn * 0.17) return; // κουρτίνα που λείπει
        const n = 3 + ((R() * 3) | 0);
        for (let k = 0; k < n; k++) cyl(g, 0.026 + R() * 0.012, 0.036 + R() * 0.016, hi - lo + 0.08, M.curtain, x + inn * 0.15, (lo + hi) / 2 - 0.03, w + e * (W / 2 + 0.06 - k * 0.062), 0, 0, 5, true);
      });
    });
    // σχάρα για βαλίτσες
    if (o.rack) {
      for (let k = 0; k < 3; k++) rod(g, V(x + inn * (0.14 + k * 0.13), 2.2 - k * 0.012, z0 + 0.4), V(x + inn * (0.14 + k * 0.13), 2.2 - k * 0.012, z1 - 0.4), 0.011, M.brass, 5);
      const R = KIT.rnd(z0 + s * 3 + 40);
      for (let z = z0 + 1; z < z1 - 0.9; z += 1.3) {
        rod(g, V(x + inn * 0.06, 2.06, z), V(x + inn * 0.42, 2.19, z), 0.013, M.brass, 5);
        if (R() < 0.55) bag(g, x + inn * 0.25, 2.21, z + 0.6, 0.62 + R() * 0.24, 0.2 + R() * 0.08, 0.3, R() < 0.5 ? M.dark : M.sack, PI / 2);
      }
    }
  };
  const bag = (g, x, y, z, w, h, d, m, ry) => {
    const q = new THREE.Group();
    B(q, w, h, d, m, 0, h / 2, 0);
    [-0.3, 0.3].forEach((k) => B(q, 0.04, h + 0.012, d + 0.014, M.dark, w * k, h / 2, 0));
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => B(q, 0.05, 0.05, 0.03, M.brass, a * (w / 2 - 0.02), h - 0.03, b * (d / 2))));
    B(q, 0.16, 0.025, 0.03, M.brass, 0, h * 0.6, d / 2 + 0.02);
    q.position.set(x, y, z);
    q.rotation.y = ry || 0;
    g.add(q);
    return q;
  };
  // τοίχος στην άκρη με άνοιγμα για την πόρτα. n: προς τα πού κοιτά (1: +z)
  const end = (g, x0, x1, z, dx, w, n, o) => {
    const a = dx - w / 2,
      b = dx + w / 2,
      put = (p, q) => {
        if (q - p < 0.03) return;
        const see = o && o.see && q - p > 1.2; // μεγάλο παράθυρο προς το διπλανό βαγόνι: από το μισό μέτρο ως ψηλά
        if (see) {
          const c = (p + q) / 2,
            w = 1.5;
          B(g, q - p, 0.5, 0.1, M.green, c, 0.25, z);
          B(g, q - p, 0.65, 0.1, M.wood, c, 2.62, z);
          [-1, 1].forEach((e) => (B(g, (q - p - w) / 2, 1.8, 0.1, M.wood, c + e * (w / 2 + (q - p - w) / 4), 1.4, z), B(g, 0.055, 1.8, 0.16, M.dark, c + e * (w / 2), 1.4, z)));
          [0.5, 2.3].forEach((y) => B(g, w, 0.05, 0.16, M.dark, c, y, z));
          quiet(add(g, new THREE.PlaneGeometry(w, 1.8), M.clear, c, 1.4, z)).renderOrder = 2;
          return;
        }
        B(g, q - p, 0.95, 0.1, M.green, (p + q) / 2, 0.475, z);
        B(g, q - p, 1.95, 0.1, M.wood, (p + q) / 2, 1.925, z);
        B(g, q - p, 0.05, 0.16, M.wood, (p + q) / 2, 0.94, z);
        B(g, q - p, 0.16, 0.15, M.dark, (p + q) / 2, 0.08, z);
        if (q - p > 0.8 && !(o && o.bare)) {
          // καθρέφτης ή κάδρο
          B(g, 0.56, 0.72, 0.03, M.brass, (p + q) / 2, 1.58, z + n * 0.06);
          quiet(B(g, 0.48, 0.64, 0.02, M.black, (p + q) / 2, 1.58, z + n * 0.075));
        }
      };
    put(x0, a);
    put(b, x1);
    B(g, w, 0.84, 0.1, M.wood, dx, 2.48, z);
    [a, b].forEach((e) => B(g, 0.09, 2.1, 0.2, M.dark, e, 1.05, z));
    B(g, w + 0.16, 0.09, 0.2, M.dark, dx, 2.11, z);
    if (!(o && o.plain)) board(g, dx, 2.36, z + n * 0.085, n > 0 ? 0 : PI);
  };
  const ceil = (g, cx, hw, z0, z1, out) => {
    const P = [],
      n = 9;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * PI;
      P.push([cx + Math.cos(a) * hw, 2.4 + Math.sin(a) * 0.55]);
    }
    sweep(g, P, z0, z1, M.cream, true, 1.5).castShadow = false;
    for (let z = z0 + 1.3; z < z1 - 0.3; z += 2.6)
      for (let i = 0; i < n; i++) {
        const [a, b] = [P[i], P[i + 1]];
        quiet(rod(g, V(a[0], a[1] - 0.01, z), V(b[0], b[1] - 0.01, z), 0.03, M.wood, 5));
      }
    if (out) sweep(g, P.map((p) => [cx + (p[0] - cx) * 1.05, p[1] + 0.14]), z0, z1, M.roofM, false, 2);
  };
  const floor = (g, x0, x1, z0, z1, rx, rw) => {
    B(g, x1 - x0, 0.1, z1 - z0, M.floor, (x0 + x1) / 2, -0.05, (z0 + z1) / 2, 0, 0, 0, 2).castShadow = false;
    if (!rw) return;
    const p = quiet(add(g, new THREE.PlaneGeometry(rw, z1 - z0).rotateX(-PI / 2), M.runner, rx, 0.008, (z0 + z1) / 2)),
      u = p.geometry.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setY(i, (u.getY(i) * (z1 - z0)) / (rw * 2));
  };
  // φυσούνα ανάμεσα σε δύο βαγόνια: πτυχές από δέρμα, σιδερένιες πλάκες που πατάς
  const bellows = (g, x0, x1, z0, z1, gaps) => {
    B(g, x1 - x0, 0.1, z1 - z0, M.iron, (x0 + x1) / 2, -0.05, (z0 + z1) / 2);
    B(g, x1 - x0 - 0.3, 0.02, 0.9, M.steel, (x0 + x1) / 2, 0.012, (z0 + z1) / 2, 0, 0, 0.012);
    const n = 7;
    for (let i = 0; i < n; i++) {
      const z = z0 + ((z1 - z0) * (i + 0.5)) / n,
        e = i % 2 ? 0.09 : 0;
      [[x0, 1], [x1, -1]].forEach(([x, s]) => !(gaps && gaps === x && Math.abs(z - (z0 + z1) / 2) < 0.66) && B(g, 0.1, 2.44, (z1 - z0) / n + 0.02, M.black, x + s * e, 1.22, z));
      B(g, x1 - x0, 0.1, (z1 - z0) / n + 0.02, M.black, (x0 + x1) / 2, 2.46 - e, z);
    }
  };
  const swept = (n, a, b) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);

  // ---- Πράγματα ----
  const wine = (g, x, y, z) => (cyl(g, 0.032, 0.02, 0.07, M.pane, x, y + 0.12, z, 0, 0, 8, true), cyl(g, 0.004, 0.004, 0.08, M.pane, x, y + 0.045, z, 0, 0, 4), cyl(g, 0.028, 0.03, 0.006, M.pane, x, y + 0.004, z, 0, 0, 8));
  const chair = (g, x, z, ry) => {
    const q = new THREE.Group();
    B(q, 0.46, 0.07, 0.44, M.plush, 0, 0.45, 0);
    B(q, 0.5, 0.05, 0.48, M.dark, 0, 0.4, 0);
    [-1, 1].forEach((a) => (B(q, 0.045, 0.42, 0.045, M.dark, a * 0.2, 0.2, 0.19), B(q, 0.045, 1.0, 0.045, M.dark, a * 0.2, 0.5, -0.2)));
    B(q, 0.42, 0.42, 0.05, M.plush, 0, 0.78, -0.2);
    B(q, 0.46, 0.07, 0.06, M.dark, 0, 1.0, -0.2);
    q.position.set(x, 0, z);
    q.rotation.y = ry;
    g.add(q);
  };
  const table = (g, s, i, n) => {
    const x = (s.x0 + s.x1) / 2,
      z = (s.z0 + s.z1) / 2,
      w = s.x1 - s.x0,
      R = KIT.rnd(i * 5 + 3);
    cyl(g, 0.05, 0.08, 0.7, M.dark, x, 0.36, z, 0, 0, 8);
    B(g, 0.5, 0.04, 0.4, M.dark, x, 0.03, z);
    B(g, w, 0.035, 0.8, M.linen, x, 0.755, z);
    // το τραπεζομάντιλο πέφτει με πτυχές
    [-1, 1].forEach((e) => B(g, w, 0.26, 0.02, M.linen, x, 0.63, z + e * 0.4, e * 0.06));
    [s.x0, s.x1].forEach((a, k) => B(g, 0.02, 0.26, 0.8, M.linen, a, 0.63, z, 0, 0, (k ? 1 : -1) * 0.06));
    const X = n === 4 ? [x - w * 0.24, x + w * 0.24] : [x];
    X.forEach((a) =>
      [-1, 1].forEach((e) => {
        cyl(g, 0.13, 0.085, 0.02, M.china, a, 0.785, z + e * 0.24, 0, 0, 16);
        cyl(g, 0.085, 0.06, 0.03, M.china, a, 0.8, z + e * 0.24, 0, 0, 14);
        B(g, 0.014, 0.006, 0.17, M.steel, a + 0.17, 0.777, z + e * 0.24);
        B(g, 0.014, 0.006, 0.17, M.steel, a - 0.17, 0.777, z + e * 0.24);
        wine(g, a + 0.2, 0.775, z + e * 0.1);
        chair(g, a, z + e * 0.74, e > 0 ? PI : 0);
      }),
    );
    // μικρή λάμπα με κόκκινο καπέλο· το φως της το κάνουν οι λάμπες της οροφής
    const lx = s.x0 < 0 ? s.x0 + 0.22 : s.x1 - 0.22;
    cyl(g, 0.05, 0.07, 0.03, M.brass, lx, 0.79, z, 0, 0, 10);
    cyl(g, 0.012, 0.012, 0.2, M.brass, lx, 0.88, z, 0, 0, 5);
    quiet(cyl(g, 0.05, 0.11, 0.13, M.shade, lx, 1.02, z, 0, 0, 12, true));
    cyl(g, 0.05, 0.05, 0.22, M.dark, x + (R() - 0.5) * 0.2, 0.88, z, 0, 0, 10);
  };
  const PROP = {
    bench(g, s) {
      // δύο καναπέδες πλάτη με πλάτη, με ξύλινα μάγουλα στον διάδρομο
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        a = s.x0 < 0 ? s.x1 : s.x0;
      [-1, 1].forEach((e) => {
        B(g, w - 0.06, 0.13, 0.45, M.plushG, x, 0.42, z + e * 0.28);
        cyl(g, 0.065, 0.065, w - 0.06, M.plushG, x, 0.42, z + e * 0.49, 0, PI / 2, 8);
        B(g, w - 0.06, 0.3, 0.4, M.dark, x, 0.2, z + e * 0.24);
        B(g, w - 0.08, 0.5, 0.09, M.plushG, x, 0.75, z + e * 0.085, e * 0.07);
        for (let k = 0; k < 2; k++) cyl(g, 0.04, 0.04, w - 0.1, M.plushG, x, 0.66 + k * 0.22, z + e * 0.13, 0, PI / 2, 7);
      });
      B(g, w, 0.06, 0.17, M.wood, x, 1.02, z);
      B(g, 0.06, 1.0, 0.2, M.wood, a, 0.5, z);
      B(g, 0.06, 0.62, 0.98, M.wood, a, 0.31, z);
      B(g, 0.07, 0.05, 1.0, M.dark, a, 0.64, z);
      cyl(g, 0.022, 0.022, 0.2, M.brass, a + (s.x0 < 0 ? 0.05 : -0.05), 0.9, z, 0, 0, 6);
      [-1, 1].forEach((e) => quiet(B(g, 0.34, 0.2, 0.012, M.linen, x + e * 0.35, 0.9, z + 0.135, 0.07)));
    },
    bunk(g, s, i) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0,
        R = KIT.rnd(i * 3 + 1);
      B(g, w, 0.34, d, M.wood, x, 0.17, z);
      B(g, w - 0.04, 0.14, d - 0.05, M.plush, x, 0.42, z);
      const mess = R() < 0.6;
      if (mess) {
        // κουβέρτα που κάποιος μόλις την τίναξε
        B(g, w * 0.55, 0.05, d, M.linen, x + w * 0.16, 0.51, z, 0, 0.1, 0.02);
        B(g, w * 0.3, 0.14, d * 0.8, M.sack, x + w * 0.28, 0.55, z, 0, 0.3, 0.1);
      } else B(g, w * 0.7, 0.05, d - 0.06, M.sack, x + w * 0.1, 0.51, z);
      const pl = add(g, new THREE.SphereGeometry(0.2, 12, 8), M.china, s.x0 + 0.26, 0.56, z);
      pl.scale.set(0.8, 0.42, 1.55);
      // πάνω κουκέτα
      B(g, w, 0.07, d, M.wood, x, 1.5, z);
      B(g, w - 0.04, 0.11, d - 0.06, M.sack, x, 1.58, z);
      rod(g, V(s.x0 + 0.1, 1.82, z + (i % 2 ? -1 : 1) * (d / 2 - 0.04)), V(s.x1 - 0.1, 1.82, z + (i % 2 ? -1 : 1) * (d / 2 - 0.04)), 0.014, M.brass, 5);
      [s.x0 + 0.1, s.x1 - 0.1].forEach((a) => rod(g, V(a, 1.54, z + (i % 2 ? -1 : 1) * (d / 2 - 0.04)), V(a, 1.82, z + (i % 2 ? -1 : 1) * (d / 2 - 0.04)), 0.012, M.brass, 5));
      const e = i % 2 ? -1 : 1;
      [0.5, 0.78].forEach((k) => rod(g, V(s.x1 - k, 0.34, z + e * (d / 2 + 0.03)), V(s.x1 - k, 1.6, z + e * (d / 2 + 0.03)), 0.014, M.brass, 5));
      for (let y = 0.6; y < 1.5; y += 0.28) rod(g, V(s.x1 - 0.5, y, z + e * (d / 2 + 0.03)), V(s.x1 - 0.78, y, z + e * (d / 2 + 0.03)), 0.011, M.brass, 5);
    },
    table4: (g, s, i) => table(g, s, i, 4),
    table2: (g, s, i) => table(g, s, i, 2),
    trunks(g, s) {
      bag(g, s.x0 + 0.72, 0, s.z0 + 0.75, 1.35, 0.72, 0.8, M.dark, 0.04);
      bag(g, s.x0 + 0.62, 0.72, s.z0 + 0.72, 0.95, 0.42, 0.56, M.sack, -0.12);
      bag(g, s.x0 + 0.66, 0, s.z0 + 1.95, 1.1, 0.6, 0.72, M.red, 0.1);
      bag(g, s.x0 + 0.62, 0.6, s.z0 + 1.95, 0.72, 0.24, 0.5, M.dark, 0.5);
    },
    crates(g, s, i) {
      const w = s.x1 - s.x0,
        d = s.z1 - s.z0,
        x = (s.x0 + s.x1) / 2;
      KIT.crate(g, w * 0.94, 0.78, d * 0.52, M.wood, x, 0.39, s.z0 + d * 0.28);
      KIT.crate(g, w * 0.7, 0.58, d * 0.38, M.wood, x + 0.12, 0.29, s.z0 + d * 0.77);
      if (s.h > 1.2) KIT.crate(g, w * 0.62, 0.56, d * 0.36, M.wood, x - 0.06, 1.06, s.z0 + d * 0.27);
      void i;
    },
    bike(g, s) {
      // ποδήλατο ακουμπισμένο στον τοίχο
      const q = new THREE.Group();
      [-0.52, 0.52].forEach((a) => {
        add(q, new THREE.TorusGeometry(0.33, 0.022, 6, 24), M.black, a, 0.35, 0);
        for (let k = 0; k < 6; k++) rod(q, V(a, 0.35, 0), V(a + Math.cos(k * 1.047) * 0.32, 0.35 + Math.sin(k * 1.047) * 0.32, 0), 0.004, M.steel, 3);
      });
      [[-0.52, 0.35, -0.15, 0.82], [-0.15, 0.82, 0.38, 0.86], [-0.15, 0.82, 0.02, 0.32], [0.02, 0.32, 0.38, 0.86], [-0.52, 0.35, 0.02, 0.32], [0.52, 0.35, 0.36, 1.0], [-0.15, 0.82, -0.18, 0.95]].forEach((p) => rod(q, V(p[0], p[1], 0), V(p[2], p[3], 0), 0.018, M.red, 6));
      B(q, 0.26, 0.05, 0.13, M.dark, -0.2, 0.97, 0);
      rod(q, V(0.36, 1.0, -0.24), V(0.36, 1.0, 0.24), 0.014, M.steel, 5);
      q.position.set(s.x0 + 0.42, 0, (s.z0 + s.z1) / 2);
      q.rotation.set(0, PI / 2, 0.16, "YXZ");
      g.add(q);
    },
    range(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0;
      B(g, w, 0.9, d, M.black, x, 0.45, z);
      B(g, w + 0.05, 0.05, d + 0.04, M.iron, x, 0.92, z);
      rod(g, V(s.x1 + 0.06, 0.8, s.z0 + 0.2), V(s.x1 + 0.06, 0.8, s.z1 - 0.2), 0.02, M.brass, 6);
      for (let i = 0; i < 4; i++) B(g, 0.03, 0.44, 1.1, M.iron, s.x1 + 0.005, 0.42, s.z0 + 0.8 + i * 1.45), B(g, 0.03, 0.03, 0.4, M.brass, s.x1 + 0.03, 0.6, s.z0 + 0.8 + i * 1.45);
      quiet(B(g, 0.02, 0.05, 0.7, M.fire, s.x1 + 0.012, 0.16, s.z0 + 2.25));
      [[0.7, 0.2, 0.26], [1.6, 0.16, 0.16], [2.6, 0.22, 0.3], [4.2, 0.15, 0.2]].forEach(([a, r, h], i) => (cyl(g, r, r * 0.95, h, i % 2 ? M.brass : M.iron, x + (i % 2 ? 0.2 : -0.1), 0.95 + h / 2, s.z0 + a, 0, 0, 16), i % 2 || cyl(g, r + 0.01, r + 0.01, 0.02, M.steel, x - 0.1, 0.96 + h, s.z0 + a, 0, 0, 16)));
      B(g, w * 0.8, 0.5, d * 0.8, M.iron, s.x0 + 0.5, 2.25, z, 0, 0, 0.1);
      rod(g, V(s.x0 + 0.95, 1.72, s.z0 + 0.3), V(s.x0 + 0.95, 1.72, s.z1 - 0.3), 0.014, M.steel, 5);
      for (let i = 0; i < 11; i++) {
        // κουτάλες και τηγάνια που κρέμονται· όλα γέρνουν μαζί
        const a = s.z0 + 0.5 + i * 0.5;
        rod(g, V(s.x0 + 0.95, 1.72, a), V(s.x0 + 0.95, 1.4, a + 0.02), 0.009, M.steel, 4);
        cyl(g, 0.06 + (i % 3) * 0.035, 0.05 + (i % 3) * 0.03, 0.035, i % 2 ? M.brass : M.steel, s.x0 + 0.95, 1.36, a + 0.02, 0, PI / 2, 12);
      }
    },
    counter(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0;
      B(g, w, 0.9, d, M.wood, x, 0.45, z);
      B(g, w + 0.06, 0.05, d + 0.05, M.steel, x, 0.92, z);
      for (let i = 0; i < 3; i++) B(g, 0.03, 0.5, 1.1, M.dark, s.x0 - 0.005, 0.5, s.z0 + 0.7 + i * 1.3);
      for (let i = 0; i < 6; i++) cyl(g, 0.13, 0.09, 0.022, M.china, x + 0.1, 0.96 + i * 0.022, s.z0 + 0.6, 0, 0, 16);
      for (let i = 0; i < 4; i++) cyl(g, 0.12, 0.08, 0.022, M.china, x - 0.15, 0.96 + i * 0.022, s.z0 + 1.05, 0, 0, 16);
      B(g, 0.34, 0.04, 0.5, M.wood, x, 0.965, z + 0.5, 0, 0.2);
      B(g, 0.025, 0.012, 0.3, M.steel, x + 0.05, 1.0, z + 0.5, 0, 0.5);
      for (let r = 0; r < 2; r++) {
        B(g, 0.28, 0.035, d, M.wood, s.x1 - 0.16, 1.5 + r * 0.42, z);
        for (let i = 0; i < 12; i++) cyl(g, 0.05, 0.05, 0.14 + (i % 3) * 0.05, [M.brass, M.red, M.china, M.dark][(i + r) % 4], s.x1 - 0.16, 1.59 + (i % 3) * 0.025 + r * 0.42, s.z0 + 0.25 + i * 0.32, 0, 0, 9);
      }
    },
    sorter(g, s) {
      // θυρίδες με γράμματα και δέματα
      const x = (s.x0 + s.x1) / 2,
        d = s.z1 - s.z0,
        w = s.x1 - s.x0,
        R = KIT.rnd(33);
      B(g, 0.04, 2.1, d, M.dark, s.x0 + 0.05, 1.05, (s.z0 + s.z1) / 2);
      for (let r = 0; r < 6; r++) {
        B(g, w, 0.03, d, M.wood, x, 0.1 + r * 0.39, (s.z0 + s.z1) / 2);
        for (let c = 0; c < 9; c++) {
          const z = s.z0 + 0.28 + c * 0.55;
          if (r === 0) B(g, w, 2.0, 0.025, M.wood, x, 1.1, z - 0.27);
          if (r > 4) continue;
          const k = R();
          if (k < 0.55) for (let e = 0; e < 4; e++) quiet(B(g, 0.3, 0.2 + R() * 0.06, 0.012, M.paper, s.x1 - 0.2, 0.24 + r * 0.39, z - 0.14 + e * 0.05, 0, 0, 0.1 + R() * 0.16));
          else if (k < 0.8) B(g, 0.5, 0.2, 0.34, R() < 0.5 ? M.paper : M.sack, s.x1 - 0.35, 0.22 + r * 0.39, z);
        }
      }
      B(g, w, 2.0, 0.03, M.wood, x, 1.1, s.z1);
    },
    sacks(g, s) {
      [[0.35, 0.3, 0.5], [0.85, 0.32, 1.3], [0.4, 0.3, 2.1], [0.9, 0.28, 2.6], [0.55, 0.82, 0.9], [0.65, 0.8, 1.85]].forEach((p, i) => sack(g, s.x0 + p[0], p[1], s.z0 + p[2], 1.08, i * 1.7, ((i % 3) - 1) * 0.28));
    },
    maildesk(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      B(g, s.x1 - s.x0, 0.06, s.z1 - s.z0, M.wood, x, 0.86, z);
      [-1, 1].forEach((e) => B(g, s.x1 - s.x0 - 0.1, 0.84, 0.5, M.dark, x, 0.42, z + e * 0.72));
      cyl(g, 0.03, 0.03, 0.02, M.black, x - 0.2, 0.9, z + 0.3, 0, 0, 10);
      B(g, 0.1, 0.16, 0.06, M.brass, x - 0.15, 0.97, z + 0.1);
      for (let i = 0; i < 7; i++) quiet(B(g, 0.24, 0.005, 0.16, M.paper, x + 0.1 - i * 0.03, 0.893 + i * 0.005, z - 0.4 + i * 0.09, 0, i * 0.7));
      bag(g, x + 0.25, 0.89, z + 0.7, 0.4, 0.24, 0.3, M.sack, 0.4);
    },
    coal(g, s, i) {
      // σωρός από κάρβουνο με χιόνι που κάθισε στην πλάτη του
      const R = KIT.rnd(i * 11 + 2),
        w = s.x1 - s.x0,
        d = s.z1 - s.z0,
        nx = 20,
        nz = 20,
        pos = [],
        uv = [],
        H = [];
      for (let b = 0; b <= nz; b++)
        for (let a = 0; a <= nx; a++) {
          const u = (a / nx) * 2 - 1,
            v = (b / nz) * 2 - 1,
            wl = (s.x0 < -2.5 && u < 0) || (s.x1 > 2.5 && u > 0) ? 0 : Math.abs(u) ** 2.4,
            k = Math.max(0, 1 - Math.max(wl, Math.abs(v) ** 2.4));
          H.push([s.x0 + (w * a) / nx + (R() - 0.5) * 0.07, s.h * k ** 0.6 + (k > 0.05 ? (R() - 0.5) * 0.17 : -0.02), s.z0 + (d * b) / nz + (R() - 0.5) * 0.07]);
        }
      for (let b = 0; b < nz; b++)
        for (let a = 0; a < nx; a++) {
          const q = b * (nx + 1) + a;
          [q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2].forEach((e) => (pos.push(...H[e]), uv.push(H[e][0] * 0.9 + H[e][1] * 0.6, H[e][2] * 0.9 + H[e][1] * 0.7)));
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      add(g, geo, M.coal);
      const lump = new THREE.DodecahedronGeometry(0.13, 0);
      for (let k = 0; k < 26; k++) add(g, lump, M.coal, s.x0 + R() * w, 0.05, R() < 0.5 ? s.z0 - R() * 0.16 : s.z1 + R() * 0.16, R() * 3, R() * 3, 0).scale.setScalar(0.4 + R() * 0.8);
      const sn = add(g, SIB.snowGeo(i), M.snow, (s.x0 + s.x1) / 2, s.h - 0.16, (s.z0 + s.z1) / 2);
      sn.scale.set(w * 0.36, 0.24, d * 0.42);
    },
    firebox(g, s) {
      const z = s.z1,
        w = s.x1 - s.x0;
      B(g, w, 2.7, s.z1 - s.z0, M.black, 0, 1.35, (s.z0 + s.z1) / 2);
      cyl(g, 1.5, 1.5, 0.12, M.iron, 0, 1.75, z - 0.02, PI / 2, 0, 28);
      for (let i = 0; i < 24; i++) quiet(add(g, new THREE.SphereGeometry(0.035, 6, 4), M.steel, Math.cos(i * 0.262) * 1.4, 1.75 + Math.sin(i * 0.262) * 1.4, z + 0.05));
      // πόρτα της φωτιάς, μισάνοιχτη
      cyl(g, 0.46, 0.46, 0.1, M.rust, 0, 0.72, z + 0.05, PI / 2, 0, 20);
      const f = quiet(add(g, new THREE.CircleGeometry(0.34, 20), M.fire, 0, 0.72, z + 0.11));
      f.userData.dyn = true;
      SH.fire = f;
      cyl(g, 0.4, 0.4, 0.06, M.iron, -0.62, 0.72, z + 0.32, PI / 2, 0, 20).rotation.set(PI / 2, 0, 0.9);
      glow(g, 0, 0.75, z + 0.3, 2.2, 0xff6a24, 0.6);
      SH.fireL = light(g, 0xff7a30, 1.7, 9, 0, 0.9, z + 0.9);
      // καντράν, κρουνοί, σωλήνες
      [[-0.55, 2.35, 0.2], [0, 2.5, 0.26], [0.55, 2.35, 0.2], [0.95, 1.9, 0.14], [-0.95, 1.9, 0.14]].forEach(([x, y, r]) => (cyl(g, r * 1.14, r * 1.14, 0.08, M.brass, x, y, z + 0.08, PI / 2, 0, 20), quiet(add(g, new THREE.CircleGeometry(r, 20), M.dial, x, y, z + 0.125)), rod(g, V(x, y - r, z + 0.06), V(x, 1.4, z + 0.05), 0.016, M.brass, 5)));
      [-1.15, -0.75, 0.75, 1.15].forEach((x, i) => (rod(g, V(x, 0.3, z + 0.1), V(x, 2.6, z + 0.1), 0.045 - (i % 2) * 0.015, i % 2 ? M.brass : M.rust, 8), add(g, new THREE.TorusGeometry(0.1, 0.018, 6, 16), M.red, x, 1.3 + i * 0.12, z + 0.2)));
    },
    seat(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      cyl(g, 0.05, 0.09, 0.55, M.iron, x, 0.28, z, 0, 0, 8);
      cyl(g, 0.24, 0.22, 0.08, M.dark, x, 0.58, z, 0, 0, 16);
      B(g, 0.06, 0.4, 0.4, M.dark, s.x0 + 0.14, 0.9, z, 0, 0, 0.1);
    },
    tools(g, s) {
      const x = s.x0 + 0.3;
      B(g, 0.6, 0.5, 0.7, M.iron, x + 0.05, 0.25, (s.z0 + s.z1) / 2);
      [0, 0.16, 0.32].forEach((k, i) => (rod(g, V(x + k, 0.1, s.z0 + 0.1), V(x - 0.1 + k, 1.7 - i * 0.2, s.z0 - 0.02), 0.018, M.wood, 6), B(g, 0.24, 0.3, 0.03, M.steel, x + k, 0.62, s.z0 + 0.1 + i * 0.03)));
    },
    roofvent(g, s, i) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      if (i % 2) {
        // σόμπα: μπουρί με καπέλο
        cyl(g, 0.13, 0.15, 0.95, M.black, x, 0.45, z, 0, 0, 12);
        cyl(g, 0.02, 0.26, 0.14, M.black, x, 1.06, z, 0, 0, 12);
        cyl(g, 0.26, 0.28, 0.05, M.iron, x, 0.02, z, 0, 0, 14);
        (SH.smoke = SH.smoke || []).push([x, 1.1, z]);
      } else {
        cyl(g, 0.17, 0.24, 0.3, M.iron, x, 0.14, z, 0, 0, 14);
        add(g, new THREE.SphereGeometry(0.3, 16, 8, 0, 6.3, 0, 1.6), M.iron, x, 0.32, z).scale.y = 0.6;
        cyl(g, 0.31, 0.31, 0.05, M.rust, x, 0.32, z, 0, 0, 16);
      }
      add(g, SIB.snowGeo(i), M.snow, x + 0.05, -0.01, z + 0.35, 0, PI / 2).scale.set(0.62, 0.16, 0.45);
    },
    skylight(g, s) {
      // φεγγίτης: από κάτω φως, και κάποιοι που κάθονται ακίνητοι
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2,
        w = s.x1 - s.x0,
        d = s.z1 - s.z0;
      B(g, w, 0.24, 0.07, M.iron, x, 0.11, s.z0);
      B(g, w, 0.24, 0.07, M.iron, x, 0.11, s.z1);
      [s.x0, s.x1].forEach((a) => B(g, 0.07, 0.24, d, M.iron, a, 0.11, z));
      const t = SH.skyT || (SH.skyT = canvas(128, 256, (c, W, H) => {
        const q = c.createRadialGradient(W / 2, H / 2, 8, W / 2, H / 2, 150);
        q.addColorStop(0, "#ffb860");
        q.addColorStop(1, "#5a2c10");
        c.fillStyle = q;
        c.fillRect(0, 0, W, H);
        // τρεις από ψηλά: καπέλο, ώμοι, χέρια στα γόνατα
        [[38, 54], [90, 128], [40, 202]].forEach(([a, b], i) => {
          c.fillStyle = "rgba(18,10,6,.92)";
          c.beginPath();
          c.ellipse(a, b, 27, 15, 0, 0, 6.3);
          c.fill();
          c.beginPath();
          c.ellipse(a + (i === 1 ? -14 : 14), b, 15, 17, 0, 0, 6.3);
          c.fill();
          c.fillStyle = "rgba(46,28,16,1)";
          c.beginPath();
          c.arc(a, b, 11, 0, 6.3);
          c.fill();
        });
      }));
      const gm = SH.skyM || (SH.skyM = Object.assign(new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.05, 1.05, 1.05) }), {}));
      gm.userData.keep = true;
      quiet(add(g, new THREE.PlaneGeometry(w - 0.06, d - 0.06).rotateX(-PI / 2), gm, x, 0.16, z));
      const p = quiet(add(g, new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), M.pane, x, 0.25, z));
      p.renderOrder = 2;
      for (let k = -1; k <= 1; k++) B(g, w, 0.04, 0.04, M.iron, x, 0.26, z + k * d * 0.26);
      const l = light(g, 0xffa048, 0.9, 5, x, 1.1, z);
      void l;
      glow(g, x, 0.5, z, 2.2, 0xff9a40, 0.22);
    },
    hatch(g, s) {
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2;
      [[0, -0.38, 0.84, 0.08], [0, 0.38, 0.84, 0.08], [-0.38, 0, 0.08, 0.84], [0.38, 0, 0.08, 0.84]].forEach((q) => B(g, q[2], 0.16, q[3], M.iron, x + q[0], 0.07, z + q[1]));
      quiet(add(g, new THREE.PlaneGeometry(0.7, 0.7).rotateX(-PI / 2), M.dim, x, 0.03, z));
      // καπάκι ανοιχτό προς τα έξω
      const k = x < 39.9 ? -1 : 1,
        c = B(g, 0.8, 0.06, 0.8, M.iron, x + k * 0.72, 0.34, z, 0, 0, k * -0.95);
      void c;
      [-0.2, 0.2].forEach((e) => rod(g, V(x + e, 0.02, z + 0.3), V(x + e, 0.5, z + 0.34), 0.02, M.brass, 6));
      glow(g, x, 0.35, z, 1.5, 0xffb060, 0.4);
    },
  };

  // ---- Χώροι ----
  const AREA = {
    cars(g, d, L) {
      const car = {},
        mk = (k) => {
          const q = (car[k] = new THREE.Group());
          q.userData.zone = true;
          q.name = "car-" + k;
          g.add(q);
          return q;
        };
      SH.car = car;
      const D = (a, b) => d.doors.find((o) => o.a === a && o.b === b),
        auto = (c, a, b, dir) => SH.doors.push(slide(car[c], Object.assign(D(a, b), { dir }), M.wood, true));
      // σκευοφόρος: ξύλο, λίγα παράθυρα, μπαούλα
      let q = mk("van");
      floor(q, -2.6, 2.6, 96, 110);
      side(q, -2.6, -1, 96, 110, [98.6, 108.2], { bare: true });
      side(q, 2.6, 1, 96, 110, [98.6, 108.2], { bare: true });
      end(q, -2.6, 2.6, 96, 0, 1.4, 1, { bare: true, see: true });
      end(q, -2.6, 2.6, 110, 0, 1.2, -1, { bare: true, plain: true });
      B(q, 1.2, 2.1, 0.08, M.dark, 0, 1.05, 110);
      ceil(q, 0, 2.6, 96, 110);
      lamp(q, 0, 100.2, 2.95, 0.85);
      lamp(q, 0, 106.4, 2.95, 0.42);
      night(q, 2.1, 98.6, 0.4);
      // δίχτυ και σχοινιά στον τοίχο, ρόδες σκόνης στο πάτωμα
      for (let i = 0; i < 9; i++) rod(q, V(-2.5, 1.05 + i * 0.11, 100.6), V(-2.5, 1.05 + i * 0.11, 102.4), 0.007, M.sack, 3), i < 9 && rod(q, V(-2.5, 1.0, 100.7 + i * 0.2), V(-2.5, 1.95, 100.7 + i * 0.2), 0.007, M.sack, 3);
      bag(q, 2.1, 0, 98.9, 0.7, 0.5, 0.42, M.dark, 1.4);
      bag(q, 2.15, 0.5, 98.9, 0.5, 0.3, 0.34, M.red, 1.7);
      bag(q, -1.9, 0, 107.3, 0.9, 0.5, 0.5, M.sack, 0.3);
      B(q, 1.1, 1.5, 0.5, M.dark, 1.9, 0.75, 109.6);
      // επιβατικό
      q = mk("coach");
      const CW = swept(7, 75.1, 93.3).map((_, i) => 77.7 + 2.6 * i).slice(0, 6).concat([75.1]).sort((a, b) => a - b);
      bellows(q, -1.2, 1.2, 94, 96);
      floor(q, -2.6, 2.6, 74, 94, 0, 1.25);
      side(q, -2.6, -1, 74, 94, CW, { rack: true, worn: 1 });
      side(q, 2.6, 1, 74, 94, CW, { rack: true, worn: 1 });
      end(q, -2.6, 2.6, 94, 0, 1.4, -1, { bare: true, see: true });
      end(q, -2.6, 2.6, 74, 0, 1.4, 1);
      ceil(q, 0, 2.6, 74, 94);
      [[77.7, 0.42], [84.2, 0], [92.4, 0.8]].forEach(([z, k]) => lamp(q, 0, z, 2.95, k, 0xf2b070));
      night(q, -2.1, 85.5);
      night(q, 2.1, 80.3);
      SH.doors.push(slide(q, Object.assign(D("g1", "coach"), { dir: -1 }), M.wood, true, true));
      auto("coach", "coach", "g2", -1);
      bellows(q, -1.2, 2.6, 72, 74);
      // κλινάμαξα
      sleeper(mk("sleep"), 0, 52, d, "c", "corr");
      auto("sleep", "g2", "corr", -1);
      auto("sleep", "corr", "g3", -1);
      ["c1", "c3"].forEach((c) => cell(car.sleep, L, D("corr", c)));
      ["c2", "c4"].forEach((c) => opened(car.sleep, D("corr", c)));
      // τραπεζαρία
      q = mk("dining");
      const DW = [0, 1, 2, 3, 4].map((i) => 33 + 3.4 * i);
      bellows(q, -1.2, 2.6, 50, 52, 2.6);
      floor(q, -2.6, 2.6, 30, 50, 0, 1.3);
      side(q, -2.6, -1, 30, 50, DW, { ww: 1.7, worn: 3 });
      side(q, 2.6, 1, 30, 50, DW, { ww: 1.7, worn: 3 });
      end(q, -2.6, 2.6, 50, 0, 1.4, -1);
      end(q, -2.6, 2.6, 30, 0, 1.4, 1);
      ceil(q, 0, 2.6, 30, 50, true);
      [[34.6, 0.5], [40, 0], [45.4, 0.55]].forEach(([z, k]) => lamp(q, 0, z, 2.95, k, 0xd8b48a));
      night(q, -2.1, 40);
      night(q, 2.1, 36.4, 0.45);
      auto("dining", "g3", "dining", -1);
      auto("dining", "dining", "g4", -1);
      bellows(q, -1.2, 2.6, 28, 30, 2.6);
      ["g3", "g4"].forEach((k) => SH.doors.push(slide(q, Object.assign(D(k, "step"), { v: true, dir: k === "g3" ? 1 : -1 }), M.green, true)));
      outside(q);
      // κουζίνα, και η σκάλα για την οροφή
      q = mk("galley");
      floor(q, -2.6, 2.6, 18, 28);
      side(q, -2.6, -1, 18, 28, [23.6], { bare: true });
      side(q, 2.6, 1, 18, 28, [19.6, 23.6], { bare: true });
      end(q, -2.6, 2.6, 28, 0, 1.4, -1, { bare: true });
      B(q, 5.2, 2.95, 0.1, M.wood, 0, 1.47, 18);
      B(q, 1.3, 2.1, 0.12, M.dark, 1.7, 1.05, 18.03);
      [0.5, 1.2].forEach((y) => B(q, 1.5, 0.1, 0.07, M.iron, 1.7, y + 0.2, 18.11)); // η μπροστινή πόρτα είναι αμπαρωμένη
      ceil(q, 0, 2.6, 18, 28);
      lamp(q, 0, 25, 2.95, 0);
      lamp(q, 0.9, 20.6, 2.95, 0.6, 0xb8c0bc);
      night(q, 2.1, 23.6, 0.6);
      auto("galley", "g4", "galley", -1);
      ladder(q, 0, 19, PI, 0, 2.86);
      B(q, 1.0, 0.06, 1.0, M.iron, 0, 2.8, 18.75);
      glow(q, 0, 2.7, 18.8, 1.1, 0x9ab4d8, 0.35);
    },
    roof(g, d) {
      const P = d.rooms.find((r) => r.id === "roof").pads.filter((p) => !p.gap),
        R = KIT.rnd(29),
        prof = [[2.72, -3.2], [2.72, -0.95], [2.5, -0.42], [2.1, -0.12], [1.8, 0], [-1.8, 0], [-2.1, -0.12], [-2.5, -0.42], [-2.72, -0.95], [-2.72, -3.2]].map((p) => [40 + p[0], p[1]]);
      P.forEach((p, n) => {
        sweep(g, prof.slice(1, 9), p.z0, p.z1, M.roofM, false, 2);
        [-1, 1].forEach((s) => B(g, 0.1, 2.3, p.z1 - p.z0, M.body, 40 + s * 2.68, -2.1, (p.z0 + p.z1) / 2));
        [p.z0, p.z1].forEach((z) => (B(g, 5.3, 2.5, 0.12, M.body, 40, -2.0, z), B(g, 4.9, 0.8, 0.12, M.body, 40, -0.52, z), B(g, 3.5, 0.06, 0.1, M.brass, 40, -0.02, z)));
        // φωτισμένα παράθυρα στα πλευρά, ρόδες
        for (let z = p.z0 + 1.6; z < p.z1 - 1; z += 2.6) [-1, 1].forEach((s) => quiet(B(g, 0.03, 0.85, 1.15, n === 3 ? M.dim : M.lit, 40 + s * 2.735, -1.62, z)));
        [p.z0 + 2.6, p.z1 - 2.6].forEach((z) => (B(g, 2.9, 0.7, 3.4, M.black, 40, -3.7, z), [-1, 1].forEach((s) => [-1, 1].forEach((e) => cyl(g, 0.45, 0.45, 0.14, M.iron, 40 + s * 1.2, -4.05, z + e, 0, PI / 2, 14)))));
        // ξύλινος διάδρομος στη μέση, πήχες, χιόνι
        for (let k = 0; k < 3; k++) B(g, 0.27, 0.05, p.z1 - p.z0 - 0.3, M.dark, 40 + (k - 1) * 0.31, 0.035, (p.z0 + p.z1) / 2);
        for (let z = p.z0 + 0.9; z < p.z1 - 0.4; z += 1.9) B(g, 1.1, 0.045, 0.12, M.dark, 40, 0.01, z), [-1, 1].forEach((s) => cyl(g, 0.02, 0.02, 0.26, M.iron, 40 + s * 1.95, 0.08, z, 0, 0, 5));
        [-1, 1].forEach((s) => rod(g, V(40 + s * 1.95, 0.21, p.z0 + 0.3), V(40 + s * 1.95, 0.21, p.z1 - 0.3), 0.018, M.iron, 5));
        for (let k = 0; k < 15; k++) {
          const s = R() < 0.5 ? -1 : 1,
            m = add(g, SIB.snowGeo(k + n), M.snow, 40 + s * (1.15 + R() * 0.75), -0.012, p.z0 + 0.8 + R() * (p.z1 - p.z0 - 1.6));
          m.rotation.y = PI / 2 + (R() - 0.5) * 0.5;
          m.scale.set(0.5 + R() * 1.1, 0.07 + R() * 0.1, 0.35 + R() * 0.4);
          m.castShadow = false;
        }
        // κίτρινη άκρη πριν από κάθε κενό: εδώ πηδάς
        [[p.z0 + 0.14, n < 3], [p.z1 - 0.14, n > 0]].forEach(([z, on]) => on && quiet(B(g, 3.5, 0.012, 0.22, SH.edgeM, 40, 0.012, z)));
      });
      // ανάμεσα: φυσούνα και ζεύξη, χαμηλά στο σκοτάδι
      for (let n = 0; n < 3; n++) {
        const z = (P[n].z0 + P[n + 1].z1) / 2;
        for (let k = -2; k <= 2; k++) B(g, 2.3 - (k & 1) * 0.16, 2.3, 0.2, M.black, 40, -2.2, z + k * 0.24);
        glow(g, 40, -0.9, z, 1.9, 0xff9a50, 0.16);
      }
      // σημαιάκια και συρματόσχοινο που δέρνει ο άνεμος
      SH.flap = [];
      [[38.25, 93], [41.75, 66], [38.25, 52], [41.75, 33]].forEach(([x, z], i) => {
        cyl(g, 0.02, 0.025, 1.2, M.iron, x, 0.6, z, 0, 0, 6);
        const f = new THREE.Group(),
          p = add(f, new THREE.PlaneGeometry(0.62, 0.3, 6, 1).translate(0.31, 0, 0), SH.flagM, 0, 0, 0);
        void p;
        f.position.set(x, 1.05, z);
        f.rotation.y = -PI / 2;
        dyn(f);
        g.add(f);
        SH.flap.push([f, i]);
      });
      sign(g, "tunnel", 40.0, -0.62, P[0].z0 + 0.07, 0, 0.5, 0.8);
    },
    under(g, d) {
      const D = (b) => d.doors.find((o) => o.a === "corr2" && o.b === b);
      sleeper(g, 70, 62, d, "d", "corr2", true);
      ["d1", "d2", "d3", "d4"].forEach((c) => opened(g, D(c)));
      ladder(g, 71.5, 63.2, PI, 0, 2.9);
      ladder(g, 71.5, 80.8, 0, 0, 2.9);
      [[71.5, 63.05], [71.5, 80.95]].forEach(([x, z]) => glow(g, x, 2.75, z, 1, 0x9ab4d8, 0.35));
    },
    engine(g, d, L) {
      engine(g, d, L);
    },
  };
  // Κλινάμαξα: διάδρομος δεξιά, τέσσερα κουπέ αριστερά. cx: κέντρο, z0: η μπροστινή άκρη
  const sleeper = (g, cx, z0, d, id, corr, blind) => {
    const z1 = z0 + 20,
      px = cx + 0.4;
    floor(g, cx - 2.6, cx + 2.6, z0, z1, cx + 1.5, 1.0);
    side(g, cx + 2.6, 1, z0, z1, swept(8, z0, z1), { worn: blind ? 4 : 2 });
    side(g, cx - 2.6, -1, z0, z1, [0, 1, 2, 3].map((k) => z0 + 2.5 + 5 * k), { worn: blind ? 4 : 2 });
    if (blind) [z0, z1].forEach((z) => (B(g, 5.2, 2.95, 0.1, M.wood, cx, 1.47, z), B(g, 5.2, 0.95, 0.14, M.green, cx, 0.47, z)));
    else end(g, cx - 2.6, cx + 2.6, z1, cx + 1.5, 1.4, -1, { bare: true }), end(g, cx - 2.6, cx + 2.6, z0, cx + 1.5, 1.4, 1, { bare: true });
    if (blind) board(g, cx + 1.5, 2.5, z0 + 0.09, 0), board(g, cx + 1.5, 2.5, z1 - 0.09, PI);
    ceil(g, cx, 2.6, z0, z1);
    for (let k = 1; k < 4; k++) B(g, 3.0, 2.92, 0.08, M.wood, cx - 1.1, 1.46, z0 + 5 * k);
    // το χώρισμα του διαδρόμου: πάνω τζάμι με κουρτινάκι, κάτω λάκα
    let a = z0;
    const seg = (p, q) => {
      if (q - p < 0.05) return;
      B(g, 0.08, 0.95, q - p, M.green, px, 0.475, (p + q) / 2);
      B(g, 0.08, 1.95, q - p, M.wood, px, 1.92, (p + q) / 2);
      [-1, 1].forEach((s) => (B(g, 0.03, 0.05, q - p, M.wood, px + s * 0.05, 0.94, (p + q) / 2), B(g, 0.03, 0.14, q - p, M.dark, px + s * 0.05, 0.07, (p + q) / 2)));
      if (q - p > 1.5) {
        B(g, 0.1, 0.8, 1.1, M.dark, px, 1.5, (p + q) / 2);
        [-1, 1].forEach((s) => (quiet(B(g, 0.02, 0.68, 0.98, M.curtain, px + s * 0.05, 1.5, (p + q) / 2)), [0, 1, 2, 3, 4].forEach((k) => cyl(g, 0.03, 0.035, 0.66, M.curtain, px + s * 0.065, 1.5, (p + q) / 2 - 0.4 + k * 0.2, 0, 0, 5))));
      }
    };
    d.doors.filter((o) => o.a === corr && o.b[0] === id && o.b.length === 2).sort((p, q) => p.z - q.z).forEach((o) => {
      seg(a, o.z - 0.65);
      B(g, 0.08, 0.86, 1.3, M.wood, px, 2.49, o.z);
      [-0.65, 0.65].forEach((e) => B(g, 0.16, 2.08, 0.07, M.dark, px, 1.04, o.z + e));
      B(g, 0.16, 0.07, 1.36, M.dark, px, 2.08, o.z);
      a = o.z + 0.65;
    });
    seg(a, z1);
    rod(g, V(cx + 2.48, 1.02, z0 + 0.4), V(cx + 2.48, 1.02, z1 - 0.4), 0.018, M.brass, 6);
    (blind ? [[3.4, 0.4], [10, 0], [16.6, 0]] : [[3.4, 0.5], [10, 0], [16.6, 0.5]]).forEach(([z, k]) => lamp(g, cx + 1.5, z0 + z, 2.78, k, blind ? 0xa4b6c4 : 0xe0b27c));
    [5, 14].forEach((z) => night(g, cx + 2.1, z0 + z, blind ? 0.75 : 0.5));
    for (let k = 0; k < 4; k++) {
      lamp(g, cx - 1.2, z0 + 2.5 + 5 * k, 2.88, blind ? (k === 1 ? 0.3 : 0) : k % 2 ? 0.34 : 0.26, blind ? 0xa4b6c4 : 0xe0a870);
      if (blind) night(g, cx - 2.1, z0 + 2.5 + 5 * k, 0.45);
      // τραπεζάκι κάτω από το παράθυρο
      B(g, 0.5, 0.035, 0.7, M.wood, cx - 2.3, 0.78, z0 + 2.5 + 5 * k);
      rod(g, V(cx - 2.1, 0.0, z0 + 2.5 + 5 * k), V(cx - 2.1, 0.77, z0 + 2.5 + 5 * k), 0.02, M.brass, 6);
      cyl(g, 0.04, 0.034, 0.09, M.china, cx - 2.25, 0.84, z0 + 2.38 + 5 * k, 0, 0, 10);
    }
  };
  // κλειδωμένο κουπέ: ανοίγει με το κλειδί, σύροντας
  const cell = (g, L, o) => {
    const s = slide(g, Object.assign(o, { v: true, dir: 1 }), M.wood, false);
    L.doorM.push({ o, leaf: s.q.parent, lock: lockIcon(g, o.x + 0.1, 1.5, o.z), a: 0, stay: true, move: (a) => s.move(a * a * (3 - 2 * a)) });
  };
  const lockIcon = (g, x, y, z) => {
    const i = KIT.badge("🔒", 0.42);
    i.material.depthTest = true;
    i.position.set(x, y, z);
    g.add(i);
    return i;
  };
  // ανοιχτό κουπέ: η πόρτα συρμένη στο πλάι
  const opened = (g, o) => slide(g, Object.assign(o, { v: true, dir: 1 }), M.wood, false).move(0.96);

  // έξω από την τραπεζαρία: στενό σκαλοπάτι, κουπαστή, και από κάτω τρέχει το χιόνι
  const outside = (g) => {
    for (let z = 28.1; z < 52; z += 0.22) quiet(B(g, 1.9, 0.03, 0.07, M.iron, 3.65, -0.02, z));
    [2.75, 4.55].forEach((x) => B(g, 0.09, 0.14, 24, M.iron, x, -0.09, 40));
    for (let z = 28.2; z <= 52; z += 3.4) cyl(g, 0.022, 0.022, 1.02, M.iron, 4.55, 0.5, z, 0, 0, 6), rod(g, V(2.65, -0.9, z), V(4.5, -0.1, z), 0.03, M.iron, 5);
    [0.5, 1.0].forEach((y) => rod(g, V(4.55, y, 28.1), V(4.55, y, 51.9), 0.02, M.iron, 6));
    rod(g, V(2.74, 1.02, 30.2), V(2.74, 1.02, 49.8), 0.018, M.brass, 6); // χερούλι στον τοίχο
    [28, 52].forEach((z) => B(g, 2.1, 1.05, 0.06, M.body, 3.65, 0.52, z));
    // οι έξω όψεις: λάκα, λεπτή χρυσή γραμμή
    B(g, 0.05, 0.9, 20, M.body, 2.68, 0.47, 40);
    B(g, 0.05, 0.4, 20, M.body, 2.68, 2.22, 40);
    [0.9, 2.05].forEach((y) => B(g, 0.02, 0.025, 20, M.brass, 2.715, y, 40));
    const R = KIT.rnd(18);
    for (let i = 0; i < 9; i++) add(g, SIB.snowGeo(i), M.snow, 4.35 + R() * 0.1, -0.01, 29 + i * 2.6, 0, PI / 2).scale.set(0.5 + R() * 0.6, 0.11, 0.22);
  };

  // ---- Ταχυδρομείο, τέντερ, μηχανή ----
  const engine = (root, d, L) => {
    // τρία κομμάτια, για να ζωγραφίζεται μόνο όποιο φαίνεται (crowd, js/31h-siberia.js)
    SH.eng = {};
    ["mail", "tender", "loco"].forEach((k) => {
      const q = (SH.eng[k] = new THREE.Group());
      q.userData.zone = true;
      root.add(q);
    });
    let g = SH.eng.mail;
    const D = (a, b) => d.doors.find((o) => o.a === a && o.b === b),
      R = KIT.rnd(12);
    floor(g, -2.6, 2.6, -4, 10);
    side(g, -2.6, -1, -4, 10, [-2.6, -0.3, 8.2], { bare: true });
    side(g, 2.6, 1, -4, 10, [-2.6, -0.3, 2.0, 7.6], { bare: true });
    end(g, -2.6, 2.6, -4, 0, 1.4, 1, { bare: true, see: true });
    B(g, 5.2, 2.95, 0.1, M.wood, 0, 1.47, 10);
    ceil(g, 0, 2.6, -4, 10);
    lamp(g, 0, 7.4, 2.95, 0);
    lamp(g, 0, 0.6, 2.95, 0.6, 0x9fb2c2);
    night(g, 2.1, 7.4, 0.6);
    night(g, -2.1, -1.4, 0.5);
    ladder(g, 0, 8.8, 0, 0, 2.9);
    glow(g, 0, 2.75, 9, 1, 0x9ab4d8, 0.35);
    // το κλειδί κρέμεται σε γάντζο από την οροφή, πάνω από τον διάδρομο
    rod(g, V(0.1, 2.9, -2.5), V(0.1, 1.75, -2.5), 0.01, M.iron, 4);
    add(g, new THREE.TorusGeometry(0.06, 0.012, 6, 14), M.brass, 0.1, 1.7, -2.5);
    const mk = slide(g, Object.assign(D("mail", "g5"), { dir: -1 }), M.wood, true, true);
    L.doorM.push({ o: mk.o, leaf: mk.q.parent, lock: lockIcon(g, 0, 1.5, -3.86), a: 0, stay: true, move: (a) => mk.move(a * a * (3 - 2 * a)) });
    // πίσω όψη του ταχυδρομείου προς τα έξω, πλατφόρμα
    B(g, 5.3, 0.9, 0.06, M.body, 0, 2.55, -4.09);
    [-1.65, 1.65].forEach((x) => B(g, 1.95, 0.48, 0.06, M.body, x, 0.24, -4.09));
    for (let z = -5.95; z < -4; z += 0.2) quiet(B(g, 2.4, 0.03, 0.07, M.iron, 0, -0.02, z));
    [-1.2, 1.2].forEach((x) => (rod(g, V(x, 1, -6), V(x, 1, -4.1), 0.022, M.iron, 6), rod(g, V(x, 0.5, -6), V(x, 0.5, -4.1), 0.016, M.iron, 6), cyl(g, 0.024, 0.024, 1, M.iron, x, 0.5, -5, 0, 0, 6)));
    g = SH.eng.tender;
    // τέντερ: σιδερένια σκάφη με πριτσίνια
    B(g, 5.2, 0.1, 14, M.iron, 0, -0.05, -13);
    [-1, 1].forEach((s) => {
      B(g, 0.1, 1.7, 14, M.black, s * 2.62, 0.85, -13);
      B(g, 0.2, 0.08, 14, M.iron, s * 2.62, 1.72, -13);
      for (let z = -19; z < -6; z += 2) B(g, 0.07, 1.6, 0.1, M.iron, s * 2.54, 0.82, z);
      B(g, 1.9, 0.95, 0.1, M.black, s * 1.66, 0.47, -6.02);
    });
    lanternPost(g, 2.4, -7);
    lanternPost(g, -2.4, -15.3);
    g = SH.eng.loco;
    // ---- καμπίνα ----
    B(g, 7.6, 0.1, 8, M.floor, 0, -0.05, -24);
    for (let z = -27.6; z < -20; z += 0.5) quiet(B(g, 7.5, 0.02, 0.03, M.iron, 0, 0.005, z));
    const back = (a, b) => (B(g, b - a, 3.2, 0.1, M.black, (a + b) / 2, 1.6, -20));
    back(-3.8, -0.75);
    back(0.75, 3.8);
    B(g, 1.5, 1.1, 0.1, M.black, 0, 2.65, -20);
    [-0.75, 0.75].forEach((x) => B(g, 0.1, 2.1, 0.2, M.rust, x, 1.05, -20));
    B(g, 1.6, 0.1, 0.2, M.rust, 0, 2.12, -20);
    // πλαϊνά με μεγάλα ανοίγματα, και μπροστά δύο πόρτες
    [-1, 1].forEach((s) => {
      side(g, s * 3.8, s, -28, -20, [-26.3, -23.2], { bare: true, ww: 1.5, iron: true });
      B(g, 0.1, 0.86, 8, M.black, s * 3.8, 2.8, -24);
      const e0 = s * 2.05,
        e1 = s * 3.45;
      B(g, 0.35, 3.2, 0.1, M.black, s * 3.62, 1.6, -28);
      B(g, 0.36, 3.2, 0.1, M.black, s * 1.87, 1.6, -28);
      B(g, 1.4, 1.1, 0.1, M.black, s * 2.75, 2.65, -28);
      [e0, e1].forEach((x) => B(g, 0.08, 2.1, 0.18, M.rust, x, 1.05, -28));
    });
    B(g, 3.4, 0.6, 0.1, M.black, 0, 2.95, -28);
    sweep(g, [[3.9, 3.05], [2.6, 3.4], [0, 3.55], [-2.6, 3.4], [-3.9, 3.05]], -28.3, -19.7, M.black, true, 2);
    sweep(g, [[4.0, 3.1], [2.6, 3.5], [0, 3.66], [-2.6, 3.5], [-4.0, 3.1]], -28.4, -19.6, M.roofM, false, 2);
    for (let z = -27; z < -20; z += 1.7) rod(g, V(-3.8, 3.06, z), V(0, 3.5, z), 0.035, M.iron, 5), rod(g, V(3.8, 3.06, z), V(0, 3.5, z), 0.035, M.iron, 5);
    lamp(g, 0, -22.6, 3.5, 0.75);
    lamp(g, 2.9, -25.6, 3.3, 0.55);
    board(g, 0, 2.42, -20.09, PI);
    // η σειρά με εικόνες: μοχλός, φεγγάρι, φωτιά, τρένο
    const pl = new THREE.Group();
    B(pl, 2.5, 0.6, 0.05, M.dark, 0, 0, 0);
    B(pl, 2.56, 0.04, 0.07, M.brass, 0, 0.31, 0);
    B(pl, 2.56, 0.04, 0.07, M.brass, 0, -0.31, 0);
    ["🎚️", "🌙", "🔥", "🚂"].forEach((c, i) => (sign(pl, c, -0.93 + i * 0.62, 0, 0.032, 0, 0.44, 0.6), i && quiet(add(pl, new THREE.CircleGeometry(0.05, 3), M.brass, -1.24 + i * 0.62, 0, 0.034))));
    pl.position.set(0, 3.0, -26.34);
    pl.rotation.x = 0.16;
    g.add(pl);
    // οι μοχλοί: ο καθένας κινείται όταν τον τραβήξεις
    SH.lever = {};
    const lever = (k, x, z, ry, ic, big) => {
      const q = new THREE.Group(),
        h = new THREE.Group();
      B(q, 0.3, 0.7, 0.3, M.iron, 0, 0.35, 0);
      B(q, 0.1, 0.5, 0.42, M.brass, 0.12, 0.86, 0);
      add(q, new THREE.TorusGeometry(0.34, 0.03, 6, 14, 2.2), M.brass, 0, 0.72, 0, 0, PI / 2, 0).rotation.set(0, PI / 2, 0.47);
      rod(h, V(0, 0, 0), V(0, big ? 1.0 : 0.82, 0), 0.032, M.steel, 7);
      cyl(h, 0.05, 0.05, 0.24, k === "stop" ? M.red : M.dark, 0, big ? 1.06 : 0.88, 0, 0, 0, 8);
      SPEED.fuse(q);
      SPEED.fuse(h);
      h.position.y = 0.66;
      dyn(h);
      q.add(h);
      sign(q, ic, 0, 1.95, 0.0, 0, 0.46, 0.7);
      rod(q, V(0, 0.7, -0.04), V(0, 1.75, -0.04), 0.018, M.iron, 5);
      q.position.set(x, 0, z);
      q.rotation.y = ry;
      g.add(q);
      SH.lever[k] = h;
    };
    lever("throttle", 3.35, -25.0, -PI / 2, "🎚️");
    lever("brake1", -3.35, -22.3, PI / 2, "🌙");
    lever("brake2", 3.35, -21.6, -PI / 2, "🔥");
    // το μεγάλο φρένο, μπροστά στη φωτιά
    lever("stop", 0.95, -25.95, 0, "🚂", true);
    // πόρτες: από το τέντερ (σιδερένια, με στρογγυλό φινιστρίνι) και προς τις γαλαρίες
    const iron = (o, k) => {
      const m = new THREE.Group(),
        h = new THREE.Group(),
        w = o.w - 0.12;
      B(h, w, 2.04, 0.07, M.rust, w / 2, 1.03, 0);
      [0.25, 1.05, 1.85].forEach((y) => B(h, w, 0.07, 0.1, M.iron, w / 2, y, 0));
      cyl(h, 0.2, 0.2, 0.09, M.brass, w / 2, 1.5, 0, PI / 2, 0, 18);
      quiet(cyl(h, 0.155, 0.155, 0.1, k ? M.dim : M.lit, w / 2, 1.5, 0, PI / 2, 0, 18));
      add(h, new THREE.TorusGeometry(0.11, 0.018, 6, 16), M.steel, w - 0.2, 1.05, 0.09);
      SPEED.fuse(h);
      h.position.x = -w / 2;
      m.add(h);
      m.position.set(o.x, 0, o.z);
      dyn(m);
      g.add(m);
      L.doorM.push({ o, leaf: m, lock: lockIcon(g, o.x, 1.5, o.z + 0.16), a: 0, stay: true, move: (a) => (h.rotation.y = (k === 2 ? 1 : -1) * -1.7 * a * a * (3 - 2 * a)) });
      return h;
    };
    SH.cabDoor = iron(D("tender", "cab"), 0);
    iron(D("cab", "left"), 1);
    iron(D("cab", "right"), 2);
    // ---- λέβητας και γαλαρίες ----
    cyl(g, 1.72, 1.72, 34, M.black, 0, 1.5, -45, PI / 2, 0, 30);
    [-30, -34.5, -39, -43.5, -48, -52.5, -57].forEach((z) => cyl(g, 1.75, 1.75, 0.14, M.brass, 0, 1.5, z, PI / 2, 0, 30));
    cyl(g, 1.86, 1.86, 3.4, M.iron, 0, 1.5, -60.3, PI / 2, 0, 30);
    [[-34, 0.62], [-41, 0.5], [-49, 0.62]].forEach(([z, r], i) => (cyl(g, r, r + 0.12, 0.7, i % 2 ? M.brass : M.black, 0, 3.3, z, 0, 0, 20), add(g, new THREE.SphereGeometry(r, 20, 8, 0, 6.3, 0, 1.57), i % 2 ? M.brass : M.black, 0, 3.65, z).scale.y = 0.6));
    cyl(g, 0.62, 0.42, 1.9, M.black, 0, 4.0, -59.4, 0, 0, 20); // φουγάρο
    cyl(g, 0.68, 0.64, 0.2, M.brass, 0, 4.95, -59.4, 0, 0, 20);
    [-1, 1].forEach((s) => {
      // σωλήνες πάνω στον λέβητα, κουπαστή, σχάρα
      rod(g, V(s * 1.74, 2.15, -29), V(s * 1.74, 2.15, -60), 0.07, M.rust, 8);
      rod(g, V(s * 1.62, 2.55, -29), V(s * 1.62, 2.55, -60), 0.035, M.brass, 6);
      rod(g, V(s * 1.84, 1.5, -30), V(s * 1.84, 1.5, -61), 0.022, M.steel, 6);
      const gap = (z) => s > 0 && z < -44.9 && z > -46.5;
      for (let z = -61.9; z < -28; z += 0.24) gap(z) || quiet(B(g, 2.0, 0.03, 0.08, M.iron, s * 2.78, -0.02, z));
      (s > 0 ? [[-62, -46.4], [-45, -28]] : [[-62, -28]]).forEach(([a, b]) => ([1.86, 3.72].forEach((x) => B(g, 0.1, 0.16, b - a, M.iron, s * x, -0.1, (a + b) / 2)), [0.5, 1].forEach((y) => rod(g, V(s * 3.72, y, a), V(s * 3.72, y, b), 0.02, M.iron, 6))));
      for (let z = -61.8; z <= -28; z += 3.38) gap(z) || cyl(g, 0.025, 0.025, 1.0, M.iron, s * 3.72, 0.5, z, 0, 0, 6);
      for (let i = 0; i < 9; i++) cyl(g, 1.05, 1.05, 0.2, M.black, s * 1.5, -1.25, -31 - i * 3.3, 0, PI / 2, 22); // τροχοί
      rod(g, V(s * 1.72, -1.15, -31), V(s * 1.72, -1.15, -57.4), 0.1, M.steel, 6);
      // φαναράκια στη γαλαρία
      [-33, -44, -56].forEach((z) => {
        KIT.B(g, 0.1, 0.2, 0.16, M.iron, s * 1.82, 1.95, z);
        quiet(add(g, new THREE.SphereGeometry(0.06, 10, 8), KIT.mats().bulb, s * 1.92, 1.93, z));
        glow(g, s * 1.96, 1.92, z, 1.1, 0xffa850, 0.5);
        light(g, 0xffb469, 0.8, 8, s * 2.5, 2.0, z);
      });
    });
    [-46.4, -45].forEach((z) => quiet(B(g, 2.0, 0.014, 0.2, SH.edgeM, 2.78, 0.012, z + (z < -46 ? -0.12 : 0.12))));
    for (let i = 0; i < 6; i++) B(g, 0.05, 0.03, 0.5 + R() * 0.3, M.iron, 2.1 + i * 0.3, -0.3 - R() * 0.3, -45 - R() * 0.3, 0.9 + R() * 0.5, 0, R() * 0.4);
    // ---- η μύτη ----
    for (let z = -68.9; z < -62; z += 0.24) quiet(B(g, 7.5, 0.03, 0.08, M.iron, 0, -0.02, z));
    [-3.75, -1.3, 1.3, 3.75].forEach((x) => B(g, 0.12, 0.2, 7, M.iron, x, -0.12, -65.5));
    cyl(g, 1.7, 1.86, 0.3, M.iron, 0, 1.5, -62.1, PI / 2, 0, 30);
    cyl(g, 1.35, 1.35, 0.14, M.black, 0, 1.5, -62.3, PI / 2, 0, 28);
    for (let i = 0; i < 12; i++) quiet(add(g, new THREE.SphereGeometry(0.06, 7, 5), M.steel, Math.cos(i * 0.5236) * 1.52, 1.5 + Math.sin(i * 0.5236) * 1.52, -62.28));
    B(g, 2.5, 0.12, 0.08, M.iron, 0, 1.5, -62.42);
    add(g, new THREE.TorusGeometry(0.24, 0.03, 6, 18), M.brass, 0, 1.5, -62.5);
    // κόκκινο αστέρι δεν έχει· έχει έναν προβολέα
    cyl(g, 0.44, 0.34, 0.5, M.brass, 0, 3.55, -62.3, PI / 2, 0, 22);
    SH.headM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    quiet(add(g, new THREE.CircleGeometry(0.38, 22), SH.headM, 0, 3.55, -62.56, 0, PI)).userData.dyn = true;
    SH.headG = glow(g, 0, 3.55, -62.8, 3.4, 0xffd9a0, 0.8);
    SH.headG.userData.dyn = true;
    SH.head = (k) => (SH.headM.color.setRGB(0.05 + 2.2 * k, 0.05 + 1.6 * k, 0.05 + 0.95 * k), (SH.headG.material.opacity = 0.8 * k), (SH.headL.intensity = 2.2 * k));
    SH.headL = light(g, 0xffe0b0, 2.2, 26, 0, 3.3, -66.5);
    const cone = quiet(add(g, new THREE.CylinderGeometry(0.4, 5.2, 46, 20, 1, true), new THREE.MeshBasicMaterial({ map: SIB.T().beam, color: 0xffdca8, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), 0, 1.9, -85.4));
    cone.rotation.x = PI / 2 - 0.07;
    cone.rotation.set(1.64, 0, 0);
    cone.renderOrder = 4;
    SH.cone = cone;
    [-3.7, 3.7].forEach((x) => (rod(g, V(x, 1, -68.9), V(x, 1, -62), 0.022, M.iron, 6), rod(g, V(x, 0.5, -68.9), V(x, 0.5, -62), 0.018, M.iron, 6)));
    [0.5, 1].forEach((y) => rod(g, V(-3.7, y, -68.9), V(3.7, y, -68.9), 0.022, M.iron, 6));
    for (let x = -3.7; x < 3.8; x += 1.85) cyl(g, 0.028, 0.028, 1.02, M.iron, x, 0.5, -68.9, 0, 0, 6);
    B(g, 7.6, 0.7, 0.3, M.red, 0, -0.5, -69.1);
    [-1.9, 1.9].forEach((x) => (cyl(g, 0.16, 0.16, 0.6, M.iron, x, -0.5, -69.5, PI / 2, 0, 12), cyl(g, 0.36, 0.36, 0.08, M.steel, x, -0.5, -69.85, PI / 2, 0, 20)));
    for (let i = -6; i <= 6; i++) rod(g, V(i * 0.5, -0.8, -69.2), V(i * 0.28, -1.9, -70.6), 0.05, M.iron, 5); // εκχιονιστήρας
    tail(g);
  };
  const lanternPost = (g, x, z) => {
    cyl(g, 0.025, 0.025, 1.0, M.iron, x, 2.2, z, 0, 0, 6);
    cyl(g, 0.02, 0.13, 0.1, M.iron, x, 2.76, z, 0, 0, 10);
    quiet(add(g, new THREE.SphereGeometry(0.07, 10, 8), KIT.mats().bulb, x, 2.64, z));
    glow(g, x, 2.64, z, 1.5, 0xffa850, 0.6);
    light(g, 0xffb469, 1.1, 10, x * 0.8, 2.5, z);
  };
  // Η ουρά του τρένου, στη στροφή: φαίνεται μόνο στο τέλος, από τη μύτη της μηχανής. Το τελευταίο βαγόνι έχει έξι παράθυρα που
  // ανάβουν ένα ένα, με κάποιον πίσω από το καθένα.
  const tail = (g) => {
    const q = (SH.tail = new THREE.Group());
    let x = 0,
      z = 11,
      a = 0;
    SH.win = [];
    const wallT = canvas(128, 96, (x, w, h) => {
      const g = x.createRadialGradient(w * 0.5, h * 0.3, 4, w * 0.5, h * 0.45, 74);
      g.addColorStop(0, "#fff");
      g.addColorStop(0.5, "#9a9a9a");
      g.addColorStop(1, "#2a2a2a");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
    SH.frostM = new THREE.MeshBasicMaterial({ map: SIB.T().pane, color: 0x232a33, transparent: true, depthWrite: false, fog: false });
    // πλευρά με έξι ανοίγματα, δάπεδο, οροφή, και χωρίσματα ανάμεσα
    const shell6 = (c, l) => {
      const L = l - 1,
        P = (y0, y1, z0, z1) => B(c, 0.1, y1 - y0, z1 - z0, M.body, -2.6, (y0 + y1) / 2, (z0 + z1) / 2);
      P(-0.4, 0.94, -L / 2, L / 2);
      P(1.96, 2.45, -L / 2, L / 2);
      for (let i = 0; i <= 6; i++) {
        const z0 = i ? -5.4 + (i - 1) * 2.16 + 0.65 : -L / 2,
          z1 = i < 6 ? -5.4 + i * 2.16 - 0.65 : L / 2;
        P(0.94, 1.96, z0, z1);
        quiet(B(c, 1.25, 2.4, 0.06, M.dim, -1.95, 1.2, (z0 + z1) / 2));
      }
      B(c, 3.9, 2.5, L, M.body, 0.65, 1.2, 0);
      B(c, 1.3, 0.1, L, M.body, -1.95, 2.42, 0);
    };
    SH.blindM = new THREE.MeshBasicMaterial({ color: 0x020407, fog: false });
    for (let k = 0; k < 6; k++) {
      const c = new THREE.Group(),
        l = 15;
      x -= (Math.sin(a) * l) / 2;
      z += (Math.cos(a) * l) / 2;
      if (k < 5) B(c, 5.2, 2.5, l - 1, M.body, 0, 1.2, 0);
      else shell6(c, l);
      B(c, 5.0, 0.5, l - 1, M.roofM, 0, 2.65, 0);
      B(c, 4.2, 0.3, l - 1.1, M.snow, 0, 2.98, 0);
      B(c, 3, 0.9, l - 2.5, M.black, 0, -0.5, 0);
      B(c, 5.24, 0.05, l - 1, M.brass, 0, 0.72, 0);
      for (let i = 0; i < 6; i++) {
        const wz = -5.4 + i * 2.16;
        if (k < 5) {
          quiet(B(c, 5.26, 1.02, 1.3, SH.blindM, 0, 1.45, wz));
          continue;
        }
        // κάθε παράθυρο δικό του κουπέ: πίσω τοίχος που φέγγει αχνά, και πάχνη στο τζάμι
        const lit = quiet(add(c, new THREE.PlaneGeometry(2.0, 1.5), new THREE.MeshBasicMaterial({ map: wallT, color: 0x000000, fog: false }), -1.45, 1.5, wz, 0, -PI / 2)),
          fr = quiet(add(c, new THREE.PlaneGeometry(1.32, 1.04), SH.frostM, -2.66, 1.45, wz, 0, -PI / 2));
        fr.renderOrder = 6;
        if (i % 2) fr.scale.x = -1;
        lit.userData.dyn = fr.userData.dyn = true;
        SH.win.push({ lit, c, z: wz });
      }
      c.position.set(x, 0, z);
      c.rotation.y = -a;
      q.add(c);
      if (k === 5) {
        // το φανάρι του ελεγκτή, σηκωμένο στο τελευταίο παράθυρο
        const q6 = (SH.lamp6 = new THREE.Group());
        cyl(q6, 0.05, 0.07, 0.04, M.iron, 0, 0.11, 0, 0, 0, 10);
        cyl(q6, 0.055, 0.055, 0.15, M.bulb, 0, 0, 0, 0, 0, 10);
        cyl(q6, 0.07, 0.07, 0.03, M.iron, 0, -0.09, 0, 0, 0, 10);
        add(q6, new THREE.TorusGeometry(0.06, 0.008, 5, 12, PI), M.iron, 0, 0.14, 0, 0, PI / 2);
        SH.lamp6G = glow(q6, -0.1, 0, 0, 1.1, 0xffb050, 0.7);
        q6.position.set(-2.38, 1.2, 5.4 + 0.3);
        dyn(q6);
        c.add(q6);
      }
      if (k === 5) SH.last = V(x, 1.4, z);
      x -= (Math.sin(a) * l) / 2;
      z += (Math.cos(a) * l) / 2;
      a += 0.42;
    }
    q.visible = false;
    q.userData.dyn = true;
    // τα πέντε πρώτα γίνονται ένα σχήμα· σκιές δεν χρειάζονται
    const five = new THREE.Group();
    q.children.slice(0, 5).forEach((c) => {
      c.updateMatrix();
      c.children.slice().forEach((o) => (o.applyMatrix4(c.matrix), five.add(o)));
      q.remove(c);
    });
    q.add(five);
    q.traverse((o) => (o.castShadow = false));
    q.children.forEach((c) => (SPEED.fuse(c), dyn(c)));
    g.add(q);
  };

  // ---- Θέσεις των επιβατών: [x, z, στροφή, ποιος] ----
  // Σειρά με σημασία: οι πρώτοι είναι όσοι φαίνονται από τις πόρτες.
  SIB.SEAT = {
    coach: [[-1.4, 91.65, PI], [1.45, 89.1, PI], [-2.0, 86.5, PI], [1.4, 83.9, PI], [-1.4, 81.3, PI], [2.0, 81.9, 0], [1.4, 78.7, PI], [-1.5, 76.1, PI]],
    dining: [[-1.28, 47.3, PI], [1.85, 45.9, 0], [-1.28, 42.5, 0], [-1.05, 38.15, PI / 2], [1.85, 40.54, PI], [-2.1, 37.1, PI], [1.85, 35.7, 0], [-1.28, 32.3, 0]],
    under: [[67.9, 77.75, 0], [68.9, 76.3, PI], [67.9, 71.3, PI], [68.7, 62.75, 0]],
  };

  // ---- Το χτίσιμο ----
  SIB.build = (d, g, L) => {
    M = SIB.M();
    L.area = {};
    SH.doors = [];
    SH.smoke = [];
    // το φως του φαναριού του ελεγκτή: μένει με την πίστα
    SH.lan = light(g, 0xffb060, 0, 9, 0, 1.2, 60);
    SH.lan.userData.dyn = true;
    SH.edgeM = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb88420).convertSRGBToLinear(), roughness: 0.8, emissive: 0x6a4408, emissiveIntensity: 0.7 });
    SH.flagM = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x8a1c14).convertSRGBToLinear(), roughness: 1, side: THREE.DoubleSide });
    route();
    for (const k in AREA) {
      const q = (L.area[k] = new THREE.Group());
      q.name = "area-" + k;
      q.userData.zone = k !== "cars" && k !== "engine"; // τα βαγόνια του είναι μόνα τους ζώνες
      g.add(q);
      AREA[k](q, d, L);
    }
    const CAR = { van: "van", coach: "coach", corr: "sleep", dining: "dining", galley: "galley" };
    d.solids.forEach((s, i) => {
      const r = d.rooms.find((q) => (s.x0 + s.x1) / 2 > q.x0 && (s.x0 + s.x1) / 2 < q.x1 && (s.z0 + s.z1) / 2 > q.z0 && (s.z0 + s.z1) / 2 < q.z1);
      if (r && PROP[s.kind]) PROP[s.kind](r.area === "cars" ? SH.car[CAR[r.id] || "sleep"] : r.area === "engine" ? SH.eng[r.id === "mail" || r.id === "tender" ? r.id : "loco"] : L.area[r.area], s, i);
    });
    // το μέσα της καμπίνας χωριστά: από το τέντερ δεν φαίνεται όσο η σιδερένια πόρτα είναι κλειστή
    const cabin = Object.assign((SH.eng.cabin = new THREE.Group()), { userData: { zone: true } }),
      bx = new THREE.Box3(),
      z0 = (L.area.engine.add(cabin), L.area.engine.updateWorldMatrix(true, true), SH.eng.loco.getWorldPosition(new THREE.Vector3()).z);
    SH.eng.loco.children.slice().forEach((o) => {
      if (o.isLight) bx.min.copy(o.position), bx.max.copy(o.position), (bx.min.z += z0), (bx.max.z += z0);
      else bx.setFromObject(o);
      if (bx.min.z > z0 - 28.2 && bx.max.z < z0 - 19.95) cabin.add(o);
    });
    // τα τζάμια είναι διάφανα και δεν τα ενώνει το js/40-speed.js: ένα σχήμα για κάθε βαγόνι
    Object.values(SH.car).concat(Object.values(SH.eng), L.area.under, L.area.roof).forEach((q) => {
      SPEED.fuse(q, (o) => o.material !== M.pane);
      q.children.forEach((o) => o.material === M.pane && ((o.renderOrder = 1), (o.castShadow = false), (o.userData.dyn = true)));
    });
    // σκιά ρίχνουν μόνο οι μεγάλοι όγκοι
    const thin = new Set([M.brass, M.steel, M.china, M.paper, M.linen, M.curtain, M.cream, M.floor, M.sack, M.snow, M.red, M.roofM, M.dial]);
    g.traverse((o) => o.isMesh && thin.has(o.material) && (o.castShadow = false));
    L.doorM.forEach((m) => m.move(0));
    // η πόρτα της σκευοφόρου: από το τζάμι της βλέπεις το πρώτο μάθημα
    const o = d.doors.find((q) => q.locked === "van"),
      v = slide(SH.car.van, Object.assign(o, { dir: -1 }), M.wood, true, true);
    L.doorM.push({ o, leaf: v.q.parent, lock: new THREE.Group(), a: 0, stay: true, move: (a) => v.move(a * a * (3 - 2 * a)) });
    SIB.world.build(g);
  };
})();
