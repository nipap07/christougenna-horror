// Αλάσκα, το σκηνικό: υλικά, πέτρα, ξυλεία και μικρά εργαλεία του ορυχείου. Τα πράγματα: js/31g-alaska-build.js.
//
// Η στοά δεν είναι κουτί. Κάθε τοίχος, ταβάνι και πάτωμα είναι πλέγμα που το τραβά ο ίδιος θόρυβος (push): ίδιο σημείο του
// κόσμου, ίδια μετατόπιση, άρα οι γωνίες κλείνουν μόνες τους. Η πέτρα προεξέχει ως 22 εκατοστά· ο παίκτης σταματά στα 60.
// Όλες οι υφές της πέτρας, της λάσπης και του κάρβουνου γίνονται με κώδικα. Από αρχείο: ξύλο, σωλήνας και χιόνι, που υπάρχουν ήδη.
const MINE = (() => {
  const G = { fx: {}, foe: [] },
    { add, B, cyl, rod, V, quiet, std } = GREEN,
    PI = Math.PI;
  let M = null,
    T = null;

  // σταθερή «τύχη»· οι χώροι έχουν αρνητικές συντεταγμένες, και το KIT.rnd θέλει θετικό σπόρο
  const seed0 = (s) => KIT.rnd((Math.abs(Math.round(s)) % 9973) + 1);
  // ---- Θόρυβος ----
  const hash = (i, j, k) => {
      let n = (i * 374761393 + j * 668265263 + k * 1274126177) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    },
    sm = (t) => t * t * (3 - 2 * t),
    noise = (x, y, z) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        k = Math.floor(z),
        u = sm(x - i),
        v = sm(y - j),
        w = sm(z - k),
        q = (a, b, c) => hash(i + a, j + b, k + c),
        L = (a, b, t) => a + (b - a) * t;
      return L(L(L(q(0, 0, 0), q(1, 0, 0), u), L(q(0, 1, 0), q(1, 1, 0), u), v), L(L(q(0, 0, 1), q(1, 0, 1), u), L(q(0, 1, 1), q(1, 1, 1), u), v), w);
    },
    // πόσο τραβιέται το σημείο (x, y, z) της πέτρας· στο πάτωμα λιγότερο, ώστε να μη σκοντάφτει το μάτι
    push = (p, k) => {
      const f = k * (0.35 + 0.65 * Math.min(1, Math.max(0, p[1]) / 0.8)),
        n = (o) => (noise(p[0] * 0.62 + o, p[1] * 0.7, p[2] * 0.62 + o) - 0.5) * 1.35 + (noise(p[0] * 1.7 + o, p[1] * 1.9, p[2] * 1.7) - 0.5) * 0.65;
      return [p[0] + n(3) * f, p[1] + n(41) * f * 0.7, p[2] + n(87) * f];
    };

  // ---- Υφές με κώδικα ----
  // paint(θόρυβος 0-1, δεύτερος, i, j) ➜ [r, g, b]. Το πλακίδιο συνεχίζει στις άκρες του.
  const field = (S, seed, paint) => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const x = c.getContext("2d"),
      im = x.createImageData ? x.createImageData(S, S) : null;
    if (im && im.data && im.data.length) {
      const R = seed0(seed),
        oct = [3, 7, 15, 31, 64, 128].map((n) => [n, Float32Array.from({ length: n * n }, R)]),
        at = ([n, a], u, v) => {
          const x0 = u * n,
            y0 = v * n,
            i = x0 | 0,
            j = y0 | 0,
            fu = sm(x0 - i),
            fv = sm(y0 - j),
            q = (p, r) => a[(r % n) * n + (p % n)];
          return (q(i, j) * (1 - fu) + q(i + 1, j) * fu) * (1 - fv) + (q(i, j + 1) * (1 - fu) + q(i + 1, j + 1) * fu) * fv;
        };
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) {
          const u = i / S,
            v = j / S,
            n = oct.map((o) => at(o, u, v)),
            p = paint(n, u, v),
            e = (j * S + i) * 4;
          for (let k = 0; k < 3; k++) im.data[e + k] = Math.max(0, Math.min(255, p[k]));
          im.data[e + 3] = 255;
        }
      x.putImageData(im, 0, 0);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  // σκληρή, σπασμένη πέτρα: κορυφογραμμές από |θόρυβο|, και ρωγμές εκεί που μηδενίζεται
  const crag = (n) => {
      const r1 = 1 - Math.abs(n[1] * 2 - 1),
        r2 = 1 - Math.abs(n[2] * 2 - 1),
        r3 = 1 - Math.abs(n[3] * 2 - 1);
      return n[0] * 0.34 + (1 - r1 * r1) * 0.3 + (1 - r2 * r2) * 0.22 + (1 - r3) * 0.12 + n[4] * 0.1 + n[5] * 0.06;
    },
    seam = (n) => Math.pow(1 - Math.abs(n[1] * 2 - 1), 26) * sm(Math.min(1, Math.max(0, n[0] * 2.4 - 0.9))); // φλέβα χαλαζία
  const textures = () => {
    if (T) return T;
    T = {};
    T.rock = field(512, 11, (n) => {
      const h = crag(n),
        q = seam(n),
        g = q * (n[4] > 0.62 ? 1 : 0), // λίγος χρυσός μέσα στη φλέβα
        k = 10 + Math.pow(h, 1.35) * 190,
        w = n[0] * 14;
      return [k * 1.02 + w * 0.6 + q * 84 + g * 90, k * 0.97 + w * 0.2 + q * 76 + g * 36, k * 0.93 - w * 0.4 + q * 64 - g * 80];
    });
    T.rockB = field(512, 11, (n) => {
      const h = crag(n) * 235 + seam(n) * 26;
      return [h, h, h];
    });
    T.mud = field(512, 23, (n) => {
      const s = n[4] > 0.66 && n[3] > 0.45 ? 1 : 0,
        k = 42 + n[0] * 26 + n[2] * 30 + n[5] * 22 + s * 42;
      return [k * 1.04, k * 0.97, k * 0.88];
    });
    T.mudB = field(512, 23, (n) => {
      const h = 60 + n[1] * 50 + n[2] * 60 + n[5] * 34 + (n[4] > 0.66 && n[3] > 0.45 ? 60 : 0);
      return [h, h, h];
    });
    // η λάσπη γυαλίζει εκεί που μαζεύεται νερό (πράσινο κανάλι: τραχύτητα)
    T.mudR = field(256, 23, (n) => {
      const w = sm(Math.min(1, Math.max(0, (0.46 - n[0]) * 5)));
      return [0, 250 - w * 205, 0];
    });
    T.rust = field(256, 37, (n) => {
      const r = sm(Math.min(1, Math.max(0, n[1] * 1.6 - 0.35))),
        k = 60 + n[3] * 40 + n[5] * 24;
      return [k * (0.9 + r * 0.75), k * (0.92 + r * 0.05), k * (0.98 - r * 0.42)];
    });
    return T;
  };
  // Λάμπα πίσω από τον τοίχο δεν φωτίζει τις προεξοχές του από την εδώ μεριά: το έντονο ανάγλυφο τις έκανε άσπρες κουκκίδες
  // matt: και στην ακμή ενός δοκαριού η εξομάλυνση έδινε κατάλευκα εικονοστοιχεία· το φως δεν ξεπερνά ό,τι μπορεί να δώσει το χρώμα του
  const solid = (m, matt) => {
    m.onBeforeCompile = (sh) => {
      const call = "getPointDirectLightIrradiance( pointLight, geometry, directLight );";
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <normal_fragment_maps>", "vec3 flatN = normal;\n#include <normal_fragment_maps>")
        .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace(call, call + "\ndirectLight.color *= smoothstep( 0.0, 0.14, dot( flatN, directLight.direction ) );"));
      if (matt) sh.fragmentShader = sh.fragmentShader.replace("#include <tonemapping_fragment>", "gl_FragColor.rgb = min( gl_FragColor.rgb, diffuseColor.rgb * 5.0 + 0.04 );\n#include <tonemapping_fragment>");
    };
    m.customProgramCacheKey = () => "minerock" + (matt ? "m" : "");
  };
  const materials = () => {
    if (M) return M;
    textures();
    M = {};
    const tx = (c, r, m, n, b, o) => std(c, r, m, Object.assign({ map: T[n], bumpMap: T[n + "B"] || T[n], bumpScale: b }, o || {}));
    M.rock = tx(0x7f7468, 0.92, 0, "rock", 0.24, { side: THREE.DoubleSide });
    M.rockR = tx(0x6d6359, 0.95, 0, "rock", 0.06, { side: THREE.DoubleSide }); // περνά ξυστά από την κάμερα: πιο ήρεμο ανάγλυφο
    M.ceil = tx(0x5f574e, 0.96, 0, "rock", 0.2, { side: THREE.DoubleSide });
    M.stone = tx(0x7f756a, 0.95, 0, "rock", 0.12, { flatShading: true });
    M.mud = tx(0xb0a08c, 1, 0, "mud", 0.035, { roughnessMap: T.mudR });
    M.iron = tx(0x8b8d92, 0.55, 0.55, "rust", 0.008);
    M.rust = tx(0xb08a70, 0.8, 0.25, "rust", 0.014);
    M.rail = tx(0x9c9fa6, 0.36, 0.8, "rust", 0.004);
    M.wood = std(0x5a4a3a, 0.9);
    M.beam = std(0x4a3c2f, 0.92);
    M.pipe = std(0x3c4046, 0.5, 0.5);
    M.snow = std(0xcdd8e4, 1);
    if (typeof useTex === "function") {
      useTex(M.wood, "floor", 1, 1, [0.66, 0.53, 0.4]);
      sharpTex(M.wood, "floor");
      useTex(M.beam, "floor", 1, 1, [0.5, 0.4, 0.3]);
      sharpTex(M.beam, "floor");
      useTex(M.pipe, "pipe", 1, 1, 0.5);
      useTex(M.snow, "snow", 0.26, 0.26, [0.92, 0.9, 0.98]);
      sharpTex(M.snow, "snow");
    }
    M.dark = std(0x141518, 0.6, 0.4);
    M.rope = std(0x4d4234, 0.95);
    M.brass = std(0xa77c30, 0.3, 0.9);
    M.copper = std(0x7a4428, 0.42, 0.8);
    M.cloth = std(0x3a3f38, 0.97);
    M.burlap = std(0x6b5a40, 0.98);
    M.canvas = std(0x4b4a3e, 0.96, 0, { side: THREE.DoubleSide });
    M.red = std(0x6a1712, 0.6, 0.2);
    M.hay = std(0x8a7238, 1, 0, { flatShading: true });
    M.glass = new THREE.MeshStandardMaterial({ color: 0x20262a, roughness: 0.08, metalness: 0.2 });
    M.gold = std(0xc99a34, 0.28, 0.9, { flatShading: true });
    M.black = new THREE.MeshBasicMaterial({ color: 0x010102 });
    M.water = std(0x0a1210, 0.07, 0, { transparent: true, opacity: 0.86, bumpMap: T.mudB, bumpScale: 0.01 });
    M.flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.2, 0.95), fog: false });
    M.cell = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.1, 0.6), fog: false });
    M.signal = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.3, 0.12), fog: false });
    M.dawn = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.42, 0.44) });
    [M.rock, M.rockR, M.ceil, M.stone, M.wood, M.beam, M.dark].forEach((m) => solid(m, true));
    solid(M.mud);
    Object.values(M).forEach((m) => (m.userData.keep = true)); // μένουν όσο η πίστα είναι στη μνήμη
    return M;
  };

  // ---- Πέτρα ----
  const geoOf = (pos, uv, ix) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  };
  // πλέγμα nu × nv· at(u, v) ➜ [x, y, z, uv, uv]
  const sheet = (g, nu, nv, at, m, k) => {
    const pos = [],
      uv = [],
      ix = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = at(i / nu, j / nv);
        for (let n = 0; n < 3; n++) q[n] = Math.round(q[n] * 1e4) / 1e4; // ακριβώς ίδιο σημείο στους δύο γείτονες, αλλιώς φως περνά από μια τρίχα
        const p = k ? push(q, k) : q;
        pos.push(p[0], p[1], p[2]);
        uv.push(q[3], q[4]);
        if (i && j) {
          const a = j * (nu + 1) + i;
          ix.push(a - nu - 2, a - nu - 1, a, a - nu - 2, a, a - 1);
        }
      }
    // η πέτρα δεν ρίχνει σκιά: ο φακός είναι δίπλα στην κάμερα, άρα ό,τι κρύβει ένας τοίχος δεν φαίνεται ούτως ή άλλως
    return quiet(add(g, geoOf(pos, uv, ix), m));
  };
  const TILE = 2.6,
    K = 0.5,
    STEP = 0.62,
    ROW = 0.61; // −0,1 + 4 × 0,61 = 2,34, το ύψος κάθε ανοίγματος
  // ένα κομμάτι τοίχου πάνω στην ευθεία c (v: x σταθερό), από a ως b, από y0 ως y1
  const wall = (g, v, c, a, b, y0, y1, m) => {
    const nu = Math.max(1, Math.round((b - a) / STEP)),
      nv = Math.max(1, Math.ceil((y1 - y0) / ROW - 0.01)); // ίδιες σειρές σε κάθε τοίχο, όσο ψηλός κι αν είναι: αλλιώς ανάμεσα σε δύο γείτονες έμενε χαραμάδα
    return sheet(g, nu, nv, (s, t) => {
      const k = a + (b - a) * s,
        y = y0 + nv * ROW * t;
      return v ? [c, y, k, k / TILE, y / TILE] : [k, y, c, k / TILE, y / TILE];
    }, m || M.rock, K);
  };
  // ταβάνι με καμάρα· πάτωμα από λάσπη
  const lid = (g, r) => {
    const w = r.x1 - r.x0,
      d = r.z1 - r.z0,
      up = Math.min(0.9, Math.min(w, d) * 0.1);
    sheet(g, Math.round((w + 0.4) / STEP), Math.round((d + 0.4) / STEP), (s, t) => {
      const x = r.x0 - 0.2 + (w + 0.4) * s,
        z = r.z0 - 0.2 + (d + 0.4) * t;
      return [x, r.h + up * Math.min(1, 4 * Math.min(s * (1 - s), t * (1 - t)) * 1.6), z, x / TILE, z / TILE];
    }, M.ceil, K);
  };
  const ground = (g, r) => {
    const w = r.x1 - r.x0,
      d = r.z1 - r.z0;
    const o = sheet(g, Math.max(2, Math.round(w / 0.9)), Math.max(2, Math.round(d / 0.9)), (s, t) => {
      const x = r.x0 + w * s,
        z = r.z0 + d * t;
      return [x, -0.05 + 0.05 * noise(x * 0.8, 1, z * 0.8), z, x / 2.2, z / 2.2];
    }, M.mud);
    o.castShadow = false;
    // οι τριγωνικές όψεις κοιτούν προς τα πάνω
    const ix = o.geometry.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i];
      ix[i] = ix[i + 1];
      ix[i + 1] = a;
    }
    o.geometry.computeVertexNormals();
  };
  // όλοι οι τοίχοι μιας ομάδας χώρων, με τα ανοίγματά τους. Δύο γείτονες μοιράζονται έναν τοίχο.
  const shell = (g, rooms, doors, own) => {
    const lines = {};
    rooms.forEach((r) => {
      [[true, r.x0, r.z0, r.z1], [true, r.x1, r.z0, r.z1], [false, r.z0, r.x0, r.x1], [false, r.z1, r.x0, r.x1]].forEach(([v, c, a, b]) => {
        const k = (v ? "v" : "h") + c;
        (lines[k] = lines[k] || { v, c, S: [] }).S.push([a, b, r.h]);
      });
      lid(own(r), r);
      ground(own(r), r);
    });
    Object.values(lines).forEach((l) => {
      const D = doors.filter((o) => o.v === l.v && Math.abs((l.v ? o.x : o.z) - l.c) < 0.01).map((o) => [(l.v ? o.z : o.x) - o.w / 2, (l.v ? o.z : o.x) + o.w / 2]),
        P = [...new Set(l.S.flatMap((s) => [s[0], s[1]]).concat(D.flat()))].sort((a, b) => a - b);
      for (let i = 0; i + 1 < P.length; i++) {
        const a = P[i],
          b = P[i + 1],
          m = (a + b) / 2,
          H = l.S.filter((s) => m > s[0] && m < s[1]).map((s) => s[2]);
        if (!H.length || b - a < 0.02) continue;
        wall(g, l.v, l.c, a, b, D.some((q) => m > q[0] && m < q[1]) ? 2.34 : -0.1, Math.max(...H) + 0.3);
      }
    });
  };

  // ---- Ξυλεία ----
  // στρογγυλός κορμός με λίγο ακανόνιστη κοπή
  const log = (g, a, b, r, m, n) => {
    const d = b.clone().sub(a),
      l = d.length(),
      o = add(g, new THREE.CylinderGeometry(r * 0.94, r, l, n || 8), m || M.beam),
      uv = o.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * l * 0.7, uv.getX(i) * r * 5);
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return o;
  };
  // ένα πλαίσιο στήριξης: δύο ορθοστάτες που γέρνουν, δοκός, σφήνες. v: η στοά πάει κατά τον z
  const frame = (g, v, cx, cz, w, h, R) => {
    const P = (s, y) => (v ? V(cx + s, y, cz + (R() - 0.5) * 0.12) : V(cx + (R() - 0.5) * 0.12, y, cz + s)),
      e = w / 2 - 0.26;
    [-1, 1].forEach((k) => {
      log(g, P(k * (e + 0.04), -0.05), P(k * (e - 0.06), h - 0.16), 0.115 + R() * 0.025);
      const f = P(k * (e - 0.06), h - 0.2);
      B(g, 0.26, 0.05, 0.26, M.wood, f.x, h - 0.17, f.z, 0, R(), 0);
    });
    log(g, P(-e - 0.16, h - 0.03), P(e + 0.16, h - 0.03 + (R() - 0.5) * 0.08), 0.13);
  };
  // σανίδες πίσω από τα πλαίσια: στο ταβάνι και ψηλά στα πλάγια, με κενά εκεί που έπεσαν
  const lagging = (g, v, cx, cz, w, h, len, R) => {
    const n = Math.round(w / 0.3);
    for (let i = 0; i < n; i++) {
      if (R() < 0.34) continue;
      const s = -w / 2 + 0.2 + (i * (w - 0.4)) / (n - 1),
        y = h + 0.1 + R() * 0.03,
        t = (R() - 0.5) * 0.05;
      v ? B(g, 0.2 + R() * 0.05, 0.035, len * (0.9 + R() * 0.25), M.wood, cx + s, y, cz, t, t, 0) : B(g, len * (0.9 + R() * 0.25), 0.035, 0.2 + R() * 0.05, M.wood, cx, y, cz + s, 0, t, t);
    }
    [-1, 1].forEach((k) => {
      for (let i = 0; i < 3; i++) {
        if (R() < 0.45) continue;
        const y = h - 0.45 - i * 0.27,
          s = k * (w / 2 - 0.12);
        v ? B(g, 0.035, 0.2, len, M.wood, cx + s, y, cz, (R() - 0.5) * 0.06) : B(g, len, 0.2, 0.035, M.wood, cx, y, cz + s, 0, 0, (R() - 0.5) * 0.06);
      }
    });
  };
  // γραμμές: δύο ράγες πάνω σε στρωτήρες
  const rails = (g, x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(x1 - x0, z1 - z0),
      q = new THREE.Group(),
      R = seed0((x0 * 7 + z0 * 3) | 0);
    for (let s = 0.3; s < l; s += 0.68) quiet(B(q, 1.15 + R() * 0.12, 0.07, 0.18, M.beam, (R() - 0.5) * 0.06, -0.012, s, 0, (R() - 0.5) * 0.07));
    [-0.36, 0.36].forEach((x) => (B(q, 0.055, 0.075, l, M.rail, x, 0.055, l / 2), quiet(B(q, 0.12, 0.014, l, M.rail, x, 0.022, l / 2))));
    q.position.set(x0, 0, z0);
    q.rotation.y = a;
    g.add(q);
  };
  // σωρός από πέτρες μέσα σε ορθογώνιο
  const rocks = (g, x0, z0, x1, z1, h, seed, m, few) => {
    const R = seed0(seed * 13 + 7),
      w = x1 - x0,
      d = z1 - z0,
      n = few || Math.max(7, Math.min(40, Math.round(w * d * h * 7)));
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1,
        v = R() * 2 - 1,
        c = 1 - Math.max(Math.abs(u), Math.abs(v)) * 0.8,
        s = 0.16 + R() * R() * 0.5,
        geo = new THREE.IcosahedronGeometry(s, 0),
        p = geo.attributes.position,
        J = {};
      for (let q = 0; q < p.count; q++) {
        const e = [p.getX(q), p.getY(q), p.getZ(q)].map((t) => t.toFixed(3)).join();
        J[e] = J[e] || [0.72 + R() * 0.5, 0.6 + R() * 0.5, 0.72 + R() * 0.5];
        p.setXYZ(q, p.getX(q) * J[e][0], p.getY(q) * J[e][1], p.getZ(q) * J[e][2]);
      }
      geo.computeVertexNormals();
      const o = add(g, geo, m || M.stone, (x0 + x1) / 2 + u * (w / 2 - s * 0.6), Math.max(s * 0.35, h * c * R()), (z0 + z1) / 2 + v * (d / 2 - s * 0.6), R() * 3, R() * 6, R() * 3);
      if (few) o.castShadow = false;
    }
  };
  // Όλα τα σχήματα μιας ομάδας, όσο βαθιά κι αν είναι, γίνονται ένα ανά υλικό. Μένουν χωριστά τα παιδιά του keep (ό,τι κουνιέται μόνο του).
  const melt = (g, ...keep) => {
    const by = new Map(),
      out = [];
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(),
      walk = (o) => {
        if (keep.includes(o) || (keep[0] === "dyn" && o !== g && o.userData.dyn)) return;
        if (o.isMesh && !o.isInstancedMesh) {
          const k = o.material.uuid + (o.castShadow ? "s" : "");
          by.has(k) || by.set(k, { m: o.material, s: o.castShadow, L: [] });
          const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
          by.get(k).L.push(q.applyMatrix4(inv.clone().multiply(o.matrixWorld)));
          out.push(o);
        }
        o.children.forEach(walk);
      };
    walk(g);
    out.forEach((o) => o.parent.remove(o));
    by.forEach(({ m, s, L }) => {
      const q = new THREE.BufferGeometry();
      [["position", 3], ["normal", 3], ["uv", 2]].forEach(([k, d]) => {
        const a = new Float32Array(L.reduce((n, e) => n + e.attributes[k].array.length, 0));
        let i = 0;
        L.forEach((e) => (a.set(e.attributes[k].array, i), (i += e.attributes[k].array.length)));
        q.setAttribute(k, new THREE.BufferAttribute(a, d));
      });
      const o = add(g, q, m);
      o.castShadow = s;
      o.userData.dyn = true;
      if (m !== M.rock && m !== M.ceil) o.userData.occ = false; // ξύλα και μικρά πράγματα δεν σπρώχνουν την κάμερα
    });
    return g;
  };
  const light = (g, c, k, d, x, y, z) => {
    const l = new THREE.PointLight(c, k, d, 1.6);
    l.position.set(x, y, z);
    g.add(l);
    return l;
  };
  Object.assign(G, { rnd: seed0, melt, M: materials, T: textures, noise, push, sheet, wall, lid, ground, shell, log, frame, lagging, rails, rocks, light, geoOf, PI });
  return G;
})();
