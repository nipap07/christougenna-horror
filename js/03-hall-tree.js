// αίθουσα
const IY = 4.2,
  box = (w, h, d, c, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), E(c));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
// Κουτί που παίρνει υφή (ξύλο, σανίδες, ταπετσαρία) μόλις οριστούν τα υλικά στο js/11-corridor-postfx.js.
const SKINQ = [],
  sbox = (key, ...a) => {
    const m = box(...a);
    SKINQ.push([m, key]);
    return m;
  };
const ZN = -35;
const brT = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#1a1410";
  x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++)
    for (let k = 0; k < 9; k++) {
      const bx = k * 32 - (r % 2) * 16,
        v = (60 + Math.random() * 50) | 0;
      x.fillStyle = "rgb(" + (v + 25) + "," + (v + 8) + "," + v + ")";
      x.fillRect(bx + 1.5, r * 16 + 1.5, 29, 13);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(15, 6);
  t.anisotropy = 8;
  return t;
})();
const WM = new THREE.MeshStandardMaterial({
  color: 0xcfc0b0,
  map: brT,
  bumpMap: brT,
  bumpScale: 3,
  roughness: 0.9,
});
useTex(WM, "wall", 10, 4.3, [0.92, 1.12, 1.2]);
// Ταβάνι: δικό του υλικό, για να πάρει άλλη υφή από τους τοίχους.
const CM = WM.clone();
useTex(CM, "ceiling", 10, 16, 1.5);
const wallP = (w, h, x, y, z, ry, rx, mat) => {
  const g = new THREE.PlaneGeometry(w, h);
  // Η υφή απλώνεται ανάλογα με το μέγεθος του τοίχου, ώστε να μην τεντώνει στους μικρούς.
  const uv = g.attributes.uv,
    ku = w / 30,
    kv = h / (mat ? 50 : H);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ku, uv.getY(i) * kv);
  const m = new THREE.Mesh(g, mat || WM);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  if (rx) m.rotation.x = rx;
  scene.add(m);
};
wallP(23.45, H, -3.275, H / 2, ZN, 0);
wallP(5.45, H, 12.275, H / 2, ZN, 0);
wallP(1.1, H - 2.3, 9, 2.3 + (H - 2.3) / 2, ZN, 0);
wallP(30, H, 0, H / 2, 15, Math.PI);
wallP(26.05, H, -15, H / 2, -21.975, Math.PI / 2);
wallP(22.05, H, -15, H / 2, 3.975, Math.PI / 2);
wallP(1.9, H - 3.2, -15, 3.2 + (H - 3.2) / 2, -8, Math.PI / 2);
wallP(30, 50, 0, H, -10, 0, Math.PI / 2, CM);
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 50),
  (() => {
    const w = woodTex();
    const fm = new THREE.MeshStandardMaterial({
      map: w,
      bumpMap: w,
      bumpScale: 2.4,
      roughness: 0.62,
    });
    useTex(fm, "floor", 7, 11.5);
    return fm;
  })(),
);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0.01, -10);
scene.add(floor);
const DZ = 11.5,
  CW = 3,
  CX1 = 38,
  CZ0 = DZ - CW / 2,
  CZ1 = DZ + CW / 2;
const TX = 0,
  TZ = -20,
  RG = [100, 101];
const TIERS = [];
for (let i = 0; i < 12; i++)
  TIERS.push({ i, b: 0.5 + i * 0.88, h: 2.9 - 0.1 * i, R: 4.2 - 0.33 * i });
