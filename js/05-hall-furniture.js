function bookTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#150d08";
  x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 5; r++) {
    let px = 4;
    while (px < 250) {
      const w = 6 + Math.random() * 10,
        h = 34 + Math.random() * 12;
      x.fillStyle =
        "hsl(" + ((Math.random() * 360) | 0) + ",40%," + ((22 + Math.random() * 18) | 0) + "%)";
      x.fillRect(px, r * 50 + 6 + (46 - h), w, h);
      px += w + 1;
    }
    x.fillStyle = "#3a2414";
    x.fillRect(0, r * 50 + 50, 256, 4);
  }
  return new THREE.CanvasTexture(c);
}
const BT = bookTex();
const SH = [];
const shelf = (x, y, z, ry, up) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, 0.6), E(0x2a1a10)));
  const f = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 3.2),
    new THREE.MeshLambertMaterial({ map: BT }),
  );
  f.position.z = 0.31;
  g.add(f);
  g.position.set(x, y + 1.7, z);
  g.rotation.y = ry;
  scene.add(g);
  // Η βιβλιοθήκη-μοντέλο είναι άδεια: η ζωγραφιστή σειρά βιβλίων μένει, αλλά πάει στο βάθος των ραφιών.
  useModel(g, "bookshelf.glb", [3, 3.4, 0.6], {
    base: -1.7,
    fit: "stretch",
    keep: [f],
    done: () => (f.position.z = -0.2),
  });
  const w = Math.abs(Math.cos(ry)) > 0.5;
  ob(x, z, w ? 3 : 0.6, w ? 0.6 : 3, up);
  {
    const wid = w ? (Math.cos(ry) > 0 ? "N" : "S") : Math.sin(ry) > 0 ? "W" : "E",
      lat = w ? x : z;
    SH.push([wid, lat - 1.5, lat + 1.5, y, y + 3.4]);
  }
};
const sofa = (x, z, ry, c, w, y) => {
  const g = new THREE.Group();
  [
    [w, 0.5, 1.1, 0, 0.45, 0],
    [w, 0.9, 0.3, 0, 0.95, -0.4],
    [0.3, 0.8, 1.1, -w / 2, 0.5, 0],
    [0.3, 0.8, 1.1, w / 2, 0.5, 0],
  ].forEach((a) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(a[0], a[1], a[2]), E(c));
    m.position.set(a[3], a[4], a[5]);
    g.add(m);
  });
  g.position.set(x, y || 0, z);
  g.rotation.y = ry;
  scene.add(g);
  // Φαρδύς καναπές ή πολυθρόνα, ανάλογα με το πλάτος. Το w + 0.3 είναι το πλάτος μαζί με τα μπράτσα.
  useModel(g, w > 2 ? "sofa.glb" : "armchair.glb", [w + 0.3, 1.4, 1.1]);
};
// Η υφή απλώνεται ανάλογα με το μέγεθος κάθε πλευράς ενός κουτιού (tile = πλάτος μιας επανάληψης).
const boxUV = (m, tile) => {
  const p = m.geometry.parameters,
    uv = m.geometry.attributes.uv,
    f = [
      [p.depth, p.height],
      [p.depth, p.height],
      [p.width, p.depth],
      [p.width, p.depth],
      [p.width, p.height],
      [p.width, p.height],
    ];
  for (let i = 0; i < uv.count; i++) {
    const d = f[(i / 4) | 0];
    uv.setXY(i, (uv.getX(i) * d[0]) / tile, (uv.getY(i) * d[1]) / tile);
  }
  return m;
};
// dark: ο πίνακας μένει σκοτεινός (για τον πίνακα με τα μάτια) και αλλάζει μόνο η κορνίζα.
const frame = (x, y, z, ry, c, dark) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 0.08), E(0x6a5018)));
  const q = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.1),
    new THREE.MeshBasicMaterial({ color: c }),
  );
  q.position.z = 0.05;
  g.add(q);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  scene.add(g);
  useModel(g, "picture_frame.glb", [1.7, 1.3, 0.08], {
    base: -0.65,
    fit: "stretch",
    keep: dark ? [q] : [],
    // Κάθε πίνακας παίρνει τη δική του σκούρα απόχρωση, για να μη φαίνονται όλοι ίδιοι.
    done: () =>
      g.children[g.children.length - 1].traverse((o) => {
        if (o.isMesh) o.castShadow = false; // κολλημένο στον τοίχο: η σκιά του δεν φαίνεται
        if (o.isMesh && /canvas/.test(o.material.name)) {
          o.material = o.material.clone();
          o.material.color.set(c).lerp(new THREE.Color(0xffffff), 0.55);
        }
      }),
  });
};
const flat = (r, c, x, y, z, sx, sz, op) => {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 24),
    new THREE.MeshBasicMaterial({ color: c, transparent: !!op, opacity: op || 1 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.scale.set(sx || 1, sz || 1, 1);
  scene.add(m);
};
// τζάκι
useTex(boxUV(box(5, 3, 1.2, 0x3a2c28, 0, 1.5, -34.4), 2.2).material, "brick", 1, 1, 1.25);
box(2.2, 1.6, 0.2, 0x050303, 0, 0.95, -33.75);
box(5.6, 0.25, 1.5, 0x2b190f, 0, 3.1, -34.3);
ob(0, -34, 5, 1.5);
// Φωτιά: ζωγραφιστή φλόγα σε τρία επίπεδα που τρεμοπαίζουν, πάνω σε κούτσουρα.
const flameT = (() => {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d");
  for (let i = 0; i < 9; i++) {
    const cx = 14 + i * 12.5 + Math.random() * 6,
      h = 60 + Math.random() * 60,
      w = 13 + Math.random() * 9,
      g = x.createLinearGradient(0, 128, 0, 128 - h);
    g.addColorStop(0, "rgba(255,244,200,.95)");
    g.addColorStop(0.3, "rgba(255,170,50,.85)");
    g.addColorStop(0.75, "rgba(230,70,10,.45)");
    g.addColorStop(1, "rgba(160,20,0,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(cx - w, 128);
    x.quadraticCurveTo(cx - w * 0.9, 128 - h * 0.5, cx + (Math.random() - 0.5) * 8, 128 - h);
    x.quadraticCurveTo(cx + w * 0.9, 128 - h * 0.5, cx + w, 128);
    x.fill();
  }
  return new THREE.CanvasTexture(c);
})();
const fireM = () =>
  new THREE.MeshBasicMaterial({
    map: flameT,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1).translate(0, 0.55, 0), fireM());
fire.position.set(0, 0.2, -33.62);
scene.add(fire);
const FLK = [fire]; // ό,τι τρεμοπαίζει: [mesh, …]
[
  [-0.25, -33.56, 0.8, 0.9],
  [0.3, -33.59, 0.7, 0.75],
].forEach((a) => {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9).translate(0, 0.45, 0), fireM());
  f.position.set(a[0], 0.2, a[1]);
  f.scale.set(a[2], a[3], 1);
  scene.add(f);
  FLK.push(f);
});
[
  [-0.35, 0.22, -33.55, 0.25],
  [0.3, 0.22, -33.58, -0.3],
  [0, 0.38, -33.57, 0.05],
].forEach((a) => {
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.1, 8), M(0x1a0f08));
  l.rotation.z = Math.PI / 2;
  l.rotation.y = a[3];
  l.position.set(a[0], a[1], a[2]);
  scene.add(l);
});
// Κερί με φλόγα. Δεν προσθέτει φως: είναι φωτεινό σχήμα δίπλα σε φως που υπάρχει ήδη.
const candle = (x, y, z, h) => {
  const b = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.13, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.8, roughness: 0.35 }),
  );
  b.position.set(x, y + 0.04, z);
  scene.add(b);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, h, 8), M(0xf2e8d0));
  w.position.set(x, y + 0.08 + h / 2, z);
  scene.add(w);
  const f = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.05, 0),
    new THREE.MeshBasicMaterial({ color: 0xffc866 }),
  );
  f.scale.set(1, 1.9, 1);
  f.position.set(x, y + 0.08 + h, z);
  scene.add(f);
  FLK.push(f);
  return f;
};
[-2.3, -1.9, 1.9, 2.3].forEach((x, i) => candle(x, 3.225, -33.85, i % 3 ? 0.34 : 0.48));
const fl = new THREE.PointLight(0xff7a30, 1.2, 24);
fl.position.set(0, 1.3, -32.5);
scene.add(fl);
[-1.6, 0, 1.6].forEach((x, i) =>
  box(0.3, 0.5, 0.1, [0xd02030, 0x1f9a4a, 0xf2f2f2][i], x, 2.75, -33.65),
);
// ράφια, πίνακες, καναπέδες, τραπεζαρία
shelf(-9, 0, -34.6, 0);
shelf(11.6, 0, -34.6, 0);
shelf(-14.6, 0, -23.3, Math.PI / 2); // μετακινήθηκε για να χωρέσει η σκάλα του τοίχου στο z = -20
shelf(-14.6, 0, -27, Math.PI / 2);
shelf(14.6, 0, -16.4, -Math.PI / 2); // μετακινήθηκε για να χωρέσει η σκάλα του τοίχου στο z = -20
shelf(14.6, 0, -27, -Math.PI / 2);
frame(14.85, 2.4, -23, -Math.PI / 2, 0x201a10);
frame(-14.85, 2.4, -24, Math.PI / 2, 0x1a1020);
shelf(-14.6, 0, -5, Math.PI / 2);
shelf(-14.6, 0, -1.2, Math.PI / 2);
shelf(14.6, 0, 0, -Math.PI / 2);
shelf(14.6, 0, 3.6, -Math.PI / 2);
frame(-4.5, 2.4, -34.85, 0, 0x2a1018);
frame(4.5, 2.4, -34.85, 0, 0x10202a, true);
frame(14.85, 2.4, -6, -Math.PI / 2, 0x201a10);
frame(-14.85, 2.4, 5.5, Math.PI / 2, 0x1a1020);
[-0.3, 0.3].forEach((dx) => {
  const e = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe040 }),
  );
  e.position.set(4.5 + dx, 2.5, -34.78);
  scene.add(e);
});
sofa(-3.5, -29, Math.PI, 0x6a1a22, 3);
ob(-3.5, -29, 3.3, 1.2, false, 1.4);
sofa(3.5, -30, Math.PI, 0x2a3a5a, 1.2);
ob(3.5, -30, 1.5, 1.2, false, 1.4);
box(1.6, 0.5, 0.8, 0x2b190f, -3.5, 0.25, -31.2);
ob(-3.5, -31.2, 1.6, 0.8, false, 0.5);
box(5, 0.9, 1.6, 0x3a2214, 8, 0.45, -3);
ob(8, -3, 5, 1.6, false, 0.9);
[6, 8, 10].forEach((x) => {
  box(0.6, 0.9, 0.6, 0x2b190f, x, 0.45, -4.4);
  box(0.6, 0.9, 0.6, 0x2b190f, x, 0.45, -1.6);
});
[7, 9].forEach((x) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 8), M(0xf2e8d0));
  c.position.set(x, 1.1, -3);
  scene.add(c);
  const f = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb040 }),
  );
  f.position.set(x, 1.36, -3);
  scene.add(f);
});
const cl = new THREE.PointLight(0xffaa55, 0.8, 12);
cl.position.set(8, 1.6, -3);
scene.add(cl);
const clockB = box(0.9, 3.4, 0.7, 0x3a2214, 13.8, 1.7, -33.8);
ob(13.8, -33.8, 0.9, 0.7);
SH.push(["E", -34.3, -33.3, 0, 3.4]);
SH.push(["N", -2.8, 2.8, 0, 3.3]);
{
  const cf = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 20),
    new THREE.MeshBasicMaterial({ color: 0xe8dcc0 }),
  );
  cf.position.set(13.8, 2.8, -33.43);
  scene.add(cf);
  // Το ρολόι-μοντέλο τεντώνεται στο ύψος του κουτιού (3.4), γιατί ο παίκτης σκαρφαλώνει ως εκεί.
  const cg = new THREE.Group();
  cg.position.set(13.8, 0, -33.8);
  scene.add(cg);
  useModel(cg, "grandfather_clock.glb", [1.1, 3.4, 0.8], {
    fit: "stretch",
    done: () => {
      clockB.visible = cf.visible = false;
      cg.traverse((o) => o.isMesh && (o.castShadow = false)); // στη γωνία, δίπλα στον τοίχο
    },
  });
}
flat(6.2, 0x3a2c20, TX, 0.02, TZ);
[
  [-3, -4, 0.7],
  [2, -5, 0.5],
  [5, -7, 0.9],
  [-9, -8, 0.6],
  [12, -9, 0.5],
  [13.4, -10, 0.4],
  [-1, 2, 0.6],
].forEach((a) => flat(a[2], 0x3a0505, a[0], 0.025, a[1], 1.3, 0.8, 0.85));
// γιρλάντα, δοκάρια, πολυέλαιος
box(27.5, 0.16, 0.16, 0x1f6a3a, 1.25, IY + 0.98, 8.1);
for (let i = 0; i < 30; i++) {
  const b = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 6, 6),
    new THREE.MeshBasicMaterial({ color: [0xff3b5c, 0xffd23f, 0x2f8bff, 0x2fd16a][i % 4] }),
  );
  b.position.set(-14.5 + i, IY + 0.9, 8.1);
  if ((b.position.x > RG[0] && b.position.x < RG[1]) || b.position.x < -12.6) continue;
  scene.add(b);
}
for (let i = -2; i <= 2; i++) box(0.5, 0.5, 50, 0x20120c, i * 7, H - 0.3, -10);
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 6, 24), E(0x2b190f));
ring.rotation.x = Math.PI / 2;
ring.position.set(7, H - 2.3, -8);
const chOld = [ring, box(0.05, 2.3, 0.05, 0x2b190f, 7, H - 1.15, -8)];
scene.add(ring);
for (let i = 0; i < 6; i++) {
  const f = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffc060 }),
  );
  f.position.set(Math.cos(i * 1.047) * 1.3 + 7, H - 2.15, Math.sin(i * 1.047) * 1.3 - 8);
  scene.add(f);
  chOld.push(f);
}
// Πολυέλαιος-μοντέλο, κρεμασμένος από το ταβάνι στη θέση του παλιού δαχτυλιδιού.
// Τα «κεριά» του φωτίζουν μόνα τους (emissive) και σβήνουν μαζί με το φως chand.
let chGlow = null;
{
  const cg = new THREE.Group();
  cg.position.set(7, H - 4.3, -8);
  scene.add(cg);
  useModel(cg, "chandelier.glb", [3.2, 4.3, 3.2], {
    done: () => {
      chOld.forEach((o) => (o.visible = false));
      cg.traverse((o) => {
        if (o.isMesh) o.castShadow = false; // ψηλά στο ταβάνι: δεν αξίζει το κόστος της σκιάς
        if (o.isMesh && /glass/.test(o.material.name)) {
          chGlow = o.material;
          chGlow.emissive = new THREE.Color(0xffb866);
          chGlow.transparent = false;
        }
      });
    },
  });
}
// Χαλί μπροστά στο τζάκι: σκούρο πλαίσιο και από πάνω το ύφασμα. Δεν έχει σύγκρουση.
{
  const edge = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 7.1),
    new THREE.MeshStandardMaterial({ color: 0x2a0d0c, roughness: 0.95 }),
  );
  edge.rotation.x = -Math.PI / 2;
  edge.position.set(0, 0.03, -29.6);
  scene.add(edge);
  const rm = new THREE.MeshStandardMaterial({
    color: 0x5a1418,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 6.3), rm);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.04, -29.6);
  rug.receiveShadow = true;
  scene.add(rug);
  useTex(rm, "rug", 4.5, 2.6, 0.42);
}
// Απλίκες με κεριά στους πλαϊνούς τοίχους. Μόνο οι δύο μπροστινές έχουν δικό τους αδύναμο φως.
const SCL = [];
[
  [-14.8, -15.5, 1],
  [14.8, -15.5, 1],
  [-14.8, -31.2, 0],
  [14.8, -31.2, 0],
].forEach((a) => {
  const s = a[0] < 0 ? 1 : -1,
    br = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.06, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.8, roughness: 0.35 }),
    );
  br.position.set(a[0] + s * 0.17, 3.0, a[1]);
  scene.add(br);
  [-0.17, 0.17].forEach((dz) => candle(a[0] + s * 0.24, 3.03, a[1] + dz, 0.3));
  if (a[2]) {
    const l = new THREE.PointLight(0xffb060, 0.55, 10, 1.4);
    l.position.set(a[0] + s * 0.9, 3.5, a[1]);
    scene.add(l);
    SCL.push(l);
  }
});
// Ένα αόρατο mesh που ζωγραφίζεται σε κάθε καρέ και κινεί φλόγες, πολυέλαιο και απλίκες.
// Έτσι το τρεμόπαιγμα ζει εδώ και όχι μέσα στον κύριο βρόχο.
{
  const drv = new THREE.Mesh(
    new THREE.PlaneGeometry(0.01, 0.01),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  drv.frustumCulled = false;
  drv.onBeforeRender = () => {
    const t = performance.now() / 1000,
      on = chand.intensity > 0; // ο βρόχος μηδενίζει το chand όταν κόβεται το ρεύμα
    FLK.forEach((f, i) => {
      const k = 1 + Math.sin(t * (7 + (i % 5)) + i * 1.7) * 0.12 + Math.sin(t * 23 + i) * 0.05;
      if (i < 3) f.scale.y = (i ? 0.8 : 1) * k;
      else f.scale.set(1 + (k - 1) * 0.5, 1.9 * k, 1 + (k - 1) * 0.5);
    });
    if (chGlow) chGlow.emissiveIntensity = on ? 1.1 + Math.sin(t * 9) * 0.08 : 0;
    SCL.forEach((l, i) => (l.intensity = on ? 0.55 + Math.sin(t * 8 + i * 2) * 0.06 : 0));
  };
  scene.add(drv);
}
// δεύτερος όροφος
shelf(-8, IY, 14.6, Math.PI, true);
shelf(8, IY, 14.6, Math.PI, true);
box(1.6, 0.8, 0.9, 0x4a2e1e, -10, IY + 0.4, 12);
ob(-10, 12, 1.6, 0.9, true, 0.8);
box(1.2, 0.8, 1.2, 0x3a2214, 8, IY + 0.4, 12.6);
ob(8, 12.6, 1.2, 1.2, true, 0.8);
const lampS = new THREE.Mesh(
  new THREE.SphereGeometry(0.2, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0xffc070 }),
);
lampS.position.set(8, IY + 1, 12.6);
scene.add(lampS);
const ul = new THREE.PointLight(0xffb060, 0.8, 12);
ul.position.set(8, IY + 1.2, 12.6);
scene.add(ul);
sofa(-4, 13.6, Math.PI, 0x2a3a5a, 1.3, IY);
ob(-4, 13.6, 1.5, 1.2, true, 1.4);
const urug = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), E(0x5a1a1f));
urug.rotation.x = -Math.PI / 2;
urug.position.set(0, IY + 0.02, 11);
scene.add(urug);
// πόρτα και διάδρομος στον δεύτερο όροφο
const WC = 0x3a2620;
box(0.3, H, 45.6, WC, 15.15, H / 2, -12.2);
box(0.3, H, 2.6, WC, 15.15, H / 2, 13.7);
box(0.3, H - IY - 2.4, 1.8, WC, 15.15, (H + IY + 2.4) / 2, DZ);
box(0.3, IY, 1.8, WC, 15.15, IY / 2, DZ);
[-0.95, 0.95].forEach((d) => box(0.16, 2.45, 0.16, 0x2b190f, 14.97, IY + 1.22, DZ + d));
box(0.18, 0.16, 2.02, 0x2b190f, 14.965, IY + 2.46, DZ); // λίγο πιο χοντρό από τους παραστάτες, για να μην τρεμοπαίζει η ένωση
const dg = new THREE.Group();
dg.position.set(14.95, IY, DZ + 0.95);
dg.rotation.y = 1.45;
const dl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 1.8), E(0x3a2214));
dl.position.set(0, 1.18, -0.9);
dg.add(dl);
const kn2 = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 8, 6),
  new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }),
);
kn2.position.set(0.07, 1.1, -1.6);
dg.add(kn2);
scene.add(dg);
const clen = CX1 - 15,
  ccx = (15 + CX1) / 2;
