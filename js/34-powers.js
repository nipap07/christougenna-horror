// Ιδιότητες των ηρώων (ιδέα του Πέτρου, 29/12). Ο παίκτης φορά μια μορφή και έχει τη δύναμή της· οι σκοτεινές μορφές (Mythic,
// με «2» στο τέλος του κλειδιού) έχουν την ίδια με τον ήρωά τους, πιο δυνατή (30/12). Survivor, Cleaner και Grandpa δεν έχουν καμία.
//
//   Creature τρέχει πιο γρήγορα · Priest σταματά τον χρόνο · Butcher ζωή 200, πιο αργός (χωρίς κουμπί) · Doctor πετά τη βελόνα
//   στον Στρατηγό · Executioner μεγάλο άλμα · Stoker βάζει φωτιά στο λάδι του · General στρέφει τους κακούς στον αληθινό ·
//   The Deathbringer (κλειδί shade) καλεί τον Θάνατο και οι κακοί εξαφανίζονται
//
// ΚΑΝΟΝΑΣ: η δύναμη είναι μία ανάσα, όχι συνήθεια. Ένα κυνηγητό στο σπίτι κρατά 20 έως 40 δευτερόλεπτα, άρα με αναμονή 30 και πάνω
// βοηθά μία φορά στο καθένα. Όλοι οι αριθμοί των Legendary είναι στον πίνακα N, και το πόσες φορές αλλάζουν για τις Mythic στον
// πίνακα M. Όποιος τους χρειάζεται διαβάζει το E: οι τιμές που ισχύουν ΤΩΡΑ για την εμφάνιση που φορά. Η αναμονή (cd) αρχίζει όταν
// τελειώσει η δύναμη.
//
// Ο υπόλοιπος κώδικας ρωτά μόνο:
//   POW.wd(dt)      ο χρόνος του κόσμου: 0 όσο ο Priest τον έχει σταματήσει
//   POW.safe(g)     αυτός ο εχθρός δεν μπορεί να αγγίξει τώρα τον παίκτη (χρόνος, φωτιά ανάμεσά τους, διαταγή, άλμα)
//   POW.caught()    τον έπιασαν: true αν άντεξε      POW.hp(v)  πόση ζωή κόβει ένα χτύπημα v (0-1 των 100)
//   POW.mercy(g)    το πρώτο πιάσιμο που θα τον σκότωνε: true αν τον έσωσε ο Θάνατος (μία φορά για κάθε παίκτη, στο σπίτι του Πόλου)
//   POW.hold        true όσο κρατά εκείνη η σκηνή: ο παίκτης δεν κινείται   POW.left()  πόσο μένει ακόμη ο φύλακας
//   POW.heal(v)     πόση ζωή δίνει πίσω ένα v                   POW.life   η ζωή του: 100, Butcher 200, Mythic Butcher 250
//   POW.pace()      πόσο πιο γρήγορα ή αργά κινείται            POW.fly(dt)  true όσο το άλμα κρατά τον έλεγχο του σώματος
// Τίποτα δεν αποθηκεύεται, εκτός από το σημάδι pw στο πέρασμα που παίζεται (τα ρεκόρ του μένουν χωριστά, js/32-rewards.js).
// Δοκιμή: tools/sim/powers.test.js
const POW = (() => {
  const N = {
    plasma: { t: 6, cd: 35, k: 1.65 }, // στα τέσσερα (js/34a-quad.js)· k: φορές πιο γρήγορα (6,9 μ/δ· ο πιο γρήγορος διώκτης έχει 5,3)
    archiereas: { t: 4, cd: 60 }, // η πιο δυνατή, άρα και η πιο σπάνια
    chasapis: { life: 200, hurt: 1, slow: 0.9, grace: 3 }, // hurt: πόσο από κάθε χτύπημα παίρνει· 3,8 μ/δ αντί για 4,2· grace: τόσο μένουν σαστισμένοι οι κακοί αφού τον πιάσουν
    giatros: { t: 0, cd: 45, miss: 15, away: 70, gone: 1, far: 18, v: 17, stag: 1.6 }, // gone: φορές η συνολική απουσία του· away: τόσα δευτερόλεπτα παραπάνω λείπει ο Στρατηγός (κανονικά 8 έως 13)
    nutcracker: { t: 0, cd: 20, far: 8.5, up: 3.8, v: 7.3 }, // v: μέτρα το δευτερόλεπτο στον αέρα· // το απλό άλμα έχει ύψος 1,2
    thermastis: { t: 8, cd: 40, n: 24, step: 0.5, r: 0.62 }, // λάδι ως 12 μέτρα· r: τόσο κοντά στη φωτιά φτάνει ο εχθρός
    santa: { t: 7, cd: 45 },
    shade: { flee: 3, turn: 1.7, t: 10, last: 4, cd: 75, far: 11 }, // flee: τόσο υποχωρούν πριν χαθούν· turn: τότε απλώνει το χέρι του (DEATH.hit) και του γυρίζουν την πλάτη· t: τόσο λείπουν· last: στα τελικά κυνηγητά· far: από τόσο μακριά ξανάρχονται
  };
  const base = (k) => String(k || "").replace(/2$/, "");
  // MYTHIC (απόφαση του Πέτρου, 30/12): φορές οι τιμές του N. Ό,τι δεν γράφεται εδώ μένει ίδιο με της Legendary.
  const M = {
    plasma: { cd: 0.75, t: 1.2, k: 1.05 }, // 7,3 μ/δ για 7,2 δευτερόλεπτα (δεύτερη απόφαση, ίδια μέρα)
    archiereas: { cd: 0.75, t: 1.25 },
    chasapis: { life: 1.25, hurt: 0.9 },
    giatros: { cd: 0.75, miss: 0.75, gone: 1.25 },
    nutcracker: { cd: 0.75, up: 1.25, far: 1.25, v: 1.25 }, // v: για να πηγαίνει πιο μακριά και όπου το ταβάνι κόβει το ύψος
    thermastis: { cd: 0.75, t: 1.25, n: 1.25 },
    santa: { cd: 0.75, t: 1.25 },
    shade: { cd: 0.75, t: 1.25, last: 1.25 },
  };
  // Οι τιμές μιας εμφάνισης: eff("giatros") της Legendary, eff("giatros2") της Mythic.
  const eff = (form) => {
    const k = base(form),
      o = Object.assign({}, N[k]);
    if (form !== k) for (const q in M[k]) o[q] *= M[k][q];
    return o;
  };
  let E = {};
  const OZ = 400,
    hyp = Math.hypot,
    TOUCH = 0.9, // πόσο από τα 100 κόβει το άγγιγμα ενός τέρατος
    S = { N, M, eff, lv: 0, quick: 1, life: 100, form: "", key: "", on: 0, cd: 0, cdMax: 1, stop: false, order: 0, grace: 0, wound: 0, stag: 0, fast: false, two: false, air: false, oil: [], burn: 0, flee: 0, gone: false, scared: false, hid: [], log: [], mer: 0, mt: 0, hold: false };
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
    shade: I("<path d='M14 60L27 6M19 40l9 4'/><path d='M24 10Q50 4 58 34 45 17 24 19z' fill='currentColor' fill-opacity='.85'/>"),
    santa: I("<path d='M8 26v12h9l19 12V14L17 26zM45 23q6 9 0 18M52 15q11 17 0 34'/>"),
  };
  const POWERS = {};
  Object.keys(N).forEach((k) => [k, k + "2"].forEach((f) => (POWERS[f] = { i: ICON[k], up: f !== k, active: k !== "chasapis", t: eff(f).t || 0, cd: eff(f).cd || 0 }))); // up: πιο δυνατή (js/33c-heroes.js)
  window.POWERS = POWERS;

  // ---- Ποιος ήρωας παίζει, και πότε επιτρέπεται η δύναμη ----
  const hero = () => (window.SG_FORM ? (N[base(SG_FORM.now())] ? base(SG_FORM.now()) : "") : "");
  // Σκηνές της ιστορίας: διάλογοι, αυλή, η αρπαγή από τον Στρατηγό, επιθεώρηση, σκάλες ανάμεσα σε χώρους, το τέλος.
  const busy = () =>
    state !== "play" || hurt >= 0.999 || S.hold || S.scene();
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
      if (S.scared && PL.x < -15.5) HALL.figs.forEach((f) => add(f.g, { fig: f }));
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
    if (S.key === "shade") return !S.scared && prey().length > 0; // αν τον φυλάει ήδη, δεν έρχεται δεύτερος
    if (S.key === "giatros") return !climb && !cPipe && !!boss() && hyp(boss().position.x - PL.x, boss().position.z - PL.z) < E.far;
    return true;
  };
  const rest = (t) => (S.cd = S.cdMax = t);
  S.use = () => {
    if (!S.can()) {
      if (state === "play" && S.key) snd(120, 0.08, "sine", 0.12, -20);
      return false;
    }
    const n = E;
    S.log.push(S.key);
    if (S.key === "plasma") (S.on = n.t), (S.fast = true), noise(0.35, 0.16), snd(90, 0.5, "sawtooth", 0.16, 60);
    else if (S.key === "archiereas") halt(true);
    else if (S.key === "nutcracker") return leap();
    else if (S.key === "giatros") shoot();
    else if (S.key === "thermastis") ignite();
    else if (S.key === "shade") summonDeath();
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
    if (S.mer <= 0) {
      if (GUARD.on) GUARD.stop();
      if (S.scared) comeBack();
    }
    if (S.key === "santa" && house() && st === "chase") GN.lost = Math.max(GN.lost, 4.5); // ο αληθινός σε έχει σχεδόν χάσει: χρειάζονται άλλα 2,5 δευτερόλεπτα κρυμμένος
    S.on = S.order = 0;
    S.fast = false;
    if (S.key) rest(E.cd);
  };

  // ==== PRIEST: ο χρόνος ====
  // Παγώνουν κόσμος, εχθροί, ήχοι και όσα χρονόμετρα πειράζουν τον παίκτη (βόμβα, κρύο, πάγος). Το ρολόι της αποστολής συνεχίζει:
  // αλλιώς όποιος σταματά τον χρόνο θα έκανε καλύτερο χρόνο χωρίς να παίξει καλύτερα.
  const veil = document.createElement("div");
  veil.id = "pwVeil";
  document.body.appendChild(veil);
  function halt(on) {
    S.stop = on;
    if (on) S.on = E.t;
    if (!POST.on) veil.style.opacity = on ? 1 : 0;
    snd(on ? 392 : 196, on ? 1.9 : 0.9, "sine", 0.17, on ? -190 : 150);
    if (!AC) return;
    try {
      const t = AC.currentTime;
      if (mg) mg.gain.cancelScheduledValues(t), mg.gain.setValueAtTime(on ? 0.85 : 0.0001, t), mg.gain.linearRampToValueAtTime(on ? 0.0001 : 0.85, t + 0.25);
      if (SIR) SIR.g.gain.value = on ? 0 : 0.11;
    } catch (e) {}
  }
  S.wd = (dt) => (S.stop ? 0 : S.hold ? dt * pace(S.mt) : dt);

  // ==== BUTCHER ====
  S.hp = (v) => (v * (E.hurt || 1) * 100) / S.life;
  S.heal = (v) => (v * 100) / S.life;
  // Τον έπιασαν: το άγγιγμα κόβει 90 από τη ζωή, σε όλους και πάντα, ακόμη και όταν τον σώζει ο Θάνατος (απόφαση του Πέτρου, 1/1/2027·
  // πριν έκοβε 100, και μόνο ο Butcher άντεχε). Αν του μένει ζωή μένει όρθιος· οι κακοί σαστίζουν για λίγο και μπορεί να φύγει.
  S.caught = (g) => {
    if (S.scared) return true; // ο Θάνατος είναι ήδη εδώ
    if (S.mercy(g)) return true;
    if (hurt + S.hp(TOUCH) > 0.9999) return false;
    hurt += S.hp(TOUCH);
    S.grace = N.chasapis.grace;
    hud();
    snd(210, 0.5, "sawtooth", 0.4, -130);
    snd(58, 0.7, "triangle", 0.7, -25);
    noise(0.25, 0.3);
    return true;
  };
  S.pace = () => (S.fast ? E.k : S.two ? E.slow : 1) * S.quick;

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
    if (S.stop || S.grace > 0 || S.scared) return true;
    if (S.order <= 0) return false;
    herd(f, i, dt);
    return true;
  };

  // ==== STOKER: λάδι και φωτιά ====
  // Μία εντολή σχεδίασης για το λάδι, μία για τις φλόγες, ένα φως. Φτιάχνονται στη φόρτωση για να μην κολλήσει η εικόνα μετά.
  const MAX = eff("thermastis2").n, // οι Mythic αφήνουν το περισσότερο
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
    if (d < (force ? 0.12 : E.step)) return;
    last = { x: PL.x, z: PL.z, y: PL.y - jy, s: 0.85 + Math.random() * 0.35, cut: d > 1.1 };
    S.oil.push(last);
    if (S.oil.length > E.n) S.oil.shift();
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
    S.on = S.burn = E.t;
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

  S.safe = (g) => S.stop || S.flee > 0 || (S.gone && !g.visible) || S.grace > 0 || S.order > 0 || (S.air && jy > 0.3) || (S.burn > 0 && Math.abs(g.position.y - S.fy) < 1.5 && wall(g.position.x, g.position.z, PL.x, PL.z));

  // Κάθε καρέ, γύρω από την κίνηση των εχθρών: before() θυμάται πού ήταν, after() διορθώνει. Έτσι η φωτιά, η διαταγή και το τρέκλισμα
  // δουλεύουν ίδια σε όλους τους τόπους, χωρίς να ξέρουν πώς σκέφτεται ο καθένας. Όταν δεν τρέχει τίποτα, δεν κοστίζουν.
  const needs = () => S.scared || S.burn > 0 || S.stag > 0 || (S.order > 0 && !house()) || (S.order > 0 && WATCH.on);
  S.before = () => {
    if (state !== "play" || !needs()) return;
    list().forEach((q) => ((q.g.userData.px = q.g.position.x), (q.g.userData.pz = q.g.position.z), (q.g.userData.pr = q.g.rotation.y), (q.g.userData.pt = S.n)));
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
    if (S.scared) return banish(dt);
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
    S.shot.T = Math.max(0.08, S.shot.from.distanceTo(to) / E.v);
    rest(hit ? E.cd : E.miss); // όποιος αστοχεί δοκιμάζει ξανά πιο σύντομα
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
    S.stag = E.stag;
    S.log.push("hit");
    if (!LVL.on) return void (S.wound = E.gone);
    const f = LVL.foes.find((q) => q.g === b),
      run = FEAR.on && FEAR.info().run;
    if (!f) return;
    f.rest = 3 * E.gone; // στο τελικό κυνηγητό μένει πίσω τρία δευτερόλεπτα
    if (run || LVL.id === "greenland") return;
    if (LVL.id === "iceland") (f.m = f.heard = null), (f.cool = 25); // και στη Mythic το ίδιο: η βελόνα της ξαναγεμίζει σε 34, και το τέρας δεν θα γύριζε ποτέ · φεύγει, και για ώρα δεν ακούει
    else (f.wait = 32), (f.chase = 0), (b.visible = false); // η Σκιά χάνεται (κανονικά ξανάρχεται σε 6 έως 10 δευτερόλεπτα)
  }
  // πόσα δευτερόλεπτα θα λείψει ο Στρατηγός αυτή τη φορά, αν κανονικά έλειπε r (js/10-main-loop.js, τη στιγμή που φεύγει)
  S.away = (r = 0) => {
    const v = S.wound && TK.s !== 12 ? (r + N.giatros.away) * S.wound : r; // στο βήμα 12 η ιστορία τον περιμένει να μπει και να βγει
    S.wound = 0;
    return v;
  };

  // ==== THE DEATHBRINGER: ο Θάνατος ====
  // Βγαίνει από καπνό δίπλα στον παίκτη. Όσοι κακοί είναι εκεί οπισθοχωρούν κοιτώντας τον, γυρίζουν την πλάτη, φεύγουν και χάνονται
  // στο σκοτάδι. Ως τότε ο Θάνατος φυλάει δίπλα του (js/34b-guard.js). Μετά από λίγο ξανάρχονται από μακριά. Η ιστορία και οι σκηνοθέτες των πιστών δεν το ξέρουν: κάθε καρέ, αφού
  // κουνήσουν τους εχθρούς τους, εδώ κρύβονται και κρατιούνται εκεί που χάθηκαν (banish). Οι σκηνές που παίζονται μία φορά
  // (act) δεν πειράζονται ποτέ: ό,τι πρέπει να φανεί, φαίνεται.
  const isRun = () => (LVL.on ? !!(FEAR.on && FEAR.info().run) : !PRI.on && TK.s === 22);
  const act = (f) => {
    const I = FEAR.info(),
      r = I.run;
    if (I.sh && I.sh.f === f) return true; // το ένα ξάφνιασμα
    if (LVL.id === "lapland") return !r && (LVL.i === 1 || (LVL.i === 2 && !I.done.has("hunt"))); // η φιγούρα στο φανάρι, το πέρασμα έξω από την ξυλαποθήκη
    if (LVL.id === "iceland") return !!r && f === LVL.foes[2] && !r.woke && r.ph < 2; // αυτό που κοιμάται
    if (LVL.id === "alaska") return MINE.act(f); // το γεμάτο κλουβί
    if (LVL.id === "greenland") return !!r && !!(r.per || r.own); // σκαρφαλώνει μπροστά, στο φως
    return false;
  };
  // ποιοι φεύγουν: { g, o, k: τι είναι }
  const prey = () => {
    const L = [],
      add = (g, k, o) => g.visible && hyp(g.position.x - PL.x, g.position.z - PL.z) < 26 && L.push({ g, k, o });
    if (LVL.on) FEAR.on && LVL.foes.forEach((f) => (LVL.id !== "greenland" || FEAR.info().run || GREEN.state().thin) && !act(f) && add(f.g, "foe", f));
    else if (PRI.on) {
      if (PRI.vph !== 0 && PRI.vph !== 7) return L; // η επιθεώρηση είναι σκηνή
      if (PRI.vph === 7) add(santa, "boss");
      if (PRI.fac) !PRI.lever && FAC.w.forEach((w) => add(w.f.g, "work", w));
      else PRI.g.forEach((f) => add(f.g, "guard", f));
    } else {
      if (st !== "out" && st !== "cut") add(santa, "boss");
      AW.forEach((f) => add(f.g, "evz", f));
      if (WATCH.on) add(WATCH.g, "watch");
      if (PL.x < -15.5) HALL.figs.forEach((f) => add(f.g, "fig", f));
    }
    return L;
  };
  // Καπνός: λίγες σκούρες τούφες, πάντα οι ίδιες.
  const PUFF = Array.from({ length: 14 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x020203, transparent: true, opacity: 0, depthWrite: false }));
    s.visible = false;
    s.userData.dyn = true;
    scene.add(s);
    return { s, t: 9, T: 1, r: 1, y: 0 };
  });
  const smoke = (x, y, z, r, T) => {
    const p = PUFF.reduce((a, b) => (b.t / b.T > a.t / a.T ? b : a));
    Object.assign(p, { t: 0, T, r, y });
    p.s.position.set(x, y, z);
    p.s.visible = true;
  };
  const smokeTick = (dt) => {
    for (const p of PUFF) {
      if (p.t >= p.T) continue;
      p.t += dt;
      const k = Math.min(1, p.t / p.T);
      p.s.scale.setScalar(p.r * (0.5 + k * 1.1));
      p.s.position.y = p.y + k * 0.7;
      p.s.material.opacity = 0.95 * Math.min(1, k * 5) * (1 - k * k);
      if (k >= 1) p.s.visible = false;
    }
  };
  // Η μορφή του έρχεται από το js/02h-death.js (DEATH.spawn, το DEATH.step το καλεί ο κύριος βρόχος). Αν λείπει ή δεν έχει κατέβει
  // ακόμη, βγαίνει μια σκοτεινή σιλουέτα με ράσο: η δύναμη δεν περιμένει ποτέ το μοντέλο.
  const body = () => (typeof DEATH !== "undefined" && typeof DEATH.spawn === "function" ? DEATH : null);
  const DH = { t: 9, on: false, left: false, real: false, x: 0, y: 0, z: 0, g: null };
  {
    const g = (DH.g = new THREE.Group()),
      m = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 1 }),
      robe = new THREE.Mesh(new THREE.LatheGeometry([[0, 2.45], [0.13, 2.36], [0.2, 2.16], [0.15, 1.98], [0.36, 1.82], [0.34, 1.2], [0.46, 0.45], [0.62, 0]].map((q) => new THREE.Vector2(...q)), 18), m),
      pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 2.7, 6), m);
    pole.position.set(0.5, 1.35, 0.2);
    pole.rotation.z = -0.08;
    g.add(robe, pole);
    g.traverse((o) => (o.userData.dyn = true));
    g.visible = false;
    scene.add(g);
  }
  // δίπλα ή μπροστά του, εκεί όπου χωρά και δεν τον κρύβει ο ίδιος
  const where_ = (to) => {
    const a0 = Math.atan2(to.x - PL.x, to.z - PL.z);
    for (const [a, r] of [[-0.75, 1.9], [0.75, 1.9], [-1.3, 1.6], [1.3, 1.6], [0, 2.2], [-0.4, 1.3], [0.4, 1.3], [2, 1.5], [-2, 1.5]]) {
      const x = PL.x + Math.sin(a0 + a) * r,
        z = PL.z + Math.cos(a0 + a) * r;
      if ([0.5, 1].every((k) => BODY.free(PL.x + (x - PL.x) * k, PL.z + (z - PL.z) * k))) return [x, z];
    }
    return null; // σωλήνας, σκάλα, στενό πέρασμα: δεν έχει χώρο. Οι κακοί φεύγουν, και εκείνος βγαίνει μόλις βρεθεί (js/34b-guard.js)
  };
  function summonDeath() {
    const L = prey().sort((a, b) => hyp(a.g.position.x - PL.x, a.g.position.z - PL.z) - hyp(b.g.position.x - PL.x, b.g.position.z - PL.z)),
      n = E,
      to = L[0].g.position,
      at = GUARD.spot(Math.atan2(to.x - PL.x, to.z - PL.z)) || (climb || cPipe ? null : where_(to)),
      [x, z] = at || [PL.x, PL.z],
      D = body();
    S.scared = true;
    S.gone = false;
    S.hid = [];
    S.flee = n.flee;
    S.last = isRun();
    S.on = n.flee + (S.last ? n.last : n.t);
    n.now = S.on; // για το δαχτυλίδι
    const ry = Math.atan2(to.x - x, to.z - z),
      real = !!at && !!D && D.spawn(x, z, ry, { y: PL.y - jy, t: 0, list: CAMW.list }) === true,
      sil = !!at && !real;
    Object.assign(DH, { t: 0, on: true, left: false, real: !sil, x, y: PL.y - jy, z });
    GUARD.start(x, DH.y, z, at ? real : null);
    if (sil) DH.g.position.set(x, DH.y - 2.4, z), (DH.g.rotation.y = ry), (DH.g.visible = true);
    if (sil) for (let i = 0; i < 4; i++) smoke(x + Math.sin(i * 1.7) * 0.4, DH.y + 0.4 + i * 0.5, z + Math.cos(i * 1.7) * 0.4, 1.7, 1.5 + i * 0.15);
    if (!real) snd(44, 2.2, "sine", 0.6, -14), snd(88, 1.6, "triangle", 0.22, -40), noise(0.9, 0.16);
    if (LVL.on && LVL.id === "greenland" && !S.last) {
      const G = GREEN.state(); // κάτω από τον πάγο: βουτά και απομακρύνεται, και το χτύπημα που ετοίμαζε χάνεται
      G.st = null;
      G.s = 0;
      G.cool = Math.max(G.cool || 0, S.on + 1);
    }
  }
  // ==== Η ΧΑΡΗ: το πρώτο πιάσιμο (ιδέα του Πέτρου, 30/12) ====
  // Όποιον ήρωα κι αν φορά ο παίκτης, την πρώτη φορά που ένα τέρας θα τον σκότωνε ο Θάνατος βγαίνει από καπνό ανάμεσά τους. Ο κόσμος
  // κρατά την ανάσα του, εκείνος κοιτά τον παίκτη, του μιλά, γυρίζει και απλώνει το χέρι· οι κακοί φεύγουν και χάνονται. Ο παίκτης
  // μένει ακριβώς εκεί που ήταν. Μετά ισχύουν οι κανόνες της δύναμης του Deathbringer, με δικό τους χρόνο (S.mer): η αναμονή της
  // δικής του δύναμης δεν ξοδεύεται. Το αν τη δικαιούται, η φωνή και το σημάδι: js/34c-first.js.
  // Οι χρόνοι ακολουθούν τη φωνή (5,9 δευτ.: μουγκρητό, 1,28 «This time...», 2,8 ως 4,8 «I will protect you»), που αρχίζει μαζί με τον καπνό:
  //   0,3 καπνός και μουγκρητό · 1,6 του μιλά · 2,5 γυρίζει στους κακούς · 3,3 το χέρι του, και φεύγουν · 3,7 ο παίκτης ξανά ελεύθερος
  //   (η φωνή συνεχίζει) · 4,6 χάθηκαν
  const MT = (S.MT = { rise: 0.3, lead: 1.6, words: 1.55, turn: 2.45, sign: 2.45, free: 3.7, will: 3.1, loud: 6 }),
    MC = { a: 0, x: 0, y: 0, z: 0, y0: 0, y1: 0, p0: 0, said: false, cam: false }; // a: προς τα πού είναι οι κακοί· y0 ➜ y1 η κάμερα
  const sm = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
    pace = (t) => 1 - 0.9 * sm(0, 0.18, t) * (1 - sm(1.4, 2.3, t)); // πόσο γρήγορα κυλά ο κόσμος
  S.left = () => (S.mer > 0 ? S.mer : S.on);
  // Πού βγαίνει: ανάμεσα στους δύο. Σε στενά, όσο πιο κοντά γίνεται· στη χειρότερη στο σημείο που πατούσε το τέρας, άρα πάντα υπάρχει χώρος
  const between = (a) => {
    for (const m of [0.5, 0.34])
      for (const e of [0, 0.3, -0.3, 0.6, -0.6])
        for (const r of [1.4, 1.2]) {
          const x = PL.x + Math.sin(a + e) * r,
            z = PL.z + Math.cos(a + e) * r;
          if (GUARD.free(x, z, m)) return [x, z];
        }
    return [PL.x + Math.sin(a) * 1.2, PL.z + Math.cos(a) * 1.2];
  };
  S.mercy = (g) => {
    if (S.mer > 0 || S.scared) return true;
    if (state !== "play" || !house() || LVL.on || AMB.on || P8.end || !FIRST.mercy()) return false;
    const p = g ? g.position : PL,
      y = lvl === "up" ? IY : 0,
      a = hyp(p.x - PL.x, p.z - PL.z) > 0.05 ? Math.atan2(p.x - PL.x, p.z - PL.z) : player.rotation.y;
    FIRST.spend();
    if (S.stop) halt(false);
    SHOCK.stop();
    scareId++; // ό,τι τρόμαγμα έτρεχε, σταματά: μένει μόνο αυτή η στιγμή
    $("scare").style.display = "none";
    scareCd = Math.max(scareCd, 12);
    scareT = Math.max(scareT, 20);
    blackT = Math.max(blackT, 14);
    dr.t = Math.max(dr.t, 14);
    hurt = Math.max(Math.min(hurt, 0.9), Math.min(0.9, hurt + S.hp(TOUCH))); // το άγγιγμα κόβει, αλλά αυτή τη φορά μένει πάντα κάτι
    seen = 0;
    S.scared = true;
    S.gone = false;
    S.hid = [];
    S.last = isRun();
    S.flee = N.shade.flee + MT.lead;
    S.mer = S.flee + (S.last ? N.shade.last : N.shade.t);
    S.mt = 0;
    S.hold = true;
    const at = between(a),
      b = Math.atan2(at[0] - PL.x, at[1] - PL.z);
    // Ο Θάνατος στη μέση της εικόνας, ο ήρωας αριστερά του. Αν εκεί που θα στεκόταν η κάμερα είναι τοίχος ή ψηλό έπιπλο, στέκεται από
    // αλλού· πάνω από τραπέζια περνά. Και όσο λιγότερο γυρίσει, τόσο το καλύτερο
    const seat = (x, z) =>
      evzObs(x, z) < 2.2 && Math.hypot(x - TX, z - TZ) > 4 && (z < ZN ? Math.abs(x) < 19 && z > -69 && z < ZN - 0.6 : x < -15 ? z > -11.4 && z < -4.6 : Math.abs(x) < 14.4 && z < 7.4 && z > ZN + 0.5);
    const back = (Y) => {
      let r = 0;
      for (const k of [0.8, 1.6, 2.4, 3.2]) if (seat(PL.x - Math.sin(Y) * k - Math.cos(Y) * 0.24 * k, PL.z - Math.cos(Y) * k + Math.sin(Y) * 0.24 * k)) r++;
        else break;
      return r;
    };
    let best = -9;
    for (const e of [0.7, 0.45, 1.05, -1.15]) {
      const v = back(b + e) - (e === 0.7 ? 0 : e === 0.45 ? 0.6 : 1.2) - 0.4 * Math.abs(ad(camYaw, b + e));
      if (v > best) (best = v), (MC.y1 = b + e);
    }
    Object.assign(MC, { a, y0: camYaw, y1: camYaw + ad(camYaw, MC.y1), p0: pitch, x: at[0], z: at[1], y, said: false, cam: true });
    hud();
    FIRST.quiet(true);
    GUIDE.sign("");
    return true;
  };
  function mercyRise() {
    const D = body(),
      f = Math.atan2(PL.x - MC.x, PL.z - MC.z), // πρώτα κοιτά τον παίκτη
      real = !!D && D.spawn(MC.x, MC.z, f, { y: MC.y, t: 0, auto: false, mute: FIRST.speak(), list: CAMW.list }) === true;
    Object.assign(DH, { t: 0, on: true, left: false, real, x: MC.x, y: MC.y, z: MC.z });
    GUARD.start(MC.x, MC.y, MC.z, real, MT.lead - MT.rise);
    GUARD.yaw = f;
    if (!real) {
      DH.g.position.set(MC.x, MC.y - 2.4, MC.z);
      DH.g.rotation.y = f;
      DH.g.visible = true;
    }
    for (let i = 0; i < 6; i++) smoke(MC.x + Math.sin(i * 1.7) * 0.4, MC.y + 0.2 + i * 0.4, MC.z + Math.cos(i * 1.7) * 0.4, 1.7, 1.2 + i * 0.12);
  }
  // κάθε καρέ, με τον αληθινό χρόνο
  function mercyTick(dt) {
    if (S.mer <= 0) return;
    if (AMB.on || INT.on || PRI.on || LVL.on || P8.end) return mercyEnd(true); // η ιστορία προχώρησε
    const t0 = S.mt,
      t = (S.mt += dt);
    if (t0 < MT.rise && t >= MT.rise) mercyRise();
    if (!MC.said && t >= MT.words) (MC.said = true), GUIDE.sign("🪦", 3400), FIRST.say(0); // το σημάδι, για όποιον παίζει χωρίς ήχο
    if (S.hold) {
      jh = false;
      seen = 0;
      if (TK.s === 22 && P8.dl) P8.dl += dt * 1000; // και η βόμβα περιμένει
      const k = sm(MT.turn, MT.turn + 0.65, t),
        f = Math.atan2(PL.x - MC.x, PL.z - MC.z),
        w = Math.atan2(Math.sin(MC.a), Math.cos(MC.a));
      GUARD.yaw = f + ad(f, w) * k;
      if (!DH.real) DH.g.rotation.y = GUARD.yaw;
      if (DH.real && t0 < MT.sign && t >= MT.sign) DEATH.gesture();
      if (t >= MT.free) S.hold = false;
    }
    if (t0 < MT.will && t >= MT.will) FIRST.say(1);
    if (t0 < MT.loud && t >= MT.loud) FIRST.quiet(false), FIRST.say(-1);
    if ((S.mer -= dt) <= 0) mercyEnd(false);
  }
  function mercyEnd(now) {
    S.mer = 0;
    S.hold = false;
    FIRST.say(-1);
    if (S.mt < MT.loud) FIRST.quiet(false);
    if (now) return dropDeath();
    if (GUARD.on) GUARD.stop();
    if (S.scared) comeBack();
  }
  // Η κάμερα στρέφεται μία φορά, ήρεμα, προς τον Θάνατο. true: κρατά εκείνη τη στροφή (js/10-main-loop.js)
  S.look = () => {
    if (!S.hold || !MC.cam) return false;
    const T = 1 + 0.12 * Math.abs(MC.y1 - MC.y0),
      k = sm(0.05, T, S.mt);
    camYaw = MC.y0 + (MC.y1 - MC.y0) * k;
    pitch = MC.p0 + (0.12 - MC.p0) * k;
    if (!climb) player.rotation.y += ad(player.rotation.y, MC.a) * Math.min(1, 0.09 * k);
    if (S.mt >= T) MC.cam = climb && !onDeck(); // μετά ο παίκτης κοιτάζει όπου θέλει
    return true;
  };

  S.sil = () => DH.g.visible; // φαίνεται η πρόχειρη σιλουέτα;
  S.silOut = () => (DH.t = Math.max(DH.t, N.shade.flee + 0.9)); // την έσπρωξε ο παίκτης: βυθίζεται αμέσως
  // σκηνή της ιστορίας: ο φύλακας χάνεται στη στιγμή (js/34b-guard.js)
  S.scene = () =>
    TLK.on || AMB.on || yard() || INT.enter || P8.end || SHOCK.on || +$("fade").style.opacity > 0.02 ||
    (PRI.on && (PRI.vph === 1 || PRI.vph === 2 || PRI.done || PRI.kp)) || (LVL.on && (!!LVL.ride || LVL.outro || LVL.won || LVL.lock > 0));
  const deathTick = (dt) => {
    if (!DH.on) return;
    DH.t += dt;
    const stay = N.shade.flee + 0.9;
    if (!DH.real) DH.g.position.y = DH.y - 2.4 * (1 - Math.min(1, DH.t / 0.7)) ** 2 - 2.4 * Math.max(0, Math.min(1, (DH.t - stay - 0.2) / 0.7)) ** 2;
    if (!DH.left && DH.t > stay) {
      DH.left = true;
      if (!DH.real) for (let i = 0; i < 3; i++) smoke(DH.x, DH.y + 0.4 + i * 0.6, DH.z, 1.8, 1.4);
    }
    if (DH.t > stay + 1) DH.g.visible = false;
    if (DH.t > stay + 3) DH.on = false;
  };
  const vanish = (q, quiet) => {
    const p = q.g.position;
    if (!quiet) smoke(p.x, p.y + 0.6, p.z, 1.9, 1.2), smoke(p.x, p.y + 1.5, p.z, 1.7, 1.4);
    q.x = p.x;
    q.z = p.z;
    q.g.visible = false;
    if (q.k === "watch") WATCH.on = false;
    S.hid.push(q);
  };
  // κάθε καρέ, μετά την κίνηση όλων
  function banish(dt) {
    if (S.flee > 0) {
      S.flee -= dt;
      const t = N.shade.flee - S.flee; // αρνητικό στην αρχή της χάρης: ο Θάνατος μόλις βγαίνει
      for (const q of prey()) {
        const U = q.g.userData,
          P = q.g.position;
        if (U.pt !== S.n) continue;
        const x = U.px,
          z = U.pz,
          a = Math.atan2(x - PL.x, z - PL.z);
        if (hyp(P.x - x, P.z - z) > 1.2) continue;
        if (P.y < -0.3) continue;
        if (t < 0) { // ο καπνός τους σπρώχνει πίσω, ώστε να χωρέσει ανάμεσα
          const e = S.mt > 0.15 && hyp(x - PL.x, z - PL.z) < 2.9;
          e ? stepTo(q.g, x, z, a, 2.4 * dt) : ((P.x = x), (P.z = z));
          q.g.rotation.y = U.pr + ad(U.pr, a + Math.PI) * Math.min(1, dt * 7);
          continue;
        }
        // πρώτα πίσω, κοιτώντας τον Θάνατο· μετά του γυρίζουν την πλάτη και τρέχουν
        if (q.k === "guard") (P.x = x), (P.z = z), (P[q.o.ax === "x" ? "x" : "z"] += (Math.sign(P[q.o.ax === "x" ? "x" : "z"] - PL[q.o.ax === "x" ? "x" : "z"]) || 1) * (t < N.shade.turn ? 0.8 : 3) * dt), prOK(P.x, P.z, 0.3, true) || ((P.x = x), (P.z = z));
        else stepTo(q.g, x, z, a, (t < N.shade.turn ? 0.8 : 3.4) * dt);
        const want = t < N.shade.turn ? Math.atan2(DH.x - x, DH.z - z) : a;
        q.g.rotation.y = (U.pr === undefined ? q.g.rotation.y : U.pr) + ad(U.pr === undefined ? q.g.rotation.y : U.pr, want) * Math.min(1, dt * 7);
        if (q.k === "foe") (q.o.st = 0), (q.o.chase = 0);
      }
      if (S.flee > 0) return;
      S.flee = 0;
      S.gone = true;
      prey().forEach((q) => vanish(q));
      if (house() && st === "chase") (S.was = "chase"), S.last || (st = "in");
      noise(0.5, 0.12);
    }
    // λείπουν: όποιον ξαναδείξει ο σκηνοθέτης του, κρύβεται, εκτός αν είναι η σκηνή του
    prey().forEach((q) => {
      const h = S.hid.find((e) => e.g === q.g);
      if (h) q.g.visible = false;
      else vanish(q, true);
    });
    for (const h of S.hid) {
      if (h.k === "foe") {
        const f = h.o;
        if (act(f)) continue;
        if (LVL.id !== "greenland" || S.last) h.g.visible = false; // όσο μακριά κι αν είναι
        f.st = 0;
        f.chase = 0;
        f.cool = Math.max(f.cool, 0.3);
        if (LVL.id === "lapland" && !S.last) f.wait = Math.max(f.wait || 0, 0.4); // ώσπου να τελειώσει, ο κυνηγός «περιμένει»
        if (h.g.position.y > -0.3) (h.g.position.x = h.x), (h.g.position.z = h.z);
      } else if (h.k === "fig" || h.k === "evz") (h.g.position.x = h.x), (h.g.position.z = h.z);
    }
  }
  // Σημείο μακριά, που δεν το βλέπει τώρα ο παίκτης.
  const farHouse = () => {
    let b = [-12, -30],
      bd = -1;
    for (let i = 0; i < 60; i++) {
      const x = -13 + Math.random() * 26,
        z = ZN + 2 + Math.random() * (5 - ZN),
        d = hyp(x - PL.x, z - PL.z);
      if (evzObs(x, z) > 0.1 || hyp(x - TX, z - TZ) < 4.8) continue;
      const front = ((x - PL.x) * Math.sin(camYaw) + (z - PL.z) * Math.cos(camYaw)) / d > 0.4,
        v = d - (front ? 8 : 0);
      if (d >= N.shade.far && !front) return [x, z];
      if (v > bd) (bd = v), (b = [x, z]);
    }
    return b;
  };
  const farLevel = (h) => {
    const px = PL.x,
      pz = PL.z - OZ,
      e = LVL.d.exit,
      F = FEAR.nav.flow({}, px, pz),
      R = S.last && LVL.id === "greenland" && FEAR.info().run, // ξαναβγαίνει πίσω του, και πριν από τη λεπτή γέφυρα αν δεν την έχει σπάσει ακόμη
      zm = R ? Math.min(pz - 8, R.brk ? 999 : 47) : 999;
    let b = null,
      bs = -1e9;
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 6.283,
        r = N.shade.far + Math.random() * 7,
        x = px + Math.sin(a) * r,
        z = pz + Math.cos(a) * r;
      if (!LVL.walk(x, z, 0.4)) continue;
      const w = FEAR.nav.far(F, x, z);
      if (w > 60) continue; // δεν φτάνει ως εδώ
      const front = Math.cos(a - camYaw) > 0.4,
        // στο τελικό κυνηγητό ποτέ πιο κοντά στην έξοδο απ' όσο ήταν ο ίδιος: ό,τι τον περιμένει στον δρόμο (η γέφυρα που σπάει) θα γίνει
        ahead = R ? z > zm : S.last && hyp(x - e.x, z - e.z) < Math.max(hyp(px - e.x, pz - e.z) + 4, hyp(h.x - e.x, h.z - OZ - e.z) - 0.5),
        s = -Math.abs(w - 16) - (front ? 12 : 0) - (ahead ? 40 : 0);
      if (s > bs) (bs = s), (b = [x, z]);
    }
    const d0 = hyp(h.x - px, h.z - OZ - pz);
    return b && (d0 < 9 || (R && bs > -40) || !S.last) && !(bs < -40 && d0 > 6) ? [b[0], b[1] + OZ] : [h.x, h.z];
  };
  function comeBack() {
    const L = S.hid;
    S.scared = S.gone = false;
    S.flee = 0;
    S.hid = [];
    for (const h of L) {
      const p = h.g.position,
        near = () => hyp(p.x - PL.x, p.z - PL.z);
      if (h.k === "boss" && house()) {
        if (st === "out") continue;
        const d = hyp(D[0][0] * 0.84 - PL.x, D[0][1] - PL.z) > hyp(D[1][0] * 0.84 - PL.x, D[1][1] - PL.z) ? D[0] : D[1];
        if (st === "enter") p.set(door[0] * 1.13, 0, door[1]);
        else if (st === "leave") p.set(door[0] * 0.9, 0, door[1]);
        else p.set(d[0] * 0.84, 0, d[1]), (santa.rotation.y = d[0] < 0 ? Math.PI / 2 : -Math.PI / 2);
        santa.visible = true;
        if (POLE.fake) (POLE.fake = null), (tm = Math.min(tm, 8));
        if (S.was === "chase") {
          st = "chase";
          // στην τελευταία νύχτα συνεχίζει· αλλιώς ψάχνει εκεί που σε είδε, και αν δεν σε βρει σε χάνει
          GN.lost = S.last ? 0 : 4.5;
          if (S.last) GN.target = [PL.x, PL.z];
        }
      } else if (h.k === "boss") {
        const q = PRI.route.slice().sort((a, b) => hyp(b[0] - PL.x, b[1] - PL.z) - hyp(a[0] - PL.x, a[1] - PL.z))[0];
        p.set(q[0], 0, q[1]);
        PRI.wi = PRI.route.indexOf(q);
        santa.visible = PRI.on && PRI.vph !== 0;
      } else if (h.k === "evz") {
        if (!AW.includes(h.o)) continue;
        const q = farHouse();
        p.set(q[0], 0, q[1]);
        h.o.sd = h.o.ld = 0;
        h.g.visible = true;
      } else if (h.k === "watch") WATCH.next = Math.max(WATCH.next, 8);
      else if (h.k === "guard" || h.k === "work") {
        const ax = h.k === "work" || h.o.ax === "x" ? "x" : "z",
          E = h.k === "work" ? [-11.5, 11.5] : ax === "x" ? [-9.5, 9.5] : [-215.5, -186.5];
        if (near() < N.shade.far && !(h.o.go && h.o.go.length)) p[ax] = Math.abs(E[0] - PL[ax]) > Math.abs(E[1] - PL[ax]) ? E[0] : E[1];
        h.g.visible = true;
      } else if (h.k === "fig") near() > 6 ? (h.g.visible = true) : late.push(h);
      else if (h.k === "foe") {
        const f = h.o;
        if (!LVL.on || !LVL.foes.includes(f) || act(f)) continue;
        f.st = 0;
        if (LVL.id === "greenland" && !S.last) continue; // κάτω από τον πάγο: ξανάρχεται μόνος του
        const q = farLevel(h);
        p.x = q[0];
        p.z = q[1];
        if (LVL.id === "lapland" && !S.last) f.wait = 0.5; // ο κυνηγός βγαίνει μόνος του από μακριά, με μια ανάσα (js/31b-scares.js)
        else {
          h.g.visible = true;
          f.rest = 0.4;
          f.cool = 0.9;
          if (LVL.id === "iceland") (f.heard = null), S.last || (f.m = null);
        }
      }
    }
    S.was = "";
  }
  const late = []; // αγάλματα της δυτικής αίθουσας που περιμένουν να απομακρυνθεί ο παίκτης
  const lateTick = () => {
    for (let i = late.length - 1; i >= 0; i--) if (hyp(late[i].g.position.x - PL.x, late[i].g.position.z - PL.z) > 6) late.splice(i, 1)[0].g.visible = true;
  };
  // απότομο τέλος (θάνατος, άλλος τόπος, σκηνή): όλοι εκεί που ήταν
  const dropDeath = () => {
    if (S.scared) {
      S.hid.forEach((h) => {
        if (h.k === "evz") h.g.visible = AW.includes(h.o);
        else if (h.k === "fig" || h.k === "work" || (h.k === "guard" && !P8.inPr)) h.g.visible = true;
        else if (h.k === "boss" && house() && !AMB.on) h.g.visible = st !== "out";
      });
      S.hid = [];
      S.scared = S.gone = false;
      S.flee = 0;
      S.was = "";
    }
    if (GUARD.on) GUARD.stop();
    DH.on = false;
    DH.g.visible = false;
    late.splice(0).forEach((h) => (h.g.visible = true));
    PUFF.forEach((p) => ((p.t = p.T), (p.s.visible = false)));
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
      top: (q) => ({ b: 6, d: 9, h: 3.7, w: 2.6 })[q] || 1.05, // όσο χωρά κάτω από το ταβάνι: η αίθουσα έχει 13 μέτρα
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
      top: (q) => (q === 51 ? 4.4 : 2.9), // 51: η μεγάλη αίθουσα του εργοστασίου, με τα δοκάρια στα 6,5
      ok: (ax, az, x, z, h) => prOK(x, z, 0.34) && !PRI.cells.hit(x, z, 0.32) && !PRI.ob.some((o) => h < o[4] - 0.05 && Math.abs(x - o[0]) < o[2] + 0.34 && Math.abs(z - o[1]) < o[3] + 0.34),
    },
    level: {
      zone: (x, z) => (LVL.d.rooms.find((r) => x > r.x0 && x < r.x1 && z - OZ > r.z0 && z - OZ < r.z1) || {}).id,
      top: (id) => {
        const r = LVL.d.rooms.find((q) => q.id === id) || {};
        return r.outside ? 9 : clamp((r.h || 3.6) - 2.05, 1.05, 9);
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
      up = Math.min(E.up, q.top(zone)),
      far = Math.min(E.far, E.v * 2 * Math.sqrt((2 * up) / 22)),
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
      if ((q.land -= dt) <= 0) drop(), rest(E.cd);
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
        v = S.on > 0 ? S.on / (E.now || E.t) : S.cd > 0 ? 1 - S.cd / S.cdMax : 1,
        q = Math.round(v * 72) / 72;
      if (c !== bCls) btn.className = bCls = c;
      if (q !== bK) (bK = q), btn.children[0].style.setProperty("--k", Math.round(q * 360) + "deg");
    }
    const b = k === "giatros" && !S.shot && S.can() ? boss() : null,
      a = b ? (aimed(b) ? "on hit" : "on") : "";
    if (a !== aimCls) aimEl.className = aimCls = a;
  };

  // ==== Κάθε καρέ ====
  const clear = (all) => {
    if (S.stop) halt(false);
    S.on = S.order = S.grace = S.stag = S.wound = 0;
    S.fast = S.stop = false;
    if (S.mer <= 0) dropDeath();
    else if (all === true) mercyEnd(true);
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
      if (state === "over" && (S.on > 0 || S.mer > 0 || S.jump || S.shot || S.oil.length || S.fire)) clear(true);
      if (GUARD.on && !S.hold) GUARD.hide(); // παύση: δεν μένει στην εικόνα
      if (bKey) paint();
      return;
    }
    const k = hero(),
      form = window.SG_FORM ? SG_FORM.now() : "";
    if (form !== S.form || GROW.of(form) !== S.lv) {
      // άλλαξε εμφάνιση στη μέση: η δύναμη που έτρεχε κόβεται, και η αναμονή της συνεχίζει να μετρά, όποιον κι αν φορέσει
      const was = S.key && (S.on > 0 || S.jump) ? E.cd : 0;
      clear();
      if (was) rest(was);
      S.form = form;
      S.key = k;
      S.lv = GROW.of(form);
      S.quick = GROW.pace(form);
      E = GROW.lift(form, eff(form));
      S.two = k === "chasapis";
      S.life = E.life || 100;
      if (k === "shade" && body() && DEATH.load) DEATH.load(); // το σώμα του κατεβαίνει μόνο για όποιον το χρειάζεται
      hvLast = -1;
    }
    mercyTick(dt);
    if (S.grace > 0) S.grace -= dt;
    if (k !== "shade" && (DH.on || late.length)) deathTick(dt), smokeTick(dt), lateTick();
    if (!k) return (S.cd = Math.max(0, S.cd - dt)), void (bKey && paint());
    if (AMB.on || yard()) {
      if (S.on > 0 || S.jump || S.oil.length || S.fire) clear(); // σκηνή της ιστορίας
      return paint();
    }
    if (S.stop && TK.s === 22 && P8.dl) P8.dl += dt * 1000; // και η βόμβα περιμένει
    if (S.on > 0 && (S.on -= dt) <= 0) end();
    else if (S.on <= 0 && S.cd > 0 && !S.jump) S.cd = Math.max(0, S.cd - dt);
    if (S.order > 0) S.order = Math.max(0, S.order - dt);
    if (S.stag > 0) S.stag -= dt;
    if (S.shot) fling(dt);
    if (k === "shade") {
      deathTick(dt);
      smokeTick(dt);
      lateTick();
    }
    if (S.wound && PRI.on && (PRI.vph === 0 || PRI.vph === 6)) (PRI.vt = (PRI.vt + N.giatros.away) * S.wound), (S.wound = 0); // φυλακή: αργεί η επόμενη επιθεώρηση
    const w = place();
    if (w !== where) {
      // άλλαξε τόπος: η δύναμη σταματά εκεί που ήταν
      const was = S.on > 0;
      where = w;
      clear();
      if (was) rest(E.cd);
    }
    if (k === "thermastis") {
      if (S.burn > 0) {
        if ((S.burn -= dt) <= 0) douse(), S.nb++;
        else {
          fireU.t.value = (fireU.t.value + dt) % 400;
          glow = Math.min(1, (E.t - S.burn) * 3, S.burn / 0.9); // ανάβει γρήγορα, σβήνει μαλακά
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
    clear(true);
    S.cd = 0;
    return r0.apply(this, arguments);
  };

  // ==== Ρεκόρ ====
  // Ένα πέρασμα που παίχτηκε, έστω και λίγο, με ήρωα που έχει δύναμη γράφεται σε δικά του ρεκόρ (pb, ptm, pstars, pmd).
  S.hero = hero;
  S.now = () => E; // οι τιμές που ισχύουν τώρα (για τις δοκιμές)
  S.marked = (id) => {
    const r = (PLAYERS.cur().run || {})[id || (LVL.on ? LVL.id : LV.cur)];
    return !!hero() || !!(r && r.pw);
  };
  return S;
})();
