// Σκαρφάλωμα μόνο από σκάλες.
//
// Παλιά ο παίκτης μπορούσε να σκαρφαλώσει σε οποιοδήποτε σημείο ενός τοίχου και να κινηθεί πλάγια
// πάνω του. Τώρα ανεβαίνει μόνο εκεί που υπάρχει σκάλα, και πάνω της κινείται μόνο πάνω-κάτω.
// Οι σκάλες είναι στα σημεία που χρειάζεται το παιχνίδι: στην πρόσοψη του εξώστη (για να ανέβεις
// στον πάνω όροφο), και στους τοίχους όπου καταλήγουν οι σωλήνες της οροφής.
// Το σκαρφάλωμα στη στοίβα με τα κουτιά και στους σωλήνες δεν αλλάζει.
const LAD = {
  N: [8],
  S: [TX],
  W: [TZ],
  E: [TZ],
  F: [-9, 9],
};
(function () {
  const wood = new THREE.MeshStandardMaterial({ color: dim(0x3a2414), roughness: 0.85 }),
    iron = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.5, metalness: 0.7 });
  // Μια σκάλα από ύψος y0 ως y1, στο σημείο (x, z), που «κοιτάζει» προς την κατεύθυνση ry.
  function ladder(x, z, y0, y1, ry, metal) {
    const g = new THREE.Group(),
      m = metal ? iron : wood,
      h = y1 - y0;
    [-0.28, 0.28].forEach((s) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.07), m);
      r.position.set(s, h / 2, 0);
      g.add(r);
    });
    for (let y = 0.3; y < h - 0.1; y += 0.34) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.05), m);
      r.position.set(0, y, 0);
      g.add(r);
    }
    g.position.set(x, y0, z);
    g.rotation.y = ry;
    scene.add(g);
    return g;
  }
  LAD.N.forEach((l) => ladder(l, ZN + 0.22, 0, WTOP, 0));
  LAD.S.forEach((l) => ladder(l, 14.78, IY, WTOP, Math.PI));
  LAD.W.forEach((l) => ladder(-14.78, l, 0, WTOP, Math.PI / 2));
  LAD.E.forEach((l) => ladder(14.78, l, 0, WTOP, -Math.PI / 2));
  LAD.F.forEach((l) => ladder(l, 7.62, 0, IY + 0.9, Math.PI));
  // Στις άλλες αίθουσες του ισογείου (αίθουσα των τσολιάδων, εργαστήριο) υπάρχει μία σιδερένια σκάλα
  // στη μέση κάθε μεγάλου τοίχου. Στον διάδρομο και στα δωμάτια του ορόφου δεν υπάρχει καμία.
  const save = lvl;
  lvl = "down";
  const GWL = gwWalls().filter((w) => Math.hypot(w.x1 - w.x0, w.z1 - w.z0) > 12);
  lvl = save;
  GWL.forEach((w) => {
    w.mid = Math.hypot(w.x1 - w.x0, w.z1 - w.z0) / 2;
    ladder((w.x0 + w.x1) / 2 + w.nx * 0.2, (w.z0 + w.z1) / 2 + w.nz * 0.2, 0, w.ym, Math.atan2(w.nx, w.nz), true);
  });

  let hintT = 0;
  const refuse = () => {
    climb = false;
    cWall = false;
    const n = performance.now();
    if (n - hintT > 1500) {
      hintT = n;
      say("You need a ladder to climb here.", 2000);
    }
  };
  // Ο έλεγχος γίνεται αμέσως μετά το παλιό tryClimb: αν μόλις άρχισε σκαρφάλωμα σε τοίχο και δεν
  // υπάρχει σκάλα κοντά, ακυρώνεται· αλλιώς ο παίκτης «κουμπώνει» πάνω στη σκάλα.
  const try0 = tryClimb;
  tryClimb = function () {
    const was = climb;
    try0();
    if (was || !climb || !cWall) return;
    if (cw === "G") {
      const w = GWL.find((q) => q.x0 === GW.x0 && q.z0 === GW.z0 && q.x1 === GW.x1 && q.z1 === GW.z1);
      if (!w || lvl !== "down" || Math.abs(GW.cx - w.mid) > 1.1) return refuse();
      GW.cx = cx = w.mid;
      gwSet();
      return;
    }
    const L = LAD[cw];
    let b = null;
    if (L) for (const l of L) if (b === null || Math.abs(cx - l) < Math.abs(cx - b)) b = l;
    if (b === null || Math.abs(cx - b) > 1.1) return refuse();
    cx = b;
    wallSet();
  };
  // ---- Εξέδρα (ράμπα) ψηλά στους τοίχους του χολ ----
  // Ένας στενός ξύλινος διάδρομος τρέχει κατά μήκος του βόρειου, του δυτικού και του ανατολικού
  // τοίχου, λίγο κάτω από τους σωλήνες. Οι σκάλες σταματούν πάνω του: από εκεί ο παίκτης περπατά
  // ως την επόμενη σκάλα, κατεβαίνει, ή συνεχίζει προς τα πάνω για να μπει στους σωλήνες.
  const CAT = WTOP - 2.1, // ύψος όπου πατάει ο παίκτης
    ZE = 6.6, // ως πού φτάνει η εξέδρα στους πλαϊνούς τοίχους (πριν από τον εξώστη)
    WID = 2.0, // πόσο προεξέχει από τον τοίχο
    HAT = 1.25, // βάθος της καταπακτής μπροστά σε κάθε σκάλα
    WALK = 0.95, // πόσο πιο έξω από τη σκάλα περπατά ο παίκτης (στη συνεχή λωρίδα)
    XE = 15 - 0.65 - WALK; // η γραμμή που περπατά στους πλαϊνούς τοίχους
  LAD.cat = CAT;
  LAD.on = false;
  {
    const plank = new THREE.MeshStandardMaterial({ color: dim(0x4a3220), roughness: 0.9 });
    if (typeof useTex === "function") useTex(plank, "floor", 6, 0.4, 0.5);
    const B = (w, h, d, m, x, y, z) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      o.receiveShadow = true;
      scene.add(o);
    };
    // Μια πλευρά της εξέδρας. Η εξωτερική λωρίδα είναι συνεχής· η εσωτερική (δίπλα στον τοίχο)
    // κόβεται μπροστά σε κάθε σκάλα, ώστε ο παίκτης να ανεβαίνει μέσα από καταπακτή και όχι
    // μέσα από τα σανίδια. along(l, d) δίνει τη θέση: l κατά μήκος του τοίχου, d απόσταση από αυτόν.
    const side = (l0, l1, lads, along, isX) => {
      const put = (a, b, d0, d1, h, m, y) => {
        const c = along((a + b) / 2, (d0 + d1) / 2),
          len = b - a,
          dep = d1 - d0;
        B(isX ? len : dep, h, isX ? dep : len, m, c[0], y, c[1]);
      };
      put(l0, l1, HAT, WID, 0.08, plank, CAT - 0.04);
      let a = l0;
      lads
        .slice()
        .sort((p, q) => p - q)
        .concat([1e9])
        .forEach((l) => {
          const b = Math.min(l1, l - 0.6);
          if (b > a) put(a, b, 0.05, HAT, 0.08, plank, CAT - 0.04);
          a = l + 0.6;
          // σιδερένιο πλαίσιο γύρω από την καταπακτή
          if (l < 1e8) {
            put(l - 0.62, l - 0.56, 0.05, HAT, 0.1, iron, CAT - 0.03);
            put(l + 0.56, l + 0.62, 0.05, HAT, 0.1, iron, CAT - 0.03);
          }
        });
      // κιγκλίδωμα στην έξω άκρη: κουπαστή, μεσαία ράβδος, κολονάκια, και δοκάρια στήριξης από κάτω
      put(l0, l1, WID - 0.06, WID, 0.06, iron, CAT + 0.98);
      put(l0, l1, WID - 0.05, WID - 0.01, 0.04, iron, CAT + 0.5);
      for (let l = l0 + 0.4; l < l1; l += 2.4) {
        put(l - 0.03, l + 0.03, WID - 0.06, WID, 0.98, iron, CAT + 0.49);
        put(l - 0.04, l + 0.04, 0.05, WID, 0.08, iron, CAT - 0.12);
      }
    };
    side(-15 + WID, 15 - WID, LAD.N, (l, d) => [l, ZN + d], true);
    side(ZN, ZE, LAD.W, (l, d) => [-15 + d, l], false);
    side(ZN, ZE, LAD.E, (l, d) => [15 - d, l], false);
  }
  // Πάνω στην εξέδρα: δεξιά-αριστερά περπατάς κατά μήκος του τοίχου (και στρίβεις στις γωνίες),
  // πάνω-κάτω πιάνεις τη σκάλα αν στέκεσαι μπροστά της. Στη σκάλα δεν υπάρχει πλάγια κίνηση.
  let hold = false, // για να μη «προσπερνά» την εξέδρα όποιος κρατά τον μοχλό πατημένο
    off = 0, // πόσο έξω από τη γραμμή της σκάλας στέκεται τώρα (0 = πάνω στη σκάλα)
    grab = 0; // +1 / -1 όσο πλησιάζει τη σκάλα για να ανέβει / κατέβει
  const ladAt = () => {
    const L = LAD[cw];
    if (L) for (const l of L) if (Math.abs(cx - l) < 0.55) return l;
    return null;
  };
  // μετακινεί τον παίκτη από τη γραμμή της σκάλας προς τη λωρίδα που περπατιέται
  const shift = () => {
    if (cw === "N") PL.z += off;
    else if (cw === "W") PL.x += off;
    else PL.x -= off;
  };
  const step0 = wallStep;
  wallStep = function (dt, fw, sd) {
    const hall = cw === "N" || cw === "W" || cw === "E",
      inSpan = cw === "N" || cx < ZE + 0.2;
    if (!hall || !inSpan) {
      off = 0;
      grab = 0;
      return step0(dt, fw, 0);
    }
    if (grab) {
      // κάνει ένα βήμα προς τον τοίχο και πιάνει τη σκάλα πριν αρχίσει να ανεβαίνει ή να κατεβαίνει
      off = Math.max(0, off - 3.2 * dt);
      cy = CAT;
      wallSet();
      shift();
      player.rotation.y = { N: Math.PI, W: -Math.PI / 2, E: Math.PI / 2 }[cw];
      if (off > 0) return;
      cy = CAT + grab * 0.16;
      grab = 0;
      return;
    }
    if (LAD.on) {
      if (Math.abs(fw) < 0.2) hold = false;
      if (off < WALK) {
        // μόλις ανέβηκε: ένα βήμα προς τα έξω, πάνω στα σανίδια
        off = Math.min(WALK, off + 3.2 * dt);
        cy = CAT;
        wallSet();
        shift();
        return;
      }
      const l = ladAt();
      if (!hold && l !== null && Math.abs(fw) > 0.3) {
        LAD.on = false;
        cx = l;
        grab = Math.sign(fw);
        return;
      }
      const dir = cw === "N" || cw === "E" ? 1 : -1;
      let nl = cx + sd * dir * 3.2 * dt;
      const cor = ZN + 0.65 + WALK; // η γωνία, πάνω στη γραμμή που περπατιέται
      if (cw === "N") {
        if (nl < -XE) {
          cw = "W";
          nl = cor;
        } else if (nl > XE) {
          cw = "E";
          nl = cor;
        }
      } else if (nl < cor) {
        nl = cw === "W" ? -XE : XE;
        cw = "N";
      } else nl = Math.min(nl, ZE);
      const px = PL.x,
        pz = PL.z;
      cx = nl;
      cy = CAT;
      cAbv = false;
      cUp = false;
      wallSet();
      shift();
      // κοιτάζει προς τα εκεί που περπατά, ή προς το χολ όταν στέκεται
      const mx = PL.x - px,
        mz = PL.z - pz;
      player.rotation.y = Math.hypot(mx, mz) > 1e-4 ? Math.atan2(mx, mz) : { N: 0, W: Math.PI / 2, E: -Math.PI / 2 }[cw];
      return;
    }
    const y0 = cy;
    step0(dt, fw, 0);
    // η σκάλα σταματά πάνω στην εξέδρα, είτε ανεβαίνεις είτε κατεβαίνεις
    if (climb && cWall && (y0 - CAT) * (cy - CAT) <= 0 && y0 !== cy && y0 !== CAT) {
      cy = CAT;
      LAD.on = true;
      hold = true;
      off = 0;
      wallSet();
    }
  };
  // όταν αφήνει τον τοίχο ή μπαίνει σε σωλήνα, δεν είναι πια στην εξέδρα
  const tick0 = setInterval(() => {
    if (LAD.on && (!climb || !cWall || cPipe)) LAD.on = false;
  }, 200);
  void tick0;
})();
