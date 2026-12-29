// Γροιλανδία, το σκηνικό: θάλασσα παγωμένη, το πλοίο απ' έξω και από μέσα, οι πλάκες του τέλους.
//
// Κάθε χώρος (area στο levels/greenland.json) είναι δική του ομάδα και μόνο ένας ζωγραφίζεται κάθε φορά: pack (ο πάγος),
// deck (κατάστρωμα), below (κάτω από το κατάστρωμα), bridge (γέφυρα), floes (οι πλάκες). Τα πατώματα είναι όλα στο y = 0·
// το ύψος βγαίνει από το τι φαίνεται γύρω: από το κατάστρωμα ο πάγος είναι 5 μέτρα κάτω, από τη γέφυρα 9.
// Όλα φτιάχνονται με κώδικα. Υφές από αρχείο: μόνο χιόνι, ξύλο και σωλήνας, που τα έχει ήδη το παιχνίδι.
//
// Ο ΛΕΠΤΟΣ ΠΑΓΟΣ (thinM) φαίνεται ως μέσα: οι ρωγμές και οι φυσαλίδες διαβάζονται σε διάφορα βάθη, μετατοπισμένες όσο
// θέλει η γωνία που κοιτάς. Από κάτω είναι σκοτεινό νερό, και ανάμεσα κολυμπά στ' αλήθεια ο Πνιγμένος. Καμία δεύτερη εικόνα.
const GREEN = (() => {
  const G = { ship: {}, fx: null },
    PI = Math.PI,
    lin = (c) => new THREE.Color(c).convertSRGBToLinear(),
    std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: r == null ? 0.85 : r, metalness: m || 0 }, o || {}));
  let T = null,
    M = null;
  // Πού είναι αυτός κάτω από τον πάγο: εκεί ο πάγος καθαρίζει και το νερό φέγγει λίγο, ώστε το σχήμα του να διαβάζεται σε μικρή
  // οθόνη. (x, z του κόσμου, πόσο 0-1, ακτίνα). Το οδηγεί το js/31e-greenland.js.
  const FOE = (G.foeU = { value: new THREE.Vector4(0, 0, 0, 2.6) }),
    CLEAR = "float ck = uFoe.z * (1.0 - smoothstep(uFoe.w * 0.45, uFoe.w, length(vWp.xz - uFoe.xy)));";

  // ---- Υφές με κώδικα ----
  const canvas = (w, h, f, rep) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  // σχεδιάζει το ίδιο και στις απέναντι άκρες, ώστε το πλακίδιο να συνεχίζει
  const wrap = (x, s, f) => [-s, 0, s].forEach((a) => [-s, 0, s].forEach((b) => (x.save(), x.translate(a, b), f(), x.restore())));
  const textures = () => {
    if (T) return T;
    T = {};
    // κόκκινο: ρωγμές · πράσινο: φυσαλίδες · μπλε: πάχνη
    T.ice = canvas(512, 512, (x, S) => {
      const R = KIT.rnd(77);
      const im = x.createImageData ? x.createImageData(S, S) : null;
      if (im && im.data && im.data.length) {
        const g = [];
        for (let o = 0; o < 4; o++) {
          const n = 4 << o,
            a = [];
          for (let i = 0; i < n * n; i++) a.push(R());
          g.push([n, a]);
        }
        const sm = (t) => t * t * (3 - 2 * t);
        for (let j = 0; j < S; j++)
          for (let i = 0; i < S; i++) {
            let v = 0,
              k = 0.52;
            for (const [n, a] of g) {
              const u = (i / S) * n,
                w = (j / S) * n,
                i0 = u | 0,
                j0 = w | 0,
                fu = sm(u - i0),
                fv = sm(w - j0),
                q = (p, r) => a[((r + n) % n) * n + ((p + n) % n)];
              v += k * ((q(i0, j0) * (1 - fu) + q(i0 + 1, j0) * fu) * (1 - fv) + (q(i0, j0 + 1) * (1 - fu) + q(i0 + 1, j0 + 1) * fu) * fv);
              k *= 0.5;
            }
            const e = (j * S + i) * 4;
            im.data[e] = 0;
            im.data[e + 1] = 0;
            im.data[e + 2] = Math.min(255, v * 270);
            im.data[e + 3] = 255;
          }
        x.putImageData(im, 0, 0);
      }
      x.globalCompositeOperation = "lighter";
      x.lineCap = "round";
      const crack = (px, py, a, l, w, d) => {
        const P = [[px, py]];
        for (let i = 0; i < l; i++) {
          a += (R() - 0.5) * 0.55;
          px += Math.cos(a) * 11;
          py += Math.sin(a) * 11;
          P.push([px, py]);
          if (d < 2 && R() < 0.1) crack(px, py, a + (R() < 0.5 ? 1 : -1) * (0.6 + R() * 0.7), (l * (0.25 + R() * 0.4)) | 0, w * 0.55, d + 1);
        }
        wrap(x, S, () => {
          [[w * 7, 0.05], [w * 2.4, 0.14], [w, 0.8]].forEach(([k, o]) => {
            x.lineWidth = k;
            x.strokeStyle = "rgba(255,0,0," + o + ")";
            x.beginPath();
            P.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
            x.stroke();
          });
        });
      };
      for (let i = 0; i < 5; i++) crack(R() * S, R() * S, R() * 6.3, 24 + R() * 30, 0.7 + R() * 1.0, 0);
      for (let c = 0; c < 26; c++) {
        const cx = R() * S,
          cy = R() * S,
          n = 4 + R() * 12;
        for (let i = 0; i < n; i++) {
          const r = 1.2 + R() * R() * 9,
            px = cx + (R() - 0.5) * 70,
            py = cy + (R() - 0.5) * 70;
          wrap(x, S, () => {
            const g = x.createRadialGradient(px, py, 0, px, py, r);
            g.addColorStop(0, "rgba(0,60,0,1)");
            g.addColorStop(0.7, "rgba(0,110,0,1)");
            g.addColorStop(0.88, "rgba(0,255,0,1)");
            g.addColorStop(1, "rgba(0,0,0,1)");
            x.fillStyle = g;
            x.beginPath();
            x.arc(px, py, r, 0, 6.3);
            x.fill();
          });
        }
      }
    }, true);
    // Λαμαρίνες με αρμούς, πριτσίνια, σκουριά που στάζει και πάχνη στις γωνίες. bump: δίδυμη εικόνα για το ανάγλυφο
    const plate = (bump) => (x, S) => {
      const R = KIT.rnd(31);
      x.fillStyle = bump ? "#808080" : "#b9bdb4";
      x.fillRect(0, 0, S, S);
      if (!bump)
        for (let i = 0; i < 260; i++) {
          const px = R() * S,
            py = R() * S,
            r = 14 + R() * 70,
            g = x.createRadialGradient(px, py, 0, px, py, r),
            c = R() < 0.5 ? "70,74,68," : R() < 0.6 ? "205,212,206," : "110,72,40,";
          g.addColorStop(0, "rgba(" + c + (0.05 + R() * 0.12) + ")");
          g.addColorStop(1, "rgba(" + c + "0)");
          x.fillStyle = g;
          wrap(x, S, () => x.fillRect(px - r, py - r, r * 2, r * 2));
        }
      const seam = (x0, y0, x1, y1) => {
        x.strokeStyle = bump ? "#2c2c2c" : "rgba(34,30,26,.85)";
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(x0, y0);
        x.lineTo(x1, y1);
        x.stroke();
        x.strokeStyle = bump ? "#a8a8a8" : "rgba(226,230,222,.35)";
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(x0 + (x0 === x1 ? 3 : 0), y0 + (y0 === y1 ? 3 : 0));
        x.lineTo(x1 + (x0 === x1 ? 3 : 0), y1 + (y0 === y1 ? 3 : 0));
        x.stroke();
      };
      seam(1, 0, 1, S);
      seam(0, 2, S, 2);
      seam(0, S * 0.55, S, S * 0.55);
      const riv = (px, py) => {
        const g = x.createRadialGradient(px - 1, py - 1, 0, px, py, 5.5);
        g.addColorStop(0, bump ? "#ffffff" : "rgba(232,236,228,.9)");
        g.addColorStop(0.55, bump ? "#d0d0d0" : "rgba(120,118,108,.8)");
        g.addColorStop(1, bump ? "rgba(90,90,90,0)" : "rgba(40,30,22,0)");
        x.fillStyle = g;
        x.beginPath();
        x.arc(px, py, 5.5, 0, 6.3);
        x.fill();
      };
      for (let k = 14; k < S; k += 28) riv(14, k), riv(k, 16), riv(k, S * 0.55 + 14), riv(k, S * 0.55 - 14);
      for (let i = 0; i < 46; i++) {
        // σκουριά: ξεκινά από πριτσίνι ή αρμό και τρέχει προς τα κάτω
        const px = ((R() * 18) | 0) * 28 + 14,
          py = R() < 0.5 ? 16 : S * 0.55 + 14,
          l = 30 + R() * R() * 190,
          w = 3 + R() * 9;
        const g = x.createLinearGradient(0, py, 0, py + l);
        g.addColorStop(0, bump ? "rgba(60,60,60,.5)" : "rgba(112,56,20," + (0.35 + R() * 0.45) + ")");
        g.addColorStop(1, bump ? "rgba(60,60,60,0)" : "rgba(96,50,22,0)");
        x.fillStyle = g;
        x.fillRect(px - w / 2, py, w, l);
      }
      for (let i = 0; i < 70; i++) {
        const px = R() * S,
          py = R() * S,
          r = 2 + R() * 11;
        x.fillStyle = bump ? "rgba(50,50,50,.6)" : "rgba(" + (R() < 0.6 ? "88,44,18," : "44,36,30,") + (0.4 + R() * 0.4) + ")";
        x.beginPath();
        for (let a = 0; a < 6.3; a += 0.7) x.lineTo(px + Math.cos(a) * r * (0.5 + R() * 0.7), py + Math.sin(a) * r * (0.5 + R() * 0.7));
        x.fill();
      }
    };
    T.plate = canvas(512, 512, plate(false), true);
    T.plate.encoding = THREE.sRGBEncoding;
    T.plateB = canvas(512, 512, plate(true), true);
    // Ο πάγος από ψηλά: λευκές πλάκες και σκοτεινά κανάλια ανάμεσα
    T.sheet = canvas(1024, 1024, (x, S) => {
      const R = KIT.rnd(9);
      x.fillStyle = "#0d2a35";
      x.fillRect(0, 0, S, S);
      for (let i = 0; i < 210; i++) {
        const px = R() * S,
          py = R() * S,
          r = 26 + R() * R() * 120,
          P = [];
        for (let a = 0; a < 6.28; a += 0.6 + R() * 0.5) P.push([Math.cos(a) * r * (0.75 + R() * 0.35), Math.sin(a) * r * (0.75 + R() * 0.35)]);
        const v = 150 + R() * 70;
        wrap(x, S, () => {
          x.translate(px, py);
          x.beginPath();
          P.forEach((q, k) => (k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
          x.closePath();
          x.fillStyle = "rgb(" + (v * 0.86) + "," + (v * 0.95) + "," + v + ")";
          x.fill();
          x.lineWidth = 3;
          x.strokeStyle = "rgba(18,60,76,.75)";
          x.stroke();
        });
      }
    }, true);
    T.sheet.encoding = THREE.sRGBEncoding;
    // ραγισμένο αστέρι, για τις ρωγμές που απλώνονται κάτω από τα πόδια
    T.star = canvas(256, 256, (x) => {
      const R = KIT.rnd(5);
      x.translate(128, 128);
      x.lineCap = "round";
      for (let i = 0; i < 13; i++) {
        let a = (i / 13) * 6.283 + (R() - 0.5) * 0.35,
          r = 0,
          px = 0,
          py = 0;
        const L = 70 + R() * 52;
        while (r < L) {
          const s = 9 + R() * 9;
          a += (R() - 0.5) * 0.5;
          const nx = px + Math.cos(a) * s,
            ny = py + Math.sin(a) * s;
          x.lineWidth = Math.max(0.7, 3.4 * (1 - r / L));
          x.strokeStyle = "rgba(235,250,255," + (1 - (0.75 * r) / L) + ")";
          x.beginPath();
          x.moveTo(px, py);
          x.lineTo(nx, ny);
          x.stroke();
          if (R() < 0.3) {
            x.lineWidth = 0.9;
            x.beginPath();
            x.moveTo(nx, ny);
            x.lineTo(nx + Math.cos(a + 1) * 16, ny + Math.sin(a + 1) * 16);
            x.stroke();
          }
          px = nx;
          py = ny;
          r += s;
        }
      }
      [18, 40].forEach((r) => {
        x.lineWidth = 1.1;
        x.strokeStyle = "rgba(220,244,255,.6)";
        x.beginPath();
        for (let a = 0; a < 6.4; a += 0.42) x.lineTo(Math.cos(a) * r * (0.85 + R() * 0.3), Math.sin(a) * r * (0.85 + R() * 0.3));
        x.stroke();
      });
    });
    // αποτύπωμα παλάμης: μακριά δάχτυλα, από την κάτω μεριά του πάγου
    T.palm = canvas(128, 128, (x) => {
      x.translate(64, 78);
      const blob = (px, py, rx, ry, a, o) => {
        x.save();
        x.translate(px, py);
        x.rotate(a);
        x.scale(rx, ry);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, "rgba(214,232,230," + o + ")");
        g.addColorStop(0.66, "rgba(196,220,220," + o * 0.85 + ")");
        g.addColorStop(1, "rgba(150,190,200,0)");
        x.fillStyle = g;
        x.beginPath();
        x.arc(0, 0, 1, 0, 6.3);
        x.fill();
        x.restore();
      };
      blob(0, 8, 19, 21, 0, 0.95);
      [[-19, -30, -0.36, 27], [-7, -40, -0.12, 31], [6, -40, 0.1, 31], [18, -31, 0.32, 27], [27, 2, 1.0, 18]].forEach((q) => {
        blob(q[0], q[1], 5.4, q[3], q[2], 0.92);
        blob(q[0] + Math.sin(q[2]) * q[3] * 0.8, q[1] - Math.cos(q[2]) * q[3] * 0.8, 6.6, 8, 0, 0.95);
      });
    });
    // όργανα: καντράν με δείκτη
    T.dial = canvas(128, 128, (x) => {
      x.fillStyle = "#d8cda6";
      x.beginPath();
      x.arc(64, 64, 62, 0, 6.3);
      x.fill();
      x.strokeStyle = "#1c1712";
      for (let i = 0; i <= 20; i++) {
        const a = 2.4 + (i / 20) * 4.6,
          r = i % 5 ? 48 : 42;
        x.lineWidth = i % 5 ? 1.5 : 3;
        x.beginPath();
        x.moveTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
        x.lineTo(64 + Math.cos(a) * 55, 64 + Math.sin(a) * 55);
        x.stroke();
      }
      x.lineWidth = 3.5;
      x.strokeStyle = "#7a1710";
      x.beginPath();
      x.moveTo(64, 64);
      x.lineTo(28, 40);
      x.stroke();
      x.fillStyle = "#1c1712";
      x.beginPath();
      x.arc(64, 64, 6, 0, 6.3);
      x.fill();
    });
    T.dial.encoding = THREE.sRGBEncoding;
    // ναυτικός χάρτης: ακτές, βάθη, πορεία
    T.chart = canvas(256, 192, (x) => {
      const R = KIT.rnd(12);
      x.fillStyle = "#b7a57c";
      x.fillRect(0, 0, 256, 192);
      x.strokeStyle = "rgba(70,60,40,.35)";
      for (let i = 0; i < 9; i++) x.strokeRect(i * 30, -4, 30, 200), x.strokeRect(-4, i * 26, 264, 26);
      for (let k = 0; k < 4; k++) {
        x.fillStyle = "rgba(96,82,52," + (0.7 - k * 0.12) + ")";
        x.beginPath();
        x.moveTo(256, 0);
        for (let i = 0; i <= 14; i++) x.lineTo(256 - 60 - k * 13 - R() * 24, i * 14);
        x.lineTo(256, 192);
        x.fill();
      }
      x.setLineDash && x.setLineDash([6, 5]);
      x.strokeStyle = "#8a1c12";
      x.lineWidth = 2.4;
      x.beginPath();
      x.moveTo(8, 176);
      x.lineTo(60, 128);
      x.lineTo(96, 104);
      x.lineTo(140, 74);
      x.stroke();
      x.setLineDash && x.setLineDash([]);
      x.beginPath();
      x.moveTo(133, 67);
      x.lineTo(147, 81);
      x.moveTo(147, 67);
      x.lineTo(133, 81);
      x.stroke();
    });
    T.chart.encoding = THREE.sRGBEncoding;
    return T;
  };

  // ---- Υλικά ----
  // Θέση στον κόσμο μέσα στον σχεδιαστή, για τον πάγο και την πάχνη
  const wpos = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWp;\nvarying vec3 vWn;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvec4 wq=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWp=(modelMatrix*wq).xyz;\nvWn=normalize(mat3(modelMatrix)*objectNormal);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;\nvarying vec3 vWn;\nuniform sampler2D tIce;\nuniform vec4 uFoe;");
    sh.uniforms.tIce = { value: T.ice };
    sh.uniforms.uFoe = FOE;
  };
  // Πάχνη: άσπρη εκεί που κοιτά προς τα πάνω και σε κηλίδες, πιο πυκνή χαμηλά. k: πόση
  const rime = (m, k, up) => {
    m.onBeforeCompile = (sh) => {
      wpos(sh);
      sh.uniforms.uRime = { value: new THREE.Vector2(k, up == null ? 0.2 : up) };
      sh.fragmentShader = sh.fragmentShader
        .replace("uniform sampler2D tIce;", "uniform sampler2D tIce;\nuniform vec2 uRime;\nfloat rimeK;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          vec3 ra = abs(vWn);
          vec2 rq = ra.y > 0.6 ? vWp.xz : ra.x > ra.z ? vWp.zy : vWp.xy, rp = rq + 0.31;
          vec3 r3 = texture2D(tIce, rq * 1.31).rgb;
          float rn = texture2D(tIce, rp * 0.17).b * 0.44 + texture2D(tIce, rq * 0.47).b * 0.34 + r3.b * 0.22;
          rimeK = uRime.x * smoothstep(0.55, 0.71, rn + max(0.0, vWn.y) * uRime.y + r3.r * 0.05 - clamp(vWp.y, 0.0, 3.0) * 0.02);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.62, 0.72) * (0.55 + 0.75 * r3.b), rimeK);`,
        )
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, rimeK);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - rimeK;");
    };
    m.customProgramCacheKey = () => "rime";
    return m;
  };
  // Πάχνη επάνω στο πλήρωμα: κρύο δέρμα, κρύα ρούχα, άσπρο στους ώμους, στα μαλλιά και σε κηλίδες. Αντίγραφο υλικού: οι ίδιοι χαρακτήρες
  // αλλού μένουν όπως ήταν.
  G.frost = (m, k) => {
    if (!m.isMeshStandardMaterial) return m;
    const c = m.clone(),
      was = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    c.onBeforeCompile = (sh, r) => {
      was && was.call(m, sh, r);
      sh.uniforms.tFr = { value: T.ice };
      sh.uniforms.uFr = { value: k };
      sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vFp;\nvarying vec3 vFn;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nvFp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFn = normalize(mat3(modelMatrix) * objectNormal);");
      sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying vec3 vFp;\nvarying vec3 vFn;\nuniform sampler2D tFr;\nuniform float uFr;\nvoid main() {").replace(
        "#include <roughnessmap_fragment>",
        `float fa = texture2D(tFr, vFp.zy * 0.9).b * 0.5 + texture2D(tFr, vFp.xy * 2.3 + 0.3).b * 0.3 + texture2D(tFr, vFp.zy * 4.1).b * 0.2;
        float fk = uFr * smoothstep(0.58, 0.8, fa + max(0.0, vFn.y) * 0.22);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(0.72, 0.95, 1.12), uFr * uFr * 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.39, 0.46), fk);
        #include <roughnessmap_fragment>`,
      );
    };
    c.customProgramCacheKey = () => key + "frost";
    return c;
  };
  const materials = () => {
    if (M) return M;
    textures();
    M = {};
    const tex = (c, r, me, lift) => std(c, r, me, { map: T.plate, bumpMap: T.plateB, bumpScale: 0.012 });
    M.snow = std(0xcdd8e4, 1);
    M.wood = std(0x6a5a48, 0.85);
    M.deck = std(0x5a5148, 0.85);
    M.pipe = std(0x3c4046, 0.5, 0.5);
    if (typeof useTex === "function") {
      useTex(M.snow, "snow", 0.26, 0.26, [0.8, 0.93, 1.1]);
      sharpTex(M.snow, "snow");
      useTex(M.wood, "floor", 1, 1, [0.82, 0.68, 0.54]);
      sharpTex(M.wood, "floor");
      useTex(M.deck, "floor", 1, 1, [0.62, 0.64, 0.68]);
      sharpTex(M.deck, "floor");
      useTex(M.pipe, "pipe", 1, 1, 0.5);
    }
    rime(M.wood, 0.5);
    rime(M.deck, 1, 0.12);
    // μέσα στο πλοίο: ξύλο και σιδερένιο πάτωμα με λίγη μόνο πάχνη
    M.woodIn = std(0x6a5a48, 0.8);
    if (typeof useTex === "function") useTex(M.woodIn, "floor", 1, 1, [0.66, 0.5, 0.37]), sharpTex(M.woodIn, "floor");
    rime(M.woodIn, 0.3, -0.03);
    M.floorIn = rime(tex(0x2b2f31, 0.55, 0.4), 0.3, -0.03);
    M.wall = rime(tex(0x8f9c94, 0.72, 0.15), 0.6, 0); // μέσα: ξεθωριασμένο πράσινο
    M.dado = rime(tex(0x3f5650, 0.7, 0.15), 0.6);
    M.ceil = rime(tex(0x6a736e, 0.8, 0.15), 0.35);
    M.hull = rime(tex(0x20262c, 0.62, 0.3), 0.8);
    M.red = rime(tex(0x4a1712, 0.75, 0.15), 0.7);
    M.white = rime(tex(0x8e9694, 0.75, 0.1), 0.8);
    M.iron = rime(std(0x2c3036, 0.48, 0.7), 0.5);
    M.dark = std(0x14161a, 0.6, 0.4);
    M.rope = std(0x4d4234, 0.95);
    M.brass = std(0x9a7430, 0.32, 0.85);
    M.cloth = rime(std(0x40463e, 0.95), 0.8);
    M.wool = std(0x37414a, 0.98);
    M.wool2 = std(0x4a2a26, 0.98);
    M.linen = std(0x7d7f78, 0.95);
    M.black = new THREE.MeshBasicMaterial({ color: 0x010304 });
    // σπασμένες πλάκες πάγου
    M.slab = std(0x9fc4d6, 0.24, 0, { flatShading: true });
    M.slab.onBeforeCompile = (sh) => {
      wpos(sh);
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 si = texture2D(tIce, vWp.xz * 0.21 + vWp.y * 0.33).rgb; vec3 sj = texture2D(tIce, vWp.zy * 0.27 + vWp.x * 0.1).rgb;
        diffuseColor.rgb = mix(vec3(0.02, 0.075, 0.115), vec3(0.16, 0.29, 0.37), clamp(vWp.y * 0.3 + si.b * 0.9 - 0.16, 0.0, 1.0));
        diffuseColor.rgb += vec3(0.3, 0.4, 0.45) * (sj.r * 0.6 + si.r * 0.25 + sj.g * 0.25);
        float su = normalize(cross(dFdx(vWp), dFdy(vWp))).y * (gl_FrontFacing ? 1.0 : -1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.38, 0.47, 0.56), smoothstep(0.45, 0.8, abs(su) * step(0.0, vWn.y) + si.b * 0.22 - 0.1));`,
      );
    };
    M.slab.customProgramCacheKey = () => "slab";
    // ο λεπτός, διάφανος πάγος
    const thin = (key, op) => {
      const m = std(0xffffff, 0.13, 0, { transparent: true });
      m.envMapIntensity = 0.7;
      m.onBeforeCompile = (sh) => {
        wpos(sh);
        sh.uniforms.uOp = { value: op };
        sh.fragmentShader = sh.fragmentShader.replace("uniform sampler2D tIce;", "uniform sampler2D tIce;\nuniform float uOp;").replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          vec3 vd = normalize(vWp - cameraPosition);
          vec2 pr = vd.xz / max(0.3, -vd.y) * 0.72, q0 = vWp.xz;
          float w = texture2D(tIce, q0 * 0.105).r + texture2D(tIce, (q0 + pr * 0.09) * 0.105).r * 0.6
            + texture2D(tIce, (q0 + pr * 0.19) * 0.105).r * 0.4 + texture2D(tIce, (q0 + pr * 0.32) * 0.105).r * 0.25;
          float bu = texture2D(tIce, (q0 + pr * 0.16) * 0.31).g * 0.75 + texture2D(tIce, (q0.yx + pr.yx * 0.42) * 0.24 + 0.37).g * 0.5 + texture2D(tIce, (q0 + pr * 0.8) * 0.2 + 0.71).g * 0.3;
          float fn = texture2D(tIce, q0 * 0.037).b, f2 = texture2D(tIce, q0 * 0.21 + 0.5).b;
          float fr = smoothstep(0.5, 0.78, fn * 0.72 + f2 * 0.36);
          float fz = pow(1.0 - clamp(-vd.y, 0.0, 1.0), 4.0);
          ` + CLEAR + `
          w *= 1.0 - 0.55 * ck; bu *= 1.0 - 0.8 * ck; fr *= 1.0 - ck; fz *= 1.0 - 0.6 * ck;
          diffuseColor.rgb = mix(vec3(0.004, 0.022, 0.032), vec3(0.018, 0.07, 0.09), f2) + vec3(0.44, 0.58, 0.64) * w * 0.4 + vec3(0.36, 0.5, 0.56) * bu * 0.34 + vec3(0.36, 0.44, 0.5) * fr * 0.5;
          diffuseColor.a = clamp(uOp + w * 0.42 + bu * 0.26 + fr * 0.42 + fz * 0.5, 0.0, 0.97) * (1.0 - 0.62 * ck);`,
        );
      };
      m.customProgramCacheKey = () => "thin";
      m.userData.key = key;
      return m;
    };
    M.thin = thin("thin", 0.3);
    M.wallIce = thin("wall", 0.34); // ο ίδιος πάγος όρθιος, μπροστά στο πλήρωμα
    M.wallIce.onBeforeCompile = (sh) => {
      wpos(sh);
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 vd = normalize(vWp - cameraPosition), an = abs(normalize(vWn));
        vec2 q0 = an.x > an.z ? vWp.zy : vWp.xy, pr = an.x > an.z ? vd.zy : vd.xy;
        float w = texture2D(tIce, q0 * 0.2).r + texture2D(tIce, (q0 + pr * 0.1) * 0.2).r * 0.55 + texture2D(tIce, (q0 + pr * 0.22) * 0.2).r * 0.3;
        float bu = texture2D(tIce, (q0 + pr * 0.15) * 0.42).g * 0.7 + texture2D(tIce, (q0 + pr * 0.4) * 0.3 + 0.3).g * 0.4;
        float f2 = texture2D(tIce, q0 * 0.34).b, ed = smoothstep(0.52, 0.8, f2 + 0.16 * smoothstep(1.5, 2.5, vWp.y) + 0.34 * smoothstep(0.75, 0.0, vWp.y));
        diffuseColor.rgb = mix(vec3(0.02, 0.09, 0.12), vec3(0.09, 0.24, 0.3), f2) + vec3(0.5, 0.66, 0.72) * (w * 0.34 + bu * 0.22) + vec3(0.2, 0.28, 0.33) * ed;
        // θολός πάγος, με καθαρά παράθυρα εκεί που ένα πρόσωπο ή ένα χέρι φτάνει ως την επιφάνειά του
        float cl = an.x > an.z ? 1.0 : 0.0;
        vec2 cz = vec2(vWp.z - 400.0, vWp.y) + (f2 - 0.5) * 0.35;
        cl *= smoothstep(0.16, 0.5, length((cz - vec2(-21.7, 1.58)) * vec2(1.0, 0.75)));
        cl *= smoothstep(0.18, 0.55, length((cz - vec2(-20.45, 0.95)) * vec2(1.0, 0.8)));
        cl *= smoothstep(0.34, 0.8, length((cz - vec2(-19.12, 1.58)) * vec2(1.0, 0.62)));
        cl *= smoothstep(0.16, 0.5, length((cz - vec2(-17.75, 1.55)) * vec2(1.0, 0.75)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.115, 0.145) * (0.5 + f2), cl * 0.75);
        diffuseColor.a = clamp(0.2 + w * 0.42 + bu * 0.22 + ed * 0.6 + cl * 0.46, 0.0, 0.96);`,
      );
    };
    M.wallIce.customProgramCacheKey = () => "wallice";
    // Θολό νερό ανάμεσα στον πάγο και στον βυθό: ό,τι κολυμπά πιο κάτω από αυτό είναι μόνο σκιά, ό,τι ανεβεί φαίνεται
    M.murk = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.005, 0.024, 0.032), transparent: true, opacity: 0.74, depthWrite: false });
    M.murk.onBeforeCompile = (sh) => {
      wpos(sh);
      sh.vertexShader = sh.vertexShader.replace("vWn=normalize(mat3(modelMatrix)*objectNormal);", "vWn=vec3(0.0,1.0,0.0);");
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + CLEAR + "\ndiffuseColor.a *= 1.0 - 0.7 * ck;");
    };
    M.murk.customProgramCacheKey = () => "murk";
    // βάθος κάτω από τον πάγο
    M.deep = new THREE.MeshBasicMaterial({ color: 0xffffff });
    M.deep.onBeforeCompile = (sh) => {
      wpos(sh);
      sh.vertexShader = sh.vertexShader.replace("vWn=normalize(mat3(modelMatrix)*objectNormal);", "vWn=vec3(0.0,1.0,0.0);");
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        float dn = texture2D(tIce, vWp.xz * 0.021).b * 0.65 + texture2D(tIce, vWp.zx * 0.057).b * 0.35;
        diffuseColor.rgb = mix(vec3(0.002, 0.012, 0.018), vec3(0.018, 0.078, 0.096), smoothstep(0.34, 0.74, dn));
        ` + CLEAR + `
        diffuseColor.rgb += vec3(0.035, 0.15, 0.17) * ck;`);
    };
    M.deep.customProgramCacheKey = () => "deep";
    M.sea = std(0x05141b, 0.12, 0, { bumpMap: T.ice, bumpScale: 0.05 });
    M.sheet = std(0xaebfcc, 0.9, 0, { map: T.sheet });
    M.lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.1, 1.05), fog: false });
    M.moonGlass = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.16, 0.26, 0.36) });
    M.warmGlass = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 0.95, 0.38), fog: false });
    M.dial = new THREE.MeshStandardMaterial({ map: T.dial, roughness: 0.35, emissive: 0xffc070, emissiveMap: T.dial, emissiveIntensity: 0 });
    M.chart = std(0xffffff, 0.95, 0, { map: T.chart });
    M.tint = [0x5a2a22, 0x2c4450, 0x6b5a2c, 0x33452f, 0x77756a].map((c) => std(c, 0.7, 0.1));
    M.valve = std(0x5e1712, 0.5, 0.4); // τάπες, πυροσβεστήρας, σωσίβια
    M.star = new THREE.MeshBasicMaterial({ map: T.star, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    M.palm = new THREE.MeshBasicMaterial({ map: T.palm, transparent: true, opacity: 0.5, color: 0xa8c4c6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    Object.values(M).flat().forEach((m) => (m.userData.keep = true)); // μένουν όσο η πίστα είναι στη μνήμη· το js/31b δεν τα σβήνει
    return M;
  };

  // ---- Μικρά εργαλεία ----
  const add = (g, geo, m, x, y, z, rx, ry, rz) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  // κουτί με υφή σε πραγματική κλίμακα (s: μέτρα ανά επανάληψη)
  const B = (g, w, h, d, m, x, y, z, rx, ry, rz, s) => {
    const o = add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
    if (m.map || (m.userData && m.userData.tex)) boxUV(o, s || 1.6);
    return o;
  };
  const cyl = (g, r0, r1, h, m, x, y, z, rx, rz, n, open) => {
    const o = add(g, new THREE.CylinderGeometry(r0, r1, h, n || 12, 1, !!open), m, x, y, z, rx, 0, rz);
    return o;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    UP = V(0, 1, 0);
  // σωλήνας ή σχοινί ανάμεσα σε δύο σημεία
  const rod = (g, a, b, r, m, n) => {
    const d = b.clone().sub(a),
      o = add(g, new THREE.CylinderGeometry(r, r, d.length(), n || 5), m);
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(UP, d.normalize());
    return o;
  };
  // σχοινί που κρεμάει
  const sagRope = (g, a, b, sag, r, m, n) => {
    let p = a;
    n = n || 5;
    for (let i = 1; i <= n; i++) {
      const k = i / n,
        q = a.clone().lerp(b, k);
      q.y -= sag * 4 * k * (1 - k);
      rod(g, p, q, r, m, 4);
      p = q;
    }
  };
  const quiet = (o) => ((o.castShadow = false), o);
  const glow = (g, x, y, z, s, c, op) => {
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c || 0xffb060, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    q.position.set(x, y, z);
    q.scale.set(s, s, 1);
    q.material.opacity = op == null ? 0.7 : op;
    g.add(q);
    return q;
  };
  // μια σπασμένη πλάκα πάγου: κουτί με γωνίες που χάλασαν
  const shard = (g, w, h, d, x, y, z, R, rx, ry, rz, m) => {
    const geo = new THREE.BoxGeometry(w, h, d),
      p = geo.attributes.position,
      J = {};
    for (let i = 0; i < p.count; i++) {
      const k = [0, 1, 2].map((a) => Math.sign(p.array[i * 3 + a])).join();
      J[k] = J[k] || [(R() - 0.5) * w * 0.42, (R() - 0.5) * h * 0.5, (R() - 0.5) * d * 0.42];
      p.setXYZ(i, p.getX(i) + J[k][0], p.getY(i) + J[k][1], p.getZ(i) + J[k][2]);
    }
    geo.computeVertexNormals();
    return add(g, geo, m || M.slab, x, y, z, rx, ry, rz);
  };
  // κορυφογραμμή από πλάκες που ανέβηκαν η μία πάνω στην άλλη, με χιόνι στη βάση
  const ridge = (g, x0, z0, x1, z1, h, seed) => {
    const R = KIT.rnd(seed + 3),
      w = x1 - x0,
      d = z1 - z0,
      n = Math.max(7, Math.min(46, Math.round(w * d * 0.62)));
    for (let i = 0; i < n; i++) {
      const x = x0 + w * (0.1 + 0.8 * R()),
        z = z0 + d * (0.06 + 0.88 * R()),
        c = 1 - 0.55 * Math.max(Math.abs(x - (x0 + x1) / 2) / (w / 2), Math.min(1, Math.abs(z - (z0 + z1) / 2) / (d / 2)) * (d > 12 ? 0.2 : 1)),
        s = 0.7 + R() * 1.1,
        hh = h * c * (0.5 + R() * 0.8);
      shard(g, s * 1.35, 0.16 + R() * 0.22, s * (0.8 + R() * 0.6), x, hh * 0.45, z, R, (R() - 0.5) * 1.5, R() * 6.3, 0.5 + (R() - 0.3) * 1.1);
      if (i % 3 === 0) drift(g, x + (R() - 0.5), z + (R() - 0.5), 0.9 + R() * 0.8, 0.22 + R() * 0.3);
    }
  };
  const DR = {};
  const drift = (g, x, z, r, h, ry) => {
    const k = "d";
    if (!DR[k]) {
      DR[k] = new THREE.SphereGeometry(1, 14, 5, 0, 6.3, 0, 1.5708);
      const p = DR[k].attributes.position,
        uv = DR[k].attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.4, p.getZ(i) * 0.4); // η υφή από πάνω, όχι τυλιγμένη γύρω
    }
    const o = add(g, DR[k], M.snow, x, -0.04, z, 0, ry || 0, 0);
    o.scale.set(r, h, r * 0.72);
    o.castShadow = false;
    return o;
  };
  const icicles = (g, x0, y, z0, x1, z1, n, seed, big) => {
    const R = KIT.rnd(seed + 11);
    for (let i = 0; i < n; i++) {
      const k = R(),
        h = (0.1 + R() * R() * 0.5) * (big || 1);
      quiet(add(g, new THREE.ConeGeometry(0.02 + h * 0.055, h, 4), M.slab, x0 + (x1 - x0) * k, y - h / 2, z0 + (z1 - z0) * k, PI, R() * 3, 0));
    }
  };
  // λευκό νησί ή πλάκα: επιφάνεια με το ίδιο περίγραμμα που ξέρει και η μηχανή (LVL.inPad), και χείλος που βουλιάζει
  const isle = (g, p, o) => {
    const N = 60,
      pos = [],
      uv = [],
      ix = [],
      rim = [],
      rad = (a) => 1 / (1 + 0.05 * Math.sin(3 * a + p.x) + 0.03 * Math.sin(7 * a + p.z)),
      y = (x, z) => 0.012 + 0.014 * Math.sin(x * 1.1 + 2) * Math.cos(z * 0.9) + 0.008 * Math.sin(x * 2.7 + z * 2.1),
      K = [0, 0.35, 0.68, 0.9, 1.0];
    K.forEach((k, j) => {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 2 * PI,
          r = rad(a) * k,
          x = p.x + Math.cos(a) * r * p.rx,
          z = p.z + Math.sin(a) * r * p.rz;
        pos.push(x, y(x, z), z);
        uv.push(x / 2, z / 2);
        if (j && i < N) {
          const b = (i + 1) % N,
            q = (j - 1) * N;
          ix.push(q + i, q + b, j * N + b, q + i, j * N + b, j * N + i);
        }
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    quiet(add(g, geo, M.snow));
    // χείλος: γαλάζιος πάγος που κατεβαίνει. deep: πόσο χοντρή είναι η πλάκα
    const deep = (o && o.deep) || 0.16,
      P2 = [],
      I2 = [];
    for (let i = 0; i <= N; i++) {
      const a = ((i % N) / N) * 2 * PI,
        r = rad(a),
        j = 0.012 * Math.sin(a * 23) + 0.02 * Math.sin(a * 11 + p.x);
      [[1, null], [1.018 + j, -0.05], [1.03 + j * 1.6, -deep]].forEach(([k, h]) => {
        const x = p.x + Math.cos(a) * r * k * p.rx,
          z = p.z + Math.sin(a) * r * k * p.rz;
        P2.push(x, h === null ? y(x, z) : h, z);
      });
      if (i) {
        const q = i * 3;
        for (let k = 0; k < 2; k++) I2.push(q - 3 + k, q + k, q + k + 1, q - 3 + k, q + k + 1, q - 2 + k);
      }
    }
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3));
    g2.setIndex(I2);
    g2.computeVertexNormals();
    quiet(add(g, g2, M.slab));
  };
  // Σκάλα: ορθοστάτες και σκαλιά κάθε 0,34 μ., όπως τα πιάνει ο ήρωας (js/02b-human.js). (x, z) η θέση του σώματος.
  const ladder = (g, x, z, ry, y0, y1, wood) => {
    const q = new THREE.Group(),
      m = wood ? M.rope : M.iron;
    [-0.27, 0.27].forEach((s) => (wood ? cyl(q, 0.025, 0.025, y1 - y0, M.rope, s, (y0 + y1) / 2, 0, 0, 0, 6) : B(q, 0.06, y1 - y0, 0.08, m, s, (y0 + y1) / 2, 0)));
    for (let y = 0.3 + Math.ceil((y0 - 0.3) / 0.34) * 0.34; y < Math.min(y1 - 0.1, wood ? 99 : y1 - 0.8); y += 0.34) wood ? B(q, 0.58, 0.04, 0.09, M.wood, 0, y, 0) : cyl(q, 0.018, 0.018, 0.54, m, 0, y, 0, 0, PI / 2, 6);
    q.position.set(x + Math.sin(ry) * 0.43, 0, z + Math.cos(ry) * 0.43);
    q.rotation.y = ry;
    g.add(q);
    return q;
  };

  Object.assign(G, { T: textures, M: materials, add, B, cyl, rod, V, sagRope, glow, shard, ridge, drift, icicles, isle, ladder, quiet, std, rime, lin });
  return G;
})();
