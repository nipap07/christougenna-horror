// Ταχύτητα: λιγότερες εντολές σχεδίασης ανά καρέ, με ΑΚΡΙΒΩΣ την ίδια εικόνα.
//
// Το πρόβλημα: κάθε κουτί, σανίδα και κερί του χώρου ήταν ξεχωριστό αντικείμενο. Σε κάθε καρέ το
// κινητό έπαιρνε 2.000+ ξεχωριστές εντολές «ζωγράφισε αυτό» και ξαναϋπολόγιζε τη θέση 6.000+
// αντικειμένων που δεν κουνιούνται ποτέ.
//
// Η λύση: ό,τι στέκεται ακίνητο ενώνεται σε λίγα μεγάλα κομμάτια (ανά υλικό και ανά περιοχή). Τα
// αρχικά αντικείμενα μένουν στη θέση τους, γιατί η λογική του παιχνιδιού τα χρησιμοποιεί, απλώς δεν
// ζωγραφίζονται τα ίδια.
//
// Η δικλείδα: κανείς δεν χρειάζεται να δηλώσει τι είναι ακίνητο. Αν το παιχνίδι μετακινήσει, κρύψει,
// ξαναβάψει ή αφαιρέσει κάτι που είχε ενωθεί, αυτό βγαίνει μόνο του από το μεγάλο κομμάτι και
// ζωγραφίζεται ξανά κανονικά (`eject`). Ένα αντικείμενο με userData.dyn = true δεν ενώνεται ποτέ.
const SPEED = (() => {
  const CELL = 18, // πλευρά της κάθε περιοχής σε μέτρα
    KEEP = 1 << 3, // «στρώση» των αρχικών: τη βλέπει μόνο η ακτίνα της κάμερας (js/09b-camera-walls.js)
    POLL = 6, // σε πόσα καρέ ολοκληρώνεται ένας γύρος ελέγχου για αλλαγές
    S = { on: !/[?&]nobatch\b/.test(location.search), batches: [], watch: [], mats: [], i: 0, mi: 0, out: 0 };
  const noop = () => {},
    v = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    rel = new THREE.Matrix4(),
    inv = new THREE.Matrix4();

  // ---- Ποια αντικείμενα μπορούν να ενωθούν ----
  const plainMat = (m) =>
    m &&
    !Array.isArray(m) &&
    (m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial) &&
    !m.transparent &&
    m.visible &&
    m.depthWrite &&
    m.depthTest &&
    m.blending === THREE.NormalBlending &&
    !m.wireframe &&
    !m.skinning &&
    !m.morphTargets;
  const okGeo = (g) =>
    g && g.isBufferGeometry && g.attributes.position && g.attributes.normal && !g.attributes.color &&
    !g.attributes.tangent && !Object.keys(g.morphAttributes).length && g.drawRange.start === 0 && g.drawRange.count === Infinity;
  const okMesh = (o) =>
    o.isMesh &&
    !o.isSkinnedMesh &&
    !o.isInstancedMesh &&
    o.layers.mask === 1 &&
    !o.renderOrder &&
    !o.customDepthMaterial &&
    (o.userData.out || 0) < 2 &&
    plainMat(o.material) &&
    okGeo(o.geometry);

  // Υπογραφή υλικού χωρίς το χρώμα: δύο υλικά με ίδια υπογραφή διαφέρουν μόνο στο χρώμα, οπότε το
  // χρώμα περνά στις κορυφές και ζωγραφίζονται μαζί. Ισχύει μόνο για υλικά χωρίς φωτογραφική υφή.
  const plainColor = (m) =>
    !m.userData.tex && // περιμένει φωτογραφική υφή (useTex)
    !m.map && !m.normalMap && !m.roughnessMap && !m.metalnessMap && !m.emissiveMap && !m.alphaMap && !m.envMap &&
    !m.aoMap && !m.lightMap && !m.displacementMap && !m.vertexColors && !(m.alphaTest > 0) &&
    m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
  const sig = (m) =>
    [m.type, m.side, m.fog, m.flatShading, m.toneMapped, m.dithering, m.roughness, m.metalness, m.bumpMap ? m.bumpMap.uuid + m.bumpScale : "",
      m.emissive ? m.emissive.getHex() + "*" + (m.emissive.getHex() ? m.emissiveIntensity : 0) : ""].join("|");

  // ---- Διάβασμα ενός χαρακτηριστικού της γεωμετρίας, όποια μορφή κι αν έχει ----
  const reader = (a) => {
    const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array,
      k = !a.normalized ? 1 : arr instanceof Uint8Array ? 1 / 255 : arr instanceof Int8Array ? 1 / 127
        : arr instanceof Uint16Array ? 1 / 65535 : arr instanceof Int16Array ? 1 / 32767 : 1;
    return a.isInterleavedBufferAttribute
      ? (i, c) => arr[i * a.data.stride + a.offset + c] * k
      : (i, c) => arr[i * a.itemSize + c] * k;
  };

  function box3(geo) {
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    return geo.boundingSphere;
  }

  // ---- Ένωση μιας ομάδας σε ένα κομμάτι ----
  function merge(anchor, list, colored) {
    let nv = 0,
      ni = 0;
    list.forEach((o) => {
      nv += o.geometry.attributes.position.count;
      ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
    });
    const P = new Float32Array(nv * 3),
      N = new Float32Array(nv * 3),
      U = new Float32Array(nv * 2),
      C = colored ? new Float32Array(nv * 3) : null,
      I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni),
      recs = [];
    let v0 = 0,
      i0 = 0;
    list.forEach((o) => {
      const g = o.geometry,
        n = g.attributes.position.count,
        p = reader(g.attributes.position),
        nr = reader(g.attributes.normal),
        uv = g.attributes.uv ? reader(g.attributes.uv) : null;
      rel.multiplyMatrices(inv, o.matrixWorld);
      nm.getNormalMatrix(rel);
      const flip = rel.determinant() < 0,
        col = o.material.color;
      for (let i = 0; i < n; i++) {
        const a = (v0 + i) * 3;
        v.set(p(i, 0), p(i, 1), p(i, 2)).applyMatrix4(rel);
        P[a] = v.x;
        P[a + 1] = v.y;
        P[a + 2] = v.z;
        v.set(nr(i, 0), nr(i, 1), nr(i, 2)).applyMatrix3(nm).normalize();
        N[a] = v.x;
        N[a + 1] = v.y;
        N[a + 2] = v.z;
        if (uv) {
          U[(v0 + i) * 2] = uv(i, 0);
          U[(v0 + i) * 2 + 1] = uv(i, 1);
        }
        if (C) {
          C[a] = col.r;
          C[a + 1] = col.g;
          C[a + 2] = col.b;
        }
      }
      const cnt = g.index ? g.index.count : n,
        ix = g.index ? g.index.array : null;
      for (let i = 0; i < cnt; i += 3) {
        const a = ix ? ix[i] : i,
          b = ix ? ix[i + 1] : i + 1,
          c = ix ? ix[i + 2] : i + 2;
        I[i0 + i] = v0 + a;
        I[i0 + i + 1] = v0 + (flip ? c : b);
        I[i0 + i + 2] = v0 + (flip ? b : c);
      }
      recs.push({ o, start: i0, count: cnt });
      v0 += n;
      i0 += cnt;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    if (C) g.setAttribute("color", new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    let mat = list[0].material;
    if (C) {
      mat = mat.clone();
      mat.color.setRGB(1, 1, 1);
      mat.vertexColors = true;
    }
    const m = new THREE.Mesh(g, mat);
    return { m, recs, drop: (r) => dropRange(g.index, r) };
  }
  // «Σβήνει» τα τρίγωνα ενός αντικειμένου μέσα στο μεγάλο κομμάτι (μηδενικά τρίγωνα δεν ζωγραφίζονται).
  function dropRange(index, r) {
    index.array.fill(0, r.start, r.start + r.count);
    index.needsUpdate = true;
  }

  // ---- Πολλά ίδια μοντέλα (π.χ. βιβλιοθήκες): μία γεωμετρία, πολλές θέσεις ----
  function instance(anchor, list) {
    const src = list[0].geometry,
      g = new THREE.BufferGeometry();
    for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
    if (src.index) g.setIndex(src.index);
    const m = new THREE.InstancedMesh(g, list[0].material, list.length),
      bs = box3(src),
      bb = new THREE.Box3(),
      sp = new THREE.Sphere(),
      zero = new THREE.Matrix4().makeScale(0, 0, 0),
      recs = list.map((o, i) => {
        rel.multiplyMatrices(inv, o.matrixWorld);
        m.setMatrixAt(i, rel);
        sp.copy(bs).applyMatrix4(rel);
        bb.expandByPoint(v.copy(sp.center).addScalar(sp.radius)).expandByPoint(v.copy(sp.center).addScalar(-sp.radius));
        return { o, i };
      });
    g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); // για να κόβεται όταν δεν φαίνεται
    return {
      m,
      recs,
      drop: (r) => {
        m.setMatrixAt(r.i, zero);
        m.instanceMatrix.needsUpdate = true;
      },
    };
  }

  // Ένας αριθμός που αλλάζει μόλις αλλάξει το χρώμα, η λάμψη ή η διαφάνεια ενός υλικού.
  const tint = (m) => {
    const c = m.color,
      e = m.emissive;
    return c.r + c.g * 3.1 + c.b * 7.3 + m.opacity * 17 + (m.transparent ? 31 : 0) + (e ? (e.r + e.g * 3.1 + e.b * 7.3) * m.emissiveIntensity * 41 : 0);
  };
  // ---- Παρακολούθηση: τι άλλαξε από τότε που ενώθηκε ----
  const snap = (o, w) => {
    const p = o.position,
      r = o.rotation,
      s = o.scale;
    w.o = o;
    w.v = o.visible;
    w.p = o.parent;
    w.m = o.material;
    w.a = p.x + p.y * 3.1 + p.z * 7.3;
    w.b = r._x + r._y * 3.1 + r._z * 7.3;
    w.c = s.x + s.y * 3.1 + s.z * 7.3;
    return w;
  };
  const changed = (w) => {
    const o = w.o,
      p = o.position,
      r = o.rotation,
      s = o.scale;
    return (
      o.visible !== w.v ||
      o.parent !== w.p ||
      o.material !== w.m ||
      p.x + p.y * 3.1 + p.z * 7.3 !== w.a ||
      r._x + r._y * 3.1 + r._z * 7.3 !== w.b ||
      s.x + s.y * 3.1 + s.z * 7.3 !== w.c
    );
  };
  // Ξαναδίνει ένα αντικείμενο στη κανονική σχεδίαση.
  function eject(r) {
    if (r.gone) return;
    r.gone = true;
    S.out++;
    r.o.layers.mask = 1;
    r.o.matrixAutoUpdate = true;
    r.o.userData.out = (r.o.userData.out || 0) + 1;
    r.b.drop(r);
    thaw(r.o);
  }
  const thaw = (o) => {
    for (let q = o; q; q = q.parent) {
      if (q.__ice) {
        delete q.updateMatrixWorld;
        q.__ice = false;
      }
      q.matrixAutoUpdate = true;
    }
  };
  // Παγωμένο κλαδί: ούτε καν ξαναϋπολογίζονται οι θέσεις του. Μόνο όταν ΟΛΑ μέσα του είναι ενωμένα.
  function freeze(o) {
    if (o.userData.dyn || o.isLight || o.isCamera || o.isBone || o.isPoints || o.isSprite || o.isLine) return false;
    if (o.isMesh && (o.layers.mask !== KEEP || !o.__rec)) return false;
    let all = true;
    for (const c of o.children) all = freeze(c) && all;
    return all;
  }

  // ---- Ένας γύρος ένωσης για ό,τι κρέμεται από το anchor (η σκηνή ή μια ολόκληρη ζώνη) ----
  S.pass = function (anchor) {
    if (!S.on) return 0;
    anchor = anchor || scene;
    const t0 = performance.now(),
      zones = [],
      found = [],
      uses = new Map();
    anchor.updateMatrixWorld(true);
    const walk = (o, chain) => {
      if (o.userData.dyn || o.userData.batch) return;
      if (o !== anchor) {
        if (o.userData.zone) return void zones.push(o); // οι ζώνες ενώνονται χωριστά, μέσα τους
        if (!o.visible) return;
      }
      if (o !== anchor && okMesh(o)) {
        o.__chain = chain;
        found.push(o);
        uses.set(o.material, (uses.get(o.material) || 0) + 1);
      }
      if (!o.children.length) return;
      const ch = o === anchor ? chain : chain.concat(o);
      for (const c of o.children) walk(c, ch);
    };
    walk(anchor, []);
    inv.copy(anchor.matrixWorld).invert();

    // ίδια γεωμετρία + ίδιο υλικό, τουλάχιστον 3 φορές και «βαριά»: αντίγραφα αντί για ένωση
    const geoUse = new Map();
    found.forEach((o) => {
      const k = o.geometry.uuid + o.material.uuid;
      geoUse.set(k, (geoUse.get(k) || 0) + 1);
    });
    const groups = new Map();
    found.forEach((o) => {
      const bs = box3(o.geometry);
      v.copy(bs.center).applyMatrix4(o.matrixWorld);
      const cell = Math.floor(v.x / CELL) + "," + Math.floor(v.z / CELL),
        heavy = o.geometry.attributes.position.count > 300 && geoUse.get(o.geometry.uuid + o.material.uuid) >= 3,
        col = !heavy && plainColor(o.material),
        k = (heavy ? "I" + o.geometry.uuid + o.material.uuid : (col ? "C" + sig(o.material) : "R" + o.material.uuid) + "@" + cell) + (o.castShadow ? "s" : "") + (o.receiveShadow ? "r" : "");
      if (!groups.has(k)) groups.set(k, { list: [], heavy, col });
      groups.get(k).list.push(o);
    });
    const parents = new Map();
    let n = 0;
    groups.forEach((G) => {
      if (G.list.length < 2) return;
      const b = G.heavy ? instance(anchor, G.list) : merge(anchor, G.list, G.col),
        m = b.m;
      m.castShadow = G.list[0].castShadow;
      m.receiveShadow = G.list[0].receiveShadow;
      m.userData.batch = true;
      m.matrixAutoUpdate = false;
      m.name = "batch";
      b.anchor = anchor;
      b.foggy = m.material.fog !== false;
      b.c = m.geometry.boundingSphere.center;
      b.r = m.geometry.boundingSphere.radius;
      anchor.add(m);
      S.batches.push(b);
      const mats = G.col ? new Map() : null;
      b.recs.forEach((r) => {
        const o = r.o;
        r.b = b;
        o.__rec = r;
        o.layers.mask = KEEP;
        o.matrixAutoUpdate = false;
        S.watch.push(snap(o, { r: [r], anchor }));
        o.__chain.forEach((g) => {
          if (!parents.has(g)) parents.set(g, []);
          parents.get(g).push(r);
        });
        if (mats) {
          if (!mats.has(o.material)) mats.set(o.material, []);
          mats.get(o.material).push(r);
        }
        n++;
      });
      if (mats) mats.forEach((r, m) => S.mats.push({ m, r, anchor, ver: m.version, k: tint(m) }));
    });
    parents.forEach((r, g) => {
      g.matrixAutoUpdate = false;
      S.watch.push(snap(g, { r, anchor }));
    });
    found.forEach((o) => delete o.__chain);
    anchor.children.forEach((c) => {
      if (!c.__ice && !c.userData.batch && freeze(c)) {
        c.__ice = true;
        c.updateMatrixWorld = noop;
      }
    });
    zones.forEach((z) => (n += S.pass(z)));
    S.ms = Math.round(performance.now() - t0);
    return n;
  };
  // Ξεχνά ό,τι ανήκει σε μια ζώνη που γκρεμίζεται (οι πίστες χτίζονται και σβήνονται).
  S.drop = function (anchor) {
    S.batches = S.batches.filter((b) => b.anchor !== anchor || (b.m.geometry.dispose(), false));
    S.watch = S.watch.filter((w) => w.anchor !== anchor);
    S.mats = S.mats.filter((w) => w.anchor !== anchor);
    S.i = S.mi = 0;
  };

  // Βγάζει αμέσως από τις ενώσεις ένα αντικείμενο και ό,τι κρέμεται πάνω του, πριν το μετακινήσει κάποιος. (Ο έλεγχος
  // του tick θα το έβρισκε κι αυτός, αλλά λίγα δευτερόλεπτα αργότερα.)
  S.free = function (g) {
    const list = [];
    S.batches.forEach((b) =>
      b.recs.forEach((r) => {
        for (let p = r.o; p; p = p.parent) if (p === g) return void list.push(r);
      }),
    );
    list.forEach(eject);
  };

  // Πόσο μακριά φαίνεται κάτι μέσα στην ομίχλη: πέρα από εδώ μένει λιγότερο από 0,3% του φωτός του.
  S.fogFar = () => (scene.fog && scene.fog.density ? 2.45 / scene.fog.density : 1e9);

  S.tick = function () {
    if (!SPEED.begun) {
      // όλα τα αρχεία κατέβηκαν (ή πέρασε πολλή ώρα και δεν περιμένουμε άλλο)
      const now = performance.now();
      // Σε αργό δίκτυο περιμένει όσο συνεχίζουν να έρχονται αρχεία· αν δεν έρθει τίποτα για 15 δευτερόλεπτα,
      // ξεκινά με ό,τι έχει (όσα λείπουν μένουν στην απλή τους μορφή).
      if ((LOAD.idle && now - LOAD.idle > 400 && (NPC.ready || !NPC.on)) || now - LOAD.at > 15000) SPEED.begin();
      return;
    }
    const W = S.watch;
    if (W.length) {
      for (let k = Math.ceil(W.length / POLL); k--; ) {
        if (S.i >= W.length) S.i = 0;
        const w = W[S.i];
        if (changed(w)) {
          w.r.forEach(eject);
          W[S.i] = W[W.length - 1];
          W.pop();
          if (!W.length) break;
        } else S.i++;
      }
    }
    const Q = S.mats;
    for (let k = Math.ceil(Q.length / 20); k-- > 0; ) {
      if (S.mi >= Q.length) S.mi = 0;
      const w = Q[S.mi],
        m = w.m;
      if (m.version !== w.ver || tint(m) !== w.k) {
        w.r.forEach(eject);
        Q[S.mi] = Q[Q.length - 1];
        Q.pop();
      } else S.mi++;
    }
    // Ό,τι έχει χαθεί ολόκληρο μέσα στην ομίχλη δεν ζωγραφίζεται.
    const far = S.fogFar(),
      c = cam.position;
    for (const b of S.batches) {
      if (!b.foggy) continue;
      v.copy(b.c);
      if (b.anchor !== scene) v.applyMatrix4(b.anchor.matrixWorld);
      b.m.visible = v.distanceTo(c) - b.r < far;
    }
  };
  // ---- Μικρά σχήματα που κρέμονται από το ίδιο κόκαλο ή την ίδια ομάδα και δεν κινούνται μεταξύ τους ----
  // (π.χ. κουκούλα, ζώνη, λωρίδες ρόμπας): ένα σχήμα ανά υλικό. keep(m): όσα πρέπει να μείνουν ξεχωριστά.
  S.fuse = function (g, keep) {
    const by = new Map();
    g.children.forEach((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.children.length || !o.visible || !okGeo(o.geometry) || Array.isArray(o.material) || (keep && keep(o))) return;
      const k = o.material.uuid + (o.castShadow ? "s" : "");
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(o);
    });
    by.forEach((list) => {
      if (list.length < 2) return;
      list.forEach((o) => {
        o.updateMatrix();
        o.matrixWorld.copy(o.matrix);
      });
      inv.identity();
      const m = merge(g, list, false).m;
      m.castShadow = list[0].castShadow;
      m.receiveShadow = list[0].receiveShadow;
      list.forEach((o) => g.remove(o));
      g.add(m);
    });
  };
  // Για έλεγχο: δείχνει τα αρχικά αντικείμενα αντί για τα ενωμένα, ώστε να συγκριθούν οι δύο εικόνες.
  S.compare = (orig) => {
    S.batches.forEach((b) => {
      b.m.layers.mask = orig ? 0 : 1;
      b.recs.forEach((r) => !r.gone && (r.o.layers.mask = orig ? 1 : KEEP));
    });
  };
  return S;
})();