box(clen, 0.3, CW, 0x4a2e1e, ccx, IY - 0.15, DZ);
box(clen - 2, 0.02, 1.2, 0x6a1a22, ccx, IY + 0.01, DZ);
box(clen, 0.3, CW, 0x20120c, ccx, IY + 3.15, DZ);
const gw = (z, gs) => {
  let a = 15;
  gs.forEach((g) => {
    box(g - 0.55 - a, 3.3, 0.3, 0x4a3228, (a + g - 0.55) / 2, IY + 1.5, z);
    box(1.1, 1.1, 0.3, 0x4a3228, g, IY + 2.75, z);
    a = g + 0.55;
  });
  box(CX1 - a, 3.3, 0.3, 0x4a3228, (a + CX1) / 2, IY + 1.5, z);
};
gw(CZ0 - 0.15, [19, 28]);
gw(CZ1 + 0.15, [24, 33]);
box(0.3, 3.3, CW + 0.6, 0x4a3228, CX1 + 0.15, IY + 1.5, DZ);
const wn = (z, gs) => {
  let a = 15;
  gs.forEach((g) => {
    const w = g - 0.6 - a;
    if (w > 0) box(w, 1, 0.06, 0x2a1810, (a + g - 0.6) / 2, IY + 0.5, z);
    a = g + 0.6;
  });
  box(CX1 - a, 1, 0.06, 0x2a1810, (a + CX1) / 2, IY + 0.5, z);
};
wn(CZ0 + 0.03, [19, 28]);
wn(CZ1 - 0.03, [24, 33]);
[].forEach((x) => {
  box(1, 2.2, 0.08, 0x2a1a10, x, IY + 1.1, CZ0 + 0.06);
  const k = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }),
  );
  k.position.set(x + 0.35, IY + 1.1, CZ0 + 0.12);
  scene.add(k);
});
[23, 34].forEach((x) => {
  box(1, 2.2, 0.08, 0x2a1a10, x, IY + 1.1, CZ1 - 0.06);
  const k = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }),
  );
  k.position.set(x + 0.35, IY + 1.1, CZ1 - 0.12);
  scene.add(k);
});
frame(24, IY + 1.7, CZ0 + 0.06, 0, 0x2a1018);
frame(33, IY + 1.7, CZ0 + 0.06, 0, 0x10202a);
frame(20, IY + 1.7, CZ1 - 0.06, Math.PI, 0x201a10);
frame(29, IY + 1.7, CZ1 - 0.06, Math.PI, 0x1a1020);
box(0.08, 2.3, 1.2, 0x2a1a10, CX1 - 0.06, IY + 1.15, DZ);
[0.5, -0.5, 0].forEach((a, i) => {
  const pl = box(0.06, 0.22, 1.7, 0x5a3a22, CX1 - 0.1, IY + 1.15 + (i === 2 ? 0.5 : 0), DZ);
  pl.rotation.x = a;
});
const cr1 = new THREE.PointLight(0xffa860, 0.6, 16);
cr1.position.set(27, IY + 2.4, DZ);
scene.add(cr1);
[19, 24, 29, 34].forEach((x) => {
  [CZ0 + 0.12, CZ1 - 0.12].forEach((z) => {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffc070 }),
    );
    b.position.set(x, IY + 2.2, z);
    scene.add(b);
  });
});
// δεύτερο, πιο στενό πάτωμα (εξώστης) αριστερά στον δεύτερο όροφο
const MZ0 = -6.5,
  MX1 = -12.5,
  MW = 15 + MX1,
  MLen = 8 - MZ0,
  MCz = (8 + MZ0) / 2;
