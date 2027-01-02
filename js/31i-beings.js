// Τα πλάσματα της Αλάσκας και της Σιβηρίας: οι νεκροί μεταλλωρύχοι, το καναρίνι, οι επιβάτες, ο ελεγκτής. Μόνο σώμα και στάσεις·
// πότε έρχονται και τι κάνουν το λέει η πίστα (js/31g-alaska-*.js, js/31h-siberia-*.js). Χτίζονται μόνο όταν ζητηθούν.
//
//   MINER.make(i)     i 0-4 · stand lean reach step1 step2 climb turn · look(x, z) · lamp(0..1)
//   CANARY.make()     mood(v): 1 κελαηδά, 0.5 ανήσυχο, 0 σιωπή (κρύβει το κεφάλι) · g: η αρχή του είναι ο κρίκος του κλουβιού
//   RIDER.make(i)     i 0-7 · sit sitTurn stand lean reach walk · look(x, z)
//   CONDUCTOR.make()  walk listen punch run reach · walk(μ/δ) · lantern(0..1) · lampAt(v): πού είναι το φανάρι, για όποιο φως έχει η πίστα
//
// Όλα: { g, pose(όνομα, δευτ.), tick(dt), dispose() }. Το g πατά στο πάτωμα (y 0) και κοιτά στο +z. Χωρίς δευτερόλεπτα η στάση μπαίνει αμέσως,
// και όποιος δεν παίρνει tick είναι άγαλμα. look(): πάλι ευθεία. Στο sit το κάθισμα είναι 0,45 ψηλά και η πλάτη του στο z −0,27.
// Στο climb το πλέγμα είναι στο z +0,36.
//
// Σώματα: οι τέσσερις άνθρωποι του folk_c.glb (js/02c-npc.js), ρούχα από το CLOTH, όλα τα άλλα με κώδικα. Κάθε σώμα είναι δύο ή τρία
// σχήματα: ύφασμα, δέρμα, και τα σκληρά κομμάτια (κράνος, αξίνα, κουμπιά) μαζί. Κανένα φως δικό τους.
const BEING = (() => {
  const S = {},
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    Q = () => new THREE.Quaternion(),
    sat = (v) => Math.max(0, Math.min(1, v)),
    mix = (a, b, k) => a + (b - a) * k,
    ss = (a, b, v) => ((v = sat((v - a) / (b - a))), v * v * (3 - 2 * v)),
    lin = (c) => new THREE.Color(c).convertSRGBToLinear(),
    h3 = (x, y, z) => {
      const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
      return s - Math.floor(s);
    },
    n3 = (x, y, z) => {
      const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z),
        f = (t) => t * t * (3 - 2 * t),
        u = f(x - i), v = f(y - j), w = f(z - k),
        L = (q) => mix(mix(h3(i, j, k + q), h3(i + 1, j, k + q), u), mix(h3(i, j + 1, k + q), h3(i + 1, j + 1, k + q), u), v);
      return mix(L(0), L(1), w);
    };
  S._q = Q();
  S.live = [];
  S.of = (g) => S.live.find((a) => a.g === g) || null; // για την οθόνη της ήττας (js/21b-caught.js)
  Object.assign(S, { V, Q, sat, mix, ss, lin, h3, n3 });

  // ---- Υλικά ----
  // Σκόνη ή χιόνι σε ό,τι κοιτά ψηλά, και μια λεπτή ακμή φωτός για να ξεχωρίζει η σιλουέτα στο σκοτάδι. Σε ένα σημείο για όλα.
  // Η βρομιά υπολογίζεται στη θέση πάνω στο σώμα (στάση Τ), άρα κινείται μαζί του και δεν θέλει υφή. grey: πόσο χάνει το χρώμα του (νεκρό δέρμα)
  const coat = (m, key, o, before, grey) => {
    const u = { uRimB: { value: V(...o.rim) }, uDust: { value: new THREE.Vector4(...o.dust) }, uGrey: { value: new THREE.Vector4(...(grey || [1, 1, 1, 0])) }, uGrime: { value: o.grime == null ? 1 : o.grime }, uVein: { value: o.vein || 0 }, uTop: { value: o.top || 0 } }; // top: η πάχνη μόνο στους ώμους και στο κεφάλι, όχι σε ό,τι τυχαίνει να κοιτά ψηλά (ποδιά, πήχης)
    m.onBeforeCompile = (s, r) => {
      before && before(s, r);
      Object.assign(s.uniforms, u);
      s.vertexShader = "varying vec3 vOb;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvOb = position;");
      s.fragmentShader = ("varying vec3 vOb;uniform vec3 uRimB;uniform vec4 uDust,uGrey;uniform float uGrime,uVein,uTop;\n" +
        "float nB(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(0.,57.,113.,170.)+dot(i,vec3(1.,57.,113.)))*43758.5),g=fract(sin(vec4(1.,58.,114.,171.)+dot(i,vec3(1.,57.,113.)))*43758.5);vec4 m=mix(h,g,f.x);return mix(mix(m.x,m.y,f.y),mix(m.z,m.w,f.y),f.z);}\n" +
        s.fragmentShader)
        // Δύο αντίθετες κατευθύνσεις (χείλη, ραφές) μηδενίζονται σε ένα σημείο ανάμεσά τους, το σημείο βγαίνει «μη αριθμός» και η λάμψη το απλώνει σε
        // άσπρη κηλίδα πάνω στο πρόσωπο (φαίνεται μόνο μέσα σε πίστα). Μια τρίχα προς την κάμερα το αποκλείει, και το τελικό χρώμα έχει όρια.
        .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normalize( vNormal )", "normalize( vNormal + vec3( 0.0, 0.0, 1e-4 ) )"))
        .replace("#include <tonemapping_fragment>", "gl_FragColor.rgb = min(max(gl_FragColor.rgb, vec3(0.)), vec3(40.));\n#include <tonemapping_fragment>")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          float upB=(vec4(normal,0.)*viewMatrix).y,n1=nB(vOb*23.),n2=nB(vOb*vec3(150.,95.,150.));
          // νεκρό, κέρινο δέρμα: αχνές φλέβες που φαίνονται από μέσα, μόνο όπου η τραχύτητα είναι αυτή του δέρματος (0,52)
          float skB=uVein*step(abs(roughnessFactor-.52),.004);
          if(skB>0.){vec3 q=vOb*vec3(34.,24.,34.)+2.2*n1;float a=1.-abs(2.*nB(q)-1.),b=1.-abs(2.*nB(q*2.1+7.)-1.);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.62,.74),skB*(smoothstep(.86,1.,a)*.75+smoothstep(.9,1.,b)*.35)*smoothstep(.35,.7,nB(vOb*13.+3.)));
            diffuseColor.rgb*=mix(1.,.86+.28*nB(vOb*60.),skB);}
          diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.59,.11))*uGrey.rgb,uGrey.a);
          diffuseColor.rgb*=mix(1.,.62+.5*n1+.34*(n2-.5),uGrime);
          diffuseColor.rgb=mix(diffuseColor.rgb,uDust.rgb*(.55+.9*n2),uDust.a*(1.-.9*skB)*mix(1.,smoothstep(1.18,1.36,vOb.y)*smoothstep(.44,.24,abs(vOb.x)),uTop)*smoothstep(.1,.95,upB)*smoothstep(.15,.7,n1*.65+n2*.5));
          totalEmissiveRadiance+=uRimB*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.2)*smoothstep(-.4,.9,upB);`);
    };
    m.customProgramCacheKey = () => "being-" + key;
    return m;
  };
  const MATS = {};
  // σκληρά κομμάτια και λείο δέρμα: χρώμα, τραχύτητα και μέταλλο σε κάθε κορυφή
  const hard = (o) =>
    (MATS["h" + o.name] = MATS["h" + o.name] || coat(new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, side: THREE.DoubleSide }), "hard", o, (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 pbr;\nvarying vec2 vPbr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPbr = pbr;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vPbr;")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vPbr.x;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vPbr.y;");
    }));
  const soft = (o, src) =>
    (MATS["s" + o.name] = MATS["s" + o.name] || coat(src.clone(), "soft-" + src.customProgramCacheKey(), o, (s, r) => src.onBeforeCompile.call(src, s, r), o.fade));
  const face = (o, tex) => (MATS["f" + o.name + tex.uuid] = MATS["f" + o.name + tex.uuid] || coat(new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, skinning: true, roughness: 0.72 }), "face", o, null, o.grey));

  // ---- Σκληρά κομμάτια: μία λίστα που γίνεται ένα σχήμα ----
  const M4 = (x, y, z, rx, ry, rz, s) => new THREE.Matrix4().compose(V(x || 0, y || 0, z || 0), Q().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), typeof s === "object" ? V(...s) : V(s || 1, s || 1, s || 1));
  S.M4 = M4;
  // bone: αριθμός κοκάλου, ή f(x, y, z) ➜ [[κόκαλο, βάρος]...]. tint(x, y, z, c): αλλάζει το χρώμα στο σημείο
  function bag() {
    const P = [], N = [], C = [], R = [], SI = [], SW = [], IX = [],
      v = V(), n3m = new THREE.Matrix3(), c = new THREE.Color();
    const B = {
      base: null, // πολλαπλασιάζει κάθε θέση (π.χ. ο πίνακας των καπέλων)
      add(geo, color, rough, metal, bone, m, tint) {
        const a = geo.attributes, at = P.length / 3, M = new THREE.Matrix4();
        if (B.base) M.copy(B.base);
        if (m) M.multiply(m);
        n3m.getNormalMatrix(M);
        const col = lin(color);
        for (let i = 0; i < a.position.count; i++) {
          v.fromBufferAttribute(a.position, i).applyMatrix4(M);
          P.push(v.x, v.y, v.z);
          c.copy(col);
          tint && tint(v.x, v.y, v.z, c);
          C.push(c.r, c.g, c.b);
          R.push(rough, metal);
          const W = typeof bone === "function" ? bone(v.x, v.y, v.z) : [[bone, 1]];
          for (let j = 0; j < 4; j++) SI.push(W[j] ? W[j][0] : 0), SW.push(W[j] ? W[j][1] : 0);
          v.fromBufferAttribute(a.normal, i).applyMatrix3(n3m).normalize();
          N.push(v.x, v.y, v.z);
        }
        if (geo.index) for (let i = 0; i < geo.index.count; i++) IX.push(geo.index.getX(i) + at);
        else for (let i = 0; i < a.position.count; i++) IX.push(i + at);
        return B;
      },
      // ήδη δεμένο σχήμα (δέρμα): μόνο οι κορυφές που χρησιμοποιεί. paint(i, x, y, z, c) ➜ τραχύτητα
      skin(geo, paint, dz) {
        const a = geo.attributes, to = new Map();
        for (let q = 0; q < geo.index.count; q++) {
          const i = geo.index.getX(q);
          if (!to.has(i)) {
            to.set(i, P.length / 3);
            P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i) + (dz || 0));
            N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
            const r = paint(i, a.position.getX(i), a.position.getY(i), a.position.getZ(i), c);
            C.push(c.r, c.g, c.b);
            R.push(r, 0);
            for (let j = 0; j < 4; j++) SI.push(a.skinIndex.array[i * 4 + j]), SW.push(a.skinWeight.array[i * 4 + j]);
          }
          IX.push(to.get(i));
        }
        return B;
      },
      geo() {
        const g = new THREE.BufferGeometry();
        [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["pbr", R, 2], ["skinWeight", SW, 4]].forEach(([k, a, n]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)));
        g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4));
        g.setIndex(IX);
        return g;
      },
    };
    return B;
  }
  S.bag = bag;
  const cyl = (a, b, h, n, open) => new THREE.CylinderGeometry(a, b, h, n || 12, 1, !!open),
    ball = (r, a, b) => new THREE.SphereGeometry(r, a || 14, b || 10),
    box = (x, y, z) => new THREE.BoxGeometry(x, y, z),
    lathe = (p, n) => new THREE.LatheGeometry(p.slice().reverse().map((q) => new THREE.Vector2(...q)), n || 26);
  Object.assign(S, { cyl, ball, box, lathe });

  // ---- Το λείο κεφάλι ----
  // Ό,τι έχει ένα πρόσωπο λείπει: ένα καινούργιο κεφάλι, μία συνεχόμενη επιφάνεια, στα μέτρα του παλιού. Από κάθε κατεύθυνση μετριέται πόσο έξω
  // φτάνει το αληθινό κεφάλι, και οι τιμές λειαίνουν: πολύ μπροστά, λίγο πίσω. Μένει μια υποψία από κόγχες και ράχη μύτης, σαν πανί τεντωμένο.
  // Πάνω από τα μάτια οι ακτίνες ανοίγουν σαν ομπρέλα ως την κορυφή, από κάτω είναι οριζόντιες ως τον λαιμό.
  const HEADS = {};
  function blank(key, geo, eye) {
    if (HEADS[key]) return HEADS[key];
    const P = geo.attributes.position, ix = geo.index.array, N = 38, UP = 9, LOW = 27, R = UP + LOW,
      C = V(0, eye[1] + 0.012, eye[2] - 0.088), y0 = eye[1] - 0.262, T = [];
    for (let i = 0; i < ix.length; i += 3) {
      const q = [0, 1, 2].map((k) => V(P.getX(ix[i + k]), P.getY(ix[i + k]), P.getZ(ix[i + k])));
      if (Math.abs(q[0].x) < 0.2 && q[0].y > y0 - 0.06) T.push(q);
    }
    const ray = new THREE.Ray(), hit = V(), dirs = [], from = [];
    let r = new Float32Array(R * N);
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, f = j < UP ? ((j + 1) / UP) * (Math.PI / 2) : Math.PI / 2, y = j < UP ? C.y : C.y - ((j - UP + 1) / LOW) * (C.y - y0),
        d = V(Math.sin(f) * Math.sin(a), Math.cos(f), Math.sin(f) * Math.cos(a)), o = V(0, y, C.z);
      dirs.push(d);
      from.push(o);
      ray.origin.copy(o).addScaledVector(d, 0.4);
      ray.direction.copy(d).negate();
      let t = 9;
      for (const q of T) if (ray.intersectTriangle(q[0], q[1], q[2], false, hit)) t = Math.min(t, hit.distanceTo(ray.origin));
      r[j * N + i] = t < 0.39 ? 0.4 - t : 0;
    }
    const at = (A, j, i) => A[Math.max(0, Math.min(R - 1, j)) * N + ((i + N) % N)];
    for (let k = 0; k < 40; k++) { // όπου δεν βρήκε τίποτα, παίρνει από τους γείτονες
      const o = r.slice();
      for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) if (!r[j * N + i]) { const L = [at(o, j - 1, i), at(o, j + 1, i), at(o, j, i - 1), at(o, j, i + 1)].filter((v) => v > 0); if (L.length) r[j * N + i] = L.reduce((a, b) => a + b) / L.length; }
    }
    for (let k = 0; k < 26; k++) {
      const o = r.slice();
      for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
        const front = Math.cos((i / N) * Math.PI * 2), y = from[j * N].y, w = k < 4 ? 0.5 : 0.5 * ss(0.1, 0.45, front) * ss(eye[1] - 0.135, eye[1] - 0.105, y);
        r[j * N + i] = mix(o[j * N + i], (at(o, j - 1, i) + at(o, j + 1, i) + at(o, j, i - 1) + at(o, j, i + 1)) / 4, w);
      }
    }
    const pos = [], idx = [];
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, y = from[k].y, cs = Math.cos((i / N) * Math.PI * 2);
      // κάτω από το πηγούνι μαζεύει για να ξεχωρίζει ο λαιμός, και πιο κάτω κρύβεται μέσα στον γιακά
      if (j >= UP) r[k] *= (1 - 0.2 * ss(eye[1] - 0.1, eye[1] - 0.128, y) * ss(-0.1, 0.6, cs)) * (1 - 0.3 * ss(eye[1] - 0.16, eye[1] - 0.215, y) * ss(-0.6, 0.3, cs));
      const v = from[k].clone().addScaledVector(dirs[k], r[k]), fr = v.z > C.z ? 1 : 0,
        dip = (s) => Math.exp(-(((v.x - s * 0.031) / 0.018) ** 2) - ((v.y - eye[1]) / 0.014) ** 2);
      v.z += fr * (0.007 * Math.exp(-((v.x / 0.012) ** 2)) * ss(eye[1] + 0.015, eye[1] - 0.03, v.y) * ss(eye[1] - 0.066, eye[1] - 0.042, v.y) - 0.006 * (dip(1) + dip(-1)) + 0.005 * Math.exp(-((v.x / 0.03) ** 2) - ((v.y - eye[1] + 0.098) / 0.02) ** 2)
        + Math.exp(-((v.x / 0.023) ** 4)) * (0.004 * Math.exp(-(((v.y - eye[1] + 0.071) / 0.014) ** 2)) - 0.008 * Math.exp(-(((v.y - eye[1] + 0.071) / 0.0075) ** 2))));
      pos.push(v.x, v.y, v.z);
      if (j < R - 1) { const a = k, b = j * N + ((i + 1) % N); idx.push(a, a + N, b, b, a + N, b + N); }
    }
    const top = V(0, C.y + r.slice(0, N).reduce((a, b) => a + b) / N, C.z);
    pos.push(top.x, top.y, top.z);
    for (let i = 0; i < N; i++) idx.push(R * N, i, (i + 1) % N);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return (HEADS[key] = g);
  }

  // Κάτω από φούστα ή μακρύ παλτό το παντελόνι πάνω από το ύψος y δεν φαίνεται ποτέ: τα τρίγωνά του φεύγουν (κομμάτι 1 στο cut, js/02g-tones.js)
  // και τα κρεμαστά (κομμάτι 3) περνούν από τους μηρούς στα δικά τους κόκαλα (flap)
  const trouser = (geo, y, leg, flap) => {
    const g = new THREE.BufferGeometry(), C = geo.attributes.cut, P = geo.attributes.position, I = geo.index.array, L = [];
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    for (let i = 0; i < I.length; i += 3) if (Math.floor(C.getX(I[i]) / 8 + 0.01) !== 1 || Math.min(P.getY(I[i]), P.getY(I[i + 1]), P.getY(I[i + 2])) < y) L.push(I[i], I[i + 1], I[i + 2]);
    const S4 = geo.attributes.skinIndex.clone();
    for (let i = 0; i < S4.count; i++) if (Math.floor(C.getX(i) / 8 + 0.01) === 3) for (let j = 0; j < 4; j++) { const k = leg.indexOf(S4.array[i * 4 + j]); if (k >= 0) S4.array[i * 4 + j] = flap[k]; }
    g.setAttribute("skinIndex", S4);
    g.setIndex(L);
    return g;
  };
  // ---- Σώμα ----
  const KEEP = {}; // χτισμένα σχήματα ανά είδος· μένουν όσο υπάρχει κάποιος που τα φορά
  const nil = { tick() {}, pose() {}, dispose() {} };
  // D: { key, b: ποιος άνθρωπος, tall, wide, wear, look: υλικό, smooth: χωρίς πρόσωπο, hang(H) ➜ κρεμαστά, hard(B, H), skin(H) ➜ paint, tools: [[όνομα, κόκαλο]...] }
  S.body = (D) => {
    const X = NPC.parts, K = X && X.BODY[D.b], g = new THREE.Group();
    g.userData.dyn = true;
    if (!NPC.ready || !K) return null;
    const root = K.root.clone(true), B = {};
    root.traverse((o) => o.isBone && (B[o.name] = o));
    root.updateMatrixWorld(true);
    const names = X.names(), sk0 = new THREE.Skeleton(names.map((k) => B[k]), K.inv), more = (D.tools || []).map(([n, up]) => {
      const b = (B[n] = new THREE.Bone());
      b.name = n;
      B[up].add(b);
      return b;
    });
    K.inv = sk0.boneInverses;
    // παλτό και φούστα έχουν δικό τους κόκαλο πάνω σε κάθε μηρό: όταν κάθεται, πλακώνει το ύφασμα πάνω στο πόδι αντί να φουσκώνει
    const flaps = D.hem ? ["thigh_l", "thigh_r"].map((n) => {
      const b = (B["flap" + n.slice(5)] = new THREE.Bone());
      b.name = "flap" + n.slice(5);
      B[n].add(b);
      return b;
    }) : [];
    // τα εργαλεία χτίζονται γύρω από το (0, 0, 0) και τα πηγαίνει εκεί το δικό τους κόκαλο
    const sk = new THREE.Skeleton(sk0.bones.concat(more, flaps), sk0.boneInverses.concat(more.map(() => new THREE.Matrix4()), flaps.map((b) => sk0.boneInverses[names.indexOf(b.parent.name)])));
    const H = { B, D, K, sk, id: (n) => sk.bones.findIndex((b) => b.name === n), hat: K.hat, x: K.x };
    let M = KEEP[D.key];
    if (!M) {
      const tmp = new THREE.Group(), raw = new THREE.SkinnedMesh(K.geo.body, hard(D.look));
      tmp.add(raw);
      raw.bind(sk0, new THREE.Matrix4());
      const T = (H.T = CLOTH.tailor(raw, ...X.SEW(D.b)));
      H.J = T.J;
      H.t = T.tall;
      H.eye = K.x.eye;
      const on = CLOTH.put(raw, T, D.wear, false, D.hang ? D.hang(H) : []),
        bg = bag();
      let skin = raw.geometry;
      if (D.smooth) {
        // από το παλιό δέρμα μένουν μόνο τα χέρια
        const e = K.x.eye, P = skin.attributes.position, I = skin.index.array, L = [], f = D.skin(H), hd = H.id("Head"), nk = H.id("neck_01"), ch = H.id("spine_03"), q = new THREE.BufferGeometry();
        for (let i = 0; i < I.length; i += 3) if (Math.abs(P.getX(I[i])) > 0.3) L.push(I[i], I[i + 1], I[i + 2]);
        for (const k in skin.attributes) q.setAttribute(k, skin.attributes[k]);
        q.setIndex(L);
        bg.skin(q, f);
        bg.add(blank(D.b, skin, e), 0xffffff, 0.52, 0, (x, y, z) => { const a = ss(e[1] - 0.15, e[1] - 0.085, y), b = ss(e[1] - 0.19, e[1] - 0.24, y); return [[hd, a], [nk, (1 - a) * (1 - b)], [ch, (1 - a) * b]]; }, null, (x, y, z, c) => f(0, x, y, z, c));
      }
      D.hard && D.hard(bg, H);
      M = KEEP[D.key] = { n: 0, T, geo: [D.hem ? trouser(on.all.geometry, D.hem, [H.id("thigh_l"), H.id("thigh_r")], [H.id("flap_l"), H.id("flap_r")]) : on.all.geometry, bg.geo()], mat: [soft(D.look, on.all.material), hard(D.look)] };
      if (!D.smooth) {
        const q = new THREE.BufferGeometry(), A = skin.attributes, c = new THREE.Color(), col = new Float32Array(A.position.count * 3), f = D.skin(H);
        for (const k in A) q.setAttribute(k, A[k]);
        for (let i = 0; i < A.position.count; i++) f(i, A.position.getX(i), A.position.getY(i), A.position.getZ(i), c), c.toArray(col, i * 3);
        q.setAttribute("color", new THREE.BufferAttribute(col, 3));
        // ό,τι σκεπάζει το κράνος, το πηλήκιο ή το μαντίλι δεν ζωγραφίζεται
        const I = skin.index.array, L = [], Y = (i) => A.position.getY(I[i]) - H.eye[1], [hi, lo] = D.cull || [9, -9];
        for (let i = 0; i < I.length; i += 3) {
          const a = Math.min(Y(i), Y(i + 1), Y(i + 2)), b = Math.max(Y(i), Y(i + 1), Y(i + 2));
          if (Math.abs(A.position.getX(I[i])) > 0.3 || !(a > hi || (b < lo && a > -0.2))) L.push(I[i], I[i + 1], I[i + 2]);
        }
        q.setIndex(L);
        M.geo.push(D.shape ? D.shape(q, H) : q);
        M.mat.push(face(D.look, K.tex));
      }
      if (D.hair) M.geo.push(D.hair.trim ? CLOTH.trimHair(K.hair[D.hair.st], ...K.trim(...D.hair.trim)) : K.hair[D.hair.st]), M.mat.push(X.hairOf(D.hair.c, D.hair.st));
    }
    M.n++;
    const wrap = new THREE.Group(), v = D.tall / (1.81 * M.T.tall), w = v * (D.wide || 1);
    wrap.scale.set(w, v, w);
    wrap.add(root);
    g.add(wrap);
    M.geo.forEach((q, i) => {
      const o = new THREE.SkinnedMesh(q, M.mat[i]);
      o.frustumCulled = false;
      o.castShadow = false;
      root.add(o);
      o.bind(sk, new THREE.Matrix4());
    });
    const A = rigged(g, wrap, root, B, sk, M.T, D, K);
    A.L = { kind: D.kind };
    S.live.push(A);
    A.dispose = () => {
      if (A.gone) return;
      A.gone = true;
      S.live.splice(S.live.indexOf(A), 1);
      g.parent && g.parent.remove(g);
      sk.dispose ? sk.dispose() : sk.boneTexture && sk.boneTexture.dispose();
      if (--M.n <= 0) M.geo.forEach((q) => q.dispose()), delete KEEP[D.key];
    };
    return A;
  };

  // ---- Στάσεις ----
  // Κάθε στάση λύνεται μία φορά ανά σώμα και μένει ως στροφές. Μέτρα ενός ανθρώπου 1,81, από το πάτωμα· x: το αριστερό του χέρι είναι στο +x.
  //   hip [x, y, z] μετατόπιση λεκάνης, hr στροφή της, sp κορμού, hd κεφαλιού (ως προς τον κόσμο), όλα [μπρος, στροφή, πλάι] σε ακτίνια
  //   r, l: { p παλάμη, d δάχτυλα, t αντίχειρας, e προς τα πού ο αγκώνας, c πόσο κλειστή }· fr, fl: { p αστράγαλος, y στροφή, t μύτη κάτω, k γόνατο }
  //   at: { εργαλείο: [κόκαλο, x, y, z, rx, ry, rz] }· χωρίς αυτό το εργαλείο κρύβεται
  const E = new THREE.Euler(), q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), m1 = new THREE.Matrix4();
  const turn = (b, R) => {
    b.parent.getWorldQuaternion(q2);
    b.quaternion.premultiply(q2).premultiply(R).premultiply(q2.invert());
    b.updateMatrixWorld(true);
  };
  const facing = (b, W) => {
    b.parent.getWorldQuaternion(q2);
    b.quaternion.copy(q2.invert().multiply(W));
    b.updateMatrixWorld(true);
  };
  const aim = (b, c, to) => {
    b.getWorldPosition(v1);
    c.getWorldPosition(v2).sub(v1).normalize();
    v3.copy(to).sub(v1).normalize();
    turn(b, q1.setFromUnitVectors(v2, v3));
  };
  // δύο κόκαλα ως το σημείο T, με τον αγκώνα ή το γόνατο προς το o
  // καμία καινούργια μεταβλητή μέσα: το κλουβί στο χέρι του ήρωα το καλεί σε κάθε καρέ
  const rO = V(), rK = V(), rD = V(), rT = V(), rE = V();
  const reach2 = (up, lo, end, T, o) => {
    up.getWorldPosition(rO);
    lo.getWorldPosition(rK);
    const a = rK.distanceTo(rO), b = end.getWorldPosition(rD).distanceTo(rK), d = Math.min(rD.copy(T).sub(rO).length(), (a + b) * 0.992);
    rD.normalize();
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    rE.copy(o).addScaledVector(rD, -o.dot(rD)).normalize();
    rT.copy(rO).addScaledVector(rD, d);
    aim(up, lo, rK.copy(rO).addScaledVector(rD, x).addScaledVector(rE, h));
    aim(lo, end, rT);
  };
  Object.assign(S, { reach2, facing, aim });
  function rigged(g, wrap, root, B, sk, T, D, K) {
    const list = Object.values(B), base = list.map((b) => b.quaternion.clone()), p0 = B.pelvis.position.clone(), t = T.tall, J = T.J,
      bind = (n) => Q().setFromRotationMatrix(m1.copy(sk.boneInverses[sk.bones.indexOf(B[n])]).invert()),
      b0 = {}, N = {}, tools = (D.tools || []).map((q) => q[0]),
      A = { g, wrap, bones: B, T, name: "", D };
    ["Head", "neck_01", "foot_l", "foot_r"].forEach((n) => (b0[n] = bind(n)));
    const solve = (P) => {
      const was = root.parent;
      list.forEach((b, i) => b.quaternion.copy(base[i]));
      // λύνεται έξω από τον κόσμο, στα μέτρα του σώματος
      was.remove(root);
      root.updateMatrixWorld(true);
      const pel = B.pelvis, h = P.hip || [0, 0, 0];
      pel.position.copy(p0);
      pel.getWorldPosition(v1).add(v2.set(h[0] * t, h[1] * t, h[2] * t));
      pel.position.copy(pel.parent.worldToLocal(v1));
      pel.updateMatrixWorld(true);
      if (P.hr) turn(pel, q3.setFromEuler(E.set(...P.hr, "YXZ")).clone());
      const s = P.sp || [0, 0, 0];
      ["spine_01", "spine_02", "spine_03"].forEach((n) => turn(B[n], q3.setFromEuler(E.set(s[0] / 3, s[1] / 3, s[2] / 3, "YXZ")).clone()));
      const W = Q().setFromEuler(E.set(...(P.hd || [0, 0, 0]), "YXZ"));
      facing(B.neck_01, B.neck_01.getWorldQuaternion(Q()).slerp(W.clone().multiply(b0.neck_01), 0.5));
      facing(B.Head, W.clone().multiply(b0.Head));
      // εργαλεία που τα ακολουθεί χέρι μπαίνουν μετά το χέρι που τα κρατά
      const put = (n) => {
        const q = P.at && P.at[n], b = B[n];
        b.userData.on = !!q;
        if (!q) return b.scale.setScalar(1e-4);
        b.scale.setScalar(1);
        if (b.parent !== B[q[0]]) B[q[0]].add(b);
        b.position.set(q[1], q[2], q[3]);
        b.quaternion.setFromEuler(E.set(q[4] || 0, q[5] || 0, q[6] || 0, "XYZ"));
        b.updateMatrixWorld(true);
      };
      const hand = (sd, q) => {
        if (!q) return;
        const sgn = sd === "r" ? -1 : 1, up = B["upperarm_" + sd], lo = B["lowerarm_" + sd], ha = B["hand_" + sd];
        let y, z, c;
        if (q.on) {
          // πιάνει ένα εργαλείο σε σημείο του άξονά του: on [εργαλείο, x, y, z], d, t στους άξονες του εργαλείου
          const o = B[q.on[0]];
          c = o.localToWorld(V(q.on[1], q.on[2], q.on[3]));
          const R = o.getWorldQuaternion(Q());
          y = V(...q.d).applyQuaternion(R);
          z = V(...q.t).applyQuaternion(R);
        } else (c = V(...q.p).multiplyScalar(t)), (y = V(...q.d)), (z = V(...q.t));
        y.normalize();
        z.addScaledVector(y, -z.dot(y)).normalize();
        const Wq = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)),
          wr = c.clone().addScaledVector(y, -0.085 * t), cl = B["clavicle_" + sd];
        if (q.on) wr.addScaledVector(V().crossVectors(y, z), -sgn * 0.026 * t); // ο άξονας περνά μέσα από τη χούφτα
        up.getWorldPosition(v1);
        const L = wr.distanceTo(v1), r = sat((L - 0.4 * t) / (0.3 * t)) * 0.3 + (wr.y > v1.y ? 0.12 : 0);
        if (r > 0) aim(cl, up, v1.clone().lerp(wr, r * 0.4));
        reach2(up, lo, ha, wr, q.e ? V(...q.e) : V(sgn * 0.7, -0.7, -0.35));
        // το μισό στρίψιμο της παλάμης το παίρνει ο πήχης
        const n = ha.getWorldPosition(V()).sub(lo.getWorldPosition(V())).normalize(), R = Wq.clone().multiply(ha.getWorldQuaternion(Q()).invert());
        let a = 2 * Math.atan2(n.dot(v1.set(R.x, R.y, R.z)), R.w);
        while (a > Math.PI) a -= 2 * Math.PI;
        while (a < -Math.PI) a += 2 * Math.PI;
        turn(lo, Q().setFromAxisAngle(n, a * 0.5));
        facing(ha, Wq);
        // δάχτυλα: γέρνουν προς την παλάμη, το μικρό περισσότερο
        const k = q.c == null ? 0.25 : q.c;
        ["index", "middle", "ring", "pinky"].forEach((f, j) => {
          const a = k * (1 + 0.07 * j * (1 - k));
          [[1, 1.25], [2, 1.5], [3, 1.0]].forEach(([i, w]) => B[f + "_0" + i + "_" + sd].quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), a * w)));
        });
        [[1, 0.25], [2, 0.55], [3, 0.7]].forEach(([i, w]) => B["thumb_0" + i + "_" + sd].quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), k * w)));
        ha.updateMatrixWorld(true);
      };
      const foot = (sd, q) => {
        q = q || {};
        const j = J["foot_" + sd], p = q.p ? V(...q.p).multiplyScalar(t) : j.clone(), sgn = sd === "r" ? -1 : 1;
        reach2(B["thigh_" + sd], B["calf_" + sd], B["foot_" + sd], p, q.k ? V(...q.k) : V(sgn * 0.12, 0, 1));
        facing(B["foot_" + sd], Q().setFromEuler(E.set(q.t || 0, q.y == null ? sgn * 0.14 : q.y, 0, "YXZ")).multiply(b0["foot_" + sd]));
      };
      foot("l", P.fl);
      foot("r", P.fr);
      const first = P.lead || "r";
      // πρώτα όσα δεν κρέμονται από το χέρι που οδηγεί, μετά αυτό, μετά όσα κρατά, μετά το άλλο χέρι
      tools.forEach((n) => (P.at && P.at[n] && P.at[n][0] === "hand_" + first) || put(n));
      hand(first, P[first]);
      tools.forEach(put);
      hand(first === "r" ? "l" : "r", P[first === "r" ? "l" : "r"]);
      tools.forEach(put);
      was.add(root);
      return { q: list.map((b) => b.quaternion.clone()), p: pel.position.clone(), P, tool: tools.map((n) => ({ b: B[n], up: B[n].parent, p: B[n].position.clone(), s: B[n].scale.x })) };
    };
    A.get = (n) => N[n] || (D.poses[n] ? (N[n] = solve(D.poses[n])) : null);
    A.all = () => Object.keys(D.poses).forEach(A.get); // μία φορά, πίσω από τη φόρτωση
    const cur = list.map((b) => b.quaternion.clone()), from = cur.map((q) => q.clone()), pc = p0.clone(), pf = p0.clone();
    let to = null, k = 1, rate = 0, yaw = 0, yawTo = 0, T0 = h3(D.tall, D.key.length, 3) * 40, live = 0;
    const iH = list.indexOf(B.Head), iN = list.indexOf(B.neck_01), i3 = list.indexOf(B.spine_03), i2 = list.indexOf(B.spine_02), X1 = V(1, 0, 0), Y1 = V(0, 1, 0);
    // Η στάση στα κόκαλα, με το βλέμμα και μια ανάσα από πάνω
    const lay = () => {
      for (let i = 0; i < list.length; i++) list[i].quaternion.copy(cur[i]);
      B.pelvis.position.copy(pc);
      const br = Math.sin(T0 * 1.25) * 0.012 * live;
      B.spine_02.quaternion.multiply(q1.setFromAxisAngle(X1, br));
      if (yaw) {
        // ο κορμός παίρνει λίγο από τη στροφή, ο λαιμός και το κεφάλι τα υπόλοιπα
        B.spine_03.quaternion.multiply(q1.setFromAxisAngle(Y1, yaw * 0.16));
        B.neck_01.quaternion.multiply(q1.setFromAxisAngle(Y1, yaw * 0.34));
        B.Head.quaternion.multiply(q1.setFromAxisAngle(Y1, yaw * 0.5));
      }
      B.Head.quaternion.multiply(q1.setFromAxisAngle(X1, -br * 1.2));
    };
    const tool = (s) => (B.flap_l && [B.flap_l, B.flap_r].forEach((b) => b.scale.set(1, 1, s.P.flat || 1)), s.tool.forEach((q) => {
      q.b.parent !== q.up && q.up.add(q.b);
      q.b.position.copy(q.p);
      q.b.scale.setScalar(q.s);
    }));
    A.pose = (n, secs) => {
      const s = A.get(n);
      if (!s) return A;
      A.name = n;
      to = s;
      tool(s);
      if (secs > 0) {
        from.forEach((q, i) => q.copy(cur[i]));
        pf.copy(pc);
        k = 0;
        rate = 1 / secs;
      } else {
        cur.forEach((q, i) => q.copy(s.q[i]));
        pc.copy(s.p);
        k = 1;
        yaw = yawTo;
        lay();
      }
      return A;
    };
    // Στρέφει το κεφάλι προς το σημείο (x, z), στις ίδιες μονάδες με το g.position, ως 80 μοίρες· με ease γυρίζει σιγά μέσα στο tick
    A.look = (x, z, ease) => {
      if (x === undefined) yawTo = 0;
      else {
        const a = Math.atan2(x - g.position.x, z - g.position.z) - g.rotation.y - ((to && to.P.hd && to.P.hd[1]) || 0);
        yawTo = Math.max(-1.4, Math.min(1.4, Math.atan2(Math.sin(a), Math.cos(a))));
      }
      if (!ease) (yaw = yawTo), to && lay();
      return A;
    };
    A.tick = (dt) => {
      if (!to || !(dt > 0)) return A;
      T0 += dt;
      live = Math.min(1, live + dt);
      if (k < 1) {
        k = Math.min(1, k + dt * rate);
        const u = k * k * (3 - 2 * k);
        for (let i = 0; i < cur.length; i++) cur[i].copy(from[i]).slerp(to.q[i], u);
        pc.copy(pf).lerp(to.p, u);
      }
      yaw += (yawTo - yaw) * Math.min(1, dt * 5);
      if (A.over) A.over(dt, cur, pc, list);
      lay();
      return A;
    };
    // Έτοιμη κίνηση (περπάτημα, τρέξιμο) διαβασμένη κατευθείαν, χωρίς μίκτη: γράφει μόνο στα κόκαλα που λέει το skip
    A.clip = (name, skip) => {
      const c = K.clips[name], L = [];
      c.tracks.forEach((q) => {
        const [n, what] = q.name.split("."), i = list.indexOf(B[n]);
        if (i < 0 || (skip && skip.test(n)) || /_0[1-3]|leaf/.test(n)) return;
        L.push([what === "position" ? -1 : i, q.createInterpolant(new Float32Array(what === "position" ? 3 : 4))]);
      });
      return { len: c.duration, at: (time, w, cur, pc) => {
        for (const [i, I] of L) {
          const r = I.evaluate(time % c.duration);
          if (i < 0) pc.lerp(v1.fromArray(r), w);
          else cur[i].slerp(q1.fromArray(r), w);
        }
      } };
    };
    return A;
  }
  // Αν τα σώματα δεν ήρθαν ποτέ, η πίστα συνεχίζει με μια σκούρα μορφή
  S.stub = (tall) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, tall * 0.86, 12), new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 1 })), h = new THREE.Mesh(ball(0.12), m.material);
    m.position.y = tall * 0.43;
    h.position.y = tall * 0.92;
    g.userData.dyn = true;
    g.add(m, h);
    const A = Object.assign({}, nil, { g, bones: {}, name: "", look: () => A, pose: (n) => ((A.name = n), A), tick: () => A, dispose: () => { g.parent && g.parent.remove(g); m.geometry.dispose(); h.geometry.dispose(); m.material.dispose(); } });
    return A;
  };
  // Λάμψη που ανάβει και σβήνει χωρίς πραγματικό φως
  S.glow = (c, size) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.scale.setScalar(size);
    m.visible = false;
    m.set = (v) => ((m.visible = v > 0.01), (m.material.opacity = v));
    return m;
  };
  // ---- Κρεμαστά ρούχα ----
  // βάρη για φούστα ή παλτό: ψηλά η λεκάνη, χαμηλά οι μηροί και οι γάμπες
  S.legs = (top, low, k, calf) => (x, y) => {
    const w = ss(top, low, y) * k, s = ss(-0.09, 0.09, x), c = ss(0.64, 0.46, y) * (calf == null ? 0.5 : calf);
    return [["thigh_l", w * s * (1 - c)], ["calf_l", w * s * c], ["thigh_r", w * (1 - s) * (1 - c)], ["calf_r", w * (1 - s) * c], ["pelvis", 1 - w]];
  };
  // ό,τι δένεται στη μέση, στην περίμετρο του σώματος (σχέδιο: μισό πλάτος 0,194, πίσω −0,184, μπροστά 0,16)
  S.snug = (H, more) => {
    const [x, b, f] = H.T.girth(H.T.coat, 1.07 * H.t), k = (f + more - b + 0.008) / 0.344;
    return new THREE.Matrix4().makeScale((x + more * 0.6) / 0.194, H.t, k).setPosition(0, 0, f + more - 0.16 * k);
  };
  return S;
})();

// ---- Οι νεκροί μεταλλωρύχοι ----
// Καρβουνόσκονη στους ώμους, βρεγμένο κράνος, σβηστή λάμπα, μάτια χωρίς κόρη. Το βουνό τους πήρε όρθιους: καμία πληγή πάνω τους.
const MINER = (() => {
  const { V, ss, n3, M4, cyl, ball, box, lathe, lin } = BEING,
    LOOK = { name: "miner", rim: [0.026, 0.03, 0.036], dust: [0.02, 0.019, 0.018, 0.88], grey: [0.92, 1.0, 1.06, 0.8], fade: [0.95, 1, 1.02, 0.45] };
  const WHO = [
    { b: "geros", tall: 1.78, coat: 0x3a352c, pants: 0x2b2a28, mask: 0x4a3a2c, hat: 0x3b3a36, tool: 0, st: 5, vest: 0x1f1a15, tail: 0.86 },
    { b: "neos", tall: 1.82, coat: 0x2b3138, pants: 0x26231f, mask: 0, hat: 0x57482c, tool: 0, st: 5, bib: 0x23272c },
    { b: "geros", tall: 1.7, coat: 0x40342a, pants: 0x2a2c2e, mask: 0, hat: 0x2b2a28, tool: 1, st: 5, tail: 0.72 },
    { b: "neos", tall: 1.88, coat: 0x31352c, pants: 0x231f1b, mask: 0x31383c, hat: 0x45423a, tool: 0, st: 5, bib: 0x2b241b },
    { b: "geros", tall: 1.75, coat: 0x2c2826, pants: 0x31302c, mask: 0x5a5348, hat: 0x4f3d26, tool: 0, st: 5, vest: 0x2e2117, tail: 0.8 },
  ];
  // Η αξίνα: ξύλο κατά μήκος του z, το κεφάλι της στο +z· το (0, 0, 0) είναι εκεί που πιάνει το δεξί χέρι
  const pick = (B, id) => {
    const wood = (x, y, z, c) => c.multiplyScalar(0.7 + 0.6 * n3(x * 90, y * 90, z * 7)),
      iron = (x, y, z, c) => c.multiplyScalar(0.55 + 0.9 * n3(x * 40, y * 40, z * 40));
    B.add(cyl(0.0165, 0.0185, 0.86, 9), 0x6a4a2c, 0.8, 0, id, M4(0, 0, -0.07, Math.PI / 2, 0, 0, [0.85, 1, 1.15]), wood);
    B.add(cyl(0.022, 0.0165, 0.09, 9), 0x6a4a2c, 0.8, 0, id, M4(0, 0, 0.32, Math.PI / 2, 0, 0, [0.85, 1, 1.15]), wood);
    // κυρτό σίδερο: μύτη από τη μία, στενή λεπίδα από την άλλη
    const N = 12, g = new THREE.BufferGeometry(), P = [], I = [];
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, y = u * 0.29, z = 0.36 - 0.062 * u * u, k = 1 - Math.abs(u),
        w = u < 0 ? 0.0035 + 0.02 * k ** 0.7 : 0.021 + 0.004 * (1 - k), h = u < 0 ? 0.0035 + 0.021 * k ** 0.8 : 0.003 + 0.021 * k ** 0.8;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(a * w, y, z + b * h);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) {
      const a = i * 4 + j, b = i * 4 + ((j + 1) % 4);
      I.push(a, a + 4, b, b, a + 4, b + 4);
    }
    I.push(0, 1, 2, 0, 2, 3, N * 4, N * 4 + 2, N * 4 + 1, N * 4, N * 4 + 3, N * 4 + 2);
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    const f = g.toNonIndexed();
    f.computeVertexNormals();
    B.add(f, 0x4a4541, 0.55, 0.75, id, null, iron);
    B.add(box(0.05, 0.062, 0.05), 0x45403b, 0.6, 0.7, id, M4(0, 0, 0.355), iron);
  };
  const shovel = (B, id) => {
    const wood = (x, y, z, c) => c.multiplyScalar(0.7 + 0.6 * n3(x * 90, y * 90, z * 7));
    B.add(cyl(0.0165, 0.0165, 0.95, 9), 0x64482e, 0.8, 0, id, M4(0, 0, -0.1, Math.PI / 2), wood);
    const s = new THREE.Shape();
    s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.quadraticCurveTo(0.125, 0.17, 0, 0.29); s.quadraticCurveTo(-0.125, 0.17, -0.11, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false, curveSegments: 6 }), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 2.2 * p.getX(i) ** 2);
    g.computeVertexNormals();
    B.add(g, 0x4b4845, 0.5, 0.8, id, M4(0, 0.01, 0.34, Math.PI / 2), (x, y, z, c) => c.multiplyScalar(0.5 + n3(x * 30, y * 30, z * 30)));
    B.add(cyl(0.022, 0.018, 0.1, 9), 0x4b4845, 0.5, 0.8, id, M4(0, 0, 0.35, Math.PI / 2));
  };
  const spec = (i) => {
    const w = WHO[i];
    return {
      key: "miner" + i, kind: "miner", b: w.b, tall: w.tall, look: LOOK, poses: w.tool ? SPADE : POSES, tools: [["tool", "hand_r"]],
      wear: Object.assign({ style: w.st, coat: w.coat, pants: w.pants, boots: 0x1b1612, fabric: { coat: "wool" } }, w.vest ? { vest: w.vest, trim: 0x120e0b } : null, w.bib ? { bib: w.bib } : null),
      hang: (H) => {
        const L = [{ geo: BELT(), color: 0x17110c, w: () => [["pelvis", 0.6], ["spine_01", 0.4]], fit: BEING.snug(H, 0.012) }];
        // η άκρη του παλτού κάτω από τη ζώνη, φαρδιά και σκισμένη· ή η ποδιά της φόρμας
        if (w.tail) L.push({ geo: TAIL(w.tail), color: w.coat, w: BEING.legs(1.0, 0.8, 0.8, 0), fit: BEING.snug(H, 0.014) });
        // μαντίλι στον λαιμό· σε μερικούς ανεβασμένο ως τη μύτη, για τη σκόνη
        L.push({ geo: w.mask ? MASK() : SCARF(), color: w.mask || 0x3c2a26, w: (x, y) => { const k = ss(1.5, 1.57, y); return [["Head", k], ["neck_01", (1 - k) * 0.5], ["spine_03", (1 - k) * 0.5]]; }, fit: H.hat });
        return L;
      },
      cull: [0.085, w.mask ? -0.05 : -9],
      // νεκρό δέρμα: κρύο και γκρίζο, με κάρβουνο στις κόγχες και στα μάγουλα· τα χέρια σε δερμάτινα γάντια
      skin: (H) => {
        const e = H.eye, glove = lin(0x4a3a2c), t = H.t;
        return (q, x, y, z, c) => {
          if (Math.abs(x) > 0.5 * t) return c.copy(glove), 0.8;
          const d = Math.min(Math.hypot((x - 0.032) / 0.03, (y - e[1] - 0.002) / 0.021), Math.hypot((x + 0.032) / 0.03, (y - e[1] - 0.002) / 0.021)),
            eye = z > e[2] - 0.05 ? ss(1.9, 0.7, d) : 0, soot = ss(0.36, 0.6, n3(x * 28 + i * 7, y * 22, z * 28) * 0.7 + n3(x * 90, y * 90, z * 90) * 0.3),
            brow = z > e[2] - 0.03 ? ss(0.008, 0.003, Math.abs(y - e[1] - 0.021 + Math.abs(Math.abs(x) - 0.03) * 0.16)) * ss(0.058, 0.048, Math.abs(x)) * ss(0.008, 0.014, Math.abs(x)) : 0;
          c.setRGB(0.5, 0.5, 0.5).multiplyScalar((1 - 0.94 * eye) * (1 - 0.8 * soot) * (1 - 0.7 * brow) * (1 - 0.85 * ss(e[1] - 0.15, e[1] - 0.18, y)));
          return 0.7;
        };
      },
      // βουλιαγμένα μάγουλα και κρόταφοι
      shape: (g, H) => {
        const P = (g.attributes.position = g.attributes.position.clone()), e = H.eye;
        for (let k = 0; k < P.count; k++) {
          const x = P.getX(k), y = P.getY(k), z = P.getZ(k), ax = Math.abs(x);
          if (y < e[1] - 0.13 || ax > 0.1) continue;
          const c = Math.exp(-(((ax - 0.05) / 0.02) ** 2) - ((y - e[1] + 0.058) / 0.026) ** 2 - ((z - e[2] + 0.03) / 0.035) ** 2);
          P.setXYZ(k, x - Math.sign(x) * c * 0.011, y, z - c * 0.008);
        }
        return g; // ποτέ computeVertexNormals εδώ: ο πίνακας είναι κοινός με τους ζωντανούς ανθρώπους του παιχνιδιού
      },
      hard: (B, H) => {
        const hd = H.id("Head"), pv = H.id("pelvis"), sp = H.id("spine_03"), e = H.eye;
        // μάτια χωρίς κόρη, θαμπά σαν γάλα
        const ge = H.K.geo.eyes;
        B.skin(ge, (k, x, y, z, c) => (c.setRGB(0.1, 0.108, 0.1).multiplyScalar(0.35 + 0.65 * ss(0.011, 0.005, Math.hypot(Math.abs(x) - 0.0315, y - e[1])) - 0.35 * ss(0.0035, 0.002, Math.hypot(Math.abs(x) - 0.0315, y - e[1]))), 0.16), -0.0035);
        B.base = H.hat;
        // κράνος: σκληρό δέρμα με φαρδύ γείσο γύρω γύρω, ραβδώσεις στην κορυφή, βάση για τη λάμπα
        const worn = (x, y, z, c) => c.multiplyScalar(0.55 + 0.75 * n3(x * 34, y * 34, z * 34));
        B.add(lathe([[0, 0.122], [0.04, 0.119], [0.078, 0.102], [0.102, 0.07], [0.112, 0.03], [0.114, 0], [0.13, -0.008], [0.146, -0.016], [0.147, -0.02], [0.13, -0.014], [0.11, -0.006], [0.106, 0.02]], 24), w.hat, 0.2, 0.1, hd, M4(0, 1.765, -0.006, 0.07, 0, 0, [1, 1, 1.16]), worn);
        [-1, 0, 1].forEach((s) => B.add(new THREE.TorusGeometry(0.112, 0.006, 5, 14, Math.PI), w.hat, 0.22, 0.1, hd, M4(s * 0.036, 1.768, -0.006, 0.07, Math.PI / 2, 0, [1.13, 1.05 - Math.abs(s) * 0.07, 1]), worn));
        B.add(box(0.05, 0.05, 0.012), 0x2a2622, 0.5, 0.6, hd, M4(0, 1.812, 0.122, -0.12));
        // λάμπα καρβιδίου: ορείχαλκος, ανακλαστήρας, σβηστό μπεκ
        const br = (x, y, z, c) => c.multiplyScalar(0.45 + 0.8 * n3(x * 50, y * 50, z * 50));
        B.add(cyl(0.019, 0.022, 0.05, 12), 0x8a6a34, 0.42, 0.85, hd, M4(0, 1.79, 0.145), br);
        B.add(cyl(0.015, 0.019, 0.022, 12), 0x8a6a34, 0.42, 0.85, hd, M4(0, 1.826, 0.145), br);
        B.add(lathe([[0.008, 0], [0.02, 0.005], [0.034, 0.018], [0.037, 0.022], [0.035, 0.022], [0.019, 0.008], [0.006, 0.003]], 18), 0x9a8a68, 0.3, 0.9, hd, M4(0, 1.832, 0.158, Math.PI / 2), br);
        B.add(cyl(0.004, 0.006, 0.02, 7), 0x1a1512, 0.7, 0.2, hd, M4(0, 1.832, 0.166, Math.PI / 2));
        B.base = null;
        // αγκράφα και παγούρι στη ζώνη
        const f = H.T.girth(H.T.coat, 1.07 * H.t);
        B.add(box(0.05, 0.042, 0.008), 0x6a5a3c, 0.45, 0.8, pv, M4(0, 1.07 * H.t, f[2] + 0.021), br);
        B.add(cyl(0.036, 0.036, 0.085, 14), 0x54504a, 0.5, 0.6, pv, M4(-f[0] * 0.62, 1.0 * H.t, f[1] * 0.75 - 0.03), worn);
        (w.tool ? shovel : pick)(B, H.id("tool"));
      },
    };
  };
  const TL = {}, TAIL = (y) => TL[y] || (TL[y] = CLOTH.drape([{ y: 1.075, x: 0.19, z: 0.166, c: -0.012, open: 0.02 }, { y: 1.01, x: 0.212, z: 0.19, c: -0.012, open: 0.05, f: 0.02 }, { y: BEING.mix(1.01, y, 0.5), x: 0.232, z: 0.212, c: -0.014, open: 0.12, f: 0.045 }, { y, x: 0.252, z: 0.232, c: -0.018, open: 0.2, f: 0.07 }], { rows: 3, n: 52, k: [5, 9, 15], seed: 21, rag: 0.05, w: 11 }));
  let g1 = null, g2 = null, g3 = null;
  const BELT = () => g1 || (g1 = CLOTH.drape([{ y: 1.095, x: 0.19, z: 0.166, c: -0.012 }, { y: 1.07, x: 0.196, z: 0.172, c: -0.012 }, { y: 1.045, x: 0.196, z: 0.173, c: -0.012 }], { rows: 1, n: 40 })),
    // στα μέτρα των καπέλων: κορυφή 1,81, μάτια 1,695
    MASK = () => g2 || (g2 = CLOTH.drape([{ y: 1.668, x: 0.083, z: 0.108, c: 0.008 }, { y: 1.64, x: 0.087, z: 0.115, c: 0.008, f: 0.01 }, { y: 1.585, x: 0.083, z: 0.108, c: 0.004, f: 0.03 }, { y: 1.53, x: 0.09, z: 0.1, c: -0.004, f: 0.05 }, { y: 1.485, x: 0.118, z: 0.118, c: -0.01, f: 0.05 }], { rows: 3, n: 44, k: [5, 9, 15], seed: 3, w: 5 })),
    SCARF = () => g3 || (g3 = CLOTH.drape([{ y: 1.575, x: 0.074, z: 0.078, c: -0.012, f: 0.03 }, { y: 1.57, x: 0.086, z: 0.092, c: -0.01, f: 0.05 }, { y: 1.535, x: 0.1, z: 0.108, c: -0.008, f: 0.06 }, { y: 1.49, x: 0.116, z: 0.122, c: -0.01, f: 0.05 }], { rows: 3, n: 40, k: [4, 7, 12], seed: 8, w: 5 }));
  // r: το χέρι με την αξίνα. Η λαβή βγαίνει από τη μεριά του αντίχειρα (+z του χεριού)
  // up: πόσο απέχει το χέρι από το συνηθισμένο πιάσιμο όταν στηρίζεται στο εργαλείο σαν σε μπαστούνι, με το σίδερο στο πάτωμα
  const GRIP = ["hand_r", -0.03, 0.083, 0.005, 0, 0, 0],
    poses = (up) => { const CANE = ["hand_r", -0.03, 0.083, -up, Math.PI, 0, 0]; return {
      // όρθιος, η αξίνα κρέμεται δίπλα του
      stand: { hd: [0.16, 0, 0.05], sp: [0.1, 0, 0], r: { p: [-0.34, 0.85, 0.2], d: [0.25, -0.1, 1], t: [0, 1, 0.1], c: 1, e: [-1, -0.2, -0.6] }, l: { p: [0.29, 0.8, 0.04], d: [-0.02, -1, 0.06], t: [-0.1, 0, 1], c: 0.45 }, at: { tool: CANE } },
      lean: { hip: [0, -0.05, -0.05], sp: [0.5, 0.1, -0.1], hd: [-0.05, 0, -0.34], r: { p: [-0.38, 0.85, 0.42], d: [0.2, -0.2, 1], t: [0, 1, 0.14], c: 1, e: [-1, 0.1, -0.5] }, l: { p: [0.3, 0.72, 0.26], d: [0, -1, 0.25], t: [-0.3, 0.1, 1], c: 0.3 }, fl: { p: [0.13, 0.095, 0.12] }, fr: { p: [-0.13, 0.095, -0.16] }, at: { tool: CANE } },
      reach: { hip: [0, -0.04, 0.05], sp: [0.28, 0.2, 0], hd: [0.02, 0, 0.16], r: { p: [-0.34, 0.86, -0.02], d: [0, -1, 0], t: [0.1, 0, 1], c: 1 }, l: { p: [0.16, 1.4, 0.82], d: [-0.06, 0.2, 1], t: [-0.8, 0.6, 0], c: 0.12, e: [0.5, -1, 0] }, fl: { p: [0.12, 0.095, 0.2] }, fr: { p: [-0.13, 0.11, -0.3], t: 0.35 }, at: { tool: GRIP } },
      // βήματα: η αξίνα με τα δύο χέρια μπροστά στο στήθος
      step1: { hip: [0.02, -0.05, 0], sp: [0.2, -0.16, 0.04], hd: [0.08, 0, -0.12], r: { p: [-0.15, 1.24, 0.3], d: [0.7, 0.3, 0.7], t: [-0.5, 0.85, 0.05], c: 1, e: [-0.9, -0.5, -0.2] }, l: { on: ["tool", 0, 0, -0.34], d: [-0.7, 0.7, 0], t: [0, 0, 1], c: 1, e: [0.9, -0.5, -0.2] }, fl: { p: [0.1, 0.1, 0.3], t: -0.16 }, fr: { p: [-0.11, 0.15, -0.3], t: 0.6 }, at: { tool: GRIP } },
      step2: { hip: [-0.02, -0.05, 0], sp: [0.24, 0.16, -0.06], hd: [0.04, 0, 0.2], r: { p: [-0.22, 1.42, 0.26], d: [0.7, 0.3, 0.7], t: [-0.6, 0.75, -0.2], c: 1, e: [-1, -0.3, -0.1] }, l: { on: ["tool", 0, 0, -0.34], d: [-0.7, 0.7, 0], t: [0, 0, 1], c: 1, e: [0.9, -0.5, -0.2] }, fr: { p: [-0.1, 0.1, 0.3], t: -0.16 }, fl: { p: [0.11, 0.15, -0.3], t: 0.6 }, at: { tool: GRIP } },
      // στο πλέγμα του ανελκυστήρα: χέρια ψηλά, δάχτυλα μέσα στο σύρμα, η αξίνα στην πλάτη
      climb: { hip: [0.02, 0.02, 0.04], sp: [-0.06, 0, 0.1], hd: [-0.1, 0, 0.3], r: { p: [-0.24, 1.92, 0.335], d: [0.1, 0.8, 0.5], t: [0.9, -0.1, 0], c: 0.6, e: [-0.9, -0.5, 0.1] }, l: { p: [0.27, 1.68, 0.335], d: [-0.05, 0.8, 0.5], t: [-0.9, 0, 0], c: 0.6, e: [0.9, -0.7, 0.1] }, fl: { p: [0.17, 0.4, 0.2], t: 0.1, k: [0.7, 0.2, 1] }, fr: { p: [-0.14, 0.1, 0.16], t: 0.5, k: [-0.5, 0, 1] }, at: { tool: ["spine_03", 0.1, -0.1, -0.21, 1.5, 0.42, 0] } },
      turn: { sp: [0.1, 0.5, 0.06], hr: [0, 0.2, 0], hd: [0.06, 1.05, 0.14], r: { p: [-0.32, 0.85, 0.3], d: [0.45, -0.1, 1], t: [0, 1, 0.1], c: 1, e: [-1, -0.2, -0.6] }, l: { p: [0.3, 0.84, -0.08], d: [0, -1, 0.05], t: [-0.1, 0, 1], c: 0.35 }, at: { tool: CANE } },
    }; },
    POSES = poses(0.5), SPADE = poses(0.24);
  const make = (i) => {
    i = ((i | 0) % 5 + 5) % 5;
    const A = BEING.body(spec(i)) || BEING.stub(1.8), gl = BEING.glow(0xffc070, 0.34);
    if (A.T) {
      A.all();
      // η λάμπα: μια λάμψη πάνω στο κράνος, μόνο αν την ανάψει η πίστα
      const hd = A.bones.Head, t = NPC.parts.BODY[WHO[i].b];
      gl.position.set(0, 1.832, 0.175).applyMatrix4(t.hat);
      const inv = A.wrap.children[0].children.find((o) => o.isSkinnedMesh).skeleton;
      gl.position.applyMatrix4(inv.boneInverses[inv.bones.indexOf(hd)]);
      hd.add(gl);
    } else (gl.position.set(0, 1.75, 0.15), A.g.add(gl));
    A.twin = () => make(i).pose("reach"); // για την οθόνη της ήττας: καθαρό αντίγραφο, όποια στάση κι αν έχει αυτός
    A.lamp = (v) => (gl.set(v), A);
    A.pose("stand");
    return A;
  };
  return { make, N: 5 };
})();

// ---- Το καναρίνι ----
// Κλουβί 13 × 21 εκατοστά. Το g είναι ο κρίκος: κρεμιέται από χέρι, ζώνη ή καρφί και μένει όρθιο. Το πουλί είναι ένα σχήμα με τέσσερα κόκαλα.
const CANARY = (() => {
  const { V, ss, n3, M4, cyl, ball, lathe } = BEING;
  const TAU = Math.PI * 2;
  const cage = () => {
    const B = BEING.bag(), br = (x, y, z, c) => c.multiplyScalar(0.5 + 0.8 * n3(x * 60, y * 60, z * 60)), BR = [0xb08a3e, 0.34, 0.9, 0],
      put = (g, m) => B.add(g, ...BR, m, br), N = 16, R = 0.062;
    // η αρχή είναι ο κρίκος· το πάτωμα στο −0,215
    put(new THREE.TorusGeometry(0.011, 0.0018, 6, 16), M4(0, -0.008, 0));
    put(lathe([[0, 0.006], [0.006, 0.004], [0.009, 0], [0.004, -0.004]], 10), M4(0, -0.024, 0));
    const pts = [[0.005, -0.026], [0.03, -0.034], [0.05, -0.052], [0.06, -0.078], [R, -0.1], [R, -0.2]];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, c = new THREE.CatmullRomCurve3(pts.map(([r, y]) => V(Math.cos(a) * r, y, Math.sin(a) * r)));
      put(new THREE.TubeGeometry(c, 9, 0.00105, 4), null);
    }
    [-0.1, -0.15, -0.198].forEach((y) => put(new THREE.TorusGeometry(R, 0.0016, 5, 30), M4(0, y, 0, Math.PI / 2)));
    put(lathe([[0.066, -0.196], [0.068, -0.2], [0.068, -0.213], [0.06, -0.217], [0, -0.217]], 30), null);
    put(lathe([[0, -0.2], [0.062, -0.2], [0.066, -0.196]], 30), null);
    B.add(cyl(0.0024, 0.0024, 0.122, 7), 0x6a4a2c, 0.8, 0, 0, M4(0, -0.158, 0, 0, 0, Math.PI / 2)); // κουρνιά
    B.add(lathe([[0.012, 0.011], [0.0125, 0.011], [0.0105, 0], [0, 0]], 12), 0xb9b4a6, 0.4, 0, 0, M4(0.036, -0.1985, 0.03)); // σπόροι
    return B.geo();
  };
  // Το πουλί: 11 εκατοστά, κοιτά στο +z, με αρχή τα πόδια του πάνω στην κουρνιά. Φτερά σαν κεραμίδια πάνω σε λείο σώμα.
  const bird = () => {
    const B = BEING.bag(), Y = 0xf0b416, P = { body: V(0, 0.026, 0), head: V(0, 0.05, 0.021) };
    const feather = (() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 0.05, 0.45, 0.5, 0.05, 0.45, 0, 0.1, 0.5, -0.28, 0.02, 0.85, 0.28, 0.02, 0.85, 0, 0, 1], 3));
      g.setIndex([0, 1, 3, 0, 3, 2, 1, 4, 3, 3, 5, 2, 4, 6, 3, 3, 6, 5]);
      g.computeVertexNormals();
      return g;
    })();
    const tone = (x, y, z, c) => { // πλάτη πιο πράσινη και σκούρα, στήθος πιο ανοιχτό
      const k = ss(0.018, 0.045, y - z * 0.5);
      c.r *= 1 - 0.3 * k; c.g *= 1.02 - 0.24 * k; c.b *= 1 + 0.8 * k;
      c.multiplyScalar(0.72 + 0.5 * n3(x * 260, y * 260, z * 260));
    };
    // σώμα και κεφάλι: ελλειψοειδή· πάνω τους στρώσεις από φτερά που δείχνουν πίσω
    const coat = (C, r, bone, rows, size, tilt) => {
      B.add(ball(1, 14, 10), Y, 0.85, 0, bone, M4(C.x, C.y, C.z, tilt, 0, 0, r), tone);
      const T = M4(C.x, C.y, C.z, tilt);
      for (let j = 0; j < rows; j++) {
        const u = (j + 0.7) / rows, z = 1 - 1.9 * u, q = Math.sqrt(Math.max(0, 1 - z * z)), n = Math.max(6, Math.round(13 * q));
        for (let i = 0; i < n; i++) {
          const a = ((i + (j % 2) * 0.5) / n) * TAU, p = V(Math.cos(a) * q * r[0], Math.sin(a) * q * r[1], z * r[2]),
            nn = V(p.x / r[0] ** 2, p.y / r[1] ** 2, p.z / r[2] ** 2).normalize(), d = V(0, 0, -1).addScaledVector(nn, nn.z).normalize();
          if (!(d.lengthSq() > 0.5)) continue;
          const X = V().crossVectors(nn, d).normalize();
          B.add(feather, Y, 0.8, 0, bone, T.clone().multiply(new THREE.Matrix4().makeBasis(X.multiplyScalar(size), nn.clone().multiplyScalar(size * 0.9), d.multiplyScalar(size * 1.5)).setPosition(p.multiplyScalar(0.985))), tone);
        }
      }
    };
    coat(P.body, [0.0165, 0.0175, 0.028], 1, 9, 0.0105, -0.62);
    coat(P.head, [0.0118, 0.0118, 0.0128], 2, 6, 0.0065, 0);
    // ράμφος, μάτια
    B.add(new THREE.ConeGeometry(0.0042, 0.0095, 8), 0xd8a58a, 0.45, 0, 2, M4(0, 0.0488, 0.0365, Math.PI / 2 + 0.12, 0, 0, [0.9, 1, 1]));
    [-1, 1].forEach((s) => (B.add(ball(0.0023, 9, 7), 0x050505, 0.08, 0, 2, M4(s * 0.0098, 0.0525, 0.027)), B.add(ball(0.0029, 9, 7), 0x7a6420, 0.7, 0, 2, M4(s * 0.0091, 0.0525, 0.0268, 0, 0, 0, [0.7, 1, 1]))));
    // φτερούγες: μακριά φτερά σε βεντάλια, δεμένα στον ώμο
    [-1, 1].forEach((s) => {
      for (let j = 0; j < 9; j++) B.add(feather, j > 4 ? 0x8f7a30 : 0xd8a820, 0.75, 0, s > 0 ? 3 : 4, M4(s * (0.0172 - j * 0.0003), 0.04 - j * 0.0022, 0.009 - j * 0.002, -0.5 - j * 0.015, Math.PI - s * 0.05, s * 1.25, [0.0115, 0.012, 0.027 + j * 0.0022]), (x, y, z, c) => c.multiplyScalar(0.42 + 0.3 * n3(x * 400, y * 400, z * 200) + 0.025 * j));
    });
    // ουρά
    for (let j = -2; j <= 2; j++) B.add(feather, 0xb8942a, 0.75, 0, 1, M4(j * 0.0022, 0.0125 - Math.abs(j) * 0.0006, -0.017, -0.56, Math.PI + j * 0.07, 0, [0.0075, 0.01, 0.041]), (x, y, z, c) => c.multiplyScalar(0.7));
    // πόδια
    [-1, 1].forEach((s) => {
      B.add(cyl(0.0009, 0.0011, 0.014, 5), 0xb98a78, 0.6, 0, 0, M4(s * 0.006, 0.006, 0.001));
      [-0.25, 0.05, 0.35].forEach((a) => B.add(cyl(0.0006, 0.0009, 0.0085, 4), 0xb98a78, 0.6, 0, 0, M4(s * 0.006 + a * 0.008, 0.0002, 0.0035, Math.PI / 2 + 0.3, a * 0.6, 0)));
    });
    return { geo: B.geo(), P };
  };
  const make = () => {
    const g = new THREE.Group(), look = { name: "bird", rim: [0.05, 0.035, 0.01], dust: [0, 0, 0, 0] };
    g.userData.dyn = true;
    const mk = () => {
        const m = new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, side: THREE.DoubleSide });
        m.onBeforeCompile = (sh) => {
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 pbr;\nvarying vec2 vPbr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPbr = pbr;");
          sh.fragmentShader = sh.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying vec2 vPbr;")
            .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vPbr.x;")
            .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vPbr.y;")
            // ζεστό φέγγος μέσα από τα ίδια του τα χρώματα
            .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = diffuseColor.rgb * emissive;");
        };
        m.customProgramCacheKey = () => "canary";
        return m;
      },
      G = bird(), cg = cage(), bm = mk(), cm = mk(), bones = [0, 1, 2, 3, 4].map(() => new THREE.Bone()),
      PV = [V(0, 0, 0), V(0, 0.018, 0), V(0, 0.042, 0.016), V(0.014, 0.038, 0.01), V(-0.014, 0.038, 0.01)];
    bones.forEach((b, i) => b.position.copy(PV[i]));
    bones[0].add(bones[1]);
    bones[1].position.sub(PV[0]);
    [2, 3, 4].forEach((i) => (bones[1].add(bones[i]), bones[i].position.sub(PV[1])));
    const sk = new THREE.Skeleton(bones, PV.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))),
      mesh = new THREE.SkinnedMesh(G.geo, bm), perch = new THREE.Group(), r0 = new THREE.Bone(),
      cs = new THREE.SkinnedMesh(cg, cm);
    perch.position.set(0, -0.1555, 0);
    perch.add(bones[0], mesh);
    mesh.bind(sk, new THREE.Matrix4());
    cs.add(r0);
    cs.bind(new THREE.Skeleton([r0], [new THREE.Matrix4()]), new THREE.Matrix4());
    mesh.frustumCulled = cs.frustumCulled = false;
    const halo = BEING.glow(0xffc255, 0.3);
    halo.position.set(0, -0.13, 0);
    g.add(cs, perch, halo);
    let want = 1, k = 1, t = Math.random() * 20, hop = 0, hopT = 0.6, side = 0, sideTo = 0, yaw = 0.5, yawTo = 0.5, sing = 0, flap = 0;
    const B0 = bones[1].position.clone(), set = () => {
      const fear = 1 - ss(0.25, 0.75, k), calm = ss(0.55, 0.95, k), h = Math.sin(Math.PI * Math.min(1, hop)), still = ss(0.3, 0.05, k);
      // φοβισμένο: φουσκώνει, χαμηλώνει, γυρίζει πλάτη και χώνει το κεφάλι κάτω από τη φτερούγα
      perch.position.set(side, -0.1555 + 0.018 * h, 0);
      perch.rotation.y = yaw;
      bones[1].position.set(B0.x, B0.y - 0.006 * fear, B0.z);
      bones[1].rotation.set(0.1 * fear + 0.05 * Math.sin(t * 2.2) * calm - 0.2 * sing, 0, 0);
      const b = 1 + 0.13 * fear + 0.012 * Math.sin(t * (3 + 4 * fear * (1 - still)));
      bones[1].scale.set(b, 1, b);
      const tw = fear < 0.5 ? 0.5 * Math.sin(Math.floor(t * 1.7) * 2.4) : 0;
      bones[2].rotation.set(-0.35 * sing + 0.75 * still, tw * (1 - still) + 2.15 * still, 0.5 * still);
      bones[2].position.y = PV[2].y - PV[1].y - 0.006 * still;
      const w = flap > 0 ? Math.abs(Math.sin(t * 34)) * flap : 0;
      bones[3].rotation.set(0, 0, 1.1 * w + 0.1 * fear);
      bones[4].rotation.set(0, 0, -1.1 * w - 0.1 * fear);
      bm.emissive.setRGB(0.5, 0.42, 0.28).multiplyScalar(0.06 + 0.9 * calm);
      cm.emissive.setRGB(0.3, 0.22, 0.1).multiplyScalar(0.5 * calm);
      halo.set(0.3 * calm);
    };
    const A = {
      g,
      get level() { return k; },
      // now: αμέσως, αλλιώς αλλάζει μέσα στο tick
      mood(v, now) {
        want = BEING.sat(v);
        if (now) (k = want), set();
        return A;
      },
      tick(dt) {
        t += dt;
        k += (want - k) * Math.min(1, dt * (want < k ? 5 : 1.6));
        sing = ss(0.7, 1, k) * (0.5 + 0.5 * Math.sin(t * 1.3)) * (0.6 + 0.4 * Math.sin(t * 27));
        if (k > 0.25 && (hopT -= dt) < 0) {
          hopT = k > 0.7 ? 0.9 + Math.random() * 1.8 : 0.35 + Math.random() * 0.5; // ανήσυχο: πηδά συχνά, από άκρη σε άκρη
          hop = 0.001;
          sideTo = (Math.random() - 0.5) * 0.05;
          yawTo = (Math.random() - 0.5) * 2.4 + (Math.random() < 0.3 ? Math.PI : 0);
          flap = k > 0.7 ? 0.5 : 1;
        }
        if (k < 0.2) (sideTo = 0), (yawTo = 2.6);
        hop = hop > 0 && hop < 1 ? hop + dt * 4.5 : 0;
        flap = Math.max(0, flap - dt * 3);
        side += (sideTo - side) * Math.min(1, dt * 9);
        yaw += (yawTo - yaw) * Math.min(1, dt * (k < 0.2 ? 3 : 10));
        set();
        return A;
      },
      dispose() {
        held === A && carry();
        g.parent && g.parent.remove(g);
        [G.geo, cg, bm, cm, halo.material].forEach((q) => q.dispose());
        [sk, cs.skeleton].forEach((q) => (q.dispose ? q.dispose() : q.boneTexture && q.boneTexture.dispose()));
      },
    };
    set();
    return A;
  };

  // ---- Στο χέρι του ήρωα ----
  // CANARY.carry(c): από εδώ και πέρα το κουβαλά στο αριστερό, ή στη ζώνη όταν τα χέρια είναι απασχολημένα. CANARY.carry(): το αφήνει.
  // Ο αγκώνας λυγίζει και το κλουβί κρέμεται μπροστά και έξω από το σώμα· πόσο έξω μετριέται μία φορά σε κάθε ρούχο, ώστε ούτε ρόμπα ούτε
  // ποδιά να το αγγίζει. Το περπάτημα του ήρωα δεν αλλάζει. Τρέχει αμέσως μετά το HUMAN.tick.
  let held = null, hooked = false, W = 1, wide = 0.3, sig = -1, look = 0, on = false, sx = 0, sz = 0, lx = 0, lz = 0;
  const SV = [], w0 = [0, 1, 2].map(() => new THREE.Quaternion()), pole = V(), ax = V(1, 0, 0), T = V(), P = V(), O = V(), qh = new THREE.Quaternion(), qp = new THREE.Quaternion(), m = new THREE.Matrix4(), v = V(), a1 = V(), a2 = V(), cur = V(),
    BN = ["upperarm_l", "lowerarm_l", "hand_l"].concat(["index", "middle", "ring", "pinky"].flatMap((f) => [1, 2, 3].map((i) => f + "_0" + i + "_l"))), base = {};
  const me = () => HUMAN.list.find((I) => I.bones && HUMAN.dbg.wrap.children.includes(I.root));
  // το πιο έξω σημείο του σώματος αριστερά, στο ύψος που κρέμεται το κλουβί, χωρίς το ίδιο το χέρι
  const girth = (I) => {
    let x = 0.16;
    const h = player.scale.y;
    HUMAN.dbg.wrap.traverse((o) => {
      if (!o.isSkinnedMesh || !o.visible || !o.geometry.attributes.skinIndex) return;
      const A = o.geometry.attributes, B = o.skeleton.bones.map((b) => /arm|hand|clavicle|index|middle|ring|pinky|thumb/.test(b.name)), n = A.position.count;
      for (let i = 0; i < n; i += 4) {
        if (B[A.skinIndex.getX(i)] && A.skinWeight.getX(i) > 0.5) continue;
        o.boneTransform(i, v);
        player.worldToLocal(o.localToWorld(v));
        if (v.y > 0.55 && v.y < 1.1 && v.z > -0.05 && v.x > x && v.x < 0.6) x = v.x;
      }
    });
    return x * h;
  };
  const after = (dt) => {
    const I = held && me();
    if (!I || !held.g.parent) return;
    const B = I.bones, k = player.scale.y;
    let c = 0;
    player.updateMatrixWorld(true);
    if (--look < 0) {
      // άλλαξε ρούχα; (δύο φορές το δευτερόλεπτο)
      look = 30;
      HUMAN.dbg.wrap.traverse((o) => o.isSkinnedMesh && o.visible && (c = (c * 31 + o.id) % 1e9));
      if (c !== sig) (sig = c), (wide = girth(I));
    }
    const busy = climb || cPipe || (typeof QUAD !== "undefined" && QUAD.w > 0.3) || atk > 0 || (typeof POW !== "undefined" && POW.on && /leap|throw/.test(POW.on));
    W += ((busy ? 0 : 1) - W) * Math.min(1, dt * 7);
    player.getWorldQuaternion(qp);
    B.upperarm_l.getWorldPosition(O);
    // το χέρι: κάτω και μπροστά από τον ώμο, έξω από το πιο φαρδύ σημείο
    player.worldToLocal(P.copy(O));
    T.set(Math.max(P.x + 0.06, wide / k + 0.1), P.y - 0.36, P.z + 0.27);
    player.localToWorld(T);
    if (W > 0.01) {
      for (let i = 0; i < BN.length; i++) {
        const b = B[BN[i]], q = SV[i] || (SV[i] = { b: null, q: new THREE.Quaternion() });
        q.b = b || null;
        b && q.q.copy(b.quaternion);
      }
      on = true;
      for (let i = 0; i < 3; i++) w0[i].copy(SV[i].q);
      BEING.reach2(B.upperarm_l, B.lowerarm_l, B.hand_l, T, pole.set(0.5, -1, -0.5).applyQuaternion(qp));
      a1.set(-0.15, -0.35, 1).normalize().applyQuaternion(qp);
      a2.set(-0.25, 1, 0.3).applyQuaternion(qp);
      a2.addScaledVector(a1, -a2.dot(a1)).normalize();
      BEING.facing(B.hand_l, qh.setFromRotationMatrix(m.makeBasis(v.crossVectors(a1, a2), a1, a2)));
      for (let i = 0; i < 3; i++) SV[i].b.quaternion.copy(w0[i].slerp(SV[i].b.quaternion, W));
      for (let i = 3; i < BN.length; i++) if (SV[i].b) SV[i].b.quaternion.copy(base[i] || (base[i] = SV[i].q.clone())).multiply(qh.setFromAxisAngle(ax, (i % 3 === 0 ? 0.9 : 1.15) * W));
      B.upperarm_l.updateMatrixWorld(true);
    }
    // ο κρίκος μέσα στη χούφτα, ή στη ζώνη
    B.hand_l.localToWorld(P.set(0.03, 0.09, 0));
    B.pelvis.getWorldPosition(O);
    player.worldToLocal(O);
    O.set(wide / k + 0.085, O.y + 0.06, O.z - 0.06);
    player.localToWorld(O);
    cur.lerpVectors(O, P, W);
    // μικρή αιώρηση από την ταχύτητα· το κλουβί μένει όρθιο
    if (dt > 0) {
      const vx = Math.max(-4, Math.min(4, (cur.x - lx) / dt)), vz = Math.max(-4, Math.min(4, (cur.z - lz) / dt));
      sx += (vz * 0.05 - sx) * Math.min(1, dt * 3);
      sz += (-vx * 0.05 - sz) * Math.min(1, dt * 3);
    }
    lx = cur.x; lz = cur.z;
    held.g.parent.worldToLocal(held.g.position.copy(cur));
    held.g.rotation.set(sx, player.rotation.y, sz);
    held.g.scale.setScalar(k);
  };
  const before = () => {
    if (!on) return;
    on = false;
    for (const q of SV) q.b && q.b.quaternion.copy(q.q);
  };
  const carry = (c) => {
    held = c || null;
    sig = -1;
    look = 0;
    if (c && !c.g.parent) scene.add(c.g);
    if (!hooked && typeof HUMAN !== "undefined" && HUMAN.tick) {
      hooked = true;
      const t0 = HUMAN.tick;
      HUMAN.tick = function (dt, moving) {
        before();
        t0.call(HUMAN, dt, moving);
        after(dt);
      };
    }
    return c;
  };
  return { make, carry, get held() { return held; } };
})();

// ---- Οι επιβάτες ----
// Λεία πρόσωπα: ούτε μάτια ούτε στόμα. Παλιά χειμωνιάτικα ρούχα, ο καθένας με δική του σιλουέτα.
const RIDER = (() => {
  const { V, ss, n3, M4, cyl, ball, box, lathe, lin } = BEING,
    LOOK = { name: "rider", rim: [0.022, 0.028, 0.038], dust: [0.2, 0.22, 0.25, 0.6], top: 1, grime: 0.6, vein: 1, fade: [0.93, 1, 1.07, 0.58] };
  const WHO = [
    { b: "neos", tall: 1.75, coat: 0x33363b, pants: 0x23252a, boots: 0x14110f, st: 5, hat: "cap", c: 0x3a352d, scarf: 0x4a302b, skin: [0.62, 0.5, 0.42] },
    { b: "gynaika", tall: 1.63, coat: 0x3a2430, pants: 0x241a20, boots: 0x15100f, st: 5, hat: "kerchief", c: 0x54302e, skirt: [0x2b2024, 0.34], skin: [0.66, 0.54, 0.47] },
    { b: "geros", tall: 1.7, coat: 0x2d2a26, pants: 0x1f1d1b, boots: 0x12100e, st: 5, hat: "fur", c: 0x3b322a, skirt: [0x2d2a26, 0.52], skin: [0.58, 0.48, 0.42] },
    { b: "neos", tall: 1.79, coat: 0x434436, pants: 0x35372c, boots: 0x0f0d0c, st: 5, hat: "army", c: 0x3c3d30, skirt: [0x434436, 0.46], belt: 0x2a1a10, skin: [0.6, 0.49, 0.42] },
    { b: "gynaika", tall: 1.66, coat: 0x46503f, pants: 0x241f1c, boots: 0x1a1210, st: 6, hat: "", hair: { c: 0x35302d, st: "ponytail01" }, skirt: [0x2c2f38, 0.36], skin: [0.68, 0.56, 0.49] },
    { b: "geros", tall: 1.76, coat: 0x23262e, pants: 0x1c1d22, boots: 0x0e0c0c, st: 5, hat: "fedora", c: 0x1d1e22, scarf: 0x6a675c, skirt: [0x23262e, 0.55], skin: [0.62, 0.52, 0.45] },
    { b: "gynaika", tall: 1.56, coat: 0x2a2620, pants: 0x1d1a18, boots: 0x12100e, st: 5, hat: "shawl", c: 0x4a4650, skirt: [0x201d1f, 0.3], skin: [0.6, 0.52, 0.47] },
    { b: "neos", tall: 1.83, coat: 0x4a3a26, pants: 0x2a2d33, boots: 0x1b1410, st: 4, hat: "beanie", c: 0x2b3a44, skin: [0.57, 0.45, 0.37] },
  ];
  const SH = {}, once = (k, f) => SH[k] || (SH[k] = f());
  const skirtGeo = (hem, wide) => once("skirt" + hem + wide, () => CLOTH.drape([
    { y: 1.075, x: 0.186, z: 0.164, c: -0.012 },
    { y: 1.02, x: 0.2, z: 0.18, c: -0.012, f: 0.008 },
    { y: 0.92, x: 0.222, z: 0.196, c: -0.014, f: 0.02 },
    { y: 0.74, x: 0.232 + 0.02 * wide, z: 0.2 + 0.03 * wide, c: -0.012, f: 0.035 },
    { y: BEING.mix(0.74, hem, 0.5), x: 0.242 + 0.045 * wide, z: 0.206 + 0.055 * wide, c: -0.014, f: 0.05 },
    { y: hem, x: 0.25 + 0.07 * wide, z: 0.212 + 0.08 * wide, c: -0.018, f: 0.06 },
  ], { rows: 2, n: 46, k: [5, 9, 15], seed: 5 + wide, w: 11 }));
  const onHead = (lo, hi) => (x, y) => { const k = ss(lo, hi, y); return [["Head", k], ["neck_01", (1 - k) * 0.4], ["spine_03", (1 - k) * 0.6]]; };
  const scarfGeo = () => once("scarf", () => CLOTH.drape([{ y: 1.6, x: 0.07, z: 0.074, c: -0.008 }, { y: 1.603, x: 0.088, z: 0.094, c: -0.006, f: 0.03 }, { y: 1.56, x: 0.1, z: 0.108, c: -0.006, f: 0.05 }, { y: 1.515, x: 0.104, z: 0.114, c: -0.008, f: 0.05 }, { y: 1.48, x: 0.118, z: 0.122, c: -0.012, f: 0.04 }], { rows: 3, n: 40, k: [3, 7, 12], seed: 2, w: 6 }));
  // γυριστός γιακάς παλτού
  const collarGeo = () => once("collar", () => CLOTH.drape([{ y: 1.55, x: 0.072, z: 0.078, c: -0.016, open: 0.1 }, { y: 1.576, x: 0.082, z: 0.09, c: -0.018, open: 0.14 }, { y: 1.57, x: 0.094, z: 0.102, c: -0.018, open: 0.2, f: 0.01 }, { y: 1.53, x: 0.114, z: 0.116, c: -0.016, open: 0.34, f: 0.015 }, { y: 1.487, x: 0.142, z: 0.134, c: -0.016, open: 0.5, f: 0.015 }], { rows: 3, n: 44, seed: 6, w: 5 }));
  const beanieGeo = () => once("beanie", () => CLOTH.drape([{ y: 1.866, x: 0.012, z: 0.014, c: -0.022 }, { y: 1.858, x: 0.05, z: 0.062, c: -0.02 }, { y: 1.828, x: 0.09, z: 0.11, c: -0.014, f: 0.012 }, { y: 1.782, x: 0.101, z: 0.121, c: -0.008, f: 0.01 }, { y: 1.768, x: 0.108, z: 0.13, c: -0.007 }, { y: 1.727, x: 0.106, z: 0.128, c: -0.008 }, { y: 1.724, x: 0.095, z: 0.114, c: -0.008 }], { rows: 3, n: 40, k: [7, 12, 19], w: 8 }));
  // μαντίλι δεμένο κάτω από το πηγούνι, ή σάλι που πέφτει και στους ώμους
  const wrapGeo = (shawl) => once("wrap" + shawl, () => CLOTH.drape([
    { y: 1.85, x: 0.016, z: 0.02, c: -0.03 },
    { y: 1.84, x: 0.06, z: 0.072, c: -0.026, f: 0.008 },
    { y: 1.806, x: 0.092, z: 0.115, c: -0.014, open: 0.02, f: 0.012 },
    { y: 1.788, x: 0.099, z: 0.123, c: -0.011, open: 0.42, f: 0.012 },
    { y: 1.73, x: 0.105, z: 0.13, c: -0.012, open: 0.68, f: 0.014 },
    { y: 1.66, x: 0.1, z: 0.123, c: -0.01, open: 0.72, f: 0.02 },
    { y: 1.605, x: 0.092, z: 0.115, c: -0.004, open: 0.5, f: 0.03 },
    { y: 1.585, x: 0.09, z: 0.114, c: -0.002, open: 0.05, f: 0.04 },
    { y: 1.56, x: 0.088, z: 0.108, c: 0, open: 0, f: 0.05 },
  ].concat(shawl ? [{ y: 1.5, x: 0.18, z: 0.14, c: -0.01, f: 0.05 }, { y: 1.43, x: 0.262, z: 0.178, c: -0.014, f: 0.05 }, { y: 1.3, x: 0.3, z: 0.2, c: -0.014, f: 0.07 }, { y: 1.16, x: 0.312, z: 0.21, c: -0.012, f: 0.09 }] : [{ y: 1.52, x: 0.1, z: 0.112, c: -0.006, f: 0.05 }, { y: 1.49, x: 0.122, z: 0.126, c: -0.012, f: 0.05 }]), { rows: 2, n: 48, k: [5, 9, 14], seed: shawl ? 7 : 3, w: 9 }));
  const spec = (i) => {
    const w = WHO[i];
    return {
      key: "rider" + i, kind: "rider", b: w.b, tall: w.tall, look: LOOK, poses: w.skirt ? ROBED : POSES, smooth: true, hem: w.skirt ? w.skirt[1] + 0.16 : 0,
      wear: { style: w.st, coat: w.coat, pants: w.pants, boots: w.boots, fabric: { coat: "wool" } },
      hair: w.hair,
      hang: (H) => {
        const L = [], waist = (x, y) => [["pelvis", 0.6], ["spine_01", 0.4]];
        if (w.skirt) L.push({ geo: skirtGeo(w.skirt[1], w.b === "gynaika" ? 1 : 0), color: w.skirt[0], w: BEING.legs(1.0, 0.86, 0.97, 0.9), fit: BEING.snug(H, w.b === "gynaika" ? 0.022 : 0.014) });
        if (w.belt) L.push({ geo: once("belt", () => CLOTH.drape([{ y: 1.1, x: 0.19, z: 0.166, c: -0.012 }, { y: 1.07, x: 0.197, z: 0.173, c: -0.012 }, { y: 1.04, x: 0.197, z: 0.174, c: -0.012 }], { rows: 1, n: 40 })), color: w.belt, w: waist, fit: BEING.snug(H, 0.018) });
        if (w.skirt && !w.scarf && !/shawl|kerchief/.test(w.hat) && w.hat) L.push({ geo: collarGeo(), color: w.coat, w: onHead(1.6, 1.75), fit: H.hat });
        if (w.scarf) L.push({ geo: scarfGeo(), color: w.scarf, w: onHead(1.56, 1.64), fit: H.hat });
        if (w.hat === "beanie") L.push({ geo: beanieGeo(), color: w.c, w: () => [["Head", 1]], fit: H.hat });
        if (w.hat === "kerchief" || w.hat === "shawl") L.push({ geo: wrapGeo(w.hat === "shawl" ? 1 : 0), color: w.c, w: onHead(1.5, 1.6), fit: H.hat });
        return L;
      },
      skin: (H) => {
        const e = H.eye;
        return (k, x, y, z, c) => {
          const far = Math.abs(x) > 0.3 ? 1 : 0, ax = Math.abs(x), fr = z > e[2] - 0.06 ? 1 - far : 0,
            s = Math.exp(-(((ax - 0.031) / 0.019) ** 2) - ((y - e[1]) / 0.015) ** 2) * fr, ch = Math.exp(-(((ax - 0.045) / 0.02) ** 2) - ((y - e[1] + 0.045) / 0.022) ** 2) * fr,
            neck = ss(e[1] - 0.105, e[1] - 0.16, y) * (1 - far);
          // κρύο γκριζόλευκο, λίγο διαφορετικό στον καθένα· σκιές σαν κλειστά βλέφαρα και ένα στόμα πατημένο κάτω από το δέρμα
          const g = (w.skin[0] + w.skin[1] + w.skin[2]) / 3, lid = Math.exp(-(((ax - 0.031) / 0.021) ** 2) - ((y - e[1] + 0.002) / 0.013) ** 2) * fr,
            mouth = Math.exp(-((x / 0.021) ** 4) - ((y - e[1] + 0.071) / 0.0085) ** 2) * fr;
          c.setRGB(g * 1.05, g * 1.08, g * 1.09).convertSRGBToLinear().multiplyScalar(0.66 * (1 - 0.3 * s) * (1 - 0.62 * lid) * (1 - 0.34 * ch) * (1 - 0.62 * mouth) * (1 - 0.55 * neck) * (1 - 0.15 * far));
          return 0.52;
        };
      },
      hard: (B, H) => {
        const hd = H.id("Head"), sp = H.id("spine_03"), felt = (x, y, z, c) => c.multiplyScalar(0.72 + 0.5 * n3(x * 70, y * 70, z * 70));
        B.base = H.hat;
        if (w.hat === "cap") {
          B.add(lathe([[0, 0.078], [0.05, 0.075], [0.096, 0.06], [0.121, 0.034], [0.122, 0.012], [0.108, -0.006], [0.103, -0.03], [0.097, -0.031]], 26), w.c, 0.95, 0, hd, M4(0, 1.768, -0.01, 0.1, 0, 0, [1, 1, 1.17]), felt);
          B.add(cyl(0.105, 0.108, 0.007, 24), 0x241f1a, 0.9, 0, hd, M4(0, 1.752, 0.05, 0.26, 0, 0, [0.88, 1, 0.92]), felt);
        } else if (w.hat === "army") {
          B.add(cyl(0.104, 0.102, 0.05, 28), w.c, 0.95, 0, hd, M4(0, 1.79, -0.008, 0.06, 0, 0, [1, 1, 1.18]), felt);
          B.add(lathe([[0, 0.066], [0.09, 0.064], [0.132, 0.054], [0.136, 0.048], [0.103, 0.02]], 30), w.c, 0.95, 0, hd, M4(0, 1.79, -0.008, 0.06, 0, 0, [1, 1, 1.12]), felt);
          B.add(cyl(0.107, 0.11, 0.006, 26), 0x0c0b0a, 0.75, 0, hd, M4(0, 1.768, 0.05, 0.34, 0, 0, [0.92, 1, 0.94]));
          B.add(cyl(0.1055, 0.1055, 0.012, 28), 0x1c150e, 0.6, 0, hd, M4(0, 1.776, -0.008, 0.06, 0, 0, [1, 1, 1.18]));
        } else if (w.hat === "fedora") {
          B.add(lathe([[0, 0.108], [0.034, 0.113], [0.07, 0.11], [0.09, 0.09], [0.1, 0.04], [0.104, 0], [0.135, -0.005], [0.166, 0.004], [0.167, 0.001], [0.135, -0.009], [0.1, -0.006]], 30), w.c, 0.95, 0, hd, M4(0, 1.768, -0.004, 0.1, 0, 0, [0.99, 1, 1.15]), felt);
          B.add(cyl(0.1035, 0.106, 0.026, 30, true), 0x0e0d0f, 0.7, 0, hd, M4(0, 1.785, -0.004, 0.1, 0, 0, [0.995, 1, 1.155]));
        } else if (w.hat === "fur") {
          // αστραχάν: χαμηλός κύλινδρος με σγουρό μαλλί, σκαμμένο πάνω στο ίδιο σχήμα
          const g = lathe([[0, 0.088], [0.03, 0.09], [0.062, 0.096], [0.088, 0.096], [0.106, 0.082], [0.113, 0.062], [0.115, 0.04], [0.115, 0.018], [0.114, -0.004], [0.111, -0.02], [0.1, -0.024]], 44), p = g.attributes.position, q = g.attributes.normal,
            curl = (x, y, z) => Math.abs(Math.sin(70 * x + 5 * n3(x * 40, y * 40, z * 40)) * Math.sin(75 * y + 5 * n3(z * 40, x * 40, y * 40)) * 0.6 + Math.sin(72 * z + 4 * n3(y * 40, z * 40, x * 40)) * 0.5);
          for (let j = 0; j < p.count; j++) { const k = 0.008 * curl(p.getX(j), p.getY(j), p.getZ(j)); p.setXYZ(j, p.getX(j) + q.getX(j) * k, p.getY(j) + q.getY(j) * k, p.getZ(j) + q.getZ(j) * k); }
          g.computeVertexNormals();
          B.add(g, w.c, 1, 0, hd, M4(0, 1.768, -0.008, 0.06, 0, 0, [1, 1, 1.16]), (x, y, z, c) => c.multiplyScalar(0.45 + 0.9 * n3(x * 130, y * 130, z * 130)));
        }
        B.base = null;
        if (w.skirt && w.b !== "gynaika") {
          // κουμπιά του παλτού
          const f = (y) => H.T.front(H.T.coat, 0.045 * H.t, y * H.t);
          [1.34, 1.25, 1.16].forEach((y) => [-1, 1].forEach((s) => B.add(ball(0.0095, 8, 6), i === 3 ? 0x8a7440 : 0x17130f, 0.45, i === 3 ? 0.8 : 0, sp, M4(s * 0.045 * H.t, y * H.t, f(y) + 0.003, 0, 0, 0, [1, 1, 0.5]))));
        }
      },
    };
  };
  const LAP = (x, y, z) => ({ r: { p: [-x, y, z], d: [0.25, -0.16, 1], t: [1, 0, -0.25], c: 0.18, e: [-0.7, -0.5, -0.5] }, l: { p: [x, y, z], d: [-0.25, -0.16, 1], t: [-1, 0, -0.25], c: 0.18, e: [0.7, -0.5, -0.5] } }),
    FEET = { fl: { p: [0.12, 0.095, 0.36], k: [0.1, 0.4, 1] }, fr: { p: [-0.12, 0.095, 0.36], k: [-0.1, 0.4, 1] } },
    // k: πόσο πιο ψηλά ακουμπούν τα χέρια, πάνω από φούστα ή παλτό
    poses = (k) => ({
      sit: Object.assign({ flat: k ? 0.54 : 1, hip: [0, -0.405, -0.02], hr: [-0.06, 0, 0], sp: [0.1, 0, 0], hd: [0.16, 0, 0] }, LAP(0.105, 0.69 + k, 0.3 - k * 0.6), FEET),
      // το κεφάλι γυρισμένο εκεί που δεν γυρίζει άνθρωπος που κάθεται ήσυχος
      sitTurn: Object.assign({ flat: k ? 0.54 : 1, hip: [0, -0.405, -0.02], hr: [-0.06, 0, 0], sp: [0.06, 0.3, 0], hd: [0.02, 1.15, 0.16] }, LAP(0.105, 0.69 + k, 0.3 - k * 0.6), FEET),
      stand: { sp: [0.04, 0, 0], hd: [0.1, 0, 0], r: { p: [-0.28, 0.8, 0.05], d: [0.02, -1, 0.06], t: [0.1, 0, 1], c: 0.3 }, l: { p: [0.28, 0.8, 0.05], d: [-0.02, -1, 0.06], t: [-0.1, 0, 1], c: 0.3 } },
      lean: { hip: [0, -0.03, -0.05], sp: [0.55, 0, 0.1], hd: [0.06, 0, 0.3], r: { p: [-0.27, 0.74, 0.3], d: [0, -1, 0.2], t: [0.2, 0, 1], c: 0.3 }, l: { p: [0.3, 0.72, 0.26], d: [0, -1, 0.2], t: [-0.2, 0, 1], c: 0.3 }, fl: { p: [0.11, 0.095, 0.08] }, fr: { p: [-0.11, 0.095, -0.1] } },
      reach: { hip: [0, -0.03, 0.04], sp: [0.26, 0.12, 0], hd: [0.04, 0, -0.16], r: { p: [-0.13, 1.38, 0.82], d: [0.08, 0.12, 1], t: [0.8, 0.6, 0], c: 0.14, e: [-0.4, -1, 0] }, l: { p: [0.18, 1.24, 0.72], d: [-0.1, 0.1, 1], t: [-0.7, 0.7, 0], c: 0.2, e: [0.8, -0.7, 0] }, fl: { p: [0.11, 0.095, 0.16] }, fr: { p: [-0.11, 0.11, -0.2], t: 0.3 } },
      walk: { sp: [0.06, 0, 0], hd: [0.08, 0, 0], r: { p: [-0.28, 0.8, 0.02], d: [0.02, -1, 0.06], t: [0.1, 0, 1], c: 0.3 }, l: { p: [0.28, 0.8, 0.06], d: [-0.02, -1, 0.06], t: [-0.1, 0, 1], c: 0.3 }, fl: { p: [0.1, 0.1, k ? 0.06 : 0.22], t: k ? 0 : -0.1 }, fr: { p: [-0.1, k ? 0.1 : 0.13, k ? -0.06 : -0.22], t: k ? 0.1 : 0.5 } },
    }),
    POSES = poses(0), ROBED = poses(0.018);
  const make = (i) => {
    i = ((i | 0) % 8 + 8) % 8;
    const A = BEING.body(spec(i)) || BEING.stub(1.7);
    let sp = 0.9, t = 0, w = 0;
    const part = !WHO[i].skirt ? 1 : WHO[i].b === "gynaika" ? 0.34 : 0.5;
    if (A.T) {
      A.all();
      const C = A.clip("Walk_Loop", /^(neck|Head|clavicle|upperarm|lowerarm|hand)/);
      A.over = (dt, cur, pc) => {
        w = Math.max(0, Math.min(1, w + (A.name === "walk" ? dt : -dt) * 5));
        if (!w) return;
        // με φούστα ή μακρύ παλτό τα βήματα είναι μισά και πιο πυκνά, αλλιώς το μπροστινό πόδι σηκώνει το ύφασμα
        t += (dt * (sp / (1.4 * (WHO[i].tall / 1.81)))) / part;
        C.at(t, w * part, cur, pc);
      };
    }
    A.twin = () => make(i).pose("reach");
    A.speed = (v) => ((sp = v), A); // μ/δ για το walk
    A.pose("sit");
    return A;
  };
  return { make, N: 8 };
})();

// ---- Ο ελεγκτής ----
// 2,25 μ. Παλτό ως τη γάμπα, πηλήκιο που του κρύβει τα μάτια, φανάρι στο αριστερό, διατρητικό στο δεξί.
const CONDUCTOR = (() => {
  const { V, ss, n3, M4, cyl, ball, box, lathe, lin } = BEING,
    LOOK = { name: "conductor", rim: [0.03, 0.036, 0.05], dust: [0.26, 0.29, 0.34, 0.35], grey: [0.9, 1, 1.08, 0.94], fade: [0.95, 1, 1.06, 0.45] },
    NAVY = 0x171b26, TALL = 2.25;
  const brass = (x, y, z, c) => c.multiplyScalar(0.5 + 0.8 * n3(x * 50, y * 50, z * 50));
  const spec = () => ({
    key: "conductor", kind: "conductor", hem: 0.5, b: "geros", tall: TALL, wide: 0.86, look: LOOK, poses: POSES, tools: [["lamp", "hand_l"], ["punch", "hand_r"]],
    wear: { style: 5, coat: NAVY, pants: 0x0f1118, boots: 0x0b0a0a, fabric: { coat: "wool" } },
    hang: (H) => [
      { geo: CLOTH.drape([{ y: 1.085, x: 0.186, z: 0.164, c: -0.012, open: 0 }, { y: 1.02, x: 0.2, z: 0.18, c: -0.012, f: 0.01 }, { y: 0.9, x: 0.222, z: 0.204, c: -0.014, f: 0.025 }, { y: 0.7, x: 0.246, z: 0.232, c: -0.014, open: 0.05, f: 0.045 }, { y: 0.5, x: 0.272, z: 0.262, c: -0.016, open: 0.14, f: 0.06 }, { y: 0.27, x: 0.3, z: 0.296, c: -0.022, open: 0.24, f: 0.075 }], { rows: 4, n: 72, k: [5, 9, 15], seed: 11, w: 12 }), color: NAVY, w: BEING.legs(1.0, 0.8, 0.94, 0.8), fit: BEING.snug(H, 0.012) },
      { geo: CLOTH.drape([{ y: 1.1, x: 0.19, z: 0.166, c: -0.012 }, { y: 1.07, x: 0.197, z: 0.173, c: -0.012 }, { y: 1.04, x: 0.197, z: 0.174, c: -0.012 }], { rows: 1, n: 40 }), color: 0x0d0a08, w: () => [["pelvis", 0.6], ["spine_01", 0.4]], fit: BEING.snug(H, 0.018) },
      // γιακάς σηκωμένος ως τα αυτιά
      { geo: CLOTH.drape([{ y: 1.645, x: 0.102, z: 0.116, c: -0.022, open: 0.5 }, { y: 1.65, x: 0.11, z: 0.124, c: -0.022, open: 0.46 }, { y: 1.6, x: 0.106, z: 0.118, c: -0.016, open: 0.34, f: 0.01 }, { y: 1.54, x: 0.104, z: 0.114, c: -0.01, open: 0.2, f: 0.015 }, { y: 1.49, x: 0.126, z: 0.126, c: -0.012, open: 0.06, f: 0.02 }], { rows: 3, n: 44, seed: 4, w: 5 }), color: 0x11141d, w: (x, y) => { const k = ss(1.52, 1.64, y) * 0.35; return [["neck_01", 0.35], ["Head", k], ["spine_03", 0.65 - k]]; }, fit: H.hat },
    ],
    cull: [0.07, -9],
    // χλωμό, ρουφηγμένο· από τα φρύδια και πάνω μόνο σκιά
    skin: (H) => {
      const e = H.eye, glove = lin(0x14110f);
      return (k, x, y, z, c) => {
        if (Math.abs(x) > 0.5 * H.t) return c.copy(glove).multiplyScalar(0.6 + 0.8 * n3(x * 45, y * 45, z * 45)), 0.6;
        // η σκιά του γείσου φτάνει ως τη μύτη· κάτω από το σαγόνι ξανασκοτεινιάζει μέσα στον γιακά
        const dark = ss(e[1] - 0.064, e[1] - 0.03, y), under = ss(e[1] - 0.108, e[1] - 0.14, y), lip = Math.exp(-((x / 0.026) ** 4) - ((y - e[1] + 0.068) / 0.006) ** 2);
        c.setRGB(0.25, 0.28, 0.3).multiplyScalar((1 - 0.985 * dark) * (1 - 0.86 * under) * (1 - 0.35 * lip) * (0.85 + 0.3 * n3(x * 40, y * 40, z * 40)));
        return 0.7;
      };
    },
    shape: (g, H) => {
      const P = (g.attributes.position = g.attributes.position.clone()), e = H.eye;
      for (let k = 0; k < P.count; k++) {
        const x = P.getX(k), y = P.getY(k), z = P.getZ(k), ax = Math.abs(x);
        if (y < e[1] - 0.15 || ax > 0.1) continue;
        const c = Math.exp(-(((ax - 0.05) / 0.022) ** 2) - ((y - e[1] + 0.06) / 0.03) ** 2 - ((z - e[2] + 0.03) / 0.04) ** 2), d = ss(e[1] - 0.045, e[1] - 0.12, y) * (z > e[2] - 0.08 ? 1 : 0);
        P.setXYZ(k, x - Math.sign(x) * c * 0.015 - x * 0.14 * d, y - 0.016 * d, z - c * 0.01 + 0.004 * d); // μακρύ, στενό σαγόνι
      }
      return g;
    },
    hard: (B, H) => {
      const hd = H.id("Head"), sp = H.id("spine_03"), pv = H.id("pelvis"), lp = H.id("lamp"), pu = H.id("punch"), f = H.T.girth(H.T.coat, 1.07 * H.t),
        felt = (x, y, z, c) => c.multiplyScalar(0.75 + 0.45 * n3(x * 70, y * 70, z * 70)), BR = [0x8a7038, 0.36, 0.9];
      B.base = H.hat;
      // πηλήκιο: ψηλό μέτωπο, γείσο χαμηλά μπροστά στα μάτια
      B.add(cyl(0.106, 0.103, 0.056, 30), 0x12151e, 0.95, 0, hd, M4(0, 1.768, -0.006, 0.12, 0, 0, [1, 1, 1.18]), felt);
      B.add(lathe([[0, 0.09], [0.09, 0.088], [0.14, 0.072], [0.145, 0.064], [0.105, 0.024]], 32), 0x12151e, 0.95, 0, hd, M4(0, 1.768, -0.006, 0.12, 0, 0, [1, 1, 1.12]), felt);
      B.add(cyl(0.108, 0.113, 0.006, 28), 0x050505, 0.8, 0, hd, M4(0, 1.727, 0.056, 0.42, 0, 0, [0.93, 1, 0.98]));
      B.add(cyl(0.1075, 0.1075, 0.013, 30), 0x3a0d10, 0.7, 0, hd, M4(0, 1.752, -0.004, 0.12, 0, 0, [1, 1, 1.18]));
      B.add(cyl(0.013, 0.013, 0.006, 14), ...BR, hd, M4(0, 1.786, 0.121, Math.PI / 2 - 0.1), brass);
      B.base = null;
      // δύο σειρές κουμπιά, αγκράφα, τσάντα εισιτηρίων
      const fr = (x, y) => H.T.front(H.T.coat, x * H.t, y * H.t);
      [1.37, 1.29, 1.21, 1.13].forEach((y) => [-1, 1].forEach((s) => B.add(ball(0.0105, 10, 7), ...BR, sp, M4(s * 0.052 * H.t, y * H.t, fr(0.052, y) + 0.004, 0, 0, 0, [1, 1, 0.55]), brass)));
      B.add(box(0.052, 0.044, 0.01), ...BR, pv, M4(0, 1.07 * H.t, f[2] + 0.028), brass);
      B.add(box(0.05, 0.12, 0.15), 0x21150d, 0.6, 0, pv, M4(-f[0] - 0.05, 0.99 * H.t, 0.0, 0, 0, 0.08), felt);
      // φανάρι: το (0, 0, 0) είναι η λαβή, το σώμα κρέμεται στο −y
      const I = [0x23262b, 0.5, 0.7], put = (g, m) => B.add(g, ...I, lp, m, brass);
      put(new THREE.TorusGeometry(0.058, 0.0035, 6, 18, Math.PI), M4(0, -0.058, 0, 0, 0, 0, [1, 1, 1]));
      B.add(cyl(0.007, 0.007, 0.055, 8), 0x2b1a0e, 0.7, 0, lp, M4(0, 0, 0, 0, 0, Math.PI / 2));
      put(lathe([[0.012, 0.03], [0.02, 0.028], [0.022, 0.01], [0.05, 0], [0.06, -0.012], [0.058, -0.016], [0, -0.016]], 20), M4(0, -0.078, 0));
      put(lathe([[0, 0.012], [0.05, 0.012], [0.058, 0.004], [0.062, -0.02], [0.058, -0.026], [0, -0.026]], 20), M4(0, -0.216, 0));
      for (let j = 0; j < 6; j++) put(cyl(0.0022, 0.0022, 0.12, 5), M4(Math.cos(j * 1.0472) * 0.054, -0.148, Math.sin(j * 1.0472) * 0.054));
      put(new THREE.TorusGeometry(0.054, 0.002, 5, 20), M4(0, -0.148, 0, Math.PI / 2));
      // διατρητικό: δύο σκέλη και ένα στρογγυλό στόμα
      const S = [0x777c84, 0.28, 0.95];
      [-1, 1].forEach((s) => B.add(box(0.008, 0.012, 0.13), ...S, pu, M4(s * 0.011, 0, -0.02, 0, s * 0.1, 0), brass));
      B.add(cyl(0.011, 0.011, 0.02, 10), ...S, pu, M4(0, 0, 0.05), brass);
      B.add(box(0.011, 0.018, 0.05), ...S, pu, M4(0, 0, 0.082), brass);
      B.add(cyl(0.013, 0.013, 0.02, 12), ...S, pu, M4(0, 0, 0.108), brass);
    },
  });
  // το φανάρι κρέμεται πάντα κατακόρυφα: το ισιώνει το tick
  const LH = (p, e) => ({ p, d: [0.1, -1, 0.15], t: [0, 0.15, 1], c: 1, e: e || [0.8, -0.5, -0.5] }),
    AT = { lamp: ["hand_l", 0.03, 0.085, 0, 0, 0, 0], punch: ["hand_r", -0.03, 0.085, 0.03, 0, 0, 0] },
    DOWN = { p: [-0.3, 0.82, 0.06], d: [0.02, -1, 0.1], t: [0.15, 0.1, 1], c: 0.95 },
    POSES = {
      walk: { sp: [0.1, 0, 0], hd: [0.16, 0, 0], l: LH([0.34, 0.98, 0.36]), r: DOWN, fl: { p: [0.1, 0.1, 0.24], t: -0.12 }, fr: { p: [-0.1, 0.14, -0.26], t: 0.5 }, at: AT },
      listen: { sp: [0.16, -0.14, -0.1], hd: [0.1, 0.5, -0.34], l: LH([0.33, 1.02, 0.4]), r: { p: [-0.27, 1.0, 0.24], d: [0.4, -0.3, 1], t: [0.2, 1, 0.2], c: 0.95 }, fl: { p: [0.11, 0.095, 0.08] }, fr: { p: [-0.11, 0.095, -0.06] }, at: AT },
      punch: { sp: [0.06, 0.1, 0], hd: [0.3, 0, 0.06], l: LH([0.36, 1.1, 0.34]), r: { p: [-0.1, 1.24, 0.42], d: [0.9, 0.1, 0.5], t: [0, 0.25, 1], c: 1, e: [-1, -0.5, 0] }, at: AT },
      run: { hip: [0, -0.06, 0.02], sp: [0.42, 0, 0], hd: [0.02, 0, 0.1], l: LH([0.38, 1.22, 0.5]), r: { p: [-0.2, 1.3, 0.52], d: [0.15, 0.15, 1], t: [0.7, 0.7, 0], c: 0.2, e: [-0.9, -0.5, 0] }, fl: { p: [0.1, 0.1, 0.34], t: -0.12 }, fr: { p: [-0.1, 0.3, -0.42], t: 1.0 }, at: { lamp: AT.lamp } },
      reach: { hip: [0, -0.03, 0.06], sp: [0.4, 0.16, 0], hd: [0.1, 0, 0.18], l: LH([0.38, 1.16, 0.36]), r: { p: [-0.1, 1.38, 0.72], d: [0.08, 0.02, 1], t: [0.7, 0.7, 0], c: 0.1, e: [-0.9, -0.6, 0] }, fl: { p: [0.11, 0.095, 0.2] }, fr: { p: [-0.11, 0.12, -0.24], t: 0.4 }, at: { lamp: AT.lamp } },
    };
  const make = () => {
    const A = BEING.body(spec()) || BEING.stub(TALL), halo = BEING.glow(0xffb45a, 1.05), at = new THREE.Group(), q = new THREE.Quaternion(), e = new THREE.Euler(),
      glass = new THREE.Mesh(cyl(0.045, 0.045, 0.1, 14), new THREE.MeshBasicMaterial({ color: 0, fog: false }));
    let sp = 0, t = 0, w = 0, r = 0, sw = 0, T = 0;
    at.add(glass, halo);
    glass.position.y = -0.148;
    halo.position.y = -0.148;
    if (A.T) {
      A.all();
      const b = A.bones.lamp, skip = /^(neck|Head|clavicle|upperarm|lowerarm|hand)/,
        W = A.clip("Walk_Loop", skip), J = A.clip("Jog_Fwd_Loop", skip), k = TALL / 1.81;
      b.add(at);
      const up = () => {
        // κατακόρυφο, με μια μικρή αιώρηση
        b.parent.updateWorldMatrix(true, false);
        b.parent.getWorldQuaternion(q).invert();
        A.g.getWorldQuaternion(b.quaternion);
        b.quaternion.multiply(BEING._q.setFromEuler(e.set(sw, 0, sw * 0.4))).premultiply(q);
      };
      A.over = (dt, cur, pc) => {
        const go = A.name === "walk" || A.name === "run" ? Math.min(1, sp / 0.25) : 0, run = A.name === "run" ? 1 : 0;
        w += (go - w) * Math.min(1, dt * 7);
        r += (run - r) * Math.min(1, dt * 5);
        T += dt;
        if (w < 0.004) return;
        t += (dt * sp) / k;
        if (r < 0.99) W.at(t / 1.4, w * (1 - r), cur, pc);
        if (r > 0.01) J.at(t / 3.4, w * r, cur, pc);
        sw = Math.sin((t / 1.4) * 6.283) * 0.12 * w;
      };
      const tick = A.tick, pose = A.pose, look = A.look;
      A.tick = (dt) => (tick(dt), up(), A);
      A.pose = (n, s) => (pose(n, s), s > 0 || up(), A);
      A.look = (x, z, s) => (look(x, z, s), up(), A);
    } else (at.position.set(0.4, 1.3, 0.3), A.g.add(at));
    A.walk = (v) => {
      sp = Math.max(0, v || 0);
      if (A.name !== "walk" && A.name !== "run") A.pose("walk", 0.3);
      return A;
    };
    A.lantern = (v) => {
      v = BEING.sat(v);
      glass.material.color.setRGB(2.6, 1.35, 0.42).multiplyScalar(0.02 + v);
      halo.set(v * 0.62);
      return A;
    };
    A.twin = () => make().pose("reach").lantern(0.6);
    A.lampAt = (out) => (at.updateWorldMatrix(true, false), glass.getWorldPosition(out));
    const end = A.dispose;
    A.dispose = () => (glass.geometry.dispose(), glass.material.dispose(), halo.material.dispose(), end());
    A.pose("walk");
    A.lantern(1);
    return A;
  };
  return { make };
})();
