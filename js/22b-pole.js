// Βόρειος Πόλος: μικρές αποφάσεις αντί για αγγαρεία.
//   Καταραμένο δώρο: από κοντά τρέμει, ψιθυρίζει και ανασαίνει κόκκινο. Όσο μένει στη θέση του, ο Στρατηγός
//   πηγαίνει προς τα εκεί κάθε φορά που μπαίνει. Πότε θα το πάρει, το διαλέγει ο παίκτης.
//   Κελί: η πρώτη μπάρα κάνει θόρυβο και φέρνει αμέσως την επιθεώρηση. Ο παίκτης στέκεται μπροστά της και την κρύβει. Αν
//   δεν προλάβει, ο ψεύτικος Στρατηγός την ισιώνει και ξαναρχίζει, μία μόνο φορά και χωρίς να χάσει ζωή.
//   Στρατηγός: από τη νύχτα 2 δεν μπαίνει πια σαν ρολόι, και μία φορά τη νύχτα κάνει πως φεύγει. Τον προδίδουν πάντα τρία
//   πράγματα: η πόρτα δεν ακούγεται να κλείνει, το σήμα «έφυγε» δεν βγαίνει, και τα μάτια του φέγγουν.
// Ο κύριος βρόχος (js/10-main-loop.js) ρωτά μόνο: POLE.lure() όταν μπει ο Στρατηγός, POLE.hold(dt) όσο γυρίζει μέσα.
const POLE = { to: -1, look: 0, at: [], FIRST: 20, first: false };
(function () {
  const house = () => state === "play" && !INT.on && !PRI.on;

  // ---- Καταραμένα δώρα ----
  // Ο ψίθυρος: ανάσα που σχηματίζει συλλαβές χωρίς λέξη. Παίζει με τις φωνές των τεράτων (js/08b-voices.js).
  {
    const SR = VOICE.SR,
      n = (1.9 * SR) | 0,
      a = new Float32Array(n),
      SY = [0.05, 0.27, 0.43, 0.72, 0.9, 1.2, 1.36];
    let p = 0,
      q = 0,
      b = 0,
      top = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let e = 0,
        f = 1500;
      SY.forEach((s, k) => {
        const u = (t - s) / (0.13 + 0.05 * (k % 3));
        if (u > 0 && u < 1) (e = Math.sin(Math.PI * u) ** 1.5), (f = [1250, 2100, 1600, 2500][k % 4] - 500 * u);
      });
      const g = 2 * Math.sin((Math.PI * f) / SR);
      p += g * q;
      b = Math.random() * 2 - 1 - p - q * 0.35;
      q += g * b;
      a[i] = q * e;
      top = Math.max(top, Math.abs(a[i]));
    }
    for (let i = 0; i < n; i++) a[i] *= 0.8 / top;
    VOICE.B.whisper = { a, buf: null };
  }
  // μία κόκκινη λάμψη που ανασαίνει για το καθένα (δύο είναι πάντα τα καταραμένα)
  const breath = [0, 1].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff1408, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0 }));
    s.visible = false;
    scene.add(s);
    return s;
  });
  POLE.breath = breath;
  const NEAR = 7.5, // από εδώ αρχίζει να φαίνεται
    V = new THREE.Vector3();
  let t = 0,
    wh = 1;
  function signs(dt) {
    t += dt;
    wh -= dt;
    let k = 0;
    gifts.forEach((g, i) => {
      const d = CU[i] && g.visible && house() && PL.y < 2.5 ? Math.hypot(g.position.x - PL.x, g.position.z - PL.z) : 99,
        on = d < NEAR;
      POLE.at[i] = on;
      if (!on) {
        if (g.rotation.x || g.rotation.z) g.rotation.set(0, 0, 0);
        return;
      }
      if (!g.userData.loose) SPEED.free(g), (g.userData.loose = true);
      // τρέμει κατά κύματα: δύο δευτερόλεπτα ησυχία, ένα τρέμουλο που ανεβαίνει και σβήνει
      const c = (t * 0.42 + i * 0.37) % 1,
        e = c < 0.55 ? Math.sin((Math.PI * c) / 0.55) : 0,
        n = clamp((NEAR - d) / 2, 0, 1),
        s = breath[k++];
      g.rotation.set(Math.sin(t * 41) * 0.045 * e * n, 0, Math.sin(t * 33 + 1) * 0.06 * e * n);
      if (!s) return;
      V.subVectors(cam.position, g.position).normalize().multiplyScalar(1.3); // μπροστά από τα διπλανά κουτιά, όχι μέσα τους
      s.visible = true;
      s.position.set(g.position.x + V.x, 0.6 + 0.1 * e + V.y, g.position.z + V.z);
      s.scale.set(1.9 + 0.9 * e, 1.7 + 1.1 * e, 1);
      s.material.opacity = n * (0.35 + 0.6 * e);
      if (wh <= 0 && e > 0 && c < 0.12 && hush <= 0 && !TLK.on) {
        wh = 2.2;
        cam.getWorldDirection(V);
        const l = Math.hypot(V.x, V.z) || 1,
          side = ((g.position.x - PL.x) * -V.z + (g.position.z - PL.z) * V.x) / (l * Math.max(d, 0.5));
        VOICE.play("whisper", 0.08 + 0.3 * n * (1 - d / NEAR), clamp(side, -1, 1) * 0.8);
      }
    });
    for (; k < 2; k++) breath[k].visible = false;
  }

  // ---- Ο Στρατηγός πηγαίνει στο καταραμένο δώρο ----
  const spot = (i) => {
    const g = gifts[i].position,
      d = Math.hypot(g.x - TX, g.z - TZ);
    return new THREE.Vector3(TX + ((g.x - TX) / d) * 4.9, 0, TZ + ((g.z - TZ) / d) * 4.9);
  };
  const cursed = () => (TK.s > 11 ? [] : [0, 1, 2, 3, 4].filter((i) => CU[i] && gifts[i].visible));
  // μόλις μπει: true αν κάποιο δώρο τον τραβά (αν άκουσε κάτι, πάει πρώτα εκεί)
  POLE.lure = () => {
    const L = cursed();
    POLE.to = L.length ? L[Math.floor(Math.random() * L.length)] : -1;
    if (POLE.to >= 0) tm += 4;
    return POLE.to >= 0;
  };
  // Όσο είναι μέσα. 0: συνεχίζει κανονικά, 1: περπατά με δική μας εντολή, 2: στέκεται
  POLE.hold = (dt) => {
    if (POLE.fake) return stand(dt);
    if (POLE.look > 0) {
      POLE.look -= dt;
      const g = gifts[POLE.li].position;
      santa.rotation.y += ad(santa.rotation.y, Math.atan2(g.x - santa.position.x, g.z - santa.position.z)) * Math.min(1, dt * 4);
      if (AL || !gifts[POLE.li].visible) POLE.look = 0;
      return 2;
    }
    if (POLE.to < 0) return 0;
    if (!gifts[POLE.to].visible) {
      POLE.to = -1; // το πήρε ο παίκτης
      if (POLE.al === AL) AL = null;
      return 0;
    }
    if (!AL) AL = POLE.al = spot(POLE.to);
    if (AL !== POLE.al) return 0;
    if (Math.hypot(AL.x - santa.position.x, AL.z - santa.position.z) < 0.6) {
      AL = null;
      POLE.li = POLE.to;
      POLE.to = -1;
      POLE.look = 2.4;
      return 2;
    }
    return 0;
  };
  // ---- Ο Στρατηγός χωρίς ρολόι ----
  let other = -1, // αν ξαναμπεί αμέσως, από ποια πόρτα
    night = "",
    used = false; // η ψεύτικη έξοδος αυτής της νύχτας
  const wild = () => dif > 1 && TK.s !== 12 && TK.s !== 13; // όταν ο παίκτης περιμένει κρυμμένος, κρατά τον παλιό ρυθμό
  POLE.side = () => {
    const i = other < 0 ? (Math.random() < 0.5 ? 0 : 1) : other;
    other = -1;
    return i;
  };
  // Έφυγε στ' αλήθεια: κλείνει η πόρτα. Επιστρέφει σε πόσα δευτερόλεπτα θα ξανανοίξει κάποια.
  POLE.rest = () => {
    const v = Math.max(0.12, 1 - Math.hypot(santa.position.x - PL.x, santa.position.z - PL.z) / 34);
    snd(92, 0.38, "square", 0.3 * v, -48);
    noise(0.16, 0.34 * v);
    const old = (8 + Math.random() * 5) / DM(),
      r = Math.random();
    if (!wild()) return old;
    if (r < 0.26 && !POLE.quick) {
      POLE.quick = true; // ποτέ δύο φορές στη σειρά
      other = door === D[0] ? 1 : 0;
      return 2.2 + Math.random() * 1.6;
    }
    POLE.quick = false;
    return r < 0.58 ? old : 24 + Math.random() * 30;
  };
  const eyes = [-1, 1].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff2408, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.visible = false;
    scene.add(s);
    return s;
  });
  let head = null;
  // Φτάνοντας στην πόρτα: αυτή τη φορά θα μείνει;
  POLE.eyes = eyes;
  POLE.stays = () => {
    if (used || !wild() || Math.abs(santa.position.x) < 12.2 || Math.abs(santa.position.x) > 13.6) return false;
    if (POLE.ask === undefined) POLE.ask = Math.random() < 0.55;
    if (!POLE.ask) return false;
    used = true;
    const s = Math.sign(door[0]);
    POLE.fake = { x: s * 12.9, z: door[1] - 2, t: 9 + Math.random() * 4 }; // δίπλα στην πόρτα, όχι μπροστά της
    st = "in";
    tm = 40;
    AL = null;
    return true;
  };
  function stand(dt) {
    const f = POLE.fake,
      p = santa.position;
    if (AL || (f.t -= dt) <= 0) {
      POLE.fake = null; // άκουσε κάτι, ή φεύγει κανονικά
      tm = AL ? 10 : 0;
      return 0;
    }
    // ακίνητος βλέπει μόνο ως τα 11 μέτρα· πιο μακριά, όποιος δεν τον πρόσεξε έχει χρόνο να γυρίσει πίσω
    if (Math.hypot(PL.x - p.x, PL.z - p.z) > 11) seen = Math.max(0, seen - 2 * dt);
    if (!f.on) {
      if (!stp(f.x, f.z, 1.7, dt)) return 1;
      f.on = true;
    }
    santa.rotation.y += ad(santa.rotation.y, Math.atan2(TX - p.x, TZ + 9 - p.z)) * Math.min(1, dt * 2.5);
    return 2;
  }
  function glare() {
    const on = !!POLE.fake && santa.visible;
    if (on && !head) {
      const n = NPC.list.find((q) => q.g === santa);
      head = n && n.bones && n.bones.Head;
    }
    if (on) {
      head ? head.getWorldPosition(V) : V.set(santa.position.x, 1.75, santa.position.z);
      V.y += 0.06;
    }
    eyes.forEach((e, i) => {
      e.visible = on;
      if (!on) return;
      const a = santa.rotation.y,
        far = V.distanceTo(cam.position), // λίγο μεγαλύτερα από μακριά, για να ξεχωρίζουν μέσα στην ομίχλη
        s = (i ? 1 : -1) * (0.05 + 0.006 * far);
      e.position.set(V.x + Math.sin(a) * 0.26 + Math.cos(a) * s, V.y, V.z + Math.cos(a) * 0.26 - Math.sin(a) * s);
      const k = clamp(0.075 * far, 0.45, 1.5) * (1 + 0.1 * Math.sin(t * 2));
      e.scale.set(k, k * 0.6, 1);
    });
  }

  // ---- Μικρά πρόσωπα ----
  // Μετά από ένα, τα επόμενα περιμένουν ένα με δύο λεπτά· έτσι μένουν περίπου το ένα τρίτο. Δεν αγγίζει τα τέρατα της
  // αίθουσας, την κατάρα, ούτε το μεγάλο χτύπημα (js/08d-shock.js).
  let faceAt = 0,
    pass = false;
  POLE.face = () => {
    if (pass || INT.on || (lvl === "down" && PL.x < -15.5 && !PRI.on)) return true;
    const n = performance.now();
    if (n < faceAt) return false;
    faceAt = n + 70000 + Math.random() * 45000;
    return true;
  };
  const curse0 = curse;
  curse = function () {
    pass = true;
    try {
      return curse0.apply(this, arguments);
    } finally {
      pass = false;
    }
  };

  // ---- Κελί: η πρώτη μπάρα ----
  // cell: 0 τίποτα, 1 πρώτη επιθεώρηση, 2 η δεύτερη, πιο σύντομη (εκεί δεν ισιώνει ποτέ την μπάρα, άρα δεν εγκλωβίζει)
  POLE.cell = POLE.tries = 0;
  POLE.B = [-2.5, -201.14];
  POLE.hides = () => Math.abs(PL.z - POLE.B[1]) < 0.6 && PL.x > -3.05 && PL.x < -1.9;
  POLE.warn = () => [0, 3.2, 2][POLE.cell]; // τα βήματα ακούγονται πριν φανεί
  const straighten = () => (PRI.bb = 0); // το φύλλο της πόρτας ζωγραφίζεται από το PRI.bb (js/17-prison-build.js)
  POLE.crack = () => {
    POLE.cell = ++POLE.tries > 1 ? 2 : 1;
    POLE.stop = 0;
    PRI.vt = 0;
    if (PRI.gtk) {
      // ο Στρατηγός απέναντι σωπαίνει και συνεχίζει μετά από εκεί που έμεινε (όπως στο prSanta)
      PRI.gsL = PRI.gb + TLK.i;
      TLK.on = PRI.gtk = false;
      $("idlg").style.display = "none";
      PRI.gt = 3;
    }
  };
  // Έφτασε μπροστά στο κελί. Κοιτάζει μια στιγμή (ο παίκτης προλαβαίνει ακόμη), και μετά κρίνει.
  POLE.stare = (dt) => {
    if (!POLE.cell || PRI.free) return false;
    walk(santa, 0, 0);
    santa.rotation.y += ad(santa.rotation.y, -Math.PI / 2) * Math.min(1, dt * 5);
    if ((POLE.stop += dt) < (POLE.cell === 2 ? 0.6 : 0.9)) return true;
    POLE.saw = !POLE.hides() && POLE.cell === 1;
    POLE.stop = 0;
    if (POLE.cell === 1 && !POLE.saw) {
      POLE.cell = 3; // την έκρυψε: μιλά όπως σε κάθε επιθεώρηση
      return false;
    }
    PRI.vph = 2;
    return true;
  };
  POLE.bar = (dt) => {
    if (POLE.cell !== 1 && POLE.cell !== 2) return;
    const was = POLE.stop;
    POLE.stop += dt;
    if (POLE.saw) {
      santa.position.x += (-1.25 - santa.position.x) * Math.min(1, dt * 3);
      if (was < 1.3 && POLE.stop >= 1.3) {
        straighten();
        snd(150, 0.6, "sawtooth", 0.35, 90);
        noise(0.35, 0.4);
        say("He bends it back. Break a bar again, and hide it.", 3000);
      }
    }
    if (POLE.stop > (POLE.saw ? 2.6 : 0.9)) {
      PRI.vph = 3;
      PRI.vs = 0;
      prEye(null);
    }
  };
  const start0 = startPrison;
  startPrison = function () {
    POLE.cell = POLE.tries = 0;
    straighten();
    return start0.apply(this, arguments);
  };
  let step = 0;
  function cell(dt) {
    if (!PRI.on || !POLE.cell) {
      // ανάμεσα στην πρώτη και στη δεύτερη μπάρα δεν ξαναέρχεται επιθεώρηση
      if (PRI.on && PRI.bb === 1 && !PRI.free && PRI.vph === 0) PRI.vt = Math.max(PRI.vt, 5);
      return;
    }
    if (PRI.vph === 5) {
      if ((step -= dt) <= 0) {
        step = 0.65;
        snd(45, 0.25, "square", Math.min(0.4, 0.14 + 0.07 * PRI.vs), 0);
      }
    } else if (PRI.vph === 3) santa.position.x += (0 - santa.position.x) * Math.min(1, dt * 3);
    else if (PRI.vph === 6) {
      POLE.cell = 0;
      santa.position.x = 0;
      PRI.vt = 40 + Math.random() * 8; // χρόνος για τη δεύτερη μπάρα και το κλειδί
      return;
    }
    // αχνή κόκκινη λάμψη στη λυγισμένη μπάρα, όσο δεν την κρύβει
    const s = breath[0];
    s.visible = PRI.bb === 1 && PRI.vph !== 3 && !POLE.hides();
    s.position.set(-2.15, 1.5, POLE.B[1]);
    s.scale.set(1.2, 2.4, 1);
    s.material.opacity = 0.75 + 0.15 * Math.sin(t * 4);
  }
  POLE.tick = (dt) => {
    if (state !== "play") return;
    signs(dt);
    cell(dt);
    if (st !== "in") POLE.to = -1, (POLE.look = 0), (POLE.fake = null);
    if (st !== "out") POLE.first = false;
    if (st === "enter") POLE.ask = undefined;
    glare();
    // καινούργια νύχτα: ξανά μία ψεύτικη έξοδος, και η πρώτη του είσοδος όχι πια πάντα στα 6 δευτερόλεπτα
    const k = dif + "/" + tStart;
    if (k !== night) {
      night = k;
      used = POLE.quick = false;
      other = -1;
      POLE.ask = undefined;
      POLE.first = false;
      if (st === "out" && tm > 4 && tm <= 6) {
        if (wild()) tm = 6 + Math.random() * 14;
        // πρώτη νύχτα: 20 δευτερόλεπτα ησυχίας, και καμία κραυγή δεν τον φέρνει νωρίτερα (Πέτρος, 30/12). Μετά ο παλιός ρυθμός
        else if (dif === 1 && TK.s !== 12 && TK.s !== 13) (tm = POLE.FIRST), (POLE.first = true);
      }
    }
  };
})();
