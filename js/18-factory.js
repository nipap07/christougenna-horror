const PROUTE = PRI.route.slice(),
  FROUTE = [
    [-8, -151],
    [8, -151],
    [8, -143],
    [-8, -143],
    [-8, -137],
    [8, -137],
    [0, -160],
  ];
const FAC = { it: [], gear: [], pis: [], w: [], bots: [], stop: false, lv: null };
{
  const HP = 6.5,
    wl = 0x2a2c30,
    fl = 0x1a1a1c,
    mt = 0x3a3d44,
    ob = (x, z, a, b, h) => PRI.ob.push([x, z, a, b, h]),
    bx = box,
    mat = (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.6, roughness: 0.4 }),
    spr = (c, sz, op) =>
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: GLOW,
          color: c,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: op || 1,
          fog: false,
        }),
      ),
    eyes = (g, y, z, sz) => {
      [
        [-0.09, 0xffd23a],
        [0.09, 0xff2a1a],
      ].forEach((e) => {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 8, 6),
          new THREE.MeshBasicMaterial({ color: e[1], fog: false }),
        );
        m.position.set(e[0], y, z);
        g.add(m);
        const sp = spr(e[1], sz);
        sp.position.set(e[0], y, z + 0.02);
        g.add(sp);
      });
    };
  skin(bx(0.3, 5.2, 6.2, wl, -1.65, 2.6, -167.5), "fWall");
  skin(bx(0.3, 5.2, 6.2, wl, 1.65, 2.6, -167.5), "fWall");
  skin(bx(3.6, 0.3, 6.2, 0x16161a, 0, 5.35, -167.5), "fCeil");
  skin(bx(3.6, 0.3, 6.2, fl, 0, -0.15, -167.5), "fFloor");
  skin(bx(34.6, 0.3, 34, fl, 0, -0.15, -147.7), "fFloor");
  skin(bx(34.6, 0.3, 34, 0x101012, 0, HP + 0.15, -147.7), "fCeil");
  skin(bx(15.65, HP, 0.3, wl, -9.475, HP / 2, -164.65), "fWall");
  skin(bx(15.65, HP, 0.3, wl, 9.475, HP / 2, -164.65), "fWall");
  skin(bx(3, HP - 5.2, 0.3, wl, 0, 5.2 + (HP - 5.2) / 2, -164.65), "fWall");
  skin(bx(34.6, HP, 0.3, wl, 0, HP / 2, -130.65), "fWall");
  skin(bx(0.3, HP, 34, wl, -17.15, HP / 2, -147.7), "fWall");
  skin(bx(0.3, HP, 34, wl, 17.15, HP / 2, -147.7), "fWall");
  [-155, -147, -139].forEach((z, bi) => {
    bx(24, 0.7, 1.6, 0x222226, 0, 0.35, z);
    bx(24, 0.08, 0.1, 0x555560, 0, 0.74, z - 0.7);
    bx(24, 0.08, 0.1, 0x555560, 0, 0.74, z + 0.7);
    ob(0, z, 12, 0.8, 0.75);
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group(),
        t = (i + bi) % 3;
      let y = 0.8;
      if (t === 0) {
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat(0x7a828e)));
        eyes(g, 0.03, 0.2, 0.4);
        y = 0.96;
      } else if (t === 1) {
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.3), mat(0x8a1a22)));
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.32), mat(0x111111));
        b.position.y = -0.1;
        g.add(b);
        y = 1.02;
      } else {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 8), mat(0x8a909a));
        m.rotation.z = Math.PI / 2;
        g.add(m);
        y = 0.82;
      }
      g.position.set(-12 + i * 4 + bi * 1.3, y, z);
      scene.add(g);
      FAC.it.push({ m: g, v: 1 + bi * 0.15 });
    }
  });
  [
    [-15.8, -1],
    [15.8, 1],
  ].forEach((q) => {
    [-158, -149, -140, -134].forEach((z, zi) => {
      bx(2.2, 3, 3, mt, q[0], 1.5, z);
      ob(q[0], z, 1.1, 1.5, 3);
      const g = new THREE.Group(),
        d = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 16), mat(0x5a5f66));
      d.rotation.z = Math.PI / 2;
      g.add(d);
      for (let k = 0; k < 8; k++) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.18), mat(0x5a5f66)),
          a = (k * Math.PI) / 4;
        t.position.set(0, Math.sin(a) * 0.9, Math.cos(a) * 0.9);
        t.rotation.x = -a;
        g.add(t);
      }
      g.position.set(q[0] - q[1] * 1.2, 2, z);
      scene.add(g);
      FAC.gear.push(g);
      const p = bx(0.4, 1.2, 0.4, 0x888c94, q[0], 3.6, z);
      FAC.pis.push({ m: p, y0: 3.6, ph: zi * 1.3 });
    });
  });
  [-8, 0, 8].forEach((x, i) => {
    const g = new THREE.Group(),
      mk = (geo, c, px, py, pz) => {
        const m = new THREE.Mesh(geo, mat(c));
        m.position.set(px, py, pz);
        g.add(m);
        return m;
      };
    mk(new THREE.BoxGeometry(0.8, 1.1, 0.5), 0xa01c24, 0, 2.6, 0);
    mk(new THREE.BoxGeometry(0.84, 0.12, 0.54), 0x111111, 0, 2.35, 0);
    mk(new THREE.SphereGeometry(0.3, 14, 10), 0x7a828e, 0, 3.4, 0);
    mk(new THREE.ConeGeometry(0.28, 0.5, 10), 0xa01c24, 0, 3.85, 0);
    const bd = mk(new THREE.SphereGeometry(0.2, 10, 8), 0xe8e8e8, 0, 3.2, 0.18);
    bd.scale.set(1, 1.2, 0.7);
    eyes(g, 3.45, 0.27, 0.5);
    [-0.45, 0.45].forEach((ax) =>
      mk(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), 0x8a909a, ax * 1.1, 2.5, 0),
    );
    g.position.set(x, 0, -134.5);
    g.rotation.y = Math.PI;
    scene.add(g);
    FAC.bots.push(g);
    bx(0.05, 3, 0.05, 0x333333, x, 5, -134.5);
  });
  [
    [13, -135],
    [14.2, -135],
    [13.6, -135.9],
  ].forEach((q) => {
    bx(1, 1, 1, 0x6a4a2a, q[0], 0.5, q[1]);
    bx(0.9, 0.06, 0.9, 0xe8dcc0, q[0], 1.03, q[1]);
    ob(q[0], q[1], 0.5, 0.5, 1);
  });
  [
    [-9, -157],
    [9, -157],
    [-9, -146],
    [9, -146],
    [-9, -135],
    [9, -135],
  ].forEach((q, i) => {
    const sp = spr(i % 2 ? 0xff3010 : 0xffb030, 3, 0.7);
    sp.position.set(q[0], 6, q[1]);
    scene.add(sp);
    bx(0.4, 0.2, 0.4, 0x222226, q[0], 6.3, q[1]);
  });
  bx(1.2, 1.3, 0.35, mt, 0, 0.65, -130.9);
  const lv = new THREE.Group();
  lv.position.set(0, 1.2, -130.7);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), mat(0xaaaaaa));
  st.position.y = 0.45;
  lv.add(st);
  const kb = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false }),
  );
  kb.position.y = 0.92;
  lv.add(kb);
  const ks = spr(0xff2010, 0.8);
  ks.position.y = 0.92;
  lv.add(ks);
  lv.rotation.x = -0.6;
  scene.add(lv);
  FAC.lv = lv;
  [-8, 8].forEach((x, i) => {
    const f = HALL.mk(i, x, i ? -143 : -151);
    FAC.w.push({ f, dir: i ? -1 : 1 });
  });
  const pn = (x, y, z, tx) => {
    bx(0.4, 0.03, 0.3, 0xe8dcc0, x, y, z);
    const sp = spr(0xfff0c0, 0.8, 0.5);
    sp.position.set(x, y + 0.25, z);
    scene.add(sp);
    PRI.pn.push({ x, z, tx });
  };
  pn(
    0,
    0.04,
    -165.6,
    "ASSEMBLY LINE 3. Unit 12 complete. Yellow eye: memory core. Red eye: command core. If both cores stop, the unit stops.",
  );
  pn(
    -15,
    0.04,
    -151,
    "PRODUCTION PLAN: one new unit for every child who stops believing. Goal: replace the General in every home by the parade.",
  );
  pn(
    13.6,
    1.07,
    -135.9,
    "LETTERS RECEIVED THIS WEEK: 4,312. Each unit uses 3 per hour. The master unit needs them to stay awake.",
  );
  pn(
    3,
    0.04,
    -132.2,
    "MAIN POWER. If the line is cut, every unit goes to sleep. The master unit will wake up angry.",
  );
}
function enterFactory() {
  PRI.fac = true;
  scene.fog.density = 0.085;
  scene.fog.color.setHex(0x050507);
  scene.background.setHex(0x050507);
  amb.intensity = 0.1;
  tOn = true;
  if (bat < 0.6) bat = 0.6;
  cone.visible = true;
  say("It is pitch black in here. Your flashlight (F) is on.", 5000);
}
function leaveFactory() {
  PRI.fac = false;
  scene.fog.density = 0.038;
  scene.fog.color.setHex(0x0a0d12);
  scene.background.setHex(0x0a0d12);
  amb.intensity = 0.3;
  torch.intensity = 0;
  cone.visible = false;
  prL.color.setHex(0xffb070);
}
function facAlarm() {
  PRI.vph = 7;
  PRI.al = true;
  PRI.fa = true;
  PRI.alT = 0;
  PRI.vs = 0;
  PRI.wi = 0;
  PRI.route = FROUTE;
  santa.visible = true;
  santa.position.set(-14, 0, -137);
  sirenOn();
  prEye(null);
  say("ALARM! The factory is down. The Imposter is coming!", 5000);
  speak("IMPOSTER", "Power loss detected. Intruder in the factory.");
}
function pullLever() {
  PRI.lever = true;
  FAC.stop = true;
  snd(80, 0.6, "sawtooth", 0.35, -30);
  noise(0.5, 0.5);
  say("The machines groan and stop. Red lights flash!", 3500);
  facAlarm();
}
function facStep(dt) {
  if (!PRI.fac) return;
  const g = FAC;
  cone.visible = tOn; // μπαταρία και ένταση του φακού: tickX (js/12) και loop (js/10), όπως παντού
  if (!g.stop) {
    g.it.forEach((o) => {
      o.m.position.x += o.v * dt;
      if (o.m.position.x > 12) o.m.position.x = -12;
    });
    g.gear.forEach((o, i) => {
      o.rotation.x += dt * (i % 2 ? 1.6 : -1.2);
    });
    g.pis.forEach((p) => {
      p.ph += dt * 3;
      p.m.position.y = p.y0 + Math.sin(p.ph) * 0.5;
    });
  }
  g.lv.rotation.x += ((PRI.lever ? 0.7 : -0.6) - g.lv.rotation.x) * Math.min(1, dt * 6);
  g.bots.forEach((b, i) => {
    b.rotation.z = Math.sin(performance.now() / 900 + i) * 0.05;
  });
  if (!PRI.lever)
    g.w.forEach((w) => {
      const f = w.f,
        gp = f.g.position;
      gp.x += w.dir * 1.2 * dt;
      if (gp.x > 12) w.dir = -1;
      if (gp.x < -12) w.dir = 1;
      f.g.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const d = Math.hypot(PL.x - gp.x, PL.z - gp.z);
      if (
        PRI.gp <= 0 &&
        jy < 1.2 &&
        ((d < 1.2 && gdot(f.g, d) > -0.3) || (d < 5 && gdot(f.g, d) > 0.7))
      ) {
        PL.set(0, 0, -166);
        vy = 0;
        jy = 0;
        camYaw = player.rotation.y = 0;
        cut();
        PRI.gp = 4;
        say("A worker shoved you back to the entrance.", 3500);
        snd(60, 0.4, "square", 0.4, -20);
      }
    });
}
