// Οι δύο ήχοι του Πέτρου, κομμένοι σε εννέα μικρά κομμάτια (assets/sounds, από το tools/sound/prep.py).
//   breath ανάσα · sweep, scythe δρεπάνι · bell καμπάνα · hit χτύπημα · exhale βαριά ανάσα · thud μακρινό χτύπημα · wind, wind2 άνεμος
// Πού μπαίνουν, και τίποτε άλλο:
//   Θάνατος        breath + sweep ➜ bell στη διαταγή ➜ scythe + hit όταν φεύγει (js/02h-death.js). Η καμπάνα είναι ΜΟΝΟ δική του
//   Τέρας κοντά    exhale, μία φορά, μόλις πλησιάσει (js/08c-music.js), και όταν εμφανίζεται η Σκιά ή η φιγούρα στο χολ
//   Νέος χώρος     thud ή άνεμος, μία φορά, λίγο αφού μπει ο παίκτης σε σκοτεινό χώρο που δεν έχει ξαναδεί
//   Μέσα στη σιωπή άνεμος, στη θέση μιας σκηνής της μουσικής: δεν προστίθεται ήχος, αλλάζει ποιος ακούγεται
//   Τελικό κυνηγητό  scythe + hit, αφού τελειώσουν οι κραυγές που προειδοποιούν
// ΚΑΝΟΝΕΣ. Ποτέ δύο μαζί. Ποτέ ο ίδιος δύο φορές μέσα σε GAP δευτερόλεπτα. Μετά από κάθε ήχο, σιωπή. Κάθε φορά λίγο άλλο
// ύψος και μήκος. Αν ένα τέρας βγάλει τη φωνή του, αυτοί χαμηλώνουν. Στο μεγάλο χτύπημα κόβονται.
// Μετά από σιωπή φουσκώνουν (SOFT, js/08-audio.js), και το μακρινό χτύπημα έχει μπροστά του μια αναρρόφηση 1,3 δευτερολέπτων.
// Κοφτοί μένουν μόνο όσοι έχουν own: η διαταγή του Θανάτου και η αρχή του κυνηγητού.
// Κατεβαίνουν μετά το PLAY. Όσο λείπουν, παίζει το συνθεσάιζερ όπως πριν: κάθε κλήση γυρίζει 0 και ο καλών το ξέρει.
const DREAD = { LIST: ["breath", "exhale", "sweep", "scythe", "bell", "hit", "thud", "wind", "wind2"], raw: {}, B: {}, log: null };
(function () {
  const LEAD = 1.3, // η αναρρόφηση μπροστά από το μακρινό χτύπημα
    GAP = 60, // ο ίδιος ήχος
    REST = 25, // δύο οποιοιδήποτε, εκτός από τον Θάνατο και το κυνηγητό
    // ένταση στο μίγμα· το μεγάλο χτύπημα (SCORE.bang) μένει πάντα το πιο δυνατό
    V = (DREAD.V = { breath: 0.8, sweep: 0.8, bell: 1.2, scythe: 0.75, hit: 1, exhale: 0.45, thud: 0.75, wind: 0.5, wind2: 0.5 }),
    U = (a, b) => a + Math.random() * (b - a),
    last = {},
    now = () => AC.currentTime;
  let on = [], // ό,τι παίζει ή περιμένει την ώρα του
    until = 0, // ως πότε ακούγεται κάτι από αυτά
    free = 0, // από πότε επιτρέπεται το επόμενο
    busy = false,
    wait = 0;

  DREAD.load = () => {
    if (!LOAD.http || DREAD.asked) return;
    DREAD.asked = true;
    DREAD.LIST.forEach((k) => {
      const u = "assets/sounds/" + k + ".mp3",
        F = LOAD.ask(u, LOAD.fetch(u, "arrayBuffer"), (b) => ((DREAD.raw[k] = b), LOAD.end(F)), () => {});
    });
  };
  // Το ίδιο χτύπημα, με την ουρά του ανάποδα μπροστά: μεγαλώνει ως αυτό, αντί να πέφτει από το πουθενά.
  const lead = (buf, i0) => {
    const sr = buf.sampleRate,
      x = buf.getChannelData(0),
      m = Math.round(sr * LEAD),
      n = x.length - i0,
      b = AC.createBuffer(1, m + n, sr),
      y = b.getChannelData(0);
    for (let i = 0; i < m; i++) y[i] = (x[i0 + m - i] || 0) * 0.8 * Math.pow(10, -1.5 * (1 - i / m)) * Math.min(1, i / (sr * 0.1));
    // και η αρχή του στρογγυλεμένη: από το 55% στο 100% μέσα σε 60 ms
    for (let i = 0; i < n; i++) y[m + i] = x[i0 + i] * Math.min(1, 0.55 + (0.45 * i) / (sr * 0.06));
    if (buf.name) b.name = buf.name;
    return { buf: b, off: 0, lead: true };
  };
  // Αποκωδικοποίηση: ένα κάθε φορά, μόλις υπάρξει AudioContext (το iPhone το δίνει μετά το πρώτο άγγιγμα).
  const open = () => {
    const k = busy ? null : DREAD.LIST.find((q) => DREAD.raw[q]);
    if (!k) return;
    const b = DREAD.raw[k],
      ok = (buf) => {
        if (!busy) return;
        busy = false;
        // Το .mp3 μπορεί να έχει λίγα χιλιοστά κενό μπροστά, άλλα σε κάθε φυλλομετρητή. Για την καμπάνα και τα χτυπήματα μετράμε πού αρχίζουν.
        const a = buf.getChannelData(0),
          n = Math.min(a.length, buf.sampleRate * 0.2);
        let top = 0,
          i = 0;
        for (let j = 0; j < a.length; j += 3) top = Math.max(top, Math.abs(a[j]));
        if (!(top > 0)) return;
        while (i < n && Math.abs(a[i]) < top * 0.06) i++;
        DREAD.B[k] = { buf, off: i < n ? Math.max(0, i / buf.sampleRate - 0.002) : 0 };
        if (k === "thud") DREAD.B[k].soft = lead(buf, i < n ? i : 0);
      },
      no = () => (busy = false); // μένει το συνθεσάιζερ
    delete DREAD.raw[k];
    busy = true;
    try {
      const p = AC.decodeAudioData(b, ok, no); // με συναρτήσεις και όχι με υπόσχεση: το θέλει το παλιό Safari
      if (p && p.catch) p.catch(no);
    } catch (e) {
      no();
    }
  };
  const ready = () => AC && mg && (AC.state === "running" || SCORE.force) && !mMute && state === "play";
  // Επιτρέπεται τώρα; (own: ο Θάνατος και το κυνηγητό δεν περιμένουν κανέναν)
  DREAD.can = (k) => !!(ready() && DREAD.B[k] && now() >= free && now() >= until && now() - (last[k] === undefined ? -999 : last[k]) > GAP);
  // Παίζει και γυρίζει πόσα δευτερόλεπτα κρατά· 0: δεν έπαιξε.   o: { at: σε πόσα δευτ., own, len: ως ποιο μέρος του, rate }
  DREAD.play = (k, v, o = {}) => {
    if (o.own ? !(ready() && DREAD.B[k]) : !DREAD.can(k)) return 0;
    const q = (!o.own && DREAD.B[k].soft) || DREAD.B[k],
      t = now() + (o.at || 0),
      r = (o.rate || 1) * U(0.94, 1.05),
      d = ((q.buf.duration - q.off) / r) * (o.len || 1),
      s = AC.createBufferSource(),
      g = AC.createGain(),
      dk = AC.createGain();
    if (![t, r, d, v].every(Number.isFinite)) return 0;
    s.buffer = q.buf;
    if (s.playbackRate) s.playbackRate.value = r;
    const [w, a] = SOFT.plan(v * U(0.9, 1), 2, o.own ? "keep" : "soft", 0.35);
    SOFT.rise(g.gain, t, w, q.lead ? 0 : k === "exhale" ? Math.min(a, 0.7) : a) /* η ανάσα φουσκώνει και μόνη της */;
    if (o.len < 1) g.gain.setValueAtTime(w, t + d - Math.min(1, d * 0.3)), g.gain.linearRampToValueAtTime(0, t + d);
    s.connect(g);
    g.connect(dk);
    dk.connect(mg);
    s.sc = o.own || "soft";
    SOFT.heard(t + d * 0.8);
    s.start(t, q.off);
    s.stop(t + d + 0.02);
    const e = { s, dk, k, t, end: t + d, low: false };
    on.push(e);
    s.onended = () => (on = on.filter((x) => x !== e));
    last[k] = t;
    until = Math.max(until, t + d);
    free = Math.max(free, t + d + REST);
    if (DREAD.log) DREAD.log.push([+t.toFixed(3), k, +(t + d).toFixed(3), o.own || ""]);
    if (!o.own && /calm|near/.test(SCORE.mode)) SCORE.rest(until - now() + U(16, 28)); // μετά, σιωπή: όση πήρε ο ήχος, και παραπάνω
    return d;
  };
  // Κόβονται όλα, σβήνοντας σε d δευτερόλεπτα.
  DREAD.clear = (d = 0.08) => {
    if (!AC || !on.length) return (until = 0);
    const t = now();
    on.forEach((e) => {
      try {
        e.dk.gain.cancelScheduledValues(t);
        e.dk.gain.setValueAtTime(e.low ? 0.3 : 1, t);
        e.dk.gain.linearRampToValueAtTime(0, t + d);
        e.s.stop(t + d + 0.02);
      } catch (x) {}
      if (DREAD.log) DREAD.log.filter((q) => q[1] === e.k && Math.abs(q[0] - e.t) < 0.01).forEach((q) => (q[2] = Math.min(q[2], Math.max(q[0], +(t + d).toFixed(3)))));
    });
    on = [];
    until = 0;
  };
  // Μια φωνή τέρατος πάνω από τους δικούς μας: χαμηλώνουμε στο 30%.
  DREAD.duck = () => {
    if (!on.length) return;
    const t = now();
    on.forEach((e) => {
      if (e.low || !/exhale|wind|thud/.test(e.k)) return;
      e.low = true;
      e.dk.gain.setValueAtTime(1, t);
      e.dk.gain.linearRampToValueAtTime(0.3, t + 0.12);
    });
  };
  // Το μεγάλο χτύπημα δεν μοιράζεται τη στιγμή του: ό,τι παίζει κόβεται, και για λίγο δεν μπαίνει τίποτα.
  DREAD.yield = () => {
    if (!AC) return;
    DREAD.clear(0.03);
    free = Math.max(free, now() + 15);
  };

  // Ακούστηκε πρόσφατα; Τότε στη θέση του ένας συγγενικός: ο ίδιος δεν ξανακούγεται μέσα σε GAP.
  const fresh = (k, other) => (now() - (last[k] === undefined ? -999 : last[k]) > GAP ? k : other);

  // ---- Ο Θάνατος ----
  // hit: σε πόσα δευτερόλεπτα θα πέσει η διαταγή (το δρεπάνι σφυρίζει ακριβώς πριν, όπως στον ήχο του Πέτρου)
  DREAD.death = (k, hit) => {
    if (!ready() || !["breath", "sweep", "bell", "scythe", "hit"].every((q) => DREAD.B[q])) return false;
    if (k === "breath") {
      DREAD.clear();
      DREAD.play("breath", V.breath, { own: "death" });
      if (hit > 0.7) DREAD.play(fresh("sweep", "scythe"), V.sweep, { own: "death", at: hit - 0.62, rate: 1 });
    } else if (k === "bell") DREAD.play("bell", V.bell, { own: "death" });
    else {
      DREAD.play(fresh("scythe", "exhale"), V.scythe * 0.7, { own: "death" });
      DREAD.play(fresh("hit", "thud"), V.hit * 0.6, { own: "death", at: 0.62 });
    }
    return true;
  };
  // ---- Το τελικό κυνηγητό ----
  // Πρώτα ακούγονται ολόκληρες οι κραυγές που δείχνουν από πού έρχεται, μετά το δρεπάνι και το χτύπημα.
  DREAD.charge = (at = 1.5) => {
    if (!ready() || !DREAD.B.scythe || !DREAD.B.hit) return false;
    DREAD.clear();
    DREAD.play(fresh("scythe", "sweep"), V.scythe * 0.6, { own: "run", at });
    DREAD.play(fresh("hit", "thud"), V.hit * 0.75, { own: "run", at: at + 0.65 });
    return true;
  };

  // ---- Νέος σκοτεινός χώρος ----
  const been = new Set(); // σε αυτό το παιχνίδι
  let was = "",
    ask = null,
    n = 0;
  DREAD.reset = () => {
    if (AC) DREAD.clear();
    been.clear();
    was = "";
    ask = null;
    free = 0;
  };
  const place = () => {
    if (typeof LVL !== "undefined" && LVL.on) return LVL.here && !LVL.here.outside ? LVL.id + ":" + LVL.here.id : "";
    if (INT.on) return "";
    if (PRI.on) return PRI.fac ? "fac" : "pr";
    return lvl === "up" ? "up" : PL.x < -15.5 ? "west" : PL.z < ZN ? "ws" : "hall";
  };
  const quiet = () => {
    if (TLK.on || SHOCK.on || VOICE.on || now() < (SCORE.end || 0)) return false;
    if (typeof LVL !== "undefined" && LVL.on) return /calm|near/.test(FEAR.mood) && FEAR.t - (FEAR.cue || 0) > 2;
    return st !== "chase" && hush <= 0 && !PRI.al && !PRI.mbOn && scareCd < 6;
  };
  DREAD.tick = (dt) => {
    if (!AC) return;
    open();
    if (state !== "play") {
      if (state !== "paused" && on.length) DREAD.clear(0.2); // στην παύση σταματά ολόκληρο το AudioContext και συνεχίζει από εκεί
      return;
    }
    const p = place();
    if (p && p !== was) {
      was = p;
      if (!been.has(p)) been.add(p), (ask = { p, t: now() + U(0.9, 1.8) });
    }
    if (!ask || now() < ask.t) return;
    if (now() > ask.t + 9 || (p && p !== ask.p)) return void (ask = null); // άργησε: ο χώρος δεν είναι πια καινούργιος
    if (!quiet()) return;
    const k = ["thud", "wind2", "thud", "wind"][n % 4],
      d = DREAD.play(k, V[k], { len: k === "thud" ? 1 : U(0.6, 0.9) });
    if (d) n++, (ask = null);
  };
  // Στη θέση των παλιών ήχων: true αν έπαιξε ο δικός του
  DREAD.instead = (k, v) => DREAD.play(k, v || V[k]) > 0;
})();
