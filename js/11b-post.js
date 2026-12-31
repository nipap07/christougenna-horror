// Τελική επεξεργασία της εικόνας, σαν τον «κολορίστα» μιας ταινίας.
//
// Ο κόσμος δεν ζωγραφίζεται πια κατευθείαν στην οθόνη αλλά σε έναν κρυφό πίνακα με πλήρη γκάμα φωτός (HDR,
// πολύ πιο φωτεινά και σκοτεινά από όσα δείχνει μια οθόνη). Από εκεί βγαίνει η τελική εικόνα με ένα πέρασμα:
//   - σκίαση στις γωνίες και κάτω από τα αντικείμενα (SSAO), που «καθίζει» τα πράγματα στο πάτωμα,
//   - λάμψη γύρω από φλόγες, λάμπες και μάτια (bloom),
//   - η δέσμη του φακού μέσα στη σκόνη, με μαλακές άκρες (παλιά ήταν ένας κώνος με ορατούς κύκλους),
//   - τονισμός χρωμάτων ανά χώρο, σκοτεινές άκρες, και λεπτός κόκκος που κρύβει τις «σκάλες» στα σκοτάδια.
// Όλη η δουλειά γίνεται σε μικρότερη ανάλυση όπου δεν φαίνεται, για να μένει γρήγορη.
//
// Αν η συσκευή δεν υποστηρίζει τον πίνακα HDR (το ελέγχει το HDR_OK στο js/01-core.js, ζωγραφίζοντας και
// διαβάζοντας μια δοκιμαστική εικόνα), το παιχνίδι ζωγραφίζει όπως πριν. Με ?nopost κλείνει για σύγκριση.
const POST = (() => {
  const P = { on: HDR_OK, danger: 0, beam: 0, pr: 1, beamC: new THREE.Color(1, 0.9, 0.74) }; // beamC: χρώμα της δέσμης του φακού (js/33-road.js)
  if (!P.on) return P;
  rend.toneMapping = THREE.NoToneMapping; // ο τονισμός γίνεται εδώ, στο τέλος
  document.documentElement.classList.add("post"); // σβήνει τις παλιές στρώσεις CSS (σκοτεινές άκρες, κόκκινο πλαίσιο)
  // Στον πίνακα HDR τα ημιδιάφανα (λάμψεις, σκόνη, ομίχλη) αθροίζονται σε γραμμικό φως και βγαίνουν πολύ πιο
  // έντονα απ' ό,τι στην οθόνη. Η διαφάνεια διορθώνεται ώστε να φαίνονται όπως τα είχε ρυθμίσει το παιχνίδι.
  THREE.ShaderChunk.premultiplied_alpha_fragment =
    "gl_FragColor.a = pow(gl_FragColor.a, 2.2);\n" + THREE.ShaderChunk.premultiplied_alpha_fragment;

  const quad = new THREE.BufferGeometry();
  quad.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const cam0 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sc = new THREE.Scene(),
    tri = new THREE.Mesh(quad);
  tri.frustumCulled = false;
  sc.add(tri);
  const VS = "varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}";
  const mat = (fs, un, add) =>
    new THREE.ShaderMaterial({
      uniforms: un,
      vertexShader: VS,
      fragmentShader: fs,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      transparent: !!add,
      blending: add ? THREE.AdditiveBlending : THREE.NoBlending,
    });
  const v2 = () => ({ value: new THREE.Vector2() }),
    tx = () => ({ value: null });

  // 1. Μικραίνει την εικόνα στο 1/4 και κρατά μόνο ό,τι είναι πραγματικά φωτεινό.
  const mPre = mat(
    `uniform sampler2D t;uniform vec2 px;varying vec2 u;
    vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.));float m=max(c.r,max(c.g,c.b));return c*smoothstep(1.05,2.6,m)/(1.+m*.12);}
    void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}`,
    { t: tx(), px: v2() },
  );
  // 2. Μικραίνει κι άλλο, με μαλακό φίλτρο (Kawase).
  const mDown = mat(
    `uniform sampler2D t;uniform vec2 px;varying vec2 u;
    void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+vec2(-1.,-1.)*px).rgb+texture2D(t,u+vec2(1.,-1.)*px).rgb+texture2D(t,u+vec2(-1.,1.)*px).rgb+texture2D(t,u+vec2(1.,1.)*px).rgb;gl_FragColor=vec4(c/8.,1.);}`,
    { t: tx(), px: v2() },
  );
  // 3. Ξαναμεγαλώνει και προστίθεται στο προηγούμενο επίπεδο.
  const mUp = mat(
    `uniform sampler2D t;uniform vec2 px;uniform float k;varying vec2 u;
    void main(){vec3 c=texture2D(t,u+vec2(-2.,0.)*px).rgb+texture2D(t,u+vec2(2.,0.)*px).rgb+texture2D(t,u+vec2(0.,-2.)*px).rgb+texture2D(t,u+vec2(0.,2.)*px).rgb;
    c+=2.*(texture2D(t,u+vec2(-1.,1.)*px).rgb+texture2D(t,u+vec2(1.,1.)*px).rgb+texture2D(t,u+vec2(1.,-1.)*px).rgb+texture2D(t,u+vec2(-1.,-1.)*px).rgb);gl_FragColor=vec4(c/12.*k,1.);}`,
    { t: tx(), px: v2(), k: { value: 1 } },
    true,
  );
  // 4. Σκίαση γωνιών: για κάθε σημείο κοιτάζει 9 γειτονικά και μετρά πόσο «κλεισμένο» είναι.
  const mAO = mat(
    `uniform sampler2D d;uniform vec2 px,pj,nf,fs;varying vec2 u;
    float vz(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
    // το σημείο στο κέντρο του εικονοστοιχείου που διαβάζεται: αλλιώς βγαίνουν λεπτές ψεύτικες γραμμές σε λείες επιφάνειες
    vec3 P(vec2 q){q=(floor(q*fs)+.5)/fs;float z=vz(texture2D(d,q).r);return vec3((q*2.-1.)*pj*z,z);}
    void main(){
      vec3 p=P(u);
      if(p.z>40.){gl_FragColor=vec4(1.,1.,1.,1.);return;}
      vec3 r=P(u+vec2(px.x,0.))-p,l=p-P(u-vec2(px.x,0.)),t=P(u+vec2(0.,px.y))-p,b=p-P(u-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      if(dot(n,p)>0.)n=-n;
      float R=.62,rs=clamp(R/(p.z*pj.y)*.5,px.y*2.,.16),a=0.;
      float f=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
      for(int i=0;i<9;i++){
        float s=(float(i)+.5)/9.,g=f+s*17.6;
        vec3 q=P(u+vec2(cos(g)*px.x/px.y,sin(g))*rs*s)-p;
        float vv=dot(q,q),vn=dot(q,n)-.02-.004*p.z,w=max(R*R-vv,0.);
        a+=w*w*w*max(vn/(.01+vv),0.);
      }
      float ao=max(0.,1.-a*5./(pow(R,6.)*9.)*.62);
      float z=clamp(p.z/40.,0.,1.)*255.;
      gl_FragColor=vec4(ao,floor(z)/255.,fract(z),1.);
    }`,
    { d: tx(), px: v2(), pj: v2(), nf: v2(), fs: v2() },
  );
  // Σβήνει τον κόκκο της σκίασης: μέσος όρος 3×3 γειτόνων στην ίδια απόσταση.
  const mBlur = mat(
    `uniform sampler2D a;uniform vec2 px;varying vec2 u;
    void main(){vec4 c=texture2D(a,u);float z=(c.g*255.+c.b)/255.,o=0.,w=0.;
      for(int i=0;i<9;i++){vec4 q=texture2D(a,u+vec2(float(i-(i/3)*3)-1.,float(i/3)-1.)*px);float k=1./(.0012+abs((q.g*255.+q.b)/255.-z));o+=q.r*k;w+=k;}
      gl_FragColor=vec4(o/w,c.gb,1.);}`,
    { a: tx(), px: v2() },
  );
  // 5. Τελικό πέρασμα.
  const mEnd = mat(
    `uniform sampler2D t,b,a,d;uniform vec2 px,ax,pj,nf;uniform float ex,time,danger,still,beam,sh,fog,bk,ak;uniform vec3 gain,lift,bc;varying vec2 u;
    vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return a/b;}
    vec3 aces(vec3 c){
      const mat3 I=mat3(vec3(.59719,.076,.0284),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));
      const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));
      return clamp(O*fit(I*(c*ex/.6)),0.,1.);}
    float vz(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
    float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec3 c=texture2D(t,u).rgb;
      if(sh>0.){ // λίγη οξύτητα όταν ο πίνακας είναι μικρότερος από την οθόνη
        vec3 n=texture2D(t,u+vec2(0.,px.y)).rgb,s=texture2D(t,u-vec2(0.,px.y)).rgb,e=texture2D(t,u+vec2(px.x,0.)).rgb,w=texture2D(t,u-vec2(px.x,0.)).rgb;
        vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));
        c=clamp(c+(c-(n+s+e+w)*.25)*sh,lo,hi);}
      float z=vz(texture2D(d,u).r);
      if(ak>0.){ // σκίαση: τέσσερα δείγματα, μόνο από επιφάνειες στην ίδια απόσταση
        float o=0.,wt=0.,zc=min(z,40.)/40.;
        for(int i=0;i<4;i++){vec4 q=texture2D(a,u+(vec2(i==1||i==3?1.:-1.,i>1?1.:-1.))*ax);float zz=(q.g*255.+q.b)/255.,w=1./(.0015+abs(zz-zc));o+=q.r*w;wt+=w;}
        o/=wt;
        float fo=fog*z,lum=max(c.r,max(c.g,c.b));
        o=mix(1.,o,ak*exp(-fo*fo)*(1.-.55*clamp(lum*.7,0.,1.)));
        c*=o;}
      vec2 q=u-.5;q.x*=pj.x/pj.y;
      float r2=length(q-vec2(.012,-.012));
      c+=bc*beam*pow(max(0.,1.-r2*1.75),1.6)*(1.-exp(-max(0.,min(z,16.)-1.6)*.14));
      c+=texture2D(b,u).rgb*bk;
      c=aces(c);
      c=pow(c,vec3(1.)/(1.+lift))*gain;
      float v=length((u-.5)*vec2(1.18,1.3)),edge=smoothstep(.36,.95,v);
      c*=1.-.46*edge;
      c=mix(c,vec3(dot(c,vec3(.3,.56,.14)))*vec3(.8,.95,1.1)*.92,still*.86); // ο χρόνος σταμάτησε (js/34-powers.js)
      c=mix(c,vec3(.3,.0,.01),danger*.9*smoothstep(.56,1.02,v));
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      float g=h(gl_FragCoord.xy+fract(time*vec2(7.13,3.77))*173.)+h(gl_FragCoord.yx*1.37+fract(time*5.31)*91.)-1.;
      c+=g*(.028-.018*max(c.r,max(c.g,c.b)));
      gl_FragColor=vec4(c,1.);}`,
    {
      t: tx(), b: tx(), a: tx(), d: tx(), px: v2(), ax: v2(), pj: v2(), nf: v2(), ex: { value: 1 }, time: { value: 0 }, danger: { value: 0 }, still: { value: 0 },
      beam: { value: 0 }, bc: { value: P.beamC }, sh: { value: 0 }, fog: { value: 0 }, bk: { value: 0.5 }, ak: { value: 1 },
      gain: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3(0, 0, 0) },
    },
  );

  let rt = null,
    ao = null,
    ab = null,
    bl = [];
  const plain = (w, h, type) =>
    new THREE.WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), {
      type,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
  P.dummy = plain(2, 2, THREE.HalfFloatType); // για το ζέσταμα των προγραμμάτων (js/40-speed.js)
  cone.layers.mask = 0; // ο παλιός φωτεινός κώνος· τη δέσμη την κάνει το τελικό πέρασμα
  const free = () => {
    if (rt) rt.depthTexture.dispose(), rt.dispose();
    if (ao) ao.dispose(), ab.dispose();
    bl.forEach((q) => q.dispose());
    bl = [];
  };
  // pr: εικονοστοιχεία του κρυφού πίνακα ανά σημείο της οθόνης. Ο καμβάς μένει στην πλήρη ανάλυση, ώστε οι
  // αλλαγές ποιότητας να μη φαίνονται σαν «σκαλιά» στις άκρες.
  P.scale = function (pr) {
    P.pr = pr;
    const top = Math.min(window.devicePixelRatio || 1, 3);
    rend.setPixelRatio(pr >= 1.9 ? top : Math.min(top, 2));
    rend.setSize(VW(), VH());
    const w = Math.round(VW() * pr),
      h = Math.round(VH() * pr);
    free();
    rt = new THREE.WebGLMultisampleRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      stencilBuffer: false,
      depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType),
    });
    rt.samples = pr > 2.2 ? 2 : 4;
    ao = plain(w / 2, h / 2, THREE.UnsignedByteType);
    ab = plain(w / 2, h / 2, THREE.UnsignedByteType);
    [ao, ab].forEach((q) => (q.texture.minFilter = q.texture.magFilter = THREE.NearestFilter));
    let bw = w / 4,
      bh = h / 4;
    for (let i = 0; i < 5 && bh > 6; i++) {
      bl.push(plain(bw, bh, THREE.HalfFloatType));
      bw /= 2;
      bh /= 2;
    }
  };
  const pass = (m, to, keep) => {
    tri.material = m;
    rend.setRenderTarget(to);
    rend.autoClear = !keep;
    rend.render(sc, cam0);
    rend.autoClear = true;
  };
  const px = (u, t) => u.value.set(1 / t.width, 1 / t.height);

  // Τόνος κάθε χώρου: ζεστό σπίτι, γαλάζιο έξω, άρρωστο πράσινο-κίτρινο στη φυλακή.
  const TONE = {
      house: [1.03, 1.0, 0.955, 0.02, 0.012, 0.03],
      out: [0.97, 1.0, 1.05, 0.0, 0.015, 0.05],
      jail: [1.0, 1.015, 0.965, 0.0, 0.02, 0.02],
      fac: [1.02, 0.99, 0.97, 0.02, 0.0, 0.02],
    },
    now = TONE.house.slice();
  // own: άλλη σκηνή στη θέση του κόσμου { scene, cam, ex }, π.χ. το τέρας που σε έπιασε (js/21b-caught.js)
  P.render = function (dt, own) {
    const E = mEnd.uniforms,
      eye = own ? own.cam : cam,
      pjy = Math.tan((eye.fov * Math.PI) / 360),
      pjx = pjy * eye.aspect;
    // ο κόσμος
    if (!own) MOOD.before();
    rend.setRenderTarget(rt);
    rend.render(own ? own.scene : scene, eye);
    if (P.peek && !own) P.peek(rt);
    if (!own) MOOD.after();
    {
      // τα πολλαπλά δείγματα δεν χρειάζονται πια: δεν γράφονται στη μνήμη (μεγάλο κέρδος στα κινητά)
      const gl = rend.getContext(),
        fb = rend.properties.get(rt).__webglMultisampledFramebuffer;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    }
    // σκίαση γωνιών
    const low = P.pr < 1.65;
    if (!low) {
      const A = mAO.uniforms;
      A.d.value = rt.depthTexture;
      px(A.px, ao);
      A.pj.value.set(pjx, pjy);
      A.nf.value.set(eye.near, eye.far);
      A.fs.value.set(rt.width, rt.height);
      pass(mAO, ao);
      mBlur.uniforms.a.value = ao.texture;
      px(mBlur.uniforms.px, ao);
      pass(mBlur, ab);
    }
    // λάμψη
    mPre.uniforms.t.value = rt.texture;
    px(mPre.uniforms.px, rt);
    pass(mPre, bl[0]);
    for (let i = 1; i < bl.length; i++) {
      mDown.uniforms.t.value = bl[i - 1].texture;
      px(mDown.uniforms.px, bl[i - 1]);
      pass(mDown, bl[i]);
    }
    for (let i = bl.length - 1; i > 0; i--) {
      mUp.uniforms.t.value = bl[i].texture;
      px(mUp.uniforms.px, bl[i]);
      mUp.uniforms.k.value = 0.85;
      pass(mUp, bl[i - 1], true);
    }
    // τελικό
    const T = TONE[INT.on ? "out" : PRI.on ? (PRI.fac ? "fac" : "jail") : "house"];
    for (let i = 0; i < 6; i++) now[i] += (T[i] - now[i]) * Math.min(1, dt * 1.5);
    E.gain.value.set(now[0], now[1], now[2]);
    E.lift.value.set(now[3], now[4], now[5]);
    E.t.value = rt.texture;
    E.b.value = bl[0].texture;
    E.a.value = ab.texture;
    E.d.value = rt.depthTexture;
    px(E.px, rt);
    E.ax.value.set(0.5 / ao.width, 0.5 / ao.height);
    E.pj.value.set(pjx, pjy);
    E.nf.value.set(eye.near, eye.far);
    E.ex.value = own ? own.ex : rend.toneMappingExposure;
    E.time.value = (performance.now() / 1000) % 60;
    E.danger.value = own ? 0 : P.danger;
    E.beam.value = own ? 0 : P.beam;
    E.fog.value = scene.fog && !own ? scene.fog.density : 0;
    E.sh.value = rend.getPixelRatio() > P.pr + 0.05 ? 0.35 : 0;
    E.ak.value = low ? 0 : 1;
    pass(mEnd, null);
  };
  P.scale(Math.min(window.devicePixelRatio || 1, 2));
  P.size = () => P.scale(P.pr);
  P.uniforms = mEnd.uniforms;
  return P;
})();
