// Πολλά χρώματα μέσα σε κάθε υλικό: τι ξεθωριάζει, τι λερώνεται, τι φαίνεται από μέσα.
//
// Τα ρούχα του ήρωα έχουν ένα χρώμα από το μενού (COLORS). Εδώ το χρώμα αυτό μένει το κύριο, και γύρω του μπαίνουν όσα
// έχει ένα πραγματικό ρούχο: πιο σκούρα πτυχή, ξεθωριασμένος ώμος, λάστιχο στον ποδόγυρο, πάνινα μπαλώματα στους ώμους
// και στους αγκώνες, ένα καρό πουκάμισο που φαίνεται στον λαιμό, στον καρπό και κάτω από το πουλόβερ· στο τζιν
// φαγωμένα γόνατα, ραφές και λάσπη· στις μπότες σόλα, κορδόνια και ξεραμένο χιόνι.
//
// Δεν κατεβαίνει τίποτα και δεν προστίθεται σχήμα ούτε εντολή σχεδίασης. Ό,τι αλλάζει αργά πάνω στο ρούχο (πτυχές, λεκέδες)
// υπολογίζεται μία φορά στις κορυφές (tone)· στο σημείο μένουν λίγες πράξεις χωρίς καμία ανάγνωση εικόνας.
//
//   TONES.wear(on, T)      μετά το ντύσιμο του ήρωα (js/02b-human.js): on: { coat, pants, boots } από το CLOTH.put
//   TONES.raven(g)         τα χρώματα του κορακιού, πάνω στις κορυφές (js/33a-gifts.js)
// Στα γράμματα της σκίασης: p θέση (μέτρα, στάση Τ), n κατεύθυνση, c χρώμα, k (x πτυχή, y z αργές κηλίδες, w ψιλές),
// F 1 αν το σημείο είναι λείο πανί και όχι πλέξη, ro τραχύτητα.
const TONES = (() => {
  const h3 = (x, y, z) => {
      const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
      return s - Math.floor(s);
    },
    mix = (a, b, k) => a + (b - a) * k,
    n3 = (x, y, z) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        k = Math.floor(z),
        s = (t) => t * t * (3 - 2 * t),
        u = s(x - i),
        v = s(y - j),
        w = s(z - k),
        L = (q) => mix(mix(h3(i, j, k + q), h3(i + 1, j, k + q), u), mix(h3(i, j + 1, k + q), h3(i + 1, j + 1, k + q), u), v);
      return mix(L(0), L(1), w);
    };
  // Τι ξέρει κάθε κορυφή: πόσο βαθιά κάθεται ανάμεσα στις γειτονικές της (πτυχή) και τρεις θορύβους.
  const mark = (g) => {
    if (g.attributes.tone) return;
    const P = g.attributes.position,
      N = g.attributes.normal,
      ix = g.index.array,
      id = new Map(),
      at = new Int32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const k = Math.round(P.getX(i) * 4e3) + 4096 + 8192 * (Math.round(P.getY(i) * 4e3) + 8192 * (Math.round(P.getZ(i) * 4e3) + 4096));
      if (!id.has(k)) id.set(k, id.size);
      at[i] = id.get(k);
    }
    const m = id.size,
      p = new Float32Array(m * 3),
      n = new Float32Array(m * 3),
      s = new Float32Array(m * 3),
      c = new Float32Array(m);
    let f = new Float32Array(m);
    for (let i = 0; i < P.count; i++) {
      const j = at[i] * 3;
      (p[j] = P.getX(i)), (p[j + 1] = P.getY(i)), (p[j + 2] = P.getZ(i));
      (n[j] = N.getX(i)), (n[j + 1] = N.getY(i)), (n[j + 2] = N.getZ(i));
    }
    const each = (q) => {
      for (let i = 0; i < ix.length; i += 3) {
        const a = at[ix[i]],
          b = at[ix[i + 1]],
          d = at[ix[i + 2]];
        q(a, b), q(b, d), q(d, a);
      }
    };
    each((a, b) => {
      for (let k = 0; k < 3; k++) (s[a * 3 + k] += p[b * 3 + k] - p[a * 3 + k]), (s[b * 3 + k] += p[a * 3 + k] - p[b * 3 + k]);
      c[a]++, c[b]++;
    });
    for (let i = 0; i < m; i++) f[i] = c[i] ? ((s[i * 3] * n[i * 3] + s[i * 3 + 1] * n[i * 3 + 1] + s[i * 3 + 2] * n[i * 3 + 2]) / c[i]) * 420 : 0;
    // απλώνεται στους γείτονες: η πτυχή είναι περιοχή, όχι σημείο
    for (let r = 0; r < 2; r++) {
      const q = f.slice();
      each((a, b) => ((q[a] += f[b]), (q[b] += f[a])));
      for (let i = 0; i < m; i++) q[i] /= 1 + c[i];
      f = q;
    }
    const out = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) {
      const j = at[i],
        x = p[j * 3],
        y = p[j * 3 + 1],
        z = p[j * 3 + 2];
      out.set([Math.max(-1, Math.min(1, f[j] * 1.6)), n3(x * 7 + 3, y * 7, z * 7), n3(x * 5 + 40, y * 11, z * 5 + 9), n3(x * 24, y * 24 + 5, z * 24)], i * 4);
    }
    g.setAttribute("tone", new THREE.BufferAttribute(out, 4));
  };

  const S = (a, b, v) => "smoothstep(" + a + "," + b + "," + v + ")",
    f = (v) => v.toFixed(4),
    // καρό φανέλα του πουκάμισου: σταθερό χρώμα, γήινο, ώστε να ταιριάζει με κάθε χρώμα του μενού
    PLAID = "vec3 pl(vec2 q){vec2 s=step(.5,fract(q*42.)),t=step(.84,fract(q*42.+.18));return mix(mix(vec3(.095,.026,.018),vec3(.030,.022,.022),(s.x+s.y)*.5),vec3(.26,.20,.12),max(t.x,t.y)*.5);}\n",
    PART = {
      coat: (J, T) => {
        const sx = J.upperarm_l.x,
          sy = J.upperarm_l.y,
          ex = J.lowerarm_l.x,
          wr = J.hand_l.x,
          t = T.tall,
          hem = J.pelvis.y + (T.lady ? -0.025 : -0.032) * t,
          nk = J.neck_01.y + 0.42 * J.neck_01.z + 0.05 * t;
        return (
          "float ax=abs(p.x),l=dot(c,vec3(.3,.59,.11)),cr=" + f(nk) + "-p.y-.42*p.z,he=p.y-" + f(hem) + ",cu=" + f(wr) + "-.004-ax;" +
          "float arm=" + S(f(sx - 0.02), f(sx + 0.04), "ax") + ";he+=arm*9.;cu+=(1.-arm)*9.;cr+=arm*9.;" +
          // κηλίδες μέσα στο νήμα: πιο ζεστό, πιο ψυχρό
          "c=mix(c,vec3(l),.10)*mix(vec3(.70,.77,.90),vec3(1.02,.91,.73),k.y);" +
          // ξεθώριασμα ψηλά, εκεί που το βρίσκει το φως χρόνια
          "float up=" + S("-.1", ".95", "n.y") + "*" + S(f(sy - 0.24), f(sy + 0.05), "p.y") + ";c=mix(c,(c*.7+l*.3)*1.32,up*.55*(.5+k.z));" +
          // πτυχές
          "c*=mix(vec3(1.),vec3(.40,.42,.52)," + S("0.", ".55", "k.x") + "*.85);c*=1.+.28*" + S(".05", ".6", "-k.x") + ";" +
          // λερωμένο χαμηλά και στα μανίκια
          "float d=max(" + S(".24", ".0", "he") + "," + S(".17", ".0", "cu") + ")*" + S(".34", ".72", "k.w*.6+k.z*.5") + ";c=mix(c,c*.35+vec3(.030,.021,.013),d*.62);" +
          // λάστιχο στον ποδόγυρο, στον καρπό και στον λαιμό
          "float a=arm>.5?atan(p.y-" + f(sy) + ",p.z-.018)*7.:atan(p.x,p.z+.015)*22.;float rb=max(max(step(he,.062),step(cu,.072)),step(cr,.05));" +
          "c*=mix(1.,.50+.36*" + S("-.35", ".5", "sin(a*2.)") + ",rb);" +
          "\n#ifndef RD\n" +
          // μπαλώματα από χοντρό πανί: πλάτη των ώμων και αγκώνες
          "{vec2 q=max(vec2(.055)-vec2(ax-.078,p.y-" + f(sy - 0.05 * t) + "+(p.z<0.?.045:.0)),0.);float e=min(.055-length(q)," + f(sx + 0.115) + "-ax);" +
          "vec2 w=vec2((ax-" + f(ex - 0.01) + ")/.082,(p.y-" + f(sy) + "+.004)/.05);float el=(1.-length(w))*.05;el=n.z<.1?el:-1.;e=max(e,el);" +
          "float in_=" + S("-.0012", ".0012", "e") + ";vec3 g=mix(vec3(.105,.078,.046),vec3(.062,.058,.040),k.y)*(.75+.55*k.w)+c*.16;" +
          "g*=.80+.34*sin((ax+p.y)*900.)*.3;g*=1.-.5*" + S("0.", ".5", "k.x") + ";g=mix(g,g*1.75+.012," + S(".55", ".85", "k.w") + "*.5);" +
          "float st=" + S(".0032", ".0012", "abs(e-.0085)") + "*step(.45,fract((ax*1.+p.y*1.+p.z)*62.));g=mix(g,vec3(.34,.25,.12),st*.8);g*=1.-.55*" + S(".004", ".0", "abs(e)") + ";" +
          "c*=1.-.45*" + S("-.011", "0.", "e") + "*(1.-in_);c=mix(c,g,in_);F=in_;}\n" +
          "#endif\n" +
          // το πουκάμισο από μέσα
          "float sh=max(" + S(".0235", ".0215", "cr") + "," + S(".0155", ".0135", "cu") + ");vec2 q2=arm>.5?vec2(a*.045,ax):vec2(a*.02,p.y);c=mix(c,pl(q2)*(.8+.5*k.w),sh);F=max(F,sh);" +
          "c*=1.-.5*" + S(".009", ".0", "min(abs(cr-.0235),abs(cu-.0155))") + "*(1.-sh);"
        );
      },
      pants: (J, T) => {
        const hx = J.thigh_l.x,
          kn = J.calf_l.y,
          t = T.tall,
          hem = J.pelvis.y + (T.lady ? -0.025 : -0.032) * t,
          low = T.lady ? 0.3 : 0.075;
        return (
          "float ax=abs(p.x),l=dot(c,vec3(.3,.59,.11)),fr=" + S("-.1", ".6", "n.z") + ",sd=(ax-" + f(hx) + ");" +
          "c*=mix(vec3(.60,.66,.80),vec3(.92,.86,.74),k.y);" +
          // φαγωμένο: γόνατα, μπροστά στον μηρό, πίσω στο κάθισμα
          "vec2 kq=vec2(sd/.066,(p.y-" + f(kn + 0.015) + ")/.095);float w=fr*(1.-" + S(".25", "1.1", "length(kq)") + ");" +
          "w=max(w,fr*.62*(1.-" + S(".2", "1.", "abs(sd)/.07") + ")*" + S(f(kn + 0.03), f(kn + 0.2), "p.y") + "*" + S(f(hem - 0.03), f(hem - 0.13), "p.y") + ");" +
          "w=max(w,(1.-fr)*.62*(1.-" + S(".3", "1.2", "length(vec2(sd/.085,(p.y-" + f(hem - 0.075) + ")/.085))") + "));w*=.35+1.15*k.w*(.6+.8*k.z);" +
          "c=mix(c,(c*.55+vec3(.95,1.,1.06)*l*.45)*1.8+.006,clamp(w,0.,1.)*.62);" +
          "c*=mix(vec3(1.),vec3(.34,.36,.44)," + S("0.", ".55", "k.x") + "*.85);c*=1.+.35*" + S(".05", ".6", "-k.x") + ";" +
          // ραφές στο πλάι και τσέπες πίσω, με κλωστή στο χρώμα του χαλκού
          "float se=abs(p.z+.006)+(sd>.0?0.:.0);se=sd>.02?se:1.;c*=1.-.42*" + S(".011", ".002", "se") + ";float th=" + S(".0028", ".001", "abs(se-.009)") + "*step(.4,fract(p.y*70.));" +
          "vec2 b=vec2(abs(sd-.002)-.048,abs(p.y-" + f(hem - 0.105) + "+max(0.,.02-abs(sd))*.0)-.056);float pk=n.z<-.05?max(b.x,b.y):1.;c*=1.-.35*" + S(".006", ".0", "abs(pk)") + ";c*=pk<0.?.86:1.;" +
          "th=max(th," + S(".0026", ".001", "abs(pk+.006)") + "*step(.35,fract((p.y+ax)*75.)));c=mix(c,vec3(.36,.17,.05),th*.75);" +
          // βρεγμένο και λασπωμένο χαμηλά
          "float m=" + S(f(low + 0.27), f(low), "p.y+(k.z-.5)*.22") + ";c=mix(c,c*.42,m*.8);c=mix(c,vec3(.060,.040,.022)*(.55+k.w)," + S(".35", "1.", "m*(.45+k.w)") + "*.85);" +
          "c*=1.-.4*" + S(".016", ".004", "abs(p.y-" + f(low + 0.02) + ")") + ";" +
          // το πουκάμισο βγαίνει κάτω από το πουλόβερ, πιο μακρύ πίσω
          "float hq=p.y-" + f(hem) + "+.030+(1.-fr)*.020-.018*" + S(".6", "1.", "abs(p.x)/" + f(hx * 1.55)) + ",sh=" + S("-.0015", ".0015", "hq") + ";c*=1.-.6*" + S("-.016", "0.", "hq") + "*(1.-sh);" +
          "c=mix(c,pl(vec2(atan(p.x,p.z+.015)*.17,p.y))*(.7+.6*k.w)*(1.-.45*" + S(".02", ".05", "hq") + "),sh);"
        );
      },
      boots: (J, T) => {
        const fx = J.foot_l.x,
          top = T.lady ? 0.405 : 0.195;
        return (
          "float sd=abs(p.x)-" + f(fx) + ",y=p.y,l=dot(c,vec3(.3,.59,.11));" +
          "c*=mix(vec3(.72,.70,.74),vec3(1.65,1.30,.98),k.y*.55+k.w*.45);" +
          "float toe=" + S(f(J.ball_l.z + 0.01), f(J.ball_l.z + 0.1), "p.z") + "+" + S(f(J.foot_l.z - 0.02), f(J.foot_l.z - 0.06), "p.z") + ";c=mix(c,vec3(.135,.080,.044)*(.5+k.w),clamp(toe,0.,1.)*" + S(".3", ".75", "k.w") + "*.75);" +
          // κορδόνια
          "float g=n.z*.8+n.y*.6,ln=" + S(".021", ".017", "abs(sd)") + "*step(.25,g)*" + S(".055", ".065", "y") + "*" + S(f(top - 0.012), f(top - 0.02), "y") + ";" +
          "float s1=" + S(".18", ".32", "abs(fract((y+abs(sd)*.45)*52.)-.5)") + ";c=mix(c,mix(vec3(.012,.009,.008),vec3(.15,.105,.060),1.-s1),ln);" +
          // μάλλινη κάλτσα στο άνοιγμα
          "float so=" + S(f(top - 0.018), f(top - 0.016), "y") + ";c=mix(c,vec3(.23,.205,.165)*(.65+.35*sin(atan(sd,p.z+.05)*46.))*(.7+.6*k.w),so);" +
          // σόλα, ραφή της σόλας, ξεραμένο χιόνι και λάσπη
          "float sl=" + S(".020", ".018", "y") + ";c=mix(c,vec3(.017,.016,.016),sl);c=mix(c,vec3(.24,.165,.085)," + S(".0032", ".0014", "abs(y-.0225)") + "*step(.35,fract((p.z+sd)*85.))*.85);" +
          "float sn=" + S(".085", ".024", "y+(k.z-.5)*.05") + "*" + S(".42", ".66", "k.w*.7+k.y*.3") + "*(1.-sl);c=mix(c,vec3(.30,.31,.33),sn*.55);ro=mix(ro,.9,max(sl,sn));"
        );
      },
    };
  const paint = (m, part, T) => {
    const u = m.userData,
      f0 = m.onBeforeCompile,
      body = PART[part](T.J, T);
    u.tone = part + T.key;
    m.onBeforeCompile = (s, r) => {
      f0.call(m, s, r);
      s.vertexShader = "attribute vec4 tone;varying vec4 vTo;varying vec3 vTp;varying vec3 vTn;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvTo=tone;vTp=position;vTn=normal;");
      s.fragmentShader =
        (u.rd ? "#define RD\n" : "") + "varying vec4 vTo;varying vec3 vTp;varying vec3 vTn;\n" + PLAID +
        s.fragmentShader
          .replace("#include <color_fragment>", "#include <color_fragment>\nfloat toF=0.,toR=roughness;{vec3 p=vTp,n=normalize(vTn),c=diffuseColor.rgb;vec4 k=vTo;float F=0.,ro=toR;\n" + body + "\ndiffuseColor.rgb=max(c,vec3(0.));toF=F;toR=ro;}")
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor=toR;")
          // πάνω στο πανί δεν φαίνεται η πλέξη από κάτω
          .replace("#include <normal_fragment_maps>", "vec3 toN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,toN,toF*.8));");
    };
    m.customProgramCacheKey = () => "tone-" + u.tone;
    m.needsUpdate = true;
  };
  const wear = (on, T) => {
    for (const k in PART) {
      if (!on[k] || on[k].material.userData.tone) continue;
      mark(on[k].geometry);
      paint(on[k].material, k, T);
    }
    return on;
  };
  // ---- Το κοράκι ----
  // Το μαύρο του κορακιού είναι πολλά χρώματα: πράσινη και μοβ γυαλάδα στα καλυπτήρια, μπλε στην πλάτη, καφέ-μαύρα φαγωμένα
  // φτερά πτήσης με ανοιχτή άκρη, γκρίζο ράμφος, σκονισμένα πόδια. Κάθε φτερό πάει από σκούρα ρίζα σε γυαλάδα και σε άκρη.
  const raven = (g) => {
    const P = g.attributes.position,
      C = g.attributes.color,
      G = g.attributes.aGlow,
      L = (h) => new THREE.Color(h).convertSRGBToLinear(),
      ROOT = L(0x0b0b10),
      SHEEN = [0x1c3a3c, 0x33284e, 0x24355c, 0x203f38, 0x3b2743].map(L),
      BROWN = [0x3a2a20, 0x2a211d].map(L),
      EDGE = [0x6f6a6c, 0x7b6751].map(L),
      BILL = [0x1e1e22, 0x6a655c].map(L),
      FOOT = [0x17130f, 0x453b33].map(L),
      c = new THREE.Color(),
      A = [0, 0.1, 0.01];
    let o = 0;
    g.userData.cut.forEach((n, i) => {
      const at = (j) => [P.getX(j), P.getY(j), P.getZ(j)],
        d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (G.getX(o) > 0.01) {
        // μάτι: κεχριμπάρι με μαύρη κόρη (η κόρη είναι το πιο έξω σημείο)
        let far = 0;
        for (let j = o; j < o + n; j++) far = Math.max(far, Math.abs(P.getX(j)));
        for (let j = o; j < o + n; j++) {
          const k = Math.abs(P.getX(j)) > far - 0.0011 ? 0.02 : 1;
          G.setXYZ(j, 0.95 * k, 0.17 * k, 0.012 * k);
        }
      } else {
        const r0 = C.getX(o),
          z0 = C.getZ(o),
          grey = r0 > 0.05 && Math.abs(r0 - z0) < 0.03, // ράμφος
          foot = !grey && r0 > z0,
          small = n < 60; // φτερό: κώνος με λίγες πλευρές· αλλιώς σώμα ή κεφάλι
        let a = at(o),
          b = a;
        for (let j = o; j < o + n; j++) if (d2(at(j), A) > d2(b, A)) b = at(j);
        for (let j = o; j < o + n; j++) if (d2(at(j), b) > d2(a, b)) a = at(j);
        const len = d2(a, b) || 1,
          s = SHEEN[Math.floor(h3(i, 3, 1) * 4.99)],
          old = h3(i, 9, 4) > 0.52, // παλιό φτερό, ξεβαμμένο σε καφέ
          br = BROWN[i % 2];
        for (let j = o; j < o + n; j++) {
          const p = at(j),
            t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]) + (p[2] - a[2]) * (b[2] - a[2])) / len));
          if (grey) c.copy(BILL[0]).lerp(BILL[1], 0.75 * Math.pow(t, 1.4) + 0.2 * n3(p[0] * 300, p[1] * 300, p[2] * 200));
          else if (foot) c.copy(FOOT[0]).lerp(FOOT[1], n3(p[0] * 200, p[1] * 260, p[2] * 200));
          else if (small) {
            c.copy(ROOT).lerp(old ? br : s, Math.min(1, t * 2.4) * 0.9);
            c.lerp(old ? EDGE[1] : EDGE[0], Math.pow(t, 3) * (old ? 0.5 : 0.4));
          } else {
            const q = n3(p[0] * 60 + 5, p[1] * 60, p[2] * 60);
            c.copy(ROOT).lerp(SHEEN[2], 0.15 + 0.4 * q).lerp(SHEEN[0], 0.55 * n3(p[0] * 45, p[1] * 45 + 9, p[2] * 45));
          }
          C.setXYZ(j, c.r, c.g, c.b);
        }
      }
      o += n;
    });
    return g;
  };
  return { wear, mark, n3, raven };
})();
