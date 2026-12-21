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

  // Βάφει την εικόνα του σώματος με τα τρέχοντα χρώματα.
  function paint(I) {
    if (!mask || !I.src) return;
    const n = I.src.width,
      d = I.src.getContext("2d").getImageData(0, 0, n, n),
      p = d.data,
      L = HUMAN.look,
      ch = (c, s) => ((c >> s) & 255) / 255,
      coat = [ch(L.coat, 16), ch(L.coat, 8), ch(L.coat, 0)],
      pants = [ch(L.pants, 16), ch(L.pants, 8), ch(L.pants, 0)],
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
  HUMAN.setLook = function (look) {
    Object.assign(HUMAN.look, look);
    HUMAN.list.forEach(paint);
  };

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
          I.body = o;
          if (/Superhero/.test(o.material.name) && o.material.map && o.material.map.image) {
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
            o.material.color.setScalar(0.32);
            I.body.parent.add(o);
            o.bind(I.body.skeleton, I.body.bindMatrix);
          }),
        );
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
              if (pt) for (let i = 0; i < pt.values.length; i++) pt.values[i] *= k;
              I.clips[c.name] = I.mixer.clipAction(c);
            });
            HUMAN.list.push(I);
            paint(I);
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
    const air = !climb && (vy !== 0 || jy > (PRI.on ? prGround(PL.x, PL.z) : supportH()) + 0.01);
    wrap.position.set(0, 0, 0);
    let crawl = false;
    if (!cPipe && C.Swim_Fwd_Loop) C.Swim_Fwd_Loop.paused = false;
    if (atk > 0 && !atkOn) {
      atkOn = true;
      H.cur = null;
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
    else if (climb && LADon()) H.play(moving ? "Walk_Loop" : "Idle_Loop", 0.15);
    else if (climb) H.play("Idle_Loop", 0.15);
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
