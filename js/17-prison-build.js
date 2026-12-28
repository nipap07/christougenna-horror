const alexN = person({
  coat: 0x6a4fd1,
  pants: 0x2a2a5a,
  skin: 0xe3c9a8,
  boots: 0x2a1c12,
  glove: 0x2a1c12,
  hair: 0xd0d0d0,
  elf: 1,
  s: 1.1,
  who: "alex",
});
alexN.visible = false;
alexN.position.set(14, 0, -50);
{
  const mkL = (x, y, z) => {
    const g = new THREE.Group(),
      e = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.03, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.8 }),
      );
    g.add(e);
    const w = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xb01020 }),
    );
    w.position.y = 0.03;
    g.add(w);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: GLOW,
        color: 0xfff0c0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        fog: false,
      }),
    );
    sp.scale.set(1.1, 1.1, 1);
    sp.position.y = 0.2;
    g.add(sp);
    g.position.set(x, y, z);
    g.visible = false;
    scene.add(g);
    return g;
  };
  LT.pos.forEach((q) => LT.ms.push(mkL(q[0], q[2], q[1])));
  const fs = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: GLOW,
      color: 0xff7a20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  fs.position.set(17.7, 0.8, -52);
  fs.scale.set(2.2, 2.2, 1);
  scene.add(fs);
}
const PRI = { on: false, cold: false, g: [] },
  AMB = { on: false, t: 0, ph: 0 },
  prL = new THREE.PointLight(0xffb070, 0, 16);
scene.add(prL);
{
  const HP = 5.2,
    cz = (k) => -215 + 3.5 * k,
    wall = 0x3a3530;
  skin(box(11, 0.3, 26, 0x241c16, 0, -0.15, -205.75), "pFloor");
  skin(box(11, 0.3, 26, 0x14100c, 0, HP + 0.15, -205.75), "pCeil");
  skin(box(0.3, HP, 26, wall, -5.35, HP / 2, -205.75), "pWall");
  skin(box(0.3, HP, 26, wall, 5.35, HP / 2, -205.75), "pWall");
  skin(box(11, HP, 0.3, wall, 0, HP / 2, -218.7), "pWall");
  for (let b = 0; b <= 6; b++) {
    const z = -216.75 + 3.5 * b;
    [-3.6, 3.6].forEach((x) => skin(box(3.2, HP, 0.3, wall, x, HP / 2, z), "pWall"));
  }
  [-2, 2].forEach((x) =>
    [0.06, 0.6, 2.2, 4.4].forEach((y) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 21), KIT.mats().iron);
      o.position.set(x, y, -205.75);
      o.castShadow = o.receiveShadow = true;
      scene.add(o);
    }),
  );
  const bars = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.03, 0.03, 4.4, 6),
      new THREE.MeshStandardMaterial({ color: 0x3a3d44, metalness: 0.8, roughness: 0.4 }),
      144,
    ),
    d = new THREE.Object3D();
  let n = 0;
  [-2, 2].forEach((x) => {
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < 12; i++) {
        d.position.set(x, 2.2, cz(k) - 1.5 + (i * 3) / 11);
        d.updateMatrix();
        bars.setMatrixAt(n++, d.matrix);
      }
  });
  bars.frustumCulled = false;
  scene.add(bars);
  PRI.bars = bars;
  // κάθε κελί: ράντζο, κουβάς, αλυσίδες, παράθυρο με κάγκελα
  for (let k = 0; k < 6; k++)
    [-1, 1].forEach((q, i) => {
      WORKS.cot(scene, q * 4.72, cz(k), k % 2 ? Math.PI : 0, [0x2f3230, 0x3a3026, 0x2a2f38][(k + i) % 3]);
      WORKS.cellWindow(scene, q * 5.19, 3.55, cz(k), -q * (Math.PI / 2));
      if ((k + i) % 2) WORKS.bucket(scene, q * 4.85, cz(k) + 1.32);
      else WORKS.chain(scene, q * 5.19, 1.7, cz(k) + 1.25, 9, -q * (Math.PI / 2));
      if (k % 3 === i) WORKS.chain(scene, q * 5.19, 1.75, cz(k) - 1.3, 12, -q * (Math.PI / 2));
    });
  [-211, -205, -199].forEach((z) => {
    const sp = WORKS.spr(0xffa030, 1.7, 0.85, true);
    sp.position.set(0, 4.42, z);
    scene.add(sp);
    WORKS.light("pr", sp, 0xffa860, 1.3, 10.5, z === -211 ? 0.3 : 0);
    WORKS.cage(scene, 0, 4.38, z);
  });
  PRI.g = [HALL.mk(0, 0, -216), HALL.mk(4, 0, -196)];
  PRI.g.forEach((f, i) => {
    f.dir = 1;
    f.ax = i ? "x" : "z";
    f.g.position.set(i ? -10 : 0, 0, i ? -177.7 : -216);
  });
  {
    const k = new THREE.Group(),
      gm = new THREE.MeshStandardMaterial({
        color: 0xffd23a,
        metalness: 0.8,
        roughness: 0.25,
        emissive: 0x6a4a00,
      });
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.03), gm),
      rg = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 14), gm);
    rg.position.y = 0.2;
    k.add(sh);
    k.add(rg);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: GLOW,
        color: 0xffd040,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    sp.scale.set(0.8, 0.8, 1);
    k.add(sp);
    k.position.set(0, 1.52, -0.4);
        PRI.g[0].g.add(k);
    PRI.g[0].key = k;
  }
}

