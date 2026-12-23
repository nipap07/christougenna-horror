// Ράχες παλιών βιβλίων: δέρμα σε λίγα σκούρα χρώματα, χρυσές γραμμές, φθορά, κενά και γερμένοι τόμοι.
function bookTex() {
  const c = document.createElement("canvas"),
    S = 1024;
  c.width = c.height = S;
  const x = c.getContext("2d"),
    R = Math.random,
    SKIN = ["#4a1f17", "#5c2a1c", "#3a2a1a", "#27331f", "#1d2b38", "#3d1622", "#6a4a2a", "#241a16", "#50401f", "#7a6548"];
  x.fillStyle = "#0b0705";
  x.fillRect(0, 0, S, S);
  for (let r = 0; r < 5; r++) {
    const y1 = r * 200 + 200;
    let px = 10;
    while (px < S - 14) {
      if (R() < 0.07) {
        px += 18 + R() * 46;
        continue;
      }
      const w = 16 + R() * 34,
        h = 118 + R() * 58,
        lean = R() < 0.1 ? (R() - 0.5) * 0.22 : 0;
      x.save();
      x.translate(px + w / 2, y1);
      x.rotate(lean);
      x.fillStyle = SKIN[(R() * SKIN.length) | 0];
      x.fillRect(-w / 2, -h, w, h);
      // στρογγυλή ράχη: φως στη μέση, σκιά στις άκρες
      const g = x.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, "rgba(0,0,0,.6)");
      g.addColorStop(0.4, "rgba(255,235,200,.16)");
      g.addColorStop(1, "rgba(0,0,0,.65)");
      x.fillStyle = g;
      x.fillRect(-w / 2, -h, w, h);
      if (R() < 0.72) {
        x.fillStyle = "rgba(205,165,85," + (0.35 + R() * 0.4) + ")";
        [0.1, 0.14, 0.82, 0.86].forEach((k) => R() < 0.8 && x.fillRect(-w / 2 + 1, -h + h * k, w - 2, 2));
        if (w > 26 && R() < 0.6) x.fillRect(-w * 0.28, -h * 0.72, w * 0.56, h * 0.16);
      }
      x.fillStyle = "rgba(0,0,0,.35)";
      for (let k = 0; k < 5; k++) x.fillRect(-w / 2 + R() * w, -R() * h, 1 + R() * 2, 4 + R() * 18);
      x.restore();
      px += w + 1 + R() * 2;
    }
    const sh = x.createLinearGradient(0, r * 200 + 12, 0, r * 200 + 70);
    sh.addColorStop(0, "rgba(0,0,0,.85)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = sh;
    x.fillRect(0, r * 200 + 12, S, 60);
    x.fillStyle = "#2a190e";
    x.fillRect(0, y1, S, 12);
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
const BT = bookTex();
const SH = [];
// Χρωματίζει το μοντέλο ενός επίπλου (τα υλικά είναι κοινά, οπότε αλλάζουν μία φορά για όλα τα ίδια).
const tint = (g, c) =>
  g.children[g.children.length - 1].traverse((o) => {
    if (!o.isMesh || o.material.userData.tint) return;
    o.material.userData.tint = 1;
    o.material.color.setHex(c);
  });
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
    done: () => {
      f.position.z = -0.2;
      tint(g, 0x7a5a42);
    },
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
  useModel(g, w > 2 ? "sofa.glb" : "armchair.glb", [w + 0.3, 1.4, 1.1], { done: () => tint(g, 0x8a5a4a) });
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
// Ο πίνακας με τα μάτια: παλιό σκοτεινό πορτρέτο μιας μορφής με κουκούλα (δικό μας σχέδιο).
const portrait = () => {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 280;
  const x = c.getContext("2d"),
    R = Math.random;
  let g = x.createRadialGradient(200, 120, 20, 192, 140, 240);
  g.addColorStop(0, "#4a3a22");
  g.addColorStop(0.5, "#241a10");
  g.addColorStop(1, "#0a0705");
  x.fillStyle = g;
  x.fillRect(0, 0, 384, 280);
  x.fillStyle = "#070505";
  x.beginPath();
  x.moveTo(70, 280);
  x.bezierCurveTo(92, 206, 130, 196, 146, 176);
  x.bezierCurveTo(120, 108, 150, 46, 192, 40);
  x.bezierCurveTo(236, 46, 264, 108, 238, 176);
  x.bezierCurveTo(254, 196, 292, 206, 314, 280);
  x.fill();
  g = x.createRadialGradient(192, 118, 4, 192, 118, 54);
  g.addColorStop(0, "#3a2c20");
  g.addColorStop(1, "rgba(12,8,6,0)");
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(192, 118, 34, 50, 0, 0, 6.3);
  x.fill();
  for (let i = 0; i < 260; i++) {
    x.strokeStyle = "rgba(" + (R() < 0.5 ? "0,0,0," : "150,120,70,") + (0.05 + R() * 0.1) + ")";
    x.beginPath();
    const px = R() * 384,
      py = R() * 280;
    x.moveTo(px, py);
    x.lineTo(px + (R() - 0.5) * 26, py + (R() - 0.5) * 26);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
};
// dark: ο πίνακας μένει σκοτεινός (για τον πίνακα με τα μάτια) και αλλάζει μόνο η κορνίζα.
const frame = (x, y, z, ry, c, dark) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 0.08), E(0x6a5018)));
  const q = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.1),
    dark ? portrait() : new THREE.MeshBasicMaterial({ color: c }),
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
  return g;
};
// Ξεραμένο αίμα: μια ακανόνιστη κηλίδα με πιτσιλιές και συρσίματα, τρία διαφορετικά σχέδια.
const BLOODM = [0, 1, 2].map((k) => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d"),
    R = Math.random,
    dot = (px, py, r, a) => {
      x.fillStyle = "rgba(" + ((26 + R() * 40) | 0) + ",3,4," + a + ")";
      x.beginPath();
      x.ellipse(px, py, r, r * (0.7 + R() * 0.3), R() * 3, 0, 6.3);
      x.fill();
    };
  for (let i = 0; i < 46; i++) {
    const a = R() * 6.28,
      d = Math.sqrt(R()) * 44;
    dot(128 + Math.cos(a) * d * 1.2, 128 + Math.sin(a) * d, 12 + R() * 20, 0.55);
  }
  for (let i = 0; i < 70; i++) {
    const a = R() * 6.28,
      d = 58 + Math.pow(R(), 1.6) * 62;
    dot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 0.8 + R() * R() * 6, 0.85);
  }
  if (k) {
    // κάτι σύρθηκε από εδώ
    const g = x.createLinearGradient(128, 0, 256, 0);
    g.addColorStop(0, "rgba(46,4,5,.8)");
    g.addColorStop(1, "rgba(30,2,3,0)");
    x.strokeStyle = g;
    for (let i = 0; i < 9; i++) {
      x.lineWidth = 1.5 + R() * 6;
      x.beginPath();
      x.moveTo(140, 104 + i * 6);
      x.bezierCurveTo(180, 100 + i * 6 + R() * 8, 215, 96 + i * 7, 256, 92 + i * 8 + R() * 6);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: t,
    transparent: true,
    depthWrite: false,
    roughness: 0.58, // σχεδόν στεγνό: πιο λείο γινόταν λευκός καθρέφτης κάτω από τον φακό
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
});
let bloodN = 0;
const blood = (x, z, r, y) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.2, r * 3.2), BLOODM[bloodN++ % 3]);
  m.rotation.set(-Math.PI / 2, 0, x * 1.7 + z);
  m.position.set(x, (y || 0) + 0.024, z);
  scene.add(m);
};
// Τραπέζι με τορνευτά πόδια (καπάκι, ποδιά, τραβέρσα) και καρέκλες με ψηλή πλάτη.
const woodM = (() => {
  // καρυδιά: μακριά νερά κατά μήκος, λίγα σκούρα ρόδια
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const x = c.getContext("2d"),
    R = Math.random;
  x.fillStyle = "#5a3a22";
  x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 420; i++) {
    const y = R() * 256,
      a = R() * 6;
    x.strokeStyle = (R() < 0.6 ? "rgba(28,14,7," : "rgba(150,100,60,") + (0.06 + R() * 0.16) + ")";
    x.lineWidth = 0.5 + R() * 1.6;
    x.beginPath();
    for (let k = 0; k <= 16; k++) x.lineTo(k * 32, y + Math.sin(k * 0.5 + a) * 3 + Math.sin(k * 0.17 + a * 2) * 6);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, color: 0xd8c8b8, roughness: 0.48 });
})();
// Το ίδιο ξύλο πιο σκούρο, για κάσες, πόρτες και επενδύσεις.
const woodD = woodM.clone();
woodD.color.setHex(0x6e5c50);
woodD.roughness = 0.6;
const wbox = (g, w, h, d, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodM);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
};
const LEGG = {};
const table = (w, h, d, x, y, z) => {
  const g = new THREE.Group(),
    k = h.toFixed(2);
  // το προφίλ του ποδιού: βάση, μέση, φούσκωμα, λαιμός
  const lg = (LEGG[k] =
    LEGG[k] ||
    new THREE.LatheGeometry(
      [[0, 0], [0.055, 0], [0.06, 0.05], [0.035, 0.1], [0.05, 0.3], [0.07, 0.52], [0.045, 0.66], [0.065, 0.72], [0.065, 1]].map(
        (p) => new THREE.Vector2(p[0], p[1] * (h - 0.07)),
      ),
      10,
    ));
  wbox(g, w, 0.07, d, 0, h - 0.035, 0);
  wbox(g, w - 0.3, 0.11, 0.04, 0, h - 0.125, d / 2 - 0.16);
  wbox(g, w - 0.3, 0.11, 0.04, 0, h - 0.125, -d / 2 + 0.16);
  wbox(g, 0.04, 0.11, d - 0.34, w / 2 - 0.16, h - 0.125, 0);
  wbox(g, 0.04, 0.11, d - 0.34, -w / 2 + 0.16, h - 0.125, 0);
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const l = new THREE.Mesh(lg, woodM);
      l.position.set(sx * (w / 2 - 0.16), 0, sz * (d / 2 - 0.16));
      l.castShadow = true;
      g.add(l);
    }),
  );
  g.position.set(x, y, z);
  scene.add(g);
  return g;
};
const chair = (x, z, ry, y) => {
  const g = new THREE.Group();
  wbox(g, 0.5, 0.05, 0.48, 0, 0.48, 0);
  const cu = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.42), E(0x3a0c10));
  cu.position.set(0, 0.52, 0);
  g.add(cu);
  [-1, 1].forEach((s) => {
    wbox(g, 0.05, 0.48, 0.05, s * 0.21, 0.24, 0.2);
    wbox(g, 0.05, 1.2, 0.05, s * 0.21, 0.6, -0.21).rotation.x = -0.05;
    wbox(g, 0.03, 0.03, 0.4, s * 0.21, 0.18, 0);
  });
  wbox(g, 0.42, 0.1, 0.035, 0, 1.12, -0.235);
  wbox(g, 0.42, 0.05, 0.03, 0, 0.68, -0.215);
  [-0.12, 0, 0.12].forEach((q) => wbox(g, 0.045, 0.42, 0.02, q, 0.89, -0.225));
  g.position.set(x, y || 0, z);
  g.rotation.y = ry;
  scene.add(g);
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
// Κερί με φλόγα: μπρούντζινο πιατάκι, λιωμένη άκρη, σταγόνες, φιτίλι, φλόγα σαν σταγόνα. Δεν προσθέτει φως:
// είναι φωτεινό σχήμα δίπλα σε φως που υπάρχει ήδη. Το χρώμα της φλόγας είναι πάνω από το λευκό, ώστε στον πίνακα
// HDR (js/11b-post.js) να φέγγει γύρω της.
const CANDLE = {
  dish: new THREE.LatheGeometry([[0, 0], [0.085, 0], [0.12, 0.022], [0.126, 0.036], [0.114, 0.03], [0.062, 0.014], [0.058, 0.05], [0.05, 0.05], [0.05, 0.02], [0, 0.02]].map((p) => new THREE.Vector2(...p)), 20),
  wax: new THREE.LatheGeometry([[0.05, 0], [0.047, 0.3], [0.045, 0.88], [0.049, 0.955], [0.044, 1], [0.03, 0.985], [0, 0.965]].map((p) => new THREE.Vector2(...p)), 14),
  drip: new THREE.SphereGeometry(0.011, 8, 6).scale(1, 4.4, 1),
  wick: new THREE.CylinderGeometry(0.004, 0.005, 0.04, 6),
  flame: new THREE.LatheGeometry([[0, 0], [0.015, 0.012], [0.024, 0.036], [0.021, 0.062], [0.01, 0.098], [0, 0.135]].map((p) => new THREE.Vector2(...p)), 12),
  brass: new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.8, roughness: 0.35 }),
  waxM: new THREE.MeshStandardMaterial({ color: new THREE.Color(0xd9caa6).convertSRGBToLinear(), roughness: 0.5, emissive: 0x2a1406 }),
  black: new THREE.MeshBasicMaterial({ color: 0x050403 }),
  fire: new THREE.MeshBasicMaterial({ fog: false }),
};
CANDLE.fire.color.setRGB(...(HDR_OK ? [3.6, 1.9, 0.62] : [1, 0.82, 0.45]));
const candle = (x, y, z, h, g, still) => {
  const add = (geo, m, py, dx, dz) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x + (dx || 0), y + py, z + (dz || 0));
    (g || scene).add(o);
    return o;
  };
  add(CANDLE.dish, CANDLE.brass, 0);
  add(CANDLE.wax, CANDLE.waxM, 0.02).scale.y = h;
  [0.6, 2.4, 4.6].forEach((a, i) => add(CANDLE.drip, CANDLE.waxM, 0.02 + h * (0.86 - i * 0.13), Math.cos(a) * 0.046, Math.sin(a) * 0.046));
  add(CANDLE.wick, CANDLE.black, h + 0.02);
  const f = add(CANDLE.flame, CANDLE.fire, h + 0.03);
  if (!still) FLK.push(f);
  return f;
};
[-2.3, -1.9, 1.9, 2.3].forEach((x, i) => candle(x, 3.225, -33.85, i % 3 ? 0.34 : 0.48));
const fl = new THREE.PointLight(0xff7a30, 1.2, 24);
fl.position.set(0, 1.3, -32.5);
scene.add(fl);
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
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb020 }),
  );
  e.scale.set(0.42, 0.3, 0.2);
  e.position.set(4.5 + dx * 0.17, 2.51, -34.78);
  scene.add(e);
});
sofa(-3.5, -29, Math.PI, 0x6a1a22, 3);
ob(-3.5, -29, 3.3, 1.2, false, 1.4);
sofa(3.5, -30, Math.PI, 0x2a3a5a, 1.2);
ob(3.5, -30, 1.5, 1.2, false, 1.4);
table(1.6, 0.5, 0.8, -3.5, 0, -31.2);
ob(-3.5, -31.2, 1.6, 0.8, false, 0.5);
// Φύλλο πόρτας με ταμπλάδες και στις δύο όψεις. along: "z" αν το πλάτος της πόρτας πάει κατά τον άξονα z.
const leaf = (g, w, h, th, x, y, z, along) => {
  const add = (a, b, c, px, py, pz) => {
    const m = along === "z" ? wbox(g, c, b, a, x + pz, y + py, z + px) : wbox(g, a, b, c, x + px, y + py, z + pz);
    return m;
  };
  add(w, h, th, 0, 0, 0);
  const cols = w > 1.4 ? 3 : 2,
    cw = (w - 0.16) / cols;
  [-1, 1].forEach((s) => {
    for (let i = 0; i < cols; i++)
      [
        [0.27, -0.29],
        [0.36, 0.09],
        [0.12, 0.38],
      ].forEach((r) => {
        const px = (i - (cols - 1) / 2) * cw;
        add(cw - 0.1, h * r[0], 0.02, px, h * r[1], s * (th / 2 + 0.008));
        add(cw - 0.22, h * r[0] - 0.12, 0.03, px, h * r[1], s * (th / 2 + 0.016));
      });
  });
};
table(5, 0.9, 1.6, 8, 0, -3);
ob(8, -3, 5, 1.6, false, 0.9);
[6, 8, 10].forEach((x, i) => {
  chair(x, -4.4 - (i === 1 ? 0.25 : 0), 0.08 * (i - 1));
  chair(x, -1.6 + (i === 2 ? 0.2 : 0), Math.PI + (i === 0 ? 0.5 : -0.06 * i)); // μία μένει στραβά, σαν να σηκώθηκε κάποιος βιαστικά
});
candle(7, 0.9, -3, 0.27);
candle(9, 0.9, -3, 0.17);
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
{
  // στρογγυλό φθαρμένο χαλί κάτω από τη στοίβα: ύφασμα, χρυσό σιρίτι και κρόσσια
  const at = (r0, r1, m, y) => {
    const o = new THREE.Mesh(r0 ? new THREE.RingGeometry(r0, r1, 72) : new THREE.CircleGeometry(r1, 72), m);
    o.rotation.x = -Math.PI / 2;
    o.position.set(TX, y, TZ);
    o.receiveShadow = true;
    scene.add(o);
  };
  const cl = new THREE.MeshStandardMaterial({ color: 0x3a1215, roughness: 0.97 }),
    br = new THREE.MeshStandardMaterial({ color: 0x4a3414, roughness: 0.75, metalness: 0.2 });
  at(0, 6.2, cl, 0.02);
  at(5.55, 5.72, br, 0.026);
  at(5.95, 6.2, br, 0.026);
  useTex(cl, "rug", 5, 5, [0.36, 0.3, 0.32]);
}
[
  [-3, -4, 0.7],
  [2, -5, 0.5],
  [5, -7, 0.9],
  [-9, -8, 0.6],
  [12, -9, 0.5],
  [13.4, -10, 0.4],
  [-1, 2, 0.6],
].forEach((a) => blood(a[0], a[1], a[2]));
// κουπαστή με παλιά φωτάκια (τα μισά καμένα), δοκάρια, πολυέλαιος
box(27.5, 0.1, 0.2, 0x2b190f, 1.25, IY + 0.97, 8.03);
{
  const g = new THREE.SphereGeometry(0.045, 8, 6),
    on = new THREE.MeshBasicMaterial({ color: 0xffa040 }),
    off = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.25 });
  for (let i = 0; i < 54; i++) {
    const x = -12.2 + i * 0.5,
      b = new THREE.Mesh(g, (i * 7) % 5 < 2 ? on : off);
    b.position.set(x, IY + 0.84 - Math.abs(Math.sin(i * 0.785)) * 0.07, 8.12);
    scene.add(b);
  }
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
      if (f.userData.flat) f.scale.y = f.userData.flat * k;
      else if (i < 3) f.scale.y = (i ? 0.8 : 1) * k;
      else f.scale.set(1 + (k - 1) * 0.5, 1.1 * k, 1 + (k - 1) * 0.5);
    });
    if (chGlow) chGlow.emissiveIntensity = on ? 1.1 + Math.sin(t * 9) * 0.08 : 0;
    SCL.forEach((l, i) => (l.intensity = on ? 0.55 + Math.sin(t * 8 + i * 2) * 0.06 : 0));
  };
  scene.add(drv);
}
// δεύτερος όροφος
shelf(-8, IY, 14.6, Math.PI, true);
shelf(8, IY, 14.6, Math.PI, true);
table(1.6, 0.8, 0.9, -10, IY, 12);
ob(-10, 12, 1.6, 0.9, true, 0.8);
table(1.2, 0.8, 1.2, 8, IY, 12.6);
ob(8, 12.6, 1.2, 1.2, true, 0.8);
{
  // επιτραπέζια λάμπα: μπρούντζινο πόδι και υφασμάτινο καπέλο που φέγγει από μέσα
  const br = new THREE.MeshStandardMaterial({ color: 0x8a6a2a, metalness: 0.85, roughness: 0.35 }),
    ft = new THREE.Mesh(
      new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.13, 0.03], [0.04, 0.06], [0.03, 0.14], [0.07, 0.22], [0.025, 0.3], [0.02, 0.4]].map((p) => new THREE.Vector2(p[0], p[1])), 14),
      br,
    ),
    hd = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.24, 0.26, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xc89a5a, emissive: 0xffa040, emissiveIntensity: 0.9, roughness: 0.9, side: THREE.DoubleSide }),
    );
  ft.position.set(8, IY + 0.8, 12.6);
  hd.position.set(8, IY + 1.3, 12.6);
  scene.add(ft, hd);
}
const ul = new THREE.PointLight(0xffb060, 0.8, 12);
ul.position.set(8, IY + 1.2, 12.6);
scene.add(ul);
sofa(-4, 13.6, Math.PI, 0x2a3a5a, 1.3, IY);
ob(-4, 13.6, 1.5, 1.2, true, 1.4);
const urug = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), E(0x5a1a1f));
useTex(urug.material, "rug", 2.6, 1.8, 0.42);
urug.receiveShadow = true;
urug.rotation.x = -Math.PI / 2;
urug.position.set(0, IY + 0.02, 11);
scene.add(urug);
// πόρτα και διάδρομος στον δεύτερο όροφο
const WC = 0x3a2620;
sbox("hWall", 0.3, H, 45.6, WC, 15.15, H / 2, -12.2);
sbox("hWall", 0.3, H, 2.6, WC, 15.15, H / 2, 13.7);
sbox("hWall", 0.3, H - IY - 2.4, 1.8, WC, 15.15, (H + IY + 2.4) / 2, DZ);
sbox("hWall", 0.3, IY, 1.8, WC, 15.15, IY / 2, DZ);
[-0.95, 0.95].forEach((d) => box(0.16, 2.45, 0.16, 0x2b190f, 14.97, IY + 1.22, DZ + d));
box(0.18, 0.16, 2.02, 0x2b190f, 14.965, IY + 2.46, DZ); // λίγο πιο χοντρό από τους παραστάτες, για να μην τρεμοπαίζει η ένωση
const dg = new THREE.Group();
dg.position.set(14.95, IY, DZ + 0.95);
dg.rotation.y = 1.45;
leaf(dg, 1.8, 2.35, 0.06, 0, 1.18, -0.9, "z");
const kn2 = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 8, 6),
  new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }),
);
kn2.position.set(0.07, 1.1, -1.6);
dg.add(kn2);
scene.add(dg);
const clen = CX1 - 15,
  ccx = (15 + CX1) / 2;
