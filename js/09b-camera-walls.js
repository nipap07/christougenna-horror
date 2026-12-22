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
  const h = CAMW.head.set(PL.x, PL.y + 1.5 - crouchAmt * 0.6, PL.z),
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
