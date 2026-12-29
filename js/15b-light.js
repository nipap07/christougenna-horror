// Φως και ουρανός: ό,τι κάνει τον χώρο να μοιάζει αληθινός χωρίς να αλλάζει τη λογική του παιχνιδιού.
//   ENV:  τι «καθρεφτίζουν» οι επιφάνειες γύρω τους (γυάλισμα στο πάτωμα, στο μέταλλο, στα μάτια),
//   SKY:  νυχτερινός ουρανός με αστέρια, φεγγάρι και σύννεφα, για την αυλή και τις πίστες,
//   MOON: το φεγγάρι ρίχνει πραγματικές σκιές στην αυλή και στις πίστες,
//   ομίχλη: στον πίνακα HDR τα χρώματά της βγαίνουν ξεθωριασμένα· εδώ σκουραίνει όσο χρειάζεται.
const MOOD = (() => {
  const L = { on: POST.on, env: {}, zone: "", fogK: 1 };
  if (!L.on) return L;

  // ---- Τι καθρεφτίζουν οι επιφάνειες ----
  // Για κάθε χώρο ένα μικρό «δωμάτιο» από χρώματα και λίγες πηγές φωτός, που θολώνεται μία φορά (PMREM).
  const room = (top, wall, floor, lamps) => {
    const s = new THREE.Scene(),
      B = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide }),
      box = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), [B(wall), B(wall), B(top), B(floor), B(wall), B(wall)]);
    s.add(box);
    lamps.forEach((q) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(q[3], q[4]), B(q[5]));
      m.position.set(q[0], q[1], q[2]);
      m.lookAt(0, 0, 0);
      s.add(m);
    });
    return s;
  };
  const DEF = {
    house: [[0.012, 0.009, 0.008], [0.045, 0.03, 0.022], [0.03, 0.018, 0.012],
      [[0, -2, -4.6, 2.4, 1.6, [5, 1.9, 0.5]], [4.7, 2.4, 1, 1.2, 2.4, [0.5, 0.85, 1.7]], [-4.7, 2.4, -1, 1.2, 2.4, [0.5, 0.85, 1.7]], [0, 4.6, 0, 1.6, 1.6, [2.6, 1.7, 0.9]]]],
    out: [[0.012, 0.02, 0.045], [0.05, 0.075, 0.13], [0.16, 0.18, 0.23],
      [[-2, 3, 4.2, 1, 1, [2.2, 2.7, 3.7]], [0, -1, 4.6, 2, 1.2, [0.8, 0.45, 0.18]]]],
    jail: [[0.03, 0.028, 0.024], [0.06, 0.055, 0.045], [0.04, 0.036, 0.03], [[0, 4.6, 0, 1.4, 1.4, [4, 3, 1.8]], [4.7, 2, 0, 0.8, 2, [0.4, 0.6, 1.1]]]],
    fac: [[0.004, 0.004, 0.005], [0.014, 0.013, 0.013], [0.012, 0.011, 0.01], [[4.6, 0, 0, 0.8, 0.8, [1.6, 0.25, 0.1]], [-4.6, 0, 1, 0.8, 0.8, [1.6, 0.25, 0.1]]]],
  };
  try {
    const pm = new THREE.PMREMGenerator(rend);
    for (const k in DEF) L.env[k] = pm.fromScene(room(...DEF[k]), 0.035).texture;
    pm.dispose();
    scene.environment = L.env.house;
  } catch (e) {
    console.warn("Χωρίς χάρτη περιβάλλοντος:", e.message);
  }

  // ---- Ουρανός ----
  const DIR = MOON_DIR, // χαμηλά, αριστερά πίσω από το σπίτι: μακριές σκιές στο χιόνι
    skyM = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { hz: { value: new THREE.Color() }, up: { value: new THREE.Color() }, md: { value: DIR }, t: { value: 0 }, k: { value: 1 }, au: { value: 0 } },
      vertexShader: "varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
      fragmentShader: `uniform vec3 hz,up,md;uniform float t,k,au;varying vec3 d;
        float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
        float fb(vec2 p){return n(p)*.5+n(p*2.03+7.)*.28+n(p*4.1+3.)*.15+n(p*8.3)*.07;}
        void main(){
          vec3 r=normalize(d);float y=max(r.y,0.);
          vec3 c=mix(hz,up,smoothstep(0.,.55,y));
          // αστέρια: ένα το πολύ σε κάθε κελί ενός πλέγματος, με αργό τρεμούλιασμα
          vec2 g=vec2(atan(r.x,r.z)*46.,r.y*62.),i=floor(g),f=fract(g)-.5;float q=h(i);
          vec2 o=vec2(h(i+3.7),h(i+9.1))-.5;float s=1.-smoothstep(0.,.085*(.4+q),length((f-o*.7)*vec2(max(.25,sqrt(1.-r.y*r.y)),1.)));
          c+=vec3(.75,.85,1.)*s*step(.8,q)*(.12+1.1*pow(fract(q*57.),3.))*(.75+.25*sin(t*(1.+q*3.)+q*90.))*smoothstep(.03,.3,y)*k;
          float m=dot(r,md),a=acos(clamp(m,-1.,1.));
          // σύννεφα που περνούν μπροστά από το φεγγάρι
          vec2 w=r.xz/(y+.16)*1.25+vec2(t*.012,t*.004);float cl=smoothstep(.42,.8,fb(w))*smoothstep(.0,.22,y);
          vec3 mu=normalize(cross(md,vec3(0.,1.,0.))),mv=cross(mu,md);vec2 mp=vec2(dot(r,mu),dot(r,mv))/.08;
          float disc=(1.-smoothstep(.94,1.,length(mp)))*step(0.,m),ma=.62+.42*smoothstep(.3,.7,fb(mp*1.6+4.));
          c+=vec3(1.,.96,.88)*disc*ma*3.2*k*(1.-cl*.82);
          c+=vec3(.5,.62,.85)*(.16*exp(-max(0.,a-.07)*8.)+.05*exp(-a*2.6))*k;
          // βόρειο σέλας (μόνο στις πίστες): δύο ταινίες φωτός που κυματίζουν χαμηλά στον βορρά
          if(au>0.&&r.z<.35&&r.y>.02){
            vec3 ac=vec3(0.);
            for(int i=0;i<9;i++){
              float q2=float(i)/9.;vec2 p=r.xz/(r.y+.06)*(1.+q2*.85)*.55;
              float w1=p.y+2.1+sin(p.x*.9+t*.05)*.75+sin(p.x*2.3-t*.08+1.)*.22,w2=p.y+3.9+sin(p.x*.55-t*.04)*1.1;
              float b=(1./(1.+w1*w1*22.)+.55/(1.+w2*w2*14.))*(.4+.6*n(vec2(p.x*5.,t*.2+q2*.5)));
              ac+=mix(vec3(.1,.95,.48),vec3(.5,.18,.85),q2)*b*(1.-q2)*exp(-q2*1.3);
            }
            c+=ac*.085*smoothstep(.02,.2,r.y)*smoothstep(.35,-.1,r.z)*au*(1.-cl*.6);
          }
          c=mix(c,hz*1.5+vec3(.4,.5,.7)*(.10*exp(-a*3.))*k,cl*.75);
          gl_FragColor=vec4(c,1.);
        }`,
    }),
    sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skyM);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  sky.userData.dyn = true;
  sky.visible = false;
  scene.add(sky);
  L.sky = sky;

  // ---- Φεγγάρι με σκιές ----
  // Ο χάρτης σκιών του ακολουθεί τον παίκτη με βήματα ενός ολόκληρου κόκκου, για να μην τρεμοπαίζουν οι
  // άκρες των σκιών όσο περπατά. Οι σκιές του ανάβουν μόνο έξω (αυλή, πίστες): μέσα στο σπίτι δεν χρειάζονται.
  const SPAN = 34,
    RES = 2048,
    ax = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), DIR).normalize(),
    ay = new THREE.Vector3().crossVectors(DIR, ax);
  moon.shadow.mapSize.set(RES, RES);
  moon.shadow.bias = -0.0012;
  moon.shadow.normalBias = 0.03;
  Object.assign(moon.shadow.camera, { left: -SPAN, right: SPAN, top: SPAN, bottom: -SPAN, near: 10, far: 170 });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.autoUpdate = false;
  scene.add(moon.target);
  const C = new THREE.Vector3();
  function moonFollow() {
    const st = (2 * SPAN) / RES;
    C.set(PL.x, 0, PL.z);
    const u = C.dot(ax),
      w = C.dot(ay);
    C.addScaledVector(ax, Math.round(u / st) * st - u).addScaledVector(ay, Math.round(w / st) * st - w);
    moon.target.position.copy(C);
    moon.position.copy(C).addScaledVector(DIR, 90);
    // Το js/40-speed.js «παγώνει» όσα δεν κινούνται: εδώ οι θέσεις γράφονται ρητά, αλλιώς το φεγγάρι
    // συνεχίζει να σημαδεύει το κέντρο του κόσμου.
    [moon, moon.target].forEach((o) => {
      o.updateMatrix();
      o.matrixWorld.copy(o.matrix);
    });
    moon.shadow.needsUpdate = moon.intensity > 0.02; // κάτω από το κατάστρωμα δεν φτάνει φεγγάρι
  }

  // ---- Κάθε καρέ, λίγο πριν ζωγραφιστεί ο κόσμος ----
  const F0 = new THREE.Color(),
    FOGK = { house: 0.42, out: 0.24, jail: 0.5, fac: 0.8 },
    GAIN = { house: 2, out: 1.25, jail: 0.8, fac: 1.3 }; // οι λάμπες φωτίζουν πιο δυνατά γύρω τους, το σκοτάδι ανάμεσα μένει
  L.before = function () {
    const z = INT.on ? "out" : PRI.on ? (PRI.fac ? "fac" : "jail") : "house";
    if (z !== L.zone) {
      L.zone = z;
      if (L.env[z]) scene.environment = L.env[z];
      moon.castShadow = z === "out";
      LIGHTS.gain = GAIN[z];
    }
    // ομίχλη και φόντο με το ίδιο, πιο σκούρο χρώμα
    F0.copy(scene.fog.color);
    scene.fog.color.multiplyScalar(FOGK[z]);
    scene.background.copy(scene.fog.color);
    sky.visible = z === "out";
    if (!sky.visible) return;
    const U = skyM.uniforms;
    U.hz.value.copy(scene.fog.color);
    U.up.value.copy(scene.fog.color).multiplyScalar(0.22);
    U.t.value = performance.now() / 1000;
    // σε πίστα με θύελλα (Γροιλανδία) ο καιρός σκεπάζει αστέρια, φεγγάρι και σέλας
    const veil = (LVL.on && LVL.veil) || 0;
    if (veil) U.up.value.lerp(U.hz.value, veil);
    U.au.value = LVL.on ? (LVL.lights || 1) * (1 - veil) : 0;
    U.k.value = INT.back ? 0.35 : 1 - veil; // όταν ο Στρατηγός περιμένει έξω, ο ουρανός είναι κόκκινος και το φεγγάρι θαμπό
    moonFollow();
  };
  L.after = function () {
    scene.fog.color.copy(F0);
  };
  return L;
})();
