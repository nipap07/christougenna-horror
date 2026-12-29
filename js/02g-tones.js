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
//   TONES.wear(on, T, στιλ) μετά το ντύσιμο του ήρωα (js/02b-human.js): on: { coat, pants, boots } από το CLOTH.put. Χωρίς στιλ: ο Survivor
//   TONES.join, crowd      οι άλλοι άνθρωποι και οι ρόμπες: ένα σχήμα, ένα υλικό (js/02a-cloth.js: merge, plain)
//   TONES.pet(k, g)        τα χρώματα των κατοικιδίων, πάνω στις κορυφές (js/33a-gifts.js)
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
          "vec2 kq=vec2(sd/.066,(p.y-" + f(kn + 0.015) + ")/.135);float w=fr*(1.-" + S(".25", "1.1", "length(kq)") + ");" +
          "w=max(w,fr*.62*(1.-" + S(".2", "1.", "abs(sd)/.07") + ")*" + S(f(kn + 0.03), f(kn + 0.2), "p.y") + "*" + S(f(hem - 0.03), f(hem - 0.13), "p.y") + ");" +
          "w=max(w,(1.-fr)*.62*(1.-" + S(".3", "1.2", "length(vec2(sd/.085,(p.y-" + f(hem - 0.075) + ")/.085))") + "));w*=.35+1.15*k.w*(.6+.8*k.z);" +
          "c=mix(c,(c*.55+vec3(.95,1.,1.06)*l*.45)*1.8+.006,clamp(w,0.,1.)*.50);" +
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
  // ---- Οι άλλοι άνθρωποι, οι ρόμπες, και οι υπόλοιπες μορφές του ήρωα ----
  // Εδώ όλα τα ρούχα ενός ανθρώπου είναι ένα σχήμα (CLOTH: merge) και το ίδιο πρόγραμμα ντύνει πολλά σώματα. Γι' αυτό οι αποστάσεις
  // από τις άκρες δεν είναι νούμερα μέσα στο πρόγραμμα: μετριούνται μία φορά πάνω στο ρούχο και γράφονται στις κορυφές.
  //   cut   x κομμάτι × 8 + στιλ · y από τον ποδόγυρο ή τον καρπό · z από τον λαιμό (9 στα μανίκια) ή την πάνω άκρη · w γωνία
  //         γύρω από το μανίκι, φθορά στο παντελόνι, απόσταση από τη μέση της μπότας (μέτρα)
  //   κομμάτι  0 πάνω, 1 παντελόνι, 2 μπότες, 3 κρεμαστό ύφασμα και ποδιά, 4 μέταλλο (δεν αλλάζει)
  //   στιλ     0 πουλόβερ με καρό πουκάμισο, 1 καθαριστής, 2 στολή στρατηγού, 3 σκοτεινές ρόμπες, 4 ριγέ πουλόβερ, 5 σακάκι, 6 ζακέτα του παππού
  const PIECE = { coat: 0, pants: 1, boots: 2, vest: 3, bib: 3, trim: 4, epaul: 4 };
  const cut = (g, part, T) => {
    const u = g.userData;
    if (u.cut4) return u.cut4;
    const P = g.attributes.position,
      N = P.count,
      out = (u.cut4 = new Float32Array(N * 4)),
      J = T && T.J,
      k = PIECE[part];
    let lo = 9,
      hi = -9;
    if (k === 0) {
      const S = J.upperarm_l,
        E = J.lowerarm_l,
        H = J.hand_l,
        L1 = S.distanceTo(E),
        L2 = E.distanceTo(H),
        seg = (p, a, b, L) => ((p[0] - a.x) * (b.x - a.x) + (p[1] - a.y) * (b.y - a.y) + (p[2] - a.z) * (b.z - a.z)) / L;
      let end = 0;
      const at = [];
      for (let i = 0; i < N; i++) {
        const p = [Math.abs(P.getX(i)), P.getY(i), P.getZ(i)],
          s = seg(p, S, E, L1),
          e = seg(p, E, H, L2),
          t = s > L1 ? L1 + Math.max(0, e) : s,
          arm = t > 0.015 && p[0] > S.x * 0.9;
        at.push([p, arm, t]);
        if (arm) end = Math.max(end, t);
        else lo = Math.min(lo, p[1]);
        if (!arm) hi = Math.max(hi, p[1] + 0.42 * p[2]);
      }
      at.forEach(([p, arm, t], i) => {
        const c = t > L1 ? E : S,
          d = t > L1 ? H : E,
          q = (t > L1 ? t - L1 : t) / (t > L1 ? L2 : L1);
        out.set(arm ? [0, end - t, 9, Math.atan2(p[1] - mix(c.y, d.y, q), p[2] - mix(c.z, d.z, q))] : [0, p[1] - lo, hi - p[1] - 0.42 * p[2], 0], i * 4);
      });
    } else {
      for (let i = 0; i < N; i++) (lo = Math.min(lo, P.getY(i))), (hi = Math.max(hi, P.getY(i)));
      for (let i = 0; i < N; i++) {
        const x = Math.abs(P.getX(i)),
          y = P.getY(i),
          n = g.attributes.normal.getZ(i);
        let w = 0;
        if (k === 1) {
          const sd = x - J.thigh_l.x,
            knee = Math.max(0, 1 - Math.hypot(sd / 0.075, (y - J.calf_l.y - 0.015) / 0.14)),
            seat = Math.max(0, 1 - Math.hypot(sd / 0.09, (y - J.thigh_l.y + 0.07) / 0.1));
          w = n > 0 ? Math.min(1, n * 1.6) * Math.max(knee, 0.3 * Math.max(0, 1 - Math.abs(sd) / 0.07) * (y > J.calf_l.y ? 1 : 0)) : 0.5 * seat;
        } else if (k === 2) w = x - J.foot_l.x;
        out.set([0, k === 3 ? y : y - lo, hi - y, w], i * 4);
      }
    }
    return out;
  };
  const CROWD =
    "float pt=floor(vCu.x/8.+.01),st=floor(mod(vCu.x+.05,8.));\n#ifdef STYLE\npt=float(PIECE_);st=float(STYLE);\n#endif\n" +
    "float e1=vCu.y,e2=vCu.z,w4=vCu.w,l=dot(c,vec3(.3,.59,.11)),ax=abs(p.x),fold=" + S("0.", ".55", "k.x") + ",ridge=" + S(".05", ".6", "-k.x") + ",g1,g2,g3;" +
    "if(pt<3.5){c=mix(c,vec3(l),.06)*mix(vec3(.72,.79,.93),vec3(1.06,.94,.76),k.y);c*=mix(vec3(1.),vec3(.40,.42,.52),fold*.85);c*=1.+.3*ridge;}\n" +
    // ---- πάνω
    "if(pt<.5){float arm=step(4.,e2),a=arm>.5?w4*7.:atan(p.x,p.z+.015)*22.,kn=step(st,.5)+step(3.5,st)*step(st,4.5)+step(5.5,st);" +
    "g1=" + S("-.1", ".95", "n.y") + "*(1.-" + S(".10", ".34", "min(e2,1.)*(1.-arm)+arm*.12") + ");c=mix(c,(c*.7+l*.3)*1.3,g1*.5*(.5+k.z));" +
    "g2=(1.-" + S(".02", ".20", "e1") + ")*" + S(".34", ".72", "k.w*.6+k.z*.5") + ";c=mix(c,c*.35+vec3(.030,.021,.013),g2*.65);" +
    "g3=max(step(e1,.058),step(e2,.045)*(1.-arm))*kn;c*=mix(1.,.50+.36*" + S("-.35", ".5", "sin(a*2.)") + ",g3);" +
    "vec3 in2=st<.5?pl(vec2(arm>.5?w4*.05:atan(p.x,p.z+.015)*.17,arm>.5?e1:p.y)):st<1.5?vec3(.27,.22,.15):st<2.5?vec3(.16,.14,.10):st<4.5?vec3(.10,.115,.13):st<5.5?vec3(.21,.075,.045):vec3(.30,.26,.19)*(.8+.35*step(.5,fract(a*.9)));" +
    "if(st<2.5||st>3.5){float ew=st>.5&&st<2.5?.010:.016,sh=max((1.-arm)*" + S(".024", ".022", "e2") + ",arm*(1.-" + S("ew-.001", "ew+.001", "e1") + "));c*=1.-.5*(1.-sh)*max((1.-arm)*" + S(".034", ".024", "e2") + ",arm*(1.-" + S("ew", "ew+.009", "e1") + "));c=mix(c,in2*(.75+.5*k.w),sh);F=sh;}" +
    // καθαριστής: νωμίτης με διπλή ραφή, νερά στα μανίκια, άσπρα σημάδια από χλωρίνη
    "if(st>.5&&st<1.5){float q=e2-.125;c*=1.-.24*(1.-arm)*(1.-" + S("-.001", ".001", "q") + ");c=mix(c,vec3(.36,.25,.11),(1.-arm)*" + S(".0024", ".001", "abs(abs(q-.006)-.003)") + "*step(.4,fract(a*2.6))*.8);" +
    "c*=1.-.45*arm*(1.-" + S(".10", ".17", "e1+(k.z-.5)*.06") + ");c=mix(c,vec3(l*1.8+.03),(1.-" + S(".08", ".3", "e1") + ")*" + S(".70", ".80", "k.w") + "*.5);}" +
    // στρατηγός: χρυσά σιρίτια στον καρπό, κόκκινα πέταλα στον γιακά, διάσημα, τσέπες, μεσαία ραφή
    "if(st>1.5&&st<2.5){vec3 go=vec3(.33,.20,.055)*(.55+.8*k.w);float r=arm*(" + S(".0045", ".0035", "abs(e1-.036)") + "+" + S(".0045", ".0035", "abs(e1-.051)") + ");c=mix(c,go,r);" +
    "float tb=(1.-arm)*step(0.,p.z)*step(.022,e2)*step(e2,.052)*step(.020,ax)*step(ax,.052);c=mix(c,mix(go,vec3(.13,.012,.014),step(.0255,e2)*step(e2,.0485)*step(.0235,ax)*step(ax,.0485)),tb);" +
    "vec2 b=vec2(p.x-.095,e2-.185);float rb=(1.-arm)*step(0.,p.z)*step(abs(b.x),.030)*step(abs(b.y),.009);float i=floor((b.x+.030)/.010);c=mix(c,(mod(i,3.)<.5?vec3(.17,.02,.02):mod(i,3.)<1.5?vec3(.30,.24,.12):vec3(.03,.05,.12))*(.8+.4*step(.5,fract(b.x*300.))),rb);" +
    "vec2 t=abs(vec2(ax-.095,e2-.225))-vec2(.040,.013);float po=(1.-arm)*step(0.,p.z)*step(max(t.x,t.y),0.);c*=1.+.12*po;c*=1.-.5*(1.-arm)*step(0.,p.z)*" + S(".0035", ".001", "abs(max(t.x,t.y))") + ";c*=1.-.5*(1.-arm)*step(0.,p.z)*" + S(".004", ".001", "ax") + ";}" +
    // ριγέ
    "if(st>3.5&&st<4.5){float q=arm>.5?e1-.20:e2-.13,s=step(0.,q)*step(q,.105);float v=q/.105*5.;c=mix(c,mod(floor(v),2.)<.5?vec3(.27,.20,.11)*(.7+.5*k.w):c*.45,s*.85);}" +
    // σακάκι: πατιλέτα με κουμπιά, τσέπες, δέρμα στους αγκώνες
    "if(st>4.5&&st<5.5){float fr=(1.-arm)*step(0.,p.z);c*=1.-.45*fr*" + S(".003", ".001", "abs(p.x-.020)") + ";float b=length(vec2(p.x,(fract(e1*11.+.2)-.5)/11.));c=mix(c,vec3(.055,.034,.020)*(1.+2.*step(b,.004)),fr*" + S(".0085", ".0075", "b") + "*step(.03,e2));" +
    "vec2 t=abs(vec2(ax-.088,e1-.095))-vec2(.044,.050);float d=max(t.x,t.y);c*=1.+fr*.14*step(d,0.);c*=1.-.5*fr*" + S(".0035", ".001", "abs(d)") + ";c=mix(c,vec3(.32,.22,.11),fr*" + S(".0018", ".0008", "abs(d+.0055)") + "*step(.4,fract((p.x+p.y)*80.))*.8);" +
    "float el=arm*step(n.z,.15)*(1.-" + S(".045", ".049", "length(vec2((e1-.255)*.62,(w4>0.?3.1416-w4:-3.1416-w4)*.035))") + ");c=mix(c,vec3(.085,.047,.024)*(.6+.8*k.w),el);F=max(F,el);}" +
    // πουλόβερ με ισλανδικό γιακά: δύο σειρές μοτίβο γύρω από τον λαιμό και μία στον καρπό
    "if(st<.5){float q=arm>.5?e1-.075:e2-.062,u=abs(fract(arm>.5?a*.55:a*.42)-.5),v=fract(q/.022)-.5,r=floor(q/.022);float o=r<.5?1.-" + S(".05", ".11", "abs(v-(u-.25)*1.4)") + ":1.-" + S(".10", ".16", "length(vec2(u-.25,v)*vec2(1.3,1.))") + ";" +
    "float zo=step(0.,q)*step(q,arm>.5?.022:.066);c=mix(c,c*.55,zo*.8);c=mix(c,(mod(r,2.)<.5?vec3(.27,.22,.14):vec3(.19,.070,.036))*(.7+.6*k.w),o*zo*.85);}" +
    // καθαριστής, πίσω: τα λουριά της ποδιάς σταυρωτά, και γυρισμένη σκούρα μανσέτα
    "if(st>.5&&st<1.5){float z=(1.-arm)*step(p.z,-.02),d=abs(ax-abs(e2-.20)*.62)-.013;c*=1.-.5*z*" + S(".008", ".0", "d") + "*step(0.,d);c=mix(c,vec3(.26,.225,.155)*(.7+.6*k.w),z*step(d,0.));c=mix(c,vec3(.045,.060,.095)*(.6+.8*k.w),arm*step(.012,e1)*step(e1,.050));}" +
    // ζακέτα: κουμπιά από ξύλο, πλεξούδες, τσέπες, δύο σκούρες ρίγες χαμηλά
    "if(st>5.5){float fr=(1.-arm)*step(0.,p.z),cb=sin(a*1.35),z=sin(p.y*150.+3.*sign(cb));c*=1.+(1.-g3)*(1.-arm)*" + S(".72", ".9", "abs(cb)") + "*(.16*z-.10);c*=1.-.35*fr*" + S(".025", ".023", "ax") + ";c*=1.-.4*fr*" + S(".003", ".001", "abs(ax-.024)") + ";" +
    "float b=length(vec2(p.x,(fract(e1*10.)-.5)/10.));c=mix(c,vec3(.20,.105,.045)*(.7+.6*k.w)*(1.-.8*step(b,.0028)),fr*" + S(".0112", ".0102", "b") + "*step(.035,e2));" +
    "float q=arm>.5?e1-.085:e1-.082;c=mix(c,c*.42+vec3(.012,.016,.008),step(0.,q)*step(q,.034)*step(.35,abs(fract(q/.034*1.5)-.5)*2.));" +
    "vec2 t=abs(vec2(ax-.090,e1-.155))-vec2(.040,.040);float d=max(t.x,t.y);c*=1.-.45*fr*" + S(".004", ".001", "abs(d)") + ";c*=1.-.25*fr*step(d,0.)*step(.028,t.y+.040)*step(0.,e1-.155);}" +
    "}else if(pt<1.5){" +
    // ---- παντελόνι
    "float w=w4*(.45+1.1*k.w);c=mix(c,(c*.6+l*vec3(.42,.42,.40))*1.75+.006,clamp(w,0.,1.)*.6*step(st,1.5)+clamp(w,0.,1.)*.4*step(1.5,st));" +
    "float out_=" + S(".35", ".6", "n.x*sign(p.x)") + ",se=abs(p.z+.006);" +
    "if(st>1.5&&st<2.5){c=mix(c,vec3(.12,.012,.014)*(.7+.6*k.w),out_*" + S(".0125", ".0110", "se") + ");}else if(st<1.5||st>3.5){c*=1.-.42*out_*" + S(".010", ".002", "se") + ";}" +
    "if(st<1.5)c=mix(c,vec3(.17,.10,.045),out_*" + S(".0028", ".001", "abs(se-.009)") + "*step(.4,fract(p.y*70.))*.7);" +
    "if(st>5.5)c*=.78+.30*" + S("-.5", ".6", "sin(atan(ax-.11,p.z)*46.)") + ";" +
    "float m=1.-" + S(".0", ".27", "e1+(k.z-.5)*.20") + ";c=mix(c,c*.42,m*.8);c=mix(c,vec3(.060,.040,.022)*(.55+k.w)," + S(".35", "1.", "m*(.45+k.w)") + "*.85);c*=1.-.4*" + S(".014", ".004", "abs(e1-.02)") + ";" +
    "}else if(pt<2.5){" +
    // ---- μπότες
    "c*=mix(vec3(.75,.72,.76),vec3(1.65,1.30,.98),k.y*.55+k.w*.45);c=mix(c,vec3(.125,.078,.045)*(.5+k.w)," + S(".5", ".9", "abs(n.z)") + "*(1.-" + S(".05", ".10", "e1") + ")*" + S(".3", ".75", "k.w") + "*.75);" +
    "if(st<1.5||st>3.5){float ln=" + S(".021", ".017", "abs(w4)") + "*step(.25,n.z*.8+n.y*.6)*" + S(".055", ".065", "e1") + "*step(.012,e2);c=mix(c,mix(vec3(.15,.105,.060),vec3(.012,.009,.008)," + S(".18", ".32", "abs(fract((e1+abs(w4)*.45)*52.)-.5)") + "),ln);}" +
    "float sl=1.-" + S(".020", ".022", "e1") + ";c=mix(c,vec3(.017,.016,.016),sl);c=mix(c,vec3(.22,.15,.08)," + S(".0032", ".0014", "abs(e1-.0255)") + "*step(.35,fract((p.z+w4)*85.))*.8);" +
    "float sn=(1.-" + S(".026", ".088", "e1+(k.z-.5)*.05") + ")*" + S(".42", ".66", "k.w*.7+k.y*.3") + "*(1.-sl);c=mix(c,vec3(.20,.205,.215),sn*.45);" +
    "}else if(pt<3.5){" +
    // ---- κρεμαστά: ποδιές, κουκούλες, κάπες, ρόμπες
    "float dk=st>2.5&&st<3.5?1.:0.;c=mix(c,(c*.72+l*.28)*1.3+vec3(.005)*dk," + S(".2", ".95", "n.y") + "*(.35+.65*k.z)*.6);" +
    "c=mix(c,c*vec3(.55,.42,.32)," + S(".56", ".74", "k.z*.7+k.w*.35") + "*mix(.75,.5,dk));c=mix(c,c*vec3(.62,.70,.66)," + S(".60", ".78", "k.y") + "*.6);" +
    "c=mix(c,vec3(.040,.029,.019)*(.4+k.w)*mix(1.,.62,dk),(1.-" + S(".14", ".62", "p.y+(k.z-.5)*.30") + ")*mix(.55,.5,dk));c*=1.+.22*" + S(".62", ".8", "k.w") + ";}\n";
  // μπαίνει σε ένα υλικό ρούχου: body το πρόγραμμα, att αν οι κορυφές έχουν και cut, defs τα #define του
  const inject = (m, tag, body, att, defs) => {
    const u = m.userData,
      f0 = m.onBeforeCompile;
    u.tone = tag;
    m.onBeforeCompile = (s, r) => {
      f0.call(m, s, r);
      const V = "varying vec4 vTo;varying vec3 vTp;varying vec3 vTn;" + (att ? "varying vec4 vCu;" : "") + "\n";
      s.vertexShader = "attribute vec4 tone;" + (att ? "attribute vec4 cut;" : "") + V + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvTo=tone;vTp=position;vTn=normal;" + (att ? "vCu=cut;" : ""));
      s.fragmentShader =
        (u.rd ? "#define RD\n" : "") + (defs || "") + V + PLAID +
        s.fragmentShader
          .replace("#include <color_fragment>", "#include <color_fragment>\nfloat toF=0.,toR=roughness;{vec3 p=vTp,n=normalize(vTn),c=diffuseColor.rgb;vec4 k=vTo;float F=0.,ro=toR;\n" + body + "\ndiffuseColor.rgb=max(c,vec3(0.));toF=F;toR=ro;}")
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor=toR;")
          // πάνω στο πανί δεν φαίνεται η πλέξη από κάτω
          .replace("#include <normal_fragment_maps>", "vec3 toN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,toN,toF*.8));");
    };
    m.customProgramCacheKey = () => "tone-" + u.tone;
    m.needsUpdate = true;
  };
  const wear = (on, T, st) => {
    for (const k in PART) {
      if (!on[k] || on[k].material.userData.tone) continue;
      const g = on[k].geometry;
      mark(g);
      if (!st) inject(on[k].material, k + T.key, PART[k](T.J, T));
      else {
        g.attributes.cut || g.setAttribute("cut", new THREE.BufferAttribute(cut(g, k, T), 4));
        inject(on[k].material, k + "-" + st, CROWD, true, "#define STYLE " + st + "\n#define PIECE_ " + PIECE[k] + "\n");
      }
    }
    return on;
  };
  // Για το ενωμένο σχήμα (CLOTH: merge): list [σχήμα, χρώμα, κομμάτι]. Δίνει τα tone και cut όλων στη σειρά.
  const join = (list, T, st) => {
    const n = list.reduce((s, q) => s + q[0].attributes.position.count, 0),
      A = new Float32Array(n * 4),
      B = new Float32Array(n * 4);
    let o = 0;
    list.forEach(([g, , part]) => {
      const k = part || "bib";
      mark(g);
      A.set(g.attributes.tone.array, o);
      B.set(cut(g, k, T), o);
      for (let i = 0; i < g.attributes.position.count; i++) B[o + i * 4] = PIECE[k] * 8 + (st || 0);
      o += g.attributes.position.count * 4;
    });
    return [A, B];
  };
  const crowd = (m) => (inject(m, "crowd", CROWD, true), m);

  // ---- Το κοράκι ----
  // Το μαύρο του κορακιού είναι πολλά χρώματα: πράσινη και μοβ γυαλάδα στα καλυπτήρια, μπλε στην πλάτη, καφέ-μαύρα φαγωμένα
  // φτερά πτήσης με ανοιχτή άκρη, γκρίζο ράμφος, σκονισμένα πόδια. Κάθε φτερό πάει από σκούρα ρίζα σε γυαλάδα και σε άκρη.
  const raven = (g) => {
    const P = g.attributes.position,
      C = g.attributes.color,
      G = g.attributes.aGlow,
      L = (h) => new THREE.Color(h).convertSRGBToLinear(),
      ROOT = L(0x0b0b10),
      SHEEN = [0x275c5a, 0x55418a, 0x35589a, 0x35705c, 0x654270].map(L),
      BROWN = [0x3a2a20, 0x2a211d].map(L),
      EDGE = [0x9c9aa6, 0xa58c68].map(L),
      BILL = [0x3a3a40, 0xa8a294].map(L),
      FOOT = [0x17130f, 0x453b33].map(L),
      c = new THREE.Color(),
      A = [0, 0.1, 0.01],
      feet = (g.userData.feet = new Uint8Array(P.count)); // ποιες κορυφές είναι πόδια: μόνο αυτές επιτρέπεται να ακουμπούν στον ώμο (tools/sim/pets-motion.js)
    let o = 0;
    g.userData.cut.forEach((n, i) => {
      const at = (j) => [P.getX(j), P.getY(j), P.getZ(j)],
        d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (G.getX(o) > 0.01) {
        // μάτι: κόκκινο με μαύρη κόρη (η κόρη είναι το πιο έξω σημείο)
        let far = 0;
        for (let j = o; j < o + n; j++) far = Math.max(far, Math.abs(P.getX(j)));
        for (let j = o; j < o + n; j++) {
          const k = Math.abs(P.getX(j)) > far - 0.0011 ? 0.02 : 1;
          G.setXYZ(j, 1.0 * k, 0.024 * k, 0.005 * k);
        }
      } else {
        const r0 = C.getX(o),
          z0 = C.getZ(o),
          grey = r0 > 0.05 && Math.abs(r0 - z0) < 0.03, // ράμφος
          foot = !grey && r0 > z0,
          small = n < 60; // φτερό: κώνος με λίγες πλευρές· αλλιώς σώμα ή κεφάλι
        if (foot) feet.fill(1, o, o + n);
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
            c.lerp(old ? EDGE[1] : EDGE[0], Math.pow(t, 2.2) * (old ? 0.68 : 0.42));
            if (p[2] > 0.045) c.lerp(EDGE[0], 0.16 * t); // λαιμός: πιο ανοιχτός, γκρι-μοβ
          } else {
            const q = n3(p[0] * 60 + 5, p[1] * 60, p[2] * 60);
            c.copy(ROOT).lerp(SHEEN[2], 0.04 + 0.2 * q).lerp(SHEEN[0], 0.3 * n3(p[0] * 45, p[1] * 45 + 9, p[2] * 45));
          }
          C.setXYZ(j, c.r, c.g, c.b);
        }
      }
      o += n;
    });
    return g;
  };
  // ---- Το κρανίο: κόκαλο σε ώχρα και γκρίζο, κάπνα στις ραφές, φλόγα από μπλε σε πράσινη άκρη ----
  const each = (g, f) => {
    const P = g.attributes.position;
    let o = 0;
    g.userData.cut.forEach((n, i) => {
      for (let j = o; j < o + n; j++) f(j, i, P.getX(j), P.getY(j), P.getZ(j), n);
      o += n;
    });
    return g;
  };
  const lin = (h) => new THREE.Color(h).convertSRGBToLinear(),
    c1 = new THREE.Color(),
    [OCHRE, ASH, SOOT, DEEP, TIP, HAIR, BAND, BELLY] = [0x86602f, 0x6c6e74, 0x2e2016, 0x1a2470, 0x2f9a62, 0x2a1b13, 0x6a4420, 0x34302e].map(lin);
  const bone = (g) => {
    const C = g.attributes.color,
      G = g.attributes.aGlow;
    return each(g, (j, i, x, y, z) => {
      if (C.getX(j) > 0.1) {
        c1.fromBufferAttribute(C, j).lerp(OCHRE, 0.75 * Math.max(0, n3(x * 26, y * 26, z * 26) * 1.7 - 0.55)).lerp(ASH, 0.8 * Math.max(0, n3(x * 19 + 7, y * 19, z * 19) * 1.7 - 0.7));
        c1.lerp(SOOT, 0.8 * Math.max(0, 1 - Math.abs(n3(x * 14, y * 14 + 3, z * 14) - 0.5) * 9) + Math.max(0, -y - 0.045) * 5); // ρωγμές, και σκούρο κάτω από τα δόντια
        C.setXYZ(j, c1.r, c1.g, c1.b);
      } else if (G.getZ(j) > 0.05 && z < 0.02) {
        c1.fromBufferAttribute(G, j);
        const k = Math.max(0, Math.min(1, (y - 0.02) / 0.24));
        k < 0.45 ? c1.lerp(DEEP, 0.55 * (1 - k / 0.45)) : c1.lerp(TIP, (k - 0.45) * 1.3);
        G.setXYZ(j, c1.r, c1.g, c1.b);
      }
    });
  };
  // ---- Η αράχνη: καφέ χνούδι, σκουριασμένοι δακτύλιοι στα πόδια, σχέδιο στην κοιλιά ----
  const spider = (g) => {
    const C = g.attributes.color,
      G = g.attributes.aGlow,
      N = g.attributes.normal,
      legs = !G.array.some((v) => v > 0.02);
    return each(g, (j, i, x, y, z) => {
      if (G.getX(j) > 0.02) return;
      const q = n3(x * 90, y * 90, z * 90),
        r = Math.hypot(x, z);
      c1.fromBufferAttribute(C, j).lerp(HAIR, 0.25 + 0.5 * q);
      if (legs) c1.lerp(BAND, y > 0.045 || r > 0.15 ? 0.5 : 0);
      else if (z < -0.02) c1.lerp(BAND, Math.max(0, Math.sin(z * 190 + Math.abs(x) * 120)) * (N.getY(j) > 0 ? 0.75 : 0)), c1.lerp(BELLY, N.getY(j) < -0.2 ? 0.7 : 0);
      else c1.lerp(BAND, Math.abs(x) < 0.008 ? 0.6 : 0);
      C.setXYZ(j, c1.r, c1.g, c1.b);
    });
  };
  const pet = (k, g) => (/^raven/.test(k) ? raven(g) : /^ghost/.test(k) ? bone(g) : /^spider/.test(k) ? spider(g) : g);
  return { wear, mark, cut, join, crowd, n3, pet };
})();