PRI.free = false;
PRI.gp = 0;
PRI.st = [];
PRI.al = false;
PRI.route = [
  [0, -208],
  [0, -196],
  [0, -188],
  [-8, -184.5],
  [-12.5, -184.5],
  [-18, -185],
  [-12.5, -184.5],
  [-6, -178],
  [6, -178],
  [12.5, -184.5],
  [18, -185],
  [12.5, -184.5],
  [0, -188],
];
PRI.pn = [];
// σημείωμα φυλακής ή εργοστασίου: χαρτί στο (x, y, z) και το κείμενό του
function addNote(x, y, z, tx) {
  NT.put(x, y, z, Math.sin(x * 7 + z) * 0.7);
  PRI.pn.push({ x, z, tx });
}
PRI.pc = -1;
PRI.pr = [];
PRI.ob = [];
const PRC = [[-5.3, -2, -202.62, -199.38]],
  PRA = [
    [-5.3, -2, -202.62, -199.38],
    [-2.9, -1.1, -201.64, -200.36],
    [-1.92, 1.92, -218.55, -191.8],
    [-13.82, 13.82, -192.5, -170.7],
    [-21.85, -14.15, -190.95, -179],
    [-15.05, -12.95, -186.14, -183.1],
    [14.15, 21.85, -190.95, -179],
    [12.95, 15.05, -186.14, -183.1],
  ],
  PRF = [
    [-1.5, 1.5, -171.6, -163.3],
    [-16.85, 16.85, -164.44, -130.8],
  ];
