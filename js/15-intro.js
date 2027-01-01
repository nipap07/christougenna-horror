// Η αρχή της ιστορίας: ο παίκτης έξω στο χιόνι, το κλειδί, το σημείωμα και η πόρτα του σπιτιού.
const INT = {
    on: false,
    done: false,
    p: 0,
    ph: 0,
    dl: 0,
    dlgOn: false,
    open: false,
    fade: false,
    w: 0,
    mv: false,
    eph: 0,
    t: 0,
    lx: 0,
    lz: 113,
    fi: 0,
    side: 0,
  },
  NP = new THREE.Group(),
  moon = new THREE.DirectionalLight(0x9fb8ff, 0),
  lantern = new THREE.PointLight(0xffc68c, 0, 16),
  DL = [
    "You came! Thank goodness you came...",
    "Please, come with me. We need help.",
    "Something is very wrong with the General. Hurry!",
  ];
NP.visible = false;
scene.add(NP);
moon.position.set(-30, 60, 60);
scene.add(moon);
lantern.position.set(0, 4, 122);
scene.add(lantern);
const hd = new THREE.Group(),
  KY = new THREE.Group(),
  SNW = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.32,
      map: GLOW,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      fog: false,
    }),
  ),
  snv = new Float32Array(1100);
// Το σπίτι στέκεται σε μια κοιλάδα. Το μονοπάτι και η αυλή μένουν σχεδόν επίπεδα· γύρω τους το χιόνι ανεβαίνει σε
// αληθινούς λόφους. Ο παίκτης περπατά στις πλαγιές τους, αφού όλα διαβάζουν το ίδιο ύψος (SNH).
const KNOLL = [
  // [x, z, ύψος, πλάτος, μήκος]: ο μεγάλος λόφος αριστερά από το μονοπάτι, και μικρότεροι που σπάνε τη γραμμή
  [-37, 82, 8.5, 15, 19],
  [33, 66, 5.2, 13, 12],
  [40, 104, 6.4, 13, 17],
  [-8, 34, 8, 24, 13],
  [-40, 128, 6, 14, 14],
];
function hills(x, z) {
  const ax = Math.abs(x + 1.5 * Math.sin(z * 0.07)),
    dx = Math.max(0, ax - (z > 104 ? 17 : 11)),
    dz = Math.max(0, 58 - z, z - 152),
    r = Math.hypot(dx, dz);
  if (r <= 0) return 0;
  const s = (a) => {
      const k = Math.min(1, r / a);
      return k * k * (3 - 2 * k);
    },
    far = s(95),
    // μακριά: κορυφογραμμή με διαφορετικό ύψος σε κάθε κατεύθυνση
    ridge = 17 + 6 * Math.sin(x * 0.035 + z * 0.021 + 0.6) + 4 * Math.sin(x * 0.017 - z * 0.047 + 2) + 1.6 * Math.sin(x * 0.11 + 1) * Math.sin(z * 0.093);
  let h = far * ridge;
  for (const q of KNOLL) {
    const a = (x - q[0]) / q[3],
      b = (z - q[1]) / q[4],
      e = a * a + b * b;
    if (e < 9) h += q[2] * Math.exp(-e);
  }
  // ανεμοσούρια: μικρά κύματα πάνω στις πλαγιές
  h += s(20) * (0.35 * Math.sin(x * 0.23 + z * 0.11) + 0.22 * Math.sin(z * 0.31 - x * 0.17 + 1));
  return s(9) * h;
}
// Το κλειδί είναι κρυμμένο στην κορυφή του μεγάλου λόφου, κάτω από έναν μοναχικό σταυρό. Παλιές πατημασιές ξεκινούν
// από το μονοπάτι και ανεβαίνουν ως εκεί· κατά μήκος τους δεν φυτρώνει δέντρο.
const KEY_AT = [-39.6, 82.4],
  TRAIL = (t) => {
    const a = (1 - t) * (1 - t),
      b = 2 * t * (1 - t),
      c = t * t;
    return [a * -0.6 + b * -17 + c * KEY_AT[0], a * 111 + b * 106 + c * KEY_AT[1]];
  },
  onTrail = (x, z) => {
    for (let i = 0; i <= 24; i++) {
      const q = TRAIL(i / 24);
      if (Math.hypot(x - q[0], z - q[1]) < 4.2) return true;
    }
    return false;
  };
