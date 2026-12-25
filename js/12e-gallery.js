const CAGES = []; // τα ανοιχτά φύλλα των κλουβιών, για να μην τα διαπερνά ο παίκτης (js/20c-body.js)
// Η αίθουσα των τεράτων: 60 μέτρα διάδρομος (οι τοίχοι και οι φιγούρες του είναι στο js/11). Εδώ παίρνει
// πέτρα και ξύλινες καμάρες, ένα ανοιχτό κλουβί για κάθε τέρας, πίνακες ανάμεσα, αλυσίδες από τα δοκάρια, βρεγμένο πάτωμα, και δύο
// φώτα που παλεύουν: κόκκινα φανάρια και παγωμένοι μπλε σωλήνες.
{
  const G = new THREE.Group(),
    { put, bx, cy, lathe, canvas, BLACK } = PROPS,
    MT = KIT.mats(),
    R = KIT.rnd(8),
    B = (w, h, d, m, x, y, z, t) => boxUV(bx(G, w, h, d, m, x, y, z), t || 1.6);
  scene.add(G);
  // βρεγμένες πλάκες: λεπτό σκούρο στρώμα νερού πάνω στο πάτωμα, και μακριές αντανακλάσεις κάτω από κάθε φως
  {
    const wet = put(G, new THREE.PlaneGeometry(60, 8), new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.27, metalness: 0.3, transparent: true, opacity: 0.62 }), -45, 0.012, -8, -Math.PI / 2, 0, 0);
    wet.castShadow = false;
    wet.receiveShadow = true;
    const streak = (x, c, w, l, o) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(l, w), new THREE.MeshBasicMaterial({ map: GLOW, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.02, -8);
      G.add(m);
      return m;
    };
    [-26, -47, -68].forEach((x) => streak(x, 0xff2a14, 1.5, 17, 0.2));
    [-36.5, -57.5].forEach((x) => streak(x, 0x4a80d0, 1.9, 19, 0.24));
  }
  // χαμηλή ομίχλη που σέρνεται στο πάτωμα
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: i % 3 ? 0x5a6c86 : 0x7a3a3a, transparent: true, opacity: 0.11, depthWrite: false }));
    m.scale.set(9, 1.7, 1);
    m.position.set(-19 - i * 3.5, 0.5, -8 + (R() - 0.5) * 5);
    G.add(m);
  }
  // κρύοι σωλήνες φωτισμού στο ταβάνι
  [-36.5, -57.5].forEach((x) => {
    const tube = new THREE.MeshBasicMaterial({ color: 0xbfe0ff });
    if (HDR_OK) tube.color.setRGB(1.5, 2.3, 3.4);
    bx(G, 0.34, 0.09, 2.5, MT.iron, x, 5.5, -8);
    cy(G, 0.045, 0.045, 2.2, tube, x, 5.42, -8, Math.PI / 2).castShadow = false;
    [-0.9, 0.9].forEach((q) => cy(G, 0.012, 0.012, 0.5, BLACK, x, 5.78, -8 + q));
    const h = WORKS.spr(0x7fb4ff, 4.2, 0.5);
    h.position.set(x, 5.38, -8);
    G.add(h);
    const l = new THREE.PointLight(0x7fb0ff, 1.15, 15, 1.5);
    l.position.set(x, 4.9, -8);
    scene.add(l);
  });
  // τρεις ζωγραφιές που επαναλαμβάνονται: το σπίτι τη νύχτα, παιδιά χωρίς πρόσωπο, ο Στρατηγός
  const paint = (f) =>
      canvas(256, 320, (x) => {
        const sky = x.createLinearGradient(0, 0, 0, 320);
        sky.addColorStop(0, "#14171d");
        sky.addColorStop(0.6, "#2b2622");
        sky.addColorStop(1, "#120d0a");
        x.fillStyle = sky;
        x.fillRect(0, 0, 256, 320);
        f(x);
        // πινελιές, ραγίσματα και σκοτάδι στις άκρες
        for (let i = 0; i < 700; i++) {
          x.fillStyle = "rgba(" + (R() < 0.5 ? "0,0,0," : "150,120,80,") + R() * 0.09 + ")";
          x.fillRect(R() * 256, R() * 320, 2 + R() * 22, 1 + R() * 3);
        }
        x.strokeStyle = "rgba(10,6,4,.28)";
        x.lineWidth = 0.6;
        for (let i = 0; i < 90; i++) {
          let a = R() * 256,
            b = R() * 320;
          x.beginPath();
          x.moveTo(a, b);
          for (let k = 0; k < 4; k++) x.lineTo((a += (R() - 0.5) * 26), (b += (R() - 0.5) * 26));
          x.stroke();
        }
        const v = x.createRadialGradient(128, 160, 60, 128, 160, 200);
        v.addColorStop(0, "rgba(0,0,0,0)");
        v.addColorStop(1, "rgba(0,0,0,.8)");
        x.fillStyle = v;
        x.fillRect(0, 0, 256, 320);
      }, { roughness: 0.42 }),
    ART = [
      (x) => {
        x.fillStyle = "#cfc7a8";
        x.beginPath();
        x.arc(186, 70, 20, 0, 6.3);
        x.fill();
        x.fillStyle = "#5b6470";
        x.fillRect(0, 236, 256, 84);
        x.fillStyle = "#0c0b0d";
        [[60, 236, 130, 92], [92, 236, 66, 150]].forEach((q) => x.fillRect(q[0], q[1] - q[3], q[2], q[3]));
        [[52, 144, 198, 144, 125, 96], [84, 88, 166, 88, 125, 30]].forEach((q) => (x.beginPath(), x.moveTo(q[0], q[1]), x.lineTo(q[2], q[3]), x.lineTo(q[4], q[5]), x.fill()));
        x.fillStyle = "#c98a34";
        [[76, 170], [160, 170], [118, 112]].forEach((q) => x.fillRect(q[0], q[1], 14, 20));
        x.strokeStyle = "#0c0b0d";
        [24, 226].forEach((X) => {
          x.lineWidth = 7;
          x.beginPath();
          x.moveTo(X, 260);
          x.lineTo(X + 4, 130);
          x.stroke();
          x.lineWidth = 2.5;
          for (let i = 0; i < 9; i++) {
            x.beginPath();
            x.moveTo(X + 3, 230 - i * 12);
            x.lineTo(X + (i % 2 ? 30 : -26), 196 - i * 13);
            x.stroke();
          }
        });
      },
      (x) => {
        [40, 84, 128, 172, 216].forEach((X, i) => {
          const h = [150, 124, 168, 132, 146][i];
          x.fillStyle = ["#3a2a26", "#24303a", "#40302a", "#2c3a30", "#3a3036"][i];
          x.beginPath();
          x.moveTo(X - 26, 300);
          x.lineTo(X - 15, 300 - h * 0.7);
          x.lineTo(X + 15, 300 - h * 0.7);
          x.lineTo(X + 26, 300);
          x.fill();
          x.fillStyle = "#b9a88c";
          x.beginPath();
          x.ellipse(X, 300 - h * 0.7 - 17, 14, 18, 0, 0, 6.3);
          x.fill();
          x.fillStyle = "#1a1310";
          x.beginPath();
          x.ellipse(X, 300 - h * 0.7 - 26, 15, 11, 0, Math.PI, 6.3);
          x.fill();
        });
      },
      (x) => {
        x.fillStyle = "#2c070c";
        x.beginPath();
        x.moveTo(26, 320);
        x.quadraticCurveTo(48, 190, 92, 170);
        x.quadraticCurveTo(76, 60, 128, 46);
        x.quadraticCurveTo(180, 60, 164, 170);
        x.quadraticCurveTo(208, 190, 230, 320);
        x.fill();
        x.fillStyle = "#070506";
        x.beginPath();
        x.ellipse(128, 118, 27, 42, 0, 0, 6.3);
        x.fill();
        x.fillStyle = "#e0c27a";
        [-11, 11].forEach((q) => (x.beginPath(), x.arc(128 + q, 106, 3.6, 0, 6.3), x.fill()));
        x.strokeStyle = "#8f6a26";
        x.lineWidth = 4;
        [[92, 170, 60, 320], [164, 170, 196, 320]].forEach((q) => (x.beginPath(), x.moveTo(q[0], q[1]), x.quadraticCurveTo(q[0], q[1] + 60, q[2], q[3]), x.stroke()));
      },
    ].map(paint),
    glow = [];
  const FX = [-24, -35, -46, -57, -68]; // εκεί στέκονται οι φιγούρες (js/11)
  [
    [-12, 1],
    [-4, -1],
  ].forEach(([z, s], side) => {
    // πέτρα ως κάτω, με ένα χαμηλό σοβατεπί
    B(60, 0.18, 0.12, woodD, -45, 0.09, z + s * 0.04);
    // κορνίζα στο ταβάνι
    B(60, 0.26, 0.2, woodD, -45, 5.86, z + s * 0.1);
    B(60, 0.1, 0.32, woodM, -45, 5.98, z + s * 0.14);
    FX.forEach((x, i) => {
      // κόγχη που έγινε κλουβί: μαύρο βάθος, σιδερένια κάγκελα, ανοιχτή πόρτα· δύο κολόνες, τόξο
      bx(G, 3.1, 3.4, 0.05, BLACK, x, 1.72, z + s * 0.05);
      for (let q = -1.4; q < 1.45; q += 0.2) cy(G, 0.017, 0.017, 3.4, MT.iron, x + q, 1.72, z + s * 0.16);
      [0.35, 1.72, 3.1].forEach((y) => bx(G, 3.05, 0.055, 0.03, MT.iron, x, y, z + s * 0.16));
      {
        const d = new THREE.Group();
        d.position.set(x + (side ? 1.52 : -1.52), 0, z + s * 0.26);
        d.rotation.y = (side ? 1 : -1) * s * (1.15 + 0.35 * R());
        G.add(d);
        const w = side ? -1 : 1;
        d.userData.len = w * 1.2;
        CAGES.push(d);
        for (let q = 0.08; q < 1.2; q += 0.185) cy(d, 0.017, 0.017, 3.0, MT.iron, w * q, 1.6, 0);
        [0.14, 1.1, 2.1, 3.06].forEach((y) => bx(d, 1.2, 0.055, 0.03, MT.iron, w * 0.6, y, 0));
        bx(d, 0.15, 0.24, 0.06, MT.rust || MT.iron, w * 1.12, 1.35, 0);
      }
      [-1.7, 1.7].forEach((q) => {
        B(0.34, 3.5, 0.24, woodM, x + q, 1.75, z + s * 0.12);
        B(0.44, 0.3, 0.32, woodD, x + q, 0.15, z + s * 0.14);
        B(0.44, 0.2, 0.32, woodD, x + q, 3.42, z + s * 0.14);
        [-0.08, 0.08].forEach((k) => B(0.035, 2.7, 0.02, woodD, x + q + k, 1.85, z + s * 0.245));
      });
      const arc = new THREE.Shape();
      arc.absarc(0, 0, 1.87, 0, Math.PI, false);
      arc.absarc(0, 0, 1.53, Math.PI, 0, true);
      const g = new THREE.ExtrudeGeometry(arc, { depth: 0.2, bevelEnabled: false, curveSegments: 22 }),
        uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 1.6, uv.getY(k) / 1.6);
      put(G, g, woodM, x, 3.5, z + s * 0.02 + (s < 0 ? -0.2 : 0));
      put(G, new THREE.CircleGeometry(1.55, 26, 0, Math.PI), BLACK, x, 3.44, z + s * 0.06, 0, s < 0 ? Math.PI : 0, 0);
      B(0.3, 0.42, 0.3, woodD, x, 5.22, z + s * 0.14); // κλειδί του τόξου
      // κερί σε μπρούτζινο βραχίονα, εναλλάξ
      const cx = x + ((i + side) % 2 ? 1.7 : -1.7);
      put(G, lathe([[0, -0.1], [0.05, -0.09], [0.06, 0], [0.05, 0.09], [0, 0.1]], 14), MT.brass, cx, 2.2, z + s * 0.25).scale.z = 0.5;
      put(G, new THREE.TorusGeometry(0.1, 0.012, 6, 14, Math.PI), MT.brass, cx, 2.18, z + s * 0.35, 0, Math.PI / 2, Math.PI);
      put(G, lathe([[0, 0], [0.05, 0.01], [0.06, 0.03], [0.03, 0.035], [0, 0.035]], 14), MT.brass, cx, 2.2, z + s * 0.45);
      candle(cx, 2.23, z + s * 0.45, 0.16, G);
      // πίνακας στο κενό ως την επόμενη κόγχη
      if (i === FX.length - 1) return;
      const px = x - 5.5,
        f = new THREE.Group();
      f.position.set(px, 2.75, z + s * 0.09);
      f.rotation.set(0, s > 0 ? 0 : Math.PI, (R() - 0.5) * 0.09);
      G.add(f);
      put(f, new THREE.PlaneGeometry(1.36, 1.7), ART[(i + side * 2) % 3], 0, 0, 0.012);
      [-1, 1].forEach((q) => (bx(f, 1.62, 0.13, 0.08, MT.brass, 0, q * 0.9, 0.02), bx(f, 0.13, 1.93, 0.08, MT.brass, q * 0.74, 0, 0.02), bx(f, 1.42, 0.03, 0.03, BLACK, 0, q * 0.825, 0.05), bx(f, 0.03, 1.7, 0.03, BLACK, q * 0.665, 0, 0.05)));
    });
  });
  // δοκάρια πάνω από κάθε κολόνα
  FX.forEach((x) => [-1.7, 1.7].forEach((q) => B(0.3, 0.32, 8, woodD, x + q, 5.84, -8, 2.2)));
  // αλυσίδες που κρέμονται από τα δοκάρια, άλλη ψηλά, άλλη ως το κεφάλι σου
  FX.forEach((x, i) =>
    [-1.7, 1.7].forEach((q, j) =>
      [-10.6, -9.1, -6.9, -5.4].forEach((z, k) => {
        if ((i + j + k) % 2) WORKS.chain(G, x + q, 5.7, z, 34 + ((i * 7 + k * 11 + j * 5) % 26), i + k);
      }),
    ),
  );
  // κόκκινα φανάρια εκεί που είναι τα φώτα
  const red = new THREE.MeshBasicMaterial({ color: 0xff2a18 });
  if (HDR_OK) red.color.setRGB(1.9, 0.16, 0.07);
  HALL.ls.forEach((l) => {
    const x = l.position.x,
      g = new THREE.Group();
    g.position.set(x, 4.62, -8);
    G.add(g);
    cy(g, 0.012, 0.012, 0.9, BLACK, 0, 0.98, 0);
    put(g, lathe([[0.26, 0], [0.2, 0.09], [0.06, 0.2], [0.03, 0.26], [0, 0.26]], 6), MT.iron, 0, 0.3, 0);
    put(g, lathe([[0, -0.06], [0.16, -0.04], [0.21, 0], [0, 0.01]], 6), MT.iron, 0, -0.3, 0);
    put(g, new THREE.CylinderGeometry(0.17, 0.15, 0.6, 6), red, 0, 0, 0).castShadow = false;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 6.283;
      cy(g, 0.012, 0.012, 0.62, MT.iron, Math.sin(a) * 0.185, 0, Math.cos(a) * 0.185);
    }
    const s = WORKS.spr(0xff2010, 2.6, 0.9);
    s.position.y = 0;
    g.add(s);
    glow.push(s.material);
  });
  HALL.glow = glow;
}
