// Ράφτης: πραγματικά ρούχα για όλους τους χαρακτήρες.
//
// Τα σώματα που έχουμε (js/02b-human.js, js/02c-npc.js) είναι γυμνά. Παλιά τα ρούχα ήταν μόνο χρώμα πάνω στο
// δέρμα, και φαινόταν κάθε μυς. Εδώ τα ρούχα κόβονται από το ίδιο το σώμα: παίρνουμε τα τρίγωνα που σκεπάζει
// ένα πουλόβερ, τα λειαίνουμε ώστε να χαθούν οι μύες, τα φουσκώνουμε λίγα χιλιοστά, βάζουμε πτυχές και στρίφωμα.
// Κρατούν τα βάρη του σκελετού, άρα κινούνται με το σώμα χωρίς καμία επιπλέον δουλειά. Όσο σώμα σκεπάζεται δεν
// ζωγραφίζεται, οπότε το σύνολο δεν γίνεται βαρύτερο.
//
//   CLOTH.tailor(body, key)     τα κομμένα ρούχα ενός σώματος: coat, pants, boots (μία φορά ανά μοντέλο)
//   CLOTH.put(body, T, look)    τα φορά σε ένα συγκεκριμένο σώμα με τα χρώματά του
//   CLOTH.drape(rings, o)       ύφασμα που πέφτει ελεύθερα (κουκούλα, ρόμπα, φουστανέλα), από δαχτυλίδια
//   CLOTH.mat(kind, color)      υλικό: knit, twill, leather, wool
const CLOTH = (() => {
  const C = {},
    TAU = Math.PI * 2,
    lerp = (a, b, k) => a + (b - a) * k,
    sat = (v) => Math.max(0, Math.min(1, v)),
    smooth = (a, b, v) => ((v = sat((v - a) / (b - a))), v * v * (3 - 2 * v));

  // ---- Θόρυβος χωρίς τύχη: κάθε φορά βγαίνουν τα ίδια ρούχα ----
  const h3 = (x, y, z) => {
      const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
      return s - Math.floor(s);
    },
    noise3 = (x, y, z) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        k = Math.floor(z),
        u = x - i,
        v = y - j,
        w = z - k,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v),
        c = w * w * (3 - 2 * w),
        L = (q) => lerp(lerp(h3(i, j, k + q), h3(i + 1, j, k + q), a), lerp(h3(i, j + 1, k + q), h3(i + 1, j + 1, k + q), a), b);
      return lerp(L(0), L(1), c) * 2 - 1;
    };

  // ---- Υφάσματα ----
  // Κάθε ύφασμα είναι ένα επαναλαμβανόμενο ανάγλυφο: από αυτό βγαίνουν και το χρώμα (ανοιχτό γκρι, το βάφει το
  // υλικό) και το normal map.
  const N = 256,
    WEAVE = {
      // πλέξη: δύο λοξές θηλιές ανά πόντο
      knit(x, y) {
        const u = (x * 14) % 1,
          v = (y * 18) % 1,
          leg = (cx, s) => {
            const a = (u - cx) * 1 + (v - 0.5) * s * 0.42,
              b = Math.abs(v - 0.5) * 0.7;
            return Math.max(0, 1 - (a * a * 26 + b * b * 3.2));
          };
        return 0.1 + 0.9 * Math.max(leg(0.25, 1), leg(0.75, -1));
      },
      // χοντρό παντελόνι: διαγώνιες γραμμές ύφανσης
      twill(x, y) {
        return 0.5 + 0.5 * Math.sin(TAU * (x * 26 + y * 26)) * (0.75 + 0.25 * Math.sin(TAU * y * 52));
      },
      // δέρμα: ακανόνιστοι κόκκοι
      leather(x, y) {
        let d = 9;
        const S = 22,
          i = Math.floor(x * S),
          j = Math.floor(y * S);
        for (let a = -1; a < 2; a++)
          for (let b = -1; b < 2; b++) {
            const p = (i + a + S) % S,
              q = (j + b + S) % S,
              dx = i + a + h3(p, q, 1) - x * S,
              dy = j + b + h3(p, q, 2) - y * S;
            d = Math.min(d, dx * dx + dy * dy);
          }
        return 1 - Math.min(1, Math.sqrt(d) * 1.25) * 0.8;
      },
      // τραχύ μάλλινο: νήματα πάνω-κάτω με άνισο πάχος
      wool(x, y) {
        const i = Math.floor(x * 40),
          j = Math.floor(y * 40),
          a = Math.sin(Math.PI * ((x * 40) % 1)) * (0.7 + 0.3 * h3(i, 7, 0)),
          b = Math.sin(Math.PI * ((y * 40) % 1)) * (0.7 + 0.3 * h3(3, j, 0));
        return (i + j) % 2 ? a : b;
      },
      // γένια: λεπτές τρίχες που κατεβαίνουν κυματιστά
      hair(x, y) {
        const s = (f, k, q) => Math.sin(TAU * (x * f + 0.35 * Math.sin(TAU * (y * k + q)) + q));
        return sat(0.55 + 0.22 * s(17, 1, 0.1) + 0.2 * s(29, 2, 0.55) + 0.16 * s(43, 1, 0.8));
      },
    },
    DEPTH = { knit: 1.7, twill: 1.0, leather: 1.5, wool: 1.5, hair: 1.7 }, // πόσο ανάγλυφο
    TONE = { knit: 0.2, twill: 0.3, leather: 0.34, wool: 0.24, hair: 0.34 }, // πόσο σκουραίνουν οι κλωστές
    YARN = { knit: [14, 18], twill: [52, 26], leather: [9, 9], wool: [40, 40], hair: [64, 2] }, // πόσα νήματα στο πλάτος και στο ύψος
    TEX = {};
  function fabric(kind) {
    if (TEX[kind]) return TEX[kind];
    const H = new Float32Array(N * N),
      mk = () => {
        const c = document.createElement("canvas");
        c.width = c.height = N;
        return c;
      },
      c1 = mk(),
      c2 = mk(),
      x1 = c1.getContext("2d"),
      x2 = c2.getContext("2d"),
      d1 = x1.createImageData(N, N),
      d2 = x2.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = WEAVE[kind](x / N, y / N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const at = (a, b) => H[((b + N) % N) * N + ((a + N) % N)],
          k = (y * N + x) * 4,
          dx = (at(x - 1, y) - at(x + 1, y)) * DEPTH[kind],
          dy = (at(x, y + 1) - at(x, y - 1)) * DEPTH[kind],
          l = Math.hypot(dx, dy, 1),
          g = 255 * sat(0.94 - TONE[kind] * (1 - at(x, y)) + (h3(x, y, 5) - 0.5) * 0.08);
        // κάθε νήμα έχει τη δική του απόχρωση, λίγο πιο ζεστή ή πιο ψυχρή, και μερικά είναι πιο ανοιχτά
        const [ya, yb] = YARN[kind],
          t = h3(Math.floor((x / N) * ya), Math.floor((y / N) * yb), 11) - 0.5,
          q = Math.abs(t) > 0.485 ? 1.1 : 1;
        d1.data[k] = g * q * (1 + 0.1 * t);
        d1.data[k + 1] = g * q;
        d1.data[k + 2] = g * q * (1 - 0.13 * t);
        d2.data[k] = 127.5 + (127.5 * dx) / l;
        d2.data[k + 1] = 127.5 + (127.5 * dy) / l;
        d2.data[k + 2] = 127.5 + 127.5 / l;
        d1.data[k + 3] = d2.data[k + 3] = 255;
      }
    x1.putImageData(d1, 0, 0);
    x2.putImageData(d2, 0, 0);
    const T = [c1, c2].map((c, i) => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (!i) t.encoding = THREE.sRGBEncoding;
      return t;
    });
    return (TEX[kind] = { map: T[0], nor: T[1] });
  }
  const MATS = {},
    ROUGH = { knit: 0.95, twill: 0.9, leather: 0.62, wool: 0.97, hair: 0.75 };
  C.color = (c) => new THREE.Color(c).convertSRGBToLinear();
  // Το ύφασμα δεν γυαλίζει: το κανονικό υλικό κάνει μια έντονη λευκή λάμψη εκεί που το φως έρχεται ξυστά.
  const matte = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.2;\nreflectedLight.indirectSpecular *= 0.4;");
  };
  C.mat = (kind, color, own, skin) => {
    const k = kind + color + (skin ? "s" : "");
    if (!own && MATS[k]) return MATS[k];
    const t = fabric(kind),
      m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.nor, color: C.color(color).multiplyScalar(1.5), roughness: ROUGH[kind], metalness: 0, side: skin ? THREE.FrontSide : THREE.DoubleSide, skinning: !!skin });
    if (kind === "leather") m.envMapIntensity = 0.45;
    else m.onBeforeCompile = matte;
    m.userData.cloth = kind;
    return own ? m : (MATS[k] = m);
  };

  // ---- Κόψιμο από το σώμα ----
  const GROUP = [
    [/^(Head|eye)/i, "head"],
    [/^neck/, "neck"],
    [/^(pelvis|spine|clavicle|root)/, "torso"],
    [/^upperarm/, "armU"],
    [/^lowerarm/, "armL"],
    [/^thigh/, "legU"],
    [/^calf/, "legL"],
    [/^(foot|ball)/, "foot"],
    [/./, "hand"],
  ];
  const DONE = {};
  // o: { lady: γυναικεία μέτρα, collar: πόσο πιο χαμηλά κόβεται ο λαιμός, loose: πιο φαρδύ μανίκι, eye: τα μάτια (για γένια στα μέτρα του προσώπου) }
  C.tailor = function (body, key, o) {
    if (DONE[key]) return DONE[key];
    const geo = body.geometry,
      A = geo.attributes,
      n = A.position.count,
      bones = body.skeleton.bones,
      J = {},
      grp = bones.map((b) => GROUP.find((g) => g[0].test(b.name))[1]),
      m4 = new THREE.Matrix4();
    bones.forEach((b, i) => (J[b.name] = new THREE.Vector3().setFromMatrixPosition(m4.copy(body.skeleton.boneInverses[i]).invert())));
    const get = (a, i, k) => (k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i));
    // κορυφές του σώματος, με το κόκαλο που τις κρατά περισσότερο
    const V = [];
    for (let i = 0; i < n; i++) {
      const w = [0, 1, 2, 3].map((k) => [get(A.skinIndex, i, k), get(A.skinWeight, i, k)]),
        top = w.reduce((a, b) => (b[1] > a[1] ? b : a));
      const sum = (re) => w.reduce((s, q) => s + (re.test(bones[q[0]].name) ? q[1] : 0), 0),
        p = [A.position.getX(i), A.position.getY(i), A.position.getZ(i)],
        side = p[0] >= 0 ? "_l" : "_r";
      V.push({
        p,
        n: [A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)],
        w,
        g: grp[top[0]],
        side,
        arm: sum(/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/),
        leg: sum(/^(thigh|calf|foot|ball)/),
        low: A.uv && A.uv.getX(i) > 0.9 && A.uv.getY(i) > 0.85, // στους δύο ήρωες οι μπότες είναι έτοιμο σχήμα μέσα στο μοντέλο
      });
    }
    const ix = geo.index ? Array.from(geo.index.array) : V.map((v, i) => i),
      tall = J.Head.y / 1.6, // 1 για τον άντρα, λίγο μικρότερο για τη γυναίκα
      own = V.some((v) => v.low),
      lady = o ? !!o.lady : tall < 0.99, // η γυναίκα: ρούχα στα μέτρα της, στενή μέση, ίσιο παντελόνι μέσα σε ψηλές μπότες
      Y = {
        hem: J.pelvis.y + (own && lady ? -0.025 : lady ? 0.035 : -0.032) * tall, // ως πού κατεβαίνει το πουλόβερ
        waist: J.pelvis.y + (lady ? 0.13 : 0.1) * tall,
        cuff: lady ? 0.3 : o && o.tuck ? 0.305 : 0.075, // tuck: παντελόνι μέσα στις μπότες
        boot: lady ? 0.36 : 0.19,
      };
    // θέση πάνω στο χέρι ή στο πόδι: απόσταση κατά μήκος (σε μέτρα) και το σημείο του άξονα
    const limb = (p, names) => {
      const [a, b, c] = names.map((q) => J[q]),
        q = new THREE.Vector3(...p),
        seg = (s, e) => {
          const d = e.clone().sub(s),
            L = d.length(),
            t = q.clone().sub(s).dot(d) / (L * L);
          return { t, L, at: s.clone().addScaledVector(d, t), d: d.divideScalar(L) };
        },
        u = seg(a, b),
        l = seg(b, c),
        low = u.t > 1 || (l.t > 0 && q.distanceTo(l.at) < q.distanceTo(u.at));
      return low ? { t: u.L + l.t * l.L, L: u.L + l.L, k: l.t, low, at: l.at, d: l.d } : { t: u.t * u.L, L: u.L + l.L, k: u.t, low, at: u.at, d: u.d };
    };
    const armOf = (v) => limb(v.p, ["upperarm", "lowerarm", "hand"].map((q) => q + v.side)),
      legOf = (v) => limb(v.p, ["thigh", "calf", "foot"].map((q) => q + v.side)),
      isArm = (v) => v.g === "armU" || v.g === "armL" || v.g === "hand",
      isLeg = (v) => v.g === "legU" || v.g === "legL" || v.g === "foot";
    const mix = (a, b, k) => {
      const o = k < 0.5 ? a : b,
        r = { p: a.p.map((v, i) => lerp(v, b.p[i], k)), n: a.n.map((v, i) => lerp(v, b.n[i], k)), w: o.w, g: o.g, side: o.side, arm: lerp(a.arm, b.arm, k), leg: lerp(a.leg, b.leg, k), of: [a, b, k] };
      return r;
    };
    // κρατά το κομμάτι κάθε τριγώνου όπου f(κορυφή) ≤ 0
    const clip = (tris, f) => {
      const out = [],
        F = new Map(),
        val = (v) => (F.has(v) ? F.get(v) : (F.set(v, f(v)), F.get(v))),
        edge = new Map(),
        cutAt = (a, b) => {
          // ίδια ακμή, ίδια νέα κορυφή: αλλιώς το ύφασμα θα άνοιγε στη ραφή
          const k = a.p[0] + a.p[1] * 7 + a.p[2] * 13 < b.p[0] + b.p[1] * 7 + b.p[2] * 13 ? [a, b] : [b, a];
          let m = edge.get(k[0]);
          if (!m) edge.set(k[0], (m = new Map()));
          if (!m.has(k[1])) m.set(k[1], mix(k[0], k[1], val(k[0]) / (val(k[0]) - val(k[1]))));
          return m.get(k[1]);
        };
      tris.forEach((t) => {
        const poly = [];
        for (let i = 0; i < 3; i++) {
          const a = t[i],
            b = t[(i + 1) % 3],
            fa = val(a),
            fb = val(b);
          if (fa <= 0) poly.push(a);
          if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) poly.push(cutAt(a, b));
        }
        for (let i = 2; i < poly.length; i++) out.push([poly[0], poly[i - 1], poly[i]]);
      });
      return out;
    };
    const all = [];
    for (let i = 0; i < ix.length; i += 3) all.push([V[ix[i]], V[ix[i + 1]], V[ix[i + 2]]]);

    // Πού βρίσκεται ένα σημείο πάνω σε ήδη ραμμένο ρούχο (M: κορυφή ➜ θέση και κατεύθυνση).
    const on = (M) => {
      const f = (v) => {
        let r = M.get(v);
        if (!r) {
          const [a, b] = v.of ? [f(v.of[0]), f(v.of[1])] : [v, v],
            k = v.of ? v.of[2] : 0;
          M.set(v, (r = { p: a.p.map((x, i) => lerp(x, b.p[i], k)), n: a.n.map((x, i) => lerp(x, b.n[i], k)) }));
        }
        return r;
      };
      return f;
    };

    // ---- Ένα ρούχο: λείανση, φούσκωμα, πτυχές, στρίφωμα ----
    // over: το ρούχο που βρίσκεται από κάτω (αλλιώς το σώμα). gap: πόσο έξω από αυτό μένει τουλάχιστον το ύφασμα
    // (−1: ελεύθερο, εκεί που το σώμα δεν φαίνεται και το ύφασμα μπορεί να είναι και πιο στενό από αυτό).
    function sew(tris, o) {
      const under = o.over || ((v) => v);
      // ένωση κορυφών στο ίδιο σημείο
      const at = new Map(),
        P = [],
        id = (v) => {
          const k = v.p.map((q) => Math.round(q * 20000)).join();
          if (!at.has(k)) {
            at.set(k, P.length);
            P.push({ v, u: under(v), p: under(v).p.slice(), nb: new Set(), rim: new Set(), own: [] });
          }
          P[at.get(k)].own.push(v);
          return at.get(k);
        },
        T = tris.map((t) => t.map(id)).filter((t) => t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]),
        E = new Map();
      T.forEach((t) => {
        for (let i = 0; i < 3; i++) {
          const a = t[i],
            b = t[(i + 1) % 3];
          P[a].nb.add(b);
          P[b].nb.add(a);
          const k = Math.min(a, b) + "_" + Math.max(a, b);
          E.set(k, (E.get(k) || []).concat([[a, b]]));
        }
      });
      const rims = [...E.values()].filter((e) => e.length === 1).map((e) => e[0]);
      rims.forEach(([a, b]) => (P[a].rim.add(b), P[b].rim.add(a)));
      const relax = (times, k, only) => {
        for (let r = 0; r < times; r++) {
          const Q = P.map((q) => {
            if (only && !only(q)) return q.p;
            const L = [...(q.rim.size ? q.rim : q.nb)],
              c = [0, 0, 0];
            L.forEach((i) => P[i].p.forEach((v, j) => (c[j] += v / L.length)));
            return q.p.map((v, j) => lerp(v, c[j], k));
          });
          P.forEach((q, i) => (q.p = Q[i]));
        }
      };
      const normals = () => {
        P.forEach((q) => (q.n = [0, 0, 0]));
        T.forEach((t) => {
          const [a, b, c] = t.map((i) => P[i].p),
            u = b.map((v, i) => v - a[i]),
            w = c.map((v, i) => v - a[i]),
            f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
          t.forEach((i) => f.forEach((v, j) => (P[i].n[j] += v)));
        });
        P.forEach((q) => {
          const l = Math.hypot(...q.n) || 1;
          q.n = q.n.map((v) => v / l);
        });
      };
      // το ύφασμα μένει πάντα τουλάχιστον gap έξω από το δέρμα
      const clear = (m) =>
        P.forEach((q) => {
          const v = q.u,
            gap = (typeof o.gap === "function" ? o.gap(q.v) : o.gap) * m,
            l = Math.hypot(...v.n) || 1,
            d = q.p.reduce((s, x, i) => s + ((x - v.p[i]) * v.n[i]) / l, 0);
          if (d < gap) q.p = q.p.map((x, i) => x + (v.n[i] / l) * (gap - d));
        });
      relax(o.relax, 0.5);
      if (o.shape) o.shape(P, relax);
      normals();
      P.forEach((q) => (q.p = q.p.map((v, i) => v + q.n[i] * o.off)));
      if (o.gap) {
        clear(1);
        relax(2, 0.4);
        clear(1);
      }
      normals();
      if (o.fold) P.forEach((q) => ((q.f = o.fold(q)), (q.p = q.p.map((v, i) => v + q.n[i] * q.f))));
      if (o.gap) clear(0.85);
      // οι άκρες (λαιμός, μανσέτες, στρίφωμα) γίνονται ομαλές γραμμές
      for (let r = 0; r < (o.rim || 16); r++) {
        const Q = P.map((q) => (q.rim.size ? q.p.map((v, j) => lerp(v, [...q.rim].reduce((s, i) => s + P[i].p[j] / q.rim.size, 0), 0.5)) : null));
        P.forEach((q, i) => Q[i] && (q.p = Q[i]));
      }
      if (o.end) o.end(P);
      normals();
      // σιρίτι: στενή λωρίδα πάνω στο ύφασμα, κατά μήκος κάθε άκρης, με σταθερό πλάτος
      const edge = [];
      if (o.trim) {
        // προς τα μέσα: κάθετα στην άκρη, πάνω στην επιφάνεια
        const dir = new Map();
        P.forEach((q, i) => {
          if (!q.rim.size) return;
          const [a, b] = [...q.rim],
            t = P[b == null ? i : b].p.map((v, k) => v - P[a].p[k]),
            d = [q.n[1] * t[2] - q.n[2] * t[1], q.n[2] * t[0] - q.n[0] * t[2], q.n[0] * t[1] - q.n[1] * t[0]],
            L = [...q.nb].filter((j) => !P[j].rim.size),
            c = L.length ? [0, 1, 2].map((k) => L.reduce((s, j) => s + P[j].p[k] / L.length, 0) - q.p[k]) : d,
            g = d[0] * c[0] + d[1] * c[1] + d[2] * c[2] < 0 ? -1 : 1,
            l = Math.hypot(...d) || 1;
          dir.set(i, d.map((v) => (v / l) * g));
        });
        for (let r = 0; r < 4; r++)
          for (const [i, d] of dir) {
            const e = d.map((v, k) => v + [...P[i].rim].reduce((s, j) => s + dir.get(j)[k] * 0.5, 0)),
              l = Math.hypot(...e) || 1;
            dir.set(i, e.map((v) => v / l));
          }
        const up = new Map(),
          two = (i) => {
            if (!up.has(i)) {
              const q = P[i],
                d = dir.get(i),
                lift = (p, h) => p.map((v, k) => v + q.n[k] * h);
              up.set(i, [{ v: q.v, p: lift(q.p, 0.003), n: q.n }, { v: q.v, p: lift(q.p.map((v, k) => v + d[k] * o.trim), 0.0055), n: q.n }]);
            }
            return up.get(i);
          };
        rims.forEach(([a, b]) => {
          const [c, d] = two(a),
            [e, f] = two(b);
          edge.push([c, e, d], [e, f, d]);
        });
      }
      // στρίφωμα: η άκρη γυρίζει προς τα μέσα, ώστε το ύφασμα να έχει πάχος
      const lip = new Map(),
        inner = (i) => {
          if (!lip.has(i)) {
            const q = P[i];
            lip.set(i, P.length);
            P.push({ v: q.v, p: q.p.map((v, j) => lerp(v, q.u.p[j], o.over ? 1 : 0.62) - q.n[j] * 0.004), n: q.n.map((v) => -v), lip: true });
          }
          return lip.get(i);
        };
      rims.forEach(([a, b]) => {
        const c = inner(a),
          d = inner(b);
        T.push([b, a, c], [b, c, d]);
      });
      const g = bake(T.map((t) => t.map((i) => P[i])), o.weigh);
      if (o.trim) g.trim = bake(edge);
      const M = new Map();
      P.forEach((q) => q.own && q.own.forEach((v) => M.set(v, { p: q.p, n: q.n })));
      g.on = on(M); // για ό,τι ραφτεί πάνω του
      return g;
    }
    // Τελική γεωμετρία· η υφή τυλίγεται γύρω από κορμό, μανίκι ή μπατζάκι.
    function bake(tris, weigh) {
      const pos = [],
        nor = [],
        uv = [],
        si = [],
        sw = [],
        idx = [],
        seen = new Map();
      const no = new Map(),
        num = (q) => (no.has(q) ? no.get(q) : (no.set(q, no.size), no.size - 1));
      tris.forEach((V3) => {
        const kind = V3.filter((q) => isArm(q.v)).length > 1 ? "a" : V3.filter((q) => isLeg(q.v)).length > 1 ? "l" : "t",
          U = V3.map((q) => {
            if (kind === "t") return [Math.atan2(q.p[0], q.p[2] + 0.02) / TAU, q.p[1] / 0.1, 10];
            const L = kind === "a" ? armOf({ p: q.p, side: q.v.side }) : legOf({ p: q.p, side: q.v.side }),
              d = new THREE.Vector3(...q.p).sub(L.at),
              x = new THREE.Vector3(0, 0, 1).addScaledVector(L.d, -L.d.z).normalize(),
              y = L.d.clone().cross(x);
            return [Math.atan2(d.dot(y), d.dot(x)) / TAU, -L.t / 0.1, kind === "a" ? 4 : 5];
          });
        const m = Math.max(...U.map((u) => u[0]));
        V3.forEach((q, j) => {
          const u = (U[j][0] < m - 0.5 ? U[j][0] + 1 : U[j][0]) * U[j][2],
            k = num(q) + "_" + u.toFixed(3) + "_" + kind;
          if (!seen.has(k)) {
            seen.set(k, pos.length / 3);
            pos.push(...q.p);
            nor.push(...q.n);
            uv.push(u, U[j][1]);
            (weigh ? weigh(q.v) : q.v.w).forEach((w) => (si.push(w[0]), sw.push(w[1])));
          }
          idx.push(seen.get(k));
        });
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
      g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
      g.setIndex(idx);
      return g;
    }

    // Χέρια και πόδια γίνονται σωλήνες: η ακτίνα πλησιάζει τον μέσο όρο της σε κάθε ύψος, άρα χάνονται οι μύες.
    const tube = (P, which, minR, k, slim) => {
      const B = new Map(),
        of = which === "arm" ? armOf : legOf;
      P.forEach((q) => {
        if (q.v[which] < 0.35) return;
        const L = of({ p: q.p, side: q.v.side }),
          d = q.p.map((v, i) => v - L.at.getComponent(i)),
          r = Math.hypot(...d),
          b = q.v.side + Math.round((L.t / L.L) * 18);
        q.lm = { L, d, r, b };
        const c = B.get(b) || [0, 0];
        B.set(b, [c[0] + r, c[1] + 1]);
      });
      P.forEach((q) => {
        if (!q.lm) return;
        const { L, d, r, b } = q.lm,
          c = B.get(b),
          R = Math.max(minR(L.t / L.L), lerp(r, c[0] / c[1], 0.72) * (slim ? slim(L.t / L.L) : 1)),
          w = smooth(0.35, 0.92, q.v[which]) * k;
        q.p = q.p.map((v, i) => lerp(v, L.at.getComponent(i) + (d[i] / r) * R, w));
        q.lm = null;
      });
    };
    // Το ύφασμα τεντώνεται από εξοχή σε εξοχή και δεν μπαίνει στις κοιλότητες (ράχη, μέση, γλουτοί): σε κάθε ύψος
    // παίρνουμε το περίγραμμα του κορμού και γεμίζουμε τα βαθουλώματα, πρώτα γύρω γύρω και μετά από πάνω προς τα
    // κάτω. o: k(y) πόσο, add(y) πόσο πιο έξω, hang: [από, ως, πόσο] το ύψος όπου το ρούχο κρέμεται ίσιο.
    const span = (P, keep, o) => {
      const NA = 40,
        DY = 0.022,
        ZC = -0.015,
        rows = [],
        L = P.filter(keep).map((q) => ({ q, a: (Math.atan2(q.p[0], q.p[2] - ZC) / TAU + 1) % 1, r: Math.hypot(q.p[0], q.p[2] - ZC), j: q.p[1] / DY }));
      L.forEach((c) => {
        const j = Math.round(c.j),
          i = Math.round(c.a * NA) % NA,
          R = (rows[j] = rows[j] || new Float32Array(NA));
        R[i] = Math.max(R[i], c.r);
      });
      let H = [];
      rows.forEach((R, j) => {
        // άδεια κελιά: ανάμεσα στα γειτονικά
        const F = R.map((v, i) => {
          if (v) return v;
          let a = 1,
            b = 1;
          while (a < NA && !R[(i - a + NA) % NA]) a++;
          while (b < NA && !R[(i + b) % NA]) b++;
          return lerp(R[(i - a + NA) % NA], R[(i + b) % NA], a / (a + b));
        });
        H[j] = F.map((v, i) => {
          let m = v;
          for (let a = 1; a < 9; a++)
            for (let b = 1; b < 9; b++) {
              const p = F[(i - a + NA) % NA],
                q = F[(i + b) % NA],
                A = (a / NA) * TAU,
                B = (b / NA) * TAU;
              if (A + B < 2.6) m = Math.max(m, (p * q * Math.sin(A + B)) / (p * Math.sin(A) + q * Math.sin(B)));
            }
          return m;
        });
      });
      const J0 = H.findIndex((r) => r),
        J1 = H.length - 1;
      if (o.hang) {
        const lo = Math.max(J0, Math.round(o.hang[0] / DY)),
          hi = Math.min(J1, Math.round(o.hang[1] / DY)),
          F = H.map((r) => r && r.slice());
        for (let j = lo + 1; j < hi; j++)
          for (let i = 0; i < NA; i++) {
            let m = F[j][i];
            for (let a = lo; a < j; a++) for (let b = j + 1; b <= hi; b++) m = Math.max(m, lerp(F[a][i], F[b][i], (j - a) / (b - a)));
            H[j][i] = lerp(F[j][i], m, o.hang[2]);
          }
      }
      for (let r = 0; r < 2; r++)
        H = H.map((R, j) => {
          const U = H[Math.min(J1, j + 1)] || R,
            D = H[Math.max(J0, j - 1)] || R;
          return R.map((v, i) => (4 * v + 2 * R[(i + 1) % NA] + 2 * R[(i - 1 + NA) % NA] + U[i] + D[i]) / 10);
        });
      const row = (j, x) => {
        const R = H[Math.max(J0, Math.min(J1, j))],
          i = Math.floor(x);
        return lerp(R[i % NA], R[(i + 1) % NA], x - i);
      };
      L.forEach(({ q, a, r, j }) => {
        const j0 = Math.floor(j),
          y = q.p[1],
          R = lerp(r, lerp(row(j0, a * NA), row(j0 + 1, a * NA), j - j0) + (o.add ? o.add(y) : 0), o.k(y));
        q.p[0] = Math.sin(a * TAU) * R;
        q.p[2] = ZC + Math.cos(a * TAU) * R;
      });
    };
    const T = {},
      girl = lady;
    // Πουλόβερ: λαιμός ως τη βάση του λαιμού, μανίκια ως τον καρπό, κορμός ως τους γοφούς.
    const neck = J.neck_01.clone().setY(J.neck_01.y - ((o && o.collar) || 0)),
      noHand = (t) => !t.some((v) => v.g === "head") && t.every((v) => v.g !== "hand" || armOf(v).k < 1.02);
    let coat = all.filter(noHand).filter((t) => t.some((v) => !isLeg(v)) || t.some((v) => v.p[1] > Y.hem - 0.03));
    coat = clip(coat, (v) => (isArm(v) ? -1 : Y.hem - v.p[1]));
    coat = clip(coat, (v) => (isArm(v) ? -1 : v.p[1] + 0.42 * v.p[2] - (neck.y + 0.42 * neck.z + 0.05 * tall)));
    coat = clip(coat, (v) => (v.g === "armL" || v.g === "hand" ? armOf(v).k - 0.985 : -1));
    T.coat = sew(coat, {
      relax: girl && !(o && o.loose) ? 60 : 24,
      rim: o && o.loose ? 44 : 16,
      off: 0.009 * tall,
      // Κοντά στον λαιμό και στον καρπό φαίνεται δέρμα, κάτω από τη μέση υπάρχει παντελόνι: εκεί μένει απ' έξω.
      // Αλλού το σώμα δεν φαίνεται, και το ρούχο είναι πιο στενό από το μυώδες σώμα: κανονικός άνθρωπος.
      gap: (v) => {
        if (v.arm > 0.4) return lerp(-0.04, 0.007, smooth(0.74, 0.9, armOf(v).t / armOf(v).L));
        return lerp(-0.25, 0.008, smooth(-0.075, 0.005, v.p[1] + 0.42 * v.p[2] - neck.y - 0.42 * neck.z));
      },
      shape: (P, relax) => {
        tube(P, "arm", (t) => lerp(girl ? 0.04 : 0.05, girl ? 0.031 : 0.041, smooth(0.35, 1, t)) * tall, girl ? 0.96 : 0.9, (t) => (o && o.loose ? 0.98 : girl ? lerp(0.84, 0.9, smooth(0.4, 0.95, t)) : lerp(0.8, 0.94, smooth(0.45, 0.95, t))));
        const body = (q) => q.v.arm < 0.4;
        const top = 1.44 * tall;
        span(P, (q) => body(q) && q.p[1] < top + 0.07, {
          k: (y) => 0.94 * smooth(top, top - 0.08, y),
          add: (y) => (own && girl ? 0.016 : girl ? 0.004 : 0.015) * smooth(Y.waist + 0.06, Y.waist - 0.03, y),
          hang: [Y.hem - 0.02, (girl ? 1.34 : 1.3) * tall, own ? (girl ? 0.22 : 0.5) : girl ? 0.12 : 0.9],
        });
        P.forEach((q) => {
          if (!body(q)) return;
          const y = q.p[1],
            c = smooth(1.05 * tall, 1.28 * tall, y) * smooth(1.5 * tall, 1.4 * tall, y);
          // στενότερο στήθος
          q.p[0] *= 1 - (girl ? 0 : 0.055) * c;
          q.p[2] *= 1 - (girl ? 0.05 : 0.07) * c;
          if (girl) {
            // η μέση
            const m = 1 - 0.13 * Math.exp(-Math.pow((y / tall - 1.1) / 0.085, 2));
            q.p[0] *= m;
            q.p[2] = -0.015 + (q.p[2] + 0.015) * (0.35 + 0.65 * m);
          }
        });
        // χοντρό πουλόβερ: πέφτει ομαλά πάνω από το στήθος
        relax(own ? (girl ? 90 : 40) : girl ? 60 : 24, 0.6, (q) => body(q) && !q.rim.size && q.p[2] > 0.02 && q.p[1] > (own && girl ? 1.1 : 1.16) * tall && q.p[1] < 1.47 * tall);
      },
      // κάτω από τη μέση το πουλόβερ κρέμεται: ακολουθεί τα πόδια μόνο εν μέρει, ώστε το στρίφωμα να μένει ίσιο
      weigh: (v) => {
        if (v.leg < 0.05) return v.w;
        const L = v.w.map((w) => (/^(thigh|calf)/.test(bones[w[0]].name) ? [w[0], w[1] * (own && lady ? 0.55 : 0.3)] : w)),
          i = L.findIndex((w) => bones[w[0]].name === "pelvis"),
          rest = 1 - L.reduce((s, w) => s + w[1], 0);
        if (i >= 0) L[i] = [L[i][0], L[i][1] + rest];
        else {
          const m = L.reduce((a, w, j) => (w[1] < L[a][1] ? j : a), 0);
          L[m] = [bones.findIndex((b) => b.name === "pelvis"), L[m][1] + rest];
        }
        return L;
      },
      fold: (q) => {
        const [x, y, z] = q.p;
        if (q.v.arm > 0.5) {
          const L = armOf({ p: q.p, side: q.v.side }),
            t = L.t / L.L,
            a = 0.0012 + 0.0034 * Math.exp(-Math.pow((t - 0.5) / 0.11, 2)) + 0.0042 * smooth(0.78, 0.98, t);
          return a * Math.sin(t * 58 + 3.4 * noise3(x * 7, y * 7, z * 7)) + 0.0042 * noise3(x * 9, y * 9, z * 9);
        }
        const low = smooth(1.32 * tall, 1.02 * tall, y);
        return (0.0035 + 0.0045 * low) * noise3(x * 7.5, y * 8.5, z * 7.5) + 0.003 * noise3(x * 13 + 4, y * 5, z * 13);
      },
      end: (P) =>
        P.forEach((q) => {
          if (girl && !own) {
            // το πουλόβερ μπαίνει μέσα στο παντελόνι
            const k = q.v.arm < 0.4 ? smooth(Y.hem + 0.066, Y.hem + 0.036, q.p[1]) : 0;
            q.p = [q.p[0] * (1 - 0.2 * k), q.p[1] + 0.012 * k, -0.015 + (q.p[2] + 0.015) * (1 - 0.34 * k)];
            return;
          }
          // λάστιχο στο κάτω μέρος και στον λαιμό: μαζεύει λίγο το ύφασμα
          if (q.v.arm < 0.4 && q.rim && q.rim.size && q.p[1] < Y.hem + 0.05) q.p = [q.p[0] * 0.97, q.p[1] - 0.012, q.p[2] * 0.97];
        }),
    });
    // Παντελόνι: από τη μέση ως πάνω από το παπούτσι.
    let pants = all.filter((t) => !t.some(isArm) && !t[0].low);
    const belt = Y.hem + (own && lady ? 0.022 : 0.05); // το πάνω μέρος του κρύβεται μέσα στο πουλόβερ: δεν ράβεται καθόλου
    pants = clip(pants, (v) => v.p[1] - belt);
    pants = clip(pants, (v) => Y.cuff - v.p[1]);
    T.pants = sew(pants, {
      relax: 14,
      off: 0.006 * tall,
      gap: (v) => (girl || v.p[1] > Y.hem - 0.05 ? -1 : 0.004),
      shape: (P) => {
        girl
          ? tube(P, "leg", (t) => lerp(0.066, 0.04, smooth(0.1, 0.75, t)) * tall, 0.94, (t) => lerp(0.9, 0.82, smooth(0.35, 0.7, t)))
          : tube(P, "leg", (t) => lerp(own ? 0.077 : 0.08, own ? 0.06 : o && o.tuck ? 0.047 : 0.071, smooth(own ? 0.2 : 0.45, o && o.tuck ? 0.72 : 1, t)) * tall, 0.9, (t) => lerp(0.93, 1, smooth(0.3, 0.6, t)));
        const top = J.thigh_l.y;
        span(P, (q) => q.p[1] > top - 0.09, { k: (y) => 0.85 * smooth(top - 0.09, top - 0.05, y), add: (y) => (girl && !own ? 0.006 : -0.022) * smooth(Y.hem - (own && lady ? 0.03 : 0.012), Y.hem + (own && lady ? 0.005 : 0.03), y) });
      },
      fold: (q) => {
        const [x, y, z] = q.p,
          L = legOf({ p: q.p, side: q.v.side }),
          t = L.t / L.L,
          a = 0.002 + 0.0045 * Math.exp(-Math.pow((t - 0.5) / 0.08, 2)) + 0.007 * smooth(0.82, 0.99, t) + 0.004 * smooth(0.16, 0.02, t);
        return ((girl ? 0.3 : 0.85) * a) * Math.sin(t * 60 + 2.6 * noise3(x * 8, y * 8, z * 8)) + 0.0035 * noise3(x * 12, y * 7, z * 12);
      },
    });
    // Μπότες: τα δάχτυλα χάνονται με πολλή λείανση και μετά το μπροστινό μέρος παίρνει το περίγραμμα ενός
    // κανονικού παπουτσιού (πλάτος, ύψος και κέντρο σε κάθε σημείο του μήκους). Η σόλα είναι επίπεδη.
    let boots = all.filter((t) => (own ? t[0].low : t.every((v) => v.g === "foot" || v.g === "legL")));
    if (!own) boots = clip(boots, (v) => v.p[1] - Y.boot);
    const TIP = J.ball_l.z + 0.112, // η μύτη του παπουτσιού
      BACK = J.foot_l.z + 0.055, // από εδώ και μπροστά ισχύει το περίγραμμα
      shoe = (z) => {
        const u = sat((z - BACK) / (TIP - BACK)),
          cap = u > 0.55 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.55) / 0.45, 2.4))) : 1;
        return {
          w: lerp(0.043, 0.054, smooth(0, 0.5, u)) * cap + 0.001,
          h: (lerp(0.118, 0.062, smooth(0, 0.62, u)) - 0.012) * Math.pow(cap, 0.7) + 0.012,
          c: 0.012 * smooth(0, 0.5, u) - 0.012 * smooth(0.6, 1, u),
        };
      };
    T.boots = sew(boots, own ? { relax: 0, off: 0, rim: 1 } : {
      relax: 60,
      off: 0.015,
      gap: (v) => (v.p[1] > 0.1 || (v.p[1] > 0.075 && v.p[2] < BACK) ? (girl ? 0.006 + 0.009 * smooth(0.24, 0.34, v.p[1]) : 0.007) : -1), // χαμηλά αφήνεται ελεύθερο, για να χαθούν τα δάχτυλα
      end: (P) => {
        const far = { _l: -9, _r: -9 };
        P.forEach((q) => (far[q.v.side] = Math.max(far[q.v.side], q.p[2])));
        P.forEach((q) => {
          let [x, y, z] = q.p;
          const s = q.v.side,
            m = s === "_l" ? 1 : -1,
            fx = J["foot" + s].x;
          if (z > BACK) z = BACK + ((z - BACK) * (TIP - 0.002 - BACK)) / (far[s] - BACK);
          const k = smooth(BACK, BACK + 0.05, z) * smooth(0.15, 0.115, y);
          if (k > 0) {
            const S = shoe(z),
              c = fx + m * (0.004 + S.c),
              dx = (x - c) / S.w,
              dy = y > 0.012 ? (y - 0.012) / (S.h - 0.012) : (0.012 - y) / 0.02,
              r = Math.pow(Math.pow(Math.abs(dx), 2.7) + Math.pow(Math.abs(dy), 2.7), 1 / 2.7) || 1;
            x = lerp(x, c + (x - c) / r, k);
            y = lerp(y, 0.012 + (y - 0.012) / r, k);
          }
          if (y < 0.03) {
            const e = 1 + 0.07 * smooth(0.03, 0.01, y);
            x = fx + (x - fx) * e;
            if (y < 0.012) y = -0.008;
          }
          q.p = [x, y, z];
        });
      },
    });
    if (girl && !own) {
      // λεπτή δερμάτινη ζώνη στη μέση, ραμμένη στο ίδιο σχήμα με τις μπότες
      const strap = sew(clip(pants, (v) => belt - 0.034 - v.p[1]), { over: T.pants.on, relax: 6, rim: 30, off: 0.005, gap: 0.004 }),
        a = T.boots,
        n0 = a.attributes.position.count,
        g = new THREE.BufferGeometry();
      for (const k in a.attributes) {
        const u = a.attributes[k],
          v = strap.attributes[k],
          A2 = new u.array.constructor(u.array.length + v.array.length);
        A2.set(u.array);
        A2.set(v.array, u.array.length);
        g.setAttribute(k, new THREE.BufferAttribute(A2, u.itemSize));
      }
      g.setIndex([...a.index.array, ...Array.from(strap.index.array, (i) => i + n0)]);
      g.on = a.on;
      T.boots = g;
    }
    // Τα επόμενα τέσσερα δεν τα φορά όποιος κι όποιος: κόβονται την πρώτη φορά που θα ζητηθούν.
    const late = (k, f) =>
      Object.defineProperty(T, k, {
        enumerable: true,
        configurable: true,
        get: () => {
          const g = f();
          Object.defineProperty(T, k, { value: g, enumerable: true, configurable: true, writable: true });
          return g;
        },
      });
    // Γιλέκο (φέρμελη): ο κορμός του πουλόβερ χωρίς μανίκια, ανοιχτός μπροστά, με σιρίτι στις άκρες.
    late("vest", () => {
      let vest = clip(coat, (v) => v.arm - 0.42);
      vest = clip(vest, (v) => 1.075 * tall - v.p[1]);
      vest = clip(vest, (v) => (v.p[2] > neck.z + 0.02 ? 0.052 * tall + 0.05 * (1.42 * tall - v.p[1]) - Math.abs(v.p[0]) : -1));
      vest = clip(vest, (v) => v.p[1] + 0.42 * v.p[2] - (neck.y + 0.42 * neck.z + 0.012 * tall));
      return sew(vest, { over: T.coat.on, relax: 12, rim: 26, off: 0.009, gap: 0.0075, trim: 0.012, weigh: T.coat.weigh });
    });
    // Στήθος ποδιάς: κομμάτι πάνω στο πουλόβερ, από τη μέση ως ψηλά στο στήθος.
    late("bib", () => {
      const bibTop = J.upperarm_l.y - 0.05 * tall;
      let bib = clip(coat, (v) => v.arm - 0.3);
      bib = clip(bib, (v) => Y.waist - 0.035 - v.p[1]);
      bib = clip(bib, (v) => -v.p[2]);
      bib = clip(bib, (v) => v.p[1] - bibTop + (o && o.loose ? 0.02 * Math.pow(Math.min(1, Math.abs(v.p[0]) / (0.11 * tall)), 2) : 0)); // στρογγυλεμένες γωνίες
      bib = clip(bib, (v) => Math.abs(v.p[0]) - lerp(0.155, 0.1, smooth(Y.waist, bibTop, v.p[1])) * tall);
      return sew(bib, { over: T.coat.on, relax: 14, rim: 40, off: 0.009, gap: 0.008 });
    });
    // Επωμίδες: στενό κομμάτι πάνω στη γραμμή του ώμου.
    late("epaul", () => {
      let ep = clip(coat, (v) => Math.abs(v.p[2] - J.upperarm_l.z + 0.004) - 0.034);
      ep = clip(ep, (v) => 0.4 - v.n[1]);
      ep = clip(ep, (v) => 0.095 * tall - Math.abs(v.p[0]));
      ep = clip(ep, (v) => Math.abs(v.p[0]) - J.upperarm_l.x - 0.012);
      return sew(ep, { over: T.coat.on, relax: 4, off: 0.01, gap: 0.009 });
    });
    // Γενειάδα: το πηγούνι, τα μάγουλα κάτω από τα ζυγωματικά και το πάνω χείλος. Τα τρίγωνα κόβονται στα τέσσερα
    // για να χωρέσουν οι τούφες.
    late("beard", () => {
      const hy = J.Head.y,
        split = (tris) => {
          const M = new Map(),
            mid = (a, b) => {
              const k = a.p[0] + a.p[1] * 7 + a.p[2] * 13 < b.p[0] + b.p[1] * 7 + b.p[2] * 13 ? [a, b] : [b, a];
              let m = M.get(k[0]);
              if (!m) M.set(k[0], (m = new Map()));
              if (!m.has(k[1])) m.set(k[1], mix(k[0], k[1], 0.5));
              return m.get(k[1]);
            };
          return tris.flatMap(([a, b, c]) => {
            const d = mid(a, b),
              e = mid(b, c),
              f = mid(c, a);
            return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]];
          });
        };
      const at = o && o.eye;
      let beard = split(all.filter((t) => t.every((v) => (v.g === "head" || v.g === "neck") && v.p[2] > -0.03 && v.p[1] > hy - 0.075 && v.p[1] < hy + 0.12)));
      beard = clip(beard, (v) => {
        if (at) {
          // στα μέτρα του προσώπου: κοντή περιποιημένη γενειάδα και μουστάκι που κατεβαίνει στις γωνίες του στόματος
          const x = Math.abs(v.p[0]),
            y = v.p[1] - at[1],
            z = v.p[2] - at[2],
            cheek = lerp(-0.056, -0.004, smooth(0.005, -0.055, z)) - y,
            mouth = Math.hypot(x / 0.027, (y + 0.069) / 0.0115) - 1, // γύρω από τα χείλη μένει γυμνό
            lip = Math.min(-0.047 - y + 0.12 * x, y + 0.092, 0.041 - x, z + 0.035, mouth * 0.02);
          return -Math.max(Math.min(cheek, mouth * 0.02, y + 0.142, z + 0.092), lip);
        }
        const x = Math.abs(v.p[0]),
          y = v.p[1] - hy,
          z = v.p[2],
          cheek = lerp(0.046, 0.098, smooth(0.075, 0.02, z)) - y, // πάνω όριο: από τη γωνία του στόματος ως τη φαβορίτα
          chin = x < 0.03 && z > 0.05 ? 0.017 - y : cheek, // κάτω από το χείλος
          lip = Math.min(y - 0.036, 0.055 - y, 0.05 - x, z - 0.06), // μουστάκι
          low = Math.min(y + 0.058, z - 0.006);
        return -Math.max(Math.min(chin, cheek, low), lip);
      });
      return sew(beard, {
        relax: 3,
        off: 0.005,
        shape: (P) =>
          P.forEach((q) => {
            const x = q.p[0],
              y = q.p[1] - hy,
              k = at ? 0.62 * smooth(-0.075, -0.115, q.p[1] - at[1]) * smooth(-0.07, -0.01, q.p[2] - at[2]) : smooth(0.03, -0.03, y) * smooth(-0.01, 0.05, q.p[2]);
            q.p[0] *= 1 + 0.06 * k;
            q.p[1] -= 0.052 * k * Math.exp(-Math.pow(x / 0.05, 2));
            q.p[2] += 0.014 * k;
          }),
        fold: (q) => {
          const [x, y, z] = q.p,
            k = at ? 0.8 * smooth(-0.06, -0.1, y - at[1]) : smooth(0.09, 0.02, y - hy);
          return 0.004 + 0.007 * k + (0.0035 + 0.004 * k) * noise3(x * 85, y * 16, z * 85);
        },
      });
    });
    // Ποιο δέρμα μένει γυμνό: κεφάλι, λαιμός και χέρια (και λίγο πιο μέσα από τα στριφώματα).
    const bare = (keepLegs, noHead) => {
      const out = [];
      for (let i = 0; i < ix.length; i += 3) {
        const t = [V[ix[i]], V[ix[i + 1]], V[ix[i + 2]]],
          show = !t[0].low && t.some(
            (v) =>
              v.g === "hand" ||
              (v.g === "armL" && armOf(v).t / armOf(v).L > 0.925) ||
              (!noHead && (v.g === "head" || ((v.g === "neck" || v.g === "torso") && v.p[1] + 0.42 * v.p[2] > neck.y + 0.42 * neck.z + 0.034 * tall))) ||
              (keepLegs && v.g !== "foot" && v.p[1] > 0.14 && (isLeg(v) || v.p[1] < Y.waist)),
          );
        if (show) out.push(ix[i], ix[i + 1], ix[i + 2]);
      }
      const g = new THREE.BufferGeometry();
      for (const k in A) g.setAttribute(k, A[k]);
      g.setIndex(out);
      return g;
    };
    T.skin = bare(false);
    T.skinLegs = bare(true);
    T.hands = bare(false, true); // κάτω από κουκούλα δεν υπάρχει κεφάλι, μόνο σκοτάδι
    T.J = J;
    T.tall = tall;
    T.lady = lady;
    T.key = key;
    return (DONE[key] = metro(T));
  };
  const metro = (T) => {
    // Σημείο στην επιφάνεια του ρούχου, μπροστά στο στήθος: εκεί κάθονται κουμπιά, πόρπες και σήματα.
    T.front = (g, x, y) => {
      const a = g.attributes.position;
      let b = 9,
        z = 0;
      for (let i = 0; i < a.count; i++) {
        const d = Math.hypot(a.getX(i) - x, a.getY(i) - y);
        if (a.getZ(i) > 0 && d < b) {
          b = d;
          z = a.getZ(i);
        }
      }
      return z;
    };
    // Περίμετρος του ρούχου στη ζώνη: [μισό πλάτος, πίσω, μπροστά]
    T.girth = (g, y) => {
      const a = g.attributes.position,
        r = [0, 0, 0];
      for (let i = 0; i < a.count; i++) {
        const x = Math.abs(a.getX(i));
        if (Math.abs(a.getY(i) - y) > 0.035 || x > 0.24 * T.tall) continue;
        r[0] = Math.max(r[0], x);
        r[1] = Math.min(r[1], a.getZ(i));
        r[2] = Math.max(r[2], a.getZ(i));
      }
      return r;
    };
    return T;
  };
  // ---- Κόψιμο σε δεύτερο νήμα (js/prep-worker.js) ----
  // pack: τα ρούχα σε σκέτους πίνακες. Το γυμνό δέρμα έχει τις κορυφές του σώματος, άρα ταξιδεύουν μόνο τα τρίγωνά του.
  const SKINS = ["skin", "skinLegs", "hands"];
  C.pack = (T) => {
    const o = { g: {}, skin: {}, J: {}, tall: T.tall, lady: T.lady, key: T.key },
      flat = (g) => {
        const r = { ix: Uint32Array.from(g.index.array), at: {} };
        for (const k in g.attributes) r.at[k] = [g.attributes[k].array, g.attributes[k].itemSize];
        return r;
      };
    for (const k in T.J) o.J[k] = T.J[k].toArray();
    for (const k in T) {
      if (SKINS.includes(k)) o.skin[k] = Uint32Array.from(T[k].index.array);
      else if (T[k] && T[k].isBufferGeometry) (o.g[k] = flat(T[k])), T[k].trim && (o.g[k].trim = flat(T[k].trim));
    }
    return o;
  };
  const unpack = (o, body) => {
    const T = { J: {}, tall: o.tall, lady: o.lady, key: o.key },
      A = body.geometry.attributes,
      ix = (g, a) => (g.setIndex(new THREE.BufferAttribute(g.attributes.position.count > 65535 ? a : Uint16Array.from(a), 1)), g),
      full = (r) => {
        const g = new THREE.BufferGeometry();
        for (const k in r.at) g.setAttribute(k, new THREE.BufferAttribute(...r.at[k]));
        if (r.trim) g.trim = full(r.trim);
        return ix(g, r.ix);
      };
    for (const k in o.J) T.J[k] = new THREE.Vector3().fromArray(o.J[k]);
    for (const k in o.g) T[k] = full(o.g[k]);
    for (const k in o.skin) {
      const g = new THREE.BufferGeometry();
      for (const a in A) g.setAttribute(a, A[a]);
      T[k] = ix(g, o.skin[k]);
    }
    return metro(T);
  };
  const ASKED = {};
  // Έτοιμα τα ρούχα; Αν όχι, τα παραγγέλνει στο δεύτερο νήμα και απαντά «όχι ακόμη». body: { geometry, skeleton }
  C.ready = (body, key, o) => {
    if (DONE[key] || ASKED[key] === "here") return true;
    if (ASKED[key]) return false;
    ASKED[key] = "sent";
    const g = body.geometry,
      geo = {};
    for (const k in g.attributes) geo[k] = [g.attributes[k].array, g.attributes[k].itemSize];
    PREP.run("tailor", { geo, index: g.index.array, bones: body.skeleton.bones.map((b) => b.name), inv: body.skeleton.boneInverses.map((m) => m.toArray()), key, o }).then(
      (r) => (DONE[key] = DONE[key] || unpack(r, body)),
      () => (ASKED[key] = "here"), // χωρίς δεύτερο νήμα κόβονται εδώ, στο πρώτο ντύσιμο
    );
    return false;
  };

  // ---- Κρεμαστό ύφασμα πάνω στον σκελετό ----
  // e: { geo, color, w, bone, ref, k, fit, hips }. w(x, y, z) ➜ [[κόκαλο, βάρος]...]: η ρόμπα ακολουθεί τα πόδια, η κάπα τα
  // χέρια, η κουκούλα το κεφάλι. bone: το σχήμα είναι σε άξονες αυτού του κόκαλου (μανσέτες). ref: στροφή του
  // χεριού στη στάση όπου σχεδιάστηκε το ύφασμα (το μοντέλο έχει τα χέρια ανοιχτά, η κάπα πέφτει με χέρια κάτω).
  // k: το ρούχο παίρνει το χρώμα του μενού, επί αυτόν τον συντελεστή.
  const HUNG = new Map();
  function hang(body, T, e) {
    let H = HUNG.get(e.geo);
    if (!H) HUNG.set(e.geo, (H = {}));
    const key = T.key + (e.bone || "");
    if (H[key]) return H[key];
    const sk = body.skeleton,
      id = {},
      src = e.geo.index ? e.geo : e.geo.clone(),
      A = src.attributes,
      n = A.position.count,
      p = new THREE.Vector3(),
      q = new THREE.Vector3(),
      M = new THREE.Matrix4(),
      R = new THREE.Matrix3(),
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4);
    sk.bones.forEach((b, i) => (id[b.name] = i));
    if (e.bone) M.copy(sk.boneInverses[id[e.bone]]).invert();
    const base = M.clone(),
      wide = T.J.upperarm_l.x / 0.212; // στενότεροι ώμοι στη γυναίκα
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(A.position, i);
      q.fromBufferAttribute(A.normal, i);
      let W;
      if (e.bone) {
        // στο κόκαλο του πήχη ο καρπός είναι προς το +y
        p.y *= -1;
        q.y *= -1;
        W = [[e.bone, 1]];
        p.applyMatrix4(base);
        q.applyMatrix3(R.setFromMatrix4(base)).normalize();
      } else {
        W = e.w(p.x, p.y, p.z).filter((a) => a[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
        const h = p.y;
        if (e.hips) {
          // η ποδιά ανοίγει πάνω από το στρίφωμα του πουλόβερ
          const k = 1 + e.hips * smooth(1.07, 0.98, h);
          p.x *= k;
          p.z *= k;
        }
        if (e.fit) p.applyMatrix4(e.fit); // καπέλο: στα μέτρα του κεφαλιού που το φορά
        else p.multiplyScalar(T.tall);
        if (!e.raw) p.x *= lerp(1, wide, 0.75 * smooth(1.18, 1.4, h) * smooth(1.68, 1.56, h));
        if (wide < 0.9 && !e.fit) {
          // πιο φαρδιοί γοφοί, πιο στενή μέση
          const k = 1 + 0.1 * smooth(1.1, 0.98, h) * smooth(0.6, 0.8, h) - 0.11 * smooth(1.0, 1.06, h) * smooth(1.3, 1.12, h);
          p.x *= k;
          p.z *= k;
        }
        if (e.ref) {
          // αντίστροφα: πού πρέπει να είναι το σημείο με ανοιχτά χέρια, ώστε με κατεβασμένα να πέσει στη θέση του
          const el = M.elements.fill(0),
            sum = W.reduce((s, a) => s + a[1], 0);
          W.forEach((a) => {
            const m = e.ref(a[0], T.J).elements;
            for (let j = 0; j < 16; j++) el[j] += (m[j] * a[1]) / sum;
          });
          M.invert();
          p.applyMatrix4(M);
          q.applyMatrix3(R.setFromMatrix4(M)).normalize();
        }
      }
      const sum = W.reduce((s, a) => s + a[1], 0);
      W.forEach((a, j) => {
        si[i * 4 + j] = id[a[0]];
        sw[i * 4 + j] = a[1] / sum;
      });
      p.toArray(pos, i * 3);
      q.toArray(nor, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("uv", A.uv);
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    if (e.bone) {
      // ο καθρεφτισμός άλλαξε τη φορά των τριγώνων
      const ix = Array.from(src.index.array);
      for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
      g.setIndex(ix);
    } else g.setIndex(src.index);
    return (H[key] = g);
  }

  // Φορά τα ρούχα σε ένα σώμα. look: χρώμα για κάθε κομμένο κομμάτι (coat, pants, boots, vest, trim, bib, epaul,
  // beard) ή τίποτα αν δεν το φορά· fabric: { coat: "wool"... }· noHead: κρύβει και το κεφάλι. extra: κρεμαστά.
  // Στον ήρωα κάθε ρούχο μένει χωριστό, για να αλλάζει χρώμα από το μενού (own). Στους άλλους όλα γίνονται ένα
  // σχήμα με τα χρώματα στις κορυφές: μία εντολή σχεδίασης ανά χαρακτήρα αντί για δέκα.
  const PARTS = ["coat", "pants", "boots", "vest", "trim", "bib", "epaul"],
    ONE = {};
  // list: [σχήμα, χρώμα, κομμάτι]. st: στιλ των ρούχων (js/02g-tones.js)
  function merge(key, list, T, st) {
    if (ONE[key]) return ONE[key];
    const g = new THREE.BufferGeometry(),
      ix = [],
      cols = [];
    let n0 = 0;
    list.forEach(([q, c]) => {
      const n = q.attributes.position.count;
      for (let i = 0; i < n; i++) cols.push(c.r, c.g, c.b);
      for (const i of q.index.array) ix.push(i + n0);
      n0 += n;
    });
    ["position", "normal", "uv", "skinIndex", "skinWeight"].forEach((a) => {
      const L = list.map((k) => k[0].attributes[a]),
        arr = new L[0].array.constructor(L.reduce((s, q) => s + q.array.length, 0));
      let o = 0;
      L.forEach((q) => (arr.set(q.array, o), (o += q.array.length)));
      g.setAttribute(a, new THREE.BufferAttribute(arr, L[0].itemSize));
    });
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(ix);
    TONES.join(list, T, st).forEach((a, i) => g.setAttribute(i ? "cut" : "tone", new THREE.BufferAttribute(a, 4)));
    return (ONE[key] = g);
  }
  const plain = (kind, own) => {
    const mk = () => {
      const m = C.mat(kind, 0xffffff, true, true);
      m.color.setRGB(1, 1, 1);
      m.vertexColors = true;
      m.side = THREE.DoubleSide;
      return TONES.crowd(m);
    };
    return own ? mk() : (MATS["one" + kind] = MATS["one" + kind] || mk());
  };
  // how 1: μόνο μπροστά (η ποδιά είναι ανοιχτή πίσω), 2: γύρω γύρω
  const slim = (T, how) => {
    const key = "slim" + how;
    if (T[key]) return T[key];
    const g = T.pants.clone(),
      P = g.attributes.position,
      N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i) / T.tall,
        k = 0.036 * smooth(0.56, 0.72, y) * smooth(1.06, 0.98, y) * (how === 2 ? 1 : smooth(-0.1, 0.45, N.getZ(i)));
      P.setXYZ(i, P.getX(i) - N.getX(i) * k, P.getY(i), P.getZ(i) - N.getZ(i) * k);
    }
    return (T[key] = g);
  };
  C.put = function (body, T, look, own, extra) {
    const F = Object.assign({ coat: "knit", pants: "twill", boots: "leather", vest: "wool", bib: "wool", epaul: "wool" }, look.fabric),
      on = {},
      use = PARTS.filter((k) => look[k] != null),
      geoOf = (k) => (k === "trim" ? T.vest.trim : T[k]),
      tone = (c, k) => C.color(c).multiplyScalar(k || 1.5),
      sewOn = (g, m) => {
        const o = new THREE.SkinnedMesh(g, m);
        o.castShadow = body.castShadow;
        o.receiveShadow = body.receiveShadow;
        o.frustumCulled = body.frustumCulled;
        body.parent.add(o);
        o.bind(body.skeleton, body.bindMatrix);
        return o;
      },
      E = extra || [],
      st = look.style || (F.coat === "leather" ? 3 : 0), // μουσαμάς: χωρίς λάστιχα και πουκάμισο
      eKey = (L) => T.key + st + L.map((e) => e.geo.uuid + (e.bone || "") + (own && e.k ? "k" + e.k : e.color)).join();
    // κάτω από φούστα ή ρόμπα το παντελόνι στενεύει στους μηρούς, αλλιώς στο βήμα τρυπά το ύφασμα (1/1/2027)
    const under = own && E.some((e) => e.w && e.under) ? (look.noHead ? 2 : 1) : 0;
    body.geometry = look.noHead ? T.hands : look.pants == null ? T.skinLegs : T.skin;
    if (look.beard != null) on.beard = sewOn(T.beard, C.mat("hair", look.beard, false, true));
    if (own) {
      use.forEach((k) => (on[k] = sewOn(k === "pants" && under ? slim(T, under) : geoOf(k), k === "trim" ? C.gold(look.trim, true) : C.mat(F[k], look[k], true, true))));
      const dyed = E.filter((e) => e.k),
        fixed = E.filter((e) => !e.k);
      if (dyed.length) on.hung = sewOn(merge(eKey(dyed), dyed.map((e) => [hang(body, T, e), new THREE.Color(e.k, e.k, e.k)]), T, st), plain("wool", true));
      if (fixed.length) on.fixed = sewOn(merge(eKey(fixed), fixed.map((e) => [hang(body, T, e), tone(e.color)]), T, st), plain("wool"));
      return on;
    }
    const key = st + use.map((k) => k + look[k]).join() + eKey(E); // το eKey ξεχωρίζει και το σώμα
    on.all = sewOn(merge(key, use.map((k) => [geoOf(k), tone(look[k], k === "trim" ? 1.9 : 1.5), k]).concat(E.map((e) => [hang(body, T, e), tone(e.color)])), T, st), plain(F.coat));
    return on;
  };
  C.gold = (c, skin) =>
    MATS["gold" + c + !!skin] || (MATS["gold" + c + !!skin] = new THREE.MeshStandardMaterial({ color: C.color(c), roughness: 0.42, metalness: 0.8, skinning: !!skin, side: THREE.DoubleSide }));

  // ---- Ύφασμα που πέφτει ελεύθερα ----
  // rings: δαχτυλίδια από πάνω προς τα κάτω: { y, x, z (ακτίνες), c (κέντρο στον z), open (μισό άνοιγμα μπροστά, σε
  // ακτίνια), f (βάθος πτυχών) }. o: { n, rows, k: [πτυχές], rag (σκισμένη άκρη), pleat, seed, w (πλάτος υφής) }
  C.drape = function (rings, o) {
    o = Object.assign({ n: 72, rows: 5, k: [7, 13, 23], rag: 0, seed: 1, w: 6 }, o);
    const R = rings.map((r) => Object.assign({ c: 0, open: 0, f: 0 }, r)),
      cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t),
      M = (R.length - 1) * o.rows,
      pos = [],
      uv = [],
      ix = [],
      ph = (i) => h3(i, o.seed, 3) * TAU;
    let len = 0,
      py = null;
    for (let j = 0; j <= M; j++) {
      const s = Math.min(R.length - 2, Math.floor(j / o.rows)),
        t = j / o.rows - s,
        q = {};
      for (const k of ["y", "x", "z", "c", "open", "f"]) q[k] = cr(R[Math.max(0, s - 1)][k], R[s][k], R[s + 1][k], R[Math.min(R.length - 1, s + 2)][k], t);
      q.open = Math.max(0, q.open);
      const v = j / M;
      if (py !== null) len += Math.hypot(q.y - py[0], q.x - py[1]);
      py = [q.y, q.x];
      for (let i = 0; i <= o.n; i++) {
        const u = i / o.n,
          a = q.open + u * (TAU - 2 * q.open), // 0: ακριβώς μπροστά
          edge = q.open > 0.02 ? smooth(0, 0.07, Math.min(u, 1 - u)) : 1;
        let r;
        if (o.pleat) {
          const s2 = (a * o.pleat) / TAU;
          r = 1 + q.f * (Math.abs((s2 % 1) - 0.5) * 4 - 1);
        } else
          r = 1 + q.f * edge * (0.55 * Math.sin(o.k[0] * a + ph(1) + v * 1.7) + 0.3 * Math.sin(o.k[1] * a + ph(2) - v * 2.3) + 0.2 * Math.sin(o.k[2] * a + ph(3) + v * 3));
        const jag =
          o.rag && j > M - o.rows
            ? o.rag * ((j - (M - o.rows)) / o.rows) * (0.75 * Math.pow(Math.abs(Math.sin(a * 4.5 + ph(4))), 3) + 0.6 * h3(Math.round(((a / TAU) * o.n) / 2) % (o.n / 2), o.seed, 9) - 0.35)
            : 0;
        pos.push(Math.sin(a) * q.x * r, q.y - jag, q.c + Math.cos(a) * q.z * r);
        uv.push(u * o.w, -len * 9);
      }
    }
    for (let j = 0; j < M; j++)
      for (let i = 0; i < o.n; i++) {
        const a = j * (o.n + 1) + i,
          b = a + o.n + 1;
        ix.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    // χωρίς άνοιγμα: η αρχή και το τέλος του κύκλου μοιράζονται το ίδιο normal, για να μη φαίνεται ραφή
    const no = g.attributes.normal;
    for (let j = 0; j <= M; j++) {
      const a = j * (o.n + 1),
        b = a + o.n,
        s = [no.getX(a) + no.getX(b), no.getY(a) + no.getY(b), no.getZ(a) + no.getZ(b)],
        p = g.attributes.position;
      if (Math.hypot(p.getX(a) - p.getX(b), p.getZ(a) - p.getZ(b)) > 1e-3) continue;
      const l = Math.hypot(...s) || 1;
      no.setXYZ(a, s[0] / l, s[1] / l, s[2] / l);
      no.setXYZ(b, s[0] / l, s[1] / l, s[2] / l);
    }
    return g;
  };
  // Κόβει τα μαλλιά που θα έβγαιναν μέσα από ένα καπέλο: μένει ό,τι είναι κάτω από το επίπεδο y = h + z·k.
  C.trimHair = function (geo, h, k) {
    const C2 = (geo.userData.cut = geo.userData.cut || {}),
      key = h + "_" + k;
    if (C2[key]) return C2[key];
    const p = geo.attributes.position,
      ix = [],
      src = geo.index.array,
      low = (i) => p.getY(i) < h + p.getZ(i) * k;
    for (let i = 0; i < src.length; i += 3) if (low(src[i]) && low(src[i + 1]) && low(src[i + 2])) ix.push(src[i], src[i + 1], src[i + 2]);
    const g = new THREE.BufferGeometry();
    for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
    g.setIndex(ix);
    return (C2[key] = g);
  };
  C.smooth = smooth;
  return C;
})();