// ---- Πότε γίνεται η ένωση ----
// Μόλις κατεβούν όλα τα μοντέλα και οι υφές (js/01-models.js κρατά τον λογαριασμό στο LOAD), πίσω από
// την αρχική οθόνη. Πρώτα κοιτάζουμε για μισό δευτερόλεπτο τι κουνιέται μόνο του, για να μη χαθεί
// χρόνος σε πράγματα που θα ξαναέβγαιναν αμέσως.
SPEED.begin = function () {
  if (SPEED.begun) return;
  SPEED.begun = true;
  // Ένα από κάθε τέρας περιμένει έτοιμο για το πρώτο κυνηγητό· παλιά φτιάχνονταν την ώρα που φώναζε ο
  // Στρατηγός, και η εικόνα κόλλαγε στη χειρότερη στιγμή.
  const spare = [];
  MON.KINDS.forEach((_, i) => spare.push(HALL.mk(i, i, -300)));
  NPCQ.forEach((q) => (q.g.userData.dyn = true));
  DOORS.forEach((g) => SPEED.fuse(g)); // κάθε φύλλο ένα σχήμα ανά υλικό· όσο είναι κλειστό ενώνεται με τα ακίνητα
  NPC.buildAll && NPC.buildAll();
  spare.forEach(HALL.free);
  const pos = new Map();
  scene.traverse((o) => {
    if (o.isMesh || o.isGroup) pos.set(o, [o.position.x, o.position.y, o.position.z, o.rotation._x, o.rotation._y, o.rotation._z, o.scale.x, o.visible]);
  });
  setTimeout(() => {
    pos.forEach((p, o) => {
      const r = o.rotation;
      if (o.position.x !== p[0] || o.position.y !== p[1] || o.position.z !== p[2] || r._x !== p[3] || r._y !== p[4] || r._z !== p[5] || o.scale.x !== p[6])
        o.userData.dyn = true;
    });
    SPEED.n = SPEED.pass(scene);
    SPEED.warm();
  }, 500);
};
// «Ζέσταμα»: όλα τα προγράμματα σχεδίασης, οι υφές και οι γεωμετρίες ανεβαίνουν στην κάρτα γραφικών πριν
// ξεκινήσει το παιχνίδι. Αλλιώς ανέβαιναν την πρώτη φορά που έστριβε η κάμερα προς το μέρος τους, και η
// εικόνα κόλλαγε. Γίνεται σε μικρές δόσεις (λίγα χιλιοστά ανά καρέ), για να μην παγώνει η αρχική οθόνη.
SPEED.warm = function () {
  const jobs = [],
    seen = new Set(),
    lamps = [];
  scene.traverseVisible((o) => o.isLight && o.layers.test(cam.layers) && lamps.push(o));
  const outside = (o) => {
    if (o.isInstancedMesh) return true; // τα παιχνίδια του εργαστηρίου φαίνονται και από την αυλή
    for (let p = o; p; p = p.parent) if (p === NP || p.userData.dyn) return true;
    return false;
  };
  // κάθε υλικό μία φορά, σε ένα μικρό σκηνικό με τα ίδια φώτα και την ίδια ομίχλη
  const box = new THREE.Scene();
  scene.traverse((o) =>
    [].concat(o.material || []).forEach((m) => {
      const k = m.uuid + (o.isInstancedMesh ? "i" : "") + (o.isSkinnedMesh ? "s" : "");
      if (seen.has(k)) return;
      seen.add(k);
      const make = (out) => () => {
        const was = moon.castShadow;
        moon.castShadow = out;
        box.fog = scene.fog;
        box.environment = scene.environment;
        box.children = lamps.concat(Object.create(o, { children: { value: [] }, material: { value: m } }));
        POST.on && rend.setRenderTarget(POST.dummy); // ίδια κωδικοποίηση χρώματος με τον πίνακα HDR
        rend.compile(box, cam);
        rend.setRenderTarget(null);
        moon.castShadow = was;
      };
      jobs.push(make(false));
      // όσα φαίνονται έξω χρειάζονται και το πρόγραμμα με τις σκιές του φεγγαριού
      if (POST.on && outside(o)) jobs.push(make(true));
      for (const p in m) {
        const t = m[p];
        if (!t || !t.isTexture || !t.image || seen.has(t)) continue;
        seen.add(t);
        jobs.push(() => rend.initTexture && rend.initTexture(t));
      }
    }),
  );
  // Ως εδώ τα προγράμματα απλώς ζητήθηκαν, και ο οδηγός γραφικών τα ετοιμάζει παράλληλα. Στο μεταξύ γίνονται οι
  // δουλειές του επεξεργαστή, και στο τέλος περιμένουμε όσα δεν πρόλαβαν.
  MON.KINDS.forEach((k) => jobs.push(() => VOICE.make(k))); // οι φωνές τους (js/08b)
  SCORE.NAMES.forEach((k) => jobs.push(() => SCORE.make(k))); // τα όργανα της μουσικής (js/08c)
  jobs.push(() => PNAV.box || navInit()); // οι δρόμοι των φρουρών (js/17b)
  // οι φωτογραφίες των ενθυμίων για τις θήκες της οθόνης
  // (βγαίνουν μία μία αφού ανοίξει η αρχική οθόνη: χρειάζονται λίγο αργότερα, δεν αξίζει να τις περιμένει κανείς)
  const later = () => GUIDE.gift && gifts.forEach((g, i) => setTimeout(() => GUIDE.gift(i), 900 + 160 * i));
  {
    const G = rend.getContext ? rend.getContext() : {},
      X = G.getExtension && G.getExtension("KHR_parallel_shader_compile");
    let Q = null;
    const n0 = 40;
    for (let i = 0; i < n0; i++)
      jobs.push(() => {
        Q = Q || ((rend.info && rend.info.programs) || []).slice();
        const of = (SPEED.progs = SPEED.progs || Q.length);
        while (Q.length && 1 - Q.length / of < (i + 1) / n0) {
          const p = Q.find((p) => !X || !p.program || G.getProgramParameter(p.program, X.COMPLETION_STATUS_KHR));
          if (!p) return false; // κανένα έτοιμο ακόμη: ξαναρωτάμε σε λίγο
          Q.splice(Q.indexOf(p), 1);
          p.getUniforms && p.getUniforms();
          if (!X) break;
        }
      });
  }
  // ο ήρωας της αρχικής οθόνης ζωγραφίζεται μία φορά, ώστε να είναι εκεί μόλις σβήσει η εικόνα φόρτωσης
  jobs.push(() => window.HOME_FRAME && HOME_FRAME());
  // τελευταία, μία πραγματική εικόνα με όλες τις ζώνες ανοιχτές: ανεβαίνουν οι γεωμετρίες
  jobs.push(() => {
    const cull = [],
      hid = [];
    scene.traverse((o) => {
      if (o.userData.zone && !o.visible) hid.push(o), (o.visible = true);
      if ((o.isMesh || o.isPoints || o.isSprite) && o.frustumCulled) cull.push(o), (o.frustumCulled = false);
    });
    // και όσα τέρατα περιμένουν κρυμμένα τη σειρά τους: μόλις εμφανιστούν, το σχήμα τους είναι ήδη ανεβασμένο
    HALL.figs.forEach((f) => f.g.traverse((o) => !o.visible && (hid.push(o), (o.visible = true))));
    SPEED.batches.forEach((b) => (b.m.visible = true));
    LIGHTS.tick(1);
    torch.shadow.needsUpdate = true;
    if (POST.on) POST.render(0.016);
    else rend.render(scene, cam);
    cull.forEach((o) => (o.frustumCulled = true));
    hid.forEach((o) => (o.visible = false));
  });
  const all = jobs.length,
    step = () => {
      const t0 = performance.now();
      while (jobs.length && performance.now() - t0 < 14) {
        let wait = false;
        try {
          wait = jobs[0]() === false;
        } catch (e) {
          console.error(e);
        }
        if (wait) return void setTimeout(step, 12);
        jobs.shift();
      }
      SPEED.done = 1 - jobs.length / all;
      if (jobs.length) return void setTimeout(step, 0);
      SPEED.ready = true;
      later();
      QUAL.set(QUAL.i);
    };
  step();
};

