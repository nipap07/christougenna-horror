// Ο ήρωας: μοντέλο ανθρώπου με σκελετό και έτοιμες κινήσεις. Αγόρι ή κορίτσι, από το μενού εμφάνισης.
//
// Το `player` (js/02-characters.js) είναι μόνο ένας άδειος «σκελετός λογικής»: κόμβοι χωρίς σχήματα,
// που το παιχνίδι στρίβει όπως πάντα. Εδώ το μοντέλο κρέμεται πάνω του και διαλέγει κίνηση από την
// κατάσταση του παιχνιδιού. Το ίδιο μοντέλο δείχνει και η αρχική οθόνη (HUMAN.make).
//
// Χρώματα: στις εικόνες του σώματος το πουλόβερ και το παντελόνι είναι ουδέτερο γκρι. Ο χάρτης
// hero_mask.png λέει ποιο σημείο είναι δέρμα, πουλόβερ, παντελόνι ή παπούτσι, και το χρώμα μπαίνει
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
    dir = "assets/models/hero" + (fem ? "_f" : ""),
    SKIN0 = 0xc68d62, // ο τόνος δέρματος που έχει ήδη η εικόνα
    GREY = 205;
  HUMAN.girl = fem;
  let mask = null,
    maskN = 0;
  const mi = new Image();
  mi.onload = () => {
    const c = document.createElement("canvas");
    c.width = c.height = maskN = mi.width;
    const x = c.getContext("2d");
    x.drawImage(mi, 0, 0);
    mask = x.getImageData(0, 0, maskN, maskN).data;
    HUMAN.list.forEach(paint);
  };
  mi.src = dir + "_mask.png";

  // Βάφει την εικόνα του σώματος: το δέρμα στον τόνο που διάλεξε ο παίκτης. Από το ζωγραφιστό ρούχο φαίνεται
  // μόνο λίγο στον λαιμό και στον καρπό (φανέλα).
  function paint(I) {
    if (!mask || !I.src) return;
    const F = FORM[HUMAN.form] || FORM.survivor,
      under = F.under || 0x17171a,
      legs = F.tights || under,
      key = [HUMAN.look.skin, under, legs].join();
    if (I.painted === key) return;
    I.painted = key;
    const n = I.src.width,
      d = I.src.getContext("2d").getImageData(0, 0, n, n),
      p = d.data,
      L = HUMAN.look,
      ch = (c, s) => ((c >> s) & 255) / 255,
      coat = [16, 8, 0].map((s) => ch(under, s)),
      pants = [16, 8, 0].map((s) => ch(legs, s)),
      skin = [16, 8, 0].map((s) => ch(L.skin, s) / ch(SKIN0, s)),
      k = maskN / n;
    for (let y = 0; y < n; y++) {
      const my = Math.floor(y * k) * maskN;
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4,
          m = mask[(my + Math.floor(x * k)) * 4];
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
      elf: { kind: "clean", wear: { boots: 0x15120f, fabric: { coat: "wool" } }, dye: { coat: 1 } },
      santa: { kind: "gen", wear: { boots: 0x0a0707, noHead: true, fabric: { coat: "wool" } }, dye: { coat: 0.7, hung: 1 } },
      nutcracker: { mon: "demios", wear: { boots: 0x2a1a10 }, dye: {} },
      giatros: { mon: "giatros", wear: { boots: 0x2a1a10 }, dye: {} },
      archiereas: { mon: "archiereas", wear: { boots: 0x2a1a10 }, dye: {} },
      chasapis: { mon: "chasapis", wear: { boots: 0x2a1a10 }, dye: {} },
      thermastis: { mon: "thermastis", wear: { boots: 0x2a1a10 }, dye: {} },
      plasma: { mon: "plasma", wear: { boots: 0x2a1a10 }, dye: {} },
      shade: { kind: "shade", wear: { boots: 0x0a0707, noHead: true, fabric: { coat: "wool" } }, dye: {} },
      reindeer: { kind: "grandpa", wear: { boots: 0x241a14, beard: 0xcfcabf }, dye: { coat: 1 } },
    },
    HAIR = [0.105, 0.075, 0.055]; // σκούρο καστανό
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
      I.mon = MON.wear(kind, I.bones, I.body);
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
      hair = F.kind === "grandpa" ? [0.62, 0.6, 0.56] : HAIR;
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
      NPC.dress(n, (name) => {
        const a = I.at[name].clone(false);
        I.bones[name].add(a);
        I.on.push(a);
        return a;
      });
      I.on.forEach((a) => {
        if (a.children.length > 1) SPEED.fuse(a);
        a.traverse((o) => o.isMesh && ((o.castShadow = true), (o.frustumCulled = false)));
      });
    }
    I.cloth = CLOTH.put(I.body, I.T, n.wear, true, n.cloth);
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

  // ---- Η γυναίκα ----
  // Το έτοιμο σώμα και οι κινήσεις φτιάχτηκαν για μυώδη υπερήρωα: ανοιχτά πόδια, χέρια μακριά από το σώμα, γροθιές.
  // Εδώ παίρνει δικές της αναλογίες και δικό της παράστημα. Οι αλλαγές γράφονται μία φορά πάνω στις ίδιες τις
  // κινήσεις, άρα στο παιχνίδι δεν κοστίζουν τίποτα.
  const LEGS = 1.045, // πιο μακριά πόδια
    REST = {};
  function poise(b, scene) {
    scene.updateMatrixWorld(true);
    for (const n in b) REST[n] = { w: b[n].parent.getWorldQuaternion(new THREE.Quaternion()), q: b[n].quaternion.clone() };
    const len = { calf_l: 1.04, calf_r: 1.04, foot_l: 1.05, foot_r: 1.05, upperarm_l: 0.93, upperarm_r: 0.93, Head: 1.1 };
    for (const n in len) b[n].position.multiplyScalar(len[n]);
    b.Head.scale.setScalar(0.96);
    ["hand_l", "hand_r"].forEach((n) => b[n].scale.setScalar(0.9));
  }
  // [κόκαλο, άξονας (z: μέσα-έξω, x: μπρος-πίσω), μοίρες για το αριστερό· το δεξί παίρνει το αντίθετο στον z]
  const CARRY = {
    Idle_Loop: [["thigh", "z", -9], ["foot", "z", 8], ["upperarm", "z", -9], ["spine_01", "x", -3], ["neck_01", "x", -3]],
    Walk_Loop: [["thigh", "z", -4.5], ["foot", "z", 4], ["upperarm", "z", -9], ["spine_01", "x", -3]],
    Jog_Fwd_Loop: [["thigh", "z", -4], ["foot", "z", 3.5], ["upperarm", "z", -9], ["spine_01", "x", -2]],
  };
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
    L.forEach(([bone, axis, deg]) =>
      (b[bone] ? [[bone, 1]] : [[bone + "_l", 1], [bone + "_r", axis === "z" ? -1 : 1]]).forEach(([n, s]) => {
        const t = track(n);
        if (!t) return;
        // η στροφή ορίζεται στους άξονες του σώματος και μεταφέρεται στους άξονες του κόκαλου που κρατά αυτό
        v.set(axis === "x" ? 1 : 0, 0, axis === "z" ? 1 : 0).applyQuaternion(p.copy(REST[n].w).invert());
        r.setFromAxisAngle(v, (s * deg * Math.PI) / 180);
        for (let i = 0; i < t.values.length; i += 4) p.fromArray(t.values, i).premultiply(r).normalize().toArray(t.values, i);
      }),
    );
    // Χαλαρά δάχτυλα αντί για γροθιές. Το δεξί μένει πιο κλειστό, γιατί εκείνο κρατά το μαχαίρι.
    c.tracks.forEach((t) => {
      const m = /^((index|middle|ring|pinky|thumb)_0\d_([lr]))\.quaternion$/.exec(t.name);
      if (!m || !REST[m[1]]) return;
      track(m[1]);
      for (let i = 0; i < t.values.length; i += 4) p.fromArray(t.values, i).slerp(REST[m[1]].q, m[3] === "l" ? 0.68 : 0.3).toArray(t.values, i);
    });
  }
  // Μαλλιά ως κάτω από τους ώμους: οι άκρες μακραίνουν και πέφτουν πίσω από την πλάτη.
  function longHair(geo, T) {
    const a = geo.attributes.position,
      y0 = T.J.Head.y + 0.09;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i),
        d = y0 - y;
      if (d <= 0) continue;
      const k = Math.min(1, d / 0.12);
      a.setY(i, y - 0.75 * d * k);
      a.setZ(i, a.getZ(i) - 0.16 * d * k);
    }
    a.needsUpdate = true;
    geo.computeVertexNormals();
  }

  // Φτιάχνει ένα αντίγραφο του ήρωα: σώμα, μαλλιά, κινήσεις. Καλεί done(I) όταν είναι έτοιμο.
  HUMAN.make = function (done, fail) {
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
      dir + ".glb",
      (g) => {
        I.root = g.scene;
        g.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.frustumCulled = false;
          if (!o.isSkinnedMesh) return;
          if (/^MI_Hair/.test(o.material.name)) I.brow = o;
          if (/^MI_Eyes/.test(o.material.name)) I.eyes = o;
          if (/Superhero/.test(o.material.name) && o.material.map && o.material.map.image) {
            I.body = o;
            const im = o.material.map.image,
              n = im.width,
              mk = () => {
                const c = document.createElement("canvas");
                c.width = c.height = n;
                return c;
              };
            I.src = mk();
            I.src.getContext("2d").drawImage(im, 0, 0, n, n);
            I.out = mk();
            I.out.getContext("2d").drawImage(im, 0, 0, n, n);
            I.tex = new THREE.CanvasTexture(I.out);
            I.tex.flipY = false;
            I.tex.encoding = THREE.sRGBEncoding;
            I.tex.wrapS = o.material.map.wrapS;
            I.tex.wrapT = o.material.map.wrapT;
            I.tex.anisotropy = 4;
            o.material.map = I.tex;
            o.material.needsUpdate = true;
          }
        });
        I.mixer = new THREE.AnimationMixer(g.scene);
        const pelvis = g.scene.getObjectByName("pelvis"),
          rest = pelvis.position.length();
        GL.load(dir + "_hair.glb", (h) =>
          h.scene.traverse((o) => {
            if (!o.isSkinnedMesh) return;
            o.castShadow = true;
            o.frustumCulled = false;
            if (fem) longHair(o.geometry, I.T);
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
        I.T = CLOTH.tailor(I.body, fem ? "hero_f" : "hero");
        const size = new THREE.Matrix4().makeScale(I.T.tall, I.T.tall, I.T.tall); // οι στολές σχεδιάστηκαν στο ύψος του άντρα
        g.scene.traverse((o) => o.isBone && (bones[o.name] = o));
        ["Head", "spine_03", "pelvis", "ball_l", "ball_r"].forEach((n) => {
          const a = (at[n] = new THREE.Group());
          new THREE.Matrix4().copy(bones[n].matrixWorld).invert().multiply(g.scene.matrixWorld).multiply(size).decompose(a.position, a.quaternion, a.scale);
        });
        I.bones = bones;
        I.on = [];
        if (fem) poise(bones, g.scene);
        GL.load(
          "assets/models/hero_anims.glb",
          (a) => {
            const src = a.scene.getObjectByName("pelvis"),
              k = rest / ((src && src.position.length()) || 1);
            a.animations.forEach((c) => {
              c.tracks = c.tracks.filter(
                (t) => /\.quaternion$/.test(t.name) || t.name === "pelvis.position",
              );
              const pt = c.tracks.find((t) => t.name === "pelvis.position");
              if (pt) for (let i = 0; i < pt.values.length; i++) pt.values[i] *= k * (fem ? LEGS : 1);
              if (fem) carry(c, bones);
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
      ["upperarm", "lowerarm", "hand", "thigh", "calf"].forEach((n) =>
        ["_l", "_r"].forEach((s) => {
          const b = g.getObjectByName(n + s);
          v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
          B[n + (v.x < 0 ? "L" : "R")] = b;
        }),
      );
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
  const LADon = () => typeof LAD !== "undefined" && LAD.on;
  HUMAN.tick = function (dt, moving) {
    if (!H) return;
    const C = H.clips,
      dx = player.position.x - lastX,
      dz = player.position.z - lastZ;
    lastX = player.position.x;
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
    else if (air) H.play(vy > 0 ? "Jump_Start" : "Jump_Loop", 0.1, vy > 0);
    else if (crouchAmt > 0.5)
      H.play(moving ? "Crouch_Fwd_Loop" : "Crouch_Idle_Loop", 0.2, false, moving ? 1.2 : 1);
    else if (moving)
      speed > 2.6
        ? H.play("Jog_Fwd_Loop", 0.18, false, clamp(speed / 3.4, 0.8, 1.5))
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
    if (climb && !cPipe && !atkOn && !LADon()) {
      // Για το σκαρφάλωμα δεν υπάρχει έτοιμη κίνηση: παίρνουμε τις γωνίες που ήδη υπολογίζει το παιχνίδι.
      rebase(BASE.climb);
      ax.set(1, 0, 0).applyQuaternion(player.getWorldQuaternion(q)).normalize();
      bend(B.upperarmL, U.aL.rotation.x);
      bend(B.lowerarmL, U.eL.rotation.x);
      bend(B.upperarmR, U.aR.rotation.x);
      bend(B.lowerarmR, U.eR.rotation.x);
      bend(B.thighL, U.tL.rotation.x);
      bend(B.calfL, U.kL.rotation.x);
      bend(B.thighR, U.tR.rotation.x);
      bend(B.calfR, U.kR.rotation.x);
    }
  };
  HUMAN.dbg = { wrap, B, cur: () => H && H.cur && H.cur.getClip().name };
})();
