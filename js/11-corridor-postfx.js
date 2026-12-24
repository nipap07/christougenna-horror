// «Ντύσιμο» για τα κουτιά που σχηματίζουν τοίχους, πατώματα και ταβάνια.
// skinMat: ένα κοινό υλικό ανά επιφάνεια, που ξεκινά με το παλιό χρώμα και παίρνει υφή PBR
// όταν φορτώσει (useTex). Αν δεν φορτώσει, μένει το χρώμα.  tile: κάθε πόσες μονάδες
// επαναλαμβάνεται η υφή.  skin: βάζει το υλικό σε ένα κουτί και απλώνει την υφή ανάλογα με
// το μέγεθός του, ώστε να μην τεντώνει στα μικρά και στα μεγάλα κουτιά.
const SKIN = {};
function skinMat(key, name, tile, lift, base) {
  const m = E(base);
  useTex(m, name, 1 / tile, 1 / tile, lift);
  return (SKIN[key] = m);
}
function skin(mesh, key) {
  const p = mesh.geometry.parameters,
    uv = mesh.geometry.attributes.uv,
    f = [
      [p.depth, p.height],
      [p.depth, p.height],
      [p.width, p.depth],
      [p.width, p.depth],
      [p.width, p.height],
      [p.width, p.height],
    ];
  for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * f[i >> 2][0], uv.getY(i) * f[i >> 2][1]);
  mesh.material = SKIN[key];
  return mesh;
}
// Το σπίτι: ίδια υλικά με την κεντρική αίθουσα (ξύλινη επένδυση, σανίδες, φατνώματα).
skinMat("hWall", "wall", 3, [0.92, 1.12, 1.2], 0x3a2a24);
skinMat("hFloor", "floor", 4.3, 1, 0x2a1a12);
skinMat("hCeil", "ceiling", 3, 1.5, 0x140c0a);
// Τα μικρά δωμάτια του πάνω ορόφου: παλιά ταπετσαρία.
skinMat("rWall", "room_wall", 3, [0.62, 0.66, 0.66], 0x3a2a22);
// Φυλακή: κρύα πέτρα και μπετόν.  Εργοστάσιο: τούβλο και σκούρο μπετόν.
skinMat("gWall", "prison_wall", 2.8, [0.24, 0.265, 0.33], 0x2a2c30); // η αίθουσα των τεράτων: ίδια πέτρα με τη φυλακή, πιο σκοτεινή
skinMat("gFloor", "prison_floor", 3.4, [0.5, 0.54, 0.62], 0x1a1c20);
skinMat("pWall", "prison_wall", 2.6, 1.2, 0x3a3530);
skinMat("pFloor", "prison_floor", 4, 1, 0x241c16);
skinMat("pCeil", "prison_floor", 4, 0.22, 0x14100c); // σκούρο: τα καπέλα των λαμπών κόβουν το φως προς τα πάνω
skinMat("fWall", "factory_wall", 2.2, [0.8, 0.71, 0.64], 0x2a2c30);
skinMat("fFloor", "factory_floor", 3, 1.3, 0x1a1a1c);
skinMat("fCeil", "factory_floor", 3, 0.3, 0x101012);
SKINQ.forEach((q) => skin(q[0], q[1]));
const HALL = { on: false, o: 0, figs: [], ls: [], tc: 0, said: false, end: false, n: 0, wt: 0, dk: 0 };
{
  const W = 0x3a2a24;
  skin(box(60, 0.3, 8, 0x2a1a12, -45, -0.15, -8), "gFloor");
  skin(box(60, 0.3, 8, 0x140c0a, -45, 6.15, -8), "gFloor");
  skin(box(60, 6, 0.3, W, -45, 3, -12.15), "gWall");
  skin(box(60, 6, 0.3, W, -45, 3, -3.85), "gWall");
  skin(box(0.3, 6, 8.6, W, -75.15, 3, -8), "gWall");
  skin(box(0.3, 6, 3.1, W, -15.15, 3, -10.45), "gWall");
  skin(box(0.3, 6, 3.1, W, -15.15, 3, -5.55), "gWall");
  skin(box(0.3, 2.8, 1.9, W, -15.15, 4.6, -8), "gWall");
  [-26, -47, -68].forEach((x) => {
    const l = new THREE.PointLight(0xff1a14, 1.8, 30);
    l.position.set(x, 4.8, -8);
    scene.add(l);
    HALL.ls.push(l);
  });
  // Ένας φρουρός: άδεια ομάδα που τη μετακινεί η λογική. Το σώμα του το κρεμά το js/02e-monsters.js· αν το
  // μοντέλο δεν κατέβει, μένει αυτή η σκοτεινή φιγούρα, ώστε να μην υπάρχουν αόρατοι φρουροί.
  const dark = new THREE.MeshStandardMaterial({ color: 0x0d0c0e, roughness: 0.95 }),
    robe = new THREE.LatheGeometry([[0, 2.2], [0.13, 2.1], [0.19, 1.92], [0.15, 1.8], [0.34, 1.66], [0.36, 1.2], [0.42, 0.5], [0.5, 0]].map((q) => new THREE.Vector2(...q)), 18);
  const make = (k, x, z) => {
    const g = new THREE.Group(),
      stand = new THREE.Mesh(robe, dark);
    g.position.set(x, 0, z);
    g.add(stand);
    scene.add(g);
    const o = { g, k, stand };
    NPCQ.push({ g, nc: o, k });
    return o;
  };
  // Όσοι φεύγουν δεν πετιούνται: κρύβονται και ξαναχρησιμοποιούνται στο επόμενο κυνηγητό. k: ποιο από τα έξι τέρατα.
  const POOL = [];
  HALL.free = (f) => {
    f.g.visible = false;
    f.gd = false;
    POOL.push(f);
  };
  HALL.mk = (k, x, z) => {
    let i = POOL.findIndex((q) => q.k === k);
    if (i < 0) i = POOL.length - 1;
    if (i < 0) return make(k, x, z);
    const f = POOL.splice(i, 1)[0];
    f.g.position.set(x, 0, z);
    f.g.visible = true;
    return f;
  };
  // Ένα από κάθε τέρας, σε δικό του κλουβί: [x, z, ως πού πρέπει να προχωρήσεις για να βγει]. Ο Αρχιερέας φυλάει το
  // κλειδί. Ο Χασάπης βγαίνει πίσω σου: μόλις πάρεις το κλειδί, στέκεται ανάμεσα σε σένα και στην έξοδο.
  const CAGE = [[-24, -11.1, -17], [-35, -4.9, -28], [-46, -11.1, -38], [-35, -11.1, -42], [-57, -4.9, -50], [-68, -11.1, -60]];
  MON.KINDS.forEach((_, k) => HALL.figs.push(make(k, 0, 0)));
  HALL.place = () => {
    HALL.n = HALL.wt = HALL.dk = 0;
    HALL.figs.forEach((f, k) => {
      f.g.position.set(CAGE[k][0], 0, CAGE[k][1]);
      f.g.rotation.y = CAGE[k][1] > -8 ? Math.PI : 0;
      f.g.visible = false;
    });
  };
  HALL.place();
  // Τα τέρατα βγαίνουν ένα ένα: τα φώτα σβήνουν για μισό δευτερόλεπτο και, όταν ανάβουν, στέκεται ένα ακόμη στο
  // κλουβί μπροστά σου. Πόσα μπορούν να βγουν το λέει η πρόοδος στην ιστορία (THREAT, js/22-general.js).
  HALL.next = (dt) => {
    HALL.dk = Math.max(0, HALL.dk - dt);
    HALL.wt -= dt;
    const f = HALL.figs[HALL.n];
    if (!f || HALL.n >= THREAT() || HALL.wt > 0 || PL.x > CAGE[HALL.n][2]) return;
    if (Math.hypot(PL.x - f.g.position.x, PL.z - f.g.position.z) < 4.5) return; // ποτέ πάνω στον παίκτη
    HALL.n++;
    HALL.wt = 2.5;
    HALL.dk = 0.5;
    f.g.visible = true;
    f.vt = 0.25;
    noise(0.25, 0.16);
    snd(72, 0.7, "sine", 0.3, -30);
  };}
