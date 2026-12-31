// Γροιλανδία: ο κανόνας του πάγου, ο Πνιγμένος, και ο σκηνοθέτης της πίστας. Δένει στο js/31b-scares.js με το FEAR.add.
//
// Ο ΚΑΝΟΝΑΣ (iceRule). Στον λεπτό πάγο: όποιος τρέχει τον ραγίζει, όποιος στέκεται τον βρίσκει αυτό που ζει από κάτω. Το
// ελαφρύ βάδισμα είναι ασφαλές. Οι χρόνοι είναι στο σχέδιο (mechanic: run, still, warn). Πρώτα απλώνονται ρωγμές με ήχο για
// warn δευτερόλεπτα, και όποιος αλλάξει βήμα γλιτώνει. Αλλιώς πέφτει, χάνει S.ice.hit ζωή και βγαίνει στην πιο κοντινή άκρη·
// για λίγο δεν τον ξαναπειράζει τίποτα, και η τρύπα παγώνει ξανά.
// Ο ΠΝΙΓΜΕΝΟΣ δεν ανεβαίνει ποτέ σε ασφαλές έδαφος πριν από το τέλος. Ως τότε: σκιά, παλάμη, πρόσωπο.
//
// Το σώμα του: GREEN.body και GREEN.act. Αν υπάρχει το μοντέλο του (MON.actor, js/02g-drowned.js) το οδηγεί αυτή η πίστα· αλλιώς
// παίρνει τη θέση του το Πλάσμα, που κινείται μόνο με την ταχύτητά του. Τίποτα άλλο δεν αλλάζει.
GREEN.body = (g) => {
  GREEN.foe = g;
  GREEN.actor = (MON.actor && MON.actor("drowned")) || null;
  if (!GREEN.actor) return { g, nc: {}, k: 5 };
  GREEN.actor.g.visible = false;
  GREEN.actor.g.traverse((o) => o.isMesh && [].concat(o.material).forEach(GREEN.drown));
  scene.add(GREEN.actor.g);
  GREEN.actor.g.userData.dyn = true;
  return null;
};
// Το νερό τον καταπίνει με το βάθος: ό,τι αγγίζει τον πάγο φαίνεται καθαρά, λίγο πιο κάτω είναι σκούρο σχήμα, πιο κάτω χάνεται.
// Έτσι διαβάζεται κάτω από τον πάγο και όχι όρθιος επάνω του.
GREEN.drown = (m) => {
  if (m.userData.deep) return;
  m.userData.deep = true;
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was && was.call(m, sh, r);
    sh.uniforms.uFoe = GREEN.foeU;
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying float vDeep;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvDeep = -(modelMatrix * vec4(transformed, 1.0)).y;");
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", "varying float vDeep;\nuniform vec4 uFoe;\nvoid main() {")
      .replace("#include <tonemapping_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.003, 0.016, 0.021), smoothstep(0.3, 0.62, vDeep) * 0.94);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.006, 0.03, 0.038) + vec3(0.035, 0.15, 0.17) * uFoe.z, smoothstep(1.2, 2.3, vDeep));
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => key + "deep";
  m.needsUpdate = true;
};
// swim, reach, drag, strike, hang, look (κάτω από τον πάγο) · burst, climb (στο χείλος) · crawl, idle (πάνω)
GREEN.act = (clip, opt) => GREEN.actor && (GREEN.actor.name === clip ? GREEN.actor : GREEN.actor.play(clip, opt)); // μπορεί να ζητιέται σε κάθε καρέ
// Φέρνει το σώμα εκεί που είναι ο εχθρός της μηχανής. Κάτω από τον πάγο το μηδέν του σώματος είναι η κάτω όψη του πάγου.
// tilt: πόσο ανάσκελα είναι κάτω από τον πάγο. off: μετατόπιση που φέρνει το πρόσωπο ή την παλάμη στο σημείο που βλέπει ο παίκτης.
GREEN.tilt = 0;
GREEN.off = new THREE.Vector3();
GREEN.sync = (dt, v) => {
  const A = GREEN.actor,
    g = GREEN.foe;
  if (!A) return;
  A.g.visible = g.visible;
  if (!g.visible) return;
  A.g.position.copy(g.position).add(GREEN.off);
  A.g.rotation.set(-GREEN.tilt, g.rotation.y, 0, "YXZ");
  if (v !== undefined) A.speed(v);
  A.g.updateMatrixWorld(true);
  if (dt > 0) A.tick(dt);
};

FEAR.add(
  "greenland",
  {
    ice: { fast: 2.75, slow: 0.35, hit: 0.22, safe: 4, dodge: 1.05, hole: 0.85, freeze: 15, cool: 6 },
    // φως κάθε χώρου: φεγγάρι, έκθεση, ομίχλη με ανοιχτό και με κλειστό καιρό, κλίση του πλοίου
    sky: {
      pack: { moon: 1.5, light: 1.25, fog: [0.016, 0.085], amb: 0.24, roll: 0 },
      deck: { moon: 1.45, light: 1.25, fog: [0.012, 0.06], amb: 0.24, roll: 0.03 },
      below: { moon: 0, light: 1.35, fog: [0.034, 0.034], amb: 0.2, roll: 0.045 },
      bridge: { moon: 0.55, light: 1.3, fog: [0.01, 0.035], amb: 0.22, roll: 0.036 },
      floes: { moon: 1.5, light: 1.25, fog: [0.011, 0.045], amb: 0.24, roll: 0 },
    },
    rhythm: [0, 0.36, 0.72, 1.3, 1.66],
    shock: { hold: 0.7, dist: 1.0 },
    run: { speed: 4.05, far: 5.6, fast: 5.0, first: 6.1, close: 4.0, slow: 3.25, hit: 0.24, rest: 2.6, under: 2.2, way: { radio: [[35.4, -4.5]], bridge: [[31, -2]], floes: [[46, 111]] } },
  },
  (A) => {
    const { F, play, after, once, dim, hide, put, X, Z, hyp, U, of } = A,
      OZ = 400,
      PI = Math.PI,
      ss = (a, b, v) => {
        const k = clamp((v - a) / (b - a), 0, 1);
        return k * k * (3 - 2 * k);
      },
      mix = (a, b, k) => a + (b - a) * k,
      warm = (q) => !!q.l.color && q.l.color.r > q.l.color.b,
      room = () => (LVL.here ? LVL.here.id : ""),
      area = () => (LVL.here ? LVL.here.area : ""),
      ship = () => GREEN.ship;
    let G = {}, // ό,τι αλλάζει σε αυτό το παιχνίδι
      FX = null;
    GREEN.state = () => G; // για τις δοκιμές

    // ---- Ήχοι ----
    const TAU = 2 * PI,
      saw = (p) => (p % 1) * 2 - 1,
      ex = (t, a, d) => (t < 0 ? 0 : Math.min(1, t / a) * Math.exp(-t / d));
    const SOUNDS = {
      // ο πάγος που «τραγουδά»: ο ήχος τρέχει μέσα στην πλάκα, πρώτα οι ψηλές νότες
      sing: [2.4, (t) => [[0, 1], [0.42, 0.45], [0.95, 0.2]].reduce((v, [d, k]) => v + (t > d ? k * Math.sin(TAU * (260 * (t - d) + (2500 / 8) * (1 - Math.exp(-(t - d) * 8)))) * ex(t - d, 0.004, 0.3) : 0), 0)],
      boom: [2.6, (t, n, b) => b(n, 170 + 260 * Math.exp(-t * 6), 1.4) * ex(t, 0.01, 0.5) * 1.6 + Math.sin(TAU * (92 * t + 12 * (1 - Math.exp(-t * 5)))) * ex(t, 0.01, 0.6) * 0.7],
      tick: [0.16, (t, n, b) => b(n, 3000, 3) * ex(t, 0.001, 0.012) + Math.sin(TAU * 1900 * t) * ex(t, 0.001, 0.016) * 0.25],
      metal: [0.42, (t, n, b) => (Math.sin(TAU * 286 * t) + 0.7 * Math.sin(TAU * 498 * t) + 0.4 * Math.sin(TAU * 911 * t)) * ex(t, 0.002, 0.075) + b(n, 1500, 1.5) * ex(t, 0.001, 0.014) * 1.6],
      plank: [0.26, (t, n, b) => b(n, 420, 3) * ex(t, 0.002, 0.034) * 2 + Math.sin(TAU * 132 * t) * ex(t, 0.002, 0.05)],
      slosh: [0.5, (t, n, b) => b(n, 760 - 500 * t, 1.6) * Math.sin(PI * Math.min(1, t / 0.5)) ** 0.7],
      knock: [0.95, (t, n, b) => Math.sin(TAU * 104 * t) * ex(t, 0.002, 0.15) + 0.75 * Math.sin(TAU * 247 * t) * ex(t, 0.002, 0.11) + 0.4 * Math.sin(TAU * 431 * t) * ex(t, 0.002, 0.16) + b(n, 900, 1.2) * ex(t, 0.001, 0.018) * 1.8],
      tap: [0.5, (t, n, b) => (Math.sin(TAU * 610 * t) + 0.6 * Math.sin(TAU * 987 * t)) * ex(t, 0.001, 0.07) + b(n, 2400, 2) * ex(t, 0.001, 0.008)],
      thud: [0.6, (t, n, b) => Math.sin(TAU * (74 * t + 3 * (1 - Math.exp(-t * 30)))) * ex(t, 0.003, 0.1) * 1.3 + b(n, 520, 1.6) * ex(t, 0.002, 0.03) * 1.5 + Math.sin(TAU * 1330 * t) * ex(t, 0.004, 0.13) * 0.14],
      groan: [3.4, (t, n, b) => b(saw(t * (63 + 9 * Math.sin(t * 2.1))) + n * 0.12, 380 + 190 * Math.sin(t * 1.7 + 0.6), 7) * Math.sin((PI * t) / 3.4) ** 0.8 * (0.55 + 0.45 * Math.abs(Math.sin(t * 11 + 3 * Math.sin(t * 3))))],
      splash: [1.7, (t, n, b) => b(n, 1500 * Math.exp(-t * 1.6) + 260, 0.9) * ex(t, 0.012, 0.34) * 1.4 + Math.sin(TAU * 58 * t) * ex(t, 0.01, 0.16)],
      bubbles: [1.9, (t) => { const k = Math.floor(t / 0.105), u = t - k * 0.105, f = 260 + ((k * 137) % 11) * 46; return Math.sin(TAU * (f * u + 1500 * u * u)) * ex(u, 0.006, 0.026) * Math.sin((PI * t) / 1.9); }],
      glide: [1.8, (t, n, b) => b(n, 300 + 220 * Math.sin((PI * t) / 1.8), 3.4) * Math.sin((PI * t) / 1.8) ** 1.4],
      morse: [0.2, (t) => Math.sin(TAU * 742 * t) * Math.min(1, t / 0.006) * Math.min(1, Math.max(0, 0.19 - t) / 0.01)],
      radio: [3.0, (t, n, b) => b(n, 2100 + 500 * Math.sin(t * 9), 1.1) * 0.35 * Math.min(1, t / 0.2) * Math.min(1, (3 - t) / 0.5) + [0.7, 0.95, 1.2, 1.7, 2.1].reduce((v, d) => v + (t > d && t < d + 0.15 ? Math.sin(TAU * 905 * t) * 0.5 : 0), 0)],
      cough: [1.3, (t, n, b) => { const p = (t * (9 - 3.4 * t)) % 1; return (b(n, 260, 1.4) * 1.4 + Math.sin(TAU * 71 * t)) * Math.exp(-p * 5) * Math.exp(-t / 0.42); }],
      engine: [5.5, (t, n, b) => { const p = (t * (5 + 7 * Math.min(1, t / 2.4))) % 1; return (b(n, 330, 1.2) + Math.sin(TAU * 84 * t) * 0.8) * Math.exp(-p * 4.2) * Math.min(1, t / 0.2) * Math.min(1, (5.5 - t) / 3.2); }],
      horn: [4.2, (t, n, b) => b(saw(t * 116) + saw(t * 146.2) * 0.8 + saw(t * 174.3) * 0.5, 520, 1.1) * Math.min(1, t / 0.25) * Math.min(1, (4.2 - t) / 1.2)],
      bell: [3, (t) => (Math.sin(TAU * 742 * t) + 0.62 * Math.sin(TAU * 1489 * t) + 0.4 * Math.sin(TAU * 2236 * t) + 0.25 * Math.sin(TAU * 371 * t)) * ex(t, 0.002, 0.75)],
      rope: [1.0, (t, n, b) => b(n, 700 + 900 * t, 3) * Math.min(1, t / 0.1) * (t < 0.62 ? 0.5 : 0) + [0.62, 0.7, 0.84].reduce((v, d) => v + b(n, 480, 2) * ex(t - d, 0.002, 0.03) * 2, 0)],
      hope: [9, (t) => [[220, 0], [329.6, 0.5], [440, 1.1], [554.4, 1.9], [659.3, 2.9], [987.8, 4.1]].reduce((v, [f, d], i) => v + (t > d ? Math.sin(TAU * f * t + 0.35 * Math.sin(TAU * 0.21 * t + i)) * Math.min(1, (t - d) / 1.6) * Math.min(1, (9 - t) / 3) * (0.5 / (1 + i * 0.35)) : 0), 0)],
    };

    // ---- Ό,τι εμφανίζεται πάνω στον πάγο: ρωγμές, παλάμες, τρύπες, χιόνι ----
    const m4 = new THREE.Matrix4(),
      e4 = new THREE.Euler(),
      q4 = new THREE.Quaternion(),
      v4 = new THREE.Vector3(),
      s4 = new THREE.Vector3();
    const pool = (n, mat, size) => {
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size).rotateX(-PI / 2), mat, n);
      m.frustumCulled = false;
      m.renderOrder = 2;
      m.userData.dyn = true;
      const L = [];
      for (let i = 0; i < n; i++) L.push({ x: 0, z: 0, a: 0, k: 0, to: 0, v: 1, t: 0, y: 0.03 }), m.setMatrixAt(i, m4.makeScale(0, 0, 0));
      A.grp.add(m);
      return { m, L, i: 0, dirty: true };
    };
    const stamp = (P, x, z, size, life, v, a) => {
      const q = P.L[P.i++ % P.L.length];
      return Object.assign(q, { x, z, a: a == null ? U(0, 6.28) : a, k: 0.12 * size, to: size, v: v || 3, t: life });
    };
    const poolTick = (P, dt) => {
      let any = false;
      P.L.forEach((q, i) => {
        if (q.t <= 0 && q.k <= 0) return;
        any = true;
        q.t -= dt;
        if (q.t <= 0) q.k = Math.max(0, q.k - dt * 1.4);
        else q.k += (q.to - q.k) * Math.min(1, dt * q.v);
        q4.setFromEuler(e4.set(0, q.a, 0));
        P.m.setMatrixAt(i, m4.compose(v4.set(q.x, q.y, q.z), q4, s4.set(q.k, 1, q.k)));
      });
      if (any) P.m.instanceMatrix.needsUpdate = true;
      P.m.visible = any;
    };
    const makeFX = () => {
      const M = GREEN.M();
      FX = { cr: pool(14, M.star, 2), pa: pool(7, M.palm, 0.95), holes: [], wet: null };
      // τρύπες: μαύρο νερό με σπασμένο χείλος
      const R = KIT.rnd(61);
      for (let n = 0; n < 4; n++) {
        const g = new THREE.Group(),
          sh = new THREE.Shape();
        for (let i = 0; i <= 13; i++) {
          const a = (i / 13) * TAU,
            r = 0.86 + ((i % 13) * 7919 % 5) * 0.05;
          i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0);
        }
        const w = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-PI / 2), M.black);
        w.position.y = 0.012;
        w.renderOrder = 2;
        g.add(w);
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * TAU + R() * 0.3;
          GREEN.shard(g, 0.42 + R() * 0.3, 0.09, 0.3 + R() * 0.24, Math.cos(a) * (0.98 + R() * 0.16), 0.05 + R() * 0.05, Math.sin(a) * (0.98 + R() * 0.16), R, (R() - 0.5) * 0.7, -a, 0.25 + R() * 0.35);
        }
        for (let i = 0; i < 4; i++) GREEN.shard(g, 0.3, 0.06, 0.22, (R() - 0.5) * 0.9, 0.01, (R() - 0.5) * 0.9, R, 0, R() * 3, 0);
        SPEED.fuse(g);
        g.traverse((o) => (o.userData.dyn = true));
        g.visible = false;
        A.grp.add(g);
        FX.holes.push({ g, t: 0, R: null });
      }
      // υγρές πατημασιές: από το κενό στον πάγο ως την πόρτα του ψυγείου
      const P = [];
      let a = [0.4, -19.05];
      [[-1.6, -20.6], [-6.4, -20.2], [-8.6, -18.2], [-11.2, -18.6], [-11.9, -20.9]].forEach((b) => {
        const l = hyp(b[0] - a[0], b[1] - a[1]);
        for (let k = 0; k < l; k += 0.62) P.push([a[0] + ((b[0] - a[0]) * k) / l, a[1] + ((b[1] - a[1]) * k) / l, Math.atan2(b[0] - a[0], b[1] - a[1])]);
        a = b;
      });
      const wm = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 10).rotateX(-PI / 2).scale(0.74, 1, 1.6), new THREE.MeshStandardMaterial({ color: 0x04090c, roughness: 0.08, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), P.length * 2);
      P.forEach((q, i) => {
        const s = i % 2 ? 1 : -1,
          x = q[0] - Math.cos(q[2]) * 0.14 * s,
          z = q[1] + Math.sin(q[2]) * 0.14 * s;
        wm.setMatrixAt(i * 2, m4.compose(v4.set(x, 0.016, z), q4.setFromEuler(e4.set(0, q[2], 0)), s4.set(1, 1, 1)));
        wm.setMatrixAt(i * 2 + 1, m4.compose(v4.set(x + U(-0.2, 0.2), 0.015, z + U(-0.2, 0.2)), q4.setFromEuler(e4.set(0, i, 0)), s4.set(U(0.2, 0.5), 1, U(0.15, 0.3)))); // σταγόνες
      });
      wm.frustumCulled = false;
      wm.visible = false;
      wm.renderOrder = 2;
      A.grp.add(wm);
      FX.wet = wm;
      // χιόνι που το παίρνει ο άνεμος: ένα σχήμα, όλη η κίνηση στην κάρτα γραφικών
      const n = 900,
        ps = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) ps[i] = Math.random();
      const pg = new THREE.BufferGeometry();
      pg.setAttribute("position", new THREE.BufferAttribute(ps, 3));
      FX.snow = new THREE.Points(
        pg,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: new THREE.Vector3() }, px: { value: 1 }, off: { value: new THREE.Vector3() } },
          vertexShader: `uniform float k,px;uniform vec3 c,off;varying float a;varying float w;
            void main(){vec3 B=vec3(26.,11.,26.);vec3 p=mod(position*B+off*(.7+.6*fract(position.x*37.)),B)-B*.5;p.y+=1.4;p+=vec3(c.x,0.,c.z)-mod(vec3(0.),B);
            vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float d=-q.z;w=k;
            a=smoothstep(.5,2.2,d)*smoothstep(13.,6.,d)*(.22+.78*step(fract(position.z*91.),.35+.65*k));gl_PointSize=px*(.05+.05*fract(position.y*53.)+.12*k)/max(.4,d);}`,
          fragmentShader: `varying float a;varying float w;void main(){vec2 p=gl_PointCoord-.5;p=mat2(.96,-.28,.28,.96)*p;float s=mix(26.,130.,w);
            float o=exp(-p.x*p.x*mix(26.,9.,w)-p.y*p.y*s);gl_FragColor=vec4(vec3(.62,.72,.84)*.62,o*a*(.45+.4*w));}`,
        }),
      );
      FX.snow.frustumCulled = false;
      FX.snow.renderOrder = 5;
      A.grp.add(FX.snow);
      // η ανάσα του, που αχνίζει
      FX.br = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x9fb4c6, transparent: true, depthWrite: false, opacity: 0 }));
      A.grp.add(FX.br);
      // το κιβώτιο που θα δείξει τον κανόνα
      const c = new THREE.Group();
      KIT.crate(c, 0.95, 0.75, 0.75, M.wood, 0, 0.375, 0);
      SPEED.fuse(c);
      c.traverse((o) => (o.userData.dyn = true));
      c.position.set(-5.2, 0, 65.0);
      A.grp.add(c);
      FX.crate = c;
      // όγκος πάγου που γκρεμίζεται στο τελικό κυνηγητό
      const s = new THREE.Group();
      for (let i = 0; i < 12; i++) GREEN.shard(s, 0.9 + R() * 0.7, 0.8 + R() * 0.8, 0.8 + R() * 0.7, 40.3 + (R() - 0.5) * 1.8, 0.4 + R() * 1.1, 75.4 + (R() - 0.5) * 1.3, R, R(), R() * 3, R());
      SPEED.fuse(s);
      s.traverse((o) => (o.userData.dyn = true));
      s.position.y = 4.2;
      s.visible = false;
      A.grp.add(s);
      FX.serac = s;
    };

    // ---- Ένδειξη: κύκλος που γεμίζει, με εικόνα για το τι φταίει ----
    const el = document.createElement("div");
    el.id = "lvIce";
    el.innerHTML = "<i></i><b></b><s>" + ICONS.html("👣") + "<u class=\"y\">" + ICONS.html("✓") + "</u></s><s>" + ICONS.html("🏃") + "<u>" + ICONS.html("✕") + "</u></s><s>" + ICONS.html("🧍") + "<u>" + ICONS.html("✕") + "</u></s>";
    document.body.appendChild(el);
    // Στον λεπτό πάγο ο ίδιος ο μοχλός δείχνει ως πού είναι ασφαλές: μέσα στον γαλάζιο κύκλο δεν ραγίζει ποτέ
    const ring = document.getElementById("jr"),
      jz = document.createElement("em");
    jz.id = "jSafe";
    ring && ring.appendChild(jz);
    let shown = "",
      jw = "";
    const stick = () => {
      const c = !G.thin || LVL.ride || A.run ? "" : (LVL.sp || 0) > A.S.ice.fast ? "on hot" : (LVL.sp || 0) < A.S.ice.slow && G.s > 0.5 ? "on idle" : "on";
      if (c !== jw) jz.className = jw = c;
    };
    const meter = (dt) => {
      stick();
      const thin = G.thin && !LVL.ride && !A.run,
        k = Math.max(G.k * 0.5 + G.w * 0.5, G.s / A.d.mechanic.still),
        why = G.s / A.d.mechanic.still > G.k * 0.5 + G.w * 0.5 ? "🧍" : "🏃";
      // μάθημα με εικόνες την πρώτη φορά που πλησιάζει λεπτό πάγο, και ξανά όποτε πέσει
      if (!G.taught && !A.run && (area() === "pack" || room() === "hold")) {
        for (const [x, z] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (LVL.thin(A.px + x, A.pz + z)) (G.taught = true), (G.teach = 6.5), once("lesson");
      }
      G.teach = Math.max(0, (G.teach || 0) - dt);
      const m = G.teach > 0 && k < 0.25 ? "t" : thin ? "m" + why + (k > 0.62 ? "!" : "") : "";
      if (m !== shown) {
        shown = m;
        el.className = m === "t" ? "on teach" : m ? "on" + (k > 0.62 ? " bad" : "") : "";
        if (m && m !== "t") el.children[1].innerHTML = ICONS.html(k < 0.06 ? "👣" : why);
      }
      if (m && m !== "t") {
        const p = Math.round(k * 50) / 50;
        if (p !== G.kp) {
          if ((p < 0.06) !== (G.kp < 0.06)) el.children[1].innerHTML = ICONS.html(p < 0.06 ? "👣" : why);
          G.kp = p;
          el.children[0].style.setProperty("--k", p * 360 + "deg");
        }
      }
    };

    // ---- Τρύπες ----
    const openHole = (x, z, r) => {
      const h = FX.holes.slice().sort((a, b) => a.t - b.t)[0];
      if (h.R) melt(h);
      h.g.position.set(x, 0, z);
      h.g.rotation.y = U(0, 6.28);
      h.g.scale.set(r / 0.95, 1, r / 0.95);
      h.g.visible = true;
      h.g.updateMatrixWorld(true);
      h.t = A.S.ice.freeze;
      h.R = { x0: x - r * 0.75, x1: x + r * 0.75, z0: z - r * 0.75, z1: z + r * 0.75 };
      LVL.block.push(h.R);
      A.dustAt(x, z);
      play("splash", 1, x, z);
      stamp(FX.cr, x, z, 1.9, 9, 9);
      return h;
    };
    const melt = (h) => {
      const i = LVL.block.indexOf(h.R);
      if (i >= 0) LVL.block.splice(i, 1);
      h.R = null;
      h.t = 0;
      h.g.visible = false;
    };
    const holesTick = (dt) =>
      FX.holes.forEach((h) => {
        if (!h.R) return;
        h.t -= dt;
        if (h.t < 1.5) h.g.scale.y = Math.max(0.05, h.t / 1.5);
        if (h.t <= 0) melt(h), (h.g.scale.y = 1);
      });

    // ---- Ο κανόνας ----
    const iceRule = (dt) => {
      const I = A.S.ice,
        Q = A.d.mechanic,
        x = A.px,
        z = A.pz,
        sp = LVL.sp || 0;
      G.thin = LVL.thin(x, z) && jy < 0.05;
      G.safe = Math.max(0, G.safe - dt);
      if (!G.thin || A.run || G.quiet) {
        G.k = Math.max(0, G.k - dt * 1.6);
        G.w = Math.max(0, G.w - dt * 2);
        if (!G.st) G.s = Math.max(0, G.s - dt * 2);
      } else {
        // τρέξιμο (ή προσγείωση από άλμα): ο πάγος παραπονιέται, μετά ραγίζει και οι ρωγμές τον ακολουθούν
        if (LVL.landed) G.k = Math.min(1, G.k + 0.6);
        if (sp > I.fast && !G.safe) {
          G.k = Math.min(1, G.k + dt / Q.run);
          if (G.k >= 1) {
            if (!G.w) play("crack", 1, x, z, true), F.log.push([+F.t.toFixed(2), "warn"]);
            G.w += dt / Q.warn;
            if ((G.cr -= dt) <= 0) (G.cr = 0.17), stamp(FX.cr, x + U(-0.3, 0.3), z + U(-0.3, 0.3), 0.5 + G.w * 0.75, 2.2, 7), play("tick", 0.8, x, z);
          } else if ((G.cr -= dt) <= 0) (G.cr = 0.3), play("tick", 0.45, x, z);
          if (G.w >= 1) return (G.his = false), plunge(x, z);
        } else {
          G.k = Math.max(0, G.k - dt * 1.3);
          G.w = Math.max(0, G.w - dt * 1.6);
        }
        // ακινησία: σε βρίσκει
        if (!G.st) {
          if (sp < I.slow && !G.safe && !(LVL.lock > 0) && !POW.scared) G.s += dt; // όσο τον έχει διώξει ο Θάνατος, κανείς δεν χτυπά από κάτω
          else G.s = Math.max(0, G.s - dt * (sp < I.slow ? 0 : 3));
          if (G.s >= Q.still - Q.warn) {
            G.st = { x, z, t: Q.warn };
            play("thud", 1, x, z, true);
            play("crack", 0.8, x, z, true);
            F.log.push([+F.t.toFixed(2), "found"]);
          }
        }
      }
      // το χτύπημα από κάτω έχει ξεκινήσει: μένει όσο κρατά η προειδοποίηση για να φύγεις από εκεί
      if (G.st) {
        const q = G.st;
        q.t -= dt;
        G.s = Math.max(G.s, Q.still - q.t);
        if ((q.c = (q.c || 0) - dt) <= 0) (q.c = 0.2), stamp(FX.cr, q.x + U(-0.25, 0.25), q.z + U(-0.25, 0.25), 1.5 - q.t * 0.8, 2.4, 6), play("tick", 0.9, q.x, q.z);
        if (q.t <= 0) {
          G.st = null;
          G.s = 0;
          if (hyp(x - q.x, z - q.z) < I.dodge && LVL.thin(x, z)) return (G.his = true), plunge(x, z); // τον χτύπησε εκείνος, δεν έσπασε μόνος του ο πάγος
          // παρά τρίχα: σπάει εκεί που στεκόταν
          openHole(q.x, q.z, holeR());
          play("cry", 0.8, q.x, q.z, true);
          F.log.push([+F.t.toFixed(2), "miss"]);
          G.safe = 2;
          G.cool = I.cool * 0.6;
        }
      }
    };
    const holeR = () => (room() === "hold" ? 0.62 : A.S.ice.hole);
    const plunge = (x, z) => {
      const I = A.S.ice,
        r = holeR();
      if (!G.spared) {
        // το πρώτο λάθος δεν τιμωρείται: ραγίζει δυνατά, και οι τρεις εικόνες ξαναδείχνουν τον κανόνα
        G.spared = true;
        G.k = G.w = G.s = 0;
        G.st = null;
        G.safe = 2;
        G.teach = 5;
        play("crack", 1, x, z, true);
        play("boom", 0.8, x, z);
        for (let n = 0; n < 5; n++) stamp(FX.cr, x + U(-0.9, 0.9), z + U(-0.9, 0.9), U(0.7, 1.3), 3.5, 9);
        F.log.push([+F.t.toFixed(2), "spare"]);
        return;
      }
      G.k = G.w = G.s = 0;
      G.st = null;
      G.safe = 99; // ως να βγει
      F.log.push([+F.t.toFixed(2), "break"]);
      openHole(x, z, r);
      play("crack", 1, x, z);
      // από πού βγαίνει: η πιο κοντινή άκρη, αν γίνεται σε λευκό πάγο
      const C = [];
      for (let d = r + 0.6; d < 3.4; d += 0.45)
        for (let a = 0; a < 16; a++) {
          const q = [x + Math.cos((a * PI) / 8) * d, z + Math.sin((a * PI) / 8) * d];
          if (LVL.body(q[0], q[1])) C.push([d + (LVL.thin(q[0], q[1]) ? 1.3 : 0) + (d > r + 0.7 ? 0.4 : 0), q]);
        }
      C.sort((a, b) => a[0] - b[0]);
      const o = C.length ? C[0][1] : [A.px, A.pz];
      LVL.ride = { kind: "ice", t: 0, x, z, ox: o[0], oz: o[1], r, a: Math.atan2(o[0] - x, o[1] - z), hit: false, to: { x: o[0], z: o[1] } };
      jy = vy = 0;
      G.teach = 0;
      G.fell = (G.fell || 0) + 1;
      void I;
    };
    // Πέφτει, για μια στιγμή είναι από κάτω, και σκαρφαλώνει στην άκρη.
    const ride = (R, dt) => {
      const t = R.t,
        dx = Math.sin(R.a),
        dz = Math.cos(R.a),
        L = Math.max(0.1, hyp(R.ox - R.x, R.oz - R.z)),
        fr = document.getElementById("lvFrost");
      player.rotation.y += ad(player.rotation.y, R.a) * Math.min(1, dt * 6);
      if (t < 0.5) PL.set(R.x, -2.0 * (t / 0.5) ** 2, R.z + OZ);
      else if (t < 1.45) {
        const k = ss(0.5, 1.45, t);
        PL.set(R.x + dx * k * (R.r - 0.28), -2.0 + 0.55 * k, R.z + dz * k * (R.r - 0.28) + OZ);
        if (!R.hit) {
          R.hit = true;
          hurt = Math.min(1, hurt + POW.hp(A.S.ice.hit));
          play("bubbles", 1, R.x, R.z);
          play("cry", 0.7, R.x, R.z, true);
        }
      } else if (t < 2.5) {
        climb = true;
        const k = (t - 1.45) / 1.05;
        PL.set(R.x + dx * (R.r - 0.28), -1.45 * (1 - k), R.z + dz * (R.r - 0.28) + OZ);
        player.rotation.y = R.a;
        if (!R.up) (R.up = true), play("breath", 1, R.ox, R.oz), play("slosh", 0.9, R.x, R.z);
      } else {
        climb = false;
        const k = ss(2.5, 2.9, t),
          m = R.r - 0.28;
        PL.set(R.x + dx * mix(m, L, k), 0, R.z + dz * mix(m, L, k) + OZ);
      }
      fr.style.opacity = Math.max(0, Math.min(1, t * 2.4) * (1 - ss(1.6, 3.2, t)) * 0.95);
      F.step(dt, PL.x, PL.z - OZ, false);
      if (t < 2.95 || hurt >= 0.999) {
        if (hurt >= 0.999) (climb = false), (LVL.ride = null), PL.set(R.ox, 0, R.oz + OZ), hud(), G.his && CAUGHT.by(GREEN.foe), finish(false);
        return false;
      }
      climb = false;
      fr.style.opacity = 0;
      G.safe = A.S.ice.safe;
      G.cool = A.S.ice.cool;
      LVL.save();
      return true;
    };

    // ---- Από κάτω ----
    const f = () => LVL.foes[0];
    // το χέρι στον πάγο: απλώνει μία φορά και μετά το σέρνει μαζί σου
    const hand = () => GREEN.actor && !["reach", "drag", "strike"].includes(GREEN.actor.name) && GREEN.act("reach", { next: "drag" });
    let lx = 0,
      lz = 0;
    // οι παλάμες απλώνουν ίσια κάτω από τον πάγο: τα δάχτυλα δεν βγαίνουν ποτέ από πάνω του
    const fa = new THREE.Vector3(),
      fb = new THREE.Vector3(),
      fq = new THREE.Quaternion(),
      fw = new THREE.Quaternion();
    const flat = (h, tip) => {
      h.getWorldPosition(fa);
      tip.getWorldPosition(fb).sub(fa).normalize();
      fa.set(fb.x, Math.min(fb.y, 0.04), fb.z).normalize();
      fq.setFromUnitVectors(fb, fa);
      h.getWorldQuaternion(fw).premultiply(fq);
      h.parent.getWorldQuaternion(fq).invert();
      h.quaternion.copy(fq.multiply(fw));
      h.updateMatrixWorld(true);
    };
    const body = (dt) => {
      const q = f().g.position,
        N = GREEN.actor,
        v = dt > 0 ? Math.min(9, hyp(q.x - lx, q.z - lz) / dt) : 0;
      lx = q.x;
      lz = q.z;
      G.v = mix(G.v || 0, v, Math.min(1, dt * 8));
      // κάτω από τον πάγο φαίνεται μεγαλύτερος, και γύρω του το νερό καθαρίζει. Έξω έχει το αληθινό του μέγεθος
      const wet = q.y < -0.01 && !A.run && !A.sh && f().g.visible;
      G.sc = wet ? mix(G.sc || DEEP.big, (G.pin && G.pin.k) || DEEP.big, Math.min(1, dt * 4)) : A.run && A.run.per ? (A.run.per.k ? 1.35 : 1.7) : 1; // μακριά, στο φως, φαίνεται πιο μεγάλος
      if (N) N.g.scale.setScalar(G.sc);
      const T = wet ? G.pin : null;
      G.pin = null;
      GREEN.tilt = wet ? mix(GREEN.tilt, T ? T.tilt || 0 : 0, Math.min(1, dt * 5)) : 0;
      if (!wet || !T || !N) GREEN.off.multiplyScalar(wet ? 1 - Math.min(1, dt * 3) : 0);
      else {
        // η παλάμη ή το πρόσωπο (όχι η μέση του σώματος) πάει εκεί που κοιτά η κάμερα, και σε βάθος που να το αφήνει ακριβώς κάτω από τον πάγο
        const b = N.bones[T.b].getWorldPosition(wv),
          e = Math.min(1, dt * 9);
        GREEN.off.x += clamp(T.x - b.x, -3, 3) * e;
        GREEN.off.z += clamp(T.z + OZ - b.z, -3, 3) * e;
        if (T.y != null) GREEN.off.y += clamp(T.y - b.y, -1, 1) * e;
      }
      const U4 = GREEN.foeU.value;
      G.vis = mix(G.vis || 0, wet ? G.show || 0 : 0, Math.min(1, dt * 4));
      const h0 = N && wet ? N.bones.spine_02.getWorldPosition(wv) : null;
      U4.set(h0 ? h0.x : q.x, h0 ? h0.z : q.z, G.vis, 3.1);
      if (!A.sh) SHOCK.light.value = wet ? 0.3 * ss(0.5, 1, G.vis) : 0;
      // η κάμερα πλησιάζει λίγο και κοιτά πιο χαμηλά όσο είναι κοντά του (js/31-level-run.js, L.cam). Όποιος την κρατά με το δάχτυλο δεν την χάνει
      LVL.zoom = mix(LVL.zoom || 0, G.thin && G.vis > 0.3 && !LVL.ride ? 1 : 0, Math.min(1, dt * 1.6));
      if (LVL.zoom > 0.02 && manualT <= 0) pitch += (-0.34 - pitch) * Math.min(1, dt * 5 * LVL.zoom);
      if (N) {
        // τα μάτια του πιάνουν λίγο φως: περισσότερο όταν πρέπει να διαβαστεί το πρόσωπο. Στις σιωπές δεν ακούγεται ούτε η ανάσα του
        N.gleam && N.gleam(A.sh || A.run ? 2 : q.y < DEEP.near + 0.1 ? 0.7 : 1.6);
        N.mute = F.mood === "off" || q.y < DEEP.far + 0.05;
      }
      GREEN.sync(dt, A.run && A.run.own ? undefined : G.v); // στο ξεπρόβαλμα κρατά τον δικό του ρυθμό
      if (N && T && GREEN.tilt > 0.3) flat(N.bones.hand_l, N.bones.middle_04_leaf_l), flat(N.bones.hand_r, N.bones.middle_04_leaf_r);
    };
    // Βάθη: πού κολυμπά για να είναι σκιά, πού ανεβαίνει η παλάμη, πόσο βαθιά φεύγει. (Θολό νερό: -0,62, M.murk.) Εξαρτώνται από το σώμα.
    const DEEP = GREEN.actor ? { far: -0.85, near: -0.55, hand: -0.04, face: -0.03, gone: -2.2, up: 0, big: 1.8 } : { far: -1.85, near: -1.5, hand: -1.12, face: -1.15, gone: -2.6, up: -1.7, big: 1 };
    const sink = (y) => (f().g.position.y = y);
    const swim = (tx, tz, sp, dt, turn) => {
      const q = f(),
        dx = tx - X(q),
        dz = tz - Z(q),
        l = hyp(dx, dz);
      if (l < 0.03) return l;
      const m = Math.min(l, sp * dt);
      q.g.position.x += (dx / l) * m;
      q.g.position.z += (dz / l) * m;
      if (l > 0.12) q.g.rotation.y += ad(q.g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * (turn || 4));
      return l;
    };
    // το κοντινότερο σημείο λεπτού πάγου στον παίκτη: ως εκεί φτάνει
    const edge = () => {
      const x = A.px,
        z = A.pz;
      if (LVL.thin(x, z)) return [x, z];
      let b = null,
        bd = 1e9;
      const q = f();
      for (let r = 0.8; r < 11 && !b; r += 0.7)
        for (let a = 0; a < 20; a++) {
          const X0 = x + Math.cos(a * 0.314) * r,
            Z0 = z + Math.sin(a * 0.314) * r;
          if (!LVL.thin(X0, Z0) || !LVL.thin(X0 + (X0 - x) * (0.9 / r), Z0 + (Z0 - z) * (0.9 / r))) continue;
          const d = hyp(X0 - X(q), Z0 - Z(q));
          if (d < bd) (bd = d), (b = [X0 + (X0 - x) * (0.9 / r), Z0 + (Z0 - z) * (0.9 / r)]);
        }
      return b;
    };
    const lurk = (dt) => {
      const q = f(),
        x = A.px,
        z = A.pz;
      G.cool = Math.max(0, G.cool - dt);
      q.g.visible = true;
      q.chase = G.st || G.w > 0 ? 1 : 0;
      G.ph += dt;
      if (LVL.ride) {
        // μια ματιά από κάτω, και φεύγει
        GREEN.act(LVL.ride.t < 1 ? "strike" : "hang");
        swim(LVL.ride.x - Math.sin(LVL.ride.a) * 1.6, LVL.ride.z - Math.cos(LVL.ride.a) * 1.6, 3, dt);
        return sink(DEEP.near);
      }
      if ((G.et -= dt) <= 0) (G.et = 0.2), (G.e = edge());
      const thin = G.thin,
        near = hyp(X(q) - x, Z(q) - z);
      let tx, tz, sp;
      G.show = 0; // πόσο φαίνεται (GREEN.foeU)
      if (G.cool > 0) {
        // τραβιέται μακριά, γυρίζει σε κύκλο
        const a = G.ph * 0.35;
        (tx = x + Math.cos(a) * 9), (tz = z + Math.sin(a) * 9), (sp = 2.6);
        GREEN.act("swim");
      } else if (G.st) (tx = G.st.x), (tz = G.st.z), (sp = 5), hand(), (G.show = 0.9);
      else if (thin && (G.k > 0.9 || G.s > 0.35)) (tx = x), (tz = z), (sp = 2.2 + 3.4 * Math.max(G.k, G.s / 3)), GREEN.act("swim"), (G.show = 0.7);
      else if (thin) return sight(dt, q);
      else if (G.e) {
        // λευκός πάγος: φτάνει ως την άκρη, σταματά, και κοιτά από κάτω
        const s = 0.4 * Math.sin(G.ph * 0.5);
        (tx = G.e[0] + s), (tz = G.e[1] - s), (sp = 2.7);
        near < 5 ? lookUp() : GREEN.act("swim");
        G.show = near < 5 ? 0.8 : 0.35;
      } else (tx = x + 8), (tz = z + 8), (sp = 1.5), GREEN.act("swim");
      if (!thin) G.on = 0;
      const l = swim(tx, tz, sp, dt);
      if (l < 1.2 && !thin && near < 5) G.pin = { b: "Head", x: tx + ((tx - x) / Math.max(1, hyp(tx - x, tz - z))) * 0.5, z: tz + ((tz - z) / Math.max(1, hyp(tx - x, tz - z))) * 0.5, y: -0.46, tilt: 1.25, k: 1.7 };
      if (l < 1.2 && !thin && near < 5) q.g.rotation.y += ad(q.g.rotation.y, Math.atan2(x - X(q), z - Z(q))) * Math.min(1, dt * 2);
      sink(mix(q.g.position.y, G.st ? DEEP.hand : near < 5 ? DEEP.near : DEEP.far, Math.min(1, dt * 3)));
      if (thin && near < 6 && F.mood === "calm") F.mood = "near";
      heard(dt, q, near, thin);
    };
    const heard = (dt, q, near, thin) => {
      if ((G.gl -= dt) <= 0 && near < 9) (G.gl = U(5, 9)), play(of(["glide", "bubbles"]), 0.75, X(q), Z(q), thin); // ακούγεται να περνά
    };
    // ---- Τι βλέπει όποιος βαδίζει ελαφρά ----
    // Χτίζεται σε τρία περάσματα: πρώτα ένα μεγάλο αόριστο σχήμα που γλιστρά μπροστά στα πόδια, μετά μια χλωμή παλάμη που
    // ακουμπά στον πάγο και σε ακολουθεί, μετά το πρόσωπο που κοιτά προς τα πάνω. Πάντα λίγο μπροστά και δεξιά του παίκτη:
    // εκεί δεν τον κρύβει το σώμα του ούτε τα κουμπιά. Όποιος πήγε γύρω από τα σημαιάκια έχει ένα μόνο πέρασμα: παλάμη και πρόσωπο.
    const wv = new THREE.Vector3();
    const lookUp = () => GREEN.actor && !["look", "hang"].includes(GREEN.actor.name) && GREEN.act("look", { next: "hang" });
    const bone = (n) => (GREEN.actor ? GREEN.actor.bones[n].getWorldPosition(wv) : null);
    const ahead = (d, s) => [A.px + Math.sin(camYaw) * d - Math.cos(camYaw) * s, A.pz + Math.cos(camYaw) * d + Math.sin(camYaw) * s];
    // ξεκινά το πέρασμα από κάπου πιο μακριά, και πάντα από βαθιά
    const from = (x, z) => (put(f(), x, z), sink(DEEP.near - 0.5));
    const sight = (dt, q) => {
      const x = A.px,
        z = A.pz;
      if (!G.on) {
        // καινούργιο πέρασμα
        G.stage = Math.min(2, (G.stage == null ? -1 : G.stage) + ((G.seenT || 0) > 1.4 || G.stage == null ? 1 : 0));
        if (area() === "pack" && z < 33) G.stage = Math.max(1, G.stage);
        if (room() === "hold") G.stage = 2;
        G.seenT = 0;
      }
      G.on = 1;
      const t = (G.seenT += dt);
      let st = G.stage;
      if (st === 1 && z < 33 && area() === "pack" && t > 1.9) st = G.stage = 2;
      F.mood = "near";
      if (st === 0) {
        // σχήμα: από αριστερά μακριά, κάτω από το επόμενο βήμα, και δίπλα δεξιά
        const k = Math.min(1, t / 2.7),
          p = ahead(mix(5.2, 2.6, ss(0, 0.6, k)) + 0.6 * ss(0.6, 1, k), mix(-3.6, 1.7, k));
        if (t - dt <= 0 || !G.sh0) (G.sh0 = 1), from( ...p), once("under"), play("glide", 1, p[0], p[1], true);
        swim(p[0], p[1], 6, dt, 6);
        GREEN.act("swim");
        G.show = 0.85;
        G.pin = { b: "spine_02", x: p[0], z: p[1], y: -1.12, k: 2.2 };
        sink(mix(q.g.position.y, DEEP.near, Math.min(1, dt * 6)));
      } else if (st === 1) {
        if (once("palm")) G.pn = 0;
        if (t - dt <= 0) G.pt = 0.85;
        const p = ahead(2.1, 1.1);
        if (t < 0.1) from( ...ahead(3.4, 2.4));
        // το χέρι, όχι το σώμα, πάει στο σημείο που βλέπει ο παίκτης
        const b = bone("hand_r");
        G.pin = { b: "hand_r", x: p[0], z: p[1], y: -0.26, k: 2.3 };
        swim(p[0], p[1], 5.5, dt, 0.01);
        q.g.rotation.y += ad(q.g.rotation.y, camYaw - 0.25) * Math.min(1, dt * 5);
        hand();
        G.show = 0.95;
        sink(mix(q.g.position.y, DEEP.hand, Math.min(1, dt * 7)));
        if ((G.pt -= dt) <= 0) {
          G.pt = 0.95;
          G.pn++;
          const c = [b ? b.x + Math.sin(camYaw) * 0.22 + Math.cos(camYaw) * 0.2 : p[0], b ? b.z - OZ + Math.cos(camYaw) * 0.22 - Math.sin(camYaw) * 0.2 : p[1]]; // εκεί που ακουμπούν τα δάχτυλα
          if (LVL.thin(c[0], c[1])) stamp(FX.pa, c[0], c[1], 1, 3.4, 16, camYaw + PI + U(-0.25, 0.25)), stamp(FX.cr, c[0], c[1], 0.36, 3, 9), play("thud", 0.95, c[0], c[1], true), F.log.push([+F.t.toFixed(2), "hand"]);
        }
      } else {
        if (once("face")) play("breath", 0.9, x, z, true);
        const p = ahead(2.3, 1.15);
        if (t < 0.1 && hyp(X(q) - x, Z(q) - z) > 5) from( ...ahead(3.6, 2.4));
        lookUp();
        G.pin = { b: "Head", x: p[0], z: p[1], y: -0.48, tilt: 1.2, k: 2.5 };
        swim(p[0], p[1], 5.5, dt, 0.01);
        q.g.rotation.y += ad(q.g.rotation.y, camYaw + PI) * Math.min(1, dt * 5);
        G.show = 1;
        sink(mix(q.g.position.y, DEEP.face, Math.min(1, dt * 5)));
      }
      heard(dt, q, hyp(X(q) - x, Z(q) - z), true);
    };

    // ---- Βήματα του παίκτη: άλλα στο χιόνι, στον λεπτό πάγο, στο σίδερο, στο ξύλο ----
    const ground = () => {
      const r = LVL.here;
      if (!r) return "crunch";
      if (r.pads && r.area === "below") {
        const p = r.pads.filter((q) => LVL.inPad(q, A.px, A.pz));
        return p.some((q) => q.m === "iron") ? "metal" : p.some((q) => q.m === "wood") ? "plank" : "tick";
      }
      if (r.area === "pack" || r.area === "floes") return G.thin ? "tick" : "crunch";
      return ["deck", "mess", "bunks", "bridge", "radio"].includes(r.id) ? "plank" : "metal";
    };
    const feet = (dt) => {
      G.ft += (LVL.sp || 0) * dt;
      if (jy > 0 || LVL.ride || G.ft < ((LVL.sp || 0) > 2.75 ? 1.15 : 0.72)) return;
      G.ft = 0;
      const k = ground();
      play(k, (k === "crunch" ? 0.3 : k === "tick" ? 0.34 : 0.26) * ((LVL.sp || 0) > 2.75 ? 1.25 : 0.8) * U(0.85, 1.1), A.px, A.pz);
    };

    // ---- Καιρός, φως, κλίση ----
    const storm = () => {
      const a = area(),
        i = LVL.i,
        T = F.t;
      if (a === "pack") {
        if (T < 9 && i === 0) return 0.12; // στην αρχή το πλοίο φαίνεται
        if (i >= 2 && A.pz < 33) return 0.3;
        return 0.24 + 0.68 * ss(0.35, 0.8, 0.5 + 0.5 * Math.sin((T - 9) * 0.235));
      }
      if (a === "deck") return i >= 8 ? 0.04 : 0.62;
      if (a === "bridge") return i >= 11 ? 0.3 : 0.08;
      if (a === "floes") return LVL.outro ? 0 : 0.2 * (1 - ss(70, 100, A.pz));
      return 0;
    };
    const fogA = new THREE.Color(),
      fogB = new THREE.Color(0x7f97ad),
      fogN = new THREE.Color(0x0e1a38),
      fogI = new THREE.Color(0x070b10);
    const night = (dt) => {
      const a = area() || "pack",
        K = A.S.sky[a],
        cut = dt > 1 || a !== G.area,
        e = cut ? 1 : Math.min(1, dt * 0.55);
      G.area = a;
      G.W = mix(G.W || 0, storm(), e);
      moon.intensity = mix(moon.intensity, K.moon * (1 - 0.5 * G.W), cut ? 1 : Math.min(1, dt * 1.5));
      rend.toneMappingExposure = mix(rend.toneMappingExposure, K.light, cut ? 1 : Math.min(1, dt * 1.5));
      scene.fog.density = mix(K.fog[0], K.fog[1], G.W);
      if (a === "below") fogA.copy(fogI);
      else fogA.copy(fogN).lerp(fogB, G.W * 0.9);
      scene.fog.color.copy(fogA);
      amb.intensity = POST.on ? K.amb + 0.1 * G.W : 0.5;
      LVL.veil = a === "below" ? 1 : ss(0.15, 0.8, G.W); // πόσο κρύβει ο καιρός τον ουρανό (js/15b-light.js)
      LVL.lights = a === "floes" ? 1.25 + 0.75 * (G.end || 0) : a === "deck" || a === "bridge" ? 1.35 : 1;
      const tilt = K.roll ? K.roll + (F.on && A.done.has("tilt") ? 0.012 : 0) + (A.run ? 0.02 + 0.05 * ss(5, 30, A.run.w || 0) : 0) : 0;
      G.roll = cut && !G.run0 ? tilt : mix(G.roll || 0, tilt, Math.min(1, dt * 0.4));
      const S = FX && FX.snow;
      if (S) {
        S.visible = a !== "below" && a !== "bridge";
        const u = S.material.uniforms;
        u.k.value = G.W;
        u.px.value = VH() * (POST.on ? QUAL.pr() : 1);
        u.c.value.copy(cam.position);
        G.wind = (G.wind || 0) + dt * (1.2 + 13 * G.W);
        u.off.value.set(-G.wind - cam.position.x, -(G.t0 || 0), G.wind * 0.35 - (cam.position.z - OZ));
        u.c.value.z -= OZ;
        G.t0 = (G.t0 || 0) + dt * (0.7 + 1.4 * G.W);
      }
    };

    // ---- Ο κόσμος ακούγεται ----
    const world = (dt) => {
      if ((G.am -= dt) > 0 || LVL.outro) return;
      const a = area();
      G.am = U(5, 10);
      if (A.run) return void (a === "bridge" && ((G.am = U(3.5, 6)), play(of(["groan", "boom", "crack"]), 0.8, 30, 4, true))); // το πλοίο βουλιάζει: δεν σε αφήνει να περιμένεις ήσυχα
      const w = U(0, 6.28),
        r = U(9, 17);
      if (a === "pack") play(of(["sing", "boom", "sing", "gust"]), U(0.5, 0.9), A.px + Math.sin(w) * r, A.pz + Math.cos(w) * r);
      else if (a === "deck") play(of(["groan", "gust", "boom", "bell"]), U(0.35, 0.6), A.px + Math.sin(w) * 9, A.pz + Math.cos(w) * 9);
      else if (a === "below") play(of(LVL.i > 5 ? ["groan", "drip", "drip"] : ["groan", "drip", "boom"]), U(0.4, 0.75), A.px + Math.sin(w) * 8, A.pz + Math.cos(w) * 8);
      else if (a === "bridge") play(of(["groan", "gust"]), 0.4, A.px + Math.sin(w) * 9, A.pz + Math.cos(w) * 9);
    };
    const breathe = (dt) => {
      const o = area() !== "below",
        t = (G.br = (G.br + dt) % 3.4),
        k = t / 1.5;
      FX.br.visible = k < 1 && !LVL.ride && player.visible;
      if (!FX.br.visible) return;
      const a = player.rotation.y;
      FX.br.position.set(A.px + Math.sin(a) * (0.24 + k * 0.4), 1.52 + k * 0.22 - crouchAmt * 0.5, A.pz + Math.cos(a) * (0.24 + k * 0.4));
      FX.br.scale.setScalar(0.14 + k * 0.5);
      FX.br.material.opacity = (o ? 0.2 : 0.14) * Math.sin(PI * Math.min(1, k * 1.05));
    };

    // ο ρυθμός: τον χτυπά ο παίκτης με τη λάμπα, ή κάτι στο σκαρί
    const beat = (kind, x, z, v) =>
      A.S.rhythm.forEach((t) => after(t + 0.01, () => {
        if (kind === "send") (G.key = 0.2), play("morse", 0.6, A.px, A.pz);
        else play(kind, v, x, z, true);
      }));
    const folkAt = (P, ry) => LVL.folk.forEach((g, i) => (P ? ((g.visible = true), g.position.set(P[i][0], 0, P[i][1] + OZ), (g.rotation.y = ry[i])) : (g.visible = false)));

    // ==== Η ΠΙΣΤΑ ====
    const ORDER = ["sing", "crate", "taken", "lesson", "under", "palm", "face", "rope", "lampout", "deck", "lid", "below", "men", "beside", "cough1", "cough2", "power", "gone", "shock", "thawed", "calm", "circle", "tilt", "radio", "send1", "answer1", "send2", "answer2", "reply", "answer3"];
    const WHEN = { sing: 0, crate: 1, taken: 1, lesson: 2, under: 2, palm: 2, face: 2, rope: 3, lampout: 3, deck: 4, lid: 4, below: 5, men: 5, beside: 6, cough1: 6, cough2: 6, power: 6, gone: 7, shock: 7, thawed: 7, calm: 9, circle: 9, tilt: 10, radio: 11 };
    const init = (i) => {
      G = { k: 0, w: 0, s: 0, st: null, safe: 1.5, cool: i > 1 ? 3 : 0, ph: U(0, 6), et: 0, gl: 3, ft: 0, am: 3.2, br: 0, cr: 0, W: 0.12, taught: i > 1, spared: i > 2 };
      GREEN.ship.key && (GREEN.ship.key.k = 0);
      makeFX();
      LVL.block.length = 0;
      LVL.d.rooms.forEach((r) => (r.pads || []).forEach((p) => (p.off = false)));
      ORDER.forEach((k) => (WHEN[k] === undefined ? i > 10 : i > WHEN[k] || (i === WHEN[k] && k === "taken" && i > 1)) && A.done.add(k));
      if (i >= 2) A.done.add("crate"), A.done.add("taken");
      const S = ship(),
        q = f();
      hide(q);
      q.g.position.set(-12, -1.25, 52 + OZ);
      // φώτα: το μόνο αναμμένο στην αρχή είναι του πλοίου, στη γέφυρα
      dim(warm, i > 5 && i < 11 ? 1 : 0, 0.01);
      if (i === 11) dim(warm, 0.35, 0.01);
      S.lamp.intensity = i > 2 ? 0 : 1.6;
      S.lampG.material.opacity = i > 2 ? 0 : 0.85;
      S.rope.position.y = i > 2 ? 0 : 5.6;
      S.rope.visible = i > 2;
      S.lid.rotation.z = i > 3 ? 2.8 : 0;
      FX.crate.visible = i < 2;
      if (i === 1) FX.crate.position.set(-5.2, 0, 65), A.done.delete("crate"), A.done.delete("taken");
      S.gap.visible = i > 5;
      FX.wet.visible = i > 5 && i < 9;
      S.bridge.children.forEach((m) => (m.visible = true));
      S.bridge.position.y = 0;
      S.circle.material.opacity = 0;
      S.hull2.position.set(40.4, -0.6, 2.6);
      S.hull2.rotation.set(0.2, 0, 0.05);
      S.cone.material.opacity = S.pool.material.opacity = S.beamL.intensity = 0;
      S.flood.visible = false;
      S.glassL.intensity = 0.7;
      S.glassL.position.set(30, 2, -7.4);
      GREEN.M().dial.emissiveIntensity = i > 9 ? 0.55 : 0;
      crew(i);
      G.run0 = true;
      night(99);
      G.run0 = false;
      camRoll = G.roll;
    };
    // το πλήρωμα στον πάγο της τραπεζαρίας: τέσσερις, και μετά τρεις
    // Ναύτες: σκούρα μάλλινα, ψηλός γιακάς, σκούφος. Ένας φορά το κίτρινο αδιάβροχο, για να τον θυμάσαι όταν λείψει.
    // [x, z, στροφή, ποιος, παλτό, παντελόνι, σκούφος]
    const MEN = [
      [1.42, -21.7, -1.5, "alex", 0x18222e, 0x14181d, 0x3a1614], // σε κοιτά κατάματα
      [1.45, -20.4, -1.35, "maker1", 0x2b2f33, 0x1a1c1e, 0x1a242e], // μαζεμένος κάτω, αγκαλιά τα γόνατα
      [1.42, -19.05, -1.571, "tobias", 0x8f7000, 0x171c22, 0x14181c], // το χέρι του στον πάγο
      [1.5, -17.75, -0.45, "peter", 0x22303c, 0x171b20, 0x23282c], // γυρισμένος στο πλάι, το χέρι μπροστά στο πρόσωπο
    ];
    const crew = (i) => {
      if (!GREEN.men) {
        GREEN.men = MEN.map((q) => {
          const g = new THREE.Group();
          g.userData.body = new THREE.Group();
          g.position.set(q[0], 0, q[1] + OZ);
          g.rotation.y = q[2];
          scene.add(g);
          NPCQ.push({ g, ice: true, o: { coat: q[4], pants: q[5], boots: 0x0c0d0e, skin: 0x8fa6b4, hair: 0x2a2420, s: 1, who: q[3], as: { cap: 0, apron: 0, polo: 1, beanie: q[6], wear: { coat: q[4], pants: q[5], boots: 0x0c0d0e, fabric: { coat: q[3] === "tobias" ? "leather" : "knit", pants: q[3] === "tobias" ? "leather" : "wool" } } } } });
          return g;
        });
      }
      G.men = i > 5 ? 3 : 4;
    };
    // Στρίβει ένα κόκαλο ώστε το παιδί του να κοιτά προς (δεξιά του, πάνω, μπροστά του)
    const ga = new THREE.Vector3(),
      gb = new THREE.Vector3(),
      gq = new THREE.Quaternion(),
      gw = new THREE.Quaternion();
    const aim = (n, a, b, x, y, z) => {
      const o = n.bones[a],
        r = n.g.rotation.y;
      n.bones[b].getWorldPosition(gb).sub(o.getWorldPosition(ga)).normalize();
      ga.set(-x * Math.cos(r) + z * Math.sin(r), y, x * Math.sin(r) + z * Math.cos(r)).normalize();
      gq.setFromUnitVectors(gb, ga);
      o.getWorldQuaternion(gw).premultiply(gq);
      o.parent.getWorldQuaternion(gq).invert();
      o.quaternion.copy(gq.multiply(gw));
      o.updateMatrixWorld(true);
    };
    const nod = (n, a, x, y, z) => ((n.bones[a].rotation.x += x), (n.bones[a].rotation.y += y), (n.bones[a].rotation.z += z), n.bones[a].updateMatrixWorld(true));
    const drop = (n, y, z) => {
      const p = n.bones.pelvis,
        r = n.g.rotation.y;
      p.getWorldPosition(ga);
      ga.y += y;
      (ga.x += z * Math.sin(r)), (ga.z += z * Math.cos(r));
      p.position.copy(p.parent.worldToLocal(ga));
      p.updateMatrixWorld(true);
    };
    const arm = (n, s, u, l, h) => (aim(n, "upperarm_" + s, "lowerarm_" + s, ...u), aim(n, "lowerarm_" + s, "hand_" + s, ...l), aim(n, "hand_" + s, "middle_01_" + s, ...h));
    const leg = (n, s, u, l) => (aim(n, "thigh_" + s, "calf_" + s, ...u), aim(n, "calf_" + s, "foot_" + s, ...l));
    // δεξιά και αριστερά είναι του ναύτη
    const POSE = [
      (n) => (arm(n, "r", [0.4, -0.85, 0.25], [-0.25, -0.35, 0.8], [0, 0.5, 0.8]), arm(n, "l", [-0.35, -0.9, 0.2], [0.05, -0.75, 0.6], [0, -0.6, 0.7]), nod(n, "Head", 0, 0, 0.12)),
      (n) => (drop(n, -0.56, -0.12), leg(n, "r", [0.22, 0.25, 0.9], [0.02, -0.95, -0.25]), leg(n, "l", [-0.2, 0.12, 0.95], [-0.02, -0.95, -0.2]), aim(n, "spine_01", "neck_01", 0, 0.86, 0.5), arm(n, "r", [0.35, -0.5, 0.8], [-0.85, -0.1, 0.35], [-0.9, -0.2, 0.2]), arm(n, "l", [-0.35, -0.45, 0.8], [0.85, 0.1, 0.35], [0.9, 0, 0.2])),
      (n) => (arm(n, "r", [0.86, 0.12, 0.42], [0.12, 0.93, 0.25], [0.05, 1, 0.08]), arm(n, "l", [-0.5, -0.75, 0.45], [-0.12, -0.1, 0.98], [-0.05, 0.9, 0.3])),
      (n) => (arm(n, "r", [0.35, 0.2, 0.9], [-0.75, 0.6, 0.1], [-0.8, 0.5, 0]), arm(n, "l", [-0.25, -0.9, 0.1], [0.3, -0.7, 0.5], [0.4, -0.7, 0.4]), aim(n, "spine_02", "neck_01", 0.12, 0.97, -0.12)),
    ];
    // μόλις ντυθούν, παίρνουν τη στάση που τους βρήκε ο πάγος, και δεν την αφήνουν ποτέ (n.still, js/02c-npc.js)
    const freeze = () =>
      NPC.list.forEach((n) => {
        if (!n.q.ice || n.q.nc || !n.mixer) return;
        const k = GREEN.men.indexOf(n.g);
        n.mixer.setTime(0.3 + k * 0.5);
        n.q.nc = {};
        n.still = true;
        n.g.updateMatrixWorld(true);
        POSE[k](n);
        const M = new Map();
        n.wrap.traverse((o) => {
          if (!o.isMesh) return;
          const fr = (m) => (M.has(m) || M.set(m, GREEN.frost(m, k === 2 ? 0.45 : 0.85)), M.get(m));
          o.material = Array.isArray(o.material) ? o.material.map(fr) : fr(o.material);
        });
      });
    const menTick = () => (area() === "below" && freeze(), GREEN.men.forEach((g, k) => (g.visible = area() === "below" && (k !== 2 || G.men === 4))));

    const tick = (dt, i, mv) => {
      const q = f(),
        S = ship(),
        a = area(),
        T = A.tI,
        parts = LVL.objs[i] ? LVL.objs[i].pts.filter((p) => p.got).length : 0,
        h = LVL.objs[i] ? LVL.objs[i].pts[0].h || 0 : 0;
      F.mood = "calm";
      poolTick(FX.cr, dt);
      poolTick(FX.pa, dt);
      holesTick(dt);
      menTick();
      if (!LVL.ride) iceRule(dt);
      meter(dt);
      feet(dt);
      world(dt);
      breathe(dt);
      if (S.key) {
        // η λάμπα του ασυρμάτου: ανάβει και σβήνει μαλακά, ποτέ πάνω από τρεις φορές το δευτερόλεπτο
        G.key = Math.max(0, (G.key || 0) - dt);
        S.key.k += ((G.key > 0 ? 1 : 0.06 * (i >= 10 && i < 11 ? 1 : 0)) - S.key.k) * Math.min(1, dt * 14);
        S.key.l.intensity = S.key.k * 1.3;
        S.key.gl.material.opacity = S.key.k * 0.9;
        S.key.m.color.setRGB(0.05 + 3 * S.key.k, 0.025 + 1.5 * S.key.k, 0.01 + 0.5 * S.key.k);
      }
      if (S.wheel) S.wheel.rotation.x += dt * (G.rpm = mix(G.rpm || 0, i > 5 && i < 11 ? 9 : 0, Math.min(1, dt * 0.5)));

      // ---- 1. Ο πάγος
      if (T > 1.1 && i === 0) once("sing", () => play("sing", 1, A.px - 8, A.pz - 13, true));
      if (i === 0 && F.t > 5) once("bell", () => play("bell", 0.9, 12, A.pz - 16));
      if (i === 1) {
        // το μάθημα: ένα κιβώτιο γλιστρά στον λεπτό πάγο, και δεν μένει μόνο του
        if (once("crate")) (G.c = 0), play("scrape", 0.9, -5.2, 64), put(q, -15, 53), sink(DEEP.far);
      }
      if (G.c != null) {
        const c = FX.crate,
          t = (G.c += dt);
        q.g.visible = true;
        G.show = 0.5;
        F.mood = "near";
        if (t < 1.4) c.position.z = 65 - 4.4 * ss(0, 1.4, t);
        else if (((G.show = 0.7), t < 3.1)) swim(-5.2, 60.6, 6.2, dt), GREEN.act("swim"), sink(DEEP.near), t - dt < 2.2 && t >= 2.2 && play("glide", 1, -9, 57, true);
        else if (t < 4.1) {
          hand();
          sink(DEEP.hand);
          if (!G.c1) (G.c1 = true), play("thud", 1, -5.2, 60.6, true), play("crack", 1, -5.2, 60.6, true);
          if ((G.cr -= dt) <= 0) (G.cr = 0.2), stamp(FX.cr, -5.2 + U(-0.3, 0.3), 60.6 + U(-0.3, 0.3), 0.5 + (t - 3.1), 4, 6);
        } else {
          if (once("taken")) openHole(-5.2, 60.6, 0.95), play("splash", 1, -5.2, 60.6, true);
          const k = Math.min(1, (t - 4.1) / 0.9);
          c.position.y = -2.6 * k * k;
          c.rotation.set(0.7 * k, 0, 0.5 * k);
          sink(mix(DEEP.hand, DEEP.gone, k));
          if (k >= 1) (c.visible = false), (G.c = null), (G.cool = 0.8);
        }
      } else if (a === "pack" && (i > 0 || G.thin || G.st) && i < 11) {
        lurk(dt);
      } else if (a === "pack") hide(q);
      if (i === 3) {
        if (once("rope")) (G.rp = 0), play("rope", 1, 5.6, 17.6);
        // το μόνο φως του πλοίου σβήνει, αργά, την ώρα που έφτασες
        if (T > 1.5 && once("lampout")) (G.lo = 1), play("groan", 0.9, 8, 14, true);
      }
      if (G.rp != null) {
        G.rp += dt;
        S.rope.visible = true;
        S.rope.position.y = 5.6 * (1 - Math.min(1, G.rp / 0.65) ** 2);
        if (G.rp > 0.7) (S.rope.position.y = 0), (G.rp = null);
      }
      if (G.lo > 0) (G.lo = Math.max(0, G.lo - dt / 2.6)), (S.lamp.intensity = 1.6 * G.lo), (S.lampG.material.opacity = 0.85 * G.lo);

      // ---- 2. Το πλοίο
      if (a !== "pack" && a !== "floes" && room() !== "hold" && !A.sh && !(i === 6 && a === "below") && q.g.visible) hide(q);
      if (i === 3 && a === "deck" && once("deck")) play("groan", 1, A.px + 6, A.pz - 4), after(2.4, () => beat("tap", -9, -6, 0.75));
      if (i === 4) {
        if (once("lid")) (G.li = 0), play("clang", 0.9, -9.3, -4.5);
        if (a === "below" && once("below")) play("groan", 0.9, -14, -26, true), after(3, () => beat("tap", -12, -27, 0.8));
      }
      if (G.li != null) (G.li += dt), (S.lid.rotation.z = 2.8 * ss(0, 1.1, G.li)), G.li > 1.1 && (G.li = null);
      if (room() === "mess" && i <= 5 && once("men")) play("ring", 0.55, 1.5, -20), (G.am = 4);
      if (room() === "mess" && i <= 5 && A.px > -4 && F.mood === "calm") F.mood = "near";
      if (room() === "hold") {
        lurk(dt);
        if (i >= 5 && i < 11 && G.thin && once("beside")) (G.cool = 0), play("thud", 0.9, A.px + 1, A.pz, true);
      }
      if (i === 5 && room() === "passage") {
        // κάτι σέρνεται στο σκαρί από έξω, δίπλα σου, και σκεπάζει ένα ένα τα φινιστρίνια
        if (A.px > 3.2 && once("beside")) G.bs = 0;
        if (G.bs != null) {
          G.bs += dt;
          const x = 3 + G.bs * 2.7;
          S.seaL.forEach((l) => (l.intensity = 0.5 * (1 - 0.95 * Math.exp(-((l.position.x - x) ** 2) / 3.5))));
          if ((G.bt = (G.bt || 0) - dt) <= 0) (G.bt = 1.2), play("scrape", 0.9, x, -12.4, true);
          F.mood = "near";
          if (x > 22) (G.bs = null), S.seaL.forEach((l) => (l.intensity = 0.5));
        }
      }
      if (i === 5) {
        if (h > 0.8 && once("cough1")) play("cough", 1, 17, -30), (G.fl = 0.35);
        if (h > 2.1 && once("cough2")) play("cough", 1, 17, -30), (G.fl = 0.6);
        if (h > 0) (G.fl = Math.max(0, (G.fl || 0) - dt * 0.4)), dim((l) => warm(l) && l.r === "engine", G.fl, 0.5);
      }
      if (i === 6) {
        if (once("power")) {
          play("engine", 1, 17, -30);
          G.men = 3;
          S.gap.visible = FX.wet.visible = true;
          A.lamps().filter(warm).forEach((l) => ((l.to = 1), (l.v = 0), after(0.4 + hyp(l.x - 17, l.z + 27) * 0.09, () => (l.v = 0.45))));
          hide(q);
        }
        // Μεγάλη ησυχία. Κάποιος λείπει, και οι πατημασιές πάνε προς την πόρτα από πάγο
        F.mood = T < 5 ? "calm" : "off";
        if (room() === "mess" && once("gone")) (G.am = 7), play("drip", 0.8, 0.4, -19), after(1.3, () => play("drip", 0.6, -4, -20)), dim((l) => l.r === "mess", 0.45, 3);
        if (a === "below" && !A.sh && !A.done.has("shock")) {
          // πίσω από τον πάγο στέκεται κάποιος. Μοιάζει με άνθρωπο
          put(q, -12, -23.1);
          sink(0);
          q.g.rotation.y = 0;
          q.g.visible = room() === "stairs" || room() === "store";
          GREEN.act("idle");
        }
        if (h > 0.25 && (G.hc = (G.hc || 0) - dt) <= 0 && !A.done.has("shock")) (G.hc = 0.7), play("tick", 1, -12, -21.8), play("scrape", 0.35, -12, -21.8);
        if (h > 1.45 && !A.done.has("shock")) {
          A.fast(1);
          sink(0);
          A.shock(q, A.S.shock.dist, A.S.shock.hold);
          dim((l) => l.r === "stairs", 0.25, 0.5);
        }
      }
      if (i === 7) {
        F.mood = T < 7 ? "off" : "calm";
        if (once("thawed")) play("crack", 1, -12, -22), play("ring", 0.7, -12, -22), dim((l) => l.r === "store" || l.r === "stairs", 1, 2.5), after(1.6, () => play("breath", 0.6, -13, -31));
      }
      // οι δύο ζωντανοί: στο ψυγείο, μετά στη γέφυρα, στο τέλος στο πλοίο που ήρθε
      if (i < 9 && a === "below") folkAt([[-12.6, -31.2], [-14.1, -30.2]], [0.15, 0.7]);
      else if (a === "bridge" && i >= 8 && i < 11) folkAt([[25.2, -7.1], [27.4, -1.4]], [0.9, 2.6]);
      else if (a === "floes") folkAt([[44.3, 113.8], [47.9, 114]], [PI, PI - 0.3]);
      else folkAt(null);

      // ---- 3. Το σήμα
      if (i === 8 && a === "deck") {
        if (once("calm")) (G.am = 6), play("bell", 0.5, 12, -4);
        if (T > 2 && once("circle")) (G.ci = 0), play("boom", 0.9, A.px, 9, true);
      }
      if (G.ci != null && a === "deck") {
        // από ψηλά: μια μεγάλη σκιά γυρίζει κάτω από τον πάγο, γύρω από το πλοίο
        G.ci += dt;
        const w = G.ci * 0.16 + 2.2,
          c = S.circle;
        c.position.set(Math.cos(w) * 25, -4.94, -4.5 + Math.sin(w) * 14);
        c.rotation.y = -w - PI / 2;
        c.material.opacity = 0.9 * Math.min(1, G.ci / 2.5);
      }
      if (i === 8 && parts === 1 && once("wire")) play("ring", 0.6, A.px, A.pz), after(1.2, () => play("sing", 0.8, 4, 12, true));
      if (i === 9 && a === "bridge" && once("tilt")) play("groan", 1, 30, -6, true), play("boom", 0.9, 30, 8), (G.am = 6);
      if (i === 10) {
        if (once("radio")) (GREEN.M().dial.emissiveIntensity = 0.55), play("radio", 0.5, 41, -4.5), (G.am = 9);
        G.am = Math.max(G.am, 3);
        F.mood = h > 0 ? "off" : "calm";
        // Εκπομπή, σιωπή, απάντηση. Η σειρά προχωρά μόνο όσο μένει εκεί
        [[0.7, "send1", () => beat("send")], [4.4, "answer1", () => beat("knock", 39.6, 15, 1)], [7.4, "send2", () => beat("send")], [10.6, "answer2", () => (beat("knock", 39.6, 2.4, 1), dim((l) => l.r === "bridge", 0.3, 2.5))], [12.6, "reply", () => play("radio", 0.9, 41, -4.5)], [14.0, "answer3", () => (beat("knock", A.px, A.pz - 0.4, 1), dim((l) => l.r === "radio", 0.4, 1.6))]].forEach(([t, k, fn]) => h > t && once(k, fn));
      }
      if (i >= 11) chase(dt, q, S, a);
      void mv;
      void parts;
    };

    // ---- Το τελικό κυνηγητό ----
    // Από τον ασύρματο στη σκάλα της γέφυρας, κάτω στον πάγο που σπάει, και από πλάκα σε πλάκα ως το φως. Στη μέση δύο δρόμοι:
    // ίσια πάνω από τη λεπτή γέφυρα, που σπάει κάτω από το βάρος του και τον καθυστερεί, ή γύρω από τις χοντρές πλάκες.
    const PATH = [[46, 13], [43, 22], [48, 31], [46, 40], null, [46, 62], [40.6, 71], [44.5, 80.4], [50, 89.4], [46.5, 98.6], [46, 111.4]],
      LONG = [[53.2, 44.4], [57, 51.4], [53.4, 58.6]];
    // Τρία σημεία μπροστά στον δρόμο, έξω από τις πλάκες που πατιούνται: ανεβαίνει, στέκεται στο φως, ξαναβουτά, και βγαίνει πίσω σου.
    // Κανείς δεν παίρνει την κάμερα και τίποτα δεν καθυστερεί τον παίκτη. [x, z, από ποιο z και μετά, από πού ξαναβγαίνει]
    const PERCH = [[41.2, 28.6, 0, [46, 9.6]], [36.5, 78, 62.5, [46, 59.6]], [54.8, 97, 81.5, [41, 70]]];
    const perch = (dt, q, r, x, z) => {
      if (!r.per) {
        const k = r.seen || 0;
        if (k > 2 || z < PERCH[k][2]) return false;
        r.seen = k + 1;
        r.sunk = 0;
        r.per = { k, t: k ? 0 : 0.45, y: q.g.position.y, up: false };
      }
      const c = r.per,
        P = PERCH[c.k],
        N = GREEN.actor,
        t0 = c.t,
        t = (c.t += dt);
      if (t < 0.45) {
        // αφήνει το κυνήγι και βουτά πίσω σου
        sink(-2 * ss(0, 0.4, t));
        if (t0 === 0) play("splash", 0.9, X(q), Z(q), true);
        return true;
      }
      if (!c.up) {
        const a = Math.atan2(x - P[0], z - P[1]);
        c.up = true;
        r.own = true;
        put(q, P[0] - Math.sin(a) * 0.9, P[1] - Math.cos(a) * 0.9);
        q.g.rotation.y = a;
        q.g.visible = true;
        q.chase = 0;
        c.b1 = 0.6;
        c.b2 = 1.1;
        if (N) {
          const K = c.k ? 2.6 : 2.3;
          N.rate = K;
          GREEN.act("burst", { fade: 0 });
          c.b1 = N.info.burst.t / K;
          c.b2 = c.b1 + N.info.climb.t / K;
        }
        play("splash", 1, P[0], P[1]);
        play("cry", 1, P[0], P[1]);
        once(["burst", "seen2", "seen3"][c.k]);
      }
      const u = t - 0.45,
        out = c.b2 + (c.k ? 0.75 : 1.1);
      if (u < out) {
        if (N && u > c.b1 && N.name === "burst") GREEN.act("climb");
        if (N && u > c.b2 && N.name === "climb") {
          GREEN.act("idle", { fade: 0.15 });
          q.g.position.set(N.g.position.x, 0, N.g.position.z);
          N.rate = 1;
        }
        if (!N) A.face(q, dt);
        sink(N ? 0 : -1.7 * (1 - ss(0, 0.75, u)));
        return true;
      }
      if (u < out + 0.35) {
        if (u - dt < out) play("splash", 1, P[0], P[1]);
        sink(-2.2 * ss(0, 0.35, u - out));
        return true;
      }
      // και πίσω σου
      r.per = r.own = null;
      r.near = false;
      if (N) (N.rate = 1), GREEN.act("crawl", { fade: 0 });
      A.behind(q, P[3], (c.k ? 5.4 : 7.2) + 0.8 * Math.min(2, F.fails));
      sink(0);
      q.g.visible = true;
      // όποιος άργησε και είναι ακόμα κοντά στο σημείο έχει λίγο παραπάνω χρόνο
      const late = hyp(X(q) - x, Z(q) - z) < 4.8;
      q.rest = late ? 1.3 : 0.25;
      q.cool = late ? 1.7 : 0.7;
      play("cry", 0.9, X(q), Z(q), true);
      return false;
    };

    // Όποιος μένει στο πλοίο: το πλοίο γέρνει, το νερό ανεβαίνει, τα φώτα σβήνουν χώρο χώρο προς την έξοδο, τα χτυπήματα πλησιάζουν.
    // Στα 27 δευτερόλεπτα προειδοποιεί, στα 32 μπαίνει από την πιο μακρινή γωνία του ασυρμάτου, ποτέ ανάμεσα στον παίκτη και στη σκάλα. Αργό.
    const KNOCK = [[8, 48, -12, 0.7], [14, 44.5, -10, 0.85], [19.5, 42.5, -8, 1], [24, 41.6, -8, 1]];
    const aboard = (dt, q, S, r, x, z) => {
      const w0 = r.w || 0,
        w = (r.w = w0 + dt),
        at = (t) => w0 < t && w >= t;
      S.flood.visible = w > 8;
      S.flood.position.y = mix(-0.2, 0.27, ss(8, 34, w));
      S.glassL.intensity = 0.7 + 1.5 * ss(3, 20, w); // η έξοδος φωτίζεται όσο όλα τα άλλα σβήνουν
      S.glassL.position.set(mix(30, 31, ss(3, 12, w)), 2.0, mix(-7.4, -2.6, ss(3, 12, w)));
      if (at(9)) dim((l) => warm(l) && l.x > 31, 0, 2.5);
      if (at(17)) dim(warm, 0, 2.5);
      KNOCK.forEach((k, n) => {
        if (!at(k[0])) return;
        play("boom", k[3], k[1], k[2], n < 2);
        play("groan", 0.8 * k[3], 34, -10, true);
        F.log.push([+F.t.toFixed(2), "knock" + (n + 1)]);
        if (n > 1) after(0.5, () => play("crack", 1, k[1], k[2]));
      });
      if (at(20) || at(27)) GUIDE.say && GUIDE.say("run");
      if (at(27)) {
        // προειδοποίηση: πέντε δευτερόλεπτα
        play("cry", 1, 41.4, -8.2, true);
        play("splash", 1, 41, -8);
        F.log.push([+F.t.toFixed(2), "breach"]);
        [0.9, 1.8, 2.7, 3.6].forEach((t) => after(t, () => A.run === r && !r.in && play("boom", 1, 41.4, -8.4)));
      }
      if (w > 19) F.mood = "chase";
      if (w < 32) return;
      const N = GREEN.actor;
      if (!r.in) {
        // η γωνία που είναι πιο μακριά του
        const c = hyp(x - 40.8, z + 8) > hyp(x - 40.6, z + 1) ? [40.8, -8, 0] : [40.6, -1, PI];
        r.in = { t: 0, b: 1 };
        put(q, c[0], c[1]);
        q.g.rotation.y = c[2];
        q.g.visible = true;
        q.rest = 0;
        q.cool = 1;
        if (N) (r.own = true), (N.rate = 1.2), GREEN.act("climb", { fade: 0 }), (r.in.b = N.info.climb.t / 1.2);
        play("splash", 1, c[0], c[1]);
        play("crack", 1, c[0], c[1]);
        A.dustAt(c[0], c[1]);
        F.log.push([+F.t.toFixed(2), "inside"]);
      }
      if (LVL.ride) return hide(q);
      r.in.t += dt;
      sink(0);
      if (r.in.t < r.in.b) return;
      if (r.own) {
        r.own = null;
        q.g.position.set(N.g.position.x, 0, N.g.position.z);
        N.rate = 1;
      }
      GREEN.act("crawl");
      const V = 2.6;
      if (F.nav.clear(X(q), Z(q), x, z)) A.pursue(q, Object.assign({}, A.S.run, { speed: V, fast: V, first: V, slow: V }), dt, "slosh");
      else A.go(q, X(q) > 35.9 ? 35.5 : clamp(x, 28, 35), -4.5, V, dt);
      sink(0);
    };
    const chase = (dt, q, S, a) => {
      const R = A.S.run,
        x = A.px,
        z = A.pz;
      if (!A.run) {
        A.run = { t: 0, fl: -1 };
        F.gap = 99;
        hide(q);
        once("run");
        G.st = null;
        dim((l) => warm(l) && l.x > 36, 0, 3);
        play("groan", 1, 34, -10, true);
        after(0.9, () => play("crack", 1, 40, 2, true));
        after(1.6, () => play("boom", 1, 32, 4, true));
        GUIDE.say && GUIDE.say("run");
        if (a === "floes") {
          // συνέχεια στη μέση του κυνηγητού
          A.run.fl = 3;
          A.run.seen = z > 80 ? 3 : z > 60 ? 2 : 1;
          dim(warm, 0, 0.1);
          ["burst", "floes"].forEach((k) => A.done.add(k));
          A.flow();
          A.behind(q, [46, 11], 11);
          sink(0);
          q.rest = q.cool = 2.6; // όποιος συνεχίζει από εδώ έχει χρόνο να δει πού βρίσκεται
        }
      }
      const r = A.run;
      r.t += dt;
      F.mood = a === "floes" && r.fl > 0.6 ? "chase" : r.t < 1.6 ? "off" : "near";
      // το βέλος: η επόμενη πλάκα, και στη διακλάδωση δύο
      if (a === "floes") {
        const L = [];
        if (z < 38) L.push(PATH.find((p) => p && p[1] > z + 4.5) || [46, 40]);
        else if (z < 58.5) {
          if (x < 49.4) L.push([46, z < 44 ? 47 : 62]);
          if (x > 48.6 || z < 43) L.push(LONG.find((p) => p[1] > z + 1.5) || [47, 62]);
        } else L.push(PATH.find((p, k) => p && k > 5 && p[1] > z + 4.5) || [46, 111.4]);
        R.way.floes = L;
      }
      // ο προβολέας: ψάχνει, και στο τέλος σε βρίσκει
      const on = ss(0, 3, r.fl);
      if (a === "floes") {
        // όταν σκαρφαλώνει μπροστά, ο προβολέας πέφτει πάνω του: για μια στιγμή φαίνεται ολόκληρος
        const P = r.per && PERCH[r.per.k],
          lock = P ? 0 : ss(88, 97, z),
          sx = P ? P[0] : mix(46 + Math.sin(r.t * 0.42) * 9, x, lock),
          sz = P ? P[1] : mix(98 + Math.cos(r.t * 0.31) * 6, z, lock),
          be = Math.min(1, dt * (P ? 7 : 2));
        G.bx = mix(G.bx || sx, sx, be);
        G.bz = mix(G.bz || sz, sz, be);
        G.bp = mix(G.bp || 0, P ? 1 : 0, Math.min(1, dt * 4));
        const len = Math.max(8, hyp(G.bx - 46, 8.2, 119.4 - G.bz));
        S.cone.scale.set(1, len / 26, 1);
        v4.set(G.bx - 46, -8.2, G.bz - 119.4).normalize();
        S.cone.quaternion.setFromUnitVectors(s4.set(0, -1, 0), v4);
        S.cone.material.opacity = Math.max(0.32 * on, 0.3 * G.bp);
        S.pool.position.set(G.bx, 0.07, G.bz);
        S.pool.scale.setScalar(4.4);
        S.pool.material.opacity = 0.26 * on;
        S.beamL.position.set(G.bx, 3.4, G.bz + mix(1.2, 1.5, G.bp));
        S.beamL.intensity = Math.max(2.4 * on, 3.4 * G.bp);
        if (lock > 0.4 && once("light")) {
          play("horn", 0.9, 46, 118);
          adrift();
        }
      }
      if (a !== "floes") return aboard(dt, q, S, r, x, z);
      if (r.in) (r.in = r.own = null), hide(q), dim(warm, 0, 0.1);
      if (r.fl < 0) (r.fl = 0), once("floes"), play("crack", 1, x, z - 4, true); // χωρίς εικονίδιο εδώ: θα έκρυβε το πρώτο του σκαρφάλωμα
      r.fl += dt;
      // η λεπτή γέφυρα δεν αντέχει το βάρος του
      const b = LVL.here.pads.find((p) => p.thin),
        fz = Z(q),
        snap = (X0, Z0) => {
          r.brk = true;
          LVL.block.push({ x0: b.x0 - 1, x1: b.x1 + 1, z0: b.z0 + 1.6, z1: Math.min(b.z1 - 1.4, z > b.z0 && z < b.z1 + 1 && x < 48.5 ? z - 1.2 : b.z1 - 1.4) });
          S.bridge.children.forEach((m) => (m.visible = false));
          openHoleFx(X0, Z0);
          once("bridge");
        };
      G.perch = perch(dt, q, r, x, z); // στέκεται εκεί που δεν πατά κανείς άλλος
      if (r.seen > 1 && !r.brk && !LVL.inPad(b, x, z)) snap(46, (b.z0 + b.z1) / 2); // είχε μείνει πολύ πίσω (js/34-powers.js): τη σπάει από κάτω, κολυμπώντας
      if (G.perch) return;
      once("chase");
      if (LVL.inPad(b, x, z) && (G.cr -= dt) <= 0 && LVL.sp > 1) (G.cr = 0.16), stamp(FX.cr, x + U(-0.5, 0.5), z - 0.6 + U(-0.3, 0.3), 0.9, 4, 8), play("tick", 0.9, x, z), G.bc || ((G.bc = true), play("crack", 0.9, x, z, true));
      if (!r.brk && LVL.inPad(b, X(q), fz) && fz > 47.5 && !(LVL.inPad(b, x, z) && z < fz + 2.2)) {
        snap(X(q), fz);
        r.sunk = R.under;
      }
      if (r.sunk > 0) {
        r.sunk -= dt;
        sink(-1.8 * Math.min(1, (R.under - r.sunk) / 0.4));
        q.g.visible = r.sunk > R.under - 0.5;
        if (r.sunk <= 0) {
          // βγαίνει από την άλλη μεριά, ποτέ μπροστά στον παίκτη
          const o = z > 62 ? [46, 59.6] : [46, 42.6];
          put(q, ...o);
          sink(0);
          q.g.visible = true;
          q.rest = 0.5;
          play("cry", 0.9, o[0], o[1], true);
        }
        return;
      }
      if (z > 69 && once("serac")) FX.serac.visible = false, A.fall({ kind: "ice", m: FX.serac, R: { x0: 39.2, x1: 41.4, z0: 74.6, z1: 76.3 }, warn: 0.5 });
      const slow = z > 101 ? 0.8 : 1;
      if (hyp(X(q) - x, fz - z) < 6.2) r.near = true; // βγαίνει μακριά και στην αρχή ορμά· μετά κρατά απόσταση αναπνοής
      GREEN.act("crawl");
      A.pursue(q, Object.assign({}, R, { speed: R.speed * slow, fast: (r.near ? R.fast : R.first) * slow }), dt, "slosh");
      sink(0);
    };
    const openHoleFx = (x, z) => (play("splash", 1, x, z, true), play("crack", 1, x, z, true), A.dustAt(x, z));

    // το ρεύμα παρέσυρε το πλοίο στο πλάι: από το τέλος θα φαίνεται να βουλιάζει κάτω από το σέλας
    const adrift = () => {
      ship().hull2.position.set(14, -1.4, 66);
      ship().hull2.rotation.set(0.2, 0.75, 0.05);
      ship().hull2.updateMatrixWorld(true);
    };

    // ---- Το τέλος: φως, ησυχία, βόρειο σέλας ----
    const outro = (dt) => {
      const t = (G.o = (G.o || 0) + dt),
        q = f(),
        S = ship();
      if (!G.oz) {
        G.oz = true;
        once("outro");
        adrift();
        F.hush = true;
        play("horn", 0.7, 46, 122);
        if (!q.g.visible || Z(q) > 105.6) put(q, 46.8, 104.4);
        q.g.visible = true;
        q.chase = 0;
        after(0.5, () => play("cry", 0.7, X(q), Z(q)));
        after(2.2, () => play("hope", 1, A.px, A.pz));
      }
      F.mood = "off";
      INT.mv = false;
      G.end = ss(1, 5, t);
      // αυτό μένει στην άκρη του φωτός, κάνει πίσω και χάνεται στο νερό
      if (t < 3.6) {
        GREEN.act("idle");
        A.face(q, dt);
        if (t > 1.3) q.g.position.z -= dt * 1.1;
        sink(-1.9 * ss(2.1, 3.5, t));
      } else hide(q);
      // γυρίζει και κοιτά πίσω: το πλοίο, και από πάνω ο ουρανός
      player.rotation.y += ad(player.rotation.y, PI + 0.6) * Math.min(1, dt * 2.2);
      manualT = 1;
      camYaw += ad(camYaw, PI + 0.5) * Math.min(1, dt * 1.3);
      pitch += (0.26 - pitch) * Math.min(1, dt * 0.8);
      S.hull2.rotation.x = 0.2 + 0.09 * ss(2, 9, t);
      S.hull2.position.y = -1.4 - 1.6 * ss(2, 9, t);
      S.hull2.rotation.z = 0.05 + 0.1 * ss(2, 9, t);
      S.beamL.position.set(PL.x, 3.6, PL.z - OZ + 1.4);
      S.beamL.intensity = 2.4 - 0.9 * G.end;
      S.cone.material.opacity = 0.2 * (1 - 0.6 * G.end);
      S.pool.material.opacity = 0.26 * (1 - 0.6 * G.end);
      PL.y = jy = vy = 0;
      F.step(dt, PL.x, PL.z - OZ, false);
      return t > 9.5;
    };

    // κλίση της εικόνας όσο είμαστε στο πλοίο: σταθερή, δεν κουνιέται
    let camRoll = 0;
    const tick0 = SHOCK.tick;
    SHOCK.tick = (dt) => {
      if (F.on && LVL.on && LVL.id === "greenland" && state === "play") {
        camRoll = G.roll || 0;
        if (Math.abs(camRoll) > 0.001) cam.rotateZ(camRoll), cam.updateMatrixWorld(true);
      }
      tick0(dt);
      if (F.on && LVL.id === "greenland" && A.sh) GREEN.sync(0); // το ξάφνιασμα τον μετακινεί μετά την κάμερα
    };
    F.actor = (g) => g === GREEN.foe && GREEN.actor && (GREEN.sync(0), GREEN.actor);

    return {
      sounds: SOUNDS,
      init,
      night,
      outro,
      ride,
      tick: (dt, i, mv) => {
        if (!FX) return; // η πίστα ανοίγει ακόμη
        if (LVL.outro) return body(dt), poolTick(FX.cr, dt), breathe(dt), folkAt([[44.3, 113.8], [47.9, 114]], [PI, PI - 0.3]);
        tick(dt, i, mv);
        body(dt);
      },
      climb(l, up) {
        play(l.id === "gang" ? "rope" : "metal", 0.6, A.px, A.pz);
        [0.6, 0.95, 1.3, 1.9, 2.3].forEach((t) => after(t, () => play(l.id === "gang" ? "plank" : "metal", 0.3, A.px, A.pz)));
        // στη σκάλα από σχοινί: κάτι χτυπά τον πάγο από κάτω. Δεν μπορεί να ανέβει
        if (l.id === "gang" && up && LVL.i === 3) after(0.7, () => play("thud", 1, 5.6, 22.4, true));
      },
      arrive() {
        hide(f());
        G.k = G.w = G.s = 0;
        G.st = null;
        G.cool = 1;
        FX.holes.forEach((h) => h.R && melt(h));
      },
      stop() {
        el.className = shown = "";
        jz.className = jw = "";
        LVL.zoom = 0;
        GREEN.foeU.value.z = GREEN.tilt = 0;
        GREEN.off.set(0, 0, 0);
        LVL.veil = 0;
        LVL.lights = 1;
        (GREEN.men || []).forEach((g) => (g.visible = false));
        document.getElementById("lvFrost").style.opacity = 0;
        if (FX) [FX.cr.m, FX.pa.m, FX.wet, FX.serac, FX.crate].forEach((o) => o);
        FX = null;
        G = {};
        f() && (f().g.position.y = 0);
        GREEN.actor && (GREEN.actor.g.visible = false);
        climb = false;
      },
    };
  },
);
