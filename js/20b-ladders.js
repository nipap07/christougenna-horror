// Σκαρφάλωμα μόνο από σκάλες.
//
// Παλιά ο παίκτης μπορούσε να σκαρφαλώσει σε οποιοδήποτε σημείο ενός τοίχου και να κινηθεί πλάγια
// πάνω του. Τώρα ανεβαίνει μόνο εκεί που υπάρχει σκάλα, και πάνω της κινείται μόνο πάνω-κάτω.
// Οι σκάλες είναι στα σημεία που χρειάζεται το παιχνίδι: στην πρόσοψη του εξώστη (για να ανέβεις
// στον πάνω όροφο), και στους τοίχους όπου καταλήγουν οι σωλήνες της οροφής.
// Το σκαρφάλωμα στη στοίβα με τα κουτιά και στους σωλήνες δεν αλλάζει.
const LAD = {
  N: [8],
  S: [TX + 1.9], // δίπλα στην εξώπορτα, όχι μπροστά της
  W: [TZ, 5.85],
  E: [TZ, 5.85],
  F: RAILX,
};
(function () {
  const wood = new THREE.MeshStandardMaterial({ color: dim(0x3a2414), roughness: 0.85 }),
    iron = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.5, metalness: 0.7 });
  // Μια σκάλα από ύψος y0 ως y1, στο σημείο (x, z), που «κοιτάζει» προς την κατεύθυνση ry.
  // top: πάνω από αυτό το ύψος έχει μόνο τους δύο ορθοστάτες, για να περνά κανείς ανάμεσά τους
  function ladder(x, z, y0, y1, ry, metal, top = 1e9) {
    const g = new THREE.Group(),
      m = metal ? iron : wood,
      h = y1 - y0;
    [-0.28, 0.28].forEach((s) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.07), m);
      r.position.set(s, h / 2, 0);
      g.add(r);
    });
    for (let y = 0.3; y < Math.min(h - 0.1, top); y += 0.34) {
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
  LAD.F.forEach((l) => ladder(l, 7.62, 0, IY + 0.9, Math.PI, false, IY));
  // Ο νότιος σωλήνας βγαίνει πάνω από την εξώπορτα και η σκάλα είναι δίπλα της. Δύο σιδερένιες μπάρες στον τοίχο τα
  // ενώνουν: μία για τα χέρια και μία για τα πόδια.
  LAD.S.forEach((l) =>
    [3, 6].forEach((k) => {
      const y = IY + 0.3 + 0.34 * (Math.floor((WTOP - 0.4 - IY - 0.3) / 0.34) + k - 3 + 1),
        b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, Math.abs(l - TX) + 0.35, 8), iron);
      b.rotation.z = Math.PI / 2;
      b.position.set((l + TX) / 2 - Math.sign(l - TX) * 0.17, y, 14.76);
      scene.add(b);
    }),
  );
  // Στις άλλες αίθουσες του ισογείου (αίθουσα των τεράτων, εργαστήριο) υπάρχει μία σιδερένια σκάλα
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
  const P0 = new THREE.Vector3();
  let R0 = 0;
  let J0 = 0,
    V0 = 0,
    F0 = false;
  const refuse = () => {
    climb = false;
    cWall = false;
    PL.copy(P0); // η άρνηση δεν μετακινεί τον παίκτη· ούτε τον κατεβάζει από το έπιπλο όπου πατά, γιατί θα έμενε μέσα του
    jy = J0;
    vy = V0;
    falling = F0;
    player.rotation.y = R0;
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
    P0.copy(PL);
    R0 = player.rotation.y;
    J0 = jy;
    V0 = vy;
    F0 = falling;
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
  // Υπάρχει εδώ κάτι για σκαρφάλωμα; Από αυτό ανάβει ή σβήνει το κουμπί Climb.
  const by = (w, q) => LAD[w].some((x) => Math.abs(q - x) < 1.1);
  // στον εξώστη, μπροστά στο άνοιγμα της κουπαστής: η σκάλα απ' όπου ανέβηκε
  const balc = () => {
    const l = lvl === "up" && !climb && PL.z > 7.6 && PL.z < 9.5 ? LAD.F.find((x) => Math.abs(PL.x - x) < 1.1) : undefined;
    return l === undefined ? null : l;
  };
  LAD.can = () => {
    if (INT.on && !LVL.on) return INT.dlgOn || TLK.on || $("note").style.display === "block"; // στην αυλή μόνο προχωρά τα λόγια
    if (climb || INT.on || PRI.on || TLK.on || TK.s >= 22) return true; // εκεί το ίδιο κουμπί κάνει και άλλες δουλειές
    const x = PL.x,
      z = PL.z;
    if (lvl === "up") return balc() !== null || (z > 13.2 && x < 14.4 && by("S", x)) || (x < -13 && by("W", z)) || (z < BE + 0.8 && Math.abs(x - TX) < 0.8);
    if (Math.hypot(x - TX, z - TZ) < 5.4) return true;
    if (z < ZN - 0.4 || x < -15.1) return GWL.some((w) => Math.hypot(x - (w.x0 + w.x1) / 2, z - (w.z0 + w.z1) / 2) < 1.7);
    return (z > 7.1 && by("F", x)) || (z < ZN + 1.6 && by("N", x)) || (x < -13.4 && by("W", z)) || (x > 13.4 && by("E", z));
  };
  setInterval(() => {
    const b = document.getElementById("bCl");
    if (b && state === "play") b.classList.toggle("off", !LAD.can());
  }, 200);
  // ---- Εξέδρα (ράμπα) ψηλά στους τοίχους του χολ ----
  // Ένας στενός ξύλινος διάδρομος τρέχει κατά μήκος του βόρειου, του δυτικού και του ανατολικού
  // τοίχου, λίγο κάτω από τους σωλήνες. Οι σκάλες σταματούν πάνω του: από εκεί ο παίκτης περπατά
  // ως την επόμενη σκάλα, κατεβαίνει, ή συνεχίζει προς τα πάνω για να μπει στους σωλήνες.
  const CAT = WTOP - 2.1, // ύψος όπου πατάει ο παίκτης
    ZE = 6.6, // ως πού φτάνει η εξέδρα στους πλαϊνούς τοίχους (πριν από τον εξώστη)
    WID = 2.0, // πόσο προεξέχει από τον τοίχο
    HAT = 1.25; // βάθος της καταπακτής μπροστά σε κάθε σκάλα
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
      const r0 = isX ? l0 : l0 + WID; // στη γωνία το κιγκλίδωμα δεν κόβει τον διάδρομο στη μέση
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
      put(r0, l1, WID - 0.06, WID, 0.06, iron, CAT + 0.98);
      put(r0, l1, WID - 0.05, WID - 0.01, 0.04, iron, CAT + 0.5);
      for (let l = l0 + 0.4; l < l1; l += 2.4) {
        if (l >= r0) put(l - 0.03, l + 0.03, WID - 0.06, WID, 0.98, iron, CAT + 0.49);
        put(l - 0.04, l + 0.04, 0.05, WID, 0.08, iron, CAT - 0.12);
      }
    };
    side(-15 + WID, 15 - WID, LAD.N, (l, d) => [l, ZN + d], true);
    side(ZN, ZE, LAD.W, (l, d) => [-15 + d, l], false);
    side(ZN, ZE, LAD.E, (l, d) => [15 - d, l], false);
  }
  // Πάνω στην εξέδρα ο παίκτης κινείται όπως παντού: ελεύθερα προς κάθε κατεύθυνση, με την ίδια
  // ταχύτητα, σκύψιμο και άλμα. Τον σταματούν ο τοίχος, το κιγκλίδωμα και οι καταπακτές. Στη σκάλα
  // ανεβαίνει ή κατεβαίνει πατώντας το κουμπί του σκαρφαλώματος όταν στέκεται κοντά στην καταπακτή.
  let off = 0, // βήμα προς τα έξω αμέσως μετά το ανέβασμα από τη σκάλα
    jy2 = 0, // ύψος άλματος πάνω στην εξέδρα
    jv = 0;
  const D0 = 0.62, // πιο κοντά στον τοίχο δεν πάει
    D1 = WID - 0.4; // ούτε πιο κοντά στο κιγκλίδωμα
  const HOLES = []; // [x0, x1, z0, z1] κάθε καταπακτής
  LAD.N.forEach((l) => HOLES.push([l - 0.75, l + 0.75, ZN, ZN + HAT + 0.05]));
  LAD.W.forEach((l) => HOLES.push([-15, -15 + HAT + 0.05, l - 0.75, l + 0.75]));
  LAD.E.forEach((l) => HOLES.push([15 - HAT - 0.05, 15, l - 0.75, l + 0.75]));
  const onDeck = (x, z) => {
    const n = z >= ZN + D0 && z <= ZN + D1 && Math.abs(x) <= 15 - D0,
      w = x >= -15 + D0 && x <= -15 + D1 && z >= ZN + D0 && z <= ZE,
      e = x <= 15 - D0 && x >= 15 - D1 && z >= ZN + D0 && z <= ZE;
    if (!n && !w && !e) return false;
    for (const h of HOLES) if (x > h[0] && x < h[1] && z > h[2] && z < h[3]) return false;
    return true;
  };
  // η κοντινότερη σκάλα της εξέδρας, αν ο παίκτης στέκεται δίπλα στην καταπακτή της
  const nearLad = () => {
    let best = null,
      bd = 2.1;
    const chk = (w, l, x, z) => {
      const d = Math.hypot(PL.x - x, PL.z - z);
      if (d < bd) {
        bd = d;
        best = [w, l];
      }
    };
    LAD.N.forEach((l) => chk("N", l, l, ZN + 0.65));
    LAD.W.forEach((l) => chk("W", l, -14.35, l));
    LAD.E.forEach((l) => chk("E", l, 14.35, l));
    return best;
  };
  const tryC = tryClimb;
  tryClimb = function () {
    if (!LAD.can()) return; // το κουμπί είναι σβηστό: δεν κάνει και δεν δείχνει τίποτα
    if (climb && LAD.over) return;
    LAD.over = null;
    LAD.dn = false;
    if (!INT.on && !PRI.on && !TLK.on && state === "play") {
      const l = balc();
      if (l !== null) return void stepDown(l);
    }
    if (LAD.on && climb && cWall) {
      const b = nearLad();
      if (!b) return;
      // πιάνει τη σκάλα στο ύψος της εξέδρας· από εκεί πάνω προς τους σωλήνες ή κάτω στο πάτωμα
      LAD.on = false;
      jy2 = jv = 0;
      cw = b[0];
      cx = b[1];
      cy = CAT;
      // η δυτική σκάλα δίπλα στον εξώστη ξεκινά από τον πάνω όροφο, όχι από το ισόγειο
      cAbv = cUp = cw === "W" && cx > MZ0 - 0.3;
      wallSet();
      return;
    }
    return tryC.apply(this, arguments);
  };
  // το κουμπί του άλματος πάνω στην εξέδρα κάνει άλμα, δεν αφήνει τον τοίχο
  const let0 = letGo;
  letGo = function () {
    if (climb && LAD.over) return; // μισό δευτερόλεπτο, πάνω στο κεφαλόσκαλο
    if (LAD.on && climb && cWall) {
      if (jy2 <= 0) jv = crouchAmt > 0.5 ? 6 : 7.2;
      return;
    }
    return let0.apply(this, arguments);
  };
  // ---- Η σκάλα του εξώστη, πάνω άκρη ----
  // Ο παίκτης περνά περπατώντας ανάμεσα στους ορθοστάτες, από το άνοιγμα της κουπαστής: ανεβαίνοντας μπροστά,
  // κατεβαίνοντας με την πλάτη, όπως σε κάθε σκάλα. LAD.over: τα σημεία που του μένουν να περάσει.
  const FZ = 7.19; // εκεί στέκεται όποιος κρατά τη σκάλα (wallSet, js/04)
  LAD.over = null;
  LAD.dn = false;
  function stepDown(l) {
    climb = cWall = true;
    cPipe = falling = false;
    cAbv = cUp = false;
    onR = 0;
    lvl = "down";
    cw = "F";
    cx = l;
    cy = IY;
    jy = vy = 0;
    manualT = 0; // η κάμερα γυρίζει πίσω του, ακόμη κι αν μόλις κοίταξε αλλού με το δάχτυλο
    LAD.dn = true;
    LAD.over = { dn: true, p: [[l, 8.55], [l, FZ]] };
  }
  function stepOver(dt) {
    const o = LAD.over,
      q = o.p[0],
      dx = q[0] - PL.x,
      dz = q[1] - PL.z,
      d = Math.hypot(dx, dz),
      m = 2.9 * dt;
    PL.y = Math.max(IY, PL.y - 5 * dt);
    player.rotation.y += ad(player.rotation.y, 0) * Math.min(1, dt * 12);
    if (d > m) {
      PL.x += (dx / d) * m;
      PL.z += (dz / d) * m;
      return;
    }
    PL.x = q[0];
    PL.z = q[1];
    o.p.shift();
    if (o.p.length) return;
    LAD.over = null;
    if (o.dn) return wallSet();
    climb = cWall = false;
    lvl = "up";
    PL.y = IY;
  }
  const step0 = wallStep;
  wallStep = function (dt, fw, sd) {
    if (cw === "F") {
      // Όσο κρατά τον μοχλό όπως τον είχε στον εξώστη, κατεβαίνει· αλλιώς όποιος έτρεχε προς τη σκάλα θα ξανανέβαινε αμέσως.
      if (fw <= 0) LAD.dn = false;
      else if (LAD.dn) fw = -fw;
      if (!LAD.over && fw > 0 && cy + fw * 2.2 * dt > IY) {
        cy = IY;
        LAD.over = { p: [[cx, 8.7]] };
      }
      if (LAD.over) return stepOver(dt);
    }
    // πλάγια, από την άκρη του σωλήνα ως τη σκάλα (ή αντίστροφα)· μόνο όταν φτάσει ανεβοκατεβαίνει
    if (LAD.slide && cw === "S") {
      const q = LAD.slide,
        m = 3 * dt;
      cx += clamp(q.to - cx, -m, m);
      wallSet();
      if (Math.abs(q.to - cx) < 0.01) {
        LAD.slide = null;
        if (q.then) q.then();
      }
      return;
    }
    LAD.slide = null;
    const hall = cw === "N" || cw === "W" || cw === "E",
      inSpan = cw === "N" || cx < ZE + 0.2;
    if (!hall || !inSpan) {
      LAD.on = false;
      return step0(dt, fw, 0);
    }
    if (LAD.on) {
      if (off > 0) {
        // μόλις ανέβηκε: ένα βήμα έξω από την καταπακτή, πάνω στα σανίδια
        const st = Math.min(off, 3.4 * dt);
        off -= st;
        if (cw === "N") PL.z += st;
        else if (cw === "W") PL.x += st;
        else PL.x -= st;
        PL.y = CAT;
        return;
      }
      const dx0 = Math.sin(camYaw) * fw - Math.cos(camYaw) * sd,
        dz0 = Math.cos(camYaw) * fw + Math.sin(camYaw) * sd,
        dd = Math.hypot(dx0, dz0);
      if (dd > 0.01) {
        const sp = runSpeed(MOVE) * (1 - crouchAmt * 0.5) * (1 - hurt * 0.3),
          nx = PL.x + (dx0 / dd) * sp * dt,
          nz = PL.z + (dz0 / dd) * sp * dt;
        if (onDeck(nx, nz)) PL.set(nx, PL.y, nz);
        else if (jy2 > 0.3 && Math.abs(nx) < 14.5 && nz > ZN + 0.5 && nz < 7.2) {
          // Πήδηξε πάνω από το κιγκλίδωμα (ή μέσα σε καταπακτή): πέφτει στο ισόγειο με τους κανόνες
          // πτώσης του παιχνιδιού, όπως όταν αφήνει έναν τοίχο.
          PL.set(nx, CAT + jy2, nz);
          LAD.on = false;
          LAD.air = 0;
          climb = false;
          cWall = false;
          lvl = "down";
          jy = CAT + jy2;
          vy = Math.min(jv, 0);
          falling = true;
          // Το άλμα από την εξέδρα «κοστίζει» όσο η πτώση από τον πάνω όροφο (περίπου το ένα τρίτο της
          // ζωής) και όχι όσο τα 7 μέτρα του πραγματικού ύψους, που θα το έκαναν σχεδόν πάντα θανατηφόρο.
          fallY = Math.min(jy, IY + 0.1);
          jy2 = jv = 0;
          return;
        } else if (onDeck(nx, PL.z)) PL.x = nx;
        else if (onDeck(PL.x, nz)) PL.z = nz;
        player.rotation.y += ad(player.rotation.y, Math.atan2(dx0, dz0)) * Math.min(1, dt * 10);
      }
      if (jv || jy2 > 0) {
        jy2 += jv * dt;
        jv -= 22 * dt;
        if (jy2 <= 0) {
          jy2 = jv = 0;
          snd(90, 0.15, "triangle", 0.3 * (1 - crouchAmt * 0.6), -30);
        }
      }
      PL.y = CAT + jy2;
      LAD.air = jy2 > 0.05 ? (jv > 0 ? 1 : -1) : 0;
      // ποιον τοίχο και ποιο σημείο του έχει δίπλα του (για την κάμερα και για τις σκάλες)
      const dn = PL.z - ZN,
        dw = PL.x + 15,
        de = 15 - PL.x;
      if (dn <= dw && dn <= de) {
        cw = "N";
        cx = PL.x;
      } else {
        cw = dw < de ? "W" : "E";
        cx = PL.z;
      }
      cy = CAT;
      cAbv = false;
      cUp = false;
      return;
    }
    const y0 = cy;
    step0(dt, fw, 0);
    // η σκάλα σταματά πάνω στην εξέδρα, είτε ανεβαίνεις είτε κατεβαίνεις
    if (climb && cWall && (y0 - CAT) * (cy - CAT) <= 0 && y0 !== cy && y0 !== CAT) {
      cy = CAT;
      wallSet();
      LAD.on = true;
      LAD.air = 0;
      off = 0.85;
      jy2 = jv = 0;
    }
  };
  // όταν αφήνει τον τοίχο ή μπαίνει σε σωλήνα, δεν είναι πια στην εξέδρα
  const tick0 = setInterval(() => {
    if (LAD.on && (!climb || !cWall || cPipe)) LAD.on = false;
  }, 200);
  void tick0;
})();
