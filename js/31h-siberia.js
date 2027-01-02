// Σιβηρία: ο κανόνας της σήραγγας, οι επιβάτες, ο ελεγκτής, ο χρόνος, και ο σκηνοθέτης της πίστας. Δένει με το FEAR.add (js/31b-scares.js).
//
// Η ΣΗΡΑΓΓΑ (tunnel). Τέσσερα δευτερόλεπτα πριν: σφύριγμα, η πινακίδα πάνω από τις πόρτες ανάβει, και ένας κύκλος στην οθόνη αδειάζει.
// Πέντε δευτερόλεπτα σκοτάδι. Οι επιβάτες κινούνται μόνο τότε, και πάνε εκεί που στεκόσουν όταν έσβησε το φως. Όταν ξανανάψει, όποιον
// φτάνουν τον κρατούν. Σώζεσαι σε κουπέ, σκυφτός ανάμεσα στα καθίσματα, ή αν έχεις φύγει μακριά τους. Έξω (οροφή, σκαλοπάτι): σκυφτός.
// Ο ΧΡΟΝΟΣ. Κάθε κεφάλαιο έχει δικό του (mechanic.chapter). Κανένας αριθμός: δώδεκα λαμπάκια ως τη σπασμένη γέφυρα, σε κάθε πόρτα και ψηλά.
// Ο ΕΛΕΓΚΤΗΣ. Πρώτα ακούγεται η τρυπητήρα του, μετά φαίνεται το φανάρι, μετά εκείνος. Σε βλέπει μόνο μπροστά του και μόνο αν δεν κρύβεσαι.
// Σώματα και ήχοι: js/31i-beings.js, js/31i-sounds.js. Αν λείπουν, παίζεται με σκούρες φιγούρες και τους ήχους της Γροιλανδίας.
SIB.body = (g) => ((SIB.foe = g), null);

