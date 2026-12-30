// Στα τέσσερα: ο ήρωας με τη μορφή του Creature, όσο κρατά η ιδιότητά του (js/34-powers.js).
//
// Οι έτοιμες κινήσεις είναι όρθιες, γι' αυτό η στάση λύνεται εδώ, κάθε καρέ. Κάθε άκρο έχει σειρά: πατά σε ένα σημείο του κόσμου
// και μένει καρφωμένο εκεί όσο το σώμα περνά από πάνω του, μετά σηκώνεται και πάει εκεί όπου θα βρίσκεται ο ώμος ή ο γοφός του.
// Αργά πάει σταυρωτά, σαν ζώο που ψάχνει· γρήγορα καλπάζει: πίσω πόδια μαζί, μπροστινά μαζί, και η ράχη ανοιγοκλείνει.
//
//   QUAD.w        0 όρθιος, 1 στα τέσσερα (περνά από το ένα στο άλλο μέσα σε T δευτερόλεπτα)
//   QUAD.pre(I)   πριν από τον μίκτη των κινήσεων: βάζει πίσω όσα κόκαλα είχε γυρίσει
//   QUAD.post(…)  μετά: γράφει τη στάση πάνω στην όρθια, με βάρος w
// Τα καλούν μόνο το HUMAN.tick (js/02b-human.js). Όταν w = 0 δεν κάνουν τίποτα. Δοκιμή: tools/sim/powers.test.js creature
const QUAD = (() => {
  const S = {
      T: 0.24, // πέρασμα από όρθιος σε τέσσερα και πίσω
      hip: 0.66, // ύψος λεκάνης, σε μέρη του ύψους του αντρικού σώματος (μέτρα επί T.tall)
      back: -0.3, // πόσο πίσω από το κέντρο του παίκτη είναι η λεκάνη: έτσι το κεφάλι δεν βγαίνει έξω από το σώμα που σταματά στους τοίχους
      pelvis: 59, // κλίση μπροστά, μοίρες
      spine: [12, 8, 4],
      neck: -34,
      head: -44,
    },
    Q = { w: 0, low: 0, on: false, S, limb: [], slip: 0, ph: 0 },
    V = () => new THREE.Vector3(),
    qy = new THREE.Quaternion(),
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    qc = new THREE.Quaternion(),
    X = new THREE.Vector3(1, 0, 0),
    Y = new THREE.Vector3(0, 1, 0),
    Z = new THREE.Vector3(0, 0, 1),
    a0 = V(),
    b0 = V(),
    c0 = V(),
    dir = V(),
    bend = V(),
    el = V(),
    T = V(),
    F = V(),
    R = V(),
    P0 = V(),
    rad = Math.PI / 180,
    mix = (a, b, k) => a + (b - a) * k,
    ss = (k) => ((k = Math.max(0, Math.min(1, k))), k * k * (3 - 2 * k)),
    // [πάνω, μέση, άκρη, πλευρά, χέρι, σειρά στο αργό, σειρά στον καλπασμό]
    LIMB = [
      ["thigh_l", "calf_l", "foot_l", 1, 0, 0, 0],
      ["thigh_r", "calf_r", "foot_r", -1, 0, 0.5, 0.13],
      ["upperarm_l", "lowerarm_l", "hand_l", 1, 1, 0.75, 0.6],
      ["upperarm_r", "lowerarm_r", "hand_r", -1, 1, 0.25, 0.47],
    ],
    BODY_ = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"],
    ALL = BODY_.concat(...LIMB.map((l) => l.slice(0, 3))),
    was = {}, // η όρθια στάση αυτού του καρέ
    from = {}; // το ίδιο, για το ανακάτεμα
  const wp = V(),
    pp = V();
  let me = null,
    held = false,
    push = 0;
  ALL.forEach((n) => ((was[n] = new THREE.Quaternion()), (from[n] = new THREE.Quaternion())));
  LIMB.forEach((l) => Q.limb.push({ at: V(), up: V(), down: false, u: 0, ty: 0 }));

  Q.pre = (I) => {
    if (!held || me !== I) return;
    held = false;
    for (const n of ALL) I.bones[n].quaternion.copy(was[n]);
    I.bones.pelvis.position.copy(wp);
  };
  // γράφει στο κόκαλο μια στροφή του κόσμου
  const world = (b, q) => {
    b.quaternion.copy(b.parent.getWorldQuaternion(qc).invert().multiply(q));
    b.updateMatrixWorld(true);
  };
  // η στροφή του κόσμου που έχει το κόκαλο n σε όρθια στάση ηρεμίας, γερμένη μπροστά κατά deg και στριμμένη κατά yaw, roll
  const pose = (I, n, deg, yaw, roll) => {
    const r = I.rest[n];
    qb.copy(qy);
    if (yaw) qb.multiply(qa.setFromAxisAngle(Y, yaw));
    qb.multiply(qa.setFromAxisAngle(X, deg * rad));
    if (roll) qb.multiply(qa.setFromAxisAngle(Z, roll));
    return world(I.bones[n], qb.multiply(r.w).multiply(r.q));
  };
  const point = (b, c, to) => {
    // στρίβει το b ώστε το c να δείξει στο to
    b.getWorldPosition(a0);
    c.getWorldPosition(b0).sub(a0).normalize();
    qa.setFromUnitVectors(b0, el.copy(to).sub(a0).normalize());
    b.getWorldQuaternion(qb).premultiply(qa);
    world(b, qb);
  };
  const D3 = V(),
    M3 = V();
  // δύο κόκαλα ως το σημείο T, με τη μέση προς το bend
  const reach = (up, lo, end) => {
    up.getWorldPosition(a0);
    const l1 = lo.getWorldPosition(b0).distanceTo(a0),
      l2 = end.getWorldPosition(c0).distanceTo(b0);
    dir.subVectors(T, a0);
    const d = Math.max(Math.abs(l1 - l2) + 0.03, Math.min(dir.length(), (l1 + l2) * 0.992));
    dir.normalize();
    D3.copy(a0).addScaledVector(dir, d);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    bend.addScaledVector(dir, -bend.dot(dir)).normalize();
    M3.copy(a0).addScaledVector(dir, x).addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
    point(up, lo, M3);
    point(lo, end, D3);
  };

  // ok: επιτρέπεται τώρα (όχι σε σκάλα, σωλήνα, αέρα, χτύπημα)· sp: μέτρα το δευτερόλεπτο
  Q.post = (I, dt, sp, ok) => {
    const want = POW.fast && ok ? 1 : 0;
    if (!want && Q.w <= 0) return;
    Q.w = Math.max(0, Math.min(1, Q.w + (want ? dt : -dt) / (ok ? S.T : 0.12)));
    Q.on = Q.w > 0;
    Q.low = ss(Q.w); // πόσο χαμηλώνει η κάμερα
    if (Q.w <= 0) return void Q.limb.forEach((l) => (l.live = false));
    const w = ss(Q.w),
      B = I.bones,
      k = I.T.tall;
    me = I;
    for (const n of ALL) from[n].copy(was[n].copy(B[n].quaternion));
    wp.copy(B.pelvis.position);
    held = true;
    player.updateMatrixWorld(true);
    qy.setFromAxisAngle(Y, player.rotation.y);
    F.set(0, 0, 1).applyQuaternion(qy);
    R.set(1, 0, 0).applyQuaternion(qy);
    // ρυθμός: δρασκελιές το δευτερόλεπτο, και τι μέρος της καθεμιάς πατά το κάθε άκρο
    const f = 1.15 + 0.2 * sp,
      go = ss((sp - 0.25) / 0.7),
      ga = ss((sp - 2.6) / 2),
      ST = Math.min(0.62, (mix(0.62, 0.86, ga) * f) / Math.max(sp, 0.4)); // όσο φτάνουν τα χέρια χωρίς να γλιστρήσουν
    if (go > 0) Q.ph = (Q.ph + dt * f * Math.max(0.35, go)) % 1;
    const c = Math.sin(Q.ph * 6.2832), // καλπασμός: η ράχη ανοίγει όταν απλώνονται τα μπροστινά
      br = Math.sin((performance.now() / 1000) * 2.1) * (1 - go),
      flex = ga * c * 9,
      sway = (1 - ga) * go * c * 0.11,
      y0 = player.position.y;
    // μπροστά σε τοίχο μαζεύεται προς τα πίσω, για να μη χωθεί το κεφάλι
    let near = 0;
    if (typeof BODY !== "undefined") for (const r of [0.45, 0.75]) if (!near && !BODY.free(player.position.x + F.x * r, player.position.z + F.z * r)) near = (0.95 - r) * 0.75;
    push += (near - push) * Math.min(1, dt * 12);
    // λεκάνη και ράχη
    const p = B.pelvis,
      hy = (S.hip + ga * 0.05 * Math.sin(Q.ph * 6.2832 + 2.2) - (1 - go) * 0.05 + br * 0.008) * k;
    pose(I, "pelvis", S.pelvis + flex, sway, 0);
    P0.copy(player.position).addScaledVector(F, (S.back - push) * k);
    P0.y = y0 + hy;
    p.getWorldPosition(pp);
    p.position.copy(p.parent.worldToLocal(T.copy(pp).lerp(P0, w)));
    p.updateMatrixWorld(true);
    let a = S.pelvis + flex;
    ["spine_01", "spine_02", "spine_03"].forEach((n, i) => pose(I, n, (a += S.spine[i] - flex * 0.75), -sway * (0.3 + i * 0.4), sway * 0.6));
    pose(I, "neck_01", (a += S.neck), 0, 0);
    pose(I, "Head", (a += S.head) + br * 2, 0, 0);
    // άκρα
    LIMB.forEach((l, i) => {
      const L = Q.limb[i],
        [nu, nl, ne, s, arm, o1, o2] = l,
        up = B[nu],
        lo = B[nl],
        end = B[ne],
        o = o1 + ((((o2 - o1 + 0.5) % 1) + 1) % 1 - 0.5) * ga, // από τον κοντύτερο δρόμο
        u = (Q.ph + o + 1) % 1,
        h = (arm ? 0.1 : 0.13) * k, // ύψος του καρπού και του αστραγάλου πάνω από το πάτωμα
        x = (arm ? 0.21 : 0.17) * k * s,
        reachF = (sp * ST) / f / 2;
      up.getWorldPosition(a0);
      // εκεί που θέλει να πατήσει: κάτω από την άρθρωσή του, μπροστά κατά μισό πέρασμα
      const base = T.copy(player.position).addScaledVector(R, x);
      base.addScaledVector(F, a0.sub(player.position).dot(F) + (arm ? 0.06 : 0.1) * k);
      if (go < 0.02) base.addScaledVector(F, (arm ? 0.1 : -0.06) * s * k);
      else base.addScaledVector(F, reachF);
      base.y = y0 + h;
      let lift = 0;
      if (!L.live) (L.live = true), L.at.copy(base), (L.down = true);
      if (go < 0.02) {
        // στέκεται: ό,τι έμεινε μακριά έρχεται ήρεμα στη θέση του
        const d = Math.hypot(L.at.x - base.x, L.at.z - base.z);
        if (d > 0.02) (lift = Math.min(0.08, d * 0.4)), L.at.lerp(base, Math.min(1, dt * 9));
        L.down = true;
      } else if (u < ST) {
        if (!L.down) (L.down = true), L.at.copy(base);
      } else {
        if (L.down) (L.down = false), L.up.copy(L.at);
        const e = (u - ST) / (1 - ST);
        L.at.copy(L.up).lerp(base, ss(e));
        lift = Math.sin(Math.PI * e) * (arm ? 0.17 : 0.13) * mix(0.8, 1.25, ga) * k;
      }
      L.at.y = y0 + h;
      T.copy(L.at);
      T.y += lift;
      const roll = L.down ? ss((u / ST - 0.55) / 0.45) * go : 1 - 0.8 * ss((u - ST) / (1 - ST));
      if (arm && L.down) T.y += Math.sin(roll * 0.6) * 0.2 * k; // ο καρπός σηκώνεται πάνω από τα δάχτυλα, που μένουν στο πάτωμα
      // αγκώνες έξω και πίσω, γόνατα μπροστά και λίγο έξω
      if (arm) bend.copy(R).multiplyScalar(s * 0.75).addScaledVector(F, -0.55).addScaledVector(Y, 0.5);
      else bend.copy(F).addScaledVector(R, s * 0.38).addScaledVector(Y, 0.25);
      reach(up, lo, end);
      // παλάμη και πέλμα: όσο πατούν είναι επίπεδα και η φτέρνα σηκώνεται πριν φύγει· στον αέρα κρέμονται
      if (arm) {
        // η παλάμη κοιτά κάτω, τα δάχτυλα μπροστά και λίγο έξω
        qb.copy(qy).multiply(qa.setFromAxisAngle(X, 0.06 + roll * 0.6)).multiply(qa.setFromAxisAngle(Y, s * 0.3));
        const r = I.rest[ne];
        // στην ηρεμία το χέρι δείχνει στο πλάι: το φέρνουμε μπροστά με τον δικό του άξονα (καρπός ➜ μεσαίο δάχτυλο)
        qb.multiply(Q.palm(I, ne, s)).multiply(r.w).multiply(r.q);
        world(end, qb);
      } else {
        const r = I.rest[ne];
        qb.copy(qy).multiply(qa.setFromAxisAngle(Y, s * 0.12)).multiply(qa.setFromAxisAngle(X, 0.3 + roll * 0.75)).multiply(r.w).multiply(r.q);
        world(end, qb);
      }
      L.err = end.getWorldPosition(c0).distanceTo(T);
    });
    if (w < 1) for (const n of ALL) B[n].quaternion.copy(qa.copy(from[n]).slerp(B[n].quaternion, w));
    player.updateMatrixWorld(true);
  };
  // Στροφή που παίρνει το χέρι από τη στάση ηρεμίας και το ξαπλώνει: δάχτυλα στο +z, ράχη της παλάμης στο +y. Βρίσκεται μία φορά.
  const PALM = {};
  const m4 = new THREE.Matrix4(),
    m5 = new THREE.Matrix4();
  Q.palm = (I, n, s) => {
    const key = n + (HUMAN.girl ? "f" : "");
    if (PALM[key]) return PALM[key];
    const e = n.slice(-2),
      r = I.rest[n],
      qw = new THREE.Quaternion().copy(r.w).multiply(r.q),
      dirOf = (c) => I.bones[c + e].position.clone().applyQuaternion(qw).normalize(),
      f = dirOf("middle_01"), // προς τα δάχτυλα
      side = dirOf("index_01").sub(dirOf("pinky_01")), // μικρό ➜ δείκτης
      up = V().crossVectors(side, f).multiplyScalar(s).normalize();
    side.crossVectors(up, f).normalize();
    m4.makeBasis(side, up, f).transpose();
    m5.identity();
    return (PALM[key] = new THREE.Quaternion().setFromRotationMatrix(m4));
  };
  return Q;
})();