const hdoor = new THREE.Group();
hdoor.position.set(-14.9, 0, -8.95); // το φύλλο της στο js/12f-doors.js
scene.add(hdoor);
// κόκκινη λάμπα συναγερμού πάνω από την πόρτα· η βάση και το πλέγμα της στο js/12f-doors.js
const lamp = new THREE.Mesh(
  new THREE.SphereGeometry(0.105, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0xff2a18 }),
);
lamp.position.set(-14.86, 3.84, -8.05);
lamp.visible = false;
scene.add(lamp);
const lampL = new THREE.PointLight(0xff1a10, 0, 18);
lampL.position.set(-13.8, 3.4, -8);
scene.add(lampL);
const lcv = document.createElement("canvas");
lcv.width = lcv.height = 64;
{
  const x = lcv.getContext("2d"),
    q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  // στενός πυρήνας και μακριά, μαλακή ουρά: χωρίς ορατό «δίσκο» γύρω από κάθε λάμπα
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    q.addColorStop(u, "rgba(255,255,255," + Math.pow(1 - u, 2.2) * Math.exp(-u * 1.6) + ")");
  }
  x.fillStyle = q;
  x.fillRect(0, 0, 64, 64);
}
const GLOW = new THREE.CanvasTexture(lcv); // μία υφή λάμψης για όλα τα φωτάκια του παιχνιδιού
const spr = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: GLOW,
    color: 0xff2010,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    fog: false,
  }),
);
spr.position.copy(lamp.position);
spr.visible = false;
scene.add(spr);
const cone = (() => {
  // Η φωτεινή δέσμη του φακού. Παλιά ήταν ολόκληρος κώνος με την κορυφή πάνω στην κάμερα· το κομμάτι
  // δίπλα στην κάμερα κοβόταν διαφορετικά σε κάθε καρέ και η δέσμη τρεμόπαιζε. Τώρα ξεκινά 1,5 m
  // μπροστά και «ανάβει» σταδιακά (χρώμα κορυφών από μαύρο σε λευκό), ώστε να μη φαίνεται η αρχή της.
  const gm = new THREE.CylinderGeometry(0.5625, 6, 14.5, 24, 4, true);
  gm.translate(0, -1.5 - 7.25, 0);
  {
    const pa = gm.attributes.position,
      col = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) {
      const k = Math.min(1, Math.max(0, (-pa.getY(i) - 1.5) / 3.6));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
    }
    gm.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  gm.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(
    gm,
    new THREE.MeshBasicMaterial({
      color: 0xffe8c0,
      vertexColors: true,
      transparent: true,
      opacity: 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  m.position.set(0.35, -0.25, 0);
  cam.add(m);
  return m;
})();
{
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const x = c.getContext("2d"),
    gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr;
  x.fillRect(0, 0, 32, 32);
  dust.material.map = new THREE.CanvasTexture(c);
  dust.material.size = 0.14;
  dust.material.needsUpdate = true;
}
const NT = {
  got: [],
  ms: [],
  pos: [
    [19, 3.9, IY + 0.81, "up"],
    [28, 3.9, IY + 0.81, "up"],
    [24, 19.1, IY + 0.81, "up"],
    [33, 19.1, IY + 0.81, "up"],
    [-72, -8, 0.04, "down"],
    [10.6, -68.5, 1.03, "down"],
    [26.25, 19.25, IY + 0.77, "up"],
  ],
  tx: [
    "From: Peter (workshop worker)<br>Subject: HELP<br><br>The General is acting strange. He walks the halls all night and does not answer when we speak. We need help. Whoever finds this message, please come and save us.",
    "From: Marta (workshop worker)<br>Subject: Do not go there<br><br>I went into a room the General forbade us to enter and guards chased me. I could have escaped, but my brother stayed behind and dropped a key there.",
    "From: Tobias (workshop worker)<br>Subject: The General<br><br>The General behaves like a psychopath now. It did not start that way. Every year fewer children wrote to him, until the letters stopped. The silence changed him.",
    "Dec 25. We found a strange machine in the attic. Nobody switched it on, and still it moved.",
    "The hall behind the red light is where he keeps everyone who stayed too long. Do not look back.",
    "WORKSHOP LOG. The workers built them to guard the toys. Then the toys started guarding the workers.",
    "From: Tobias (workshop worker)<br>P.S.<br><br>The key the guards guard opens one more door, a hidden one. Only one worker knows where it is: Alex. Find him.",
  ],
};
// Σημείωμα: φύλλο παλιού χαρτιού με σηκωμένες γωνίες, και ένα αχνό φως πάνω του για να τραβά το μάτι.
NT.sheet = (() => {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 256;
  const x = c.getContext("2d"),
    R = Math.random;
  x.fillStyle = "#d8c594";
  x.fillRect(0, 0, 192, 256);
  for (let i = 0; i < 420; i++) {
    x.fillStyle = "rgba(" + (R() < 0.5 ? "110,78,36," : "245,232,196,") + R() * 0.12 + ")";
    x.fillRect(R() * 192, R() * 256, 2 + R() * 24, 1 + R() * 3);
  }
  const g = x.createRadialGradient(96, 128, 70, 96, 128, 165);
  g.addColorStop(0, "rgba(80,48,14,0)");
  g.addColorStop(1, "rgba(80,48,14,.55)");
  x.fillStyle = g;
  x.fillRect(0, 0, 192, 256);
  // γραμμές από βιαστικό γράψιμο
  x.strokeStyle = "rgba(38,24,12,.8)";
  x.lineCap = "round";
  for (let y = 38; y < 214; y += 15) {
    x.lineWidth = 1 + R();
    x.beginPath();
    let u = 22;
    const end = y > 195 ? 90 : 165;
    x.moveTo(u, y);
    while (u < end) {
      if (R() < 0.16) x.moveTo((u += 7), y);
      else x.quadraticCurveTo(u + 2, y - 3 - R() * 6, (u += 4 + R() * 3), y + (R() - 0.5) * 3);
    }
    x.stroke();
  }
  x.strokeStyle = "rgba(70,44,18,.35)";
  x.lineWidth = 1.5;
  [85, 171].forEach((y) => (x.beginPath(), x.moveTo(0, y), x.lineTo(192, y + 1), x.stroke()));
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(0.4, 0.53, 10, 12),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 0.2,
      v = p.getY(i) / 0.265;
    p.setZ(i, 0.012 + 0.05 * Math.pow(Math.max(0, u * 0.7 + v * 0.7 - 0.55), 2) * 2 + 0.03 * Math.pow(Math.max(0, -u * 0.7 - v * 0.6 - 0.5), 2) * 2 + 0.004 * Math.sin(v * 9));
  }
  geo.computeVertexNormals();
  return {
    geo,
    mat: new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.95, side: THREE.DoubleSide }),
    glow: new THREE.SpriteMaterial({ map: GLOW, color: 0xffe2a0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.3 }),
  };
})();
NT.put = (x, y, z, a) => {
  const m = new THREE.Mesh(NT.sheet.geo, NT.sheet.mat);
  m.rotation.set(-Math.PI / 2, 0, a);
  m.position.set(x, y, z);
  scene.add(m);
  const s = new THREE.Sprite(NT.sheet.glow);
  s.position.set(x, y + 0.12, z);
  s.scale.set(0.95, 0.95, 1);
  scene.add(s);
  return m;
};
NT.pos.forEach((q, i) => NT.ms.push(NT.put(q[0], q[2], q[1], [0.25, -0.3, 0.2, -0.15, 0.9, -0.4, 0.35][i])));

