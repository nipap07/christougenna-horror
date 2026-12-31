// Η μουσική. Δεν είναι κομμάτι που γυρίζει γύρω γύρω: είναι σκηνές με απόλυτη σιωπή ανάμεσα.
//   Ησυχία: 14 έως 34 δευτερόλεπτα τίποτα, μετά μία σκηνή, και πάλι τίποτα. Κάθε φορά άλλη και σε άλλη στιγμή.
//   Κάθε σκηνή βγαίνει σιγά από τη σιωπή. Απότομο είναι μόνο το μεγάλο χτύπημα, το πολύ μία φορά κάθε τεσσεράμισι λεπτά.
//   Κάποιος κοντά: καρδιά και χαμηλά έγχορδα, με μικρότερες παύσεις.
//   Κυνηγητό: ξερός, γρήγορος παλμός που κάθε τέσσερα μέτρα κόβεται τελείως. Χωρίς βαριά «μπουμ» και χωρίς στριγκλιές.
//   Μόλις γλιτώσεις, κόβεται απότομα.
// Τα όργανα γράφονται εδώ με μαθηματικά, μία φορά, πίσω από την οθόνη φόρτωσης, μαζί με την αντήχησή τους: όταν παίζει
// η μουσική, το κινητό παίζει έτοιμους ήχους και δεν υπολογίζει τίποτα.
// Δεν χρησιμοποιεί μουσικό κουτί: αυτός ο ήχος σημαίνει κάτι στο παιχνίδι.
const SCORE = { SR: 22050, I: {}, mode: "off", next: 0, log: null, force: false };
SCORE.NAMES = ["hit", "rev", "strings", "bow", "under", "piano", "heart", "pulse", "stab", "shock"];
(function () {
  const SR = SCORE.SR,
    TAU = Math.PI * 2,
    R = () => Math.random() * 2 - 1,
    U = (a, b) => a + Math.random() * (b - a),
    hump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
  const low = () => {
      let a = 0,
        b = 0;
      return (x, f) => {
        const k = 1 - Math.exp((-TAU * f) / SR);
        a += k * (x - a);
        return (b += k * (a - b));
      };
    },
    band = () => {
      let a = 0,
        b = 0;
      return (x, f, q) => {
        const g = 2 * Math.sin((Math.PI * Math.min(f, SR / 7)) / SR);
        a += g * b;
        return (b += g * (x - a - b / q));
      };
    };
  // άθροισμα αρμονικών που σβήνουν, η καθεμιά με τον δικό της χρόνο: χορδές πιάνου
  const strings = (notes, n, bright, len) => {
    const P = [];
    notes.forEach((f) => {
      for (let k = 1; k <= n; k++) {
        const w = (TAU * f * k * Math.sqrt(1 + 0.0005 * k * k)) / SR;
        if (w > 2.2) break;
        P.push([0, 1 / Math.pow(k, bright), Math.cos(w), Math.sin(w), Math.exp((-1 - 0.28 * k) / (len * SR))]);
      }
    });
    return () => {
      let s = 0;
      for (const p of P) {
        const a = (p[0] * p[2] + p[1] * p[3]) * p[4];
        p[1] = (p[1] * p[2] - p[0] * p[3]) * p[4];
        s += p[0] = a;
      }
      return s;
    };
  };
  // ομάδα εγχόρδων: κάθε νότα τρεις παίκτες, λίγο φάλτσοι μεταξύ τους, με νευρικό δοξάρι
  const section = (notes, slide) => {
    const V = [];
    notes.forEach((f, i) => {
      for (let k = 0; k < 3; k++) V.push({ f: f * (1 + R() * 0.006), p: Math.random(), a: 1, w: U(6, 10), h: Math.random() * 6, d: (i % 2 ? 1 : -1) * slide });
    });
    return (t, T) => {
      let s = 0;
      for (const v of V) {
        v.p = (v.p + (v.f * Math.pow(2, (v.d * t) / T / 12)) / SR) % 1;
        s += (v.p * 2 - 1) * (0.72 + 0.28 * Math.sin(TAU * v.w * t + v.h));
      }
      return s / V.length;
    };
  };
  // όργανο: [διάρκεια, αντήχηση (0–1), χρόνος αντήχησης, ένταση, κόβεται στο τέλος;, κατασκευή]
  const MAKE = {
    // χαμηλό πιάνο με όλη την παλάμη
    hit: [6.5, 0.5, 4.5, 0.2, false, () => {
      const s = strings([41.2, 43.65, 61.7, 65.4, 87.3], 16, 0.75, 1.5), f = low(), g = band();
      return (t) => s() * 0.32 * Math.min(1, t / 0.003) + f(R(), 240) * Math.exp(-t / 0.05) * 5 + g(R(), 780, 4) * Math.exp(-t / 0.16) * 0.5;
    }],
    // έγχορδα που ανοίγουν από το τίποτα, η μία μισή ομάδα ανεβαίνει και η άλλη κατεβαίνει· σταματούν με το μαχαίρι
    strings: [9, 0.35, 3, 0.17, true, () => {
      const s = section([146.8, 155.6, 220, 233.1, 311.1], 1.6), f = low(), g = low();
      return (t) => {
        const k = t / 9, x = s(t, 9);
        return (f(x, 260 + 1500 * k * k) + g(R(), 700) * 0.05) * (0.015 + Math.pow(k, 2.7));
      };
    }],
    // δοξάρι πάνω σε μέταλλο, σαν πόρτα που τραγουδά μακριά
    bow: [7, 0.75, 5, 0.1, false, () => {
      const P = [[173, 1], [254, 0.7], [391, 0.8], [548, 0.45], [787, 0.3], [1046, 0.14]].map(([f, a], i) => ({ f, a, p: 0, t0: i * 0.35, w: U(0.25, 0.7), n: 0 }));
      return (t) => {
        let s = 0;
        for (const q of P) {
          q.n += (R() - q.n) * 0.002;
          q.p += (q.f * (1 + 0.012 * Math.sin(TAU * q.w * t) - 0.012 * t) * (1 + q.n * 0.12)) / SR;
          s += Math.sin(TAU * q.p) * q.a * hump(t, q.t0, 5.6 + q.t0 * 0.5) * (0.6 + 12 * Math.abs(q.n));
        }
        return s;
      };
    }],
    // χαμηλό στρώμα που μόλις ακούγεται
    under: [13, 0.4, 3, 0.1, false, () => {
      const s = section([55, 58.27, 82.4, 110, 116.5], 0.5), f = low();
      return (t) => f(s(t, 13), 330 + 190 * Math.sin(t * 0.9)) * Math.pow(hump(t, 0, 12.4), 1.5);
    }],
    // μία νότα σε παλιό, ξεκούρδιστο πιάνο, σε άλλο δωμάτιο (Λα 220)
    piano: [3.6, 0.85, 3.2, 0.1, false, () => {
      const s = strings([220, 221.7], 7, 1.5, 0.9), f = low(), h = low();
      return (t) => f(s(), 900) * Math.min(1, t / 0.006) + h(R(), 300) * Math.exp(-t / 0.02) * 0.8;
    }],
    heart: [1.1, 0.08, 0.8, 0.13, false, () => {
      const f = low();
      const b = (u, a) => (u < 0 ? 0 : (Math.sin(TAU * (58 * u + 1.3 * (1 - Math.exp(-u * 30)))) + 0.45 * Math.sin(TAU * 118 * u)) * Math.min(1, u / 0.004) * Math.exp(-u / 0.075) * a);
      return (t) => b(t, 1) + b(t - 0.27, 0.7) + f(R(), 150) * (Math.exp(-t / 0.03) + (t > 0.27 ? Math.exp(-(t - 0.27) / 0.03) * 0.6 : 0)) * 0.8;
    }],
    // ξύλο του δοξαριού πάνω στη χορδή
    pulse: [0.42, 0.12, 0.7, 0.12, false, () => {
      const s = strings([110, 116.5], 8, 0.9, 0.12), g = band();
      return (t) => s() * 0.6 * Math.min(1, t / 0.002) + g(R(), 420, 3) * Math.exp(-t / 0.025) * 0.9;
    }],
    // το απότομο τρόμαγμα: έγχορδα, μέταλλο και θόρυβος μαζί, στις μεσαίες συχνότητες που βγάζει και το ηχείο του κινητού
    shock: [2.8, 0.28, 2.6, 0.36, false, () => {
      const s = section([415, 440, 622, 659, 932, 988, 1397], 0.7), m = strings([233, 311, 493], 9, 0.45, 0.4), f = low(), g = band(), h = band();
      return (t) => {
        const e = Math.min(1, t / 0.004);
        // το tanh το πυκνώνει: ακούγεται πολύ πιο δυνατό χωρίς ψηλότερες κορυφές
        return Math.tanh(2.6 * (f(s(t, 2.8), 900 + 5200 * Math.exp(-t * 2.2)) * 1.5 * Math.exp(-t / 0.55) + m() * 0.22 + g(R(), 1700, 1.2) * Math.exp(-t / 0.09) * 1.3 + h(R(), 520, 2) * Math.exp(-t / 0.3) * 0.7)) * e;
      };
    }],
    stab: [2.2, 0.4, 2, 0.17, false, () => {
      const s = section([146.8, 155.6, 207.7, 220, 233.1], 0.2), f = low();
      return (t) => f(s(t, 2.2), 1500 * Math.exp(-t * 1.6) + 260) * Math.min(1, t / 0.012) * Math.exp(-t / 0.42);
    }],
  };
  const ready = (k, l, r, rms, cut) => {
    const n = l.length;
    let s = 0,
      m = 0,
      top = 0;
    // η ένταση μετριέται στο πιο δυνατό μισό δευτερόλεπτο, όπως την ακούει το αυτί
    const W = Math.min(n, SR >> 1);
    for (let i = 0; i < n; i++) {
      s += l[i] * l[i] + r[i] * r[i] - (i >= W ? l[i - W] ** 2 + r[i - W] ** 2 : 0);
      if (i >= W - 1) m = Math.max(m, s);
      top = Math.max(top, Math.abs(l[i]), Math.abs(r[i]));
    }
    const g = Math.min(rms / Math.sqrt(m / 2 / W), 0.92 / top),
      out = cut ? SR * 0.012 : Math.min(n * 0.3, SR * 0.6);
    for (let i = 0; i < n; i++) {
      const e = g * Math.min(1, i / 30, (n - i) / out);
      l[i] *= e;
      r[i] *= e;
    }
    return (SCORE.I[k] = { l, r, buf: null, d: n / SR });
  };
  SCORE.make = (k) => {
    if (SCORE.I[k]) return SCORE.I[k];
    if (k === "rev") {
      // το χαμηλό πιάνο ανάποδα: ρουφά τον αέρα του δωματίου και κόβεται
      const h = SCORE.make("hit"),
        n = (3.4 * SR) | 0,
        f = (a) => Float32Array.from({ length: n }, (_, i) => a[n - 1 - i + 900] * Math.pow(i / n, 1.4));
      return ready(k, f(h.l), f(h.r), 0.17, true);
    }
    const [d, wet, rt, rms, cut, mk] = MAKE[k],
      n = (d * SR) | 0,
      l = new Float32Array(n),
      r = new Float32Array(n),
      gen = mk();
    // αντήχηση ενός μεγάλου πέτρινου χώρου: τέσσερις καθυστερήσεις που ανατροφοδοτούν η μία την άλλη
    const D = [1117, 1361, 1693, 1973].map((q) => ({ b: new Float32Array(q), i: 0, g: Math.pow(10, (-3 * q) / SR / rt), z: 0 })),
      pre = new Float32Array(480);
    for (let i = 0; i < n; i++) {
      const x = gen(i / SR),
        y = pre[i % 480];
      pre[i % 480] = x;
      const o = D.map((q) => (q.z += (q.b[q.i] - q.z) * 0.42)),
        h = (o[0] + o[1] + o[2] + o[3]) * 0.5;
      for (let j = 0; j < 4; j++) {
        const q = D[j];
        q.b[q.i] = y + (o[j] - h) * q.g;
        q.i = (q.i + 1) % q.b.length;
      }
      l[i] = x * (1 - wet) + (o[0] + o[2]) * wet * 0.8;
      r[i] = x * (1 - wet) + (o[1] + o[3]) * wet * 0.8;
    }
    return ready(k, l, r, rms, cut);
  };

  // ---- Ο μαέστρος ----
  let bus = null, // η σκηνή που παίζει τώρα: κόβεται ολόκληρη με μία κίνηση
    live = [],
    last = "",
    struck = -99,
    want = false,
    beat = 0;
  const now = () => AC.currentTime,
    // a: σε πόσα δευτερόλεπτα ανεβαίνει (0: αμέσως)
    note = (k, t, v, rate, a, how) => {
      const q = SCORE.make(k);
      // Αν ένας χρόνος δεν είναι αριθμός (παγωμένο ρολόι, SHOCK.go χωρίς απάντηση), το start() πετά σφάλμα και σταματά το καρέ.
      if (!Number.isFinite(t)) t = now() + 0.02;
      if (!Number.isFinite(v)) v = 0.5;
      if (!(rate > 0 && rate < 9)) rate = 1;
      if (!Number.isFinite(t)) return q.d;
      if (!q.buf) {
        q.buf = AC.createBuffer(2, q.l.length, SR);
        [q.l, q.r].forEach((a, c) => {
          const b = q.buf.getChannelData(c);
          b.set(a.length > b.length ? a.subarray(0, b.length) : a);
        });
      }
      if (!bus) (bus = AC.createGain()), (bus.gain.value = 1), bus.connect(mg);
      const s = AC.createBufferSource(),
        g = AC.createGain();
      s.buffer = q.buf;
      if (s.playbackRate) s.playbackRate.value = rate || 1;
      if (a > 0) SOFT.rise(g.gain, t, v, a);
      else g.gain.value = v;
      s.connect(g);
      g.connect(bus);
      s.sc = how || (SCORE.mode === "chase" ? "keep" : "soft");
      s.start(t);
      if (!/under|heart/.test(k)) SOFT.heard(t + q.d * 0.6);
      live.push(s);
      s.onended = () => (live = live.filter((o) => o !== s));
      if (SCORE.log) SCORE.log.push([+t.toFixed(2), k]);
      return q.d / (rate || 1);
    },
    cut = (t, d) => {
      if (!bus) return;
      const L = live;
      bus.gain.setValueAtTime(1, t);
      bus.gain.linearRampToValueAtTime(0, t + d);
      L.forEach((s) => {
        try {
          s.stop(t + d + 0.02);
        } catch (e) {}
      });
      bus = null;
      live = [];
      SOFT.end = Math.min(SOFT.end, t + d);
    };
  SCORE.note = note; // για τους ελέγχους (tools/sound)
  const bang = (t) => {
    if (typeof DREAD !== "undefined") DREAD.yield(); // η στιγμή είναι δική του (js/08e-dread.js)
    note("shock", t, 0.45, U(0.94, 1.05), 0, "big");
    return note("hit", t, 0.7, U(0.92, 1.06), 0, "big");
  };
  SCORE.bang = () => AC && mg && (AC.state === "running" || SCORE.force) && state === "play" && bang(now() + 0.01);
  // Οι σκηνές. Καθεμιά επιστρέφει πόσο κρατά.
  const CUE = {
    strings: (t) => note("strings", t, 0.85, U(0.9, 1.08)),
    under: (t) => note("under", t, 0.8, U(0.92, 1.06)),
    bow: (t) => {
      const d = note("bow", t, 0.8, U(0.8, 1.1));
      return Math.random() < 0.5 ? d : U(3, 4.5) + note("bow", t + U(3, 4.5), 0.45, U(0.6, 0.75));
    },
    // λίγες νότες που ψάχνουν μια μελωδία και σταματούν στη μέση της φράσης
    piano: (t) => {
      const M = [0, 3, 2, -1, 0, 8, 7, 3],
        n = 3 + Math.floor(Math.random() * 5),
        k = U(-3, 2);
      let u = t;
      for (let i = 0; i < n; i++) {
        note("piano", u, U(0.55, 0.9) * Math.min(1, 0.45 + 0.2 * i), Math.pow(2, (M[i] + k + R() * 0.18) / 12), [0.8, 0.4, 0.2][i] || 0.08); // οι πρώτες νότες σαν να έρχονται από μακριά
        u += U(0.9, 1.3) * (i === 3 ? 2 : 1);
      }
      return u - t + 2.4;
    },
    // απότομο χτύπημα μέσα στη σιωπή
    strike: (t) => {
      struck = t;
      if (typeof DREAD !== "undefined") DREAD.yield(); // το σκοτάδι πριν από το χτύπημα μένει βουβό
      const w = SHOCK.go() || 0;
      if (w < 0) return 2; // ψεύτικος συναγερμός: μόνο σκοτάδι
      return w + bang(t + w);
    },
    // ο ήχος που ρουφά προς τα μέσα: άλλοτε καταλήγει σε χτύπημα, άλλοτε στο τίποτα
    lure: (t) => {
      const d = note("rev", t, 0.9, 1);
      if (t - struck < SOFT.GAP || Math.random() < 0.55) return d;
      struck = t + d;
      return d + bang(t + d + 0.02);
    },
    heart: (t) => {
      const n = 6 + Math.floor(Math.random() * 6);
      let u = t;
      for (let i = 0; i < n; i++) {
        note("heart", u, 0.2 + 0.7 * Math.min(1, i / 5), U(0.98, 1.02), 0, "beat");
        u += 1.12 - 0.045 * i;
      }
      if (Math.random() < 0.5) note("under", t + 1, 0.6, 1);
      return Math.max(u - t, 9);
    },
  };
  // Οι ήχοι του Πέτρου (js/08e-dread.js), στη θέση μιας σκηνής: γυρίζουν 0 αν δεν γίνεται τώρα, και τότε παίζει η χαμηλή βάση
  // Κρατούν λιγότερο από τις παλιές σκηνές: ο υπόλοιπος χρόνος (ως 14 δευτ.) μένει σιωπή, αλλιώς η επόμενη θα ερχόταν νωρίτερα
  const dread = (k, len) => (t) => {
    const d = typeof DREAD !== "undefined" ? DREAD.play(k, DREAD.V[k], { len }) : 0;
    return d ? Math.max(d, 14) : CUE.under(t);
  };
  CUE.wind = dread("wind", 0.85);
  CUE.wind2 = dread("wind2", 0.8);
  CUE.exhale = dread("exhale");
  const pick = (W, t) => {
    if (typeof DREAD !== "undefined") {
      W = Object.assign({}, W);
      (W.heart ? ["exhale"] : ["wind", "wind2"]).forEach((k) => DREAD.can(k) && (W[k] = 2));
      if (want && W.exhale) return (want = false), (last = "exhale"); // μόλις πλησίασε κάτι: πρώτα η ανάσα
      want = false;
    }
    if (W.strike && t - struck > SOFT.GAP * 1.6) return (last = "strike"); // αργεί πολύ: τώρα
    const K = Object.keys(W).filter((k) => k !== last && (k !== "strike" || t - struck > SOFT.GAP));
    let r = Math.random() * K.reduce((s, k) => s + W[k], 0);
    return (last = K.find((k) => (r -= W[k]) <= 0) || K[0]);
  };
  const CALM = { strings: 3, piano: 2.5, bow: 2.5, lure: 2.5, strike: 3.5, under: 1.5 },
    NEAR = { heart: 4, under: 2, lure: 1 },
    LCALM = { strings: 2, piano: 2.5, bow: 3, under: 2 },
    LNEAR = { heart: 4, under: 2 };
  // Κυνηγητό: δέκατα έκτα στους 104 παλμούς. Τρία μέτρα ξερός παλμός, ένα μέτρο τίποτα.
  const ST = 60 / 104 / 4,
    PAT = ["x..x..x...x.x...", "x..x..x...x.x...", "x.xx..x.x.x.x.xx"];
  const chase = (t) => {
    while (SCORE.next < t + 0.5) {
      const b = (beat >> 4) % 4,
        s = beat & 15,
        u = Math.max(SCORE.next, t);
      if (b < 3) {
        // μετά το βουβό μέτρο ο παλμός ξαναβγαίνει σιγά· στην αρχή του κυνηγητού όχι
        const up = beat > 15 && !b ? 0.12 + 0.88 * (s / 15) ** 1.3 : 1;
        if (!s && b === 1 && beat > 16) note("stab", u, 0.45, 1, 0.12);
        if (PAT[b][s] === "x") note("pulse", u, (s ? 0.42 : 0.62) * up, [1, 1.06, 0.944][b] * (s === 10 ? 1.19 : 1));
        if (b === 2 && s === 8) note("bow", u, 0.22, 1.12);
      }
      beat++;
      SCORE.next = u + ST;
    }
  };
  // Από τώρα και για τόσα δευτερόλεπτα καμία σκηνή
  SCORE.rest = (d) => {
    if (AC && Number.isFinite(d)) SCORE.next = Math.max(SCORE.next || 0, now() + d);
  };
  SCORE.start = () => {
    if (typeof DREAD !== "undefined") DREAD.reset();
    if (!AC || !mg) return;
    cut(now(), 0.1);
    SCORE.mode = "off";
    struck = now() - SOFT.GAP + 90; // στο πρώτο ενάμισι λεπτό κανένα μεγάλο χτύπημα
    SOFT.end = SOFT.at = -99;
  };
  SCORE.tick = () => {
    if (!AC || !mg || (AC.state !== "running" && !SCORE.force)) return;
    const t = now(),
      m = typeof LVL !== "undefined" && LVL.on ? (state === "play" ? FEAR.mood : "off") : state !== "play" || hush > 0 || INT.on || PRI.mbOn || PRI.al ? "off" : st === "chase" ? "chase" : seen > 0.35 || VOICE.d < 7 ? "near" : "calm",
      was = SCORE.mode;
    if (m !== was) {
      SCORE.mode = m;
      if (m === "off") cut(t, 0.3);
      else if (m === "chase") {
        cut(t, 0.03);
        note("stab", t + 0.03, 0.75, 1);
        beat = 0;
        SCORE.next = t + 0.6;
      } else if (was === "chase") {
        cut(t, 0.04); // το κυνηγητό τελειώνει με το μαχαίρι, και μετά τίποτα
        SCORE.next = t + U(9, 14);
      } else if (was === "off") SCORE.next = t + U(7, 13);
      else if (m === "near") (want = true), (SCORE.next = Math.min(SCORE.next, Math.max(SCORE.end || 0, t) + U(1, 3)));
      if (!Number.isFinite(SCORE.next)) SCORE.next = t + 7;
    }
    if (m === "off") return;
    if (m === "chase") return chase(t);
    if (t < SCORE.next) return;
    if (TLK.on) return void (SCORE.next = t + 4); // όσο μιλά κάποιος, ησυχία
    if (want && VOICE.on && t < SCORE.next + 3) return; // η φωνή του τέρατος προηγείται
    const lv = LVL.on, // στις πίστες χωρίς τυχαία χτυπήματα: το ένα τους το δίνει η σκηνή (js/31b-scares.js)
      d = CUE[pick(m === "near" ? (lv ? LNEAR : NEAR) : lv ? LCALM : CALM, t)](t + 0.02);
    SCORE.end = t + d;
    SCORE.next = t + d + (m === "near" ? U(5, 10) : lv ? U(10, 20) : U(14, 34));
  };
})();
const startMusic = () => SCORE.start(),
  musicUpdate = (dt) => {
    SCORE.tick();
    DREAD.tick(dt);
    SOFT.hurt = hurt; // όποιος ήχος βρει τη ζωή πιο χαμηλά από εδώ είναι χτύπημα πάνω στον παίκτη
  };
