// Η έξοδος όλων των ήχων. Κάτω από το 0,7 δεν αλλάζει τίποτα· από εκεί και πάνω οι κορυφές λυγίζουν απαλά και δεν περνούν ποτέ
// το 0,88 (−1,1 dB). Πριν, δύο δυνατοί ήχοι μαζί έφταναν ως το 2,0 και το κινητό τους έκοβε με τρίξιμο.
let outNode = null;
const AOUT = () => {
  if (outNode && outNode.of === AC) return outNode;
  try {
    const K = 4, // ως πόσο δυνατή είσοδο ξέρει η καμπύλη
      a = AC.createGain(),
      w = AC.createWaveShaper(),
      c = new Float32Array(8193);
    for (let i = 0; i < c.length; i++) {
      const x = ((i / (c.length - 1)) * 2 - 1) * K,
        y = Math.abs(x);
      c[i] = y < 0.7 ? x : Math.sign(x) * (0.7 + 0.18 * Math.tanh((y - 0.7) / 0.18));
    }
    a.gain.value = 1 / K;
    w.curve = c;
    a.connect(w);
    w.connect(AC.destination);
    a.of = AC;
    return (outNode = a);
  } catch (e) {
    return AC.destination;
  }
};
function initAudio() {
  if (AC) return void (mMute || AC.resume());
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    if (mMute) AC.suspend();
    // Η μουσική (js/08c-music.js) περνά από έναν περιοριστή: το απότομο χτύπημα τρομάζει, δεν πονά στα ακουστικά.
    mg = AC.createGain();
    mg.gain.value = 0.85;
    const cp = AC.createDynamicsCompressor();
    if (cp.threshold) (cp.threshold.value = -9), (cp.knee.value = 6), (cp.ratio.value = 12), (cp.attack.value = 0.003), (cp.release.value = 0.2);
    mg.connect(cp);
    cp.connect(AOUT());
  } catch (e) {
    AC = null;
  }
}
// ---- Κανένα απότομο πέρασμα από ησυχία σε ήχο (απόφαση του Πέτρου, 30/12) ----
// Κάθε ήχος ρωτά το SOFT πόσο δυνατά και πόσο αργά θα ανέβει. Η άνοδος είναι ίση σε dB: 40 dB σε 0,9 έως 1,5 δευτερόλεπτα.
//   "keep"  σημαίνει κάτι και μένει κοφτός: μεγάλο χτύπημα, αρχή κυνηγητού, προειδοποίηση τέρατος, χτύπημα πάνω στον παίκτη
//   "own"   απάντηση σε κάτι που μόλις έκανε ο παίκτης: ακούγεται αμέσως, αλλά πιο σιγανά μετά από σιωπή
//   "soft"  όλα τα άλλα: φουσκώνουν
// Όποιος δεν λέει τίποτα παίρνει τη σειρά του από μόνος του (SOFT.how).
const SOFT = { GAP: 270, end: -99, at: -99, q: 99, woke: -99, tap: -99, hurt: 0 };
SOFT.quiet = () => {
  const t = AC.currentTime;
  // ήχοι της ίδιας στιγμής είναι ένας ήχος: ο δεύτερος δεν βρίσκει «φασαρία» επειδή μόλις άρχισε ο πρώτος
  if (t - SOFT.at > 0.03 || t < SOFT.at) (SOFT.q = t - SOFT.end), (SOFT.at = t), SOFT.q > 2 && (SOFT.woke = t);
  return SOFT.q;
};
SOFT.how = (chime) => (st === "chase" || hurt > SOFT.hurt + 0.005 ? "keep" : chime || AC.currentTime - SOFT.tap < 0.35 ? "own" : "soft");
// [ένταση, άνοδος σε δευτερόλεπτα] για έναν ήχο με ένταση v και διάρκεια d. deep: πόσο χαμηλώνει το πολύ μετά από σιωπή
SOFT.plan = (v, d, how, deep = 0.6) => {
  const q = SOFT.quiet(),
    k = Math.max(0, Math.min(1, (q - 1) / 7)); // όσο πιο μεγάλη η σιωπή, τόσο πιο σιγανά
  if (how === "keep") return [v, 0];
  if (how === "own") return [v * (1 - 0.7 * Math.max(0, Math.min(1, (q - 0.5) / 2.5))), q > 0.5 ? 0.09 : 0.01];
  // σύντομοι ήχοι που έρχονται στη σειρά (βήματα φρουρού, τρίξιμο πόρτας): ο πρώτος στο ένα τέταρτο, γεμίζουν σε δυόμισι δευτερόλεπτα
  if (d < 0.28) return [v * Math.min(1, 0.25 + (0.3 * Math.max(0, SOFT.at - SOFT.woke))), Math.min(0.06, d * 0.3)];
  return [v * (1 - deep * k), q > 0.5 ? Math.max(1, Math.min(1.5, 0.85 + 0.4 * d)) : 0.9];
};
// Ανεβάζει το κουμπί της έντασης p από τη στιγμή t
SOFT.rise = (p, t, v, a) => {
  if (!(a > 0)) return void p.setValueAtTime(v, t);
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(v * 0.01, t + Math.min(0.06, a * 0.3)); // χωρίς κλικ στην αρχή
  p.exponentialRampToValueAtTime(v, t + a);
};
SOFT.heard = (t) => (SOFT.end = Math.max(SOFT.end, t));
["pointerdown", "keydown"].forEach((k) => addEventListener(k, () => AC && (SOFT.tap = AC.currentTime), true));
function snd(f, d, type, v, sl, how) {
  if (!AC || AC.state !== "running" || mMute || state === "paused" || !(v > 0.01)) return;
  const t = AC.currentTime,
    o = AC.createOscillator(),
    g = AC.createGain();
  how = how || SOFT.how(type === "sine" && f >= 300); // τα κουδουνάκια: πήρες κάτι, ή το μουσικό κουτί
  const [w, a] = SOFT.plan(v, d, how),
    e = t + a + d;
  o.type = type || "sine";
  o.frequency.setValueAtTime(f, t);
  if (sl) a > 0.1 && o.frequency.setValueAtTime(f, t + a), o.frequency.exponentialRampToValueAtTime(Math.max(20, f + sl), e);
  SOFT.rise(g.gain, t, w, a);
  g.gain.exponentialRampToValueAtTime(0.001, e);
  o.connect(g);
  g.connect(AOUT());
  o.sc = how; // για το μαγνητόφωνο των ελέγχων (tools/sound/tape.js)
  o.start(t);
  o.stop(e);
  if (v > 0.03 && !(f < 180 && (!type || type === "sine"))) SOFT.heard(t + a + d * 0.7); // οι σκέτοι χαμηλοί τόνοι δεν ακούγονται στο κινητό
}
function noise(d, v, how) {
  if (!AC || AC.state !== "running" || mMute || state === "paused" || !(v > 0.01)) return;
  how = how || SOFT.how();
  let [w, up] = SOFT.plan(v, d, how);
  // Ο ωμός θόρυβος ήταν ο πιο δυνατός ήχος του παιχνιδιού στο ηχείο του κινητού, 10 dB πάνω από όλους (Πέτρος, 31/12: «πολύ δυνατοί
  // και εκνευριστικοί»). Δεν ξεπερνά ποτέ αυτά τα όρια, και το φίλτρο πιο κάτω κόβει το «σσσ»: μένει το σώμα του χτυπήματος
  w = Math.min(w, how === "soft" ? 0.2 : how === "own" ? 0.26 : 0.36);
  const t = AC.currentTime,
    m = (AC.sampleRate * up) | 0, // όσο ανεβαίνει, ο θόρυβος δεν σβήνει
    n = m + ((AC.sampleRate * d) | 0),
    b = AC.createBuffer(1, n, AC.sampleRate),
    a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (i < m ? 1 : (n - i) / (n - m));
  const sr = AC.createBufferSource(),
    g = AC.createGain(),
    lp = AC.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1700;
  lp.Q.value = 0.5;
  sr.buffer = b;
  SOFT.rise(g.gain, t, w, up);
  sr.connect(lp);
  lp.connect(g);
  g.connect(AOUT());
  sr.sc = how;
  sr.start(t);
  SOFT.heard(t + up + d * 0.7);
}
// Ένας χτύπος με σώμα: τα χαμηλά για τα ακουστικά, και τρεις τόνοι ανάμεσα στα 200 και στα 700 Hz για το ηχείο του κινητού.
// Γράφεται μία φορά σε δύο μικρούς ήχους (χαμηλά, μεσαία)· κάθε χτύπος τούς παίζει με άλλη ένταση. low, mid: οι δύο εντάσεις.
const KNOCK = {};
const knockBuf = (f, d, mid) => {
  const id = f + (mid ? "m" : "l");
  if (KNOCK[id]) return KNOCK[id];
  const sr = 22050,
    P = mid ? [[4.1, 0.72, 0.85, 0.8], [6.3, 0.7, 0.6, 0.6], [11, 0.65, 0.25, 0.28]] : [[1, 0.72, 1, 1]], // [ύψος, πού κατεβαίνει, διάρκεια, ένταση]
    n = Math.ceil(sr * (d + 0.03)),
    b = AC.createBuffer(1, n, sr),
    a = b.getChannelData(0);
  for (const [h, to, l, v] of P) {
    let p = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      p += (Math.PI * 2 * f * h * Math.pow(to, Math.min(1, t / (d * l)))) / sr;
      // στρογγυλή αρχή 14 ms, όχι κλικ· μετά σβήνει 60 dB μέσα στη διάρκειά του
      a[i] += Math.sin(p) * v * Math.min(1, t / 0.014) * Math.pow(10, (-3 * Math.max(0, t - 0.014)) / (d * l)) * Math.min(1, (n - i) / 200);
    }
  }
  return (KNOCK[id] = b);
};
function knock(at, f, low, mid, d, how) {
  if (!AC || AC.state !== "running" || mMute || state === "paused") return;
  const t = AC.currentTime + at;
  [low, mid].forEach((v, i) => {
    if (!(v > 0.003)) return;
    const s = AC.createBufferSource(),
      g = AC.createGain();
    s.buffer = knockBuf(f, d, i);
    g.gain.value = v;
    s.connect(g);
    g.connect(AOUT());
    s.sc = how;
    s.start(t);
  });
  if (mid > 0.05) SOFT.heard(t + d);
}
// Η καρδιά όταν σε βλέπουν. k: 0 έως 1. Τα μεσαία μεγαλώνουν μαζί με τον κίνδυνο: στην αρχή μόλις ακούγεται.
function heartSnd(k) {
  const m = 0.3 * Math.pow(Math.max(0, Math.min(1, k)), 0.65);
  knock(0, 55, 0.35 + k * 0.5, m, 0.17, "beat");
  knock(0.17, 48, 0.3 + k * 0.4, m * 0.75, 0.15, "beat");
}
// Τα βήματα του Στρατηγού, από απόσταση d. Κοντά δυναμώνουν πολύ, από μακριά μένουν σιγανά.
function stepSnd(d) {
  const n = Math.max(0, 1 - d / 26);
  if (n > 0) knock(0, 62, n * 0.7, 0.42 * Math.pow(n, 1.3), 0.24, "step");
}
// Ο ήχος της ήττας (Πέτρος, 31/12): μια κραυγή που ορμά και ανεβαίνει, κι ένα βαρύ χτύπημα που την κόβει στη μέση. Μετά, τίποτα.
// Γράφεται μία φορά σε έναν μικρό ήχο, ώστε το κόψιμο να είναι ακριβές. Η δύναμή του είναι στα 300 έως 3000 Hz: το ηχείο
// του κινητού δεν παίζει τα χαμηλά. brief: η ίδια οθόνη δεύτερη φορά στη σειρά, μισή διάρκεια
const LOSE = {};
const loseBuf = (brief) => {
  if (LOSE[brief]) return LOSE[brief];
  const sr = 32000,
    cut = brief ? 0.42 : 1.05, // εδώ πέφτει το χτύπημα
    n = Math.ceil(sr * (cut + 0.6)),
    b = AC.createBuffer(1, n, sr),
    a = b.getChannelData(0),
    V = [311, 331, 466, 659, 698, 988], // κοντινοί τόνοι που τρίβονται μεταξύ τους
    ph = V.map((_, i) => i),
    ring = [190, 287, 431, 618, 905, 1370]; // σίδερο που κλείνει
  let lo = 0,
    hi = 0,
    th = 0,
    top = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      w = Math.random() * 2 - 1;
    lo += (w - lo) * 0.42;
    hi += (lo - hi) * 0.07;
    const air = lo - hi; // ανάσα, περίπου 350 έως 2700 Hz
    let y = 0;
    if (t < cut) {
      const k = t / cut,
        up = 1 + 0.16 * k * k + 0.012 * Math.sin(t * 41);
      for (let j = 0; j < V.length; j++) {
        ph[j] += (V[j] * up) / sr;
        const q = ph[j] % 1;
        y += (q * 2 - 1) * (j < 3 ? 0.2 : 0.13);
      }
      const rush = Math.min(1, t / 0.02) * (0.62 + 0.38 * k * k);
      y = Math.tanh(1.5 * (y + air * 1.1)) * rush * Math.min(1, (cut - t) / 0.004);
    } else {
      const u = t - cut;
      th += (92 * Math.exp(-u * 7) + 38) / sr;
      y = Math.sin(th * 6.2832) * Math.exp(-u * 9) * 0.9 + air * Math.exp(-u * 26) * 2.6;
      for (let j = 0; j < ring.length; j++) y += Math.sin(6.2832 * ring[j] * u) * Math.exp(-u * (11 + j * 3)) * 0.24;
      y = Math.tanh(1.3 * y) * Math.min(1, u / 0.002) * Math.min(1, (n - i) / 400);
    }
    a[i] = y;
    top = Math.max(top, Math.abs(y));
  }
  for (let i = 0; i < n; i++) a[i] *= 0.8 / top;
  return (LOSE[brief] = b);
};
function loseSnd(brief) {
  if (!AC || AC.state !== "running" || mMute) return;
  const s = AC.createBufferSource(),
    g = AC.createGain();
  s.buffer = loseBuf(!!brief);
  g.gain.value = brief ? 0.6 : 0.85;
  s.connect(g);
  g.connect(AOUT());
  s.sc = "keep";
  s.start();
  SOFT.heard(AC.currentTime + s.buffer.duration);
}
// big: η ήττα (true), ή "brief" η σύντομη
function screamSnd(big, how) {
  if (big) return loseSnd(big === "brief");
  // Βαθύ γρύλισμα που χαμηλώνει, αντί για τις παλιές στριγκές κορυφές στα 900 και 1400 Hz.
  // Το μικρό (το μάτι που ορμά) φουσκώνει σαν γρύλισμα που πλησιάζει· κοφτό μένει μόνο στην ήττα και στην αρχή του κυνηγητού.
  const d = 0.55,
    h = how || SOFT.how(),
    m = h === "keep" ? 1 : 0.6;
  noise(0.3, 0.2 * m, h);
  snd(120, d, "sawtooth", 0.36 * m, -70, h);
  snd(84, d * 1.1, "sawtooth", 0.42 * m, -38, h);
  snd(46, d * 1.2, "sine", 0.6 * m, -14, h);
  snd(240, 0.3, "triangle", 0.18 * m, -150, h);
}
// Η εικόνα του τρομάγματος: το κόκκινο μάτι (assets/ui/eye.jpg) ορμάει προς την οθόνη μέσα από το
// σκοτάδι. Αντικατέστησε το παλιό ζωγραφιστό πρόσωπο, που έμοιαζε με καρτούν.
const SCARE_IMG = new Image();
SCARE_IMG.src = "assets/ui/eye.jpg";
function drawFace(g, W, H, t, big) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#020000";
  g.fillRect(0, 0, W, H);
  const grow = Math.min(1, t / (big ? 0.2 : 0.3)),
    e = 1 - Math.pow(1 - grow, 3),
    R = Math.min(W, H) * (0.28 + (big ? 0.95 : 0.5) * e) * (1 + (big ? t * 0.5 : 0)),
    tt = t * (big ? 60 : 40),
    sx = Math.sin(tt * 1.7) * (big ? 0.012 : 0.006) * W,
    sy = Math.sin(tt * 2.3 + 1) * (big ? 0.012 : 0.006) * H;
  g.translate(W / 2 + sx, H / 2 + sy);
  if (SCARE_IMG.complete && SCARE_IMG.naturalWidth) {
    g.save();
    g.beginPath();
    g.arc(0, 0, R, 0, 6.3);
    g.clip();
    g.drawImage(SCARE_IMG, -R, -R, R * 2, R * 2);
    g.restore();
  }
  const gl = g.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 1.2);
  gl.addColorStop(0, "rgba(255,30,10," + (0.25 + 0.2 * Math.sin(tt)) + ")");
  gl.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gl;
  g.fillRect(-W, -H, W * 2, H * 2);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,.92)");
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}
let scareId = 0,
  scareEnd = 0;
