// Η ΠΡΩΤΗ ΝΥΧΤΑ (αποφάσεις του Πέτρου, 30/12): ό,τι βοηθά όποιον παίζει πρώτη φορά, και μόνο μία φορά.
//
//   FIRST.esc()      στο πρώτο του κυνηγητό: { x, z, ic } η κοντινότερη διαφυγή με τα πόδια, σκάλα ή σωλήνας. Αλλιώς null (js/13b-guide.js)
//   FIRST.near(x, z) η ίδια απάντηση για ένα σημείο του χολ: { d: μέτρα δρόμου, k: ποια }
//   FIRST.mercy()    δικαιούται ακόμη τη χάρη του Θανάτου;    FIRST.spend()  δόθηκε, γράφεται αμέσως στον παίκτη
//   FIRST.speak()    η φωνή του· true αν ακούγεται                FIRST.quiet(on)  σιωπή γύρω από τη στιγμή
// Η σκηνή της χάρης: POW.mercy (js/34-powers.js). Τα 20 δευτερόλεπτα του Στρατηγού: js/22b-pole.js.
// Αποθηκεύονται στον παίκτη: mercy, way (1: δόθηκε). Μεταφέρονται με τον κωδικό (js/14c-move.js). Δοκιμή: tools/sim/first.test.js
const FIRST = (() => {
  const me = () => PLAYERS.cur(),
    // όποιος έχει τελειώσει τον Πόλο δεν χρειάζεται τίποτα από αυτά
    done = () => !!((me().lv || {}).pole || {}).done,
    house = () => state === "play" && !INT.on && !PRI.on && !LVL.on,
    F = { hush: false, voice: null, asked: false };
  F.mercy = () => !me().mercy && !done();
  F.spend = () => {
    me().mercy = 1;
    PLAYERS.save();
  };

  // ---- Πού σώζεται ----
  // Ένα πλέγμα του χολ, με την απόσταση κάθε σημείου από την κοντινότερη διαφυγή, μετρημένη γύρω από τα έπιπλα. Φτιάχνεται μία
  // φορά, στην είσοδο του σπιτιού· μετά η απάντηση είναι ένα διάβασμα. Σκάλες: του εξώστη και των τοίχων. Σωλήνας: ανεβαίνει κανείς από τη στοίβα.
  const Q = 0.4,
    X0 = -14.2,
    Z0 = ZN + 0.8,
    NX = Math.floor(28.4 / Q) + 1,
    NZ = Math.floor((7.2 - Z0) / Q) + 1,
    WAYS = [].concat(
      LAD.F.map((x) => ({ x, z: 7.2, ic: "🪜" })),
      LAD.N.map((x) => ({ x, z: ZN + 1, ic: "🪜" })),
      LAD.W.map((z) => ({ x: -13.9, z, ic: "🪜" })),
      LAD.E.map((z) => ({ x: 13.9, z, ic: "🪜" })),
      [{ x: TX, z: TZ, ic: "🕳", pipe: true }],
    );
  const open = (x, z) => {
    for (const o of OB) if (!o[4] && Math.abs(x - o[0]) < o[2] && Math.abs(z - o[1]) < o[3]) return false;
    return Math.hypot(x - TX, z - TZ) >= 4.72;
  };
  let D = null,
    K = null;
  function field() {
    const n = NX * NZ,
      ok = new Uint8Array(n);
    D = new Float32Array(n).fill(1e9);
    K = new Int8Array(n).fill(-1);
    const B = []; // κουβάδες των 10 εκατοστών: ένα Dijkstra χωρίς σωρό
    const put = (i, d, k) => {
      if (!ok[i] || d >= D[i]) return;
      D[i] = d;
      K[i] = k;
      const b = Math.round(d * 10);
      (B[b] = B[b] || []).push(i);
    };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) ok[j * NX + i] = open(X0 + i * Q, Z0 + j * Q) ? 1 : 0;
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const x = X0 + i * Q,
          z = Z0 + j * Q;
        WAYS.forEach((w, k) => {
          const r = Math.hypot(x - w.x, z - w.z);
          if (w.pipe ? r < 5.2 : r < 0.75) put(j * NX + i, w.pipe ? 0 : r, k); // εκεί ανάβει το Climb (LAD.can)
        });
      }
    for (let b = 0; b < B.length; b++)
      for (const c of B[b] || []) {
        if (Math.round(D[c] * 10) !== b) continue;
        const i = c % NX,
          j = (c / NX) | 0;
        for (let u = -1; u < 2; u++)
          for (let v = -1; v < 2; v++) {
            const p = i + u,
              q = j + v;
            if ((!u && !v) || p < 0 || q < 0 || p >= NX || q >= NZ || (u && v && !(ok[j * NX + p] && ok[q * NX + i]))) continue;
            put(q * NX + p, D[c] + Q * (u && v ? 1.4142 : 1), K[c]);
          }
      }
  }
  F.ways = WAYS;
  F.near = (x, z) => {
    if (!D) field();
    // το κοντινότερο σημείο του πλέγματος απ' όπου υπάρχει δρόμος
    const i = Math.round((x - X0) / Q),
      j = Math.round((z - Z0) / Q);
    let b = null;
    for (let u = -3; u < 4; u++)
      for (let v = -3; v < 4; v++) {
        const p = i + u,
          q = j + v;
        if (p < 0 || q < 0 || p >= NX || q >= NZ) continue;
        const c = q * NX + p,
          d = D[c] + Math.hypot(X0 + p * Q - x, Z0 + q * Q - z);
        if (K[c] >= 0 && (!b || d < b.d)) b = { d, k: K[c] };
      }
    return b;
  };
  let run = false,
    keep = -1,
    at = 0;
  const spot = { x: 0, z: 0, y: 0, lvl: "down", ic: "", up: false };
  F.esc = () => {
    const hunt = house() && TK.s < 20 && !AMB.on && (st === "chase" || AW.some((f) => !f.gd));
    if (!run) {
      if (!hunt || lvl !== "down" || me().way || done()) return null;
      run = true;
      keep = -1;
    }
    if (!hunt || lvl === "up" || cPipe || PL.y >= 3.7) {
      // σώθηκε ή τον έχασαν: ο δείκτης ξαναγυρίζει στον στόχο, για πάντα
      run = false;
      me().way = 1;
      PLAYERS.save();
      return null;
    }
    spot.up = climb; // ήδη ανεβαίνει: δεν χρειάζεται σημάδι στο πάτωμα
    if (climb) return spot;
    if (Math.abs(PL.x) > 14.6 || PL.z < ZN + 0.4) return null; // σε άλλη αίθουσα του ισογείου δεν τον κυνηγούν
    const n = performance.now(),
      w = F.near(PL.x, PL.z);
    if (!w) return null;
    if (keep < 0 || (w.k !== keep && n - at > 700)) (keep = w.k), (at = n); // στη μέση δύο δρόμων δεν πηγαινοέρχεται
    const q = WAYS[keep],
      r = Math.hypot(PL.x - TX, PL.z - TZ) || 1;
    spot.x = q.pipe ? TX + ((PL.x - TX) / r) * 4.1 : q.x;
    spot.z = q.pipe ? TZ + ((PL.z - TZ) / r) * 4.1 : q.z;
    spot.ic = q.ic;
    return spot;
  };

  // ---- Η φωνή του Θανάτου ----
  const VOICE_FILE = "assets/sounds/death-voice-2.mp3";
  let raw = null;
  const load = () => {
    F.asked = true;
    LOAD.soon = true; // το σώμα του αμέσως μετά από τα τέρατα, πριν από τους χώρους που αργούν (js/01a-load.js)
    DEATH.load();
    try {
      fetch(VOICE_FILE).then((r) => r.arrayBuffer()).then((b) => ((raw = b), decode())).catch(() => {});
    } catch (e) {}
  };
  const decode = () => {
    if (!raw || !AC) return;
    const b = raw;
    raw = null;
    try {
      AC.decodeAudioData(b, (q) => (F.voice = q), () => {});
    } catch (e) {}
  };
  F.speak = () => {
    if (!F.voice || !AC || AC.state !== "running" || mMute) return false; // τότε μένουν η ανάσα και η καμπάνα του (js/02h-death.js)
    const s = AC.createBufferSource(),
      g = AC.createGain();
    s.buffer = F.voice;
    g.gain.value = 0.95;
    s.connect(g);
    g.connect(AC.destination);
    s.start();
    return true;
  };
  // Τα λόγια του γραμμένα, για όποιον παίζει χωρίς ήχο (Πέτρος, 31/12). Μόνη εξαίρεση στο «καθόλου γράμματα». -1: σβήνουν
  const WORDS = ["This time...", "I will protect you."];
  let line = null;
  F.say = (i) => {
    if (!line) {
      if (i < 0) return;
      line = document.createElement("div");
      line.id = "say";
      document.body.appendChild(line);
    }
    if (i >= 0) line.textContent = WORDS[i];
    line.className = i >= 0 ? "on" : "";
  };
  F.quiet = (on) => {
    F.hush = on;
    if (!AC || !mg) return;
    try {
      const t = AC.currentTime;
      mg.gain.cancelScheduledValues(t);
      mg.gain.setValueAtTime(on ? 0.85 : 0.0001, t);
      mg.gain.linearRampToValueAtTime(on ? 0.0001 : 0.85, t + (on ? 0.25 : 1.5));
    } catch (e) {}
  };

  // ---- Πέντε φορές το δευτερόλεπτο ----
  const B = document.getElementById("bAtk"),
    J = document.getElementById("joy");
  let inside = 0,
    idle = 0,
    moved = false;
  // Το HELP ανάβει μόνο δίπλα σε εργάτη που μπορεί να βοηθήσει. Στη φυλακή (Grab) και στην τελευταία νύχτα (Cut) κάνει άλλη δουλειά.
  F.help = () =>
    INT.on
      ? false
      : !CARRY && !climb && elves.some((e) => !e.dead && !e.carried && !e.dave3 && e.g.visible && Math.abs(e.g.position.y - PL.y) < 1.5 && Math.hypot(e.g.position.x - PL.x, e.g.position.z - PL.z) < 3.2);
  setInterval(() => {
    if (state !== "play" || LVL.on) return void (J && J.classList.remove("show"));
    if (B) B.classList.toggle("off", !PRI.on && TK.s !== 22 && !F.help());
    // Ο Θάνατος και η φωνή του κατεβαίνουν όταν ο παίκτης έχει ήδη μπει στο σπίτι. Ο Στρατηγός αργεί 20 δευτερόλεπτα
    if (!house()) inside = 0;
    else if ((inside += 0.2) > 1.4 && !D && !me().way) field();
    else if (inside > 1.6 && F.mercy()) {
      if (!F.asked) load();
      else decode();
    }
    // Ο μοχλός: στο πρώτο παιχνίδι ενός καινούργιου παίκτη, αν δεν τον αγγίξει για 4 δευτερόλεπτα, δείχνει μόνος του πώς κινείται
    if (STICK.on || MOVE.k > 0) moved = true;
    if (!J) return;
    const p = me(),
      fresh = !moved && INT.on && INT.p === 0 && !INT.dlgOn && !p.games && !p.chap && !Object.values(p.lv || {}).some((q) => q.pc) && TOUCH;
    idle = fresh ? idle + 0.2 : 0;
    J.classList.toggle("show", idle > 3.9);
  }, 200);
  return F;
})();
