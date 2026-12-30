// Πώς κινείται η κάμερα δίπλα σε τοίχους και πόρτες. Το js/10-main-loop.js υπολογίζει πού θέλει να πάει (want)
// και εδώ διορθώνεται με αυτή τη σειρά: camFollow (πέρασμα πόρτας), camDoor (πρέκι), camClear (τοίχοι).
//
// Πόρτες με πρέκι: [άξονας, θέση, από, ως, ύψος ανοίγματος, πάτωμα]. Οι πίστες δίνουν τις δικές τους (LVL.lint).
const LINTELS = [
  ["z", -192.8, -1.8, 1.8, 2.8, 0],
  ["x", -14, -186, -183, 2.6, 0],
  ["x", 14, -186, -183, 2.6, 0],
  ["x", -15.15, -8.95, -7.05, 3.2, 0],
  ["x", 15.15, DZ - 0.9, DZ + 0.9, IY + 2.4, IY],
  ["z", ZN, 8.5, 9.5, 2.2, 0],
]; // οι πόρτες των υπνοδωματίων προστίθενται στο js/12f-doors.js
// Μέσα στο σπίτι η κάμερα περιορίζεται στον χώρο όπου βρίσκεται ο ήρωας, και στις πόρτες πηδούσε με μιας στον
// καινούργιο. Όσο εκείνος μόλις έχει περάσει, η κάμερα τον ακολουθεί κανονικά μέσα από το άνοιγμα.
function camFollow(want, fx, fz, rx, rz) {
  for (const [ax, c, lo, hi, , fl] of LINTELS) {
    if (Math.abs(PL.y - fl) > 1.5) continue;
    const X = ax === "x",
      f = X ? fx : fz,
      d = ((X ? PL.x : PL.z) - c) * Math.sign(f), // πόσο έχει προχωρήσει μετά την πόρτα
      a = X ? PL.z : PL.x;
    if (d < 0 || Math.abs(f) < 0.6 || d > 3.3 * Math.abs(f) || a < lo || a > hi) continue;
    want.x = PL.x - fx * 3.3 + rx * 0.8;
    want.z = PL.z - fz * 3.3 + rz * 0.8;
    return;
  }
}
// Η κάμερα ταξιδεύει πιο ψηλά από τα ανοίγματα. Μόλις ο ήρωας περνούσε μια πόρτα, εκείνη έμενε απ' έξω και
// έβλεπε μόνο τον τοίχο από πάνω. Τώρα σκύβει, έρχεται στη μέση του ανοίγματος και πλησιάζει, όπως ένας
// άνθρωπος με κάμερα στο χέρι. Αρχίζει λίγο πριν από την πόρτα και σηκώνεται λίγο μετά, για να μην τινάζεται.
function camDoor(want, fx, fz, rx, rz) {
  let K = 0,
    D = null,
    thr = false;
  for (const q of LVL.on ? LVL.lint : LINTELS) {
    const [ax, c, lo, hi, , fl] = q;
    if (Math.abs(PL.y - fl) > 1.5) continue;
    const X = ax === "x",
      p = (X ? PL.x : PL.z) - c,
      r = (X ? want.x : want.z) - c,
      a = X ? PL.z : PL.x,
      b = X ? want.z : want.x,
      through = p * r < 0,
      k = through ? 1 : (1 - Math.min(Math.abs(p), Math.abs(r)) / 1.4) * Math.abs(X ? fx : fz),
      at = through ? a + ((b - a) * p) / (p - r) : Math.abs(p) < Math.abs(r) ? a : b; // πού κόβει την πόρτα
    if (k > K && at > lo - 0.35 && at < hi + 0.35) {
      K = k;
      D = q;
      thr = through;
    }
  }
  if (!D) return;
  const [ax, , lo, hi, top, fl] = D,
    k = K * K * (3 - 2 * K);
  want.x += (PL.x - want.x) * 0.2 * k - rx * 0.55 * k;
  want.z += (PL.z - want.z) * 0.2 * k - rz * 0.55 * k;
  want.y += Math.min(0, Math.max(fl + 1.62, top - 0.9) - want.y) * k;
  if (!thr) return;
  const m = (lo + hi) / 2,
    w = Math.max(0.1, (hi - lo) / 2 - 0.3);
  if (ax === "x") want.z = clamp(want.z, m - w, m + w);
  else want.x = clamp(want.x, m - w, m + w);
}
// Σε στενό χώρο η κάμερα κολλά πίσω από το κεφάλι του ήρωα και εκείνο σκέπαζε τη μισή οθόνη. Κάτω από 75
// εκατοστά ο ήρωας κρύβεται και βλέπουμε με τα μάτια του.
function camNear() {
  const d = Math.hypot(cam.position.x - PL.x, cam.position.y - PL.y - 1.55 + crouchAmt * 0.6 + QUAD.low * 0.6, cam.position.z - PL.z);
  player.visible = d > (player.visible ? 0.75 : 0.9);
}
// Η κάμερα δεν περνά μέσα από τοίχους, πατώματα και ταβάνια. Ρίχνουμε μια νοητή ακτίνα από το κεφάλι
// του ήρωα προς το σημείο όπου θέλει να πάει η κάμερα· αν στη μέση υπάρχει μεγάλη επιφάνεια, η
// κάμερα σταματά λίγο πριν από αυτήν. Μικρά και λεπτά αντικείμενα (κάγκελα, στύλοι, έπιπλα) δεν
// μετράνε, για να μην τινάζεται η κάμερα.
const CAMW = { list: [], n: -1, t: 0, ray: new THREE.Raycaster(), head: new THREE.Vector3() };
CAMW.ray.layers.enable(3); // βλέπει και τα αντικείμενα που έχουν ενωθεί σε μεγάλα κομμάτια (js/40-speed.js)
function camOccluders() {
  const out = [],
    box = new THREE.Box3(),
    sz = new THREE.Vector3(),
    sc = new THREE.Vector3();
  const walk = (o) => {
    if (!o.visible || o === player || o.userData.batch || o.isSkinnedMesh || o.isSprite || o.isPoints || o.isLine)
      return;
    if (o.isMesh && o.geometry) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && !m.transparent && !(m.alphaTest > 0) && m.opacity >= 1 && m.visible !== false) {
        // το μέγεθος μετριέται μία φορά για κάθε αντικείμενο (παλιά κάθε 2 δευτερόλεπτα, και κολλούσε)
        let big = o.userData.occ;
        if (big === undefined) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          box.copy(o.geometry.boundingBox).getSize(sz);
          o.getWorldScale(sc);
          const d = [sz.x * sc.x, sz.y * sc.y, sz.z * sc.z].map(Math.abs).sort((a, b) => b - a);
          big = o.userData.occ = d[1] >= 1.4; // επιφάνεια: τουλάχιστον δύο μεγάλες διαστάσεις
        }
        if (big) out.push(o);
      }
    }
    for (let i = 0; i < o.children.length; i++) walk(o.children[i]);
  };
  walk(scene);
  return out;
}
function camClear(want, dt) {
  CAMW.t -= dt;
  if (CAMW.t <= 0 || CAMW.n !== scene.children.length) {
    CAMW.list = camOccluders();
    CAMW.n = scene.children.length;
    CAMW.t = 2;
  }
  const h = CAMW.head.set(PL.x, PL.y + 1.5 - crouchAmt * 0.6 - QUAD.low * 0.6, PL.z),
    dir = want.clone().sub(h),
    len = dir.length();
  if (len < 0.3) return;
  dir.divideScalar(len);
  CAMW.ray.set(h, dir);
  CAMW.ray.near = 0.05;
  CAMW.ray.far = len + 0.35;
  const hit = CAMW.ray.intersectObjects(CAMW.list, false)[0];
  if (hit) want.copy(h).addScaledVector(dir, Math.max(0.45, hit.distance - 0.35));
}
