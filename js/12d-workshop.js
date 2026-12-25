// Το εργαστήριο παιχνιδιών πίσω από τον βόρειο τοίχο: πάγκοι με εργαλεία, ράφια με παλιά παιχνίδια, ο ιμάντας
// που τύλιγε δώρα, ο φούρνος όπου καίγονται τα γράμματα. Τα ίδια τα αντικείμενα είναι στο js/12c-works.js.
{
  const B = (w, h, d, m, x, y, z, t) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      scene.add(boxUV(o, t || 1.4));
      return o;
    },
    wall = (w, h, d, x, y, z) => skin(box(w, h, d, 0x3a2a1e, x, y, z), "hWall"),
    OBP = (x, z, hw, hd, h) => OB.push([x, z, hw + 0.34, hd + 0.34, 0, h]),
    MT = KIT.mats(),
    R = KIT.rnd(5);
  const wt = woodTex();
  wt.repeat.set(5, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 35), new THREE.MeshStandardMaterial({ color: 0xffffff, map: wt, bumpMap: wt, bumpScale: 2, roughness: 0.7 }));
  useTex(fl.material, "floor", 9.3, 8.1);
  fl.receiveShadow = true;
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(0, 0.01, -52.5);
  scene.add(fl);
  skin(box(40.6, 0.3, 35.6, 0x140c08, 0, 5.15, -52.5), "hCeil");
  wall(40.6, 5, 0.3, 0, 2.5, -70.15);
  wall(0.3, 5, 35.6, -20.15, 2.5, -52.5);
  wall(0.3, 5, 35.6, 20.15, 2.5, -52.5);
  wall(28.45, 5, 0.3, -5.775, 2.5, -35.15);
  wall(10.45, 5, 0.3, 14.775, 2.5, -35.15);
  wall(1.1, 2.7, 0.3, 9, 3.65, -35.15);
  // δοκάρια της στέγης και ξύλινη ποδιά με κουπαστή γύρω γύρω
  // σκούρα από τον καπνό: τα καπέλα των λαμπών κόβουν το φως προς τα πάνω, και με το κανονικό ξύλο άσπριζαν
  const smoked = woodD.clone();
  smoked.color.setHex(0x2c231d);
  smoked.roughness = 0.9;
  [-42, -49, -56, -63].forEach((z) => B(40, 0.35, 0.35, smoked, 0, 4.8, z, 2.4));
  [-15, -5, 5, 15].forEach((x) => B(0.3, 0.35, 35, smoked, x, 4.6, -52.5, 2.4));
  [
    [40, 0.1, 0, -69.95],
    [0.1, 35, -19.95, -52.5],
    [0.1, 35, 19.95, -52.5],
  ].forEach((q) => {
    B(q[0], 1.05, q[1], woodD, q[2], 0.53, q[3], 1.9);
    B(q[0] + (q[1] > 1 ? 0.07 : 0), 0.07, q[1] + (q[0] > 1 ? 0.07 : 0), woodM, q[2], 1.08, q[3], 1.9);
    B(q[0] + (q[1] > 1 ? 0.05 : 0), 0.16, q[1] + (q[0] > 1 ? 0.05 : 0), woodD, q[2], 0.08, q[3], 1.9);
  });
  {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), E(0x5a1018));
    useTex(r.material, "rug", 3, 1.4, 0.42);
    r.receiveShadow = true;
    r.rotation.x = -Math.PI / 2;
    r.position.set(0, 0.024, -52);
    scene.add(r);
  }
  // πάγκοι στον βορινό τοίχο, με εργαλεία
  [-14, -6, 2, 10].forEach((x, i) => {
    table(4, 1, 1.2, x, 0, -68.8);
    OBP(x, -68.8, 2, 0.6, 9);
    [-1.5, -0.85, 0.1, 0.9, 1.5].forEach((o, k) => !(i === 2 && k > 2) && !(i === 3 && o > -1) && WORKS.tool(scene, i * 2 + k, x + o, 1.0, -68.75 + (R() - 0.5) * 0.5, R() * 6.3));
  });
  // μεγάλο τραπέζι στη μέση, σκαμνιά
  table(6, 0.9, 1.6, 0, 0, -52);
  OBP(0, -52, 3, 0.8, 9);
  [-2, 0, 2].forEach((o) => {
    WORKS.stool(scene, o, -50.7, 0.5);
    OBP(o, -50.7, 0.3, 0.3, 0.5);
  });
  // ο ιμάντας περιτυλίγματος, σταματημένος στη μέση της δουλειάς
  WORKS.belt(scene, 8, 1.4, 1.0, -10, -50);
  OBP(-10, -50, 4, 0.7, 9);
  [[-13.2, 0], [-12.85, 1], [-7.1, 2]].forEach((q) => WORKS.roll(scene, q[1], q[0], 1.11, -50, 1.0, 0));
  WORKS.gift(scene, 0, -11.6, 1.0, -50.1, 0.42, 0.3, 0.36, 0.2);
  WORKS.gift(scene, 1, -10.2, 1.0, -49.9, 0.34, 0.42, 0.34, -0.15);
  WORKS.gift(scene, 2, -8.6, 1.0, -50.05, 0.5, 0.24, 0.4, 0.1);
  KIT.crate(scene, 0.4, 0.34, 0.4, MT.wood, -9.4, 1.17, -50.1);
  // φούρνος: εδώ καίγονται τα γράμματα
  {
    const g = new THREE.Group();
    g.position.set(18.9, 0, -52);
    g.rotation.y = -Math.PI / 2;
    scene.add(g);
    WORKS.furnace(g);
  }
  OBP(18.9, -52, 1, 1.2, 9);
  // ραφιέρες με παιχνίδια: [x, y, z, στροφή, μέγεθος]
  const L = [];
  const rack = (x, z) => {
    const s = x < 0 ? 1 : -1;
    B(0.05, 3.2, 2.2, woodD, x - s * 0.27, 1.6, z);
    [-1.08, 1.08].forEach((q) => B(0.6, 3.2, 0.06, woodM, x, 1.6, z + q));
    [0.06, 0.77, 1.67, 2.57, 3.17].forEach((y) => B(0.6, 0.05, 2.1, woodM, x, y, z));
    B(0.05, 0.12, 2.1, woodD, x + s * 0.28, 0.72, z);
    OBP(x, z, 0.4, 1.1, 9);
    [0.8, 1.7, 2.6].forEach((y) => {
      for (let i = 0; i < 6; i++) if (R() > 0.12) L.push([x + s * 0.06, y, z - 0.88 + i * 0.35 + (R() - 0.5) * 0.05, s * (Math.PI / 2) + (R() - 0.5) * 1.1, 0.95 + R() * 0.45]);
    });
  };
  [-42, -48, -54, -60, -66].forEach((z) => rack(-19.4, z));
  [-41, -45, -62, -66].forEach((z) => rack(19.4, z));
  for (let i = 0; i < 12; i++) L.push([-2.6 + i * 0.47 + (R() - 0.5) * 0.2, 0.9, -52 + (R() - 0.5) * 1.0, R() * 6.3, 1 + R() * 0.5]);
  // σκορπισμένα στο πάτωμα, κυρίως γύρω από τους πάγκους· ο διάδρομος στη μέση μένει ελεύθερος
  for (let i = 0; i < 34; i++) L.push([-16.5 + R() * 33, 0.012, i % 3 ? -67 + R() * 9 : -57 + R() * 17, R() * 6.3, 1.1 + R() * 0.7]);
  L.slice(-34).forEach((q) => OB.push([q[0], q[2], 0.34, 0.34, 0, 0.45])); // τα παιχνίδια στο πάτωμα: τα προσπερνάς ή τα πηδάς
  WORKS.toys(L);
  // κασόνια και βαρέλια
  [
    [-18.5, -68.6],
    [-18.5, -67.4],
    [-18.5, -66.2],
    [18.5, -68.6],
    [17.3, -68.6],
    [18.5, -44.5],
  ].forEach((q) => {
    KIT.crate(scene, 1, 1, 1, MT.wood, q[0], 0.5, q[1]);
    OBP(q[0], q[1], 0.5, 0.5, 1.0);
  });
  [
    [17, -44],
    [18.3, -46.2],
    [-17, -46],
    [-17.4, -62],
  ].forEach((q) => {
    KIT.barrel(scene, q[0], q[1], 0.5, 1);
    OBP(q[0], q[1], 0.5, 0.5, 1.0);
  });
  // ο μαυροπίνακας: όποιος πιστεύει χαμογελά, όποιος έπαψε έχει ένα Χ πάνω του
  {
    const m = PROPS.canvas(512, 320, (x) => {
      x.fillStyle = "#18231d";
      x.fillRect(0, 0, 512, 320);
      for (let i = 0; i < 340; i++) {
        x.fillStyle = "rgba(200,210,200," + R() * 0.035 + ")";
        x.fillRect(R() * 512, R() * 320, 20 + R() * 90, 1 + R() * 5);
      }
      x.strokeStyle = "rgba(226,226,216,.85)";
      x.lineCap = "round";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(256, 24);
      x.lineTo(257, 298);
      x.stroke();
      ICONS.draw(x, "😈", 128, 48, 58, "rgba(232,226,214,.92)");
      ICONS.draw(x, "❤", 384, 48, 58, "rgba(232,226,214,.92)");
      const kid = (X, Y, sad, cut) => {
        x.strokeStyle = "rgba(226,226,216,.85)";
        x.lineWidth = 3;
        x.beginPath();
        x.arc(X, Y, 15, 0, 6.3);
        x.moveTo(X, Y + 15);
        x.lineTo(X, Y + 44);
        x.moveTo(X - 17, Y + 26 + (sad ? 8 : -6));
        x.lineTo(X, Y + 22);
        x.lineTo(X + 17, Y + 26 + (sad ? 8 : -6));
        x.moveTo(X - 11, Y + 64);
        x.lineTo(X, Y + 44);
        x.lineTo(X + 11, Y + 64);
        x.stroke();
        x.beginPath();
        x.arc(X, Y + (sad ? 11 : 3), 6, sad ? 3.6 : 0.4, sad ? 5.8 : 2.7);
        x.stroke();
        x.fillStyle = "rgba(226,226,216,.85)";
        x.fillRect(X - 7, Y - 5, 3, 4);
        x.fillRect(X + 4, Y - 5, 3, 4);
        if (!cut) return;
        x.strokeStyle = "rgba(190,40,34,.9)";
        x.lineWidth = 6;
        x.beginPath();
        x.moveTo(X - 26, Y - 18);
        x.lineTo(X + 25, Y + 62);
        x.moveTo(X + 24, Y - 20);
        x.lineTo(X - 25, Y + 60);
        x.stroke();
      };
      [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => kid(38 + (i % 4) * 60, 112 + Math.floor(i / 4) * 96, 1, 1));
      [0, 1].forEach((i) => kid(340 + i * 86, 128, 0, 0));
    });
    const g = new THREE.Group();
    g.position.set(-19.93, 2.6, -38);
    g.rotation.y = Math.PI / 2;
    scene.add(g);
    PROPS.put(g, new THREE.PlaneGeometry(3, 1.9), m, 0, 0, 0.02);
    [-1, 1].forEach((s) => (boxUV(PROPS.bx(g, 3.2, 0.1, 0.06, woodM, 0, s * 0.98, 0.02), 1.4), boxUV(PROPS.bx(g, 0.1, 2.06, 0.06, woodM, s * 1.55, 0, 0.02), 1.4)));
    PROPS.bx(g, 3, 0.04, 0.12, woodD, 0, -1.04, 0.08);
  }
  [-8, 0, 8].forEach((x) =>
    [-45, -58].forEach((z) => {
      WORKS.lamp(scene, x, 3.95, z, 5);
      const sp = WORKS.spr(0xffa840, 2.6, 0.8, true);
      sp.position.set(x, 3.92, z);
      scene.add(sp);
    }),
  );
  [-12, 0, 12].forEach((x) => nightWindow(x, 3.2, -69.92, 0, 1.2, 2));
  // πέντε ξύλιντα τέρατα στη σειρά, έτοιμοι για βάψιμο
  [0, 1, 2, 0, 1].forEach((k, i) => {
    const f = HALL.mk(k, 8.6 + i * 0.8, -68.8);
    f.g.scale.setScalar(0.3);
    f.g.position.y = 1.0;
  });
}
