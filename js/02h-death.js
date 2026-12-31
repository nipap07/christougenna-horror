// Ο ΘΑΝΑΤΟΣ: τον καλεί ο Deathbringer για λίγα δευτερόλεπτα. Σχέδιο του Πέτρου, μοντέλο δικό μας (tools/monsters/death).
//
//   DEATH.load()                 ➜ υπόσχεση, true όταν είναι έτοιμος. Καλείται και μόνο του μόλις παίξει η μορφή (DEATH.FORM)
//   DEATH.state                  "no" δεν ζητήθηκε · "loading" · "ready" · "bad" δεν κατέβηκε
//   DEATH.spawn(x, z, yaw, opt)  βγαίνει από καπνό. true αν βγήκε. Κοιτά προς (sin yaw, cos yaw)
//        opt.y     πάτωμα (αλλιώς το PL.y)          opt.top   ύψος του ταβανιού από το πάτωμα (αλλιώς το βρίσκει μόνος του)
//        opt.t     πόσα δευτερόλεπτα μένει συνολικά (4,2) · 0: ώσπου να πεις leave()
//        opt.auto  false: η χειρονομία μόνο με gesture()    opt.mute  χωρίς ήχο
//   DEATH.step(dt)               ένα καρέ· αν δεν είναι εδώ, γυρίζει αμέσως. Το καλεί ήδη το js/10-main-loop.js
//        opt.rise  πόσο γρήγορα βγαίνει (0,9)          opt.hush  χωρίς την ανάσα της αρχής    opt.list  επιφάνειες για το room, αν υπάρχουν έτοιμες
//   DEATH.at(x, z, yaw, vx, vz)  τον γλιστρά εκεί· η ταχύτητα (μ/δ) σέρνει πίσω του τον ποδόγυρο και τον καπνό
//   DEATH.calm = true            φύλακας: κατεβάζει το χέρι, κρατά το δρεπάνι, κοιτά αργά γύρω του
//   DEATH.fit(room)              πλησίασε χαμηλό ταβάνι ή τοίχο: μαζεύεται σιγά σιγά       DEATH.keep = true  μένει κρυμμένος στη σκηνή αντί να βγει από αυτή
//   DEATH.gesture()  DEATH.leave(δευτ.)  DEATH.clear() (φεύγει στη στιγμή: τέλος πίστας, αλλαγή χώρου)
//   DEATH.gone                   true: δεν υπάρχει στη σκηνή     DEATH.phase   "rise" | "stand" | "sink" | ""
//   DEATH.hit                    0 ως 1: πόσο έχει απλωθεί το χέρι· το 1 είναι η στιγμή της διαταγής (στα 1,75 δευτ.)
//   DEATH.T                      διάρκειες
// Φωτογραφίες: DEATH.debug(μέτρα μπροστά, δευτερόλεπτο, { side: μέτρα δεξιά, turn, … }) τον παγώνει· DEATH.debug() τον διώχνει. Ή η διεύθυνση με ?death.
//
// Κόστος: δύο εντολές σχεδίασης (σώμα, καπνός μαζί με τα μάτια). Όσο λείπει, καμία και κανένας υπολογισμός.
const DEATH = { FORM: "shade", FILE: "assets/models/death.glb", T: { rise: 0.9, sink: 0.8, reach: 0.85, all: 4.2 }, state: "no", gone: true, phase: "", hit: 0, t: 0, g: null, calm: false, keep: false };
(function () {
  const T = DEATH.T,
    clamp1 = (v) => Math.min(1, Math.max(0, v)),
    ease = (a, b, x) => ((x = clamp1((x - a) / (b - a))), x * x * (3 - 2 * x)),
    out3 = (k) => 1 - Math.pow(1 - clamp1(k), 3),
    mix = (a, b, k) => a + (b - a) * k,
    PUFFS = 34,
    U = {
      uT: { value: 0 }, uFloor: { value: 0 }, uShow: { value: 0 }, uGust: { value: 1 }, uH: { value: 1 }, uN: { value: null },
      uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uFront: { value: new THREE.Vector3() }, uLift: { value: 1 },
      uCol: { value: 0 }, uMist: { value: 0 }, uFade: { value: 1 }, uEyes: { value: 0 }, uE1: { value: new THREE.Vector3() }, uE2: { value: new THREE.Vector3() }, uK: { value: 1 }, uAir: { value: 1 }, uDim: { value: 1 }, uLag: { value: new THREE.Vector2() },
    };
  let body = null, smoke = null, B = {}, X = null, asked = null, opt = null, tG = -1, tL = -1, froze = false, tuck = 0, low = 0, S = 1,
    TR = T.rise, TS = T.sink, ck = 0, gaze = 0, fT = 9, fS = 9; // TR, TS: πόσο κρατούν αυτή τη φορά· ck: πόσο φύλακας (0 ως 1)· gaze: πού στρέφει το κεφάλι· fT, fS: ταβάνι και τοίχοι

  // ---- Θόρυβος: μία μικρή εικόνα χωρίς ραφές, κοινή για τον καπνό και το ξέφτισμα ----
  function noiseTex() {
    const n = 128, d = new Uint8Array(n * n * 4), f = new Float32Array(n * n);
    let seed = 7, amp = 0;
    const rnd = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
    for (let c = 4, a = 1; c <= 64; c *= 2, a *= 0.55) {
      const g = Array.from({ length: c * c }, rnd);
      amp += a;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = (x / n) * c, v = (y / n) * c, i = u | 0, j = v | 0, p = (u - i) * (u - i) * (3 - 2 * (u - i)), q = (v - j) * (v - j) * (3 - 2 * (v - j)),
          G = (a, b) => g[(b % c) * c + (a % c)];
        f[y * n + x] += a * mix(mix(G(i, j), G(i + 1, j), p), mix(G(i, j + 1), G(i + 1, j + 1), p), q);
      }
    }
    for (let i = 0; i < n * n; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.min(255, Math.max(0, ((f[i] / amp - 0.5) * 1.9 + 0.5) * 255)), (d[i * 4 + 3] = 255);
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }

  // ---- Υλικό: ύφασμα, κόκαλο, σίδερο και ξύλο από τις ίδιες τρεις εικόνες ----
  // fx: πόσο κυματίζει, με ποια φάση, πόσο φως φτάνει, πόσο ξεφτίζει σε καπνό. Κόκκινο της τραχύτητας: σκιά στις πτυχές.
  function skin(m) {
    const q = new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: 1, metalness: 1, side: THREE.DoubleSide, alphaTest: 0.5 });
    q.normalScale.copy(m.normalScale).multiplyScalar(1.15);
    [q.map, q.normalMap].forEach((t) => (t.anisotropy = 4));
    q.skinning = true;
    q.onBeforeCompile = (s) => {
      for (const k in U) s.uniforms[k] = U[k];
      s.vertexShader = "attribute vec4 fx;uniform float uT,uGust;uniform vec2 uLag;varying vec4 vFx;varying vec3 vWp;\n" + s.vertexShader
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vFx = fx;
          { float a = fx.x * uGust, p = fx.y * 6.283;
            transformed += a * vec3( sin( uT * 1.7 + p + position.y * 3.1 ) * .075 + sin( uT * 3.1 + p * 2. ) * .02, sin( uT * 2.2 + p ) * .02, cos( uT * 1.35 + p * 1.7 + position.y * 2.4 ) * .07 );
            transformed.xz += uLag * fx.x * 1.3; } // ο ποδόγυρος μένει πίσω`)
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWp = ( modelMatrix * vec4( transformed, 1. ) ).xyz;");
      s.fragmentShader = "uniform float uT,uFloor,uShow,uH,uLift,uDim;uniform sampler2D uN;uniform vec3 uRight,uUp,uFront;varying vec4 vFx;varying vec3 vWp;\n" + s.fragmentShader
        .replace("#include <map_fragment>", `#include <map_fragment>
          float hF = vWp.y - uFloor;
          if ( hF < 0. ) discard;
          vec2 nq = vec2( vWp.x + vWp.z * .8, vWp.y );
          float nF = texture2D( uN, nq * .55 + vec2( 0., - uT * .16 ) ).r * .6 + texture2D( uN, nq * 1.9 + vec2( .3, - uT * .3 ) ).r * .4;
          // ξεφτίζει σε καπνό χαμηλά, και όλος μαζί όταν έρχεται ή φεύγει
          float cutF = max( vFx.w * vFx.w * .80 * smoothstep( .55, 0., hF / uH ), 1.25 - uShow * 1.6 + hF / uH * .12 );
          cutF = max( cutF, 1.4 * smoothstep( 1.15, .55, distance( vWp, cameraPosition ) ) ); // η κάμερα δεν μπαίνει ποτέ μέσα του: από πολύ κοντά γίνεται καπνός
          if ( vFx.z < .01 ) nF += .35;
          if ( nF < cutF ) discard;
          float burn = smoothstep( .16 + .5 * ( 1. - uShow ), .0, nF - cutF ) * step( .02, cutF );
          diffuseColor.rgb = min( pow( diffuseColor.rgb, vec3( 1.32 ) ) * 2., vec3( .8 ) ); // το ύφασμα πιο μαύρο, κόκαλο και σίδερο ξεχωρίζουν
          { // το ύφασμα πιο γκρίζο, με ψιλή ύφανση που φαίνεται μόνο από κοντά
            float lF = dot( diffuseColor.rgb, vec3( .3, .59, .11 ) );
            diffuseColor.rgb = mix( vec3( lF ), diffuseColor.rgb, mix( .62, .9, smoothstep( .06, .2, lF ) ) ) * ( .62 + .76 * texture2D( uN, vUv * vec2( 26., 13. ) ).r );
          }
          diffuseColor.rgb *= 1. - .85 * burn;`)
        .replace("#include <emissivemap_fragment>", `
          { // δικό του λίγο φως, ώστε να διαβάζεται σε κάθε χώρο: ψυχρό από ψηλά, βαθύ κόκκινο στη μία άκρη
            vec3 vN = normalize( vViewPosition );
            float rimF = pow( 1. - clamp( dot( normal, vN ), 0., 1. ), 2.6 ), sR = dot( normal, uRight ), sU = dot( normal, uUp );
            vec3 key = vec3( .60, .72, .92 ) * pow( clamp( dot( normal, normalize( uUp * .75 - uRight * .55 + uFront * .55 ) ) * .62 + .30, 0., 1. ), 1.8 ) * 1.15;
            key += vec3( 1., .20, .12 ) * pow( clamp( sR * .85 + sU * .1, 0., 1. ), 2. ) * .14;
            totalEmissiveRadiance += uLift * diffuseColor.rgb * key;
            totalEmissiveRadiance += uLift * rimF * ( .22 + min( 1.4, dot( diffuseColor.rgb, vec3( 9. ) ) ) ) * ( vec3( .060, .084, .130 ) * smoothstep( -.15, .8, sU * .7 - sR * .6 ) + vec3( .055, .006, .004 ) * smoothstep( .15, .9, sR ) );
          }`)
        .replace("#include <tonemapping_fragment>", "gl_FragColor.rgb *= uDim * vFx.z * mix( .12, 1., texelRoughness.r ) * ( gl_FrontFacing ? 1. : .22 );\n#include <tonemapping_fragment>");
    };
    q.customProgramCacheKey = () => "death";
    return q;
  }

  // ---- Καπνός: ένα σχήμα, μία εντολή. Στήλη, ομίχλη πίσω, σκοτάδι στο πάτωμα και τα δύο μάτια ----
  function smokeMesh() {
    const n = PUFFS + 3, p = new Float32Array(n * 12), a = new Float32Array(n * 16), ix = [], r = (i, k) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < n; i++) {
      // είδος: 0 σκοτάδι στο πάτωμα · 1 ομίχλη πίσω · 2 μαύρος καπνός · 3 μάτι
      const kind = i === 0 ? 0 : i <= 9 ? 1 : i < PUFFS + 1 ? 2 : 3;
      for (let c = 0; c < 4; c++) {
        p.set([c & 1 ? 1 : -1, c & 2 ? 1 : -1, 0], (i * 4 + c) * 3);
        a.set([kind, kind === 3 ? i - PUFFS - 1 : r(i, 1), r(i, 2), r(i, 3)], (i * 4 + c) * 4);
      }
      ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("a", new THREE.BufferAttribute(a, 4));
    g.setIndex(ix);
    const m = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      vertexShader: `attribute vec4 a;uniform float uT,uCol,uMist,uFade,uEyes,uK,uAir;uniform vec2 uLag;uniform vec3 uE1,uE2;varying vec2 q;varying vec4 c;varying vec3 s;varying float hW;
        void main(){ q=position.xy; vec3 P; float R; float an=a.y*6.283; vec4 v; s=vec3(a.z*7.,a.w*5.,0.);
          if(a.x<.5){ // σκοτάδι γύρω του, απλωμένο στο πάτωμα
            v=modelViewMatrix*vec4(q.x*1.75,.03,q.y*1.75,1.); c=vec4(0.,0.,0.,.80*max(uCol,uMist)); s.z=1.; hW=9.;
          } else if(a.x>2.5){ v=viewMatrix*vec4(a.y<.5?uE1:uE2,1.); v.xy+=q*.048*uK*max(1.,-v.z/4.3); v.xyz*=1.-.012/max(.2,-v.z); c=vec4(uEyes); s.z=2.; hW=9.; }
          else { float life,al; vec3 col;
            if(a.x<1.5){ life=fract(a.z+uT*.055); an=3.1416+(a.y-.5)*3.6; R=.75+.5*a.w; P=vec3(sin(an)*(.75+.5*a.w),.25+life*2.3,cos(an)*(.55+.3*a.w)); P.xz+=uLag*(.4+life*1.5); al=sin(life*3.1416)*.34*uMist; col=vec3(.060,.080,.118)*uAir; }
            else { float w=step(.5,a.w); life=fract(a.z+uT*mix(.30,.62,uCol)*(.7+.6*a.w)); float r0=mix(.66,.62,uCol)+.38*a.w; R=mix(.28,.64,life)*(1.+.55*uCol); an+=uT*.35+life*1.6;
              P=vec3(sin(an)*r0*(1.-.35*life*uCol),mix(.62,3.0,uCol)*life*(.60+.55*a.w)+.05,cos(an)*r0*(1.-.35*life*uCol)); al=smoothstep(0.,.18,life)*smoothstep(1.,.45,life)*mix(.44*uMist,.95,uCol); col=mix(vec3(.0035,.004,.0055),vec3(.012,.015,.021),a.y); }
            if(a.x>1.5) P.xz+=uLag*(.3+life*2.6); v=modelViewMatrix*vec4(P,1.); hW=(P.y+q.y*R)*uK; v.xy+=q*R*uK; al*=smoothstep(.5,1.7,-v.z); c=vec4(col*al,al); }
          c*=uFade; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D uN;uniform float uT;varying vec2 q;varying vec4 c;varying vec3 s;varying float hW;
        void main(){ float d=length(q); if(d>1.||c.a+c.r<.002) discard; vec4 o;
          if(s.z>1.5){ float k=exp(-d*d*42.)*5.5+exp(-d*d*9.)*.42; k*=smoothstep(1.,.6,d); o=vec4(vec3(.93,.97,1.)*k*c.r,min(1.,k)*c.a); }
          else { float n=texture2D(uN,q*.21+s.xy+vec2(0.,-uT*.05)).r*.65+texture2D(uN,q*.5+s.yx+vec2(uT*.04,-uT*.09)).r*.35;
            float m=s.z>.5?smoothstep(1.,.1,d)*(.6+.6*n):smoothstep(1.,.15,d)*smoothstep(.26,.70,n)*1.25*smoothstep(-.05,.30,hW); o=c*min(1.,m); }
          gl_FragColor=o;
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const M = new THREE.Mesh(g, m);
    M.frustumCulled = false;
    M.renderOrder = 6;
    return M;
  }

  function make(gltf) {
    let o = null;
    gltf.scene.traverse((q) => q.isMesh && (o = q));
    X = o.userData;
    const g = o.geometry, src = g.attributes.position, p = new Float32Array(src.count * 3);
    for (let i = 0; i < src.count; i++) (p[i * 3] = src.getX(i)), (p[i * 3 + 1] = src.getY(i)), (p[i * 3 + 2] = src.getZ(i));
    const div = src.normalized === false || Math.abs(p[0]) > 2 || Math.abs(p[1]) > 2 || Math.abs(p[2]) > 2 ? 32767 : 1; // η three.js r128 δίνει τους ακέραιους όπως είναι
    for (let i = 0; i < p.length; i++) p[i] = (p[i] / div) * X.scale;
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("fx", g.attributes.color);
    g.deleteAttribute("color");
    U.uN.value = noiseTex();
    const G = (DEATH.g = new THREE.Group()), list = [], at = {};
    X.bones.forEach(([n, up, q]) => {
      const b = (B[n] = new THREE.Bone());
      b.name = n;
      at[n] = q;
      const u = up ? at[up] : [0, 0, 0];
      b.position.set(q[0] - u[0], q[1] - u[1], q[2] - u[2]);
      b.userData.p0 = b.position.clone();
      list.push(b);
      if (up) B[up].add(b);
    });
    body = new THREE.SkinnedMesh(g, skin(o.material));
    body.frustumCulled = false;
    body.add(B.root);
    body.updateMatrixWorld(true);
    body.bind(new THREE.Skeleton(list), new THREE.Matrix4());
    smoke = smokeMesh();
    G.add(body, smoke);
    G.visible = false;
    G.userData.dyn = true;
    G.name = "death";
  }
  // Πρόγραμμα σχεδίασης, υφές και σχήμα ανεβαίνουν πριν φανεί: τη στιγμή που τον καλεί ο παίκτης δεν κολλά τίποτα.
  function warm() {
    try {
      const lamps = [], box = new THREE.Scene();
      scene.traverse((o) => o.isLight && o.layers.test(cam.layers) && !LIGHTS.src.includes(o) && lamps.push(o));
      box.fog = scene.fog;
      box.environment = scene.environment;
      box.children = lamps.concat(Object.create(body, { children: { value: [] } }), Object.create(smoke, { children: { value: [] } }));
      if (typeof POST !== "undefined" && POST.on) rend.setRenderTarget(POST.dummy);
      rend.compile(box, cam);
      rend.setRenderTarget(null);
      [body.material.map, body.material.normalMap, body.material.roughnessMap, U.uN.value].forEach((t) => t && t.image && rend.initTexture && rend.initTexture(t));
    } catch (e) {
      console.warn("Ο Θάνατος δεν ζεστάθηκε.", e);
    }
  }
  DEATH.load = () =>
    asked ||
    (asked = new Promise((ok) => {
      if (!THREE.GLTFLoader) return (DEATH.state = "bad"), ok(false);
      DEATH.state = "loading";
      const no = (e) => {
        console.warn("Ο Θάνατος δεν φόρτωσε.", e);
        DEATH.state = "bad";
        asked = null; // στην επόμενη κλήση ξαναδοκιμάζει
        ok(false);
      };
      new THREE.GLTFLoader().load(DEATH.FILE, (f) => {
        try {
          make(f);
        } catch (e) {
          return no(e);
        }
        warm();
        DEATH.state = "ready";
        ok(true);
      }, undefined, no);
    }));

  // ---- Πόσος χώρος υπάρχει εδώ; Μία φορά, τη στιγμή που βγαίνει ----
  const ray = new THREE.Raycaster(), V = new THREE.Vector3(), W = new THREE.Vector3(), Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), E = new THREE.Euler();
  ray.layers.enable(3);
  function room(x, y, z, yaw, list) {
    const R = { top: 9, side: 9 };
    try {
      const L = list && list.length ? list : camOccluders(), far = (dx, dy, dz, ox, oy, oz, m) => {
        ray.set(V.set(ox, oy, oz), W.set(dx, dy, dz));
        ray.near = 0.01;
        ray.far = m;
        const h = ray.intersectObjects(L, false)[0];
        return h ? h.distance : m;
      }, c = Math.cos(yaw), s = Math.sin(yaw);
      for (const k of [0, -0.9, 0.6]) R.top = Math.min(R.top, 1.2 + far(0, 1, 0, x + c * k, y + 1.2, z - s * k, 6));
      R.side = Math.min(far(c, 0, -s, x, y + 1.5, z, 2), far(-c, 0, s, x, y + 1.5, z, 2));
    } catch (e) {}
    return R;
  }
  DEATH.room = room;

  // ---- Ήχος: του Πέτρου (js/08e-dread.js). Ανάσα, δρεπάνι, και η καμπάνα ακριβώς στη διαταγή. Ώσπου να κατέβει, το συνθεσάιζερ ----
  const sound = (k) => {
    if (opt && opt.mute) return;
    if (typeof DREAD !== "undefined" && DREAD.death(k, !opt || opt.auto !== false ? T.rise + T.reach : 0)) return;
    if (k === "breath") {
      if (!AC || AC.state !== "running" || mMute || state === "paused") return;
      const t = AC.currentTime, d = 1.5, n = (AC.sampleRate * d) | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
      s.buffer = b;
      f.type = "bandpass";
      f.Q.value = 1.6;
      f.frequency.setValueAtTime(170, t);
      f.frequency.exponentialRampToValueAtTime(520, t + 0.75);
      f.frequency.exponentialRampToValueAtTime(130, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f);
      f.connect(g);
      g.connect(AOUT());
      s.start(t);
      snd(52, 1.3, "sine", 0.4, -16);
    } else if (k === "bell") [[98, 3.2, 0.34], [196.5, 2.6, 0.2], [233, 2.2, 0.15], [294, 1.7, 0.1], [392, 1.3, 0.07], [527, 0.8, 0.045]].forEach(([f, d, v]) => snd(f, d, "sine", v, -1.5));
    else snd(74, 0.9, "sine", 0.3, -34), noise(0.7, 0.07);
  };
  DEATH.sound = sound;

  // ---- Στάση ----
  // Το σχήμα είναι φτιαγμένο στη στάση της διαταγής (γωνίες 0). Όλες οι γωνίες είναι στους άξονες του σώματος.
  const WAG = ["rag", "rag2"], rot = (n, x, y, z) => B[n].quaternion.setFromEuler(E.set(x, y, z, "YXZ")),
    FING = ["thumb", "index", "middle", "ring", "pinky"],
    AX = new THREE.Vector3(),
    level = (n, k) => { // το κρεμαστό μέρος μένει κατακόρυφο όσο κι αν στρίψει το χέρι (k: πόσο)
      Qa.identity();
      for (let b = B[n].parent; b && b.isBone && b !== B.root; b = b.parent) Qa.premultiply(b.quaternion);
      // κρατά το πού κοιτά το χέρι (στροφή γύρω από τον κατακόρυφο), χάνει μόνο την κλίση του
      Qb.set(0, Qa.y, 0, Qa.w).normalize();
      B[n].quaternion.identity().slerp(Qa.invert().multiply(Qb), k);
    };
  function pose(up, hit, bow, t) {
    // up: δρεπάνι ψηλά, hit: χέρι απλωμένο, bow: πόσο σκυφτός
    const br = Math.sin(t * 1.25), sl = Math.sin(t * 0.63 + 1), st = low * 0.24;
    const ln = -U.uLag.value.y * 0.16; // γέρνει λίγο προς τα εκεί που πάει
    rot("waist", ln + bow * 0.42 + st + br * 0.008 - hit * 0.03, sl * 0.02 + hit * 0.06, sl * 0.008);
    rot("chest", bow * 0.38 + st * 0.6 + br * 0.014 - up * 0.05, hit * 0.09 + gaze * 0.22, sl * 0.012);
    rot("head", bow * 0.55 - st * 0.9 + 0.05 - hit * 0.07 - br * 0.01, sl * 0.05 - hit * 0.10 + gaze * 0.78, 0.03 * sl);
    B.head.position.copy(B.head.userData.p0);
    // δρεπάνι: το χέρι ανεβαίνει, το ξύλο μένει σχεδόν όρθιο
    const a = -0.34 * up + tuck * 0.35 + bow * 0.12, f = -0.10 * up;
    rot("armR", 0.05 * br * 0.3, tuck * 0.45, a);
    rot("foreR", 0, tuck * 0.35, f);
    rot("scythe", -(bow * 0.8 + st * 1.6) * 0.92, -tuck * 0.5 - hit * 0.15, -(a + f) * 0.86 + 0.02 * sl);
    // ελεύθερο χέρι: χαμηλά μπροστά στο σώμα ➜ απλωμένο με ανοιχτή παλάμη
    const r = 1 - hit;
    rot("armL", r * 0.26 + tuck * -0.2 * hit, r * -0.10 - tuck * 0.35, r * -0.44 + br * 0.012 + hit * 0.02);
    rot("foreL", r * -0.10, r * -0.34, r * -0.14 + sl * 0.01);
    rot("handL", r * 0.22 - hit * 0.05, r * -0.1, r * -0.30 + hit * br * 0.03);
    AX.fromArray(X.fwd).cross(V.fromArray(X.palm)).normalize();
    for (let i = 0; i < 5; i++) {
      const n = FING[i], w = 0.03 * Math.sin(t * 1.9 + i * 0.9), c = r * (i ? 0.34 : 0.2) + w - hit * 0.05;
      B[n + "0"].quaternion.setFromAxisAngle(AX, c);
      B[n + "1"].quaternion.setFromAxisAngle(AX, c * 1.5);
    }
    level("drapeL", 0.92);
    level("drapeR", 0.85);
    const w = Math.sin(t * 1.55), w2 = Math.cos(t * 1.2 + 0.6);
    B.drapeL.quaternion.multiply(Qb.setFromEuler(E.set(0.05 * w2, 0, 0.05 * w + 0.10 * hit * (1 - hit) * 4)));
    B.drapeR.quaternion.multiply(Qb.setFromEuler(E.set(0.04 * w, 0, 0.04 * w2 - 0.08 * up * (1 - up) * 4)));
    level("loop", 0.8);
    B.loop.quaternion.multiply(Qb.setFromEuler(E.set(0.03 * w2, 0, 0.055 * w)));
    if (opt && opt.sheet) { // η στάση του φύλλου του Πέτρου, μόνο για σύγκριση: χέρια κάτω, χωρίς δρεπάνι
      ["waist", "chest", "head", "root"].forEach((n) => rot(n, 0, 0, 0));
      const aim = (n, to, x, y, z) => { // στρίβει το κόκαλο n ώστε το επόμενο (ή η φορά) να δείχνει στο (x, y, z)
        Qa.identity();
        for (let b = B[n].parent; b && b.isBone; b = b.parent) Qa.premultiply(b.quaternion);
        B[n].quaternion.setFromUnitVectors(V.copy(to).normalize(), W.set(x, y, z).normalize().applyQuaternion(Qa.invert()));
      };
      aim("armL", B.foreL.userData.p0, 0.36, -0.92, 0.05), aim("foreL", B.handL.userData.p0, 0.42, -0.9, 0.12), aim("armR", B.foreR.userData.p0, -0.36, -0.92, 0.05), aim("foreR", B.handR.userData.p0, -0.42, -0.9, 0.12);
      aim("handL", AX.fromArray(X.fwd), 0.2, -1, 0.1);
      AX.fromArray(X.fwd).cross(V.fromArray(X.palm)).normalize();
      FING.forEach((n) => (B[n + "0"].quaternion.setFromAxisAngle(AX, 0.22), B[n + "1"].quaternion.setFromAxisAngle(AX, 0.3)));
      level("drapeL", 0.92), level("drapeR", 0.92), B.scythe.scale.setScalar(0.001);
    } else B.scythe.scale.setScalar(1);
    for (let i = 0; i < 2; i++) level(WAG[i], 0.95), B[WAG[i]].quaternion.multiply(Qb.setFromEuler(E.set(0.07 * w2, 0, (i ? 0.05 : 0.1) * Math.sin(t * 1.9 + i) - 0.25 * up * (1 - up) * 2)));
  }

  // ---- Ζωή ----
  // Πόσο σκύβει, μαζεύεται και μικραίνει για τον χώρο όπου βρίσκεται. k: πόσο πλησιάζει τον στόχο σε αυτό το καρέ
  DEATH.fit = (R) => ((DEATH.top = fT = R.top), (fS = R.side));
  const size = (k) => {
    const l = ease(3.2, 2.5, fT);
    low += (l - low) * k;
    tuck += (ease(1.5, 0.95, fS) - tuck) * k;
    S += (Math.min(1, Math.max(0.6, (fT - 0.07) / mix(3.1, 2.76, l))) - S) * k;
    U.uK.value = U.uH.value = DEATH.size = S;
  };
  DEATH.at = (x, z, yaw, vx, vz) => {
    const G = DEATH.g, c = Math.cos(yaw), s = Math.sin(yaw);
    if (!G) return;
    G.position.x = x;
    G.position.z = z;
    G.rotation.y = yaw;
    U.uLag.value.set(-(vx * c - vz * s) * 0.13 / S, -(vx * s + vz * c) * 0.13 / S);
  };
  DEATH.spawn = (x, z, yaw = 0, o = {}) => {
    if (DEATH.state !== "ready") return DEATH.load(), false;
    if (!DEATH.gone) DEATH.clear();
    opt = Object.assign({ y: typeof PL !== "undefined" ? PL.y : 0, t: T.all, auto: true }, o);
    const G = DEATH.g, R = opt.top ? { top: opt.top, side: opt.side || 9 } : room(x, opt.y, z, yaw, opt.list);
    // Με το δρεπάνι σηκωμένο φτάνει τα 3,05 μ. Κάτω από χαμηλό ταβάνι σκύβει, δεν το σηκώνει τόσο, και μικραίνει όσο χρειάζεται.
    DEATH.fit(R);
    size(1);
    TR = opt.rise || T.rise;
    TS = T.sink;
    ck = DEATH.calm ? 1 : 0;
    gaze = 0;
    U.uLag.value.set(0, 0);
    G.position.set(x, opt.y, z);
    G.rotation.set(0, yaw, 0);
    G.scale.setScalar(S);
    U.uFloor.value = opt.y + 0.012;
    Object.assign(DEATH, { t: 0, gone: false, phase: "rise", hit: 0, size: S });
    tG = opt.auto ? TR : -1;
    tL = opt.t ? Math.max(TR + 0.2, opt.t - T.sink) : -1;
    froze = false;
    if (G.parent !== scene) scene.add(G);
    G.visible = true;
    if (!opt.hush) sound("breath");
    frame();
    return true;
  };
  DEATH.gesture = () => DEATH.phase === "stand" && (tG = DEATH.t);
  DEATH.leave = (s) => !DEATH.gone && DEATH.phase !== "sink" && ((TS = s || T.sink), (tL = DEATH.t));
  DEATH.clear = () => {
    if (DEATH.g && DEATH.g.parent && !DEATH.keep) scene.remove(DEATH.g);
    if (DEATH.gone) return;
    DEATH.g.visible = false;
    Object.assign(DEATH, { gone: true, phase: "", hit: 0 });
  };
  function frame() {
    const t = DEATH.t, G = DEATH.g, sk = tL >= 0 && t >= tL ? clamp1((t - tL) / TS) : 0, rk = clamp1(t / TR), ta = TR === T.rise ? t : (t * T.rise) / TR; // ta: ο χρόνος της αρχής, όταν βγαίνει πιο γρήγορα
    DEATH.phase = sk > 0 ? "sink" : rk < 1 ? "rise" : "stand";
    const g = tG >= 0 ? t - tG : -1, up = ease(0, 0.6, g) * (1 - 0.55 * ease(1.75, 2.6, g)) * (1 - ck) + 0.45 * ck, hit = out3((g - 0.22) / (T.reach - 0.22)) * (1 - 0.35 * ease(2.0, 3.0, g)) * (1 - ck);
    DEATH.hit = g < 0 ? 0 : clamp1((g - 0.22) / (T.reach - 0.22));
    gaze = ck * (0.62 * Math.sin(t * 0.7 + 0.5) + 0.2 * Math.sin(t * 0.31));
    const bow = (1 - ease(0.35, 1.25, ta)) * 0.9 + sk * 0.7;
    pose(up * (1 - sk * 0.6) * (1 - low * 0.55), hit * (1 - sk * 0.5), bow, t);
    // βγαίνει από το πάτωμα μέσα στον καπνό, και γλιστρά λίγο πάνω κάτω
    B.root.position.y = -1.75 * Math.pow(1 - ease(0, 1, rk), 1.5) - 1.9 * sk * sk + 0.02 * Math.sin(t * 1.4) * rk;
    U.uT.value = t + 3;
    U.uShow.value = Math.min(ease(0.12, 1, rk), 1 - ease(0.1, 0.95, sk));
    U.uGust.value = 1 + 1.3 * (1 - ease(0.5, 1.8, ta)) + 1.1 * hit * (1 - ease(0.7, 1.9, g)) + 1.2 * sk;
    U.uCol.value = Math.max(ease(0, 0.16, rk) * (1 - ease(0.85, 2.0, ta)), ease(0, 0.25, sk) * (1 - ease(0.7, 1, sk) * 0.25));
    U.uMist.value = ease(0.2, 1, rk) * (1 - sk);
    U.uFade.value = ease(0, 0.13, rk) * (1 - ease(0.62, 1, sk));
    U.uEyes.value = ease(0.62, 0.95, rk) * (1 - ease(0, 0.45, sk)) * (0.8 + 0.35 * hit);
    // Στο χιόνι έχει ήδη φως: εκεί μένει μαύρος, χωρίς το δικό του
    const out = typeof moon !== "undefined" && moon.intensity > 0.02;
    U.uLift.value = out ? 0.35 : 1.1;
    U.uDim.value = out ? 0.58 : 0.84;
    U.uAir.value = out ? 1.6 : 1;
    // μακριά τον σκεπάζει η ομίχλη του χώρου, όπως όλα
    const F = scene.fog, d = cam.position.distanceTo(G.position), q = F ? (F.isFogExp2 ? Math.exp(-F.density * F.density * d * d) : 1 - clamp1((d - F.near) / (F.far - F.near))) : 1;
    U.uFade.value *= mix(0.15, 1, q);
    G.updateMatrixWorld(true);
    B.head.updateWorldMatrix(true, false);
    const h = X.bones[3][2];
    for (let i = 0; i < 2; i++) {
      const u = i ? U.uE2 : U.uE1;
      u.value.set((i ? 1 : -1) * X.eyes[0] - h[0], X.eyes[1] - h[1], X.eyes[2] - h[2]);
      B.head.localToWorld(u.value);
    }
    cam.updateMatrixWorld();
    const v = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(), m = G.matrixWorld;
    U.uRight.value.setFromMatrixColumn(m, 0).negate().transformDirection(v);
    U.uUp.value.set(0, 1, 0).transformDirection(v);
    U.uFront.value.setFromMatrixColumn(m, 2).transformDirection(v);
    return sk;
  }
  DEATH.step = (dt) => {
    if (DEATH.gone) return;
    if (froze) return void frame();
    const a = DEATH.t, b = (DEATH.t = a + Math.min(dt, 0.1)), hitAt = tG + T.reach;
    if (tG >= 0 && a < hitAt && b >= hitAt) sound("bell");
    if (tL >= 0 && a <= tL && b > tL && TS >= 0.5) sound("sink");
    ck += ((DEATH.calm ? 1 : 0) - ck) * Math.min(1, dt * 2.6);
    size(Math.min(1, dt * 3));
    if (tL >= 0 && b >= tL + TS) return DEATH.clear();
    frame();
  };
  // Μόλις παίξει η μορφή, κατεβαίνει. Μία ματιά το δευτερόλεπτο ώσπου να ζητηθεί, μετά τίποτα.
  const look = setInterval(() => {
    if (DEATH.state !== "no") return clearInterval(look);
    try {
      if (state === "play" && window.SG_FORM && window.SG_FORM.now() === DEATH.FORM) DEATH.load();
    } catch (e) {}
  }, 1000);
  DEATH.debug = async (far, at = 2.3, o = {}) => {
    if (far === undefined) return DEATH.clear();
    if (!(await DEATH.load())) return false;
    const d = cam.getWorldDirection(new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1, s = o.side || 0, x = PL.x + (d.x * far - d.z * s) / l, z = PL.z + (d.z * far + d.x * s) / l;
    DEATH.spawn(x, z, Math.atan2(cam.position.x - x, cam.position.z - z) + (o.turn || 0), Object.assign({ t: 0, mute: true }, o));
    DEATH.t = at;
    froze = at !== null && !o.live;
    frame();
    return true;
  };
  DEATH.freeze = (t) => ((froze = t !== null), froze && ((DEATH.t = t), frame()));
  if (/[?&]death\b/.test(location.search)) addEventListener("keydown", (e) => e.key === "9" && (DEATH.gone ? DEATH.debug(5, 0, { live: true, t: T.all, mute: false }) : DEATH.clear()));
})();