// Πόρτα εξόδου: τη χτίζουν οι αποστολές (13) και η φάση 8 (21), γι' αυτό ζει εδώ.
function mkExitDoor(px, py, pz, ry) {
  if (!mkExitDoor.t) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const k = c.getContext("2d");
    k.fillStyle = "#4b2d17";
    k.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 110; i++) {
      const x = Math.random() * 128,
        w = 0.5 + Math.random() * 1.8;
      k.fillStyle =
        "rgba(" +
        (Math.random() < 0.5 ? "20,10,4" : "110,70,36") +
        "," +
        (0.08 + Math.random() * 0.16) +
        ")";
      k.fillRect(x, 0, w, 256);
    }
    for (let i = 0; i < 5; i++) {
      k.strokeStyle = "rgba(20,10,4,.35)";
      k.lineWidth = 1;
      k.beginPath();
      k.ellipse(
        10 + Math.random() * 108,
        Math.random() * 256,
        3 + Math.random() * 3,
        9 + Math.random() * 10,
        0,
        0,
        6.3,
      );
      k.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    mkExitDoor.t = t;
    const s = document.createElement("canvas");
    s.width = 256;
    s.height = 80;
    const q = s.getContext("2d");
    q.fillStyle = "#06210f";
    q.fillRect(0, 0, 256, 80);
    q.strokeStyle = "#3aff6a";
    q.lineWidth = 5;
    q.strokeRect(5, 5, 246, 70);
    q.shadowColor = "#3aff6a";
    q.shadowBlur = 12;
    // άνθρωπος που τρέχει προς την πόρτα: το διεθνές σήμα, χωρίς γράμματα
    ICONS.draw(q, "🏃", 92, 40, 58, "#d8ffe2");
    ICONS.draw(q, "🚪", 168, 40, 58, "#d8ffe2");
    const st = new THREE.CanvasTexture(s);
    st.encoding = THREE.sRGBEncoding;
    mkExitDoor.s = st;
  }
  const g = new THREE.Group(),
    wd = (c) =>
      new THREE.MeshStandardMaterial({ map: mkExitDoor.t, color: c, roughness: 0.8, metalness: 0 }),
    br = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 }),
    mk = (w, h, d, m, x, y, z) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      g.add(o);
      return o;
    },
    dk = wd(0x9a8070),
    md = wd(0xffffff),
    pn = wd(0xd0b8a0);
  mk(0.17, 2.66, 0.12, dk, -0.84, 1.33, 0.06);
  mk(0.17, 2.66, 0.12, dk, 0.84, 1.33, 0.06);
  mk(1.85, 0.17, 0.12, dk, 0, 2.745, 0.06);
  mk(2.05, 0.07, 0.17, dk, 0, 2.865, 0.085);
  mk(1.5, 2.5, 0.07, md, 0, 1.27, 0.05);
  [0.49, 1.27, 2.05].forEach((y) =>
    [-0.337, 0.337].forEach((x) => {
      mk(0.52, 0.62, 0.03, dk, x, y, 0.085);
      mk(0.38, 0.48, 0.04, pn, x, y, 0.09);
    }),
  );
  mk(0.09, 0.34, 0.012, br, 0.58, 1.22, 0.092);
  const kn = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), br);
  kn.position.set(0.58, 1.3, 0.14);
  g.add(kn);
  mk(0.012, 0.05, 0.012, new THREE.MeshBasicMaterial({ color: 0 }), 0.58, 1.14, 0.1);
  [0.4, 1.27, 2.1].forEach((y) => mk(0.04, 0.14, 0.02, br, -0.74, y, 0.092));
  mk(1.75, 0.03, 0.3, wd(0x5a4a40), 0, 0.015, 0.12);
  mk(
    1.05,
    0.3,
    0.1,
    new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 }),
    0,
    3.04,
    0.06,
  );
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.27),
    new THREE.MeshBasicMaterial({ map: mkExitDoor.s, fog: false }),
  );
  sg.position.set(0, 3.04, 0.115);
  g.add(sg);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: GLOW,
      color: 0x30ff60,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
      opacity: 0.7,
    }),
  );
  sp.position.set(0, 3.04, 0.35);
  sp.scale.set(3, 1.5, 1);
  g.add(sp);
  g.position.set(px, py, pz);
  g.rotation.y = ry;
  scene.add(g);
  return g;
}
