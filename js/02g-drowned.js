// Ο Πνιγμένος (Greenland): ζει κάτω από τον πάγο και ακολουθεί τα βήματα του παίκτη από κάτω.
//
// Αρχείο: assets/models/drowned_c.glb (tools/monsters/drowned.py, drowned_anim.py). Ίδιος σκελετός με τα άλλα τέρατα, συν
// σαγόνι και αλυσίδες για μαλλιά, κουρέλια και σχοινί. Κατεβαίνει μόνο όταν το ζητήσει η πίστα (MON.need, MON.FOR).
//
//   await MON.need("drowned");  const d = MON.actor("drowned");  scene.add(d.g);  d.play("swim");  d.tick(dt) σε κάθε καρέ
//
// Το y=0 της ομάδας d.g εξαρτάται από την κίνηση:
//   swim, reach, drag, strike, hang, look   η ΚΑΤΩ όψη του πάγου (το σώμα κρέμεται από κάτω)
//   burst, climb                            το χείλος της τρύπας, με την τρύπα προς −z· οι παλάμες πατούν στο +z
//   crawl, idle                             το πάτωμα
// Κοιτά και προχωρά προς +z. Μέτρα και ταχύτητες (d.info, μ/δ) είναι του κόσμου, για κλίμακα ομάδας 1: όποιος τον μετακινεί λέει d.speed(v) και τα χέρια δεν γλιστρούν.
MON.actors = [];
(function () {
  const v1 = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    v3 = new THREE.Vector3(),
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    qc = new THREE.Quaternion(),
    lerp = (a, b, k) => a + (b - a) * k,
    clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    WET = { swim: 1, reach: 1, drag: 1, strike: 1, hang: 1, look: 1 }; // μέσα στο νερό

  // ---- Μαλλιά, κουρέλια, σχοινί ----
  // Αλυσίδες σημείων που έχουν μνήμη της κίνησης. Στο νερό επιπλέουν και μένουν πίσω, έξω πέφτουν βαριά και βρεγμένα.
  // Δεν περνούν μέσα από το κεφάλι και τους μηρούς, ούτε μέσα από τον πάγο ή το πάτωμα.
  function chains(n, X) {
    const L = X.chains.map(([name, m, kind], i) => {
      const b = [];
      for (let j = 0; j < m; j++) b.push(n.bones[name + "_" + j]);
      return { b, kind, i, q0: b[0].quaternion.clone(), off: b.slice(1).map((o) => o.position.clone()), p: b.map(() => new THREE.Vector3()), o: b.map(() => new THREE.Vector3()) };
    });
    let on = false,
      T = Math.random() * 50,
      left = 0;
    const ball = [
        [n.bones.Head, new THREE.Vector3().fromArray(X.skull), X.skull[3]],
        [n.bones.spine_03, new THREE.Vector3(0, 0.02, 0), 0.13],
      ],
      limb = [
        [n.bones.thigh_l, n.bones.calf_l, 0.085],
        [n.bones.thigh_r, n.bones.calf_r, 0.085],
        [n.bones.calf_l, n.bones.foot_l, 0.06],
        [n.bones.calf_r, n.bones.foot_r, 0.06],
        [n.bones.pelvis, n.bones.spine_02, 0.13],
      ];
    const S = ball.map((q) => [new THREE.Vector3(), 0]),
      C = limb.map((q) => [new THREE.Vector3(), new THREE.Vector3(), 0]);
    const out = (p, c, r) => {
      v1.copy(p).sub(c);
      const d = v1.length();
      if (d < r && d > 1e-5) p.addScaledVector(v1, r / d - 1);
    };
    n.drift = (dt) => {
      const wet = n.wet,
        k = n.g.scale.y * n.wrap.scale.y;
      n.g.updateMatrixWorld(true);
      const top = n.g.position.y;
      ball.forEach(([b, o, r], i) => (S[i][0].copy(o).applyQuaternion(b.getWorldQuaternion(qa)).multiplyScalar(k).add(b.getWorldPosition(v1)), (S[i][1] = r * k)));
      limb.forEach(([a, b, r], i) => (a.getWorldPosition(C[i][0]), b.getWorldPosition(C[i][1]), (C[i][2] = r * k)));
      for (const c of L) {
        c.b[0].getWorldPosition(v1);
        if (!on || v1.distanceTo(c.p[0]) > 1.5) {
          // πρώτη φορά ή μεταφορά σε άλλο σημείο: ξεκινούν από τη στάση του σχήματος
          c.b[0].parent.getWorldQuaternion(qb).multiply(c.q0);
          c.p[0].copy(v1);
          c.off.forEach((o, j) => c.p[j + 1].copy(o).applyQuaternion(qb).multiplyScalar(k).add(c.p[j]));
          c.p.forEach((p, j) => c.o[j].copy(p));
        }
      }
      on = true;
      left = Math.min(left + dt, 0.05);
      const H = 1 / 60;
      for (; left >= H; left -= H) {
        T += H;
        for (const c of L) {
          c.b[0].getWorldPosition(c.p[0]);
          c.b[0].parent.getWorldQuaternion(qb).multiply(c.q0);
          const hair = c.kind === "hair",
            damp = lerp(hair ? 0.955 : 0.97, 0.925, wet),
            g = lerp(-9.8, c.kind === "rope" ? -0.25 : 0.35, wet) * k,
            stiff = lerp(hair ? 0.05 : 0.06, 0.022, wet);
          for (let j = 1; j < c.p.length; j++) {
            const p = c.p[j],
              o = c.o[j],
              f = T * 0.7 + c.i * 1.9 - j * 0.55;
            v1.copy(p).sub(o).multiplyScalar(damp).clampLength(0, 0.07 * k); // ποτέ σαν μαστίγιο
            o.copy(p);
            p.add(v1);
            p.y += g * H * H;
            // αργά ρεύματα
            p.x += Math.sin(f) * 0.55 * wet * k * H * H;
            p.z += Math.sin(f * 0.83 + 1.3) * 0.5 * wet * k * H * H;
            v2.copy(c.off[j - 1]).applyQuaternion(qb).multiplyScalar(k).add(c.p[j - 1]);
            p.lerp(v2, stiff / j);
            if (j === 1 && !hair);
            else if (hair) S.forEach((s) => out(p, s[0], s[1]));
            else
              for (const [a, b, r] of C) {
                v2.copy(b).sub(a);
                const u = clamp(v3.copy(p).sub(a).dot(v2) / v2.lengthSq(), 0, 1);
                out(p, v3.copy(a).addScaledVector(v2, u), r);
              }
            if (wet > 0.5) p.y = Math.min(p.y, top - 0.012);
            else if (n.floor !== null && p.z > n.lip() && p.y < n.floor + 0.012) {
              p.y = n.floor + 0.012;
              o.lerp(p, 0.35); // τρίβεται στον πάγο
            }
          }
          for (let j = 1; j < c.p.length; j++) {
            v1.copy(c.p[j]).sub(c.p[j - 1]);
            c.p[j].copy(c.p[j - 1]).addScaledVector(v1, (c.off[j - 1].length() * k) / (v1.length() || 1));
          }
        }
      }
      // σημεία ➜ στροφές
      for (const c of L) {
        c.b[0].parent.getWorldQuaternion(qb);
        qc.copy(qb).multiply(c.q0);
        for (let j = 0; j < c.off.length; j++) {
          v1.copy(c.off[j]).applyQuaternion(qc).normalize();
          v2.copy(c.p[j + 1]).sub(c.p[j]).normalize();
          qa.setFromUnitVectors(v1, v2).multiply(qc);
          c.b[j].quaternion.copy(qb.invert()).multiply(qa);
          qb.copy(qa);
          qc.copy(qa);
        }
      }
    };
    n.settle = () => (on = false);
  }
  // Οι κόρες πιάνουν το λιγοστό φως: δύο αχνές κουκκίδες, για να βρίσκεις το πρόσωπο στο σκοτάδι πριν το δεις.
  let gleam = null;
  function eyes(n, X) {
    if (!GLOW) return;
    const h = n.bones.Head,
      c = h.getWorldPosition(new THREE.Vector3());
    gleam = gleam || new THREE.SpriteMaterial({ map: GLOW, color: 0x9fc4b8, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = gleam.clone();
    n.gleam = (v) => (m.opacity = 0.42 * v); // 0: σβηστά · 1: όπως είναι · ως 2
    [-1, 1].forEach((s) => {
      const e = new THREE.Sprite(m);
      e.scale.setScalar(0.08);
      e.position.set(c.x + s * X.eyes[0], c.y + X.eyes[1], c.z + X.eyes[2]);
      h.worldToLocal(e.position);
      h.add(e);
    });
  }

  const build = MON.build;
  if (!build) return;
  MON.build = (q) => {
    const n = build(q);
    if (n && MON.G[n.mon].x.chains) {
      n.wet = 0;
      n.floor = null;
      n.lip = () => -1e9;
      const u = n.g.position.clone();
      n.g.position.set(0, 0, 0);
      n.g.updateMatrixWorld(true);
      eyes(n, MON.G[n.mon].x);
      n.g.position.copy(u);
      chains(n, MON.G[n.mon].x);
    }
    return n;
  };

  // Ένα πλάσμα που το οδηγεί η πίστα: καμία λογική δική του, μόνο σώμα, κινήσεις και φωνή.
  MON.actor = (k) => {
    if (!MON.EXTRA[k] || !MON.G[k]) return null;
    const g = new THREE.Group(),
      n = MON.build({ g, nc: {}, k });
    if (!n) return null;
    const X = MON.G[k].x,
      I = X.info,
      A = Object.assign(n, { info: I, name: null, t: 0, over: false, next: null, rate: 1, mute: false });
    let shift = 0;
    // opt: { fade: δευτερόλεπτα, next: ποια ακολουθεί, at: από ποιο σημείο }
    A.play = (name, opt = {}) => {
      if (!I[name] || (name === A.name && I[name].loop)) return A;
      const flush = (A.name === "burst" && name === "climb") || (A.name === "climb" && name === "crawl") || (A.name === "reach" && name === "drag"),
        fade = opt.fade !== undefined ? opt.fade : flush && A.over ? 0 : A.name ? 0.35 : 0,
        a = (A.acts[name] = A.acts[name] || n.mixer.clipAction(n.clips[name]));
      // το climb τελειώνει πιο μπροστά από εκεί που άρχισε: η ομάδα παίρνει τη διαφορά την ίδια στιγμή
      if (A.name === "climb" && name !== "climb") shift = X.climb;
      if (shift) g.position.add(v1.set(0, 0, shift * g.scale.z).applyQuaternion(g.quaternion));
      shift = 0;
      a.setLoop(I[name].loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      a.clampWhenFinished = true;
      a.reset();
      a.time = opt.at || 0;
      a.timeScale = A.rate;
      if (fade) a.fadeIn(fade);
      else a.setEffectiveWeight(1);
      a.play();
      if (n.cur && n.cur !== a) fade ? n.cur.fadeOut(fade) : n.cur.stop();
      n.cur = a;
      Object.assign(A, { name, t: a.time, over: false, next: opt.next || null, wetTo: WET[name] ? 1 : 0 });
      n.floor = WET[name] ? null : g.position.y;
      n.mixer.update(0); // η στάση μπαίνει αμέσως: η ομάδα μπορεί μόλις να μετακινήθηκε
      return A;
    };
    // v: πόσο γρήγορα προχωρά η ομάδα (μ/δ)· ταιριάζει τον ρυθμό της κίνησης
    A.speed = (v) => {
      const w = A.name && I[A.name].v;
      A.rate = w ? clamp(v / (w * g.scale.z), 0.35, 1.8) : 1;
      if (n.cur) n.cur.timeScale = A.rate;
      return A;
    };
    A.tick = (dt) => {
      if (!g.visible) return A;
      const T = I[A.name];
      A.t += dt * A.rate;
      if (T && !T.loop && A.t >= T.t && !A.over) {
        A.over = true;
        if (A.next) A.play(A.next);
      }
      n.wet += ((A.name === "burst" ? (A.t < 1.1 ? 1 : 0) : A.wetTo) - n.wet) * Math.min(1, dt * 5);
      n.lip = A.name === "burst" || A.name === "climb" ? () => g.position.z : () => -1e9; // μέσα στην τρύπα δεν υπάρχει πάτωμα
      if (n.floor !== null) n.floor = g.position.y;
      MON.step(n, dt);
      return A;
    };
    A.free = () => {
      MON.actors.splice(MON.actors.indexOf(A) >>> 0, 1);
      g.parent && g.parent.remove(g);
      n.mixer.stopAllAction();
      n.mesh.skeleton.dispose && n.mesh.skeleton.dispose();
    };
    MON.actors.push(A);
    return A;
  };
  // Ό,τι χρειάζεται μια πίστα, πριν χτιστεί (js/40b-stages.js)
  MON.ask = (level) => (MON.FOR[level] || []).forEach(MON.need);
})();
