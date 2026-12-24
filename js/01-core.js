const $ = (id) => document.getElementById(id);
const TOUCH = "ontouchstart" in window || navigator.maxTouchPoints > 0;
// Το παιχνίδι παίζεται μόνο με το κινητό στο πλάι. Αν το κινητό είναι όρθιο, ολόκληρη η σελίδα
// ζωγραφίζεται γυρισμένη κατά 90° (κλάση "rot" στο <html>, βλέπε css/style.css), ώστε ο παίκτης να
// βλέπει την πλάγια εικόνα και να γυρίσει το κινητό. Γι' αυτό ο κώδικας δεν διαβάζει ποτέ απευθείας
// το μέγεθος του παραθύρου ή τη θέση ενός αγγίγματος: περνά από τις παρακάτω συναρτήσεις, που
// δίνουν πάντα τιμές «όπως τις βλέπει το παιχνίδι».
const ROT = () => TOUCH && window.innerHeight > window.innerWidth,
  VW = () => (ROT() ? window.innerHeight : window.innerWidth),
  VH = () => (ROT() ? window.innerWidth : window.innerHeight),
  cX = (e) => (ROT() ? e.clientY : e.clientX),
  cY = (e) => (ROT() ? window.innerWidth - e.clientX : e.clientY),
  bRect = (el) => {
    const r = el.getBoundingClientRect();
    if (!ROT()) return r;
    const left = r.top,
      top = window.innerWidth - r.right;
    return {
      left,
      top,
      width: r.height,
      height: r.width,
      right: left + r.height,
      bottom: top + r.width,
      x: left,
      y: top,
    };
  },
  rotClass = () => document.documentElement.classList.toggle("rot", ROT());
rotClass();
const GR = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.LuminanceFormat);
GR.minFilter = GR.magFilter = THREE.NearestFilter;
GR.needsUpdate = true;
const dim = (c) => {
  let r = (c >> 16) & 255,
    g = (c >> 8) & 255,
    b = c & 255;
  const m = (r + g + b) / 3;
  r = Math.round((r * 0.62 + m * 0.38) * 0.9);
  g = Math.round((g * 0.62 + m * 0.38) * 0.9);
  b = Math.round((b * 0.62 + m * 0.38) * 0.9);
  return (r << 16) | (g << 8) | b;
};
const nzT = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#bbb";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const v = (120 + Math.random() * 135) | 0;
    x.fillStyle = "rgba(" + v + "," + v + "," + v + ",.25)";
    x.fillRect(
      Math.random() * 256,
      Math.random() * 256,
      1 + Math.random() * 3,
      1 + Math.random() * 3,
    );
  }
  for (let i = 0; i < 14; i++) {
    x.fillStyle = "rgba(40,30,25,.10)";
    x.beginPath();
    x.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      10 + Math.random() * 40,
      20 + Math.random() * 60,
      0,
      0,
      6.3,
    );
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
})();
// Τα χρώματα του παιχνιδιού διαλέχτηκαν με το μάτι για την παλιά εικόνα. Στον πίνακα HDR βγαίνουν ξεπλυμένα,
// οπότε βαθαίνουν λίγο (τα σκούρα γίνονται πιο σκούρα και πιο ζεστά).
const deep = (c) => {
  const q = new THREE.Color(dim(c));
  if (HDR_OK) q.setRGB(Math.pow(q.r, 1.4), Math.pow(q.g, 1.4), Math.pow(q.b, 1.4));
  return q;
};
const M = (c) =>
  new THREE.MeshStandardMaterial({
    color: deep(c),
    roughness: 0.8,
    metalness: 0.04,
    bumpMap: nzT,
    bumpScale: 0.12,
  });
const E = (c) =>
  new THREE.MeshStandardMaterial({
    color: deep(c),
    roughness: 0.85,
    metalness: 0.05,
    bumpMap: nzT,
    bumpScale: 0.12,
  });