FEAR.add(
  "siberia",
  {
    tun: { hit: 0.22, reach: 1.35, gap: [23, 30], pace: 0.62 },
    boss: { walk: 1.35, rush: 2.9, see: 7.5, hit: 0.24, click: 1.5 },
    hole: 0.22,
    sky: {
      cars: { moon: 0.7, light: 1.25, fog: 0.02, amb: 0.15, veil: 1, col: 0x0a1222 },
      under: { moon: 0.8, light: 1.2, fog: 0.026, amb: 0.14, veil: 1, col: 0x0a1426 },
      roof: { moon: 1.25, light: 1.3, fog: 0.033, amb: 0.3, veil: 0.8, col: 0x33465f },
      engine: { moon: 0.9, light: 1.3, fog: 0.02, amb: 0.24, veil: 0.7, col: 0x22324a },
    },
    run: { speed: 4.05, far: 9, fast: 5.0, close: 4, slow: 3.3, hit: 0.24, rest: 2.6, lead: 2.4, easier: 0.8, way: { cab: [[-2.75, -28.6], [2.75, -28.6]], left: [[-2.75, -62.4]], right: [[2.75, -62.4]] } },
  },
  (A) => {
    const { F, after, once, dim, hide, put, X, Z, hyp, U, of } = A,
      OZ = 400,
      PI = Math.PI,
      SH = SIB.ship,
      W = SIB.world,
      ss = (a, b, v) => {
        const k = clamp((v - a) / (b - a), 0, 1);
        return k * k * (3 - 2 * k);
      },
      mix = (a, b, k) => a + (b - a) * k,
      here = () => (LVL.here ? LVL.here.id : ""),
      area = () => (LVL.here ? LVL.here.area : "cars"),
      CELL = /^[cd]\d$/,
      low = () => Math.max(crouchAmt, QUAD.low || 0) > 0.5,
      foe = () => LVL.foes[0],
      parts = (i) => (LVL.objs[i] ? LVL.objs[i].pts.filter((p) => p.got).length : 0),
      held = (i) => (LVL.objs[i] ? LVL.objs[i].pts[0].h || 0 : 0);
    let G = {}, // ό,τι αλλάζει σε αυτό το παιχνίδι
      FX = null,
      np0 = null,
      R = null, // οι επιβάτες
      B = null, // το σώμα του ελεγκτή
      LP = {}; // ήχοι που κρατούν
    SIB.state = () => G; // για τις δοκιμές

    // ---- Ήχοι ----
    const OLD = { punch: "clang", whistle: "cry", tunnelIn: "gust", tunnelOut: "gust", doorSlide: "scrape", wind: "gust", brake: "scrape", steamOut: "hiss", coal: "crunch", latch: "clang", breathAll: "breath", boots: "crunch" },
      nine = () => typeof SND9 !== "undefined";
    // danger: φαίνεται και στην άκρη της οθόνης, από τη μεριά που ήρθε
    const snd9 = (k, v, x, z, danger) => {
      if (!nine()) return A.play(OLD[k] || k, v, x === undefined ? A.px : x, z === undefined ? A.pz : z, danger);
      SND9.play(k, v, x, z, danger);
      if (!danger) return;
      if (x === undefined) return void ((A.side[0].to = A.side[1].to = 0.45), (F.cue = F.t), F.heard++);
      const dx = x - A.px,
        dz = z - A.pz,
        r = hyp(dx, dz) || 1,
        fx = Math.sin(camYaw),
        fz = Math.cos(camYaw),
        pan = (dx * -fz + dz * fx) / r,
        back = (dx * fx + dz * fz) / r < -0.75,
        q = clamp(v * (1 - r / 30) * 1.4, 0.14, 0.8);
      if (pan > 0.12 || back) A.side[1].to = Math.max(A.side[1].to, q);
      if (pan < -0.12 || back) A.side[0].to = Math.max(A.side[0].to, q);
      F.cue = F.t;
      F.heard++;
    };
    const loop = (k, v, r, x, z) => {
      if (!nine() || (!v && !LP[k])) return;
      const l = LP[k] || (LP[k] = SND9.loop(k));
      l.vol(v);
      if (r) l.rate(r);
      if (x !== undefined) l.at(x, z);
    };

    // ---- Ενδείξεις: η διαδρομή, και ο κύκλος της σήραγγας ----
    const svg = (p) => "<svg class=\"ic\" viewBox=\"0 0 64 64\"><path fill=\"currentColor\" d=\"" + p + "\"/></svg>",
      TUN = svg("M6 58V30a26 26 0 0 1 52 0v28H46V31a14 14 0 0 0-28 0v27zM27 40h3v18h-4zM34 40h3l1 18h-4z"),
      ARM = svg("M4 8h56v10H4zM8 18h7v42H8zM49 18h7v42h-7zM26 18h12v9H26z"),
      BRG = svg("M2 26h22v8H2zM44 26h18v8H44zM6 34h5v24H6zM17 34h5v17h-5zM46 34h5v17h-5zM55 34h5v24h-5zM26 36l9 11-4 4-9-11z");
    const el = document.createElement("div");
    el.id = "lvTun";
    el.innerHTML = "<i></i><b></b><s></s><s></s><s></s>";
    document.body.appendChild(el);
    const rt = document.createElement("div");
    rt.id = "lvRoute";
    rt.innerHTML = "<b></b>".repeat(12) + BRG;
    document.body.appendChild(rt);
    const TEACH = {
      in: [["🧎", 1], ["🚪", 1], ["🧍", 0]],
      out: [["🧎", 1], ["🧍", 0]],
      hole: [["⤴", 1], ["🏃", 0]],
      boss: [["🚪", 1], ["🧎", 1], ["🧍", 0]],
    };
    const teach = (k, t) => {
      if (G.tk === k && G.teach > 0) return;
      G.tk = k;
      G.teach = t || 6;
      const L = TEACH[k];
      for (let i = 0; i < 3; i++) {
        const s = el.children[2 + i],
          q = L[i];
        s.style.display = q ? "" : "none";
        if (!q) continue;
        s.className = q[1] ? "y" : "";
        s.innerHTML = ICONS.html(q[0]) + "<u>" + ICONS.html(q[1] ? "✓" : "✕") + "</u>";
      }
    };
    let shown = "",
      icon = "",
      kp = -1,
      lit = -1;
    const hud9 = (dt) => {
      G.teach = Math.max(0, (G.teach || 0) - dt);
      const T = G.tun,
        on = T && !LVL.outro && (T.ph === "warn" || T.ph === "dark"),
        c = (on ? "on" + (safe() ? " safe" : T.ph === "dark" || T.t > 2.4 ? " bad" : "") : "") + (G.teach > 0 ? " teach" : "");
      if (c !== shown) el.className = shown = c;
      if (on) {
        const ic = T.arm ? ARM : TUN,
          k = T.ph === "warn" ? 1 - T.t / A.d.mechanic.warn : T.arm ? 0 : 1 - T.t / A.d.mechanic.dark,
          p = Math.round(k * 60) / 60;
        if (ic !== icon) el.children[1].innerHTML = icon = ic;
        if (p !== kp) el.children[0].style.setProperty("--k", (kp = p) * 360 + "deg");
      }
      const n = LVL.outro || A.run ? 0 : G.left > 0 ? Math.max(1, Math.ceil((12 * G.left) / G.full)) : 0;
      if (n !== lit) {
        const was = lit;
        lit = n;
        for (let i = 0; i < 12; i++) rt.children[i].className = i >= 12 - n ? "on" : "";
        rt.className = n ? "on" + (n < 4 ? " bad" : "") : "";
        if (SH.route) SH.route(n);
        if (was > n && n === 3) snd9("whistle", 0.8, undefined, undefined, true);
      }
    };

    // ---- Ποιος είναι ασφαλής ----
    const hidden = () => CELL.test(here()) || (low() && A.d.hides.some((q) => hyp(q.x - A.px, q.z - A.pz) < 0.95)),
      outside = () => here() === "step" || area() === "roof",
      safe = () => {
        if (outside()) return low();
        if (hidden() || !group(mine()).length) return true;
        // όσο έρχεται: μόνο η κρυψώνα. Στο σκοτάδι: και όποιος έφυγε μακριά από εκεί που πάνε
        return G.tun && G.tun.ph === "dark" && !!G.near && !G.near.some((r) => hyp(r.tx - A.px, r.tz - A.pz) < 1.75);
      };

    // ---- Οι επιβάτες ----
    // Οκτώ για επιβατικό, τραπεζαρία και δεύτερη κλινάμαξα (όποιο φαίνεται), τρεις μόνιμοι στον διάδρομο της πρώτης.
    const HALL = [[2.24, 56.9, PI / 2], [2.24, 62.1, PI / 2], [2.24, 67.1, PI / 2]];
    const people = () => {
      if (R) return;
      R = [];
      for (let i = 0; i < 11; i++) {
        const b = SIB.rider(i % 8);
        b.g.traverse((o) => (o.userData.dyn = true));
        b.g.visible = false;
        LVL.grp.add(b.g);
        R.push({ b, g: b.g, i, x: 0, z: 0, ry: 0, p: "" });
      }
      B = SIB.boss();
      B.g.traverse((o) => (o.userData.dyn = true));
      B.g.visible = false;
      LVL.grp.add(B.g);
      SIB.riders = R;
      SIB.conductor = B;
    };
    const pose = (r, p, s) => {
      if (r.p === p) return;
      r.p = p;
      r.b.pose(p, s);
      if (s) r.live = Math.max(r.live || 0, s + 0.1);
    };
    const place = (r, x, z, ry, p) => ((r.x = x), (r.z = z), (r.ry = ry), r.g.position.set(x, 0, z), (r.g.rotation.y = ry), pose(r, p));
    const stare = (r, x, z, slow) => {
      r.lx = x;
      r.lz = z;
      r.b.look(x, z, slow);
      if (slow) r.live = Math.max(r.live || 0, 1.4);
    };
    // όποιος στέκεται γυρίζει ολόκληρος· όποιος κάθεται, μόνο το κεφάλι
    const turn = (r) => {
      const a = Math.atan2(A.px - r.x, A.pz - r.z);
      if (r.p !== "sit" && r.p !== "sitTurn") (r.ry = r.g.rotation.y = a), r.b.look && r.b.look();
      else stare(r, A.px, A.pz);
    };
    // φέρνει τους οκτώ στο βαγόνι c, όπως τους είχε αφήσει
    const board = (c) => {
      if (G.car === c) return;
      if (G.car) G.keep[G.car] = R.slice(0, 8).map((r) => [r.x, r.z, r.ry, r.p, r.on, r.lx, r.lz]);
      G.car = c;
      const K = G.keep[c];
      for (let i = 0; i < 8; i++) {
        const r = R[i],
          s = K ? K[i] : SIB.SEAT[c] && SIB.SEAT[c][i];
        r.on = K ? s[4] : !!s;
        r.p = "";
        if (!r.on) continue;
        r.b.look();
        place(r, s[0], s[1], s[2], K ? s[3] : "sit");
        if (K && s[5] !== undefined) stare(r, s[5], s[6]);
        else r.lx = undefined;
      }
      eight = R.slice(0, 8).filter((r) => r.on);
      hall = R.slice(8);
    };
    // όσοι είναι στο βαγόνι c· η λίστα φτιάχνεται μόνο όταν αλλάζουν βαγόνι
    const NONE = [];
    let eight = NONE,
      hall = NONE;
    const group = (c) => (c === "hall" ? hall : c && G.car === c ? eight : NONE);
    // σε ποιο βαγόνι με επιβάτες βρίσκεται ο παίκτης
    const MINE = { coach: "coach", corr: "hall", dining: "dining", corr2: "under", c1: "hall", c2: "hall", c3: "hall", c4: "hall", d1: "under", d2: "under", d3: "under", d4: "under" },
      mine = () => MINE[here()] || "";
    // ποια βαγόνια φαίνονται από κάθε χώρο
    const VIEW = { van: ["van", "coach"], g1: ["van", "coach"], coach: ["coach", "van", "sleep"], g2: ["coach", "sleep"], g3: ["sleep", "dining"], dining: ["dining", "sleep", "galley"], step: ["dining"], g4: ["dining", "galley"], galley: ["dining", "galley"], back: ["sleep", "coach"], front: ["sleep", "dining"] };
    const crowd = (dt) => {
      const h = here(),
        a = area();
      if (a === "under") board("under");
      else if (a === "cars") {
        if (h === "van" || h === "g1" || h === "coach") board("coach");
        else if (h === "g3" || h === "dining" || h === "step" || h === "g4" || h === "galley") board("dining");
        else if (h === "corr" && A.pz < 57) board("dining");
        else if (h === "corr" && A.pz > 67) board("coach");
      }
      const c = SH.car,
        v = a !== "cars" ? NONE : VIEW[h] || (A.pz > 62 ? VIEW.back : VIEW.front);
      if (c) for (const k in c) c[k].visible = v.includes(k);
      const sx = Math.sin(camYaw),
        sz = Math.cos(camYaw);
      if (a === "engine" && !LVL.outro) {
        const E = SH.eng;
        E.mail.visible = h === "mail" || ((h === "g5" || h === "tender") && sz > -0.72); // πίσω του ή μπροστά του, ποτέ και τα δύο μαζί
        E.tender.visible = !(G.cold > 0) && h !== "left" && h !== "right" && h !== "nose";
        E.loco.visible = h !== "mail" && !((h === "g5" || h === "tender") && sz > 0.72);
        E.cabin.visible = E.loco.visible && h !== "nose" && ((h !== "g5" && h !== "tender") || Math.abs(SH.cabDoor.rotation.y) > 0.004);
      }
      W.inside(a === "under" || h === "mail" || h === "cab" || (a === "cars" && h !== "step"));
      R.forEach((r, i) => {
        // μόνο όποιος φαίνεται: στο βαγόνι του, ως 13 μέτρα, και όχι πίσω από την κάμερα
        let on = i > 7 ? a === "cars" && v.includes("sleep") : r.on && (a === "under" ? G.car === "under" : a === "cars" && v.includes(G.car));
        if (on) {
          const x = r.g.position.x - A.px,
            z = r.g.position.z - A.pz;
          on = x * x + z * z < 170 && x * sx + z * sz > -4.2;
        }
        if (!r.show && r.g.visible !== on) r.g.visible = on;
        if (r.live > 0) (r.live -= dt), on && r.b.tick(dt);
      });
    };

    // ---- Η σήραγγα ----
    const begin = (o) => {
      G.tun = Object.assign({ ph: "warn", t: 0, z: A.pz, hit: false }, o);
      G.near = null;
      snd9("whistle", 1, undefined, undefined, true);
      W.tl.material.opacity = 0.95;
      F.log.push([+F.t.toFixed(2), o && o.arm ? "arm" : "tunnel"]);
    };
    // διαλέγει ποιοι θα έρθουν και πού θα σταθούν: γύρω από το σημείο όπου ήταν ο παίκτης όταν έσβησε το φως
    const plan = (T) => {
      const c = mine(),
        L = group(c),
        hx = A.px,
        hz = A.pz;
      T.car = c;
      G.near = [];
      if (!L.length) return;
      const n = Math.min(3, 1 + (G.seen[c] || 0)),
        C = [],
        far = (p, r) => hyp(p[0] - hx, p[1] - hz) * 4 + hyp(p[0] - r.x, p[1] - r.z); // πρώτα όσο πιο κοντά του, μετά από τη μεριά που έρχεται
      G.seen[c] = (G.seen[c] || 0) + 1;
      for (let k = 0; k < 16; k++)
        for (const d of [1.12, 1.3, 1.6]) {
          const a = (k / 16) * 2 * PI,
            x = hx + Math.sin(a) * d,
            z = hz + Math.cos(a) * d;
          if (LVL.walk(x, z, 0.24) && A.room(x, z) && !CELL.test(A.room(x, z).id)) C.push([x, z]);
        }
      // ποτέ στην πόρτα ενός κουπέ: όποιος κρύφτηκε πρέπει να μπορεί να βγει
      L.slice()
        .sort((p, q) => hyp(p.x - hx, p.z - hz) - hyp(q.x - hx, q.z - hz))
        .slice(0, n)
        .forEach((r) => {
          const P = C.filter((q) => G.near.every((e) => hyp(e.tx - q[0], e.tz - q[1]) > 0.75)).sort((p, q) => far(p, r) - far(q, r))[0];
          if (!P) return;
          Object.assign(r, { x0: r.x, z0: r.z, tx: P[0], tz: P[1] });
          G.near.push(r);
        });
      // οι άλλοι: ένας αλλάζει θέση, ένας σηκώνεται, όλοι γυρίζουν το κεφάλι
      T.rest = L.filter((r) => !G.near.includes(r));
    };
    const steps = (T, k) => {
      const E = [0, 0.34, 0.68, 1][k];
      (G.near || []).forEach((r, i) => {
        const x = mix(r.x0, r.tx, E),
          z = mix(r.z0, r.tz, E);
        place(r, x, z, Math.atan2(A.px - x, A.pz - z), k === 3 ? "reach" : i % 2 ? "walk" : "stand");
        r.b.look();
        snd9("boots", 0.5, x, z, k > 1);
      });
      if (k !== 1 || !T.rest) return;
      T.rest.forEach((r, i) => {
        if (i === 1 && T.car !== "hall" && r.p === "sit") {
          const x = clamp(r.x, -0.98, 0.98);
          if (LVL.walk(x, r.z, 0.2)) place(r, x, r.z, r.ry, "stand");
        }
        if (r.p === "sit") pose(r, "sitTurn");
        turn(r);
      });
    };
    const grab = (r) => {
      const v = A.S.tun.hit;
      if (POW.safe(r.g)) return;
      pose(r, "reach");
      turn(r);
      if (!G.spared) {
        // η πρώτη φορά δεν κοστίζει: μόνο το χέρι στον ώμο, και οι εικόνες ξανά
        G.spared = true;
        snd9("breathAll", 1, r.x, r.z, true);
        teach("in", 7);
        LVL.lock = 0.5;
        return F.log.push([+F.t.toFixed(2), "spare"]);
      }
      LVL.lock = 0.6;
      hurt = Math.min(1, hurt + POW.hp(v));
      if (hurt >= 0.999) CAUGHT.by(r.g);
      F.log.push([+F.t.toFixed(2), "hit"]);
      A.play("cry", 0.9, r.x, r.z, true);
      G.nextT = Math.max(G.nextT, 30);
    };
    // κάτι πέρασε χαμηλά πάνω από την οροφή και τον βρήκε όρθιο
    const bump = () => {
      const T = G.tun;
      if (T.hit || jy > 1.2) return;
      T.hit = true;
      teach("out", 7);
      if (!G.ducked) return (G.ducked = true), snd9("tunnelIn", 1, A.px, A.pz, true), (LVL.lock = 0.4), F.log.push([+F.t.toFixed(2), "spare"]);
      hurt = Math.min(1, hurt + POW.hp(A.S.tun.hit));
      LVL.lock = 0.7;
      F.log.push([+F.t.toFixed(2), "hit"]);
      A.play("cry", 0.9, A.px, A.pz - 1, true);
    };
    const tunnel = (dt) => {
      const T = G.tun,
        M = A.d.mechanic;
      // πινακίδα πάνω από τις πόρτες: αναπνέει αργά, δεν αναβοσβήνει
      const s = T && T.ph === "warn" ? 0.75 + 0.45 * Math.sin(T.t * 4.2 - 1.5) : T && T.ph === "dark" ? 0.5 : 0.16;
      G.sg = mix(G.sg === undefined ? 0.16 : G.sg, s, Math.min(1, dt * 7));
      SH.tunM.color.setScalar(G.sg);
      if (!T) return void (G.dk = Math.max(0, (G.dk || 0) - dt * 2));
      T.t += dt;
      const v = W.v,
        o = T.arm ? W.arm : W.tun;
      if (T.ph === "warn") {
        W.put(o, T.z - v * (M.warn - T.t));
        if (T.t >= M.warn) {
          T.ph = "dark";
          T.t = 0;
          T.k = 0;
          if (T.arm) snd9("tunnelIn", 0.5, A.px, A.pz);
          else {
            snd9("tunnelIn", 0.9, A.px, A.pz, outside());
            dim(() => true, 0, 0.3);
            if (T.lesson) T.step = 0;
            else plan(T);
          }
        }
        return;
      }
      if (T.ph === "dark") {
        W.put(o, T.z + v * T.t);
        if (T.arm) {
          if (T.t < 0.35 && outside() && !low()) bump();
          if (T.t > 0.6) (T.ph = "end"), (T.t = 0);
          return;
        }
        G.dk = Math.min(1, (G.dk || 0) + dt * 3.4);
        if (outside() && !low() && T.t > 0.1 && T.t < M.dark - 0.3) bump();
        for (let k = 1; k < 4; k++) if (T.k < k && T.t > 0.7 + k * 1.05) (T.k = k), T.lesson ? lesson(k) : steps(T, k);
        if (T.t >= M.dark) {
          T.ph = "end";
          T.t = 0;
          G.lights = null;
          lamps(0.45);
          snd9("tunnelOut", 0.7, A.px, A.pz);
          if (!T.lesson && T.car) after(0.25, () => snd9("breathAll", 0.5, A.px, A.pz));
          const r = !T.lesson && !hidden() && !outside() && !LVL.ride && (G.near || []).map((q) => [hyp(q.x - A.px, q.z - A.pz), q]).sort((a, b) => a[0] - b[0])[0];
          if (r && r[0] < A.S.tun.reach && A.clear(r[1].x, r[1].z, A.px, A.pz, 0.02)) grab(r[1]);
          else (G.near || []).forEach((q) => (pose(q, hyp(q.x - A.px, q.z - A.pz) < 2 ? "lean" : "stand"), turn(q)));
        }
        return;
      }
      // τέλος: το στόμιο φεύγει πίσω
      if (T.arm) W.put(o, T.z + v * (0.6 + T.t));
      else W.put(o, T.z + v * (M.dark + T.t));
      G.dk = Math.max(0, (G.dk || 0) - dt * 2.2);
      if (T.t > 2.5) W.put(o, null), (G.tun = null), (G.nextT = Math.max(G.nextT, U(...A.S.tun.gap)));
    };
    // το πρώτο μάθημα: πίσω από τα τζάμια, εκεί που δεν σε φτάνουν
    const lesson = (k) => {
      const L = group("coach");
      if (L.length < 8) return;
      if (k === 1) L.slice(3).forEach((r) => (pose(r, "sitTurn"), stare(r, A.px, A.pz)));
      if (k === 2) place(L[1], 1.1, 91.2, 0, "stand"), place(L[2], -1.0, 91.0, 0, "stand");
      // κολλημένοι στα τζάμια, δεξιά και αριστερά από την πόρτα, κι ένας πίσω στον διάδρομο
      if (k === 3) place(L[1], 1.55, 93.45, 0, "stand"), place(L[2], -0.66, 95.1, 0, "stand"), place(L[0], 0.62, 94.9, 0, "lean"), L.forEach((r) => turn(r));
      snd9("boots", 0.5, 0, 91 - k, true);
    };

    // ---- Φώτα: πόσο ανάβει κάθε λάμπα όταν δεν έχει σήραγγα ----
    const lamps = (f) => {
      if (G.tun && G.tun.ph === "dark" && !G.tun.arm) return;
      const k = [LVL.i, G.slam ? (G.slam < 2.6 ? 1 : 2) : 0, A.run ? 1 : 0].join();
      if (k === G.lights) return;
      G.lights = k;
      dim((q) => q.r !== "mail", 1, f || 1);
      dim((q) => q.r === "mail", G.slam && G.slam < 2.6 ? 0.12 : 1, f || 1); // μέσα σκοτεινιάζει: μόνο τα τζάμια φέγγουν
    };

    // ---- Ο ελεγκτής ----
    const ba = new THREE.Vector3();
    const walkTo = (o) => {
      const q = foe();
      G.b = Object.assign({ k: 1, sp: A.S.boss.walk, ck: 0.3, rush: 0, stop: 0 }, o);
      put(q, ...o.P[0]);
      q.g.rotation.y = Math.atan2(o.P[1][0] - o.P[0][0], o.P[1][1] - o.P[0][1]);
      q.g.visible = true;
      q.cool = 0;
      B.pose("walk");
    };
    const leave = () => (hide(foe()), (G.b = null));
    const inView = (q) => {
      const x = X(q),
        z = Z(q),
        r = hyp(A.px - x, A.pz - z),
        y = q.g.rotation.y,
        bh = A.room(x, z);
      if (r > A.S.boss.see || hidden() || outside() !== !!(bh && bh.outside) || LVL.ride) return false;
      if (r > 1.3 && ((A.px - x) * Math.sin(y) + (A.pz - z) * Math.cos(y)) / r < 0.45) return false;
      return A.clear(x, z, A.px, A.pz, 0.05);
    };
    const boss = (dt) => {
      const b = G.b,
        q = foe();
      if (b && !A.run && (q.wait > 0 || (b.fled && !POW.scared))) {
        // τον έδιωξε ο ήρωας (js/34-powers.js): αυτό το πέρασμα τελείωσε
        q.wait = 0;
        leave();
      } else if (b && !A.run && POW.scared) b.fled = true;
      else if (b && !A.run) {
        const x = X(q),
          z = Z(q),
          r = hyp(A.px - x, A.pz - z);
        if (b.gone && b.gone()) return leave(), boss(dt);
        q.g.visible = true;
        if (r < 13 || b.rush) F.mood = b.rush ? "chase" : "near";
        b.ck -= dt;
        b.stop = Math.max(0, b.stop - dt);
        if (!b.mute && b.ck <= 0 && !b.rush) {
          b.ck = A.S.boss.click;
          snd9("punch", 1, x, z, true);
          // με κάθε κλικ γυρίζουν όλοι μαζί το κεφάλι προς εκείνον
          group(G.car).forEach((e) => (e.p === "sit" || e.p === "sitTurn") && hyp(e.x - x, e.z - z) < 7 && stare(e, x, z, true));
        }
        const see = !b.blind && !(q.cool > 0) && !POW.stop && inView(q);
        if (see && !b.rush) (b.rush = 1.3), snd9("latch", 0.9, x, z, true), F.log.push([+F.t.toFixed(2), "seen"]), teach("boss", 5);
        b.rush = see ? 1.3 : Math.max(0, b.rush - dt);
        let T = b.P[b.k],
          sp = b.sp;
        if (b.rush && !b.stop) {
          sp = A.S.boss.rush * GROW.ease();
          T = [A.px, A.pz];
          B.pose("run");
          q.chase = 1;
          if (r < 1.05 && jy < 1 && !POW.safe(q.g)) {
            A.hitBy(q, A.S.boss.hit);
            if (hurt >= 0.999) CAUGHT.by(B.g); // η οθόνη της ήττας θέλει το σώμα του
            B.pose("punch", 0.15);
            snd9("punch", 1, x, z, true);
            b.rush = 0;
            b.stop = 2.6;
            b.blind = true; // μία φορά σε κάθε πέρασμα
            q.cool = 7;
            LVL.lock = 0.4;
            if (b.hitEnd) return void after(1.2, leave);
          }
        } else if (b.stop) {
          // στέκεται, ακούει, σηκώνει το φανάρι
          q.chase = 0;
          B.pose(q.cool > 4 ? "punch" : "listen", 0.4);
          T = null;
        } else B.pose("walk", 0.3), (q.chase = 0);
        if (T) {
          const l = hyp(T[0] - x, T[1] - z),
            m = Math.min(l, sp * dt),
            a = Math.atan2(T[0] - x, T[1] - z),
            nx = x + ((T[0] - x) / (l || 1)) * m,
            nz = z + ((T[1] - z) / (l || 1)) * m;
          if (!b.rush || LVL.walk(nx, nz, 0.25) || LVL.doorAt(nx, nz)) put(q, nx, nz);
          q.g.rotation.y += ad(q.g.rotation.y, a) * Math.min(1, dt * 5);
          if (!b.rush && l < 0.15) {
            const w = T[2];
            b.k++;
            if (w) b.stop = w;
            if (b.k >= b.P.length) {
              if (b.loop) b.k = 0;
              else leave();
            }
          }
        }
        G.bv = T && !b.stop ? sp : 0;
      }
      // το σώμα ακολουθεί τον εχθρό της μηχανής
      const v = q.g.visible;
      if (B.g.visible !== v) B.g.visible = v;
      if (v) {
        B.g.position.set(q.g.position.x, q.g.position.y, q.g.position.z - OZ);
        B.g.rotation.y = q.g.rotation.y;
        B.walk(G.bv || 0);
        B.lantern(1);
        B.tick(dt);
        if (B.lampAt) B.lampAt(ba);
        else ba.set(X(q) + Math.sin(q.g.rotation.y) * 0.5, 1.2, Z(q) + Math.cos(q.g.rotation.y) * 0.5);
        if (ba.z > 250) ba.z -= OZ; // σε μονάδες του κόσμου
        SH.lan.position.set(ba.x, ba.y + 0.05, ba.z);
      }
      if (G.cold > 0) return void (SH.lan.position.set(0, 1.5, -3.3), SH.lan.color.setHex(0xb4c8dc), (SH.lan.intensity = 7.5 * G.cold), (SIB.M().pane.emissiveIntensity = 0.5 - 0.45 * G.cold), (SIB.M().pane.opacity = 1 - 0.7 * G.cold));
      SH.lan.color.setHex(0xffb060);
      SH.lan.intensity = mix(SH.lan.intensity, v ? 1.5 : 0, Math.min(1, dt * 6));
    };

    // ---- Κενά: ανάμεσα στις οροφές, και μια σχάρα που λείπει ----
    const holes = () => {
      if (LVL.ride || LVL.outro) return;
      const x = A.px,
        z = A.pz;
      for (const h of A.d.holes) {
        if (x < h.x0 || x > h.x1) continue;
        const d = z > h.z1 ? z - h.z1 : h.z0 - z;
        if (d > 0 && d < 3.2 && !(G.tt > 1)) (G.tt = (G.tt || 0) + 1), teach("hole", 5);
        if (z < h.z1 - 0.16 && z > h.z0 + 0.16 && jy < 0.03) {
          const s = Math.cos(camYaw) > 0.3 && !A.run ? 1 : -1; // βγαίνει από τη μεριά που πήγαινε
          LVL.ride = { kind: "hole", t: 0, x, z, s, oz: s < 0 ? h.z0 - 0.5 : h.z1 + 0.5, free: !G.slip, to: { x, z: s < 0 ? h.z0 - 0.5 : h.z1 + 0.5 } };
          G.slip = true;
          jy = vy = 0;
          F.log.push([+F.t.toFixed(2), "slip"]);
          A.play("clang", 0.9, x, z, true);
          teach("hole", 6);
          return;
        }
      }
    };
    const ride = (Q, dt) => {
      const t = Q.t,
        e = Q.oz - Q.s * 0.36; // η άκρη από όπου κρέμεται
      player.rotation.y += ad(player.rotation.y, Q.s < 0 ? PI : 0) * Math.min(1, dt * 9);
      if (t < 0.45) PL.set(Q.x, -1.5 * (t / 0.45) ** 2, mix(Q.z, e, t / 0.45) + OZ);
      else if (t < 1.2) {
        climb = true;
        PL.set(Q.x, -1.5, e + OZ);
        if (!Q.hit) {
          Q.hit = true;
          if (!Q.free) (hurt = Math.min(1, hurt + POW.hp(A.S.hole))), F.log.push([+F.t.toFixed(2), "hit"]);
          snd9("latch", 1, Q.x, Q.z, true);
        }
      } else if (t < 2.1) PL.set(Q.x, -1.5 * (1 - ss(1.2, 2.1, t)), e + OZ);
      else {
        climb = false;
        PL.set(Q.x, 0, mix(e, Q.oz, ss(2.1, 2.4, t)) + OZ);
      }
      F.step(dt, PL.x, PL.z - OZ, false);
      if (hurt >= 0.999) return (climb = false), (LVL.ride = null), PL.set(Q.x, 0, Q.oz + OZ), hud(), finish(false), false;
      if (t < 2.45) return false;
      climb = false;
      LVL.save();
      return true;
    };

    // ---- Πόρτες που συρταρώνουν μόνες τους ----
    const doors = (dt) =>
      SH.doors.forEach((m) => {
        const f = foe(),
          n = hyp(A.px - m.o.x, A.pz - m.o.z) < 1.9 || (f.g.visible && hyp(X(f) - m.o.x, Z(f) - m.o.z) < 1.3);
        if (n !== !!m.to) (m.to = n ? 1 : 0), n && snd9("doorSlide", 0.45, m.o.x, m.o.z);
        if (m.a === m.to) return;
        m.a = m.to > m.a ? Math.min(1, m.a + dt * 3.4) : Math.max(0, m.a - dt * 1.9);
        m.move(m.a * m.a * (3 - 2 * m.a));
      });

    // ---- Το ένα ξάφνιασμα: κολλημένοι απ' έξω, σε κάθε τζάμι ----
    // [x, z, προς τα πού κοιτά το τζάμι μέσα, πλάτος, ύψος, μέση]
    const GLASS = [[0, -4, 0, 1.04, 1.56, 1.13], [-1.65, -4, 0, 1.48, 1.78, 1.4], [1.65, -4, 0, 1.48, 1.78, 1.4], [-2.6, -2.6, PI / 2, 1.14, 1.05, 1.49], [2.6, -2.6, -PI / 2, 1.14, 1.05, 1.49], [-2.6, -0.3, PI / 2, 1.14, 1.05, 1.49], [2.6, -0.3, -PI / 2, 1.14, 1.05, 1.49]],
      // [τζάμι, πλάι, ύψος προσώπου, μέγεθος, γέρσιμο, καθυστέρηση, πόσο πίσω]. Οι τρεις μπροστά του γεμίζουν το τζάμι, την ίδια
      // στιγμή· οι άλλοι έρχονται λίγο μετά, από πιο μακριά και πιο αχνά
      PRESS = [[0, 0.04, 1.34, 1.95, 0.1, 0, 0], [1, 0.16, 1.5, 2.1, -0.2, 0.03, 0], [2, -0.14, 1.42, 2.0, 0.24, 0.06, 0], [3, 0.1, 1.5, 1.35, 0.16, 0.34, 0.12], [4, -0.08, 1.42, 1.3, -0.14, 0.44, 0.14], [5, -0.2, 1.5, 1.1, 0.1, 0.62, 0.35]];
    const WHO = [4, 3, 2, 0, 7, 5]; // μπροστά όσοι δείχνουν καθαρά ότι δεν έχουν πρόσωπο
    const hv = new THREE.Vector3();
    const press = (t) => {
      PRESS.forEach(([w, u, y, k, tilt, lag, back], i) => {
        const r = R[WHO[i]],
          [x, z, a] = GLASS[w];
        if (!r.show) {
          r.show = true;
          r.p = "";
          pose(r, "stand");
          r.b.look();
          // πού πέφτει το πρόσωπο σε σχέση με τα πόδια, με το πρόσωπο ψηλά: από εκεί κρεμιέται όλο το σώμα
          r.g.position.set(0, 0, 0);
          r.g.rotation.set(0.1, a, tilt, "YXZ");
          r.g.scale.setScalar(k);
          r.g.updateMatrixWorld(true);
          let head = null;
          r.g.traverse((o) => o.isBone && o.name === "Head" && (head = o));
          r.off = r.off || new THREE.Vector3();
          if (head) head.getWorldPosition(r.off), (r.off.z -= OZ), (r.off.y += 0.07 * k);
          else r.off.set(0, 1.6 * k, 0);
        }
        const q = t - lag,
          d = 0.15 * k + 0.02 + back + 0.9 * (1 - ss(0, 0.07, q)),
          dn = ss(1.7 + i * 0.09, 2.9 + i * 0.03, t);
        hv.set(x - Math.sin(a) * d + Math.cos(a) * u, y - 1.6 * dn * dn, z - Math.cos(a) * d - Math.sin(a) * u);
        r.g.position.copy(hv).sub(r.off);
        r.g.visible = q > 0 && t < 3;
      });
      FX.win.visible = true;
      FX.pm.forEach((m, i) => (m.opacity = ss(0, 0.06, t - (i < 3 ? 0 : 0.36)) * (i < 3 ? 1 : 0.55) * (1 - 0.5 * ss(2, 5 + i * 0.4, t)))); // τα σημάδια μένουν
      if (t > 0.3) once("slam2", () => A.play("knock", 0.9, -2.6, -2.6));
      if (t > 0.56) once("slam3", () => A.play("knock", 0.7, 2.6, -1));
    };
    const CON = { show: false, p: "", get g() { return B.g; }, get b() { return B; } }; // ο ελεγκτής, σαν έκτος στο τελευταίο βαγόνι
    const unpress = () => R.forEach((r) => r.show && ((r.show = false), r.g.scale.setScalar(1), r.g.rotation.set(0, 0, 0), (r.g.position.y = 0), (r.g.visible = false)));

    // ---- Ό,τι χτίζεται για αυτό το παιχνίδι ----
    const makeFX = () => {
      const M = SIB.M(),
        T = SIB.T();
      FX = { slam: [], sm: [] };
      // το κλειδί στα γόνατα του επιβάτη
      const k = (FX.key = new THREE.Group());
      SIB.add(k, new THREE.TorusGeometry(0.045, 0.011, 6, 14), M.brass, 0, 0, -0.08, PI / 2);
      SIB.B(k, 0.018, 0.014, 0.15, M.brass, 0, 0, 0.02);
      SIB.B(k, 0.05, 0.014, 0.018, M.brass, 0.025, 0, 0.08);
      SIB.B(k, 0.04, 0.014, 0.018, M.brass, 0.02, 0, 0.05);
      SIB.glow(k, 0, 0.05, 0, 0.5, 0xffc060, 0.5);
      k.position.set(-0.83, 0.64, 38.15);
      k.rotation.y = 0.5;
      A.grp.add(k);
      // το κλειδί της μηχανής στον γάντζο
      FX.key2 = k.clone();
      FX.key2.position.set(0.1, 1.56, -2.5);
      FX.key2.rotation.set(PI / 2, 0, 0.3);
      FX.key2.scale.setScalar(1.5);
      A.grp.add(FX.key2);
      // ταχυδρομείο: ό,τι αφήνουν στο τζάμι όσοι κολλούν πάνω του. Οι ίδιοι είναι οι αληθινοί επιβάτες (press)
      const S = (FX.win = new THREE.Group());
      FX.pm = GLASS.map((q, i) => new THREE.MeshBasicMaterial({ map: T.press[i % 4], transparent: true, depthWrite: false, opacity: 0, color: 0xc4ced4, side: THREE.DoubleSide }));
      GLASS.forEach(([x, z, a, w, h, y], i) => {
        const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), FX.pm[i]);
        o.position.set(x + Math.sin(a) * 0.035, y, z + Math.cos(a) * 0.035);
        o.rotation.y = a;
        o.scale.x = i % 3 === 1 ? -1 : 1;
        o.renderOrder = 7;
        S.add(o);
      });
      S.visible = false;
      A.grp.add(S);
      // καπνός από το φουγάρο: τον παίρνει ο αέρας προς τα πίσω
      const sm = new THREE.SpriteMaterial({ map: GLOW, color: 0x39424e, transparent: true, depthWrite: false, opacity: 0.4 });
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Sprite(sm.clone());
        s.visible = false;
        A.grp.add(s);
        FX.sm.push({ s, t: i / 9 });
      }
      // σπίθες από τους τροχούς όταν φρενάρει
      const n = 150,
        ps = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) ps[i] = Math.random();
      const pg = new THREE.BufferGeometry();
      pg.setAttribute("position", new THREE.BufferAttribute(ps, 3));
      FX.sp = new THREE.Points(pg, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { t: { value: 0 }, k: { value: 0 }, px: { value: 1 } },
        vertexShader: `uniform float t,k,px;varying float a;void main(){float s=step(.5,position.x)*2.-1.;float u=fract(position.y+t*(1.1+position.z));
          vec3 p=vec3(s*(1.9+u*2.4*fract(position.x*7.)),-2.1+u*1.9*fract(position.z*13.)-u*u*1.4,-30.-28.*fract(position.z*5.)+u*9.);
          vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;a=k*(1.-u);gl_PointSize=px*.05/max(.6,-q.z);}`,
        fragmentShader: `varying float a;void main(){float o=exp(-dot(gl_PointCoord-.5,gl_PointCoord-.5)*16.);gl_FragColor=vec4(vec3(1.9,.95,.3)*o*a,o*a);}`,
      }));
      FX.sp.frustumCulled = false;
      FX.sp.visible = false;
      A.grp.add(FX.sp);
      A.grp.traverse((o) => (o.userData.dyn = true));
    };
    const smoke = (dt) => {
      const on = area() === "engine" && !LVL.outro;
      FX.sm.forEach((q) => {
        q.s.visible = on;
        if (!on) return;
        q.t = (q.t + dt * 0.42) % 1;
        const k = q.t;
        q.s.position.set(Math.sin(k * 5 + q.s.id) * 0.5 * k, 5.1 + 2.4 * Math.sqrt(k), -59.4 + k * k * 34 * Math.min(1, W.v / 20) + k * 3);
        q.s.scale.setScalar(1.3 + k * 6);
        q.s.material.opacity = 0.34 * Math.min(1, k * 8) * (1 - k);
      });
    };

    // ---- Φως, ομίχλη, κόσμος έξω ----
    const fogA = new THREE.Color(),
      SEAT = { cars: [0, -1.5, 60, [-2.6, 2.6, 18, 110]], under: [70, -1.5, 60, [67.4, 72.6, 62, 82]], roof: [40, -4.65, 20], engine: [0, -2.45, -40, [-3.8, 3.8, -28, 10]] };
    const night = (dt) => {
      const a = area() || "cars",
        K = A.S.sky[a],
        cut = dt > 1 || a !== G.area,
        out = a === "cars" && here() === "step",
        e = cut ? 1 : Math.min(1, dt * 2),
        dk = G.dk || 0,
        end = G.end || 0;
      if (cut) W.seat(...SEAT[a]), (W.g.visible = W.snow.visible = true);
      G.area = a;
      const h = here(),
        shut9 = a === "under" || h === "mail" || h === "cab" || (a === "cars" && !out);
      moon.intensity = shut9 ? 0 : mix(moon.intensity, K.moon * (out ? 2 : 1) * (1 - dk) * (1 - 0.35 * end) * (1 - 0.9 * (G.fc || 0)), e);
      rend.toneMappingExposure = mix(rend.toneMappingExposure, K.light, e);
      scene.fog.density = mix(mix(K.fog, out ? 0.03 : K.fog, 1), 0.0035, end) * (a === "roof" ? 1 + 0.5 * (G.gust || 0) : 1);
      fogA.setHex(K.col);
      if (out) fogA.setHex(0x2a3a52);
      fogA.lerp(NIGHT, Math.max(dk * 0.9, end * 0.75));
      scene.fog.color.copy(fogA);
      amb.intensity = (POST.on ? K.amb : 0.5) * (1 - 0.72 * dk) + 0.06 * end + 3.2 * (G.fc || 0);
      LVL.veil = mix(K.veil, 0, end);
      LVL.lights = 1 + 0.7 * end;
      W.snow.material.uniforms.k.value = (a === "roof" ? 1 : a === "engine" ? 0.75 : 0.5) * (1 - 0.82 * end);
    };
    const NIGHT = new THREE.Color(0x04060b);
    const fl0 = SHOCK.tick;
    SHOCK.tick = (dt) => {
      // ο φακός πνίγεται στη σήραγγα
      if (F.on && LVL.on && LVL.id === "siberia" && state === "play") (fl.intensity *= 1 - 0.8 * (G.dk || 0)), G.fc && (amb.intensity = 0.3 + 1.0 * G.fc), G.cold > 0 && scene.fog.color.multiplyScalar(1 - 0.9 * G.cold);
      fl0(dt);
    };
    const sway = (dt) => {
      const t = (G.wt = (G.wt || 0) + dt * (0.6 + W.v / 26));
      G.gust = 0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.21 + 1);
      if (area() !== "roof" || !SH.flap) return;
      SH.flap.forEach(([f, i]) => {
        const p = f.children[0].geometry.attributes.position;
        for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(t * 15 - p.getX(k) * 9 + i) * 0.1 * (p.getX(k) / 0.62));
        p.needsUpdate = true;
        f.rotation.z = -0.16 + 0.12 * Math.sin(t * 2.2 + i);
      });
    };
    const noise = () => {
      const a = area(),
        in0 = a === "cars" || a === "under",
        q = G.quiet || LVL.outro ? 0 : 1,
        br = 0.62 + 0.38 * Math.sin(F.t * 0.23); // ανασαίνει: δεν βουίζει ποτέ ίσια
      loop("wheels", q * (in0 ? 0.24 : a === "roof" ? 0.3 : 0.32) * br * Math.min(1, W.v / 14), 0.55 + (0.45 * W.v) / 26);
      loop("wind", (a === "roof" || here() === "step" ? 0.34 * (0.45 + 0.55 * G.gust) : a === "engine" && here() !== "cab" && here() !== "mail" ? 0.2 * (0.4 + 0.6 * G.gust) : 0) * (LVL.outro ? 0.25 : 1));
    };
    const feet = (dt) => {
      G.ft = (G.ft || 0) + (LVL.sp || 0) * dt;
      if (jy > 0 || LVL.ride || G.ft < ((LVL.sp || 0) > 2.75 ? 1.2 : 0.75)) return;
      G.ft = 0;
      const a = area(),
        h = here(),
        k = a === "roof" ? "plank" : h === "cab" || h === "left" || h === "right" || h === "nose" || h === "step" || /^g\d/.test(h) ? "metal" : h === "tender" ? "crunch" : "plank";
      A.play(k, 0.2 * ((LVL.sp || 0) > 2.75 ? 1.2 : 0.7) * U(0.85, 1.1), A.px, A.pz);
    };

    // ---- Χρόνος ----
    const clockTick = (dt) => {
      if (A.run || LVL.outro || G.late) return;
      G.left -= dt;
      if (G.left > 0) return;
      // δεν πρόλαβε: το τρένο φτάνει στη γέφυρα. Σκοτάδι, σιωπή, και ξανά από την αρχή του κεφαλαίου
      G.late = true;
      F.log.push([+F.t.toFixed(2), "late"]);
      snd9("brake", 1, A.px, A.pz - 6, true);
      dim(() => true, 0, 0.8);
      LVL.lock = 3;
      F.lost = "⏱";
      const f = $("fade");
      f.style.transition = "opacity 1.4s";
      f.style.opacity = 1;
      after(1.9, () => ((f.style.transition = ""), (f.style.opacity = 0), finish(false)));
    };

    // ==== Η ΠΙΣΤΑ ====
    const ORDER = ["depart", "lesson", "open", "coach", "glimpse", "lap", "patrol", "table", "roof", "behind", "hush", "shock", "stoke", "come", "cabin", "steam", "b1", "b2", "run"],
      WHEN = { depart: 0, lesson: 1, open: 1, coach: 1, glimpse: 1, lap: 2, patrol: 2, table: 3, roof: 4, behind: 5, hush: 5, shock: 5, stoke: 6, come: 6, cabin: 7, steam: 8, b1: 9, b2: 10 };
    const LEVER = ["throttle", "brake1", "brake2", "stop"]; // στόχοι 7 έως 10
    const init = (i) => {
      const s = F.from,
        ch = (LVL.objs[i] || LVL.objs[LVL.objs.length - 1]).ch;
      G = { nextT: i ? 9 : 99, keep: {}, seen: {}, spared: i > 3, ducked: i > 4, slip: i > 4, dk: 0, ch };
      if (np0 === null) (np0 = NP.visible), (NP.visible = false); // η αυλή του Πόλου: 45.000 τρίγωνα πίσω από το τρένο (όπως js/31g3-alaska.js)
      people();
      makeFX();
      R.forEach((r, k) => k > 7 && (place(r, ...HALL[k - 8], "stand"), r.b.look()));
      board("coach");
      G.full = A.d.mechanic.chapter[ch] * (1 + 0.25 * Math.min(2, F.fails));
      G.left = s && s.ex > 5 ? Math.min(G.full, s.ex) : G.full;
      W.v = i > 9 ? 10 : i > 8 ? 15 : i > 7 ? 20 : 26;
      SIB.cut.value = -1e5;
      W.put(W.tun, null);
      W.put(W.arm, null);
      W.gap.visible = false;
      W.mv.visible = true;
      W.rails.position.z = W.rails.scale.z = 0;
      W.rails.scale.z = 1;
      SH.tail.visible = false;
      SH.win.forEach((w) => w.lit.material.color.setRGB(0, 0, 0));
      unpress();
      CON.show = false;
      B.g.scale.setScalar(1);
      SH.lamp6.visible = false;
      SH.head(1);
      SH.cone.material.opacity = 0.16;
      SH.lan.color.setHex(0xffb060);
      ORDER.forEach((k) => i > WHEN[k] && A.done.add(k));
      // συνέχεια στη μέση: όσα έγιναν σε βαγόνι που έχει ήδη περάσει δεν ξαναγίνονται
      if (i === 1) [["lesson", 95], ["open", 95], ["coach", 88], ["glimpse", 70]].forEach(([k, z]) => PL.z - OZ < z && A.done.add(k));
      LVL.folk.forEach((g, k) => (g.position.set(A.d.people[k].x, 0, A.d.people[k].z + OZ), (g.rotation.y = A.d.people[k].ry)));
      LEVER.forEach((k, e) => (SH.lever[k].rotation.x = i > e + 7 ? 0.75 : -0.55));
      SH.fire.scale.setScalar(1);
      FX.key.visible = i < 2;
      FX.key2.visible = i < 6;
      if (i > 6 && i < 11 && here() === "cab") shut();
      leave();
      if (i > 3) LVL.folk.forEach((g) => (g.visible = false));
      cam.fov !== 70 && (fitFov(), cam.updateProjectionMatrix());
      night(99);
      lamps(0.01);
      W.tick(0, W.v);
    };
    const shut = () => {
      LVL.open.delete("cab");
      LVL.keys.delete("cab");
      LVL.doorM.forEach((m) => m.o.locked === "cab" && ((m.a = 0), m.move(0), (m.leaf.visible = true)));
      G.shut = true;
    };
    const busy = () => LVL.ride || A.sh || G.quiet || G.b || !LVL.objs[LVL.i];

    const tick = (dt, i) => {
      const T = A.tI,
        a = area(),
        h = here(),
        x = A.px,
        z = A.pz,
        q = foe();
      F.mood = "calm";
      crowd(dt);
      doors(dt);
      feet(dt);
      sway(dt);
      clockTick(dt);
      // αλλαγή κεφαλαίου: ο χρόνος γεμίζει ξανά
      const ch = LVL.objs[i] ? LVL.objs[i].ch : 2;
      if (ch !== G.ch) (G.ch = ch), (G.full = G.left = A.d.mechanic.chapter[ch] * (1 + 0.25 * Math.min(2, F.fails)));
      if (G.tun) F.mood = G.tun.ph === "dark" ? (G.tun.lesson ? "off" : "near") : G.tun.ph === "warn" && G.tun.t > 1 ? "near" : "calm";
      if (FX.key2) FX.key2.rotation.y = 0.35 * Math.sin(F.t * 1.3);

      // ---- 1. Τα βαγόνια
      if (i === 0 && F.t > 1.4) once("depart", () => snd9("whistle", 0.5, 0, 70));
      if (i === 1) {
        if (once("lesson")) (G.hold = true), LVL.keys.delete("van"), begin({ lesson: true }), teach("in", 9);
        if (G.hold && (!G.tun || G.tun.ph === "end")) {
          // το φως γύρισε, και όλοι σε κοιτούν. Λίγο μετά ανοίγει η πόρτα
          if ((G.ho = (G.ho || 0) + dt) > 1.6 && once("open")) (G.hold = false), LVL.keys.add("van"), snd9("latch", 0.9, 0, 96, true);
        }
        if (h === "coach" && z < 88.5 && !busy() && once("coach")) begin();
        if (h === "corr" && once("glimpse")) {
          // στο βάθος του διαδρόμου, πίσω από το τζάμι, κάποιος πολύ ψηλός φεύγει
          walkTo({ P: [[1.5, 53.4], [1.5, 51], [0, 51], [0, 49], [0, 29], [0, 21]], blind: true });
          G.nextT = Math.max(G.nextT, 16);
        }
      }
      if (i >= 1 && i < 3) {
        const r = G.car === "dining" && R[3];
        FX.key.visible = i === 1;
        if (r && i === 1 && held(1) > 0.5 && !A.done.has("lap")) group("dining").forEach((e) => e !== r && e.p !== "stand" && stare(e, x, z, true));
        // το πήρες. Εκείνος γυρίζει και σε κοιτά
        if (i === 2 && once("lap")) r && (pose(r, "sitTurn", 0.3), stare(r, x, z, true)), (G.nextT = 2.2), G.b && leave();
      }
      if (i === 2 && parts(2) === 1) {
        if (once("patrol")) walkTo({ P: [[1.5, 73.2], [1.5, 66], [1.5, 59.8, 1.5], [1.5, 51], [0, 51], [0, 49], [0, 29]], gone: () => Z(q) < 47.5 && !["g3", "dining", "step"].includes(h) && !["g3", "dining", "step"].includes(here()) }), teach("boss", 6);
      }
      if (i === 3) {
        // επιστροφή προς την κουζίνα: έρχεται από απέναντι, μέσα από την τραπεζαρία. Κρύψου, ή πήγαινε απ' έξω
        if ((h === "g3" || h === "dining") && !G.tun && !G.b && once("table")) walkTo({ P: [[0, 29], [0, 41, 1.2], [0, 51], [1.5, 51], [1.5, 73]], gone: () => Z(q) > 53 && !["g3", "corr"].includes(here()) });
      }
      // ---- 2. Η οροφή
      if (i === 4) {
        if (a === "roof" && once("roof")) snd9("wind", 0.6, x, z), (G.nextT = 99), (G.rt = 0);
        if (a === "roof" && !LVL.ride) {
          G.rt = (G.rt || 0) + dt;
          if (G.rt > 1.2 && !G.tun && !G.arm1) (G.arm1 = true), teach("out", 9), begin({ arm: true });
          if (G.arm1 && !G.tun && z < 76 && !G.tn1) (G.tn1 = true), begin();
          if (!G.tun && z < 60 && !G.arm2) (G.arm2 = true), begin({ arm: true });
        }
        if (a === "under" && !G.b && !G.tun && !LVL.ride && !G.below) {
          G.below = true;
          G.nextT = 14;
          const s = z > 72;
          walkTo({ P: s ? [[71.5, 62.9], [71.5, 79.4, 1.4], [71.5, 62.9]] : [[71.5, 81], [71.5, 64.8, 1.4], [71.5, 81]], loop: false });
        }
        if (a === "roof" && G.b) leave(), (G.below = false);
      }
      if (i === 5) {
        // ησυχία: οι ρόδες σωπαίνουν πάνω σε μακριά γέφυρα. Πίσω, στην οροφή, ένα φανάρι
        if (once("hush")) (G.quiet = true), (G.qt = 0), A.fast(0), snd9("latch", 0.6, 40, 29);
        G.qt = (G.qt || 0) + dt;
        F.mood = "off";
        if (a === "roof" && !LVL.ride && T > 1.5 && once("behind")) walkTo({ P: [[40, 61], [40, 30]], mute: true, sp: 1.9, hitEnd: true });
        if (a === "engine" && G.b) leave();
        if (h === "mail") G.near = null;
      }
      if (G.quiet && a === "engine" && !A.done.has("shock") && h === "mail") {
        if (i === 6) LVL.keys.delete("engine-key"), (G.hk = true), (F.mood = "off");
        if (G.qt > 10 && (held(5) > 1.15 || i === 6) && once("shock")) {
          // όλα τα τζάμια μαζί
          SCORE.bang && SCORE.bang();
          A.side[0].to = A.side[1].to = 0.8;
          G.slam = 0.001;
          LVL.lock = 0.5;
          lamps(0.12);
          A.play("knock", 1, 0, -4);
          snd9("latch", 1, 0, -4, true);
        }
      }
      if (i === 6 && G.quiet) G.qt += i === 6 ? dt : 0;
      if (G.slam) {
        const t = (G.slam += dt);
        // έξω γίνεται μαύρο, και μια λάμπα πίσω του τους φωτίζει ψυχρά, από μέσα
        W.g.visible = W.snow.visible = t > 3.1;
        LVL.veil = t > 3.1 ? 0.7 : 1;
        for (const m of LVL.doorM) if (m.o.locked === "engine-key") m.lock.visible = t > 3.1 && !m.a;
        G.cold = Math.min(1, t / 0.1) * (1 - ss(2.2, 3.1, t));
        if (t < 3.1) press(t);
        else if (!G.unp) (G.unp = true), (G.car = null), unpress();
        F.mood = "off";
        if (t > 3 && G.hk) (G.hk = false), (G.quiet = false), LVL.keys.add("engine-key"), snd9("latch", 0.9, 0, -4, true);
        if (t > 3) G.quiet = false;
      }
      // ---- 3. Η μηχανή
      if (i === 6) {
        FX.key2.visible = false;
        if (h === "tender" && once("stoke")) snd9("steamOut", 0.5, 0, -24);
        if (held(6) > 0.2 && (G.cl = (G.cl || 0) - dt) <= 0) (G.cl = 0.75), snd9("coal", 0.8, x, z - 0.6);
        if (h === "tender" && z < -12 && !G.b && once("come")) walkTo({ P: [[0, 7.5], [0, -3], [0, -6.6], [1.5, -7.6], [1.5, -10.8], [-1.6, -11.4], [-1.6, -15], [0, -17], [0, -19]], sp: 0.95, hitEnd: false });
      }
      if (i >= 7 && i < 11) {
        if (h === "cab" && !G.shut && z < -21.2) shut(), once("cabin", () => snd9("latch", 1, 0, -20, true));
        if (G.shut) {
          // έξω από τη σιδερένια πόρτα: το φανάρι του στο φινιστρίνι, και χτυπά
          if (G.b) leave();
          F.mood = "chase"; // είναι πίσω από την πόρτα: η μουσική δεν περιμένει το κυνηγητό
          if ((G.kn = (G.kn === undefined ? 3.5 : G.kn) - dt) <= 0) (G.kn = i > 8 ? 2.6 : 4.2), A.play("knock", 1, 0, -19.6, true), snd9("punch", 0.7, 0, -19.4);
        }
        const L = SH.lever;
        LEVER.forEach((k, e) => {
          const n = e + 7,
            to = i > n ? 0.75 : i === n ? mix(-0.55, 0.75, ss(0, LVL.objs[n].o.hold, held(n))) : -0.55;
          L[k].rotation.x = mix(L[k].rotation.x, to, Math.min(1, dt * 9));
        });
        if (i === 8 && once("steam")) snd9("steamOut", 1, 0, -27);
        if (i === 9 && once("b1")) snd9("brake", 0.55, 0, -30);
        if (i === 10 && once("b2")) snd9("brake", 0.75, 0, -30), snd9("steamOut", 0.7, -3, -27);
        G.to = i > 9 ? 10 : i > 8 ? 15 : i > 7 ? 20 : 26;
        W.v = mix(W.v, G.to, Math.min(1, dt * 0.9));
      }
      if (i >= 11) chase(dt, q, x, z);

      // οι επόμενες σήραγγες έρχονται μόνες τους
      const can = (a === "cars" && !["van", "galley", "g1"].includes(h)) || a === "under" || (a === "roof" && i === 4 && G.tn1);
      if (can && !G.tun && !busy()) {
        if ((G.nextT -= dt) <= 0) begin(a === "roof" && Math.random() < 0.5 ? { arm: true } : {}), (G.nextT = U(...A.S.tun.gap));
      }
      tunnel(dt);
      boss(dt);
      holes();
      lamps();
      hud9(dt);
      smoke(dt);
      noise();
      if (SH.fire) SH.fireL.intensity = 1.6 + 0.18 * Math.sin(F.t * 2.3) + 0.1 * Math.sin(F.t * 5.1);
      W.tick(dt, W.v);
    };

    // ---- Το τελικό κυνηγητό ----
    // Το τρένο ουρλιάζει και δεν σταματά ακόμη. Η σιδερένια πόρτα ανοίγει, και ο μόνος δρόμος είναι μπροστά: αριστερά με τον ατμό,
    // ή δεξιά με τη σχάρα που λείπει. D: μέτρα ως τον γκρεμό.
    const chase = (dt, q, x, z) => {
      const S = A.S.run;
      if (!A.run) {
        A.run = { t: 0, D: 300 };
        F.gap = 99;
        G.b = null;
        once("run");
        LVL.keys.add("cab");
        LVL.open.add("cab");
        W.v = Math.min(W.v, 16);
        snd9("brake", 1, 0, -32, true);
        A.flow();
        if (z > -29) put(q, 0, -18.6);
        else A.behind(q, [0, -21], 12), (A.run.t = S.lead - 1);
        q.g.visible = true;
        q.cool = q.rest = 0;
        B.pose("walk");
        after(0.5, () => (snd9("latch", 1, 0, -20, true), A.play("clang", 1, 0, -20, true)));
        W.gap.visible = true;
        GUIDE.say && GUIDE.say("run");
      }
      const r = A.run;
      r.t += dt;
      r.D = Math.max(64, r.D - W.v * dt);
      W.v = mix(W.v, r.D > 66 ? 12 : 5, Math.min(1, dt * 0.5));
      edge(r.D);
      SH.lever.stop.rotation.x = mix(SH.lever.stop.rotation.x, 0.75, Math.min(1, dt * 8));
      FX.sp.visible = true;
      F.mood = "chase";
      if (z < -46 && once("edge")) snd9("whistle", 0.9, 0, -70, true);
      if ((G.bk = (G.bk === undefined ? 2.4 : G.bk) - dt) <= 0) (G.bk = U(3.2, 4.4)), snd9("brake", 0.7, x, z - 4);
      if (r.t < S.lead + S.easier * Math.min(2, F.fails)) {
        G.bv = 0;
        A.face(q, dt);
        return;
      }
      once("chase");
      const x0 = X(q),
        z0 = Z(q);
      const h0 = hurt;
      A.pursue(q, S, dt, "metal");
      if (hurt > h0 && hurt >= 0.999) CAUGHT.by(B.g);
      G.bv = dt > 0 ? hyp(X(q) - x0, Z(q) - z0) / dt : 0;
      if (q.rest > 0) B.pose("reach", 0.2);
      else B.pose("run", 0.2);
    };
    // ο γκρεμός έρχεται: D μέτρα μπροστά από τη θέση όπου θα σταματήσει (κάτω από τη μύτη, στο −63,4)
    const edge = (D) => {
      const at = -63.4 - D;
      W.put(W.gap, at);
      SIB.cut.value = at + OZ;
      // οι ράγες τελειώνουν εκεί
      const len = 130 + D + 24;
      W.rails.scale.z = len / 300;
      W.rails.position.z = at + len / 2 - W.z + 20 * (len / 300);
      FX.sp.material.uniforms.t.value += 0.016;
      FX.sp.material.uniforms.k.value = Math.min(1, W.v / 6);
      FX.sp.material.uniforms.px.value = VH() * (POST.on ? QUAL.pr() : 1);
    };

    // ---- Το τέλος ----
    const lk = new THREE.Vector3();
    const outro = (dt) => {
      const t = (G.o = (G.o || 0) + dt),
        q = foe();
      if (!G.oz) {
        G.oz = true;
        once("outro");
        G.D = A.run ? A.run.D : 64;
        G.v0 = (2 * G.D) / 4.4;
        W.v = G.v0;
        snd9("brake", 1, 0, -66);
        if (!q.g.visible || Z(q) < -58) put(q, -2.75, -58);
        G.zx = X(q);
        // οι δύο που σώθηκαν: κάτω στο χιόνι, δίπλα στη μηχανή
        LVL.folk.forEach((g, i) => ((g.visible = true), g.position.set(-10.4 - i * 1.3, -2.45, -59.6 + i * 1.1 + OZ), (g.rotation.y = 2.2 + i * 0.25)));
      }
      F.mood = "off";
      INT.mv = false;
      F.step(dt, PL.x, PL.z - OZ, false);
      // 0 - 4,4: το φρένο κρατά. Ο γκρεμός έρχεται από κάτω
      const k = clamp(t / 4.4, 0, 1);
      W.v = G.v0 * (1 - k);
      const D = G.D * (1 - k) ** 2;
      A.run && (A.run.D = D);
      edge(D);
      manualT = 1;
      PL.x = mix(PL.x, t > 7 ? -1.7 : 0, Math.min(1, dt * 2));
      PL.z = mix(PL.z, -66.9 + OZ, Math.min(1, dt * 2));
      if (t < 7.4) {
        player.rotation.y += ad(player.rotation.y, PI) * Math.min(1, dt * 4);
        camYaw += ad(camYaw, PI) * Math.min(1, dt * 2);
        pitch += ((t < 4.6 ? -0.18 : -0.5) - pitch) * Math.min(1, dt * 1.1);
      }
      if (t > 4.4 && once("halt")) (FX.sp.visible = false), snd9("steamOut", 0.8, 0, -62), snd9("latch", 1, 0, -66), (W.v = 0);
      // ο ελεγκτής σταματά μαζί με το τρένο, και το φανάρι του σβήνει
      if (t < 4.4) A.face(q, dt), (G.bv = 0), B.pose("listen", 0.5);
      if (t > 5.4 && q.g.visible) hide(q);
      G.end = ss(4.6, 8.5, t);
      SH.cone.material.opacity = 0.16 * (1 - ss(4.6, 7, t));
      SH.head(1 - 0.94 * ss(4.6, 7.2, t));
      // γυρίζει και κοιτά πίσω, κατά μήκος του τρένου, ως το τελευταίο βαγόνι
      if (t > 7.4) {
        if (!SH.tail.visible) (SH.tail.visible = true), (cam.far = 230), cam.updateProjectionMatrix(), (W.mv.visible = false), (SH.eng.mail.visible = SH.eng.tender.visible = false), SH.tail.updateMatrixWorld(true);
        const L = SH.last,
          y = Math.atan2(L.x - PL.x, L.z + OZ - PL.z);
        player.rotation.y += ad(player.rotation.y, y) * Math.min(1, dt * 2);
        camYaw += ad(camYaw, y + 0.02) * Math.min(1, dt * 1.7);
        pitch += (0 - pitch) * Math.min(1, dt * 1.6);
      }
      if (t > 10.2) {
        // ο φακός της κάμερας κλείνει αργά πάνω στο τελευταίο βαγόνι
        G.zm = Math.min(1, (G.zm || 0) + dt / 4.2);
        SH.win.forEach((w, n) => {
          const u = ss(0, 1.1, t - 12.6 - n * 0.8),
            r = n === 5 ? CON : R[n];
          if (u > 0 && once("win" + n)) snd9("latch", 0.5 + n * 0.06, A.px - 6, A.pz + 8);
          w.lit.material.color.setRGB(0.5 * u, 0.27 * u, 0.085 * u);
          if (!r.show) {
            // ο καθένας στο δικό του παράθυρο, με την πλάτη, σε άνισο ύψος
            r.show = true;
            r.p = "";
            pose(r, n === 5 ? "listen" : "stand");
            r.b.look && r.b.look();
            w.c.updateMatrixWorld(true);
            lk.set(-2.2 - (n % 2) * 0.12, [0.02, -0.1, 0.08, -0.07, -0.02, -0.5][n], w.z + [0.1, -0.16, 0.05, 0.2, -0.08, -0.14][n]);
            if (n === 5) (lk.x = -1.78), (lk.y = -0.16), r.g.scale.setScalar(0.88);
            w.c.localToWorld(lk);
            r.g.position.set(lk.x, lk.y, lk.z - OZ);
            r.g.visible = true;
          }
          if (n === 5) (r.g.visible = true), B.tick(dt), (SH.lamp6.visible = u > 0.02), SH.lamp6G.material.opacity = 0.75 * u; // ο τελευταίος είναι εκείνος, με το φανάρι
          // γυρίζουν όλοι μαζί, αργά και χωρίς ήχο, προς εσένα
          r.g.rotation.y = Math.atan2(A.px - r.g.position.x, A.pz - r.g.position.z) + PI * 0.9 * (1 - ss(18.1, 19.1, t)) * (n % 2 ? 1 : -1);
        });
        // και τότε μόνο το φεγγάρι κρύβεται, και ένα αχνό φως δείχνει ότι δεν έχουν πρόσωπο (night)
        G.fc = ss(18.2, 19.3, t);
        if (t > 18.6 && once("faces")) snd9("breathAll", 1);
      }
      if (t > 21.4) {
        G.zm = 0;
        $("fade").style.transition = "none";
        $("fade").style.opacity = 1;
      }
      return t > 22;
    };
    const tick1 = SHOCK.tick;
    SHOCK.tick = (dt) => {
      // στο τέλος η κάμερα κοιτά ακριβώς το τελευταίο βαγόνι, και κλείνει το κάδρο
      if (F.on && LVL.on && LVL.id === "siberia" && LVL.outro && G.zm > 0) {
        const k = G.zm * G.zm * (3 - 2 * G.zm),
          n9 = ss(13.6, 17.2, G.o),
          f = mix(70 * Math.pow(3.9 / 70, k), 1.95, n9);
        cam.fov = f;
        SH.win[4].c.localToWorld(lk.set(-2.6, 1.4, SH.win[4].z * n9));
        G.cq = G.cq || new THREE.Quaternion();
        G.cq.copy(cam.quaternion);
        cam.lookAt(lk);
        cam.quaternion.slerp(G.cq, 1 - Math.min(1, k * 4));
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld(true);
        player.visible = k < 0.25 && player.visible;
      }
      // στο ξάφνιασμα το κάδρο κλείνει λίγο πάνω στα τζάμια, χωρίς να κουνηθεί η κάμερα, και ξανανοίγει
      if (F.on && LVL.on && LVL.id === "siberia" && G.slam > 0 && !G.fv) {
        const q = G.slam;
        cam.fov = 70 - 18 * ss(0, 0.16, q) * (1 - ss(1.8, 2.9, q));
        cam.updateProjectionMatrix();
        if (q > 2.95) (G.fv = true), fitFov(), cam.updateProjectionMatrix();
      }
      tick1(dt);
    };

    // βήματα και χτυπήματα: μικρά, όσα δεν έχει το js/31i-sounds.js
    const TAU = 2 * PI,
      ex = (t, a, d) => (t < 0 ? 0 : Math.min(1, t / a) * Math.exp(-t / d));
    const SOUNDS = {
      metal: [0.42, (t, n, b) => (Math.sin(TAU * 286 * t) + 0.7 * Math.sin(TAU * 498 * t) + 0.4 * Math.sin(TAU * 911 * t)) * ex(t, 0.002, 0.075) + b(n, 1500, 1.5) * ex(t, 0.001, 0.014) * 1.6],
      plank: [0.26, (t, n, b) => b(n, 420, 3) * ex(t, 0.002, 0.034) * 2 + Math.sin(TAU * 132 * t) * ex(t, 0.002, 0.05)],
      knock: [0.95, (t, n, b) => Math.sin(TAU * 104 * t) * ex(t, 0.002, 0.15) + 0.75 * Math.sin(TAU * 247 * t) * ex(t, 0.002, 0.11) + 0.4 * Math.sin(TAU * 431 * t) * ex(t, 0.002, 0.16) + b(n, 900, 1.2) * ex(t, 0.001, 0.018) * 1.8],
    };

    return {
      sounds: SOUNDS,
      init,
      night,
      outro,
      ride,
      cam(w) {
        // στη σήραγγα η κάμερα σκύβει μαζί του· στην κλεισμένη καμπίνα δεν βγαίνει πίσω από την πόρτα
        const T = G.tun;
        G.cy = mix(G.cy || 0, T && area() === "roof" && ((T.ph === "warn" && T.t > 3.1) || T.ph === "dark") ? 1 : 0, 0.12);
        if (G.cy > 0.01) w.y = mix(w.y, Math.min(w.y, 1.3), G.cy);
        // τοξωτό ταβάνι: όσο πιο κοντά στον τοίχο, τόσο πιο χαμηλά
        const r = LVL.here;
        if (r && r.h === 2.9) w.y = Math.min(w.y, 2.16 + 0.55 * Math.sqrt(Math.max(0, 1 - ((w.x - (r.area === "under" ? 70 : 0)) / 2.6) ** 2)));
        if (G.shut && !A.run && here() === "cab") w.z = Math.min(w.z, OZ - 20.45);
      },
      extra: () => Math.round(G.left || 0),
      tick: (dt, i) => {
        if (!FX) return; // η πίστα ανοίγει ακόμη
        if (!LVL.outro) return tick(dt, i);
        tunnel(dt);
        boss(dt);
        hud9(dt);
        smoke(dt);
        noise();
        sway(dt);
        W.tick(dt, W.v);
      },
      climb() {
        [0.5, 0.85, 1.2, 1.8, 2.2].forEach((t) => after(t, () => A.play("metal", 0.3, A.px, A.pz)));
      },
      arrive(l, up, h) {
        // η σήραγγα που έτρεχε συνεχίζει από τον καινούργιο χώρο
        if (G.tun) G.tun.z = PL.z - OZ, (G.near = null), (G.tun.car = "");
        if (h) night(99);
        if (G.b) leave();
      },
      stop() {
        el.className = shown = "";
        rt.className = "";
        lit = -1;
        kp = -1;
        for (const k in LP) LP[k].stop();
        LP = {};
        F.lost = null;
        LVL.veil = 0;
        LVL.lights = 1;
        W.g && (W.g.visible = W.snow.visible = false);
        (R || []).forEach((r) => ((r.show = false), r.g.scale.setScalar(1), r.g.rotation.set(0, 0, 0), (r.g.position.y = 0), (r.g.visible = false)));
        B && (B.g.visible = false);
        SIB.cut.value = -1e5;
        SIB.M().pane.emissiveIntensity = 0.5;
        SIB.M().pane.opacity = 1;
        $("fade").style.transition = "";
        if (np0 !== null) (NP.visible = np0), (np0 = null);
        cam.far = 90;
        fitFov();
        cam.updateProjectionMatrix();
        climb = false;
        FX = null;
        G = {};
      },
    };
  },
);
