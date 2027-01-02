// Ο φόβος στη Λαπωνία και στην Ισλανδία: πότε γίνεται τι, και πώς κυνηγούν οι εχθροί.
// Η μηχανή (js/31-level-run.js) χτίζει την πίστα και κινεί τον παίκτη· εδώ ζει ο «σκηνοθέτης» της.
//
// ΚΑΝΟΝΕΣ. Πρώτα ακούγεται, μετά φαίνεται. Κάθε ήχος κινδύνου έχει και εικόνα (σκιά στην άκρη της οθόνης, από τη μεριά
// του ήχου), γιατί πολλοί παίζουν χωρίς ακουστικά. Καθόλου κούνημα της κάμερας, συνεχές βουητό ή τρεμόπαιγμα: τα φώτα
// σβήνουν αργά. Ένα μόνο δυνατό ξάφνιασμα σε κάθε πίστα, και αυτό δεν παίρνει ζωή.
//   Λαπωνία:  η Σκιά φοβάται τη φωτιά και μένει ακίνητη όσο την κοιτάς. Οι φωτιές μικραίνουν όσο ζεσταίνεσαι.
//   Ισλανδία: το Πλάσμα δεν βλέπει, ακούει. Πάει εκεί που άκουσε θόρυβο, ψάχνει λίγο και φεύγει.
//   Γροιλανδία: ο Πνιγμένος ζει κάτω από τον πάγο. Έχει δικό της αρχείο (js/31e-greenland.js) και δένει εδώ με το FEAR.add.
// Στο τέλος κάθε πίστας, κυνηγητό από δρόμους που ο παίκτης έχει ήδη περπατήσει, με μια διακλάδωση που ξανασμίγει.
//
// Όλοι οι αριθμοί που αλλάζουν την αίσθηση είναι στον πίνακα SET, χωριστά για κάθε πίστα. Χρόνοι σε δευτερόλεπτα,
// αποστάσεις σε μέτρα, ταχύτητες σε μέτρα το δευτερόλεπτο (ο παίκτης τρέχει με 4,2 και σκυφτός με 2,1).
const FEAR = (() => {
  const SET = {
    lapland: {
      night: { moon: [1.35, 0.42], light: [1.15, 0.92], fog: [0.045, 0.06], at: { 0: 0, 1: 0.25, 2: 0.75, 5: 0.85, 11: 0.8 } }, // [αρχή, πιο σκοτεινά] και πόσο σκοτεινιάζει σε κάθε στόχο
      steps: { at: 2.2, dist: 8, late: [0.35, 0.95] }, // βήματα πίσω του, που σταματούν λίγο μετά τα δικά του
      figure: { look: 2.6, near: 9.5, spots: [[-22.4, 13.6], [-10.6, 22.8], [-21.6, 14.6]] }, // μακρινή φιγούρα δίπλα σε φανάρι
      posts: { gap: 1.15, fade: 0.9 }, // τα φανάρια της αυλής σβήνουν ένα ένα
      hunt: { speed: { forest: 2.9, trap: 3.1, sled: 3.4 }, gear: 0.12, back: [6, 10], away: 10, gaze: 3.4, unseen: 0.5, near: 4.5, hit: 0.25, wait: 4 },
      fuel: { burn: 14, rest: 16, relight: 0.45 }, // πόσο κρατά μια φωτιά με τον παίκτη δίπλα της
      shock: { hold: 0.8, dist: 2.1, calm: 9 },
      burst: { at: [11.4, 3], speed: 3.9, time: 7, shrink: 4.5 },
      run: { from: [12, -18.8], lead: 3.5, speed: 4.05, far: 9, fast: 5.2, close: 4, slow: 3.35, hit: 0.26, rest: 2.8, fire: 1.4, fireR: 3.2, drain: 0.5, two: 0.3, easier: 0.8, second: [[-10, -5.4], [0, 8.4]],
        // πού δείχνει το βέλος σε κάθε χώρο, όσο η έξοδος είναι μακριά: δύο σημεία = δύο δρόμοι
        way: { garage: [[16, -8.4], [26.8, -15.5]], store: [[16, -0.6]], paint: [[9.6, 3]], hall: [[0, 7.4]], porch: [[0, 10.6]], lane: [[28.5, 10.6]], yard: [[-30.6, 18]] } },
      trees: [
        { x: -7, z: 9.4, dz: 1, len: 10.6, warn: 0.9 },
        { x: -17, z: 26.6, dz: -1, len: 11, warn: 0.9 },
        { x: -42, z: 11.4, dz: 1, len: 7.4, warn: 0.9 },
      ],
    },
    iceland: {
      night: { moon: [1.2, 0.4], light: [1.1, 0.9], fog: [0.045, 0.058], at: { 0: 0, 2: 0.4, 4: 0.8, 8: 0.6, 10: 0.8 } },
      drip: [1.1, 2.6],
      answer: { need: 0.9, quiet: 1.5, from: 17, step: 5, min: 6, cool: 5 }, // θόρυβος ➜ σιωπή ➜ σύρσιμο, κάθε φορά πιο κοντά
      icefall: { cool: 7, warn: 1.1, r: 0.8, hit: 0.12, ahead: [2.6, 4.2] },
      ear: { alert: 0.75, walk: 1.3, rush: { cave: 3, pipes: 3.4, station: 3.7 }, wall: 0.7, err: 0.1, search: [4, 6.5], pause: [0.8, 2.6], hit: 0.25, cool: 5, still: 0.4 },
      valve: { r: 2.4, time: 6, stop: 2.3 },
      blast: { on: 4, off: 5.5, soon: 1 }, // ο σταθμός φυσάει ατμό: τότε δεν ακούγεται τίποτα
      shock: { hold: 0.6, dist: 1.0 },
      run: { from: [21, -15], lead: 2.6, speed: 4.0, far: 6.5, fast: 4.9, close: 4.4, slow: 3.25, lost: 2.6, hit: 0.26, rest: 2.6, easier: 0.8, sleeper: [4.6, 18.8], wake: 0.8, last: 3.95, crossed: -2.6,
        way: { turbine: [[-5, -7.4]], lift: [[21.6, -15]], valve: [[-1.6, 2]], gallery: [[6, 6.4], [14.4, 1]], control: [[21, 4.4], [13.6, 1]], pump: [[13.6, 10]], icehall: [[-2.4, 15]], tunnel: [[-14.6, 15]] } },
      rocks: [
        { x0: -11.2, x1: -9.8, z0: 12.1, z1: 14.8, alt: [15.2, 17.9], warn: 0.35 },
        { x0: -20.4, x1: -18.8, z0: 13.6, z1: 17, alt: [17.2, 20.8], warn: 0.35 },
      ],
    },
  };
  const OZ = 400,
    F = { SET, on: false, mood: "off", log: [], fails: 0, heard: 0, drain: 1, hush: false, t: 0 },
    U = (a, b) => a + Math.random() * (b - a),
    of = (a) => a[Math.floor(Math.random() * a.length)],
    hyp = Math.hypot;
  let S = null, // οι ρυθμίσεις της πίστας που παίζεται
    d = null,
    grp = null, // ό,τι φτιάχνεται για αυτό το παιχνίδι· φεύγει ολόκληρο στην έξοδο
    px = 0,
    pz = 0,
    done = new Set(),
    jobs = [], // μικρές πράξεις για αργότερα, στον χρόνο της πίστας: σταματούν στην παύση
    lamps = [],
    drops = [],
    clouds = [],
    wasI = -1,
    tI = 0, // χρόνος από τον τελευταίο στόχο
    run = null;
  const after = (t, f) => jobs.push({ t, f }),
    once = (id, f) => {
      if (done.has(id)) return false;
      done.add(id);
      F.log.push([+F.t.toFixed(2), id]);
      if (id === "run") DREAD.charge(); // αρχή του τελικού κυνηγητού (js/08e-dread.js)
      f && f();
      return true;
    };

  // ---- Ήχοι ----
  // Φτιάχνονται με μαθηματικά την πρώτη φορά που ανοίγει μια πίστα. Όσοι σημαίνουν κίνδυνο έχουν μεσαίες συχνότητες,
  // ώστε να τους βγάζει και το μικρό ηχείο του κινητού.
  const MK = {
    crunch: [0.24, (t, n, b) => b(n * (0.4 + 0.6 * Math.abs(Math.sin(t * 210 + 9 * Math.sin(t * 60)))), 1250, 1.6) * Math.min(1, t / 0.01) * Math.exp(-t / 0.07)],
    puff: [1.1, (t, n, b) => b(n, 900 * Math.exp(-t * 2.4) + 160, 1.2) * Math.min(1, t / 0.03) * Math.exp(-t / 0.3)],
    crack: [0.9, (t, n, b) => b(n, 1500, 2) * (Math.exp(-t / 0.02) + 0.7 * (t > 0.13) * Math.exp(-(t - 0.13) / 0.03) + 0.5 * (t > 0.34) * Math.exp(-(t - 0.34) / 0.05)) + Math.sin(t * 6.283 * (310 - 150 * t)) * Math.exp(-t / 0.12) * 0.3],
    fall: [1.6, (t, n, b) => b(n, 420 - 180 * t, 1) * Math.min(1, t / 0.008) * Math.exp(-t / 0.35) * 1.3 + Math.sin(6.283 * 62 * t) * Math.exp(-t / 0.22) * 0.8],
    scrape: [1.5, (t, n, b) => b(n, 1500 + 500 * Math.sin(t * 7), 5) * Math.sin(Math.PI * t / 1.5) * (0.35 + 0.65 * Math.abs(Math.sin(t * 15)))],
    breath: [2.1, (t, n, b) => b(n, t < 0.95 ? 700 + 500 * t : 820 - 260 * (t - 1), 3) * (t < 0.9 ? Math.sin(Math.PI * t / 0.9) * 0.6 : t > 1.05 ? Math.sin(Math.PI * (t - 1.05) / 1.05) : 0)],
    drip: [0.5, (t) => Math.sin(6.283 * (1350 * t - 380 * t * t)) * Math.min(1, t / 0.002) * Math.exp(-t / 0.05)],
    ring: [1.8, (t) => (Math.sin(6.283 * 1180 * t) + 0.6 * Math.sin(6.283 * 1931 * t) + 0.35 * Math.sin(6.283 * 2790 * t)) * Math.min(1, t / 0.003) * Math.exp(-t / 0.4)],
    clang: [1.5, (t, n, b) => (Math.sin(6.283 * 412 * t) + 0.8 * Math.sin(6.283 * 687 * t) + 0.5 * Math.sin(6.283 * 1130 * t)) * Math.exp(-t / 0.3) + b(n, 1600, 1) * Math.exp(-t / 0.02) * 2],
    hiss: [3.6, (t, n, b) => b(n, 2100, 0.7) * Math.min(1, t / 0.35) * Math.min(1, (3.6 - t) / 0.8)],
    cry: [1.15, (t, n, b) => b((((t * (190 + 130 * Math.sin(Math.PI * t))) % 1) * 2 - 1) + n * 0.5, 720 + 420 * Math.sin(Math.PI * t / 1.15), 3) * Math.sin(Math.PI * Math.min(1, t / 1.15)) ** 0.6 * (0.65 + 0.35 * Math.sin(t * 150))],
    gust: [4.5, (t, n, b) => b(n, 420 + 260 * Math.sin(t * 1.4), 2.2) * Math.sin(Math.PI * t / 4.5) ** 1.5],
  };
  const make = (MK) => {
    const SR = VOICE.SR;
    for (const k in MK) {
      if (VOICE.B["f_" + k]) continue;
      const [len, f] = MK[k],
        n = (len * SR) | 0,
        a = new Float32Array(n);
      let u = 0,
        v = 0,
        s = 0,
        top = 0;
      const b = (x, hz, q) => {
        const g = 2 * Math.sin((Math.PI * Math.min(hz, SR / 7)) / SR);
        u += g * v;
        return (v += g * (x - u - v / q));
      };
      for (let i = 0; i < n; i++) {
        a[i] = f(i / SR, Math.random() * 2 - 1, b);
        s += a[i] * a[i];
        top = Math.max(top, Math.abs(a[i]));
      }
      const g = Math.min(0.15 / Math.sqrt(s / n), 0.85 / top);
      for (let i = 0; i < n; i++) a[i] *= g * Math.min(1, i / 40, (n - i) / 300);
      VOICE.B["f_" + k] = { a, buf: null };
    }
  };
  // Η εικόνα του ήχου: μια σκούρα σκιά με ψυχρή άκρη που ανάβει ήρεμα στην πλευρά της οθόνης απ' όπου ήρθε.
  const side = [0, 1].map((r) => {
    const e = document.createElement("div");
    e.className = "fearSide";
    e.style.cssText = "position:fixed;top:0;bottom:0;width:26%;pointer-events:none;z-index:4;opacity:0;" + (r ? "right:0" : "left:0") + ";background:radial-gradient(ellipse at " + (r ? "100%" : "0%") + " 50%,rgba(150,190,235,.55),rgba(20,34,60,.42) 38%,transparent 72%)";
    document.body.appendChild(e);
    return { e, k: 0, to: 0, op: 0 };
  });
  // Όσοι ξεχώριζαν στο ηχείο του κινητού, κατεβασμένοι κοντά στους υπόλοιπους (μέτρηση ενός-ενός, 31/12)
  const TRIM = { radio: 0.5, breath: 0.62, scrape: 0.62, cry: 0.68, slosh: 0.68, sing: 0.7, crunch: 0.72, hiss: 0.62, rope: 0.7, puff: 0.75, splash: 0.75, glide: 0.8, bubbles: 0.8, morse: 0.8 };
  // Παίζει τον ήχο k από το σημείο (x, z). danger: δείχνει και στην οθόνη από πού ήρθε.
  const play = (k, v, x, z, danger) => {
    const dx = x - px,
      dz = z - pz,
      r = hyp(dx, dz) || 1,
      fx = Math.sin(camYaw),
      fz = Math.cos(camYaw),
      pan = clamp((dx * -fz + dz * fx) / r, -1, 1),
      vol = v * Math.pow(Math.max(0, 1 - r / 30), 1.2);
    if (danger) {
      const back = (dx * fx + dz * fz) / r < -0.75, // ακριβώς πίσω του: και οι δύο άκρες
        q = clamp(vol * 1.5, 0.12, 0.8);
      if (pan > 0.12 || back) side[1].to = Math.max(side[1].to, q);
      if (pan < -0.12 || back) side[0].to = Math.max(side[0].to, q);
      F.cue = F.t;
    }
    if (danger) F.heard++;
    return VOICE.play(VOICE.B["f_" + k] ? "f_" + k : k, vol * (TRIM[k] || 1), pan * 0.85, danger ? "keep" : ""); // ό,τι δεν προειδοποιεί φουσκώνει
  };
  const cues = (dt) =>
    side.forEach((q) => {
      q.k += (q.to - q.k) * Math.min(1, dt * (q.to > q.k ? 9 : 2.6));
      q.to = Math.max(0, q.to - dt * 1.6);
      const o = Math.round(q.k * 50) / 50;
      if (o !== q.op) q.e.style.opacity = q.op = o;
    });

  // ---- Πλέγμα: από πού περνά ένα τέρας χωρίς να αγγίξει τοίχο ή έπιπλο ----
  const CELL = 0.5,
    NAV = { nx: 0, nz: 0, ok: null, key: "" },
    box = () => d.nav || d.bounds; // σε μεγάλη πίστα το πλέγμα καλύπτει μόνο εκεί όπου κυνηγά κάποιος
  const cell = (x, z) => {
      const i = Math.floor((x - box().x0) / CELL),
        j = Math.floor((z - box().z0) / CELL);
      return i < 0 || j < 0 || i >= NAV.nx || j >= NAV.nz ? -1 : j * NAV.nx + i;
    },
    cx = (c) => box().x0 + ((c % NAV.nx) + 0.5) * CELL,
    cz = (c) => box().z0 + (Math.floor(c / NAV.nx) + 0.5) * CELL,
    fires = (x, z) => LVL.warm.every((w) => hyp(x - w.w.x, z - w.w.z) > 0.95);
  const grid = () => {
    const key = LVL.id + [...LVL.open].join() + "|" + LVL.block.length;
    if (key === NAV.key) return;
    NAV.key = key;
    NAV.nx = Math.round((box().x1 - box().x0) / CELL);
    NAV.nz = Math.round((box().z1 - box().z0) / CELL);
    NAV.ok = new Uint8Array(NAV.nx * NAV.nz);
    for (let c = 0; c < NAV.ok.length; c++) NAV.ok[c] = LVL.walk(cx(c), cz(c), 0.36) && fires(cx(c), cz(c)) ? 1 : 0;
    NAV.ver = (NAV.ver || 0) + 1;
  };
  let Q = new Int32Array(1);
  // Πόσα βήματα απέχει κάθε σημείο από το (x, z). Το ίδιο πεδίο το μοιράζονται όσοι πάνε στο ίδιο μέρος.
  const flow = (f, x, z) => {
    grid();
    let c = cell(x, z);
    if (c < 0) return f;
    if (!NAV.ok[c]) {
      let b = -1;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
        const q = c + j * NAV.nx + i;
        if (NAV.ok[q] && (b < 0 || hyp(cx(q) - x, cz(q) - z) < hyp(cx(b) - x, cz(b) - z))) b = q;
      }
      if (b < 0) return f;
      c = b;
    }
    if (f.c === c && f.ver === NAV.ver) return f;
    f.c = c;
    f.ver = NAV.ver;
    const n = NAV.ok.length,
      W = NAV.nx;
    if (!f.D || f.D.length !== n) f.D = new Uint16Array(n);
    if (Q.length < n) Q = new Int32Array(n);
    const D = f.D.fill(65535);
    let h = 0,
      t = 0;
    D[c] = 0;
    Q[t++] = c;
    while (h < t) {
      const a = Q[h++],
        k = D[a] + 1,
        i = a % W;
      if (i > 0 && NAV.ok[a - 1] && D[a - 1] > k) (D[a - 1] = k), (Q[t++] = a - 1);
      if (i < W - 1 && NAV.ok[a + 1] && D[a + 1] > k) (D[a + 1] = k), (Q[t++] = a + 1);
      if (a >= W && NAV.ok[a - W] && D[a - W] > k) (D[a - W] = k), (Q[t++] = a - W);
      if (a + W < n && NAV.ok[a + W] && D[a + W] > k) (D[a + W] = k), (Q[t++] = a + W);
    }
    return f;
  };
  // ίσια γραμμή που περπατιέται (m: απόσταση από τοίχους)
  const clear = (ax, az, bx, bz, m) => {
    const l = hyp(bx - ax, bz - az),
      n = Math.ceil(l / 0.3);
    for (let i = 1; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n,
        z = az + ((bz - az) * i) / n;
      if (!LVL.walk(x, z, m == null ? 0.33 : m) || (m == null && !fires(x, z))) return false;
    }
    return true;
  };
  // το επόμενο σημείο προς τον στόχο του πεδίου f: όσο πιο μακριά βλέπει ίσια, για να μην πηγαίνει ζιγκ ζαγκ
  const next = (f, x, z) => {
    let c = cell(x, z),
      b = null;
    if (c < 0 || !f.D) return null;
    if (f.D[c] === 65535) {
      let q = -1;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const e = c + j * NAV.nx + i;
        if (f.D[e] < 65535 && (q < 0 || f.D[e] < f.D[q]) && clear(x, z, cx(e), cz(e), 0.2)) q = e; // όχι κελί πίσω από τον τοίχο
      }
      if (q < 0) return null;
      return [cx(q), cz(q)];
    }
    for (let k = 0; k < 14 && f.D[c] > 0; k++) {
      const W = NAV.nx;
      let m = c;
      for (const e of [c - 1, c + 1, c - W, c + W, c - W - 1, c - W + 1, c + W - 1, c + W + 1])
        if (f.D[e] < f.D[m] && (Math.abs(e - c) === 1 || Math.abs(e - c) === W || (NAV.ok[c + ((e - c + W + W + 1) % W) - 1] && NAV.ok[c + Math.sign(e - c) * W]))) m = e;
      if (m === c) break;
      c = m;
      if (b && k > 1 && !clear(x, z, cx(c), cz(c))) break;
      b = [cx(c), cz(c)];
    }
    return b;
  };
  const far = (f, x, z) => {
    const c = cell(x, z);
    return c < 0 || !f.D || f.D[c] === 65535 ? 999 : f.D[c] * CELL * 0.84; // τα βήματα είναι τετράγωνα, η ευθεία πιο σύντομη
  };
  F.nav = { flow, next, clear, far };
  const PF = {}; // το πεδίο προς τον παίκτη
  let pfT = 0;
  const X = (f) => f.g.position.x,
    Z = (f) => f.g.position.z - OZ,
    put = (f, x, z) => f.g.position.set(x, 0, z + OZ);
  // Ένα βήμα προς το (tx, tz). Επιστρέφει αν κουνήθηκε.
  const go = (f, tx, tz, sp, dt, field) => {
    const x = X(f),
      z = Z(f);
    if (hyp(tx - x, tz - z) < 0.05) return false;
    let to = [tx, tz];
    if (!clear(x, z, tx, tz)) {
      const q = field || flow((f.nav = f.nav || {}), tx, tz);
      to = next(q, x, z);
      if (!to) return false;
    }
    const vx = to[0] - x,
      vz = to[1] - z,
      l = hyp(vx, vz) || 1,
      m = Math.min(sp * dt, l),
      nx = x + (vx / l) * m,
      nz = z + (vz / l) * m,
      ok = (a, b) => LVL.walk(a, b, 0.3) && fires(a, b);
    if (ok(nx, nz) || !ok(x, z)) put(f, nx, nz);
    else if (ok(nx, z)) put(f, nx, z);
    else if (ok(x, nz)) put(f, x, nz);
    f.g.rotation.y += ad(f.g.rotation.y, Math.atan2(vx, vz)) * Math.min(1, dt * 7);
    return true;
  };
  const face = (f, dt) => (f.g.rotation.y += ad(f.g.rotation.y, Math.atan2(px - X(f), pz - Z(f))) * Math.min(1, (dt || 1) * 6));
  const room = (x, z) => d.rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1),
    inR = (id) => !!LVL.here && LVL.here.id === id;
  // Τον κοιτάζει ο παίκτης; Μέσα στην εικόνα, ως 20 μέτρα, χωρίς τοίχο ή ψηλό έπιπλο ανάμεσα.
  const sight = (ax, az, bx, bz) => {
    const n = Math.ceil(hyp(bx - ax, bz - az) / 0.35);
    for (let i = 1; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n,
        z = az + ((bz - az) * i) / n;
      if (!room(x, z) && !LVL.walk(x, z, 0)) return false;
      if ((d.solids || []).some((s) => !s.off && (s.h || 1) > 1.5 && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1)) return false;
    }
    return true;
  };
  const seen = (x, z) => {
    const dx = x - px,
      dz = z - pz,
      r = hyp(dx, dz);
    return r < 20 && (r < 0.4 || (dx * Math.sin(camYaw) + dz * Math.cos(camYaw)) / r > 0.7) && sight(px, pz, x, z);
  };
  const hide = (f) => {
    f.g.visible = false;
    f.chase = 0;
  };
  // σημείο που δεν φαίνεται, αρκετά μακριά από τον παίκτη στο περπάτημα
  const spot = (list, away) => {
    flow(PF, px, pz);
    const L = list.filter((q) => far(PF, q[0], q[1]) < 900 && far(PF, q[0], q[1]) > away && !seen(q[0], q[1]));
    return L.length ? of(L) : null;
  };
  const hitBy = (f, v) => {
    hurt = Math.min(1, hurt + POW.hp(v));
    if (hurt >= 0.999) CAUGHT.by(f.g); // αυτός του πήρε την τελευταία ζωή
    F.log.push([+F.t.toFixed(2), "hit"]);
    play("cry", 0.9, X(f), Z(f), true);
    if (typeof snd === "function") snd(210, 0.5, "sawtooth", 0.35, -120);
  };

  // Η νύχτα βαθαίνει αργά όσο προχωρά η πίστα: φεγγάρι, φωτεινότητα, ομίχλη.
  let nk = 0,
    sky0 = null;
  const night = (dt) => {
    if (LEVEL[LVL.id].night) return LEVEL[LVL.id].night(dt);
    const N = S.night,
      to = N.at[Object.keys(N.at).filter((k) => +k <= LVL.i).pop()],
      mix = (q) => q[0] + (q[1] - q[0]) * nk;
    nk += clamp(to - nk, -dt * 0.12, dt * 0.12);
    moon.intensity = mix(N.moon);
    rend.toneMappingExposure = mix(N.light);
    scene.fog.density = mix(N.fog);
  };
  // ---- Λάμπες: σβήνουν και ανάβουν αργά ----
  // Κάθε λάμπα είναι φως, λάμψη (sprite) και φωτεινός λαμπτήρας· k = 0 έως 1.
  const lampList = () => {
    if (d.rt && d.rt.lamps) return d.rt.lamps;
    const L = LVL.lit.map((q) => ({ l: q.l, r: q.r, x: q.l.position.x, z: q.l.position.z, base: q.l.intensity, k: 1, to: 1, v: 1, sp: [], b: [] }));
    const X0 = [];
    LVL.grp.traverse((o) => {
      const s = o.isSprite && o.material.map === GLOW && !o.parent.userData.dyn,
        b = o.isMesh && o.material === KIT.mats().bulb;
      if (!s && !b) return;
      const q = L.map((l) => [hyp(l.x - o.position.x, l.z - o.position.z), l]).sort((a, c) => a[0] - c[0])[0];
      if (q && q[0] < 0.9) return void (s ? q[1].sp.push([o, o.material.opacity]) : q[1].b.push(o));
      // φωτιστικό χωρίς δικό του φως (τα περισσότερα κλουβιά): σβήνει κι αυτό μαζί με τον χώρο του
      const m = d.rooms.find((r) => o.position.x > r.x0 && o.position.x < r.x1 && o.position.z > r.z0 && o.position.z < r.z1);
      if (m) X0.push({ l: { intensity: 0 }, r: m.id, x: o.position.x, z: o.position.z, base: 0, k: 1, to: 1, v: 1, sp: s ? [[o, o.material.opacity]] : [], b: s ? [] : [o] });
    });
    L.push(...X0);
    if (d.rt) d.rt.lamps = L;
    return L;
  };
  const paintLamp = (q) => {
    q.l.intensity = q.base * q.k;
    q.sp.forEach(([o, a]) => ((o.material.opacity = a * q.k), (o.visible = q.k > 0.02)));
    q.b.forEach((o) => (o.visible = q.k > 0.3));
  };
  const dim = (pick, to, fade) => lamps.filter(pick).forEach((q) => ((q.to = to), (q.v = 1 / (fade || 1))));
  const inRoom = (...ids) => (q) => ids.includes(q.r);
  const lampTick = (dt) =>
    lamps.forEach((q) => {
      if (q.k === q.to) return;
      q.k = q.k < q.to ? Math.min(q.to, q.k + dt * q.v) : Math.max(q.to, q.k - dt * q.v);
      paintLamp(q);
    });

  // ---- Πράγματα που πέφτουν: δέντρο, πάγος, βράχος, δοκάρια ----
  // Πρώτα προειδοποιούν (ήχος και σκόνη στο σημείο), μετά πέφτουν, και μετά κλείνουν τον δρόμο εκεί.
  const mount = (o) => {
    o.traverse((q) => (q.userData.dyn = true));
    grp.add(o);
    return o;
  };
  const shape = (kind, R, len, dz) => {
    const g = new THREE.Group(),
      M = KIT.mats(),
      K = KIT.rnd(R.x0 * 7 + R.z0 * 3 + 5);
    if (kind === "tree") {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.36, len, 9).translate(0, len / 2, 0), M.dark);
      g.add(m);
      for (let i = 0; i < 9; i++) {
        const h = len * (0.3 + 0.075 * i),
          a = i * 2.4,
          l = 1.7 - i * 0.12,
          b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, l, 5).translate(0, l / 2, 0), M.dark);
        b.position.y = h;
        b.rotation.set(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1);
        g.add(b);
      }
    } else if (kind === "ice") KIT.crystals(g, R.x0, R.z0, R.x1, R.z1, 2.5, 7);
    else if (kind === "beam") {
      const w = R.x1 - R.x0,
        dp = R.z1 - R.z0,
        x = (R.x0 + R.x1) / 2,
        z = (R.z0 + R.z1) / 2;
      for (let i = 0; i < 9; i++) {
        const b = KIT.B(g, 0.2, 0.2, Math.max(w, dp) * (0.9 + K() * 0.5), i % 3 ? M.dark : M.wood, x + (K() - 0.5) * w * 0.7, 0.2 + i * 0.22, z + (K() - 0.5) * dp * 0.3);
        b.rotation.set((K() - 0.5) * 1.1, (w > dp ? 1.57 : 0) + (K() - 0.5) * 0.9, 0);
      }
      KIT.B(g, w * 0.8, 0.35, dp * 0.9, M.snow, x, 0.15, z);
    } else {
      const m = rockM();
      for (let i = 0; i < 9; i++) {
        const r = 0.55 + K() * 0.45,
          o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m);
        o.position.set(R.x0 + 0.4 + K() * (R.x1 - R.x0 - 0.8), i < 6 ? r * 0.5 : 1.2, R.z0 + 0.4 + K() * (R.z1 - R.z0 - 0.8));
        o.rotation.set(K() * 3, K() * 3, K() * 3);
        g.add(o);
      }
    }
    SPEED.fuse(g);
    return mount(g);
  };
  let RM = null;
  const rockM = () => (RM = RM || new THREE.MeshStandardMaterial({ color: new THREE.Color(0x2b333b).convertSRGBToLinear(), roughness: 0.95, flatShading: true }));
  let dust = null; // μία στήλη σκόνης για όλα
  const dustAt = (x, z) => {
    if (!dust) dust = { m: KIT.steam(grp, x, z, 1, 2.6, S === SET.lapland ? 0xb9c6d8 : 0x8a96a4), t: 0 };
    dust.m.position.set(x, 0, z);
    dust.m.visible = true;
    dust.m.updateMatrixWorld(true);
    dust.t = 1.6;
  };
  const fall = (o) => {
    const q = Object.assign({ warn: 0.9, t: 0, st: 0, x: (o.R.x0 + o.R.x1) / 2, z: (o.R.z0 + o.R.z1) / 2 }, o);
    q.m = o.m || shape(o.kind, o.R);
    if (!o.m) (q.m.position.y = 4.2), (q.m.visible = false);
    drops.push(q);
    if (o.now) {
      // σε συνέχεια παιχνιδιού: έχει ήδη πέσει
      q.m.visible = true;
      land(q, true);
    } else {
      play("crack", 0.9, q.x, q.z, true);
      dustAt(q.x, q.z);
    }
    return q;
  };
  const land = (q, silent) => {
    q.st = 2;
    q.m.visible = true;
    if (q.dz) {
      q.m.rotation.x = (q.dz * Math.PI) / 2;
      q.m.position.y = 0.28;
    } else q.m.position.y = 0;
    q.m.updateMatrixWorld(true);
    const R = q.R,
      m = 0.42;
    LVL.block.push(R);
    // όσα τέρατα ήταν από κάτω μένουν από την άλλη μεριά
    LVL.foes.forEach((f) => {
      const x = X(f),
        z = Z(f);
      if (!f.g.visible || x < R.x0 - 0.35 || x > R.x1 + 0.35 || z < R.z0 - 0.35 || z > R.z1 + 0.35) return;
      const C = [[R.x0 - 0.5, (R.z0 + R.z1) / 2], [R.x1 + 0.5, (R.z0 + R.z1) / 2], [(R.x0 + R.x1) / 2, R.z0 - 0.5], [(R.x0 + R.x1) / 2, R.z1 + 0.5]].filter((c) => LVL.walk(c[0], c[1], 0.3)).sort((a, b) => hyp(b[0] - px, b[1] - pz) - hyp(a[0] - px, a[1] - pz));
      if (C.length) put(f, ...C[0]);
      f.rest = 1.5;
    });
    if (silent) return;
    play("fall", 1, q.x, q.z);
    dustAt(q.x, q.z);
    // όποιος βρέθηκε από κάτω βγαίνει στην πιο κοντινή άκρη: ποτέ δεν μένει μέσα
    if (px > R.x0 - m && px < R.x1 + m && pz > R.z0 - m && pz < R.z1 + m) {
      hurt = Math.min(1, hurt + POW.hp(0.12));
      const C = [[R.x0 - m - 0.02, pz], [R.x1 + m + 0.02, pz], [px, R.z0 - m - 0.02], [px, R.z1 + m + 0.02]].filter((c) => LVL.body(c[0], c[1])).sort((a, b) => hyp(a[0] - px, a[1] - pz) - hyp(b[0] - px, b[1] - pz));
      if (C.length) PL.set(C[0][0], PL.y, C[0][1] + OZ);
    }
  };
  const dropTick = (dt) => {
    drops.forEach((q) => {
      if (q.st === 2) return;
      q.t += dt;
      if (q.st === 0 && q.t > q.warn) (q.st = 1), (q.t = 0), (q.m.visible = true);
      if (q.st !== 1) return;
      const k = Math.min(1, q.t / (q.dz ? 0.95 : 0.45));
      if (q.dz) q.m.rotation.x = q.dz * (Math.PI / 2) * k * k * k;
      else q.m.position.y = 4.2 * (1 - k * k);
      if (k >= 1) land(q);
    });
    if (dust && dust.t > 0) {
      dust.t -= dt;
      KIT.steamTick(dust.m, F.t, Math.max(0, Math.min(1, dust.t)) * 0.3, 0.7);
      if (dust.t <= 0) dust.m.visible = false;
    }
  };

  // ---- Πατημασιές στο χιόνι: δεν είναι δικές σου ----
  const PR = { n: 90, i: 0, m: null };
  const prints = () => {
    const g = new THREE.CircleGeometry(0.15, 9).rotateX(-Math.PI / 2).scale(0.72, 1, 1.5);
    PR.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x060b16, transparent: true, opacity: 0.62, depthWrite: false }), PR.n);
    PR.m.frustumCulled = false;
    PR.m.userData.dyn = true;
    PR.i = 0;
    PR.m.visible = false; // ως την πρώτη πατημασιά
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < PR.n; i++) PR.m.setMatrixAt(i, z);
    grp.add(PR.m);
  };
  const pm = new THREE.Matrix4();
  const print = (x, z, a, s) => {
    if (!PR.m) return;
    pm.makeRotationY(a).setPosition(x - Math.cos(a) * 0.13 * s, 0.012, z + Math.sin(a) * 0.13 * s);
    PR.m.visible = true;
    PR.m.setMatrixAt(PR.i, pm);
    PR.i = (PR.i + 1) % PR.n;
    PR.m.instanceMatrix.needsUpdate = true;
  };
  // βήματα του τέρατος: ήχος και, έξω, πατημασιές
  const walkFx = (f, x0, z0, snd_, v) => {
    const x = X(f),
      z = Z(f);
    f.st = (f.st || 0) + hyp(x - x0, z - z0);
    if (f.st < 0.85) return;
    f.st = 0;
    f.sd = -(f.sd || 1);
    const r = room(x, z);
    if (r && r.outside && PR.m) print(x, z, Math.atan2(x - x0, z - z0), f.sd);
    play(snd_, v * U(0.85, 1.1), x, z, hyp(x - px, z - pz) < 9);
  };

  // ==== Η ΣΚΙΑ ====
  const YARD = [[27, 13], [27, 23.5], [12, 24], [-12, 23.8], [-27, 13], [-27, 23.5], [10, 12.5], [-9, 13]],
    HOUSE = [[-12, 5.5], [8, 5.5], [8, -5.8], [-12, -5.8], [-1, 5.6], [20.5, 5.5], [12, -7.6], [0, 8.6]],
    DEAD = ["shed", "office", "cell", "boiler"]; // αδιέξοδα: δεν μπαίνει μέσα, περιμένει έξω
  // Κυνήγι: πλησιάζει μόνο όσο δεν την κοιτάς. Στη ζεστασιά δεν μπαίνει· στέκεται στην άκρη του φωτός.
  const hunt = (f, sp, dt) => {
    const H = S.hunt;
    if (f.cool > 0 || !f.g.visible) {
      f.g.visible = false;
      f.wait = Math.max(f.wait || 0, f.cool);
      if ((f.wait -= dt) > 0) return;
      if (DEAD.includes((LVL.here || {}).id)) return void (f.wait = 1.5);
      const r = LVL.here,
        q = spot(r && r.outside ? YARD : HOUSE, H.away);
      if (!q) return void (f.wait = 1);
      put(f, q[0], q[1]);
      face(f);
      f.g.visible = true;
      f.gaze = f.un = f.wait = 0;
      play("breath", 0.8, q[0], q[1], true);
      F.log.push([+F.t.toFixed(2), "breath"]);
      return;
    }
    const x = X(f),
      z = Z(f),
      r = hyp(px - x, pz - z),
      look = seen(x, z);
    f.chase = Math.max(0, f.chase - dt);
    if (look) {
      f.un = 0;
      f.gaze += dt;
      face(f, dt);
      // αν την κοιτάξεις ώρα, χάνεται μέσα στο σκοτάδι και ξανάρχεται από αλλού
      if (f.gaze > H.gaze) (f.wait = U(H.back[0], H.back[1])), hide(f), play("puff", 0.4, x, z);
      return;
    }
    f.gaze = Math.max(0, f.gaze - dt * 0.5);
    f.un += dt;
    if (r < H.near) f.chase = 2;
    if (DEAD.includes((LVL.here || {}).id)) return void ((f.wait = U(2, 4)), hide(f));
    const fire = LVL.warm.find((w) => w.on && hyp(px - w.w.x, pz - w.w.z) < rad(w) + 0.4),
      stop = fire && hyp(x - fire.w.x, z - fire.w.z) < rad(fire) + 1.1;
    if (stop) return void face(f, dt);
    if (r > 0.95) go(f, px, pz, sp, dt, PF);
    walkFx(f, x, z, "crunch", 0.55);
    if (r < 1.05 && jy < 1 && f.un > H.unseen && !POW.safe(f.g)) {
      hitBy(f, H.hit);
      f.wait = U(H.back[0], H.back[1]) + 2;
      hide(f);
    }
  };
  const rad = (w) => w.w.r * (0.5 + 0.5 * w.k);
  // Οι φωτιές μικραίνουν όσο ζεσταίνεται κάποιος δίπλα τους, και ξαναπαίρνουν μόνες τους όταν φύγει.
  const lit = (w, i) => {
    const at = (id) => i > LVL.objs.findIndex((q) => q.o.id === id);
    return (!w.after || at(w.after)) && (!w.until || !at(w.until) || (!!w.again && at(w.again)));
  };
  const fuel = (dt) => {
    LVL.warm.forEach((w) => {
      if (!lit(w.w, LVL.i) || w.dead) {
        if (w.on && !w.dead) {
          // σβήνει οριστικά: μικραίνει αργά και φαίνεται
          w.k -= dt / S.burst.shrink;
          if (w.k > 0) return;
          play("puff", 1, w.w.x, w.w.z, true);
        }
        w.on = false;
        w.k = 0;
        return;
      }
      if (w.k <= 0 && !w.was) w.k = 1; // μόλις άναψε
      w.was = true;
      const here = hyp(px - w.w.x, pz - w.w.z) < w.w.r;
      w.k = clamp(w.k + (here && w.on && !run ? -dt / (w.w.fuel || S.fuel.burn) : dt / S.fuel.rest), 0, 1);
      if (w.on && w.k <= 0.02) (w.on = false), play("puff", 0.9, w.w.x, w.w.z, true), F.log.push([+F.t.toFixed(2), "burnt"]);
      else if (!w.on && w.k >= S.fuel.relight) w.on = true;
    });
  };

  // ---- Τελικό κυνηγητό ----
  // Ο διώκτης πηγαίνει πάντα στον πιο σύντομο δρόμο. Αν μείνει πολύ πίσω τρέχει, αν φτάσει πολύ κοντά βαραίνει λίγο:
  // όποιος δεν σταματά ξεφεύγει παρά τρίχα, όποιος χαζεύει πιάνεται.
  const pursue = (f, R, dt, voice) => {
    const x = X(f),
      z = Z(f),
      r = hyp(px - x, pz - z);
    f.g.visible = true;
    f.chase = 0; // το κυνηγητό του τέλους το περνούν όλοι: δεν χαλά την πρόκληση 👁
    f.cool = Math.max(0, f.cool - dt);
    f.rest = Math.max(0, (f.rest || 0) - dt);
    if (r < F.gap) F.gap = r;
    if (f.rest > 0) return face(f, dt);
    const way = Math.max(r, clear(x, z, px, pz) ? r : far(PF, x, z)),
      ease = 1 - 0.03 * Math.min(2, F.fails);
    const sp = (way > R.far ? R.fast : way < R.close ? R.slow : R.speed) * ease * GROW.ease();
    if (r > 0.9) go(f, px, pz, sp, dt, PF);
    walkFx(f, x, z, voice, 0.8);
    if (r < 1.02 && jy < 1 && !f.cool && !POW.safe(f.g)) {
      hitBy(f, R.hit);
      f.rest = R.rest;
      f.cool = R.rest + 0.5;
      LVL.foes.forEach((q) => q !== f && (q.cool = Math.max(q.cool, 2.4))); // ποτέ δύο χτυπήματα μαζί
    }
  };
  // οι διώκτες δεν μπαίνουν ο ένας μέσα στον άλλον
  const apart = () => {
    const L = LVL.foes.filter((f) => f.g.visible);
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const dx = X(L[j]) - X(L[i]),
          dz = Z(L[j]) - Z(L[i]),
          r = hyp(dx, dz) || 0.01;
        if (r > 1.2) continue;
        const m = (1.2 - r) * 0.5,
          nx = X(L[j]) + (dx / r) * m,
          nz = Z(L[j]) + (dz / r) * m;
        if (LVL.walk(nx, nz, 0.3)) put(L[j], nx, nz);
      }
  };
  // Σε συνέχεια στη μέση του κυνηγητού: ο διώκτης ξεκινά 13 μέτρα πίσω, πάνω στον δρόμο που ήρθε.
  const behind = (f, from, m) => {
    const q = flow({}, px, pz);
    let x = from[0],
      z = from[1];
    for (let i = 0; i < 400 && far(q, x, z) > m; i++) {
      const n = next(q, x, z);
      if (!n) break;
      const l = hyp(n[0] - x, n[1] - z) || 1;
      x += ((n[0] - x) / l) * Math.min(l, 0.4);
      z += ((n[1] - z) / l) * Math.min(l, 0.4);
    }
    put(f, x, z);
  };

  // ==== ΛΑΠΩΝΙΑ ====
  const LAP = {
    init(i) {
      prints();
      S.trees.forEach((t) => {
        t.R = { x0: t.x - 0.45, x1: t.x + 0.45, z0: Math.min(t.z, t.z + t.dz * t.len), z1: Math.max(t.z, t.z + t.dz * t.len) };
        t.m = shape("tree", t.R, t.len);
        t.m.position.set(t.x, 0, t.z);
        t.m.rotation.z = 0.05 * t.dz;
        t.m.updateMatrixWorld(true);
      });
      LAP.fig = of(S.figure.spots);
      LAP.order = of([1, -1]);
      LVL.foes.forEach((f) => ((f.wait = S.hunt.wait), hide(f)));
      dim(inRoom("boiler"), i > 3 ? 1 : 0.04, 0.01); // σκοτεινά ως το άναμμα της σόμπας
      if (i > 1) dim(inRoom("yard"), 0, 0.01), done.add("posts");
      if (i > 4) dim(inRoom("office"), 0.35, 0.01);
      if (i > 5) dim(inRoom("hall"), 0.12, 0.01);
      if (i > 7) LAP.collapse(true);
      if (i > 8) dim(inRoom("boiler"), 0, 0.01);
      ["steps", "figure", "posts", "stove", "note", "halldark", "burst", "collapse", "stoveout", "knock", "run"].forEach((k, n) => i > [0, 1, 1, 3, 4, 5, 6, 7, 8, 9, 99][n] && done.add(k));
    },
    collapse: (now) => fall({ kind: "beam", R: { x0: 9.1, x1: 10.9, z0: -4.85, z1: -3.15 }, warn: 0.7, now }),
    // βήματα πίσω από τον παίκτη: πατούν μαζί του και κάνουν ένα παραπάνω
    steps(dt, mv) {
      const q = LAP.st || (LAP.st = { w: 0, k: 0, late: 0, a: U(-0.7, 0.7) });
      if (mv) {
        q.w += dt;
        q.late = U(...S.steps.late);
        if (q.w > 0.46) (q.w = 0), step();
      } else if (q.late > 0 && (q.late -= dt) <= 0) step(), F.log.push([+F.t.toFixed(2), "late"]), (q.a = U(-0.9, 0.9));
      function step() {
        const a = camYaw + Math.PI + q.a,
          r = Math.max(4.5, S.steps.dist - (q.k += 0.05));
        if (!done.has("steps") && F.t < S.steps.at) return;
        once("steps");
        play("crunch", 0.7, px + Math.sin(a) * r, pz + Math.cos(a) * r, !mv || q.k % 0.3 < 0.05);
      }
    },
    tick(dt, i, mv) {
      const [A, B] = LVL.foes,
        H = S.hunt;
      F.mood = "calm";
      if (i < 2 && LVL.here && LVL.here.outside && !LAP.seen) LAP.steps(dt, mv);
      // 1. με τον φακό στο χέρι: κάποιος στέκεται δίπλα στο φανάρι, στο άλλο άκρο της αυλής
      if (i === 1 && once("figure")) {
        put(A, ...LAP.fig);
        A.g.visible = true;
        A.hold = 0;
        face(A);
      }
      if (i === 1 && A.g.visible) {
        const r = hyp(px - X(A), pz - Z(A));
        face(A, dt);
        if (r < 17 && seen(X(A), Z(A))) A.hold += dt, (F.mood = "near");
        if (!LAP.seen && (A.hold > S.figure.look || r < S.figure.near)) {
          const [x, z] = [X(A), Z(A)];
          dim((q) => q.r === "yard" && hyp(q.x - x, q.z - z) < 9, 0, 0.7);
          play("puff", 0.8, x, z, true);
          after(0.55, () => hide(A));
          A.hold = -99;
          LAP.seen = true;
          F.log.push([+F.t.toFixed(2), "gone"]);
        }
      }
      // 2. με το κλειδί, μέσα στην ξυλαποθήκη: κάτι περνά έξω από την πόρτα, και τα φανάρια σβήνουν ένα ένα
      if (i === 2 && tI > 0.5 && once("posts")) {
        LAP.pass = 0;
        play("breath", 0.9, -27, 12, true);
        lamps.filter(inRoom("yard")).sort((a, b) => LAP.order * (b.x - a.x)).forEach((q, n) =>
          after(1.2 + n * S.posts.gap, () => ((q.to = 0), (q.v = 1 / S.posts.fade), play("puff", 0.8, q.x, q.z, n > 1))),
        );
      }
      if (LAP.pass != null) {
        LAP.pass += dt;
        const x = -30 + 0.9 + LAP.pass * 2.6;
        A.g.visible = true;
        put(A, x, 11.4);
        A.g.rotation.y = Math.PI / 2;
        if (x > -23.5) (LAP.pass = null), hide(A), (A.wait = H.wait);
      } else if (i === 2 || (i === 3 && LVL.here && LVL.here.outside)) {
        if (tI > 3) once("hunt");
        hunt(A, H.speed.forest, dt);
        if (A.g.visible) F.mood = "near";
      }
      // 3. μέσα στο εργαστήρι: ησυχία ως τη σόμπα. Το φως της δείχνει ποιος στεκόταν ήδη εκεί (το ένα ξάφνιασμα)
      if (i === 3 && LVL.here && !LVL.here.outside && A.g.visible) hide(A);
      if (i === 3 && inR("hall") && once("inside")) play("breath", 0.8, -17, 3, true);
      if (i === 4 && once("stove")) {
        dim(inRoom("boiler"), 1, 2.5);
        shock(A, S.shock.dist, S.shock.hold);
      }
      if (i === 4) return void (F.mood = tI < S.shock.calm ? "off" : "calm"); // ανάσα
      // 4. το σημείωμα: μια ανάσα πίσω από την πόρτα. Βγαίνοντας, η μία λάμπα της αίθουσας σβήνει
      if (i === 5 && tI > 0.6 && once("note")) play("breath", 1, -9, -5.6, true), dim(inRoom("office"), 0.35, 1.6);
      if (i === 5 && inR("hall") && once("halldark")) {
        const q = lamps.filter(inRoom("hall")).sort((a, b) => hyp(b.x - px, b.z - pz) - hyp(a.x - px, a.z - pz))[0];
        if (q) (q.to = 0), (q.v = 1), play("puff", 0.8, q.x, q.z, true);
        B.wait = H.wait;
      }
      const gears = i === 5 ? LVL.objs[5].pts.filter((p) => p.got).length : 3;
      if (i === 5 && gears === 2 && once("gear2")) dim(inRoom("hall"), 0.12, 1.5), play("scrape", 0.6, 8, -5, true);
      if (i === 5 && done.has("halldark")) hunt(B, H.speed.trap + H.gear * gears, dt);
      if (i === 6) hunt(B, H.speed.trap + H.gear * 3, dt);
      // 5. το κλειδί του κελιού: ο φούρνος σβήνει και εκείνη μπαίνει από την πόρτα της αίθουσας. Μένει ο δρόμος από την αποθήκη
      if (i === 7) {
        if (once("burst")) {
          hide(B);
          LAP.b = 0;
          dim(inRoom("paint"), 0.1, 2.5);
          after(1.6, () => play("breath", 1, 11, 3, true));
        }
        if (LAP.b != null) {
          LAP.b += dt;
          if (LAP.b > 2.4 && !B.g.visible && LAP.b < 3) put(B, ...S.burst.at), (B.rest = B.cool = 0), GUIDE.say && GUIDE.say("run");
          if (LAP.b > 2.4) {
            pursue(B, Object.assign({}, S.run, { speed: S.burst.speed, fast: 4.6, hit: H.hit }), dt, "crunch");
            F.mood = "chase";
            if (LAP.b > S.burst.time + 2.4 || inR("cell")) (LAP.b = null), hide(B), (B.wait = 9);
          }
        } else hunt(B, H.speed.trap + 0.2, dt);
      }
      // 6. οι μάστορες ελεύθεροι: το πέρασμα προς την αποθήκη γκρεμίζεται, και τώρα είναι δύο
      if (i === 8) {
        if (tI > 1.6 && once("collapse")) LAP.collapse(), dim(inRoom("cell"), 0.3, 2), (A.wait = 5), (B.wait = 2.5);
        if (done.has("collapse")) hunt(A, H.speed.sled, dt), hunt(B, H.speed.sled, dt);
      }
      // 7. τα λουριά: η σόμπα σβήνει μακριά, σαν κάποιος να τη φύσηξε
      if (i === 9) {
        if (once("stoveout")) after(0.8, () => play("breath", 0.9, -14, 2, true)), dim(inRoom("boiler"), 0, 2);
        hunt(A, H.speed.sled, dt);
        hunt(B, H.speed.sled + 0.1, dt);
      }
      // 8. το κλειδί του αμαξοστασίου: κάτι χτυπά την πόρτα από μέσα, μία φορά, και μετά τίποτα
      if (i === 10) {
        if (tI > 0.7 && once("knock")) [0, 0.5, 1.0].forEach((t) => after(t, () => play("fall", 0.6, 16, -9.4, true))), dim(inRoom("store"), 0.25, 2);
        if (inR("garage")) hide(A), hide(B);
        else hunt(B, H.speed.sled + 0.1, dt), hide(A);
      }
      if (i < 11 && F.mood === "calm" && [A, B].some((f) => f.g.visible && hyp(px - X(f), pz - Z(f)) < 11)) F.mood = "near";
      if (i >= 11) LAP.run(dt, A, B);
    },
    // Οι μάστορες σέρνουν το έλκηθρο έξω, από την πλαϊνή πόρτα ως την αυλή. Δύο δρόμοι: μέσα από το σπίτι (σύντομος, σκοτεινός,
    // με τη δεύτερη Σκιά στην αίθουσα) ή από το δρομάκι (μακρύτερος, με φωτιές που την καθυστερούν). Σμίγουν στην αυλή.
    run(dt, A, B) {
      const R = S.run;
      if (!run) {
        const far0 = hyp(px - 16, pz + 15.5);
        run = { t: 0, on: false, A: null, late: far0 > 5 };
        F.gap = 99;
        F.drain = R.drain;
        hide(A);
        hide(B);
        flow(PF, px, pz);
        if (run.late) (run.t = R.lead - 1.6), behind(B, R.from, 13);
        else put(B, ...R.from);
        B.rest = B.cool = A.rest = A.cool = 0;
        once("run");
        LVL.open.add("lane-gate"); // οι τρεις αυλόπορτες ανοίγουν μαζί: από μακριά φαίνεται δρόμος, όχι κλειστή πόρτα
        dim(() => true, 0, 1.6);
        play("breath", 1, X(B), Z(B), true);
        GUIDE.say && GUIDE.say("run");
      }
      run.t += dt;
      F.mood = run.t < 1.2 ? "off" : "chase";
      sled(dt);
      const lead = R.lead + R.easier * Math.min(2, F.fails);
      B.g.visible = run.t > 0.9; // πρώτα η ανάσα, μετά τα μάτια στη γωνία
      if (run.t < lead) return face(B, dt);
      once("chase");
      const slow = (f) => {
        // μια αναμμένη φωτιά τη σταματά, ώσπου να τη σβήσει
        const w = LVL.warm.find((w) => w.on && !w.dead && !(w.dying > 0) && hyp(X(f) - w.w.x, Z(f) - w.w.z) < R.fireR);
        if (w && !f.rest) (f.rest = R.fire), (w.dying = R.fire), F.log.push([+F.t.toFixed(2), "firestop"]);
      };
      slow(B);
      pursue(B, R, dt, "crunch");
      LVL.warm.forEach((w) => {
        if (!(w.dying > 0)) return;
        w.dying -= dt;
        w.k = Math.min(w.k, Math.max(0.02, w.dying / R.fire));
        if (w.dying <= 0) (w.dead = true), play("puff", 1, w.w.x, w.w.z, true);
      });
      const out = LVL.here && LVL.here.outside;
      if (!run.A) {
        const [h, p] = R.second;
        if (inR("hall") && px < 6) run.A = h;
        else if (inR("yard") && px < 3 && hyp(px - p[0], pz - p[1]) > 7) run.A = p; // βγαίνει πίσω του, ποτέ μπροστά του
        if (run.A) put(A, ...run.A), (A.g.visible = true), once("second"), play("cry", 0.7, X(A), Z(A), true);
      } else slow(A), pursue(A, Object.assign({}, R, { speed: R.speed - R.two, slow: R.slow - R.two, fast: 4.7 }), dt, "crunch");
      if ((inR("porch") || (inR("yard") && px < 14)) && once("tree1")) fall(Object.assign({ m: S.trees[0].m }, S.trees[0]));
      if (out && px < -2.5 && inR("yard") && once("tree2")) fall(Object.assign({ m: S.trees[1].m }, S.trees[1]));
      if (inR("road") && px < -32 && once("tree3")) fall(Object.assign({ m: S.trees[2].m }, S.trees[2]));
      apart();
    },
  };
  // το έλκηθρο γλιστρά έξω, στρίβει στο δρομάκι και περιμένει στην άκρη της αυλής
  const sled = (dt) => {
    const o = LVL.sled;
    if (!o) return;
    const E = d.exit,
      s = (d.solids || []).find((q) => q.kind === "sled");
    o.visible = true;
    if (!s.off) (s.off = true), (NAV.key = ""), play("scrape", 0.9, 20, -15.5);
    if (run.sled === "there") return;
    run.k = (run.k || 0) + dt * (4 + run.t * 6); // πάντα πιο γρήγορα από τον παίκτη: δεν το αγγίζει
    const k = run.k;
    if (k < 9.2 && !run.late) o.position.set(20 + k, 0, -15.5);
    else if (k < 34 && !run.late) {
      o.rotation.y = -Math.min(1, (k - 9.2) / 3) * (Math.PI / 2);
      o.position.set(29.2, 0, -15.5 + (k - 9.2));
    } else {
      run.sled = "there";
      o.rotation.y = Math.PI;
      o.position.set(E.x, 0, E.z + 2.75);
      LVL.block.push({ x0: E.x - 3, x1: E.x + 3, z0: E.z + 1.3, z1: E.z + 4.4 });
    }
  };

  // ---- Το ένα ξάφνιασμα ----
  let sh = null;
  const shock = (f, dist, hold) =>
    once("shock", () => {
      // λίγο δεξιά του: η κάμερα κοιτάζει πάνω από τον δεξιό του ώμο, αλλιώς θα την έκρυβε ο ίδιος
      const a = [-0.5, -0.7, -0.35, 0.75, 0.55, -1, 1].find((q) => [1, 0.6].every((m) => LVL.walk(px + Math.sin(camYaw + q) * dist * m, pz + Math.cos(camYaw + q) * dist * m, 0.25))) || 0;
      sh = { f, t: 0, hold, x: px + Math.sin(camYaw + a) * dist, z: pz + Math.cos(camYaw + a) * dist };
      put(f, sh.x, sh.z);
      f.g.visible = true;
      face(f);
      SCORE.bang && SCORE.bang();
      side[0].to = side[1].to = 0.8;
    });
  const shockTick = (dt) => {
    if (!sh) return;
    sh.t += dt;
    const f = sh.f;
    if (!ICE.lunge) put(f, sh.x, sh.z), face(f);
    f.g.visible = sh.t < sh.hold;
    if (sh.t >= sh.hold) {
      if (ICE.lunge) (ICE.lunge = 0), (SHOCK.light.value = 0), (f.g.position.y = 0), f.m = null, put(f, -5, -20);
      hide(f);
      f.cool = Math.max(f.cool, 4);
      sh = null;
    }
  };

  // ==== ΙΣΛΑΝΔΙΑ ====
  // Τυφλό: περιφέρεται, στέκεται και ακούει. Άκουσε ➜ σηκώνει κεφάλι και κράζει (προειδοποίηση) ➜ τρέχει εκεί που άκουσε,
  // όχι εκεί που είσαι ➜ ψάχνει γύρω για λίγο ➜ βαριέται και φεύγει. Όποιος μένει ακίνητος δεν υπάρχει γι' αυτό.
  const loud = (x, z) => {
    const a = room(x, z),
      same = !a || !LVL.here || a === LVL.here;
    return LVL.noise * (same ? 1 : S.ear.wall);
  };
  const mode = (f, m, t) => ((f.m = m), (f.mt = t || 0));
  const roam = (f, L) => {
    const q = of(L);
    f.to = [q[0], q[1]];
    mode(f, "walk");
  };
  // ένας θόρυβος σε ένα σημείο, όχι από τον παίκτη (κρύσταλλος, κλειδί που πέφτει, βάνα)
  const bait = (f, x, z) => {
    f.heard = [x, z];
    mode(f, "alert", S.ear.alert);
    play("plasma", 0.9, X(f), Z(f), true);
  };
  const listen = (f, rush, L, dt) => {
    const E = S.ear,
      x = X(f),
      z = Z(f),
      r = hyp(px - x, pz - z);
    f.g.visible = true;
    f.chase = Math.max(0, f.chase - dt);
    f.mt -= dt;
    if (!f.m) roam(f, L);
    if (!f.cool && !F.deaf(px, pz) && loud(x, z) >= r) {
      const e = E.err * r;
      f.heard = [px + U(-e, e), pz + U(-e, e)];
      if (f.m !== "alert" && f.m !== "rush") {
        mode(f, "alert", E.alert);
        play("cry", 0.75, x, z, true);
        F.log.push([+F.t.toFixed(2), "heard"]);
      }
      f.chase = 2;
    }
    if (f.m === "alert") {
      f.g.rotation.y += ad(f.g.rotation.y, Math.atan2(f.heard[0] - x, f.heard[1] - z)) * Math.min(1, dt * 8);
      if (f.mt <= 0) mode(f, "rush", 9);
    } else if (f.m === "rush") {
      const a = f.stop || 0; // σε μια βάνα σταματά έξω από τον ατμό
      if (hyp(f.heard[0] - x, f.heard[1] - z) < Math.max(0.6, a) || !go(f, f.heard[0], f.heard[1], rush, dt) || f.mt <= 0) (f.stop = 0), mode(f, "search", U(...E.search)), (f.to = null);
    } else if (f.m === "search") {
      if (!f.to || hyp(f.to[0] - x, f.to[1] - z) < 0.4) {
        const a = U(0, 6.28),
          q = [f.heard[0] + Math.cos(a) * U(1.2, 3), f.heard[1] + Math.sin(a) * U(1.2, 3)];
        f.to = LVL.walk(q[0], q[1], 0.4) ? q : null;
      } else if (!go(f, f.to[0], f.to[1], 1.7, dt)) f.to = null;
      if (f.mt <= 0) (f.heard = null), roam(f, L);
    } else if (f.m === "walk") {
      if (hyp(f.to[0] - x, f.to[1] - z) < 0.5 || !go(f, f.to[0], f.to[1], E.walk, dt)) mode(f, "pause", U(...E.pause));
    } else if (f.mt <= 0) roam(f, L);
    walkFx(f, x, z, "plasma", f.m === "rush" ? 0.5 : 0.26);
    // Αγγίζει μόνο όποιον κινείται. Δίπλα σε ακίνητο περνά ξυστά, χωρίς να τον καταλάβει.
    const still = LVL.noise < E.still;
    if (r < 1.15 && still && r > 0.05) {
      const nx = X(f) + ((x - px) / r) * dt * 2.2,
        nz = Z(f) + ((z - pz) / r) * dt * 2.2;
      if (LVL.walk(nx, nz, 0.3)) put(f, nx, nz);
    } else if (r < 1.05 && jy < 1 && !f.cool && !still && !F.deaf(px, pz) && !POW.safe(f.g)) {
      hitBy(f, GROW.ease() < 1 ? 0.22 : E.hit); // κάτω από το Level 5 αντέχει τέσσερα χτυπήματα
      f.cool = E.cool + (GROW.ease() < 1 ? 2 : 0); // όσο είναι κάτω από το Level 5 έχει λίγο περισσότερο χρόνο να ξεφύγει
      const q = spot(L, 5);
      f.to = q || L[0];
      mode(f, "walk");
    }
    if (r < 9) F.mood = f.m === "rush" || f.m === "alert" ? "chase" : F.mood === "chase" ? "chase" : "near";
  };
  const ICE = {
    P: {
      hall: [[0, 8], [12.5, 7.5], [12, 13.5], [6.5, 13.8], [1, 16], [6, 20.5]],
      gal: [[0, 4.6], [12.6, 4.6], [12.6, 1.4], [0, 1.2], [6, 2]],
      valve: [[-14.4, -3.8], [-4, -4], [-4, 4.4], [-14.4, 4.4], [-9, 0.6]],
      pump: [[15.6, 6], [22.6, 8], [26, 6], [16, 12.6], [22, 13]],
      turb: [[-6.4, -10.4], [18, -10.5], [18, -20.4], [-6.4, -20.4], [12, -15], [6, -11]],
      ctrl: [[15.4, -4], [21, -2], [26.6, -1], [16, 2.6]],
    },
    init(i) {
      LVL.foes.forEach((f) => ((f.m = null), hide(f)));
      ICE.dr = 0.6;
      ICE.near = S.answer.from;
      dim(inRoom("gallery", "pump", "valve"), 0.38, 0.01); // ο σταθμός μισοφωτισμένος από την αρχή
      dim(inRoom("control", "turbine", "lift"), 0.4, 0.01);
      if (i > 3) dim(inRoom("icehall", "tunnel"), 0.12, 0.01);
      if (i > 6) dim(inRoom("valve"), 0.1, 0.01);
      const O = { answer: 1, cageout: 1, opened: 2, shadow: 2, wakes: 3, dark: 4, clang: 5, valve: 6, valve2: 6, valve3: 6, keydark: 7, blast: 99, fuse1: 9, shock: 9, dim: 9 };
      for (const k in O) if (i >= O[k] && !(k === "opened" && i === 2)) done.add(k);
      const at = [[["hall"], null, null], [["gal"], null, ["valve"]], [["gal"], ["turb"], ["valve"]]][i < 4 ? 0 : i < 7 ? 1 : 2];
      if (i > 3) at.forEach((q, k) => q && ICE.place(LVL.foes[k], ICE.P[q[0]]));
    },
    // στο σημείο της περιπολίας που είναι πιο μακριά από τον παίκτη
    place(f, L) {
      const q = L.slice().sort((a, b) => hyp(b[0] - px, b[1] - pz) - hyp(a[0] - px, a[1] - pz))[0];
      put(f, q[0], q[1]);
      f.m = null;
      f.cool = 2;
      f.g.visible = true;
    },
    // Σταγόνες στη σπηλιά. Όποιος τρέχει τις κάνει να σταματήσουν, και μετά κάτι σέρνεται: κάθε φορά λίγο πιο κοντά.
    answer(dt) {
      const A = S.answer;
      ICE.hot = LVL.noise > d.mechanic.hear * 0.55 ? (ICE.hot || 0) + dt : 0;
      ICE.quiet = Math.max(0, (ICE.quiet || 0) - dt);
      if (ICE.hot > A.need && !ICE.quiet && F.t > 1.5) {
        ICE.quiet = A.quiet + A.cool;
        ICE.hot = 0;
        ICE.near = Math.max(A.min, ICE.near - A.step);
        const a = U(-0.9, 0.9),
          r = ICE.near;
        after(A.quiet, () => {
          const w = Math.atan2(4 - px, 12 - pz) + a; // από τα βάθη της σπηλιάς
          play("scrape", 1, px + Math.sin(w) * r, pz + Math.cos(w) * r, true);
          if (!done.has("answer")) once("answer");
          else F.log.push([+F.t.toFixed(2), "scrape"]);
        });
      }
      if (ICE.quiet > 0) return;
      if ((ICE.dr -= dt) <= 0) (ICE.dr = U(...S.drip)), play("drip", 0.35, px + U(-6, 6), pz + U(-6, 6));
    },
    // ο δυνατός θόρυβος ρίχνει σταλακτίτες: πρώτα τρίζει και σκονίζει, μετά πέφτει
    icicle(dt) {
      const q = S.icefall;
      ICE.ic = Math.max(0, (ICE.ic || 0) - dt);
      if (ICE.sp) {
        const s = ICE.sp;
        s.t += dt;
        if (s.t > q.warn) {
          s.m.position.y = Math.max(0, 3.2 - (s.t - q.warn) ** 2 * 26);
          if (!s.hit && s.m.position.y < 1.6) {
            s.hit = true;
            play("ring", 0.7, s.x, s.z);
            if (hyp(px - s.x, pz - s.z) < q.r) hurt = Math.min(1, hurt + POW.hp(q.hit));
          }
          if (s.t > q.warn + 3) (s.m.visible = false), (ICE.sp = null);
        }
        return;
      }
      if (ICE.ic || LVL.noise < d.mechanic.hear * 0.9 || !inR("icehall")) return;
      const a = camYaw + U(-0.25, 0.25),
        r = U(...q.ahead),
        x = px + Math.sin(a) * r,
        z = pz + Math.cos(a) * r;
      if (!LVL.walk(x, z, 0.5)) return;
      ICE.ic = q.cool;
      if (!ICE.spike) {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 6).rotateX(Math.PI).translate(0, 0.75, 0), KIT.mats().ice));
        ICE.spike = mount(g);
      }
      ICE.sp = { m: ICE.spike, x, z, t: 0 };
      ICE.spike.position.set(x, 3.2, z);
      ICE.spike.visible = true;
      play("crack", 0.8, x, z, true);
      dustAt(x, z);
    },
    // σκιά που περνά πάνω στον τοίχο της αίθουσας, μία φορά
    shade(dt) {
      if (ICE.sw == null) return;
      ICE.sw += dt;
      const k = ICE.sw / 2.6,
        m = ICE.wall;
      m.position.set(13.82, 1.7 + 0.18 * Math.sin(k * 16), 15.6 - k * 8.4); // στον τοίχο απέναντι από την πόρτα που μπαίνει
      m.material.opacity = 0.92 * Math.sin(Math.PI * Math.min(1, k)) ** 0.5;
      if (k >= 1) (m.visible = false), (ICE.sw = null);
    },
    tick(dt, i, mv) {
      const [A, B, C] = LVL.foes,
        E = { cave: S.ear.rush.cave * GROW.ease(), pipes: S.ear.rush.pipes * GROW.ease(), station: S.ear.rush.station * GROW.ease() }, // στα χαμηλά επίπεδα τρέχουν όσο πιο αργά τρέχει κι αυτός
        P = ICE.P,
        parts = LVL.objs[i] ? LVL.objs[i].pts.filter((p) => p.got).length : 0;
      F.mood = "calm";
      if (i < 4) ICE.answer(dt);
      if (i < 10) ICE.icicle(dt);
      ICE.shade(dt);
      // 1. με την αξίνα: η λάμπα της στοάς σβήνει μπροστά του. Από την άλλη μεριά του πάγου κάτι ξύνει
      if (i === 1 && tI > 0.8 && once("cageout")) {
        dim(inRoom("tunnel"), 0.15, 1.8);
        after(1.4, () => play("scrape", 1, 0.5, 15, true));
        after(3.1, () => play("plasma", 1, 1, 15, true));
      }
      // 2. ο πάγος ανοίγει: μια σκιά διασχίζει τον τοίχο, κι ύστερα τίποτα
      if (i === 2 && inR("icehall") && once("shadow")) {
        if (!ICE.wall) {
          const c = document.createElement("canvas");
          c.width = 256;
          c.height = 128;
          const g = c.getContext("2d");
          g.fillStyle = "#000";
          if (g.filter !== undefined) g.filter = "blur(5px)";
          // σώμα στα τέσσερα: ράχη, κεφάλι χαμηλά, αγκώνες ψηλά
          g.beginPath();
          g.ellipse(128, 62, 52, 17, 0.12, 0, 6.3);
          g.ellipse(188, 78, 17, 14, 0, 0, 6.3);
          g.fill();
          g.lineWidth = 10;
          g.strokeStyle = "#000";
          [[150, 62, 158, 28, 176, 122], [138, 62, 122, 30, 132, 122], [92, 60, 66, 34, 62, 122], [82, 60, 48, 48, 34, 122]].forEach((q) => (g.beginPath(), g.moveTo(q[0], q[1]), g.lineTo(q[2], q[3]), g.lineTo(q[4], q[5]), g.stroke()));
          ICE.wall = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
          ICE.wall.rotation.y = -Math.PI / 2; // το κεφάλι δείχνει εκεί που πάει
          ICE.wall.scale.x = -1;
          mount(ICE.wall);
        }
        ICE.wall.visible = true;
        ICE.sw = 0;
        after(0.3, () => play("plasma", 0.9, 13, 15, true));
      }
      // 3. κάθε κρύσταλλος κουδουνίζει. Στον δεύτερο έρχεται να δει
      if (i === 2 && parts > (ICE.pc || 0)) {
        ICE.pc = parts;
        play("ring", 0.8, px, pz);
        if (parts === 1) after(1.5, () => play("cry", 0.6, 6, 3, true)), F.log.push([+F.t.toFixed(2), "ring"]);
        if (parts === 2 && once("wakes")) put(A, px < 8 && pz < 14 ? 12.8 : 6, px < 8 && pz < 14 ? 10 : 6.8), (A.cool = 0), bait(A, px, pz);
      }
      if ((i === 2 || i === 3) && done.has("wakes")) {
        if (!A.g.visible && !A.m) put(A, 12.5, 7.5);
        listen(A, E.cave, P.hall, dt);
      }
      // 4. με τον χάρτη: το φως της αίθουσας πεθαίνει
      if (i === 4) {
        if (tI > 0.4 && once("dark")) dim(inRoom("icehall"), 0.12, 2.4), play("scrape", 0.9, 6, 7, true), (C.cool = 0), ICE.place(C, P.valve);
        listen(A, E.cave, A.back ? P.gal : P.hall, dt);
        // 5. το κλειδί των σωλήνων: ακούγεται ως τη στοά
      }
      if (i === 5) {
        if (once("clang")) play("clang", 1, px, pz), ICE.placeDoor(A), (A.stop = 0), after(0.5, () => bait(A, 23, 8)), GUIDE.say && GUIDE.say("hush");
        if (parts > (ICE.vc || 0)) (ICE.vc = parts), once(["valve", "valve2"][parts - 1], () => ICE.valve([A, C]));
      }
      if (i === 6) once("valve3", () => ICE.valve([A, C])); // με την τρίτη ο στόχος αλλάζει στο ίδιο καρέ
      if (i === 5 || i === 6) listen(A, E.pipes, P.gal, dt), listen(C, E.pipes, P.valve, dt);
      // 6. το κλειδί του ελέγχου: σκοτάδι στο βανοστάσιο. Σύντομος δρόμος από τη στοά όπου περιφέρεται, ή γύρω από το αντλιοστάσιο
      if (i === 7) {
        if (once("keydark")) dim(inRoom("valve"), 0.1, 1.8), play("cry", 0.7, 6, 2, true), play("scrape", 0.8, -13, 3, true), ICE.place(A, P.gal);
        listen(A, E.pipes, P.gal, dt);
        listen(C, E.pipes, P.valve, dt);
      }
      // 7. ο διακόπτης: ο σταθμός ανασαίνει. Όσο φυσά ατμό, τρέχεις· όταν σωπάσει, ακίνητος ή σκυφτός
      if (i === 8 || i === 9) {
        if (once("blast")) (ICE.bl = 0), ICE.place(B, P.turb), (B.cool = 3);
        ICE.blast(dt);
        if (i === 8 && parts > (ICE.fc || 0)) {
          ICE.fc = parts;
          if (parts === 1 && once("fuse1")) play("clang", 0.8, px, pz), bait(B, px, pz);
          if (parts === 2 && !done.has("shock")) (ICE.lunge = 1), shock(B, S.shock.dist, S.shock.hold), dim((q) => q.r === (LVL.here || {}).id, 0.15, 0.4);
        }
        if (i === 9) once("dim"); // από εδώ, στη σιωπή ο σταθμός σκοτεινιάζει περισσότερο
        listen(A, E.station, P.gal, dt);
        if (!sh) listen(B, E.station, P.turb, dt);
        listen(C, E.station, P.valve, dt);
      }
      if (i >= 10) ICE.run(dt, A, B, C);
    },
    placeDoor(f) {
      // μπαίνει από την πόρτα της αίθουσας πάγου, αρκετά μακριά για να προλάβει ο παίκτης να πάει στον ατμό
      put(f, 11.6, 9.6);
      f.m = null;
      f.cool = 0;
      f.g.visible = true;
    },
    // Η βάνα που γύρισε βγάζει ατμό: για λίγο δεν ακούγεται τίποτα εκεί μέσα, αλλά το πιο κοντινό έρχεται να δει.
    valve(L) {
      ICE.cloud(px, pz);
      const f = L.sort((a, b) => hyp(X(a) - px, Z(a) - pz) - hyp(X(b) - px, Z(b) - pz))[0];
      f.stop = S.valve.stop;
      bait(f, px, pz);
    },
    cloud(x, z) {
      if (!ICE.cl) ICE.cl = { m: KIT.steam(grp, x, z, S.valve.r, 3, 0xaebac8), t: 0 };
      ICE.cl.x = x;
      ICE.cl.z = z;
      ICE.cl.t = S.valve.time;
      ICE.cl.m.position.set(x, 0, z);
      ICE.cl.m.visible = true;
      ICE.cl.m.updateMatrixWorld(true);
      play("hiss", 0.8, x, z);
    },
    blast(dt) {
      const q = S.blast,
        T = q.on + q.off;
      ICE.bl = (ICE.bl + dt) % T;
      const on = ICE.bl < q.on,
        soon = ICE.bl > q.on - q.soon && on;
      if (on !== ICE.bon) {
        ICE.bon = on;
        if (on) play("hiss", 1, px + Math.sin(camYaw) * 3, pz + Math.cos(camYaw) * 3), ICE.puff();
        // και με εικόνα: οι λάμπες δυναμώνουν όσο φυσά και χαμηλώνουν στη σιωπή
        lamps.filter(inRoom("turbine", "control", "gallery", "pump")).forEach((l) => ((l.to = on ? 0.8 : done.has("dim") ? 0.1 : 0.2), (l.v = 1.4)));
      }
      ICE.deaf = on && !soon ? 1 : on ? 0.5 : 0;
      if (ICE.pf) KIT.steamTick(ICE.pf, F.t, on ? 0.34 : Math.max(0, 0.34 - (ICE.bl - q.on) * 0.4), 0.9);
      if (ICE.pf && !on && ICE.bl > q.on + 1) ICE.pf.visible = false;
    },
    // ο ατμός βγαίνει κάπου μπροστά του, για να φαίνεται πότε φυσά
    puff() {
      const a = camYaw + U(-0.5, 0.5);
      for (const r of [5, 4, 3]) {
        const x = px + Math.sin(a) * r,
          z = pz + Math.cos(a) * r;
        if (!room(x, z)) continue;
        if (!ICE.pf) ICE.pf = KIT.steam(grp, x, z, 1.5, 3.2, 0xc4ced8);
        ICE.pf.position.set(x, 0, z);
        ICE.pf.visible = true;
        ICE.pf.updateMatrixWorld(true);
        return;
      }
    },
    // Ο σταθμός ξυπνά, και μαζί του όλα. Βγαίνουν από τον ανελκυστήρα· η έξοδος είναι από εκεί που μπήκε ο παίκτης.
    // Δύο δρόμοι από τη στοά: ίσια στην αίθουσα πάγου, ή γύρω από έλεγχο και αντλιοστάσιο. Ο πάγος πέφτει πίσω του και κόβει
    // όσα τον κυνηγούν. Στην αίθουσα όλα σωπαίνουν: ένα κοιμάται ακόμη εκεί. Στη στοά ξυπνά, και μένει το τελευταίο τρέξιμο.
    run(dt, A, B, C) {
      const R = S.run,
        east = px > -2;
      if (!run) {
        run = { t: 0, ph: 0 };
        F.gap = 99;
        flow(PF, px, pz);
        LVL.foes.forEach((f) => ((f.rest = f.cool = 0), (f.m = null)));
        const start = hyp(px - 3, pz + 12) < 5 || inR("turbine");
        put(C, ...R.sleeper);
        once("run");
        ICE.deaf = 0;
        if (ICE.pf) ICE.pf.visible = false;
        dim(() => true, 0.2, 1.5);
        dim(inRoom("lift"), 1, 1);
        if (start) put(B, ...R.from), put(A, R.from[0] + 2.4, R.from[1]);
        else {
          run.t = R.lead - 1.4;
          behind(B, [3, -12], 13);
          put(A, X(B), Z(B));
          if (!east) (run.ph = 2), hide(A), hide(B), done.add("icefall"), done.add("hush"), behind(C, [0, 15], 8);
        }
        // η πόρτα προς τον έλεγχο γκρεμίζεται: κανένα δεν βγαίνει μπροστά στον παίκτη, έρχονται όλα από πίσω
        if (east) fall({ kind: "rock", R: { x0: 16.9, x1: 19.1, z0: -8.9, z1: -7.1 }, warn: 0.2 });
        play("cry", 1, X(B), Z(B), true);
        after(0.7, () => play("cry", 0.8, 25, -13, true));
        GUIDE.say && GUIDE.say("run");
      }
      run.t += dt;
      const lead = R.lead + R.easier * Math.min(2, F.fails);
      F.mood = run.ph === 1 ? "off" : "chase";
      C.g.visible = true;
      if (run.ph < 2) {
        A.g.visible = B.g.visible = true;
        if (run.t > lead) {
          once("chase");
          // στη σιωπή τον έχουν χάσει: έρχονται αργά, εκτός αν τον ακούσουν
          const v = run.ph && LVL.noise < 3.5 ? R.lost : 0,
            T = v ? Object.assign({}, R, { fast: v, speed: v, slow: v }) : R;
          pursue(B, T, dt, "plasma");
          if (run.t > lead + 0.7) pursue(A, Object.assign({}, T, { speed: T.speed - 0.2 }), dt, "plasma");
        } else face(B, dt);
        // πήρε τον μακρύ δρόμο: το ίσιο πέρασμα κλείνει, ώστε να μη βγουν μπροστά του
        if (!run.ph && inR("control") && once("detour")) fall({ kind: "ice", R: { x0: 4.9, z0: 5.4, x1: 7.1, z1: 6.6 }, warn: 0.2 });
        // μέσα στην αίθουσα πάγου: η πόρτα πίσω του κλείνει από πάγο
        if (inR("icehall") && !run.ph) {
          const w = px < 10 && pz < 10 ? [4.9, 5.4, 7.1, 6.6] : [13.4, 8.9, 14.6, 11.1];
          if (w[0] < 10 ? pz > 7.2 : px < 12.9) {
            run.ph = 1;
            F.hush = true;
            fall({ kind: "ice", R: { x0: w[0], z0: w[1], x1: w[2], z1: w[3] }, warn: 0.05 });
            once("icefall");
            GUIDE.say && GUIDE.say("hush");
          }
        }
      }
      if (run.ph === 1) {
        // το κοιμισμένο ακούει όπως πάντα· αν ξυπνήσει, τρέχει
        if (tH(dt) > 0.6 && !run.woke && loud(X(C), Z(C)) >= hyp(px - X(C), pz - Z(C))) (run.woke = true), (run.wk = R.wake), play("cry", 1, X(C), Z(C), true), once("woke");
        if (px < R.crossed) {
          run.ph = 2;
          F.hush = false;
          hide(A);
          hide(B);
          if (!run.woke) (run.woke = true), (run.wk = R.wake), play("crack", 1, px, pz), play("cry", 1, X(C), Z(C), true);
          once("last");
          if (S.rocks) rocks(0);
        }
      }
      if (run.woke) {
        if ((run.wk -= dt) <= 0) pursue(C, Object.assign({}, R, { speed: R.last, far: 4.5, fast: 5.1 }), dt, "plasma");
        else face(C, dt);
      } else if (run.ph === 2) pursue(C, Object.assign({}, R, { speed: R.last, far: 4.5, fast: 5.1 }), dt, "plasma");
      if (run.ph === 2 && inR("mouth") && once("rock2")) rocks(1);
      apart();
    },
  };
  let hT = 0;
  const tH = (dt) => (hT += dt); // πόση ώρα κρατά η σιωπή
  // βράχος που κλείνει το μισό πέρασμα, πότε από τη μία μεριά και πότε από την άλλη
  const rocks = (k) => {
    const q = S.rocks[k],
      z = Math.random() < 0.5 ? [q.z0, q.z1] : q.alt;
    fall({ kind: "rock", R: { x0: q.x0, x1: q.x1, z0: z[0], z1: z[1] }, warn: q.warn });
  };
  const LEVEL = { lapland: LAP, iceland: ICE };

  // Στην Ισλανδία το πρόσωπό του ορμά στο γυαλί, όπως στο js/08d-shock.js: ανάμεσα στην κάμερα και στον παίκτη, εκεί όπου
  // δεν υπάρχει ποτέ τοίχος. Τρέχει αφού μπει η κάμερα στη θέση της.
  const D3 = new THREE.Vector3(),
    H3 = new THREE.Vector3(),
    tick0 = SHOCK.tick;
  SHOCK.tick = (dt) => {
    tick0(dt);
    if (!sh || !ICE.lunge || !F.on) return;
    const f = sh.f,
      k = clamp(sh.t / 0.2, 0, 1),
      q = 2.2 - (2.2 - S.shock.dist) * (1 - Math.pow(1 - k, 3)),
      n = NPC.list.find((n) => n.g === f.g) || (F.actor && F.actor(f.g)), // σώμα που δεν το κινεί το js/02c-npc.js
      b = n && n.bones && n.bones.Head;
    cam.getWorldDirection(D3);
    f.g.rotation.y = Math.atan2(-D3.x, -D3.z);
    if (n && n.at) n.to.set(0, 0, 0), n.at.set(0, 0, 0), (n.tw = n.ct + 1);
    f.g.position.set(cam.position.x, 0, cam.position.z);
    f.g.updateMatrixWorld(true);
    if (F.actor) F.actor(f.g); // το ξεχωριστό σώμα ακολουθεί πρώτα, για να μετρηθεί σωστά το κεφάλι
    if (b) b.getWorldPosition(H3);
    else H3.set(cam.position.x, 1.5, cam.position.z);
    // το κεφάλι, όχι τα πόδια, πάει στη μέση της εικόνας
    f.g.position.set(2 * cam.position.x + D3.x * q - H3.x, cam.position.y + D3.y * q - H3.y - 0.06, 2 * cam.position.z + D3.z * q - H3.z);
    f.g.updateMatrixWorld(true);
    SHOCK.light.value = 1;
  };

  // ---- Πίστα σε δικό της αρχείο ----
  // make(A) παίρνει ό,τι έχει εδώ ο σκηνοθέτης και επιστρέφει { init, tick, stop, night, outro, ride, climb, arrive }.
  const API = {
    F, play, after, once, dim, inRoom, hide, put, X, Z, go, face, seen, room, inR, pursue, behind, fall, mount, hitBy, shock, side, dustAt, U, of, hyp, clear,
    mark: (k) => F.log.push([+F.t.toFixed(2), k]),
    fast: (k) => ((ICE.lunge = k ? 1 : 0), k), // το ξάφνιασμα ορμά στην κάμερα (SHOCK.tick)
    get px() { return px; }, get pz() { return pz; }, get tI() { return tI; }, get S() { return S; }, get d() { return d; }, get grp() { return grp; }, get done() { return done; },
    get run() { return run; }, set run(v) { run = v; }, get sh() { return sh; }, flow: () => flow(PF, px, pz), lamps: () => lamps,
  };
  F.add = (id, set, lv) => {
    SET[id] = set;
    LEVEL[id] = lv(API);
  };

  // ---- Σύνδεση με τη μηχανή ----
  F.has = (id) => !!LEVEL[id] && !SET[id].off;
  F.start = (id) => {
    F.stop();
    S = SET[id];
    d = LVL.d;
    F.t = tI = 0;
    F.log = [];
    F.heard = 0;
    F.on = F.has(id);
    F.drain = 1;
    F.gap = 99;
    F.cue = 0;
    F.fails = 0;
    wasI = -1;
    NAV.key = "";
    LVL.block.length = 0;
    if (!F.on) return;
    sky0 = [moon.intensity, rend.toneMappingExposure];
    make(MK);
    if (LEVEL[id].sounds) make(LEVEL[id].sounds);
    ["outro", "ride", "climb", "arrive", "extra", "cam"].forEach((k) => (F[k] = LEVEL[id][k] || null));
    grp = new THREE.Group();
    grp.position.z = OZ;
    grp.userData.dyn = true;
    scene.add(grp);
    lamps = lampList();
    lamps.forEach((q) => ((q.k = q.to = 1), paintLamp(q)));
  };
  // Καλείται μετά το φόρτωμα της αποθηκευμένης στιγμής (ή αμέσως, αν αρχίζει από την αρχή).
  F.ready = (s) => {
    if (!F.on) return;
    px = PL.x;
    pz = PL.z - OZ;
    F.fails = (s && s.fl) || 0;
    F.from = s || null;
    LVL.warm.forEach((w) => ((w.on = lit(w.w, LVL.i)), (w.k = w.on ? 1 : 0), (w.was = w.on), (w.dead = false), (w.dying = 0)));
    LVL.foes.forEach((f) => ((f.st = f.rest = f.gaze = f.un = f.wait = f.hold = 0), (f.nav = null)));
    const o = LVL.sled,
      q = (d.solids || []).find((q) => q.kind === "sled");
    if (o) o.position.set(20, 0, -15.5), (o.rotation.y = 0), (q.off = false);
    wasI = LVL.i;
    nk = 0;
    night(99);
    LEVEL[LVL.id].init(LVL.i);
    lamps.forEach((q) => ((q.k = q.to), paintLamp(q)));
  };
  F.stop = () => {
    if (grp) {
      scene.remove(grp);
      const mats = new Set(Object.values(KIT.mats()));
      grp.traverse((o) => {
        if (o.geometry && !o.isSprite) o.geometry.dispose();
        if (o.isInstancedMesh && o.dispose) o.dispose();
        if (!o.material || mats.has(o.material) || o.material === RM || o.material.userData.keep) return; // κοινά υλικά της πίστας
        if (o.material.map && o.material.map !== GLOW) o.material.map.dispose();
        o.material.dispose();
      });
    }
    if (F.on && LEVEL[LVL.id] && LEVEL[LVL.id].stop) LEVEL[LVL.id].stop();
    F.outro = F.ride = F.climb = F.arrive = F.extra = F.cam = null;
    if (F.on && lamps.length) lamps.forEach((q) => ((q.k = q.to = 1), paintLamp(q)));
    grp = dust = run = sh = PR.m = null;
    done = new Set();
    jobs = [];
    lamps = [];
    drops = [];
    clouds = [];
    if (typeof LVL !== "undefined" && LVL.block) LVL.block.length = 0;
    ["st", "seen", "pass", "b"].forEach((k) => (LAP[k] = null));
    ["hot", "quiet", "ic", "sp", "spike", "sw", "wall", "pc", "vc", "fc", "cl", "pf", "bl", "bon", "deaf", "lunge"].forEach((k) => (ICE[k] = null));
    F.hush = false;
    hT = 0;
    side.forEach((q) => ((q.k = q.to = q.op = 0), (q.e.style.opacity = 0)));
    if (F.on) SHOCK.light.value = 0;
    if (F.on && sky0) [moon.intensity, rend.toneMappingExposure] = sky0;
    F.on = false;
    F.mood = "off";
    F.drain = 1;
  };
  F.step = (dt, x, z, mv) => {
    if (!F.on) return;
    if (LVL.late) LVL.late.visible = !LVL.objs[LVL.i];
    px = x;
    pz = z;
    if (POW.stop) return; // ο Priest σταμάτησε τον χρόνο: ούτε εχθροί, ούτε πάγος, ούτε σκηνές
    F.t += dt;
    if (LVL.i !== wasI) (wasI = LVL.i), (tI = 0), F.log.push([+F.t.toFixed(2), "obj" + wasI]);
    tI += dt;
    for (let i = jobs.length - 1; i >= 0; i--) if ((jobs[i].t -= dt) <= 0) jobs.splice(i, 1)[0].f();
    LVL.foes.forEach((f) => f.cool > 0 && !run && (f.cool = Math.max(0, f.cool - dt)));
    if (((pfT -= dt) <= 0 && !d.nav) || run) {
      if (pfT <= 0) pfT = 0.2;
      flow(PF, px, pz);
    }
    if (d.mechanic.type === "cold") fuel(dt);
    LEVEL[LVL.id].tick(dt, LVL.i, mv);
    shockTick(dt);
    dropTick(dt);
    if (ICE.cl && ICE.cl.t > 0) {
      ICE.cl.t -= dt;
      KIT.steamTick(ICE.cl.m, F.t, Math.min(1, ICE.cl.t) * 0.5);
      if (ICE.cl.t <= 0) ICE.cl.m.visible = false;
    }
    night(dt);
    lampTick(dt);
    cues(dt);
  };
  F.quiet = () => side.forEach((q) => ((q.k = q.to = q.op = 0), (q.e.style.opacity = 0)));
  // στο τελικό κυνηγητό το βέλος δείχνει την επόμενη πόρτα, όχι ίσια την έξοδο μέσα από τοίχους
  F.goal = () => {
    const w = F.on && run && LVL.here && S.run.way && S.run.way[LVL.here.id];
    return w ? w.map((q) => ({ x: q[0], z: q[1] })) : [d.exit];
  };
  // θόρυβος που σκεπάζει τα βήματα: η βάνα που φυσά, ή όλος ο σταθμός
  F.deaf = (x, z) => F.on && LVL.id === "iceland" && !run && (!!ICE.deaf || (!!ICE.cl && ICE.cl.t > 0 && hyp(x - ICE.cl.x, z - ICE.cl.z) < S.valve.r));
  F.info = () => ({ run, sh, drops, lamps, side, grp, done, PF });
  return F;
})();
