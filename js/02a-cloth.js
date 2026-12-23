// Ράφτης: πραγματικά ρούχα για όλους τους χαρακτήρες.
//
// Το σώμα που έχουμε (Quaternius, CC0) είναι ένα γυμνό μυώδες σώμα. Παλιά τα ρούχα ήταν μόνο χρώμα πάνω στο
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
    },
    DEPTH = { knit: 2.6, twill: 1.1, leather: 1.5, wool: 1.9 },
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
          g = 255 * sat(0.6 + 0.34 * at(x, y) + (h3(x, y, 5) - 0.5) * 0.08);
        d1.data[k] = d1.data[k + 1] = d1.data[k + 2] = g;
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
    ROUGH = { knit: 0.95, twill: 0.9, leather: 0.6, wool: 0.97 };
  C.color = (c) => new THREE.Color(c).convertSRGBToLinear();
  C.mat = (kind, color, own, skin) => {
    const k = kind + color + (skin ? "s" : "");
    if (!own && MATS[k]) return MATS[k];
    const t = fabric(kind),
      m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.nor, color: C.color(color).multiplyScalar(1.5), roughness: ROUGH[kind], metalness: 0, side: skin ? THREE.FrontSide : THREE.DoubleSide, skinning: !!skin });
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
  C.tailor = function (body, key) {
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
      });
    }
    const ix = geo.index ? Array.from(geo.index.array) : V.map((v, i) => i),
      tall = J.Head.y / 1.6, // 1 για τον άντρα, λίγο μικρότερο για τη γυναίκα
      Y = {
        hem: J.pelvis.y - 0.02 * tall, // ως πού κατεβαίνει το πουλόβερ
        waist: J.pelvis.y + 0.1 * tall,
        cuff: 0.075,
        boot: 0.19,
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
        r = { p: a.p.map((v, i) => lerp(v, b.p[i], k)), n: a.n.map((v, i) => lerp(v, b.n[i], k)), w: o.w, g: o.g, side: o.side, arm: lerp(a.arm, b.arm, k), leg: lerp(a.leg, b.leg, k) };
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

    // ---- Ένα ρούχο: λείανση, φούσκωμα, πτυχές, στρίφωμα ----
    function sew(tris, o) {
      // ένωση κορυφών στο ίδιο σημείο
      const at = new Map(),
        P = [],
        id = (v) => {
          const k = v.p.map((q) => Math.round(q * 20000)).join();
          if (!at.has(k)) {
            at.set(k, P.length);
            P.push({ v, p: v.p.slice(), nb: new Set(), rim: new Set() });
          }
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
      const relax = (times, k) => {
        for (let r = 0; r < times; r++) {
          const Q = P.map((q) => {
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
          const v = q.v,
            gap = (typeof o.gap === "function" ? o.gap(v) : o.gap) * m,
            l = Math.hypot(...v.n) || 1,
            d = q.p.reduce((s, x, i) => s + ((x - v.p[i]) * v.n[i]) / l, 0);
          if (d < gap) q.p = q.p.map((x, i) => x + (v.n[i] / l) * (gap - d));
        });
      relax(o.relax, 0.5);
      if (o.shape) o.shape(P);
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
      for (let r = 0; r < 8; r++) {
        const Q = P.map((q) => (q.rim.size ? q.p.map((v, j) => lerp(v, [...q.rim].reduce((s, i) => s + P[i].p[j] / q.rim.size, 0), 0.5)) : null));
        P.forEach((q, i) => Q[i] && (q.p = Q[i]));
      }
      if (o.end) o.end(P);
      normals();
      // σιρίτι: στενή λωρίδα πάνω στο ύφασμα, κατά μήκος κάθε άκρης
      const edge = [];
      if (o.trim) {
        const up = new Map(),
          two = (i) => {
            if (!up.has(i)) {
              const q = P[i],
                c = [0, 0, 0],
                L = [...q.nb].filter((j) => !P[j].rim.size);
              L.forEach((j) => P[j].p.forEach((v, k) => (c[k] += v / L.length)));
              const d = L.length ? c.map((v, k) => v - q.p[k]) : [0, 0, 0],
                l = Math.hypot(...d) || 1,
                lift = (p) => p.map((v, k) => v + q.n[k] * 0.0035);
              up.set(i, [{ v: q.v, p: lift(q.p), n: q.n }, { v: q.v, p: lift(q.p.map((v, k) => v + (d[k] / l) * o.trim)), n: q.n }]);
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
            P.push({ v: q.v, p: q.p.map((v, j) => lerp(v, q.v.p[j], 0.62) - q.n[j] * 0.004), n: q.n.map((v) => -v), lip: true });
          }
          return lip.get(i);
        };
      rims.forEach(([a, b]) => {
        const c = inner(a),
          d = inner(b);
        T.push([b, a, c], [b, c, d]);
      });
      const g = bake(T.map((t) => t.map((i) => P[i])));
      if (o.trim) g.trim = bake(edge);
      return g;
    }
    // Τελική γεωμετρία· η υφή τυλίγεται γύρω από κορμό, μανίκι ή μπατζάκι.
    function bake(tris) {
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
            q.v.w.forEach((w) => (si.push(w[0]), sw.push(w[1])));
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
    const tube = (P, which, minR, k) => {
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
          R = Math.max(minR(L.t / L.L), lerp(r, c[0] / c[1], 0.72)),
          w = smooth(0.35, 0.92, q.v[which]) * k;
        q.p = q.p.map((v, i) => lerp(v, L.at.getComponent(i) + (d[i] / r) * R, w));
        q.lm = null;
      });
    };
    const T = {};
    // Πουλόβερ: λαιμός ως τη βάση του λαιμού, μανίκια ως τον καρπό, κορμός ως τους γοφούς.
    const neck = J.neck_01,
      noHand = (t) => !t.some((v) => v.g === "head") && t.every((v) => v.g !== "hand" || armOf(v).k < 1.02);
    let coat = all.filter(noHand).filter((t) => t.some((v) => !isLeg(v)) || t.some((v) => v.p[1] > Y.hem - 0.03));
    coat = clip(coat, (v) => (isArm(v) ? -1 : Y.hem - v.p[1]));
    coat = clip(coat, (v) => (isArm(v) ? -1 : v.p[1] + 0.42 * v.p[2] - (neck.y + 0.42 * neck.z + 0.05 * tall)));
    coat = clip(coat, (v) => (v.g === "armL" || v.g === "hand" ? armOf(v).k - 0.985 : -1));
    T.coat = sew(coat, {
      relax: 22,
      off: 0.011 * tall,
      gap: (v) => (v.arm > 0.4 ? 0.009 : lerp(0.024, 0.01, smooth(Y.waist - 0.02, Y.waist + 0.07, v.p[1]))) * tall, // κάτω από τη μέση σκεπάζει και το παντελόνι
      shape: (P) => {
        tube(P, "arm", (t) => lerp(0.058, 0.041, smooth(0.35, 1, t)) * tall, 0.9);
        // το ύφασμα πέφτει από το στήθος και δεν κολλά στη μέση
        P.forEach((q) => {
          if (q.v.arm > 0.4) return;
          const y = q.p[1],
            k = smooth(J.spine_03.y + 0.02, J.pelvis.y + 0.1, y) * (1 - q.v.arm / 0.4);
          q.p[0] *= 1 + 0.1 * k;
          q.p[2] = lerp(q.p[2], q.p[2] * 1.12 + 0.004, k);
        });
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
          // λάστιχο στο κάτω μέρος και στον λαιμό: μαζεύει λίγο το ύφασμα
          if (q.v.arm < 0.4 && q.rim && q.rim.size && q.p[1] < Y.hem + 0.05) q.p = [q.p[0] * 0.97, q.p[1] - 0.012, q.p[2] * 0.97];
        }),
    });
    // Παντελόνι: από τη μέση ως πάνω από το παπούτσι.
    let pants = all.filter((t) => !t.some(isArm));
    pants = clip(pants, (v) => v.p[1] - Y.waist);
    pants = clip(pants, (v) => Y.cuff - v.p[1]);
    T.pants = sew(pants, {
      relax: 14,
      off: 0.006 * tall,
      gap: 0.005 * tall,
      shape: (P) => tube(P, "leg", (t) => lerp(0.082, 0.071, smooth(0.45, 1, t)) * tall, 0.9),
      fold: (q) => {
        const [x, y, z] = q.p,
          L = legOf({ p: q.p, side: q.v.side }),
          t = L.t / L.L,
          a = 0.002 + 0.0045 * Math.exp(-Math.pow((t - 0.5) / 0.08, 2)) + 0.007 * smooth(0.82, 0.99, t) + 0.004 * smooth(0.16, 0.02, t);
        return a * Math.sin(t * 60 + 2.6 * noise3(x * 8, y * 8, z * 8)) + 0.0035 * noise3(x * 12, y * 7, z * 12);
      },
    });
    // Μπότες: τα δάχτυλα χάνονται με πολλή λείανση, η σόλα γίνεται επίπεδη.
    let boots = all.filter((t) => t.every((v) => v.g === "foot" || v.g === "legL"));
    boots = clip(boots, (v) => v.p[1] - Y.boot);
    T.boots = sew(boots, {
      relax: 70,
      off: 0.017,
      gap: (v) => (v.p[1] > 0.075 ? 0.007 : -1), // χαμηλά αφήνεται ελεύθερο, για να χαθούν τα δάχτυλα
      end: (P) =>
        P.forEach((q) => {
          const y = q.p[1];
          if (y < 0.034) {
            const f = J["foot" + q.v.side],
              e = 1 + 0.07 * smooth(0.034, 0.012, y);
            q.p = [f.x + (q.p[0] - f.x) * e, y < 0.016 ? -0.008 : y, f.z + (q.p[2] - f.z) * (1 + (e - 1) * 0.5)];
          }
        }),
    });
    // Γιλέκο (φέρμελη): ο κορμός του πουλόβερ χωρίς μανίκια, ανοιχτός μπροστά, με σιρίτι στις άκρες.
    let vest = clip(coat, (v) => v.arm - 0.42);
    vest = clip(vest, (v) => 1.075 * tall - v.p[1]);
    vest = clip(vest, (v) => (v.p[2] > 0 ? 0.052 * tall + 0.05 * (1.42 * tall - v.p[1]) - Math.abs(v.p[0]) : -1));
    vest = clip(vest, (v) => v.p[1] + 0.42 * v.p[2] - (neck.y + 0.42 * neck.z + 0.012 * tall));
    T.vest = sew(vest, { relax: 24, off: 0.022 * tall, gap: 0.021 * tall, trim: 0.013, shape: (P) => P.forEach((q) => (q.p[2] = lerp(q.p[2], q.p[2] * 1.1 + 0.004, smooth(1.3 * tall, 1.05 * tall, q.p[1])))) });
    // Ποιο δέρμα μένει γυμνό: κεφάλι, λαιμός και χέρια (και λίγο πιο μέσα από τα στριφώματα).
    const bare = (keepLegs, noHead) => {
      const out = [];
      for (let i = 0; i < ix.length; i += 3) {
        const t = [V[ix[i]], V[ix[i + 1]], V[ix[i + 2]]],
          show = t.some(
            (v) =>
              v.g === "hand" ||
              (v.g === "armL" && armOf(v).k > 0.86) ||
              (!noHead && (v.g === "head" || v.g === "neck" || (v.g === "torso" && v.p[1] + 0.42 * v.p[2] > neck.y + 0.42 * neck.z - 0.035))) ||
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
    return (DONE[key] = T);
  };

  // Φορά τα ρούχα σε ένα σώμα. look: χρώμα για κάθε κομμάτι (coat, pants, boots, vest, trim) ή τίποτα αν δεν το
  // φορά· fabric: { coat: "wool"... }· noHead: κρύβει και το κεφάλι.
  // Στον ήρωα κάθε ρούχο μένει χωριστό, για να αλλάζει χρώμα από το μενού (own). Στους άλλους όλα γίνονται ένα
  // σχήμα με τα χρώματα στις κορυφές: μία εντολή σχεδίασης ανά χαρακτήρα αντί για πέντε.
  const PARTS = ["coat", "pants", "boots", "vest", "trim"],
    ONE = {};
  C.put = function (body, T, look, own) {
    const F = Object.assign({ coat: "knit", pants: "twill", boots: "leather", vest: "wool" }, look.fabric),
      on = {},
      use = PARTS.filter((k) => look[k] != null),
      geoOf = (k) => (k === "trim" ? T.vest.trim : T[k]),
      sewOn = (g, m) => {
        const o = new THREE.SkinnedMesh(g, m);
        o.castShadow = body.castShadow;
        o.receiveShadow = body.receiveShadow;
        o.frustumCulled = body.frustumCulled;
        body.parent.add(o);
        o.bind(body.skeleton, body.bindMatrix);
        return o;
      };
    body.geometry = look.noHead ? T.hands : look.pants == null ? T.skinLegs : T.skin;
    if (own) {
      use.forEach((k) => (on[k] = sewOn(geoOf(k), k === "trim" ? C.gold(look.trim, true) : C.mat(F[k], look[k], true, true))));
      return on;
    }
    const key = use.map((k) => k + look[k]).join();
    if (!ONE[key]) {
      const g = new THREE.BufferGeometry(),
        ix = [],
        cols = [];
      let n0 = 0;
      use.forEach((k) => {
        const q = geoOf(k),
          c = C.color(look[k]).multiplyScalar(k === "trim" ? 1.9 : 1.5),
          n = q.attributes.position.count;
        for (let i = 0; i < n; i++) cols.push(c.r, c.g, c.b);
        for (const i of q.index.array) ix.push(i + n0);
        n0 += n;
      });
      ["position", "normal", "uv", "skinIndex", "skinWeight"].forEach((a) => {
        const L = use.map((k) => geoOf(k).attributes[a]),
          arr = new L[0].array.constructor(L.reduce((s, q) => s + q.array.length, 0));
        let o = 0;
        L.forEach((q) => (arr.set(q.array, o), (o += q.array.length)));
        g.setAttribute(a, new THREE.BufferAttribute(arr, L[0].itemSize));
      });
      g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      g.setIndex(ix);
      ONE[key] = g;
    }
    const m = (MATS["one" + F.coat] = MATS["one" + F.coat] || C.mat(F.coat, 0xffffff, true, true));
    m.color.setRGB(1, 1, 1);
    m.vertexColors = true;
    m.side = THREE.DoubleSide;
    on.all = sewOn(ONE[key], m);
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
  return C;
})();
