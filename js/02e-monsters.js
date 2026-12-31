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
  const fetch1 = (k, file, end) =>
    GL.load(
      "assets/models/" + file + ".glb",
      (f) => {
        f.scene.traverse((o) => {
          if (o.isMesh) MON.G[k] = { geo: metres(o), mat: finish(o.material, o.userData.rim), x: o.userData };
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