// ---- Φώτα ----
// Η three.js υπολογίζει ΚΑΘΕ λάμπα για ΚΑΘΕ εικονοστοιχείο, ακόμη κι αν η λάμπα είναι σβηστή ή σε άλλο
// κτίριο. Το παιχνίδι έχει 25–35 λάμπες. Επιπλέον, κάθε φορά που αλλάζει το πλήθος τους (π.χ. όταν
// εμφανίζεται ο Στρατηγός με τον φακό του) ξαναφτιάχνονται όλα τα προγράμματα σχεδίασης και η εικόνα
// παγώνει. Γι' αυτό οι λάμπες που φτιάχνει το παιχνίδι είναι «ιδεατές»: κρατούν θέση, χρώμα και ένταση
// όπως πάντα, αλλά δεν τις βλέπει ο σχεδιαστής. Σε κάθε καρέ οι πιο σημαντικές για τον παίκτη περνούν
// σε λίγες πραγματικές, που είναι πάντα οι ίδιες στο πλήθος (LIGHTS.tick, πιο κάτω).
const LIGHTS = { src: [], slot: [], N: 8, gain: 1 };
{
  const Real = THREE.PointLight;
  LIGHTS.Real = Real;
  THREE.PointLight = function (...a) {
    const l = new Real(...a);
    l.layers.mask = 0; // αόρατη για τον σχεδιαστή
    LIGHTS.src.push(l);
    return l;
  };
  THREE.PointLight.prototype = Real.prototype;
}
const scene = new THREE.Scene();
// Χρώμα του σκοταδιού μέσα στο σπίτι (ζεστό μαύρο) και του γενικού φωτός μέσα / έξω.
const DARK_IN = 0x0c0806,
  AMB_IN = 0x8c7a68,
  AMB_OUT = 0x5a78a8;
