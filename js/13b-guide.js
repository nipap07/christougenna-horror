// Καθοδήγηση με εικόνα αντί για γραπτές οδηγίες.
//
// Ο παίκτης δεν διαβάζει τι πρέπει να κάνει· το βλέπει:
//   - μια φωτεινή στήλη με εικονίδιο πάνω στον στόχο της αποστολής (φαίνεται και μέσα από τοίχους),
//   - ένα βέλος στην άκρη της οθόνης όταν ο στόχος είναι εκτός κάδρου, με ⬆/⬇ αν είναι σε άλλο όροφο,
//   - ένα εικονίδιο πάνω ψηλά για το είδος της αποστολής, με μετρητές όπου χρειάζεται,
//   - εικονίδια στα κουμπιά αφής αντί για λέξεις,
//   - ένα μεγάλο εικονίδιο που αναβοσβήνει αντί για τα μηνύματα-οδηγίες (κλειδωμένο, τρέξε, κρύψου...).
// Οι διάλογοι της ιστορίας και τα σημειώματα μένουν ως κείμενο· μόνο οι οδηγίες έφυγαν.
// Με ?text στη διεύθυνση επιστρέφουν οι παλιές γραπτές οδηγίες, για σύγκριση.
const GUIDE = { on: !/[?&]text\b/.test(location.search), t: 0, seen: {} };
(function () {
  if (!GUIDE.on) return;
  document.documentElement.classList.add("noText");

  // ---- στόχος της τρέχουσας αποστολής ----
  const near = (list) => {
    let b = null,
      bd = 1e9;
    for (const q of list) {
      const d = Math.hypot(q.x - PL.x, q.z - PL.z) + (q.lvl && q.lvl !== lvl ? 30 : 0);
      if (d < bd) {
        bd = d;
        b = q;
      }
    }
    return b;
  };
  const key = (i) => ({ x: KEYS.pos[i][0], z: KEYS.pos[i][1], y: KEYS.pos[i][2], lvl: KEYS.pos[i][3], ic: "🔑" }),
    door = (i) => ({ x: ROOMS[i].x, z: ROOMS[i].s < 0 ? CZ0 : CZ1, y: IY, lvl: "up", ic: "🚪" }),
    note = (i) => ({ x: NT.pos[i][0], z: NT.pos[i][1], y: NT.pos[i][2], lvl: NT.pos[i][3], ic: "📜" }),
    exit = () => ({ x: EXT.x, z: EXT.z, y: 0, lvl: "down", ic: "🚪" }),
    workers = (skipDave) =>
      elves
        .filter((e, i) => !e.dead && !e.rescued && !e.carried && e.g.visible && !(skipDave && i === 3))
        .map((e) => ({ x: e.g.position.x, z: e.g.position.z, y: e.g.position.y, lvl: e.g.position.y > 2 ? "up" : "down", ic: "🧍" })),
    keeps = () =>
      gifts
        .map((g, i) => (g.visible ? { x: g.position.x, z: g.position.z, y: g.position.y, lvl: g.position.y > 2 ? "up" : "down", ic: "gift:" + i } : null))
        .filter(Boolean),
    // τα ενθύμια με σταθερή σειρά: πρώτα το αρκουδάκι (θέση 1), μετά τα υπόλοιπα
    nextKeep = () => {
      const k = keeps();
      for (const i of [1, 0, 2, 3, 4]) {
        const q = k.find((g) => g.ic === "gift:" + i);
        if (q) return q;
      }
      return k[0] || null;
    },
    // μετά τους εργάτες και τα ενθύμια: πίσω στον πάνω όροφο, από τη σκάλα του εξώστη
    upstairs = () => (lvl === "up" ? { x: 0, z: 11, y: IY, lvl: "up", ic: "🏁" } : { x: PL.x < 0 ? -9 : 9, z: 7.2, y: 0, lvl: "down", ic: "🪜" });
  function target() {
    const s = TK.s;
    if (INT.on) {
      if (typeof LVL === "undefined" || !LVL.on) {
        // στην αυλή: πρώτα το κλειδί μέσα στο χιόνι, μετά η πόρτα του σπιτιού
        if (INT.p === 0) return { x: KY.position.x, z: KY.position.z, y: 0, ic: "🔑" };
        if (INT.p === 1.5) return elfN.position.z < 121 ? { x: elfN.position.x, z: elfN.position.z, y: 0, ic: "🧍" } : { x: 0, z: 113, y: 0, ic: "🧍" }; // κάτω, στο μονοπάτι
        return INT.p >= 3 && !INT.enter ? { x: 0, z: 124.6, y: 0, ic: INT.back ? "🏃" : "🚪" } : null;
      }
      if (LVL.outro || (LVL.ride && LVL.ride.cam)) return null; // σε διαδρομή (Αλάσκα) δεν έχει πού να πάει
      if (LVL.refuge) return near([{ x: LVL.refuge.x, z: LVL.refuge.z + 400, y: 0, ic: "🛡" }]); // στο σκοτάδι πολλή ώρα: πού είναι το ασφαλές φως (Αλάσκα)
      const c = LVL.objs[LVL.i];
      return near((c ? c.pts.filter((p) => !p.got) : FEAR.goal()).map((p) => LVL.via({ x: p.x, z: p.z + 400, y: 0, ic: c ? c.o.icon : LVL.d.goal.icon })));
    }
    if (s === 22) {
      if (P8.end) return null;
      const [ws, fac, cor] = CAB,
        T = (x, z, ic, up) => ({ x, z, y: up ? IY : 0, lvl: up ? "up" : "down", ic });
      if (PRI.on)
        return fac.cut ? T(0, PRI.fac ? -172.5 : -217.5, "🚪") : PRI.fac ? T(fac.x, fac.z, "✂️") : T(0, -166, "🚪");
      const inWs = lvl === "down" && PL.z < ZN;
      if (inWs) return ws.cut ? T(9, ZN + 1, "🚪") : T(ws.x, ws.z, "✂️");
      return near([ws.cut ? null : T(9, ZN + 0.4, "✂️"), cor.cut ? null : T(cor.x, cor.z, "✂️", 1)].filter(Boolean)) || exit();
    }
    if (PRI.on) return prison();
    if (PW.off) return { x: -14, z: -18, y: 0, lvl: "down", ic: "⚡" };
    if (mbSt === 1) return { x: MB.position.x, z: MB.position.z, y: 0, lvl: "down", ic: "🎵" };
    if (s === 0) return key(0);
    if (s === 1) return door(0);
    if (s === 2) return note(0);
    // Πρώτα οι εργάτες ως την έξοδο, μετά τα ενθύμια ένα-ένα (με την πραγματική τους εικόνα), μετά πάνω.
    if (s === 3 || s === 10) return CARRY ? exit() : near(workers(false)) || (kills < 4 ? exit() : nextKeep() || upstairs());
    if (s === 4) return key(1);
    if (s === 5) return door(1);
    if (s === 6) return note(1);
    if (s === 7) return key(2);
    if (s === 8) return door(2);
    if (s === 9) return note(NT.got[2] ? 6 : 2);
    if (s === 11) return CARRY ? exit() : near(keeps().concat(workers(true)));
    if (s === 13) return { x: elves[3].g.position.x, z: elves[3].g.position.z, y: 0, lvl: "down", ic: "👣" };
    if (s === 14) return { x: wsSign.position.x, z: ZN + 0.4, y: 0, lvl: "down", ic: "🔑" };
    if (s === 15) return { x: wsSign.position.x, z: ZN - 4, y: 0, lvl: "down", ic: "🚪" };
    if (s === 16)
      return near(
        LT.ms
          .map((m, i) => (m.visible ? { x: LT.pos[i][0], z: LT.pos[i][1], y: LT.pos[i][2] || 0, lvl: LT.pos[i][3], ic: "✉️" } : null))
          .filter(Boolean),
      );
    if (s === 17) return { x: 17.2, z: -52, y: 0, lvl: "down", ic: "🔥" };
    if (s === 19) return { x: 9, z: ZN + 5, y: 0, lvl: "down", ic: "🚪" };
    return null;
  }
  // Όταν ο στόχος είναι στο ισόγειο και ο παίκτης στον όροφο, η στήλη στέκεται στη σκάλα του εξώστη που βγάζει πιο κοντά.
  let tube = false;
  const way = (t) => {
    // Ο δρόμος του σωλήνα σε τρία βήματα, όπως το ζήτησε ο Πέτρος (2/1/2027): πρώτα η σκάλα, πάνω της το στόμιο πάνω από την πόρτα,
    // και μέσα στον σωλήνα το τέλος του, απ' όπου κατεβαίνει. at: το σημάδι στέκεται σε αυτό το ύψος, χωρίς στήλη και κύκλο στο πάτωμα.
    if (t && tube && t.lvl === "down" && lvl === "up" && climb && !INT.on && !PRI.on) {
      if (cWall && cw === "S") return { x: TX, z: 14.4, y: IY, lvl: "up", ic: "🕳", at: PY, pipe: true };
      if (cPipe && pax) return { x: TX, z: TZ + 1.5, y: IY, lvl: "up", ic: "🪜 ⬇️", at: PY, dn: true, pipe: true };
    }
    if (!t || t.lvl !== "down" || lvl !== "up" || climb || cPipe || INT.on || PRI.on) return t;
    const far = (x) => Math.abs(PL.x - x) + Math.hypot(t.x - x, t.z - 7),
      x = LAD.F.reduce((a, b) => (far(b) < far(a) ? b : a)),
      S = LAD.S[0];
    // Πιο κοντά του η σκάλα του σωλήνα από τη σκάλα του εξώστη, και ο στόχος προς τη μεριά της στοίβας όπου βγάζει ο σωλήνας: από
    // εκεί (απόφαση του Πέτρου, 2/1/2027). Η γνώμη αλλάζει μόνο με καθαρή διαφορά, για να μην πηγαινοέρχεται το σημάδι.
    const dp = Math.hypot(PL.x - S, PL.z - 13.6),
      dl = Math.hypot(PL.x - x, PL.z - 8.7);
    // στο πρώτο κλειδί μόνο η σκάλα: μπαίνοντας στο σπίτι στέκεται δίπλα στον σωλήνα, και ο καινούργιος μαθαίνει πρώτα τον απλό δρόμο
    tube = TK.s > 0 && TK.s !== 22 && !CARRY && Math.hypot(t.x - TX, t.z - TZ) < Math.hypot(t.x - x, t.z - 7) && dp < dl + (tube ? 2 : -1);
    if (tube) return { x: S, z: 14.3, y: IY, lvl: "up", ic: "🪜 ⬆️", up: true, pipe: true };
    return { x, z: 8.7, y: IY, lvl: "up", ic: "🪜", dn: true };
  };
  // Φυλακή: κάθε βήμα της απόδρασης έχει τον δικό του στόχο.
  function prison() {
    const P = (x, z, ic) => ({ x, z, y: 0, ic });
    if (PRI.done) return null;
    // Ο κωδικός του χρηματοκιβωτίου είναι τρεις αριθμοί σε τρία σημειώματα (εργοστάσιο, μεγάλη
    // αίθουσα, αναρρωτήριο). Ο δείκτης περνά πρώτα από όσα δεν έχει διαβάσει ο παίκτης.
    const codes = PRI.pn
        .map((q, i) => ({ q, i }))
        .filter((c) => /SAFE CODE/.test(c.q.tx) && !GUIDE.seen[c.i])
        .map((c) => ({ x: c.q.x, z: c.q.z, y: 0, ic: "🔢" })),
      inFac = (c) => c.z > -166;
    if (PRI.fac) {
      if (PRI.lever) return P(0, -172.5, "🏃");
      return near(codes.filter(inFac)) || P(0, -131.9, "🕹️");
    }
    // επιθεώρηση ή συναγερμός: πίσω στο κελί
    if (PRI.free && !PRI.fac && (PRI.vph === 5 || PRI.vph === 1 || PRI.vph === 7)) return P(-3.5, -201, "🏃");
    // επιθεώρηση με λυγισμένη μπάρα: στάσου ακριβώς μπροστά της· το σημάδι αλλάζει μόλις την κρύβεις
    if (POLE.cell && PRI.vph && PRI.vph !== 3 && PRI.vph !== 6) return P(POLE.B[0], POLE.B[1], POLE.hides() ? "✔️" : "🫣");
    if (!PRI.free) return PRI.hold ? P(-2.3, -201, "🔨") : P(PRI.tp[0], PRI.tp[1], "🔩");
    if (!PRI.key) {
      const g = PRI.g[0];
      return g ? P(g.g.position.x, g.g.position.z, "🔑") : null;
    }
    if (!PRI.lever) return P(0, -166, "🚪");
    if (!PRI.mbGot) return near(codes) || P(21, -188.8, "🔐");
    const c = near(CEL.filter((q) => !q.fr).map((q) => P(q.x, q.z, PRI.mbOn ? "🔓" : "🎵")));
    return c;
  }
  // το εικονίδιο της αποστολής πάνω ψηλά, με μετρητές
  function chip() {
    const s = TK.s;
    if (INT.on) return "";
    if (s === 22) return "✂️ " + CAB.cut + "/3";
    if (!PRI.on && (PW.off || mbSt === 1)) return PW.off ? "⚡" : "🎵 " + Math.max(0, Math.ceil(mbT));
    if (PRI.on) {
      const t = prison();
      return (t ? t.ic : "⛓️") + (PRI.mbOn ? "  🔓 " + PRI.nfree : "");
    }
    if (s === 3 || s === 10) {
      if (kills < 4 || CARRY) return "🧍 " + kills + "/4 ➜ 🚪";
      const k = nextKeep();
      return k ? pic(k.ic) + " " + got + "/5" : "🪜 ⬆️";
    }
    if (s === 11) {
      const k = nextKeep();
      return (k ? pic(k.ic) : "🧸") + " " + got + "/5  🧍 " + kills + "/3";
    }
    if (s === 12) return "🫣";
    if (s === 13) return "👣";
    if (s === 16) return "✉️ " + LT.got + "/5";
    if (s === 17) return "✉️ ➜ 🔥";
    if (s === 18) return "💬";
    if (s === 19 || s === 20) return "🤫";
    if (s === 22) return "✂️ " + (typeof CAB !== "undefined" ? CAB.cut : 0) + "/3";
    const t = target();
    return t ? t.ic : "";
  }

  // ---- Η πραγματική εικόνα κάθε ενθυμίου ----
  // Αντί για γενικό εικονίδιο, ο οδηγός δείχνει το ίδιο το αντικείμενο που πρέπει να μαζευτεί: το
  // φωτογραφίζουμε μία φορά από τη σκηνή (σε μικρό καμβά) και η εικόνα μπαίνει στον δείκτη, στο
  // βέλος και στην ένδειξη στόχου.
  const giftCv = {};
  function giftShot(i) {
    if (giftCv[i]) return giftCv[i];
    const N = 256, // διπλάσιο από την τελική εικόνα, για λείες άκρες
      rt = new THREE.WebGLRenderTarget(N, N),
      sc = new THREE.Scene(),
      o = gifts[i].children[1].clone(true), // μόνο το αντικείμενο, χωρίς το χαρτόκουτο
      big = document.createElement("canvas"),
      cv = document.createElement("canvas");
    big.width = big.height = N;
    cv.width = cv.height = 128;
    try {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0.45, 0);
      o.visible = true;
      // το SPEED (js/40-speed.js) παγώνει τις θέσεις των ακίνητων και κρύβει όσα έχει ενώσει: εδώ ξαναγίνονται ορατά
      o.matrixAutoUpdate = true;
      o.traverse((c) => c.layers.set(0));
      sc.add(o, new THREE.AmbientLight(0xffffff, 0.45));
      const dl = new THREE.DirectionalLight(0xfff0dc, 1.15);
      dl.position.set(2, 4, 3);
      const rl = new THREE.DirectionalLight(0xff8a50, 0.7);
      rl.position.set(-3, 2, -2);
      sc.add(dl, rl);
      const bb = new THREE.Box3().setFromObject(o),
        c = bb.getCenter(new THREE.Vector3()),
        r = bb.getSize(new THREE.Vector3()).length() / 2 || 0.5,
        cm = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
      cm.position.set(c.x + r * 0.5, c.y + r * 1.1, c.z + r * 3.1);
      cm.lookAt(c);
      const prev = rend.getRenderTarget(),
        ca = rend.getClearAlpha(),
        px = new Uint8Array(N * N * 4);
      rend.setRenderTarget(rt);
      rend.setClearAlpha(0);
      rend.clear();
      rend.render(sc, cm);
      rend.readRenderTargetPixels(rt, 0, 0, N, N, px);
      rend.setClearAlpha(ca);
      rend.setRenderTarget(prev);
      const x = big.getContext("2d"),
        im = x.createImageData(N, N);
      // το WebGL γράφει τις γραμμές από κάτω προς τα πάνω και σε «γραμμικό» χρώμα: τις γυρίζουμε και τις φωτίζουμε
      for (let y = 0; y < N; y++)
        for (let k = 0; k < N * 4; k++) {
          const v = px[(N - 1 - y) * N * 4 + k];
          im.data[y * N * 4 + k] = k % 4 === 3 ? v : Math.round(255 * Math.pow(v / 255, 1 / 2.2));
        }
      x.putImageData(im, 0, 0);
      cv.getContext("2d").drawImage(big, 0, 0, 128, 128);
    } catch (e) {
      ICONS.draw(cv.getContext("2d"), "⭐", 64, 64, 90);
    }
    rt.dispose();
    o.traverse((c) => c.geometry && c.geometry.dispose()); // στη σκηνή ζωγραφίζονται ενωμένα, δεν χρειάζονται άλλο
    cv.url = cv.toDataURL();
    return (giftCv[i] = cv);
  }
  const isGift = (ic) => typeof ic === "string" && ic.indexOf("gift:") === 0,
    // το εικονίδιο σε μορφή για την ένδειξη στόχου και το βέλος (εικόνα για ενθύμια, αλλιώς σχέδιο από το js/01b-icons.js)
    pic = (ic) => (isGift(ic) ? "<img class=\"gi\" alt=\"\" src=\"" + giftShot(+ic.slice(5)).url + "\">" : ICONS.html(ic));
  GUIDE.gift = giftShot;

  // ---- τα αντικείμενα στη σκηνή ----
  const icoTex = {},
    ico = (ch) => {
      if (icoTex[ch]) return icoTex[ch];
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      const bg = g.createRadialGradient(64, 52, 6, 64, 64, 60);
      bg.addColorStop(0, "rgba(58,24,20,.94)");
      bg.addColorStop(1, "rgba(12,6,8,.92)");
      g.fillStyle = bg;
      g.beginPath();
      g.arc(64, 64, 57, 0, 6.3);
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = "#e0b860";
      g.stroke();
      if (isGift(ch)) g.drawImage(giftShot(+ch.slice(5)), 14, 14, 100, 100);
      else if (ch.includes(" ")) ch.split(" ").forEach((c, i) => ICONS.draw(g, c, 42 + i * 42, 64, 46, "#f3d996")); // δύο μαζί: σκάλα και προς τα πού
      else if (!ICONS.draw(g, ch, 64, 64, 68, "#f3d996")) {
        g.font = "72px system-ui, 'Apple Color Emoji', sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(ch, 64, 70);
      }
      const tx = new THREE.CanvasTexture(c);
      tx.encoding = THREE.sRGBEncoding;
      return (icoTex[ch] = tx);
    };
  const grp = new THREE.Group(),
    beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 7, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd24a,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    ),
    ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.7, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffd24a,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    ),
    spr = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, depthWrite: false, fog: false, transparent: true }));
  beam.position.y = 3.5;
  beam.renderOrder = 998;
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  spr.renderOrder = 999;
  spr.material.map = ico("🔑"); // από την αρχή με εικόνα, ώστε το πρόγραμμά του να ετοιμαστεί στη φόρτωση
  grp.add(beam, ring, spr);
  grp.visible = false;
  scene.add(grp);
  GUIDE.grp = grp;

  // ---- τα στοιχεία της οθόνης ----
  const mk = (id) => {
      const d = document.createElement("div");
      d.id = id;
      document.body.appendChild(d);
      return d;
    },
    arrow = mk("gArrow"),
    chipEl = mk("gChip"),
    toast = mk("gToast");
  arrow.innerHTML = "<i></i><b></b><s></s>";
  const v = new THREE.Vector3();
  let lastChip = null,
    lastIc = null,
    lastUd = null;

  GUIDE.tick = function (dt) {
    if (GUIDE.buttons) {
      GUIDE.buttons();
      GUIDE.buttons = null;
    }
    GUIDE.t += dt;
    if (PRI.on && PRI.pc >= 0) GUIDE.seen[PRI.pc] = 1; // σημείωμα της φυλακής που μόλις διαβάστηκε
    const playing = state === "play",
      esc = playing && typeof FIRST !== "undefined" ? FIRST.esc() : null, // στο πρώτο κυνηγητό: από πού ξεφεύγει (js/34c-first.js)
      c = esc ? "🏃 ➜ " + esc.ic : playing ? chip() : "";
    GUIDE.esc = esc;
    if (c !== lastChip) {
      lastChip = c;
      chipEl.innerHTML = ICONS.html(c);
      chipEl.style.display = c ? "flex" : "none";
    }
    const t = POW.hold ? null : esc ? (esc.up ? null : esc) : playing ? way(target()) : null; // όσο μιλά ο Θάνατος, κανένα σημάδι
    GUIDE.dn = !!(t && t.dn);
    if (!t) {
      grp.visible = false;
      arrow.style.display = "none";
      return;
    }
    grp.visible = !(typeof LVL !== "undefined" && LVL.on); // οι πίστες έχουν δικά τους σημάδια στους στόχους
    beam.visible = ring.visible = !t.at;
    grp.position.set(t.x, t.at || t.y > 2 || t.lvl === "up" ? IY : INT.on && !LVL.on ? SNH(t.x, t.z) : 0, t.z);
    if (t.ic !== lastIc) {
      lastIc = t.ic;
      spr.material.map = ico(t.ic);
      spr.material.needsUpdate = true;
      arrow.children[1].innerHTML = pic(t.ic);
    }
    const d = Math.hypot(t.x - PL.x, t.z - PL.z),
      k = 0.5 + 0.5 * Math.sin(GUIDE.t * 4);
    ring.scale.setScalar(1 + 0.35 * k);
    ring.material.opacity = 0.9 - 0.5 * k;
    beam.material.opacity = d < 3 ? 0.08 : (esc ? 0.34 : 0.2) + 0.08 * k;
    // το εικονίδιο κρατά περίπου ίδιο μέγεθος στην οθόνη όσο απομακρύνεσαι
    const sz = Math.min(3.2, Math.max(0.55, cam.position.distanceTo(grp.position) * 0.075)) * (esc ? 1.7 : t.pipe ? 1.6 : 1); // στο κυνηγητό δεν έχει χρόνο να ψάξει
    spr.scale.set(sz, sz, 1);
    spr.position.y = (t.at ? t.at - IY : 2.3 + sz * 0.4) + Math.sin(GUIDE.t * 3) * 0.08;
    // βέλος στην άκρη της οθόνης όταν ο στόχος δεν φαίνεται
    v.set(t.x, t.at || grp.position.y + 1.5, t.z).project(cam);
    const behind = v.z > 1,
      off = behind || Math.abs(v.x) > 0.9 || Math.abs(v.y) > 0.82,
      other = t.lvl && t.lvl !== lvl && (t.lvl === "up" || t.lvl === "down");
    if (!off && !other) {
      arrow.style.display = "none";
      return;
    }
    let x = v.x,
      y = v.y;
    if (behind) {
      x = -x;
      y = -y;
    }
    const m = Math.max(Math.abs(x) / 0.8, Math.abs(y) / 0.62, 1e-3);
    if (off) {
      x /= m;
      y /= m;
    }
    // Το βέλος μένει σε «καθαρή» ζώνη της οθόνης: ποτέ πάνω στον μοχλό, στα κουμπιά, στις θήκες
    // αντικειμένων ή στις ενδείξεις πάνω. Η μύτη του εξακολουθεί να δείχνει τη σωστή κατεύθυνση.
    let ax = Math.max(0.2, Math.min(0.8, 0.5 + x * 0.5)),
      ay = Math.max(0.2, Math.min(0.72, 0.5 - y * 0.5));
    if (ay > 0.46) ax = Math.max(0.34, Math.min(0.6, ax));
    arrow.style.display = "block";
    arrow.style.left = ax * 100 + "%";
    arrow.style.top = ay * 100 + "%";
    arrow.children[0].style.transform = "rotate(" + Math.atan2(x, y) + "rad)";
    arrow.children[0].style.visibility = off ? "visible" : "hidden";
    const ud = t.pipe ? "" : t.dn ? "⬇" : other ? (t.lvl === "up" ? "⬆" : "⬇") : "";
    if (ud !== lastUd) arrow.children[2].innerHTML = ICONS.html((lastUd = ud));
  };

  // ---- μηνύματα: οι οδηγίες γίνονται εικονίδιο, οι ατάκες με ομιλητή μένουν κείμενο ----
  const MAP = [
    // ο Στρατηγός: η κουκούλα, για να μη μοιάζει η προειδοποίηση με τον στόχο «πήγαινε στην πόρτα»
    [/General is coming in/i, "🚪 ➜ 🎖️"],
    [/can't reach you up/i, "🪜 ✔️"],
    [/lost sight of you/i, "👣"],
    [/unlocked|safe opens|to unlock/i, "🔓"],
    [/power went out/i, "⚡"],
    [/power restored/i, "💡"],
    [/music (box starts|stops)|wind the music/i, "🎵"],
    [/alarm|guards woke/i, "🚨"],
    [/too loud|guard is coming/i, "🤫"],
    [/iron rod|something strong|break a bar|break these bars|old and rusty/i, "🔨"],
    [/grabbed you|caught you|shoved/i, "✋"],
    [/wrong (code|wire)/i, "❌"],
    [/first-aid/i, "❤️"],
    [/already following/i, "🧍"],
    [/to climb the|climb down the wall/i, "🧗"],
    [/new task|complete/i, "⭐"],
    [/up in the pipe/i, "🔒 🔑 ⬆️ 🧗"],
    [/key is on the hill/i, "🔒 🔑"],
    [/locked|need.*key|no key/i, "🔒"],
    [/key/i, "🔑"],
    [/\brun\b|quick|hurry/i, "🏃"],
    [/hide|quiet|hush|silent/i, "🤫"],
    [/scream|spotted|sees you|saw you|found you|waiting|standing on the path/i, "👁️"],
    [/lost track|has left|left\b|little time|safe/i, "👣"],
    [/letter/i, "✉️"],
    [/note|read/i, "📜"],
    [/keepsake|cursed/i, "🧸"],
    [/worker|follow/i, "🧍"],
    [/door|slams|unlock|open/i, "🚪"],
    [/ladder/i, "🪜"],
    [/climb|wall|pipe|ladder|stack|tree/i, "🧗"],
    [/jump/i, "⤴️"],
    [/light|torch|battery|dark/i, "🔦"],
    [/hurt|fell|fall|ouch/i, "💔"],
  ];
  let toastT = 0,
    signT = 0;
  // ---- Σημειώματα χωρίς γράμματα ----
  // Κάθε σημείωμα του παιχνιδιού αποδίδεται με δύο-τρεις σειρές εικονιδίων που λένε την ίδια ιστορία.
  // Το κείμενο του Πέτρου μένει όπως είναι στον κώδικα· εδώ αλλάζει μόνο αυτό που βλέπει ο παίκτης.
  const PIC = [
    [/Go to the General's house/, ["🔑 ➜ 🏚️", "🎖️ ❓"]],
    [/Subject: HELP/, ["👷 ✉️", "🎖️ 🌙 👣 🤐", "🆘 🙏"]],
    [/Do not go there/, ["👷‍♀️ ✉️", "🚪🚫 ➜ 💂💂 💨", "👦 🔑 ⬇️"]],
    [/psychopath/, ["👷 ✉️", "🎖️ 📬 ➜ 📪 ➜ 📭", "🤫 ➜ 😈"]],
    [/strange machine/, ["📅 25", "🏠 ⬆️ ⚙️", "🔌🚫 ➜ ⚙️ 💨"]],
    [/red light/, ["🔴💡 ➜ 🚪", "⛓️ 👥👥", "👀 ⬅️ 🚫"]],
    [/WORKSHOP LOG/, ["👷🔨 ➜ 💂", "💂🛡️ 🧸", "💂🛡️ 👷⛓️"]],
    [/hidden one/, ["👷 ✉️", "💂🔑 ➜ 🚪❓", "🔍 👷⭐"]],
    [/ASSEMBLY LINE/, ["🏭 🤖", "🟡👁 🧠 · 🔴👁 🎛️", "🟡✖️ ➕ 🔴✖️ ➜ 🤖💤"]],
    [/PRODUCTION PLAN/, ["🧒 💭🚫 ➜ 🤖➕", "🎖️ ➜ 🤖 · 🏠🏠🏠", "🎺 🥁 📅"]],
    [/LETTERS RECEIVED/, ["✉️ 4312", "🤖 ✉️✉️✉️ ⏱️", "🤖👑 ✉️ ➜ 👁️"]],
    [/MAIN POWER/, ["⚡ 🔌", "✂️ ➜ 🤖💤 🤖💤", "🤖👑 😡"]],
    [/drew the lamp/, ["👷‍♀️ ✏️ 💡📦", "🤖🎭 🙂", "🔴👁 ➜ ⏹️"]],
    [/Do not trust the guards/, ["💂 🚫🤝", "💂 ➜ 🎖️ ✖️", "💂 ➜ 🤖🎭 ✔️"]],
    [/GUARD LOG/, ["🌙 41", "⛓️ 7 😴 🚪 5", "🤖🎭 ➜ 🧒 ❤️"]],
    [/INFIRMARY/, ["🏥", "👷 ➜ 👻", "⚙️ 🥤 💭 🌙"]],
    [/night of the parade/, ["📦💡 🎺 🌙", "🤖🎭 ⬆️📦 ⏱️ 💡", "🏠⬆️ 🔧 🧩"]],
    [/Scratched into the door/, ["🚪 🚫", "💂🔑 ➜ 🚪 ✔️", "💂 ↩️ ➜ ✋🔑"]],
  ];
  const pictures = (tx) => {
    const code = /SAFE CODE, (FIRST|SECOND|THIRD|FOURTH) NUMBER: (\d)/.exec(tx);
    if (code) {
      // ο κωδικός του χρηματοκιβωτίου: ποια θέση και ποιο ψηφίο
      const at = ["FIRST", "SECOND", "THIRD", "FOURTH"].indexOf(code[1]);
      let cells = "";
      for (let i = 0; i < 3; i++) cells += "<i class=\"" + (i === at ? "on" : "") + "\">" + (i === at ? code[2] : "") + "</i>";
      return "<div class=\"pr\">🔐</div><div class=\"pr code\">" + cells + "</div>";
    }
    const hit = PIC.find((q) => q[0].test(tx));
    if (hit) return hit[1].map((r) => "<div class=\"pr\">" + r + "</div>").join("");
    // άγνωστο σημείωμα: τουλάχιστον οι αριθμοί του, που μπορεί να χρειάζονται
    const nums = (tx.match(/\d+/g) || []).join(" · ");
    return "<div class=\"pr\">📜</div>" + (nums ? "<div class=\"pr\">" + nums + "</div>" : "");
  };
  if (GUIDE.on)
    addEventListener("DOMContentLoaded", () => {
      const el = document.getElementById("note");
      if (!el) return;
      const draw = () => {
        const p = el.querySelector("p"),
          sm = el.querySelector("small");
        if (!p || el.querySelector(".pic")) return;
        // «Note 2 of 7» γίνεται σειρά από τελείες, με φωτισμένη την τρέχουσα
        const m = /(\d+)\D+(\d+)/.exec(sm ? sm.textContent : "");
        let dots = "";
        if (m) for (let i = 1; i <= +m[2]; i++) dots += "<b class=\"" + (i === +m[1] ? "on" : "") + "\"></b>";
        const click = el.onclick;
        el.innerHTML = ICONS.html("<span class=\"px\">✕</span><div class=\"pd\">" + dots + "</div><div class=\"pic\">" + pictures(p.innerHTML) + "</div>");
        el.onclick = click;
      };
      new MutationObserver(draw).observe(el, { childList: true });
    });

  GUIDE.say = function (t) {
    // Κανένα γράμμα στην οθόνη: κάθε μήνυμα γίνεται εικονίδιο (αν υπάρχει αντιστοίχιση) ή δεν
    // εμφανίζεται καθόλου. Οι ατάκες χαρακτήρων («Dave: ...») παίρνουν τις εικόνες τους από το js/16-dialogue.js.
    const who = /^[A-Z][A-Za-z ]{1,14}: (.*)/.exec(t),
      said = who && !/^(Space|Climbing|Pipe|Hint|Tip|Note|Task|Warning|Alarm|Lost letter)/i.test(t);
    const m = said ? [0, SAYS(who[1])] : MAP.find((q) => q[0].test(t));
    if (m && performance.now() > signT) {
      toast.innerHTML = ICONS.html(m[1]);
      toast.className = "";
      void toast.offsetWidth;
      toast.className = "on" + (said ? " said" : "");
      clearTimeout(toastT);
      toastT = setTimeout(() => (toast.className = ""), said ? 2800 : 1500); // μια φράση θέλει λίγο περισσότερο
    }
    return true;
  };

  // ένα εικονίδιο μόνο του, για ms χιλιοστά
  GUIDE.sign = (ic, ms) => {
    clearTimeout(toastT);
    signT = 0;
    if (!ic) return void (toast.className = "");
    toast.innerHTML = ICONS.html(ic);
    toast.className = "";
    void toast.offsetWidth;
    toast.className = "on sign";
    signT = performance.now() + ms; // τίποτα δεν το σκεπάζει
    toastT = setTimeout(() => (toast.className = ""), ms);
  };

  // ---- κουμπιά αφής: εικονίδια αντί για λέξεις ----
  const BTN = {
    Help: "🤝",
    Grab: "✋",
    Cut: "✂️",
    Jump: "⤴️",
    Crouch: "🧎",
    Stand: "🧍",
    Climb: "🧗",
    Light: "🔦",
    Exit: "⏏️",
    Hide: "🫣",
    Open: "🚪",
    Read: "📜",
    Take: "✋",
    Talk: "💬",
    Attack: "🗡️",
    Drop: "⬇️",
  };
  const paint = (el) => {
    const tx = el.textContent.trim(),
      ic = BTN[tx];
    if (ic) {
      el.setAttribute("data-ic", ic);
      el.style.setProperty("--ic", ICONS.url(ic)); // το CSS το βάφει στο χρώμα του κουμπιού
    } else el.removeAttribute("data-ic");
  };
  // τρέχει στο πρώτο καρέ, όταν έχουν φορτώσει όλα τα αρχεία και υπάρχουν όλα τα κουμπιά
  GUIDE.buttons = function () {
    document.querySelectorAll("#touch .tb, .gx").forEach((el) => {
      paint(el);
      new MutationObserver(() => paint(el)).observe(el, { childList: true, characterData: true, subtree: true });
    });
  };
})();
