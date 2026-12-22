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
skinMat("hWall", "wall", 3, 1.7, 0x3a2a24);
skinMat("hFloor", "floor", 4.3, 1, 0x2a1a12);
skinMat("hCeil", "ceiling", 3, 1.5, 0x140c0a);
// Τα μικρά δωμάτια του πάνω ορόφου: παλιά ταπετσαρία.
skinMat("rWall", "room_wall", 3, 1.25, 0x3a2a22);
// Φυλακή: κρύα πέτρα και μπετόν.  Εργοστάσιο: τούβλο και σκούρο μπετόν.
skinMat("pWall", "prison_wall", 2.6, 1.2, 0x3a3530);
skinMat("pFloor", "prison_floor", 4, 1, 0x241c16);
skinMat("pCeil", "prison_floor", 4, 0.6, 0x14100c);
skinMat("fWall", "factory_wall", 2.2, 1.2, 0x2a2c30);
skinMat("fFloor", "factory_floor", 3, 1.3, 0x1a1a1c);
skinMat("fCeil", "factory_floor", 3, 0.8, 0x101012);
const HALL = { on: false, o: 0, figs: [], ls: [], tc: 0, said: false, end: false };
{
  const W = 0x3a2a24;
  skin(box(60, 0.3, 8, 0x2a1a12, -45, -0.15, -8), "hFloor");
  box(58, 0.03, 1.7, 0x8a0f18, -45, 0.015, -8);
  [-0.9, 0.9].forEach((z) => box(58, 0.035, 0.06, 0xd9b25a, -45, 0.02, -8 + z));
  skin(box(60, 0.3, 8, 0x140c0a, -45, 6.15, -8), "hCeil");
  skin(box(60, 6, 0.3, W, -45, 3, -12.15), "hWall");
  skin(box(60, 6, 0.3, W, -45, 3, -3.85), "hWall");
  skin(box(0.3, 6, 8.6, W, -75.15, 3, -8), "hWall");
  skin(box(0.3, 6, 3.1, W, -15.15, 3, -10.45), "hWall");
  skin(box(0.3, 6, 3.1, W, -15.15, 3, -5.55), "hWall");
  skin(box(0.3, 2.8, 1.9, W, -15.15, 4.6, -8), "hWall");
  [-26, -47, -68].forEach((x) => {
    const l = new THREE.PointLight(0xff1a14, 1.8, 30);
    l.position.set(x, 4.8, -8);
    scene.add(l);
    HALL.ls.push(l);
  });
  const NC = [
    { u: 0x1d2c52, g: 0xd4af37, b: 0xb3202a, h: 0 },
    { u: 0x24365f, g: 0xd4af37, b: 0xb3202a, h: 0 },
    { u: 0x162244, g: 0xc99a2e, b: 0xb3202a, h: 0 },
  ];
  const PM3 = (c, r) =>
      new THREE.MeshStandardMaterial({
        color: dim(c),
        roughness: r || 0.4,
        bumpMap: nzT,
        bumpScale: 0.3,
      }),
    gB = new THREE.BoxGeometry(1, 1, 1),
    gS = new THREE.SphereGeometry(1, 16, 12),
    gCy = new THREE.CylinderGeometry(1, 1, 1, 16),
    gCo = new THREE.ConeGeometry(1, 1, 6);
  const wh = new THREE.MeshBasicMaterial({ color: 0xe9e4d6 }),
    ir = new THREE.MeshBasicMaterial({ color: 0x5aa8e0 }),
    pu = new THREE.MeshBasicMaterial({ color: 0 }),
    dk = new THREE.MeshBasicMaterial({ color: 0x040000 }),
    bld = PM3(0x4a0408, 0.6),
    K = PM3(0x0c0c0c, 0.25),
    F = PM3(0xe3b08c, 0.35),
    NS = PM3(0xd9806f, 0.4),
    RS = PM3(0xe58a80, 0.5);
  const NCS = [];
  function ncAnim(dt) {
    if (dt <= 0) return;
    for (const f of NCS) {
      const p = f.g.position,
        sp0 = Math.hypot(p.x - f.px, p.z - f.pz) / dt,
        sp = sp0 > 10 ? 0 : sp0;
      f.px = p.x;
      f.pz = p.z;
      f.am += (Math.min(1, sp / 1.2) - f.am) * Math.min(1, dt * 8);
      f.ph += dt * Math.min(sp, 4) * 3.4;
      const w = Math.sin(f.ph) * 0.65 * f.am;
      f.l[0].rotation.x = w;
      f.l[1].rotation.x = -w;
      f.k[0].rotation.x = Math.max(0, -Math.cos(f.ph)) * 0.95 * f.am;
      f.k[1].rotation.x = Math.max(0, Math.cos(f.ph)) * 0.95 * f.am;
      if (!f.sal || !f.sal[0].visible) f.a[0].rotation.x = -0.2 - w * 0.7;
      f.a[1].rotation.x = -0.2 + w * 0.7;
    }
  }
  const mkNC = (k, px0, pz0) => {
    const T = NC[k % 3],
      g = new THREE.Group();
    g.position.set(px0, 0, pz0);
    g.scale.setScalar(0.85);
    const mk = (geo, m, x, y, z, sx, sy, sz, pp) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      (pp || g).add(o);
      return o;
    };
    const U = PM3(T.u),
      G = PM3(T.g, 0.3),
      B = PM3(T.b, 0.9),
      WH = PM3(0xf1eee6, 0.8),
      RD = PM3(0xc0161f, 0.7);
    const knees = [],
      legs = [-1, 1].map((sd) => {
        const l = new THREE.Group();
        l.position.set(sd * 0.27, 1.9, 0);
        g.add(l);
        mk(gCy, WH, 0, -0.45, 0, 0.17, 0.45, 0.17, l);
        const kn = new THREE.Group();
        kn.position.y = -0.95;
        l.add(kn);
        mk(gCy, G, 0, 0, 0, 0.2, 0.04, 0.2, kn);
        mk(gCy, WH, 0, -0.45, 0, 0.15, 0.4, 0.15, kn);
        mk(gB, B, 0, -0.87, 0.12, 0.3, 0.18, 0.52, kn);
        mk(gS, K, 0, -0.8, 0.42, 0.1, 0.1, 0.1, kn);
        knees.push(kn);
        return l;
      });
    mk(gB, U, 0, 2.5, 0, 1.15, 1.2, 0.7);
    mk(new THREE.CylinderGeometry(0.55, 0.95, 0.95, 22), WH, 0, 1.75, 0, 1, 1, 1);
    mk(gB, K, 0, 1.95, 0, 1.2, 0.14, 0.75);
    mk(gB, G, 0, 1.95, 0.38, 0.2, 0.12, 0.03);
    for (let i = 0; i < 3; i++) {
      mk(gB, G, 0, 2.3 + i * 0.28, 0.36, 0.85, 0.05, 0.03);
      mk(gS, G, 0.4, 2.3 + i * 0.28, 0.38, 0.05, 0.05, 0.05);
    }
    [-1, 1].forEach((sd) => mk(gB, G, sd * 0.62, 3.05, 0, 0.4, 0.12, 0.6));
    const ar = [-1, 1].map((sd) => {
      const a = new THREE.Group();
      a.position.set(sd * 0.74, 3.0, 0);
      g.add(a);
      mk(gCy, WH, 0, -0.5, 0, 0.14, 0.5, 0.14, a);
      mk(gCy, PM3(0xe8e4dc, 0.7), 0, -1.02, 0, 0.16, 0.1, 0.16, a);
      mk(gS, F, 0, -1.2, 0, 0.17, 0.17, 0.17, a);
      a.rotation.x = -0.2;
      return a;
    });
    mk(gCy, G, 0, -0.5, 0.22, 0.05, 1.3, 0.05, ar[1]);
    mk(gS, F, 0, 3.55, 0, 0.5, 0.62, 0.5);
    mk(gB, NS, 0, 3.5, 0.5, 0.16, 0.3, 0.2);
    [-1, 1].forEach((sd) => {
      mk(gS, wh, sd * 0.2, 3.68, 0.38, 0.13, 0.12, 0.07);
      mk(gS, ir, sd * 0.2, 3.68, 0.43, 0.07, 0.07, 0.04);
      mk(gS, pu, sd * 0.2, 3.68, 0.465, 0.03, 0.03, 0.02);
      mk(gB, K, sd * 0.2, 3.84, 0.42, 0.2, 0.04, 0.04).rotation.z = sd * 0.4;
      mk(gS, RS, sd * 0.3, 3.45, 0.4, 0.11, 0.11, 0.04);
      mk(gS, B, sd * 0.15, 3.34, 0.47, 0.17, 0.07, 0.07).rotation.z = -sd * 0.3;
      mk(gS, B, sd * 0.52, 3.5, 0, 0.15, 0.3, 0.15);
    });
    mk(gS, B, 0, 3.0, 0.38, 0.3, 0.5, 0.22);
    mk(gB, dk, 0, 3.27, 0.43, 0.42, 0.1, 0.08);
    for (let i = -3; i <= 3; i++) mk(gB, wh, i * 0.065, 3.31, 0.47, 0.05, 0.08, 0.03);
    const j = new THREE.Group();
    j.position.set(0, 3.25, 0.15);
    g.add(j);
    mk(gB, F, 0, -0.1, 0.25, 0.5, 0.18, 0.4, j);
    for (let i = -3; i <= 3; i++) mk(gB, wh, i * 0.065, 0, 0.44, 0.05, 0.08, 0.03, j);
    mk(gCy, RD, 0, 4.35, 0, 0.52, 0.4, 0.52);
    mk(gCy, G, 0, 4.0, 0, 0.55, 0.06, 0.55);
    mk(gCy, RD, 0, 4.58, 0, 0.42, 0.05, 0.42);
    mk(gS, G, 0, 4.3, 0.5, 0.1, 0.1, 0.04);
    mk(gCy, K, 0, 3.9, -0.55, 0.07, 1.0, 0.07);
    mk(gS, K, 0, 4.5, -0.5, 0.12, 0.12, 0.12);
    for (let i = 0; i < 7; i++)
      mk(
        gS,
        bld,
        (Math.random() - 0.5) * 0.9,
        2.0 + Math.random() * 1.2,
        0.37,
        0.06 + Math.random() * 0.1,
        0.08 + Math.random() * 0.2,
        0.02,
      );
    [-1, 1].forEach((sd) => mk(gS, bld, sd * 0.18, 3.35, 0.5, 0.03, 0.18, 0.02));
    mk(gB, K, 0.1, 3.75, 0.46, 0.02, 0.25, 0.01).rotation.z = 0.4;
    scene.add(g);
    const o = { g, j, a: ar, l: legs, k: knees, ph: 0, px: px0, pz: pz0, am: 0 };
    NCS.push(o);
    NPCQ.push({ g, nc: o, k });
    return o;
  };
  // Οι τσολιάδες που φεύγουν δεν πετιούνται: κρύβονται και ξαναχρησιμοποιούνται στο επόμενο κυνηγητό.
  const POOL = [];
  HALL.free = (f) => {
    f.g.visible = false;
    f.gd = false;
    POOL.push(f);
  };
  HALL.mk = (k, x, z) => {
    const f = POOL.pop();
    if (!f) return mkNC(k, x, z);
    f.g.position.set(x, 0, z);
    f.g.visible = true;
    return f;
  };
  for (let k = 0; k < 10; k++)
    HALL.figs.push(mkNC(k, -24 - Math.floor(k / 2) * 11, k % 2 ? -4.9 : -11.1));
}
const hdoor = new THREE.Group();
hdoor.position.set(-14.9, 0, -8.95);
{
  const dm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, 1.8), E(0x24150c));
  dm.position.set(0, 1.6, 0.9);
  hdoor.add(dm);
  const kb = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xd4af37 }),
  );
  kb.position.set(0.1, 1.4, 1.55);
  hdoor.add(kb);
}
scene.add(hdoor);
const lamp = new THREE.Mesh(
  new THREE.SphereGeometry(0.3, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0xff2a18 }),
);
lamp.position.set(-14.7, 3.7, -8);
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
  q.addColorStop(0, "rgba(255,255,255,1)");
  q.addColorStop(0.3, "rgba(255,255,255,.4)");
  q.addColorStop(1, "rgba(255,255,255,0)");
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
if (!TOUCH) {
  spot.castShadow = true;
  spot.shadow.mapSize.set(512, 512);
}
let comp = null;
try {
  if (
    !TOUCH &&
    THREE.EffectComposer &&
    THREE.UnrealBloomPass &&
    THREE.RenderPass &&
    THREE.ShaderPass
  ) {
    const ms =
        rend.capabilities.isWebGL2 &&
        rend.extensions.has("EXT_color_buffer_float") &&
        THREE.WebGLMultisampleRenderTarget,
      rt = new (ms || THREE.WebGLRenderTarget)(VW(), VH(), {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      });
    if (ms) rt.samples = 4;
    comp = new THREE.EffectComposer(rend, rt);
    comp.setPixelRatio(rend.getPixelRatio());
    comp.setSize(VW(), VH());
    const rp = new THREE.RenderPass(scene, cam),
      rr = rp.render.bind(rp);
    rp.render = function (...a) {
      rend.toneMapping = THREE.NoToneMapping;
      try {
        rr(...a);
      } finally {
        rend.toneMapping = THREE.ACESFilmicToneMapping;
      }
    };
    comp.addPass(rp);
    comp.addPass(
      // Η εικόνα εδώ είναι HDR πριν το tone mapping: κατώφλι πάνω από 1 σημαίνει ότι λάμπουν
      // μόνο οι πραγματικά φωτεινές πηγές, όχι ολόκληρο το φωτισμένο χιόνι.
      new THREE.UnrealBloomPass(new THREE.Vector2(VW(), VH()), 0.3, 0.5, 1.6),
    );
    comp.addPass(
      new THREE.ShaderPass({
        uniforms: { tDiffuse: { value: null } },
        vertexShader:
          "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "uniform sampler2D tDiffuse;varying vec2 vUv;void main(){gl_FragColor=texture2D(tDiffuse,vUv);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}",
      }),
    );
  }
} catch (e) {
  comp = null;
  rend.toneMapping = THREE.ACESFilmicToneMapping;
}
{
  const d = new THREE.Object3D(),
    nB = TIERS.length * 16,
    br = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.015, 0.04, 1, 5).translate(0, 0.5, 0),
      E(0x3a2818),
      nB,
    ),
    sp = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.09, 0.55, 5).translate(0, 0.27, 0),
      new THREE.MeshStandardMaterial({
        color: 0x1c5a32,
        roughness: 0.9,
        emissive: 0x082a14,
        emissiveIntensity: 0.4,
      }),
      nB * 3,
    );
  let bi = 0,
    si = 0;
  TIERS.forEach((t) => {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.283 + t.i * 0.7 + Math.random() * 0.3,
        y = t.b + t.h * (0.05 + Math.random() * 0.4),
        L = Math.max(0.5, t.R * (1 - (y - t.b) / t.h) * 0.95);
      d.rotation.order = "YZX";
      d.position.set(0, y, 0);
      d.rotation.set(0, a, -(Math.PI / 2 + 0.3));
      d.scale.set(1, L, 1);
      d.updateMatrix();
      br.setMatrixAt(bi++, d.matrix);
      [0.5, 0.75, 1].forEach((u) => {
        d.position.set(
          Math.cos(a) * 0.955 * L * u,
          y - 0.296 * L * u,
          -Math.sin(a) * 0.955 * L * u,
        );
        d.rotation.set(
          (Math.random() - 0.5) * 0.8,
          a + Math.random() * 6,
          -(1.2 + Math.random() * 0.8),
        );
        d.scale.setScalar(0.8 + Math.random() * 0.6);
        d.updateMatrix();
        sp.setMatrixAt(si++, d.matrix);
      });
    }
  });
  br.frustumCulled = sp.frustumCulled = false;
  tree.add(br, sp);
  const sk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 2.7, 0.5, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x8a1020,
      roughness: 0.8,
      side: THREE.DoubleSide,
      bumpMap: nzT,
      bumpScale: 1,
    }),
  );
  sk.position.y = 0.25;
  tree.add(sk);
  const cs = document.createElement("canvas");
  cs.width = 8;
  cs.height = 64;
  {
    const x = cs.getContext("2d");
    for (let i = 0; i < 8; i++) {
      x.fillStyle = i % 2 ? "#f2f2f2" : "#c8102e";
      x.fillRect(0, i * 8, 8, 8);
    }
  }
  const ct = new THREE.CanvasTexture(cs);
  ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
  ct.encoding = THREE.sRGBEncoding;
  const cm = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.35 });
  const pos = () => {
    const i = Math.floor(Math.random() * 9),
      t = TIERS[i],
      y = t.b + t.h * (0.1 + Math.random() * 0.4),
      r = t.R * (1 - (y - t.b) / t.h) + 0.08,
      a = Math.random() * 6.283;
    return [Math.cos(a) * r, y, Math.sin(a) * r, a];
  };
  for (let i = 0; i < 18; i++) {
    const [x, y, z, a] = pos(),
      g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 8), cm));
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 6, 12, Math.PI), cm);
    h.position.set(0.07, 0.175, 0);
    g.add(h);
    g.position.set(x, y, z);
    g.rotation.y = -a;
    tree.add(g);
  }
  const pm = new THREE.MeshStandardMaterial({
    color: 0x4a2e18,
    roughness: 0.9,
    bumpMap: nzT,
    bumpScale: 2,
  });
  for (let i = 0; i < 12; i++) {
    const [x, y, z] = pos(),
      c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), pm);
    c.scale.set(1, 1.5, 1);
    c.position.set(x, y - 0.05, z);
    tree.add(c);
  }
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
    [26.2, 19.1, IY + 0.81, "up"],
  ],
  tx: [
    "From: Peter (workshop worker)<br>Subject: HELP<br><br>The General is acting strange. He walks the halls all night and does not answer when we speak. We need help. Whoever finds this message, please come and save us.",
    "From: Marta (workshop worker)<br>Subject: Do not go there<br><br>I went into a room the General forbade us to enter and evzones chased me. I could have escaped, but my brother stayed behind and dropped a key there.",
    "From: Tobias (workshop worker)<br>Subject: The General<br><br>The General behaves like a psychopath now. It did not start that way. Every year fewer children wrote to him, until the letters stopped. The silence changed him.",
    "Dec 25. We found a strange machine in the attic. Nobody switched it on, and still it moved.",
    "The hall behind the red light is where he keeps everyone who stayed too long. Do not look back.",
    "WORKSHOP LOG. The workers built them to guard the toys. Then the toys started guarding the workers.",
    "From: Tobias (workshop worker)<br>P.S.<br><br>The key the evzones guard opens one more door, a hidden one. Only one worker knows where it is: Alex. Find him.",
  ],
};
NT.tex = (() => {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 160;
  const x = c.getContext("2d");
  x.fillStyle = "#e8c45a";
  x.fillRect(0, 0, 128, 160);
  x.strokeStyle = "rgba(60,30,5,.7)";
  x.lineWidth = 1.5;
  for (let y = 22; y < 150; y += 11) {
    x.beginPath();
    x.moveTo(14, y);
    for (let u = 14; u < 114; u += 8) x.lineTo(u + 4, y + (Math.random() - 0.5) * 4);
    x.stroke();
  }
  x.strokeStyle = "rgba(90,50,10,.5)";
  x.lineWidth = 5;
  x.strokeRect(2, 2, 124, 156);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
})();
NT.pos.forEach((q) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.9),
    new THREE.MeshBasicMaterial({ map: NT.tex, side: THREE.DoubleSide }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(q[0], q[2], q[1]);
  scene.add(m);
  NT.ms.push(m);
});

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
    q.fillStyle = "#d8ffe2";
    q.shadowColor = "#3aff6a";
    q.shadowBlur = 12;
    q.font = "bold 50px Georgia";
    q.textAlign = "center";
    q.fillText("EXIT", 128, 57);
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
