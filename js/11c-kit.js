// Κουτί με «σκηνικά» για την αυλή και τις πίστες: ό,τι κάνει έναν χώρο να μοιάζει αληθινός και όχι σχέδιο
// από κουτιά. Η μηχανή των πιστών (js/31-level-run.js) ξέρει ΠΟΥ μπαίνει κάθε πράγμα· εδώ είναι το ΠΩΣ φαίνεται.
// Όλα φτιάχνονται με κώδικα (δικά μας σχήματα), εκτός από τα έλατα (assets/textures/fir_*.webp).
//   badge     εικονίδιο μέσα σε χρυσό κύκλο        window  παράθυρο (φωτισμένο ή με νύχτα)
//   lamp      κρεμαστή λάμπα                        post    φανοστάτης στην αυλή
//   brazier   μαγκάλι με φλόγες                     steam   στήλη ατμού από μαλακές τουφες
//   crystals  συστάδα κρυστάλλων πάγου               crate   ξυλοκιβώτιο       barrel  βαρέλι
//   door      βαριά ξύλινη πόρτα με σίδερα          roof    στέγη με χιόνι και σταλακτίτες
//   ground    χιονισμένοι λόφοι γύρω από την αυλή    fence   φράχτης από σανίδες
const KIT = (() => {
  const K = {},
    lin = (c) => new THREE.Color(c).convertSRGBToLinear(),
    std = (c, r, m) => new THREE.MeshStandardMaterial({ color: lin(c), roughness: r == null ? 0.85 : r, metalness: m || 0 });
  // σταθερή «τύχη»: η ίδια πίστα βγαίνει πάντα ίδια
  const rnd = (seed) => {
    let s = (seed * 9301 + 49297) % 233280;
    return () => (s = (s * 9301 + 49297) % 233280) / 233280;
  };
  K.rnd = rnd;
  // Πάγος: σκούρος και βαθύς στη βάση, ανοιχτός στις μύτες, με ραγίσματα μέσα του και φωτεινές άκρες.
  const iceMat = () => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.0, flatShading: true });
    m.envMapIntensity = 1.6;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vIce;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvIce = position;");
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vIce;
          float ih(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
          float in3(vec3 p) {
            vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(ih(i), ih(i + vec3(1, 0, 0)), f.x), mix(ih(i + vec3(0, 1, 0)), ih(i + vec3(1, 1, 0)), f.x), f.y),
              mix(mix(ih(i + vec3(0, 0, 1)), ih(i + vec3(1, 0, 1)), f.x), mix(ih(i + vec3(0, 1, 1)), ih(i + vec3(1, 1, 1)), f.x), f.y), f.z);
          }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float in1 = in3(vIce * vec3(4.0, 1.7, 4.0)), in2 = in3(vIce * vec3(11.0, 5.0, 11.0) + 7.0);
          float cr = pow(1.0 - abs(in1 * 2.0 - 1.0), 16.0) * 0.8 + pow(1.0 - abs(in2 * 2.0 - 1.0), 20.0) * 0.35;
          vec3 ic = mix(vec3(0.018, 0.075, 0.135), vec3(0.26, 0.5, 0.64), smoothstep(-0.2, 1.7, vIce.y + in1 * 0.9 - 0.3));
          diffuseColor.rgb = ic + vec3(0.5, 0.66, 0.75) * cr;`,
        )
        .replace(
          "#include <tonemapping_fragment>",
          `float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
          gl_FragColor.rgb += vec3(0.3, 0.55, 0.75) * fr * (0.03 + dot(gl_FragColor.rgb, vec3(0.5)));
          #include <tonemapping_fragment>`,
        );
    };
    return m;
  };
  let MAT = null;
  const mats = () =>
    (MAT = MAT || {
      iron: std(0x3a3e44, 0.45, 0.75),
      rust: std(0x5a3a26, 0.7, 0.45),
      brass: std(0x9a7430, 0.35, 0.85),
      wood: std(0x4a3222, 0.8),
      dark: std(0x1e140d, 0.85),
      snow: std(0xe4ecf6, 0.9),
      ice: iceMat(),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.1, 1.05), fog: false }),
      ember: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.75, 0.16) }),
      green: std(0x2a3a30, 0.45, 0.3),
      red: std(0x5a1414, 0.7),
    });
  const mesh = (g, geo, m, x, y, z) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const B = (g, w, h, d, m, x, y, z) => mesh(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const dyn = (o) => ((o.userData.dyn = true), o);
  const glow = (g, x, y, z, s, c) => {
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c || 0xffb060, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    q.position.set(x, y, z);
    q.scale.set(s, s, 1);
    g.add(q);
    return q;
  };

  // ---- Εικονίδιο σε χρυσό κύκλο, όπως οι οδηγοί του Πόλου. Φαίνεται και μέσα από τοίχους. ----
  const BD = {};
  K.badge = (ch, size, col) => {
    const key = ch + (col || "");
    if (!BD[key]) {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const x = c.getContext("2d"),
        g = x.createRadialGradient(128, 110, 10, 128, 128, 118);
      g.addColorStop(0, "rgba(58,20,18,.94)");
      g.addColorStop(1, "rgba(14,6,8,.94)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(128, 128, 112, 0, 6.3);
      x.fill();
      x.lineWidth = 11;
      x.strokeStyle = col || "#e0b860";
      x.stroke();
      if (!ICONS.draw(x, ch, 128, 128, 132, col ? "#d9f2dc" : "#f3d996")) {
        x.font = "128px serif";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillStyle = "#fff";
        x.fillText(ch, 128, 138);
      }
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      BD[key] = t;
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: BD[key], depthTest: false, transparent: true, fog: false }));
    s.scale.set(size, size, 1);
    s.renderOrder = 999;
    return s;
  };

  // ---- Παράθυρα ----
  let WARM = null;
  const warmGlass = () => {
    if (WARM) return WARM;
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 160;
    const x = c.getContext("2d");
    let g = x.createRadialGradient(70, 60, 6, 64, 80, 110);
    g.addColorStop(0, "#ffe2a0");
    g.addColorStop(0.4, "#e89a3c");
    g.addColorStop(1, "#6a2f0c");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 160);
    // κουρτίνες
    [0, 1].forEach((s) => {
      for (let i = 0; i < 5; i++) {
        x.fillStyle = "rgba(60,16,10," + (0.55 - i * 0.07) + ")";
        x.beginPath();
        const a = s ? 128 : 0,
          k = s ? -1 : 1;
        x.moveTo(a, 0);
        x.lineTo(a + k * (34 - i * 3), 0);
        x.quadraticCurveTo(a + k * (28 - i * 2), 90, a + k * (14 + i * 2), 160);
        x.lineTo(a, 160);
        x.fill();
      }
    });
    // πάγος στις γωνίες
    for (let i = 0; i < 260; i++) {
      const e = Math.pow(Math.random(), 2.4) * 34,
        q = Math.random() * 128;
      x.fillStyle = "rgba(220,235,255," + Math.random() * 0.35 + ")";
      x.fillRect(q, 160 - e, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return (WARM = new THREE.MeshBasicMaterial({ map: t, color: HDR_OK ? new THREE.Color(1.7, 1.45, 1.2) : 0xffffff }));
  };
  K.window = (g, x, y, z, ry, w, h, lit) => {
    const q = new THREE.Group(),
      M = mats(),
      f = lit ? M.wood : M.dark;
    mesh(q, new THREE.PlaneGeometry(w, h), lit ? warmGlass() : WINM).castShadow = false;
    [-1, 1].forEach((s) => {
      B(q, 0.1, h + 0.2, 0.12, f, s * (w / 2 + 0.05), 0, 0.02);
      B(q, w + 0.2, 0.1, 0.12, f, 0, s * (h / 2 + 0.05), 0.02);
    });
    B(q, 0.045, h, 0.05, f, 0, 0, 0.015);
    B(q, w, 0.045, 0.05, f, 0, h * 0.08, 0.015);
    B(q, w + 0.34, 0.07, 0.22, f, 0, -h / 2 - 0.12, 0.08);
    if (lit) B(q, w + 0.32, 0.06, 0.2, M.snow, 0, -h / 2 - 0.06, 0.09);
    q.position.set(x, y, z);
    q.rotation.y = ry;
    g.add(q);
    return q;
  };

  // ---- Φώτα ----
  K.lamp = (g, x, z, top, o) => {
    const M = mats(),
      y = top - 0.95;
    mesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.75, 5), M.dark, x, top - 0.375, z).castShadow = false;
    mesh(g, new THREE.CylinderGeometry(0.05, 0.3, 0.2, 18, 1, true), M.green, x, y + 0.13, z).castShadow = false;
    M.green.side = THREE.DoubleSide;
    mesh(g, new THREE.SphereGeometry(0.075, 12, 8), M.bulb, x, y + 0.04, z).castShadow = false;
    glow(g, x, y + 0.02, z, 1.5, 0xffa850).material.opacity = 0.7;
    const l = new THREE.PointLight(0xffb878, (o && o.k) || 1, 13, 1.5);
    l.position.set(x, y - 0.1, z);
    g.add(l);
    return l;
  };
  // φωτιστικό τοίχου με σιδερένιο κλουβί (σταθμός, σήραγγες)
  K.cage = (g, x, y, z, nx, nz, light) => {
    const M = mats();
    B(g, nx ? 0.06 : 0.2, 0.3, nx ? 0.2 : 0.06, M.iron, x + nx * 0.03, y, z + nz * 0.03).castShadow = false;
    mesh(g, new THREE.SphereGeometry(0.075, 10, 8), M.bulb, x + nx * 0.14, y, z + nz * 0.14).castShadow = false;
    [-1, 0, 1].forEach((k) => {
      const t = mesh(g, new THREE.TorusGeometry(0.12, 0.009, 4, 12), M.iron, x + nx * 0.14, y + k * 0.07, z + nz * 0.14);
      t.rotation.x = Math.PI / 2;
      t.castShadow = false;
    });
    glow(g, x + nx * 0.2, y, z + nz * 0.2, 1.3, 0xffb060).material.opacity = 0.6;
    if (!light) return;
    const l = new THREE.PointLight(0xffb878, light, 11, 1.5);
    l.position.set(x + nx * 0.6, y, z + nz * 0.6);
    g.add(l);
  };
  K.post = (g, x, z, side) => {
    const M = mats(),
      s = side || 1;
    mesh(g, new THREE.CylinderGeometry(0.06, 0.09, 3.3, 8), M.dark, x, 1.65, z);
    mesh(g, new THREE.CylinderGeometry(0.16, 0.2, 0.25, 8), M.dark, x, 0.12, z);
    const a = B(g, 0.6, 0.06, 0.06, M.dark, x + s * 0.27, 3.2, z);
    a.castShadow = false;
    const lx = x + s * 0.5;
    mesh(g, new THREE.CylinderGeometry(0.02, 0.15, 0.13, 6), M.dark, lx, 3.07, z).castShadow = false;
    mesh(g, new THREE.CylinderGeometry(0.075, 0.055, 0.2, 6), M.bulb, lx, 2.9, z).castShadow = false;
    mesh(g, new THREE.SphereGeometry(0.17, 10, 5, 0, 6.3, 0, 1.4).scale(1, 0.5, 1), M.snow, lx, 3.12, z).castShadow = false;
    glow(g, lx, 2.9, z, 2.6, 0xffa850);
    // πιο ήπιο και λιγότερο πορτοκαλί από τη φλόγα: αλλιώς το χιόνι στη σκιά έμοιαζε με άμμο
    const l = new THREE.PointLight(0xffd3a0, 1.15, 10.5, 1.8);
    l.position.set(lx, 2.75, z);
    g.add(l);
  };

  // ---- Φωτιά: σιδερένιο μαγκάλι με κάρβουνα και τρία επίπεδα φλόγας ----
  K.brazier = (g, x, z) => {
    const M = mats();
    mesh(g, new THREE.CylinderGeometry(0.46, 0.34, 0.42, 14, 1, true), M.rust, x, 0.52, z);
    M.rust.side = THREE.DoubleSide;
    [0.33, 0.52, 0.71].forEach((y, i) => (mesh(g, new THREE.TorusGeometry(0.36 + i * 0.055, 0.022, 6, 20), M.iron, x, y, z).rotation.x = Math.PI / 2));
    [0, 2.1, 4.2].forEach((a) => {
      const l = mesh(g, new THREE.CylinderGeometry(0.025, 0.035, 0.42, 6), M.iron, x + Math.cos(a) * 0.3, 0.18, z + Math.sin(a) * 0.3);
      l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    });
    const em = mesh(g, new THREE.CircleGeometry(0.38, 14), M.ember, x, 0.62, z);
    em.rotation.x = -Math.PI / 2;
    em.castShadow = false;
    dyn(em);
    const f = dyn(new THREE.Group());
    f.position.set(x, 0.55, z);
    [0, 1.05, 2.1].forEach((a, i) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15).translate(0, 0.55, 0), fireM());
      if (HDR_OK) p.material.color.setRGB(2.1, 1.6, 1.3);
      p.rotation.y = a;
      p.scale.setScalar(1 - i * 0.12);
      f.add(dyn(p));
    });
    f.add(glow(f, 0, 0.45, 0, 2.6, 0xff7a28));
    g.add(f);
    f.userData.em = em;
    return f;
  };

  // ---- Ατμός: λίγες μαλακές τούφες που ανεβαίνουν, μεγαλώνουν και σβήνουν ----
  K.steam = (g, x, z, r, h, col) => {
    const q = dyn(new THREE.Group());
    q.position.set(x, 0, z);
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: col || 0xb8c4d0, transparent: true, depthWrite: false, opacity: 0 }));
      s.userData.p = i / 9;
      q.add(s);
    }
    q.userData.r = r;
    q.userData.h = h || 3.2;
    g.add(q);
    return q;
  };
  K.steamTick = (q, t, k, speed) => {
    const r = q.userData.r,
      h = q.userData.h,
      e = q.matrixWorld.elements,
      far = Math.hypot(e[12] - cam.position.x, e[14] - cam.position.z);
    k *= Math.min(1, Math.max(0.12, (far - r * 0.6) / 4)); // μέσα στον ατμό μένει ορατότητα
    q.children.forEach((s, i) => {
      const p = (s.userData.p + t * (speed || 0.32)) % 1,
        a = i * 2.4 + t * 0.35;
      s.position.set(Math.cos(a) * r * (0.12 + p * 0.45), 0.15 + p * h, Math.sin(a) * r * (0.12 + p * 0.45));
      const z = r * (0.9 + p * 1.9);
      s.scale.set(z, z, 1);
      s.material.opacity = k * Math.sin(Math.min(1, p * 1.15) * Math.PI);
    });
  };

  // ---- Πάγος ----
  K.crystals = (g, x0, z0, x1, z1, h, seed) => {
    const R = rnd(seed + 3),
      M = mats(),
      w = x1 - x0,
      d = z1 - z0,
      n = Math.max(6, Math.round(w * d * 4));
    for (let i = 0; i < n; i++) {
      const px = x0 + w * (0.12 + R() * 0.76),
        pz = z0 + d * (0.12 + R() * 0.76),
        c = 1 - Math.hypot((px - (x0 + x1) / 2) / w, (pz - (z0 + z1) / 2) / d) * 1.3,
        hh = h * (0.45 + 0.85 * c) * (0.6 + R() * 0.5),
        r = 0.14 + R() * 0.2 + c * 0.1;
      const o = mesh(g, new THREE.CylinderGeometry(0.01, r, hh, 6).translate(0, hh / 2, 0), M.ice, px, -0.05, pz);
      o.rotation.set((R() - 0.5) * 0.55 + ((pz - (z0 + z1) / 2) / d) * 0.6, R() * 3, (R() - 0.5) * 0.55 - ((px - (x0 + x1) / 2) / w) * 0.6);
    }
  };
  // ok(x, z): προαιρετικό φίλτρο, για να μην κρέμονται μέσα σε διπλανό δωμάτιο
  K.icicles = (g, x0, z0, x1, z1, y, seed, big, ok) => {
    const R = rnd(seed + 11),
      M = mats(),
      len = Math.hypot(x1 - x0, z1 - z0),
      n = Math.round(len * (big ? 2.2 : 3.2));
    for (let i = 0; i < n; i++) {
      const k = R(),
        h = (0.12 + R() * R() * 0.55) * (big ? 1.7 : 1);
      if (ok && !ok(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k)) continue;
      const o = mesh(g, new THREE.ConeGeometry(0.03 + h * 0.07, h, 5).rotateX(Math.PI).translate(0, -h / 2, 0), M.ice, x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k);
      o.castShadow = false;
    }
  };

  // ---- Ξύλινα: κιβώτιο, βαρέλι, πόρτα ----
  // κασόνι: σανίδες με σκοτεινά κενά ανάμεσα, δοκάρια στις ακμές, καπάκι από τάβλες
  K.crate = (g, w, h, d, m, x, y, z) => {
    const M = mats(),
      own = m === M.wood,
      board = own ? woodM : m,
      beam = own ? woodD : M.wood,
      P = (a, b, c, mm, X, Y, Z) => boxUV(B(g, a, b, c, mm, X, Y, Z), 1.2),
      t = Math.min(0.09, w * 0.12),
      n = Math.max(2, Math.round(h / 0.2)),
      nx = Math.max(2, Math.round(w / 0.2));
    B(g, w - 0.09, h - 0.05, d - 0.09, M.wood, x, y, z);
    for (let i = 0; i < n; i++) P(w - 0.04, h / n - 0.014, d - 0.04, board, x, y - h / 2 + (h * (i + 0.5)) / n, z);
    for (let i = 0; i < nx; i++) P(w / nx - 0.012, 0.02, d - 0.02, board, x - w / 2 + (w * (i + 0.5)) / nx, y + h / 2 - 0.009, z);
    [-1, 1].forEach((a) =>
      [-1, 1].forEach((b) => {
        P(t, h - 0.01, t, beam, x + a * (w / 2 - t / 2), y - 0.005, z + b * (d / 2 - t / 2));
        P(w - 0.01, t, t, beam, x, y + a * (h / 2 - t / 2 - 0.004), z + b * (d / 2 - t / 2 + 0.002));
        P(t, t, d - 0.01, beam, x + b * (w / 2 - t / 2 + 0.002), y + a * (h / 2 - t / 2 - 0.004), z);
      }),
    );
  };
  // βαρέλι: δεκαέξι ντούγιες (επίπεδες όψεις, νερά του ξύλου κάθετα) και τέσσερα στεφάνια
  K.barrel = (g, x, z, r, h) => {
    const M = mats(),
      p = [0.8, 0.94, 1, 0.94, 0.8].map((k, i) => new THREE.Vector2(r * k, (h * i) / 4));
    p.unshift(new THREE.Vector2(0, 0));
    p.push(new THREE.Vector2(r * 0.76, h), new THREE.Vector2(r * 0.76, h - 0.035), new THREE.Vector2(0, h - 0.035));
    const L = new THREE.LatheGeometry(p, 16).toNonIndexed(),
      a = L.attributes.position,
      uv = L.attributes.uv;
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < 3; k++) {
        const lid = a.getY(i) > h - 0.05 && a.getY(i + 1) > h - 0.05 && a.getY(i + 2) > h - 0.05;
        if (lid) uv.setXY(i + k, a.getX(i + k) / 1.2, a.getZ(i + k) / 1.2);
        else uv.setXY(i + k, a.getY(i + k) / 1.2, uv.getX(i + k) * r * 5.2);
      }
    L.computeVertexNormals();
    mesh(g, L, woodM, x, 0, z);
    [0.14, 0.38, 0.64, 0.87].forEach((k) => {
      const t = mesh(g, new THREE.CylinderGeometry(1, 1, 0.045, 24, 1, true), M.iron, x, h * k, z),
        q = r * (1 - Math.pow(Math.abs(k - 0.5) * 2, 2) * 0.2) + 0.006;
      t.scale.set(q, 1, q);
    });
  };
  // το φύλλο μιας κλειδωμένης πόρτας (πλάτος w κατά τον άξονα x), με σιδερένιες λάμες και κρίκο
  K.door = (w, h, th) => {
    const g = new THREE.Group(),
      M = mats(),
      n = Math.max(4, Math.round(w / 0.24));
    for (let i = 0; i < n; i++) B(g, w / n - 0.012, h, th, M.red, -w / 2 + (w * (i + 0.5)) / n, 0, 0);
    [-1, 1].forEach((s) => {
      [-0.32, 0.32].forEach((y) => {
        B(g, w * 0.94, 0.12, 0.025, M.iron, 0, h * y, s * (th / 2 + 0.01));
        for (let i = 0; i < n; i++) mesh(g, new THREE.SphereGeometry(0.022, 6, 5), M.brass, -w / 2 + (w * (i + 0.5)) / n, h * y, s * (th / 2 + 0.026)).castShadow = false;
      });
      B(g, 0.2, 0.3, 0.03, M.iron, w * 0.32, 0, s * (th / 2 + 0.012));
      mesh(g, new THREE.TorusGeometry(0.07, 0.014, 6, 16), M.brass, w * 0.32, -0.05, s * (th / 2 + 0.04)).castShadow = false;
    });
    g.traverse((o) => (o.userData.dyn = true)); // κουνιέται όταν ανοίγει
    return g;
  };

  // ---- Έξω: στέγη, φράχτης, λόφοι, δέντρα ----
  // Δίρριχτη στέγη πάνω από ένα δωμάτιο: χιόνι από πάνω, ξύλινο αέτωμα, σταλακτίτες στα γείσα.
  K.roof = (g, r, y, wood, seed, ok) => {
    const M = mats(),
      w = r.x1 - r.x0,
      d = r.z1 - r.z0,
      cx = (r.x0 + r.x1) / 2,
      cz = (r.z0 + r.z1) / 2,
      alongX = w >= d, // ο κορφιάς πάει κατά τη μεγάλη πλευρά
      L = (alongX ? w : d) + 0.9,
      S = (alongX ? d : w) + 0.9,
      H = Math.min(2.6, S * 0.24),
      a = Math.atan2(H, S / 2),
      sl = Math.hypot(H, S / 2) + 0.12,
      q = new THREE.Group();
    [-1, 1].forEach((s) => {
      const t = new THREE.Group();
      t.position.set(0, H / 2, (s * S) / 4);
      t.rotation.x = s * a;
      B(t, L, 0.1, sl, M.dark, 0, 0, 0);
      B(t, L + 0.06, 0.2, sl + 0.02, M.snow, 0, 0.15, 0.02 * s);
      q.add(t);
    });
    const sh = new THREE.Shape([new THREE.Vector2(-S / 2 + 0.45, 0), new THREE.Vector2(S / 2 - 0.45, 0), new THREE.Vector2(0, H - 0.18)]);
    [-1, 1].forEach((s) => {
      const t = mesh(q, new THREE.ShapeGeometry(sh), wood, s * (L / 2 - 0.46), 0, 0);
      t.rotation.y = (s * Math.PI) / 2;
    });
    q.position.set(cx, y, cz);
    if (!alongX) q.rotation.y = Math.PI / 2;
    g.add(q);
    const e = S / 2;
    [-1, 1].forEach((s) => (alongX ? K.icicles(g, cx - L / 2, cz + s * e, cx + L / 2, cz + s * e, y + 0.02, seed + s, false, ok) : K.icicles(g, cx + s * e, cz - L / 2, cx + s * e, cz + L / 2, y + 0.02, seed + s, false, ok)));
  };
  K.fence = (g, x0, z0, x1, z1, m, seed) => {
    const R = rnd(seed + 5),
      M = mats(),
      len = Math.hypot(x1 - x0, z1 - z0),
      ang = Math.atan2(-(z1 - z0), x1 - x0),
      q = new THREE.Group(),
      n = Math.round(len / 0.27);
    for (let i = 0; i < n; i++) {
      const h = 1.35 + R() * 0.4;
      B(q, 0.21, h, 0.045, m, -len / 2 + (len * (i + 0.5)) / n, h / 2 - 0.05, (R() - 0.5) * 0.03).rotation.z = (R() - 0.5) * 0.07;
    }
    [0.42, 1.12].forEach((y) => {
      B(q, len, 0.09, 0.07, m, 0, y, -0.06);
      B(q, len, 0.04, 0.09, M.snow, 0, y + 0.06, -0.07);
    });
    for (let i = 0; i <= Math.round(len / 2.8); i++) B(q, 0.13, 1.9, 0.13, M.dark, -len / 2 + i * 2.8, 0.9, -0.08);
    q.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    q.rotation.y = ang;
    g.add(q);
  };
  // Χιόνι γύρω από την πίστα: επίπεδο κοντά της, λόφοι πιο πέρα.
  K.ground = (g, b, m) => {
    const S = 190,
      geo = new THREE.PlaneGeometry(S, S, 76, 76).rotateX(-Math.PI / 2),
      cx = (b.x0 + b.x1) / 2,
      cz = (b.z0 + b.z1) / 2,
      p = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + cx,
        z = p.getZ(i) + cz,
        dx = Math.max(b.x0 - x, x - b.x1, 0),
        dz = Math.max(b.z0 - z, z - b.z1, 0),
        k = Math.min(1, Math.max(0, Math.hypot(dx, dz) - 2.5) / 34);
      p.setY(i, -0.12 + k * k * (3 - 2 * k) * (3.4 + 2.6 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.09) + 1.4 * Math.sin(x * 0.19 + z * 0.13)));
      uv.setXY(i, x / 2, z / 2);
    }
    geo.computeVertexNormals();
    const o = mesh(g, geo, m, cx, 0, cz);
    o.castShadow = false;
    K.at = (x, z) => {
      const dx = Math.max(b.x0 - x, x - b.x1, 0),
        dz = Math.max(b.z0 - z, z - b.z1, 0),
        k = Math.min(1, Math.max(0, Math.hypot(dx, dz) - 2.5) / 34);
      return -0.12 + k * k * (3 - 2 * k) * (3.4 + 2.6 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.09) + 1.4 * Math.sin(x * 0.19 + z * 0.13));
    };
  };
  // Χιονισμένος λόφος που σκεπάζει ό,τι είναι υπόγειο (σήραγγες, σταθμός). Από έξω φαίνεται μόνο η είσοδος.
  // Το πλέγμα έχει βήμα 1 μέτρο και ακουμπά ακριβώς στις γραμμές των τοίχων.
  K.hill = (g, d, m, top) => {
    const b = d.bounds,
      P = 13,
      X0 = Math.floor(b.x0) - P,
      Z0 = Math.floor(b.z0) - P,
      nx = Math.ceil(b.x1) + P - X0,
      nz = Math.ceil(b.z1) + P - Z0,
      ins = d.rooms.filter((r) => !r.outside),
      out = d.rooms.filter((r) => r.outside),
      dist = (L, x, z) => Math.min(...L.map((r) => Math.hypot(Math.max(r.x0 - x, x - r.x1, 0), Math.max(r.z0 - z, z - r.z1, 0)))),
      ss = (a, c, v) => {
        const k = Math.min(1, Math.max(0, (v - a) / (c - a)));
        return k * k * (3 - 2 * k);
      },
      pos = [],
      uv = [],
      ix = [];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = X0 + i,
          z = Z0 + j,
          a = dist(ins, x, z),
          o = out.length ? dist(out, x, z) : 99,
          k = (1 - ss(1, 9.5, a)) * (a < 0.05 ? 1 : ss(0.3, 4, o)),
          bump = 1.1 + 1.1 * Math.sin(x * 0.31 + 2) * Math.cos(z * 0.27) + 0.5 * Math.sin(x * 0.7 + z * 0.55);
        pos.push(x, Math.max(K.at(x, z) - 0.02, k * (top + bump * ss(0, 5, Math.min(o, 12)))), z);
        uv.push(x / 2, z / 2);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = X0 + i + 0.5,
          z = Z0 + j + 0.5;
        if (out.length && dist(out, x, z) === 0) continue;
        const a = j * (nx + 1) + i,
          c = a + nx + 1;
        ix.push(a, c, a + 1, a + 1, c, c + 1);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    mesh(g, geo, m, 0, 0, 0);
  };
  // Δάσος γύρω από την πίστα, πυκνό κοντά στον φράχτη. free(x, z): προαιρετικά, πού επιτρέπεται δέντρο. gaps(x, z): και μέσα στα όρια, στα κενά ανάμεσα στους χώρους.
  K.forest = (g, b, seed, n, free, gaps) => {
    const R = rnd(seed),
      list = [];
    for (let i = 0; i < n * 6 && list.length < n; i++) {
      const e = 2.2 + R() * R() * 34,
        side = (R() * 4) | 0,
        u = R(),
        x = side === 0 ? b.x0 - e : side === 1 ? b.x1 + e : b.x0 - 10 + u * (b.x1 - b.x0 + 20),
        z = side === 2 ? b.z0 - e : side === 3 ? b.z1 + e : b.z0 - 10 + u * (b.z1 - b.z0 + 20);
      if (x > b.x0 - 1.8 && x < b.x1 + 1.8 && z > b.z0 - 1.8 && z < b.z1 + 1.8) continue;
      if (list.some((q) => Math.hypot(q[0] - x, q[2] - z) < 2.4) || (free && !free(x, z))) continue;
      list.push([x, K.at(x, z) - 0.25, z, 6.5 + R() * 6]);
    }
    for (let i = 0, k = 0; gaps && i < 400 && k < 60; i++) {
      const x = b.x0 + R() * (b.x1 - b.x0),
        z = b.z0 + R() * (b.z1 - b.z0);
      if (gaps(x, z) && !list.some((q) => Math.hypot(q[0] - x, q[2] - z) < 2.4)) k++, list.push([x, -0.35, z, 6.5 + R() * 6]);
    }
    useTreeCards(g, ["fir_1.webp", "fir_2.webp", "fir_3.webp"], list, []);
  };
  // σωλήνες και καλώδια κατά μήκος ενός τοίχου
  K.pipes = (g, x0, z0, x1, z1, nx, nz, y, seed) => {
    const M = mats(),
      R = rnd(seed + 17),
      len = Math.hypot(x1 - x0, z1 - z0);
    [0.075, 0.045].forEach((r, i) => {
      const o = 0.14 + i * 0.17,
        c = mesh(g, new THREE.CylinderGeometry(r, r, len, 10), i ? M.brass : M.rust, (x0 + x1) / 2 + nx * o, y - i * 0.12, (z0 + z1) / 2 + nz * o);
      c.rotation[nx ? "x" : "z"] = Math.PI / 2;
    });
    for (let i = 0; i <= Math.floor(len / 2.4); i++) {
      const k = Math.min(1, (i * 2.4 + 0.4 + R() * 0.3) / len);
      B(g, nx ? 0.36 : 0.05, 0.05, nx ? 0.05 : 0.36, M.iron, x0 + (x1 - x0) * k + nx * 0.18, y + 0.1, z0 + (z1 - z0) * k + nz * 0.18).castShadow = false;
    }
  };
  K.mats = mats;
  K.B = B;
  return K;
})();
