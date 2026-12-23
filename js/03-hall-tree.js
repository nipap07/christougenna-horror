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
  // ---- Τα πέντε ενθύμια ----
  // Μικρά αντικείμενα με ιστορία, πάνω στα χαρτόκουτά τους: κορνίζα, αρκουδάκι, ρολόι τσέπης, ημερολόγιο,
  // χιονόμπαλα. Η εικόνα τους μπαίνει και στις θήκες της οθόνης (GUIDE.gift, js/13b-guide.js).
  const pict = (w, h, draw) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      draw(c.getContext("2d"), w, h);
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 4;
      return t;
    },
    std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: deep(c), roughness: r, metalness: m || 0 }, o)),
    gold = std(0xd8a441, 0.34, 0.85),
    dark = std(0x3a2314, 0.62),
    add = (g, geo, mt, x, y, z, rx, ry, rz) => {
      const o = new THREE.Mesh(geo, mt);
      o.position.set(x || 0, y || 0, z || 0);
      o.rotation.set(rx || 0, ry || 0, rz || 0);
      g.add(o);
      return o;
    },
    box = (x, y, z) => new THREE.BoxGeometry(x, y, z),
    ball = (r) => new THREE.SphereGeometry(r, 18, 14),
    cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 28);
  const KEEPSAKE = [
    // κορνίζα με παλιά φωτογραφία: ένας μεγάλος και ένα παιδί μπροστά στο δέντρο, με σπασμένο τζάμι
    (g) => {
      const ph = pict(256, 192, (x, w, h) => {
        const bg = x.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, w * 0.62);
        bg.addColorStop(0, "#d9c096");
        bg.addColorStop(1, "#6d4f2e");
        x.fillStyle = bg;
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#4b3620";
        x.beginPath();
        x.moveTo(190, 26);
        x.lineTo(232, 150);
        x.lineTo(148, 150);
        x.fill();
        const man = (X, k) => {
          x.fillStyle = "#2c1d10";
          x.beginPath();
          x.arc(X, 150 - 96 * k, 15 * k, 0, 7);
          x.fill();
          x.beginPath();
          x.moveTo(X - 26 * k, 160);
          x.quadraticCurveTo(X - 30 * k, 150 - 74 * k, X, 150 - 80 * k);
          x.quadraticCurveTo(X + 30 * k, 150 - 74 * k, X + 26 * k, 160);
          x.fill();
        };
        man(82, 1.12);
        man(128, 0.66);
        x.strokeStyle = "rgba(255,255,255,.75)";
        x.lineWidth = 1.6;
        [[0, 60], [60, 192], [256, 40], [200, 192], [130, 0]].forEach((p) => {
          x.beginPath();
          x.moveTo(112, 84);
          x.lineTo((112 + p[0]) / 2 + 9, (84 + p[1]) / 2 - 7);
          x.lineTo(p[0], p[1]);
          x.stroke();
        });
      });
      const f = new THREE.Group();
      add(f, box(0.5, 0.38, 0.02), std(0xffffff, 0.35, 0, { map: ph }), 0, 0.23, 0);
      [0.02, 0.44].forEach((y) => add(f, box(0.6, 0.06, 0.05), gold, 0, y, 0.005));
      [-0.27, 0.27].forEach((x) => add(f, box(0.06, 0.48, 0.05), gold, x, 0.23, 0.005));
      add(f, box(0.06, 0.4, 0.02), dark, 0, 0.17, -0.1, 0.5);
      f.rotation.x = -0.2;
      g.add(f);
    },
    // αρκουδάκι: φθαρμένη γούνα, κόκκινος φιόγκος, ένα κουμπί για μάτι και μια ραφή στη θέση του άλλου
    (g) => {
      const fur = std(0xffffff, 1, 0, {
          map: pict(128, 128, (x, w, h) => {
            x.fillStyle = "#8f6236";
            x.fillRect(0, 0, w, h);
            for (let i = 0; i < 2600; i++) {
              x.fillStyle = Math.random() < 0.5 ? "rgba(58,34,14,.3)" : "rgba(208,160,104,.24)";
              x.fillRect(Math.random() * w, Math.random() * h, 1.2, 3.4);
            }
          }),
        }),
        pad = std(0xd9b98c, 0.95),
        ink = std(0x0c0a0a, 0.2),
        red = std(0x9c1420, 0.6);
      const b = (r, mt, x, y, z, sy) => {
        const o = add(g, ball(r), mt, x, y, z);
        if (sy) o.scale.y = sy;
      };
      b(0.185, fur, 0, 0.19, 0, 1.08);
      b(0.12, pad, 0, 0.18, 0.095, 1.05);
      b(0.15, fur, 0, 0.48, 0.01);
      [-1, 1].forEach((q) => {
        b(0.058, fur, q * 0.115, 0.6, 0);
        b(0.036, pad, q * 0.115, 0.6, 0.032);
        b(0.075, fur, q * 0.2, 0.25, 0.06, 1.35);
        b(0.088, fur, q * 0.12, 0.07, 0.16);
        b(0.05, pad, q * 0.125, 0.075, 0.215);
        add(g, new THREE.ConeGeometry(0.055, 0.11, 10), red, q * 0.07, 0.345, 0.135, 0, 0, q * 1.57);
      });
      b(0.024, red, 0, 0.345, 0.15);
      b(0.068, pad, 0, 0.445, 0.115);
      b(0.022, ink, 0, 0.472, 0.178);
      b(0.022, ink, -0.058, 0.52, 0.135);
      [0.7, -0.7].forEach((r) => add(g, box(0.055, 0.009, 0.01), ink, 0.058, 0.52, 0.142, 0, 0.35, r));
    },
    // ρολόι τσέπης, σταματημένο πέντε λεπτά πριν τα μεσάνυχτα
    (g) => {
      const face = pict(256, 256, (x) => {
        x.fillStyle = "#efe4c8";
        x.fillRect(0, 0, 256, 256);
        x.translate(128, 128);
        x.fillStyle = x.strokeStyle = "#1d140c";
        for (let i = 0; i < 60; i++) {
          x.save();
          x.rotate((i * Math.PI) / 30);
          x.fillRect(-1, -118, 2, i % 5 ? 6 : 12);
          x.restore();
        }
        x.font = "bold 25px Georgia, serif";
        x.textAlign = "center";
        x.textBaseline = "middle";
        ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => x.fillText(n, Math.sin((i * Math.PI) / 6) * 90, -Math.cos((i * Math.PI) / 6) * 90));
        const hand = (a, l, w) => {
          x.save();
          x.rotate(a);
          x.beginPath();
          x.moveTo(-w, 14);
          x.lineTo(0, -l);
          x.lineTo(w, 14);
          x.fill();
          x.restore();
        };
        hand(-0.04, 54, 6);
        hand(-0.52, 84, 4.5);
      });
      const w = new THREE.Group();
      add(w, cyl(0.2, 0.2, 0.06), gold, 0, 0, 0, Math.PI / 2);
      add(w, new THREE.TorusGeometry(0.2, 0.022, 10, 36), gold, 0, 0, 0.026);
      add(w, new THREE.CircleGeometry(0.186, 36), std(0xffffff, 0.3, 0, { map: face }), 0, 0, 0.033);
      add(w, cyl(0.026, 0.034, 0.06, 12), gold, 0, 0.24, 0);
      add(w, new THREE.TorusGeometry(0.045, 0.01, 8, 20), gold, 0, 0.3, 0);
      w.position.set(0, 0.22, 0);
      w.rotation.x = -0.22;
      g.add(w);
      // η αλυσίδα πέφτει μπροστά
      for (let i = 0; i < 13; i++) {
        const t = i / 12;
        add(g, new THREE.TorusGeometry(0.024, 0.0065, 6, 12), gold, 0.03 + t * 0.26, Math.max(0.02, 0.5 - Math.sin(t * 1.9) * 0.52), -0.06 + t * 0.3, i % 2 ? 1.2 : 0.2, i, 0);
      }
    },
    // ημερολόγιο: τριμμένο δέρμα, κιτρινισμένες σελίδες, λουρί με πόρπη, πάνω σε ένα παλιό βιβλίο
    (g) => {
      const hide = std(0xffffff, 0.72, 0, {
          map: pict(256, 256, (x, w, h) => {
            x.fillStyle = "#5a2417";
            x.fillRect(0, 0, w, h);
            for (let i = 0; i < 700; i++) {
              x.fillStyle = Math.random() < 0.55 ? "rgba(20,6,2,.16)" : "rgba(190,110,70,.12)";
              const r = 2 + Math.random() * 12;
              x.beginPath();
              x.ellipse(Math.random() * w, Math.random() * h, r, r * 0.4, Math.random() * 3, 0, 7);
              x.fill();
            }
            x.strokeStyle = "#c79a4a";
            x.lineWidth = 3;
            x.strokeRect(20, 20, w - 40, h - 40);
          }),
        }),
        page = std(0xffffff, 0.95, 0, {
          map: pict(64, 64, (x) => {
            x.fillStyle = "#d8c49a";
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = "rgba(90,64,30,.45)";
            for (let y = 1; y < 64; y += 3) x.fillRect(0, y, 64, 1);
          }),
        }),
        book = (y, mt, w, h, d, ry) => {
          const o = new THREE.Group();
          [0, h].forEach((q) => add(o, box(w, 0.022, d), mt, 0, q, 0));
          add(o, box(0.022, h + 0.02, d), mt, -w / 2 + 0.011, h / 2, 0);
          add(o, box(w - 0.05, h - 0.02, d - 0.04), page, 0.004, h / 2, 0);
          o.position.y = y;
          o.rotation.y = ry;
          g.add(o);
          return o;
        };
      book(0.012, std(0x24402c, 0.8), 0.46, 0.09, 0.34, 0.35);
      const d = book(0.135, hide, 0.42, 0.12, 0.31, -0.25);
      add(d, box(0.05, 0.155, 0.325), dark, 0.11, 0.06, 0);
      add(d, box(0.075, 0.012, 0.075), gold, 0.11, 0.142, 0.06);
      add(d, box(0.02, 0.008, 0.2), std(0x9c1420, 0.6), -0.02, 0.05, 0.2, 0.7);
    },
    // χιονόμπαλα: το σπίτι του Στρατηγού μέσα στο χιόνι
    (g) => {
      const snow = std(0xf2f6ff, 0.9),
        wall = std(0x5a3a2a, 0.9),
        win = new THREE.MeshBasicMaterial({ color: 0xffb040 });
      add(g, cyl(0.2, 0.24, 0.07), dark, 0, 0.035, 0);
      add(g, cyl(0.185, 0.195, 0.06), gold, 0, 0.095, 0);
      const c = 0.31;
      add(g, new THREE.SphereGeometry(0.19, 24, 12, 0, 6.3, Math.PI * 0.62, Math.PI * 0.38), snow, 0, c, 0);
      add(g, cyl(0.176, 0.176, 0.01), snow, 0, c - 0.072, 0);
      add(g, box(0.15, 0.11, 0.1), wall, -0.02, c - 0.015, 0);
      add(g, new THREE.ConeGeometry(0.125, 0.09, 4), snow, -0.02, c + 0.085, 0, 0, Math.PI / 4);
      [-0.055, 0.015].forEach((x) => add(g, box(0.026, 0.034, 0.004), win, x, c - 0.005, 0.052));
      add(g, new THREE.ConeGeometry(0.04, 0.12, 9), std(0x1f4a30, 0.9), 0.1, c - 0.01, 0.05);
      add(g, ball(0.215), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false }), 0, c, 0);
      const shine = new THREE.MeshBasicMaterial({ color: 0xdfeaff });
      add(g, new THREE.TorusGeometry(0.205, 0.0045, 6, 20, 1.15), shine, 0, c, 0.05, 0, -0.25, 1.75);
      add(g, new THREE.TorusGeometry(0.205, 0.0035, 6, 14, 0.5), shine, 0, c, 0.05, 0, 0.25, -0.75);
    },
  ];
  gifts.forEach((g, i) => {
    while (g.children.length) g.remove(g.children[0]);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), CB[i % 5]));
    const m = new THREE.Group();
    KEEPSAKE[i](m);
    m.position.y = 0.25;
    m.scale.setScalar(1.12);
    g.add(m);
  });
  tree.userData.keep = new Set(tree.children);
}
