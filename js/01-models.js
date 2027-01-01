// Τρισδιάστατα μοντέλα (glTF) που αντικαθιστούν τα «κουτιά».
// Κάθε έπιπλο χτίζεται πρώτα με κουτιά, όπως πριν. Όταν φορτώσει το μοντέλο, τα κουτιά
// κρύβονται και μπαίνει το μοντέλο στη θέση τους. Αν το μοντέλο δεν φορτώσει (π.χ. χωρίς
// δίκτυο, ή άνοιγμα του index.html με διπλό κλικ), μένουν τα κουτιά και το παιχνίδι παίζει.
// Οι συγκρούσεις (ob) και το σκαρφάλωμα (SH) δεν αλλάζουν: μετράνε τα ίδια κουτιά.
const MODELS = { dir: "assets/models/", on: true, cache: {}, wait: {}, loaded: 0, failed: 0 };
// group: το THREE.Group με τα κουτιά.  file: όνομα αρχείου .glb.
// size: [πλάτος, ύψος, βάθος] που πρέπει να πιάσει το μοντέλο.
// o.base: το y του πάτου μέσα στο group (0 αν το group ακουμπά στο πάτωμα).
// o.fit: "stretch" γεμίζει ακριβώς το size, "uniform" κρατά τις αναλογίες του μοντέλου.
// o.ry: επιπλέον στροφή, αν το μοντέλο κοιτάζει αλλού.  o.keep: παιδιά του group που δεν κρύβονται.
// o.done: τρέχει μόλις μπει το μοντέλο.
function useModel(group, file, size, o) {
  o = o || {};
  if (!MODELS.on || !THREE.GLTFLoader) return;
  const place = (src) => {
    const m = src.clone(true);
    m.rotation.y = o.ry || 0;
    m.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m),
      s = b.getSize(new THREE.Vector3());
    let sx = size[0] / s.x,
      sy = size[1] / s.y,
      sz = size[2] / s.z;
    if (o.fit !== "stretch") sx = sy = sz = Math.min(sx, sy, sz);
    const w = new THREE.Group();
    w.add(m);
    w.scale.set(sx, sy, sz);
    const c = b.getCenter(new THREE.Vector3());
    w.position.set(-c.x * sx, (o.base || 0) - b.min.y * sy, -c.z * sz + (o.z || 0));
    m.traverse((q) => {
      if (q.isMesh) {
        q.castShadow = true;
        q.receiveShadow = true;
      }
    });
    group.children.forEach((k) => {
      if (!(o.keep || []).includes(k)) k.visible = false;
    });
    group.add(w);
    if (o.done) o.done();
  };
  if (MODELS.cache[file]) return place(MODELS.cache[file]);
  if (MODELS.wait[file]) return void MODELS.wait[file].push(place);
  MODELS.wait[file] = [place];
  new THREE.GLTFLoader().load(
    MODELS.dir + file,
    (g) => {
      MODELS.cache[file] = g.scene;
      MODELS.loaded++;
      keepTex(g);
      MODELS.wait[file].forEach((f) => JOBS.push(MODELS.dir + file, () => f(g.scene))); // ένα έπιπλο τη φορά
      delete MODELS.wait[file];
    },
    undefined,
    (e) => {
      MODELS.failed++;
      delete MODELS.wait[file];
      console.warn("Το μοντέλο " + file + " δεν φόρτωσε. Μένουν τα κουτιά.", e);
    },
  );
}

// Οι εικόνες ενός επίπλου μένουν μόνο στην κάρτα γραφικών (js/01c-texmem.js). Το αρχείο τους είναι κομμάτι του .glb.
function keepTex(g) {
  if (typeof TEXMEM === "undefined" || !g.parser || !g.parser.json || !g.parser.json.images) return;
  const J = g.parser.json,
    seen = new Set();
  g.scene.traverse((o) =>
    [].concat(o.material || []).forEach((m) => {
      for (const k in m) {
        const t = m[k];
        if (!t || !t.isTexture || seen.has(t)) continue;
        seen.add(t);
        const a = g.parser.associations.get(t),
          d = a && J.textures[a.index !== undefined ? a.index : a.textures],
          x = (d && d.extensions && d.extensions.EXT_texture_webp) || d,
          im = x && J.images[x.source];
        if (!im || im.bufferView === undefined) continue;
        g.parser.getDependency("bufferView", im.bufferView).then((b) => t.version && t.image && t.image.close && TEXMEM.keep(t, new Blob([b], { type: im.mimeType }), { premultiplyAlpha: "none", colorSpaceConversion: "none" }));
      }
    }),
  );
}