function scare(big, cb, kind) {
  if (!big && (state !== "play" || performance.now() < scareEnd || !POLE.face())) return;
  if (big) scareEnd = performance.now() + 1950;
  const id = ++scareId,
    cv = $("scare"),
    g = cv.getContext("2d");
  cv.width = VW();
  cv.height = VH();
  cv.style.display = "block";
  screamSnd(big);
  const t0 = performance.now(),
    dur = big ? 1900 : 480;
  const f = () => {
    if (id !== scareId) return;
    const t = (performance.now() - t0) / dur;
    if (t >= 1) {
      cv.style.display = "none";
      if (cb) cb();
      return;
    }
    drawFace(g, cv.width, cv.height, t, big, kind || 0);
    requestAnimationFrame(f);
  };
  f();
}
function maybeScare(pr, kind) {
  if (state !== "play" || scareCd > 0 || Math.random() > pr) return;
  scareCd = 8;
  scare(false, null, kind);
}
let mg = null, // εδώ καταλήγει όλη η μουσική
  mMute = false;
$("mus").onclick = () => {
  mMute = !mMute;
  $("mus").innerHTML = ICONS.html(mMute ? "🔇" : "🔊");
  $("mus").classList.toggle("off", mMute);
  if (mMute) {
    try {
      if (AC) AC.suspend();
    } catch (e) {}
  } else {
    try {
      if (AC) AC.resume();
    } catch (e) {}
  }
};