function rcAt(y) {
  let r = 0.45;
  TIERS.forEach((t) => {
    if (y < t.b) {
      if (t.i === 0) r = Math.max(r, t.R);
    } else if (y <= t.b + t.h) r = Math.max(r, t.R * (1 - (y - t.b) / t.h));
  });
  return r + 0.55;
}
const BE = TZ + rcAt(IY) + 0.4;
function needleTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#123a24";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    x.strokeStyle =
      "hsl(" + ((120 + Math.random() * 25) | 0) + ",45%," + ((14 + Math.random() * 20) | 0) + "%)";
    x.lineWidth = 1 + Math.random();
    const px = Math.random() * 256,
      py = Math.random() * 256,
      a = Math.random() * 6.28;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 3);
  return t;
}
const NM = new THREE.MeshStandardMaterial({
  map: needleTex(),
  roughness: 0.95,
  side: THREE.DoubleSide,
  emissive: 0x0f4a24,
  emissiveIntensity: 0.35,
});
sbox("hFloor", 30, 0.3, 7, 0x5a3a26, 0, IY - 0.15, 11.5);
sbox("hWall", 30, IY - 0.3, 0.3, 0x3a2216, 0, (IY - 0.3) / 2, 8);
box(27.5, 0.06, 0.08, 0x2b190f, 1.25, IY + 0.9, 8);
for (let x = -12.25; x < 15; x += 0.5) {
  if (x > RG[0] && x < RG[1]) continue;
  box(0.05, 0.9, 0.05, 0x2b190f, x, IY + 0.45, 8);
}
const D = [
  [-15, -8],
  [15, -10],
];
D.forEach((d, i) => {
  if (i) box(0.2, 3.2, 1.8, 0x24150c, d[0] * 0.995, 1.6, d[1]);
});
// Παράθυρα: τζάμι με νύχτα, δάσος και πάγο στις άκρες, μέσα σε ξύλινο κούφωμα με καΐτια και περβάζι.
const WINT = (() => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const x = c.getContext("2d"),
    R = Math.random;
  let g = x.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, "#0a1630");
  g.addColorStop(0.62, "#29477c");
  g.addColorStop(1, "#6d8dbd");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 384);
  g = x.createRadialGradient(178, 92, 4, 178, 92, 120);
  g.addColorStop(0, "rgba(225,238,255,.95)");
  g.addColorStop(0.1, "rgba(180,205,245,.5)");
  g.addColorStop(1, "rgba(120,160,230,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 384);
  // δύο σειρές έλατα στο βάθος
  [["#3b5684", 250, 60], ["#0c1626", 300, 95]].forEach(([col, y, h]) => {
    x.fillStyle = col;
    for (let i = -1; i < 12; i++) {
      const px = i * 24 + R() * 16,
        hh = h * (0.7 + R() * 0.7);
      for (let k = 0; k < 4; k++) {
        const w = (hh * 0.34 * (k + 1.4)) / 4,
          t = y - hh + (hh * k) / 4.4;
        x.beginPath();
        x.moveTo(px, t);
        x.lineTo(px + w, t + hh * 0.36);
        x.lineTo(px - w, t + hh * 0.36);
        x.fill();
      }
    }
    x.fillRect(0, y, 256, 384 - y);
  });
  // πάγος στις άκρες του τζαμιού
  for (let i = 0; i < 1500; i++) {
    const e = Math.pow(R(), 2.6),
      side = (R() * 4) | 0,
      px = side === 0 ? e * 70 : side === 1 ? 256 - e * 70 : R() * 256,
      py = side === 2 ? e * 60 : side === 3 ? 384 - e * 95 : R() * 384;
    x.strokeStyle = "rgba(215,232,255," + (0.05 + R() * 0.2) + ")";
    x.lineWidth = 0.6 + R();
    x.beginPath();
    x.moveTo(px, py);
    const a = R() * 6.3,
      l = 4 + R() * 12;
    x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
})();
const WINM = new THREE.MeshBasicMaterial({ map: WINT, color: 0xb8c4d8 }),
  WINF = E(0x2b190f);
