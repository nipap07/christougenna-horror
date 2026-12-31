const PL = player.position;
// Γραπτές οδηγίες της οθόνης έναρξης: φαίνονται μόνο με ?text στη διεύθυνση.
$("op").textContent =
  "Joystick on the left to move, drag on the right to turn the camera. Warning: intense jump scares, flashing lights and loud sounds.";

// ---- Κίνηση ----
// Μία κοινή είσοδος για όλους τους χώρους (σπίτι, αυλή, φυλακή, πίστες). Ο μοχλός δίνει συνεχείς τιμές: κάθε
// κατεύθυνση και κάθε ταχύτητα, από αργό βάδισμα ως τρέξιμο. Το πληκτρολόγιο δίνει 0 ή 1. Η ταχύτητα ανεβαίνει
// και πέφτει μέσα σε ένα δέκατο του δευτερολέπτου, ώστε ο ήρωας να μην ξεκινά και να μη σταματά απότομα.
const STICK = { on: false, x: 0, y: 0 }, // y: μπροστά θετικό, x: δεξιά θετικό, μήκος έως 1
  MOVE = { fw: 0, sd: 0, k: 0 };
// fw, sd: μοναδιαία κατεύθυνση ως προς την κάμερα (0, 0 όταν στέκεται) · k: ταχύτητα από 0 έως 1
function moveIn(dt) {
  let y = STICK.on ? STICK.y : (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0),
    x = STICK.on ? STICK.x : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  if (POW.hold) x = y = 0; // τρία δευτερόλεπτα, όσο ο Θάνατος σώζει τον παίκτη (js/34-powers.js)
  const l = Math.hypot(x, y),
    k = Math.min(1, l);
  MOVE.k += (k - MOVE.k) * Math.min(1, dt * (k > MOVE.k ? 13 : 19));
  if (l > 0.01) {
    MOVE.fw = y / l;
    MOVE.sd = x / l;
  } else if (MOVE.k < 0.08) MOVE.fw = MOVE.sd = MOVE.k = 0;
  return MOVE;
}
// Προς τα πίσω ο ήρωας πάει πιο αργά (3,2 αντί για 4,2), με ομαλό πέρασμα στις ενδιάμεσες κατευθύνσεις.
const runSpeed = (m) => (4.2 - Math.max(0, -m.fw - 0.5) * 2) * m.k * POW.pace(); // ιδιότητες: js/34-powers.js

// χειριστήρια αφής
if (TOUCH) {
  document.body.classList.add("touch");
  addEventListener("contextmenu", (e) => e.preventDefault());
  const jz = $("joy"),
    ring = $("jr"),
    kn = $("knob"),
    R = 50; // πόσο μακριά από το κέντρο φτάνει η «τέρμα» ταχύτητα
  let jid = null,
    jx = 0, // κέντρο του μοχλού σε αυτό το άγγιγμα
    jy_ = 0,
    hx = 0, // κέντρο του δαχτυλιδιού όταν ξεκουράζεται
    hy = 0;
  const seat = () => (ring.style.transform = jid === null ? "" : "translate(" + (jx - hx) + "px," + (jy_ - hy) + "px)");
  const upd = (e) => {
    let dx = cX(e) - jx,
      dy = cY(e) - jy_;
    const d = Math.hypot(dx, dy);
    if (d > R * 1.35) {
      // ο αντίχειρας ξέφυγε: ο μοχλός τον ακολουθεί, για να μη χάνεται ποτέ ο έλεγχος
      const p = d - R * 1.35;
      jx += (dx / d) * p;
      jy_ += (dy / d) * p;
      dx -= (dx / d) * p;
      dy -= (dy / d) * p;
      seat();
    }
    const m = Math.hypot(dx, dy),
      q = Math.min(1, m / R),
      v = q < 0.16 ? 0 : 0.3 + (0.7 * (q - 0.16)) / 0.84, // νεκρή ζώνη στο κέντρο, μετά ομαλά από βάδισμα σε τρέξιμο
      c = m > R ? R / m : 1;
    kn.style.transform = "translate(" + dx * c + "px," + dy * c + "px)";
    STICK.on = true;
    STICK.x = m ? (dx / m) * v : 0;
    STICK.y = m ? (-dy / m) * v : 0;
    jz.classList.toggle("run", v > 0.95);
    // όσα σημεία του κώδικα ρωτούν μόνο «πάει μπροστά;» συνεχίζουν να διαβάζουν τα πλήκτρα
    keys.KeyW = STICK.y > 0.3;
    keys.KeyS = STICK.y < -0.3;
    keys.KeyD = STICK.x > 0.3;
    keys.KeyA = STICK.x < -0.3;
  };
  jz.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (jid !== null) return;
    jid = e.pointerId;
    try {
      jz.setPointerCapture(jid);
    } catch (x) {}
    ring.style.transform = "";
    const r = bRect(ring),
      z = bRect(jz);
    hx = r.left + r.width / 2;
    hy = r.top + r.height / 2;
    // το δαχτυλίδι μένει ολόκληρο μέσα στην περιοχή του
    jx = Math.max(z.left + r.width / 2, cX(e));
    jy_ = Math.min(z.top + z.height - r.height / 2, cY(e));
    jz.classList.add("on");
    seat();
    upd(e);
  });
  jz.addEventListener("pointermove", (e) => {
    if (e.pointerId === jid) upd(e);
  });
  const jend = (e) => {
    if (e.pointerId !== jid) return;
    jid = null;
    STICK.on = false;
    STICK.x = STICK.y = 0;
    kn.style.transform = "";
    jz.classList.remove("on", "run");
    seat();
    keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = false;
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => jz.addEventListener(n, jend));
  const btn = (id, fn) => {
    const b = $(id);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      b.classList.add("on");
      fn();
    });
    const f = () => b.classList.remove("on");
    b.addEventListener("pointerup", f);
    b.addEventListener("pointercancel", f);
    b.addEventListener("pointerleave", f);
  };
  btn("bAtk", () => cv.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse" })));
  btn("bJmp", () => {
    if (POW.hold) return;
    if (state === "play" && climb && (cWall || cPipe)) {
      letGo();
      return;
    }
    if (state === "play" && !climb && vy === 0 && jy <= Math.max(supportH(), onR ? 0.9 : 0) + 0.01) {
      vy = crouchAmt > 0.5 ? 6 : 7.2;
      jy += 0.001;
    }
  });
  {
    const jb = $("bJmp");
    jb.addEventListener("pointerdown", () => {
      jh = !climb;
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) =>
      jb.addEventListener(n, () => {
        jh = false;
      }),
    );
  }
  btn("bCl", () => {
    if (state === "play") tryClimb();
  });
  btn("bFl", () => {
    if (state === "play") togTorch();
  });
  $("bCr").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    keys.KeyC = !keys.KeyC;
    $("bCr").classList.toggle("on", !!keys.KeyC);
  });
  let lk = null;
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") {
      lk = { id: e.pointerId, x: cX(e), y: cY(e) };
      touchLook = true;
    }
  });
  cv.addEventListener("pointermove", (e) => {
    if (!lk || e.pointerId !== lk.id) return;
    camYaw -= (cX(e) - lk.x) * 0.006;
    pitch = clamp(pitch + (lk.y - cY(e)) * 0.006, -1.1, 1);
    lk.x = cX(e);
    lk.y = cY(e);
  });
  ["pointerup", "pointercancel"].forEach((n) =>
    cv.addEventListener(n, (e) => {
      if (lk && e.pointerId === lk.id) {
        lk = null;
        touchLook = false;
      }
    }),
  );
}
