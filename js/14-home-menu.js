(function () {
  const OPT = {
    coat: [0x5c7a6d, 0x2f8bff, 0xc0262d, 0x2e8b4f, 0x7b4fd6, 0x222a33, 0xe0b020],
    pants: [0x3f4c61, 0x3a3f6b, 0x1c1c1f, 0x5a3d26, 0x6b6f76, 0x4a5a2e, 0x2f4f7f],
    skin: [0xc68d62, 0xe3b896, 0xf3d2b3, 0x8d5a3b, 0x5c3a28],
  };
  // Πλήρης παλέτα: τα αρχικά χρώματα μένουν πρώτα και ακολουθούν όλες οι αποχρώσεις του κύκλου
  // (12 αποχρώσεις × 3 τόνους) και μια κλίμακα από λευκό ως μαύρο. Το δέρμα έχει δική του κλίμακα,
  // από το πιο ανοιχτό ως το πιο σκούρο φυσικό χρώμα.
  {
    const hsl = (h, sa, l) => new THREE.Color().setHSL(h / 360, sa, l).getHex(),
      wheel = [];
    [
      [0.78, 0.52],
      [0.7, 0.32],
      [0.55, 0.72],
    ].forEach((t) => {
      for (let h = 0; h < 360; h += 30) wheel.push(hsl(h, t[0], t[1]));
    });
    for (let i = 0; i < 7; i++) wheel.push(hsl(0, 0, 0.95 - i * 0.14));
    const more = (base) => base.concat(wheel.filter((c) => !base.includes(c)));
    OPT.coat = more(OPT.coat);
    OPT.pants = more(OPT.pants);
    const A = new THREE.Color(0xfbe3cf),
      B = new THREE.Color(0x2c1a12),
      skin = [];
    for (let i = 0; i < 16; i++) skin.push(A.clone().lerp(B, i / 15).getHex());
    OPT.skin = OPT.skin.concat(skin.filter((c) => !OPT.skin.includes(c)));
  }
  const NM = { coat: "Coat", pants: "Pants", skin: "Skin" },
    ORIG = { coat: 0x5c7a6d, pants: 0x3f4c61, skin: 0xc68d62 },
    CUR = Object.assign({}, ORIG);
  try {
    const sv = JSON.parse(localStorage.getItem("sg_app") || "null");
    if (sv) for (const k in CUR) if (typeof sv[k] === "number") CUR[k] = sv[k];
  } catch (e) {}
  const hx = (n) => "#" + n.toString(16).padStart(6, "0");
  let DEST = null;
  window.SG_DEST = () => DEST; // το js/14b-players.js ρωτά αν έχει διαλεχτεί προορισμός
  const FORMS = {
    survivor: { n: "Survivor", i: "🏃", c: { coat: 0x5c7a6d, pants: 0x3f4c61 } },
    elf: { n: "Cleaner", i: "👷", c: { coat: 0x5a8fc0, pants: 0x3b4f66 } },
    santa: { n: "General", i: "🎖️", c: { coat: 0x3e0a12, pants: 0x1c1c1f } },
    nutcracker: { n: "Executioner", i: "💂", c: { coat: 0x3a2a22, pants: 0x33261f } },
    reindeer: { n: "Grandpa", i: "🧍", c: { coat: 0x7a5a3b, pants: 0x4b4036 } },
    // οι άλλοι κακοί
    giatros: { n: "Doctor", i: "🏥", c: { coat: 0x24332c, pants: 0x1c1c1f } },
    archiereas: { n: "Priest", i: "🙏", c: { coat: 0x2a1838, pants: 0x1c1c1f } },
    chasapis: { n: "Butcher", i: "🗡", c: { coat: 0x5a452a, pants: 0x1c1c1f } },
    thermastis: { n: "Stoker", i: "🔥", c: { coat: 0x2a211c, pants: 0x1c1c1f } },
    plasma: { n: "Creature", i: "😈", c: { coat: 0x3a4048, pants: 0x1c1c1f } },
    shade: { n: "The Deathbringer", i: "👻", c: { coat: 0x101014, pants: 0x101014 } },
  };
  // Η σκοτεινή εμφάνιση κάθε τέρατος (js/02f-looks.js), του General και του Deathbringer (js/02h-mythic.js): δώρο-έκπληξη του δρόμου, όπως και η κανονική.
  const DARKS = ["nutcracker", "giatros", "archiereas", "chasapis", "thermastis", "plasma", "santa", "shade"];
  DARKS.forEach((k) => (FORMS[k + "2"] = Object.assign({ of: k }, FORMS[k])));
  let FORM = "survivor";
  try {
    const sv = JSON.parse(localStorage.getItem("sg_app") || "null");
    if (sv && FORMS[sv.form]) FORM = sv.form;
  } catch (e) {}
  function save() {
    try {
      localStorage.setItem("sg_app", JSON.stringify(Object.assign({ form: FORM }, CUR)));
    } catch (e) {}
  }
  function setForm(k) {
    LOOKS.dark(false);
    FORM = k;
    Object.assign(CUR, FORMS[k].c);
    HUMAN.setForm(k);
    apply();
    save();
    fit(k);
  }
  function paint() {
    document
      .querySelectorAll(".sw")
      .forEach((b) => b.classList.toggle("on", CUR[b.dataset.k] === +b.dataset.c));
  }
  function apply() {
    if (HUMAN.setLook) HUMAN.setLook({ coat: CUR.coat, pants: CUR.pants, skin: CUR.skin });
    paint();
  }
  const rows = $("aRows");
  for (const k of ["skin", "coat", "pants"]) {
    const r = document.createElement("div");
    r.className = "ar";
    r.innerHTML = "<b title=\"" + NM[k] + "\">" + ICONS.html({ skin: "✋", coat: "🧥", pants: "👖" }[k]) + "</b>";
    // Τα χρώματα μπαίνουν σε λωρίδα που κυλά δεξιά-αριστερά με το δάχτυλο (ή τη ροδέλα).
    const strip = document.createElement("div");
    strip.className = "strip";
    let sx = 0,
      sl = 0,
      drag = false,
      down = false;
    strip.addEventListener("pointerdown", (e) => ((down = true), (drag = false), (sx = cX(e)), (sl = strip.scrollLeft)));
    strip.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = cX(e) - sx;
      if (Math.abs(dx) > 6) drag = true;
      if (drag) strip.scrollLeft = sl - dx;
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => strip.addEventListener(ev, () => (down = false)));
    strip.addEventListener("wheel", (e) => ((strip.scrollLeft += e.deltaY || e.deltaX), e.preventDefault()), { passive: false });
    OPT[k].forEach((c) => {
      const b = document.createElement("button");
      b.className = "sw";
      b.setAttribute("aria-label", NM[k]);
      b.dataset.k = k;
      b.dataset.c = c;
      b.style.background = hx(c);
      b.onclick = () => {
        if (drag) return; // ήταν σύρσιμο της λωρίδας, όχι επιλογή χρώματος
        CUR[k] = c;
        apply();
        save();
      };
      strip.appendChild(b);
    });
    r.appendChild(strip);
    rows.appendChild(r);
    // το διαλεγμένο χρώμα φαίνεται από την αρχή, όπου κι αν βρίσκεται στη λωρίδα
    setTimeout(() => {
      const on = [...strip.children].find((b) => +b.dataset.c === CUR[k]);
      if (on) strip.scrollLeft = Math.max(0, on.offsetLeft - strip.clientWidth / 2 + 24);
    }, 0);
  }
  // καρτέλες: χρώματα, παίκτες (js/33c-heroes.js), κατοικίδια, όπλα (τα δύο τελευταία τα γεμίζει το js/32-rewards.js)
  const TABS = { c: ["aRows", ""], f: ["aForms", "block"], p: ["aPets", "grid"], w: ["aArms", "grid"] };
  document.querySelectorAll("#aTabs [data-t]").forEach(
    (b) =>
      (b.onclick = () => {
        document.querySelectorAll("#aTabs [data-t]").forEach((x) => x.classList.toggle("on", x === b));
        if (b.dataset.t === "f" && HUMAN.ready2) setTimeout(HUMAN.ready2, 400); // το άλλο σώμα ετοιμάζεται όσο κοιτά τις κάρτες
        for (const k in TABS) $(TABS[k][0]).style.display = k === b.dataset.t ? TABS[k][1] : "none";
        $("aPanel").scrollTop = 0;
      }),
  );
  // Άντρας ή Lady (κάρτες στα Skins κάθε Common παίκτη, js/33c-heroes.js). Το σώμα αλλάζει επιτόπου. fit(k): το σώμα που θέλει η μορφή k.
  // Την πρώτη φορά κατεβαίνει· αν στο μεταξύ διάλεξε άλλον, μετράει ο τελευταίος.
  let STAGE_I = null, // πώς μπαίνει ένας ήρωας στο βάθρο
    last = FORM;
  const seat = (make) => STAGE_I && make(STAGE_I);
  HUMAN.ready2 = () => HUMAN.warm && STAGE_I && HUMAN.warm(!HUMAN.girl, seat);
  const fit = (k) => {
    last = k;
    if (!HUMAN.body) return true;
    const now = HUMAN.body(HUMAN.lady(k), seat, () => {
      try {
        localStorage.setItem("sg_girl", HUMAN.girl ? "1" : "0");
      } catch (e) {}
      if (HUMAN.girl !== HUMAN.lady(last)) return void fit(last);
      if (HUMAN.form !== last) HUMAN.setForm(last);
      if (HUMAN.setLook) HUMAN.setLook(last === FORM ? { coat: CUR.coat, pants: CUR.pants, skin: CUR.skin } : Object.assign({}, CUR, FORMS[last].c));
      if (typeof HEROES !== "undefined") HEROES.paint();
    });
    if (!now && hInst) hInst.root.visible = false; // ποτέ ο άντρας στη θέση της Lady, ούτε για ένα δευτερόλεπτο
    return now;
  };
  HUMAN.fit = fit;
  try {
    localStorage.setItem("sg_girl", HUMAN.girl ? "1" : "0");
  } catch (e) {}
  if (HUMAN.setForm) HUMAN.setForm(FORM);
  apply();
  window.SG_FORM = {
    all: FORMS,
    now: () => FORM,
    set: setForm,
    // μόνο στη βιτρίνα: δεν διαλέγεται και δεν αποθηκεύεται
    show(k) {
      const own = typeof REW === "undefined" || REW.has(k);
      LOOKS.dark(!!FORMS[k].of && !own); // κερδισμένη: με το φως της
      HUMAN.setForm(k);
      fit(k);
      if (k === FORM) return apply(); // η δική του, με τα χρώματα που διάλεξε
      if (HUMAN.setLook) HUMAN.setLook(Object.assign({}, CUR, FORMS[k].c));
    },
  };
  // ---- Χάρτης της Αρκτικής ----
  // Η εικόνα βγαίνει από το tools/ui/build-map.js (ίδια προβολή, ίδιες σταθερές). Οι πινέζες μπαίνουν στα
  // πραγματικά γεωγραφικά τους σημεία: [όνομα, γεωγραφικό πλάτος, μήκος]. Τη σειρά, τους στόχους και το τι
  // είναι ανοιχτό τα ξέρει το js/30-levels.js, που βάφει τις πινέζες.
  const MAP = { W: 1960, H: 900, K: 14 };
  MAP.xy = (lat, lon) => {
    const t = (lon * Math.PI) / 180,
      r = (90 - lat) * MAP.K;
    return [MAP.W / 2 + Math.sin(t) * r, MAP.H / 2 + Math.cos(t) * r];
  };
  const mm = $("mMap"),
    spots = [
      ["North Pole", 90, 0],
      ["Lapland", 67.8, 26],
      ["Iceland", 64.9, -18.6],
      ["Greenland", 72, -40],
      ["Alaska", 64.5, -150],
      ["Siberia", 66, 105],
      ["Canada", 65, -100],
    ].map((q) => ({ n: q[0], p: MAP.xy(q[1], q[2]) }));
  // η διαδρομή από πίστα σε πίστα, με μια ελαφριά καμπύλη
  mm.innerHTML =
    '<svg viewBox="0 0 ' + MAP.W + " " + MAP.H + '" preserveAspectRatio="none">' +
    spots
      .slice(1)
      .map((s, i) => {
        const a = spots[i].p,
          b = s.p,
          cx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.16,
          cy = (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.16;
        return '<path class="rt" d="M' + a.map(Math.round).join(" ") + "Q" + Math.round(cx) + " " + Math.round(cy) + " " + b.map(Math.round).join(" ") + '" fill="none" stroke="#d9b25a" stroke-width="2.6" stroke-dasharray="3 11" stroke-linecap="round" opacity=".5"/>';
      })
      .join("") +
    "</svg>" +
    spots
      .map(
        (s, i) =>
          '<button class="pin' + (i ? " lk" : "") + '"' + (i ? "" : ' id="pole"') + ' data-n="' + s.n + '" style="left:' + ((s.p[0] / MAP.W) * 100).toFixed(2) + "%;top:" + ((s.p[1] / MAP.H) * 100).toFixed(2) + '%"><i></i><span>' + s.n + "</span></button>",
      )
      .join("");
  // Ο Βόρειος Πόλος: ποσοστό της πίστας (δακτύλιος). Ξαναβάφεται όποτε αλλάζουν.
  // Δείχνει το καλύτερο ποσοστό του παίκτη, όχι της τελευταίας προσπάθειας (LV.best, js/30-levels.js).
  window.SG_POLE = (n) => {
    n = Math.max(0, Math.min(100, +n || 0), typeof LV !== "undefined" ? LV.best("pole") : 0);
    const pl = $("pole");
    pl.style.setProperty("--pg", n);
    let sm = pl.querySelector("small");
    if (!sm) pl.appendChild((sm = document.createElement("small")));
    sm.textContent = n + "%";
  };
  {
    let pg = null;
    try {
      pg = localStorage.getItem("sg_prog");
    } catch (e) {}
    if (pg !== null && pg !== "") {
      DEST = "North Pole";
      dest();
      window.SG_POLE(pg);
    }
  }
  function show(el, on) {
    el.style.display = on ? "flex" : "none";
  }
  function dest() {
    $("hD").textContent = DEST ? "Destination: " + DEST : "";
  }
  $("bApp").onclick = () => {
    $("home").classList.add("ap");
    show($("apr"), true);
    rows.querySelectorAll(".strip").forEach((s) => {
      const on = s.querySelector(".sw.on");
      if (on) s.scrollLeft = Math.max(0, on.offsetLeft - s.offsetLeft - s.clientWidth / 2 + 21);
    });
  };
  $("aBack").onclick = () => {
    $("home").classList.remove("ap");
    show($("apr"), false);
  };
  $("bMap").onclick = () => {
    show($("wmap"), true);
  };
  $("mBack").onclick = () => show($("wmap"), false);
  $("pole").onclick = () => {
    DEST = "North Pole";
    dest();
    show($("wmap"), false);
  };
  $("bPlay").onclick = () => {
    if (!DEST) {
      show($("wmap"), true);
      return;
    }
    $("home").style.display = "none";
    $("go").onclick();
  };
  $("ov").style.display = "none";
  const sgProg = () => {
    try {
      let p;
      if (TK.s >= 21) {
        let f = 0;
        if (PRI.hold) f = 0.08;
        if (PRI.bb >= 2 || PRI.free) f = 0.16;
        if (PRI.key) f = 0.24;
        if (PRI.fac || PRI.lever) f = 0.32;
        if (PRI.lever) f = 0.42;
        if (PRI.mbGot) f = 0.6;
        if (PRI.mbOn) f = 0.7;
        if (PRI.nfree) f = 0.7 + 0.075 * PRI.nfree;
        if (PRI.done) f = 1;
        p = 60 + 20 * f;
        if (TK.s === 22) p = 80 + (19 * CAB.cut) / 3;
        if (P8.end) p = 100;
      } else {
        let fr = 0;
        if (TK.s === 3 || TK.s === 10) fr = (kills / 4 + got / 5) / 2;
        else if (TK.s === 11) fr = (kills / 3 + got / 5) / 2;
        p = ((TK.s + Math.min(0.99, fr)) * 60) / 21;
      }
      return Math.max(0, Math.min(P8.end ? 100 : 99, Math.round(p)));
    } catch (e) {
      return 0;
    }
  };
  window.SG_PROG = sgProg;
  $("hm").onclick = () => {
    $("ov").style.display = "none";
    // Home μέσα από το παιχνίδι (παύση, όχι ήττα): το παιχνίδι μένει όπως είναι, βλ. js/14b-players.js
    if (state === "paused" && window.SG_HOLD_GAME && window.SG_HOLD_GAME()) return;
    try {
      // η πρόοδος του Πόλου γράφεται μόνο όταν παιζόταν ο Πόλος, όχι άλλη πίστα
      if ((state !== "over" || P8.end) && (typeof LV === "undefined" || LV.cur === "pole")) localStorage.setItem("sg_prog", String(sgProg()));
    } catch (e) {}
    try {
      location.reload();
      return;
    } catch (e) {}
    if (window.__showHome) window.__showHome();
  };
  let hr = null,
    hcam,
    hsc,
    hch,
    hInst = null,
    hT0 = 0,
    hdrag = false,
    pdm = null, // κομμάτια του βάθρου που αλλάζουν χρώμα (js/33-road.js)
    hlx = 0,
    hly = 0,
    hph = 0,
    hH = 2,
    hW = 0, // μέγεθος του καμβά την τελευταία φορά: αλλάζει μόνο όταν χρειάζεται
    hHt = 0,
    hTall = 0, // 0–1: πόσο πίσω στέκεται η κάμερα, για κέρατα, στεφάνια και ό,τι ψηλώνει τον ήρωα
    hTurn = null, // προς τα πού γυρίζει ο ήρωας για να φανεί το κατοικίδιό του· null: η κανονική του στάση
    hNear = false, // οθόνη WEAPON: η κάμερα πιο κοντά, στο ύψος του χεριού
    hIn = 0,
    hRel = -1e9;
  try {
    const cv = $("hCv");
    hr = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
    if (hr.debug) hr.debug.checkShaderErrors = SHADER_CHECK;
    hr.setClearColor(0x000000, 0);
    hr.outputEncoding = THREE.sRGBEncoding;
    hr.toneMapping = THREE.ACESFilmicToneMapping;
    hr.toneMappingExposure = 1.1;
    hr.shadowMap.enabled = true;
    hr.shadowMap.type = THREE.PCFSoftShadowMap;
    hr.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    hsc = new THREE.Scene();
    hcam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    // Φωτισμός πορτρέτου, στα χρώματα της εικόνας δίπλα: ζεστό κύριο φως από μπροστά, κόκκινο περίγραμμα από
    // πίσω αριστερά, παγωμένο μπλε από πίσω δεξιά, και κόκκινη ανταύγεια από το στεφάνι του βάθρου.
    const lit = (col, k, x, y, z) => {
        const l = new THREE.DirectionalLight(col, k);
        l.position.set(x, y, z);
        hsc.add(l);
        return l;
      },
      k = lit(0xffdcb4, 1.05, 2.6, 4, 3.6);
    const face = lit(0xffe4d0, HUMAN.girl ? 0.55 : 0.4, -1.4, 1.9, 4.2); // απαλό φως από μπροστά: το πρόσωπο μένει μαλακό όπου κι αν γυρίσει
    lit(0xff2a1c, 2.4, -3.6, 2.2, -2.2);
    lit(0x4d8dff, 1.7, 3.6, 2.6, -2.6);
    hsc.add(new THREE.HemisphereLight(0x8fa6d8, 0x401216, 0.16));
    const glow = new THREE.PointLight(0xff2418, 0.9, 2.2, 2);
    glow.position.set(0, 0.12, 0.5);
    hsc.add(glow);
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    k.shadow.camera.left = -2.5;
    k.shadow.camera.right = 2.5;
    k.shadow.camera.top = 3;
    k.shadow.camera.bottom = -1;
    k.shadow.camera.near = 0.5;
    k.shadow.camera.far = 14;
    k.shadow.bias = -0.0005;
    k.shadow.normalBias = 0.02;
    {
      // μικρό «στούντιο» για τις αντανακλάσεις στο μέταλλο: ένα λευκό πάνελ ψηλά, ένα κόκκινο και ένα μπλε στα πλάγια
      const st_ = new THREE.Scene(),
        pan = (col, g, x, y, z, w, h) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(g), side: THREE.DoubleSide }));
          m.position.set(x, y, z);
          m.lookAt(0, 0, 0);
          st_.add(m);
        };
      st_.background = new THREE.Color(0x07070b);
      pan(0xfff0dc, 5, 2, 5, 3, 4, 2);
      pan(0xff2a1c, 7, -5, 1.5, 0.5, 1.6, 5);
      pan(0x3f7dff, 6, 5, 1.5, -0.5, 1.6, 5);
      const pm = new THREE.PMREMGenerator(hr);
      hsc.environment = pm.fromScene(st_, 0.03).texture;
      pm.dispose();
    }
    hch = new THREE.Group();
    hch.rotation.set(0, 0.5, 0);
    hsc.add(hch);
    const pair = []; // άντρας και Lady, όποιοι έχουν κατέβει
    STAGE_I = (I) => {
      hch.add(I.root);
      // δέρμα και ύφασμα παίρνουν μόνο λίγη από την αντανάκλαση που θέλει το μέταλλο του βάθρου
      I.root.traverse((o) => o.isMesh && (o.material.envMapIntensity = 0.22));
      pair.push(I);
      I.play("Idle_Loop", 0); // στέκεται και αφουγκράζεται· δεν περπατά στον αέρα
      turnUp();
    };
    const turnUp = () => {
      if (face) face.intensity = HUMAN.girl ? 0.55 : 0.4;
      pair.forEach((I) => {
        I.root.visible = HUMAN.list.includes(I);
        if (I.root.visible) hInst = I;
      });
    };
    if (HUMAN.onSwap) HUMAN.onSwap(turnUp);
    if (HUMAN.make) HUMAN.make(STAGE_I, () => {});
    apply();
    const ht = 1.85;
    // Βάθρο: σκουριασμένο ατσάλινο τύμπανο με πριτσίνια, κόκκινο φωτεινό στεφάνι, και μπροστά ένα
    // φινιστρίνι με μάτι που κοιτάζει (assets/ui/eye.jpg).
    const worn = (w, h, top) => {
      // φθαρμένο ατσάλι: βουρτσισμένες γραμμές, σκουριά που στάζει από τα πριτσίνια, γδαρσίματα
      const c = document.createElement("canvas"),
        x = c.getContext("2d");
      c.width = w;
      c.height = h;
      x.fillStyle = "#6d7178";
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const v = Math.random();
        x.fillStyle = v < 0.5 ? "rgba(20,22,28,.10)" : "rgba(210,215,225,.07)";
        if (top) {
          x.beginPath();
          x.lineWidth = 1 + Math.random() * 2;
          x.strokeStyle = x.fillStyle;
          x.arc(w / 2, h / 2, Math.random() * w * 0.7, v * 12, v * 12 + 0.4 + Math.random());
          x.stroke();
        } else x.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 160, 1 + Math.random() * 1.6);
      }
      for (let i = 0; i < (top ? 26 : 70); i++) {
        const X = Math.random() * w,
          Y = top ? Math.random() * h : Math.random() * h * 0.5,
          r = 6 + Math.random() * 34,
          g = x.createRadialGradient(X, Y, 0, X, Y, r);
        g.addColorStop(0, "rgba(96,42,16,.55)");
        g.addColorStop(1, "rgba(70,28,10,0)");
        x.save();
        x.translate(X, Y);
        x.scale(1, top ? 1 : 2.4);
        x.translate(-X, -Y);
        x.fillStyle = g;
        x.fillRect(X - r, Y - r, r * 2, r * 2);
        x.restore();
      }
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    };
    const steel = new THREE.MeshStandardMaterial({ map: worn(1024, 256), metalness: 0.75, roughness: 0.46 }),
      deck = new THREE.MeshStandardMaterial({ map: worn(512, 512, true), color: 0x9a9da6, metalness: 0.7, roughness: 0.5 }),
      rim = new THREE.MeshStandardMaterial({ color: 0x3a3e47, metalness: 0.9, roughness: 0.34 }),
      pr = ht * 0.5,
      ph_ = ht * 0.34;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr * 1.08, ph_, 64), [steel, deck, steel]);
    pod.position.y = -ph_ / 2;
    pod.receiveShadow = true;
    hsc.add(pod);
    [0, -ph_].forEach((y) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(pr * 1.06, pr * 1.06, ht * 0.03, 64), [rim, deck, rim]);
      b.position.y = y === 0 ? -ht * 0.015 : y + ht * 0.015;
      b.scale.setScalar(y === 0 ? 1 : 1.03);
      b.scale.y = 1;
      b.receiveShadow = true;
      hsc.add(b);
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2,
        rv = new THREE.Mesh(new THREE.SphereGeometry(ht * 0.012, 8, 6), rim);
      rv.position.set(Math.sin(a) * pr * 1.07, -ht * 0.015, Math.cos(a) * pr * 1.07);
      hsc.add(rv);
    }
    const rg = new THREE.Mesh(
      new THREE.TorusGeometry(pr * 0.93, ht * 0.012, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xff0a06, toneMapped: false }),
    );
    {
      // φωτοστέφανο γύρω από το κόκκινο στεφάνι
      const c = document.createElement("canvas"),
        x = c.getContext("2d");
      c.width = c.height = 256;
      const g = x.createRadialGradient(128, 128, 60, 128, 128, 128);
      // λευκή εικόνα· το χρώμα το δίνει το υλικό, για να αλλάζει μαζί με το στεφάνι
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.52, "rgba(255,255,255,.5)");
      g.addColorStop(0.66, "rgba(255,255,255,.32)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 256);
      const hl = new THREE.Mesh(
        new THREE.PlaneGeometry(pr * 2.12, pr * 2.12),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xff1e14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      hl.rotation.x = -Math.PI / 2;
      hl.position.y = ht * 0.006;
      hsc.add(hl);
      pdm = { ring: rg.material, halo: hl.material, light: glow };
    }
    rg.rotation.x = Math.PI / 2;
    rg.position.y = ht * 0.004;
    hsc.add(rg);
    {
      const er = ph_ * 0.4,
        eye = new THREE.Mesh(
          new THREE.CircleGeometry(er, 40),
          new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load("assets/ui/eye.jpg"), toneMapped: false }),
        ),
        ring = new THREE.Mesh(new THREE.TorusGeometry(er, ht * 0.012, 8, 40), rim);
      // μπροστά, προς την κάμερα· πατάει πάνω στην καμπύλη του τύμπανου
      eye.position.set(0, -ph_ * 0.47, pr * 1.1);
      ring.position.copy(eye.position);
      hsc.add(eye, ring);
      pdm.eye = eye.material;
    }
    hH = ht;
    hcam.lookAt(0, ht * 0.36, 0);
  } catch (e) {
    hr = null;
  }
  // χρώμα του στεφανιού και του ματιού στο βάθρο· χωρίς τιμή, το αρχικό κόκκινο
  window.SG_PODIUM = (c, eye) => {
    if (!pdm) return;
    pdm.ring.color.setHex(c || 0xff0a06);
    pdm.halo.color.setHex(c || 0xff1e14);
    pdm.light.color.setHex(c || 0xff2418);
    pdm.eye.color.setHex(eye || 0xffffff);
  };
  // το βάθρο, για ό,τι στολίζεται πάνω του (js/33a-gifts.js)
  window.SG_STAGE = () => (pdm ? { scene: hsc, r: hH * 0.5 } : null);
  window.SG_TURN = (a, near) => ((hTurn = a), (hNear = !!near), (hRel = -1e9));
  window.HOME_FRAME = () => homeLoop("once");
  window.HOME_WARM = () => hr && (hr.compile(hsc, hcam), hr); // ζητά τα προγράμματα σχεδίασης του ήρωα, χωρίς να τα περιμένει
  function homeLoop(t) {
    if (!hr) return;
    if ($("home").style.display === "none") {
      // το παιχνίδι τρέχει: η μνήμη της εικόνας του ήρωα ελευθερώνεται
      hr.setSize(1, 1, false);
      hW = 0;
      return;
    }
    if (t !== "once") {
      requestAnimationFrame(homeLoop);
      if (!document.documentElement.classList.contains("ready")) return; // πίσω από την οθόνη φόρτωσης δεν ζωγραφίζουμε
      if ($("home").classList.contains("rd")) return; // ούτε πίσω από τον δρόμο (js/33b-road-view.js)
    } else t = 0;
    const dt = Math.min(0.05, ((t || 0) - hT0) / 1000 || 0.016);
    hT0 = t || 0;
    const cv = $("hCv"),
      w = cv.clientWidth,
      hh = cv.clientHeight;
    if (w && hh && (w !== hW || hh !== hHt)) {
      hW = w;
      hHt = hh;
      hr.setSize(w, hh, false);
      hcam.aspect = w / hh;
      hcam.updateProjectionMatrix();
    }
    if (!hdrag && performance.now() - hRel > 3000) {
      // γυρίζει αργά δεξιά και αριστερά, για να φαίνεται ολόκληρος
      const d =
        ((((($("home").classList.contains("ap") ? (hTurn === null ? -0.5 : hTurn) : 0.5) + Math.sin(performance.now() / 2900) * (hTurn === null ? 0.5 : 0.12) - hch.rotation.y + Math.PI) %
          (2 * Math.PI)) +
          2 * Math.PI) %
          (2 * Math.PI)) -
        Math.PI;
      hch.rotation.y += d * Math.min(1, dt * 3);
      hph += (0 - hph) * Math.min(1, dt * 3);
    }
    if (hInst) hInst.mixer.update(dt);
    {
      // το κάδρο πιάνει τον ήρωα και ολόκληρο το βάθρο με το μάτι
      const up = /2$/.test(HUMAN.form) ? 1 : typeof ROAD !== "undefined" && ROAD.on("hat") ? 0.55 : 0;
      hTall += (up - hTall) * Math.min(1, dt * 5);
      hIn += ((hNear && $("home").classList.contains("ap") ? 1 : 0) - hIn) * Math.min(1, dt * 4);
      const R = hH * (2.86 + 0.62 * hTall) * (1 - 0.13 * hIn),
        y = hH * (0.345 + 0.085 * hTall + 0.055 * hIn);
      hcam.position.set(0, y + R * Math.sin(hph + 0.05), R * Math.cos(hph + 0.05));
      hcam.lookAt(0, y, 0);
    }
    hr.render(hsc, hcam);
  }
  if (hr) {
    const cv = $("hCv");
    cv.addEventListener("pointerdown", (e) => {
      hdrag = true;
      hlx = cX(e);
      hly = cY(e);
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
    });
    cv.addEventListener("pointermove", (e) => {
      if (!hdrag) return;
      const dx = cX(e) - hlx;
      hch.rotation.y += dx * 0.012;
      hph = Math.max(-0.17, Math.min(0.95, hph + (cY(e) - hly) * 0.008));
      hly = cY(e);
      hlx = cX(e);
    });
    ["pointerup", "pointercancel"].forEach((n) =>
      cv.addEventListener(n, () => {
        if (hdrag) {
          hdrag = false;
          hRel = performance.now();
        }
      }),
    );
    homeLoop(0);
  }
  window.__showHome = () => {
    $("home").style.display = "flex";
    $("home").classList.remove("ap");
    $("apr").style.display = "none";
    $("wmap").style.display = "none";
    if (hr) homeLoop(0);
  };
})();
