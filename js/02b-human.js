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
    gaits(I, I.mon ? HUMAN.form.replace("2", "") : "own", I.mon ? "heavy" : fem ? "lady" : "man");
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
    b.pelvis.userData.p0 = b.pelvis.position.clone();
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

  // ---- Βάδισμα: ένας άνθρωπος που φοβάται και αντέχει ----
  // Με το ίσιωμα της 27/12 περπατούσε σαν σε πασαρέλα: ο ένας αστράγαλος μπροστά στον άλλον, ίσια γόνατα, αγκώνες κολλημένοι στα πλευρά,
  // και τα πέλματα γλιστρούσαν. Εδώ οι ίδιες κινήσεις ξαναγράφονται πάνω στον σκελετό μία φορά, στη φόρτωση, άρα στο παιχνίδι δεν
  // κοστίζουν τίποτα: από την έτοιμη κίνηση μένουν οι στροφές της πλάτης και τα δάχτυλα, και τα υπόλοιπα λύνονται από την αρχή.
  // Κάθε πέλμα πατά με τη φτέρνα, μένει καρφωμένο όσο το σώμα περνά από πάνω του, και σηκώνεται από τα δάχτυλα.
  //   src: από ποια κίνηση, V: ταχύτητα που ταιριάζει ακριβώς στα πέλματα (μέτρα/δευτ.), T: διάρκεια δύο βημάτων, D: μέρος του κύκλου που
  //   πατά το κάθε πόδι, z: πόσο μπροστά πατά, w: μισό άνοιγμα ποδιών ως προς τους γοφούς, toe: πόσο κοιτά έξω το πέλμα, foot: κλίση του
  //   στο πάτημα και στο σήκωμα, up: ύψος του αστραγάλου στον αέρα [μέρος της αιώρησης, ύψος], low: πόσο χαμηλά κάθεται η λεκάνη,
  //   bob: πόσο ανεβοκατεβαίνει και πότε είναι στο κάτω μέρος, lean: κλίση ολόκληρου του σώματος, chest: κλίση του στήθους, head: του κεφαλιού
  //   armL, armR: [μπροστά, κούνημα, άνοιγμα από τα πλευρά, λύγισμα αγκώνα, κούνημα αγκώνα, προς τα μέσα]
  const GAIT = {
      Walk_Slow: { src: "Walk_Loop", V: 0.8, T: 1.3, D: 0.64, z: 0.2, w: 1, toe: 8, foot: [9, 34], up: [[0.25, 0.185], [0.6, 0.17]], low: 0.052, bob: [0.013, 0.09], lean: 8, chest: 11, head: 1, armL: [5, 7, 13, 32, 4, 3], armR: [-9, 4, 19, 34, 3, -9] },
      Walk_Loop: { src: "Walk_Loop", V: 1.45, T: 1.08, D: 0.6, z: 0.33, w: 0.94, toe: 7, foot: [15, 46], up: [[0.22, 0.215], [0.6, 0.165]], low: 0.062, bob: [0.019, 0.09], lean: 7, chest: 10, head: 1, armL: [1, 15, 13, 28, 8, 2], armR: [-9, 7, 19, 34, 4, -9] },
      Jog_Fwd_Loop: { src: "Jog_Fwd_Loop", V: 2.8, T: 0.78, D: 0.38, z: 0.3, w: 0.8, toe: 5, foot: [6, 48], up: [[0.3, 0.36], [0.62, 0.28], [0.84, 0.16]], low: 0.075, bob: [0.026, 0.19], lean: 10, chest: 13, head: 0, armL: [-10, 28, 17, 84, 10, 14], armR: [-16, 14, 22, 50, 5, -8] },
      Run_Loop: { src: "Jog_Fwd_Loop", V: 4, T: 0.68, D: 0.31, z: 0.29, w: 0.68, toe: 4, foot: [3, 52], up: [[0.3, 0.47], [0.6, 0.38], [0.84, 0.2]], low: 0.078, bob: [0.03, 0.155], lean: 13, chest: 16, head: -1, armL: [-12, 38, 17, 92, 12, 14], armR: [-18, 19, 23, 54, 6, -8] },
    },
    // Όρθιος: πόδια ανοιχτά, βάρος στα δύο, γρήγορη ανάσα. Κάτι ακούει: κοιτά αργά αριστερά και δεξιά και το βάρος πάει μαζί.
    STILL = { src: "Idle_Loop", still: 1, T: 10, w: 1.12, toe: 11, low: 0.017, lean: 4, chest: 7, head: 1, armL: [1, 0, 13, 20, 0, 1], armR: [-7, 0, 18, 30, 0, -9] },
    // ποιος είναι: ήρωας, ηρωίδα, βαριά μορφή κακού, οποιοσδήποτε άλλος άνθρωπος, τέρας (μόνο πόδια και λεκάνη)
    KIND = {
      man: { look: 1 },
      lady: { look: 1, arm: -3, w: 0.94, raise: 0.8 },
      heavy: { look: 0.6, arm: 7, w: 1.16, lean: 3, chest: 5, head: 7, low: 0.016, bob: 1.4, foot: 0.85, raise: 1.3 },
      folk: { arm: -4, w: 0.9, lean: -4.5, chest: -7, low: -0.02, bob: 0.9, raise: 0.2, flex: 0.55, hang: 5, swing: 1.3 },
      boss: { arm: 4, w: 1.1, lean: -2, chest: -5, head: 4, low: 0, bob: 1.4, foot: 0.9, raise: 0.8, flex: 0.7, hang: 3 },
      beast: { legs: 1, w: 1.25, low: 0.02, bob: 1.5, foot: 0.85 },
    };
  // το βλέμμα: [μέρος του κύκλου, μοίρες προς τα αριστερά]
  const LOOK = {
    still: [[0, 0], [0.24, 0], [0.33, 34], [0.5, 37], [0.59, 5], [0.66, 0], [0.74, -29], [0.87, -32], [0.96, 0], [1, 0]],
    walk: [[0, 0], [0.22, 0], [0.33, 21], [0.46, 23], [0.56, 0], [0.66, 0], [0.74, -18], [0.86, -19], [0.95, 0], [1, 0]],
  };
  // Το δεξί κρατά το όπλο έξω από τον γοφό, με τη λεπίδα προς τα έξω και κάτω: από την κάμερα του παιχνιδιού το σώμα δεν το κρύβει.
  // [στροφή του πήχη προς τα έξω, κλίση του καρπού]
  const GRIP = [58, 46];
  HUMAN.V = { slow: GAIT.Walk_Slow.V, walk: GAIT.Walk_Loop.V, jog: GAIT.Jog_Fwd_Loop.V, run: GAIT.Run_Loop.V };
  const RAD = Math.PI / 180,
    soft = (k) => (k = Math.max(0, Math.min(1, k))) * k * (3 - 2 * k),
    at = (K, t) => {
      let i = 1;
      while (i < K.length - 1 && t > K[i][0]) i++;
      return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * soft((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
    };
  // καμπύλη από σημεία [t, τιμή] με γνωστή κλίση στην αρχή και στο τέλος
  function curve(K, m0, m1, t) {
    const n = K.length - 1,
      m = (i) => (i === 0 ? m0 : i === n ? m1 : (K[i + 1][1] - K[i - 1][1]) / (K[i + 1][0] - K[i - 1][0]));
    let i = 0;
    while (i < n - 1 && t > K[i + 1][0]) i++;
    const h = K[i + 1][0] - K[i][0],
      s = (t - K[i][0]) / h,
      a = s * s,
      c = a * s;
    return (2 * c - 3 * a + 1) * K[i][1] + (c - 2 * a + s) * h * m(i) + (3 * a - 2 * c) * K[i + 1][1] + (c - a) * h * m(i + 1);
  }
  // c: η έτοιμη κίνηση, b: κόκαλα, R: η όρθια στάση τους (poise), name: ποιο βάδισμα, kind: ποιος
  function gait(c, b, R, name, kind) {
    const G = name === "Idle_Loop" ? STILL : GAIT[name],
      S = KIND[kind],
      root = b.pelvis.parent,
      X = new THREE.Vector3(1, 0, 0),
      Y = new THREE.Vector3(0, 1, 0),
      Z = new THREE.Vector3(0, 0, 1),
      Qn = () => new THREE.Quaternion(),
      Vn = () => new THREE.Vector3(),
      keep = {},
      W0 = {}, // στροφή κάθε κόκαλου στην όρθια στάση, στους άξονες του κόσμου
      P0 = {},
      BN = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"].concat(...["l", "r"].map((s) => ["clavicle_", "upperarm_", "lowerarm_", "hand_", "thigh_", "calf_", "foot_", "ball_"].map((n) => n + s))),
      USE = S.legs ? BN.filter((n) => /pelvis|thigh|calf|foot|ball/.test(n)) : BN;
    for (const n in R) (keep[n] = b[n].quaternion.clone()), b[n].quaternion.copy(R[n].q);
    keep.p = b.pelvis.position.clone();
    b.pelvis.position.copy(b.pelvis.userData.p0);
    root.updateMatrixWorld(true);
    BN.forEach((n) => ((W0[n] = b[n].getWorldQuaternion(Qn())), (P0[n] = b[n].getWorldPosition(Vn()))));
    const tracks = {},
      ip = {};
    c.tracks.forEach((t) => (tracks[t.name] = t));
    USE.forEach((n) => tracks[n + ".quaternion"] && (ip[n] = tracks[n + ".quaternion"].createInterpolant(new Float32Array(4))));
    const k = P0.thigh_l.y / 0.995, // μέγεθος σώματος σε σχέση με τον άντρα
      hip = Math.abs(P0.thigh_l.x),
      N = G.still ? 100 : 36, // δείγματα σε έναν κύκλο
      LAPS = G.still || !S.look ? 1 : 6, // το βλέμμα πάει γύρω μία φορά στους έξι διασκελισμούς
      T = G.T,
      sg = { l: Math.sign(P0.thigh_l.x), r: Math.sign(P0.thigh_r.x) },
      off = { l: 0, r: 0.5 },
      ank = P0.foot_l.y,
      bal = { y: P0.ball_l.y, z: P0.ball_l.z - P0.foot_l.z },
      heel = -0.055 * k,
      low = (G.low + (S.low || 0)) * k,
      w = hip * G.w * (S.w || 1),
      lean = G.lean + (S.lean || 0),
      fk = S.foot || 1,
      q = Qn(),
      p = Qn(),
      v = Vn(),
      e = Vn(),
      out = {},
      put = (n, wq) => {
        // δίνει στο κόκαλο στροφή κόσμου
        b[n].quaternion.copy(b[n].parent.getWorldQuaternion(p).invert().multiply(wq));
        b[n].updateMatrixWorld(true);
      },
      spin = (n, axis, deg) => put(n, b[n].getWorldQuaternion(Qn()).premultiply(q.setFromAxisAngle(axis, deg * RAD))),
      pos = (n) => b[n].getWorldPosition(Vn()),
      // μέλος δύο κοκάλων: δείχνει προς U και μετά προς F, και ο αγκώνας ή το γόνατο λυγίζει γύρω από τον άξονα hinge
      limb = (up, lo, end, U, F, hinge) => {
        const h0 = Vn().crossVectors(v.subVectors(P0[lo], P0[up]).normalize(), /thigh/.test(up) ? e.set(0, 0, -1) : e.set(0, 0, 1)).normalize(),
          d0 = v.subVectors(P0[lo], P0[up]).normalize().clone(),
          d1 = Vn().subVectors(P0[end], P0[lo]).normalize();
        [[up, d0, U], [lo, d1, F]].forEach(([n, d, to]) => {
          const m0 = new THREE.Matrix4().makeBasis(d, h0.clone().addScaledVector(d, -h0.dot(d)).normalize(), Vn()),
            m1 = new THREE.Matrix4().makeBasis(to, hinge.clone().addScaledVector(to, -hinge.dot(to)).normalize(), Vn());
          [m0, m1].forEach((m) => {
            const x = Vn().setFromMatrixColumn(m, 0),
              y = Vn().setFromMatrixColumn(m, 1);
            m.makeBasis(x, y, Vn().crossVectors(x, y));
          });
          put(n, Qn().setFromRotationMatrix(m1.multiply(m0.transpose())).multiply(W0[n]));
        });
      },
      // Πού βρίσκεται ο αστράγαλος σε κάθε στιγμή u του βήματος του: [z, y, κλίση πέλματος (+ μύτη πάνω), κλίση δαχτύλων]
      run = (G.V || 0) * k * T,
      tilt = (z0, piv, py, a) => {
        const dz = -piv,
          dy = ank - py,
          s = Math.sin(a * RAD),
          o = Math.cos(a * RAD);
        return [z0 + piv + dz * o - dy * s, py + dy * o + dz * s];
      },
      step = (u) => {
        const z0 = G.z * k,
          flat = (x) => z0 - run * x,
          a0 = G.foot[0] * fk,
          a1 = -G.foot[1] * fk,
          roll = 0.16 * G.D, // η φτέρνα κατεβαίνει γρήγορα: το βάρος πέφτει
          rise = (G.V > 2 ? 0.45 : 0.56) * G.D,
          land = (x) => tilt(flat(x), heel, 0.0, a0 * (1 - soft(x / roll))),
          push = (x) => tilt(flat(x), bal.z, bal.y, a1 * Math.pow((x - rise) / (G.D - rise), 1.7));
        if (u < roll) return [...land(u), a0 * (1 - soft(u / roll)), a0 * (1 - soft(u / roll))];
        if (u <= rise) return [flat(u), ank, 0, 0];
        if (u <= G.D) return [...push(u), a1 * Math.pow((u - rise) / (G.D - rise), 1.7), 0];
        // στον αέρα: φεύγει και ξαναπατά με την ταχύτητα του εδάφους
        const L = 1 - G.D,
          s = (u - G.D) / L,
          A = push(G.D),
          B = push(G.D - 0.004),
          C = land(0),
          E = land(0.004),
          m = (i, f) => (f ? (E[i] - C[i]) / 0.004 : (A[i] - B[i]) / 0.004) * L,
          fast = G.V > 2,
          // το γόνατο οδηγεί: το πέλμα μαζεύεται πρώτα και μετά περνά μπροστά
          zk = fast ? [[0, A[0]], [0.3, A[0] + 0.02 * k], [0.62, 0.02 * k], [0.86, C[0] + 0.05 * k], [1, C[0]]] : [[0, A[0]], [0.42, A[0] + (C[0] - A[0]) * 0.46], [0.84, C[0] + 0.035 * k], [1, C[0]]],
          yk = [[0, A[1]]].concat(G.up.map((q) => [q[0], q[1] * k]), [[1, C[1]]]),
          a = curve([[0, a1], [0.16, a1 * (fast ? 1.35 : 1.15)], [0.55, a1 * (fast ? 0.75 : 0.25)], [0.86, a0 * (fast ? 0.6 : 1.1)], [1, a0]], (a1 * 0.9 * L) / (G.D - rise), 0, s);
        return [curve(zk, m(0) * 0.8, m(0, 1), s), curve(yk, m(1) * 0.8, m(1, 1), s), a, a * soft(s / 0.35)];
      };
    USE.forEach((n) => (out[n] = new Float32Array(4 * (N + 1))));
    const pt = new Float32Array(3 * (N + 1));
    HUMAN.tight = 0;
    const chests = [],
      // το κεφάλι μένει ίσιο και κοιτά· ο λαιμός μοιράζεται τη στροφή. Δίνει τις στροφές λαιμού και κεφαλιού
      gaze = (i, lap) => {
        const t = i / N,
            look = S.look ? at(LOOK[G.still ? "still" : "walk"], G.still ? t : (lap + t) / LAPS) * S.look * (G.V > 2 ? 0.35 : 1) : 0,
          hd = G.head + (S.head || 0) + (G.still ? 0 : 0.6 * Math.cos(4 * Math.PI * (t - G.bob[1]))),
          ch = G.chest + (S.chest || 0),
          base = G.still && S.look ? at(LOOK.still, (t + 0.985) % 1) * S.look * 0.28 : 0,
          n = Qn().setFromAxisAngle(Y, (base + (look - base) * 0.45) * RAD).multiply(q.setFromAxisAngle(X, (hd + (ch - hd) * 0.62) * RAD)).multiply(W0.neck_01),
          h = Qn().setFromAxisAngle(Y, look * RAD).multiply(q.setFromAxisAngle(X, (hd + Math.abs(look) * 0.05) * RAD)).multiply(q.setFromAxisAngle(Z, -look * 0.07 * RAD)).multiply(W0.Head);
        h.premultiply(p.copy(n).invert());
        return [n.premultiply(p.copy(chests[i]).invert()), h];
      };
    const bake = (i) => {
      const t = i / N,
        c0 = Math.cos(2 * Math.PI * t), // 1: το αριστερό πόδι μπροστά
        late = S.look && G.still ? at(LOOK.still, (t + 0.985) % 1) * S.look : 0,
        air = G.still ? Math.sin(2 * Math.PI * t * 4) : 0, // ανάσα, 24 στο λεπτό
        fall = G.still ? 0 : Math.cos(4 * Math.PI * (t - G.bob[1])); // 1: το βάρος μόλις έπεσε
      // λεκάνη
      const sway = G.still ? late * 0.0005 * k : 0.011 * k * Math.sin(2 * Math.PI * (t - 0.06)),
        pel = Qn().setFromAxisAngle(Y, (G.still ? late * 0.08 : -(G.V > 2 ? 5 : 3.2) * c0) * RAD);
      pel.multiply(q.setFromAxisAngle(X, (S.legs ? lean * 0.3 : lean) * RAD));
      if (!G.still) pel.multiply(q.setFromAxisAngle(Z, 1.6 * Math.sin(2 * Math.PI * (t - 0.02)) * RAD));
      const y = P0.pelvis.y - low - (G.still ? 0.002 * air * k : G.bob[0] * (S.bob || 1) * k * (fall * 0.86 + 0.14 * Math.cos(8 * Math.PI * (t - G.bob[1]))));
      if (ip.pelvis) for (const n in ip) b[n].quaternion.fromArray(ip[n].evaluate(((t + (G.V > 2 ? 0.04 : 0.09)) % 1) * c.duration));
      b.pelvis.position.copy(root.worldToLocal(v.set(sway, y, P0.pelvis.z + (G.still ? 0.004 : 0.012) * k)));
      put("pelvis", pel.multiply(W0.pelvis));
      if (!S.legs) {
        // ο κορμός ως τον λαιμό γέρνει όσο και το σώμα, και το στήθος λίγο ακόμη. Στο πάτημα δίνει μια μικρή κλίση: το βάρος φτάνει.
        const nod = G.still ? 0.7 * air : 1.3 * Math.cos(4 * Math.PI * (t - G.bob[1] - 0.045)),
          ways = [["spine_01", () => Math.atan2(v.copy(pos("neck_01")).sub(pos("pelvis")).z, v.y) / RAD, lean + nod * 0.5], ["spine_03", () => (v.set(0, 0, 1).applyQuaternion(b.spine_03.getWorldQuaternion(Qn()).multiply(W0.spine_03.clone().invert())), Math.atan2(-v.y, v.z) / RAD), G.chest + (S.chest || 0) + nod]];
        for (let j = 0; j < 3; j++) ways.forEach(([n, is, to]) => spin(n, X, to - is()));
        const cy = G.still ? late * 0.28 : (G.V > 2 ? 8 : 4) * c0;
        // το στήθος γυρίζει αντίθετα από τη λεκάνη: διορθώνεται πάνω σε ό,τι έχει ήδη η κίνηση
        v.set(1, 0, 0).applyQuaternion(b.spine_03.getWorldQuaternion(Qn()).multiply(W0.spine_03.clone().invert()));
        spin("spine_03", Y, cy - Math.atan2(-v.z, v.x) / RAD);
        v.set(1, 0, 0).applyQuaternion(b.spine_03.getWorldQuaternion(Qn()).multiply(W0.spine_03.clone().invert()));
        spin("spine_03", Z, -Math.asin(v.y) / RAD);
        // ώμοι σφιγμένοι, λίγο ψηλά και μπροστά
        const chest = b.spine_03.getWorldQuaternion(Qn()).multiply(W0.spine_03.clone().invert());
        ["l", "r"].forEach((s) => {
          const g = sg[s],
            A = s === "l" ? G.armL : G.armR,
            ph = s === "l" ? -c0 : c0,
            up = (5.5 * (S.raise === undefined ? 1 : S.raise) + (G.still ? 1.3 * air : 0.9 * fall)) * g;
          put("clavicle_" + s, chest.clone().multiply(q.setFromAxisAngle(Y, -5 * g * RAD)).multiply(Qn().setFromAxisAngle(Z, up * RAD)).multiply(W0["clavicle_" + s]));
          // τα χέρια δείχνονται στους άξονες του κορμού, αλλά κρέμονται από το βάρος τους: ακολουθούν την κλίση του μόνο λίγο
          const f = Qn().setFromAxisAngle(Y, (G.still ? late * 0.28 : cy * 0.7) * RAD),
            a = (A[0] + (S.hang || 0) + A[1] * (S.swing || 1) * ph) * RAD,
            o = (A[2] + (S.arm || 0) + (G.still ? 0.8 * air : 0.8 * fall)) * RAD,
            fl = a + (A[3] * (S.flex || 1) + A[4] * ph + (G.still ? 1.2 * air : 0)) * RAD,
            inn = A[5] * RAD,
            U = Vn().set(g * Math.sin(o), -Math.cos(o) * Math.cos(a), Math.cos(o) * Math.sin(a)).applyQuaternion(f),
            F = Vn().set(-g * Math.sin(inn), -Math.cos(inn) * Math.cos(fl), Math.cos(inn) * Math.sin(fl)).applyQuaternion(f);
          limb("upperarm_" + s, "lowerarm_" + s, "hand_" + s, U, F, Vn().crossVectors(U, F).normalize());
          // ο καρπός μένει στη γραμμή του πήχη, με τον αντίχειρα πάνω· ο δεξιός γέρνει τη λεπίδα προς τα μπρος
          const roll = s === "r" ? -GRIP[0] * g * RAD : 0,
            wr = Qn().setFromAxisAngle(F, roll);
          // ο μισός γύρος από τον πήχη, ώστε να μη στρίβει το δέρμα στον καρπό
          put("lowerarm_" + s, b["lowerarm_" + s].getWorldQuaternion(Qn()).premultiply(q.setFromAxisAngle(F, roll * 0.5)));
          put("hand_" + s, b["lowerarm_" + s].getWorldQuaternion(Qn()).multiply(W0["lowerarm_" + s].clone().invert()).premultiply(q.setFromAxisAngle(F, roll * 0.5)).premultiply(q.setFromAxisAngle(X.clone().applyQuaternion(f).applyQuaternion(wr), (s === "r" ? GRIP[1] : 6) * RAD)).multiply(W0["hand_" + s]));
        });
      }
      {
        // πόδια
        ["l", "r"].forEach((s) => {
          const g = sg[s],
            u = (t + off[s]) % 1,
            [fz, fy, a, ta] = G.still ? [(s === "l" ? 0.05 : -0.075) * k + P0["foot_" + s].z + 0.03 * k, ank, 0, 0] : step(u),
            yaw = Qn().setFromAxisAngle(Y, g * G.toe * RAD),
            H = pos("thigh_" + s),
            A = Vn().set(g * w, fy, fz + (G.still ? 0 : P0["foot_" + s].z * 0.5)),
            d = Vn().subVectors(A, H),
            L1 = P0["thigh_" + s].distanceTo(P0["calf_" + s]),
            L2 = P0["calf_" + s].distanceTo(P0["foot_" + s]),
            far = d.length() / (L1 + L2);
          HUMAN.tight = Math.max(HUMAN.tight, far);
          const D = Math.min(d.length(), (L1 + L2) * 0.997);
          d.normalize();
          const hinge = Vn().set(1, 0, 0).applyQuaternion(Qn().setFromAxisAngle(Y, g * G.toe * 0.7 * RAD)),
            fw = Vn().crossVectors(d, hinge).normalize(), // προς τα πού σπάει το γόνατο
            cs = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D);
          if (fw.z < 0) fw.negate();
          const U = d.clone().multiplyScalar(cs).addScaledVector(fw, Math.sqrt(Math.max(0, 1 - cs * cs))),
            K = H.clone().addScaledVector(U, L1),
            F = H.clone().addScaledVector(d, D).sub(K).normalize();
          limb("thigh_" + s, "calf_" + s, "foot_" + s, U, F, Vn().crossVectors(U, fw.clone().negate()).normalize());
          put("foot_" + s, yaw.clone().multiply(q.setFromAxisAngle(X, -a * RAD)).multiply(W0["foot_" + s]));
          put("ball_" + s, yaw.clone().multiply(q.setFromAxisAngle(X, -ta * RAD)).multiply(W0["ball_" + s]));
        });
      }
      chests[i] = b.spine_03.getWorldQuaternion(Qn());
      if (!S.legs) gaze(i, 0).forEach((r, j) => b[["neck_01", "Head"][j]].quaternion.copy(r));
    };
    const total = N * LAPS,
      times = new Float32Array(total + 1);
    for (let i = 0; i <= total; i++) times[i] = (T * i) / N;
    const full = {};
    for (let i = 0; i <= N; i++) {
      bake(i % N);
      for (const n in out) b[n].quaternion.toArray(out[n], i * 4);
      b.pelvis.position.toArray(pt, i * 3);
    }
    const tile = (a, d) => {
      const r = new Float32Array((total + 1) * d);
      for (let l = 0; l < LAPS; l++) r.set(a.subarray(0, N * d), l * N * d);
      r.set(a.subarray(0, d), total * d);
      return r;
    };
    for (const n in out) full[n] = tile(out[n], 4);
    if (LAPS > 1)
      for (let i = 0; i <= total; i++) {
        const r = gaze(i % N, Math.floor(i / N) % LAPS);
        r[0].toArray(full.neck_01, i * 4);
        r[1].toArray(full.Head, i * 4);
      }
    const L = [];
    for (const n in full) {
      const a = full[n];
      for (let i = 4; i < a.length; i += 4) if (a[i] * a[i - 4] + a[i + 1] * a[i - 3] + a[i + 2] * a[i - 2] + a[i + 3] * a[i - 1] < 0) for (let j = 0; j < 4; j++) a[i + j] *= -1;
      L.push(new THREE.QuaternionKeyframeTrack(n + ".quaternion", times, a));
    }
    L.push(new THREE.VectorKeyframeTrack("pelvis.position", times, tile(pt, 3)));
    // ό,τι δεν λύθηκε εδώ (δάχτυλα· στα τέρατα ο κορμός και τα χέρια) μένει από την έτοιμη κίνηση, στον χρόνο της νέας
    c.tracks.forEach((t) => {
      const n = t.name.split(".")[0];
      if (full[n] || t.name === "pelvis.position") return;
      const I = t.createInterpolant(new Float32Array(4)),
        still = /^(index|middle|ring|pinky|thumb)_/.test(n),
        m = still ? 1 : N,
        a = new Float32Array((m + 1) * 4),
        tm = new Float32Array(m + 1);
      for (let i = 0; i <= m; i++) {
        tm[i] = (T * LAPS * i) / m;
        const r = I.evaluate((still ? 0 : (i / m + (G.still ? 0 : G.V > 2 ? 0.04 : 0.09)) % 1) * c.duration);
        for (let j = 0; j < 4; j++) a[i * 4 + j] = r[j];
      }
      L.push(new THREE.QuaternionKeyframeTrack(t.name, tm, a));
    });
    for (const n in R) b[n].quaternion.copy(keep[n]);
    b.pelvis.position.copy(keep.p);
    root.updateMatrixWorld(true);
    const r = new THREE.AnimationClip(name, T * LAPS, L);
    r.V = (G.V || 0) * k;
    r.laps = LAPS;
    return r;
  }

  // C: κινήσεις (δικά του αντίγραφα), b: κόκαλα σε όρθια στάση, sole: ύψος αστραγάλου και δαχτύλων από το πάτωμα, ease: πόσο κλειστή στάση,
  // kind: ποιος περπατά (KIND)
  HUMAN.stance = function (C, b, scene, sole, ease, kind) {
    const R0 = REST;
    REST = poise(b, scene);
    EASE = ease;
    for (const k in C) {
      carry(C[k], Object.assign(Object.create(b), { fist: {} }));
      legs(C[k], b, sole);
      C[k] = gait(C[k], b, REST, k, kind || "folk");
    }
    EASE = EASE0;
    REST = R0;
  };
  // Τα τέρατα: κρατούν τον βαρύ κορμό και τα χέρια τους, και αποκτούν πόδια που πατούν ανοιχτά και δεν γλιστρούν.
  HUMAN.beast = function (C, scene) {
    const b = {};
    scene.traverse((o) => o.isBone && (b[o.name] = o));
    const R = poise(b, scene);
    ["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop"].forEach((k) => (C[k] = gait(C[k], b, R, k, "beast")));
  };
  // ---- Κινήσεις αληθινών ανθρώπων ----
  // Καταγραφές από τη βάση του CMU (assets/CREDITS.md), περασμένες στον σκελετό μας: πολλά συνεχόμενα βήματα, το καθένα διαφορετικό.
  // J: { όνομα: { T, V, n, cuts: καρέ όπου αρχίζει κάθε διασκελισμός, q: { κόκαλο: στροφές }, p: λεκάνη } }
  const REAL = {};
  HUMAN.takes = function (J) {
    for (const n in J) {
      const c = J[n],
        times = new Float32Array(c.n + 1).map((_, i) => (c.T * i) / c.n),
        L = Object.keys(c.q).map((b) => new THREE.QuaternionKeyframeTrack(b + ".quaternion", times, new Float32Array(c.q[b])));
      L.push(new THREE.VectorKeyframeTrack("pelvis.position", times, new Float32Array(c.p)));
      const old = SETS.own[n] || SETS.own.Walk_Loop;
      old.tracks.forEach((t) => c.q[t.name.split(".")[0]] || /position/.test(t.name) || L.push(new THREE.QuaternionKeyframeTrack(t.name, new Float32Array([0, c.T]), new Float32Array([...t.values.slice(0, 4), ...t.values.slice(0, 4)]))));
      const r = (REAL[n] = new THREE.AnimationClip(n, c.T, L));
      r.V = c.V;
      r.cuts = c.cuts.map((i) => i / c.n);
      r.from = c.from || 0; // από πού ξεκινά όποιος στεκόταν
    }
    HUMAN.list.forEach((I) => gaits(I, "own", "man"));
  };
  // ίδιο σημείο του διασκελισμού σε άλλη κίνηση
  const same = (o, t, n) => {
    const x = (t / o.duration) % 1;
    let i = 0;
    while (i < o.cuts.length - 2 && x >= o.cuts[i + 1]) i++;
    const f = (x - o.cuts[i]) / (o.cuts[i + 1] - o.cuts[i]),
      j = i % (n.cuts.length - 1);
    return (n.cuts[j] + f * (n.cuts[j + 1] - n.cuts[j])) * n.duration;
  };
  // Οι κινήσεις του ήρωα για αυτό που φορά: κάθε μορφή κακού έχει άλλα μέτρα και πιο βαρύ πάτημα. Λύνονται μία φορά για τα δύο αντίγραφα.
  const SRC = {},
    SETS = {};
  function gaits(I, key, kind) {
    if (!SETS[key]) {
      SETS[key] = {};
      const up = I.root.parent; // λύνεται στο κέντρο του κόσμου, όπου κι αν στέκεται τώρα το σώμα
      I.root.parent = null;
      ["Idle_Loop"].concat(Object.keys(GAIT)).forEach((n) => (SETS[key][n] = gait(SRC[n === "Idle_Loop" ? n : GAIT[n].src], I.bones, I.rest, n, kind)));
      I.root.parent = up;
      I.root.updateMatrixWorld(true);
    }
    for (const n in SETS[key]) {
      const was = I.clips[n],
        a = (I.clips[n] = I.mixer.clipAction((key === "own" && REAL[n]) || SETS[key][n]));
      if (was && was !== a && I.cur === was) I.play(n, 0);
    }
  }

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
      // από βάδισμα σε βάδισμα συνεχίζει το ίδιο βήμα· από όρθιος ξεκινά με τα πόδια δίπλα δίπλα, όπως στέκεται
      const n = a.getClip(),
        o = I.cur && I.cur.getClip();
      if (n.cuts && n.V) a.time = o && o.cuts && o.V ? same(o, I.cur.time, n) : n.from * n.duration;
      else if (n.V) a.time = o && o.V ? (I.cur.time / o.duration) * n.duration : (0.8 * n.duration) / n.laps;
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
              if (!SRC[c.name]) SRC[c.name] = c;
              if (c.name === "Idle_Loop") c.name = "Climb_Loop"; // η παλιά όρθια στάση, για τη σκάλα (ladderPose)
              I.clips[c.name] = I.mixer.clipAction(c);
            });
            gaits(I, "own", fem ? "lady" : "man");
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
      I.clips.Climb_Loop.play();
      I.mixer.setTime(0);
      Object.keys(B).forEach((k) => (BASE.climb[k] = B[k].quaternion.clone()));
      I.clips.Climb_Loop.stop();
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

  const GEARS = ["Walk_Slow", "Walk_Loop", "Jog_Fwd_Loop", "Run_Loop"],
    SHIFT = [1.05, 2.05, 3.4, 99]; // ως ποια ταχύτητα
  // Το βάρος του σώματος: γέρνει μπροστά όταν ξεκινά, πίσω όταν φρενάρει, και μέσα στη στροφή. Το κεφάλι στρίβει πρώτο.
  const W8 = { y: null, w: 0, s: 0, p: 0, pv: 0, r: 0, h: 0 };
  function body(dt, on) {
    const y = player.rotation.y,
      dy = W8.y === null ? 0 : Math.atan2(Math.sin(y - W8.y), Math.cos(y - W8.y)),
      acc = clamp((speed - W8.s) / dt, -14, 14);
    W8.y = y;
    W8.s = speed;
    W8.w += (clamp(dy / dt, -7, 7) - W8.w) * Math.min(1, dt * 9);
    const real = on && !!H.clips.Walk_Loop.getClip().cuts;
    // ελατήριο με λίγη ταλάντωση: το σώμα ησυχάζει μετά το σταμάτημα, δεν παγώνει
    W8.pv += ((real ? acc * 0.013 : 0) - W8.p) * 95 * dt - W8.pv * 11 * dt;
    W8.p = clamp(W8.p + W8.pv * dt, -0.16, 0.18);
    W8.r += ((real ? clamp(-W8.w * speed * 0.016, -0.2, 0.2) : 0) - W8.r) * Math.min(1, dt * 7);
    W8.h += ((real ? clamp(W8.w * 0.16, -0.55, 0.55) : 0) - W8.h) * Math.min(1, dt * 12);
    wrap.rotation.set(W8.p, 0, W8.r);
    if (Math.abs(W8.h) > 0.004) {
      const Hd = B.head,
        Nk = B.neck;
      q.setFromAxisAngle(YY, W8.h * 0.45);
      turn(Nk);
      q.setFromAxisAngle(YY, W8.h * 0.55);
      turn(Hd);
    }
  }
  const YY = new THREE.Vector3(0, 1, 0);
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
    else if (climb && !LADon()) H.play("Climb_Loop", 0.15);
    else if (climb && LAD.over) H.play("Walk_Loop", 0.12, false, 1.3);
    else if (air) H.play(vy > 0 ? "Jump_Start" : "Jump_Loop", 0.1, vy > 0);
    else if (crouchAmt > 0.5)
      H.play(moving ? "Crouch_Fwd_Loop" : "Crouch_Idle_Loop", 0.2, false, moving ? clamp(speed / 0.95, 0.8, 1.9) : 1);
    else if (moving) {
      // κάθε βάδισμα πατά σωστά στη δική του ταχύτητα· όταν αλλάζει, κρατά λίγο το προηγούμενο για να μην παίζει στο όριο
      const at = GEARS.indexOf(H.cur.getClip().name),
        real = !!H.clips.Walk_Loop.getClip().cuts,
        g = real ? (speed < (at === 1 ? 2.5 : 2.2) ? 1 : 3) : GEARS.findIndex((n, i) => speed < SHIFT[i] + (at < 0 ? 0 : at <= i ? 0.12 : -0.12)),
        a = H.play(GEARS[g], real ? 0.28 : 0.2);
      a.timeScale = clamp(speed / a.getClip().V, 0.55, 1.6);
    }
    else H.play("Idle_Loop", H.clips.Idle_Loop.getClip().cuts ? 0.4 : 0.25);
    H.mixer.update(dt);
    if (dt > 0) body(dt, !crawl && !climb && !air);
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
    knife.rotation.y = 0.65 * crouchAmt; // σκυφτός: η μύτη γυρίζει έξω, αλλιώς τα μακριά όπλα περνούν μέσα από τον μηρό που ανεβαίνει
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