function nightWindow(x, y, z, ry, w, h) {
  const g = new THREE.Group(),
    add = (a, b, c, px, py, pz) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), WINF);
      o.position.set(px, py, pz);
      g.add(o);
    };
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), WINM));
  [-1, 1].forEach((s) => {
    add(0.1, h + 0.2, 0.14, s * (w / 2 + 0.05), 0, 0.03);
    add(w + 0.2, 0.1, 0.14, 0, s * (h / 2 + 0.05), 0.03);
  });
  add(0.05, h, 0.06, 0, 0, 0.02);
  for (let k = 1; k < 3; k++) add(w, 0.04, 0.06, 0, -h / 2 + (h * k) / 3, 0.02);
  add(w + 0.36, 0.07, 0.26, 0, -h / 2 - 0.12, 0.09);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  scene.add(g);
}
for (let i = 0; i < 6; i++) if (i !== 4) nightWindow(-14.9, 2.4, -33 + i * 7, Math.PI / 2, 1.2, 1.8);
[-30, -24, -18].forEach((z) => nightWindow(14.9, 2.4, z, -Math.PI / 2, 1.2, 1.8));
[-30, -22, -14, -6, 2].forEach((z) =>
  [-1, 1].forEach((sx) => nightWindow(sx * 14.9, IY + 5.5, z, (-sx * Math.PI) / 2, 1.4, 2.4)),
);
// δέντρο
const tree = new THREE.Group();
tree.position.set(TX, 0, TZ);
scene.add(tree);
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.48, 12.2, 12), E(0x4a3220));
trunk.position.y = 6.1;
tree.add(trunk);
TIERS.forEach((t, i) => {
  [1, 0.8].forEach((k, j) => {
    const g = new THREE.ConeGeometry(t.R * k, t.h, 32, 1, false),
      pp = g.attributes.position;
    for (let v = 0; v < pp.count; v++) {
      if (pp.getY(v) < -t.h / 2 + 0.01) {
        const x0 = pp.getX(v),
          z0 = pp.getZ(v),
          a = Math.atan2(z0, x0),
          f = 1 + 0.1 * Math.sin(a * 7 + i * 2 + j) + 0.06 * Math.sin(a * 13 + i);
        pp.setX(v, x0 * f);
        pp.setZ(v, z0 * f);
        pp.setY(v, pp.getY(v) - 0.6 * (f - 1));
      }
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, NM);
    m.position.y = t.b + t.h / 2 - (j ? 0.25 : 0);
    m.rotation.y = j * 0.6 + i;
    tree.add(m);
  });
});
const OM = [0xc8102e, 0xd4af37, 0x1d4ed8, 0xc0c0c8, 0x0f8a4a].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: 0.22 }),
  ),
  BG = new THREE.SphereGeometry(0.1, 10, 8);
for (let i = 0; i < TIERS.length - 2; i++) {
  const t = TIERS[i],
    n = i < 6 ? 9 : 5;
  for (let k = 0; k < n; k++) {
    const y = t.b + t.h * (0.08 + Math.random() * 0.45),
      r = t.R * (1 - (y - t.b) / t.h) * 0.98 + 0.06,
      a = Math.random() * 6.28,
      b = new THREE.Mesh(BG, OM[(i + k) % 5]);
    b.scale.setScalar((0.17 - i * 0.009) / 0.1);
    b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    tree.add(b);
  }
}
const LM2 = [0xff4040, 0xffd060, 0x60a0ff, 0x60ff90].map(
    (c) => new THREE.MeshBasicMaterial({ color: c }),
  ),
  LG = new THREE.SphereGeometry(0.05, 6, 5);
for (let i = 0; i < 260; i++) {
  const u = i / 260,
    y = 0.9 + u * 10.2,
    r = rcAt(y) - 0.45,
    a = u * 60,
    l = new THREE.Mesh(LG, LM2[i % 4]);
  l.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
  tree.add(l);
}
[
  [0xd4af37, 0],
  [0xd8d8e0, 2],
].forEach(([c, o]) => {
  const pts = [];
  for (let i = 0; i <= 200; i++) {
    const u = i / 200,
      y = 1 + u * 10,
      r = rcAt(y) - 0.35,
      a = u * 24 + o;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  tree.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.035, 5),
      new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: 0.3 }),
    ),
  );
});
const sh = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const rr = i % 2 ? 0.17 : 0.4,
    a = (i * Math.PI) / 5 + Math.PI / 2;
  (i ? sh.lineTo : sh.moveTo).call(sh, Math.cos(a) * rr, Math.sin(a) * rr);
}
sh.closePath();
const sg2 = new THREE.ExtrudeGeometry(sh, {
  depth: 0.1,
  bevelEnabled: true,
  bevelSize: 0.02,
  bevelThickness: 0.02,
});
sg2.translate(0, 0, -0.05);
const sm = new THREE.MeshStandardMaterial({
  color: 0xffd24a,
  emissive: 0xffb020,
  emissiveIntensity: 1.3,
  metalness: 0.5,
  roughness: 0.3,
});
const star = new THREE.Group(),
  s1 = new THREE.Mesh(sg2, sm),
  s2 = new THREE.Mesh(sg2, sm);
