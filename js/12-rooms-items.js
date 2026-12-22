const ROOMS = [
  { x: 19, s: -1 },
  { x: 28, s: -1 },
  { x: 24, s: 1 },
  { x: 33, s: 1 },
].map((r, i) => {
  r.k = i;
  r.open = false;
  r.t = 0;
  const wz = r.s < 0 ? CZ0 : CZ1,
    cz = wz + r.s * 3.5,
    dz = cz + r.s * 2.6;
  skin(box(6.3, 0.3, 7, 0x2a1c14, r.x, IY - 0.15, cz), "hFloor");
  skin(box(6.3, 0.3, 7, 0x1a120e, r.x, IY + 3.3, cz), "hCeil");
  skin(box(0.3, 3.3, 7, 0x3a2a22, r.x - 3, IY + 1.5, cz), "rWall");
  skin(box(0.3, 3.3, 7, 0x3a2a22, r.x + 3, IY + 1.5, cz), "rWall");
  skin(box(6.3, 3.3, 0.3, 0x3a2a22, r.x, IY + 1.5, wz + r.s * 7), "rWall");
  table(1.8, 0.8, 0.9, r.x, IY, dz);
  chair(r.x + 0.1, cz + r.s * 1.7, r.s > 0 ? 0.25 : Math.PI - 0.3, IY);
  const sd = -r.s,
    zc = wz + r.s * 0.15,
    g = new THREE.Group();
  g.position.set(r.x - 0.5, IY, zc);
  const wd = E(0x3a2314),
    pn = E(0x4e2f1b),
    gd = new THREE.MeshStandardMaterial({ color: 0xc9a04a, metalness: 0.8, roughness: 0.3 }),
    mk = (geo, m, x, y, z) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      g.add(o);
      return o;
    };
  mk(new THREE.BoxGeometry(1, 2.2, 0.07), wd, 0.5, 1.1, 0);
  [
    [0.27, 0.58, 0.34, 0.8],
    [0.73, 0.58, 0.34, 0.8],
    [0.27, 1.68, 0.34, 0.6],
    [0.73, 1.68, 0.34, 0.6],
  ].forEach((a) => mk(new THREE.BoxGeometry(a[2], a[3], 0.03), pn, a[0], a[1], sd * 0.045));
  [0.3, 1.1, 1.9].forEach((y) =>
    mk(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), gd, 0.02, y, sd * 0.045),
  );
  mk(new THREE.BoxGeometry(0.14, 0.03, 0.04), gd, 0.8, 1.08, sd * 0.07);
  mk(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), gd, 0.88, 1.08, sd * 0.055).rotation.x =
    Math.PI / 2;
  mk(new THREE.BoxGeometry(0.07, 0.16, 0.012), gd, 0.85, 0.9, sd * 0.05);
  mk(
    new THREE.SphereGeometry(0.012, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0 }),
    0.85,
    0.92,
    sd * 0.058,
  );
  box(0.1, 2.3, 0.4, 0x2a1810, r.x - 0.6, IY + 1.15, zc);
  box(0.1, 2.3, 0.4, 0x2a1810, r.x + 0.6, IY + 1.15, zc);
  box(1.3, 0.12, 0.4, 0x2a1810, r.x, IY + 2.26, zc);
  box(1.1, 0.02, 0.3, 0x1a1008, r.x, IY + 0.01, zc);
  {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 32;
    const x = c.getContext("2d");
    x.fillStyle = "#2a1a10";
    x.fillRect(0, 0, 64, 32);
    x.strokeStyle = "#c9a04a";
    x.lineWidth = 2;
    x.strokeRect(1, 1, 62, 30);
    x.fillStyle = "#e8c870";
    x.font = "bold 22px Georgia";
    x.textAlign = "center";
    x.fillText(String(i + 1), 32, 24);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    const pl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.15),
      new THREE.MeshBasicMaterial({ map: t }),
    );
    pl.position.set(r.x, IY + 2.55, wz - r.s * 0.02);
    if (r.s > 0) pl.rotation.y = Math.PI;
    scene.add(pl);
  }
  scene.add(g);
  r.g = g;
  return r;
});
const roomL = new THREE.PointLight(0xffa860, 0, 12);
scene.add(roomL);
const KEYS = {
  has: [0, 0, 0, 0, 0],
  ms: [],
  pos: [
    [-13.6, -33.5, 0.35, "down"],
    [-13.8, -2, IY + 0.35, "up"],
    [-47, -11.3, 0.35, "down"],
    [0, -8, 9.8, "pipe"],
    [0, -18.4, 8.9, "tree"],
  ],
  tx: ["Fireplace key", "Balcony key", "Hall key", "Pipe key", "Workshop key"],
};
KEYS.pos.forEach((q) => {
  const g = new THREE.Group(),
    m = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  [
    [new THREE.TorusGeometry(0.07, 0.022, 8, 14), 0, 0.2],
    [new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), 0, 0],
    [new THREE.BoxGeometry(0.08, 0.03, 0.02), 0.05, -0.12],
    [new THREE.BoxGeometry(0.06, 0.03, 0.02), 0.04, -0.04],
  ].forEach((a) => {
    const o = new THREE.Mesh(a[0], m);
    o.position.set(a[1], a[2], 0);
    g.add(o);
  });
  const big = q[3] === "pipe" ? 1.6 : 3;
  g.scale.setScalar(big);
  g.position.set(q[0], q[2] + (q[3] === "pipe" ? 0 : 0.7), q[1]);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: GLOW,
      color: 0xffc830,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  sp.scale.set(0.9, 0.9, 1);
  g.add(sp);
  if (q[3] !== "pipe") {
    const bm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 6, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffc830,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    bm.position.set(q[0], q[2] + 3, q[1]);
    scene.add(bm);
    g.userData.b = bm;
  }
  scene.add(g);
  KEYS.ms.push(g);
});
const FL = [];
{
  const pm = new THREE.MeshStandardMaterial({ color: 0x2a2018, metalness: 0.7, roughness: 0.4 }),
    cm = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6 }),
    gp = new THREE.CylinderGeometry(0.04, 0.06, 1.5, 8),
    gc = new THREE.CylinderGeometry(0.025, 0.025, 0.16, 6),
    fm = new THREE.SpriteMaterial({
      map: GLOW,
      color: 0xffa030,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    });
  [-13.6, 13.6].forEach((cx) =>
    [-30, -22, -14, -6, 2].forEach((cz) => {
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      const p = new THREE.Mesh(gp, pm);
      p.position.y = 0.75;
      g.add(p);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), pm);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 1.5;
      g.add(bar);
      for (let k = -2; k <= 2; k++) {
        const c = new THREE.Mesh(gc, cm);
        c.position.set(k * 0.2, 1.6, 0);
        g.add(c);
        const f = new THREE.Sprite(fm);
        f.position.set(k * 0.2, 1.76, 0);
        f.scale.set(0.22, 0.3, 1);
        g.add(f);
        FL.push(f);
      }
      scene.add(g);
    }),
  );
}
{
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#2a1810";
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = "#1a0e08";
  x.fillRect(10, 10, 108, 108);
  x.strokeStyle = "#4a2c1a";
  x.lineWidth = 4;
  x.strokeRect(2, 2, 124, 124);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 16);
  t.encoding = THREE.sRGBEncoding;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 50),
    new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 3, roughness: 0.8 }),
  );
  // Αυτό είναι το ταβάνι που φαίνεται από την αίθουσα: παίρνει τα ξύλινα φατνώματα.
  useTex(m.material, "ceiling", 10, 16, 1.5);
  m.rotation.x = Math.PI / 2;
  m.position.set(0, H - 0.03, -10);
  scene.add(m);
}
// Ακτίνες φεγγαριού: μπαίνουν από τα ψηλά ανατολικά παράθυρα, κόβουν τη σκόνη και αφήνουν στο πάτωμα το
// σχήμα του τζαμιού. Όλες μαζί είναι δύο σχήματα (δέσμες και φως στο πάτωμα), χωρίς καμία πραγματική λάμπα.
{
  const D = MOON_DIR.clone().negate(),
    W = 1.4,
    HH = 2.4,
    Y0 = IY + 5.5,
    pos = [],
    uv = [],
    nor = [],
    fp = [],
    fuv = [],
    P = (z, y) => new THREE.Vector3(14.85, y, z),
    // πού σταματά η ακτίνα: στο πάτωμα (ύψος y) ή στον βόρειο τοίχο, ό,τι βρει πρώτα
    F = (v, y) => v.clone().addScaledVector(D, Math.min((v.y - y) / -D.y, (v.z - ZN - 0.04) / -D.z)),
    quad = (o, u, a, b, c, d, n) => {
      [a, b, c, a, c, d].forEach((q) => o.push(q.x, q.y, q.z));
      u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      if (n) for (let i = 0; i < 6; i++) nor.push(n.x, n.y, n.z);
    };
  [-30, -22, -14, -6, 2].forEach((z) => {
    const nv = new THREE.Vector3().crossVectors(D, new THREE.Vector3(0, 1, 0)).normalize(),
      nh = new THREE.Vector3().crossVectors(D, new THREE.Vector3(0, 0, 1)).normalize();
    [-0.42, 0, 0.42].forEach((s) => {
      const lo = P(z + s * W, Y0 - HH / 2),
        hi = P(z + s * W, Y0 + HH / 2);
      quad(pos, uv, lo, F(lo, 0), F(hi, 0), hi, nv);
    });
    const l = P(z - W / 2, Y0),
      r = P(z + W / 2, Y0);
    quad(pos, uv, l, F(l, 0), F(r, 0), r, nh);
    // το σχήμα του τζαμιού εκεί που πέφτει το φως (αν το κόβει στη μέση η γωνία, παραλείπεται)
    const c = [P(z - W / 2, Y0 - HH / 2), P(z - W / 2, Y0 + HH / 2), P(z + W / 2, Y0 + HH / 2), P(z + W / 2, Y0 - HH / 2)].map((q) => F(q, 0.035)),
      onWall = c.filter((q) => q.z < ZN + 0.06).length;
    if (onWall % 4 === 0) quad(fp, fuv, c[0], c[1], c[2], c[3]);
  });
  const geo = (p, u, n) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
      if (n) g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
      return g;
    },
    T = { value: 0 },
    mat = (vs, fs, un) =>
      new THREE.ShaderMaterial({
        uniforms: Object.assign({ t: T }, un),
        vertexShader: vs,
        fragmentShader: fs,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        side: THREE.DoubleSide,
      });
  const beams = new THREE.Mesh(
    geo(pos, uv, nor),
    mat(
      "varying vec2 q;varying vec3 w,n;void main(){q=uv;n=normal;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
      `uniform float t;uniform sampler2D m;varying vec2 q;varying vec3 w,n;
      void main(){
        vec3 v=cameraPosition-w;float d=length(v);v/=d;
        float a=smoothstep(0.,.3,q.y)*smoothstep(1.,.7,q.y)*(.22+.78*exp(-q.x*2.4))*smoothstep(1.,.86,q.x);
        a*=pow(abs(dot(n,v)),1.3)*smoothstep(.6,3.5,d)*exp(-d*d*.0011);
        a*=1.-.3*smoothstep(.03,.0,abs(fract(q.y*3.)-.5)-.44);
        float s=texture2D(m,vec2(w.x*.09+t*.008,w.y*.12+w.z*.05-t*.012)).a;
        gl_FragColor=vec4(vec3(.34,.5,.86)*a*(.35+s*1.1)*.105,1.);
      }`,
      { m: { value: mistT } },
    ),
  );
  const pools = new THREE.Mesh(
    geo(fp, fuv),
    mat(
      "varying vec2 q;varying vec3 w;void main(){q=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
      `uniform float t;uniform sampler2D f;varying vec2 q;varying vec3 w;
      float b(float x,float c,float h){return smoothstep(h+.035,h,abs(x-c));}
      void main(){
        float a=smoothstep(0.,.09,q.y)*smoothstep(1.,.91,q.y)*smoothstep(0.,.07,q.x)*smoothstep(1.,.93,q.x);
        a*=1.-.8*max(b(q.y,.5,.02),max(b(q.x,.333,.012),b(q.x,.667,.012)));
        float d=distance(cameraPosition,w);
        vec3 c=texture2D(f,vec2((w.x+15.)/30.*7.,(15.-w.z)/50.*11.5)).rgb;c*=c;c=mix(vec3(.035,.022,.016),c,step(-34.9,w.z));
        gl_FragColor=vec4((c*2.6+.012)*vec3(.42,.6,1.)*a*.62*exp(-d*d*.0016),1.);
      }`,
      { f: { value: null } },
    ),
  );
  pools.material.uniforms.f.value = floor.material.map;
  [beams, pools].forEach((m) => {
    m.userData.dyn = true;
    m.renderOrder = 3;
    m.onBeforeRender = () => {
      T.value = performance.now() / 1000;
      pools.material.uniforms.f.value = floor.material.map; // η καλή υφή φτάνει λίγο αργότερα
    };
    scene.add(m);
  });
}
{
  const sm = E(0x8a7c62),
    dm2 = new THREE.MeshBasicMaterial({ color: 0 }),
    gS2 = new THREE.SphereGeometry(1, 12, 10);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + Math.random() * 0.4,
      r = 4.4 + Math.random() * 1.4,
      g = new THREE.Group();
    g.position.set(TX + Math.cos(a) * r, 0.16, TZ + Math.sin(a) * r);
    g.rotation.y = Math.random() * 6;
    const h = new THREE.Mesh(gS2, sm);
    h.scale.set(0.15, 0.16, 0.17);
    g.add(h);
    const jw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.12), sm);
    jw.position.set(0, -0.1, 0.05);
    g.add(jw);
    [-1, 1].forEach((sd) => {
      const e = new THREE.Mesh(gS2, dm2);
      e.scale.set(0.04, 0.045, 0.03);
      e.position.set(sd * 0.06, 0.02, 0.14);
      g.add(e);
    });
    scene.add(g);
  }
  const bm = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.13, 12, 10),
      new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.2 }),
      110,
    ),
    d = new THREE.Object3D(),
    cc = new THREE.Color(),
    cols = [0xb0101c, 0xd4a437, 0x8a0c18];
  for (let i = 0; i < 110; i++) {
    const t = TIERS[Math.floor(Math.random() * TIERS.length)],
      y = t.b + t.h * (0.08 + Math.random() * 0.6),
      r = t.R * (1 - (y - t.b) / t.h) + 0.06,
      a = Math.random() * 6.283;
    d.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    d.updateMatrix();
    bm.setMatrixAt(i, d.matrix);
    bm.setColorAt(i, cc.setHex(cols[i % 3]));
  }
  bm.frustumCulled = false;
  tree.add(bm);
}
let bat = 1,
  tOn = true,
  san = 1,
  musT = 70,
  mbSt = 0,
  mbT = 0,
  mbN = 0,
  mbI = 0,
  pwT = 110,
  hlT = 15,
  rdT = 0,
  awT = 0,
  deathBy = "",
  lastLv = -1;