// ---- Πρόοδος φόρτωσης: γεμίζει το ίδιο το κουμπί PLAY ----
// Ως το 80% είναι τα αρχεία που κατεβαίνουν, το υπόλοιπο η προετοιμασία του κόσμου. Το κουμπί ανάβει και
// πατιέται μόνο όταν όλα είναι έτοιμα, ώστε το παιχνίδι να ξεκινά χωρίς κολλήματα.
{
  const el = document.getElementById("bPlay"),
    ld = document.getElementById("load"),
    num = document.getElementById("ldN");
  let shown = 0,
    last = -1;
  const iv = setInterval(() => {
    const p = SPEED.ready ? 1 : SPEED.begun ? 0.8 + 0.2 * (SPEED.done || 0) : LOAD.of ? 0.8 * (LOAD.n / LOAD.of) : 0;
    shown = Math.max(shown, p);
    if (el) el.style.setProperty("--p", (100 * shown).toFixed(1) + "%");
    if (ld && num && (SPEED.ready || Math.min(99, Math.floor(100 * shown)) !== last)) {
      // το 100% γράφεται μόνο όταν όλα είναι πραγματικά έτοιμα
      const n = SPEED.ready ? 100 : Math.min(99, Math.floor(100 * shown));
      last = n;
      ld.style.setProperty("--p", n + "%");
      ld.setAttribute("aria-valuenow", n);
      num.textContent = n + "%";
      if (n === 100) setTimeout(() => ld.remove(), 1500);
    }
    if (!SPEED.ready) return;
    clearInterval(iv);
    document.documentElement.classList.add("ready");
  }, 80);
}

