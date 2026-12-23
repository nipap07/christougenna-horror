// Τα έξι τέρατα: ο Δήμιος, ο Γιατρός, ο Αρχιερέας, ο Χασάπης, ο Θερμαστής και το Πλάσμα.
// Είναι οι φρουροί του Imposter: στέκονται στην αίθουσα, περιπολούν στη φυλακή, τρέχουν όταν τους φωνάζει ο Στρατηγός.
//
// Κάθε ένας είναι ένα αρχείο assets/models/mon_*.glb, φτιαγμένο από την αρχή στο εργαστήριο χαρακτήρων
// (tools/monsters): σώμα, ρούχα, κράνος και όπλο σε ΕΝΑ σχήμα με μία υφή, άρα μία εντολή σχεδίασης ο καθένας.
// Σκελετός και κινήσεις είναι του ήρωα (js/02c-npc.js)· κάθε αρχείο λέει μόνο πόσο αλλάζουν οι αναλογίες του
// (prop), πώς κλείνουν τα δάχτυλα γύρω από το όπλο (fingers), πώς στέκεται (stance) και πόσο ψηλός είναι (vis).
const MON = {
  KINDS: ["demios", "giatros", "archiereas", "chasapis", "thermastis", "plasma"],
  G: {}, // είδος ➜ { geo, mat, x }
  left: 0,
  done: false,
};
(function () {
  if (!NPC.on || !THREE.GLTFLoader) {
    MON.done = true;
    return;
  }
  const GL = new THREE.GLTFLoader();
  let rig = null,
    names = null,
    clips = null;

  // Στην εικόνα της τραχύτητας το κόκκινο κανάλι λέει τι φέγγει (μάτια, κάρβουνα): καμία επιπλέον υφή.
  const finish = (m) => {
    m.skinning = true;
    m.side = THREE.DoubleSide;
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        // και μια παγωμένη ακμή φωτός από ψηλά, ώστε η σιλουέτα τους να ξεχωρίζει στο σκοτάδι
        "totalEmissiveRadiance += diffuseColor.rgb * max( 0.0, texelRoughness.r - 0.08 ) * 5.0;\n" +
          "float rimF = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.5 );\n" +
          "totalEmissiveRadiance += vec3( 0.03, 0.055, 0.1 ) * rimF * smoothstep( -0.3, 0.9, ( vec4( normal, 0.0 ) * viewMatrix ).y );",
      );
    };
    m.customProgramCacheKey = () => "mon";
    [m.map, m.normalMap, m.roughnessMap].forEach((t) => t && (t.anisotropy = 4));
    return m;
  };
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
  MON.KINDS.forEach((k) => {
    MON.left++;
    const end = () => --MON.left || (MON.done = true);
    GL.load(
      "assets/models/mon_" + k + ".glb",
      (f) => {
        f.scene.traverse((o) => {
          if (o.isMesh) MON.G[k] = { geo: metres(o), mat: finish(o.material), x: o.userData };
        });
        end();
      },
      undefined,
      (e) => {
        console.warn("Το τέρας " + k + " δεν φόρτωσε.", e);
        end();
      },
    );
  });

  // Μόνο τα κόκαλα του ήρωα, και οι κινήσεις χωρίς δάχτυλα: η λαβή μένει σταθερή και ο υπολογισμός γίνεται ο μισός.
  MON.rig = (base, C) => {
    base.traverse((o) => {
      if (o.isSkinnedMesh && !names) names = o.skeleton.bones.map((b) => b.name);
    });
    rig = base.clone(true);
    const out = [];
    rig.traverse((o) => o.isMesh && out.push(o));
    out.forEach((o) => o.parent.remove(o));
    clips = {};
    for (const k in C) {
      const c = C[k].clone();
      c.tracks = c.tracks.filter((t) => !/^(index|middle|ring|pinky|thumb)_|leaf/.test(t.name));
      clips[k] = c;
    }
  };
  // k: όνομα ή αριθμός (0–5). Αν κάποιο αρχείο δεν κατέβηκε, παίρνει τη θέση του το επόμενο.
  MON.kind = (k) => {
    const i = typeof k === "number" ? k % MON.KINDS.length : Math.max(0, MON.KINDS.indexOf(k));
    for (let j = 0; j < MON.KINDS.length; j++) {
      const q = MON.KINDS[(i + j) % MON.KINDS.length];
      if (MON.G[q]) return q;
    }
    return null;
  };

  const qa = new THREE.Quaternion(),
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
  MON.body = (kind) => {
    const M = MON.G[kind],
      X = M.x,
      root = rig.clone(true),
      B = {};
    root.traverse((o) => o.isBone && (B[o.name] = o));
    for (const n in X.prop) B[n].position.multiplyScalar(X.prop[n]);
    root.updateMatrixWorld(true);
    const fix = [];
    for (const n in X.stance || {}) fix.push({ b: B[n], q: local(B[n], X.stance[n]), was: new THREE.Quaternion() });
    // υπόκλιση στην επιθεώρηση: σκύβει ο κορμός και το κεφάλι
    const bow = [["spine_01", 12], ["spine_02", 12], ["neck_01", 14], ["Head", 12]].map(([n, d]) => ({ b: B[n], q: local(B[n], [["x", d]]) }));
    const sk = new THREE.Skeleton(names.map((n) => B[n]));
    for (const n in X.fingers) B[n].quaternion.fromArray(X.fingers[n]);
    const m = new THREE.SkinnedMesh(M.geo, M.mat);
    m.frustumCulled = false; // κρύβεται μαζί με όλο το σώμα (NPC.tick)
    root.add(m);
    m.bind(sk, new THREE.Matrix4());
    return { root, B, fix, bow, mesh: m };
  };
  // Ο ήρωας με τη μορφή ενός τέρατος (Appearance): το ίδιο σχήμα πάνω στα δικά του κόκαλα, χωρίς το όπλο.
  MON.wear = (kind, bones, body) => {
    const M = MON.G[kind];
    if (!M || !rig) return null;
    if (!M.bare) {
      M.bare = M.geo.clone();
      M.bare.setIndex(new THREE.BufferAttribute(M.geo.index.array.slice(0, M.geo.index.count - (M.x.weapon || 0) * 3), 1));
    }
    const P = MON.body(kind),
      m = new THREE.SkinnedMesh(M.bare, M.mat);
    m.frustumCulled = false;
    m.castShadow = true;
    body.parent.add(m);
    m.bind(new THREE.Skeleton(names.map((n) => bones[n]), P.mesh.skeleton.boneInverses), body.bindMatrix);
    return { mesh: m, prop: M.x.prop };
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
    const n = { g, q, L: { kind: "mon" }, mon: kind, wrap, bones: P.B, fix: P.fix, bow: P.bow, eyes: [], acts: {}, clips, cur: null, sp: 0, sal: 0 };
    n.mixer = new THREE.AnimationMixer(P.root);
    n.h = X.vis * g.scale.y;
    n.gait = X.gait || {};
    return n;
  };
  // Η στάση του είδους πάνω στην έτοιμη κίνηση. Ο μίκτης δεν ξαναγράφει ένα κόκαλο που μένει ακίνητο, γι' αυτό
  // κρατιέται η καθαρή του στροφή και μπαίνει πίσω πριν από κάθε βήμα.
  MON.step = (n, dt) => {
    n.fix.forEach((f) => f.on && f.b.quaternion.copy(f.was));
    if (n.bowed) n.bow.forEach((f) => f.b.quaternion.copy(f.was));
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
  };
})();
