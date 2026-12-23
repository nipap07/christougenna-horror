// σωλήνες (γκρι): μπαίνεις μέσα και μπουσουλάς, τρύπα κάθε 2 m.
const PY = 10,
  PYf = PY - 0.62,
  TREE_TOP = PYf,
  WTOP = PYf,
  PR = 0.85;
const sq = (h1, h2, d) => {
    const sh = new THREE.Shape();
    sh.moveTo(-h1, -h1);
    sh.lineTo(h1, -h1);
    sh.lineTo(h1, h1);
    sh.lineTo(-h1, h1);
    sh.closePath();
    const ho = new THREE.Path();
    ho.moveTo(-h2, -h2);
    ho.lineTo(-h2, h2);
    ho.lineTo(h2, h2);
    ho.lineTo(h2, -h2);
    ho.closePath();
    sh.holes.push(ho);
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return g;
  },
  fr = (a, b) => {
    const sh = new THREE.Shape();
    sh.moveTo(-a, -a);
    sh.lineTo(a, -a);
    sh.lineTo(a, a);
    sh.lineTo(-a, a);
    sh.closePath();
    const ho = new THREE.Path();
    ho.moveTo(-b, -b);
    ho.lineTo(-b, b);
    ho.lineTo(b, b);
    ho.lineTo(b, -b);
    ho.closePath();
    sh.holes.push(ho);
    return new THREE.ShapeGeometry(sh);
  };
// Χαμηλό metalness: χωρίς αντανακλάσεις περιβάλλοντος, ένα «πολύ μεταλλικό» υλικό βγαίνει σχεδόν μαύρο.
const PM = new THREE.MeshStandardMaterial({
    color: 0x8d9096,
    metalness: 0.3,
    roughness: 0.45,
    side: THREE.DoubleSide,
  }),
  PM2 = new THREE.MeshStandardMaterial({ color: 0x6f7378, metalness: 0.3, roughness: 0.5 });
useTex(PM, "pipe", 1, 1);
useTex(PM2, "pipe", 1, 1);
// Οι αεραγωγοί και οι σωλήνες της οροφής είναι όλοι σε μία ομάδα: στην τελευταία νύχτα (js/21) λείπουν, και
// κρύβονται μονομιάς. Η ένωση για ταχύτητα γίνεται μέσα στην ομάδα (js/40-speed.js, zone).
const DUCT = new THREE.Group();
DUCT.userData.zone = true;
scene.add(DUCT);
const duct = (w, h, d, x, y, z, m) => {
    const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || PM2);
    q.position.set(x, y, z);
    DUCT.add(boxUV(q, 2.6)); // η σκουριά στο ίδιο μέγεθος παντού, όσο μακριά κι αν πάει ο αεραγωγός
    return q;
  },
  pipeX = (x0, x1, z, y, r) => duct(Math.abs(x1 - x0), 2 * r, 2 * r, (x0 + x1) / 2, y, z),
  pipeZ = (z0, z1, x, y, r) => duct(2 * r, 2 * r, Math.abs(z1 - z0), x, y, (z0 + z1) / 2),
  pipeY = (y0, y1, x, z, r) => duct(2 * r, Math.abs(y1 - y0), 2 * r, x, (y0 + y1) / 2, z);
