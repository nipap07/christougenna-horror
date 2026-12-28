// ---- Ζώνες ----
// Όλος ο Πόλος (σπίτι, εργαστήριο, αίθουσα των τεράτων, φυλακή, εργοστάσιο) χτίζεται μία φορά στην αρχή. Εδώ
// μοιράζεται σε ζώνες, και κάθε στιγμή υπάρχει για τον σχεδιαστή μόνο η ζώνη που μπορεί να φανεί: ό,τι
// είναι πίσω από κλειστή πόρτα ή σε άλλο κτίριο κρύβεται ολόκληρο. Τα φώτα και όσοι κινούνται από
// ζώνη σε ζώνη μένουν έξω από τις ομάδες.
const ZONES = (() => {
  const Z = { pr: new THREE.Group(), fac: new THREE.Group(), ws: new THREE.Group(), west: new THREE.Group(), house: new THREE.Group() },
    m4 = new THREE.Matrix4(),
    b = new THREE.Box3(),
    v = new THREE.Vector3();
  // Τα όρια ενός αντικειμένου μαζί με ό,τι κρέμεται πάνω του (και με όλα τα αντίγραφα ενός InstancedMesh).
  const bounds = (o) => {
    b.makeEmpty();
    o.updateMatrixWorld(true);
    o.traverse((q) => {
      if (q.isLight || (!q.geometry && q.children.length)) return; // η αρχή μιας ομάδας δεν είναι κομμάτι της
      if (q.isSprite || !q.geometry) return void b.expandByPoint(v.setFromMatrixPosition(q.matrixWorld));
      if (!q.geometry.boundingBox) q.geometry.computeBoundingBox();
      const g = q.geometry.boundingBox;
      if (q.isInstancedMesh)
        for (let i = 0; i < q.count; i++) {
          q.getMatrixAt(i, m4);
          m4.premultiply(q.matrixWorld);
          b.expandByPoint(v.setFromMatrixPosition(m4));
        }
      else if (!q.isGroup) b.union(g.clone().applyMatrix4(q.matrixWorld));
    });
    return b;
  };
  // όσοι αλλάζουν ζώνη ή ακολουθούν τον παίκτη
  const roam = new Set([player, santa, spot, spot.target, cam, dust, NP, elfN, alexN, WATCH.g, GUIDE.grp, MOOD.sky].concat(elves.map((e) => e.g)));
  scene.children.slice().forEach((o) => {
    if (o.isLight || roam.has(o)) return;
    const q = bounds(o);
    if (q.isEmpty()) return;
    const z =
      q.max.z < -125 ? (q.max.z > -170.2 && q.min.z > -170.9 ? Z.fac : Z.pr)
        : q.max.z < ZN + (q.min.z < -60 ? 0.4 : 0.06) && q.min.z > -76 ? Z.ws
          : q.max.x < -14.98 && q.min.z > ZN && q.max.z < 21 ? Z.west
            : q.min.x > -17 && q.max.x < 46 && q.min.z > ZN - 1.5 && q.max.z < 24 ? Z.house
              : null;
    if (z) z.add(o);
  });
  for (const k in Z) {
    Z[k].userData.zone = true;
    // κρυμμένη ζώνη: ούτε οι θέσεις των αντικειμένων της ξαναϋπολογίζονται
    Z[k].updateMatrixWorld = function (f) {
      if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, f);
    };
    Z[k].name = "zone-" + k;
    scene.add(Z[k]);
  }
  NP.userData.zone = true;
  roam.forEach((o) => o && o !== NP && (o.userData.dyn = true));
  NPCQ.forEach((q) => (q.g.userData.dyn = true));
  // Τι θα έπρεπε να φαίνεται τώρα. Μια ζώνη που δεν έχει ετοιμαστεί δεν ζωγραφίζεται ούτε για ένα καρέ: το
  // js/40b-stages.js ρωτά το Z.need και κρατά το παιχνίδι ώσπου να γίνει.
  const see = { pr: false, fac: false, house: false, ws: false, west: false };
  Z.tick = () => {
    const h = !INT.on && !PRI.on;
    // το μαύρο άνοιγμα στο z = -170,6 χωρίζει φυλακή και εργοστάσιο: ποτέ δεν φαίνονται μαζί
    see.pr = PRI.on && !(PRI.fac && PL.z > -170.2);
    see.fac = PRI.on && (PRI.fac || PL.z > -171.6);
    see.house = h;
    see.ws = h && (WS.open || PL.z < ZN);
    see.west = h && (HALL.o < -0.02 || PL.x < -14.4);
    for (const k in see) Z[k].visible = see[k] && (STAGE.off || state !== "play" || !!STAGE.ok[k]);
  };
  Z.need = () => {
    const n = [];
    if (state !== "play") return n;
    Z.tick();
    if (LVL.on) return ["lvl"];
    if (INT.on) n.push("yard"), elfN.visible && n.push("people"), INT.back && n.push("house");
    for (const k in see) see[k] && n.push(k);
    if (see.west || PRI.on || AW.length) n.push("mon");
    return n;
  };
  return Z;
})();

// Εκκίνηση: τρέχει αφού έχουν φορτωθεί όλα τα αρχεία του Πόλου.
STAGE.begin();
loop();

// Δεύτερη είσοδος για δοκιμές: με ?prison στη διεύθυνση το παιχνίδι, μόλις πατηθεί το Play,
// προσπερνά την εισαγωγή και το σπίτι και ξεκινά κατευθείαν από το κελί της φυλακής.
if (/[?&]prison\b/.test(location.search)) {
  const t = setInterval(() => {
    if (state !== "play") return;
    clearInterval(t);
    try {
      if (INT.on) endIntro();
      startPrison();
    } catch (e) {
      console.error(e);
    }
  }, 200);
}
