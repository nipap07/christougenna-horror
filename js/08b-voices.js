// Οι φωνές των τεράτων: το καθένα ακούγεται πριν το δεις, από τη μεριά που έρχεται.
//   Δήμιος: ο μπαλτάς σέρνεται στην πέτρα · Γιατρός: βαριά ανάσα μέσα από τη μάσκα · Αρχιερέας: ψαλμωδία με κλειστό στόμα
//   Πνιγμένος (Greenland): πνιχτή, υγρή ανάσα με φούσκες
//   Χασάπης: ακονίζει δύο φορές και γρυλίζει · Θερμαστής: αλυσίδα και κάρβουνο · Πλάσμα: νύχια στο πάτωμα
// Όλοι οι ήχοι φτιάχνονται εδώ με μαθηματικά, μία φορά, πίσω από την οθόνη φόρτωσης· δεν κατεβαίνει κανένα αρχείο.
// Χαμηλοί και βαθείς: στο κυνηγητό χαμηλώνουν κι άλλο, και δεν ακούγονται ποτέ πάνω από δύο μαζί.
const VOICE = { SR: 22050, B: {}, on: 0, d: 99 }; // d: πόσο κοντά είναι το πιο κοντινό (το διαβάζει η μουσική)
(function () {
  const SR = VOICE.SR,
    TAU = Math.PI * 2;
  // φίλτρο δύο πόλων γύρω από μια συχνότητα που μπορεί να αλλάζει
  const band = () => {
    let a = 0,
      b = 0;
    return (x, f, q) => {
      const g = 2 * Math.sin((Math.PI * Math.min(f, SR / 7)) / SR);
      a += g * b;
      b += g * (x - a - b / q);
      return b;
    };
  };
  const bell = (t, a, d) => (t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d));
  const hump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)) ** 1.3);
  const R = () => Math.random() * 2 - 1;
  const MAKE = {
    demios: [2.3, () => {
      const f = band(), g = band();
      let j = 0;
      return (t) => {
        j += (R() - j) * 0.004;
        const e = hump(t, 0, 1.45) * (0.65 + 6 * Math.abs(j)),
          k = t - 1.62;
        return f(R(), 620 + 260 * Math.sin(t * 2.2), 5) * e * 0.5 + g(R(), 210, 3) * e * 0.5 + (k > 0 ? Math.sin(TAU * (52 * k + 1.6 * (1 - Math.exp(-k * 22)))) * bell(k, 0.006, 0.13) * 0.9 : 0);
      };
    }],
    giatros: [3.1, () => {
      const f = band(), g = band();
      return (t) => {
        const i = hump(t, 0, 1.15),
          o = hump(t, 1.35, 3.05);
        return f(R(), 520 + 380 * i, 3.5) * i * 0.42 + g(R(), 420 - 130 * o, 3) * o * (0.72 + 0.28 * Math.sin(TAU * 23 * t)) * 0.75;
      };
    }],
    archiereas: [3.4, () => {
      const f = band(), g = band();
      let p = 0, q = 0;
      return (t) => {
        const e = hump(t, 0, 3.35),
          v = 1 + 0.007 * Math.sin(TAU * 4.6 * t),
          s = t > 1.7 ? 0.944 : 1;
        p += (98 * v * s) / SR;
        q += (146.8 * v * s) / SR;
        const x = (p % 1) * 2 - 1 + ((q % 1) * 2 - 1) * 0.6;
        return (f(x, 300, 5) * 0.32 + g(x, 640, 7) * 0.1 + Math.sin(TAU * p) * 0.22) * e + R() * e * 0.008;
      };
    }],
    chasapis: [2.4, () => {
      const f = band(), g = band();
      let p = 0;
      return (t) => {
        const a = hump(t, 0, 0.3) + hump(t, 0.42, 0.78),
          u = t - 1.15,
          e = hump(u, 0, 1.1);
        p += (58 + 14 * Math.sin(u * 3)) / SR;
        return f(R(), 1050 + 500 * (t % 0.42), 9) * a * 0.34 + (e ? g((p % 1) * 2 - 1 + R() * 0.5, 230, 2.5) * e * (0.6 + 0.4 * Math.sin(TAU * 17 * t)) * 0.6 : 0);
      };
    }],
    thermastis: [2.8, () => {
      const K = [], f = band();
      for (let i = 0, t = 0.05; i < 11; i++, t += 0.07 + Math.random() * 0.24) K.push([t, 480 + Math.random() * 620, 0.25 + Math.random() * 0.5]);
      return (t) => {
        let s = f(R(), 95, 1.6) * hump(t, 0, 2.75) * 0.9;
        for (const [a, h, v] of K) {
          const u = t - a;
          if (u > 0 && u < 0.35) s += (Math.sin(TAU * h * u) + 0.6 * Math.sin(TAU * h * 1.51 * u) + 0.3 * Math.sin(TAU * h * 2.13 * u)) * bell(u, 0.002, 0.045) * v * 0.3;
        }
        return s;
      };
    }],
    plasma: [1.9, () => {
      const K = [], f = band(), g = band();
      let p = 0;
      [0, 0.09, 0.15, 0.42, 0.5, 0.57, 0.9, 0.98].forEach((t) => K.push([t + 0.02 + Math.random() * 0.03, 0.5 + Math.random() * 0.5]));
      return (t) => {
        let c = 0;
        for (const [a, v] of K) c += t > a && t < a + 0.05 ? bell(t - a, 0.001, 0.009) * v : 0;
        const e = hump(t, 0.75, 1.88);
        p += (24 + 16 * e) / SR;
        return f(R(), 1500, 4) * c * 1.1 + g(p % 1 < 0.12 ? 1 : -0.13, 340, 5) * e * 0.8;
      };
    }],
    // Ο Πνιγμένος: προσπαθεί να πάρει ανάσα και βρίσκει νερό. Στεγνή εισπνοή που κόβεται, φούσκες στον λαιμό, ένας χαμηλός αναστεναγμός.
    drowned: [3.6, () => {
      const f = band(), g = band(), h = band(), K = [];
      let p = 0;
      for (let i = 0, t = 0.95; i < 17; i++, t += 0.045 + Math.random() * 0.13) K.push([t, 150 + Math.random() * 260, 0.35 + Math.random() * 0.65, 0.035 + Math.random() * 0.04]);
      return (t) => {
        const i = hump(t, 0, 1.0) * (t > 0.55 ? 0.55 + 0.45 * Math.sin(TAU * 13 * t) : 1),
          o = hump(t, 1.5, 3.55);
        let s = f(R(), 380 + 420 * i, 5) * i * 0.34;
        // φούσκες: σύντομοι τόνοι που ανεβαίνουν
        for (const [a, w, v, d] of K) {
          const u = t - a;
          if (u > 0 && u < d * 4) s += Math.sin(TAU * (w * u + w * 2.2 * u * u)) * bell(u, 0.004, d) * v * 0.3;
        }
        p += (61 + 5 * Math.sin(t * 5.3) - 9 * o) / SR;
        const x = (p % 1) * 2 - 1;
        return s + (g(x, 240, 4) * 0.3 + h(R(), 330, 3) * 0.4) * o * (0.6 + 0.4 * Math.sin(TAU * (8 + 3 * o) * t));
      };
    }],
  };
  // Κάθε φωνή γράφεται στον πίνακα και φτάνει στην ίδια ακουστή ένταση με τις άλλες.
  VOICE.make = (k) => {
    if (VOICE.B[k]) return VOICE.B[k];
    const [d, m] = MAKE[k],
      n = (d * SR) | 0,
      a = new Float32Array(n),
      f = m();
    let s = 0,
      top = 0;
    for (let i = 0; i < n; i++) {
      a[i] = f(i / SR);
      s += a[i] * a[i];
      top = Math.max(top, Math.abs(a[i]));
    }
    const g = Math.min(0.13 / Math.sqrt(s / n), 0.9 / top);
    for (let i = 0; i < n; i++) a[i] *= g * Math.min(1, i / 60, (n - i) / 400);
    return (VOICE.B[k] = { a, buf: null });
  };
  // how: "keep" για προειδοποίηση (js/08-audio.js)· αλλιώς ο ήχος φουσκώνει όταν έρχεται μετά από σιωπή
  VOICE.play = (k, v, pan, how) => {
    if (!AC || AC.state !== "running" || mMute || state !== "play" || v < 0.012) return false;
    const q = VOICE.make(k);
    if (!q.buf) {
      q.buf = AC.createBuffer(1, q.a.length, SR);
      q.buf.getChannelData(0).set(q.a.subarray(0, q.buf.getChannelData(0).length));
    }
    const s = AC.createBufferSource(),
      g = AC.createGain();
    s.buffer = q.buf;
    if (s.playbackRate) s.playbackRate.value = 0.92 + Math.random() * 0.14; // ποτέ δύο φορές ακριβώς ίδια
    const d = q.a.length / SR,
      [w, up] = SOFT.plan(v, d, (how = how || SOFT.how()));
    if (up > 0) SOFT.rise(g.gain, AC.currentTime, w, Math.min(up, d * 0.45));
    else g.gain.value = v;
    s.sc = how;
    if (v > 0.03) SOFT.heard(AC.currentTime + d * 0.8);
    s.connect(g);
    if (AC.createStereoPanner) {
      const p = AC.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(AOUT());
    } else g.connect(AOUT());
    s.start();
    if (v > 0.08 && typeof DREAD !== "undefined") DREAD.duck(); // η προειδοποίηση ακούγεται πάνω από όλα
    VOICE.on++;
    s.onended = () => VOICE.on--;
    return true;
  };
  const GAP = { demios: 3.6, giatros: 3.4, archiereas: 5, chasapis: 4.2, thermastis: 3.8, plasma: 2.6, drowned: 5.2 },
    FAR = 15,
    D = new THREE.Vector3();
  let wait = 0;
  // Ακούγονται και όσα είναι πίσω σου, εκεί όπου δεν τα βλέπεις: γι' αυτό δεν κοιτάμε την κάμερα, μόνο την απόσταση.
  VOICE.tick = (dt) => {
    if (state !== "play" || (wait -= dt) > 0) return;
    wait = 0.12;
    if (hush > 0 || INT.on || TLK.on || PRI.mbOn) return;
    VOICE.d = 99;
    let best = null,
      bd = FAR;
    const now = performance.now() / 1000;
    for (const n of NPC.list.concat(MON.actors || [])) {
      if (!n.mon || n.mute || n.g.scale.y < 0.9 || (n.g === (SHOCK.f && SHOCK.f.g))) continue; // τα μικρά ξύλινα του εργαστηρίου δεν έχουν φωνή
      const p = n.g.position,
        d = Math.hypot(p.x - PL.x, p.z - PL.z) + (PRI.on || PL.y < 2.5 ? 0 : 6); // από τον πάνω όροφο φτάνουν πνιγμένα
      if (d > FAR || !shown(n.g)) continue;
      VOICE.d = Math.min(VOICE.d, d);
      if (n.q.nc.vt) (n.vn = now + n.q.nc.vt), (n.q.nc.vt = 0); // μόλις εμφανίστηκε: ακούγεται αμέσως
      if (n.vn === undefined) n.vn = now + Math.random() * 2.5;
      if (now >= n.vn && d < bd) (best = n), (bd = d);
    }
    if (!best || VOICE.on > 1) return;
    cam.getWorldDirection(D);
    const p = best.g.position,
      l = Math.hypot(D.x, D.z) || 1,
      d = Math.max(bd, 0.5),
      side = ((p.x - PL.x) * -D.z + (p.z - PL.z) * D.x) / (l * d),
      near = 1 - bd / FAR;
    if (VOICE.play(best.mon, 0.5 * near * near * (st === "chase" ? 0.6 : 1) + 0.03, clamp(side, -1, 1) * 0.75, "keep")) best.vn = now + GAP[best.mon] * (1 + Math.random() * 0.9) + 1.4 * (1 - near);
  };
  const shown = (o) => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  };
})();
