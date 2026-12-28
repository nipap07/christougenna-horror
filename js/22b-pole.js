// Βόρειος Πόλος: μικρές αποφάσεις αντί για αγγαρεία.
//   Καταραμένο δώρο: από κοντά τρέμει, ψιθυρίζει και ανασαίνει κόκκινο. Όσο μένει στη θέση του, ο Στρατηγός
//   πηγαίνει προς τα εκεί κάθε φορά που μπαίνει. Πότε θα το πάρει, το διαλέγει ο παίκτης.
// Ο κύριος βρόχος (js/10-main-loop.js) ρωτά μόνο: POLE.lure() όταν μπει ο Στρατηγός, POLE.hold(dt) όσο γυρίζει μέσα.
const POLE = { to: -1, look: 0, at: [] };
(function () {
  const house = () => state === "play" && !INT.on && !PRI.on;

  // ---- Καταραμένα δώρα ----
  // Ο ψίθυρος: ανάσα που σχηματίζει συλλαβές χωρίς λέξη. Παίζει με τις φωνές των τεράτων (js/08b-voices.js).
  {
    const SR = VOICE.SR,
      n = (1.9 * SR) | 0,
      a = new Float32Array(n),
      SY = [0.05, 0.27, 0.43, 0.72, 0.9, 1.2, 1.36];
    let p = 0,
      q = 0,
      b = 0,
      top = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let e = 0,
        f = 1500;
      SY.forEach((s, k) => {
        const u = (t - s) / (0.13 + 0.05 * (k % 3));
        if (u > 0 && u < 1) (e = Math.sin(Math.PI * u) ** 1.5), (f = [1250, 2100, 1600, 2500][k % 4] - 500 * u);
      });
      const g = 2 * Math.sin((Math.PI * f) / SR);
      p += g * q;
      b = Math.random() * 2 - 1 - p - q * 0.35;
      q += g * b;
      a[i] = q * e;
      top = Math.max(top, Math.abs(a[i]));
    }
    for (let i = 0; i < n; i++) a[i] *= 0.8 / top;
    VOICE.B.whisper = { a, buf: null };
  }
  // μία κόκκινη λάμψη που ανασαίνει για το καθένα (δύο είναι πάντα τα καταραμένα)
  const breath = [0, 1].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff1408, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0 }));
    s.visible = false;
    scene.add(s);
    return s;
  });
  const NEAR = 7.5, // από εδώ αρχίζει να φαίνεται
    D = new THREE.Vector3();
  let t = 0,
    wh = 1;
  function signs(dt) {
    t += dt;
    wh -= dt;
    let k = 0;
    gifts.forEach((g, i) => {
      const d = CU[i] && g.visible && house() && PL.y < 2.5 ? Math.hypot(g.position.x - PL.x, g.position.z - PL.z) : 99,
        on = d < NEAR;
      POLE.at[i] = on;
      if (!on) {
        if (g.rotation.x || g.rotation.z) g.rotation.set(0, 0, 0);
        return;
      }
      if (!g.userData.loose) SPEED.free(g), (g.userData.loose = true);
      // τρέμει κατά κύματα: δύο δευτερόλεπτα ησυχία, ένα τρέμουλο που ανεβαίνει και σβήνει
      const c = (t * 0.42 + i * 0.37) % 1,
        e = c < 0.55 ? Math.sin((Math.PI * c) / 0.55) : 0,
        n = clamp((NEAR - d) / 2, 0, 1),
        s = breath[k++];
      g.rotation.set(Math.sin(t * 41) * 0.045 * e * n, 0, Math.sin(t * 33 + 1) * 0.06 * e * n);
      if (!s) return;
      D.subVectors(cam.position, g.position).normalize().multiplyScalar(1.3); // μπροστά από τα διπλανά κουτιά, όχι μέσα τους
      s.visible = true;
      s.position.set(g.position.x + D.x, 0.6 + 0.1 * e + D.y, g.position.z + D.z);
      s.scale.set(1.9 + 0.9 * e, 1.7 + 1.1 * e, 1);
      s.material.opacity = n * (0.35 + 0.6 * e);
      if (wh <= 0 && e > 0 && c < 0.12 && hush <= 0 && !TLK.on) {
        wh = 2.2;
        cam.getWorldDirection(D);
        const l = Math.hypot(D.x, D.z) || 1,
          side = ((g.position.x - PL.x) * -D.z + (g.position.z - PL.z) * D.x) / (l * Math.max(d, 0.5));
        VOICE.play("whisper", 0.08 + 0.3 * n * (1 - d / NEAR), clamp(side, -1, 1) * 0.8);
      }
    });
    for (; k < 2; k++) breath[k].visible = false;
  }

  // ---- Ο Στρατηγός πηγαίνει στο καταραμένο δώρο ----
  const spot = (i) => {
    const g = gifts[i].position,
      d = Math.hypot(g.x - TX, g.z - TZ);
    return new THREE.Vector3(TX + ((g.x - TX) / d) * 4.9, 0, TZ + ((g.z - TZ) / d) * 4.9);
  };
  const cursed = () => (TK.s > 11 ? [] : [0, 1, 2, 3, 4].filter((i) => CU[i] && gifts[i].visible));
  // μόλις μπει: true αν κάποιο δώρο τον τραβά (αν άκουσε κάτι, πάει πρώτα εκεί)
  POLE.lure = () => {
    const L = cursed();
    POLE.to = L.length ? L[Math.floor(Math.random() * L.length)] : -1;
    if (POLE.to >= 0) tm += 4;
    return POLE.to >= 0;
  };
  // Όσο είναι μέσα. 0: συνεχίζει κανονικά, 1: περπατά με δική μας εντολή, 2: στέκεται
  POLE.hold = (dt) => {
    if (POLE.look > 0) {
      POLE.look -= dt;
      const g = gifts[POLE.li].position;
      santa.rotation.y += ad(santa.rotation.y, Math.atan2(g.x - santa.position.x, g.z - santa.position.z)) * Math.min(1, dt * 4);
      if (AL || !gifts[POLE.li].visible) POLE.look = 0;
      return 2;
    }
    if (POLE.to < 0) return 0;
    if (!gifts[POLE.to].visible) {
      POLE.to = -1; // το πήρε ο παίκτης
      if (POLE.al === AL) AL = null;
      return 0;
    }
    if (!AL) AL = POLE.al = spot(POLE.to);
    if (AL !== POLE.al) return 0;
    if (Math.hypot(AL.x - santa.position.x, AL.z - santa.position.z) < 0.6) {
      AL = null;
      POLE.li = POLE.to;
      POLE.to = -1;
      POLE.look = 2.4;
      return 2;
    }
    return 0;
  };
  POLE.tick = (dt) => {
    if (state !== "play") return;
    signs(dt);
    if (st !== "in") POLE.to = -1, (POLE.look = 0);
  };
})();