const PW = { off: false },
  AW = [],
  CU = [0, 0, 0, 0, 0],
  WS = { open: false, t: 0 },
  MK = { got: false },
  RD = { got: false },
  MBP = [
    [12.5, -33],
    [-13, -14],
    [13, -13],
    [-7, -4],
  ];
const batI = document.querySelector("#bat i");
const MB = new THREE.Group();
{
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.3), E(0x6a3a1c)),
    l = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), E(0xd4af37));
  l.position.y = 0.12;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.16, 8), E(0xe58aa0));
  b.position.y = 0.22;
  MB.add(w, l, b);
}
MB.visible = false;
scene.add(MB);
const FB = new THREE.Group();
FB.position.set(-14.75, 1.6, -18);
FB.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.6), E(0x4a4d52)));
const fbLed = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0x20ff40 }),
);
fbLed.position.set(0.12, 0.3, 0);
FB.add(fbLed);
scene.add(FB);
const radioM = new THREE.Group();
radioM.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.2), E(0x3a2a1c)));
{
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 5), E(0x888888));
  a.position.set(0.2, 0.3, 0);
  a.rotation.z = -0.3;
  radioM.add(a);
}
radioM.position.set(8, IY + 0.95, 12.6);
scene.add(radioM);
{
  const WD = 0x3a2a1e,
    Wc = 0x2a1c14,
    B = box,
    OBP = (x, z, hw, hd, h) => OB.push([x, z, hw, hd, 0, h]),
    R = Math.random;
  const wt = woodTex();
  wt.repeat.set(5, 4);
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 35),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wt,
      bumpMap: wt,
      bumpScale: 2,
      roughness: 0.7,
    }),
  );
  useTex(fl.material, "floor", 9.3, 8.1);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(0, 0.01, -52.5);
  scene.add(fl);
  skin(B(40.6, 0.3, 35.6, 0x140c08, 0, 5.15, -52.5), "hCeil");
  skin(B(40.6, 5, 0.3, WD, 0, 2.5, -70.15), "hWall");
  skin(B(0.3, 5, 35.6, WD, -20.15, 2.5, -52.5), "hWall");
  skin(B(0.3, 5, 35.6, WD, 20.15, 2.5, -52.5), "hWall");
  skin(B(28.45, 5, 0.3, WD, -5.775, 2.5, -35.15), "hWall");
  skin(B(10.45, 5, 0.3, WD, 14.775, 2.5, -35.15), "hWall");
  skin(B(1.1, 2.7, 0.3, WD, 9, 3.65, -35.15), "hWall");
  [-42, -49, -56, -63].forEach((z) => B(40, 0.35, 0.35, Wc, 0, 4.8, z));
  [-15, -5, 5, 15].forEach((x) => B(0.3, 0.35, 35, Wc, x, 4.6, -52.5));
  B(40, 1.1, 0.1, 0x4a3424, 0, 0.55, -69.95);
  B(0.1, 1.1, 35, 0x4a3424, -19.95, 0.55, -52.5);
  B(0.1, 1.1, 35, 0x4a3424, 19.95, 0.55, -52.5);
  B(7, 0.02, 3.2, 0x5a1018, 0, 0.03, -52);
  [-14, -6, 2, 10].forEach((x) => {
    table(4, 1, 1.2, x, 0, -68.8);
    OBP(x, -68.8, 2, 0.6, 9);
    [-1.4, 0, 1.4].forEach((o) => B(0.35, 0.12, 0.25, 0x8a8a90, x + o, 1.06, -68.7));
  });
  table(6, 0.9, 1.6, 0, 0, -52);
  OBP(0, -52, 3, 0.8, 9);
  [-2, 0, 2].forEach((o) => {
    B(0.5, 0.5, 0.5, 0x3a2418, o, 0.25, -50.7);
    OBP(o, -50.7, 0.3, 0.3, 0.5);
  });
  B(8, 1.1, 1.4, 0x3a3d44, -10, 0.55, -50);
  OBP(-10, -50, 4, 0.7, 9);
  [-3, -1, 1, 3].forEach((o) => {
    const r = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 1.3, 10),
      new THREE.MeshStandardMaterial({ color: 0x7a7d84, metalness: 0.8, roughness: 0.4 }),
    );
    r.rotation.x = Math.PI / 2;
    r.position.set(-10 + o, 1.2, -50);
    scene.add(r);
  });
  B(2, 2.2, 2.4, 0x2a1a16, 18.9, 1.1, -52);
  B(1, 3, 1, 0x2a1a16, 18.9, 3.7, -52);
  OBP(18.9, -52, 1, 1.2, 9);
  const toys = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ roughness: 0.6 }),
      230,
    ),
    d = new THREE.Object3D(),
    cc = new THREE.Color(),
    cols = [0x6a1418, 0x1f4a2a, 0x223a6a, 0x8a6a1c, 0x8a8070, 0x4a2a5a]; // παλιά, σκονισμένα παιχνίδια
  // ανοιχτή ραφιέρα: πλάτη, δύο πλαϊνά και ράφια
  const rack = (x, z) => {
    const s = x < 0 ? 1 : -1;
    B(0.06, 3.2, 2.2, 0x241610, x - s * 0.27, 1.6, z);
    [-1.08, 1.08].forEach((q) => B(0.6, 3.2, 0.06, 0x3a2416, x, 1.6, z + q));
    [0.06, 0.77, 1.67, 2.57, 3.17].forEach((y) => B(0.6, 0.06, 2.2, 0x3a2416, x, y, z));
  };
  let n = 0;
  const put = (x, y, z) => {
    const s0 = 0.18 + R() * 0.2;
    d.position.set(x, y + s0 / 2, z);
    d.rotation.set(0, R() * 3, 0);
    d.scale.set(s0, s0 * (0.8 + R() * 0.8), s0);
    d.updateMatrix();
    toys.setMatrixAt(n, d.matrix);
    toys.setColorAt(n++, cc.setHex(cols[n % 6]));
  };
  [-42, -48, -54, -60, -66].forEach((z) => {
    rack(-19.4, z);
    OBP(-19.4, z, 0.4, 1.1, 9);
    [0.8, 1.7, 2.6].forEach((y) => {
      for (let i = 0; i < 6; i++) put(-19.3, y, z - 0.9 + i * 0.36);
    });
  });
  [-41, -45, -62, -66].forEach((z) => {
    rack(19.4, z);
    OBP(19.4, z, 0.4, 1.1, 9);
    [0.8, 1.7, 2.6].forEach((y) => {
      for (let i = 0; i < 6; i++) put(19.3, y, z - 0.9 + i * 0.36);
    });
  });
  for (let i = 0; i < 14; i++) put(-2.5 + R() * 5, 0.9, -52.5 + R() * 1.2);
  for (let i = 0; i < 40; i++) put(-17 + R() * 34, 0, -66 + R() * 28);
  toys.frustumCulled = false;
  scene.add(toys);
  [
    [-18.5, -68.6],
    [-18.5, -67.4],
    [-18.5, -66.2],
    [18.5, -68.6],
    [17.3, -68.6],
    [18.5, -44.5],
  ].forEach((q) => {
    B(1, 1, 1, 0x6a4a2a, q[0], 0.5, q[1]);
    OBP(q[0], q[1], 0.5, 0.5, 1.0);
  });
  [
    [17, -44],
    [18.3, -46.2],
    [-17, -46],
    [-17.4, -62],
  ].forEach((q) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1, 12), E(0x5a3a22));
    br.position.set(q[0], 0.5, q[1]);
    scene.add(br);
    OBP(q[0], q[1], 0.5, 0.5, 1.0);
  });
  {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 160;
    const x = c.getContext("2d");
    x.fillStyle = "#1c2a22";
    x.fillRect(0, 0, 256, 160);
    x.strokeStyle = "#6a4a2a";
    x.lineWidth = 8;
    x.strokeRect(4, 4, 248, 152);
    x.fillStyle = "#e6e6e0";
    x.font = "bold 22px Georgia";
    x.textAlign = "center";
    x.fillText("NAUGHTY", 64, 34);
    x.fillText("NICE", 192, 34);
    x.strokeStyle = "#e6e6e0";
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(128, 44);
    x.lineTo(128, 150);
    x.stroke();
    x.font = "15px Georgia";
    ["Mia", "Leo", "Tom"].forEach((t, i) => x.fillText(t, 64, 70 + i * 24));
    ["Eva", "Sam"].forEach((t, i) => x.fillText(t, 192, 70 + i * 24));
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 1.9),
      new THREE.MeshBasicMaterial({ map: t }),
    );
    m.rotation.y = Math.PI / 2;
    m.position.set(-19.95, 2.6, -38);
    scene.add(m);
  }
  [-8, 0, 8].forEach((x) =>
    [-45, -58].forEach((z) => {
      B(0.25, 0.35, 0.25, 0x2a2a30, x, 4.4, z);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: GLOW,
          color: 0xffa840,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
        }),
      );
      sp.position.set(x, 4.15, z);
      sp.scale.set(3, 3, 1);
      scene.add(sp);
    }),
  );
  [-12, 0, 12].forEach((x) => nightWindow(x, 3.2, -69.92, 0, 1.2, 2));
  [0, 1, 2, 0, 1].forEach((k, i) => {
    const f = HALL.mk(k, 8.6 + i * 0.8, -68.8);
    f.g.scale.setScalar(0.2);
    f.g.position.y = 1.0;
  });
}