s2.rotation.y = Math.PI / 2;
star.add(s1, s2);
star.position.y = 12.1;
tree.add(star);
const sl = new THREE.PointLight(0xffc060, 0.6, 9);
sl.position.y = 12;
tree.add(sl);
[
  [1.2, 3.5],
  [4.3, 8],
].forEach(([a, y]) => {
  const L = new THREE.PointLight(0xffb878, 0.7, 13);
  L.position.set(Math.cos(a) * 5.2, y, Math.sin(a) * 5.2);
  tree.add(L);
});
const tl = new THREE.PointLight(0xffd8a0, 0.8, 16);
tl.position.y = 12.6;
tree.add(tl);
const gifts = [0xff3b5c, 0x2f8bff, 0xffd23f, 0x2fd16a, 0xc05cff].map((c, i) => {
  const a = i * 1.256 + 0.4,
    g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.7), M(c)));
  const r = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.57, 0.12), M(0xf4e8c0));
  g.add(r);
  g.position.set(TX + Math.cos(a) * 3.35, 0.28, TZ + Math.sin(a) * 3.35);
  scene.add(g);
  return g;
});

{
  tree.children.slice().forEach((c) => {
    if (!c.isLight) tree.remove(c);
  });
  const cv2 = document.createElement("canvas");
  cv2.width = 128;
  cv2.height = 128;
  {
    const k = cv2.getContext("2d");
    k.fillStyle = "#8d6b45";
    k.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) {
      k.fillStyle =
        "rgba(" +
        (Math.random() < 0.5 ? "60,40,20" : "190,150,100") +
        "," +
        (0.05 + Math.random() * 0.12) +
        ")";
      k.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1);
    }
    k.fillStyle = "rgba(220,200,150,.55)";
    k.fillRect(0, 56, 128, 16);
    k.fillStyle = "#efe6cf";
    k.fillRect(14, 14, 40, 26);
    k.fillStyle = "#6a5a40";
    for (let i = 0; i < 3; i++) k.fillRect(18, 20 + i * 6, 30 - i * 6, 2);
  }
  const ct = new THREE.CanvasTexture(cv2);
  ct.encoding = THREE.sRGBEncoding;
  const CB = [0xffffff, 0xe6d2b4, 0xc9ae88, 0xf0dfc4, 0xb89c78].map(
    (c) => new THREE.MeshStandardMaterial({ map: ct, color: c, roughness: 0.95 }),
  );

  const IM = [0xb03a2e, 0x2e6db0, 0xd4a72c, 0x3a8a4a, 0x7a4aa0, 0xcfcfcf].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }),
  );
  for (let l = 0; l < 13; l++)
    [1, 0.6, 0.2].forEach((RF) => {
      const y = 0.55 + l * 0.88,
        r0 = Math.max(0.2, rcAt(y) - 0.55 - 0.45),
        r = r0 * RF;
      if (RF < 1 && r0 < 0.7) return;
      const n = r < 0.6 ? 1 : Math.max(4, Math.floor((2 * Math.PI * r) / 1.25));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283 + l * 0.5 + Math.random() * 0.2,
          w = 0.95 + Math.random() * 0.45,
          h = 0.8 + Math.random() * 0.2,
          d = 0.95 + Math.random() * 0.4,
          b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), CB[(l + k) % 5]);
        b.position.set(Math.cos(a) * r, y + h / 2 - 0.4, Math.sin(a) * r);
        b.rotation.y = -a + (Math.random() - 0.5) * 0.35;
        b.rotation.z = (Math.random() - 0.5) * 0.06;
        tree.add(b);
        if (RF === 1 && Math.random() < 0.4) {
          const it = Math.floor(Math.random() * 4),
            px = Math.cos(a) * r * 1.0,
            pz = Math.sin(a) * r * 1.0,
            py = y + h - 0.4 + 0.02;
          let m;
          if (it === 0) {
            m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.04), IM[1]);
            m.position.set(px, py + 0.15, pz);
            m.rotation.set(-0.5, -a, 0);
          } else if (it === 1) {
            m = new THREE.Group();
            const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), IM[2]),
              b2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), IM[2]);
            b2.position.y = 0.22;
            m.add(b1, b2);
            [-1, 1].forEach((q) => {
              const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), IM[2]);
              e.position.set(q * 0.08, 0.32, 0);
              m.add(e);
            });
            m.position.set(px, py + 0.17, pz);
          } else if (it === 2) {
            m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 14), IM[5]);
            m.rotation.x = Math.PI / 2;
            m.position.set(px, py + 0.2, pz);
            m.rotation.y = -a;
          } else {
            m = new THREE.Group();
            [0, 1, 2].forEach((q) => {
              const bk = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.24), IM[(q * 2) % 5]);
              bk.position.y = q * 0.075;
              bk.rotation.y = q * 0.4;
              m.add(bk);
            });
            m.position.set(px, py + 0.04, pz);
          }
          tree.add(m);
        }
      }
    });
  const lt = new THREE.Group(),
    sh = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.4, 14, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xe8d8a8,
        side: THREE.DoubleSide,
        emissive: 0x8a6a20,
        emissiveIntensity: 0.6,
      }),
    ),
    bl = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 }),
    );
  sh.position.y = 0.2;
  bl.position.y = 0.05;
  lt.add(sh, bl);
  lt.position.y = 11.9;
  tree.add(lt);
  gifts.forEach((g, i) => {
    while (g.children.length) g.remove(g.children[0]);
    const bx = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), CB[i % 5]);
    g.add(bx);
    [
      [0, 0.4],
      [1, 0.34],
      [2, 0.34],
      [3, 0.4],
      [1, 0.38],
    ]
      .slice(i, i + 1)
      .forEach(() => {});
    const q = i % 5;
    let m;
    if (q === 0) {
      m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.04), IM[1]);
      m.position.set(0, 0.42, 0);
      m.rotation.x = -0.6;
    } else if (q === 1) {
      // το αρκουδάκι: σώμα, κεφάλι, αυτιά, μουσούδα, χέρια και πόδια
      m = new THREE.Group();
      const part = (r, x, y, z, mt) => {
        const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mt || IM[2]);
        o.position.set(x, y, z);
        m.add(o);
      };
      part(0.19, 0, 0.19, 0);
      part(0.14, 0, 0.46, 0);
      part(0.055, -0.11, 0.58, 0);
      part(0.055, 0.11, 0.58, 0);
      part(0.06, 0, 0.43, 0.11, IM[5]);
      part(0.075, -0.2, 0.26, 0.04);
      part(0.075, 0.2, 0.26, 0.04);
      part(0.085, -0.11, 0.05, 0.12);
      part(0.085, 0.11, 0.05, 0.12);
      m.position.set(0, 0.25, 0);
    } else if (q === 2) {
      m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 14), IM[5]);
      m.rotation.x = Math.PI / 2;
      m.position.set(0, 0.5, 0);
    } else if (q === 3) {
      m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.22), IM[3]);
      m.position.set(0, 0.31, 0);
    } else {
      m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.2), IM[4]);
      m.position.set(0, 0.35, 0);
    }
    g.add(m);
  });
  tree.userData.keep = new Set(tree.children);
}