scene.background = new THREE.Color(DARK_IN);
scene.fog = new THREE.FogExp2(DARK_IN, 0.075);
const cam = new THREE.PerspectiveCamera(70, VW() / VH(), 0.1, 90);
// Μπορεί η συσκευή να ζωγραφίσει σε πίνακα HDR (16 bit) με πολλαπλά δείγματα και να διαβάσει το βάθος του;
// Δεν αρκεί να το δηλώνει: ζωγραφίζουμε μια μικρή δοκιμή και διαβάζουμε το αποτέλεσμα (js/11b-post.js).
const HDR_OK = (() => {
  if (/[?&]nopost\b/.test(location.search)) return false;
  let gl = null;
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 4;
    gl = c.getContext("webgl2", { antialias: false });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return false;
    const G = gl,
      tex = (inf, f, t, lin) => {
        const q = G.createTexture();
        G.bindTexture(G.TEXTURE_2D, q);
        G.texImage2D(G.TEXTURE_2D, 0, inf, 4, 4, 0, f, t, null);
        const m = lin ? G.LINEAR : G.NEAREST;
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, m);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MAG_FILTER, m);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE);
        return q;
      },
      col = tex(G.RGBA16F, G.RGBA, G.HALF_FLOAT, true),
      dep = tex(G.DEPTH_COMPONENT24, G.DEPTH_COMPONENT, G.UNSIGNED_INT, false),
      fb = G.createFramebuffer(),
      ms = G.createFramebuffer(),
      rb = (inf, at) => {
        const q = G.createRenderbuffer();
        G.bindRenderbuffer(G.RENDERBUFFER, q);
        G.renderbufferStorageMultisample(G.RENDERBUFFER, 4, inf, 4, 4);
        G.framebufferRenderbuffer(G.FRAMEBUFFER, at, G.RENDERBUFFER, q);
      };
    G.bindFramebuffer(G.FRAMEBUFFER, fb);
    G.framebufferTexture2D(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, G.TEXTURE_2D, col, 0);
    G.framebufferTexture2D(G.FRAMEBUFFER, G.DEPTH_ATTACHMENT, G.TEXTURE_2D, dep, 0);
    if (G.checkFramebufferStatus(G.FRAMEBUFFER) !== G.FRAMEBUFFER_COMPLETE) return false;
    G.bindFramebuffer(G.FRAMEBUFFER, ms);
    rb(G.RGBA16F, G.COLOR_ATTACHMENT0);
    rb(G.DEPTH_COMPONENT24, G.DEPTH_ATTACHMENT);
    if (G.checkFramebufferStatus(G.FRAMEBUFFER) !== G.FRAMEBUFFER_COMPLETE) return false;
    G.clearColor(2, 0.5, 0.25, 1);
    G.clearDepth(0.5);
    G.clear(G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT);
    G.bindFramebuffer(G.READ_FRAMEBUFFER, ms);
    G.bindFramebuffer(G.DRAW_FRAMEBUFFER, fb);
    G.blitFramebuffer(0, 0, 4, 4, 0, 0, 4, 4, G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT, G.NEAREST);
    G.bindFramebuffer(G.FRAMEBUFFER, null);
    const sh = (t, s) => {
        const q = G.createShader(t);
        G.shaderSource(q, "#version 300 es\nprecision highp float;" + s);
        G.compileShader(q);
        return q;
      },
      p = G.createProgram();
    G.attachShader(p, sh(G.VERTEX_SHADER, "void main(){vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0.,1.);}"));
    G.attachShader(p, sh(G.FRAGMENT_SHADER, "uniform sampler2D c,d;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/4.;o=vec4(texture(c,u).rgb*.25,1.);o.b=texture(d,u).r;}"));
    G.linkProgram(p);
    if (!G.getProgramParameter(p, G.LINK_STATUS)) return false;
    G.useProgram(p);
    G.uniform1i(G.getUniformLocation(p, "c"), 0);
    G.uniform1i(G.getUniformLocation(p, "d"), 1);
    G.activeTexture(G.TEXTURE0);
    G.bindTexture(G.TEXTURE_2D, col);
    G.activeTexture(G.TEXTURE1);
    G.bindTexture(G.TEXTURE_2D, dep);
    G.disable(G.DEPTH_TEST);
    G.drawArrays(G.TRIANGLES, 0, 3);
    const b = new Uint8Array(4);
    G.readPixels(1, 1, 1, 1, G.RGBA, G.UNSIGNED_BYTE, b);
    return Math.abs(b[0] - 128) < 4 && Math.abs(b[1] - 32) < 4 && Math.abs(b[2] - 128) < 4 && !G.getError();
  } catch (e) {
    return false;
  } finally {
    const x = gl && gl.getExtension("WEBGL_lose_context");
    if (x) x.loseContext();
  }
})();
// Με τον πίνακα HDR η εξομάλυνση γίνεται εκεί· ο καμβάς δεν χρειάζεται δική του (γλιτώνει ~100 MB).
const rend = new THREE.WebGLRenderer({ antialias: !HDR_OK, powerPreference: "high-performance" });
// Ο έλεγχος λαθών αναγκάζει κάθε πρόγραμμα σχεδίασης να περιμένει το προηγούμενο. Χωρίς αυτόν ετοιμάζονται όλα μαζί,
// παράλληλα (js/40-speed.js). Για δοκιμές: ?shaders στη διεύθυνση τον ξανανοίγει.
const SHADER_CHECK = /[?&]shaders\b/.test(location.search);
if (rend.debug) rend.debug.checkShaderErrors = SHADER_CHECK;
rend.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
rend.setSize(VW(), VH());
rend.outputEncoding = THREE.sRGBEncoding;
rend.toneMapping = THREE.ACESFilmicToneMapping;
rend.toneMappingExposure = 0.85;
rend.shadowMap.enabled = true;
rend.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(rend.domElement);
const amb = new THREE.AmbientLight(AMB_IN, 0.42);
scene.add(amb);
const H = 13;
// Από πού φέγγει το φεγγάρι: το ίδιο για τον ουρανό, τις σκιές της αυλής και τις ακτίνες μέσα στην αίθουσα.
const MOON_DIR = new THREE.Vector3(0.68, 0.43, 0.6).normalize();
const chand = new THREE.PointLight(0xffc890, 0.6, 40);
chand.position.set(7, H - 1.5, -8);
scene.add(chand);
{
  for (let i = 0; i < LIGHTS.N; i++) {
    const l = new LIGHTS.Real(0xffffff, 0, 10);
    scene.add(l);
    LIGHTS.slot.push({ l, s: null, w: 0 });
  }
  const fr = new THREE.Frustum(),
    pm = new THREE.Matrix4(),
    sp = new THREE.Sphere(),
    p = new THREE.Vector3(),
    last = new THREE.Vector3(1e9, 0, 0);
  // Μια λάμπα μετράει μόνο αν κρέμεται από τη σκηνή και τίποτα από όσα την κρατούν δεν είναι κρυμμένο.
  const lit = (l) => {
    if (!(l.intensity > 0.004)) return false;
    for (let o = l; o; o = o.parent) {
      if (!o.visible) return false;
      if (o === scene) return true;
    }
    return false;
  };
  // Πόσο φαίνεται το φως της στην εικόνα: ένταση, μέγεθος, ομίχλη, και αν η σφαίρα της είναι στο κάδρο.
  const worth = (l) => {
    if (!lit(l)) return 0;
    if (l.parent === scene) sp.center.copy(l.position);
    else sp.center.setFromMatrixPosition(l.matrixWorld);
    const r = (sp.radius = (l.distance || 40) * 0.8);
    if (!fr.intersectsSphere(sp)) return 0;
    const d = Math.max(0, sp.center.distanceTo(cam.position) - r * 0.5),
      f = scene.fog ? d * scene.fog.density : 0,
      c = l.color;
    return l.intensity * (0.3 * c.r + 0.6 * c.g + 0.1 * c.b + 0.12) * Math.exp(-f * f) * Math.min(1, (r * 1.6) / (d + 1));
  };
  LIGHTS.tick = function (dt) {
    cam.updateMatrixWorld();
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    fr.setFromProjectionMatrix(pm);
    const jump = last.distanceToSquared(cam.position) > 100; // άλλος χώρος: αλλάζουν αμέσως, χωρίς σβήσιμο
    last.copy(cam.position);
    const S = LIGHTS.src,
      Q = LIGHTS.slot,
      N = Q.length;
    for (const l of S) l._w = worth(l);
    for (const q of Q) if (q.s) q.s._w *= 1.3; // όποια ανάβει ήδη προτιμάται, για να μην εναλλάσσονται
    // οι N-1 καλύτερες ανάβουν· μία θέση μένει ελεύθερη για το ομαλό πέρασμα από τη μία στην άλλη
    const top = LIGHTS.top || (LIGHTS.top = []);
    top.length = 0;
    for (const l of S) {
      if (!(l._w > 0.002)) continue;
      let i = top.length;
      while (i > 0 && top[i - 1]._w < l._w) i--;
      if (i < N - 1) {
        top.splice(i, 0, l);
        if (top.length > N - 1) top.pop();
      }
    }
    const step = jump ? 1 : dt / 0.35;
    for (const q of Q) {
      if (q.s && !top.includes(q.s)) {
        q.w -= step;
        if (q.w <= 0) {
          q.s = null;
          q.w = 0;
        }
      } else if (q.s) q.w = Math.min(1, q.w + step);
    }
    for (const l of top) {
      if (Q.some((q) => q.s === l)) continue;
      const q = Q.find((x) => !x.s);
      if (!q) break;
      q.s = l;
      q.w = Math.min(1, step);
    }
    for (const q of Q) {
      const l = q.l,
        s = q.s;
      if (!s) {
        l.intensity = 0;
        continue;
      }
      if (s.parent === scene) l.position.copy(s.position);
      else l.position.setFromMatrixPosition(s.matrixWorld);
      l.color.copy(s.color);
      // οι κόκκινες λάμπες συναγερμού βάφουν ό,τι ακουμπούν: μένουν πιο χαμηλά από τις ζεστές
      l.intensity = s.intensity * q.w * (s.color.g + s.color.b < s.color.r * 0.45 ? Math.min(1, LIGHTS.gain) * 0.62 : LIGHTS.gain);
      l.distance = s.distance;
      l.decay = s.decay;
    }
  };
  // Ξεχνά τις λάμπες μιας πίστας που γκρεμίστηκε.
  LIGHTS.drop = (root) => {
    LIGHTS.src = LIGHTS.src.filter((l) => {
      for (let o = l; o; o = o.parent) if (o === root) return false;
      return true;
    });
  };
}

