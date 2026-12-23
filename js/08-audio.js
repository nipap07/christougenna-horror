function initAudio() {
  if (AC) return void (mMute || AC.resume());
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    if (mMute) AC.suspend();
    const o = AC.createOscillator(),
      g = AC.createGain(),
      l = AC.createOscillator(),
      lg = AC.createGain();
    o.type = "triangle";
    o.frequency.value = 46;
    g.gain.value = 0.008;
    l.frequency.value = 0.12;
    lg.gain.value = 0.005;
    l.connect(lg);
    lg.connect(g.gain);
    o.connect(g);
    g.connect(AC.destination);
    o.start();
    l.start();
    mg = AC.createGain();
    mg.gain.value = 0;
    const cp = AC.createDynamicsCompressor();
    mg.connect(cp);
    cp.connect(AC.destination);
    NB = AC.createBuffer(1, (AC.sampleRate * 0.3) | 0, AC.sampleRate);
    const nd = NB.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  } catch (e) {
    AC = null;
  }
}
function snd(f, d, type, v, sl) {
  if (!AC || AC.state !== "running" || mMute || state === "paused" || !(v > 0.01)) return;
  const t = AC.currentTime,
    o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(f, t);
  if (sl) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + sl), t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g);
  g.connect(AC.destination);
  o.start(t);
  o.stop(t + d);
}
function noise(d, v) {
  if (!AC || AC.state !== "running" || mMute || state === "paused" || !(v > 0.01)) return;
  const n = (AC.sampleRate * d) | 0,
    b = AC.createBuffer(1, n, AC.sampleRate),
    a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const sr = AC.createBufferSource(),
    g = AC.createGain();
  sr.buffer = b;
  g.gain.value = v;
  sr.connect(g);
  g.connect(AC.destination);
  sr.start();
}
function screamSnd(big) {
  // Βαθύ γρύλισμα που χαμηλώνει, αντί για τις παλιές στριγκές κορυφές στα 900 και 1400 Hz.
  const d = big ? 1.3 : 0.55;
  noise(d * 0.5, big ? 0.32 : 0.2);
  snd(120, d, "sawtooth", big ? 0.5 : 0.36, -70);
  snd(84, d * 1.1, "sawtooth", 0.42, -38);
  snd(46, d * 1.2, "sine", 0.6, -14);
  snd(240, d * 0.5, "triangle", 0.18, -150);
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
  if (!big && (state !== "play" || performance.now() < scareEnd)) return;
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
// ---- μουσική τρόμου (παράγεται από κώδικα): ασύμφωνα συγχορδίες, βαθύς παλμός, στρίγκλες, μεταλλικά χτυπήματα
let mg = null,
  mNext = 0,
  mStep = 0,
  mInt = 0.5,
  mVol = 0,
  mMute = false,
  mTimer = null,
  NB = null,
  DS = null;
const NF = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MC = [
  [45, 46, 52, 57],
  [46, 49, 53, 58],
  [45, 48, 52, 57],
  [39, 45, 51, 57],
  [45, 46, 52, 57],
  [43, 46, 50, 55],
  [41, 45, 48, 53],
  [40, 44, 47, 52],
];
const MR = [33, 34, 33, 27, 33, 31, 29, 28];
const MOT = [
  [
    [0, 69, 6],
    [6, 68, 10],
  ],
  [
    [0, 70, 6],
    [6, 69, 10],
  ],
  [
    [0, 72, 4],
    [4, 71, 4],
    [8, 69, 8],
  ],
  [
    [0, 63, 8],
    [8, 64, 8],
  ],
  [
    [0, 69, 6],
    [6, 68, 10],
  ],
  [
    [0, 67, 8],
    [8, 70, 8],
  ],
  [
    [0, 65, 8],
    [8, 64, 8],
  ],
  [[0, 68, 16]],
];
function getDS() {
  if (!DS) {
    DS = AC.createWaveShaper();
    const c = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 255 - 1;
      c[i] = Math.tanh(x * 6);
    }
    DS.curve = c;
    DS.connect(mg);
  }
  return DS;
}
function tone(f, t, d, type, v, o) {
  o = o || {};
  const os = AC.createOscillator(),
    g = AC.createGain();
  os.type = type;
  os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
  if (o.det) os.detune.value = o.det;
  if (o.lp) {
    const fl = AC.createBiquadFilter();
    fl.type = "lowpass";
    fl.frequency.value = o.lp;
    os.connect(fl);
    fl.connect(g);
  } else os.connect(g);
  if (o.vib) {
    const lf = AC.createOscillator(),
      lg = AC.createGain();
    lf.frequency.value = o.vib;
    lg.gain.value = o.vd || f * 0.02;
    lf.connect(lg);
    lg.connect(os.frequency);
    lf.start(t);
    lf.stop(t + d + 0.1);
  }
  const a = o.att || 0.01;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  if (o.sus) {
    g.gain.setValueAtTime(v, t + Math.max(a, d - 0.2));
    g.gain.linearRampToValueAtTime(0, t + d);
  } else g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  g.connect(o.dest || mg);
  os.start(t);
  os.stop(t + d + 0.05);
}
function nz(t, d, v, type, freq, q) {
  const sr = AC.createBufferSource(),
    g = AC.createGain(),
    f = AC.createBiquadFilter();
  sr.buffer = NB;
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q || 1;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  sr.connect(f);
  f.connect(g);
  g.connect(mg);
  sr.start(t);
  sr.stop(t + d);
}
function riser(t, d) {
  const sr = AC.createBufferSource(),
    g = AC.createGain(),
    f = AC.createBiquadFilter();
  sr.buffer = NB;
  sr.loop = true;
  f.type = "bandpass";
  f.Q.value = 3;
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(7000, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + d);
  g.gain.linearRampToValueAtTime(0, t + d + 0.05);
  sr.connect(f);
  f.connect(g);
  g.connect(mg);
  sr.start(t);
  sr.stop(t + d + 0.1);
}
function boom(t, v) {
  tone(95, t, 0.4, "sine", v, { to: 34 });
  nz(t, 0.08, v * 0.35, "lowpass", 300);
}
function mPlay(n, t) {
  const b = Math.floor(n / 16) % 8,
    s = n % 16,
    ch = MC[b],
    r = MR[b],
    I = mInt,
    sd = 60 / (66 + 84 * I) / 4;
  if (s === 0) {
    ch.forEach((m, i) =>
      tone(NF(m), t, sd * 16, "sawtooth", 0.011, { lp: 300, att: 1.2, sus: 1, det: i * 6 - 9 }),
    );
    tone(NF(r), t, sd * 16, "sine", 0.03, { att: 0.6, sus: 1 });
  }
  if (I > 0.2) {
    if (s === 0) boom(t, 0.9);
    if (s === 3) boom(t, 0.5);
    if (I > 0.55 && s % 4 === 0 && s !== 0) boom(t, 0.45);
  }
  if (I > 0.4) {
    const o = I > 0.75 ? s % 2 === 0 : [0, 2, 3, 6, 8, 10, 11, 14].includes(s);
    if (o)
      tone(NF(r + 12), t, sd * 1.4, "sawtooth", 0.17, {
        dest: getDS(),
        lp: 320,
        to: NF(r + 12) * 0.97,
      });
  }
  // Στην καταδίωξη η ένταση ανεβαίνει με βαθείς παλμούς, όχι με στριγκούς ήχους (παλιά: σφυρίγματα
  // στα 1900-2800 Hz και «τσιτσιρίσματα» στα 3000 Hz, που κούραζαν το αυτί).
  if (I > 0.35 && (s === 6 || s === 14)) nz(t, 0.55, 0.05 + 0.04 * I, "bandpass", 1200, 4);
  if (I > 0.55 && (s === 4 || s === 12)) {
    nz(t, 0.18, 0.2, "bandpass", 700, 2);
    tone(210, t, 0.12, "triangle", 0.3, { to: 85 });
  }
  if (I > 0.9 && s % 4 === 2) boom(t, 0.4);
  if (I > 0.6 && s === 8 && b % 2 === 1) riser(t, sd * 8);
  if (I > 0.45 && I < 0.8 && b % 2 === 0 && s === (b * 5 + 3) % 16 && Math.random() < 0.5) {
    const f0 = 1900 + Math.random() * 900;
    tone(f0, t, 0.9, "sawtooth", 0.025 + 0.015 * I, {
      lp: 2600,
      to: f0 * 1.08,
      vib: 6.5,
      vd: f0 * 0.015,
      att: 0.08,
    });
  }
  if (I > 0.8 && (s === 3 || s === 11)) {
    tone(NF(ch[0] + 12), t, 0.22, "sawtooth", 0.08, { lp: 900 });
    tone(NF(ch[0] + 18), t, 0.22, "sawtooth", 0.07, { lp: 900 });
  }
  if (I > 0.25)
    for (const q of MOT[b])
      if (q[0] === s) {
        const fr = NF(q[1]),
          d = sd * q[2];
        tone(fr, t, d, "sine", 0.075 + 0.05 * I, { vib: 5.5, vd: fr * 0.02, att: 0.2, sus: 1 });
        tone(fr, t, d, "sine", 0.045, { vib: 4.7, vd: fr * 0.025, att: 0.3, sus: 1, det: 22 });
      }
  if ((s === 5 || s === 13) && Math.random() < 0.25 * (1 - I)) {
    tone(140, t, 0.9, "sawtooth", 0.03, { lp: 500, to: 70 });
  }
  if (s === 9 && Math.random() < 0.18 * (1.2 - I)) nz(t, 0.7, 0.03, "bandpass", 2200, 2);
  return sd;
}
function mTick() {
  if (!AC || !mg) return;
  if (mNext < AC.currentTime - 0.3) mNext = AC.currentTime + 0.05;
  while (mNext < AC.currentTime + 0.25) {
    const sd = mPlay(mStep, mNext);
    mNext += sd;
    mStep++;
  }
}
function startMusic() {
  if (!AC || !mg) return;
  mStep = 0;
  mNext = AC.currentTime + 0.1;
  mVol = 0;
  if (!mTimer) mTimer = setInterval(mTick, 40);
}
function musicUpdate(dt) {
  if (!AC || !mg) return;
  const play = state === "play",
    tI = !play
      ? 0.2
      : st === "chase"
        ? 0.58 // στο κυνηγητό η μουσική ζωηρεύει λίγο, χωρίς τα βαριά «μπουμ» και το βουητό που ανέβαινε
        : seen > 0.35
          ? 0.55
          : cPipe
            ? 0.4
            : lvl === "up"
              ? 0.4
              : 0.55;
  mInt += (tI - mInt) * Math.min(1, dt * 0.8);
  const tv = play && !mMute && !(hush > 0) ? 0.62 : 0;
  mVol += (tv - mVol) * Math.min(1, dt * 1.5);
  mg.gain.value = mVol;
}
$("mus").onclick = () => {
  mMute = !mMute;
  $("mus").innerHTML = ICONS.html(mMute ? "🔇" : "🔊");
  $("mus").classList.toggle("off", mMute);
  if (mMute) {
    stopSpeech();
    try {
      if (AC) AC.suspend();
    } catch (e) {}
  } else {
    try {
      if (AC) AC.resume();
    } catch (e) {}
  }
};
