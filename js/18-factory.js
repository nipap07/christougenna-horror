const PROUTE = PRI.route.slice(),
  // γύρω από τους ιμάντες, από τα δύο άκρα της αίθουσας
  FROUTE = [
    [-13.3, -151],
    [13.3, -151],
    [13.3, -143],
    [-13.3, -143],
    [-13.3, -137.2],
    [13.3, -137.2],
    [13.3, -160],
    [-13.3, -160],
  ];
const FAC = { it: [], belt: [], gear: [], pis: [], w: [], bots: [], row: null, stop: false, lv: null, ride: 0, dx: 0 };
{
  const HP = 6.5,
    wl = 0x2a2c30,
    fl = 0x1a1a1c,
    ob = (x, z, a, b, h) => PRI.ob.push([x, z, a, b, h]),
    bx = box;
  skin(bx(0.3, 5.2, 6.2, wl, -1.65, 2.6, -167.5), "fWall");
  skin(bx(0.3, 5.2, 6.2, wl, 1.65, 2.6, -167.5), "fWall");
  // από μέσα, το άνοιγμα προς τη φυλακή είναι σκοτάδι
  {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.3), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
    d.position.set(0, 2.6, -170.15);
    scene.add(d);
  }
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
  // Τρεις ιμάντες με κομμάτια του Imposter: κεφάλια, κορμοί, χέρια. Κίτρινες ρίγες στο πάτωμα δεξιά κι αριστερά.
  const PIECE = [WORKS.head, WORKS.torso, WORKS.arm];
  [-155, -147, -139].forEach((z, bi) => {
    const v = 1 + bi * 0.15;
    FAC.belt.push({ t: WORKS.belt(scene, 24, 1.6, 0.75, 0, z, true), v, z });
    ob(0, z, 12, 0.8, 0.75);
    [-1, 1].forEach((q) => (boxUV(PROPS.bx(scene, 24, 0.012, 0.16, WORKS.hazard, 0, 0.004, z + q * 1.0), 0.64).castShadow = false));
    for (let i = 0; i < 6; i++) {
      const g = PIECE[(i + bi) % 3]();
      g.userData.dyn = true;
      g.position.set(-12 + i * 4 + bi * 1.3, 0.75, z);
      scene.add(g);
      FAC.it.push({ m: g, v });
    }
  });
  // Οκτώ πρέσες στους πλαϊνούς τοίχους: έμβολο, ζευγάρι γρανάζια
  [
    [-15.8, 1],
    [15.8, -1],
  ].forEach((q) => {
    [-158, -149, -140, -134].forEach((z, zi) => {
      WORKS.press(scene, q[0], z, q[1]);
      ob(q[0], z, 1.1, 1.5, 3);
      [
        [0.62, 18, 3.56, -0.35, 1.2],
        [0.3, 9, 3.56, 0.51, -2.4],
      ].forEach((k) => {
        const g = WORKS.gear(k[0], k[1], 0.1);
        g.position.set(q[0] + q[1] * 0.19, k[2], z + k[3]);
        g.rotation.x = k[0] < 0.5 ? 0.17 : 0;
        scene.add(g);
        FAC.gear.push({ m: g, v: k[4] * (zi % 2 ? 1 : -1) });
      });
      const p = WORKS.ram();
      p.position.set(q[0] + q[1] * 0.5, 1.42, z);
      scene.add(p);
      FAC.pis.push({ m: p, y0: 1.42, ph: zi * 1.3 });
    });
  });
  // Τρεις μισοτελειωμένοι κρέμονται από το ταβάνι· δεκαοκτώ έτοιμοι στέκονται στον τοίχο δεξιά κι αριστερά από τον
  // πίνακα. Όταν κόβεται το ρεύμα, τα μάτια τους σβήνουν ένα ένα.
  [-8, 0, 8].forEach((x) => {
    const g = WORKS.hanging();
    g.position.set(x, HP, -134.5);
    g.rotation.y = Math.PI;
    scene.add(g);
    FAC.bots.push(g);
  });
  {
    const L = [],
      R = KIT.rnd(12);
    for (let i = 8; i >= 0; i--) [-1, 1].forEach((q) => L.push([q * (2.6 + i * 1.16), -131.3 + (R() - 0.5) * 0.08, Math.PI + (R() - 0.5) * 0.12, 1.04 + R() * 0.06]));
    FAC.row = WORKS.row(L);
    [-1, 1].forEach((q) => ob(q * 7.24, -131.3, 5.0, 0.32, 2));
  }
  [
    [13, -135],
    [14.2, -135],
    [13.6, -135.9],
  ].forEach((q) => {
    WORKS.letters(scene, q[0], q[1], 1, 1);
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
    WORKS.lamp(scene, q[0], 5.6, q[1], HP);
    const sp = WORKS.spr(i % 2 ? 0xff3010 : 0xffb030, 3, 0.7);
    sp.position.set(q[0], 5.58, q[1]);
    scene.add(sp);
    WORKS.light("fac", sp, i % 2 ? 0xff4a28 : 0xffa858, i % 2 ? 2.2 : 1.9, 10.5, i === 2 ? 0.4 : 0);
  });
  // σωλήνες στους τοίχους
  KIT.pipes(scene, -17, -164.4, -17, -130.9, 1, 0, 4.7, 3);
  KIT.pipes(scene, 17, -164.4, 17, -130.9, -1, 0, 4.7, 4);
  KIT.pipes(scene, -17, -164.5, -1.9, -164.5, 0, 1, 4.2, 5);
  KIT.pipes(scene, 1.9, -164.5, 17, -164.5, 0, 1, 4.2, 6);
  // πίνακας και μοχλός στον βόρειο τοίχο
  WORKS.panel(scene, 0, 0, -130.96, Math.PI);
  FAC.lv = WORKS.lever();
  FAC.lv.position.set(0, 0.98, -131.17);
  FAC.lv.rotation.x = -0.5;
  scene.add(FAC.lv);
  [-8, 8].forEach((x, i) => {
    const f = HALL.mk(i ? 3 : 4, x, i ? -143 : -151);
    FAC.w.push({ f, dir: i ? -1 : 1 });
  });
  const pn = addNote;
  pn(
    0,
    0.012,
    -165.6,
    "ASSEMBLY LINE 3. Unit 12 complete. Yellow eye: memory core. Red eye: command core. If both cores stop, the unit stops.",
  );
  pn(
    -15,
    0.012,
    -151,
    "PRODUCTION PLAN: one new unit for every child who stops believing. Goal: replace the General in every home by the parade.",
  );
  pn(
    13.6,
    1.09,
    -135.9,
    "LETTERS RECEIVED THIS WEEK: 4,312. Each unit uses 3 per hour. The master unit needs them to stay awake.",
  );
  pn(
    3,
    0.012,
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
}
function pullLever() {
  PRI.lever = true;
  FAC.stop = true;
  snd(80, 0.6, "sawtooth", 0.35, -30);
  noise(0.5, 0.5);
  say("The machines groan and stop. Red lights flash!", 3500);
  facAlarm();
}
// Ο ιμάντας παίρνει μαζί του όποιον στέκεται πάνω του, με την ίδια ταχύτητα που κυλά το λάστιχο. Όποιος πηδήξει ή
// πέσει από την άκρη κρατά τη φόρα του ώσπου να πατήσει κάτω.
function facRide(dt) {
  if (vy === 0) {
    const b = !FAC.stop && jy > 0.7 && jy < 0.8 && Math.abs(PL.x) < 12.3 && FAC.belt.find((o) => Math.abs(PL.z - o.z) < 1.1);
    FAC.ride = b ? b.v : 0;
  }
  if (!FAC.ride || PRI.done || PRI.kp || PRI.vph === 2) return;
  const x = PL.x + FAC.ride * dt;
  if (prOK(x, PL.z, 0.3) && !prBlk(x, PL.z)) {
    PL.x = x;
    FAC.dx += FAC.ride * dt;
  }
}
function facStep(dt) {
  if (!PRI.fac) return;
  const g = FAC;
  facRide(dt);
  cone.visible = tOn; // μπαταρία και ένταση του φακού: tickX (js/12) και loop (js/10), όπως παντού
  if (!g.stop) {
    g.it.forEach((o) => {
      o.m.position.x += o.v * dt;
      if (o.m.position.x > 12) o.m.position.x = -12;
    });
    g.belt.forEach((o) => (o.t.offset.x = (o.t.offset.x - (o.v * dt) / 0.3) % 1));
    g.gear.forEach((o) => (o.m.rotation.x += o.v * dt));
    g.pis.forEach((p) => {
      p.ph += dt * 3;
      p.m.position.y = p.y0 + Math.sin(p.ph) * 0.5;
    });
  }
  g.lv.rotation.x += ((PRI.lever ? -2.5 : -0.5) - g.lv.rotation.x) * Math.min(1, dt * 6);
  g.row(!PRI.lever, dt);
  g.bots.forEach((b, i) => {
    b.rotation.z = Math.sin(performance.now() / 900 + i) * 0.05;
    b.userData.eyes.visible = !PRI.lever;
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
        ((d < 1.2 && gdot(f.g, d) > -0.3) || (d < 5 && gdot(f.g, d) > 0.7)) &&
        !POW.safe(f.g)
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
