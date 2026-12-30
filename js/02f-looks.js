// Οι έξι σκοτεινές εμφανίσεις των τεράτων: τα μεγάλα δώρα μετά το τέλος του δρόμου (js/33a-gifts.js).
//
// Κανένα καινούργιο αρχείο δεν κατεβαίνει. Κάθε εμφάνιση είναι το ίδιο σχήμα του τέρατος (js/02e-monsters.js) με δικό
// της κομμάτι σκίασης, και ένα δεύτερο σχήμα από λίγα πρόσθετα (κέρατα, παγοκρύσταλλοι, στεφάνι) που γεννιέται εδώ με
// πράξεις και δένεται στα ίδια κόκαλα: μία εντολή σχεδίασης παραπάνω. Τις φορά μόνο ο παίκτης. Οι εχθροί μένουν όπως είναι.
//
//   glsl   τρέχει σε κάθε σημείο: p θέση στο σώμα (μέτρα, στάση Τ), n κατεύθυνση, c χρώμα, L φωτεινότητα του αρχικού,
//          ro τραχύτητα, me μέταλλο, e φως που βγάζει, fr πόσο λοξά το κοιτάς, uT χρόνος
//   mats   (αν υπάρχει) δύο χρώματα, τραχύτητα και μέταλλο για κάθε υλικό του σώματος (_PART μέσα στο .glb, tools/colour):
//          το glsl βρίσκει τα A και B του υλικού, vMt (x τραχύτητα, y μέταλλο, z αριθμός υλικού) και R, το ανάγλυφο γύρω στο 1
//   eye    χρώμα και μέγεθος των ματιών
//   more   (K) πρόσθετα σχήματα
const LOOKS = {};
(function () {
  const T = { value: 0 },
    DARK = { value: 0 }, // 1: μαύρη σιλουέτα με μάτια, στη βιτρίνα, όσο η εμφάνιση δεν έχει κερδηθεί
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    UP = V(0, 1, 0);
  const NOISE =
    "float lkH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}" +
    "float lkN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(lkH(i),lkH(i+vec3(1,0,0)),f.x),mix(lkH(i+vec3(0,1,0)),lkH(i+vec3(1,1,0)),f.x),f.y),mix(mix(lkH(i+vec3(0,0,1)),lkH(i+vec3(1,0,1)),f.x),mix(lkH(i+vec3(0,1,1)),lkH(i+vec3(1,1,1)),f.x),f.y),f.z);}" +
    // λεπτή γραμμή εκεί όπου δύο θόρυβοι περνούν από τη μέση: ρωγμές
    "float lkC(vec3 p,float w){float a=abs(lkN(p)-.5)+abs(lkN(p*2.1+7.)-.5)*.42;return 1.-smoothstep(w*.25,w,a);}\n";

  // Το υλικό μιας εμφάνισης: ό,τι κάνει το κανονικό, και το δικό της κομμάτι πριν φωτιστεί.
  const skin = (M, Q) => {
    const m = MON.finish(M.mat.clone(), Q.rim),
      f0 = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      f0(s, r);
      s.uniforms.uT = T;
      s.uniforms.uDark = DARK;
      s.vertexShader = "varying vec3 vLp;varying vec3 vLn;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp=position;vLn=normal;");
      if (Q.mats) {
        const lin = (h) => new THREE.Color(h).convertSRGBToLinear();
        s.uniforms.uMa = { value: Q.mats.map((q) => lin(q[0])) };
        s.uniforms.uMb = { value: Q.mats.map((q) => lin(q[1])) };
        s.uniforms.uMt = { value: Q.mats.map((q, i) => V(q[2], q[3] || 0, i)) };
        const K = "[" + Q.mats.length + "];",
          V4 = "varying vec3 vMa;varying vec3 vMb;varying vec3 vMt;varying float vMl;\n";
        s.vertexShader = "attribute vec4 _part;uniform vec3 uMa" + K + "uniform vec3 uMb" + K + "uniform vec3 uMt" + K + V4 + s.vertexShader.replace("vLn=normal;", "vLn=normal;int mt=int(_part.x+.5);vMa=uMa[mt];vMb=uMb[mt];vMt=uMt[mt];vMl=pow(_part.y/255.,2.2);");
        s.fragmentShader = V4 + s.fragmentShader; // mB: το χρώμα του υλικού με το ανάγλυφο της εικόνας
      }
      s.fragmentShader =
        "varying vec3 vLp;varying vec3 vLn;uniform float uT;uniform float uDark;\n" + NOISE +
        s.fragmentShader
          .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nvec3 lkE=vec3(0.);float lkO=0.;{vec3 p=vLp,n=normalize(vLn),c=diffuseColor.rgb,e=vec3(0.);float L=dot(c,vec3(.3,.59,.11)),ro=roughnessFactor,me=metalnessFactor,fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5),old=max(0.,texelRoughness.r-.08);" + (Q.mats ? "float i_=vMt.z,mv=lkN(p*vec3(9.,4.,9.))*.7+lkN(p*vec3(31.,13.,31.))*.3;vec3 mB=mix(vMa,vMb,smoothstep(.32,.7,mv))*pow(clamp(L/vMl,.2,3.5),.85)*(.45+.6*mv);" : "") + Q.glsl + "float lit=1.-uDark;diffuseColor.rgb=c*lit;roughnessFactor=mix(clamp(ro,.05,1.),1.,uDark);metalnessFactor=me*lit;lkE=e*lit;}")
          // ό,τι έφεγγε στο αρχικό φέγγει στο χρώμα της εμφάνισης (το βάζει το e)
          .replace("totalEmissiveRadiance += diffuseColor.rgb * max( 0.0, texelRoughness.r - 0.08 ) * 5.0;", "totalEmissiveRadiance += lkE;");
    };
    m.customProgramCacheKey = () => "look-" + Q.id;
    return m;
  };
  // τα πρόσθετα: χρώμα και φως γραμμένα πάνω στις κορυφές
  // bones: δεμένα σε σκελετό. Τα ίδια υλικά φορούν και τα μικρά δώρα (js/33a-gifts.js).
  const made = {};
  const trim = (LOOKS.trim = (bones) => {
    if (made[bones]) return made[bones];
    const extra = (made[bones] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1, skinning: !!bones, side: THREE.DoubleSide }));
    extra.onBeforeCompile = (s) => {
      s.uniforms.uDark = DARK;
      s.vertexShader = "attribute vec3 aGlow;varying vec3 vGl;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvGl=aGlow;");
      s.fragmentShader = "varying vec3 vGl;uniform float uDark;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", "diffuseColor.rgb*=1.-uDark;totalEmissiveRadiance+=vGl*(1.-uDark);\nfloat xF=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*xF*.5;");
    };
    extra.customProgramCacheKey = () => "look-more";
    return extra;
  });

  // ---- Εργαλεία για τα πρόσθετα ----
  // Όλα είναι σωλήνες που στενεύουν πάνω σε μια καμπύλη. K.tube(σημεία, [ακτίνα αρχής, τέλους], πλευρές, χρώματα, σε τι δένεται)
  function kit(M, B, names) {
    const G = M.geo,
      A = G.attributes,
      out = { p: [], c: [], g: [], i: [], w: [] },
      N = V(),
      wn = A.skinWeight.array instanceof Uint8Array ? 1 / 255 : 1;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) & 0xffff) / 0xffff,
      col = (h) => new THREE.Color(h).convertSRGBToLinear();
    const K = {
      rnd,
      at: (n) => B[n].getWorldPosition(V()),
      // look: { c: [χρώμα ρίζας, άκρης], g: [φως ρίζας, άκρης], k: πόσο φως, s: κομμάτια κατά μήκος, bump: ανωμαλίες, pow: πώς στενεύει }
      tube(pts, r, sides, Q, hold) {
        const crv = new THREE.CatmullRomCurve3(pts),
          S = Q.s || Math.max(2, pts.length * 2),
          ring = [],
          // στο κόκαλο ή στο σημείο της επιφάνειας απ' όπου φυτρώνει
          si = [0, 0, 0, 0],
          sw = [1, 0, 0, 0];
        if (typeof hold === "string") si[0] = names.indexOf(hold);
        else ["getX", "getY", "getZ", "getW"].forEach((q, j) => ((si[j] = A.skinIndex[q](hold)), (sw[j] = A.skinWeight[q](hold) * wn)));
        const c0 = col(Q.c[0]),
          c1 = col(Q.c[1] == null ? Q.c[0] : Q.c[1]),
          g0 = col(Q.g ? Q.g[0] : 0).multiplyScalar(Q.k || 1),
          g1 = col(Q.g ? (Q.g[1] == null ? Q.g[0] : Q.g[1]) : 0).multiplyScalar(Q.k || 1);
        let side = V();
        for (let i = 0; i <= S; i++) {
          const t = i / S,
            o = crv.getPoint(t),
            d = crv.getTangent(t);
          if (!i) side.crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP).normalize();
          else side.addScaledVector(d, -side.dot(d)).normalize();
          const up = V().crossVectors(d, side),
            R = Math.max(0.0004, (r[0] + (r[1] - r[0]) * Math.pow(t, Q.pow || 1)) * (Q.bump ? 1 + (rnd() - 0.5) * Q.bump : 1));
          ring.push(
            Array.from({ length: sides }, (_, k) => {
              const a = (k / sides) * Math.PI * 2;
              return o.clone().addScaledVector(side, Math.cos(a) * R * (Q.flat || 1)).addScaledVector(up, Math.sin(a) * R);
            }),
          );
          ring[i].c = c0.clone().lerp(c1, t);
          // band: δύο ακόμη χρώματα που μπλέκονται κατά μήκος (στρώσεις στο κέρατο, σκουριά στο σίδερο)
          if (Q.band) ring[i].c.lerp(col(Q.band[i % 2]), 0.55 * TONES.n3(i * 1.7, seed % 97, 3));
          ring[i].g = g0.clone().lerp(g1, Math.pow(t, Q.hot || 1)); // hot: ανάβει μόνο η άκρη
        }
        const put = (v, q) => {
          out.p.push(v.x, v.y, v.z);
          out.c.push(q.c.r, q.c.g, q.c.b);
          out.g.push(q.g.r, q.g.g, q.g.b);
          out.i.push(...si);
          out.w.push(...sw);
        };
        for (let i = 0; i < S; i++)
          for (let k = 0; k < sides; k++) {
            const a = ring[i],
              b = ring[i + 1],
              j = (k + 1) % sides;
            put(a[k], a), put(b[k], b), put(a[j], a);
            put(a[j], a), put(b[k], b), put(b[j], b);
          }
      },
      // σημεία της επιφάνειας που ικανοποιούν το test(θέση, κατεύθυνση), τουλάχιστον gap μέτρα μακριά το ένα από το άλλο
      spots(n, gap, test) {
        const L = [];
        for (let z = 0; z < 9000 && L.length < n; z++) {
          const i = Math.floor(rnd() * A.position.count),
            p = V(A.position.getX(i), A.position.getY(i), A.position.getZ(i));
          N.set(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)).normalize();
          if (test(p, N) && L.every((q) => q.p.distanceTo(p) > gap)) L.push({ i, p, n: N.clone() });
        }
        return L;
      },
    };
    K.out = out;
    return K;
  }
  // ένα σχήμα ανά εμφάνιση, μία φορά
  const grow = (M, Q, B, names) => {
    if (Q.geo) return Q.geo;
    const K = kit(M, B, names);
    Q.more(K);
    const g = new THREE.BufferGeometry(),
      o = K.out;
    g.setAttribute("position", new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(o.c, 3));
    g.setAttribute("aGlow", new THREE.Float32BufferAttribute(o.g, 3));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(o.i, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(o.w, 4));
    g.computeVertexNormals(); // χωρίς κοινές κορυφές: κοφτές έδρες
    g.userData.keep = true;
    return (Q.geo = g);
  };
  // kind: είδος του js/02e-monsters.js. Επιστρέφει { mat, mesh(δεμένο σε σκελετό), eye } ή τίποτα.
  LOOKS.get = (kind, M, B, names) => {
    const Q = LOOKS[kind];
    if (!Q) return null;
    Q.id = kind;
    Q.mat = Q.mat || skin(M, Q);
    const mesh = new THREE.SkinnedMesh(grow(M, Q, B, names), trim(true));
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.onBeforeRender = () => (T.value = (performance.now() / 1000) % 600);
    return { mat: Q.mat, mesh, eye: Q.eye };
  };

  LOOKS.dark = (on) => (DARK.value = on ? 1 : 0);
  LOOKS.env = { T, DARK, NOISE }; // τα ίδια ρολόγια για τις δύο εμφανίσεις του js/02h-mythic.js

  // ---- Ο παγωμένος Δήμιος ----
  LOOKS.demios = {
    rim: [0.12, 0.4, 0.7],
    eye: [0x9be8ff, 1.7],
    mats: [[0x3a4250, 0x202833, .5], [0x5a2f48, 0x2a2438, .4], [0x26344c, 0x1b2030, .4], [0x4c2c44, 0x28283e, .4], [0x6e8290, 0x4a4a68, .45], [0x33465a, 0x222c3e, .5], [0x2c3a52, 0x202436, .5], [0x5a6468, 0x3a444e, .8], [0x4a4440, 0x262b36, .45], [0x1a2230, 0x121826, .35], [0x6a7478, 0x3e4852, .8], [0x18202e, 0x10141e, .35], [0x5e6e7c, 0x4a3e3a, .35, .5], [0x7a7058, 0x3e5a5a, .35, .5]],
    glsl:
      "float v=lkN(p*7.)*.6+lkN(p*19.)*.4,up=smoothstep(-.1,.85,n.y+(v-.5)*.9),k=lkC(p*6.5,.09);" +
      "c=mix(vec3(.004,.014,.034),vec3(.025,.09,.17),clamp(L*1.8+v*.3,0.,1.));c=mix(c,mB*vec3(.55,.76,1.12),.62);" +
      "up*=smoothstep(.42,.72,v+up*.22);c=mix(c,vec3(.19,.32,.43),up*.75);" +
      "c=mix(c,vec3(.4,.7,.85),k*.4);ro=mix(.16,.75,up);me=max(.05,vMt.y*(1.-up));" +
      // βαθύ φως μέσα από τον πάγο, δυνατό στις άκρες και μέσα στο κλουβί του κεφαλιού
      "float in_=smoothstep(1.5,1.62,p.y)*(1.-smoothstep(1.8,1.95,p.y));" +
      "e=vec3(.01,.12,.24)*fr+vec3(.03,.3,.5)*k*(.5+.5*sin(uT*.9+p.y*3.))*.5+vec3(.02,.2,.36)*in_*.3+vec3(.3,.9,1.3)*old*2.;",
    more(K) {
      const ice = { c: [0x123348, 0xb8e2f4], g: [0x041624, 0x2f86b8], k: 0.6, pow: 0.9 },
        h = K.at("Head");
      // στέμμα από κρύσταλλα γύρω από το κλουβί
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + 0.2,
          l = i % 2 ? 0.15 : 0.25 + K.rnd() * 0.08,
          o = V(Math.sin(a) * 0.115, h.y + 0.2, Math.cos(a) * 0.115 + 0.03);
        K.tube([o, o.clone().add(V(Math.sin(a) * l * 0.42, l, Math.cos(a) * l * 0.42))], [0.024, 0.001], 5, ice, "Head");
      }
      // παγοκρύσταλλοι στους ώμους και στην πλάτη
      K.spots(17, 0.06, (p, n) => p.y > 1.4 && p.y < 1.56 && Math.abs(p.x) > 0.13 && Math.abs(p.x) < 0.37 && n.y > 0.35).forEach((q) => {
        const l = 0.1 + K.rnd() * 0.2,
          d = q.n.clone().multiplyScalar(0.7).add(V(Math.sign(q.p.x) * 0.55, 0.7, -0.25)).normalize();
        K.tube([q.p.clone().addScaledVector(d, -0.03), q.p.clone().addScaledVector(d, l)], [0.021 + l * 0.05, 0.001], 5, ice, q.i);
      });
      // σταλακτίτες: από τα μπράτσα (στη στάση Τ «κάτω» είναι προς το χέρι), τη ζώνη και τον ποδόγυρο
      K.spots(20, 0.045, (p) => Math.abs(p.x) > 0.42 && Math.abs(p.x) < 0.72 && p.y < 1.45 && p.y > 1.3).forEach((q) => {
        const s = Math.sign(q.p.x),
          l = 0.06 + K.rnd() * 0.12;
        K.tube([q.p, q.p.clone().add(V(s * l, -l * 0.35, 0))], [0.012, 0.0008], 5, ice, q.i);
      });
      K.spots(26, 0.045, (p) => (p.y > 1.0 && p.y < 1.06 && Math.abs(p.x) < 0.25) || (p.y < 0.47 && p.y > 0.36 && Math.abs(p.x) < 0.35)).forEach((q) => {
        const l = 0.07 + K.rnd() * 0.15;
        K.tube([q.p, q.p.clone().add(V(0, -l, 0))], [0.012, 0.0008], 5, ice, q.i);
      });
    },
  };

  // ---- Ο μολυσμένος Γιατρός: δηλητήριο που στάζει ----
  LOOKS.giatros = {
    rim: [0.1, 0.38, 0.03],
    eye: [0xd8ff3a, 1.5],
    mats: [[0x3a2a16, 0x1e1a10, .6], [0x2c2414, 0x181c10, .5], [0x3c3820, 0x24281a, .9], [0x2c3222, 0x30281a, .9], [0x4a4a30, 0x30301f, .6], [0x1c2a14, 0x2a2a12, .9], [0x86794a, 0x55602e, .5], [0x4a4a2c, 0x2c3018, .9], [0x4c3218, 0x2a2010, .5], [0x2c1816, 0x181410, .4], [0x4a4a30, 0x30301f, .9], [0x1e1a12, 0x141610, .45], [0x5a5c50, 0x4c3a20, .5, .5], [0x7a6a30, 0x2f6a4a, .4, .6]],
    glsl:
      "float w=lkN(vec3(p.x*13.+p.z*9.,p.y*1.6,p.z*7.)),d=lkN(vec3(p.x*30.,p.y*2.6,p.z*30.));" +
      "float top=smoothstep(.72,.2,w)*smoothstep(1.05,1.75,p.y+(d-.5)*.55)+smoothstep(.6,.98,n.y)*step(1.35,p.y)*.7;" +
      "float run=smoothstep(.62,.8,d)*smoothstep(.15,1.3,p.y);float s=clamp(max(top,run),0.,1.);s=smoothstep(.35,.6,s);" +
      "float b=lkN(p*34.-vec3(0.,uT*.12,0.));" +
      "c=mix(mB*.62,mix(vec3(.012,.04,.002),vec3(.08,.2,.006),b),s);ro=mix(vMt.x,.1,s);me=vMt.y*(1.-s);" +
      "float ed=s*(1.-s)*4.;e=(mix(vec3(.004,.02,0.),vec3(.1,.27,.006),b*b*b*1.6)*s+vec3(.16,.42,.01)*ed*.5)*(.5+.09*sin(uT*1.1+p.y*5.))+vec3(.6,1.,.08)*old*1.6;",
    more(K) {
      const goo = { c: [0x1c3203, 0x64960c], g: [0x0b1c00, 0x5c9a06], k: 0.6, pow: 0.55 };
      // φούσκα: τέσσερις δακτύλιοι μιας σφαίρας
      const blob = (o, r, hold) => {
        for (let i = 0; i < 4; i++) {
          const a = -Math.cos((i / 4) * Math.PI) * r,
            b = -Math.cos(((i + 1) / 4) * Math.PI) * r;
          K.tube([o.clone().add(V(0, a, 0)), o.clone().add(V(0, b, 0))], [Math.sqrt(Math.max(0, r * r - a * a)), Math.sqrt(Math.max(0, r * r - b * b))], 9, { ...goo, pow: 1, s: 1, c: [0x24400a, 0x4c760a], g: [0x0e2400, 0x3a6a04] }, hold);
        }
      };
      // κρέμεται από την κουκούλα, το ράμφος, τα μανίκια και τον ποδόγυρο
      const drip = (o, l, r, hold, x) => {
        K.tube([o.clone().add(V(0, 0.01, 0)), o.clone().add(V(x || 0, -l * 0.5, 0)), o.clone().add(V((x || 0) * 2, -l, 0))], [r, r * 0.25], 6, goo, hold);
        if (l > 0.12) blob(o.clone().add(V((x || 0) * 2, -l, 0)), r * 0.62, hold);
      };
      K.spots(15, 0.03, (p, n) => p.y > 1.6 && p.y < 1.86 && p.z > 0.0 && p.z < 0.13 && Math.abs(p.x) > 0.045 && n.z > 0.2).forEach((q) => drip(q.p, 0.05 + K.rnd() * 0.15, 0.011, q.i));
      K.spots(24, 0.045, (p, n) => p.y > 1.3 && p.y < 1.5 && Math.abs(p.x) < 0.27 && n.y < 0.5).forEach((q) => drip(q.p.addScaledVector(q.n, 0.006), 0.08 + K.rnd() * 0.2, 0.012, q.i));
      K.spots(16, 0.05, (p) => Math.abs(p.x) > 0.36 && Math.abs(p.x) < 0.68 && p.y < 1.45).forEach((q) => {
        const s = Math.sign(q.p.x),
          l = 0.06 + K.rnd() * 0.12;
        K.tube([q.p, q.p.clone().add(V(s * l, -0.02, 0))], [0.012, 0.004], 6, goo, q.i);
      });
      K.spots(22, 0.05, (p) => p.y < 0.5 && p.y > 0.36).forEach((q) => drip(q.p, 0.05 + K.rnd() * 0.12, 0.011, q.i));
      // μεγάλες σύριγγες καρφωμένες στην πλάτη: βελόνα, γυάλινο σώμα που φέγγει, έμβολο
      [[-0.17, 1.47, -0.75, 0.9], [0.16, 1.5, 0.55, 1.15], [-0.05, 1.42, -0.2, 1.1], [0.2, 1.33, 0.95, 0.35], [-0.2, 1.3, -1, 0.2], [0.06, 1.28, 0.3, 0.3]].forEach(([x, y, a, b], i) => {
        const q = K.spots(1, 0, (p, n) => Math.abs(p.x - x) < 0.04 && Math.abs(p.y - y) < 0.04 && n.z < -0.2)[0];
        if (!q) return;
        const d = V(a, b, -0.95).normalize(),
          P = (t) => q.p.clone().addScaledVector(d, t),
          l = i % 2 ? 0.15 : 0.2,
          tin = { c: [0x2b2f2c, 0x59605a], s: 1 };
        K.tube([P(-0.03), P(0.1)], [0.004, 0.005], 5, tin, q.i);
        K.tube([P(0.1), P(0.1 + l)], [0.026, 0.026], 9, { c: [0x1c3a08, 0x2c500c], g: [0x4f9a06, 0x143a02], k: 0.6, s: 1 }, q.i);
        [0.1, 0.1 + l * 0.5, 0.1 + l].forEach((t) => K.tube([P(t - 0.006), P(t + 0.006)], [0.031, 0.031], 9, tin, q.i));
        K.tube([P(0.1 + l), P(0.18 + l)], [0.008, 0.008], 5, tin, q.i);
        K.tube([P(0.18 + l), P(0.192 + l)], [0.03, 0.03], 9, tin, q.i);
      });
      // σπυριά στους ώμους και στην πλάτη
      K.spots(34, 0.028, (p, n) => p.y > 1.28 && p.y < 1.72 && p.z < 0.02 && Math.abs(p.x) < 0.34 && (n.y > 0.35 || n.z < -0.5)).forEach((q) => blob(q.p.addScaledVector(q.n, -0.008), 0.012 + Math.pow(K.rnd(), 3) * 0.034, q.i));
    },
  };

  // ---- Ο Αρχιερέας της έκλειψης ----
  LOOKS.archiereas = {
    rim: [0.26, 0.05, 0.6],
    eye: [0xe9b8ff, 2.1],
    mats: [[0x2a1c24, 0x18141e, .6], [0x1e1438, 0x121024, .7], [0x2c1426, 0x181222, .7], [0x20183a, 0x16142a, .7], [0x74668a, 0x4a4468, .55], [0x3c1644, 0x1e1840, .7], [0x584a3c, 0x3a3244, .5], [0x5c2438, 0x361a2e, .8], [0x3a2a2c, 0x201a24, .5], [0x4a4058, 0x2c2638, .5], [0x5a566a, 0x3a3448, .8], [0x16141c, 0x101018, .4], [0x4e4a58, 0x34303c, .35, .6], [0x8a6a38, 0x46345c, .28, .95]],
    glsl:
      "float v=lkN(p*6.+vec3(0.,uT*.03,0.)),g=step(12.5,i_),k=lkC(p*vec3(8.,4.,8.),.075)*(1.-g*.3);" +
      "vec3 cl=floor(p*42.);float st=step(.982,lkH(cl))*(1.-smoothstep(.12,.42,length(fract(p*42.)-.5)))*(.6+.4*sin(uT*1.3+cl.x));" +
      "c=mix(mB*.48+vec3(.003,.001,.007),mB*.62,g);ro=mix(vMt.x,.24,g);me=vMt.y;" +
      "float deep=smoothstep(1.2,.3,p.y)*smoothstep(.45,.75,v);" +
      "e=vec3(.3,.03,.75)*k*.85+vec3(.05,.004,.15)*deep*.55+vec3(.75,.55,1.)*st*1.2*(1.-g)+vec3(.06,.008,.15)*fr+vec3(.8,.35,1.4)*old*1.5;",
    more(K) {
      const h = K.at("Head"),
        o = V(0, h.y + 0.13, -0.16),
        bl = { c: [0x07050b, 0x160c22], g: [0x05010c, 0x6a1ec8], k: 0.95, pow: 1, s: 4 },
        R = 0.4;
      // σπασμένο φωτοστέφανο πίσω από το κεφάλι: τόξα με κενά, και ακτίνες σαν λεπίδες
      [[0.12, 1.35], [1.62, 2.9], [3.3, 4.75], [4.98, 6.1]].forEach(([a, b]) => {
        const P = [];
        for (let i = 0; i <= 12; i++) {
          const t = a + ((b - a) * i) / 12;
          P.push(o.clone().add(V(Math.sin(t) * R, Math.cos(t) * R, 0)));
        }
        K.tube(P, [0.018, 0.013], 5, { c: [0x08060c, 0x08060c], g: [0x34098a, 0x5a18b8], k: 0.9, s: 22 }, "Head");
      });
      for (let i = 0; i < 19; i++) {
        const a = (i / 19) * Math.PI * 2;
        if (Math.cos(a) < -0.72) continue; // κάτω είναι ο κορμός
        const l = i % 3 ? 0.13 : 0.3,
          d = V(Math.sin(a), Math.cos(a), 0);
        K.tube([o.clone().addScaledVector(d, R - 0.02), o.clone().addScaledVector(d, R + l)], [i % 3 ? 0.012 : 0.022, 0.001], 4, bl, "Head");
        if (i % 3 === 0) K.tube([o.clone().addScaledVector(d, 0.17), o.clone().addScaledVector(d, R)], [0.004, 0.007], 4, bl, "Head");
      }
      // θραύσματα που αιωρούνται πάνω από τους ώμους
      [-1, 1].forEach((s) => {
        for (let i = 0; i < 4; i++) {
          const q = V(s * (0.26 + i * 0.06 + K.rnd() * 0.03), 1.6 + K.rnd() * 0.16, -0.06 - K.rnd() * 0.12),
            l = 0.05 + K.rnd() * 0.07;
          K.tube([q.clone().add(V(0, -l, 0)), q, q.clone().add(V(0.01, l, 0))].slice(0, 2), [0.001, 0.02], 4, { ...bl, s: 1 }, "spine_03");
          K.tube([q, q.clone().add(V(0.01 * s, l * 1.5, 0))], [0.02, 0.001], 4, { ...bl, s: 1 }, "spine_03");
        }
      });
    },
  };

  // ---- Ο Χασάπης με τα κέρατα: ωμό κρέας ----
  LOOKS.chasapis = {
    rim: [0.6, 0.03, 0.02],
    eye: [0xff2a10, 2],
    // 0 μικρά δερμάτινα, 1 ποδιά, 2 παντελόνι, 3 χιτώνας, 4 μπράτσα, 5 πετσί στους ώμους, 6 κεφάλι, 7 σχοινιά, 8 ζώνη και λουριά,
    // 9 γάντια, 10 επίδεσμοι, 11 μπότες, 12 σίδερο
    mats: [
      [0x3a2214, 0x1c120d, 0.5], [0x521613, 0x2a100e, 0.42], [0x2b2620, 0x15161a, 0.9], [0x31201d, 0x171318, 0.88], [0x74221a, 0x3a1013, 0.4], [0x6b5338, 0x33261c, 0.62], [0x643326, 0x38201c, 0.5],
      [0x7a6236, 0x40321f, 0.95], [0x4c2c17, 0x23150d, 0.45], [0x1c1719, 0x0d0c0f, 0.28], [0x5f5542, 0x3e261d, 0.95], [0x20160f, 0x100d0c, 0.4], [0x55514e, 0x6a3216, 0.42, 0.55],
    ],
    glsl:
      "float v=lkN(p*vec3(9.,4.,9.)),w=lkN(p*vec3(31.,13.,31.)),R=clamp(L/vMl,.2,3.5);c=mix(vMa,vMb,smoothstep(.32,.7,v*.7+w*.3));c*=pow(R,.85)*(.40+.36*w);" +
      // ίνες στα μπράτσα και στο κεφάλι, με πιο ανοιχτούς τένοντες
      "float sk=step(3.5,i_)*step(i_,4.5)+step(5.5,i_)*step(i_,6.5),f=.5+.5*sin((p.y+lkN(p*5.)*.22+p.x*.35)*95.);c=mix(c,vec3(.17,.085,.052)*(.6+w),sk*smoothstep(.55,.8,w)*smoothstep(.45,1.,f)*.7);" +
      // φαγωμένες ακμές στα δέρματα, στάχτη πάνω στους ώμους, κάπνα χαμηλά
      "float le=step(vMt.x,.55)*(1.-sk);c=mix(c,vMa*1.9+vec3(.03,.022,.014),le*smoothstep(1.25,2.4,R*(.7+.6*w))*.6);" +
      "c=mix(c,vec3(.085,.075,.066),smoothstep(.45,.95,n.y)*smoothstep(.45,.75,w)*.45);c*=mix(1.,.45,smoothstep(.75,.3,p.y+(v-.5)*.3));" +
      "float wet=smoothstep(.52,.74,lkN(vec3(p.x*16.,p.y*2.2,p.z*16.)))*(sk+step(.5,i_)*step(i_,1.5));c*=1.-.35*wet;ro=mix(vMt.x+.15*(w-.5),.12,wet*.8);me=vMt.y;" +
      "float k=lkC(p*7.,.05)*sk;e=vec3(.5,.02,.005)*k*(.3+.2*sin(uT*1.6))+vec3(.10,.008,.006)*fr*.6+vec3(1.4,.12,.03)*old*1.5;",
    more(K) {
      const horn = { c: [0x140c0a, 0xa98f66], g: [0x000000, 0x0c0402], pow: 1.25, s: 18, bump: 0.16, band: [0x4a4238, 0x6b4a26] },
        steel = { c: [0x4a2413, 0x8a8886], s: 14, band: [0x5e2f17, 0x4c4c50] },
        h = K.at("Head");
      // μεγάλα κέρατα ταύρου
      [-1, 1].forEach((s) => {
        K.tube([V(s * 0.055, h.y + 0.155, 0.02), V(s * 0.17, h.y + 0.2, 0.015), V(s * 0.31, h.y + 0.2, 0.05), V(s * 0.375, h.y + 0.33, 0.12), V(s * 0.31, h.y + 0.47, 0.17)], [0.047, 0.003], 9, horn, "Head");
        K.tube([V(s * 0.05, h.y + 0.17, -0.05), V(s * 0.1, h.y + 0.25, -0.1), V(s * 0.13, h.y + 0.34, -0.09)], [0.022, 0.002], 7, horn, "Head");
      });
      // τσιγκέλια καρφωμένα στην πλάτη και στους ώμους
      K.spots(7, 0.12, (p, n) => p.y > 1.2 && p.y < 1.52 && Math.abs(p.x) < 0.3 && (n.z < -0.55 || (n.y > 0.7 && Math.abs(p.x) > 0.17))).forEach((q) => {
        const d = q.n.clone().add(V(0, 0.25, 0)).normalize(),
          P = (a, b) => q.p.clone().addScaledVector(d, a).add(V(0, b, 0)),
          l = 0.16 + K.rnd() * 0.1;
        K.tube([P(-0.03, 0), P(l * 0.55, 0.01), P(l, 0.05), P(l * 1.05, 0.13), P(l * 0.72, 0.17), P(l * 0.55, 0.1)], [0.0125, 0.004], 6, steel, q.i);
      });
      // σπασμένα πλευρά που βγαίνουν από το στήθος
      [-1, 1].forEach((s) => {
        for (let i = 0; i < 4; i++) {
          const y = 1.4 - i * 0.075;
          K.tube([V(s * 0.2, y, 0.06), V(s * 0.19, y - 0.01, 0.17), V(s * 0.11, y - 0.035, 0.245), V(s * 0.035, y - 0.05, 0.25)], [0.013, 0.003], 7, { c: [0x4a1a12, 0xbda67c], pow: 1.6, s: 10, band: [0x7a5a34, 0x8f8672] }, "spine_03");
        }
      });
    },
  };

  // ---- Ο Θερμαστής από κάρβουνο ----
  LOOKS.thermastis = {
    rim: [0.7, 0.2, 0.03],
    eye: [0xffb648, 1.5],
    mats: [[0x3a2a20, 0x1c1614, .8], [0x4a2c1c, 0x221814, .85], [0x24262c, 0x1c1816, .92], [0x2a2a2c, 0x221a16, .92], [0x3a2a24, 0x201a18, .8], [0x3a2618, 0x1e1816, .85], [0x5c3a26, 0x2e2a34, .5], [0x4a3c2a, 0x2a221a, .95], [0x4a2814, 0x24160e, .7], [0x2a1c16, 0x161212, .6], [0x44403a, 0x2a2624, .95], [0x1c1614, 0x121114, .6], [0x3c4048, 0x4a2414, .45, .5], [0x6a3e24, 0x34304a, .4, .55]],
    glsl:
      "float br=.72+.28*sin(uT*.8+p.y*2.),k=lkC(p*7.5,.13),k2=lkC(p*7.5,.045),low=smoothstep(1.75,.35,p.y),v=lkN(p*24.);" +
      "c=vec3(.008,.0065,.006)*(.4+v*1.5)+mB*.50+smoothstep(.72,.95,n.y)*vec3(.055,.05,.048)*v;ro=mix(vMt.x,.92,.35);me=vMt.y*.7;" +
      "float hot=smoothstep(.35,.8,lkN(p*3.+vec3(0.,-uT*.05,0.))+low*.25);" +
      "e=(vec3(.85,.1,.004)*k*.8+vec3(1.5,.66,.12)*k2)*hot*br*1.25+vec3(.12,.015,0.)*smoothstep(.55,.2,p.y)*br+vec3(1.6,.6,.1)*old*2.;",
    more(K) {
      const coal = { c: [0x070606, 0x120c0a], g: [0x000000, 0xff4a08], k: 1, pow: 0.8, bump: 0.35, s: 5, hot: 3 },
        fire = { c: [0x000000, 0x000000], g: [0xff8a1a, 0x9c1000], k: 1.15, s: 9 },
        h = K.at("Head");
      // κάρβουνα που σκάνε από τους ώμους και την πλάτη, με την άκρη τους αναμμένη
      K.spots(30, 0.055, (p, n) => p.y > 1.2 && p.y < 1.56 && Math.abs(p.x) < 0.4 && (n.y > 0.45 || n.z < -0.6)).forEach((q) => {
        const l = 0.07 + K.rnd() * 0.17,
          d = q.n.clone().add(V(Math.sign(q.p.x) * 0.25, 0.75, -0.3)).normalize();
        K.tube([q.p.clone().addScaledVector(d, -0.03), q.p.clone().addScaledVector(d, l)], [0.026 + l * 0.08, 0.002], 5, coal, q.i);
      });
      K.spots(14, 0.07, (p) => Math.abs(p.x) > 0.42 && Math.abs(p.x) < 0.7 && p.y > 1.42 ).forEach((q) => {
        const s = Math.sign(q.p.x);
        K.tube([q.p.clone().add(V(0, -0.02, 0)), q.p.clone().add(V(-s * 0.05, 0.08 + K.rnd() * 0.05, 0))], [0.02, 0.001], 5, coal, q.i);
      });
      // γλώσσες φωτιάς από την καμινάδα και τις γωνίες της σόμπας
      const tongue = (x, y, z, l, r) => {
        const b = (K.rnd() - 0.5) * 0.06;
        K.tube([V(x, y, z), V(x + b, y + l * 0.35, z - 0.01), V(x - b * 0.8, y + l * 0.7, z - 0.03), V(x + b * 0.7, y + l, z - 0.05)], [r, 0.001], 6, { ...fire, pow: 0.9 }, "Head");
      };
      for (let i = 0; i < 9; i++) tongue(Math.sin(i * 2.4) * 0.03, h.y + 0.41, Math.cos(i * 2.4) * 0.03 - 0.03, 0.1 + K.rnd() * 0.24, 0.02);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => tongue(a * 0.115, h.y + 0.27, 0.03 + b * 0.1, 0.1 + K.rnd() * 0.08, 0.02));
    },
  };

  // ---- Το κάτασπρο Πλάσμα ----
  LOOKS.plasma = {
    rim: [0.55, 0.6, 0.72],
    eye: [0xff1a0c, 1.9],
    mats: [[0x6a6052, 0x3e342c, .8], [0x3a1a16, 0x20140f, .9], [0x3a1816, 0x1e1210, .9], [0x4a2a20, 0x2a1a16, .9], [0xffffff, 0xffffff, .5], [0x3a2a20, 0x201814, .9], [0xffffff, 0xffffff, .5], [0x6a5a40, 0x3a3024, .9], [0x4a3020, 0x2a1c14, .6], [0x2c1c1a, 0x140e10, .3], [0x6e6048, 0x46302a, .9], [0x20181a, 0x141012, .5], [0x5a5654, 0x7a3a1a, .4, .5], [0x7a6238, 0x4a4430, .4, .6]],
    glsl:
      "float v=lkN(p*8.),w=lkN(p*30.),k=lkC(p*vec3(9.,5.,9.),.085); float sk=step(3.5,i_)*step(i_,4.5);" +
      "c=mix(vec3(.5,.47,.41),vec3(.86,.83,.75),v)*(.35+smoothstep(0.,.16,L)*.75);c=mix(c,vec3(.36,.20,.075),smoothstep(.45,.75,v)*.7);c=mix(c,vec3(.15,.145,.21),smoothstep(.50,.78,lkN(p*13.+4.))*.7);c*=.82;c=mix(c,vec3(.3,.2,.13),smoothstep(.6,.85,w)*.4);c=mix(mB*1.1,c,sk);" +
      "c=mix(c,vec3(.02,.006,.006),k*sk);" +
      "float so=smoothstep(.62,.88,abs(p.x))*sk;c=mix(c,vec3(.03,.02,.02),so);" + // χέρια βουτηγμένα στο μαύρο
      "ro=mix(vMt.x,.85,k*sk);me=vMt.y;" +
      "e=vec3(.55,.012,.005)*smoothstep(.6,1.,k)*sk*(.4+.25*sin(uT*1.2+p.y*4.))+vec3(1.3,.06,.02)*old*1.3;",
    more(K) {
      const bone = { c: [0xc9bda2, 0x1b0f0c], pow: 0.8, s: 14, bump: 0.12 },
        h = K.at("Head"),
        q = (s, x, y, z) => V(s * x, h.y + y, z);
      // ελαφίσια κέρατα
      [-1, 1].forEach((s) => {
        const j = s < 0 ? 0.92 : 1; // λίγο άνισα
        K.tube([q(s, 0.045, 0.19, 0), q(s, 0.13, 0.3 * j, -0.05), q(s, 0.27, 0.4 * j, -0.05), q(s, 0.34, 0.56 * j, 0), q(s, 0.3, 0.74 * j, 0.05)], [0.021, 0.003], 7, bone, "Head");
        [[0.13, 0.3, -0.05, 0.1, 0.45, 0.06, 0.13, 0.52, 0.1], [0.2, 0.36, -0.055, 0.17, 0.5, -0.07, 0.19, 0.61, -0.04], [0.29, 0.43, -0.045, 0.4, 0.5, -0.02, 0.45, 0.61, 0.02], [0.34, 0.56, 0, 0.41, 0.65, 0.02, 0.41, 0.74, 0.05]].forEach((t) =>
          K.tube([0, 3, 6].map((i) => q(s, t[i], t[i + 1] * j, t[i + 2])), [0.013, 0.002], 6, { ...bone, s: 8 }, "Head"),
        );
      });
      // αγκάθια κατά μήκος της ράχης
      [["neck_01", 1.53, 0.1], ["spine_03", 1.45, 0.16], ["spine_03", 1.37, 0.2], ["spine_03", 1.29, 0.2], ["spine_02", 1.2, 0.17], ["spine_02", 1.12, 0.13], ["spine_01", 1.05, 0.09]].forEach(([b, y, l]) => {
        const p = K.spots(1, 0, (p, n) => Math.abs(p.y - y) < 0.035 && Math.abs(p.x) < 0.03 && n.z < -0.5)[0],
          o = p ? p.p : V(0, y, -0.12);
        K.tube([o.clone().add(V(0, 0, 0.03)), o.clone().add(V(0, 0.02, -l * 0.6)), o.clone().add(V(0, -0.03, -l))], [0.021, 0.001], 6, { ...bone, s: 7 }, p ? p.i : b);
      });
      // μακριά νύχια
      ["l", "r"].forEach((s) =>
        ["index", "middle", "ring", "pinky"].forEach((f) => {
          const o = K.at(f + "_03_" + s),
            d = o.clone().sub(K.at(f + "_02_" + s)).normalize();
          K.tube([o, o.clone().addScaledVector(d, 0.07).add(V(0, -0.008, 0)), o.clone().addScaledVector(d, 0.15).add(V(0, -0.045, 0))], [0.009, 0.0008], 6, { c: [0x140c0b, 0x3a0a08], s: 7 }, f + "_03_" + s);
        }),
      );
    },
  };
})();
