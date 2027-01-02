// Τα έξι τέρατα: ο Δήμιος, ο Γιατρός, ο Αρχιερέας, ο Χασάπης, ο Θερμαστής και το Πλάσμα.
// Είναι οι φρουροί του Imposter: στέκονται στην αίθουσα, περιπολούν στη φυλακή, τρέχουν όταν τους φωνάζει ο Στρατηγός.
//
// Κάθε ένας είναι ένα αρχείο assets/models/mon_*.glb, φτιαγμένο από την αρχή στο εργαστήριο χαρακτήρων
// (tools/monsters): σώμα, ρούχα, κράνος και όπλο σε ΕΝΑ σχήμα με μία υφή, άρα μία εντολή σχεδίασης ο καθένας.
// Σκελετός και κινήσεις είναι του ήρωα (js/02c-npc.js)· κάθε αρχείο λέει μόνο πόσο αλλάζουν οι αναλογίες του
// (prop), πώς κλείνουν τα δάχτυλα γύρω από το όπλο (fingers), πώς στέκεται (stance) και πόσο ψηλός είναι (vis).
const MON = {
  KINDS: ["demios", "giatros", "archiereas", "chasapis", "thermastis", "plasma"],
  // Πλάσματα μίας μόνο πίστας: δεν κατεβαίνουν στο ξεκίνημα, δεν είναι στο Appearance ούτε στα δώρα (js/02g-drowned.js).
  EXTRA: { drowned: "drowned_c" }, // είδος ➜ αρχείο στο assets/models
  FOR: { greenland: ["drowned"] }, // πίστα ➜ ποια ζητά· το js/40b-stages.js τα περιμένει πριν τη χτίσει
  G: {}, // είδος ➜ { geo, mat, x }
  left: 0,
  done: false,
};
(function () {
  if (!NPC.on || !THREE.GLTFLoader) {
    MON.done = true;
    return;
  }
  const GL = new THREE.GLTFLoader(),
    TONED = "_c"; // όλα έχουν ξαναβαφτεί με πολλά υλικά (tools/colour): νέο όνομα, γιατί το sw.js κρατά το παλιό
  let rig = null,
    names = null,
    clips = null;

  // Στην εικόνα της τραχύτητας το κόκκινο κανάλι λέει τι φέγγει (μάτια, κάρβουνα): καμία επιπλέον υφή.
  const finish = (m, rim) => {
    m.skinning = true;
    m.side = THREE.DoubleSide;
    const uRust = (m.userData.rust = { value: 0 }), // 1: όποιο κόκκινο έχει η υφή γίνεται καφέ σκουριά (js/21b-caught.js)
      uRim = { value: new THREE.Vector3().fromArray(rim || [0.03, 0.055, 0.1]) };
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = uRim;
      s.uniforms.uRust = uRust;
      s.uniforms.uShock = SHOCK.light; // φως από χαμηλά, μόνο στο απότομο τρόμαγμα (js/08d-shock.js)
      s.fragmentShader = "uniform vec3 uRim;\nuniform float uShock,uRust;\n" + s.fragmentShader;
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        // και μια ακμή φωτός από ψηλά στο χρώμα του καθενός (rim), ώστε να τον ξεχωρίζεις από μακριά στο σκοτάδι
        "float rustH = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), rustS = ( rustH - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) ) / max( rustH, 1e-4 );\n" +
          "if ( ! gl_FrontFacing ) { diffuseColor.rgb *= 0.22; roughnessFactor = 1.0; metalnessFactor = 0.0; }\n" + // η μέσα μεριά του ρούχου μένει στη σκιά
          "diffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ) * mix( vec3( 1.0 ), vec3( 1.45, 0.95, 0.5 ), rustS ), uRust );\n" +
          "totalEmissiveRadiance += diffuseColor.rgb * max( 0.0, texelRoughness.r - 0.08 ) * 5.0;\n" +
          "float rimF = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.5 );\n" +
          "totalEmissiveRadiance += uRim * rimF * smoothstep( -0.3, 0.9, ( vec4( normal, 0.0 ) * viewMatrix ).y );\n" +
          "totalEmissiveRadiance += uShock * diffuseColor.rgb * vec3( 2.0, 1.55, 1.25 ) * pow( max( 0.0, dot( normal, normalize( vec3( 0.25, -0.5, 0.75 ) ) ) ), 1.6 );",
      );
    };
    m.customProgramCacheKey = () => "mon";
    [m.map, m.normalMap, m.roughnessMap].forEach((t) => t && (t.anisotropy = 4));
    return m;
  };
  MON.finish = finish; // οι σκοτεινές εμφανίσεις ξεκινούν από το ίδιο υλικό (js/02f-looks.js)
  // Οι θέσεις έρχονται σε 16 bit, για μικρό αρχείο· εδώ γίνονται πάλι μέτρα.
  const metres = (o) => {
    const g = o.geometry,
      a = g.attributes.position,
      d = a.isInterleavedBufferAttribute ? a.data.array : a.array,
      st = a.isInterleavedBufferAttribute ? a.data.stride : 3,
      at = a.isInterleavedBufferAttribute ? a.offset : 0,
      p = new Float32Array(a.count * 3),
      c = [o.position.x, o.position.y, o.position.z];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = Math.max(d[i * st + at + k] / 32767, -1) * o.scale.x + c[k];
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.boundingBox = g.boundingSphere = null;
    return g;
  };
  // Καμία τρύπα προς τα μέσα (Πέτρος, 2/1/2027). Κάτω από τον γιακά δεν υπήρχε σώμα: από ψηλά φαινόταν το κενό. Εδώ μπαίνουν ώμοι
  // και λαιμός, από το ίδιο ύφασμα. NECK: δαχτυλίδια [ύψος, κέντρο z, μισό πλάτος, μισό βάθος, πόσο ακολουθεί τον λαιμό].
  // Στον Doctor κλείνει και το μικρό άνοιγμα στην κορυφή της κουκούλας (TIP).
  const NECK = [[1.3, -0.045, 0.17, 0.1, 0], [1.4, -0.05, 0.165, 0.1, 0], [1.46, -0.052, 0.135, 0.088, 0.1], [1.5, -0.045, 0.1, 0.075, 0.35], [1.545, -0.03, 0.068, 0.062, 0.8], [1.62, -0.012, 0.056, 0.056, 1]],
    HIGH = { archiereas: [[1.3, -0.055, 0.19, 0.115, 0], [1.42, -0.06, 0.19, 0.118, 0, 0.03], [1.505, -0.064, 0.172, 0.112, 0.05, 0.039], [1.548, -0.053, 0.126, 0.092, 0.3, 0.024], [1.565, -0.03, 0.07, 0.064, 0.8], [1.64, -0.012, 0.056, 0.056, 1]] }, // ψηλός γιακάς πίσω: ένα έκτο νούμερο, πόσο ανεβαίνει πίσω
    TIP = { giatros: [0, 1.965, -0.124, 0.03] };
  const seal = (g, k, X) => {
    if (!names || !g.index || !/^(archiereas|demios|giatros|chasapis|thermastis)$/.test(k)) return g;
    const A = g.attributes,
      P = A.position,
      n0 = P.count,
      N = 20,
      V = [], // [x, y, z, από ποια κορυφή παίρνει υλικό, πόσο λαιμός]
      ix = [],
      near = (x, y, z, ok) => {
        let b = 0,
          bd = 1e9;
        for (let i = 0; i < n0; i++) {
          const d = (P.getX(i) - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2;
          if (d < bd && (!ok || ok(i))) (bd = d), (b = i);
        }
        return b;
      },
      from = k === "archiereas" ? near(0.1, 1.45, -0.24) : near(0, 1.34, -0.2); // το ύφασμα ψηλά στην πλάτη
    const R = HIGH[k] || NECK;
    R.forEach(([y, c, rx, rz, w, lift]) => {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        V.push([Math.sin(a) * rx, y - Math.cos(a) * (lift || 0), c + Math.cos(a) * rz, from, w]);
      }
    });
    for (let j = 0; j < NECK.length - 1; j++)
      for (let i = 0; i < N; i++) {
        const a = n0 + j * N + i,
          b = n0 + j * N + ((i + 1) % N);
        ix.push(a, b, a + N, b, b + N, a + N);
      }
    // και μια μπάλα σε κάθε ώμο: τα μανίκια είναι χωριστά κομμάτια και από την ένωση φαινόταν πέρα ως πέρα
    const body = rig.clone(true),
      J = {};
    body.traverse((o) => o.isBone && (J[o.name] = o));
    for (const n in X.prop || {}) J[n].position.multiplyScalar(X.prop[n]);
    for (const n in X.bones || {}) J[n].position.fromArray(X.bones[n]);
    body.updateMatrixWorld(true);
    const ball = {};
    ["_l", "_r"].forEach((q, h) => {
      const c = J["upperarm" + q].getWorldPosition(new THREE.Vector3()),
        sd = Math.sign(c.x),
        like = near(c.x + sd * 0.07, c.y + 0.06, c.z),
        o = new THREE.SphereGeometry(1, 12, 8),
        p = o.attributes.position,
        at = n0 + V.length;
      ball[q] = [V.length, V.length + p.count, c];
      for (let i = 0; i < p.count; i++) V.push([c.x + sd * 0.004 + p.getX(i) * 0.075, c.y - 0.008 + p.getY(i) * 0.062, c.z - 0.018 + p.getZ(i) * 0.056, like, 2 + h]);
      for (const i of o.index.array) ix.push(at + i);
    });
    const t = TIP[k];
    if (t) {
      const E = new Map(),
        I0 = g.index.array,
        id = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 2000)).join(),
        // το στόμιο στην κορυφή, και η σχισμή που άνοιγε από εκεί ως μπροστά, όσο είναι στενή
        in1 = (i) => Math.hypot(P.getX(i) - t[0], P.getY(i) - t[1], P.getZ(i) - t[2]) < t[3],
        in2 = (i) => Math.abs(P.getX(i)) < 0.022 && P.getY(i) > 1.84 && P.getZ(i) > t[2];
      for (let i = 0; i < I0.length; i += 3)
        for (let j = 0; j < 3; j++) {
          const a = I0[i + j],
            b = I0[i + ((j + 1) % 3)];
          if (!(in1(a) || in2(a)) || !(in1(b) || in2(b))) continue;
          const q = [id(a), id(b)].sort().join("_");
          E.has(q) ? (E.get(q)[2] = 1) : E.set(q, [a, b, 0]);
        }
      const c = n0 + V.length,
        up = (a, b, d) => {
          const q = [a, b, d].map((i) => (i < n0 ? new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)) : new THREE.Vector3(...V[i - n0])));
          ix.push(...(q[1].sub(q[0]).cross(q[2].sub(q[0])).y > 0 ? [a, b, d] : [a, d, b]));
        },
        S = [new Map(), new Map()];
      V.push([t[0], t[1] + 0.002, t[2], near(t[0], t[1], t[2]), -1]);
      E.forEach(([a, b, two]) => {
        if (two) return;
        if (in1(a) && in1(b)) up(a, b, c);
        [a, b].forEach((i) => in2(i) && S[P.getX(i) < 0 ? 0 : 1].set(id(i), i));
      });
      const [L, Q] = S.map((m) => [...m.values()].sort((a, b) => P.getZ(a) - P.getZ(b)));
      for (let i = 0, j = 0; L.length && Q.length && (i < L.length - 1 || j < Q.length - 1); )
        if (j >= Q.length - 1 || (i < L.length - 1 && P.getZ(L[i + 1]) < P.getZ(Q[j + 1]))) up(L[i], L[i + 1], Q[j]), i++;
        else up(L[i], Q[j + 1], Q[j]), j++;
    }
    const bone = (n) => names.indexOf(n),
      out = new THREE.BufferGeometry();
    for (const name in A) {
      const a = A[name],
        z = a.itemSize,
        arr = new (a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor((n0 + V.length) * z),
        get = (i, c) => (a.isInterleavedBufferAttribute ? a.data.array[i * a.data.stride + a.offset + c] : a.array[i * z + c]),
        one = !a.normalized ? 1 : arr instanceof Uint8Array ? 255 : arr instanceof Uint16Array ? 65535 : arr instanceof Int8Array ? 127 : 32767;
      for (let i = 0; i < n0; i++) for (let c = 0; c < z; c++) arr[i * z + c] = get(i, c);
      V.forEach((v, i) => {
        const o = (n0 + i) * z;
        for (let c = 0; c < z; c++) arr[o + c] = get(v[3], c);
        // λίγη έκταση μέσα στην εικόνα: με ένα μόνο σημείο το ανάγλυφο γεμίζει κόκκους
        if (name === "uv") (arr[o] += (v[0] * 0.03 + v[1] * 0.004) * one), (arr[o + 1] += (v[2] * 0.03 + v[1] * 0.02 - 0.03) * one);
        if (name === "position") (arr[o] = v[0]), (arr[o + 1] = v[1]), (arr[o + 2] = v[2]);
        if (v[4] < 0) return;
        if (v[4] >= 2) {
          const q = v[4] > 2 ? "_r" : "_l",
            e = ball[q][2],
            d = [v[0] - e.x, v[1] - e.y, v[2] - e.z],
            l = Math.hypot(...d) || 1;
          if (name === "normal") d.forEach((n, c) => (arr[o + c] = (n / l) * one));
          if (name === "skinIndex") [bone("clavicle" + q), bone("upperarm" + q), 0, 0].forEach((n, c) => (arr[o + c] = n));
          if (name === "skinWeight") [0.5, 0.5, 0, 0].forEach((n, c) => (arr[o + c] = n * one));
          return;
        }
        if (name === "normal") {
          const r = Math.floor(i / N),
            l = Math.hypot(v[0], 0.05, v[2] - R[r][1]);
          [v[0] / l, 0.05 / l, (v[2] - R[r][1]) / l].forEach((q, c) => (arr[o + c] = q * one));
        }
        if (name === "skinIndex") [bone("spine_03"), bone("neck_01"), 0, 0].forEach((q, c) => (arr[o + c] = q));
        if (name === "skinWeight") [1 - v[4], v[4], 0, 0].forEach((q, c) => (arr[o + c] = q * one));
      });
      out.setAttribute(name, new THREE.BufferAttribute(arr, z, a.normalized));
    }
    // ό,τι είναι στο τέλος (ο μπαλτάς του Δήμιου) μένει στο τέλος: τα καινούργια μπαίνουν μπροστά
    const I1 = g.index.array,
      I2 = new (n0 + V.length > 65535 ? Uint32Array : Uint16Array)(I1.length + ix.length);
    I2.set(ix);
    I2.set(I1, ix.length);
    out.setIndex(new THREE.BufferAttribute(I2, 1));
    return out;
  };
  const fetch1 = (k, file, end) =>
    GL.load(
      "assets/models/" + file + ".glb",
      (f) => {
        f.scene.traverse((o) => {
          if (o.isMesh) MON.G[k] = { geo: seal(metres(o), k, o.userData), mat: finish(o.material, o.userData.rim), x: o.userData };
        });
        // δοκιμή ASTC (js/01d-gputex.js)
        const M = MON.G[k] && MON.G[k].mat;
        ["map", "normalMap", "roughnessMap"].forEach((q, i) => {
          const n = "mon_" + k + "_" + i;
          if (!M || !GPUTEX.has(n)) return;
          GPUTEX.load(n, (t) => {
            t.anisotropy = 4;
            t.encoding = M[q].encoding;
            if (i === 2) M.metalnessMap = t;
            M[q] = t;
          }, () => {});
        });
        if (MON.G[k] && f.animations.length) {
          // δικές του κινήσεις, μέσα στο ίδιο αρχείο
          MON.G[k].clips = {};
          f.animations.forEach((a) => (MON.G[k].clips[a.name] = a));
        }
        end();
      },
      undefined,
      (e) => {
        console.warn("Το τέρας " + k + " δεν φόρτωσε.", e);
        end();
      },
    );
  MON.KINDS.forEach((k) => {
    MON.left++;
    fetch1(k, "mon_" + k + TONED, () => --MON.left || (MON.done = true));
  });
  // Κατεβάζει ένα πλάσμα πίστας, μία φορά. Υπόσχεση ➜ true αν ήρθε.
  const asked = {};
  MON.need = (k) =>
    asked[k] ||
    (asked[k] = new Promise((ok) => {
      fetch1(k, MON.EXTRA[k], () => {
        if (!MON.G[k]) delete asked[k];
        ok(!!MON.G[k]);
      });
      if (typeof PREP !== "undefined" && typeof VOICE !== "undefined") PREP.run("voice", k).then((v) => (VOICE.B[k] = VOICE.B[k] || Object.assign(v, { buf: null })), () => {}); // η φωνή του, στο δεύτερο νήμα
    }));

  // Μόνο τα κόκαλα (N: με ποια σειρά τα έχουν τα αρχεία), και οι κινήσεις χωρίς δάχτυλα: η λαβή μένει σταθερή και ο υπολογισμός γίνεται ο μισός.
  MON.rig = (base, C, N) => {
    names = N;
    rig = base.clone(true);
    clips = {};
    for (const k in C) {
      const c = C[k].clone();
      c.tracks = c.tracks.filter((t) => !/^(index|middle|ring|pinky|thumb)_|leaf/.test(t.name));
      clips[k] = c;
    }
  };
  // k: όνομα ή αριθμός (0–5). Αν κάποιο αρχείο δεν κατέβηκε, παίρνει τη θέση του το επόμενο.
  MON.kind = (k) => {
    if (MON.EXTRA[k] && MON.G[k]) return k;
    const i = typeof k === "number" ? k % MON.KINDS.length : Math.max(0, MON.KINDS.indexOf(k));
    for (let j = 0; j < MON.KINDS.length; j++) {
      const q = MON.KINDS[(i + j) % MON.KINDS.length];
      if (MON.G[q]) return q;
    }
    return null;
  };

  // Το μόνο που δεν παγώνει όταν το κοιτάς: συνεχίζει να έρχεται, πιο αργά.
  MON.bold = (f) => MON.kind(f.k) === "plasma";
  const EYE = {},
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  // στροφή δοσμένη στους άξονες του μοντέλου ➜ στους άξονες του κοκάλου
  const local = (b, R) => {
    b.getWorldQuaternion(qb);
    const q = new THREE.Quaternion();
    R.forEach(([a, d]) => q.multiply(qa.setFromAxisAngle(AX[a], THREE.MathUtils.degToRad(d))));
    return qb.clone().invert().multiply(q).multiply(qb);
  };
  // Σκελετός με τις αναλογίες του είδους. bones: έτοιμα κόκαλα (ο ήρωας που φορά τη μορφή) ή κανένα (νέο αντίγραφο).
  // look: η σκοτεινή εμφάνιση, αν τη φορά (js/02f-looks.js)
  MON.body = (kind, look) => {
    const M = MON.G[kind],
      X = M.x,
      root = rig.clone(true),
      B = {};
    root.traverse((o) => o.isBone && (B[o.name] = o));
    for (const n in X.prop) B[n].position.multiplyScalar(X.prop[n]);
    // δικός του σκελετός: θέσεις των αρθρώσεων, και κόκαλα που οι άλλοι δεν έχουν (σαγόνι, μαλλιά, κουρέλια)
    for (const n in X.bones) B[n].position.fromArray(X.bones[n]);
    (X.more || []).forEach(([n, up, p, q]) => {
      const b = (B[n] = new THREE.Bone());
      b.name = n;
      b.position.fromArray(p);
      b.quaternion.fromArray(q);
      B[up].add(b);
    });
    root.updateMatrixWorld(true);
    // όρθια στάση των χεριών, για όσους λύνουν τα χέρια τους μόνοι τους (crawl)
    ["upperarm", "lowerarm", "hand"].forEach((k) =>
      ["_l", "_r"].forEach((s) => {
        const b = B[k + s];
        b.userData.r0 = b.quaternion.clone();
        b.userData.w0 = b.getWorldQuaternion(new THREE.Quaternion());
      }),
    );
    const fix = [];
    for (const n in X.stance || {}) fix.push({ b: B[n], q: local(B[n], X.stance[n]), was: new THREE.Quaternion() });
    // υπόκλιση στην επιθεώρηση: σκύβει ο κορμός και το κεφάλι
    const bow = [["spine_01", 12], ["spine_02", 12], ["neck_01", 14], ["Head", 12]].map(([n, d]) => ({ b: B[n], q: local(B[n], [["x", d]]) }));
    // μάτια που φαίνονται πρώτα, πριν από το σώμα: δύο μικρές λάμψεις μέσα στις κόγχες
    if (X.gait && X.gait.eyes) {
      const h = B.Head.getWorldPosition(new THREE.Vector3()),
        [c0, x, y, z, w0] = X.gait.eyes,
        c = look ? look[0] : c0,
        w = w0 * (look ? look[1] : 1);
      if (!EYE[c]) {
        EYE[c] = new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
        if (HDR_OK) EYE[c].color.convertSRGBToLinear().multiplyScalar(look ? 1.7 : 4);
      }
      [-1, 1].forEach((s) => {
        const e = new THREE.Sprite(EYE[c]);
        e.scale.set(w, w * 0.7, 1);
        e.position.set(h.x + s * x, h.y + y, h.z + z * (kind === "plasma" ? 0.72 : 1)); // στο Πλάσμα έπεφταν έξω από το πρόσωπο
        B.Head.worldToLocal(e.position);
        B.Head.add(e);
      });
    }
    const sk = new THREE.Skeleton(names.concat((X.more || []).map((q) => q[0])).map((n) => B[n]));
    for (const n in X.fingers) B[n].quaternion.fromArray(X.fingers[n]);
    const m = new THREE.SkinnedMesh(M.geo, M.mat);
    m.frustumCulled = false; // κρύβεται μαζί με όλο το σώμα (NPC.tick)
    root.add(m);
    m.bind(sk, new THREE.Matrix4());
    return { root, B, fix, bow, mesh: m };
  };
  // Βρίσκει μέσα στο σχήμα ό,τι κρατά το δεξί χέρι (σύριγγα, σκήπτρο, γάντζος, αλυσίδα): χωριστά κομμάτια που είναι
  // δεμένα ολόκληρα στην παλάμη. Ο παίκτης φορά τη μορφή χωρίς αυτό: στο χέρι του μπαίνει ό,τι διάλεξε (js/33a1-weapons.js).
  function bareHands(M) {
    const G = M.geo,
      p = G.attributes.position,
      si = G.attributes.skinIndex,
      sw = G.attributes.skinWeight,
      all = G.index.array.slice(0, G.index.count - (M.x.weapon || 0) * 3), // ο μπαλτάς του Δήμιου είναι στο τέλος
      hr = names.indexOf("hand_r"),
      up = new Int32Array(p.count).map((_, i) => i),
      root = (i) => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      },
      seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 5000)).join();
      seen.has(k) ? (up[root(i)] = root(seen.get(k))) : seen.set(k, i);
    }
    for (let i = 0; i < all.length; i += 3) (up[root(all[i])] = root(all[i + 1])), (up[root(all[i + 1])] = root(all[i + 2]));
    const C = new Map();
    for (let i = 0; i < p.count; i++) {
      const r = root(i),
        c = C.get(r) || { hold: true, lo: [9, 9, 9], hi: [-9, -9, -9], n: 0 };
      C.set(r, c);
      c.n++;
      let w = 0;
      for (let j = 0; j < 4; j++) if (si.array[i * si.itemSize + j] === hr) w += sw.array[i * sw.itemSize + j];
      if (w * (sw.normalized ? 1 / (sw.array instanceof Uint8Array ? 255 : 65535) : 1) < 0.97) c.hold = false;
      [p.getX(i), p.getY(i), p.getZ(i)].forEach((v, a) => ((c.lo[a] = Math.min(c.lo[a], v)), (c.hi[a] = Math.max(c.hi[a], v))));
    }
    const keep = [];
    for (let i = 0; i < all.length; i += 3) if (!C.get(root(all[i])).hold) keep.push(all[i], all[i + 1], all[i + 2]);
    const part = (idx) => {
      const g = G.clone();
      g.setIndex(new THREE.BufferAttribute(new G.index.array.constructor(idx), 1));
      return g;
    };
    M.bare = part(keep);
  }
  // Ο ήρωας με τη μορφή ενός τέρατος (Appearance): το ίδιο σχήμα πάνω στα δικά του κόκαλα, χωρίς το όπλο.
  // look: με τη σκοτεινή του εμφάνιση.
  MON.wear = (kind, bones, body, look) => {
    const M = MON.G[kind];
    if (!M || !rig) return null;
    if (!M.bare) bareHands(M);
    const D = look && LOOKS[kind],
      P = MON.body(kind, D && D.eye),
      Q = D && LOOKS.get(kind, M, P.B, names),
      m = new THREE.SkinnedMesh(M.bare, Q ? Q.mat : M.mat);
    m.frustumCulled = false;
    m.castShadow = true;
    body.parent.add(m);
    m.bind(new THREE.Skeleton(names.map((n) => bones[n]), P.mesh.skeleton.boneInverses), body.bindMatrix);
    if (Q) {
      m.add(Q.mesh); // κέρατα, πάγος, στεφάνι: φεύγουν μαζί με το σώμα
      Q.mesh.bind(m.skeleton, m.bindMatrix);
    }
    // τα μάτια που φέγγουν, πάνω στο δικό του κεφάλι
    const eyes = P.B.Head.children.filter((o) => o.isSprite);
    eyes.forEach((e) => bones.Head.add(e));
    return { mesh: m, prop: M.x.prop, eyes };
  };
  MON.build = (q) => {
    const kind = MON.kind(q.k);
    if (!kind || !rig) return null;
    const g = q.g,
      X = MON.G[kind].x,
      P = MON.body(kind),
      wrap = new THREE.Group(),
      w = X.vis * (X.wide || 1);
    wrap.scale.set(w, X.vis, w);
    wrap.add(P.root);
    g.add(wrap);
    const n = { g, q, L: { kind: "mon" }, mon: kind, wrap, bones: P.B, fix: P.fix, bow: P.bow, eyes: [], acts: {}, clips: MON.G[kind].clips || clips, cur: null, sp: 0, sal: 0 };
    n.mixer = new THREE.AnimationMixer(P.root);
    n.root = P.root;
    n.mesh = P.mesh;
    n.h = X.vis * g.scale.y;
    n.gait = X.gait || {};
    if (n.gait.crawl) Object.assign(n, { crawl: true, cm: 0, arm: 0.12 });
    Object.assign(n, { ct: Math.random() * 9, tw: 0, to: new THREE.Vector3(), at: new THREE.Vector3() });
    return n;
  };
  // ---- Στα τέσσερα (το Πλάσμα) ----
  // Τα πόδια τα κινεί η έτοιμη κίνηση. Τα χέρια λύνονται εδώ: κάθε παλάμη πατά σε ένα σημείο του πατώματος, μένει
  // καρφωμένη όσο το σώμα περνά από πάνω της, και μετά τινάζεται μπροστά. Οι δύο εναλλάξ, αντίθετα από τα πόδια.
  const v1 = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    qc = new THREE.Quaternion(),
    qd = new THREE.Quaternion(),
    E = new THREE.Euler(),
    ease = (k) => k * k * (3 - 2 * k);
  // γυρίζει το κόκαλο b, ξεκινώντας από την όρθια στάση, ώστε το επόμενο (c) να δείχνει προς το σημείο to
  const aim = (b, c, to) => {
    b.quaternion.copy(b.userData.r0);
    b.parent.getWorldQuaternion(qc);
    v1.copy(c.position).normalize().applyQuaternion(qd.copy(qc).multiply(b.quaternion));
    v2.copy(to).sub(b.getWorldPosition(new THREE.Vector3())).normalize();
    qa.setFromUnitVectors(v1, v2);
    b.quaternion.premultiply(qd.copy(qc).invert().multiply(qa).multiply(qc));
    b.updateMatrixWorld(true);
  };
  function crawl(n, dt) {
    const B = n.bones,
      W = n.wrap,
      go = n.cur && /Fwd/.test(n.cur.getClip().name) ? 1 : 0,
      ph = n.cur ? n.cur.time / n.cur.getClip().duration : 0;
    n.cm += (go - n.cm) * Math.min(1, dt * 7);
    const sway = Math.sin(ph * 6.283) * n.cm,
      br = Math.sin(n.ct * 2.1) * (1 - n.cm);
    B.spine_02.quaternion.multiply(qa.setFromEuler(E.set(br * 0.035, sway * 0.16, sway * 0.12)));
    W.updateMatrixWorld(true);
    ["l", "r"].forEach((q, i) => {
      const s = i ? -1 : 1,
        up = B["upperarm_" + q],
        lo = B["lowerarm_" + q],
        ha = B["hand_" + q],
        u = (ph + (i ? 0.5 : 0) + n.arm) % 1,
        ST = 0.6, // τόσο μέρος του βήματος πατά
        k = u < ST ? 0 : ease((u - ST) / (1 - ST)),
        sh = W.worldToLocal(up.getWorldPosition(new THREE.Vector3())),
        lift = Math.sin(k * Math.PI),
        // μπροστά-πίσω, ύψος και άνοιγμα του καρπού: στο βήμα, και στη στάση
        z = sh.z + (u < ST ? 0.42 - (0.72 * u) / ST : -0.3 + 0.72 * k),
        T = new THREE.Vector3(s * (0.34 + 0.13 * lift), 0.27 + 0.32 * lift, z).lerp(
          new THREE.Vector3(s * 0.36, 0.27, sh.z + (i ? 0.2 : 0.06)),
          1 - n.cm,
        );
      W.localToWorld(T);
      const S = up.getWorldPosition(new THREE.Vector3()),
        a = lo.getWorldPosition(new THREE.Vector3()).distanceTo(S),
        b = ha.getWorldPosition(new THREE.Vector3()).distanceTo(lo.getWorldPosition(new THREE.Vector3())),
        d3 = T.clone().sub(S),
        d = Math.min(d3.length(), (a + b) * 0.985),
        x = (a * a - b * b + d * d) / (2 * d),
        h = Math.sqrt(Math.max(0, a * a - x * x));
      d3.normalize();
      // οι αγκώνες ανοίγουν έξω και ψηλά, σαν πόδια αράχνης
      const o = new THREE.Vector3(s, 0.75, -0.35).applyQuaternion(W.getWorldQuaternion(qd));
      o.addScaledVector(d3, -o.dot(d3)).normalize();
      aim(up, lo, S.clone().addScaledVector(d3, x).addScaledVector(o, h));
      aim(lo, ha, S.clone().addScaledVector(d3, d));
      // παλάμη: δάχτυλα μπροστά και λίγο έξω, τα νύχια στο πάτωμα· στον αέρα κρέμεται
      const hang = lift * n.cm;
      qb.setFromEuler(E.set(0.12 + hang * 0.95, 0, 0)).multiply(qa.setFromAxisAngle(AX.y, -s * (1.57 - 0.35))).multiply(ha.userData.w0);
      qb.premultiply(W.getWorldQuaternion(qd));
      ha.quaternion.copy(lo.getWorldQuaternion(qc).invert().multiply(qb));
    });
  }

  // Τινάγματα του κεφαλιού, άλλα για κάθε είδος. tic: μέγιστη κλίση μπρος, στροφή, κλίση στο πλάι (ακτίνια),
  // λιγότερος και περισσότερος χρόνος ως το επόμενο (δευτερόλεπτα), και πόσο απότομα γίνεται.
  function tic(n, dt) {
    const q = n.gait.tic;
    n.ct += dt;
    if (n.ct > n.tw) {
      n.tw = n.ct + (Math.random() < 0.35 ? q[3] : q[3] + Math.random() * (q[4] - q[3]));
      n.to.set((Math.random() - 0.5) * q[0], (Math.random() - 0.5) * q[1], (Math.random() - 0.5) * q[2]);
    }
    n.at.lerp(n.to, Math.min(1, dt * q[5]));
    n.bones.Head.quaternion.multiply(qa.setFromEuler(E.set(n.at.x, n.at.y, n.at.z)));
  }

  // Η στάση του είδους πάνω στην έτοιμη κίνηση. Ο μίκτης δεν ξαναγράφει ένα κόκαλο που μένει ακίνητο, γι' αυτό
  // κρατιέται η καθαρή του στροφή και μπαίνει πίσω πριν από κάθε βήμα.
  MON.step = (n, dt) => {
    if (n.bowed) n.bow.forEach((f) => f.b.quaternion.copy(f.was));
    n.fix.forEach((f) => f.on && f.b.quaternion.copy(f.was));
    n.bowed = false;
    n.mixer.update(dt);
    n.fix.forEach((f) => {
      f.was.copy(f.b.quaternion);
      f.on = true;
      f.b.quaternion.multiply(f.q);
    });
    if (n.sal > 0) {
      const k = n.sal * n.sal * (3 - 2 * n.sal);
      n.bow.forEach((f) => {
        (f.was = f.was || new THREE.Quaternion()).copy(f.b.quaternion);
        f.b.quaternion.multiply(qa.identity().slerp(f.q, k));
      });
      n.bowed = true;
    }
    if (n.gait.tic) tic(n, dt);
    if (n.crawl) crawl(n, dt);
    if (n.drift) n.drift(dt);
  };
})();
