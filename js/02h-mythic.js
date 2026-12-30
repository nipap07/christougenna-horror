// Οι σκοτεινές εμφανίσεις του General (santa2) και του Deathbringer (shade2): δώρα-έκπληξη, όπως των έξι τεράτων (js/02f-looks.js).
//
// Οι δύο αυτοί παίκτες δεν έχουν αρχείο τέρατος: φορούν ρούχα πάνω στο σώμα του ήρωα. Εδώ ΟΛΗ η φιγούρα γεννιέται με πράξεις,
// την πρώτη φορά που θα φανεί, στα μέτρα του άντρα ή της γυναίκας, και είναι ένα σχήμα με ένα υλικό: μία εντολή σχεδίασης, και
// δεν κατεβαίνει κανένα αρχείο. Από το ράψιμο (js/02a-cloth.js) παίρνει μόνο μανίκια, παντελόνι, μπότες και χέρια.
//
//   LOOKS.wear(είδος, I)   το φορά στο σώμα I. Επιστρέφει ό,τι και το MON.wear: { mesh, prop, eyes }
//
// ΣΧΕΔΙΑΣΜΟΣ. Μέτρα του άντρα, όρθιος, χέρια κάτω, +z μπροστά, +x το αριστερό του χέρι· το put() τα πάει στη στάση Τ και στα μέτρα
// του σώματος. Κάθε κορυφή κρατά: aA = (υλικό, πόσο το παίρνει ο αέρας, άκρη 0–1, φως) και aF = πόσο βαθιά είναι σε πτυχή.
//   mats   δύο χρώματα, τραχύτητα, μέταλλο, βάθος ανάγλυφου (χιλιοστά) για κάθε υλικό
//   glsl   όπως στο js/02f-looks.js· επιπλέον tp άκρη, gw φως, fo πτυχή, a b θόρυβοι (αργός, ψιλός), h ανάγλυφο σε μέτρα
(function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    { T, DARK, NOISE } = LOOKS.env,
    PI = Math.PI,
    TAU = PI * 2,
    lerp = (a, b, k) => a + (b - a) * k,
    sm = CLOTH.smooth,
    g2 = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)),
    WIND = { value: 0 };

  // Κεραυνωτή ρωγμή που κατεβαίνει (x γύρω από το 0), με κλαδιά· επιστρέφει απόσταση σε μέτρα
  const BOLT =
    "float lkZ(float y){return .050*(abs(fract(y*3.1)-.5)*2.-.5)+.022*(abs(fract(y*8.7+.3)-.5)*2.-.5)+.009*(abs(fract(y*23.)-.5)*2.-.5);}" +
    "float lkR(vec2 q,float y,float s,float l){float t=(y-q.y)/l;if(t<0.||t>1.)return 9.;return abs(q.x-lkZ(y)-s*(y-q.y)-.35*lkZ(q.y*2.3+y)*smoothstep(0.,.2,t))/max(.05,1.-t);}" +
    "float lkB(vec2 q){float d=abs(q.x-lkZ(q.y));float k=floor(q.y*4.),y=(k+1.)/4.;d=min(d,min(lkR(q,y,.95,.17),lkR(q,y-.08,-1.15,.15)));return min(d,min(lkR(q,y+.17,-.8,.25),lkR(q,y+.25,.95,.25)));}\n";
  // ---- Το υλικό ----
  const skin = (Q) => {
    const m = new THREE.MeshStandardMaterial({ skinning: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 }),
      lin = (h) => new THREE.Color(h).convertSRGBToLinear(),
      n = "[" + Q.mats.length + "];";
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        uT: T, uDark: DARK, uShock: SHOCK.light, uW: WIND,
        uRim: { value: V(...Q.rim) },
        uMa: { value: Q.mats.map((q) => lin(q[0])) },
        uMb: { value: Q.mats.map((q) => lin(q[1])) },
        uMt: { value: Q.mats.map((q) => V(q[2], q[3] || 0, (q[4] || 0) / 1000)) },
      });
      const W = "varying vec3 vLp;varying vec3 vLn;varying vec3 vMa;varying vec3 vMb;varying vec3 vMt;varying vec4 vA;varying float vF;\n";
      s.vertexShader =
        "attribute vec4 aA;attribute float aF;uniform float uT;uniform float uW;uniform vec3 uMa" + n + "uniform vec3 uMb" + n + "uniform vec3 uMt" + n + W +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvLp=position;vLn=normal;int mt=int(aA.x+.5);vMa=uMa[mt];vMb=uMb[mt];vMt=uMt[mt];vA=aA;vF=aF;" +
            // αέρας: αργό κύμα που κατεβαίνει στο ύφασμα, και στο τρέξιμο όλο μένει πίσω
            "{float s=aA.y,q=uT*1.25+position.y*4.2+position.x*3.;transformed.x+=s*(.016+.020*uW)*sin(q);transformed.z+=s*((.018+.034*uW)*sin(q*.83+position.x*5.+uT*2.6*uW)-.15*uW*step(position.z,.02));transformed.y+=s*.045*uW*step(position.z,.02);}",
        );
      s.fragmentShader =
        "uniform float uT;uniform float uDark;uniform float uShock;uniform vec3 uRim;\n" + W + NOISE + BOLT +
        s.fragmentShader
          .replace(
            "#include <normal_fragment_maps>",
            "#include <normal_fragment_maps>\nfloat rK=1.;vec3 lkE=vec3(0.),vw=normalize(vViewPosition);normal*=dot(normal,vw)<0.?-1.:1.;{vec3 p=vLp,n=normalize(vLn),e=vec3(0.),c;float i_=floor(vA.x+.5),tp=vA.z,gw=vA.w,fo=clamp(vF,-1.,1.),a=lkN(p*9.),b=lkN(p*31.)*.62+lkN(p*93.)*.38,fa=1.-smoothstep(.0012,.0035,length(fwidth(p))),ro=vMt.x,me=vMt.y,h=vMt.z*lkN(p*78.),fr=pow(1.-clamp(dot(normal,vw),0.,1.),2.5);" +
              "c=mix(vMa,vMb,smoothstep(.3,.7,a*.7+b*.3))*(.55+.75*b);c*=mix(1.,.30,smoothstep(.0,.8,fo))*(1.+.45*smoothstep(.05,.7,-fo));" +
              Q.glsl +
              // ανάγλυφο από το h, που σβήνει μακριά για να μη σπιθίζει
              "vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),ga=cross(dy,normal),gb=cross(normal,dx);float dt=dot(dx,ga),far=1.-smoothstep(.0035,.011,length(dx)+length(dy));" +
              "vec3 gr=sign(dt)*(dFdx(h)*ga+dFdy(h)*gb);normal=normalize(mix(normal,normalize(abs(dt)*normal-gr+1e-12),far));" +
              "float lit=1.-uDark;diffuseColor.rgb=max(c,vec3(0.))*lit;roughnessFactor=mix(clamp(ro,.08,1.),1.,uDark);metalnessFactor=me*lit;lkE=e*lit;}",
          )
          .replace(
            "#include <emissivemap_fragment>",
            "totalEmissiveRadiance+=lkE;float rimF=pow(1.-min(1.,abs(dot(normal,vw))),3.5);" +
              "totalEmissiveRadiance+=uRim*rK*rimF*smoothstep(-.3,.9,(vec4(normal,0.)*viewMatrix).y)*(1.-.6*uDark);" +
              "totalEmissiveRadiance+=uShock*diffuseColor.rgb*vec3(2.,1.55,1.25)*pow(max(0.,dot(normal,normalize(vec3(.25,-.5,.75)))),1.6);",
          )
          .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.rgb*=1.-.85*uDark;"); // κλειδωμένος: μαύρη σιλουέτα
    };
    m.customProgramCacheKey = () => "myth-" + Q.id;
    return m;
  };

  // ---- Εργαλεία ----
  // επιφάνεια από συνάρτηση f(u, v), u και v 0–1· close: κλείνει γύρω γύρω
  const surf = (f, nu, nv, close) => {
      const P = [],
        ix = [],
        g = new THREE.BufferGeometry();
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv).toArray());
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const a = j * (nu + 1) + i,
            b = a + nu + 1;
          ix.push(a, b, a + 1, b, b + 1, a + 1);
        }
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      g.userData.uv = [nu, nv];
      if (close) {
        const N = g.attributes.normal;
        for (let j = 0; j <= nv; j++) {
          const a = j * (nu + 1),
            b = a + nu,
            s = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
          N.setXYZ(a, s.x, s.y, s.z);
          N.setXYZ(b, s.x, s.y, s.z);
        }
      }
      return g;
    },
    // σωλήνας πάνω σε καμπύλη· r(t) ακτίνα, flat: πόσο πεπλατυσμένος, up: προς τα πού κοιτά η πλατιά του όψη
    tube = (pts, r, sides, seg, flat, up) => {
      const c = pts.length > 2 ? new THREE.CatmullRomCurve3(pts) : new THREE.LineCurve3(pts[0], pts[1]),
        S = [];
      let side = null;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg,
          d = c.getTangent(t).normalize();
        side = side ? side.clone().addScaledVector(d, -side.dot(d)).normalize() : V().crossVectors(d, up || (Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0))).normalize();
        S.push([c.getPoint(t), side, V().crossVectors(d, side)]);
      }
      return surf((u, v) => {
        const [o, x, y] = S[Math.round(v * seg)],
          R = Math.max(0.0003, r(v));
        return o.clone().addScaledVector(x, Math.cos(u * TAU) * R).addScaledVector(y, Math.sin(u * TAU) * R * (flat || 1));
      }, sides, seg, true);
    },
    flat = (g) => (g = g.toNonIndexed(), g.computeVertexNormals(), g),
    ball = (r, x, y, z, sx, sy, sz, d) => new THREE.SphereGeometry(r, d || 10, Math.max(4, Math.round((d || 10) * 0.65))).scale(sx || 1, sy || 1, sz || 1).translate(x, y, z);

  // πόσο βαθιά κάθεται κάθε κορυφή ανάμεσα στις γειτονικές της
  const folds = (g) => {
    const P = g.attributes.position,
      N = g.attributes.normal,
      n = P.count,
      s = new Float32Array(n * 3),
      c = new Float32Array(n),
      o = new Float32Array(n);
    if (!g.index) return o;
    const ix = g.index.array,
      e = (a, b) => {
        s[a * 3] += P.getX(b) - P.getX(a), s[a * 3 + 1] += P.getY(b) - P.getY(a), s[a * 3 + 2] += P.getZ(b) - P.getZ(a), c[a]++;
      };
    for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) e(ix[i + k], ix[i + ((k + 1) % 3)]), e(ix[i + ((k + 1) % 3)], ix[i + k]);
    for (let i = 0; i < n; i++) if (c[i]) o[i] = Math.max(-1, Math.min(1, ((s[i * 3] * N.getX(i) + s[i * 3 + 1] * N.getY(i) + s[i * 3 + 2] * N.getZ(i)) / c[i]) * 260));
    return o;
  };

  // ---- Ποιο κόκαλο κρατά κάθε σημείο ----
  const TORSO = (x, y) => {
      const k = sm(1.36, 1.46, y),
        a = sm(1.24, 1.34, y) * (1 - k),
        b = sm(1.08, 1.2, y) * (1 - k - a),
        c = sm(0.98, 1.08, y) * (1 - k - a - b);
      return [["spine_03", k + a * 0.6], ["spine_02", a * 0.4 + b * 0.6], ["spine_01", b * 0.4 + c], ["pelvis", 1 - k - a - b - c]];
    },
    ARMS = (k0) => (x, y) => {
      const k = sm(0.13, 0.3, Math.abs(x)) * sm(1.57, 1.42, y) * k0;
      return [[x > 0 ? "upperarm_l" : "upperarm_r", k], ["spine_03", 1 - k]];
    },
    LEGS = (top, low, k) => (x, y) => {
      const w = sm(top, low, y) * k,
        s = sm(-0.1, 0.1, x),
        c = sm(0.52, 0.24, y) * 0.4,
        u = sm(1.04, 1.3, y);
      return [["thigh_l", w * s * (1 - c)], ["calf_l", w * s * c], ["thigh_r", w * (1 - s) * (1 - c)], ["calf_r", w * (1 - s) * c], ["pelvis", (1 - w) * (1 - u)], ["spine_02", (1 - w) * u]];
    },
    // κρέμεται από τους ώμους και πέφτει ως κάτω
    BACK = (k) => (x, y) => {
      const u = sm(1.0, 1.34, y),
        w = sm(0.8, 0.45, y) * k,
        s = sm(-0.12, 0.12, x);
      return [["spine_03", u], ["pelvis", (1 - u) * (1 - w)], ["thigh_l", (1 - u) * w * s], ["thigh_r", (1 - u) * w * (1 - s)]];
    };

  // ---- Χτίσιμο ----
  const build = (Q, I) => {
    const C = I.T,
      J = C.J,
      sk = I.body.skeleton,
      id = {},
      O = { p: [], n: [], a: [], f: [], i: [], w: [], x: [] },
      wide = J.upperarm_l.x / 0.226,
      M = new THREE.Matrix4(),
      R = new THREE.Matrix3(),
      HEAD = V(0, 1.6, 0.037),
      down = {};
    let seed = Q.seed || 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) & 0xffff) / 0xffff;
    sk.bones.forEach((b, i) => (id[b.name] = i));
    ["_l", "_r"].forEach((s) => {
      const j = J["upperarm" + s],
        t = new THREE.Matrix4().makeTranslation(j.x, j.y, j.z);
      down["upperarm" + s] = new THREE.Matrix4().makeRotationZ(s === "_l" ? -1.08 : 1.08).premultiply(t).multiply(t.clone().invert());
    });
    const ONE = new THREE.Matrix4();
    // o: m υλικό, w κόκαλο ή συνάρτηση βαρών, s αέρας, t άκρη, g φως (αριθμοί ή f(x, y, z, u, v)), raw: ήδη στα μέτρα του σώματος, στάση Τ
    const put = (g, o) => {
      const P = g.attributes.position,
        N = g.attributes.normal,
        F = o.fold === 0 ? null : folds(g),
        n0 = O.p.length / 3,
        q = g.userData.uv,
        num = (k, x, y, z, i) => (typeof o[k] === "function" ? o[k](x, y, z, q ? (i % (q[0] + 1)) / q[0] : 0, q ? Math.floor(i / (q[0] + 1)) / q[1] : 0) : o[k] || 0),
        p = V(),
        n = V();
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i);
        n.fromBufferAttribute(N, i);
        const x = p.x, y = p.y, z = p.z;
        O.a.push(o.m, num("s", x, y, z, i), num("t", x, y, z, i), num("g", x, y, z, i));
        O.f.push(F ? F[i] * (o.fold || 1) : 0);
        let W;
        if (o.own) {
          const S = g.attributes.skinIndex,
            K = g.attributes.skinWeight,
            k = K.array instanceof Uint8Array ? 1 / 255 : 1;
          W = ["getX", "getY", "getZ", "getW"].map((f) => [S[f](i), K[f](i) * k]);
          if (o.out) p.addScaledVector(n, o.out);
        } else {
          W = (typeof o.w === "string" ? [[o.w, 1]] : o.w(x, y, z)).filter((a) => a[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
          if (!o.raw) {
            if (o.w === "Head") p.sub(HEAD).multiplyScalar(C.tall).add(J.Head);
            else {
              p.multiplyScalar(C.tall);
              p.x *= lerp(1, wide, 0.8 * sm(1.1, 1.36, y) * sm(1.7, 1.56, y));
              if (C.lady && !o.stiff) {
                const k = 1 + 0.08 * sm(1.1, 0.98, y) * sm(0.6, 0.8, y) - 0.09 * sm(1.0, 1.06, y) * sm(1.3, 1.12, y);
                (p.x *= k), (p.z *= k);
              }
            }
            const D = W.filter((a) => down[a[0]]);
            if (D.length) {
              // σχεδιάστηκε με τα χέρια κάτω· πού πρέπει να είναι στη στάση Τ
              const el = M.elements.fill(0),
                sum = W.reduce((s, a) => s + a[1], 0);
              W.forEach((a) => {
                const e = (down[a[0]] || ONE).elements;
                for (let j = 0; j < 16; j++) el[j] += (e[j] * a[1]) / sum;
              });
              M.invert();
              p.applyMatrix4(M);
              n.applyMatrix3(R.setFromMatrix4(M)).normalize();
            }
          }
          W = W.map((a) => [id[a[0]], a[1]]);
        }
        const sum = W.reduce((s, a) => s + a[1], 0) || 1;
        for (let j = 0; j < 4; j++) O.i.push(W[j] ? W[j][0] : 0), O.w.push(W[j] ? W[j][1] / sum : 0);
        O.p.push(p.x, p.y, p.z);
        O.n.push(n.x, n.y, n.z);
      }
      if (g.index) for (const i of g.index.array) O.x.push(i + n0);
      else for (let i = 0; i < P.count; i++) O.x.push(i + n0);
    };
    // κομμάτι του σώματος ή των ρούχων του: μόνο τα τρίγωνα όπου keep(x, y, z), με μόνο τις κορυφές που χρειάζονται
    const part = (g, o, keep) => {
      const P = g.attributes.position,
        N = g.attributes.normal,
        S = g.attributes.skinIndex,
        K = g.attributes.skinWeight,
        k = K.array instanceof Uint8Array ? 1 / 255 : 1,
        at = new Map(),
        ix = [],
        L = [],
        G = new THREE.BufferGeometry(),
        ok = (i) => !keep || keep(P.getX(i), P.getY(i), P.getZ(i)),
        A = g.index.array;
      for (let i = 0; i < A.length; i += 3)
        if (ok(A[i]) && ok(A[i + 1]) && ok(A[i + 2]))
          for (let j = 0; j < 3; j++) {
            const v = A[i + j];
            if (!at.has(v)) at.set(v, L.length), L.push(v);
            ix.push(at.get(v));
          }
      const pull = (a, n, f) => new THREE.Float32BufferAttribute(L.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i), n > 3 ? a.getW(i) : 0].slice(0, n).map((v) => v * (f || 1))), n);
      G.setAttribute("position", pull(P, 3));
      G.setAttribute("normal", pull(N, 3));
      G.setAttribute("skinIndex", pull(S, 4));
      G.setAttribute("skinWeight", pull(K, 4, k));
      G.setIndex(ix);
      put(G, Object.assign({ own: true }, o));
    };
    // Σημείο γύρω από ένα μέλος: t κατά μήκος (0–1) από την άρθρωση a ως την b, γωνία, ακτίνα. Στάση Τ, στα μέτρα του σώματος.
    const limb = (a, b) => {
      const A = J[a], B = J[b],
        d = B.clone().sub(A),
        e = d.clone().normalize(),
        z = V(0, 0, 1).addScaledVector(e, -e.z).normalize(),
        y = V().crossVectors(z, e);
      return (t, an, r, r2) => A.clone().addScaledVector(d, t).addScaledVector(z, Math.cos(an) * r).addScaledVector(y, Math.sin(an) * (r2 || r));
    };
    // Κουρελιασμένο ύφασμα: η επιφάνεια f(u, v) χωρισμένη σε n λωρίδες που στενεύουν και τελειώνουν η καθεμία όπου θέλει.
    //   from: ως πού (v) είναι ενωμένες, len: [λιγότερο, περισσότερο] μήκος, thin: πόσο στενεύουν, lift: πόσο ανεβοκατεβαίνουν μεταξύ τους
    const rags = (f, n, rows, q, o) => {
      for (let k = 0; k < n; k++) {
        const L = lerp(q.len[0], q.len[1], rnd()),
          thin = (q.thin || 0.8) * (0.7 + 0.45 * rnd()),
          lean = (rnd() - 0.5) * 0.8,
          lift = (rnd() - 0.5) * (q.lift || 0.012),
          g = surf((u, v) => {
            const vv = v * L,
              s = sm(q.from, 1, vv / L) * Math.min(1, thin),
              c = 0.5 + lean * s * 0.5,
              uu = (k + lerp(u, c, s) + (u - 0.5) * 0.12 * (1 - s)) / n,
              p = f(uu, vv),
              d = 1e-3,
              no = V().crossVectors(f(uu + d, vv).sub(p), f(uu, Math.max(0, vv - d)).sub(p)).normalize();
            return p.addScaledVector(no, lift * sm(0, 0.4, v) + (q.cup || 0.006) * Math.cos((u - 0.5) * PI) * sm(0.1, 0.6, v));
          }, q.cols || 2, rows);
        put(g, Object.assign({}, o, { t: (x, y, z, u, v) => (typeof o.t === "function" ? o.t(x, y, z, u, v * L) : sm(q.from, 1, v)) }));
      }
    };
    // πόδι κάτω από πλάκες ή κουρέλια: η πλήρης μπότα έχει τα δεκαπλάσια τρίγωνα και δεν θα φαινόταν
    const foot = (s, m) => {
      const F = J["foot" + s], B = J["ball" + s], k = C.tall, z0 = F.z - 0.055 * k, z1 = B.z + 0.1 * k, L = limb("calf" + s, "foot" + s);
      put(surf((u, v) => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 6)), 0.5), a = u * TAU, h = lerp(0.052, 0.021, Math.pow(v, 1.1)) * k; return V(F.x + Math.sin(a) * lerp(0.035, 0.046, sm(0, 0.6, v)) * k * e, Math.max(0.002, h + Math.cos(a) * h * e), lerp(z0, z1, v)); }, 10, 9, true), { m, raw: 1, w: (x, y, z) => { const q = sm(B.z - 0.03, B.z + 0.02, z); return [["ball" + s, q], ["foot" + s, 1 - q]]; } });
      put(surf((u, v) => L(lerp(0.5, 1.02, v), u * TAU, lerp(0.056, 0.043, v) * k), 10, 4, true), { m, raw: 1, w: (x, y) => { const q = sm(0.17, 0.09, y); return [["foot" + s, q], ["calf" + s, 1 - q]]; } });
    };
    Q.make({ foot, put, part, limb, rags, rnd, J, C, both: (f) => [["_l", 1], ["_r", -1]].forEach(([s, k]) => f(s, k)) });
    const g = new THREE.BufferGeometry(),
      A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k));
    A("position", new Float32Array(O.p), 3);
    A("normal", new Float32Array(O.n), 3);
    A("aA", new Float32Array(O.a), 4);
    A("aF", new Float32Array(O.f), 1);
    A("skinIndex", new Uint16Array(O.i), 4);
    A("skinWeight", new Float32Array(O.w), 4);
    g.setIndex(new THREE.BufferAttribute(O.p.length / 3 > 65535 ? new Uint32Array(O.x) : new Uint16Array(O.x), 1));
    g.userData.keep = true;
    return g;
  };

  // Σε πόσο τρέχει, από την κίνηση που παίζει: το ύφασμα μένει πίσω
  const blow = (I) => {
    const n = I.cur ? I.cur.getClip().name : "",
      to = /Jog|Run|Sprint|Jump/.test(n) ? 1 : /Walk|Fwd/.test(n) ? 0.35 : 0,
      t = performance.now() / 1000,
      dt = Math.min(0.1, t - (I.wt || 0));
    I.wt = t;
    I.wv = (I.wv || 0) + (to - (I.wv || 0)) * (1 - Math.exp(-dt * 4));
    WIND.value = I.wv;
    T.value = t % 600;
  };
  LOOKS.wear = (kind, I) => {
    const Q = LOOKS[kind];
    Q.id = kind;
    Q.geo = Q.geo || {};
    const m = new THREE.SkinnedMesh((Q.geo[I.T.key] = Q.geo[I.T.key] || build(Q, I)), (Q.mat = Q.mat || skin(Q)));
    m.frustumCulled = false;
    m.castShadow = true;
    m.onBeforeRender = () => blow(I);
    I.body.parent.add(m);
    m.bind(I.body.skeleton, I.body.bindMatrix);
    // δύο μικρές λάμψεις στα μάτια, όπως στα τέρατα (js/02e-monsters.js)
    const [c, x, y, z, w] = Q.eye,
      mat = (Q.eyeMat = Q.eyeMat || (() => {
        const e = new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
        if (HDR_OK) e.color.convertSRGBToLinear().multiplyScalar(1.5);
        return e;
      })()),
      eyes = [-1, 1].map((s) => {
        const e = new THREE.Sprite(mat);
        e.scale.set(w, w * 0.6, 1);
        e.position.set(s * x, y, z);
        const a = I.at.hood.clone(false); // άξονες του μοντέλου, στα μέτρα του
        a.add(e);
        I.bones.Head.add(a);
        return a;
      });
    return { mesh: m, prop: {}, eyes };
  };

  // ======================================================================================================================
  // Ο Στρατηγός της πολικής νύχτας: πολέμαρχος που πάγωσε όρθιος. Μαύρο ύφασμα που έσπασε από τον παγετό και δείχνει τη
  // βαθυκόκκινη φόδρα του, σιδερένιο προσωπείο και στέμμα, λύκου γούνα με πάχνη, και μέσα στις ρωγμές ένα κρύο, σχεδόν άσπρο φως.
  // Ο παγωμένος Δήμιος είναι γαλάζιος και γεμάτος κρύσταλλα· εδώ δεν υπάρχει ούτε ένα.
  // ======================================================================================================================
  LOOKS.santa = {
    seed: 23,
    rim: [0.21, 0.24, 0.29],
    eye: [0xe8f4ff, 0.037, 1.697, 0.122, 0.095],
    // 0 ύφασμα, 1 φόδρα, 2 σίδερο, 3 γούνα, 4 δέρμα, 5 παλιό χρυσάφι, 6 παγωμένα κρόσσια, 7 σκοτάδι, 8 σχισμές των ματιών
    mats: [[0x20202a, 0x101016, .92, 0, 1.1], [0x5e1019, 0x2c080f, .9, 0, .8], [0x464b55, 0x23262e, .42, .5, .9], [0x3a3a42, 0x1a1a20, .95, 0, 0], [0x2a211d, 0x15110f, .55, 0, .9], [0x9a7636, 0x4a4034, .42, .5, 1.1], [0x9fb0ba, 0x56646e, .3, 0, .5], [0, 0, 1], [0, 0, 1]],
    glsl:
      "float cloth=step(i_,1.5);rK=1.-.6*cloth;float iron=step(1.5,i_)*step(i_,2.5),fur=step(2.5,i_)*step(i_,3.5);" +
      // πάχνη: φτερωτή, πάνω στις επιφάνειες που κοιτούν ψηλά και ανεβαίνει από τον ποδόγυρο
      "float s1=lkN(p*vec3(74.,26.,74.)),s2=lkN(p*170.),up=smoothstep(.3,1.,n.y+(a-.5)*.7),hem=smoothstep(.62,.06,p.y+(a-.5)*.3)*cloth;" +
      "float f=max(up*(iron*.19+cloth*.30+step(5.5,i_)*.3),hem*.62+tp*.30*step(i_,.5));f=smoothstep(1.-f,1.35-f*.9,s1*.62+s2*.30+b*.22)*step(i_,5.5)*(1.-fur);" +
      // σίδερο: σκουριά στις κοιλότητες, γυαλισμένη ακμή
      "c=mix(c,vec3(.075,.030,.016)*(.5+b),iron*smoothstep(.50,.72,a*.6+s1*.4)*.7);c+=iron*vec3(.17,.18,.20)*tp*smoothstep(.3,.7,s1);" +
      // γούνα: σκούρα ρίζα, στάχτη, άσπρη μύτη
      "float hr=lkN(p*vec3(210.,13.,210.));c=mix(c,mix(vec3(.005,.005,.007),mix(vec3(.050,.043,.042),vec3(.46,.50,.55),smoothstep(.55,1.0,tp+(hr-.5)*.7)),tp)*(.45+1.1*hr),fur);" +
      // ρωγμές με φως, μόνο εκεί όπου το gw το ζητά: προσωπείο, θώρακας, ράχη της κάπας
      "float cr=0.,co=0.;if(gw>.01){vec2 q=p.y>1.5?vec2(p.x*2.6-.16,p.y*2.6+.02):p.xy;float d=lkB(q),wd=.0075*smoothstep(.0,.5,gw)*(.55+.9*a);cr=1.-smoothstep(wd*.5,wd*1.9,d);co=1.-smoothstep(wd*.12,wd*.75,d);}c*=1.-.85*cr;f*=1.-cr;" +
      "c=mix(c,vec3(.27,.30,.335)*(.5+.8*s2),f*.85);ro=mix(ro,.78,f);me*=1.-f;h+=f*.0005*s2-cr*.003;" +
      "c=mix(c,vec3(0.),step(6.5,i_));" +
      "e=vec3(.50,.70,.86)*(cr*.07+co*.68*(.3+.9*smoothstep(.35,.62,a)))*(.93+.07*sin(uT*.7+p.y*2.))+step(7.5,i_)*vec3(1.5,1.75,1.9)*tp+vec3(.02,.028,.036)*fr*(1.-fur);",
    make({ put, part, limb, foot, rnd, J, C, both }) {
      const H = "Head",
        smooth = (a, b, v) => sm(a, b, v);
      // ---- κεφάλι: κλειστό προσωπείο με ακμή στη μέση, μυτερό πηγούνι ----
      put(ball(0.094, 0, 1.68, -0.004, 0.98, 1.35, 1.05, 14), { m: 7, w: H, fold: 0 });
      const face = (an, v, o) => {
        const y = lerp(1.505, 1.80, v),
          k = lerp(0.5, 1, Math.pow(smooth(0, 0.62, v), 0.8)) * (1 - 0.05 * smooth(0.8, 1, v)),
          nose = 0.02 * Math.exp(-((an / 0.2) ** 2)) * (0.45 + 0.55 * smooth(0.15, 0.45, v)) * (1 - 0.6 * smooth(0.62, 0.8, v)),
          brow = 0.011 * g2(v, 0.735 + 0.06 * Math.abs(an), 0.05),
          eye = -0.012 * g2(Math.abs(an), 0.36, 0.2) * g2(v, 0.63, 0.06),
          cheek = 0.006 * g2(Math.abs(an), 0.75, 0.25) * g2(v, 0.45, 0.14),
          r = nose + brow + eye + cheek + (o || 0);
        return V(Math.sin(an) * (0.101 * k + r), y - 0.02 * Math.abs(an) * (1 - v), -0.008 + Math.cos(an) * (0.119 * (0.55 + 0.45 * k) + r));
      };
      put(surf((u, v) => face((u - 0.5) * 3.7, v), 26, 16), { m: 2, w: H, t: (x, y, z, u, v) => g2((u - 0.5) * 3.7, 0, 0.1) * 0.7 + g2(v, 0.75, 0.05) * 0.4, g: (x, y, z, u, v) => 0.75 * smooth(0.06, 0.3, u) * smooth(1, 0.7, u) * smooth(0.95, 0.4, v) + 0.35 });
      // σχισμές: μαύρος φακός, μέσα του μια λεπτή λευκή γραμμή, γερμένες προς τη μύτη
      both((s, q) => {
        const lens = (hw, hh, o, m) => surf((u, v) => {
          const a = (u - 0.5) * 2;
          return face(q * (0.36 + a * hw), 0.632 + a * 0.028 + (v - 0.5) * 2 * hh * Math.sqrt(Math.max(0, 1 - a * a)), o);
        }, 8, 2);
        put(lens(0.24, 0.034, 0.0055), { m: 7, w: H, fold: 0 });
        put(lens(0.19, 0.011, 0.0085), { m: 8, w: H, t: (x, y, z, u) => 1 - Math.pow(Math.abs(u - 0.5) * 2, 3), fold: 0 });
        // ανάσες: κάθετες σχισμές στα μάγουλα
        for (let i = 0; i < 4; i++) put(surf((u, v) => face(q * (0.17 + i * 0.13 + (u - 0.5) * 0.05), 0.2 + 0.03 * i + v * (0.2 - i * 0.028), 0.0035), 1, 3), { m: 7, w: H, fold: 0 });
        // πλάκα στο μάγουλο με πριτσίνια
        put(surf((u, v) => face(q * lerp(0.82, 1.72, u), lerp(0.02 + 0.2 * u, 0.86, v), 0.007 + 0.004 * Math.sin(u * PI)), 5, 6), { m: 2, w: H, t: (x, y, z, u, v) => (u < 0.05 || v > 0.95 ? 1 : 0), g: 0 });
        [0.3, 0.52, 0.74].forEach((v) => { const p = face(q * 0.92, v, 0.013); put(ball(0.0055, p.x, p.y, p.z, 1, 1, 1, 6), { m: 5, w: H }); });
      });
      // κρανίο του κράνους ως τον σβέρκο
      put(surf((u, v) => { const a = u * TAU, k = Math.cos(v * PI * 0.5); return V(Math.sin(a) * 0.104 * k, 1.785 + 0.075 * Math.sin(v * PI * 0.5), -0.008 + Math.cos(a) * 0.122 * k); }, 18, 5, true), { m: 2, w: H });
      put(surf((u, v) => { const a = lerp(1.7, TAU - 1.7, u); return V(Math.sin(a) * lerp(0.106, 0.118, v), lerp(1.80, 1.585, v), -0.008 + Math.cos(a) * lerp(0.123, 0.142, v)); }, 12, 5), { m: 2, w: H, t: (x, y, z, u, v) => (v > 0.9 ? 1 : 0) });
      // ---- στέμμα: σφυρήλατο στεφάνι και εννέα λεπίδες, δύο σπασμένες ----
      const ring = (a, r, y) => V(Math.sin(a) * (0.108 + r), y, -0.008 + Math.cos(a) * (0.128 + r));
      put(surf((u, v) => { const t = v * TAU; return ring(u * TAU, 0.006 + 0.008 * Math.cos(t), 1.795 + 0.021 * Math.sin(t) + 0.006 * Math.cos(u * TAU)); }, 30, 6, true), { m: 2, w: H, t: (x, y, z, u, v) => g2(v, 0.25, 0.09), fold: 0 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU,
          bad = i === 2 || i === 6,
          L = bad ? 0.075 : i === 0 ? 0.235 : i === 1 || i === 8 ? 0.175 : i === 4 || i === 5 ? 0.2 : 0.135,
          o = ring(a, 0.006, 1.8),
          out = V(Math.sin(a), 0, Math.cos(a)),
          tw = (rnd() - 0.5) * 0.04;
        put(flat(tube([o, o.clone().add(V(out.x * L * 0.12, L * 0.5, out.z * L * 0.12)), o.clone().add(V(out.x * L * 0.24 + tw * 0.4, L, out.z * L * 0.24))], (t) => 0.026 * (bad ? 1 - 0.35 * t : Math.pow(1 - t, 0.75) * (1 + 0.35 * Math.sin(Math.min(1, t * 2.4) * PI))), 4, 6, 0.32, out)), { m: 2, w: H, t: (x, y) => smooth(1.86, 2.03, y) * 0.8, fold: 0 });
      }
      // πετράδι στο μέτωπο: νεκρό χρυσάφι
      put(flat(ball(0.019, 0, 1.797, 0.139, 0.8, 1.25, 0.5, 6)), { m: 5, w: H });
      // ---- γιακάς της χλαίνης: όρθιος, σκληρός, κόκκινη φόδρα ----
      const col = (u, v, r) => {
        const a = lerp(-2.45, 2.45, u) + PI, // 0 στη μέση της πλάτης
          b = Math.abs(u - 0.5) * 2,
          y0 = 1.5 - 0.05 * b * b,
          top = 1.80 - 0.10 * Math.pow(b, 3) + 0.012 * Math.sin(u * 61) * (v > 0.8 ? 1 : 0) - (Math.abs(u - 0.31) < 0.018 || Math.abs(u - 0.74) < 0.018 ? 0.06 * v : 0);
        return V(Math.sin(a) * (lerp(0.135, 0.232, Math.pow(v, 0.8)) + r), lerp(y0, top, v), -0.022 + Math.cos(a) * (lerp(0.13, 0.198, v) + r));
      };
      const neck = () => [["neck_01", 0.55], ["spine_03", 0.45]];
      put(surf((u, v) => col(u, v, 0.006), 36, 6), { m: 0, w: neck, t: (x, y, z, u, v) => smooth(0.7, 1, v) });
      put(surf((u, v) => col(u, v, -0.004), 36, 6), { m: 1, w: neck });
      // ---- γούνα στους ώμους ----
      const man = (a, k, r) => { // k 0 λαιμός, 1 κάτω άκρη
        const q = [[1.575, 0.12, 0.125], [1.535, 0.22, 0.172], [1.475, 0.315, 0.212], [1.39, 0.36, 0.235], [1.31, 0.372, 0.243]],
          i = Math.min(3, Math.floor(k * 4)), t = k * 4 - i,
          m = (j) => lerp(q[i][j], q[i + 1][j], t);
        return V(Math.sin(a) * (m(1) + r), m(0), -0.026 + Math.cos(a) * (m(2) + r));
      };
      const fw = ARMS(0.6);
      put(surf((u, v) => man(u * TAU, v * 0.86, -0.004), 40, 6, true), { m: 3, w: fw, t: 0.12 });
      [[0.06, 24], [0.2, 32], [0.36, 38], [0.52, 44], [0.68, 48], [0.84, 50]].forEach(([k, n], row) => {
        for (let i = 0; i < n; i++) {
          const a = ((i + (row % 2) * 0.5 + (rnd() - 0.5) * 0.9) / n) * TAU,
            o = man(a, k + (rnd() - 0.5) * 0.1, -0.006),
            out = V(Math.sin(a), 0, Math.cos(a)),
            l = (0.10 + 0.075 * rnd()) * (0.75 + 0.3 * k),
            sd = (rnd() - 0.5) * 0.10,
            sx = V(out.z, 0, -out.x),
            pf = (0.030 + 0.022 * rnd()) * (1.1 - 0.5 * k);
          put(tube([o, o.clone().addScaledVector(out, pf).addScaledVector(sx, sd * 0.35).add(V(0, -l * 0.38, 0)), o.clone().addScaledVector(out, pf * 0.75).addScaledVector(sx, sd).add(V(0, -l, 0))], (t) => 0.021 * (1 - t) * (0.8 + 0.6 * t), 3, 3, 0.6, out), { m: 3, w: fw, t: (x, y, z, u, v) => 0.16 + 0.84 * v, fold: 0, s: 0 });
        }
      });
      // ---- επωμίδες: τρεις σιδερένιες πλάκες η καθεμία, παγωμένα κρόσσια ----
      both((s, q) => {
        const lame = (i, r) => surf((u, v) => {
            const a = (v - 0.5) * 2.1, // μπρος-πίσω πάνω από τον ώμο
              x = 0.165 + i * 0.07 + u * 0.098,
              d = smooth(0.15, 0.40, x);
            return V(q * x, 1.592 - 0.15 * d * d - 0.012 * i + r - (1 - Math.cos(a)) * 0.115, -0.012 + Math.sin(a) * (0.125 + 0.012 * i + r) * (1 - 0.2 * u * (i === 2 ? 1 : 0)));
          }, 4, 10),
          w = (i) => () => [["clavicle" + s, i === 2 ? 0.55 : 0.85], ["upperarm" + s, i === 2 ? 0.45 : 0.15]];
        for (let i = 2; i >= 0; i--) {
          // το χέρι κρέμεται όταν σχεδιάζεται: το βάρος του βραχίονα μένει μικρό
          put(lame(i, 0.022), { m: 2, w: w(i), t: (x, y, z, u, v) => (u > 0.9 || v < 0.06 || v > 0.94 ? 1 : 0.1), stiff: 1 });
          for (const v of [0.14, 0.86]) { const a = (v - 0.5) * 2.1, x = 0.18 + i * 0.07, d = smooth(0.15, 0.4, x); put(ball(0.008, q * x, 1.592 - 0.15 * d * d - 0.012 * i + 0.024 - (1 - Math.cos(a)) * 0.115, -0.012 + Math.sin(a) * (0.151 + 0.012 * i), 1, 1, 1, 6), { m: 5, w: w(i), stiff: 1 }); }
        }
        for (let j = 0; j < 13; j++) {
          const v = 0.06 + (j / 12) * 0.88, a = (v - 0.5) * 2.1, x = 0.4, l = 0.075 + 0.07 * rnd(),
            o = V(q * x, 1.592 - 0.15 - 0.024 + 0.022 - (1 - Math.cos(a)) * 0.115, -0.012 + Math.sin(a) * 0.169 * 0.8);
          put(tube([o, o.clone().add(V(q * 0.012, -l * 0.5, 0)), o.clone().add(V(q * 0.01, -l, 0))], (t) => 0.0085 * (1 - 0.85 * t * t), 5, 3), { m: 6, w: w(2), fold: 0, stiff: 1 });
        }
      });
      // ---- θώρακας με ρωγμές, κόκκινη ταινία, τρία παγωμένα παράσημα ----
      const chest = (a, y, r) => {
        const k = smooth(1.06, 1.2, y);
        return V(Math.sin(a) * (lerp(0.186, 0.212, k) + r), y, -0.012 + Math.cos(a) * (lerp(0.165, 0.186, k) + r) + 0.018 * Math.exp(-((a / 0.2) ** 2)) * k);
      };
      put(surf((u, v) => { const a = (u - 0.5) * 2.9; return chest(a, lerp(1.045 - 0.05 * Math.exp(-((a / 0.45) ** 2)), 1.43, v), 0.004); }, 24, 9), { m: 2, w: TORSO, t: (x, y, z, u, v) => g2(u, 0.5, 0.03) * 0.8 + (v < 0.06 || u < 0.03 || u > 0.97 ? 0.8 : 0), g: (x, y, z, u, v) => 0.95 * smooth(0.02, 0.2, u) * smooth(0.98, 0.8, u) });
      put(surf((u, v) => { const a = lerp(1.35, TAU - 1.35, u); return chest(a, lerp(1.03, 1.43, v), 0.002); }, 18, 5), { m: 0, w: TORSO });
      put(surf((u, v) => { const a = lerp(0.95, -1.25, u), y = lerp(1.42, 1.08, u) + (v - 0.5) * 0.062; return chest(a, y, 0.012 + 0.003 * Math.sin(v * PI)); }, 16, 2), { m: 1, w: TORSO });
      [[-0.052, 1.265, 0], [-0.105, 1.255, 1], [0.128, 1.20, 2]].forEach(([x, y, i]) => {
        const a = Math.asin(x / 0.215), o = chest(a, y, 0.02);
        put(surf((u, v) => chest(a + (u - 0.5) * 0.13, y + 0.052 - v * 0.045, 0.013), 1, 2), { m: 1, w: TORSO });
        const st_ = []; for (let k = 0; k < 8; k++) st_.push(V(Math.sin((k / 8) * TAU) * (k % 2 ? 0.011 : 0.025), Math.cos((k / 8) * TAU) * (k % 2 ? 0.011 : 0.025), 0));
        const gm = surf((u, v) => { const k = Math.round(u * 8) % 8, p = st_[k].clone().multiplyScalar(v < 0.4 ? 0 : v < 0.8 ? 1 : 0.95); return V(o.x + p.x, o.y + p.y, o.z + (v < 0.4 ? 0.007 : v < 0.8 ? 0 : -0.006)); }, 8, 2, true);
        put(flat(gm), { m: i === 1 ? 2 : 5, w: TORSO, t: 0.4, fold: 0 });
      });
      // ---- ζώνη ----
      put(surf((u, v) => { const a = u * TAU, y = 1.085 - v * 0.062; return V(Math.sin(a) * (0.202 + 0.004 * Math.sin(v * PI)), y, -0.012 + Math.cos(a) * (0.182 + 0.004 * Math.sin(v * PI))); }, 32, 3, true), { m: 4, w: () => [["pelvis", 0.6], ["spine_01", 0.4]], t: (x, y, z, u, v) => (v < 0.1 || v > 0.9 ? 0.8 : 0) });
      put(flat(tube([V(0, 1.054, 0.168), V(0, 1.054, 0.188)], () => 0.043, 8, 1)), { m: 2, w: "pelvis", t: 0.5 });
      put(flat(ball(0.036, 0, 1.054, 0.189, 1, 1, 0.3, 8)), { m: 5, w: "pelvis", t: 0.2 });
      // ---- χλαίνη: η φόδρα ολόκληρη, και έξω της δέκα κομμάτια σπασμένα από τον παγετό ----
      const skirt = (a, v, r) => { // a από μπροστά, v 0 μέση, 1 ποδόγυρος
        const y = lerp(1.06, 0.2, v), k = smooth(0, 1, v),
          f = 1 + 0.10 * v * (0.6 * Math.sin(6 * a + 1) + 0.4 * Math.sin(13 * a + v * 2));
        return V(Math.sin(a) * (lerp(0.19, 0.365, k) * f + r), y, -0.014 + Math.cos(a) * (lerp(0.17, 0.35, k) * f + r) - 0.02 * v);
      };
      const lw = LEGS(1.04, 0.76, 0.88), OP = (v) => 0.1 + 0.42 * v * v;
      put(surf((u, v) => skirt(lerp(OP(v), TAU - OP(v), u), v * 0.97, -0.014), 40, 9), { m: 1, w: lw, s: (x, y) => 0.5 * smooth(0.8, 0.2, y) });
      const n = 11;
      for (let i = 0; i < n; i++) {
        const cut = 0.4 + 0.3 * rnd(), jag = [rnd(), rnd(), rnd(), rnd(), rnd()], e0 = 0.05 + 0.13 * rnd(), e1 = 0.05 + 0.13 * rnd();
        put(surf((u, v) => {
          const g = smooth(cut * 0.55, 1, v), z = (Math.floor(v * 10) % 2 ? 1 : -1) * 0.03 * g,
            uu = lerp(e0 * g + (i ? 0 : 0) + z, 1 - e1 * g + z, u),
            t = (i + uu) / n, end = 1 + 0.16 * (jag[Math.round(u * 4)] - 0.35);
          return skirt(lerp(OP(v), TAU - OP(v), t), v * end, 0.004 + 0.012 * g * (i % 2 ? 1 : 0.2));
        }, 4, 10), { m: 0, w: lw, s: (x, y) => 0.5 * smooth(0.8, 0.2, y), t: (x, y, z, u, v) => smooth(0.75, 1, v) + (u < 0.05 || u > 0.95 ? 0.7 * smooth(cut * 0.55, 0.9, v) : 0) });
      }
      // ---- κάπα: δύο ουρές, και στη ράχη η μεγάλη ρωγμή που φέγγει ----
      const cape = (x, v) => {
        const y = lerp(1.47, 0.13, v), k = Math.pow(v, 0.8), hw = lerp(0.23, 0.35, k);
        return V(x * hw + 0.012 * Math.sin(v * 9 + x * 4) * v, y, lerp(-0.225, -0.44, k) + 0.09 * Math.pow(Math.abs(x), 2.4) * (0.6 + v) + 0.022 * v * Math.sin(x * 11 + v * 2) + 0.012 * Math.sin(x * 23));
      };
      [-1, 1].forEach((q) => {
        const j = Array.from({ length: 11 }, rnd);
        for (const lay of [0, 1]) put(surf((u, v) => {
          const g = smooth(0.5, 1, v), inn = 0.012 * smooth(0.1, 0.4, v) * (1 + Math.sin(v * 38) * 0.5) + 0.34 * g, L = 1 - 0.17 * j[Math.round(u * 10)] * (1 - lay * 0.1) - 0.05 * lay,
            p = cape(q * lerp(inn, 1, u), v * L);
          if (lay) p.z += 0.013;
          return p;
        }, 10, 13), { m: lay ? 1 : 0, w: BACK(0.35), s: (x, y) => smooth(1.25, 0.2, y), t: (x, y, z, u, v) => (lay ? 0 : smooth(0.82, 1, v) + (u < 0.05 ? 0.5 * smooth(0.45, 0.8, v) : 0)), g: (x, y, z, u, v) => (lay ? 0 : g2(u, 0, 0.34) * smooth(0.02, 0.16, v) * smooth(0.8, 0.5, v)) });
      });
      // ---- χέρια: μανίκια της χλαίνης, σιδερένια περικάρπια, δερμάτινα γάντια ----
      const ax = (x) => Math.abs(x) / wideOf(C);
      part(C.coat, { m: 0, t: 0 }, (x) => ax(x) > 0.17);
      part(C.hands, { m: 4, out: 0.0025, fold: 0.6 }, (x) => Math.abs(x) > C.J.hand_l.x - 0.03);
      both((s, q) => {
        const L = limb("lowerarm" + s, "hand" + s), w = "lowerarm" + s;
        put(surf((u, v) => L(lerp(0.2, 1.0, v), u * TAU, (lerp(0.069, 0.047, Math.pow(v, 0.7)) + 0.012 * g2(v, 0, 0.12) + 0.006 * g2(v, 1, 0.1) + 0.0035 * Math.max(0, Math.sin(v * 21))) * C.tall), 14, 12, true), { m: 2, w, raw: 1, t: (x, y, z, u, v) => (v < 0.05 || v > 0.95 ? 1 : 0.2 * Math.max(0, Math.sin(v * 21))) });
        // αγκώνας: λεπίδα που κοιτά πίσω
        const e = L(0.06, PI, 0.055 * C.tall);
        put(flat(tube([L(0.2, PI, 0.055 * C.tall), e, L(-0.1, PI, 0.13 * C.tall)], (t) => 0.034 * Math.pow(1 - t, 0.8), 4, 4, 0.5)), { m: 2, w, raw: 1, t: 0.5 });
      });
      // ---- πόδια ----
      part(C.pants, { m: 4, fold: 0.8 }, (x, y) => y < 0.75 && y > 0.3);
      both((s) => {
        foot(s, 4);
        const L = limb("calf" + s, "foot" + s), k = C.tall * (C.lady ? 0.92 : 1);
        // σιδερένια πέλματα: τέσσερις πλάκες πάνω στη μπότα
        const F = J["foot" + s], Bl = J["ball" + s];
        for (let i = 0; i < 4; i++) put(surf((u, v) => { const a = (u - 0.5) * 2.9, t = (i + v * 1.25) / 4, z = lerp(F.z + 0.03, Bl.z + 0.075, t), hh = lerp(0.118, 0.047, Math.pow(t, 0.8)); return V(F.x + Math.sin(a) * lerp(0.056, 0.05, t) * k, 0.012 + Math.max(0, Math.cos(a)) * (hh + 0.007 - i * 0.001) * k, z); }, 8, 2), { m: 2, w: i > 2 ? "ball" + s : "foot" + s, raw: 1, t: (x, y, z, u, v) => (v > 0.9 ? 1 : 0) });
        put(surf((u, v) => L(lerp(-0.1, 0.92, v), (u - 0.5) * 3.5, (lerp(0.074, 0.061, v) + 0.016 * g2(v, 0.06, 0.1) + 0.008 * g2(u, 0.5, 0.08) + 0.01 * g2(v, 0.33, 0.14)) * k), 10, 10), { m: 2, w: "calf" + s, raw: 1, t: (x, y, z, u, v) => (v < 0.05 || v > 0.95 ? 1 : g2(u, 0.5, 0.05) * 0.8) });
      });
    },
  };
  const wideOf = (C) => C.J.upperarm_l.x / 0.226;

  // ======================================================================================================================
  // Ο Κούφιος, που μεταφέρει τους νεκρούς: κάτω από τον μαύρο μανδύα δεν υπάρχει σώμα, μόνο πλευρά, ράχη και ένα αμυδρό
  // φως τάφου. Για πρόσωπο έχει ένα ασημένιο καπάκι φέρετρου που μαύρισε, στη ζώνη του κρέμονται οι οβολοί τους, και στην πλάτη δύο
  // διπλωμένες φτερούγες από κόκαλο και σάβανο. Χωρίς κουκούλα, δρεπάνι, αλυσίδες και κρανία: αυτά είναι του Θανάτου.
  // ======================================================================================================================
  LOOKS.shade = {
    seed: 41,
    rim: [0.17, 0.175, 0.24],
    eye: [0x8ff0c0, 0.048, 1.755, 0.108, 0.105],
    // 0 μαύρο ύφασμα, 1 σάβανο, 2 κόκαλο, 3 ασήμι, 4 οβολοί, 5 πανί της φτερούγας, 6 σκοτάδι, 7 φως
    mats: [[0x1d1a24, 0x0d0c12, .93, 0, 1.1], [0x4d4a42, 0x292824, .95, 0, 1.3], [0x9c8d6e, 0x5c4d39, .66, 0, 1.6], [0xa4a7a8, 0x5f5b66, .34, .5, .9], [0x5b6256, 0x4e3f26, .5, .5, .8], [0x2c2833, 0x131118, .92, 0, .9], [0, 0, 1], [0, 0, 1]],
    glsl:
      "float cl=step(i_,.5)+step(4.5,i_)*step(i_,5.5),bo=step(1.5,i_)*step(i_,2.5),si=step(2.5,i_)*step(i_,4.5),li=step(.5,i_)*step(i_,1.5);rK=1.-.7*(cl+li);" +
      // ύφασμα: ξεφτισμένες, πιο ανοιχτές άκρες, υφάδι που φαίνεται, χώμα χαμηλά
      "float we=(.5+.5*sin((p.x+p.z*.6)*900.+b*5.))*fa,s1=lkN(p*vec3(85.,22.,85.));c=mix(c,vec3(.066,.060,.073)*(.4+.9*b),cl*smoothstep(.35,1.,tp+(b-.5)*.5)*.8);c*=1.-(.35*we)*(cl+li);c*=mix(1.,.55+.9*s1,cl+li);" +
      "c=mix(c,vec3(.040,.034,.026)*(.4+b),(cl+li)*smoothstep(.62,.04,p.y+(a-.5)*.25+(s1-.5)*.35)*.75);" +
      // κόκαλο: λεκέδες, ρωγμές, μαύρο στις κοιλότητες
      "float k=bo>.5?lkC(p*vec3(30.,13.,30.),.09):0.;c=mix(c,vec3(.075,.048,.024),bo*smoothstep(.45,.75,a)*.65);c*=1.-.75*k;c=mix(c,vec3(.05,.085,.055)*(.4+b),bo*smoothstep(.6,.8,b)*.4);" +
      // ασήμι: μαυρίλα με καφέ και μωβ ανταύγεια, πράσινη σκουριά στις ακμές, γδαρμένες κορυφές
      "float ta=smoothstep(.34,.66,a*.65+b*.35);c=mix(c,mix(vec3(.030,.022,.026),vec3(.050,.040,.070),b),si*ta*.72);ro=mix(ro,.62,si*ta);c=mix(c,vec3(.050,.115,.085)*(.5+b),si*smoothstep(.62,.8,lkN(p*22.+5.))*.75);me*=1.-.5*si*smoothstep(.62,.8,lkN(p*22.+5.));c+=si*vec3(.20,.20,.21)*tp*smoothstep(.4,.7,b);" +
      // το φως του: ανάσα αργή, δυνατό μόνο μέσα στο στήθος
      "float br=.9+.1*sin(uT*.8);c=mix(c,vec3(0.),step(5.5,i_));vec3 gv=mix(vec3(.10,.42,.27),vec3(.24,.16,.46),smoothstep(1.28,1.02,p.y));" +
      "e=gv*gw*br*mix(1.,.25+b,step(i_,5.5))+step(6.5,i_)*vec3(.22,.95,.60)*tp*br*(.35+.65*clamp(dot(normal,normalize(vViewPosition)),0.,1.))+vec3(.018,.015,.028)*fr;",
    make({ put, part, limb, foot, rags, rnd, J, C, both }) {
      const H = "Head",
        smooth = (a, b, v) => sm(a, b, v);
      // ---- προσωπείο: ένα καπάκι φέρετρου από ασήμι, με καρφιά γύρω γύρω, κούφια μάτια και τον οβολό στη θέση του στόματος ----
      put(ball(0.082, 0, 1.70, -0.02, 0.95, 1.35, 0.95, 12), { m: 6, w: H, fold: 0 });
      // μισό πλάτος στο ύψος v: στενό πηγούνι, πλατύ στους κροτάφους, κομμένη κορυφή
      const hw = (v) => (v < 0.66 ? lerp(0.040, 0.122, Math.pow(v / 0.66, 0.92)) : lerp(0.122, 0.070, (v - 0.66) / 0.34)),
        lid = (x, v, o) => { // x -1 ως 1
          const A = Math.abs(x), w = hw(v), y = lerp(1.468, 1.955, v),
            eye = -0.022 * g2(A, 0.42, 0.17) * g2(v, 0.60 + 0.05 * (A - 0.42), 0.075),
            rim = 0.007 * smooth(0.84, 0.92, A),
            z = 0.128 - 0.048 * Math.pow(A, 1.5) + 0.016 * Math.exp(-((x / 0.10) ** 2)) - 0.10 * (v - 0.58) * (v - 0.58) - 0.035 * smooth(0.2, 0, v) - 0.012 * smooth(0.78, 1, v);
          return V(x * w, y, z + eye + rim + (o || 0));
        },
        split = (v) => 0.60 + 0.10 * Math.sin(v * 27) + 0.05 * Math.sin(v * 71) - 0.5 * (1 - v); // μια ρωγμή από την κορυφή, μέσα από το αριστερό μάτι
      put(surf((u, v) => lid(lerp(-1, split(v) - 0.03, u), v), 22, 26), { m: 3, w: H, t: (x, y, z, u, v) => { const q = lerp(-1, split(v), u); return 0.8 * g2(q, 0, 0.07) + (q < -0.86 ? 0.9 : 0) + (v < 0.03 || v > 0.97 ? 0.9 : 0); } });
      put(surf((u, v) => lid(lerp(split(v) + 0.03, 1, u), v, -0.004), 10, 26), { m: 3, w: H, t: (x, y, z, u, v) => (u < 0.08 || u > 0.8 ? 0.8 : 0) });
      // το πάχος του καπακιού γυρίζει προς τα πίσω
      put(surf((u, v) => { const t = u * 2 - 1, k = Math.min(1, Math.abs(t) * 1.0), a = t < 0 ? -1 : 1, vv = 1 - k, p = lid(a, vv, 0); p.z -= v * 0.052; p.x *= 1 - 0.10 * v; return p; }, 40, 2), { m: 3, w: H, t: (x, y, z, u, v) => (v < 0.1 ? 0.8 : 0) });
      put(surf((u, v) => { const p = lid(u * 2 - 1, 1, 0); p.z -= v * 0.05; return p; }, 8, 1), { m: 3, w: H });
      for (let i = 0; i < 7; i++) both((s, q) => { const v = 0.08 + i * 0.145, p = lid(q * 0.9, v, 0.003); put(ball(0.0062, p.x, p.y, p.z, 1, 1, 0.7, 6), { m: 4, w: H, t: 0.6, fold: 0 }); });
      both((s, q) => {
        // σταγόνες που γέρνουν προς τη μέση και τρέχουν προς τα κάτω
        const eye = (w, h0, h1, o) => surf((u, v) => { const t = v * 2 - 1, y = t > 0 ? t * h1 : t * h0, k = Math.sqrt(Math.max(0, 1 - t * t)) * (t < 0 ? 1 + 0.75 * t : 1); return lid(q * (0.41 + 0.11 * t + (u - 0.5) * 2 * w * k), 0.605 + y, o); }, 6, 9);
        put(eye(0.19, 0.17, 0.052, 0.0075), { m: 6, w: H, fold: 0 });
        put(eye(0.075, 0.05, 0.022, 0.0105), { m: 7, w: H, t: (x, y, z, u, v) => 1.1 * Math.sin(v * PI) * Math.sin(u * PI), fold: 0 });
      });
      const coin = (o, d, r, w, more) => {
        const g = new THREE.CylinderGeometry(r, r, 0.0028, 9).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()))).translate(o.x, o.y, o.z);
        put(g, Object.assign({ m: 4, w, t: 0.12, fold: 0 }, more));
      };
      { const p = lid(0, 0.215, 0.006); coin(p, V(0, 0.08, 1), 0.0235, H, { m: 4, t: 0.5 }); coin(p.clone().add(V(0, 0, 0.003)), V(0, 0.08, 1), 0.016, H, { m: 4, t: 0.1 }); }
      // ---- πέπλο: κρέμεται πίσω από το καπάκι ως τη μέση της πλάτης, κουρελιασμένο ----
      const veil = (u, v) => {
        const a = lerp(-1.75, 1.75, u), c = Math.cos(a), k = smooth(0, 0.3, v), top = v < 0.3 ? 1.93 - 0.02 * v : 1.924, w = lerp(0.082, 0.118, k) * (1 + 0.35 * smooth(0.45, 0.8, v)),
          y = lerp(top - 0.02 * Math.abs(Math.sin(a)), 1.12, Math.pow(v, 1.25)), f = 1 + 0.07 * k * Math.sin(a * 11 + 1);
        return V(Math.sin(a) * w * f, y, 0.055 - Math.max(-0.2, c) * (lerp(0.03, 0.175, Math.pow(k, 0.7)) + 0.085 * smooth(0.45, 0.75, v)) * f);
      };
      const vw = (x, y) => { const k = smooth(1.46, 1.66, y); return [[H, k], ["spine_03", 1 - k]]; };
      rags(veil, 13, 11, { from: 0.5, len: [0.6, 1.1], thin: 0.85, cols: 3, lift: 0.014 }, { m: 0, w: vw, s: (x, y) => 0.45 * smooth(1.62, 1.2, y) });
      put(surf((u, v) => veil(u, v * 0.62).multiply(V(0.96, 1, 0.97)), 20, 8), { m: 0, w: vw });
      put(surf((u, v) => { const p = lid(u * 2 - 1, 1, -0.04), b = veil(lerp(0.12, 0.88, u), 0.05); return p.lerp(b, v).add(V(0, 0.014 * Math.sin(v * PI), 0)); }, 10, 3), { m: 0, w: H });
      // ---- ράχη και πλευρά: ο κορμός είναι άδειος ----
      const spZ = (y) => lerp(-0.055, -0.085, smooth(1.05, 1.3, y)) + 0.035 * smooth(1.38, 1.55, y);
      for (let i = 0; i < 13; i++) {
        const y = 1.0 + i * 0.044, z = spZ(y), k = 1 - 0.022 * i;
        put(ball(0.024 * k, 0, y, z, 1.15, 0.72, 1, 8), { m: 2, w: TORSO, g: 0.10 * smooth(1.0, 1.2, y) });
        put(tube([V(0, y, z - 0.01), V(0, y - 0.014, z - 0.052)], (t) => 0.009 * (1 - 0.6 * t), 4, 1), { m: 2, w: TORSO });
        if (i < 6) both((s, q) => put(tube([V(0, y, z), V(q * 0.045, y + 0.006, z - 0.008)], (t) => 0.0075 * (1 - 0.5 * t), 4, 1), { m: 2, w: TORSO }));
      }
      const RIB = [[1.475, 0.098, 0.075], [1.435, 0.132, 0.098], [1.393, 0.152, 0.115], [1.35, 0.163, 0.125], [1.306, 0.166, 0.128], [1.262, 0.16, 0.122], [1.218, 0.146, 0.1]];
      RIB.forEach(([y, rx, rz], i) => both((s, q) => {
        const stop = i > 4 ? 0.42 + (i - 5) * 0.34 : i === 3 && q < 0 ? 0.9 : 0.1, P = [];
        for (let k = 0; k <= 8; k++) { const a = lerp(PI - 0.08, stop, k / 8); P.push(V(q * Math.sin(a) * rx, y + 0.012 * Math.sin(k / 8 * PI) - 0.052 * smooth(0.15, 0.9, k / 8), lerp(spZ(y), -0.012, smooth(0, 0.3, k / 8)) + Math.cos(a) * (rz + 0.005) * (k ? smooth(0, 0.3, k / 8) : 0))); }
        put(tube(P, (t) => 0.0098 * (1 - 0.22 * t) * (1 + 0.1 * Math.sin(t * 30 + i)), 6, 17, 1.5), { m: 2, w: TORSO, g: (x, y, z) => 0.24 * smooth(0.17, 0.05, Math.hypot(x, z + 0.01)) });
      }));
      put(surf((u, v) => { const a = (u - 0.5) * 2, w = lerp(0.027, 0.014, v) + 0.008 * g2(v, 0.12, 0.1); return V(a * w, lerp(1.445, 1.27, v), 0.098 + 0.02 * Math.sin(v * 2.4) + 0.009 * (1 - a * a)); }, 4, 9), { m: 2, w: TORSO, t: 0.2 });
      // φως τάφου: μια σταγόνα που αιωρείται μέσα στα πλευρά
      put(surf((u, v) => { const a = u * TAU, r = 0.036 * Math.pow(Math.sin(v * PI), 0.8) * (1 - 0.35 * v); return V(Math.sin(a) * r, lerp(1.27, 1.42, v), -0.005 + Math.cos(a) * r); }, 10, 9, true), { m: 7, w: TORSO, t: (x, y, z, u, v) => 0.28 * Math.sin(v * PI) * (1.2 - v), fold: 0 });
      // κλείδες
      both((s, q) => put(tube([V(q * 0.018, 1.468, 0.092), V(q * 0.09, 1.488, 0.088), V(q * 0.185, 1.50, 0.03)], (t) => 0.0105 * (1 + 0.3 * Math.cos(t * TAU)), 6, 8), { m: 2, w: "spine_03" }));
      // ---- ασημένιο περιλαίμιο ----
      for (let r = 0; r < 3; r++) put(surf((u, v) => { const a = lerp(-2.6, 2.6, u), k = r * 0.028 + v * 0.031; return V(Math.sin(a) * (0.076 + k * 0.95), 1.545 - k * 0.72 - 0.018 * Math.max(0, Math.cos(a)) * (1 + r * 0.6), 0.006 + Math.cos(a) * (0.082 + k * 0.8) + 0.004 * (2 - r)); }, 26, 2), { m: 3, w: () => [["neck_01", 0.45], ["spine_03", 0.55]], t: (x, y, z, u, v) => (v > 0.9 ? 1 : 0) });
      // ---- μανδύας στους ώμους, ανοιχτός μπροστά ----
      const man = (u, v) => {
        const a = lerp(0.78, TAU - 0.78, u), q = [[1.548, 0.105, 0.105], [1.525, 0.2, 0.15], [1.47, 0.29, 0.185], [1.36, 0.335, 0.215], [1.2, 0.352, 0.232], [1.02, 0.36, 0.24]],
          i = Math.min(4, Math.floor(v * 5)), t = v * 5 - i, m = (j) => lerp(q[i][j], q[Math.min(5, i + 1)][j], t), f = 1 + 0.07 * smooth(0.2, 1, v) * Math.sin(a * 13);
        return V(Math.sin(a) * m(1) * f, m(0), -0.03 + Math.cos(a) * m(2) * f);
      };
      rags(man, 17, 10, { from: 0.42, len: [0.62, 1], thin: 0.8, cols: 3, lift: 0.016 }, { m: 0, w: ARMS(0.62), s: (x, y) => 0.5 * smooth(1.4, 1.05, y) });
      put(surf((u, v) => man(u, v * 0.55).multiply(V(0.965, 1, 0.965)), 36, 6), { m: 0, w: ARMS(0.62) });
      // ---- ρόμπα από τη λεκάνη: σάβανα τυλιγμένα, και από πάνω μαύρες λωρίδες ----
      const sk = (a, v, r) => { const y = lerp(1.055, 0.03, v), k = smooth(0, 1, v), f = 1 + 0.08 * v * (Math.sin(7 * a + 2) + 0.6 * Math.sin(15 * a)); return V(Math.sin(a) * (lerp(0.15, 0.285, Math.pow(v, 1.15)) * f + r), y, -0.02 + Math.cos(a) * (lerp(0.128, 0.285, Math.pow(v, 1.15)) * f + r) - 0.03 * v); },
        lw = LEGS(1.03, 0.72, 0.84), sw = (x, y) => 0.55 * smooth(0.8, 0.05, y);
      rags((u, v) => sk(u * TAU + 0.1, v, -0.014), 14, 9, { from: 0.55, len: [0.78, 0.97], thin: 0.5, lift: 0.006 }, { m: 0, w: lw, s: sw });
      rags((u, v) => sk(u * TAU, v, 0.004), 19, 11, { from: 0.3, len: [0.66, 1.03], thin: 0.85, lift: 0.024 }, { m: 0, w: lw, s: sw });
      for (const [a, w, l] of [[0.05, 0.34, 0.84], [-0.62, 0.2, 0.5], [0.72, 0.18, 0.62], [1.7, 0.24, 0.55], [-1.65, 0.22, 0.7], [2.75, 0.3, 0.8], [-2.6, 0.2, 0.5]]) rags((u, v) => sk(a + (u - 0.5) * w * (1 - 0.35 * v), 0.02 + v * l, 0.016), 2, 9, { from: 0.25, len: [0.7, 1], thin: 0.75, lift: 0.01 }, { m: 1, w: lw, s: sw });
      for (let i = 0; i < 4; i++) put(surf((u, v) => { const a = u * TAU, y = 1.09 - i * 0.027 + 0.018 * Math.sin(a + i * 2.1) - v * 0.036; return V(Math.sin(a) * (0.145 + 0.007 * i + 0.004 * Math.sin(v * PI)), y, -0.022 + Math.cos(a) * (0.122 + 0.008 * i + 0.004 * Math.sin(v * PI))); }, 24, 2, true), { m: 1, w: () => [["pelvis", 0.8], ["spine_01", 0.2]] });
      // ορμαθοί με οβολούς στη ζώνη
      [[0.42, 7], [0.62, 5], [-0.5, 6], [2.5, 6], [-2.35, 7]].forEach(([a, n]) => { for (let i = 0; i < n; i++) { const p = sk(a + 0.02 * Math.sin(i * 2), 0.05 + i * 0.026, 0.03); coin(p, V(Math.sin(a) + 0.3 * Math.sin(i * 5), 0.15, Math.cos(a)), 0.0165, lw, { s: 0.02 * i }); } });
      // ---- φτερούγες: διπλωμένες πίσω, κόκαλο και πανί ----
      both((s, q) => {
        const root = V(q * 0.075, 1.40, -0.12), el = V(q * 0.2, 1.24, -0.235), wr = V(q * 0.315, 1.70, -0.265),
          tip = [V(q * 0.50, 0.60, -0.40), V(q * 0.385, 0.42, -0.47), V(q * 0.255, 0.50, -0.46), V(q * 0.125, 0.74, -0.37)],
          bend = [V(q * 0.50, 1.26, -0.31), V(q * 0.415, 1.16, -0.38), V(q * 0.30, 1.12, -0.38), V(q * 0.185, 1.12, -0.33)],
          // όσο πιο μακριά από τη ρίζα, τόσο λιγότερο ακολουθούν το στήθος: στο σκύψιμο μένουν πίσω του, δεν πέφτουν πάνω από το κεφάλι
          W = (x, y, z) => { const n = 1 - smooth(0.05, 0.2, Math.hypot(Math.abs(x) - 0.075, y - 1.4, z + 0.12)), k = smooth(0.9, 1.35, y) * (1 - n); return [["spine_03", n + 0.3 * k], ["spine_01", 0.35 * k + 0.25 * (1 - n - k)], ["pelvis", 0.35 * k + 0.75 * (1 - n - k)]]; },
          bz = (i, t) => { const k = 1 - t; return wr.clone().multiplyScalar(k * k).addScaledVector(bend[i], 2 * k * t).addScaledVector(tip[i], t * t); };
        put(tube([root, V(q * 0.14, 1.29, -0.19), el], (t) => 0.017 * (1 + 0.35 * Math.abs(2 * t - 1)), 7, 8), { m: 2, w: W });
        put(tube([el, V(q * 0.255, 1.47, -0.265), wr], (t) => 0.014 * (1 + 0.45 * Math.pow(Math.abs(2 * t - 1), 2)), 7, 9), { m: 2, w: W });
        put(ball(0.022, el.x, el.y, el.z), { m: 2, w: W });
        put(ball(0.021, wr.x, wr.y, wr.z), { m: 2, w: W });
        // νύχι στην κορυφή, ασημωμένο
        put(tube([wr, wr.clone().add(V(q * 0.012, 0.075, 0.0)), wr.clone().add(V(q * -0.02, 0.135, 0.045))], (t) => 0.0135 * (1 - 0.92 * t), 6, 7), { m: 3, w: W, t: 0.3 });
        tip.forEach((_, i) => put(tube([0, 0.25, 0.5, 0.75, 1].map((t) => bz(i, t)), (t) => 0.0105 * (1 - 0.75 * t) * (1 + 0.5 * g2(t, 0.34, 0.035) + 0.5 * g2(t, 0.68, 0.03)), 6, 18), { m: 2, w: W, s: (x, y) => 0.35 * smooth(1.2, 0.5, y) }));
        // πανί ανάμεσα στα δάχτυλα: τεντωμένο ψηλά, κουρέλια χαμηλά, κρεμασμένο λίγο προς τα μέσα
        for (let i = 0; i < 4; i++) {
          const A = (t) => bz(i, t), B = i < 3 ? (t) => bz(i + 1, t) : (t) => V(q * lerp(0.2, 0.05, smooth(0, 0.35, t)), lerp(1.24, 0.85, t), lerp(-0.235, -0.27, t)).lerp(wr, Math.pow(1 - t, 6));
          rags((u, v) => { const t = Math.min(1.12, v), p = A(t).lerp(B(t), u); p.z += 0.055 * Math.sin(Math.min(1, u) * PI) * smooth(0, 0.4, t); p.y -= 0.06 * Math.sin(u * PI) * t; return p; }, i === 3 ? 4 : 3, 11, { from: 0.5, len: [0.72, 1.1], thin: 0.72, cols: 2, lift: 0.01, cup: 0.008 }, { m: 5, w: W, s: (x, y) => 0.5 * smooth(1.35, 0.5, y) });
        }
      });
      // ---- χέρια: μανίκι ως τον αγκώνα που ξεφτίζει, κόκαλα, ασημένιες δαχτυλήθρες ----
      const EX = J.lowerarm_l.x, WX = J.hand_l.x;
      part(C.coat, { m: 0 }, (x) => Math.abs(x) > J.upperarm_l.x * 0.8 && Math.abs(x) < EX + 0.07);
      both((s, q) => {
        const U = limb("upperarm" + s, "lowerarm" + s), L = limb("lowerarm" + s, "hand" + s), w = "lowerarm" + s, k = C.tall;
        rags((u, v) => L(lerp(0.02, 0.86, v), u * TAU, lerp(0.056, 0.068, v) * k), 8, 6, { from: 0.25, len: [0.5, 1], thin: 0.8 }, { m: 0, w, raw: 1 });
        for (let i = 0; i < 3; i++) put(surf((u, v) => U(0.62 + i * 0.12 + 0.05 * Math.sin(u * TAU + i) + v * 0.1, u * TAU, (0.062 + 0.004 * Math.sin(v * PI)) * k), 12, 2, true), { m: 1, w: "upperarm" + s, raw: 1 });
        put(tube([L(0.02, 0.4, 0.012), L(0.5, 0.7, 0.019), L(0.97, 0.3, 0.013)], (t) => 0.0125 * (1 + 0.5 * Math.pow(Math.abs(2 * t - 1), 3)) * k, 6, 9), { m: 2, w, raw: 1 });
        put(tube([L(0.0, 3.5, 0.014), L(0.5, 3.7, 0.018), L(0.96, 3.4, 0.014)], (t) => 0.0105 * (1 + 0.6 * Math.pow(Math.abs(2 * t - 1), 3)) * k, 6, 9), { m: 2, w, raw: 1 });
        // ασημένιο βραχιόλι
        put(surf((u, v) => L(0.86 + v * 0.1, u * TAU, (0.031 + 0.004 * Math.sin(v * PI)) * k), 14, 3, true), { m: 3, w, raw: 1, t: (x, y, z, u, v) => (v < 0.1 || v > 0.9 ? 1 : 0) });
        const hb = "hand" + s, hd = J[hb];
        put(ball(0.021 * k, hd.x + q * 0.018 * k, hd.y, hd.z, 1.35, 0.62, 1.25, 8), { m: 2, w: hb, raw: 1 });
        ["thumb", "index", "middle", "ring", "pinky"].forEach((f) => {
          const n = [1, 2, 3].map((i) => f + "_0" + i + s), P = n.map((b) => J[b]).concat(J[f + "_04_leaf" + s]);
          put(tube([hd.clone().lerp(P[0], 0.15), hd.clone().lerp(P[0], 0.6).add(V(0, 0.004, 0)), P[0]], (t) => 0.0072 * (1 + 0.35 * Math.pow(Math.abs(2 * t - 1), 2)) * k, 5, 5), { m: 2, w: f === "thumb" ? n[0] : hb, raw: 1, fold: 0 });
          for (let i = 0; i < 3; i++) {
            const a = P[i], b = i < 2 ? P[i + 1] : P[3].clone().add(P[3].clone().sub(P[2]).multiplyScalar(0.75));
            put(tube([a, b], (t) => (i < 2 ? 0.0066 * (1 + 0.4 * Math.pow(Math.abs(2 * t - 1), 2)) : 0.0085 * (1 - 0.88 * t)) * k, 5, i < 2 ? 3 : 3), { m: i < 2 ? 2 : 3, w: n[i], raw: 1, t: i < 2 ? 0 : 0.5, fold: 0 });
          }
        });
      });
      // ---- πόδια: τυλιγμένα σάβανα, φαίνονται μόνο όταν ανοίγει η ρόμπα ----
      part(C.pants, { m: 1 }, (x, y) => y < 0.8 && y > 0.12);
      both((s) => foot(s, 1));
    },
  };
})();