sbox("hFloor", clen, 0.3, CW, 0x4a2e1e, ccx, IY - 0.15, DZ);
{
  // χαλί-διάδρομος: ίδια πλέξη με τα άλλα χαλιά, με χρυσό σιρίτι στις δύο άκρες
  const r = new THREE.Mesh(new THREE.PlaneGeometry(clen - 2, 1.3), E(0x5a1a1f));
  useTex(r.material, "rug", (clen - 2) / 2.3, 0.57, 0.42);
  r.receiveShadow = true;
  r.rotation.x = -Math.PI / 2;
  r.position.set(ccx, IY + 0.014, DZ);
  scene.add(r);
  const gold = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x8a6a2c).convertSRGBToLinear(), roughness: 0.8 });
  [-0.58, 0.58].forEach((dz) => {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(clen - 2, 0.045), gold);
    e.receiveShadow = true;
    e.rotation.x = -Math.PI / 2;
    e.position.set(ccx, IY + 0.017, DZ + dz);
    scene.add(e);
  });
}
sbox("hCeil", clen, 0.3, CW, 0x20120c, ccx, IY + 3.15, DZ);
const gw = (z, gs) => {
  let a = 15;
  gs.forEach((g) => {
    sbox("rWall", g - 0.55 - a, 3.3, 0.3, 0x4a3228, (a + g - 0.55) / 2, IY + 1.5, z);
    sbox("rWall", 1.1, 1.1, 0.3, 0x4a3228, g, IY + 2.75, z);
    a = g + 0.55;
  });
  sbox("rWall", CX1 - a, 3.3, 0.3, 0x4a3228, (a + CX1) / 2, IY + 1.5, z);
};
gw(CZ0 - 0.15, [19, 28]);
gw(CZ1 + 0.15, [24, 33]);
sbox("rWall", 0.3, 3.3, CW + 0.6, 0x4a3228, CX1 + 0.15, IY + 1.5, DZ);
// Ξύλινη επένδυση ως τη μέση του τοίχου: ταμπλάδες ανάμεσα σε σοβατεπί και κουπαστή.
const wn = (z, gs) => {
  const s = z < DZ ? 1 : -1,
    run = (x0, x1) => {
      const w = x1 - x0,
        c = (x0 + x1) / 2,
        n = Math.max(1, Math.round(w / 0.95)),
        put = (bw, bh, bd, x, y, dz, m) => {
          const o = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m);
          o.position.set(x, IY + y, z + s * dz);
          o.receiveShadow = true;
          scene.add(boxUV(o, 1.3));
        };
      put(w, 1, 0.05, c, 0.5, 0, woodD);
      put(w, 0.14, 0.05, c, 0.07, 0.04, woodD);
      put(w, 0.07, 0.09, c, 1.0, 0.035, woodD);
      for (let i = 0; i < n; i++) {
        const x = x0 + (w * (i + 0.5)) / n;
        put(w / n - 0.2, 0.6, 0.03, x, 0.53, 0.03, woodD);
        put(w / n - 0.34, 0.46, 0.03, x, 0.53, 0.045, woodM);
      }
    };
  let a = 15;
  gs.forEach((g) => {
    if (g - 0.6 > a) run(a, g - 0.6);
    a = g + 0.6;
  });
  run(a, CX1);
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
  leaf(scene, 1, 2.2, 0.08, x, IY + 1.1, CZ1 - 0.06);
  const k = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }),
  );
  k.position.set(x + 0.35, IY + 1.1, CZ1 - 0.12);
  scene.add(k);
});
const ART24 = frame(24, IY + 1.7, CZ0 + 0.06, 0, 0x2a1018); // κρύβει τον πίνακα ρεύματος της τελευταίας νύχτας (js/21)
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
// δεύτερο, πιο στενό πάτωμα (εξώστης) αριστερά στον δεύτερο όροφο
const MZ0 = -6.5,
  MX1 = -12.5,
  MW = 15 + MX1,
  MLen = 8 - MZ0,
  MCz = (8 + MZ0) / 2;
sbox("hFloor", MW, 0.3, MLen, 0x5a3a26, -15 + MW / 2, IY - 0.15, MCz);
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
[-5, 0, 5].forEach((z) => nightWindow(-14.9, IY + 2.2, z, Math.PI / 2, 1.2, 1.8));