box(MW, 0.3, MLen, 0x5a3a26, -15 + MW / 2, IY - 0.15, MCz);
box(0.2, 0.5, MLen, 0x3a2216, MX1, IY - 0.55, MCz);
box(1.2, 0.02, MLen - 1, 0x6a1a22, -13.75, IY + 0.01, MCz);
box(0.08, 0.06, MLen, 0x2b190f, MX1, IY + 0.9, MCz);
box(MW, 0.06, 0.08, 0x2b190f, -15 + MW / 2, IY + 0.9, MZ0);
for (let z = MZ0 + 0.25; z < 8; z += 0.5) box(0.05, 0.9, 0.05, 0x2b190f, MX1, IY + 0.45, z);
for (let x = -14.75; x < MX1; x += 0.5) box(0.05, 0.9, 0.05, 0x2b190f, x, IY + 0.45, MZ0);
[7.7, 3, -1.5, -6.2].forEach((z) => {
  box(0.28, IY - 0.3, 0.28, 0x3a2216, MX1 + 0.14, (IY - 0.3) / 2, z);
  ob(MX1 + 0.14, z, 0.28, 0.28);
});
shelf(-14.6, IY, 3, Math.PI / 2, true);
shelf(-14.6, IY, -2.5, Math.PI / 2, true);
[-5, 0, 5].forEach((z) => {
  const w = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1.8),
    new THREE.MeshBasicMaterial({ color: 0x2a4a80 }),
  );
  w.position.set(-14.9, IY + 2.2, z);
  w.rotation.y = Math.PI / 2;
  scene.add(w);
});
