// Μαλακή σκιά κάτω από τα πόδια, χωρίς ορατή άκρη. Ένα σχήμα και ένα υλικό για όλους.
const blob = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, "rgba(0,0,0," + 0.75 * Math.pow(1 - i / 8, 1.5) + ")");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
    geo = new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2);
  return () => {
    const o = new THREE.Mesh(geo, m);
    o.position.y = 0.035;
    o.userData.keep = true;
    return o;
  };
})();
// Κατασκευή ανθρώπινης φιγούρας από απλά στερεά (κύλινδροι, σφαίρες, σχήματα περιστροφής).
// Η «σκελετική» δομή (userData: body, up, torso, tL/kL, tR/kR, aL/eL, aR/eR) και οι θέσεις των
// αρθρώσεων δεν αλλάζουν: πάνω τους πατάνε η walk() και ο υπόλοιπος κώδικας.
// Τα χρώματα μένουν dim(c): το μενού εμφάνισης και η φυλακή βρίσκουν τα κομμάτια από το χρώμα τους.
// Κάθε φιγούρα που φτιάχνεται γράφεται εδώ· το js/02c-npc.js της κρεμάει το ρεαλιστικό σώμα.
const NPCQ = [];
function person(o) {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    U = { body },
    up = new THREE.Group();
  U.up = up;
  body.add(up);
  g.add(body);
  const F = o.fat || 1;
  if (o.elf) {
    o.pants = 0x3b4f66;
    o.glove = 0xffd23a;
  }
  // Καθαρά υλικά χωρίς «κόκκο»: δέρμα, δέρμα παπουτσιών/γαντιών, μέταλλο, ύφασμα.
  const GOLD = 0xd4af37,
    mat = (c) => {
      const m = new THREE.MeshStandardMaterial({ color: dim(c), roughness: 0.88, metalness: 0.02 });
      if (c === o.skin) m.roughness = 0.62;
      else if (c === GOLD) {
        m.roughness = 0.35;
        m.metalness = 0.8;
      } else if (c === o.boots || c === o.glove || c === 0x151515 || c === 0x0a0a0a)
        m.roughness = 0.55;
      else if (c === o.hair) m.roughness = 0.75;
      return m;
    };
  const cyl = (rt, rb, h, c, y, p) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 18), mat(c));
    m.position.y = y;
    (p || up).add(m);
    return m;
  };
  const sph = (r, c, x, y, z, sx, sy, sz, p) => {
    const big = r >= 0.1,
      mid = r >= 0.035;
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, big ? 24 : mid ? 14 : 8, big ? 16 : mid ? 10 : 6),
      mat(c),
    );
    m.position.set(x, y, z);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    (p || up).add(m);
    return m;
  };
  // Σχήμα περιστροφής από σημεία [ακτίνα, ύψος]: δίνει κορμό με μέση, στήθος και ώμους.
  const lathe = (pts, c, p) => {
    const m = new THREE.Mesh(
      new THREE.LatheGeometry(
        pts.map((q) => new THREE.Vector2(q[0], q[1])),
        20,
      ),
      mat(c),
    );
    (p || up).add(m);
    return m;
  };
  // λεκάνη
  lathe(
    [
      [0, 0.862],
      [0.08 * F, 0.866],
      [0.14 * F, 0.89],
      [0.162 * F, 0.94],
      [0.162 * F, 1.0],
    ],
    o.pants,
  ).scale.z = 0.9;
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  up.add(torso);
  U.torso = torso;
  torso.scale.set(F, 1, F * 0.9);
  // κορμός: στρίφωμα, μέση, στήθος, στρογγυλοί ώμοι, γιακάς
  lathe(
    [
      [0.168, 0.0],
      [0.172, 0.04],
      [0.166, 0.16],
      [0.176, 0.3],
      [0.198, 0.44],
      [0.208, 0.52],
      [0.196, 0.585],
      [0.15, 0.63],
      [0.1, 0.655],
      [0.085, 0.7],
      [0.07, 0.705],
    ],
    o.coat,
    torso,
  );
  if (o.trim) cyl(0.176, 0.176, 0.07, o.trim, 0.03, torso);
  if (o.gen) {
    [-1, 1].forEach((x) => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.08), mat(GOLD));
      e.position.set(x * 0.2, 0.64, 0);
      torso.add(e);
      sph(0.016, GOLD, x * 0.07, 0.4, 0.195, 1, 1, 0.5, torso);
      sph(0.016, GOLD, x * 0.07, 0.3, 0.18, 1, 1, 0.5, torso);
    });
  }
  if (o.belt) {
    cyl(0.176, 0.176, 0.06, 0x151515, 0.12, torso);
    sph(0.03, GOLD, 0, 0.12, 0.18, 1, 0.8, 0.3, torso);
  }
  // φερμουάρ και τσέπες
  sph(0.006, 0x999999, 0, 0.36, 0.184, 1, 40, 0.5, torso);
  [-1, 1].forEach((x) => {
    const pk = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.045, 0.012), mat(o.coat));
    pk.position.set(x * 0.1, 0.21, 0.139);
    pk.rotation.y = x * 0.62;
    torso.add(pk);
  });
  if (o.pack) {
    // σακίδιο: κύριο σώμα, καπάκι, εξωτερική τσέπη, λουριά
    sph(0.16, o.pack, 0, 0.36, -0.2, 1.05, 1.25, 0.6, torso);
    sph(0.13, o.pack, 0, 0.55, -0.19, 1.1, 0.5, 0.62, torso);
    sph(0.09, o.pack, 0, 0.27, -0.3, 1, 0.8, 0.5, torso);
    [-1, 1].forEach((x) => sph(0.03, 0x222222, x * 0.1, 0.45, 0.1, 0.5, 6, 0.4, torso));
  }
  if (o.santa) {
    sph(0.1, 0x8a9099, 0, 1.57, 0.1, 1, 1.3, 0.9);
    [-1, 1].forEach((x) => {
      const e = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 10, 8),
        new THREE.MeshBasicMaterial({ color: x < 0 ? 0xffc000 : 0x6a0000, fog: false }),
      );
      e.position.set(x * 0.055, 1.745, 0.138);
      e.scale.setScalar(x < 0 ? 1.6 : 0.8);
      e.userData.eye = x < 0 ? "y" : "r";
      up.add(e);
    });
    sph(0.07, 0x0a0a0c, 0, 1.66, 0.14, 1, 0.25, 0.3);
    for (let i = -4; i <= 4; i++) sph(0.006, 0x9aa0a8, i * 0.02, 1.66, 0.152, 1, 6, 0.4);
    sph(0.3, 0x3a2a1c, 0.08, 0.5, -0.3, 1, 1.3, 0.9, torso);
  }
  if (F > 1) sph(0.22, o.coat, 0, 0.24, 0.13, 1.1, 1, 1, torso);
  // λαιμός και κεφάλι
  cyl(0.05, 0.058, 0.12, o.skin, 1.56);
  const head = sph(0.14, o.skin, 0, 1.72, 0, 1, 1.1, 1.05);
  {
    // Το κάτω μισό στενεύει προς το πιγούνι και ο αυχένας μαζεύει. Το μπροστινό προφίλ μένει ίδιο,
    // ώστε μάτια, μύτη, στόμα και ό,τι προσθέτει άλλος κώδικας να ακουμπούν στην επιφάνεια.
    const ps = head.geometry.attributes.position;
    for (let i = 0; i < ps.count; i++) {
      const y = ps.getY(i);
      if (y < 0) {
        const t = -y / 0.14;
        ps.setX(i, ps.getX(i) * (1 - 0.2 * Math.pow(t, 1.4)));
        if (ps.getZ(i) < 0) ps.setZ(i, ps.getZ(i) * (1 - 0.14 * t));
      }
    }
    head.geometry.computeVertexNormals();
  }
  // μύτη: ράχη και βάση
  sph(0.022, o.skin, 0, 1.708, 0.142, 0.8, 1.35, 1.1);
  sph(0.02, o.skin, 0, 1.688, 0.14, 1.25, 0.6, 0.9);
  [-1, 1].forEach((x) => {
    if (!o.mask) {
      // ασπράδι, ίριδα, κόρη και μια μικρή λάμψη
      sph(0.026, 0xeeeae0, x * 0.055, 1.74, 0.118, 1.15, 0.72, 0.5);
      sph(0.0125, 0x4a3320, x * 0.055, 1.74, 0.128, 1, 1, 0.5);
      sph(0.007, 0x080808, x * 0.055, 1.74, 0.1325, 1, 1, 0.5);
      const hl = new THREE.Mesh(
        new THREE.SphereGeometry(0.0035, 6, 4),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      hl.position.set(x * 0.055 + 0.005, 1.7445, 0.136);
      up.add(hl);
      // βλέφαρο και φρύδι
      sph(0.027, o.skin, x * 0.055, 1.7505, 0.118, 1.2, 0.45, 0.55);
      const br = sph(0.02, o.hair || 0x1a120c, x * 0.056, 1.777, 0.126, 1.8, 0.3, 0.55);
      br.rotation.z = -x * 0.12;
    } else sph(0.022, 0xff1a1a, x * 0.055, 1.74, 0.13);
    // αυτί
    sph(0.034, o.skin, x * 0.138, 1.72, -0.005, 0.42, 1.15, 0.8);
  });
  if (!o.santa && !o.mask) {
    // χείλη
    sph(0.028, 0x8a4a42, 0, 1.662, 0.127, 1.35, 0.2, 0.45);
    sph(0.026, 0x7a3e38, 0, 1.654, 0.125, 1.15, 0.22, 0.45);
  }
  if (o.hair) sph(0.15, o.hair, 0, 1.78, -0.02, 1, 0.95, 1.05);
  if (o.beanie) {
    sph(0.155, o.beanie, 0, 1.83, 0, 1, 0.7, 1.05);
    cyl(0.16, 0.16, 0.06, o.beanie, 1.78);
    sph(0.045, 0xf2f2f2, 0, 1.93, 0);
  }
  if (o.elf) {
    sph(0.155, 0x3a6ea5, 0, 1.82, 0, 1, 0.55, 1.05);
    cyl(0.16, 0.16, 0.04, 0x2d5885, 1.77);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.12), mat(0x2d5885));
    br.position.set(0, 1.78, 0.16);
    up.add(br);
    // ποδιά και στήθος ποδιάς: κομμάτια κυλίνδρου που ακολουθούν το σώμα
    const wrap = (rt, rb, h, y, half) => {
      const mm = mat(0xf2f2ea);
      mm.side = THREE.DoubleSide;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(rt, rb, h, 12, 1, true, -half, half * 2),
        mm,
      );
      m.position.y = y;
      torso.add(m);
    };
    wrap(0.212, 0.176, 0.44, 0.29, 0.95);
    wrap(0.2, 0.214, 0.1, 0.56, 0.55);
  }
  if (o.santa) {
    if (!o.gen) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 12), mat(0xff3b5c));
      h.position.set(0, 2.04, -0.05);
      h.rotation.x = -0.35;
      up.add(h);
      cyl(0.165, 0.165, 0.06, 0xf2f2f2, 1.88);
      sph(0.05, 0xf2f2f2, 0, 2.22, -0.15);
    }
    sph(0.12, 0xf0f0f0, 0, 1.62, 0.09, 1, 1.2, 0.8);
    sph(0.08, 0xf0f0f0, 0, 1.7, 0.13, 1.6, 0.4, 0.6);
  }
  if (o.gen) {
    cyl(0.17, 0.17, 0.09, 0x3d4a2c, 1.86);
    cyl(0.2, 0.16, 0.13, 0x3d4a2c, 1.96);
    cyl(0.173, 0.173, 0.025, GOLD, 1.82);
    const bm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.15), mat(0x151a10));
    bm.position.set(0, 1.83, 0.17);
    up.add(bm);
    sph(0.03, GOLD, 0, 1.93, 0.19, 1, 1, 0.5);
  }
  const tw = (x, y, pp) => {
    const p = new THREE.Group();
    p.position.set(x, y, 0);
    (pp || body).add(p);
    return p;
  };
  const leg = (x) => {
    const t = tw(x, 0.92),
      k = new THREE.Group();
    k.position.y = -0.46;
    t.add(k);
    // μηρός, γόνατο, κνήμη με γάμπα
    sph(0.076, o.pants, 0, 0, 0, 1, 1, 1, t);
    cyl(0.076, 0.06, 0.46, o.pants, -0.23, t);
    sph(0.061, o.pants, 0, -0.46, 0, 1, 1, 1, t);
    cyl(0.06, 0.046, 0.42, o.pants, -0.21, k);
    // μπότα: αστράγαλος, σώμα, μύτη, σόλα, κορδόνια
    cyl(0.058, 0.064, 0.09, o.boots, -0.405, k);
    sph(0.06, o.boots, 0, -0.452, 0.04, 0.95, 0.62, 1.9, k);
    sph(0.05, o.boots, 0, -0.455, 0.15, 1, 0.72, 1.05, k);
    sph(0.062, 0x0a0a0a, 0, -0.485, 0.05, 0.98, 0.24, 2.45, k);
    const lc = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.008, 0.09), mat(0xd8d8d0));
    lc.position.set(0, -0.415, 0.085);
    lc.rotation.x = 0.35;
    k.add(lc);
    return [t, k];
  };
  [U.tL, U.kL] = leg(-0.09 * F);
  [U.tR, U.kR] = leg(0.09 * F);
  const arm = (x) => {
    const a = tw(x, 1.45, up),
      e = new THREE.Group();
    e.position.y = -0.3;
    a.add(e);
    // ώμος, μπράτσο, αγκώνας, πήχης, μανσέτα
    sph(0.066, o.coat, 0, 0.004, 0, 1, 1.08, 1, a);
    cyl(0.054, 0.046, 0.3, o.coat, -0.15, a);
    sph(0.047, o.coat, 0, -0.3, 0, 1, 1, 1, a);
    cyl(0.046, 0.038, 0.27, o.coat, -0.135, e);
    cyl(0.044, 0.044, 0.035, o.glove, -0.272, e);
    // παλάμη, τέσσερα δάχτυλα, αντίχειρας
    sph(0.036, o.glove, 0, -0.312, 0.004, 1, 1.25, 0.62, e);
    if (o.santa)
      for (let q = -1; q <= 1; q++) sph(0.014, 0x2a2220, q * 0.02, -0.41, 0.012, 1, 9, 1, e);
    else
      for (let q = 0; q < 4; q++)
        sph(
          0.011,
          o.glove,
          (q - 1.5) * 0.017,
          -0.362 - (q === 1 || q === 2 ? 0.006 : 0),
          0.008,
          1,
          2.7,
          1,
          e,
        );
    const th = sph(0.012, o.glove, x < 0 ? 0.038 : -0.038, -0.318, 0.018, 1, 2.1, 1, e);
    th.rotation.z = x < 0 ? 0.6 : -0.6;
    if (o.santa && x > 0) {
      const bl = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.55, 0.012),
        new THREE.MeshStandardMaterial({ color: 0xcfd6dc, metalness: 0.9, roughness: 0.25 }),
      );
      bl.position.set(0, -0.62, 0.07);
      bl.rotation.x = -0.9;
      e.add(bl);
    }
    return [a, e];
  };
  [U.aL, U.eL] = arm(-0.25 * F);
  [U.aR, U.eR] = arm(0.25 * F);
  g.add(blob());
  g.userData = U;
  g.scale.setScalar(o.s || 1);
  scene.add(g);
  NPCQ.push({ g, o });
  return g;
}
function walk(h, ph, amt) {
  const U0 = h.userData;
  U0.wAmt = amt;
  U0.aL.rotation.z = 0;
  U0.aR.rotation.z = 0;
  const U = h.userData,
    s = Math.sin(ph),
    c = Math.cos(ph),
    a = amt;
  U.tL.rotation.x = s * 0.85 * a;
  U.tR.rotation.x = -s * 0.85 * a;
  U.kL.rotation.x = (Math.max(0, -c) * 1.25 + Math.max(0, s) * 0.15) * a;
  U.kR.rotation.x = (Math.max(0, c) * 1.25 + Math.max(0, -s) * 0.15) * a;
  U.aL.rotation.x = -s * 0.95 * a;
  U.aR.rotation.x = s * 0.95 * a;
  const el = -0.25 - a * (0.75 + 0.25 * Math.abs(s));
  U.eL.rotation.x = el;
  U.eR.rotation.x = el;
  U.torso.rotation.y = -s * 0.16 * a;
  U.lean = a * 0.1;
  U.body.position.y = Math.abs(s) * 0.05 * a;
}
// Ο ήρωας δεν φτιάχνεται πια από στερεά. Εδώ μένει μόνο ο «σκελετός λογικής» του: άδειοι κόμβοι με
// τα ίδια ονόματα και τις ίδιες θέσεις αρθρώσεων, που το παιχνίδι στρίβει όπως πάντα (walk, σκύψιμο,
// σκαρφάλωμα). Το μοντέλο που φαίνεται το κρεμάει πάνω του το js/02b-human.js.
function heroRig() {
  const g = new THREE.Group(),
    N = (p, x, y) => {
      const o = new THREE.Group();
      o.position.set(x || 0, y || 0, 0);
      p.add(o);
      return o;
    },
    U = { hero: true };
  U.body = N(g);
  U.up = N(U.body);
  U.torso = N(U.up);
  U.tL = N(U.body, -0.09, 0.92);
  U.kL = N(U.tL, 0, -0.46);
  U.tR = N(U.body, 0.09, 0.92);
  U.kR = N(U.tR, 0, -0.46);
  U.aL = N(U.up, -0.25, 1.45);
  U.eL = N(U.aL, 0, -0.3);
  U.aR = N(U.up, 0.25, 1.45);
  U.eR = N(U.aR, 0, -0.3);
  g.add((U.blob = blob()));
  g.userData = U;
  scene.add(g);
  return g;
}
const player = heroRig();
const knife = new THREE.Mesh(
  new THREE.BoxGeometry(0.03, 0.03, 0.26),
  new THREE.MeshStandardMaterial({ color: dim(0xcfd4da), metalness: 0.85, roughness: 0.3 }),
);
knife.position.set(0, -0.32, 0.12);
player.userData.eR.add(knife);
var PRH = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 8), M(0x7a8088));
PRH.rotation.x = Math.PI / 2;
PRH.position.set(0, -0.3, 0.22);
PRH.visible = false;
player.userData.eR.add(PRH);
const santa = person({
  coat: 0x3f4d2e,
  pants: 0x2f3a25,
  skin: 0xd8c8bc,
  boots: 0x0e0e0e,
  glove: 0x0e0e0e,
  trim: 0xd4af37,
  belt: 1,
  mask: 1,
  santa: 1,
  gen: 1,
  s: 1.9,
  fat: 1.7,
});
const spot = new THREE.SpotLight(0xfff0d0, 1.8, 28, 0.55, 0.5);
spot.position.set(0.2, 1.5, 0.3);
// Κρέμεται από τη σκηνή και όχι από τον Στρατηγό: έτσι μετράει πάντα ως μία λάμπα, και η πρώτη εμφάνισή
// του δεν παγώνει την εικόνα (βλ. LIGHTS στο js/01-core.js). Τον ακολουθεί με το genLamp().
scene.add(spot, spot.target);
function genLamp() {
  spot.intensity = santa.visible ? 1.8 : 0;
  if (!santa.visible) return;
  santa.updateMatrixWorld();
  spot.position.set(0.2, 1.5, 0.3).applyMatrix4(santa.matrixWorld);
  spot.target.position.set(0, 0.8, 9).applyMatrix4(santa.matrixWorld);
}
const elves = [0, 1, 2, 3].map((i) => {
  const g = person({
    coat: 0x2fd16a,
    pants: 0xff3b5c,
    skin: 0xe3c9a8,
    boots: 0x4a2a1a,
    glove: 0x4a2a1a,
    hair: 0x6a3a1a,
    elf: 1,
    s: 0.66,
    who: ["worker1", "worker2", "worker3", "dave"][i], // πρόσωπο: PEOPLE στο js/02c-npc.js
  });
  g.userData.eid = i;
  return { g, wait: 0, tgt: null, ph: 0, alert: 0, dead: false, fall: 0, scream: false };
});