const wdoor = new THREE.Group();
wdoor.position.set(8.5, 0, ZN);
{
  leaf(wdoor, 1, 2.2, 0.07, 0.5, 1.1, 0);
}
scene.add(wdoor);
const mkM = new THREE.Group();
{
  mkM.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.24, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xe8e8e8 }),
    ),
  );
  const rm = new THREE.MeshBasicMaterial({ color: 0xd01010 });
  [
    [0.2, 0.02, 0.07],
    [0.07, 0.02, 0.2],
  ].forEach((a) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(a[0], a[1], a[2]), rm);
    c.position.y = 0.13;
    mkM.add(c);
  });
}
mkM.position.set(2.8, 1.12, -68.5);
scene.add(mkM);
function togTorch() {
  if (!tOn && bat < 0.15) {
    say("Battery too low. It recharges while the light is off.", 2000);
    return;
  }
  tOn = !tOn;
  snd(300, 0.05, "square", 0.12, 0);
}
function wake(n) {
  say("The evzones woke up!", 3000);
  noise(0.8, 0.5);
  snd(60, 1, "sawtooth", 0.4, -30);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    AW.push(
      HALL.mk(
        i,
        clamp(PL.x + Math.cos(a) * 16, -13, 13),
        clamp(PL.z + Math.sin(a) * 16, ZN + 2, 7),
      ),
    );
  }
  awT = 45;
}
function curse() {
  say("The keepsake was cursed!", 2500);
  const r = Math.floor(Math.random() * 3);
  if (r === 0) {
    PW.off = true;
    snd(70, 0.8, "sawtooth", 0.4, -40);
  } else if (r === 1) {
    alertAt(PL);
    if (st === "out") tm = 0;
  } else wake(2);
  maybeScare(1, 1);
}
function tickX(dt) {
  // Φυλακή και εργοστάσιο έχουν κρύο γενικό φως, το σπίτι ζεστό. Αλλάζει μόνο τη στιγμή
  // που μπαίνεις ή βγαίνεις, για να μην πειράζει το μπλε φως της εξωτερικής εισαγωγής.
  if (PRI.on !== PRI.cold) {
    PRI.cold = PRI.on;
    amb.color.setHex(PRI.on ? 0x6a7c98 : AMB_IN);
  }
  if (tOn) {
    bat = Math.max(0, bat - dt * 0.012);
    if (bat <= 0) {
      tOn = false;
      say("The flashlight died. It recharges while it is off.", 2500);
    }
  } else bat = Math.min(1, bat + dt * 0.006);
  batI.style.width = bat * 100 + "%";
  const nd = st !== "out" ? Math.hypot(santa.position.x - PL.x, santa.position.z - PL.z) : 99;

  const inHouse = !INT.on && !PRI.on;
  if (!PW.off) {
    if (inHouse && lvl === "down" && !climb && !cPipe) pwT -= dt;
    if (pwT <= 0) {
      PW.off = true;
      say("The power went out! Find the fuse box on the west wall.", 3500);
      snd(70, 0.8, "sawtooth", 0.4, -40);
      noise(0.5, 0.3);
    }
    fbLed.material.color.setHex(0x20ff40);
  } else {
    fbLed.material.color.setHex(Math.sin(performance.now() / 180) > 0 ? 0xff1010 : 0x300000);
    if (lvl === "down" && Math.hypot(PL.x + 14.75, PL.z + 18) < 2) {
      PW.off = false;
      pwT = 100 + Math.random() * 60;
      score += 50;
      hud();
      say("Power restored. +50", 2200);
      snd(400, 0.2, "square", 0.2, 300);
    }
  }
  if (mbSt === 0) {
    if (inHouse && lvl === "down" && !climb && !cPipe && !PW.off) musT -= dt;
    if (musT <= 0) {
      mbSt = 1;
      mbT = 55;
      const q = MBP[Math.floor(Math.random() * MBP.length)];
      MB.position.set(q[0], 0.12, q[1]);
      MB.visible = true;
      say("A music box starts playing somewhere in the hall. Find it and close it!", 4500);
    }
  } else {
    if (inHouse && lvl === "down") mbT -= dt;
    mbN -= dt;
    const d = Math.hypot(PL.x - MB.position.x, PL.z - MB.position.z);
    if (mbN <= 0) {
      mbN = 0.42;
      snd(
        [659, 622, 659, 622, 659, 494, 587, 523, 440][mbI++ % 9],
        0.9,
        "sine",
        0.22 * Math.max(0.05, 1 - d / 40),
        0,
      );
    }
    if (lvl === "down" && d < 1.8) {
      mbSt = 0;
      MB.visible = false;
      musT = 80 + Math.random() * 40;
      score += 100;
      hud();
      say("You closed the music box. +100", 2500);
      snd(500, 0.3, "sine", 0.2, 200);
    } else if (mbT <= 0) {
      mbSt = 0;
      MB.visible = false;
      musT = 90 + Math.random() * 40;
      wake(3);
    }
  }
  if (AW.length) {
    awT -= dt;
    cam.getWorldDirection(V3);
    AW.forEach((f, i) => {
      if (f.gd) {
        evzStep(f, i, dt);
        return;
      }
      const dx = PL.x - f.g.position.x,
        dz = PL.z - f.g.position.z,
        dd = Math.hypot(dx, dz) || 1;
      if (!(dd < 45 && (V3.x * dx + V3.z * dz) / dd > 0.72) && lvl === "down" && !climb && !cPipe) {
        f.g.rotation.y = Math.atan2(dx, dz);
        f.j.rotation.x = Math.abs(Math.sin(performance.now() / 300 + i)) * 0.9;
        if (dd > 1.5) {
          evzMove(f, dx, dz, dd, 2.2, dt);
        } else if (state === "play") finish(false);
      }
    });
    if (awT <= 0) {
      AW.forEach(HALL.free);
      AW.length = 0;
      say("The evzones returned to their places.", 2500);
    }
  }
  taskTick();
  ambStep(dt);
  if (!RD.got && lvl === "up" && Math.hypot(PL.x - 8, PL.z - 12.6) < 1.7) {
    RD.got = true;
    radioM.visible = false;
    say("You found an old radio. It crackles when the General is near.", 3500);
  }
  if (RD.got && nd < 24) {
    rdT -= dt;
    if (rdT <= 0) {
      rdT = 0.12 + nd / 40;
      noise(0.12, 0.03 + 0.14 * (1 - nd / 24));
    }
  }
  WS.t += ((WS.open ? 1.6 : 0) - WS.t) * Math.min(1, dt * 4);
  wdoor.rotation.y = WS.t;
  if (!WS.open && lvl === "down" && Math.hypot(PL.x - 9, PL.z - ZN) < 1.9) {
    if (KEYS.has[2] && TK.s >= 14) {
      WS.open = true;
      say("Unlocked.", 1800);
      snd(140, 0.3, "square", 0.2, -20);
    } else if (msgT <= 0)
      say(KEYS.has[2] ? "It will not open yet." : "Locked. You need a key.", 2200);
  }
  if (!MK.got && lvl === "down" && PL.z < -36 && Math.hypot(PL.x - 2.8, PL.z + 68.5) < 2) {
    MK.got = true;
    mkM.visible = false;
    hurt = 0;
    say("First-aid kit! Health fully restored.", 3000);
    snd(700, 0.3, "sine", 0.2, 300);
  }
}
