// Το απότομο τρόμαγμα. Ο ήχος μόνος του δεν τρόμαζε, γι' αυτό τώρα έρχεται μαζί με κάτι που βλέπεις.
// Τρεις εκδοχές, σε άγνωστη σειρά, ώστε να μη μαθαίνεις ποτέ τι σημαίνει το σκοτάδι:
//   1. σβήνουν όλα για λίγο, και με το χτύπημα ένα τέρας ορμά στο πρόσωπό σου
//   2. το ίδιο, χωρίς καμία προειδοποίηση
//   3. σβήνουν όλα, ανάβουν ξανά, και δεν έγινε τίποτα
// Δεν παίρνει ζωή και δεν κυνηγά: κρατά μισό δευτερόλεπτο. Βγαίνουν μόνο τέρατα που έχει ήδη φέρει η ιστορία.
// Ο μαέστρος (js/08c-music.js) το ζητά με SHOCK.go() μέσα στη σιωπή και παίζει τον ήχο τη στιγμή που του λέει.
const SHOCK = { on: false, t: 0, dark: 0, f: null, n: 0, light: { value: 0 } };
(function () {
  const el = document.createElement("div");
  el.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:4;display:none";
  document.body.appendChild(el);
  const HOLD = 0.62, // τόσο φαίνεται
    D = new THREE.Vector3(),
    H = new THREE.Vector3();
  let op = -1;
  const black = (v) => {
    if (v === op) return;
    op = v;
    el.style.display = v ? "block" : "none";
    el.style.opacity = v;
  };
  const free = () => {
    if (SHOCK.f) {
      SHOCK.f.nc.shock = false;
      HALL.free(SHOCK.f);
    }
    SHOCK.f = null;
  };
  SHOCK.stop = () => {
    free();
    SHOCK.on = false;
    SHOCK.light.value = 0;
    black(0);
  };
  // Επιστρέφει σε πόσα δευτερόλεπτα πρέπει να ακουστεί το χτύπημα, ή -1 αν αυτή τη φορά δεν γίνεται τίποτα.
  SHOCK.go = (kind) => {
    if (SHOCK.on) return 0;
    const r = Math.random();
    SHOCK.kind = kind || (SHOCK.n === 0 ? 1 : r < 0.5 ? 1 : r < 0.8 ? 2 : 3);
    SHOCK.n++;
    SHOCK.on = true;
    SHOCK.t = 0;
    SHOCK.dark = SHOCK.kind === 2 ? 0 : SHOCK.kind === 3 ? 1.1 : 0.55 + Math.random() * 0.5;
    if (SHOCK.kind !== 3 && NPC.ready && (STAGE.ok.mon || STAGE.off) && !AW.length) {
      const k = Math.floor(Math.random() * Math.min(5, THREAT())); // όχι το Πλάσμα: αυτό έρχεται στα τέσσερα, κάτω από την εικόνα
      SHOCK.f = HALL.mk(k, PL.x, PL.z);
      SHOCK.f.nc = SHOCK.f.nc || {};
      SHOCK.f.nc.shock = true;
    }
    return SHOCK.kind === 3 ? -1 : SHOCK.dark;
  };
  // Τρέχει αφού μπει η κάμερα στη θέση της: το τέρας στέκεται ανάμεσα στην κάμερα και στον παίκτη, εκεί που δεν
  // υπάρχει ποτέ τοίχος, με το πρόσωπο στο ύψος των ματιών σου.
  SHOCK.tick = (dt) => {
    if (!SHOCK.on) return;
    if (state !== "play" || st === "chase" || INT.on || climb || cPipe) return SHOCK.stop();
    SHOCK.t += dt;
    const u = SHOCK.t - SHOCK.dark,
      f = SHOCK.f;
    if (u < 0) black(SHOCK.t < 0.06 ? 0.7 : 1);
    else if (u < HOLD) black(0);
    else if (u < HOLD + 0.22 && SHOCK.kind !== 3) black(1); // ένα ανοιγόκλεισμα των ματιών, και δεν είναι πια εκεί
    else return SHOCK.stop();
    if (f) {
      if (u >= HOLD) return void (f.g.visible = false);
      const k = clamp(u / 0.2, 0, 1),
        d = 2.3 - 1.42 * (1 - Math.pow(1 - k, 3)); // ορμά και σταματά μπροστά στο γυαλί
      cam.getWorldDirection(D);
      GUIDE.grp.visible = false;
      f.g.rotation.y = Math.atan2(-D.x, -D.z);
      const n = NPC.list.find((n) => n.g === f.g),
        b = n && n.bones && n.bones.Head;
      if (n && n.at) (n.to.set(0, 0, 0), n.at.set(0, 0, 0), (n.tw = n.ct + 1)); // κοιτάζει εσένα, χωρίς τινάγματα
      f.g.position.set(cam.position.x + D.x * d, f.g.position.y, cam.position.z + D.z * d);
      f.g.updateMatrixWorld(true);
      const y = b ? b.getWorldPosition(H).y + 0.13 : f.g.position.y + 1.8;
      f.g.position.y += cam.position.y + D.y * d - y;
      f.g.updateMatrixWorld(true);
      SHOCK.light.value = u < 0 ? 0 : 1;
    }
    if (u >= 0 && SHOCK.kind !== 3) pbump = Math.max(pbump, 0.45 * (1 - u / HOLD));
  };
})();