// Υφή ξύλου: τη χρειάζονται και η αίθουσα (03) και τα έπιπλα (05), γι' αυτό ζει εδώ.
function woodTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d"),
    R = Math.random;
  for (let i = 0; i < 16; i++) {
    const y0 = i * 32,
      l = (7 + R() * 7) | 0;
    x.fillStyle = "hsl(" + ((18 + R() * 8) | 0) + "," + ((22 + R() * 14) | 0) + "%," + l + "%)";
    x.fillRect(0, y0, 512, 32);
    for (let k = 0; k < 34; k++) {
      x.fillStyle =
        "rgba(" + (R() < 0.55 ? "0,0,0" : "150,100,60") + "," + (0.05 + R() * 0.1) + ")";
      x.fillRect(R() * 512, y0 + R() * 30, 50 + R() * 230, 1 + R() * 1.2);
    }
    if (R() < 0.5) {
      x.fillStyle = "rgba(0,0,0,.35)";
      x.beginPath();
      x.ellipse(R() * 512, y0 + 16, 10 + R() * 10, 4 + R() * 4, 0, 0, 6.3);
      x.fill();
    }
    x.fillStyle = "#050302";
    x.fillRect(0, y0 + 30, 512, 2);
    const j = R() * 480 + 10;
    x.fillRect(j, y0, 2, 30);
    x.fillStyle = "rgba(190,170,140,.35)";
    x.fillRect(j + 4, y0 + 6, 2, 2);
    x.fillRect(j + 4, y0 + 22, 2, 2);
  }
  for (let k = 0; k < 26; k++) {
    x.fillStyle = "rgba(0,0,0," + (0.1 + R() * 0.22) + ")";
    x.beginPath();
    x.ellipse(R() * 512, R() * 512, 15 + R() * 60, 8 + R() * 30, R() * 3, 0, 6.3);
    x.fill();
  }
  for (let k = 0; k < 70; k++) {
    x.strokeStyle = "rgba(210,185,150," + (0.05 + R() * 0.1) + ")";
    x.lineWidth = 1;
    x.beginPath();
    const a = R() * 512,
      b = R() * 512;
    x.moveTo(a, b);
    x.lineTo(a + (R() - 0.5) * 90, b + (R() - 0.5) * 50);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 5);
  t.anisotropy = rend.capabilities.getMaxAnisotropy();
  return t;
}
