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
      gifts.filter((g) => g.visible).map((g) => ({ x: g.position.x, z: g.position.z, y: g.position.y, lvl: g.position.y > 2 ? "up" : "down", ic: "🧸" }));
  function target() {
    const s = TK.s;
    if (INT.on) return null;
    if (PRI.on) return prison();
    if (s === 22) {
      // τελευταία νύχτα: ο πιο κοντινός πίνακας με άκοπο καλώδιο
      if (P8.end) return null;
      return near(CAB.filter((c) => !c.cut).map((c) => ({ x: c.x, z: c.z, y: c.y - 1.45, ic: "✂️" })));
    }
    if (s === 0) return key(0);
    if (s === 1) return door(0);
    if (s === 2) return note(0);
    if (s === 3 || s === 10) return CARRY ? exit() : near(workers(false)) || exit();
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
    return null;
  }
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
    if (!PRI.free) return PRI.hold ? P(-2.3, -201, "🔨") : P(PRI.tp[0], PRI.tp[1], "🔩");
    if (!PRI.key) {
      const g = PRI.g[0];
      return g ? P(g.g.position.x, g.g.position.z, "🔑") : null;
    }
    if (!PRI.lever) return P(0, -166, "🚪");
    if (!PRI.mbGot) return near(codes.filter((c) => !inFac(c))) || P(21, -188.8, "🔐");
    const c = near(CEL.filter((q) => !q.fr).map((q) => P(q.x, q.z, PRI.mbOn ? "🔓" : "🎵")));
    return c;
  }
  // το εικονίδιο της αποστολής πάνω ψηλά, με μετρητές
  function chip() {
    const s = TK.s;
    if (INT.on) return "";
    if (PRI.on) {
      const t = prison();
      return (t ? t.ic : "⛓️") + (PRI.mbOn ? "  🔓 " + PRI.nfree : "");
    }
    if (s === 3 || s === 10) return "🧍 " + kills + "/4 ➜ 🚪";
    if (s === 11) return "🧸 " + got + "/5  🧍 " + kills + "/3";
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

  // ---- τα αντικείμενα στη σκηνή ----
  const icoTex = {},
    ico = (ch) => {
      if (icoTex[ch]) return icoTex[ch];
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      g.fillStyle = "rgba(10,4,4,.78)";
      g.beginPath();
      g.arc(64, 64, 60, 0, 6.3);
      g.fill();
      g.lineWidth = 6;
      g.strokeStyle = "#ffd24a";
      g.stroke();
      g.font = "72px system-ui, 'Apple Color Emoji', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(ch, 64, 70);
      return (icoTex[ch] = new THREE.CanvasTexture(c));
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
  grp.add(beam, ring, spr);
  grp.visible = false;
  scene.add(grp);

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
    lastIc = null;

  GUIDE.tick = function (dt) {
    if (GUIDE.buttons) {
      GUIDE.buttons();
      GUIDE.buttons = null;
    }
    GUIDE.t += dt;
    if (PRI.on && PRI.pc >= 0) GUIDE.seen[PRI.pc] = 1; // σημείωμα της φυλακής που μόλις διαβάστηκε
    const playing = state === "play",
      c = playing ? chip() : "";
    if (c !== lastChip) {
      lastChip = c;
      chipEl.textContent = c;
      chipEl.style.display = c ? "block" : "none";
    }
    const t = playing ? target() : null;
    if (!t) {
      grp.visible = false;
      arrow.style.display = "none";
      return;
    }
    grp.visible = true;
    grp.position.set(t.x, t.y > 2 ? t.y - 0.4 : t.lvl === "up" ? IY : 0, t.z);
    if (t.ic !== lastIc) {
      lastIc = t.ic;
      spr.material.map = ico(t.ic);
      spr.material.needsUpdate = true;
      arrow.children[1].textContent = t.ic;
    }
    const d = Math.hypot(t.x - PL.x, t.z - PL.z),
      k = 0.5 + 0.5 * Math.sin(GUIDE.t * 4);
    ring.scale.setScalar(1 + 0.35 * k);
    ring.material.opacity = 0.9 - 0.5 * k;
    beam.material.opacity = d < 3 ? 0.08 : 0.2 + 0.08 * k;
    // το εικονίδιο κρατά περίπου ίδιο μέγεθος στην οθόνη όσο απομακρύνεσαι
    const sz = Math.min(3.2, Math.max(0.55, cam.position.distanceTo(grp.position) * 0.075));
    spr.scale.set(sz, sz, 1);
    spr.position.y = 2.3 + sz * 0.4 + Math.sin(GUIDE.t * 3) * 0.08;
    // βέλος στην άκρη της οθόνης όταν ο στόχος δεν φαίνεται
    v.set(t.x, grp.position.y + 1.5, t.z).project(cam);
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
    arrow.style.display = "block";
    arrow.style.left = (0.5 + x * 0.5) * 100 + "%";
    arrow.style.top = (0.5 - y * 0.5) * 100 + "%";
    arrow.children[0].style.transform = "rotate(" + Math.atan2(x, y) + "rad)";
    arrow.children[0].style.visibility = off ? "visible" : "hidden";
    arrow.children[2].textContent = other ? (t.lvl === "up" ? "⬆" : "⬇") : "";
  };

  // ---- μηνύματα: οι οδηγίες γίνονται εικονίδιο, οι ατάκες με ομιλητή μένουν κείμενο ----
  const MAP = [
    [/new task|complete/i, "⭐"],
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
  let toastT = 0;
  GUIDE.say = function (t) {
    // ατάκα χαρακτήρα («Dave: ...»): μένει όπως είναι. Οδηγίες που απλώς αρχίζουν με λέξη και άνω-κάτω
    // τελεία («Climbing: ...») δεν είναι ατάκες.
    if (/^[A-Z][A-Za-z ]{1,14}: /.test(t) && !/^(Climbing|Pipe|Hint|Tip|Note|Task|Warning|Alarm|Lost letter)/i.test(t))
      return false;
    const m = MAP.find((q) => q[0].test(t));
    if (m) {
      toast.textContent = m[1];
      toast.className = "";
      void toast.offsetWidth;
      toast.className = "on";
      clearTimeout(toastT);
      toastT = setTimeout(() => (toast.className = ""), 1500);
    }
    return true;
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
    if (ic) el.setAttribute("data-ic", ic);
    else if (!tx || !/[A-Za-z]/.test(tx)) el.removeAttribute("data-ic");
    else el.removeAttribute("data-ic");
  };
  // τρέχει στο πρώτο καρέ, όταν έχουν φορτώσει όλα τα αρχεία και υπάρχουν όλα τα κουμπιά
  GUIDE.buttons = function () {
    document.querySelectorAll("#touch .tb, .gx").forEach((el) => {
      paint(el);
      new MutationObserver(() => paint(el)).observe(el, { childList: true, characterData: true, subtree: true });
    });
  };
})();
