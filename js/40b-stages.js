// Στάδια: το PLAY ανάβει μόλις είναι έτοιμα ο ήρωας της αρχικής και ο τόπος που θα παιχτεί πρώτος. Οι υπόλοιποι τόποι
// ετοιμάζονται ένας ένας όσο ο παίκτης είναι στην αρχική οθόνη ή παίζει, σε δόσεις λίγων χιλιοστών ανά καρέ, και ποτέ
// μέσα σε κυνηγητό.
//
// Ετοιμασία ενός τόπου (PLACE): αρχεία (js/01a-load.js) ➜ άνθρωποι και τέρατα ➜ ενώσεις (SPEED.passG) ➜ προγράμματα
// σχεδίασης, υφές και σχήματα στην κάρτα γραφικών (warm).
//
// Η εγγύηση: το ZONES.need (js/99-start.js) λέει σε κάθε καρέ ποιοι τόποι φαίνονται. Αν κάποιος δεν είναι έτοιμος, το
// παιχνίδι στέκεται πίσω από την οθόνη φόρτωσης, ο τόπος αυτός περνά πρώτος, και μετά συνεχίζει. Ανέτοιμος τόπος δεν
// φαίνεται ποτέ. Στην πράξη η αυλή κρατά περισσότερο από την ετοιμασία του σπιτιού, και το σπίτι από όλων των άλλων.
const STAGE = (() => {
  const S = {
      ok: {}, // τόπος ➜ έτοιμος
      p: {}, // τόπος ➜ πόσο (0–1)
      off: !!window.SG_NOSTAGE, // οι προσομοιώσεις χωρίς μοντέλα δεν έχουν τι να περιμένουν
      first: ["yard"],
      held: null, // ποιον τόπο περιμένει τώρα το παιχνίδι
      holds: [], // [τόπος, χιλιοστά]: όσες φορές χρειάστηκε να περιμένει
      t: {}, // πότε έγινε τι (χιλιοστά από το άνοιγμα της σελίδας), για την αναφορά
      worst: 0,
    },
    now = () => performance.now(),
    ls = (k) => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    };

  // ---- Από πού θα ξεκινήσει το PLAY; Η ίδια απόφαση με το js/14b-players.js ----
  S.guess = () => {
    try {
      if (/[?&]prison\b/.test(location.search)) return ["people", "mon", "pr"];
      const p = PLAYERS.cur() || {},
        at = ls("sg_at");
      if (at && at !== "pole" && LV.state(at) === "open" && LVL.saved(at)) return ["people", "mon", "lvl"];
      if (p.chap === 1) return ["people", "mon", "pr"];
      if (p.chap === 2) return ["people", "house", "mon", "ws"];
      const ck = ls("sg_ck");
      if (ck) return JSON.parse(ck).w ? ["people", "house", "mon", "ws"] : ["people", "house"];
      if (LV.rec("pole").done) return ["people", "mon", "lvl"];
    } catch (e) {}
    return ["yard"];
  };

  // ---- Ποιος ανήκει πού ----
  const home = new Map();
  S.has = (q) => !S.off && home.has(q) && !S.ok[home.get(q)];
  const placeOf = (q) => {
    const p = q.g.position;
    if (p.z < -290) return "mon";
    if (p.z < -170.2) return "pr";
    if (p.z < -125) return "fac";
    if (p.z > 60) return "people";
    if (q.nc && !q.shade && p.x < -15) return "west";
    return p.z < ZN ? "ws" : "house";
  };
  const roots = (k) => (k === "yard" ? [NP] : ZONES[k] ? [ZONES[k]] : []);

  // ---- Τι κουνιέται μόνο του; Φωτογραφία των θέσεων στην αρχή, σύγκριση πριν από κάθε ένωση ----
  const pos = new Map();
  let posT = 0;
  const still = (root) => {
    const look = (o) => {
      const p = pos.get(o),
        r = o.rotation;
      if (p && (o.position.x !== p[0] || o.position.y !== p[1] || o.position.z !== p[2] || r._x !== p[3] || r._y !== p[4] || r._z !== p[5] || o.scale.x !== p[6])) o.userData.dyn = true;
      if (o === root || !o.userData.zone) o.children.forEach(look);
    };
    look(root);
  };

  // ---- Ζέσταμα ----
  // Όλα τα προγράμματα σχεδίασης, οι υφές και τα σχήματα ενός τόπου ανεβαίνουν στην κάρτα γραφικών πριν φανεί. Αλλιώς
  // ανέβαιναν την πρώτη φορά που έστριβε η κάμερα προς το μέρος τους, και η εικόνα κόλλαγε. Τα προγράμματα ζητιούνται όλα
  // μαζί και ο οδηγός γραφικών τα ετοιμάζει παράλληλα· εδώ μόνο ρωτάμε ποια τελείωσαν.
  const seen = new Set(),
    asked = new Set(),
    box = new THREE.Scene();
  box.autoUpdate = false;
  let lamps = null;
  const linked = function* (R, k, a, b) {
    const G = R.getContext ? R.getContext() : {},
      X = G.getExtension && G.getExtension("KHR_parallel_shader_compile"),
      Q = ((R.info && R.info.programs) || []).filter((p) => !asked.has(p)),
      of = Q.length;
    Q.forEach((p) => asked.add(p));
    const t0 = now();
    while (Q.length) {
      const i = X ? Q.findIndex((p) => !p.program || G.getProgramParameter(p.program, X.COMPLETION_STATUS_KHR)) : 0;
      if (i < 0) {
        yield 0; // κανένα έτοιμο ακόμη: ξαναρωτάμε σε λίγο
        continue;
      }
      const p = Q.splice(i, 1)[0];
      p.getUniforms && p.getUniforms();
      S.p[k] = a + (b - a) * (1 - Q.length / of);
      yield 1;
    }
    S.t.link = (S.t.link || 0) + now() - t0;
  };
  // out: σκιές του φεγγαριού (αυλή, πίστες), inn: χωρίς
  const warm = function* (k, list, a, b) {
    const span = (x, y) => [a + (b - a) * x, a + (b - a) * y];
    if (!lamps) (lamps = []), scene.traverse((o) => o.isLight && o.layers.test(cam.layers) && !LIGHTS.src.includes(o) && lamps.push(o));
    const tex = [],
      draw = [];
    for (const o of list) {
      if (o.geometry && o.layers.mask !== 8) draw.push(o);
      for (const m of [].concat(o.material || [])) {
        let dyn = o.isInstancedMesh;
        for (let p = o; p && !dyn; p = p.parent) dyn = p.userData.dyn && p !== NP;
        const out = k === "yard" || k === "lvl" || k === "people" || dyn,
          inn = (k !== "yard" && k !== "lvl") || (dyn && !o.isInstancedMesh);
        for (const first of [true, false]) {
          if (first ? !(out && POST.on) : !(inn || !POST.on)) continue;
          const key = m.uuid + (o.isInstancedMesh ? "i" : "") + (o.isSkinnedMesh ? "s" : "") + (first ? "o" : "n");
          if (seen.has(key)) continue;
          seen.add(key);
          const was = moon.castShadow;
          moon.castShadow = first;
          box.fog = scene.fog;
          box.environment = scene.environment;
          box.children = lamps.concat(Object.create(o, { children: { value: [] }, material: { value: m } }));
          POST.on && rend.setRenderTarget(POST.dummy); // ίδια κωδικοποίηση χρώματος με τον πίνακα HDR
          try {
            rend.compile(box, cam);
          } catch (e) {
            console.error(e);
          }
          rend.setRenderTarget(null);
          moon.castShadow = was;
          yield 1;
        }
        if (seen.has(m)) continue;
        seen.add(m);
        for (const q in m) {
          const t = m[q];
          if (t && t.isTexture && t.image && !seen.has(t)) seen.add(t), tex.push(t);
        }
      }
    }
    for (const t of tex) {
      rend.initTexture && rend.initTexture(t);
      yield 1;
    }
    yield* linked(rend, k, ...span(0.1, 0.85));
    // σχήματα: ζωγραφίζονται λίγα λίγα σε έναν πίνακα 2×2
    const outside = k === "yard" || k === "lvl",
      paint = (part) => {
        const auto = rend.shadowMap.autoUpdate,
          need = rend.shadowMap.needsUpdate,
          was = moon.castShadow;
        rend.shadowMap.autoUpdate = rend.shadowMap.needsUpdate = false;
        moon.castShadow = outside && POST.on;
        box.fog = scene.fog;
        box.environment = scene.environment;
        box.children = lamps.concat(part.map((o) => Object.create(o, { children: { value: [] }, frustumCulled: { value: false }, visible: { value: true }, layers: { value: cam.layers } })));
        rend.setRenderTarget(POST.on ? POST.dummy : null);
        try {
          rend.render(box, cam);
        } catch (e) {
          console.error(e);
        }
        rend.setRenderTarget(null);
        rend.shadowMap.autoUpdate = auto;
        rend.shadowMap.needsUpdate = need;
        moon.castShadow = was;
      };
    let part = [],
      n = 0;
    for (let i = 0; i < draw.length; i++) {
      const o = draw[i],
        g = o.geometry;
      if (seen.has(g) || o.isSprite) continue;
      seen.add(g);
      part.push(o);
      n += ((g.attributes.position && g.attributes.position.count) || 0) + 800;
      if (n < 16000) continue;
      if (POST.on) paint(part);
      part = [];
      n = 0;
      S.p[k] = a + (b - a) * (0.85 + (0.15 * i) / draw.length);
      yield 1;
    }
    if (part.length && POST.on) paint(part);
  };
  const under = (r) => {
    const L = [];
    r.traverse((o) => L.push(o));
    return L;
  };

  // Μία αληθινή εικόνα του πρώτου τόπου πίσω από την οθόνη φόρτωσης: σκιές, επεξεργασία εικόνας, τα μεγέθη των πινάκων.
  const shot = (k) => {
    const yard = k === "yard",
      cull = [],
      hid = [],
      on = INT.on,
      see = (o) => !o.visible && (hid.push(o), (o.visible = true)),
      cp = cam.position.clone(),
      cq = cam.quaternion.clone(),
      pp = PL.clone();
    INT.on = yard;
    roots(k).forEach(see);
    roots(k).concat(player).forEach((r) => r.traverse((o) => (o.isMesh || o.isPoints || o.isSprite) && o.frustumCulled && (cull.push(o), (o.frustumCulled = false))));
    if (yard) PL.set(0, SNH(0, 113), 113), cam.position.set(0, 2.4 + PL.y, 109), cam.lookAt(0, 1.6 + PL.y, 117);
    try {
      LIGHTS.tick(1);
      torch.shadow.needsUpdate = true;
      if (POST.on) POST.render(0.016);
      else rend.render(scene, cam);
    } catch (e) {
      console.error(e);
    }
    INT.on = on;
    PL.copy(pp);
    cam.position.copy(cp);
    cam.quaternion.copy(cq);
    cull.forEach((o) => (o.frustumCulled = true));
    hid.forEach((o) => (o.visible = false));
  };

  // ---- Η ετοιμασία ενός τόπου ----
  const files = function* (k, w) {
    while (!LOAD.done(k)) {
      S.p[k] = w * LOAD.part([k]);
      yield 0;
    }
    S.p[k] = w;
  };
  const crew = function* (k) {
    for (const q of NPCQ.slice()) {
      if (q.done || (k === "lvl" ? home.has(q) : home.get(q) !== k)) continue;
      const t0 = now();
      while (!NPC.can(q) && NPC.on && now() - t0 < 20000) {
        if (["folk", "hero_anims"].some((f) => (LOAD.files["assets/models/" + f + ".glb"] || {}).st === "bad")) return; // χάθηκε: μένουν οι απλές φιγούρες
        yield 0;
      }
      if (NPC.can(q)) NPC.one(q);
      yield 1;
    }
  };
  const PLACE = {
    *core(k) {
      yield* files(k, 0.55);
      S.t.files = now();
      const t0 = now();
      while (HUMAN.set && !HUMAN.set() && now() - t0 < 5000) yield 0;
      if (HUMAN.waits && HUMAN.waits()) {
        // η αποθηκευμένη μορφή του παίκτη είναι ένα από τα τέρατα
        const t1 = now();
        while (!(NPC.ready && (MON.done || MON.G[monOf()])) && now() - t1 < 15000) yield 0;
        if (NPC.ready) HUMAN.setForm(HUMAN.form);
      }
      yield 1;
      const hr = window.HOME_WARM && HOME_WARM();
      if (hr) yield* linked(hr, k, 0.6, 0.95);
      if (window.HOME_FRAME) HOME_FRAME(); // ο ήρωας είναι εκεί μόλις σβήσει η εικόνα φόρτωσης
      S.t.hero = now();
    },
    *lvl(k) {
      // Η πίστα χτίζεται όταν ανοίξει (LVL.start). Εδώ μόνο κατεβαίνουν τα αρχεία της.
      yield* files(k, 1);
      if (!LVL.on || !LVL.grp) return;
      NPC.number();
      yield* crew(k);
      const cast = NPCQ.filter((q) => !home.has(q)).flatMap((q) => under(q.g)).concat((MON.actors || []).flatMap((q) => under(q.g))); // και όσα οδηγεί η πίστα (js/02g-drowned.js)
      yield* warm(k, under(LVL.grp).concat(cast, under(player)), 0.3, 1);
    },
  };
  const monOf = () => ((f) => ({ nutcracker: "demios" })[f] || f)(HUMAN.form.replace("2", "")); // «2»: η σκοτεινή του εμφάνιση
  const place = function* (k) {
    yield* files(k, 0.4);
    while (now() - posT < 500) yield 0;
    yield* crew(k);
    S.p[k] = 0.5;
    const R = roots(k),
      t0 = now();
    let rest = [];
    if (!S.scene) {
      // ό,τι δεν ανήκει σε καμία ζώνη (ήρωας, ουρανός, χιόνι, φώτα): μαζί με τον πρώτο τόπο
      S.scene = true;
      still(scene);
      SPEED.n = yield* SPEED.passG(scene, []);
      scene.traverse((o) => {
        for (let p = o; p; p = p.parent) if (p.userData.zone || pals.has(p)) return;
        rest.push(o);
      });
    }
    for (const r of R) {
      still(r);
      yield 1;
      const inner = [];
      SPEED.n += yield* SPEED.passG(r, inner);
      for (const z of inner) SPEED.n += yield* SPEED.passG(z, []);
    }
    S.t.merge = (S.t.merge || 0) + now() - t0;
    S.p[k] = 0.6;
    const cast = NPCQ.filter((q) => home.get(q) === k).flatMap((q) => under(q.g));
    yield* warm(k, R.flatMap(under).concat(cast, rest), 0.6, 1);
    if (k === "pr" && !PNAV.box) navInit(); // οι δρόμοι των φρουρών (js/17b)
    if (k === S.first[S.first.length - 1]) {
      QUAL.set(QUAL.i);
      yield 1;
      shot(k);
    }
  };
  const pals = new Set();

  // ---- Ο εκτελεστής ----
  // Προχωρά τον πρώτο τόπο της σειράς που δεν περιμένει κάτι. Πριν από κάθε βήμα ξανακοιτά τη σειρά, ώστε ο επείγων να περνά.
  const live = {};
  // Μια πίστα δεν χρειάζεται τους τόπους του Πόλου: όσο ανοίγει ή παίζεται, δεν κατεβαίνουν και δεν ανεβαίνουν στην κάρτα.
  const inLvl = () => SPEED.ready && typeof LVL !== "undefined" && (LVL.wait || (LVL.on && state === "play"));
  LOAD.cap = () => (inLvl() ? Math.max(...["lvl", "people", "mon"].map((k) => LOAD.order.indexOf(k))) : 1e9);
  // Γυρίζουμε από πίστα: πρώτα φεύγει εκείνη από την κάρτα γραφικών, μετά ξυπνούν οι υφές του Πόλου. Όχι αμέσως (ms): μετά
  // από ήττα ανοίγει πάλι η ίδια πίστα, και θα γινόταν δύο φορές όλη η δουλειά. true: δεν είναι ακόμη έτοιμες.
  // Πίστα που περιμένει παγωμένη πίσω από την αρχική (LVL.on) μένει ολόκληρη: το SG_WAKE τη συνεχίζει στο ίδιο καρέ.
  // Ως τότε δεν ζεσταίνονται τόποι του Πόλου: οι υφές τους κοιμούνται.
  const back = (ms) => {
    if (LVL.on) return TEXMEM.missing();
    const late = now() - (LVL.left || 0) > ms;
    if (!TEXMEM.missing()) return false;
    if (late && !LVL.wait) LVL.rest();
    return TEXMEM.missing(late && !LVL.wait);
  };
  S.step = () => {
    const top = SPEED.ready ? LOAD.cap() : S.first.length;
    if (!inLvl() && back(10000)) return false;
    if (JOBS.one(top)) return true;
    for (let i = 0; i < LOAD.order.length && i <= top; i++) {
      const k = LOAD.order[i];
      if (S.ok[k]) continue;
      live[k] = live[k] || (PLACE[k] || place)(k);
      let r;
      try {
        r = live[k].next();
      } catch (e) {
        console.error(e);
        r = { done: true };
      }
      if (r.done) {
        S.ok[k] = true;
        S.p[k] = 1;
        S.t[k] = now();
        return true;
      }
      if (r.value) return true;
    }
    return false;
  };
  S.run = (ms) => {
    const t0 = now();
    let n = 0;
    while (S.step()) {
      n++;
      if (now() - t0 >= ms) break;
    }
    return n;
  };
  // Αυτή η πίστα έφυγε από την κάρτα γραφικών: την επόμενη φορά ζεσταίνεται πάλι πίσω από την οθόνη της.
  S.forget = (id, geo) => {
    S.built.delete(id);
    geo.forEach((g) => seen.delete(g));
  };
  S.built = new Set();
  S.want = (k) => {
    LOAD.order = [k].concat(LOAD.order.filter((q) => q !== k));
    if (!S.ok.core) LOAD.order = ["core"].concat(LOAD.order.filter((q) => q !== "core"));
  };
  S.all = () => LOAD.order.every((k) => S.ok[k]);

  // ---- Ξεκίνημα ----
  S.begin = () => {
    window.SG_BEGUN = true;
    SPEED.begun = true;
    if (SPEED.on) DOORS.forEach((g) => SPEED.fuse(g)); // κάθε φύλλο ένα σχήμα ανά υλικό· όσο είναι κλειστό ενώνεται με τα ακίνητα
    // Ένα από κάθε τέρας περιμένει έτοιμο για το πρώτο κυνηγητό
    const spare = MON.KINDS.map((_, i) => HALL.mk(i, i, -300));
    NPCQ.forEach((q) => ((q.g.userData.dyn = true), home.set(q, placeOf(q)), pals.add(q.g)));
    NPC.number && NPC.number();
    spare.forEach(HALL.free);
    scene.traverse((o) => {
      if (o.isMesh || o.isGroup) pos.set(o, [o.position.x, o.position.y, o.position.z, o.rotation._x, o.rotation._y, o.rotation._z, o.scale.x]);
    });
    posT = now();
    S.first = S.guess();
    const rest = ["yard", "people", "house", "mon", "west", "ws", "pr", "fac"].filter((k) => !S.first.includes(k));
    LOAD.order = ["core"].concat(S.first, rest);
    if (HUMAN.waits && HUMAN.waits()) LOAD.NEED.core = new RegExp(LOAD.NEED.core.source + "|folk|mon_" + monOf());
    LOAD.first = S.first.length;
    LOAD.pump();
    S.t.scripts = now();
    drive();
  };
  // Ως το PLAY δουλεύει όσο μπορεί, με μικρές ανάσες για να γράφεται το ποσοστό.
  const drive = () => {
    if (!SPEED.ready) {
      const n = S.run(24);
      if (S.ok.core && S.first.every((k) => S.ok[k])) return go();
      return void setTimeout(drive, n ? 0 : 6);
    }
  };
  const go = () => {
    SPEED.ready = true;
    S.t.play = now();
    LOAD.first = 0;
    LOAD.pump();
    if (!S.off) {
      sounds();
      DREAD.load(); // μετά το PLAY, ποτέ πριν
      report();
    }
  };
  // Φωνές και όργανα της μουσικής: στο δεύτερο νήμα. Χωρίς αυτό φτιάχνονται όπως παλιά, στην πρώτη χρήση ή τελευταία από όλα.
  const sounds = async () => {
    const L = MON.KINDS.map((k) => ["voice", k]).concat(SCORE.NAMES.map((k) => ["score", k]));
    for (const [w, k] of L) {
      const to = w === "voice" ? VOICE.B : SCORE.I;
      if (to[k]) continue;
      try {
        const v = await PREP.run(w, k);
        to[k] = to[k] || Object.assign(v, { buf: null });
      } catch (e) {
        JOBS.q.push({ u: "sound", f: () => (w === "voice" ? VOICE : SCORE).make(k) });
      }
    }
    S.t.sounds = now();
  };

  // Οι φωτογραφίες των ενθυμίων για τις θήκες της οθόνης θέλουν δικά τους προγράμματα σχεδίασης: βγαίνουν μόνο στην
  // αρχική, ή στο μαύρο της εισόδου στο σπίτι. Αν δεν προλάβουν, βγαίνει η καθεμία όταν χρειαστεί.
  let gift = 0;
  const album = () => {
    if (gift >= gifts.length || !S.ok.house || !GUIDE.gift || (state === "play" && !INT.enter)) return;
    GUIDE.gift(gift++);
  };

  // ---- Κάθε καρέ ----
  const calm = () => !AW.length && !SUM.q.length && st !== "chase" && !SHOCK.on && !PRI.al && !WATCH.on;
  S.slice = 3; // χιλιοστά ανά καρέ την ώρα του παιχνιδιού
  S.tick = () => {
    if (S.off || !SPEED.ready || S.held) return;
    if (LOAD.capped && !inLvl()) (LOAD.capped = false), LOAD.pump();
    album();
    if (LVL.on && state === "play") return; // μέσα σε άλλη πίστα ο Πόλος περιμένει
    // Ο Στρατηγός δεν βγαίνει για κυνήγι πριν ετοιμαστούν τα τέρατα που φωνάζει.
    if (state === "play" && !S.ok.mon && !INT.on && !PRI.on && st === "out" && tm < 3) tm = 3;
    if (S.all() && !JOBS.q.length) return;
    if (state === "play" && !calm()) return;
    const t0 = now();
    S.run(state === "play" ? S.slice : 8);
    if (state === "play") S.worst = Math.max(S.worst, now() - t0);
  };

  // ---- Αναμονή, όταν ο παίκτης προλάβει την ετοιμασία ----
  let from = 0;
  // true: το παιχνίδι στέκεται. Το ρωτά ο βρόχος πριν από κάθε καρέ.
  S.wait = () => {
    if (S.off || !SPEED.ready) return false;
    const need = ZONES.need(),
      k = TEXMEM.redo ? "core" : need.find((q) => !S.ok[q]) || (!LVL.on && need.length && back(500) ? need[0] : null);
    if (!k) {
      if (S.held) {
        const d = now() - from;
        S.holds.push([S.held, Math.round(d)]);
        S.held = null;
        tStart += d;
        if (P8.dl) P8.dl += d;
        document.documentElement.classList.remove("hold");
      }
      return false;
    }
    if (!S.held) from = now();
    if (S.held !== k) (S.held = k), S.want(k);
    S.run(30);
    if (now() - from > 250) {
      document.documentElement.classList.add("hold");
      face(S.p[k] || 0);
    }
    return true;
  };

  // Πίστες: πρώτα ό,τι χρειάζονται, μετά χτίζονται, και φαίνονται αφού ζεσταθούν.
  if (typeof LVL !== "undefined" && LVL.start) {
    const s0 = LVL.start,
      built = S.built,
      base = LOAD.NEED.lvl;
    LVL.start = async function (id, s) {
      if (S.off) return s0.call(this, id, s);
      LVL.wait = true;
      try {
        S.want("mon");
        S.want("people");
        S.want("lvl");
        // ποιες υφές έχει η καθεμία (js/31-level-run.js, js/31c-greenland-look.js)
        LOAD.NEED.lvl = id === "iceland" ? /textures\/(snow|pipe|factory_floor|factory_wall|prison_wall|prison_floor)_[a-z]+\.|fir_|folk|mon_|drowned/ : base;
        if (MON.ask) MON.ask(id); // πλάσματα που υπάρχουν μόνο σε αυτή την πίστα
        const t0 = now();
        while (!(LOAD.done("lvl") && NPC.ready && MON.done) && now() - t0 < 30000 && (NPC.on || !LOAD.done("lvl"))) {
          if (LOAD.done("lvl") && (now() - t0 > 12000 || (LOAD.files["assets/models/folk_c.glb"] || {}).st === "bad")) break; // κάτι χάθηκε: η πίστα παίζεται με τις απλές φιγούρες
          S.run(24);
          document.documentElement.classList.toggle("hold", now() - t0 > 250);
          face(0.6 * LOAD.part(["lvl"]));
          await new Promise((k) => setTimeout(k, 4));
        }
        await s0.call(this, id, s);
        if (!built.has(id)) {
          built.add(id);
          delete live.lvl;
          S.ok.lvl = false; // το ZONES.need κρατά το παιχνίδι ώσπου να ζεσταθεί ό,τι χτίστηκε
        }
      } catch (e) {
        built.delete(id);
        document.documentElement.classList.remove("hold");
        throw e;
      } finally {
        LVL.wait = false;
      }
    };
  }
  S.stuck = () => typeof LVL !== "undefined" && LVL.wait;

  // ---- Πρόοδος ----
  // Το ποσοστό είναι πραγματική δουλειά: scripts, αρχεία του πρώτου τόπου, και πόσα προγράμματα σχεδίασης τελείωσαν.
  const ld = document.getElementById("load"),
    num = document.getElementById("ldN"),
    el = document.getElementById("bPlay");
  let last = -1;
  const face = (p) => {
    const n = p >= 1 ? 100 : Math.min(99, Math.floor(100 * p));
    if (n === last || !ld || !num) return;
    last = n;
    ld.style.setProperty("--p", n + "%");
    ld.setAttribute("aria-valuenow", n);
    num.textContent = n + "%";
  };
  let shown = 0;
  const iv = setInterval(() => {
    const ks = ["core"].concat(S.first),
      a = (window.SG_BOOT && SG_BOOT()) || 0.15;
    shown = Math.max(shown, SPEED.ready ? 1 : a + (0.99 - a) * (ks.reduce((n, k) => n + (S.p[k] || 0), 0) / ks.length));
    face(shown);
    if (el) el.style.setProperty("--p", (100 * shown).toFixed(1) + "%");
    if (!SPEED.ready) return;
    clearInterval(iv);
    document.documentElement.classList.add("ready");
  }, 80);

  // ---- Αναφορά φόρτωσης ----
  // Μετριέται σε κάθε άνοιγμα και μένει μόνο στη συσκευή (τα πέντε τελευταία). Φαίνεται στην αρχική με το κλειδί δοκιμών.
  let rep = null;
  const report = () => {
    const t = S.t,
      E = performance.getEntriesByType ? performance.getEntriesByType("resource") : [],
      net = E.reduce((n, e) => n + (e.transferSize || 0), 0) / 1048576,
      s = (a) => (a / 1000).toFixed(1);
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    rep = {
      play: +s(t.play), js: +s(t.scripts), files: +s(t.files || 0), hero: +s(t.hero || 0), merge: Math.round(t.merge || 0), link: Math.round(t.link || 0),
      prog: (rend.info && rend.info.programs && rend.info.programs.length) || 0, mb: +net.toFixed(1), again: LOAD.again, rep: sw ? 1 : 0, first: S.first.join("+"),
    };
    // πόσο περίμενε η σελίδα πριν δώσει έστω ένα byte: στο κινητό, ο έλεγχος για καινούργια έκδοση (sw.js, ως 4,5 δευτερόλεπτα)
    const nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    rep.open = nav ? +s(nav.responseStart || 0) : 0;
    window.LOADREP = rep;
    try {
      localStorage.setItem("sg_load", JSON.stringify([rep].concat(JSON.parse(localStorage.getItem("sg_load") || "[]")).slice(0, 5)));
    } catch (e) {}
    setInterval(board, 700);
    board();
  };
  const board = () => {
    let b = document.getElementById("ldRep");
    if (!LV.test || !rep) return void (b && b.remove());
    if (!b) {
      b = document.createElement("div");
      b.id = "ldRep";
      document.getElementById("home").appendChild(b);
    }
    let old = [];
    try {
      old = JSON.parse(localStorage.getItem("sg_load") || "[]").map((q) => q.play + (q.open > 1 ? "(" + q.open + ")" : "") + (q.rep ? "↻" : "①"));
    } catch (e) {}
    const done = LOAD.order.filter((k) => S.ok[k]).length;
    b.textContent =
      "PLAY " + rep.play + " s  " + (rep.rep ? "↻ repeat" : "① first") +
      "\nnet " + rep.mb + " MB" + (rep.again ? "  retry " + rep.again : "") +
      "\nopen " + rep.open + "  scripts " + rep.js + "  files " + rep.files + "  hero " + rep.hero +
      "\nmerge " + rep.merge + " ms  shaders " + rep.prog + " / " + rep.link + " ms" +
      "\nstages " + done + "/" + LOAD.order.length + (S.all() ? "  " + (Math.max(...LOAD.order.map((k) => S.t[k] || 0)) / 1000).toFixed(1) + " s" : "") +
      "\nwaits " + (S.holds.map((h) => h[0] + " " + (h[1] / 1000).toFixed(1)).join(", ") || "0") + "  max " + S.worst.toFixed(0) + " ms" +
      "\nastc " + (GPUTEX.can ? "yes" : GPUTEX.why) + (GPUTEX.on ? "  on " + GPUTEX.used + (GPUTEX.bad ? "  bad " + GPUTEX.bad : "") : "") +
      "\nlast " + old.join(" ");
  };
  return S;
})();

// Ο βρόχος του παιχνιδιού (js/10-main-loop.js) περνά πρώτα από εδώ: όσο ο τόπος δεν είναι έτοιμος, ο χρόνος δεν τρέχει.
{
  const frame = loop;
  loop = function () {
    if (!STAGE.stuck() && !STAGE.wait()) {
      frame();
      return STAGE.tick();
    }
    requestAnimationFrame(loop);
    clock.getDelta();
  };
}