// Πατιέται αυτό το σημείο; all: άσχετα με το τι έχει ανοίξει ο ήρωας (για τους φρουρούς)
function prOK(x, z, m, all) {
  m = m || 0;
  for (const r of all || PRI.free ? PRA : PRC)
    if (x >= r[0] + m && x <= r[1] - m && z >= r[2] + m && z <= r[3] - m) return true;
  if (all || PRI.key)
    for (const r of PRF) if (x >= r[0] + m && x <= r[1] - m && z >= r[2] + m && z <= r[3] - m) return true;
  return false;
}
function prBlk(x, z, m) {
  m = m || 0.3;
  for (const o of PRI.ob)
    if (jy < o[4] - 0.05 && Math.abs(x - o[0]) < o[2] + m && Math.abs(z - o[1]) < o[3] + m)
      return true;
  return false;
}
function prGround(x, z) {
  let g = 0;
  for (const o of PRI.ob)
    if (Math.abs(x - o[0]) < o[2] + 0.3 && Math.abs(z - o[1]) < o[3] + 0.3 && o[4] <= jy + 0.12)
      g = Math.max(g, o[4]);
  return g;
}
function prPhys(dt) {
  let gh = prGround(PL.x, PL.z);
  if ((keys.Space || jh) && vy === 0 && jy <= gh + 0.01 && PRI.vph !== 2) {
    vy = 7.2;
    jy = gh + 0.001;
  }
  if (vy !== 0 || jy > gh + 0.001) {
    vy -= 22 * dt;
    jy += vy * dt;
    gh = prGround(PL.x, PL.z);
    if (jy <= gh && vy <= 0) {
      jy = gh;
      vy = 0;
    }
  } else jy = gh;
  PL.y = jy;
}
function guardGo(f, pts, dt, sp) {
  if (!pts.length) return true;
  const g = f.g,
    p = pts[0];
  if (Math.hypot(p[0] - g.position.x, p[1] - g.position.z) < 0.15) {
    g.position.x = p[0];
    g.position.z = p[1];
    pts.shift();
    return pts.length === 0;
  }
  const w = prPath(g, p[0], p[1]),
    dx = w[0] - g.position.x,
    dz = w[1] - g.position.z,
    d = Math.hypot(dx, dz) || 1;
  g.position.x += (dx / d) * sp * dt;
  g.position.z += (dz / d) * sp * dt;
  g.rotation.y = Math.atan2(dx, dz);
  return false;
}
// Επιθεώρηση: οι δύο φρουροί γυρίζουν ο ένας προς τον άλλο και σκύβουν (η πόζα είναι στο js/02e-monsters.js).
function saluteOn(f, i) {
  f.g.rotation.y = i === 0 ? Math.PI / 2 : -Math.PI / 2;
  if (NPC.salute) NPC.salute(f.g, true);
}
function saluteOff(f) {
  if (NPC.salute) NPC.salute(f.g, false);
}
let SIR = null;
function sirenOn() {
  try {
    if (!AC || SIR) return;
    const o = AC.createOscillator(),
      l = AC.createOscillator(),
      lg = AC.createGain(),
      g = AC.createGain();
    o.type = "sawtooth";
    o.frequency.value = 800;
    l.frequency.value = 0.8;
    lg.gain.value = 260;
    l.connect(lg);
    lg.connect(o.frequency);
    g.gain.value = 0.11;
    o.connect(g);
    g.connect(AC.destination);
    o.start();
    l.start();
    SIR = { o, l, g };
  } catch (e) {
    SIR = null;
  }
}
function sirenOff() {
  try {
    if (SIR) {
      SIR.o.stop();
      SIR.l.stop();
      SIR.g.disconnect();
      SIR = null;
    }
  } catch (e) {
    SIR = null;
  }
}
function alarmStart() {
  PRI.route = PROUTE;
  PRI.fa = false;
  PRI.vph = 7;
  PRI.al = true;
  PRI.alT = 0;
  PRI.vs = 0;
  PRI.wi = 0;
  // όποιος είναι στη μεγάλη αίθουσα τρέχει στον διάδρομο των κελιών· εκεί πάει πάνω κάτω
  PRI.g.forEach((f, i) => {
    saluteOff(f);
    f.go = [[i ? 0.8 : 0, Math.min(-191.5, f.g.position.z)]];
    if (i) {
      f.ax = "z";
      f.dir = -1;
    }
  });
  PRI.st.forEach((q) => {
    q.d = 1;
  });
  sirenOn();
  prEye(null);
  say("ALARM! The Imposter knows you are gone!", 5000);
  noise(0.4, 0.5);
}
function alarmEnd(msg) {
  sirenOff();
  PRI.al = false;
  PRI.fa = false;
  PRI.back = [
    [[0, -196.2]],
    [
      [0, -191.5],
      [-10, -177.7],
    ],
  ];
  PRI.vph = 3;
  PRI.vs = 0;
  PRI.vt = 12 + Math.random() * 8;
  say(msg, 4500);
}
function prStatues(dt) {
  // Οι φρουροί της μεγάλης αίθουσας πληθαίνουν ένας ένας: όταν βγεις από το κελί, με το κλειδί, με τον μοχλό, με το
  // μουσικό κουτί. Εμφανίζονται μόνο όταν είσαι μακριά, ποτέ μπροστά στα μάτια σου.
  const n = PRI.free ? 1 + !!PRI.key + !!PRI.lever + !!(PRI.lever && PRI.mbGot) : 0;
  PRI.st.forEach((q, i) => {
    const g = q.f.g,
      on = i < n;
    if (g.visible !== on && (!on || Math.hypot(g.position.x - PL.x, g.position.z - PL.z) > 13)) g.visible = on;
    q.o[0] = g.visible ? q.x0 : 999;
  });
  PRI.st.forEach((q) => {
    const g = q.f.g;
    if (PRI.vph === 7) {
      g.position.z += q.d * 2.2 * dt;
      if (g.position.z > q.hi) q.d = -1;
      if (g.position.z < q.lo) q.d = 1;
      g.rotation.y = q.d > 0 ? 0 : Math.PI;
    } else {
      const dz = q.z0 - g.position.z;
      if (Math.abs(dz) > 0.05) {
        g.position.z += Math.sign(dz) * Math.min(Math.abs(dz), 2.2 * dt);
        g.rotation.y = dz > 0 ? 0 : Math.PI;
      } else g.rotation.y = q.x0 < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    q.o[1] = g.position.z;
  });
}
