// Δεύτερο νήμα της φόρτωσης: βαριά αριθμητική που δεν χρειάζεται ούτε σκηνή ούτε κάρτα γραφικών. Τρέχει τα ΙΔΙΑ αρχεία
// με το παιχνίδι, άρα δεν υπάρχει δεύτερο αντίγραφο του κώδικα. Το καλεί το PREP.run (js/01a-load.js)· αν ένας
// φυλλομετρητής δεν το αφήνει, η ίδια δουλειά γίνεται στο κανονικό νήμα.
//   tailor  ρούχα ενός σώματος (js/02a-cloth.js)      voice  φωνή τέρατος (js/08b-voices.js)
//   score   όργανο της μουσικής (js/08c-music.js)
/* global THREE, CLOTH, VOICE, SCORE */
let ready = "";
const need = (k) => {
  if (!/t/.test(ready)) importScripts("../vendor/three/three.min.js"), (ready += "t");
  if (ready.includes(k)) return;
  importScripts({ c: "02a-cloth.js", v: "08b-voices.js", s: "08c-music.js" }[k]);
  ready += k;
};
const DO = {
  tailor(q) {
    need("c");
    const g = new THREE.BufferGeometry();
    for (const k in q.geo) g.setAttribute(k, new THREE.BufferAttribute(q.geo[k][0], q.geo[k][1]));
    g.setIndex(new THREE.BufferAttribute(q.index, 1));
    return CLOTH.pack(
      CLOTH.tailor({ geometry: g, skeleton: { bones: q.bones.map((name) => ({ name })), boneInverses: q.inv.map((a) => new THREE.Matrix4().fromArray(a)) } }, q.key, q.o),
    );
  },
  voice(k) {
    need("v");
    return { a: VOICE.make(k).a };
  },
  score(k) {
    need("s");
    const q = SCORE.make(k);
    return { l: q.l, r: q.r, d: q.d };
  },
};
onmessage = (e) => {
  const { id, what, a } = e.data;
  try {
    postMessage({ id, v: DO[what](...a) });
  } catch (x) {
    postMessage({ id, err: String((x && x.stack) || x) });
  }
};
