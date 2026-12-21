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
  // πάνω στη σκάλα δεν υπάρχει πλάγια κίνηση
  const step0 = wallStep;
  wallStep = function (dt, fw) {
    return step0(dt, fw, 0);
  };
})();
