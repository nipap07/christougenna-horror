// Ο ήρωας: μοντέλο ανθρώπου με σκελετό και έτοιμες κινήσεις. Αγόρι ή κορίτσι, από το μενού εμφάνισης.
//
// Το `player` (js/02-characters.js) είναι μόνο ένας άδειος «σκελετός λογικής»: κόμβοι χωρίς σχήματα,
// που το παιχνίδι στρίβει όπως πάντα. Εδώ το μοντέλο κρέμεται πάνω του και διαλέγει κίνηση από την
// κατάσταση του παιχνιδιού. Το ίδιο μοντέλο δείχνει και η αρχική οθόνη (HUMAN.make).
//
// Χρώματα: στις εικόνες του σώματος το πουλόβερ και το παντελόνι είναι ουδέτερο γκρι. Ο χάρτης
// man_mask.png ή woman_mask.png λέει ποιο σημείο είναι δέρμα, πουλόβερ, παντελόνι ή παπούτσι, και το χρώμα μπαίνει
// εδώ (HUMAN.setLook), ώστε να δουλεύει το μενού εμφάνισης.
const HUMAN = {
  ready: false,
  list: [],
  look: { coat: 0x5c7a6d, pants: 0x3f4c61, skin: 0xc68d62 },
};
(function () {
  if (!THREE.GLTFLoader) return;
  const GL = new THREE.GLTFLoader(),
    fem = (() => {
      // κορίτσι: από το μενού εμφάνισης (αποθηκευμένη επιλογή) ή με ?f στη διεύθυνση
      if (/[?&]f\b/.test(location.search)) return true;
      try {
        return localStorage.getItem("sg_girl") === "1";
      } catch (e) {
        return false;
      }
    })(),
    MAN = "assets/models/man_c", // το σχήμα του man.glb με ξαναβαμμένο δέρμα (tools/colour/people.py)
    dir = "assets/models/" + (fem ? "woman" : "man"),
    BODY = dir + "_c.glb",
    HAIRS = dir + "_hair_c.glb",
    SKIN0 = 0xc68d62, // ο τόνος δέρματος που έχει ήδη η εικόνα
    GREY = 205;
  HUMAN.girl = fem;
  let mask = null;
  const readMask = (src, done, lost) => {
    const mi = new Image();
    mi.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = mi.width;
      const x = c.getContext("2d");
      x.drawImage(mi, 0, 0);
      done({ n: mi.width, d: x.getImageData(0, 0, mi.width, mi.width).data });
    };
    mi.onerror = lost || null;
    mi.src = src;
  };
  readMask(dir + "_mask.png", (m) => {
    mask = m;
    HUMAN.list.forEach(paint);
  }, () => (HUMAN.bad = true));
  // Ο ήρωας υπάρχει δύο φορές (αρχική οθόνη και παιχνίδι) με την ίδια ζωγραφισμένη εικόνα. Έτοιμος: ντυμένος, βαμμένος, με μαλλιά.
  const DYE = {};
  HUMAN.set = () => HUMAN.bad || (HUMAN.list.length === HUMAN.asked && !!mask && HUMAN.list.every((I) => I.hair && I.src && I.src.painted));
  LOAD.pre(BODY);
  LOAD.pre(HAIRS);
  LOAD.pre("assets/models/hero_anims.glb");

  // Βάφει την εικόνα του σώματος: το δέρμα στον τόνο που διάλεξε ο παίκτης. Από το ζωγραφιστό ρούχο φαίνεται
  // μόνο λίγο στον λαιμό και στον καρπό (φανέλα).
  function paint(I) {
    const MK = I.mask || mask;
    if (!MK || !I.src) return;
    const F = I.look ? {} : FORM[HUMAN.form] || FORM.survivor,
      L = I.look || HUMAN.look, // look: ο παππούς της ιστορίας, με δικό του σταθερό δέρμα
      under = F.under || 0x17171a,
      legs = F.tights || under,
      key = [L.skin, under, legs].join();
    if (I.src.painted === key) return;
    I.src.painted = key;
    const n = I.src.width,
      d = I.src.getContext("2d").getImageData(0, 0, n, n),
      p = d.data,
      ch = (c, s) => ((c >> s) & 255) / 255,
      coat = [16, 8, 0].map((s) => ch(under, s)),
      pants = [16, 8, 0].map((s) => ch(legs, s)),
      skin = [16, 8, 0].map((s) => ch(L.skin, s) / ch(SKIN0, s)),
      k = MK.n / n;
    for (let y = 0; y < n; y++) {
      const my = Math.floor(y * k) * MK.n;
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4,
          m = MK.d[(my + Math.floor(x * k)) * 4];
        if (m < 43) {
          p[i] = Math.min(255, p[i] * skin[0]);
          p[i + 1] = Math.min(255, p[i + 1] * skin[1]);
          p[i + 2] = Math.min(255, p[i + 2] * skin[2]);
        } else if (m < 213) {
          const c = m < 128 ? coat : pants,
            g = p[i] / GREY;
          p[i] = Math.min(255, 255 * c[0] * g);
          p[i + 1] = Math.min(255, 255 * c[1] * g);
          p[i + 2] = Math.min(255, 255 * c[2] * g);
        }
      }
    }
    I.out.getContext("2d").putImageData(d, 0, 0);
    I.tex.needsUpdate = true;
  }
  // Αλλάζει χρώματα. Τα ρούχα βάφονται αμέσως (υλικό)· η εικόνα του σώματος ξαναζωγραφίζεται μόνο για το δέρμα.
  HUMAN.setLook = function (look) {
    Object.assign(HUMAN.look, look);
    HUMAN.list.forEach((I) => (dye(I), paint(I)));
  };

  // ---- Μορφές (Appearance ➜ Form) ----
  // Κάθε μορφή έχει τα δικά της ρούχα (js/02a-cloth.js) και εξαρτήματα πάνω στα κόκαλα: τις ίδιες στολές που
  // φορούν οι άλλοι χαρακτήρες (NPC.dress). dye: ποια κομμάτια βάφει το χρώμα «coat» του μενού, και πόσο φωτεινά.
  const FORM = {
      survivor: { wear: { boots: 0x2a1a10 }, dye: { coat: 1 } },
      elf: { kind: "clean", wear: { style: 1, boots: 0x15120f, fabric: { coat: "wool" } }, dye: { coat: 1 } },
      santa: { kind: "gen", wear: { style: 3, boots: 0x0a0707, noHead: true, fabric: { coat: "wool" } }, dye: { coat: 0.7, hung: 1 } },
      nutcracker: { mon: "demios", wear: { boots: 0x2a1a10 }, dye: {} },
      giatros: { mon: "giatros", wear: { boots: 0x2a1a10 }, dye: {} },
      archiereas: { mon: "archiereas", wear: { boots: 0x2a1a10 }, dye: {} },
      chasapis: { mon: "chasapis", wear: { boots: 0x2a1a10 }, dye: {} },
      thermastis: { mon: "thermastis", wear: { boots: 0x2a1a10 }, dye: {} },
      plasma: { mon: "plasma", wear: { boots: 0x2a1a10 }, dye: {} },
      shade: { kind: "shade", wear: { style: 3, coat: 0x0b0b0e, pants: 0x0b0b0e, boots: 0x0a0707, noHead: true, fabric: { coat: "wool" } }, dye: {} },
      reindeer: { kind: "grandpa", wear: { style: 6, boots: 0x241a14, beard: 0xcfcabf }, dye: { coat: 1 } },
    },
    GREY_HAIR = [0.62, 0.6, 0.56], // Grandpa
    HAIR = fem ? [0.2, 0.112, 0.066] : [0.1, 0.066, 0.046]; // ζεστό καστανό · σκούρο καστανό
  // οι σκοτεινές εμφανίσεις των έξι τεράτων (js/02f-looks.js): η ίδια μορφή με ένα «2» στο όνομα
  Object.keys(FORM).forEach((k) => FORM[k].mon && (FORM[k + "2"] = Object.assign({ look: true }, FORM[k])));
  function wear(I) {
    if (!I.at) return;
    I.on.splice(0).forEach((a) => {
      a.traverse((o) => o.geometry && !o.geometry.userData.keep && o.geometry.dispose());
      a.parent.remove(a);
    });
    for (const k in I.cloth) I.body.parent.remove(I.cloth[k]);
    if (I.mon) {
      I.body.parent.remove(I.mon.mesh);
      I.mon.eyes.forEach((e) => e.parent.remove(e));
      for (const k in I.mon.prop) I.bones[k].position.divideScalar(I.mon.prop[k]);
      I.mon = null;
    }
    const kind = (FORM[HUMAN.form] || FORM.survivor).mon;
    if (kind && typeof MON !== "undefined") {
      I.mon = MON.wear(kind, I.bones, I.body, FORM[HUMAN.form].look);
      if (I.mon) for (const k in I.mon.prop) I.bones[k].position.multiplyScalar(I.mon.prop[k]);
    }
    I.body.visible = !I.mon;
    if (I.mon) {
      I.cloth = {};
      [I.hair, I.brow, I.eyes].forEach((h) => h && (h.visible = false));
      return;
    }
    if (I.hair) I.hair.visible = I.brow.visible = true;
    const F = FORM[HUMAN.form] || FORM.survivor,
      n = { L: { kind: F.kind, hero: true }, bones: I.bones, J: I.T.J, T: I.T, cloth: [], wear: Object.assign({ coat: HUMAN.look.coat, pants: HUMAN.look.pants }, F.wear) },
      hair = F.kind === "grandpa" ? GREY_HAIR : HAIR;
    [I.hair, I.brow].forEach((h) => {
      if (!h) return;
      h.visible = !n.wear.noHead; // μέσα στην κουκούλα δεν φαίνεται πρόσωπο
      h.material.color.setRGB(...hair);
    });
    I.eyes.visible = !n.wear.noHead;
    if (fem) n.wear.beard = null; // η γιαγιά φορά μόνο τα γυαλιά
    if (F.kind && typeof NPC !== "undefined" && NPC.dress) {
      n.eyes = ["y", "r"].map((c) => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8));
        e.userData.eye = c;
        return e;
      });
      const hands = [I.bones.hand_l, I.bones.hand_r],
        had = hands.map((b) => b.children.slice());
      NPC.dress(n, (name) => {
        const a = I.at[name === "Head" && n.wear.noHead ? "hood" : name].clone(false);
        I.bones[name].add(a);
        I.on.push(a);
        return a;
      });
      // ό,τι μπήκε κατευθείαν στα χέρια (νύχια της Σκιάς) φεύγει μαζί με τη στολή
      hands.forEach((b, i) => I.on.push(...b.children.filter((o) => !had[i].includes(o))));
      I.on.forEach((a) => {
        if (a.children.length > 1) SPEED.fuse(a);
        a.traverse((o) => o.isMesh && ((o.castShadow = true), (o.frustumCulled = false)));
      });
    }
    I.cloth = TONES.wear(CLOTH.put(I.body, I.T, n.wear, true, n.cloth), I.T, n.wear.style); // πτυχές, φθορά, δεύτερα ρούχα (js/02g-tones.js)
    if (I.hair) {
      I.hairAll = I.hairAll || I.hair.geometry;
      I.hair.geometry = n.trim ? CLOTH.trimHair(I.hairAll, n.trim[0] * I.T.tall, n.trim[1]) : I.hairAll;
    }
    dye(I);
    paint(I);
  }
  function dye(I) {
    if (!I.cloth) return;
    const F = FORM[HUMAN.form] || FORM.survivor,
      tint = (k, c, s) => I.cloth[k] && I.cloth[k].material.color.copy(CLOTH.color(c)).multiplyScalar(1.5 * s);
    for (const k in F.dye) tint(k, HUMAN.look.coat, F.dye[k]);
    if (F.wear.pants !== null) tint("pants", HUMAN.look.pants, 1);
  }
  HUMAN.form = "survivor";
  HUMAN.waits = () => !!(FORM[HUMAN.form] || {}).mon; // η μορφή του θέλει μοντέλο που ίσως δεν έχει κατέβει ακόμη
  HUMAN.setForm = function (k) {
    HUMAN.form = k;
    HUMAN.list.forEach(wear);
  };

  // ---- Σώμα και παράστημα των δύο ηρώων ----
  // Δικό τους σώμα, πρόσωπο και μαλλιά (tools/lady, βάση MakeHuman, CC0) πάνω στον ίδιο σκελετό κινήσεων. Οι κινήσεις
  // φτιάχτηκαν για μυώδη υπερήρωα (ανοιχτά πόδια, χέρια μακριά, γροθιές): εδώ παίρνουν φυσικό παράστημα. Οι αλλαγές
  // γράφονται μία φορά πάνω στις ίδιες τις κινήσεις, άρα στο παιχνίδι δεν κοστίζουν τίποτα.
  // Το ίδιο παράστημα παίρνουν και οι άλλοι άνθρωποι (HUMAN.stance, js/02c-npc.js).
  let REST = {}; // η στάση του σκελετού που ισιώνεται τώρα
  function poise(b, scene) {
    scene.updateMatrixWorld(true);
    const R = {};
    for (const n in b) R[n] = { w: b[n].parent.getWorldQuaternion(new THREE.Quaternion()), q: b[n].quaternion.clone() };
    return R;
  }
  // [κόκαλο, άξονας (z: μέσα-έξω, x: μπρος-πίσω), μοίρες για το αριστερό· το δεξί παίρνει το αντίθετο στον z]
  const CARRY = {
    Idle_Loop: [["thigh", "z", -9], ["foot", "z", 8], ["upperarm", "z", -9], ["spine_01", "x", -3], ["neck_01", "x", -3]],
    Walk_Loop: [["thigh", "z", -6], ["foot", "z", 5.5], ["upperarm", "z", -9], ["spine_01", "x", -3]],
    Jog_Fwd_Loop: [["thigh", "z", -4], ["foot", "z", 3.5], ["upperarm", "z", -9], ["spine_01", "x", -2]],
  };
  // Όρθια πλάτη. Μετρημένο στο προφίλ: στις έτοιμες κινήσεις το στήθος έγερνε 26-28 μοίρες μπροστά και ο λαιμός έσπαγε πίσω,
  // σαν πίθηκος. Εδώ το στήθος, ο λαιμός και το κεφάλι ευθυγραμμίζονται και τα χέρια κρέμονται δίπλα στο σώμα.
  const STAND = {
    Idle_Loop: [["spine_03", "x", -25], ["neck_01", "x", 34], ["Head", "x", -21], ["upperarm", "x", 9], ["lowerarm", "y", 21]],
    Walk_Loop: [["spine_03", "x", -27], ["neck_01", "x", 31], ["Head", "x", -19], ["upperarm", "x", 15], ["lowerarm", "y", 21]],
    Jog_Fwd_Loop: [["spine_03", "x", -33], ["neck_01", "x", 30], ["Head", "x", -14]],
  };
  const EASE0 = fem ? 1 : 0.6; // ο άντρας κρατά λίγο πιο ανοιχτή στάση
  let EASE = EASE0;
  function carry(c, b) {
    const L = CARRY[c.name];
    if (!L) return;
    const r = new THREE.Quaternion(),
      p = new THREE.Quaternion(),
      v = new THREE.Vector3(),
      track = (n) => {
        const t = c.tracks.find((t) => t.name === n + ".quaternion");
        if (t && !t.mine) (t.values = t.values.slice()), (t.mine = true); // δύο κόκαλα μπορεί να μοιράζονται τις ίδιες τιμές
        return t;
      };
    L.map((q) => [q[0], q[1], q[2] * EASE]).concat(STAND[c.name]).forEach(([bone, axis, deg]) =>
      (b[bone] ? [[bone, 1]] : [[bone + "_l", 1], [bone + "_r", axis === "x" ? 1 : -1]]).forEach(([n, s]) => {
        const t = track(n);
        if (!t) return;
        // η στροφή ορίζεται στους άξονες του σώματος και μεταφέρεται στους άξονες του κόκαλου που κρατά αυτό
        v.set(axis === "x" ? 1 : 0, axis === "y" ? 1 : 0, axis === "z" ? 1 : 0).applyQuaternion(p.copy(REST[n].w).invert());
        r.setFromAxisAngle(v, (s * deg * Math.PI) / 180);
        for (let i = 0; i < t.values.length; i += 4) p.fromArray(t.values, i).premultiply(r).normalize().toArray(t.values, i);
      }),
    );
    // Χαλαρά δάχτυλα αντί για γροθιές. Το δεξί μένει πιο κλειστό, γιατί εκείνο κρατά το μαχαίρι.
    c.tracks.forEach((t) => {
      const m = /^((index|middle|ring|pinky|thumb)_0\d_([lr]))\.quaternion$/.exec(t.name);
      if (!m || !REST[m[1]]) return;
      if (c.name === "Idle_Loop") b.fist[m[1]] = new THREE.Quaternion().fromArray(t.values, 0); // κλειστή, για τα σκαλιά
      track(m[1]);
      for (let i = 0; i < t.values.length; i += 4) p.fromArray(t.values, i).slerp(REST[m[1]].q, (m[3] === "l" ? 0.68 : 0.3) * EASE).toArray(t.values, i);
    });
  }

  // Πιο ίσια πόδια: τα γόνατα έμεναν λυγισμένα και σε κάθε βήμα. Το πέλμα κρατά την κλίση του και η λεκάνη ανεβαίνει
  // όσο ακριβώς χρειάζεται για να πατά κάτω. [πόσο ισιώνει ο μηρός, πόσο η κνήμη]
  const LEGS = { Idle_Loop: [0.62, 0.6], Walk_Loop: [0.14, 0.36] };
  function legs(c, b, sole) {
    const K = LEGS[c.name];
    if (!K) return;
    const N = 40,
      names = ["pelvis"].concat(...["l", "r"].map((s) => ["thigh_" + s, "calf_" + s, "foot_" + s])),
      find = (n) => c.tracks.find((t) => t.name === n),
      Q = names.map((n) => find(n + ".quaternion")),
      P = find("pelvis.position");
    if (!P || Q.some((t) => !t)) return;
    const keep = names.map((n) => b[n].quaternion.clone()),
      p0 = b.pelvis.position.clone(),
      IQ = Q.map((t) => t.createInterpolant(new Float32Array(4))),
      IP = P.createInterpolant(new Float32Array(3)),
      times = new Float32Array(N + 1),
      out = names.map(() => new Float32Array(4 * (N + 1))),
      pos = new Float32Array(3 * (N + 1)),
      w = new THREE.Quaternion(),
      v = new THREE.Vector3(),
      low = () => {
        b.pelvis.updateMatrixWorld(true);
        return Math.min(...["l", "r"].map((s) => Math.min(b["foot_" + s].getWorldPosition(v).y - sole[0], b["ball_" + s].getWorldPosition(v).y - sole[1])));
      };
    for (let i = 0; i <= N; i++) {
      const t = (times[i] = (c.duration * i) / N);
      names.forEach((n, k) => b[n].quaternion.fromArray(IQ[k].evaluate(t)));
      b.pelvis.position.fromArray(IP.evaluate(t));
      const y = low(),
        feet = ["l", "r"].map((s) => b["foot_" + s].getWorldQuaternion(new THREE.Quaternion()));
      ["l", "r"].forEach((s, k) => {
        b["thigh_" + s].quaternion.slerp(REST["thigh_" + s].q, K[0]);
        b["calf_" + s].quaternion.slerp(REST["calf_" + s].q, K[1]);
        b.pelvis.updateMatrixWorld(true);
        b["foot_" + s].quaternion.copy(b["calf_" + s].getWorldQuaternion(w).invert().multiply(feet[k]));
      });
      const up = y - low();
      b.pelvis.getWorldPosition(v);
      v.y += up;
      b.pelvis.position.copy(b.pelvis.parent.worldToLocal(v));
      names.forEach((n, k) => b[n].quaternion.toArray(out[k], i * 4));
      b.pelvis.position.toArray(pos, i * 3);
    }
    names.forEach((n, k) => {
      c.tracks[c.tracks.indexOf(Q[k])] = new THREE.QuaternionKeyframeTrack(n + ".quaternion", times, out[k]);
      b[n].quaternion.copy(keep[k]);
    });
    c.tracks[c.tracks.indexOf(P)] = new THREE.VectorKeyframeTrack("pelvis.position", times, pos);
    b.pelvis.position.copy(p0);
    b.pelvis.updateMatrixWorld(true);
  }

  // C: κινήσεις (δικά του αντίγραφα), b: κόκαλα σε όρθια στάση, sole: ύψος αστραγάλου και δαχτύλων από το πάτωμα, ease: πόσο κλειστή στάση
  HUMAN.stance = function (C, b, scene, sole, ease) {
    const R0 = REST;
    REST = poise(b, scene);
    EASE = ease;
    for (const k in C) {
      carry(C[k], Object.assign(Object.create(b), { fist: {} }));
      legs(C[k], b, sole);
    }
    EASE = EASE0;
    REST = R0;
  };

  // ---- Ο παππούς της ιστορίας ----
  // Ο αληθινός Στρατηγός είναι ο Grandpa του μενού: ίδιο σώμα, πρόσωπο, μαλλιά και γένια. Παίρνει το μοντέλο του άντρα που έχει
  // ήδη κατέβει για τον ήρωα (js/02c-npc.js: BODY.pappous). Μόνο όταν παίζει κορίτσι κατεβαίνει, και τότε λίγο πριν τη φυλακή.
  // HUMAN.old: null όσο δεν ήρθε, false αν δεν κατέβηκε.
  HUMAN.old = null;
  const old = (g) => {
    const o = { scene: THREE.SkeletonUtils.clone(g.scene), look: { skin: SKIN0 } };
    o.scene.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const n = m.material.name;
      if (/^MI_Hair/.test(n)) (o.brow = m.geometry), (o.browM = m.material.clone());
      else if (/^MI_Eyes/.test(n)) (o.eyes = m.geometry), (o.eyesM = m.material);
      else if (/Superhero/.test(n) && m.material.map && m.material.map.image) (o.body = m), (o.geo = m.geometry), (o.bodyM = m.material.clone());
    });
    if (!o.body) return;
    o.browM.color.setRGB(...GREY_HAIR);
    HUMAN.old = o;
  };
  // Η εικόνα του σώματός του, βαμμένη μία φορά, την ώρα που ντύνεται (όχι στην εκκίνηση). false: λείπει ακόμη κάτι.
  HUMAN.oldSkin = () => {
    const o = HUMAN.old;
    if (!o || !o.hair || !(o.mask || (!fem && mask))) return false;
    if (o.tex) return true;
    const t = o.bodyM.map,
      im = t.image,
      mk = (cpu) => {
        const c = document.createElement("canvas");
        c.width = c.height = im.width;
        c.getContext("2d", cpu ? { willReadFrequently: true } : undefined).drawImage(im, 0, 0);
        return c;
      };
    o.src = mk(true);
    o.out = mk();
    o.tex = new THREE.CanvasTexture(o.out);
    o.tex.flipY = false;
    o.tex.encoding = THREE.sRGBEncoding;
    o.tex.wrapS = t.wrapS;
    o.tex.wrapT = t.wrapT;
    o.tex.anisotropy = 4;
    o.bodyM.map = o.tex;
    paint(o);
    return true;
  };
  const oldHair = (m) => {
    if (!HUMAN.old || HUMAN.old.hair) return;
    HUMAN.old.hair = m.geometry;
    HUMAN.old.hairM = m.material.clone();
    HUMAN.old.hairM.color.setRGB(...GREY_HAIR);
  };
  let asked = !fem;
  HUMAN.needOld = () => {
    if (asked) return;
    asked = true;
    const no = () => (HUMAN.old = false);
    GL.load(MAN + ".glb", (g) => {
      old(g);
      readMask("assets/models/man_mask.png", (m) => HUMAN.old && (HUMAN.old.mask = m), no);
      GL.load("assets/models/man_hair_c.glb", (h) => h.scene.traverse((o) => o.isSkinnedMesh && oldHair(o)), undefined, no);
    }, undefined, no);
  };

  // Φτιάχνει ένα αντίγραφο του ήρωα: σώμα, μαλλιά, κινήσεις. Καλεί done(I) όταν είναι έτοιμο.
  HUMAN.asked = 0;
  HUMAN.make = function (done, fail) {
    HUMAN.asked++;
    const I = { root: null, mixer: null, clips: {}, cur: null, body: null };
    I.play = function (name, fade, once, rate) {
      const a = I.clips[name];
      if (!a) return null;
      a.timeScale = rate || 1;
      if (a === I.cur) return a;
      a.reset();
      a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      a.clampWhenFinished = !!once;
      a.fadeIn(fade == null ? 0.18 : fade).play();
      if (I.cur) I.cur.fadeOut(fade == null ? 0.18 : fade);
      I.cur = a;
      return a;
    };
    GL.load(
      BODY,
      (g) => {
        I.root = g.scene;
        if (!fem && !HUMAN.old && THREE.SkeletonUtils) old(g);
        g.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.frustumCulled = false;
          if (!o.isSkinnedMesh) return;
          if (/^MI_Hair/.test(o.material.name)) I.brow = o;
          if (/^MI_Eyes/.test(o.material.name)) I.eyes = o;
          if (/Superhero/.test(o.material.name) && o.material.map && o.material.map.image) {
            I.body = o;
            if (!DYE.src) {
              const im = o.material.map.image,
                n = im.width,
                mk = (cpu) => {
                  const c = document.createElement("canvas");
                  c.width = c.height = n;
                  // cpu: η εικόνα που διαβάζεται μένει στη μνήμη του επεξεργαστή
                  c.getContext("2d", cpu ? { willReadFrequently: true } : undefined).drawImage(im, 0, 0, n, n);
                  return c;
                };
              DYE.src = mk(true);
              DYE.out = mk();
              DYE.tex = new THREE.CanvasTexture(DYE.out);
              DYE.tex.flipY = false;
              DYE.tex.encoding = THREE.sRGBEncoding;
              DYE.tex.wrapS = o.material.map.wrapS;
              DYE.tex.wrapT = o.material.map.wrapT;
              DYE.tex.anisotropy = 4;
            }
            Object.assign(I, DYE);
            o.material.map = I.tex;
            o.material.needsUpdate = true;
          }
        });
        I.mixer = new THREE.AnimationMixer(g.scene);
        const pelvis = g.scene.getObjectByName("pelvis"),
          rest = pelvis.position.length();
        GL.load(HAIRS, (h) =>
          h.scene.traverse((o) => {
            if (!o.isSkinnedMesh) return;
            if (!fem) oldHair(o);
            o.castShadow = true;
            o.frustumCulled = false;
            I.body.parent.add(o);
            o.bind(I.body.skeleton, I.body.bindMatrix);
            I.hair = o;
            wear(I);
          }),
        );
        // Σημεία στήριξης για τις στολές: κόμβοι κάτω από τα κόκαλα, με άξονες ίδιους με του μοντέλου σε όρθια
        // στάση. Μετριούνται εδώ, πριν ξεκινήσει οποιαδήποτε κίνηση.
        g.scene.updateMatrixWorld(true);
        const at = {},
          bones = {};
        I.T = CLOTH.tailor(I.body, fem ? "lady" : "man");
        const size = new THREE.Matrix4().makeScale(I.T.tall, I.T.tall, I.T.tall); // οι στολές σχεδιάστηκαν στο ύψος του άντρα
        g.scene.traverse((o) => o.isBone && (bones[o.name] = o));
        ["Head", "spine_03", "pelvis", "ball_l", "ball_r"].forEach((n) => {
          const a = (at[n] = new THREE.Group());
          new THREE.Matrix4().copy(bones[n].matrixWorld).invert().multiply(g.scene.matrixWorld).multiply(size).decompose(a.position, a.quaternion, a.scale);
          if (n === "Head") {
            at.hood = a.clone(false); // μέσα στην κουκούλα, που δεν μεγαλώνει, το σκοτάδι και τα μάτια μένουν στη θέση τους
            // τα καπέλα και τα γυαλιά σχεδιάστηκαν για άλλο κεφάλι: μεγαλώνουν λίγο, με σταθερό σημείο τα μάτια
            a.position.add((fem ? new THREE.Vector3(0, -0.238, 0.034) : new THREE.Vector3(0, -0.088, 0.059)).multiply(a.scale).applyQuaternion(a.quaternion));
            a.scale.multiplyScalar(fem ? 1.15 : 1.06);
          }
        });
        I.bones = bones;
        I.on = [];
        I.rest = poise(bones, g.scene);
        GL.load(
          "assets/models/hero_anims.glb",
          (a) => {
            const src = a.scene.getObjectByName("pelvis"),
              k = rest / ((src && src.position.length()) || 1);
            REST = I.rest;
            a.animations.forEach((c) => {
              c.tracks = c.tracks.filter(
                (t) => /\.quaternion$/.test(t.name) || t.name === "pelvis.position",
              );
              const pt = c.tracks.find((t) => t.name === "pelvis.position");
              if (pt) for (let i = 0; i < pt.values.length; i++) pt.values[i] *= k;
              carry(c, Object.assign(Object.create(bones), { fist: (I.fist = I.fist || {}) }));
              legs(c, bones, fem ? [0.072, 0.026] : [0.099, 0.026]);
              I.clips[c.name] = I.mixer.clipAction(c);
            });
            HUMAN.list.push(I);
            I.at = at;
            wear(I);
            done(I);
          },
          undefined,
          fail,
        );
      },
      undefined,
      fail,
    );
    return I;
  };

  // ---- Ο ήρωας μέσα στο παιχνίδι ----
  const U = player.userData,
    wrap = new THREE.Group(),
    B = {},
    BASE = { crawl: {}, climb: {} };
  let H = null,
    lastX = 0,
    lastZ = 0,
    speed = 0,
    atkOn = false,
    glide = 0;
  player.add(wrap);
  HUMAN.make(
    (I) => {
      const g = I.root;
      wrap.add(g);
      // Τα κόκαλα που χρειάζονται με το χέρι, μοιρασμένα στις δύο πλευρές όπως τα έχει ο σκελετός λογικής.
      player.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(player.matrixWorld).invert(),
        v = new THREE.Vector3();
      ["upperarm", "lowerarm", "hand", "thigh", "calf", "foot"].forEach((n) =>
        ["_l", "_r"].forEach((s) => {
          const b = g.getObjectByName(n + s);
          v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
          B[n + (v.x < 0 ? "L" : "R")] = b;
        }),
      );
      B.spine = g.getObjectByName("spine_01");
      B.neck = g.getObjectByName("neck_01");
      B.head = g.getObjectByName("Head");
      // Ό,τι κρατά ο ήρωας περνά στο πραγματικά δεξί χέρι του μοντέλου (hand_r), γιατί με αυτό
      // χτυπά η έτοιμη κίνηση της επίθεσης.
      const hold = new THREE.Group();
      hold.position.set(0, 0.09, 0.03);
      g.getObjectByName("hand_r").add(hold);
      [knife, PRH].forEach((m) => {
        m.position.set(0, 0, m === knife ? 0.1 : 0.22);
        hold.add(m);
      });
      // Η στιγμή της κίνησης «κολύμπι» όπου τα δύο πόδια είναι πιο κοντά: αυτή είναι η στάση για το
      // μπουσούλημα. Κρατάμε και τις στάσεις-βάση για τις διορθώσεις με το χέρι.
      const sw = I.clips.Swim_Fwd_Loop,
        fl = g.getObjectByName("foot_l"),
        fr = g.getObjectByName("foot_r"),
        p1 = new THREE.Vector3(),
        p2 = new THREE.Vector3();
      let best = 1e9;
      if (sw) {
        sw.play();
        const D = sw.getClip().duration;
        for (let i = 0; i < 24; i++) {
          I.mixer.setTime((D * i) / 24);
          g.updateMatrixWorld(true);
          const d = fl.getWorldPosition(p1).distanceTo(fr.getWorldPosition(p2));
          if (d < best) {
            best = d;
            glide = (D * i) / 24;
          }
        }
        I.mixer.setTime(glide);
        g.updateMatrixWorld(true);
        Object.keys(B).forEach((k) => (BASE.crawl[k] = B[k].quaternion.clone()));
        sw.stop();
        I.mixer.setTime(0);
      }
      I.clips.Idle_Loop.play();
      I.mixer.setTime(0);
      Object.keys(B).forEach((k) => (BASE.climb[k] = B[k].quaternion.clone()));
      I.clips.Idle_Loop.stop();
      I.play("Idle_Loop", 0);
      H = I;
      HUMAN.ready = true;
    },
    () => {
      HUMAN.bad = true;
      // Αν το μοντέλο δεν φορτώσει, ο ήρωας δεν πρέπει να μείνει αόρατος: μπαίνει μια απλή φιγούρα.
      const m = new THREE.MeshStandardMaterial({ color: 0x3a5a48, roughness: 0.9 }),
        b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 1.4, 12), m),
        h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), m);
      b.position.y = 0.7;
      h.position.y = 1.58;
      wrap.add(b, h);
    },
  );

  // Στρίβει ένα κόκαλο γύρω από τον άξονα «δεξιά-αριστερά» του ήρωα.
  const ax = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    qw = new THREE.Quaternion(),
    qp = new THREE.Quaternion();
  // Ο μίκτης κινήσεων δεν ξαναγράφει ένα κόκαλο όταν η κίνηση είναι ακίνητη, οπότε πριν από κάθε
  // διόρθωση με το χέρι το κόκαλο γυρίζει πρώτα στη στάση-βάση. Αλλιώς η στροφή προστίθεται ξανά
  // σε κάθε καρέ και το μέλος γυρίζει ανεξέλεγκτα.
  function rebase(set) {
    for (const k in set) B[k].quaternion.copy(set[k]);
    player.updateMatrixWorld(true);
  }
  function bend(bone, ang) {
    bone.parent.getWorldQuaternion(qp);
    bone.getWorldQuaternion(qw);
    q.setFromAxisAngle(ax, ang);
    bone.quaternion.copy(qp.invert().multiply(q.multiply(qw)));
    bone.updateMatrixWorld(true);
  }

  // πάνω στην εξέδρα των τοίχων (js/20b-ladders.js) ο ήρωας περπατά κανονικά
  const LADon = () => typeof LAD !== "undefined" && (LAD.on || !!LAD.over); // στην εξέδρα ή στο κεφαλόσκαλο: πατά κανονικά
  HUMAN.tick = function (dt, moving) {
    if (!H) return;
    const C = H.clips,
      dx = player.position.x - lastX - (typeof FAC !== "undefined" ? FAC.dx : 0), // ό,τι τον πάει ο ιμάντας δεν είναι βήμα
      dz = player.position.z - lastZ;
    lastX = player.position.x;
    if (typeof FAC !== "undefined") FAC.dx = 0;
    lastZ = player.position.z;
    if (dt > 0) speed += (Math.min(9, Math.hypot(dx, dz) / dt) - speed) * Math.min(1, dt * 8);
    const air = !climb && (vy !== 0 || jy > (PRI.on ? prGround(PL.x, PL.z) : Math.max(supportH(), onR ? 0.9 : 0)) + 0.01);
    wrap.position.set(0, 0, 0);
    let crawl = false;
    if (!cPipe && C.Swim_Fwd_Loop) C.Swim_Fwd_Loop.paused = false;
    if (atk > 0 && !atkOn) {
      atkOn = true;
      H.play("Sword_Attack", 0.06, true, 2.2);
    }
    if (atk <= 0) atkOn = false;
    if (atkOn) {
      // η επίθεση παίζει μέχρι να τελειώσει ο χρόνος της
    } else if (cPipe) {
      // Μπουσούλημα στους σωλήνες: μπρούμυτα, με το σώμα κεντραρισμένο στη θέση του παίκτη ώστε να
      // μένει ολόκληρο μέσα στον σωλήνα και στα δύο άκρα του.
      const a = H.play("Swim_Fwd_Loop", 0.25);
      a.paused = true;
      a.time = glide;
      wrap.position.set(0, -0.75, 0);
      crawl = true;
    } else if (climb && LADon() && LAD.air) H.play(LAD.air > 0 ? "Jump_Start" : "Jump_Loop", 0.1, LAD.air > 0);
    else if (climb && !LADon()) H.play("Idle_Loop", 0.15);
    else if (climb && LAD.over) H.play("Walk_Loop", 0.12, false, 1.3);
    else if (air) H.play(vy > 0 ? "Jump_Start" : "Jump_Loop", 0.1, vy > 0);
    else if (crouchAmt > 0.5)
      H.play(moving ? "Crouch_Fwd_Loop" : "Crouch_Idle_Loop", 0.2, false, moving ? 1.2 : 1);
    else if (moving)
      speed > 2.6
        ? H.play("Jog_Fwd_Loop", 0.18, false, clamp(speed / 3.4, 0.8, POW.fast ? 1.9 : 1.5))
        : H.play("Walk_Loop", 0.18, false, clamp(speed / 1.4, 0.7, 1.6));
    else H.play("Idle_Loop", 0.25);
    H.mixer.update(dt);
    if (crawl) {
      const sw = Math.sin(ph) * (moving ? 1 : 0.15);
      rebase(BASE.crawl);
      ax.set(1, 0, 0).applyQuaternion(player.getWorldQuaternion(q)).normalize();
      bend(B.upperarmL, sw * 0.35);
      bend(B.upperarmR, -sw * 0.35);
      bend(B.lowerarmL, -0.25 - Math.max(0, sw) * 0.5);
      bend(B.lowerarmR, -0.25 - Math.max(0, -sw) * 0.5);
      bend(B.thighL, -sw * 0.22);
      bend(B.thighR, sw * 0.22);
      bend(B.calfL, Math.max(0, sw) * 0.5);
      bend(B.calfR, Math.max(0, -sw) * 0.5);
    }
    // Κάθε μορφή, και των κακών, κρατά το όπλο που διάλεξε ο παίκτης (js/33a1-weapons.js). Όταν σκαρφαλώνει τα χέρια
    // είναι άδεια, γιατί πιάνουν τα σκαλιά.
    const busy = (climb && !LADon()) || cPipe;
    U.blob.visible = !busy; // πάνω στη σκάλα δεν πέφτει σκιά στον αέρα
    knife.visible = !busy && !PRH.visible;
    knife.rotation.y = 0.42 * crouchAmt; // σκυφτός: η μύτη γυρίζει έξω, αλλιώς τα μακριά όπλα περνούν μέσα από τον μηρό που ανεβαίνει
    if (climb && !cPipe && !atkOn && !LADon()) ladderPose(dt);
    else grip = null;
  };

  // ---- Ανέβασμα σε σκάλα ----
  // Κάθε χέρι και κάθε πόδι κρατά ένα πραγματικό σκαλί και μένει ακίνητο πάνω του όσο το σώμα ανεβαίνει. Μόλις
  // μείνει πίσω, αφήνει και πιάνει δύο σκαλιά πιο πάνω (ή πιο κάτω). Αριστερά και δεξιά πάνε εναλλάξ.
  const RUNG = 0.34, // απόσταση σκαλιών, ίδια με του js/20b-ladders.js
    REACH = 0.43, // από το κέντρο του σώματος ως τη σκάλα
    LIMB = {
      // o: πότε έρχεται η σειρά του, c: ποιο σκαλί, x: πόσο πλάι
      handL: { o: 1.07, c: 4, x: -0.17, up: "upperarmL", lo: "lowerarmL", hand: 1 },
      handR: { o: 0.57, c: 5, x: 0.17, up: "upperarmR", lo: "lowerarmR", hand: 1 },
      footR: { o: 0.97, c: 0, x: 0.12, up: "thighR", lo: "calfR" },
      footL: { o: 0.47, c: 1, x: -0.12, up: "thighL", lo: "calfL" },
    },
    a0 = new THREE.Vector3(),
    b0 = new THREE.Vector3(),
    c0 = new THREE.Vector3(),
    T0 = new THREE.Vector3(),
    toDir = new THREE.Vector3(),
    pole = new THREE.Vector3(),
    fwd = new THREE.Vector3(),
    rgt = new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0),
    q2 = new THREE.Quaternion();
  let grip = null;
  // στρίβει ένα κόκαλο ώστε το διάνυσμα from να δείξει προς το to (σε άξονες του κόσμου)
  function aim(bone, from, to) {
    q.setFromUnitVectors(from.normalize(), to.normalize());
    turn(bone);
  }
  function turn(bone) {
    bone.parent.getWorldQuaternion(qp);
    bone.getWorldQuaternion(qw);
    bone.quaternion.copy(qp.invert().multiply(q.multiply(qw)));
    bone.updateMatrixWorld(true);
  }
  // ώμος-αγκώνας-καρπός ή γοφός-γόνατο-αστράγαλος: βρίσκει τη γωνία ώστε η άκρη να φτάσει στο T0
  function reach(up, lo, end) {
    up.getWorldPosition(a0);
    lo.getWorldPosition(b0);
    end.getWorldPosition(c0);
    const L1 = a0.distanceTo(b0),
      L2 = b0.distanceTo(c0);
    toDir.subVectors(T0, a0);
    const d = clamp(toDir.length(), Math.abs(L1 - L2) + 0.02, (L1 + L2) * 0.995);
    toDir.normalize();
    pole.addScaledVector(toDir, -pole.dot(toDir)).normalize();
    const cs = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1),
      el = toDir.clone().multiplyScalar(cs).addScaledVector(pole, Math.sqrt(1 - cs * cs));
    aim(up, b0.sub(a0), el);
    lo.getWorldPosition(b0);
    end.getWorldPosition(c0);
    aim(lo, c0.sub(b0), T0.clone().sub(b0));
  }
  function ladderPose(dt) {
    const P = player.position,
      y0 = (cWall && cw === "S" ? IY : 0) + 0.3;
    if (!grip) grip = { y: P.y, v: 0, l: {} };
    if (dt > 0) grip.v += ((P.y - grip.y) / dt - grip.v) * Math.min(1, dt * 10);
    grip.y = P.y;
    fwd.set(0, 0, 1).applyQuaternion(player.getWorldQuaternion(q));
    rgt.set(1, 0, 0).applyQuaternion(q);
    ax.copy(rgt);
    const sp = Math.min(1, Math.abs(grip.v) / 1.2),
      s0 = (P.y - y0) / (2 * RUNG),
      sway = Math.sin(2 * Math.PI * (s0 + 0.1)) * 0.035;
    wrap.position.set(sway, 0.02 * Math.cos(4 * Math.PI * s0) - 0.02, 0);
    rebase(BASE.climb);
    // ο κορμός γέρνει προς τη σκάλα και ακολουθεί το χέρι που ανεβαίνει· το κεφάλι κοιτά προς τα εκεί που πάει
    bend(B.spine, 0.1);
    q.setFromAxisAngle(fwd, -sway * 1.6);
    turn(B.spine);
    grip.look = (grip.look || 0) + ((grip.v < -0.3 ? 0.42 : -0.34) - (grip.look || 0)) * Math.min(1, dt * 5);
    bend(B.neck, grip.look * 0.45);
    bend(B.head, grip.look * 0.55);
    for (const k in LIMB) {
      const L = LIMB[k],
        n = 2 * Math.floor(s0 + L.o) + L.c,
        side = Math.sign(L.x);
      let g = grip.l[k];
      if (!g) g = grip.l[k] = { n, from: n, t: 1 };
      if (g.n !== n) {
        const e = g.t * g.t * (3 - 2 * g.t);
        g.from = g.from + (g.n - g.from) * e;
        g.n = n;
        g.t = 0;
      }
      g.t = Math.min(1, g.t + dt / clamp(0.32 / Math.max(0.4, Math.abs(grip.v)), 0.12, 0.3));
      // στη σκάλα του εξώστη τα σκαλιά τελειώνουν στο πάτωμα· πιο πάνω τα χέρια κρατούν τους δύο ορθοστάτες
      const bal = cWall && cw === "F",
        rail = (i) => (L.hand && bal && i > 11 ? 0.27 - Math.abs(L.x) : 0),
        e = g.t * g.t * (3 - 2 * g.t),
        arc = Math.sin(Math.PI * g.t) * (L.hand ? 0.1 : 0.13);
      T0.copy(P)
        .addScaledVector(rgt, L.x + side * (rail(g.from) + (rail(g.n) - rail(g.from)) * e))
        .addScaledVector(fwd, REACH - (L.hand ? 0.075 : 0.13) - arc);
      T0.y = y0 + RUNG * (g.from + (g.n - g.from) * e) + (L.hand ? -0.035 : 0.115) + arc * 0.35;
      if (bal) T0.y = Math.min(T0.y, IY + (L.hand ? 0.82 : 0));
      if (L.hand) {
        pole.copy(UP).multiplyScalar(-0.75).addScaledVector(rgt, side * 0.6).addScaledVector(fwd, -0.35);
        reach(B[L.up], B[L.lo], B[k]);
        // η παλάμη γυρίζει προς τη σκάλα: το μισό από τον πήχη, το μισό από τον καρπό
        B[k].getWorldPosition(c0);
        B[L.lo].getWorldPosition(b0);
        toDir.subVectors(c0, b0).normalize();
        q.setFromAxisAngle(toDir, side * HUMAN.palm * 0.5);
        turn(B[L.lo]);
        q.setFromAxisAngle(toDir, side * HUMAN.palm * 0.5);
        turn(B[k]);
      } else {
        B[k].getWorldQuaternion(q2); // το πέλμα μένει οριζόντιο πάνω στο σκαλί
        pole.copy(fwd).addScaledVector(rgt, side * 0.42).addScaledVector(UP, 0.15);
        reach(B[L.up], B[L.lo], B[k]);
        B[k].parent.getWorldQuaternion(qp);
        B[k].quaternion.copy(qp.invert().multiply(q2));
        B[k].updateMatrixWorld(true);
        bend(B[k], 0.12 + 0.35 * Math.sin(Math.PI * g.t) * sp);
      }
    }
    if (H.fist) for (const n in H.fist) H.bones[n].quaternion.copy(H.fist[n]);
  }
  HUMAN.palm = 1.5;
  HUMAN.dbg = { wrap, B, cur: () => H && H.cur && H.cur.getClip().name };
})();
