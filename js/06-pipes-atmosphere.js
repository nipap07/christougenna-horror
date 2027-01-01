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
// Το εσωτερικό: παλιά λαμαρίνα με ραφές, πριτσίνια, σκουριά και καπνιά, ζωγραφισμένη εδώ (ένα φύλλο = 2 μ.). Δεν παίρνει φως από
// τις λάμπες της αίθουσας, που περνούσε μέσα από τα τοιχώματα: μόνο από τον φακό, που σβήνει με την απόσταση, και από τα λαμπάκια.
const ductTex = () => {
  const N = 512,
    c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d");
  let s = 7;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647, // δική του τύχη: το Math.random μένει όπως ήταν για όλα τα άλλα
    // κηλίδα που συνεχίζει και από την άλλη μεριά, για να μη φαίνεται πού ενώνεται το σχέδιο
    blot = (u, v, a, b, rgb, k) =>
      [-N, 0, N].forEach((o) => {
        if (u + o < -a || u + o > N + a) return;
        x.save();
        x.translate(u + o, v);
        x.scale(a, b);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(${rgb},${k})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        x.fillStyle = g;
        x.fillRect(-1, -1, 2, 2);
        x.restore();
      });
  x.fillStyle = "#6f7072";
  x.fillRect(0, 0, N, N);
  for (let i = 0; i < 70; i++) blot(R() * N, R() * N, 20 + R() * 90, 14 + R() * 60, R() < 0.5 ? "38,36,36" : "134,132,128", 0.1 + R() * 0.16);
  for (let i = 0; i < 46; i++) blot(R() * N, R() * N, 8 + R() * 46, 8 + R() * 34, R() < 0.5 ? "128,62,22" : "84,42,20", 0.24 + R() * 0.4);
  // τσάκισμα σε Χ, όπως σε κάθε φύλλο αεραγωγού
  [["rgba(0,0,0,.34)", 0], ["rgba(205,205,200,.2)", 3]].forEach(([k, d]) => {
    x.strokeStyle = k;
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(26, 40 + d);
    x.lineTo(N - 26, N - 40 + d);
    x.moveTo(26, N - 40 + d);
    x.lineTo(N - 26, 40 + d);
    x.stroke();
  });
  // γρατζουνιές και κόκκος
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `rgba(${R() < 0.6 ? "20,18,18" : "190,188,180"},${0.08 + R() * 0.16})`;
    x.fillRect(R() * N, R() * N, 10 + R() * 70, 1);
  }
  for (let i = 0; i < 5000; i++) {
    x.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "180,170,160"},${R() * 0.14})`;
    x.fillRect(R() * N, R() * N, 2, 2);
  }
  // καπνιά στις γωνίες (πάνω και κάτω άκρη του φύλλου)
  [0, N].forEach((e) => {
    const g = x.createLinearGradient(0, e, 0, Math.abs(e - 120));
    g.addColorStop(0, "rgba(8,7,7,.85)");
    g.addColorStop(1, "rgba(8,7,7,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, N, N);
  });
  // ραφή στην άκρη του φύλλου, πριτσίνια δεξιά κι αριστερά της, και σκουριά που στάζει από αυτά
  const rivet = (u, v) => {
    for (let k = 0; k < 3; k++) blot(u + R() * 6 - 3, v + 14 + k * 14, 7 + R() * 5, 20 + R() * 22, "96,46,18", 0.34);
    blot(u + 2, v + 3, 13, 13, "0,0,0", 0.8);
    x.fillStyle = "#57534e";
    x.beginPath();
    x.arc(u, v, 7, 0, 6.3);
    x.fill();
    blot(u - 2, v - 2.5, 5, 5, "226,222,212", 0.85);
  };
  x.fillStyle = "rgba(0,0,0,.6)";
  x.fillRect(0, 0, 9, N);
  x.fillRect(N - 9, 0, 9, N);
  x.fillStyle = "rgba(200,196,186,.3)";
  x.fillRect(44, 0, 2, N);
  x.fillRect(N - 46, 0, 2, N);
  x.fillStyle = "rgba(0,0,0,.5)";
  x.fillRect(46, 0, 4, N);
  x.fillRect(N - 44, 0, 4, N);
  for (let v = 32; v < N; v += 64) rivet(27, v), rivet(N - 27, v);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.encoding = THREE.sRGBEncoding;
  return t;
};
const PIN = new THREE.MeshBasicMaterial({ map: ductTex() });
PIN.onBeforeCompile = (sh) => {
  // Οι τιμές διαβάζονται μόνες τους όταν ζωγραφίζεται: ένταση του φακού και πού είναι ο ήρωας (η σκιά κάτω του).
  sh.uniforms.uT = { get value() { return torch.intensity; } };
  sh.uniforms.uP = { get value() { return PL; } };
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vW,vM,vE;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vM=normalMatrix*normal;vE=mvPosition.xyz;");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vW,vM,vE;uniform float uT;uniform vec3 uP;")
    .replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      {
        float d=length(vE);vec3 D=vE/d; // από την κάμερα, εκεί που είναι και ο φακός
        float f=abs(dot(normalize(vM),D)),c=-D.z;
        float t=uT*(.1+.9*smoothstep(.62,.97,c))*(.24+.56*f)*1.5/(1.+.17*d*d);
        // λαμπάκι κάθε 4 μέτρα, πάνω από κάθε τρύπα
        vec2 a=abs(vW.x)>1.?vec2(vW.x,vW.z-(${TZ.toFixed(1)})):vec2(vW.z,vW.x);
        vec3 b=vec3(mod(a.x,4.)-2.,vW.y-${(PY + PR - 0.16).toFixed(2)},a.y);
        float g=.1/(.1+dot(b,b))*exp(-d*.1);
        vec3 p=(vW-uP-vec3(0.,.15,0.))*vec3(1.,1.6,1.);
        float old=dot(texture2D(map,vMapUv2,5.).rgb,vec3(1.2)); // μεγάλοι λεκέδες: κανένα φύλλο ίδιο με το διπλανό του
        diffuseColor.rgb*=clamp(old*2.3,.45,1.6)*(vec3(1.,.86,.62)*t*.33+vec3(1.,.55,.22)*g*4.+vec3(.05,.058,.075))*(1.-.7*exp(-dot(p,p)*2.6));
      }`.replace("vMapUv2", "vUv*vec2(.17,.31)+.37"),
    );
};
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
    gOut = new THREE.PlaneGeometry(1.1, 1.1),
    gOutR = fr(0.62, 0.54),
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
  // Η εσωτερική επένδυση: τέσσερα φύλλα που κοιτούν προς τα μέσα και μια στεφάνη κάθε 2 μέτρα. end: η άκρη προς το τζάκι.
  const lining = (ax, a0, a1, end) => {
    const L = a1 - a0,
      c = (a0 + a1) / 2,
      r = PR - 0.006,
      lo = PYf + 0.004,
      hi = PY + r,
      sheet = (wd, v, y, rx, ry) => {
        const g = new THREE.PlaneGeometry(L, wd),
          p = g.attributes.position,
          q = new THREE.Object3D();
        g.rotateX(rx);
        g.rotateY(ry);
        q.rotation.y = ax ? -Math.PI / 2 : 0;
        q.position.set(ax ? TX + v : c, y, ax ? c : TZ + v);
        q.updateMatrix();
        g.applyMatrix4(q.matrix);
        for (let i = 0; i < p.count; i++) g.attributes.uv.setX(i, (ax ? p.getZ(i) : p.getX(i)) / 2);
        DUCT.add(new THREE.Mesh(g, PIN));
      },
      k = ax ? -1 : 1; // με τη στροφή του z-αγωγού η «μέσα» πλευρά αλλάζει χέρι
    sheet(2 * r + 0.01, 0, lo, -Math.PI / 2, 0);
    sheet(2 * r + 0.01, 0, hi, Math.PI / 2, 0);
    sheet(hi - lo + 0.01, -r, (lo + hi) / 2, 0, k > 0 ? 0 : Math.PI);
    sheet(hi - lo + 0.01, r, (lo + hi) / 2, 0, k > 0 ? Math.PI : 0);
    const rib = (u, w1, h1, v, y) => {
      const g = new THREE.BoxGeometry(ax ? w1 : 0.07, h1, ax ? 0.07 : w1),
        t = g.attributes.uv;
      for (let i = 0; i < t.count; i++) t.setXY(i, 0.3 + t.getX(i) * 0.06, 0.25 + t.getY(i) * 0.5);
      put(g, PIN, ax ? TX + v : u, y, ax ? u : TZ + v);
    };
    for (let u = Math.ceil(a0 / 2) * 2; u <= a1; u += 2) {
      rib(u, 0.045, hi - lo, -r + 0.02, (lo + hi) / 2);
      rib(u, 0.045, hi - lo, r - 0.02, (lo + hi) / 2);
      rib(u, 2 * r, 0.045, 0, hi - 0.02);
    }
    // το άνοιγμα προς το τζάκι: ίδια γλώσσα με τις τρύπες του πατώματος (μαύρο με φωτεινό πλαίσιο), μεγαλύτερο
    const e = end + Math.sign(c - end) * 0.03,
      ry = ax ? 0 : Math.sign(c - end) * (Math.PI / 2);
    put(gOut, HOLE, ax ? TX : e, PY + 0.1, ax ? e : TZ, 0, ry);
    put(gOutR, RIM, ax ? TX : e, PY + 0.1, ax ? e : TZ, 0, ry);
    const back = new THREE.PlaneGeometry(2 * r, 2 * r);
    put(back, PIN, ax ? TX : e - Math.sign(c - end) * 0.01, PY, ax ? e - 0.01 : TZ, 0, ry);
  };
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 2.5), PM);
  chamber.position.set(TX, PY, TZ);
  DUCT.add(boxUV(chamber, 2.6));
  run(0, -14.2, -1.25, [-12, -8, -4], 2, [-14, -10, -6, -2]);
  run(0, 1.25, 14.2, [4, 8, 12], 2, [2, 6, 10, 14]);
  run(1, TZ + 1.25, 14.2, [12, 8, 4, 0, -4, -8, -12, -16], -2, [14, 10, 6, 2, -2, -6, -10, -14, -18]);
  lining(0, -14.2, -1.25, -1.25);
  lining(0, 1.25, 14.2, 1.25);
  lining(1, TZ + 1.25, 14.2, TZ + 1.25);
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