// Υφές PBR (χρώμα + ανάγλυφο + τραχύτητα) από το assets/textures/.
// Το υλικό ξεκινά με τη ζωγραφιστή υφή που είχε. Όταν φορτώσουν και οι τρεις εικόνες, αλλάζει.
// Αν κάποια δεν φορτώσει, μένει όπως ήταν.  rx, ry: πόσες φορές επαναλαμβάνεται η υφή.
//
// Κάθε εικόνα κατεβαίνει και ανεβαίνει στη μνήμη της κάρτας γραφικών ΜΙΑ φορά, όσα υλικά κι αν τη
// χρησιμοποιούν. Παλιά κάθε υλικό είχε δικό του αντίγραφο: 85 υφές 1024×1024, περίπου 470 MB.
const TEXS = {};
function texSet(name, kinds, ready) {
  let q = TEXS[name];
  if (!q) {
    const L = new THREE.TextureLoader();
    q = TEXS[name] = { t: {}, left: kinds.length, ok: false, bad: false, wait: [] };
    kinds.forEach((k) => {
      const got = (t) => {
          q.t[k] = t;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = Math.min(8, rend.capabilities.getMaxAnisotropy());
          if (k === "diff") t.encoding = THREE.sRGBEncoding;
          if (typeof TEXMEM !== "undefined") TEXMEM.keep(t, t.src, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
          t.src = null;
          if (rend.properties) rend.initTexture(t); // κάθε εικόνα ανεβαίνει στην κάρτα γραφικών σε δική της δόση
          if (--q.left || q.bad) return;
          q.ok = true;
          q.wait.splice(0).forEach((f) => JOBS.push("assets/textures/" + name + "_diff.jpg", () => f(q.t)));
        },
        lost = () => {
          q.bad = true;
          console.warn("Η υφή " + name + "_" + k + " δεν φόρτωσε. Μένει η παλιά.");
        },
        plain = () => (q.t[k] = L.load("assets/textures/" + name + "_" + k + ".jpg", got, undefined, lost));
      GPUTEX.has(name + "_" + k) ? GPUTEX.load(name + "_" + k, got, plain) : plain();
    });
  }
  if (q.ok) ready(q.t);
  else q.wait.push(ready);
}
// «Όψη» μιας υφής με δική της επανάληψη, πάνω στην ίδια μνήμη της κάρτας γραφικών.
function texView(base, rx, ry) {
  const c = base.clone();
  c.repeat.set(rx, ry);
  if (!rend.properties) {
    c.needsUpdate = true;
    return c;
  }
  if (typeof TEXMEM !== "undefined" && TEXMEM.view(base, c)) return c; // κοιμάται: τα δίνει μόλις ξυπνήσει
  rend.initTexture(base);
  c.image = base.image;
  Object.assign(rend.properties.get(c), rend.properties.get(base));
  c.version = base.version;
  return c;
}
function useTex(mat, name, rx, ry, lift) {
  if (!MODELS.on) return;
  mat.userData.tex = name; // το js/40-speed.js ξέρει ότι το υλικό θα αλλάξει μόλις έρθουν οι εικόνες
  texSet(name, ["diff", "nor", "rough"], (t) => {
    mat.map = texView(t.diff, rx, ry);
    mat.normalMap = texView(t.nor, rx, ry);
    mat.roughnessMap = texView(t.rough, rx, ry);
    mat.bumpMap = null;
    mat.roughness = 1;
    // lift > 1 φωτίζει μια σκούρα υφή, για να διαβάζεται στο μισοσκόταδο. Ή [r, g, b] για να αλλάξει και τόνο.
    if (lift && lift.length) mat.color.setRGB(...lift);
    else mat.color.setScalar(lift || 1);
    mat.needsUpdate = true;
  });
}
// Αντικαθιστά χρώμα και ανάγλυφο με την έκδοση 2048×2048 (όπου υπάρχει), μόλις κατέβει στο παρασκήνιο.
const TEX2K = { snow: 1, prison_wall: 1, floor: 1 };
const SHARP = new Set(); // ποιες 2K ζήτησε η πίστα που χτίζεται τώρα (js/31-level-run.js)
function sharpTex(mat, name) {
  if (!MODELS.on || !TEX2K[name]) return;
  SHARP.add(name + "_2k");
  texSet(name, ["diff", "nor", "rough"], (a) =>
    texSet(name + "_2k", ["diff", "nor"], (t) => {
      const r = mat.map ? mat.map.repeat : a.diff.repeat;
      mat.map = texView(t.diff, r.x, r.y);
      mat.normalMap = texView(t.nor, r.x, r.y);
      mat.needsUpdate = true;
    }),
  );
}

// Δέντρα ως «impostors»: κάθε δέντρο είναι τρία επίπεδα σε αστέρι με φωτογραφία ελάτου πάνω τους.
// Κοστίζει 6 τρίγωνα ανά δέντρο, ενώ ένα πραγματικό μοντέλο ελάτου έχει εκατομμύρια.
// Όποιο επίπεδο φαίνεται σχεδόν από το πλάι δεν ζωγραφίζεται, αλλιώς μοιάζει με κάθετη μουτζούρα.
// files: εικόνες PNG με διαφάνεια.  list: [x, y, z, ύψος] για κάθε δέντρο.
// hide: τα παλιά meshes (κώνοι) που κρύβονται μόλις φορτώσουν όλες οι εικόνες.
// tone: πόσο φως κρατούν (1 = όλο), για να μη λάμπουν περισσότερο από ένα σκούρο χιόνι.
function useTreeCards(parent, files, list, hide, tone) {
  if (!MODELS.on) return;
  const L = new THREE.TextureLoader(),
    tex = [];
  let left = files.length,
    bad = false;
  const build = () => {
    if (--left || bad) return;
    const d = new THREE.Object3D();
    tex.forEach((t, v) => {
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 4;
      const mine = list.filter((_, i) => i % tex.length === v),
        w = t.image.width / t.image.height,
        g = new THREE.BufferGeometry(),
        P = [],
        U = [],
        N = [],
        F = [];
      // τρία ορθογώνια σε αστέρι (ανά 60°), βάση στο y = 0, ύψος 1
      [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((a) => {
        const cx = (Math.cos(a) * w) / 2,
          cz = (Math.sin(a) * w) / 2;
        [
          [-1, 0, 0, 0],
          [1, 0, 1, 0],
          [1, 1, 1, 1],
          [-1, 0, 0, 0],
          [1, 1, 1, 1],
          [-1, 1, 0, 1],
        ].forEach((q) => {
          P.push(q[0] * cx, q[1], q[0] * cz);
          U.push(q[2], q[3]);
          N.push(0, 1, 0); // όλες οι κάθετες προς τα πάνω: ίδιο φως σε όλα τα επίπεδα
          F.push(-Math.sin(a), 0, Math.cos(a)); // η πραγματική κάθετη του επιπέδου
        });
      });
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute("face", new THREE.Float32BufferAttribute(F, 3));
      const mat = new THREE.MeshLambertMaterial({
        map: t,
        color: new THREE.Color().setScalar(tone || 1),
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        // Λίγο δικό του φως, ώστε ένα δέντρο μακριά από κάθε λάμπα να μη γίνεται κατάμαυρο.
        emissive: 0xffffff,
        emissiveMap: t,
        emissiveIntensity: 0.2 * (tone || 1),
      });
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nattribute vec3 face;\nvarying vec3 vFace;\nvarying vec3 vEye;",
          )
          .replace(
            "#include <project_vertex>",
            "#include <project_vertex>\nvFace = normalMatrix * mat3(instanceMatrix) * face;\nvEye = mvPosition.xyz;",
          );
        sh.fragmentShader = sh.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 vFace;\nvarying vec3 vEye;",
          )
          .replace(
            "#include <map_fragment>",
            // πολύ κοντά στην κάμερα το δέντρο «λιώνει» κόκκο-κόκκο, για να μη σκεπάζει την οθόνη
            "if (abs(dot(normalize(vFace), normalize(vEye))) < 0.34) discard;\n" +
              "if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > (length(vEye) - 1.4) * 0.55) discard;\n" +
              "#include <map_fragment>",
          );
      };
      const m = new THREE.InstancedMesh(g, mat, mine.length);
      mine.forEach((p, i) => {
        d.position.set(p[0], p[1], p[2]);
        d.rotation.y = p[0] * 12.9898 + p[2] * 78.233; // σταθερή «τυχαία» στροφή
        d.scale.setScalar(p[3]);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      });
      m.frustumCulled = false;
      // σκιά με το σχήμα του δέντρου, όχι ολόκληρου του ορθογώνιου
      m.castShadow = true;
      m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.45, side: THREE.DoubleSide });
      // μόνο από το φεγγάρι (παράλληλες ακτίνες): ο φακός είναι δίπλα στην κάμερα και έκανε παράξενες λωρίδες
      m.customDepthMaterial.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nif (projectionMatrix[2][3] < -0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);");
      };
      parent.add(m);
    });
    (hide || []).forEach((h) => (h.visible = false));
  };
  files.forEach((f, i) => {
    tex[i] = L.load("assets/textures/" + f, build, undefined, () => {
      bad = true;
      console.warn("Η εικόνα δέντρου " + f + " δεν φόρτωσε. Μένουν οι κώνοι.");
    });
  });
}
