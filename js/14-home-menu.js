(function () {
  const OPT = {
    coat: [0x5c7a6d, 0x2f8bff, 0xc0262d, 0x2e8b4f, 0x7b4fd6, 0x222a33, 0xe0b020],
    beanie: [0xff9f1c, 0xc0262d, 0xeeeeee, 0x2e8b4f, 0x2f8bff, 0xe86aa6],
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
  const NM = { coat: "Coat", beanie: "Hat", pants: "Pants", skin: "Skin" },
    ORIG = { coat: 0x5c7a6d, beanie: 0xff9f1c, pants: 0x3f4c61, skin: 0xc68d62 },
    CUR = Object.assign({}, ORIG);
  try {
    const sv = JSON.parse(localStorage.getItem("sg_app") || "null");
    if (sv) for (const k in CUR) if (typeof sv[k] === "number") CUR[k] = sv[k];
  } catch (e) {}
  const LB = [],
    hx = (n) => "#" + n.toString(16).padStart(6, "0");
  let DEST = null;
  window.SG_DEST = () => DEST; // το js/14b-players.js ρωτά αν έχει διαλεχτεί προορισμός
  const FORMS = {
    survivor: { n: "Survivor", i: "🧍", c: { coat: 0x5c7a6d, beanie: 0xff9f1c, pants: 0x3f4c61 } },
    elf: { n: "Cleaner", i: "🧹", c: { coat: 0x5a8fc0, beanie: 0x3a6ea5, pants: 0x3b4f66 } },
    santa: { n: "General", i: "🎖️", c: { coat: 0x3f4d2e, beanie: 0x3d4a2c, pants: 0x2f3a25 } },
    nutcracker: { n: "Evzone", i: "💂", c: { coat: 0x1d2c52, beanie: 0xc0161f, pants: 0xf1eee6 } },
    reindeer: { n: "Grandpa", i: "👴", c: { coat: 0x7a5a3b, beanie: 0x6a5a48, pants: 0x4b4036 } },
  };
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
  const SPH = (r) => new THREE.SphereGeometry(r, 12, 10),
    CONE = (r, h) => new THREE.ConeGeometry(r, h, 12),
    CYL = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 14);
  function build(fm, G) {
    const a = (g, c, x, y, z, o) => {
      o = o || {};
      // καθαρό υλικό χωρίς «κόκκο», όπως στα υπόλοιπα κομμάτια της φιγούρας (js/02-characters.js)
      const m = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({
          color: dim(c),
          roughness: c === 0xd4af37 ? 0.35 : 0.88,
          metalness: c === 0xd4af37 ? 0.8 : 0.02,
          side: o.ds ? THREE.DoubleSide : THREE.FrontSide,
        }),
      );
      m.position.set(x, y, z);
      if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
      m.rotation.set(o.rx || 0, 0, o.rz || 0);
      m.castShadow = true;
      m.userData.acc = true;
      if (o.p) m.userData.part = o.p;
      G.add(m);
    };
    if (fm === "elf") {
      a(SPH(0.155), 0x3a6ea5, 0, 1.82, 0, { s: [1, 0.55, 1.05] });
      a(CYL(0.16, 0.16, 0.04), 0x2d5885, 0, 1.77, 0);
      a(new THREE.BoxGeometry(0.2, 0.02, 0.12), 0x2d5885, 0, 1.78, 0.16);
      // ποδιά και στήθος ποδιάς: κομμάτια κυλίνδρου που ακολουθούν το σώμα
      a(
        new THREE.CylinderGeometry(0.212, 0.176, 0.44, 12, 1, true, -0.95, 1.9),
        0xf2f2ea,
        0,
        1.21,
        0,
        {
          s: [1, 1, 0.9],
          ds: 1,
        },
      );
      a(
        new THREE.CylinderGeometry(0.2, 0.214, 0.1, 12, 1, true, -0.55, 1.1),
        0xf2f2ea,
        0,
        1.48,
        0,
        {
          s: [1, 1, 0.9],
          ds: 1,
        },
      );
    } else if (fm === "santa") {
      a(CYL(0.17, 0.17, 0.09), 0x3d4a2c, 0, 1.86, 0, { p: "beanie" });
      a(CYL(0.2, 0.16, 0.13), 0x3d4a2c, 0, 1.96, 0, { p: "beanie" });
      a(CYL(0.173, 0.173, 0.025), 0xd4af37, 0, 1.82, 0);
      a(new THREE.BoxGeometry(0.26, 0.02, 0.15), 0x151a10, 0, 1.83, 0.17);
      a(SPH(0.03), 0xd4af37, 0, 1.93, 0.19);
      a(SPH(0.12), 0xf0f0f0, 0, 1.62, 0.09, { s: [1, 1.2, 0.8] });
      a(SPH(0.08), 0xf0f0f0, 0, 1.7, 0.13, { s: [1.6, 0.4, 0.6] });
      [-1, 1].forEach((x) =>
        a(new THREE.BoxGeometry(0.13, 0.025, 0.08), 0xd4af37, x * 0.2, 1.56, 0),
      );
    } else if (fm === "nutcracker") {
      a(CYL(0.12, 0.15, 0.2), 0xc0161f, 0, 1.9, 0);
      a(CYL(0.14, 0.14, 0.025), 0xd4af37, 0, 1.8, 0);
      a(CYL(0.11, 0.11, 0.02), 0xc0161f, 0, 2.0, 0);
      a(CYL(0.012, 0.012, 0.3), 0x111111, 0, 1.75, -0.15);
      a(CYL(0.2, 0.34, 0.4), 0xf1eee6, 0, 1.0, 0);
      [-1, 1].forEach((x) => a(SPH(0.05), 0x111111, x * 0.09, 0.07, 0.22));
    } else if (fm === "reindeer") {
      a(SPH(0.15), 0xcfcfcf, 0, 1.79, -0.03, { s: [1, 0.9, 1.05] });
      [-1, 1].forEach((x) =>
        a(new THREE.TorusGeometry(0.036, 0.008, 6, 14), 0x222222, x * 0.055, 1.74, 0.142),
      );
      a(new THREE.BoxGeometry(0.05, 0.01, 0.01), 0x222222, 0, 1.745, 0.145);
      a(SPH(0.08), 0xf0f0f0, 0, 1.665, 0.13, { s: [1.6, 0.35, 0.6] });
    }
  }
  function applyForm(root) {
    const U = root.userData;
    if (!U || !U.up || U.hero) return; // ο ήρωας είναι μοντέλο: οι «μορφές» του είναι μόνο χρώματα
    if (U.cos) U.up.remove(U.cos);
    const G = new THREE.Group();
    U.cos = G;
    U.up.add(G);
    build(FORM, G);
    root.traverse((m) => {
      if (!m.isMesh || m.userData.acc) return;
      if (m.userData.pom === undefined)
        m.userData.pom = !m.userData.part && m.material.color.getHex() === dim(0xf2f2f2);
      if (m.userData.part === "beanie" || m.userData.pom) m.visible = FORM === "survivor";
    });
  }
  function setForm(k) {
    FORM = k;
    Object.assign(CUR, FORMS[k].c);
    [player].concat(LB).forEach(applyForm);
    apply();
    save();
  }
  function paint() {
    document
      .querySelectorAll(".sw")
      .forEach((b) => b.classList.toggle("on", CUR[b.dataset.k] === +b.dataset.c));
    document.querySelectorAll(".fm").forEach((b) => b.classList.toggle("on", b.dataset.f === FORM));
  }
  function apply() {
    [player].concat(LB).forEach((o) =>
      o.traverse((m) => {
        const p = m.userData && m.userData.part;
        if (p) m.material.color.setHex(dim(CUR[p]));
      }),
    );
    if (HUMAN.setLook) HUMAN.setLook({ coat: CUR.coat, pants: CUR.pants, skin: CUR.skin });
    paint();
  }
  const rows = $("aRows");
  for (const k of ["skin", "coat", "pants"]) {
    const r = document.createElement("div");
    r.className = "ar";
    r.innerHTML = "<b>" + NM[k] + "</b>";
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
  {
    const fg = $("aForms");
    for (const k in FORMS) {
      const b = document.createElement("button");
      b.className = "hb fm";
      b.dataset.f = k;
      b.innerHTML = FORMS[k].i + " " + FORMS[k].n;
      b.onclick = () => setForm(k);
      fg.appendChild(b);
    }
  }
  document.querySelectorAll("#aTabs [data-t]").forEach(
    (b) =>
      (b.onclick = () => {
        const c = b.dataset.t === "c";
        document
          .querySelectorAll("#aTabs [data-t]")
          .forEach((x) => x.classList.toggle("on", x === b));
        $("aRows").style.display = c ? "" : "none";
        $("aForms").style.display = c ? "none" : "grid";
        $("aTit").textContent = c ? "Colors" : "Form";
      }),
  );
  // MAN / LADY στην αρχική οθόνη: η επιλογή αποθηκεύεται και η σελίδα ξαναφορτώνει με το άλλο σώμα.
  [
    ["bMan", false],
    ["bLady", true],
  ].forEach(([id, girl]) => {
    const b = $(id);
    b.classList.toggle("on", !!HUMAN.girl === girl);
    b.onclick = () => {
      if (!!HUMAN.girl === girl) return;
      try {
        localStorage.setItem("sg_girl", girl ? "1" : "0");
      } catch (e) {}
      location.href = location.pathname;
    };
  });
  apply();
  applyForm(player);
  const svg = $("mSvg"),
    NS = "http://www.w3.org/2000/svg";
  let h = "";
  for (let r = 240; r <= 1200; r += 48)
    h += '<circle cx="200" cy="200" r="' + r + '" fill="none" stroke="#1f3a63" stroke-width="1"/>';
  for (let a = 0; a < 360; a += 30) {
    const t = (a * Math.PI) / 180;
    h +=
      '<line x1="200" y1="200" x2="' +
      (200 + 1300 * Math.cos(t)) +
      '" y2="' +
      (200 + 1300 * Math.sin(t)) +
      '" stroke="#1f3a63" stroke-width="1"/>';
  }
  h +=
    '<defs><radialGradient id="mg"><stop offset="0" stop-color="#1d3556"/><stop offset="1" stop-color="#08101c"/></radialGradient></defs><circle cx="200" cy="200" r="192" fill="url(#mg)" stroke="#d9b25a" stroke-width="3"/>';
  [48, 96, 144].forEach(
    (r) =>
      (h +=
        '<circle cx="200" cy="200" r="' + r + '" fill="none" stroke="#35507a" stroke-width="1"/>'),
  );
  for (let a = 0; a < 360; a += 30) {
    const t = (a * Math.PI) / 180;
    h +=
      '<line x1="200" y1="200" x2="' +
      (200 + 192 * Math.cos(t)) +
      '" y2="' +
      (200 + 192 * Math.sin(t)) +
      '" stroke="#35507a" stroke-width="1"/>';
  }
  [
    ["Lapland", -100, 120],
    ["Greenland", -30, 135],
    ["Siberia", 40, 150],
    ["Alaska", 150, 140],
    ["Canada", 200, 115],
    ["Iceland", 95, 95],
    ["Alps", -60, 250],
    ["Tokyo", 0, 265],
    ["New York", 180, 265],
    ["Brazil", 135, 300],
    ["Egypt", 30, 310],
    ["Sahara", -120, 330],
    ["India", 60, 360],
    ["Chile", 110, 390],
    ["Madagascar", -30, 380],
    ["Australia", 90, 420],
  ].forEach((L) => {
    const t = (L[1] * Math.PI) / 180,
      x = 200 + L[2] * Math.cos(t),
      y = 200 + L[2] * Math.sin(t);
    h +=
      '<g class="lk" data-n="' +
      L[0] +
      '" style="cursor:pointer"><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="15" fill="#222" stroke="#555"/><text x="' +
      x +
      '" y="' +
      (y + 5) +
      '" text-anchor="middle" font-size="14">🔒</text><text x="' +
      x +
      '" y="' +
      (y + 30) +
      '" text-anchor="middle" font-size="12" fill="#777">' +
      L[0] +
      "</text></g>";
  });
  h +=
    '<g id="pole" style="cursor:pointer"><circle cx="200" cy="200" r="26" fill="#d9b25a" opacity=".25"><animate attributeName="r" values="22;32;22" dur="2s" repeatCount="indefinite"/></circle><circle cx="200" cy="200" r="16" fill="#fff" stroke="#d9b25a" stroke-width="3"/><text x="200" y="206" text-anchor="middle" font-size="17">🔓</text><text x="232" y="232" text-anchor="middle" font-size="30">👆<animateTransform attributeName="transform" type="translate" values="0 0;-7 -7;0 0" dur="1s" repeatCount="indefinite"/></text><text x="200" y="238" text-anchor="middle" font-size="13" fill="#f3e6c4">North Pole</text></g>';
  svg.innerHTML = h;
  // Η μπάρα κάτω από τον Βόρειο Πόλο: ποσοστό της πίστας και πόντοι. Ξαναζωγραφίζεται όποτε αλλάζουν.
  window.SG_POLE = (n, pts) => {
    n = Math.max(0, Math.min(100, +n || 0));
    const pl = svg.querySelector("#pole");
    if (!pl) return;
    pl.querySelectorAll(".pg").forEach((e) => e.remove());
    pl.insertAdjacentHTML(
      "beforeend",
      '<rect class="pg" x="165" y="248" width="70" height="8" rx="4" fill="#000" opacity=".5" stroke="#d9b25a" stroke-width="1"/><rect class="pg" x="166" y="249" width="' +
        (68 * n) / 100 +
        '" height="6" rx="3" fill="#d9b25a"/><text class="pg" x="200" y="274" text-anchor="middle" font-size="13" fill="#d9b25a">' +
        n +
        "% / 100" +
        (pts ? "  ·  ★ " + pts : "") +
        "</text>",
    );
  };
  {
    let pg = null,
      pts = 0;
    try {
      pg = localStorage.getItem("sg_prog");
      pts = +localStorage.getItem("sg_pts") || 0;
    } catch (e) {}
    if (pg !== null && pg !== "") {
      DEST = "North Pole";
      dest();
      window.SG_POLE(pg, pts);
    }
  }
  function show(el, on) {
    el.style.display = on ? "flex" : "none";
    if (on && el.id === "wmap") {
      const m = $("mScroll");
      m.scrollLeft = (m.scrollWidth - m.clientWidth) / 2;
      m.scrollTop = (m.scrollHeight - m.clientHeight) / 2;
    }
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
    $("mTip").textContent = "Drag the map to explore. Only the North Pole is open: tap it.";
    show($("wmap"), true);
  };
  $("mBack").onclick = () => show($("wmap"), false);
  svg.querySelectorAll(".lk").forEach(
    (g) =>
      (g.onclick = () => {
        if (dragged) return;
        $("mTip").textContent = "🔒 " + g.dataset.n + " is locked.";
      }),
  );
  let dragged = false;
  {
    const sc = $("mScroll");
    let d = null;
    sc.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse")
        d = { x: cX(e), y: cY(e), l: sc.scrollLeft, t: sc.scrollTop, m: 0 };
    });
    addEventListener("pointermove", (e) => {
      if (!d) return;
      const dx = cX(e) - d.x,
        dy = cY(e) - d.y;
      d.m = Math.max(d.m, Math.abs(dx) + Math.abs(dy));
      if (d.m > 6) {
        dragged = true;
        sc.scrollLeft = d.l - dx;
        sc.scrollTop = d.t - dy;
      }
    });
    addEventListener("pointerup", () => {
      if (d) {
        d = null;
        setTimeout(() => {
          dragged = false;
        }, 60);
      }
    });
  }
  $("pole").onclick = () => {
    if (dragged) return;
    DEST = "North Pole";
    dest();
    show($("wmap"), false);
  };
  $("bPlay").onclick = () => {
    if (!DEST) {
      $("mTip").textContent = "Choose your destination first: tap the North Pole.";
      show($("wmap"), true);
      return;
    }
    $("home").style.display = "none";
    cancelAnimationFrame(0);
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
    stopSpeech();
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
    hRaf = 0,
    hT0 = 0,
    hdrag = false,
    hvel = 0.7,
    hlx = 0,
    hlt = 0,
    hly = 0,
    hph = 0,
    hH = 2,
    hrp = 0,
    hRel = -1e9;
  try {
    const cv = $("hCv");
    hr = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
    hr.setClearColor(0x000000, 0);
    hr.outputEncoding = THREE.LinearEncoding;
    hr.shadowMap.enabled = true;
    hr.shadowMap.type = THREE.PCFSoftShadowMap;
    hr.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    hsc = new THREE.Scene();
    hcam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    hsc.add(new THREE.HemisphereLight(0xcfe0ff, 0x303a66, 0.55));
    const k = new THREE.DirectionalLight(0xfff2dc, 0.85);
    k.position.set(2.5, 5, 4);
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    k.shadow.camera.left = -2.5;
    k.shadow.camera.right = 2.5;
    k.shadow.camera.top = 3;
    k.shadow.camera.bottom = -1;
    k.shadow.camera.near = 0.5;
    k.shadow.camera.far = 14;
    k.shadow.bias = -0.0005;
    hsc.add(k);
    const rl = new THREE.DirectionalLight(0x7fb0ff, 0.45);
    rl.position.set(-3, 2, -3);
    hsc.add(rl);
    // Η φιγούρα της αρχικής οθόνης είναι το ίδιο μοντέλο με τον ήρωα του παιχνιδιού.
    hsc.add(new THREE.AmbientLight(0xffffff, 0.75)); // το μοντέλο θέλει περισσότερο φως από τα παλιά στερεά
    hch = new THREE.Group();
    hch.rotation.set(0, 0.5, 0);
    hsc.add(hch);
    if (HUMAN.make)
      HUMAN.make(
        (I) => {
          hch.add(I.root);
          hInst = I;
          I.play("Walk_Loop", 0);
        },
        () => {},
      );
    apply();
    const ht = 1.85;
    // Βάθρο: σκουριασμένο ατσάλινο τύμπανο με πριτσίνια, κόκκινο φωτεινό στεφάνι, και μπροστά ένα
    // φινιστρίνι με μάτι που κοιτάζει (assets/ui/eye.jpg).
    const steel = new THREE.MeshStandardMaterial({ color: 0x1b2740, metalness: 0.55, roughness: 0.6 }),
      rim = new THREE.MeshStandardMaterial({ color: 0x0d1424, metalness: 0.6, roughness: 0.5 }),
      pr = ht * 0.5,
      ph_ = ht * 0.34;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr * 1.08, ph_, 48), steel);
    pod.position.y = -ph_ / 2;
    pod.receiveShadow = true;
    hsc.add(pod);
    [0, -ph_].forEach((y) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(pr * 1.06, pr * 1.06, ht * 0.03, 48), rim);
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
      new THREE.MeshBasicMaterial({ color: 0xc8141c }),
    );
    rg.rotation.x = Math.PI / 2;
    rg.position.y = ht * 0.004;
    hsc.add(rg);
    {
      const er = ph_ * 0.4,
        eye = new THREE.Mesh(
          new THREE.CircleGeometry(er, 40),
          new THREE.MeshBasicMaterial({
            map: new THREE.TextureLoader().load("assets/ui/eye.jpg", (t) => {
              t.encoding = THREE.sRGBEncoding;
            }),
          }),
        ),
        ring = new THREE.Mesh(new THREE.TorusGeometry(er, ht * 0.012, 8, 40), rim);
      // μπροστά, προς την κάμερα· πατάει πάνω στην καμπύλη του τύμπανου
      eye.position.set(0, -ph_ * 0.47, pr * 1.1);
      ring.position.copy(eye.position);
      hsc.add(eye, ring);
    }
    hH = ht;
    hcam.lookAt(0, ht * 0.36, 0);
  } catch (e) {
    hr = null;
  }
  function homeLoop(t) {
    if ($("home").style.display === "none" || !hr) return;
    hRaf = requestAnimationFrame(homeLoop);
    const dt = Math.min(0.05, ((t || 0) - hT0) / 1000 || 0.016);
    hT0 = t || 0;
    const cv = $("hCv"),
      w = cv.clientWidth,
      hh = cv.clientHeight;
    if (w && hh) {
      hr.setSize(w, hh, false);
      hcam.aspect = w / hh;
      hcam.updateProjectionMatrix();
    }
    if (!hdrag && performance.now() - hRel > 3000) {
      const d =
        ((((($("home").classList.contains("ap") ? -0.5 : 0.5) - hch.rotation.y + Math.PI) %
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
      const R = hH * 3.1;
      hcam.position.set(0, hH * 0.36 + R * Math.sin(hph), R * Math.cos(hph));
      hcam.lookAt(0, hH * 0.36, 0);
    }
    hr.render(hsc, hcam);
  }
  if (hr) {
    const cv = $("hCv");
    cv.addEventListener("pointerdown", (e) => {
      hdrag = true;
      hlx = cX(e);
      hly = cY(e);
      hlt = performance.now();
      hvel = 0;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
    });
    cv.addEventListener("pointermove", (e) => {
      if (!hdrag) return;
      const n = performance.now(),
        dx = cX(e) - hlx,
        dt = Math.max(0.008, (n - hlt) / 1000);
      hch.rotation.y += dx * 0.012;
      hph = Math.max(-0.17, Math.min(0.95, hph + (cY(e) - hly) * 0.008));
      hly = cY(e);
      hvel = Math.max(-12, Math.min(12, (dx * 0.012) / dt));
      hlx = cX(e);
      hlt = n;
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
