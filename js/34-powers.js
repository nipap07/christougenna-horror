// Ιδιότητες των ηρώων (ιδέα του Πέτρου, 29/12). Ο παίκτης φορά μια μορφή και έχει τη δύναμή της· οι σκοτεινές μορφές έχουν
// την ίδια με τον ήρωά τους. Survivor, Cleaner, Grandpa και Shadow δεν έχουν καμία.
//
//   Creature τρέχει πιο γρήγορα · Priest σταματά τον χρόνο · Butcher ζωή 200, πιο αργός (χωρίς κουμπί) · Doctor πετά τη βελόνα
//   στον Στρατηγό · Executioner μεγάλο άλμα · Stoker βάζει φωτιά στο λάδι του · General στρέφει τους κακούς στον αληθινό
//
// ΚΑΝΟΝΑΣ: η δύναμη είναι μία ανάσα, όχι συνήθεια. Ένα κυνηγητό στο σπίτι κρατά 20 έως 40 δευτερόλεπτα, άρα με αναμονή 30 και πάνω
// βοηθά μία φορά στο καθένα. Όλοι οι αριθμοί είναι στον πίνακα N. Η αναμονή (cd) αρχίζει όταν τελειώσει η δύναμη.
//
// Ο υπόλοιπος κώδικας ρωτά μόνο:
//   POW.wd(dt)      ο χρόνος του κόσμου: 0 όσο ο Priest τον έχει σταματήσει
//   POW.safe(g)     αυτός ο εχθρός δεν μπορεί να αγγίξει τώρα τον παίκτη (χρόνος, φωτιά ανάμεσά τους, διαταγή, άλμα)
//   POW.caught()    τον έπιασαν: true αν ο Butcher άντεξε      POW.hp(v)  πόση ζωή κόβει ένα χτύπημα v (0-1 των 100)
//   POW.pace()      πόσο πιο γρήγορα ή αργά κινείται            POW.fly(dt)  true όσο το άλμα κρατά τον έλεγχο του σώματος
// Τίποτα δεν αποθηκεύεται, εκτός από το σημάδι pw στο πέρασμα που παίζεται (τα ρεκόρ του μένουν χωριστά, js/32-rewards.js).
// Δοκιμή: tools/sim/powers.test.js
const POW = (() => {
  const N = {
    plasma: { t: 6, cd: 35, k: 1.65 }, // στα τέσσερα (js/34a-quad.js)· k: φορές πιο γρήγορα (6,9 μ/δ· ο πιο γρήγορος διώκτης έχει 5,3)
    archiereas: { t: 4, cd: 60 }, // η πιο δυνατή, άρα και η πιο σπάνια
    chasapis: { slow: 0.9, grace: 3 }, // 3,8 μ/δ αντί για 4,2· grace: τόσο μένουν σαστισμένοι οι κακοί αφού τον πιάσουν
    giatros: { t: 0, cd: 45, miss: 15, away: 70, far: 18, v: 17, stag: 1.6 }, // away: τόσα δευτερόλεπτα παραπάνω λείπει ο Στρατηγός (κανονικά 8 έως 13)
    nutcracker: { t: 0, cd: 20, far: 8.5, up: 3.8, v: 7.3 }, // v: μέτρα το δευτερόλεπτο στον αέρα· // το απλό άλμα έχει ύψος 1,2
    thermastis: { t: 8, cd: 40, n: 24, step: 0.5, r: 0.62 }, // λάδι ως 12 μέτρα· r: τόσο κοντά στη φωτιά φτάνει ο εχθρός
    santa: { t: 7, cd: 45 },
  };
  const OZ = 400,
    hyp = Math.hypot,
    S = { N, key: "", on: 0, cd: 0, cdMax: 1, stop: false, order: 0, grace: 0, wound: 0, stag: 0, fast: false, two: false, air: false, oil: [], burn: 0, log: [] };
  const base = (k) => String(k || "").replace(/2$/, "");
  const house = () => !INT.on && !PRI.on,
    yard = () => INT.on && !LVL.on;

  // ---- Εικονίδια ----
  const I = (s) => "<svg class=\"ic pwI\" viewBox=\"0 0 64 64\" aria-hidden=\"true\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"4.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\">" + s + "</g></svg>";
  const ICON = {
    plasma: I("<path d='M30 14l18 18-18 18M44 14l14 18-14 18M6 22h14M4 32h20M6 42h14'/>"),
    archiereas: I("<circle cx='32' cy='32' r='24'/><path d='M25 22v20M39 22v20'/>"),
    chasapis: I("<path d='M26 50C4 36 4 16 17 15q7 0 9 8 2-8 9-8c12 1 12 20-9 35z' fill='currentColor' fill-opacity='.85'/><path d='M42 15c15-2 20 17-4 34'/>"),
    giatros: I("<circle cx='32' cy='32' r='17'/><path d='M32 5v14M32 45v14M5 32h14M45 32h14'/><circle cx='32' cy='32' r='2.500' fill='currentColor'/>"),
    nutcracker: I("<path d='M6 52C14 6 44 4 53 40M42 33l11 9 7-13M4 58h14M46 58h14'/>"),
    thermastis: I("<path d='M33 5c3 12 17 16 17 32a18 18 0 0 1-36 0c0-8 5-12 7-18 3 4 5 5 6 9 5-6 7-13 6-23z' fill='currentColor' fill-opacity='.3'/><path d='M6 59h52'/>"),
    santa: I("<path d='M8 26v12h9l19 12V14L17 26zM45 23q6 9 0 18M52 15q11 17 0 34'/>"),
  };
  const POWERS = {};
  Object.keys(N).forEach((k) => (POWERS[k] = { i: ICON[k], active: k !== "chasapis", t: N[k].t || 0, cd: N[k].cd || 0 }));
  ["nutcracker", "giatros", "archiereas", "chasapis", "thermastis", "plasma"].forEach((k) => (POWERS[k + "2"] = POWERS[k]));
  window.POWERS = POWERS;

  // ---- Ποιος ήρωας παίζει, και πότε επιτρέπεται η δύναμη ----
  const hero = () => (window.SG_FORM ? (N[base(SG_FORM.now())] ? base(SG_FORM.now()) : "") : "");
  // Σκηνές της ιστορίας: διάλογοι, αυλή, η αρπαγή από τον Στρατηγό, επιθεώρηση, σκάλες ανάμεσα σε χώρους, το τέλος.
  const busy = () =>
    state !== "play" || TLK.on || AMB.on || yard() || INT.enter || hurt >= 0.999 || P8.end || SHOCK.on || +$("fade").style.opacity > 0.02 ||
    (PRI.on && (PRI.vph === 1 || PRI.vph === 2 || PRI.done || PRI.kp)) ||
    (LVL.on && (!!LVL.ride || LVL.outro || LVL.won || LVL.lock > 0));
  const floorOK = () => !climb && !cPipe && !onR && vy === 0 && jy < 0.05 && !(PRI.on && !PRI.free);
  // ο «Στρατηγός» κάθε τόπου: ο ίδιος, το ρομπότ του στη φυλακή, το τέρας της πίστας
  const boss = () => {
    if (LVL.on) {
      let b = null,
        d = 99;
      LVL.foes.forEach((f) => {
        const r = hyp(f.g.position.x - PL.x, f.g.position.z - PL.z);
        if (f.g.visible && f.g.position.y > -0.3 && r < d) (d = r), (b = f.g); // κάτω από τον πάγο δεν τον φτάνει τίποτα
      });
      return b;
    }
    if (PRI.on) return PRI.vph === 7 && santa.visible ? santa : null;
    return santa.visible && st !== "out" ? santa : null;
  };
  // Όσοι εχθροί υπάρχουν τώρα. w: εργάτης, ax: φρουρός που πάει πάνω κάτω σε μία γραμμή
  const LIST = [];
  const list = () => {
    LIST.length = 0;
    const add = (g, o) => g.visible && LIST.push({ g, o });
    if (LVL.on) LVL.foes.forEach((f) => f.g.position.y > -0.3 && add(f.g, f));
    else if (PRI.on) {
      add(santa, santa);
      if (!PRI.fac) PRI.g.forEach((f) => add(f.g, { ax: f, go: () => f.go && f.go.length }));
      else if (!PRI.lever) FAC.w.forEach((w) => add(w.f.g, { ax: w }));
    } else {
      add(santa, santa);
      AW.forEach((f) => add(f.g, f));
      if (WATCH.on) add(WATCH.g, WATCH);
      elves.forEach((e) => !e.dead && !e.dave3 && lvl === "down" && add(e.g, { w: e }));
    }
    return LIST;
  };
  const threat = () => {
    if (LVL.on) return LVL.foes.some((f) => f.g.visible && f.g.position.y > -0.3 && hyp(f.g.position.x - PL.x, f.g.position.z - PL.z) < 20);
    if (PRI.on) return PRI.vph === 7 || list().some((q) => q.o.ax && hyp(q.g.position.x - PL.x, q.g.position.z - PL.z) < 12);
    return st === "chase" || AW.length > 0 || WATCH.on;
  };
  S.can = () => {
    if (!S.key || S.key === "chasapis" || S.on > 0 || S.cd > 0 || S.jump || S.shot || busy()) return false;
    if (S.key === "nutcracker") return floorOK();
    if (S.key === "thermastis") return S.oil.length > 0;
    if (S.key === "santa") return threat();
    if (S.key === "giatros") return !climb && !cPipe && !!boss() && hyp(boss().position.x - PL.x, boss().position.z - PL.z) < N.giatros.far;
    return true;
  };
  const rest = (t) => (S.cd = S.cdMax = t);
  S.use = () => {
    if (!S.can()) {
      if (state === "play" && S.key) snd(120, 0.08, "sine", 0.12, -20);
      return false;
    }
    const n = N[S.key];
    S.log.push(S.key);
    if (S.key === "plasma") (S.on = n.t), (S.fast = true), noise(0.35, 0.16), snd(90, 0.5, "sawtooth", 0.16, 60);
    else if (S.key === "archiereas") halt(true);
    else if (S.key === "nutcracker") return leap();
    else if (S.key === "giatros") shoot();
    else if (S.key === "thermastis") ignite();
    else if (S.key === "santa") {
      S.on = S.order = n.t;
      atk = 0.35;
      snd(105, 0.5, "sawtooth", 0.42, -30);
      snd(70, 0.9, "sawtooth", 0.3, -22);
      noise(0.25, 0.14);
    }
    return true;
  };
  const end = () => {
    if (S.key === "archiereas") halt(false);
    if (S.key === "santa" && house() && st === "chase") GN.lost = Math.max(GN.lost, 4.5); // ο αληθινός σε έχει σχεδόν χάσει: χρειάζονται άλλα 2,5 δευτερόλεπτα κρυμμένος
    S.on = S.order = 0;
    S.fast = false;
    if (S.key) rest(N[S.key].cd);
  };

  // ==== PRIEST: ο χρόνος ====
  // Παγώνουν κόσμος, εχθροί, ήχοι και όσα χρονόμετρα πειράζουν τον παίκτη (βόμβα, κρύο, πάγος). Το ρολόι της αποστολής συνεχίζει:
  // αλλιώς όποιος σταματά τον χρόνο θα έκανε καλύτερο χρόνο χωρίς να παίξει καλύτερα.
  const veil = document.createElement("div");
  veil.id = "pwVeil";
  document.body.appendChild(veil);
  function halt(on) {
    S.stop = on;
    if (on) S.on = N.archiereas.t;
    if (!POST.on) veil.style.opacity = on ? 1 : 0;
    snd(on ? 392 : 196, on ? 1.9 : 0.9, "sine", 0.17, on ? -190 : 150);
    if (!AC) return;
    try {
      const t = AC.currentTime;
      if (mg) mg.gain.cancelScheduledValues(t), mg.gain.setValueAtTime(on ? 0.85 : 0.0001, t), mg.gain.linearRampToValueAtTime(on ? 0.0001 : 0.85, t + 0.25);
      if (SIR) SIR.g.gain.value = on ? 0 : 0.11;
    } catch (e) {}
  }
  S.wd = (dt) => (S.stop ? 0 : dt);

  // ==== BUTCHER ====
  S.hp = (v) => (S.two ? v / 2 : v);
  // Τον έπιασαν. Μένει όρθιος αν του μένει ζωή πάνω από 100· οι κακοί σαστίζουν για λίγο και μπορεί να φύγει.
  S.caught = () => {
    if (!S.two || hurt > 0.4999) return false;
    hurt += 0.5;
    S.grace = N.chasapis.grace;
    hud();
    snd(210, 0.5, "sawtooth", 0.4, -130);
    snd(58, 0.7, "triangle", 0.7, -25);
    noise(0.25, 0.3);
    return true;
  };
  S.pace = () => (S.fast ? N.plasma.k : S.two ? N.chasapis.slow : 1);

  // ==== GENERAL: η διαταγή ====
  // Ποιον κυνηγούν τώρα τα τέρατα του σπιτιού: τον αληθινό, ή την πόρτα απ' όπου έφυγε.
  const EVZ = { g: null };
  const herd = (f, i, dt) => {
    const p = f.g.position,
      out = !santa.visible,
      R = out ? 0.6 : 1.5,
      tx = (out ? door[0] * 0.82 : santa.position.x) + Math.cos(i * 1.7) * R,
      z0 = (out ? door[1] : santa.position.z) + Math.sin(i * 1.7) * R,
      w = p.z < ZN !== z0 < ZN, // ο τοίχος του εργαστηρίου περνιέται μόνο από την πόρτα
      s = p.z < ZN ? -1 : 1,
      dx = (w ? 9 : tx) - p.x,
      dz = (w ? ZN + (Math.abs(p.x - 9) > 0.65 ? s : -s) * 1.6 : z0) - p.z,
      d = hyp(dx, dz);
    if (d > 0.5) evzMove(f, dx, dz, d, 2.9, dt);
    f.g.rotation.y = d > 0.5 ? Math.atan2(dx, dz) : Math.atan2(santa.position.x - p.x, santa.position.z - p.z);
  };
  // true: αυτό το τέρας δεν κυνηγά τώρα τον παίκτη (js/12-rooms-items.js)
  S.holds = (f, i, dt) => {
    if (S.stop || S.grace > 0) return true;
    if (S.order <= 0) return false;
    herd(f, i, dt);
    return true;
  };

  // ==== STOKER: λάδι και φωτιά ====
  // Μία εντολή σχεδίασης για το λάδι, μία για τις φλόγες, ένα φως. Φτιάχνονται στη φόρτωση για να μην κολλήσει η εικόνα μετά.
  const MAX = N.thermastis.n,
    // λεκές με ακανόνιστη άκρη· αδιάφανος, για να μη φαίνονται οι κύκλοι εκεί που σκεπάζει ο ένας τον άλλον
    blot = new THREE.CircleGeometry(0.34, 18).rotateX(-Math.PI / 2),
    oilM = new THREE.InstancedMesh(
      blot,
      new THREE.MeshStandardMaterial({ color: 0x060403, roughness: 0.2, metalness: 0.3 }),
      MAX,
    ),
    fireU = { t: { value: 0 }, k: { value: 0 } },
    fireM = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.8, 1.45).translate(0, 0.7, 0),
      new THREE.ShaderMaterial({
        uniforms: fireU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        // κάθε φλόγα κοιτάζει την κάμερα γύρω από τον κατακόρυφο άξονα· από πολύ κοντά σβήνει, για να μην κρύβει την εικόνα
        vertexShader:
          "varying vec2 q;varying float s,f;void main(){q=uv;vec3 o=vec3(instanceMatrix[3]);s=fract(o.x*3.17+o.z*7.31);vec3 w=(modelMatrix*vec4(o,1.)).xyz;vec2 d=normalize(cameraPosition.xz-w.xz+1e-4);float h=.8+.45*s;w+=vec3(d.y,0.,-d.x)*position.x+vec3(0.,position.y*h,0.);f=smoothstep(.7,2.2,distance(cameraPosition,w))*instanceMatrix[0][0];gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
        fragmentShader:
          "uniform float t,k;varying vec2 q;varying float s,f;float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}float n(vec2 p){vec2 i=floor(p),e=fract(p);e=e*e*(3.-2.*e);return mix(mix(h(i),h(i+vec2(1.,0.)),e.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),e.x),e.y);}void main(){float y=q.y,v=n(vec2(q.x*3.+s*40.,y*2.2-t*1.7))*.62+n(vec2(q.x*7.+s*17.,y*4.6-t*2.9))*.38;float x=abs((q.x-.5)*2.+(v-.5)*1.1*y);float w=.62*(1.-y)*(.55+.9*v)+.05;float a=smoothstep(w,w*.35,x)*smoothstep(.98,.45,y+(.5-v)*.7)*smoothstep(0.,.05,y);a*=k*f;vec3 c=mix(vec3(.62,.075,.006),vec3(1.25,.5,.09),smoothstep(.3,1.,a*(1.25-y)));gl_FragColor=vec4(c*a*.62,1.);}",
      }),
      MAX * 2,
    ),
    fireL = new THREE.PointLight(0xff7a2a, 0, 9, 1.4),
    grpF = new THREE.Group(),
    m4 = new THREE.Matrix4(),
    zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 1, p = blot.attributes.position; i < p.count; i++) {
    const a = ((i - 1) / 18) * 6.2832,
      k = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5);
    p.setXYZ(i, p.getX(i) * k, 0, p.getZ(i) * k);
  }
  [oilM, fireM].forEach((m) => {
    m.frustumCulled = false;
    m.count = 0;
    m.userData.dyn = true;
    grpF.add(m);
  });
  oilM.renderOrder = 1;
  fireM.renderOrder = 4;
  grpF.userData.dyn = true;
  grpF.visible = false;
  scene.add(grpF, fireL);
  // κόμβοι λαδιού {x, z, y, cut}: cut = δεν ενώνεται με τον προηγούμενο
  let SEG = [], // όσο καίει: ευθύγραμμα κομμάτια φωτιάς [ax, az, bx, bz]
    last = null,
    where = "";
  const place = () => (LVL.on ? LVL.id + ((LVL.here || {}).area || "") : PRI.on ? "pr" : S.key === "thermastis" ? lvl : "house");
  const dry = () => {
    S.oil.length = 0;
    last = null;
    oilM.count = 0;
  };
  const paintOil = () => {
    S.oil.forEach((q, i) => oilM.setMatrixAt(i, m4.makeScale(q.s, 1, q.s).setPosition(q.x, q.y + 0.014 + i * 0.0002, q.z)));
    oilM.count = S.oil.length;
    oilM.instanceMatrix.needsUpdate = true;
    grpF.visible = true;
  };
  const drip = (force) => {
    if (climb || cPipe || jy > 0.05 || S.air || (LVL.on && (LVL.ride || LVL.thin(PL.x, PL.z - OZ)))) return void (last = null);
    const d = last ? hyp(PL.x - last.x, PL.z - last.z) : 9;
    if (d < (force ? 0.12 : N.thermastis.step)) return;
    last = { x: PL.x, z: PL.z, y: PL.y - jy, s: 0.85 + Math.random() * 0.35, cut: d > 1.1 };
    S.oil.push(last);
    if (S.oil.length > MAX) S.oil.shift();
    paintOil();
  };
  function ignite() {
    drip(true);
    const O = (S.fire = S.oil.slice());
    SEG = O.map((q) => [q.x, q.z, q.x, q.z]);
    for (let i = 0; i < O.length; i++)
      for (let j = i + 1; j < O.length; j++)
        if ((j === i + 1 && !O[j].cut) || hyp(O[i].x - O[j].x, O[i].z - O[j].z) < 0.95) SEG.push([O[i].x, O[i].z, O[j].x, O[j].z]);
    S.fy = PL.y - jy;
    S.on = S.burn = N.thermastis.t;
    dry();
    O.forEach((q, i) => [0, 1].forEach((k) => fireM.setMatrixAt(i * 2 + k, m4.makeScale(1, 1, 1).setPosition(q.x + Math.sin(i * 7 + k * 3) * 0.2, q.y, q.z + Math.cos(i * 5 + k * 3) * 0.2))));
    fireM.count = O.length * 2;
    fireM.instanceMatrix.needsUpdate = true;
    // το φως στη μέση της φωτιάς που είναι γύρω από τον παίκτη
    const c = O.filter((q) => hyp(q.x - PL.x, q.z - PL.z) < 4);
    fireL.position.set(c.reduce((a, q) => a + q.x, 0) / (c.length || 1), S.fy + 0.9, c.reduce((a, q) => a + q.z, 0) / (c.length || 1));
    if (!c.length) fireL.position.set(O[O.length - 1].x, S.fy + 0.9, O[O.length - 1].z);
    oilM.count = O.length; // το καμένο λάδι φαίνεται ως να σβήσει
    noise(0.7, 0.3);
    snd(70, 0.8, "triangle", 0.4, 40);
  }
  const douse = () => {
    S.burn = 0;
    SEG = [];
    S.fire = null;
    fireM.count = 0;
    fireL.intensity = 0;
    paintOil();
    grpF.visible = S.oil.length > 0;
  };
  // απόσταση από τη φωτιά, και το πιο κοντινό της σημείο
  const near = { d: 99, x: 0, z: 0, tx: 1, tz: 0 };
  const toFire = (x, z) => {
    near.d = 99;
    for (const s of SEG) {
      const vx = s[2] - s[0],
        vz = s[3] - s[1],
        l = vx * vx + vz * vz,
        k = l ? clamp(((x - s[0]) * vx + (z - s[1]) * vz) / l, 0, 1) : 0,
        qx = s[0] + vx * k,
        qz = s[1] + vz * k,
        d = hyp(x - qx, z - qz);
      if (d < near.d) (near.d = d), (near.x = qx), (near.z = qz);
    }
    return near.d;
  };
  const cross = (ax, az, bx, bz, s) => {
    const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
    return o(ax, az, bx, bz, s[0], s[1]) * o(ax, az, bx, bz, s[2], s[3]) < 0 && o(s[0], s[1], s[2], s[3], ax, az) * o(s[0], s[1], s[2], s[3], bx, bz) < 0;
  };
  const wall = (ax, az, bx, bz) => {
    for (const s of SEG) if (cross(ax, az, bx, bz, s)) return true;
    return false;
  };
  S.wall = wall;
  S.toFire = toFire;
  // όποιος στέκεται δίπλα στη δική του φωτιά δεν παγώνει (Λαπωνία)· δεν παίρνει όμως ζωή
  S.heat = () => S.burn > 0 && toFire(PL.x, PL.z) < 2.6;

  S.safe = (g) => S.stop || S.grace > 0 || S.order > 0 || (S.air && jy > 0.3) || (S.burn > 0 && Math.abs(g.position.y - S.fy) < 1.5 && wall(g.position.x, g.position.z, PL.x, PL.z));

  // Κάθε καρέ, γύρω από την κίνηση των εχθρών: before() θυμάται πού ήταν, after() διορθώνει. Έτσι η φωτιά, η διαταγή και το τρέκλισμα
  // δουλεύουν ίδια σε όλους τους τόπους, χωρίς να ξέρουν πώς σκέφτεται ο καθένας. Όταν δεν τρέχει τίποτα, δεν κοστίζουν.
  const needs = () => S.burn > 0 || S.stag > 0 || (S.order > 0 && !house()) || (S.order > 0 && WATCH.on);
  S.before = () => {
    if (state !== "play" || !needs()) return;
    list().forEach((q) => ((q.g.userData.px = q.g.position.x), (q.g.userData.pz = q.g.position.z), (q.g.userData.pt = S.n)));
  };
  // Ένα βήμα προς την κατεύθυνση a, ή όσο πιο κοντά γίνεται σε αυτήν, χωρίς τοίχο και χωρίς φωτιά
  const stepTo = (g, x, z, a, m) => {
    for (const e of [0, 0.6, -0.6, 1.2, -1.2, 1.57, -1.57]) {
      const nx = x + Math.sin(a + e) * m,
        nz = z + Math.cos(a + e) * m;
      if (!BODY.free(nx, nz) || (S.burn > 0 && toFire(nx, nz) < N.thermastis.r)) continue;
      g.position.x = nx;
      g.position.z = nz;
      return true;
    }
    g.position.x = x;
    g.position.z = z;
    return false;
  };
  S.after = (dt) => {
    if (state !== "play" || !needs()) return;
    const R = N.thermastis.r;
    for (const { g, o } of list()) {
      const U = g.userData,
        P = g.position;
      if (U.pt !== S.n) continue; // μόλις εμφανίστηκε
      const x = U.px,
        z = U.pz,
        jump = hyp(P.x - x, P.z - z) > 1.2; // εμφανίστηκε αλλού: δεν περπάτησε ως εκεί
      if (S.stag > 0 && g === S.hit) {
        if (!jump) (P.x = x), (P.z = z);
        continue;
      }
      if (S.order > 0 && !jump && !o.w && (!house() || o === WATCH)) {
        // γυρίζει την πλάτη και φεύγει από τον παίκτη
        if (o.ax) {
          const f = o.ax,
            ax = f.ax === "x" || f.dir === undefined || PRI.fac ? "x" : "z",
            k = Math.sign(P[ax] - PL[ax]) || 1;
          if (!(o.go && o.go()) && Math.abs(P[ax] - PL[ax]) < 9) f.dir = k;
          if (S.burn <= 0) continue;
        } else if (g === santa) {
          if (PRI.vph === 7) {
            const c = PRI.g.slice().sort((a, b) => hyp(a.g.position.x - x, a.g.position.z - z) - hyp(b.g.position.x - x, b.g.position.z - z))[0];
            (P.x = x), (P.z = z);
            if (c) g.rotation.y = Math.atan2(c.g.position.x - x, c.g.position.z - z);
          }
          continue;
        } else {
          const a = Math.atan2(x - PL.x, z - PL.z);
          stepTo(g, x, z, a, 2.4 * dt);
          g.rotation.y = a;
          continue;
        }
      }
      if (!(S.burn > 0) || Math.abs(P.y - S.fy) > 1.5) continue;
      if (jump) continue;
      const d1 = toFire(P.x, P.z);
      if (d1 >= R && !wall(x, z, P.x, P.z)) continue;
      const d0 = toFire(x, z);
      let nx = (x - near.x) / (d0 || 1),
        nz = (z - near.z) / (d0 || 1);
      if (d0 < R - 0.02) {
        // η φωτιά άναψε πάνω του: τινάζεται προς τα έξω, ποτέ προς τη μεριά του παίκτη αν γίνεται
        if (d0 < 0.02 || !wall(x + nx * R, z + nz * R, PL.x, PL.z)) {
          const bx = -nx || 1,
            bz = -nz;
          if (wall(near.x + bx * R, near.z + bz * R, PL.x, PL.z) && BODY.free(near.x + bx * R, near.z + bz * R)) (nx = bx), (nz = bz);
        }
        P.x = x + nx * 4 * dt;
        P.z = z + nz * 4 * dt;
        if (o.ax || (BODY.free(x, z) && !BODY.free(P.x, P.z))) (P.x = x), (P.z = z);
        continue;
      }
      P.x = x;
      P.z = z;
      if (o.w) continue; // ο εργάτης περιμένει
      if (o.ax) {
        if (!(o.go && o.go())) o.ax.dir = -o.ax.dir || 1; // ο φρουρός γυρίζει πίσω
        continue;
      }
      if (g === santa && PRI.on && PRI.vph !== 7) continue; // επιθεώρηση: σταματά, και συνεχίζει την ίδια γραμμή μόλις σβήσει
      // περπατά γύρω από τη φωτιά, πάντα προς την ίδια μεριά, ώσπου να βρει άνοιγμα ή να σβήσει
      if (U.fs === undefined || U.fb !== S.nb) (U.fb = S.nb), (U.fs = (PL.x - x) * -nz + (PL.z - z) * nx >= 0 ? 1 : -1);
      const m = 1.7 * dt,
        sx = x + (-nz * U.fs + nx * 0.12) * m,
        sz = z + (nx * U.fs + nz * 0.12) * m;
      if (toFire(sx, sz) >= R - 0.02 && !wall(x, z, sx, sz) && BODY.free(sx, sz)) (P.x = sx), (P.z = sz);
      else U.fs = -U.fs;
    }
  };

  // ==== DOCTOR ====
  const V = new THREE.Vector3(),
    aimEl = document.createElement("div");
  aimEl.id = "pwAim";
  document.body.appendChild(aimEl);
  const dart = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
  dart.visible = false;
  dart.userData.dyn = true;
  dart.frustumCulled = false;
  dart.scale.setScalar(1.5); // στον αέρα λίγο μεγαλύτερη, αλλιώς σε κινητό δεν φαίνεται
  scene.add(dart);
  // είναι ο Στρατηγός μέσα στον κύκλο της μέσης, χωρίς τοίχο ανάμεσα;
  const aimed = (b) => {
    V.set(b.position.x, b.position.y + 1.2, b.position.z).project(cam);
    if (V.z > 1 || Math.abs(V.x) * cam.aspect > 0.2 || Math.abs(V.y) > 0.75) return false;
    if (LVL.on) return FEAR.nav.clear(b.position.x, b.position.z - OZ, PL.x, PL.z - OZ, 0.02);
    if (PRI.on) return prClear(b.position.x, b.position.z);
    return !blocked(b.position.x, b.position.z, PL.x, PL.z) && PL.z < ZN === b.position.z < ZN && Math.abs(b.position.x) < 14.2;
  };
  function shoot() {
    const b = boss(),
      hit = aimed(b),
      k = typeof ARMS !== "undefined" ? ARMS.holds[0] : knife;
    dart.geometry = k.geometry;
    dart.material = k.material;
    atk = 0.35;
    noise(0.12, 0.2);
    snd(900, 0.18, "sine", 0.12, -500);
    const y = PL.y + 1.35,
      a = camYaw;
    player.rotation.y = hit ? Math.atan2(b.position.x - PL.x, b.position.z - PL.z) : a;
    const to = hit ? V.set(b.position.x, b.position.y + 1.25, b.position.z).clone() : new THREE.Vector3(PL.x + Math.sin(a) * 12, y - 0.6, PL.z + Math.cos(a) * 12);
    S.shot = { b, hit, t: 0, from: new THREE.Vector3(PL.x + Math.sin(a) * 0.4, y, PL.z + Math.cos(a) * 0.4), to };
    S.shot.T = Math.max(0.08, S.shot.from.distanceTo(to) / N.giatros.v);
    rest(hit ? N.giatros.cd : N.giatros.miss); // όποιος αστοχεί δοκιμάζει ξανά πιο σύντομα
  }
  const fling = (dt) => {
    const q = S.shot;
    q.t += dt;
    if (q.hit) q.to.set(q.b.position.x, q.b.position.y + 1.25, q.b.position.z);
    dart.position.lerpVectors(q.from, q.to, Math.min(1, q.t / q.T));
    dart.lookAt(q.to);
    dart.visible = true;
    if (q.t < q.T) return;
    dart.visible = false;
    S.shot = null;
    if (q.hit && q.b.visible) wounded(q.b);
  };
  function wounded(b) {
    snd(150, 0.35, "sawtooth", 0.4, -90);
    snd(1400, 0.12, "triangle", 0.2, -700);
    S.hit = b;
    S.stag = N.giatros.stag;
    S.log.push("hit");
    if (!LVL.on) return void (S.wound = 1);
    const f = LVL.foes.find((q) => q.g === b),
      run = FEAR.on && FEAR.info().run;
    if (!f) return;
    f.rest = 3; // στο τελικό κυνηγητό μένει πίσω τρία δευτερόλεπτα
    if (run || LVL.id === "greenland") return;
    if (LVL.id === "iceland") (f.m = f.heard = null), (f.cool = 25); // φεύγει, και για ώρα δεν ακούει
    else (f.wait = 32), (f.chase = 0), (b.visible = false); // η Σκιά χάνεται (κανονικά ξανάρχεται σε 6 έως 10 δευτερόλεπτα)
  }
  // πόσα δευτερόλεπτα παραπάνω θα λείψει ο Στρατηγός αυτή τη φορά (js/10-main-loop.js, τη στιγμή που φεύγει)
  S.away = () => {
    const v = S.wound && TK.s !== 12 ? N.giatros.away : 0; // στο βήμα 12 η ιστορία τον περιμένει να μπει και να βγει
    S.wound = 0;
    return v;
  };

  // ==== EXECUTIONER: το άλμα ====
  // Προσγειώνεται μόνο σε πάτωμα όπου θα μπορούσε να είχε πάει και με τα πόδια, μέσα στον ίδιο χώρο. Πετά πάνω από χαμηλά έπιπλα και
  // κενά, ποτέ πάνω από τοίχο, κάγκελα, φράχτη ή πόρτα. Τα όρια είναι τα ίδια που σταματούν το βάδισμα· δεν υπάρχουν δεύτερα.
  const LOW = 2.2;
  const leafAt = (ax, az, bx, bz) => {
    const up = lvl === "up" ? 1 : 0;
    for (const f of BODY.LEAF) {
      if (f[0] !== up) continue;
      const a = f[4](),
        ex = f[1] + Math.cos(a) * f[3],
        ez = f[2] - Math.sin(a) * f[3];
      if (cross(ax, az, bx, bz, [f[1], f[2], ex, ez])) return true;
    }
    return false;
  };
  const RULE = {
    house: {
      zone: (x, z) => (lvl === "up" ? (x > 14.4 ? (Math.abs(z - DZ) < CW / 2 ? "c" : "r" + ROOMS.findIndex((r) => Math.abs(x - r.x) < 3 && r.s < 0 === z < DZ)) : "b") : z < ZN + 0.4 ? "w" : x < -14.3 ? "h" : "d"),
      top: (q) => ({ b: 3.8, d: 3.8, h: 3.7, w: 2.6 })[q] || 1.05,
      // το homeBound κρίνει από εκεί που στέκεται ο παίκτης: τον βάζουμε για μια στιγμή στο προηγούμενο βήμα
      ok(ax, az, x, z, h) {
        const px = PL.x,
          pz = PL.z;
        PL.x = ax;
        PL.z = az;
        const r = homeFree(x, z, h) && !leafAt(ax, az, x, z);
        PL.x = px;
        PL.z = pz;
        return r;
      },
    },
    prison: {
      zone: (x, z) => {
        const i = PRA.findIndex((r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
        // στο πέρασμα προς το εργοστάσιο το σκοτεινό άνοιγμα (z = -170,2) είναι πόρτα: ποτέ από πάνω της
        return i >= 0 ? i : z < -170.2 ? 60 : 50 + PRF.findIndex((r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
      },
      top: (q) => (q === 51 ? 3.8 : 2.9), // 51: η μεγάλη αίθουσα του εργοστασίου
      ok: (ax, az, x, z, h) => prOK(x, z, 0.34) && !PRI.cells.hit(x, z, 0.32) && !PRI.ob.some((o) => h < o[4] - 0.05 && Math.abs(x - o[0]) < o[2] + 0.34 && Math.abs(z - o[1]) < o[3] + 0.34),
    },
    level: {
      zone: (x, z) => (LVL.d.rooms.find((r) => x > r.x0 && x < r.x1 && z - OZ > r.z0 && z - OZ < r.z1) || {}).id,
      top: (id) => {
        const r = LVL.d.rooms.find((q) => q.id === id) || {};
        return r.outside ? 3.8 : clamp((r.h || 3.6) - 2.05, 1.05, 3.8);
      },
      ok(ax, az, x, z, h) {
        z -= OZ;
        if (h < 1) return LVL.body(x, z);
        const r = LVL.d.rooms.find((q) => x > q.x0 + 0.6 && x < q.x1 - 0.6 && z > q.z0 + 0.6 && z < q.z1 - 0.6),
          hit = (s) => !s.off && x > s.x0 - 0.37 && x < s.x1 + 0.37 && z > s.z0 - 0.37 && z < s.z1 + 0.37;
        return !!r && !(LVL.d.solids || []).some((s) => (s.h || 1) >= LOW && hit(s)) && !LVL.block.some(hit) && !LVL.warm.some((w) => hyp(x - w.w.x, z - w.w.z) < 0.85) && !(LVL.d.posts || []).some((p) => hyp(x - p[0], z - p[1]) < 0.45);
      },
    },
  };
  const rule = () => (LVL.on ? RULE.level : PRI.on ? RULE.prison : RULE.house);
  // Πού θα πέσει αν πηδήξει προς το a: [x, z, ύψος]. Αν δεν υπάρχει καλύτερο, εκεί που στέκεται.
  S.plan = (a) => {
    const q = rule(),
      x0 = PL.x,
      z0 = PL.z,
      zone = q.zone(x0, z0),
      up = Math.min(N.nutcracker.up, q.top(zone)),
      far = Math.min(N.nutcracker.far, N.nutcracker.v * 2 * Math.sqrt((2 * up) / 22)),
      sx = Math.sin(a),
      sz = Math.cos(a),
      C = [];
    let px = x0,
      pz = z0;
    for (let d = 0.12; d <= far; d += 0.12) {
      const x = x0 + sx * d,
        z = z0 + sz * d;
      if (q.zone(x, z) !== zone || !q.ok(px, pz, x, z, LOW)) break;
      if (d > 1.2 && q.ok(px, pz, x, z, 0)) C.push([x, z]);
      px = x;
      pz = z;
    }
    if (!C.length) return [x0, z0, up];
    // βάδισμα πάνω σε πλέγμα 30 εκατοστών, από εδώ, ως 1,5 μέτρο πιο πέρα από το μακρύτερο σημείο
    const G = 0.3,
      K = Math.ceil((far + 1.5) / G),
      W = 2 * K + 1,
      seen = new Uint8Array(W * W),
      Q = [K * W + K];
    seen[Q[0]] = 1;
    for (let h = 0; h < Q.length; h++) {
      const c = Q[h],
        i = c % W,
        j = (c - i) / W,
        x = x0 + (i - K) * G,
        z = z0 + (j - K) * G;
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = c + v * W + u;
        if (i + u < 0 || i + u >= W || j + v < 0 || j + v >= W || seen[n]) continue;
        const nx = x + u * G,
          nz = z + v * G;
        if (q.zone(nx, nz) !== zone || !q.ok(x, z, nx, nz, 0)) continue;
        seen[n] = 1;
        Q.push(n);
      }
    }
    for (let k = C.length - 1; k >= 0; k--) {
      const [x, z] = C[k],
        i = Math.round((x - x0) / G) + K,
        j = Math.round((z - z0) / G) + K;
      for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = (j + v) * W + i + u,
          gx = x0 + (i + u - K) * G,
          gz = z0 + (j + v - K) * G;
        if (seen[n] && q.ok(gx, gz, x, z, 0) && q.ok(x, z, gx, gz, 0)) return [x, z, up];
      }
    }
    return [x0, z0, up];
  };
  function leap() {
    const mv = MOVE.k > 0.15,
      a = mv ? Math.atan2(Math.sin(camYaw) * MOVE.fw - Math.cos(camYaw) * MOVE.sd, Math.cos(camYaw) * MOVE.fw + Math.sin(camYaw) * MOVE.sd) : player.rotation.y,
      p = S.plan(a),
      d = hyp(p[0] - PL.x, p[1] - PL.z);
    S.jump = { t: -0.17, a, x0: PL.x, z0: PL.z, x1: p[0], z1: p[1], up: p[2], T: 2 * Math.sqrt((2 * p[2]) / 22), d, land: 0 };
    S.log.push("leap " + d.toFixed(1));
    noise(0.12, 0.12);
    return true;
  }
  const drop = () => {
    S.jump = null;
    S.air = false;
  };
  S.fly = (dt) => {
    const q = S.jump;
    if (!q) return false;
    if (climb || cPipe || (LVL.on && LVL.ride)) return drop(), false; // έπιασε σκάλα
    if (q.land > 0) {
      // βαριά προσγείωση: γόνατα λυγισμένα, ένα τρίτο του δευτερολέπτου χωρίς βήμα
      crouchAmt = Math.max(crouchAmt * (1 - 2.5 * dt), q.land > 0.12 ? 0.9 : 0);
      jy = vy = 0;
      if ((q.land -= dt) <= 0) drop(), rest(N.nutcracker.cd);
      return true;
    }
    q.t += dt;
    player.rotation.y += ad(player.rotation.y, q.a) * Math.min(1, dt * 14);
    if (q.t < 0) {
      crouchAmt += (0.95 - crouchAmt) * Math.min(1, dt * 22);
      vy = 0;
      jy = 0;
      return true;
    }
    if (!S.air) (S.air = true), snd(75, 0.3, "triangle", 0.5, 60), noise(0.2, 0.22);
    const k = Math.min(1, q.t / q.T);
    crouchAmt *= Math.max(0, 1 - 14 * dt);
    PL.x = q.x0 + (q.x1 - q.x0) * k;
    PL.z = q.z0 + (q.z1 - q.z0) * k;
    jy = 4 * q.up * k * (1 - k);
    vy = (4 * q.up * (1 - 2 * k)) / q.T || 0.001; // μόνο για τη στάση του σώματος
    if (k < 1) return true;
    jy = vy = 0;
    S.air = false;
    q.land = 0.34;
    snd(48, 0.45, "triangle", 0.85, -14);
    noise(0.22, 0.34);
    if (house() && lvl === "down" && santa.visible && hyp(santa.position.x - PL.x, santa.position.z - PL.z) < 10) alertAt(PL); // ακούγεται
    return true;
  };

  // ==== Κουμπί ====
  const btn = document.createElement("div");
  btn.id = "bPw";
  btn.className = "tb";
  btn.setAttribute("role", "button");
  btn.setAttribute("aria-label", "Power");
  btn.innerHTML = "<i></i><b></b>";
  btn.style.display = "none";
  ($("touch") || document.body).appendChild(btn);
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    S.use();
  });
  addEventListener("keydown", (e) => e.code === "KeyQ" && !e.repeat && state === "play" && S.use());
  let bKey = "",
    bCls = "",
    bK = -1,
    aimCls = "";
  const paint = () => {
    const k = S.key && S.key !== "chasapis" && state === "play" && !yard() && !(LVL.on && LVL.outro) ? S.key : "";
    if (k !== bKey) {
      bKey = k;
      btn.style.display = k ? "flex" : "none";
      if (k) btn.children[1].innerHTML = ICON[k];
    }
    if (k) {
      const c = S.on > 0 || S.jump ? "tb live" : S.cd > 0 ? "tb wait" : S.can() ? "tb" : "tb off",
        // δαχτυλίδι: χρυσό που αδειάζει όσο κρατά η δύναμη, αχνό που γεμίζει όσο ξεκουράζεται
        v = S.on > 0 ? S.on / N[k].t : S.cd > 0 ? 1 - S.cd / S.cdMax : 1,
        q = Math.round(v * 72) / 72;
      if (c !== bCls) btn.className = bCls = c;
      if (q !== bK) (bK = q), btn.children[0].style.setProperty("--k", Math.round(q * 360) + "deg");
    }
    const b = k === "giatros" && !S.shot && S.can() ? boss() : null,
      a = b ? (aimed(b) ? "on hit" : "on") : "";
    if (a !== aimCls) aimEl.className = aimCls = a;
  };

  // ==== Κάθε καρέ ====
  const clear = () => {
    if (S.stop) halt(false);
    S.on = S.order = S.grace = S.stag = S.wound = 0;
    S.fast = S.stop = false;
    S.shot = null;
    dart.visible = false;
    drop();
    dry();
    if (S.burn > 0 || S.fire) douse();
    grpF.visible = false;
  };
  S.clear = clear;
  S.n = S.nb = 0;
  let glow = 0;
  // καλείται πρώτο μέσα στον βρόχο, με τον αληθινό χρόνο
  S.tick = (dt) => {
    S.n++;
    if (state !== "play") {
      if (state === "over" && (S.on > 0 || S.jump || S.shot || S.oil.length || S.fire)) clear();
      if (bKey) paint();
      return;
    }
    const k = hero();
    if (k !== S.key) {
      clear();
      S.key = k;
      S.cd = 0;
      S.two = k === "chasapis";
      hvLast = -1;
    }
    if (!k) return void (bKey && paint());
    if (AMB.on || yard()) {
      if (S.on > 0 || S.jump || S.oil.length || S.fire) clear(); // σκηνή της ιστορίας
      return paint();
    }
    if (S.stop && TK.s === 22 && P8.dl) P8.dl += dt * 1000; // και η βόμβα περιμένει
    if (S.on > 0 && (S.on -= dt) <= 0) end();
    else if (S.on <= 0 && S.cd > 0 && !S.jump) S.cd = Math.max(0, S.cd - dt);
    if (S.order > 0) S.order = Math.max(0, S.order - dt);
    if (S.grace > 0) S.grace -= dt;
    if (S.stag > 0) S.stag -= dt;
    if (S.shot) fling(dt);
    if (S.wound && PRI.on && (PRI.vph === 0 || PRI.vph === 6)) (PRI.vt += N.giatros.away), (S.wound = 0); // φυλακή: αργεί η επόμενη επιθεώρηση
    const w = place();
    if (w !== where) {
      // άλλαξε τόπος: η δύναμη σταματά εκεί που ήταν
      const was = S.on > 0;
      where = w;
      clear();
      if (was) rest(N[k].cd);
    }
    if (k === "thermastis") {
      if (S.burn > 0) {
        if ((S.burn -= dt) <= 0) douse(), S.nb++;
        else {
          fireU.t.value = (fireU.t.value + dt) % 400;
          glow = Math.min(1, (N.thermastis.t - S.burn) * 3, S.burn / 0.9); // ανάβει γρήγορα, σβήνει μαλακά
          fireU.k.value = glow;
          fireL.intensity = 0.9 * glow; // σταθερό φως, χωρίς τρεμόπαιγμα
        }
      }
      if (S.burn <= 0) drip(false);
    }
    paint();
  };
  // όσο ο Priest κρατά τον χρόνο η εικόνα χάνει το χρώμα της, σιγά σιγά (js/11b-post.js)
  let still = 0;
  S.still = (dt) => {
    if (!S.stop && still <= 0) return;
    still = clamp(still + (S.stop ? dt * 3.5 : -dt * 2.5), 0, 1);
    if (POST.uniforms) POST.uniforms.still.value = still;
  };
  const r0 = reset;
  reset = function () {
    clear();
    S.cd = 0;
    return r0.apply(this, arguments);
  };

  // ==== Ρεκόρ ====
  // Ένα πέρασμα που παίχτηκε, έστω και λίγο, με ήρωα που έχει δύναμη γράφεται σε δικά του ρεκόρ (pb, ptm, pstars, pmd).
  S.hero = hero;
  S.marked = (id) => {
    const r = (PLAYERS.cur().run || {})[id || (LVL.on ? LVL.id : LV.cur)];
    return !!hero() || !!(r && r.pw);
  };
  return S;
})();