// ---- Αυτόματη ποιότητα ----
// Ξεκινά από το μέγιστο που δίνει η οθόνη. Αν το κινητό δεν προλαβαίνει, κατεβαίνει ένα σκαλί τη φορά·
// αν μετά έχει περιθώριο, ξανανεβαίνει. Θυμάται το σκαλί που κράτησε την προηγούμενη φορά. Οι σκιές δεν
// σβήνουν ποτέ: στα χαμηλά σκαλιά ανανεώνονται κάθε δεύτερο καρέ. Στην εξοικονόμηση ενέργειας το iPhone
// δίνει μόνο 30 καρέ ό,τι κι αν κάνουμε· αυτό το αναγνωρίζει (δύο σκαλιά κάτω χωρίς κανένα κέρδος) και
// γυρίζει στην καλή ποιότητα αντί να τη χαλάσει για το τίποτα.
const QUAL = (() => {
  const top = Math.min(window.devicePixelRatio || 1, 3),
    steps = [3, 2.5, 2, 1.7, 1.4].filter((s) => s <= top + 0.01);
  if (!steps.length || steps[0] < top) steps.unshift(top);
  const Q = { steps, i: 0, ms: 16.7, last: 0, t: 0, was: 0, gain: 0, hold: 0, up: 0, sh: 0, frame: 0 };
  try {
    const k = +localStorage.getItem("sg_q");
    if (k > 0 && k < steps.length) Q.i = Math.min(k, 2);
  } catch (e) {}
  Q.pr = () => steps[Q.i];
  Q.set = (i) => {
    Q.i = Math.max(0, Math.min(steps.length - 1, i));
    if (POST.on) POST.scale(Q.pr());
    else {
      rend.setPixelRatio(Q.pr());
      fitView(true);
    }
    Q.sh = Q.i >= 3 ? 1 : 0;
    Q.show();
  };
  // Με το κλειδί δοκιμών ανοιχτό (5 πατήματα στο λογότυπο), πάνω δεξιά γράφει ανάλυση και καρέ ανά δευτερόλεπτο.
  Q.show = () => {
    let el = document.getElementById("lvQ");
    if (!el) {
      el = document.createElement("div");
      el.id = "lvQ";
      document.body.appendChild(el);
    }
    const on = state === "play" && typeof LV !== "undefined" && LV.test;
    el.style.display = on ? "block" : "none";
    if (on) el.innerHTML = ICONS.html("🧪 ") + Q.pr() + "× · " + Math.round(1000 / Q.ms);
  };
  Q.tick = () => {
    const now = performance.now(),
      d = now - Q.last;
    Q.last = now;
    Q.frame++;
    if (torch.castShadow) {
      // χωρίς φως δεν χρειάζεται χάρτης σκιών· στα χαμηλά σκαλιά αρκεί κάθε δεύτερο καρέ
      torch.shadow.autoUpdate = false;
      torch.shadow.needsUpdate = torch.intensity > 0.01 && (!Q.sh || Q.frame % 2 === 0);
    }
    if (d > 250 || state !== "play") return void (Q.t = now); // παύση, άλλη εφαρμογή, φόρτωμα
    Q.ms += (Math.min(100, d) - Q.ms) * 0.04;
    if (now - Q.t < 2500) return;
    Q.t = now;
    Q.show();
    if (now < Q.hold) return;
    if (Q.was) {
      // κέρδισε κάτι το προηγούμενο κατέβασμα;
      if (Q.ms > Q.was * 0.92) {
        if (++Q.gain >= 2) {
          Q.set(Q.i - 2);
          Q.hold = now + 60000;
          Q.gain = 0;
          Q.was = 0;
          return;
        }
      } else Q.gain = 0;
      Q.was = 0;
    }
    if (Q.ms > 21 && Q.i < steps.length - 1) {
      Q.was = Q.ms;
      Q.up = 0;
      Q.set(Q.i + 1);
    } else if (Q.ms < 17.6 && Q.i > 0) {
      // σταθερά 60 καρέ για 20 δευτερόλεπτα: δοκιμάζει ένα σκαλί πάνω, μία φορά
      if (++Q.up >= 8 && !Q.tried) {
        Q.tried = Q.i;
        Q.up = 0;
        Q.set(Q.i - 1);
      }
    } else Q.up = 0;
    try {
      localStorage.setItem("sg_q", Q.i);
    } catch (e) {}
  };
  return Q;
})();