// Βάζει μια πατημασιά πάνω στο χιόνι, με την κλίση της πλαγιάς.
const press = (() => {
  const up = new THREE.Vector3(0, 1, 0),
    n = new THREE.Vector3(),
    q = new THREE.Quaternion();
  return (o, x, z, th) => {
    n.set(SNH(x - 0.6, z) - SNH(x + 0.6, z), 1.2, SNH(x, z - 0.6) - SNH(x, z + 0.6)).normalize();
    o.position.set(x, SNH(x, z), z).addScaledVector(n, 0.05);
    o.quaternion.setFromUnitVectors(up, n).multiply(q.setFromAxisAngle(up, th));
  };
})();
const TRE = [],
  SNH = (x, z) => {
    const w = Math.max(0, Math.min(1, (120 - z) / 25));
    return hills(x, z) + w * 0.4 * (Math.sin(x * 0.06 + 1) * Math.cos(z * 0.05) + 0.5 * Math.sin(x * 0.13 + z * 0.09));
  },
  FP = [];
{
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#eaf1fc";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    x.fillStyle =
      "rgba(" +
      ((150 + Math.random() * 60) | 0) +
      "," +
      ((170 + Math.random() * 60) | 0) +
      ",255," +
      (0.05 + Math.random() * 0.08) +
      ")";
    x.beginPath();
    x.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      6 + Math.random() * 30,
      3 + Math.random() * 14,
      Math.random() * 3,
      0,
      6.3,
    );
    x.fill();
  }
  for (let i = 0; i < 2500; i++) {
    x.fillStyle = "rgba(255,255,255," + Math.random() * 0.5 + ")";
    x.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 40);
  t.anisotropy = 8;
  t.encoding = THREE.sRGBEncoding;
  const gg = new THREE.PlaneGeometry(300, 300, 150, 150);
  gg.rotateX(-Math.PI / 2);
  const pa = gg.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setY(i, SNH(pa.getX(i), pa.getZ(i) + 100));
  gg.translate(0, 0, 100);
  gg.computeVertexNormals();
  {
    // ανεμοσούρια που τα δείχνει μόνο το χαμηλό φεγγάρι: αλλάζει η κάθετη, όχι το ύψος που πατά ο ήρωας
    const na = gg.attributes.normal,
      n = new THREE.Vector3();
    for (let i = 0; i < na.count; i++) {
      const x = pa.getX(i),
        z = pa.getZ(i),
        a = 0.3 * Math.cos(x * 0.75 + z * 0.42 + 1.6 * Math.sin(z * 0.19)) + 0.18 * Math.cos(z * 0.9 - x * 0.28 + 2 * Math.sin(x * 0.15));
      n.fromBufferAttribute(na, i);
      n.x += a;
      n.z += a * 0.7;
      n.normalize();
      na.setXYZ(i, n.x, n.y, n.z);
    }
  }
  const snowM = new THREE.MeshStandardMaterial({
    color: 0x6a6f78,
    map: t,
    bumpMap: t,
    bumpScale: 1.5,
    roughness: 0.85,
  });
  snowM.normalScale.set(1.7, 1.7);
  // Σκούρο γαλαζόγκριζο στο φεγγάρι, ζεστό κοντά σε φως. Όσο δυνατό κι αν είναι το φως, το χιόνι δεν φτάνει ποτέ στο άσπρο.
  snowM.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <map_fragment>", "vec3 sc0=diffuseColor.rgb;\n#include <map_fragment>\ndiffuseColor.rgb=max(diffuseColor.rgb,sc0*.3);") // οι μαύρες γρατζουνιές της φωτογραφίας
      .replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", "float sl=max(outgoingLight.r,outgoingLight.g);outgoingLight*=mix(vec3(1.),vec3(1.16,.98,.66),smoothstep(.16,.6,sl))/(1.+1.1*sl);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );");
  };
  useTex(snowM, "snow", 34, 34, [0.35, 0.37, 0.41]);
  const g = new THREE.Mesh(gg, snowM);
  NP.add(g);
  // Πατημασιά: σόλα και τακούνι βαθιά στο χιόνι, με μαλακό χείλος.
  const fc = document.createElement("canvas");
  fc.width = 64;
  fc.height = 128;
  {
    const f = fc.getContext("2d"),
      pad = (y, a, b, k, bl, col) => {
        for (let i = bl; i >= 0; i--) {
          f.fillStyle = `rgba(${col},${i ? 0.12 : k})`;
          f.beginPath();
          f.ellipse(32, y, a + i, b + i, 0, 0, 6.3);
          f.fill();
        }
      };
    pad(46, 15, 30, 0.9, 9, "9,14,30");
    pad(100, 12, 14, 0.9, 8, "9,14,30");
    f.fillStyle = "rgba(60,76,112,.55)"; // ίχνη από τη σόλα
    for (let y = 26; y < 72; y += 9) f.fillRect(22, y, 20, 3);
  }
  const ft = new THREE.CanvasTexture(fc);
  ft.encoding = THREE.sRGBEncoding;
  const stepM = new THREE.MeshBasicMaterial({ map: ft, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 }),
    stepG = new THREE.PlaneGeometry(0.56, 0.52).rotateX(-Math.PI / 2).rotateY(Math.PI);
  {
    // οι παλιές πατημασιές προς τον λόφο
    const N = 62,
      m = new THREE.InstancedMesh(stepG, stepM.clone(), N),
      d = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1),
        p = TRAIL(t * 0.97),
        q = TRAIL(t * 0.97 + 0.01),
        th = Math.atan2(q[0] - p[0], q[1] - p[1]),
        s = i % 2 ? 0.17 : -0.17,
        x = p[0] + Math.cos(th) * s,
        z = p[1] - Math.sin(th) * s;
      press(d, x, z, th);
      d.scale.set(1, 1, 1.9);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.frustumCulled = false;
    NP.add(m);
  }
  for (let i = 0; i < 60; i++) {
    const m = new THREE.Mesh(stepG, stepM);
    m.scale.set(0.7, 1, 1.4);
    m.visible = false;
    NP.add(m);
    FP.push(m);
  }
}
{
  const tg = [
      [3.4, 4.6, 0.6],
      [2.6, 3.8, 3],
      [1.7, 3.2, 5.2],
    ],
    tmt = new THREE.MeshStandardMaterial({ color: 0x1c3a2a, roughness: 0.9, flatShading: true }),
    N = 150,
    FIRS = [],
    ims = tg.map((a) => {
      const m = new THREE.InstancedMesh(new THREE.ConeGeometry(a[0], a[1], 8), tmt, N);
      m.frustumCulled = false;
      NP.add(m);
      return m;
    }),
    d = new THREE.Object3D(),
    cp = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 0.9 }),
      N * 3,
    );
  cp.frustumCulled = false;
  NP.add(cp);
  for (let i = 0; i < N; i++) {
    let x, z;
    do {
      // τα μισά στην κοιλάδα, τα άλλα πάνω στους λόφους
      const up = i % 2;
      x = (Math.random() - 0.5) * (up ? 210 : 100);
      z = up ? 5 + Math.random() * 215 : 55 + Math.random() * 95;
    } while (Math.abs(x) < 8 || (Math.abs(x) < 14 && z > 118) || (i % 2 && hills(x, z) < 3) || onTrail(x, z));
    const sc = 0.8 + Math.random() * 0.6;
    TRE.push([x, z, 2.4 * sc]);
    FIRS.push([x, SNH(x, z) - 0.2, z, 9.5 * sc]);
    tg.forEach((a, k) => {
      d.position.set(x, (a[2] + a[1] / 2) * sc + SNH(x, z), z);
      d.scale.setScalar(sc);
      d.updateMatrix();
      ims[k].setMatrixAt(i, d.matrix);
      d.position.set(x, (a[2] + a[1] * 0.75) * sc + SNH(x, z), z);
      d.scale.set(a[0] * 0.55 * sc, a[1] * 0.5 * sc, a[0] * 0.55 * sc);
      d.updateMatrix();
      cp.setMatrixAt(i * 3 + k, d.matrix);
    });
  }
  // Οι κώνοι αντικαθίστανται από χιονισμένα έλατα μόλις φορτώσουν οι εικόνες τους.
  useTreeCards(NP, ["fir_1.webp", "fir_2.webp", "fir_3.webp"], FIRS, ims.concat(cp), 0.6);
  // Το σπίτι χτίζεται στο js/15a-house.js. Εδώ μένουν μόνο το κούφωμα και η πόρτα που ανοίγει.
  introHouse(NP, lcv);
  [75, 95, 112].forEach((z) =>
    [-3.6, 3.6].forEach((x) => {
      const q = new THREE.Group();
      q.position.y = SNH(x, z);
      KIT.post(q, x, z, x < 0 ? 1 : -1); // φανοστάτης με δικό του φως (js/11c-kit.js)
      NP.add(q);
    }),
  );
  const km = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  [
    [new THREE.TorusGeometry(0.07, 0.022, 8, 14), 0, 0.2],
    [new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), 0, 0],
    [new THREE.BoxGeometry(0.08, 0.03, 0.02), 0.05, -0.12],
    [new THREE.BoxGeometry(0.06, 0.03, 0.02), 0.04, -0.04],
  ].forEach((a) => {
    const o = new THREE.Mesh(a[0], km);
    o.position.set(a[1], a[2], 0);
    KY.add(o);
  });
  KY.scale.setScalar(3.2);
  KY.position.set(KEY_AT[0], 1.0, KEY_AT[1]);
  const ks = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: GLOW,
      color: 0xffc830,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  ks.scale.set(0.9, 0.9, 1);
  KY.add(ks);
  NP.add(KY);
  const sp2 = new Float32Array(3300);
  for (let i = 0; i < 1100; i++) {
    sp2[i * 3] = Math.random() * 40 - 20;
    sp2[i * 3 + 1] = Math.random() * 20;
    sp2[i * 3 + 2] = Math.random() * 40 - 20;
    snv[i] = 1 + Math.random() * 1.4;
  }
  SNW.geometry.setAttribute("position", new THREE.BufferAttribute(sp2, 3));
  SNW.frustumCulled = false;
  NP.add(SNW);
}
hallDoor();
const elfN = person({
  coat: 0x2fd16a,
  pants: 0xff3b5c,
  skin: 0xe3c9a8,
  boots: 0x4a2a1a,
  glove: 0x4a2a1a,
  hair: 0x6a3a1a,
  elf: 1,
  s: 1.1,
  who: "dave",
});
elfN.visible = false;
elfN.position.set(4, 0, 121);
$("idlg").onclick = () => advanceDlg();
function advanceDlg() {
  if (INT.on && $("note").style.display === "block") {
    $("note").style.display = "none";
    $("note").style.pointerEvents = "none";
    return;
  }
  if (TLK.on) {
    nextLine();
    return;
  }
  if (!INT.dlgOn) return;
  INT.dl++;
  snd(420, 0.08, "sine", 0.1, 0);
  if (INT.dl < DL.length) {
    $("idlg").querySelector("p").textContent = DL[INT.dl];
  } else {
    INT.dlgOn = false;
    $("idlg").style.display = "none";
    INT.p = 3;
    INT.open = true;
  }
}
const IM = { on: false, g: null, iv: 0, n: 0 };
function startIntroMusic() {
  if (!AC || IM.on) return;
  IM.on = true;
  const g = AC.createGain();
  g.gain.value = 0;
  g.gain.linearRampToValueAtTime(0.55, AC.currentTime + 4);
  const d = AC.createDelay(1);
  d.delayTime.value = 0.5;
  const fb = AC.createGain();
  fb.gain.value = 0.38;
  const lp = AC.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1800;
  g.connect(AOUT());
  g.connect(d);
  d.connect(lp);
  lp.connect(fb);
  fb.connect(d);
  lp.connect(AOUT());
  IM.g = g;
  const CH = [
      [110, 164.8, 220, 261.6],
      [87.3, 130.8, 174.6, 220],
      [73.4, 110, 146.8, 174.6],
      [82.4, 123.5, 164.8, 207.7],
    ],
    BN = [880, 784, 659, 587, 523, 440];
  const pad = (f, t, dur) => {
    [-3, 3].forEach((c) => {
      const o = AC.createOscillator(),
        e = AC.createGain();
      o.type = "sine";
      o.frequency.value = f;
      o.detune.value = c;
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(0.045, t + 3);
      e.gain.setValueAtTime(0.045, t + dur - 3);
      e.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(e);
      e.connect(g);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  };
  const bell = (f, t, v) => {
    [
      [1, 1],
      [2.76, 0.35],
    ].forEach((a) => {
      const o = AC.createOscillator(),
        e = AC.createGain();
      o.type = "sine";
      o.frequency.value = f * a[0];
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(v * a[1], t + 0.01);
      e.gain.exponentialRampToValueAtTime(0.0005, t + 3.2);
      o.connect(e);
      e.connect(g);
      o.start(t);
      o.stop(t + 3.3);
    });
  };
  const bar = () => {
    if (mMute || state === "paused") return;
    const t = AC.currentTime + 0.1,
      ch = CH[IM.n++ % 4];
    ch.forEach((f) => pad(f, t, 8.5));
    [1.5, 4, 6].forEach((o) => {
      if (Math.random() < 0.8)
        bell(BN[Math.floor(Math.random() * BN.length)], t + o + Math.random() * 0.4, 0.05);
    });
  };
  bar();
  IM.iv = setInterval(bar, 8000);
}
function stopIntroMusic() {
  if (!IM.on) return;
  IM.on = false;
  clearInterval(IM.iv);
  const g = IM.g;
  g.gain.cancelScheduledValues(AC.currentTime);
  g.gain.setValueAtTime(g.gain.value, AC.currentTime);
  g.gain.linearRampToValueAtTime(0, AC.currentTime + 1.8);
}
function startIntro3D() {
  initAudio();
  startIntroMusic();
  $("ov").style.display = "none";
  INT.on = true;
  INT.p = 0;
  INT.dl = 0;
  INT.dlgOn = false;
  INT.open = false;
  INT.fade = false;
  state = "play";
  lvl = "down";
  climb = false;
  cPipe = false;
  PL.set(0, 0, 113);
  FP.forEach((m) => (m.visible = false));
  INT.lx = 0;
  INT.lz = 113;
  player.rotation.y = 0;
  camYaw = 0;
  pitch = 0;
  camPos.set(0, 2.4, 109);
  KY.visible = true;
  KY.position.set(KEY_AT[0], 1.0, KEY_AT[1]);
  elfN.visible = false;
  elfN.position.set(0, 0, 126);
  INT.t = 0;
  INT.eph = 0;
  INT.mv = false;
  NP.visible = true;
  HOUSE.a = 0;
  HOUSE.creak = false;
  HOUSE.gy = SNH(0, 113);
  INT.enter = false;
  moon.intensity = POST.on ? 1.7 : 1.1;
  lantern.intensity = 2;
  amb.intensity = 0.75;
  amb.color.setHex(AMB_OUT);
  scene.fog.density = 0.014;
  scene.fog.color.setHex(0x0e1a38);
  scene.background.setHex(0x0e1a38);
  rend.toneMappingExposure = 1.2;
  torch.intensity = 0;
  cone.visible = false;
  st = "out";
  tm = 1e9;
  const f = $("fade");
  f.style.transition = "none";
  f.style.opacity = 0;
  setTimeout(() => {
    f.style.transition = "opacity .8s";
  }, 60);
  say("A blizzard. A key is hidden on the hill. Use W A S D to move.", 5000);
}
function endIntro() {
  stopIntroMusic();
  INT.on = false;
  INT.enter = false;
  jy = 0;
  vy = 0;
  INT.done = true;
  NP.visible = false;
  elfN.visible = false;
  moon.intensity = 0;
  lantern.intensity = 0;
  scene.fog.density = 0.075;
  scene.fog.color.setHex(DARK_IN);
  scene.background.setHex(DARK_IN);
  amb.color.setHex(AMB_IN);
  rend.toneMappingExposure = 0.85;
  cone.visible = true;
  $("idlg").style.display = "none";
  origGo();
  setTimeout(() => {
    $("fade").style.opacity = 0;
    say("TASK 1 — Find the key in the corner by the fireplace.", 6000);
  }, 300);
}
function introStep(dt) {
  const mvi = moveIn(dt),
    fw = mvi.fw,
    sd = mvi.sd,
    go = 4.2 * mvi.k * dt,
    x0 = PL.x,
    z0 = PL.z;
  let mv = false;
  if (keys.ArrowUp) pitch = Math.min(1, pitch + 1.4 * dt);
  if (keys.ArrowDown) pitch = Math.max(-1.1, pitch - 1.4 * dt);
  if ((fw || sd) && !INT.dlgOn && !INT.enter) {
    const Y = camYaw,
      dx0 = Math.sin(Y) * fw - Math.cos(Y) * sd,
      dz0 = Math.cos(Y) * fw + Math.sin(Y) * sd,
      dd = Math.hypot(dx0, dz0) || 1;
    player.rotation.y += ad(player.rotation.y, Math.atan2(dx0, dz0)) * Math.min(1, dt * 10);
    PL.x = clamp(PL.x + (dx0 / dd) * go, -45, 45);
    // μέσα μπαίνει μόνο από την πόρτα, και μόνο όταν αυτή έχει ανοίξει
    PL.z = clamp(
      PL.z + (dz0 / dd) * go,
      55,
      (INT.p >= 3 && HOUSE.a > 0.45 && Math.abs(PL.x) < 0.85) || PL.z > 124.3 ? 127.6 : 124.2,
    );
    // Μπροστά στην πόρτα ο παίκτης «μαζεύεται» απαλά προς το κέντρο της, αντί να κολλάει στις παραστάδες.
    if (INT.p >= 3 && PL.z > 123.4 && Math.abs(PL.x) < 1.4)
      PL.x += (clamp(PL.x, -0.5, 0.5) - PL.x) * Math.min(1, dt * 7);
    if (PL.z > 124.5) PL.x = clamp(PL.x, -0.8, 0.8);
    mv = true;
  }
  // Μόλις περάσει το κατώφλι, συνεχίζει να περπατά μόνος του στον διάδρομο ενώ η πόρτα κλείνει πίσω
  // του και η εικόνα σβήνει. Έτσι η είσοδος δεν σταματά πουθενά.
  if (INT.p >= 3 && !INT.enter && PL.z > 125.2) {
    INT.enter = true;
    INT.fade = true;
    $("fade").style.opacity = 1;
    later(INT.back ? backInside : endIntro, 800);
  }
  if (INT.enter) {
    PL.z = Math.min(127.8, PL.z + 3.6 * dt);
    PL.x += (0 - PL.x) * Math.min(1, dt * 6);
    player.rotation.y += ad(player.rotation.y, 0) * Math.min(1, dt * 10);
    mv = true;
  }
  // Δέντρα, στύλοι, ταφόπλακες: τα γλιστρά γύρω γύρω. Αν ο κύκλος τους τον έβγαζε έξω από την αυλή (ή μέσα στον τοίχο του
  // σπιτιού) ή πάνω στο διπλανό τους, μένει εκεί που ήταν.
  {
    const hit = () => TRE.find((t) => Math.hypot(PL.x - t[0], PL.z - t[1]) < t[2] - 1e-4),
      zMax = Math.max(124.2, z0);
    for (let k = 0, t; k < 4 && (t = hit()); k++) {
      const dx = PL.x - t[0],
        dz = PL.z - t[1],
        d = Math.hypot(dx, dz) || 1;
      PL.x = clamp(t[0] + (dx / d) * t[2], -45, 45);
      PL.z = clamp(t[1] + (dz / d) * t[2], 55, zMax);
    }
    if (hit() && !TRE.some((t) => Math.hypot(x0 - t[0], z0 - t[1]) < t[2] - 1e-3)) PL.set(x0, PL.y, z0);
  }
  INT.mv = mv;
  {
    // το σκαλί και η βεράντα ανεβαίνονται ομαλά, όχι με πήδημα
    // Στη βεράντα και μέσα στο σπίτι το δάπεδο έχει σταθερό ύψος· το χιόνι από κάτω ανεβοκατεβαίνει,
    // και αν το προσθέταμε ο ήρωας θα βούλιαζε στο πάτωμα.
    const gh0 = groundAt(PL.x, PL.z);
    HOUSE.gy += (gh0 - HOUSE.gy) * Math.min(1, dt * 12);
    const gh = HOUSE.gy;
    if (jh && vy === 0 && jy <= 0.01) vy = 7.2;
    if (vy !== 0 || jy > 0.001) {
      vy -= 22 * dt;
      jy += vy * dt;
      if (jy <= 0 && vy <= 0) {
        jy = 0;
        vy = 0;
      }
    } else jy = 0;
    PL.y = gh + jy;
  }
  if (mv && jy < 0.05 && Math.hypot(PL.x - INT.lx, PL.z - INT.lz) > 0.85) {
    INT.lx = PL.x;
    INT.lz = PL.z;
    const m = FP[INT.fi++ % 60],
      th = player.rotation.y,
      sd2 = (INT.side ^= 1) ? 0.16 : -0.16;
    m.visible = true;
    press(m, PL.x + Math.cos(th) * sd2, PL.z - Math.sin(th) * sd2, th);
  }
  SNW.position.set(PL.x, SNH(PL.x, PL.z), PL.z);
  {
    const a = SNW.geometry.attributes.position.array;
    {
      const tt = performance.now();
      for (let i = 0; i < 1100; i++) {
        a[i * 3 + 1] -= snv[i] * dt;
        a[i * 3] += dt * (1.2 + Math.sin(tt / 1700 + i) * 0.8);
        a[i * 3 + 2] += Math.sin(tt / 2300 + i * 0.7) * dt * 0.7;
        if (a[i * 3 + 1] < 0) a[i * 3 + 1] = 20;
        if (a[i * 3] > 20) a[i * 3] = -20;
        if (a[i * 3 + 2] > 20) a[i * 3 + 2] = -20;
        if (a[i * 3 + 2] < -20) a[i * 3 + 2] = 20;
      }
    }
    SNW.geometry.attributes.position.needsUpdate = true;
  }
  KY.rotation.y += dt * 1.5;
  KY.position.y = 1 + SNH(KY.position.x, KY.position.z) + 0.12 * Math.sin(performance.now() / 500);
  houseTick(performance.now() / 1000);
  const e = elfN,
    dxe = PL.x - e.position.x,
    dze = PL.z - e.position.z,
    de = Math.hypot(dxe, dze) || 1;
  let em = false;
  // Πρώτη σκέψη πολλών: κατευθείαν στην πόρτα. Τους απαντά μια κλειδαριά και το κλειδί.
  const atDoor = INT.p === 0 && Math.abs(PL.x) < 1.6 && PL.z > 123.2;
  if (atDoor && !INT.knock) say("Locked. The key is on the hill.", 2500);
  INT.knock = atDoor;
  if (INT.p === 0 && Math.hypot(PL.x - KY.position.x, PL.z - KY.position.z) < 2) {
    INT.p = 1;
    INT.t = 0;
    KY.visible = false;
    snd(880, 0.3, "sine", 0.25, 200);
    const n = $("note");
    n.innerHTML =
      "<small>A note under the key</small><p>Go to the General's house.</p><small style='margin-top:12px;margin-bottom:0'>Tap the note to close it</small>";
    n.style.display = "block";
    n.style.pointerEvents = "auto";
    n.style.cursor = "pointer";
    n.onclick = () => {
      n.style.display = "none";
      n.style.pointerEvents = "none";
      n.onclick = null;
    };
    say("You found a key. There is a note under it.", 3500);
  } else if (INT.p === 1) {
    INT.t += dt;
    if (INT.t > 3.5) {
      INT.open = true;
      e.visible = true;
      e.position.set(0, 0, 126);
      INT.p = 1.5;
      say("Someone is coming out of the house...", 3000);
    }
  } else if (INT.p === 1.5) {
    e.rotation.y = Math.atan2(dxe, dze);
    if (e.position.z > 124.6 && HOUSE.a < 0.7) {
      // περιμένει πίσω από την πόρτα μέχρι να ανοίξει
    } else if (de > 3.5) {
      // έρχεται προς το μέρος σου, αλλά δεν ανεβαίνει στον λόφο: σε περιμένει στην αρχή του μονοπατιού
      const wx = clamp(PL.x, -5, 5) - e.position.x,
        wz = Math.max(PL.z, 111) - e.position.z,
        wd = Math.hypot(wx, wz);
      if (wd > 0.3) {
        e.position.x += (wx / wd) * 3.2 * dt;
        e.position.z += (wz / wd) * 3.2 * dt;
        em = true;
      }
    } else {
      INT.p = 2;
      INT.dl = 0;
      INT.dlgOn = true;
      const b = $("idlg");
      b.querySelector("p").textContent = DL[0];
      b.style.display = "block";
    }
  } else if (INT.p === 2) e.rotation.y = Math.atan2(dxe, dze);
  else if (INT.p === 3) {
    const tx = 0 - e.position.x,
      tz = 123.5 - e.position.z,
      dd = Math.hypot(tx, tz);
    e.rotation.y = Math.atan2(tx, tz);
    if (dd > 0.4) {
      e.position.x += (tx / dd) * 3.2 * dt;
      e.position.z += (tz / dd) * 3.2 * dt;
      em = true;
    } else INT.p = 3.5;
  } else if (INT.p === 3.5) {
    e.rotation.y = 0;
    if (HOUSE.a > 0.7) {
      e.position.z += 3.2 * dt;
      em = true;
    }
    if (e.position.z > 126.5) {
      e.visible = false;
      INT.p = 4;
      say("Follow the worker into the house!", 4000);
    }
  }
  e.position.y = groundAt(e.position.x, e.position.z);
  if (em) INT.eph += dt * 9;
  walk(e, INT.eph, em ? 0.9 : 0);
  // Η πόρτα ανοίγει όταν πλησιάζει ο εργάτης (όποτε μπαίνει ή βγαίνει) ή ο παίκτης αφού του επιτραπεί
  // να μπει, και κλείνει πίσω τους. Όταν ο παίκτης περάσει το κατώφλι, κλείνει πίσω του και μετά
  // αλλάζει η σκηνή.
  const nearDoor = (x, z, r) => Math.abs(x) < 1.6 && Math.abs(z - 125) < r,
    inside = PL.z > 125.9;
  houseDoor(
    !inside && ((e.visible && nearDoor(e.position.x, e.position.z, 2.3)) || (INT.p >= 3 && nearDoor(PL.x, PL.z, 4.4)))
      ? 1
      : 0,
    dt,
  );
  outsideStep(dt);
}

// ---- Έξοδος από το σπίτι και επιστροφή ----
// Από την εξώπορτα του χολ (πάνω επίπεδο, πίσω από το σημείο εκκίνησης) ο παίκτης μπορεί να βγει ξανά
// στην αυλή. Εκεί τον περιμένει ο Στρατηγός: στέκεται ακίνητος στο μονοπάτι, μετά ορμάει. Η μόνη
// διαφυγή είναι πίσω από την πόρτα. Όσο ο παίκτης είναι έξω, το χολ «παγώνει» όπως το άφησε.
const OUT = { cd: 0, said: 0, S: null };
function frontDoorStep(dt) {
  OUT.cd = Math.max(0, OUT.cd - dt);
  OUT.said = Math.max(0, OUT.said - dt);
  if (!INT.done || lvl !== "up" || climb || cPipe || OUT.cd > 0) return;
  if (!OUT.hint && Math.abs(PL.x) < 2.5 && PL.z > 11.2 && PL.z < 13 && Math.abs(Math.cos(player.rotation.y) - 1) < 0.6) {
    OUT.hint = true;
    say("The front door. You could still walk out...", 3500);
  }
  // βγαίνει μόνο όποιος περπατά προς την πόρτα (μπροστά της υπάρχει και η σκάλα του νότιου τοίχου)
  if (Math.abs(PL.x) > 1.1 || PL.z < 14 || Math.cos(player.rotation.y) < 0.5) return;
  if (st !== "out") {
    if (OUT.said <= 0) {
      OUT.said = 4;
      say("Not now. He is inside the house!", 2500);
    }
    return;
  }
  goOutside();
}
function goOutside() {
  OUT.cd = 2;
  OUT.S = {
    lvl,
    jy,
    amb: amb.intensity,
    torch: torch.intensity,
    sv: santa.visible,
    sp: santa.position.clone(),
    sr: santa.rotation.y,
  };
  const f = $("fade");
  f.style.opacity = 1;
  later(() => {
    INT.on = true;
    INT.back = true;
    INT.p = 10;
    INT.t = 0;
    INT.fade = false;
    INT.enter = false;
    HOUSE.gy = HOUSE.floor;
    INT.dlgOn = false;
    lvl = "down";
    climb = false;
    cPipe = false;
    jy = 0;
    vy = 0;
    PL.set(0, HOUSE.floor, 124.1);
    player.rotation.y = Math.PI;
    camYaw = Math.PI;
    pitch = 0;
    camPos.set(0, 2.6, 126);
    KY.visible = false;
    elfN.visible = false;
    NP.visible = true;
    HOUSE.a = 1;
    HOUSE.creak = true;
    HOUSE.panic = true;
    moon.intensity = 0.7;
    lantern.intensity = 2;
    amb.intensity = 0.5;
    amb.color.setHex(AMB_OUT);
    scene.fog.density = 0.02;
    scene.fog.color.setHex(0x12060a);
    scene.background.setHex(0x12060a);
    rend.toneMappingExposure = 1.05;
    torch.intensity = 0;
    cone.visible = false;
    santa.visible = true;
    santa.position.set(0, SNH(0, 99), 99);
    santa.rotation.y = 0;
    walk(santa, 0, 0);
    snd(55, 2.5, "sawtooth", 0.25, -15);
    f.style.opacity = 0;
    say("Something is standing on the path.", 2600);
  }, 500);
}
function outsideStep(dt) {
  if (!INT.back) return;
  const dx = PL.x - santa.position.x,
    dz = PL.z - santa.position.z,
    d = Math.hypot(dx, dz) || 1;
  if (INT.p === 10) {
    INT.t += dt;
    if (INT.t > 2.6 || PL.z < 121.8) {
      INT.p = 11;
      screamSnd(false, "keep"); // αρχίζει να σε κυνηγά: μένει κοφτό
      noise(0.5, 0.5, "keep");
      say("RUN! Back inside!", 3000);
    }
  } else if (INT.p === 11) {
    santa.rotation.y = Math.atan2(dx, dz);
    if (PL.z < 125.6) {
      santa.position.x += (dx / d) * 7 * dt;
      santa.position.z = Math.min(123.2, santa.position.z + (dz / d) * 7 * dt);
      santa.position.y = groundAt(santa.position.x, santa.position.z);
      INT.eph += dt * 7;
      walk(santa, INT.eph, 1);
    } else walk(santa, 0, 0);
    if (d < 2.3 && PL.z < 125.6 && !INT.fade) {
      // σε πρόλαβε: τρόμαγμα και πίσω στο χολ
      INT.p = 12;
      INT.fade = true;
      if (!CAUGHT.show(backInside, santa)) scare(true, backInside); // ο ίδιος ο Στρατηγός (js/21b-caught.js)
    }
  }
}
function backInside() {
  const S = OUT.S || {};
  stopIntroMusic();
  INT.on = false;
  INT.back = false;
  INT.fade = false;
  INT.enter = false;
  HOUSE.panic = false;
  NP.visible = false;
  moon.intensity = 0;
  lantern.intensity = 0;
  scene.fog.density = 0.075;
  scene.fog.color.setHex(DARK_IN);
  scene.background.setHex(DARK_IN);
  amb.color.setHex(AMB_IN);
  if (S.amb != null) amb.intensity = S.amb;
  if (S.torch != null) torch.intensity = S.torch;
  rend.toneMappingExposure = 0.85;
  cone.visible = true;
  santa.visible = !!S.sv;
  if (S.sp) santa.position.copy(S.sp);
  santa.rotation.y = S.sr || 0;
  walk(santa, 0, 0);
  lvl = S.lvl || "up";
  jy = S.jy || 0;
  vy = 0;
  PL.set(0, IY, 12);
  player.rotation.y = Math.PI;
  camYaw = Math.PI;
  camPos.set(0, IY + 2.4, 14);
  OUT.cd = 2.5;
  noise(0.22, 0.55);
  snd(58, 0.35, "sine", 0.5, -25);
  setTimeout(() => {
    $("fade").style.opacity = 0;
    say("The door slams shut behind you.", 3500);
  }, 300);
}
