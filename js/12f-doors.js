// Οι πόρτες του ισογείου. Από τις δύο μεγάλες μπαίνει ο Στρατηγός: ανοίγουν μόλις φτάσει και κλείνουν πίσω του.
// Παλιά η ανατολική ήταν μια γκρίζα πλάκα, και περνούσε μέσα από τις δύο κλειστές.
const EDOOR = new THREE.Group();
const DOORS = (() => {
  const { put, bx, cy, lathe, STEEL } = PROPS,
    MT = KIT.mats(),
    B = (g, w, h, d, m, x, y, z, t) => boxUV(bx(g, w, h, d, m, x, y, z), t || 1.3);
  // φύλλο με έξι ταμπλάδες, σιδερένιες λάμες, πόμολο και στις δύο όψεις. Ο μεντεσές στο z = 0, πλάτος προς το +z
  const big = (g, w, h) => {
    B(g, 0.08, h, w, woodD, 0, h / 2, w / 2);
    [-1, 1].forEach((s) => {
      [0.27, 0.73].forEach((u) =>
        [
          [0.17, 0.24],
          [0.52, 0.36],
          [0.86, 0.18],
        ].forEach((v) => {
          B(g, 0.03, h * v[1], w * 0.36, woodM, s * 0.045, h * v[0], w * u);
          B(g, 0.03, h * v[1] - 0.2, w * 0.36 - 0.2, woodD, s * 0.056, h * v[0], w * u);
        }),
      );
      [0.3, 0.71].forEach((v) => {
        bx(g, 0.012, 0.09, w * 0.62, MT.iron, s * 0.062, h * v, w * 0.32);
        for (let i = 0; i < 5; i++) put(g, new THREE.SphereGeometry(0.02, 8, 6), STEEL, s * 0.068, h * v, 0.08 + i * w * 0.13);
      });
      bx(g, 0.014, 0.34, 0.1, MT.brass, s * 0.05, 1.18, w - 0.13);
      cy(g, 0.018, 0.018, 0.09, MT.brass, s * 0.09, 1.24, w - 0.13, 0, 0, Math.PI / 2);
      put(g, lathe([[0, -0.03], [0.036, -0.02], [0.044, 0.006], [0.03, 0.03], [0, 0.034]], 16), MT.brass, s * 0.14, 1.24, w - 0.13, 0, 0, (-s * Math.PI) / 2);
      bx(g, 0.016, 0.05, 0.018, PROPS.BLACK, s * 0.056, 1.1, w - 0.13);
    });
  };
  // κάσα με γείσο πάνω στον τοίχο x· s: προς τα πού κοιτάζει
  const frame = (x, s, z, w, h) => {
    [-1, 1].forEach((k) => {
      B(scene, 0.16, h + 0.06, 0.24, woodD, x, h / 2, z + k * (w / 2 + 0.12));
      B(scene, 0.05, h - 0.4, 0.1, woodM, x + s * 0.09, h / 2 + 0.1, z + k * (w / 2 + 0.12));
      B(scene, 0.22, 0.34, 0.3, woodD, x, 0.17, z + k * (w / 2 + 0.12));
    });
    B(scene, 0.18, 0.26, w + 0.5, woodD, x, h + 0.13, z);
    B(scene, 0.28, 0.07, w + 0.72, woodM, x + s * 0.02, h + 0.29, z);
    B(scene, 0.34, 0.04, w + 0.82, woodD, x + s * 0.03, h + 0.345, z);
  };
  // δυτική: οδηγεί στην αίθουσα των τσολιάδων (ο άξονάς της στο js/11)
  big(hdoor, 1.8, 3.2);
  frame(-14.92, 1, -8.05, 1.8, 3.2);
  {
    // λάμπα συναγερμού: σιδερένια βάση, σκούρο κόκκινο γυαλί (ανάβει το lamp, js/11), συρμάτινο πλέγμα
    const g = new THREE.Group();
    g.position.copy(lamp.position);
    g.rotation.z = -Math.PI / 2; // ο άξονάς της κοιτάζει μέσα στην αίθουσα (+x)
    scene.add(g);
    put(g, lathe([[0.17, -0.14], [0.17, -0.1], [0.135, -0.075], [0.125, -0.03], [0.11, -0.03]], 22), MT.iron);
    put(g, new THREE.SphereGeometry(0.1, 16, 12), PROPS.std(0x4a0906, 0.2, 0.1)).castShadow = false;
    [0, 1, 2].forEach((i) => (put(g, new THREE.TorusGeometry(0.128, 0.006, 5, 18, Math.PI), MT.iron, 0, 0, 0, 0, (i * Math.PI) / 3, 0).castShadow = false));
    put(g, new THREE.TorusGeometry(0.112, 0.006, 5, 22), MT.iron, 0, 0.064, 0, Math.PI / 2).castShadow = false;
    [0, 1, 2, 3].forEach((i) => put(g, new THREE.SphereGeometry(0.014, 6, 5), STEEL, Math.cos((i * Math.PI) / 2 + 0.7) * 0.15, -0.095, Math.sin((i * Math.PI) / 2 + 0.7) * 0.15));
  }
  // ανατολική: πίσω της μόνο σκοτάδι
  EDOOR.position.set(14.9, 0, D[1][1] - 0.9);
  big(EDOOR, 1.8, 3.2);
  scene.add(EDOOR);
  frame(14.92, -1, D[1][1], 1.8, 3.2);
  put(scene, new THREE.PlaneGeometry(1.8, 3.2), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }), 14.985, 1.6, D[1][1], 0, -Math.PI / 2, 0).castShadow = false;
  // το τέλος του πάνω διαδρόμου: πόρτα καρφωμένη με σανίδες
  {
    const g = new THREE.Group(),
      R = KIT.rnd(3);
    g.position.set(CX1 - 0.02, IY, DZ);
    scene.add(g);
    leaf(g, 1.15, 2.2, 0.06, 0, 1.12, 0, "z");
    g.traverse((o) => o.isMesh && (o.material = woodD));
    [-1, 1].forEach((k) => B(g, 0.12, 2.34, 0.14, woodD, -0.02, 1.17, k * 0.66));
    B(g, 0.12, 0.16, 1.46, woodD, -0.02, 2.36, 0);
    [[0.55, 1.1], [-0.5, 1.12], [0.06, 1.72]].forEach((q, i) => {
      const p = new THREE.Group();
      p.position.set(-0.1 - i * 0.02, q[1], 0);
      p.rotation.x = q[0];
      g.add(p);
      B(p, 0.035, 0.19 + R() * 0.04, 1.75, woodM, 0, 0, 0);
      [-0.76, -0.68, 0.7, 0.78].forEach((z) => put(p, new THREE.SphereGeometry(0.014, 6, 5), STEEL, -0.02, (R() - 0.5) * 0.09, z));
    });
  }
  ROOMS.forEach((r) => LINTELS.push(["z", (r.s < 0 ? CZ0 : CZ1) + r.s * 0.15, r.x - 0.55, r.x + 0.55, IY + 2.2, IY]));
  return [hdoor, EDOOR, wdoor].concat(ROOMS.map((r) => r.g));
})();
// Γυρίζει ένα φύλλο. Την πρώτη φορά που κουνιέται βγαίνει από τις ενώσεις των ακίνητων (js/40-speed.js).
const swing = (g, a) => {
  if (!g.userData.swung && Math.abs(a) > 1e-3) {
    g.userData.swung = true;
    SPEED.free(g);
  }
  g.rotation.y = a;
};
// Πόσο κοντά είναι ο Στρατηγός σε μια πόρτα, όταν μπαίνει ή βγαίνει
const generalAt = (d) => santa.visible && (st === "enter" || st === "leave") && Math.hypot(santa.position.x - d[0], santa.position.z - d[1]) < 3.4;
