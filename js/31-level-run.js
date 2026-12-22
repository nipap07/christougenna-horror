// Μηχανή πιστών: χτίζει και τρέχει μια πίστα από το σχέδιό της (levels/<id>.json).
// Το ίδιο αρχείο που ελέγχουν τα εργαλεία του φακέλου tools/ γίνεται εδώ τρισδιάστατος χώρος:
// πατώματα, τοίχοι με ανοίγματα, πόρτες που ξεκλειδώνουν, εμπόδια, ζεστές ζώνες, στόχοι, εχθρός.
// Η πίστα στήνεται μακριά από το σπίτι του Πόλου (μετατόπιση OZ) και «δανείζεται» τη λειτουργία
// του εξωτερικού χώρου (INT.on), ώστε να μην τρέχει τίποτα από τη λογική του Πόλου όσο παίζεται.
const LVL = (() => {
  const OZ = 400, // η πίστα χτίζεται στο z + 400 του κόσμου
    WH = 3.6, // ύψος τοίχων
    BODY = 0.35,
    L = { on: false, id: null, d: null, grp: null, i: 0, open: new Set(), cache: {} };
  const lin = (c) => new THREE.Color(c).convertSRGBToLinear();
  const M = (c, r, e) =>
    new THREE.MeshStandardMaterial({ color: lin(c), roughness: r == null ? 0.9 : r, emissive: e ? lin(e) : 0x000000 });
  const box = (g, w, h, d, m, x, y, z) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  // εικονίδιο (emoji) σαν ταμπέλα που κοιτάζει πάντα την κάμερα και φαίνεται μέσα από τοίχους
  const icon = (ch, size) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    x.font = "96px serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(ch, 64, 70);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
    s.scale.set(size, size, 1);
    s.renderOrder = 999;
    return s;
  };

  // ---- Γεωμετρία βαδίσματος (ίδιοι κανόνες με το tools/level-lib.js) ----
  const inR = (r, x, z, m) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
  // Το άνοιγμα μιας ανοιχτής πόρτας: στενό κατά μήκος του τοίχου, pad μέτρα βάθος εκατέρωθεν.
  const doorAt = (x, z, pad) =>
    (L.d.doors || []).find((d) => {
      if (d.locked && !L.open.has(d.locked)) return false;
      const hw = (d.w || 1.4) / 2 - 0.15;
      return d.v ? Math.abs(z - d.z) <= hw && Math.abs(x - d.x) <= pad : Math.abs(x - d.x) <= hw && Math.abs(z - d.z) <= pad;
    });
  // πατιέται το (x, z); m = πόσο μακριά από τοίχους και εμπόδια
  const walk = (x, z, m) => {
    if (!L.d.rooms.some((r) => inR(r, x, z, m)) && !doorAt(x, z, 0.5)) return false;
    return !(L.d.solids || []).some((s) => x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m);
  };
  L.walk = walk;

  // ---- Χτίσιμο ----
  function build(d) {
    const g = new THREE.Group();
    g.position.z = OZ;
    const wood = M(0x3a2a1e),
      plank = M(0x2e2118),
      snow = M(0xb9c4d0, 1),
      wall = M(0x33261d),
      fence = M(0x1c1612),
      dark = M(0x15110e),
      iron = M(0x30343a, 0.5),
      red = M(0x5a1010, 0.7);
    if (typeof useTex === "function") {
      useTex(plank, "floor", 8, 8, 0.5);
      useTex(wall, "floor", 6, 2, 0.4);
    }
    d.doors.forEach((o) => {
      const a = d.rooms.find((r) => r.id === o.a);
      o.v = Math.abs(a.x0 - o.x) < 0.01 || Math.abs(a.x1 - o.x) < 0.01; // η πόρτα είναι σε κάθετο τοίχο;
    });
    // πατώματα και ταβάνια
    d.rooms.forEach((r) => {
      const w = r.x1 - r.x0,
        h = r.z1 - r.z0,
        f = box(g, w, 0.1, h, r.outside ? snow : plank, (r.x0 + r.x1) / 2, -0.05, (r.z0 + r.z1) / 2);
      f.receiveShadow = true;
      if (!r.outside) box(g, w, 0.12, h, dark, (r.x0 + r.x1) / 2, WH + 0.06, (r.z0 + r.z1) / 2);
    });
    // Τοίχοι. Κάθε ευθεία (x = σταθερό ή z = σταθερό) κόβεται στα σημεία όπου αλλάζει κάτι, ώστε δύο
    // γειτονικά δωμάτια να μοιράζονται ΕΝΑΝ τοίχο (δύο τοίχοι στο ίδιο σημείο θα τρεμόπαιζαν).
    const lines = {};
    const edge = (v, c, a, b, out) => (lines[(v ? "v" : "h") + c] = lines[(v ? "v" : "h") + c] || { v, c, segs: [] }).segs.push([a, b, out]);
    d.rooms.forEach((r) => {
      edge(true, r.x0, r.z0, r.z1, !!r.outside);
      edge(true, r.x1, r.z0, r.z1, !!r.outside);
      edge(false, r.z0, r.x0, r.x1, !!r.outside);
      edge(false, r.z1, r.x0, r.x1, !!r.outside);
    });
    L.doorM = [];
    Object.values(lines).forEach((ln) => {
      const gaps = d.doors.filter((o) => o.v === ln.v && Math.abs((ln.v ? o.x : o.z) - ln.c) < 0.01).map((o) => [(ln.v ? o.z : o.x) - (o.w || 1.4) / 2, (ln.v ? o.z : o.x) + (o.w || 1.4) / 2, o]);
      const cuts = new Set();
      ln.segs.forEach((s) => (cuts.add(s[0]), cuts.add(s[1])));
      gaps.forEach((q) => (cuts.add(q[0]), cuts.add(q[1])));
      const P = [...cuts].sort((a, b) => a - b);
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i],
          b = P[i + 1],
          m = (a + b) / 2,
          cov = ln.segs.filter((s) => m > s[0] && m < s[1]);
        if (!cov.length || b - a < 0.01) continue;
        const tall = cov.some((s) => !s[2]),
          gap = gaps.find((q) => m > q[0] && m < q[1]),
          len = b - a,
          put = (h, y, mat, th) => (ln.v ? box(g, th, h, len, mat, ln.c, y, m) : box(g, len, h, th, mat, m, y, ln.c));
        if (gap) {
          if (tall) put(WH - 2.4, 2.4 + (WH - 2.4) / 2, wall, 0.24); // υπέρθυρο πάνω από το άνοιγμα
          if (gap[2].locked) {
            // κλειδωμένη πόρτα: βαριά κόκκινη, με λουκέτο· ανοίγει όταν ο παίκτης έχει το κλειδί
            const leaf = put(2.4, 1.2, red, 0.14),
              lock = icon("🔒", 0.7);
            lock.position.set(ln.v ? ln.c : m, 1.5, ln.v ? m : ln.c);
            g.add(lock);
            L.doorM.push({ o: gap[2], leaf, lock, a: 0 });
          }
        } else if (tall) put(WH, WH / 2, wall, 0.24);
        else {
          // ο εξωτερικός χώρος κλείνει με σκοτεινό φράχτη και δέντρα πίσω του
          put(1.5, 0.75, fence, 0.16);
          for (let t = a + 1.2; t < b; t += 3.4) {
            const out = ln.c + (ln.c > (ln.v ? 0 : 10) ? 1.6 : -1.6),
              tx = ln.v ? out : t,
              tz = ln.v ? t : out,
              hh = 5 + ((t * 7.3) % 3);
            const tr = new THREE.Mesh(new THREE.ConeGeometry(1.5, hh, 7), dark);
            tr.position.set(tx, hh / 2 + 0.6, tz);
            g.add(tr);
          }
        }
      }
    });
    // εμπόδια
    (d.solids || []).forEach((s) => {
      const w = s.x1 - s.x0,
        dp = s.z1 - s.z0,
        cx = (s.x0 + s.x1) / 2,
        cz = (s.z0 + s.z1) / 2,
        h = s.h || 1;
      if (s.kind === "sled") {
        // το έλκηθρο: δύο σιδερένια πέδιλα, ξύλινο κάθισμα και πλάτη
        [-1, 1].forEach((k) => box(g, w, 0.12, 0.14, iron, cx, 0.08, cz + k * (dp / 2 - 0.3)));
        box(g, w * 0.8, 0.5, dp - 0.5, red, cx, 0.5, cz);
        box(g, 0.2, 1.1, dp - 0.5, red, cx + w * 0.38, 1.0, cz);
      } else box(g, w, h, dp, s.kind === "metal" ? iron : wood, cx, h / 2, cz).castShadow = true;
    });
    // ζεστές ζώνες: φωτιά που αναπνέει και πορτοκαλί φως
    L.warm = (d.warm || []).map((w) => {
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 7), new THREE.MeshBasicMaterial({ color: 0xff7a1a })),
        li = new THREE.PointLight(0xff8a3a, 0, w.r * 2.6, 1.6);
      fl.position.set(w.x, 0.6, w.z);
      li.position.set(w.x, 1.4, w.z);
      box(g, 0.9, 0.25, 0.9, iron, w.x, 0.12, w.z);
      g.add(fl, li);
      return { w, fl, li, on: !w.after };
    });
    // στόχοι: φωτεινή στήλη και εικονίδιο· φαίνεται μόνο ο τρέχων
    L.objs = [];
    d.chapters.forEach((ch, ci) =>
      ch.objectives.forEach((o) => {
        const mk = new THREE.Group(),
          beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 7, 8), new THREE.MeshBasicMaterial({ color: 0xe0b860, transparent: true, opacity: 0.55, depthTest: false })),
          ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 28), new THREE.MeshBasicMaterial({ color: 0xe0b860 })),
          ic = icon(o.icon, 1.1);
        beam.position.y = 3.5;
        beam.renderOrder = 998;
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.06;
        ic.position.y = 2.3;
        mk.add(beam, ring, ic);
        mk.position.set(o.x, 0, o.z);
        mk.visible = false;
        g.add(mk);
        L.objs.push({ o, ch: ci, mk, ring });
      }),
    );
    // η έξοδος: ανοίγει μόνο όταν κατακτηθεί ο στόχος της πίστας
    L.exitM = new THREE.Group();
    const ei = icon(d.goal.icon, 1.4),
      er = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 8, 30), new THREE.MeshBasicMaterial({ color: 0x7be08a }));
    ei.position.y = 2.4;
    er.rotation.x = Math.PI / 2;
    er.position.y = 0.06;
    L.exitM.add(ei, er);
    L.exitM.position.set(d.exit.x, 0, d.exit.z);
    L.exitM.visible = false;
    g.add(L.exitM);
    // λίγα σταθερά φώτα μέσα, για να μη στηρίζεται όλη η πίστα στον φακό
    d.rooms
      .filter((r) => !r.outside && (r.x1 - r.x0) * (r.z1 - r.z0) > 90)
      .forEach((r) => {
        const li = new THREE.PointLight(0xffc890, 0.55, 16, 1.8);
        li.position.set((r.x0 + r.x1) / 2, WH - 0.5, (r.z0 + r.z1) / 2);
        g.add(li);
      });
    // ο εχθρός της πίστας: η Σκιά (ίδια εμφάνιση με του Πόλου, δικό της αντίγραφο)
    L.foes = (d.enemies || []).map((e) => {
      const fg = new THREE.Group();
      fg.position.set(e.x, 0, e.z + OZ);
      fg.visible = false;
      scene.add(fg);
      if (typeof NPCQ !== "undefined") NPCQ.push({ g: fg, nc: {}, k: 0, shade: true });
      return { e, g: fg, pi: 0, chase: 0, cool: 0 };
    });
    g.visible = false;
    scene.add(g);
    return g;
  }

  // ---- Ενδείξεις στην οθόνη: τρέχων στόχος → στόχος της πίστας ----
  const chip = document.createElement("div");
  chip.id = "lvChip";
  document.body.appendChild(chip);
  const frost = document.createElement("div");
  frost.id = "lvFrost";
  document.body.appendChild(frost);
  const paintChip = () => {
    const d = L.d,
      cur = L.objs[L.i];
    let dots = "";
    d.chapters.forEach((ch, ci) => (dots += "<b class=\"" + (cur ? (ci < cur.ch ? "ok" : ci === cur.ch ? "now" : "") : "ok") + "\"></b>"));
    chip.innerHTML = "<span class=\"c\">" + (cur ? cur.o.icon : "⚑") + "</span><span class=\"a\">➜</span><span class=\"g\">" + d.goal.icon + "</span><span class=\"d\">" + dots + "</span>";
  };

  // ---- Ξεκίνημα και σταμάτημα ----
  let saved = null;
  L.start = async function (id) {
    let d = L.cache[id];
    if (!d) {
      d = await (await fetch("levels/" + id + ".json")).json();
      L.cache[id] = d;
      d.grp = build.call(null, (L.d = d));
    }
    L.d = d;
    L.grp = d.grp;
    L.id = id;
    L.i = 0;
    L.open = new Set();
    L.won = false;
    L.grp.visible = true;
    L.doorM.forEach((m) => ((m.a = 0), (m.leaf.visible = true), (m.leaf.position.y = 1.2), (m.lock.visible = true)));
    L.warm.forEach((w) => (w.on = !w.w.after));
    L.foes.forEach((f) => (f.g.position.set(f.e.x, 0, f.e.z + OZ), (f.g.visible = false), (f.chase = 0), (f.cool = 0)));
    saved = saved || { fog: scene.fog.density, amb: amb.color.getHex(), ai: amb.intensity };
    scene.fog.density = 0.045;
    amb.color.setHex(0x5a6a88);
    amb.intensity = 0.5;
    // «δανειζόμαστε» τη λειτουργία του εξωτερικού χώρου: έτσι δεν τρέχει τίποτα από τον Πόλο
    INT.on = true;
    INT.p = 99;
    INT.dlgOn = false;
    INT.enter = false;
    INT.mv = false;
    L.on = true;
    if (typeof LV !== "undefined") LV.cur = id;
    hurt = 0;
    score = 0;
    climb = false;
    cPipe = false;
    cWall = false;
    lvl = "down";
    jy = vy = 0;
    PL.set(d.spawn.x, 0, d.spawn.z + OZ);
    player.rotation.y = Math.PI;
    camYaw = Math.PI;
    document.documentElement.classList.add("inLevel");
    $("fade").style.opacity = 0;
    paintChip();
    if (typeof hud === "function") hud();
  };
  L.stop = function () {
    if (!L.on) return;
    L.on = false;
    if (L.grp) L.grp.visible = false;
    (L.foes || []).forEach((f) => (f.g.visible = false));
    if (saved) {
      scene.fog.density = saved.fog;
      amb.color.setHex(saved.amb);
      amb.intensity = saved.ai;
      saved = null;
    }
    frost.style.opacity = 0;
    document.documentElement.classList.remove("inLevel");
    if (typeof LV !== "undefined") LV.cur = "pole";
  };

  // ---- Κάθε καρέ ----
  let tt = 0;
  L.step = function (dt) {
    const d = L.d;
    tt += dt;
    // κίνηση: ίδια ταχύτητα, σκύψιμο και άλμα με το υπόλοιπο παιχνίδι
    crouchAmt += (((keys.KeyC || keys.ShiftLeft) ? 1 : 0) - crouchAmt) * Math.min(1, dt * 10);
    if (keys.ArrowUp) pitch = Math.min(1, pitch + 1.4 * dt);
    if (keys.ArrowDown) pitch = Math.max(-1.1, pitch - 1.4 * dt);
    const fw = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0),
      sd = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    let px = PL.x,
      pz = PL.z - OZ,
      mv = false;
    if (fw || sd) {
      const dx0 = Math.sin(camYaw) * fw - Math.cos(camYaw) * sd,
        dz0 = Math.cos(camYaw) * fw + Math.sin(camYaw) * sd,
        dd = Math.hypot(dx0, dz0) || 1,
        sp = (fw < 0 && !sd ? 3.2 : 4.2) * (1 - crouchAmt * 0.5) * (1 - hurt * 0.3),
        nx = px + (dx0 / dd) * sp * dt,
        nz = pz + (dz0 / dd) * sp * dt;
      if (walk(nx, nz, BODY)) (px = nx), (pz = nz);
      else if (walk(nx, pz, BODY)) px = nx;
      else if (walk(px, nz, BODY)) pz = nz;
      player.rotation.y += ad(player.rotation.y, Math.atan2(dx0, dz0)) * Math.min(1, dt * 10);
      mv = true;
    }
    if (vy !== 0 || jy > 0) {
      jy += vy * dt;
      vy -= 22 * dt;
      if (jy <= 0) jy = vy = 0;
    }
    PL.set(px, jy, pz + OZ);
    INT.mv = mv;

    // πόρτες: ανοίγουν μόνες τους όταν ο παίκτης έχει το κλειδί τους και πλησιάσει
    L.doorM.forEach((m) => {
      const near = Math.hypot(px - m.o.x, pz - m.o.z) < 2.6;
      if (!L.open.has(m.o.locked) && L.keys.has(m.o.locked) && near) {
        L.open.add(m.o.locked);
        if (typeof snd === "function") snd(70, 0.9, "sawtooth", 0.25, -20);
      }
      if (L.open.has(m.o.locked) && m.a < 1) {
        m.a = Math.min(1, m.a + dt * 1.2);
        m.leaf.position.y = 1.2 + m.a * 2.6; // η πόρτα σηκώνεται σαν ρολό
        if (m.a >= 1) m.leaf.visible = false;
        m.lock.visible = false;
      }
    });

    // στόχοι: μαζεύονται περπατώντας πάνω τους, με τη σειρά
    const cur = L.objs[L.i];
    L.objs.forEach((q, k) => (q.mk.visible = k === L.i));
    if (cur) {
      cur.ring.scale.setScalar(1 + Math.sin(tt * 4) * 0.15);
      if (Math.hypot(px - cur.o.x, pz - cur.o.z) < 1.3) {
        if (cur.o.gives) L.keys.add(cur.o.gives);
        L.warm.forEach((w) => w.w.after === cur.o.id && (w.on = true));
        score += 50;
        L.i++;
        if (typeof snd === "function") snd(660, 0.25, "sine", 0.3, 12);
        paintChip();
        if (typeof hud === "function") hud();
      }
    } else {
      // ο στόχος της πίστας κατακτήθηκε: μένει μόνο η έξοδος
      L.exitM.visible = true;
      if (!L.won && Math.hypot(px - d.exit.x, pz - d.exit.z) < 1.6) {
        L.won = true;
        score += 200;
        finish(true);
        return;
      }
    }

    // ζεστασιά και κρύο
    let warm = false;
    L.warm.forEach((w) => {
      w.fl.visible = w.on;
      w.li.intensity = w.on ? 1.5 + Math.sin(tt * 9 + w.w.x) * 0.3 : 0;
      w.fl.scale.y = 1 + Math.sin(tt * 11 + w.w.z) * 0.18;
      if (w.on && Math.hypot(px - w.w.x, pz - w.w.z) < w.w.r) warm = true;
    });
    if (d.mechanic.type === "cold") {
      hurt = warm ? Math.max(0, hurt - (d.mechanic.regen || 0.05) * dt) : hurt + d.mechanic.drain * dt;
      L.cold += ((warm ? 0 : 1) - L.cold) * Math.min(1, dt * 1.5);
      frost.style.opacity = Math.min(0.85, L.cold * (0.25 + hurt * 0.75));
      chip.classList.toggle("warm", warm);
    }

    // ο εχθρός: κάνει περιπολία, κυνηγά όποιον δει κοντά του, παίρνει ζωή αν τον φτάσει
    const chNow = cur ? cur.ch : 99;
    L.foes.forEach((f) => {
      const from = f.e.from ? d.chapters.findIndex((c) => c.id === f.e.from) : 0;
      f.g.visible = chNow >= from;
      if (!f.g.visible) return;
      f.cool = Math.max(0, f.cool - dt);
      const ex = f.g.position.x,
        ez = f.g.position.z - OZ,
        dp = Math.hypot(px - ex, pz - ez);
      if (dp < (crouchAmt > 0.5 ? 5 : 9) && !f.cool) f.chase = 6;
      f.chase = Math.max(0, f.chase - dt);
      let tx, tz, sp;
      if (f.chase > 0) (tx = px), (tz = pz), (sp = f.e.speed || 2.7);
      else {
        const p = f.e.patrol[f.pi % f.e.patrol.length];
        (tx = p[0]), (tz = p[1]), (sp = 1.3);
        if (Math.hypot(tx - ex, tz - ez) < 0.6) f.pi++;
      }
      const vx = tx - ex,
        vz = tz - ez,
        vl = Math.hypot(vx, vz) || 1,
        nx = ex + (vx / vl) * sp * dt,
        nz = ez + (vz / vl) * sp * dt;
      // περνά μέσα από έπιπλα σαν φάντασμα, αλλά όχι μέσα από τοίχους
      if (d.rooms.some((r) => inR(r, nx, nz, 0.2)) || doorAt(nx, nz, 0.6)) f.g.position.set(nx, 0, nz + OZ);
      else if (d.rooms.some((r) => inR(r, nx, ez, 0.2))) f.g.position.x = nx;
      else if (d.rooms.some((r) => inR(r, ex, nz, 0.2))) f.g.position.z = nz + OZ;
      f.g.rotation.y += ad(f.g.rotation.y, Math.atan2(vx, vz)) * Math.min(1, dt * 4);
      if (dp < 1.1 && jy < 1 && !f.cool) {
        hurt = Math.min(1, hurt + 0.25);
        f.cool = 5;
        f.chase = 0;
        if (typeof snd === "function") snd(55, 0.7, "sawtooth", 0.5, -30);
      }
    });
    if (hurt >= 0.999) {
      hurt = 1;
      if (typeof hud === "function") hud();
      finish(false);
    }
  };
  L.keys = new Set();
  L.cold = 0;
  const st0 = L.start;
  L.start = function (id) {
    L.keys = new Set();
    L.cold = 0;
    return st0(id);
  };
  // Η κάμερα δεν βγαίνει έξω από τους τοίχους: πλησιάζει τον παίκτη μέχρι να χωρέσει.
  L.cam = function (want) {
    for (let q = 0; q < 12 && !(L.d.rooms.some((r) => inR(r, want.x, want.z - OZ, 0.25)) || doorAt(want.x, want.z - OZ, 0.8)); q++) {
      want.x = PL.x + (want.x - PL.x) * 0.78;
      want.z = PL.z + (want.z - PL.z) * 0.78;
    }
    want.y = Math.min(want.y, WH - 0.3);
  };

  // ---- Σύνδεση με το υπόλοιπο παιχνίδι ----
  const i0 = introStep;
  introStep = function (dt) {
    return L.on ? L.step(dt) : i0(dt);
  };
  const r0 = reset;
  reset = function () {
    L.stop();
    return r0.apply(this, arguments);
  };
  const t0 = tryClimb;
  tryClimb = function () {
    if (L.on) return; // στις πίστες δεν υπάρχει (ακόμη) σκαρφάλωμα
    return t0.apply(this, arguments);
  };
  // Ξεκίνημα από τον χάρτη: το παιχνίδι ξεκινά κανονικά και, μόλις «τρέξει», η πίστα παίρνει τη θέση του.
  L.play = function (id) {
    if (typeof window.SG_START !== "function") return;
    window.SG_START();
    const t = setInterval(() => {
      if (state !== "play") return;
      clearInterval(t);
      L.start(id).catch((e) => console.error(e));
    }, 120);
  };
  return L;
})();