const cam2 = new THREE.PerspectiveCamera(60, 1, 0.1, 90);
cam2.up.set(0, 0, -1);
const pmk = [];
{
  const o = PR + 0.04,
    w = 2 * PR + 0.16,
    basic = (c, two) => new THREE.MeshBasicMaterial({ color: c, side: two ? THREE.DoubleSide : THREE.FrontSide }),
    HOLE = basic(0),
    RIM = basic(0x4a4d52, true),
    BULB = basic(0xffc070),
    gHole = new THREE.PlaneGeometry(0.34, 0.34),
    gRim = fr(0.235, 0.17),
    gBulb = new THREE.SphereGeometry(0.06, 8, 6),
    gRing = sq(PR + 0.14, PR + 0.075, 0.12);
  {
    const uv = gRing.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.6, uv.getY(i) / 2.6);
  }
  const put = (g, m, x, y, z, rx, ry) => {
    const q = new THREE.Mesh(g, m);
    q.position.set(x, y, z);
    q.rotation.set(rx || 0, ry || 0, 0);
    DUCT.add(q);
    return q;
  };
  // Ένα κομμάτι αεραγωγού κατά μήκος του x (ax = 0) ή του z (ax = 1): τέσσερα φύλλα, διάδρομος, φλάντζες με
  // κρεμάστρες και λαμπάκι ανάμεσά τους, τρύπες στο πάτωμα.
  const run = (ax, a0, a1, rings, bulb, holes) => {
    const L = a1 - a0,
      c = (a0 + a1) / 2,
      at = (u, v) => (ax ? [TX + v, u] : [u, TZ + v]),
      side = (h, t, y, v) => duct(ax ? t : L, h, ax ? L : t, at(c, v)[0], PY + y, at(c, v)[1]);
    side(0.08, w, o, 0);
    side(0.08, w, -o, 0);
    side(w, 0.08, 0, o);
    side(w, 0.08, 0, -o);
    side(0.06, 1.1, PYf - 0.03 - PY, 0);
    rings.forEach((u) => {
      const [x, z] = at(u, 0);
      put(gRing, PM2, x, PY, z, 0, ax ? 0 : Math.PI / 2);
      pipeY(PY + PR, H, x, z, 0.05);
      const q = at(u + bulb, 0);
      put(gBulb, BULB, q[0], PY + PR - 0.1, q[1]);
    });
    holes.forEach((u) => {
      const [x, z] = at(u, 0);
      [[PYf + 0.035, -1], [PY - PR - 0.01, 1]].forEach((k) => {
        put(gHole, HOLE, x, k[0], z, (k[1] * Math.PI) / 2);
        put(gRim, RIM, x, k[0] - k[1] * 0.001, z, (k[1] * Math.PI) / 2);
      });
    });
  };
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 2.5), PM);
  chamber.position.set(TX, PY, TZ);
  DUCT.add(boxUV(chamber, 2.6));
  run(0, -14.2, -1.25, [-12, -8, -4], 2, [-14, -10, -6, -2]);
  run(0, 1.25, 14.2, [4, 8, 12], 2, [2, 6, 10, 14]);
  run(1, TZ + 1.25, 14.2, [12, 8, 4, 0, -4, -8, -12, -16], -2, [14, 10, 6, 2, -2, -6, -10, -14, -18]);
  // κάθετοι σωλήνες στις τρεις εισόδους και σωληνώσεις κάτω από την οροφή
  pipeY(5.4, PY, -14.85, TZ, 0.12);
  pipeY(5.4, PY, 14.85, TZ, 0.12);
  pipeY(IY + 0.2, PY, TX, 14.85, 0.12);
  pipeZ(-33, 6, -9, PY + 1.4, 0.13);
  pipeZ(-33, 6, 9, PY + 1.4, 0.13);
  pipeX(-14.7, 14.7, -5, PY + 1.4, 0.11);
  pipeX(-14.7, 14.7, -30, PY + 1.4, 0.11);
  // κόκκινα φωτάκια: οι τρεις είσοδοι (δύση, ανατολή, νότος)
  const gMark = new THREE.SphereGeometry(0.11, 8, 6);
  [[-14.3, TZ], [14.3, TZ], [TX, 14.3]].forEach((q) => pmk.push(put(gMark, basic(0xff3030), q[0], PY + 1.05, q[1])));
}
// πυκνή ατμόσφαιρα: σκόνη στον αέρα και ομίχλη στο πάτωμα
const DN = 900,
  dp = new Float32Array(DN * 3);
for (let i = 0; i < DN; i++) {
  dp[i * 3] = (Math.random() - 0.5) * 34;
  dp[i * 3 + 1] = Math.random() * 12;
  dp[i * 3 + 2] = (Math.random() - 0.5) * 34;
}
const dstG = new THREE.BufferGeometry();
dstG.setAttribute("position", new THREE.BufferAttribute(dp, 3));
const dust = new THREE.Points(
  dstG,
  new THREE.PointsMaterial({
    color: 0xaa9a90,
    size: 0.07,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  }),
);
scene.add(dust);
function cloudTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  for (let i = 0; i < 60; i++) {
    const px = Math.random() * 128,
      py = Math.random() * 128,
      r = 15 + Math.random() * 30,
      g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, "rgba(255,255,255,.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }
  const tx = new THREE.CanvasTexture(c);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(6, 10);
  return tx;
}
const mistT = cloudTex();
[0.35, 0.8].forEach((y) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 50),
    new THREE.MeshBasicMaterial({
      map: mistT,
      color: 0x9a8a9a,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, -10);
  scene.add(m);
});
const torch = new THREE.SpotLight(0xfff0d0, 2.6, 36, 0.6, 0.55);
torch.position.set(0.35, -0.25, 0);
torch.target.position.set(0, 0, -10);
cam.add(torch);
cam.add(torch.target);
scene.add(cam);
