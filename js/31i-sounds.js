// Οι ήχοι της Αλάσκας και της Σιβηρίας, όλοι με μαθηματικά, όπως της Γροιλανδίας (js/31e-greenland.js). Κανένα αρχείο.
//
//   SND9.ready("alaska" | "siberia")   τους γράφει λίγους λίγους όσο φορτώνει η πίστα· όποιος λείπει γράφεται όταν ζητηθεί
//   SND9.play(όνομα, ένταση, x, z, danger)   από το σημείο (x, z) της πίστας, ως 30 μέτρα· χωρίς x, z παίζει στη μέση
//                     danger: προειδοποίηση. Μπαίνει αμέσως, χωρίς το φούσκωμα που έχουν όλοι οι άλλοι μετά από ησυχία (SOFT, js/08-audio.js)
//   SND9.loop(όνομα) ➜ { vol(v), rate(v), at(x, z), stop() }   ξεκινά σιωπηλός· vol(0) για λίγο τον σταματά εντελώς
//   SND9.hush()       όλα τα συνεχόμενα σιωπούν και ξεχνιούνται (τέλος πίστας)
//
// Κανένας δεν βουίζει σταθερά: οι ρόδες είναι χτύποι με κενά, ο άνεμος ανασαίνει, το νερό στάζει άτακτα.
const SND9 = (() => {
  const TAU = Math.PI * 2, OZ = 400,
    sin = (f, t) => Math.sin(TAU * f * t),
    saw = (p) => (((p % 1) + 1) % 1) * 2 - 1,
    ex = (t, a, d) => (t < 0 ? 0 : Math.min(1, t / a) * Math.exp(-t / d)),
    arc = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a))),
    hash = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); },
    // ένα τσίμπημα πουλιού: τόνος που πετάγεται και πέφτει. f0 ➜ f1 μέσα σε d
    tweet = (t, t0, d, f0, f1, v) => {
      const u = t - t0;
      if (u < 0 || u > d) return 0;
      const k = u / d, p = f0 * u + ((f1 - f0) * u * u) / (2 * d);
      return (Math.sin(TAU * p) + 0.22 * Math.sin(2 * TAU * p)) * Math.sin(Math.PI * Math.min(1, k)) ** 0.7 * (v || 1);
    },
    ringing = (t, L, a) => L.reduce((s, [f, v, d]) => s + v * sin(f, t) * ex(t, a || 0.002, d), 0);
  // όνομα: [δευτερόλεπτα, (χρόνος, θόρυβος, φίλτρο, φίλτρο 2) ➜ τιμή]
  const MK = {
    // ---- Αλάσκα
    chirp: [0.34, (t) => tweet(t, 0, 0.07, 3100, 4300) + tweet(t, 0.11, 0.1, 4200, 2700, 0.8)],
    trill: [2.6, (t) => {
      // τρεις φράσεις: σφύριγμα, τρίλια που κατεβαίνει, δύο καθαρές νότες
      let y = tweet(t, 0, 0.16, 2600, 3000, 0.7) + tweet(t, 0.2, 0.16, 3300, 2900, 0.8);
      for (let i = 0; i < 16; i++) y += tweet(t, 0.48 + i * 0.066, 0.052, 4300 - i * 62, 3500 - i * 55, 0.55 + 0.4 * Math.sin((Math.PI * i) / 15));
      return y + tweet(t, 1.68, 0.2, 2750, 3250, 0.8) + tweet(t, 1.95, 0.1, 3900, 3300, 0.7) + tweet(t, 2.1, 0.3, 3500, 2500, 0.6);
    }],
    hop: [0.2, (t, n, b) => b(n, 1900, 3) * ex(t, 0.001, 0.012) + ringing(t, [[1630, 0.5, 0.04], [2480, 0.3, 0.03]]) + b(n, 2600, 1.5) * arc(t, 0.03, 0.18) * 0.25],
    boots: [0.62, (t, n, b) => {
      // βαριά μπότα με καρφιά σε χαλίκι: τακούνι, μύτη, πετραδάκια
      const u = t - 0.13;
      return b(n, 760, 1.3) * (ex(t, 0.003, 0.035) * 1.7 + ex(u, 0.004, 0.03)) + sin(118, t) * ex(t, 0.003, 0.06) * 0.8 + ringing(t, [[1420, 0.14, 0.05]]) + b(n * (hash(Math.floor(t * 190)) > 0.72 ? 1 : 0.1), 1500, 1.6) * ex(t - 0.05, 0.02, 0.12) * 0.7;
    }],
    pick: [1.1, (t, n, b) => b(n, 2100, 1.4) * ex(t, 0.001, 0.012) * 1.5 + ringing(t, [[1240, 0.7, 0.16], [2130, 0.5, 0.12], [3370, 0.25, 0.07], [420, 0.5, 0.05]], 0.001) + b(n * (hash(Math.floor(t * 120)) > 0.8 ? 1 : 0), 1700, 2) * ex(t - 0.16, 0.02, 0.2) * 0.6],
    drip: [0.7, (t) => { const u = t - 0.17; return Math.sin(TAU * (1180 * t + 2200 * t * t)) * ex(t, 0.002, 0.03) + (u > 0 ? Math.sin(TAU * (860 * u + 1500 * u * u)) * ex(u, 0.002, 0.04) * 0.45 : 0); }],
    timber: [2.8, (t, n, b) => {
      // δοκάρι που παίρνει το βάρος: τρίξιμο με πιασίματα και ένα ξερό σπάσιμο
      const g = 46 + 16 * Math.sin(t * 2.3) + 9 * Math.sin(t * 5.1), k = (t * g) % 1;
      return b((k < 0.12 ? 1 : 0) * 3 + n * 0.12, 540 + 190 * Math.sin(t * 1.9), 6) * arc(t, 0, 2.5) ** 0.8 + b(n, 1100, 1.5) * (ex(t - 1.62, 0.001, 0.02) * 2.4 + ex(t - 1.74, 0.001, 0.016));
    }],
    cart: [1.92, (t, n, b) => {
      // βαγονέτο: τέσσερα χτυπήματα στις ενώσεις, σιδερένια ρόδα που τρίβει
      let y = 0;
      for (const d of [0.06, 0.24, 1.02, 1.2]) { const u = t - d; y += ringing(u, [[310, 0.6, 0.06], [705, 0.5, 0.05], [1480, 0.25, 0.035]]) * (u > 0 ? 1 : 0) + b(n, 900, 1.2) * ex(u, 0.001, 0.016) * 0.9; }
      return y + b(n, 1150 + 260 * Math.sin(TAU * t / 0.96), 3.5) * (0.13 + 0.12 * Math.sin(TAU * t / 0.48));
    }, 1],
    points: [1.0, (t, n, b) => { const k = ex(t, 0.002, 0.05), u = t - 0.36; return b(n, 1300, 1.4) * k * 1.2 + ringing(t, [[510, 0.5, 0.09], [1190, 0.4, 0.07]]) + b(n, 620, 1.2) * ex(u, 0.002, 0.045) * 2 + (u > 0 ? ringing(u, [[236, 0.9, 0.14], [640, 0.7, 0.16], [1530, 0.35, 0.1]]) * 1.3 : 0) + b(n, 2300, 4) * arc(t, 0.08, 0.34) * 0.35; }],
    water: [3.2, (t, n, b) => {
      let y = b(n, 620 + 240 * Math.sin(TAU * t / 1.6), 1.6) * (0.14 + 0.13 * Math.sin(TAU * t / 3.2 + 1) ** 2);
      for (let i = 0; i < 9; i++) { const u = (t - hash(i) * 3.2 + 3.2) % 3.2, f = 420 + 620 * hash(i + 20); if (u < 0.12) y += Math.sin(TAU * (f * u + 2100 * u * u)) * ex(u, 0.006, 0.026) * 0.55; }
      return y;
    }, 1],
    lampOn: [1.3, (t, n, b) => b(n, 2600, 1.5) * (ex(t, 0.001, 0.008) + ex(t - 0.16, 0.001, 0.01)) * 1.3 + b(n, 480 + 500 * Math.exp(-t * 5), 1.2) * ex(t - 0.2, 0.03, 0.18) * 2 + b(n, 1900, 0.9) * arc(t, 0.25, 1.3) * 0.22],
    lift: [2.4, (t, n, b) => {
      // βαρούλκο: γρανάζια που ανεβαίνουν δόντι δόντι, συρματόσχοινο που τεντώνει
      const p = (t / 0.3) % 1, u = p * 0.3, a = Math.floor(t / 0.3) % 2 ? 0.7 : 1;
      return a * (b(n, 840, 1.3) * ex(u, 0.002, 0.022) * 1.5 + ringing(u, [[288, 0.6, 0.05], [655, 0.4, 0.045]])) + b(saw(t * 92.5) * 0.5, 420 + 90 * Math.sin(TAU * t / 1.2), 5) * 0.34 * Math.max(0, Math.sin(TAU * t / 1.2)) ** 3;
    }, 1],
    mesh: [1.3, (t, n, b) => {
      // δάχτυλα που πιάνουν το συρματόπλεγμα και το τραντάζουν
      let y = 0;
      for (const [d, v] of [[0, 1], [0.09, 0.5], [0.2, 0.8], [0.27, 0.4], [0.42, 0.55], [0.6, 0.25]]) { const u = t - d; if (u > 0) y += v * (ringing(u, [[760, 0.5, 0.07], [1390, 0.5, 0.09], [2270, 0.3, 0.06]], 0.001)); y += v * b(n, 1800, 1.4) * ex(u, 0.001, 0.014); }
      return y;
    }],
    bell: [2.8, (t) => ringing(t, [[587, 0.9, 0.7], [1180, 0.7, 0.5], [1763, 0.4, 0.34], [2480, 0.22, 0.2], [294, 0.3, 0.9]])],
    // ---- Σιβηρία
    wheels: [1.84, (t, n, b) => {
      // ντάκα-ντουκ, κενό· ντάκα-ντουκ, κενό
      let y = 0;
      for (const [d, v] of [[0.03, 1], [0.19, 0.72], [0.95, 0.9], [1.11, 0.66]]) { const u = t - d; y += v * (b(n, 520, 1.5) * ex(u, 0.003, 0.03) * 1.8 + (u > 0 ? ringing(u, [[92, 0.8, 0.07], [214, 0.6, 0.06], [468, 0.35, 0.045]], 0.004) : 0)); }
      return y + b(n, 360, 1.1) * 0.05 * (1 + Math.sin(TAU * t / 0.92));
    }, 1],
    whistle: [3.0, (t, n, b) => {
      // ατμοσφυρίχτρα: τρεις σωλήνες που πιάνουν λίγο λίγο τον τόνο
      const k = Math.min(1, t / 0.28), e = Math.min(1, t / 0.07) * Math.min(1, (3 - t) / 0.55), f = 0.94 + 0.06 * k - 0.05 * Math.max(0, t - 2.45);
      return e * ([415, 523, 622].reduce((s, q, i) => s + (Math.sin(TAU * q * f * t + 0.5 * Math.sin(TAU * 5.3 * t + i)) + 0.3 * Math.sin(2 * TAU * q * f * t)) * 0.4, 0) + b(n, 1500, 1.2) * 0.35);
    }],
    tunnelIn: [1.9, (t, n, b) => b(n, 260 + 900 * Math.exp(-((t - 0.5) ** 2) * 14), 1.1) * ex(t, 0.35, 0.55) * 2.2 + sin(74, t) * ex(t - 0.42, 0.02, 0.25) * 0.9 + b(n, 700, 2) * ex(t - 0.44, 0.004, 0.06) * 1.4],
    tunnelOut: [1.7, (t, n, b) => b(n, 420 + 1500 * Math.min(1, t / 0.6), 0.9) * arc(t, 0, 1.7) ** 1.6 * 1.3],
    punch: [0.42, (t, n, b) => b(n, 2500, 1.8) * (ex(t, 0.001, 0.007) * 1.2 + ex(t - 0.085, 0.001, 0.01) * 1.8) + ringing(t, [[1870, 0.3, 0.03]]) + (t > 0.085 ? ringing(t - 0.085, [[1320, 0.7, 0.05], [2960, 0.4, 0.04], [620, 0.5, 0.03]], 0.001) : 0)],
    doorSlide: [1.25, (t, n, b) => b(n, 620 + 420 * t, 2) * arc(t, 0, 0.92) * (0.6 + 0.4 * (hash(Math.floor(t * 46)) > 0.5 ? 1 : 0)) + b(n, 460, 1.3) * ex(t - 0.9, 0.002, 0.045) * 2.6 + (t > 0.9 ? ringing(t - 0.9, [[176, 0.8, 0.07], [523, 0.5, 0.06]]) : 0)],
    wind: [6.4, (t, n, b) => b(n, 430 + 170 * Math.sin(TAU * t / 3.2) + 90 * Math.sin(TAU * t / 1.28 + 1), 2.4) * (0.3 + 0.7 * Math.sin(Math.PI * t / 6.4) ** 2 * (0.7 + 0.3 * Math.sin(TAU * t / 2.13)))  , 1],
    brake: [4.2, (t, n, b) => {
      // σίδερο πάνω σε σίδερο, που κατεβαίνει όσο κόβει το τρένο
      const f = 1, p = 1180 * t - 62 * t * t, e = Math.min(1, t / 0.5) * Math.min(1, (4.2 - t) / 1.1);
      return e * f * (b(saw(p) * 0.6 + saw(p * 1.507) * 0.45 + n * 0.55, 1350 - 190 * t, 2.6) * (0.75 + 0.25 * Math.sin(TAU * (19 - 2.6 * t) * t)) + b(n, 420, 1) * 0.2);
    }],
    steamOut: [3.4, (t, n, b) => b(n, 1900 - 300 * t, 0.7) * Math.min(1, t / 0.18) * Math.exp(-t / 1.1) + b(n, 300, 1) * ex(t, 0.05, 0.4) * 0.6],
    coal: [1.3, (t, n, b) => b(n, 1250, 2.2) * arc(t, 0, 0.34) * 0.9 + b(n * (hash(Math.floor(t * 74)) > 0.55 ? 1.6 : 0.1), 780 + 500 * hash(Math.floor(t * 74) + 9), 2) * ex(t - 0.36, 0.02, 0.26) * 1.6],
    latch: [0.5, (t, n, b) => b(n, 1500, 1.8) * (ex(t, 0.001, 0.014) * 1.3 + ex(t - 0.13, 0.001, 0.022) * 1.8) + ringing(t, [[880, 0.3, 0.04]]) + (t > 0.13 ? ringing(t - 0.13, [[335, 0.7, 0.07], [910, 0.5, 0.06], [1710, 0.3, 0.045]], 0.001) : 0)],
    // όλοι μαζί παίρνουν μία ανάσα, και δεν την αφήνουν
    breathAll: [2.5, (t, n, b) => b(n, 480 + 620 * Math.min(1, t / 1.7), 2.1) * Math.min(1, t / 1.5) ** 1.5 * (t < 1.78 ? 1 : Math.max(0, 1 - (t - 1.78) / 0.07)) * (0.82 + 0.18 * Math.sin(TAU * 11 * t))],
  };
  const SET = { alaska: ["chirp", "trill", "hop", "boots", "pick", "drip", "timber", "cart", "points", "water", "lampOn", "lift", "mesh", "bell"], siberia: ["wheels", "whistle", "tunnelIn", "tunnelOut", "punch", "doorSlide", "wind", "brake", "steamOut", "coal", "latch", "breathAll"] },
    // ντεσιμπέλ πάνω ή κάτω, ώστε στο ηχείο του κινητού (πάνω από 300 Hz, το πιο δυνατό εικοστό του δευτερολέπτου) οι προειδοποιήσεις να φτάνουν
    // περίπου στο −14, οι πράξεις στο −15 και ό,τι απλώς υπάρχει γύρω κάτω από το −17 (μετρημένοι ένας ένας, tools/sim/beings.test.js)
    TRIM = { bell: -6, steamOut: -6, drip: -9.5, lampOn: -0.5, pick: -1.2, mesh: -1.4, chirp: -5.3, water: -10, coal: -1, trill: -5, breathAll: -1.8, tunnelOut: -3.6, brake: -0.5, wind: -5.5, points: -1, timber: -0.7, latch: 0.2, doorSlide: -1, tunnelIn: 2.4, lift: -3, cart: -2.8, whistle: 1.6, hop: -4, punch: 3, wheels: 0.2, boots: 4.2 },
    id = (k) => "s9_" + k;
  const make = (k) => {
    if (VOICE.B[id(k)]) return VOICE.B[id(k)];
    const SR = VOICE.SR, [len, f, round] = MK[k], n = (len * SR) | 0, x = round ? (0.12 * SR) | 0 : 0, a = new Float32Array(n + x);
    let s = 0, top = 0, q = 0;
    // κάθε φίλτρο μέσα στην ίδια συνταγή έχει δική του μνήμη: το πρώτο που ζητιέται σε κάθε δείγμα, το δεύτερο, ...
    const U = new Float64Array(12), W = new Float64Array(12), b = (y, hz, Q) => {
      const j = q++, g = 2 * Math.sin((Math.PI * Math.min(hz, SR / 7)) / SR);
      U[j] += g * W[j];
      return (W[j] += g * (y - U[j] - W[j] / Q));
    };
    for (let i = 0; i < n + x; i++) (q = 0), (a[i] = f((i % n) / SR, Math.random() * 2 - 1, b));
    // κύκλος: η ουρά λιώνει μέσα στην αρχή, χωρίς κλικ στην ένωση
    for (let i = 0; i < x; i++) a[i] = a[i] * (i / x) + a[n + i] * (1 - i / x);
    const o = a.subarray(0, n);
    for (let i = 0; i < n; i++) (s += o[i] * o[i]), (top = Math.max(top, Math.abs(o[i])));
    const g = Math.min(0.15 / Math.sqrt(s / n), 0.85 / top) * 10 ** ((TRIM[k] || 0) / 20);
    for (let i = 0; i < n; i++) {
      let y = o[i] * g * (round ? 1 : Math.min(1, i / 30, (n - i) / 300));
      const q = Math.abs(y);
      if (q > 0.6) y = Math.sign(y) * (0.6 + 0.28 * Math.tanh((q - 0.6) / 0.28)); // λύγισμα, όχι κόψιμο
      o[i] = y;
    }
    return (VOICE.B[id(k)] = { a: o.slice(), buf: null });
  };
  const S = { MK, SET, make, on: [] };
  S.ready = (level) => {
    const L = (SET[level] || []).filter((k) => !VOICE.B[id(k)]), step = () => L.length && (make(L.shift()), setTimeout(step, 30));
    step();
  };
  const hear = (x, z) => {
    if (x === undefined) return [1, 0];
    const dx = x - PL.x, dz = z - (PL.z - OZ), r = Math.hypot(dx, dz) || 1;
    return [Math.pow(Math.max(0, 1 - r / 30), 1.2), Math.max(-1, Math.min(1, (dx * -Math.cos(camYaw) + dz * Math.sin(camYaw)) / r)) * Math.min(1, r) * 0.85];
  };
  S.play = (k, v, x, z, danger) => {
    if (!MK[k]) return false;
    const [q, pan] = hear(x, z);
    if (!AC || q * v < 0.012) return false;
    make(k);
    return VOICE.play(id(k), v * q, pan, danger ? "keep" : "");
  };
  const buffer = (k) => {
    const q = make(k);
    if (!q.buf) {
      q.buf = AC.createBuffer(1, q.a.length, VOICE.SR);
      q.buf.getChannelData(0).set(q.a.subarray(0, q.buf.getChannelData(0).length));
    }
    return q.buf;
  };
  const going = () => AC && AC.state === "running" && !mMute && state === "play";
  S.loop = (k) => {
    let n = null, v = 0, r = 1, X, Z, idle = 0, of = null; // of: η πίστα που το άκουσε πρώτη
    const L = {
      k,
      vol(w) { v = Math.max(0, w || 0); push(); return L; },
      rate(w) { r = Math.max(0.25, Math.min(3, w || 1)); push(); return L; },
      at(x, z) { X = x; Z = z; push(); return L; },
      stop() { const i = S.on.indexOf(L); i >= 0 && S.on.splice(i, 1); v = 0; off(0.25); },
      tick() { LVL.on && of && of !== LVL.id ? L.stop() : push(); },
      get live() { return !!n; },
    };
    // στρογγυλή αλλαγή έντασης, από όπου κι αν βρίσκεται τώρα
    const to = (p, w, t, c) => (p.setTargetAtTime ? p.setTargetAtTime(w, t, c) : p.linearRampToValueAtTime(w, t + c * 3));
    const off = (t) => {
      if (!n) return;
      const q = n, at = AC.currentTime;
      n = null;
      to(q.g.gain, 0, at, t / 4);
      try { q.s.stop(at + t * 1.6); } catch (e) {}
    };
    const push = () => {
      const [q, pan] = hear(X, Z), w = going() ? v * q : 0;
      if (w < 0.004) {
        if (n && (n.v > 0.004 || ++idle > 1)) off(0.3);
        return;
      }
      idle = 0;
      of = LVL.id;
      const t = AC.currentTime;
      if (!n) {
        const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner && AC.createStereoPanner();
        s.buffer = buffer(k);
        s.loop = true;
        g.gain.setValueAtTime(0, t);
        s.connect(g);
        p ? (g.connect(p), p.connect(AOUT())) : g.connect(AOUT());
        s.sc = "soft";
        s.start();
        n = { s, g, p, v: 0, r: 1, pan: 0, t: 0 };
      }
      // ως δέκα αλλαγές το δευτερόλεπτο, ποτέ απότομα: γεμίζει μέσα σε ένα δευτερόλεπτο, σβήνει πιο γρήγορα
      if (t - n.t < 0.1 && n.t) return;
      if (Math.abs(w - n.v) > 0.003) to(n.g.gain, w, t, w > n.v ? 0.3 : 0.1), (n.v = w);
      if (n.s.playbackRate && Math.abs(r - n.r) > 0.004) (n.r = r), n.s.playbackRate.setValueAtTime ? n.s.playbackRate.setValueAtTime(r, t) : (n.s.playbackRate.value = r);
      if (n.p && Math.abs(pan - n.pan) > 0.03) n.p.pan.value = n.pan = pan;
      n.t = t;
    };
    S.on.push(L);
    return L;
  };
  // Μόνο του, δέκα φορές το δευτερόλεπτο: παύση, σίγαση και έξοδος σβήνουν τα συνεχόμενα
  S.tick = () => { for (let i = S.on.length - 1; i >= 0; i--) S.on[i].tick(); };
  S.hush = () => S.on.slice().forEach((l) => l.stop());
  setInterval(() => S.on.length && S.tick(), 100);
  return S;
})();
