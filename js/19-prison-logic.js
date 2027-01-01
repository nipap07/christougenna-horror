const CEL = [
  {
    a: 24,
    b: 35,
    x: -1.7,
    z: -208,
    tx: -1,
    tz: -209,
    pr: 0,
    t: [
      ["PETER", "You came back, and with the key!"],
      ["PETER", "Thank you. The workshop workers never stopped believing in you."],
    ],
  },
  {
    a: 108,
    b: 119,
    x: 1.7,
    z: -204.5,
    tx: 1,
    tz: -205.5,
    pr: 1,
    t: [
      ["MARTA", "The door is open! I can hardly believe it."],
      ["MARTA", "I knew someone would find a way."],
    ],
  },
  {
    a: 84,
    b: 95,
    x: 1.7,
    z: -211.5,
    tx: 1,
    tz: -211,
    pr: 2,
    t: [
      ["TOBIAS", "I knew you would make it."],
      ["TOBIAS", "Stay close. And never look into the red eye."],
    ],
  },
  {
    a: 120,
    b: 131,
    x: 1.7,
    z: -201,
    tx: 0,
    tz: -201.8,
    pr: -1,
    t: [
      ["GENERAL", "Oh, my child... you did it. You really did it."],
      ["GENERAL", "Thank you. I am free at last."],
    ],
  },
];
const FIN = [
  ["GENERAL", "Thank you, child. You gave me back my hands."],
  [
    "GENERAL",
    "I heard everything in that factory. The robot has two hearts, the yellow eye and the red eye. Break both, and it falls asleep forever.",
  ],
  [
    "GENERAL",
    "The box stack will be lit tonight. If it reaches the top, every child will forget me.",
  ],
  ["PETER", "The workshop workers are waiting. We will help."],
  ["GENERAL", "Then let us go home. This is not over."],
];
function freeCell(c) {
  c.fr = true; // ανοίγει η πόρτα του (js/17-prison-build.js)
  PRI.nfree++;
  snd(700, 0.25, "sine", 0.2, 200);
  const p = c.pr >= 0 ? PRI.pr[c.pr] : null,
    s = Math.sign(c.x);
  // μόλις ανοίξει, βγαίνει περπατώντας από το άνοιγμα
  c.go = { g: p ? p.g : PRI.gs, pts: [[s * 2.9, c.z], [s * 1.35, c.z], [c.tx, c.tz]], ph: 0 };
  if (p) p.free = true;
  talk(c.t, () => {
    if (PRI.nfree >= 4) talk(FIN, () => endGame());
  });
}
// Όσοι ελευθερώθηκαν βγαίνουν από την πόρτα του κελιού τους. Αν ο παίκτης στέκεται μπροστά, κάνει στην άκρη.
function cellWalk(dt) {
  for (const c of CEL) {
    if (!c.go) continue;
    const q = PRI.cells.D.find((o) => o.s * c.x > 0 && Math.abs(o.z - c.z) < 0.1),
      w = c.go,
      g = w.g,
      P = g.position,
      s = q.s;
    q.way = 1;
    if (PL.x * s > 0.2 && PL.x * s < 1.7 && Math.abs(PL.z - c.z) < 0.8 && P.x * s > 1.2) PRI.cells.aside(q, dt);
    if (q.a < 0.98) continue;
    const t = w.pts[0],
      dx = t[0] - P.x,
      dz = t[1] - P.z,
      d = Math.hypot(dx, dz),
      m = 1.5 * dt;
    if (d <= m) {
      P.x = t[0];
      P.z = t[1];
      w.pts.shift();
    } else if (Math.hypot(PL.x - P.x - (dx / d) * 0.3, PL.z - P.z - (dz / d) * 0.3) > 0.62) {
      P.x += (dx / d) * m;
      P.z += (dz / d) * m;
      g.rotation.y += ad(g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
      w.ph += dt * 8;
      walk(g, w.ph, 0.8);
    } else {
      walk(g, w.ph, 0);
      if (w.pts.length === 1 && (w.wait = (w.wait || 0) + dt) > 1) w.pts.shift(); // βγήκε, και ο παίκτης στέκεται εκεί που πήγαινε
    }
    if (!w.pts.length) {
      walk(g, 0, 0);
      g.rotation.y = Math.atan2(PL.x - P.x, PL.z - P.z);
      c.go = null;
      q.way = 0;
    }
  }
}
// Κελιά και κρατούμενοι όπως στην αρχή του κεφαλαίου, ή όλα ανοιχτά και άδεια (τελευταία νύχτα)
function cellsReset(open) {
  CEL.forEach((c) => {
    const p = c.pr >= 0 ? PRI.pr[c.pr] : null,
      g = p ? p.g : PRI.gs;
    c.fr = !!open;
    c.go = null;
    if (p) p.free = !!open;
    g.visible = !open;
    g.position.set(p ? p.x : 3.5, 0, p ? p.z : -201);
    g.rotation.y = c.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    walk(g, 0, 0);
  });
  PRI.cells.D.forEach((q) => (q.way = 0));
  PRI.cells.sync(true);
}
PRI.kp = false;
PRI.mbGot = false;
PRI.mbOn = false;
PRI.mbT = 0;
const KPD = [0, 0, 0];
// Ο κωδικός αλλάζει σε κάθε παιχνίδι: αλλιώς όποιος τον ήξερε προσπερνούσε το εργοστάσιο και το αναρρωτήριο.
const CODE = [
  [-4, 0.012, -162.5, "FIRST", "(Warden's memo. Burn after reading.)"],
  [-6, 0.905, -181, "SECOND", "(Do not leave this on the table again.)"],
  [-21.3, 0.625, -185.5, "THIRD", "(For the warden's eyes only.)"],
].map((q) => {
  addNote(q[0], q[1], q[2], "");
  return { n: PRI.pn[PRI.pn.length - 1], i: PRI.pn.length - 1, at: q[3], end: q[4] };
});
function newCode() {
  PRI.code = CODE.map((c) => {
    const d = 1 + Math.floor(Math.random() * 9);
    c.n.tx = "SAFE CODE, " + c.at + " NUMBER: " + d + ". " + c.end;
    if (typeof GUIDE !== "undefined") GUIDE.seen[c.i] = 0; // καινούργιος αριθμός: το σημείωμα είναι ξανά αδιάβαστο
    return d;
  }).join("");
  KPD.fill(0);
}
newCode();
function kpR() {
  document.querySelectorAll("#kp .kn").forEach((e, i) => {
    e.textContent = KPD[i];
  });
}
function openKp() {
  PRI.kp = true;
  $("kp").style.display = "flex";
  kpR();
}
document.querySelectorAll("#kp [data-s]").forEach((b) => {
  b.onclick = () => {
    const i = +b.dataset.d;
    KPD[i] = (KPD[i] + +b.dataset.s + 10) % 10;
    kpR();
    snd(500, 0.04, "square", 0.1, 0);
  };
});
$("kpC").onclick = () => {
  PRI.kp = false;
  $("kp").style.display = "none";
};
$("kpO").onclick = () => {
  if (KPD.join("") === PRI.code) {
    PRI.kp = false;
    $("kp").style.display = "none";
    PRI.mbGot = true;
    snd(900, 0.2, "sine", 0.25, 300);
    say("The safe opens. Inside is an old music box! The guards freeze when it plays.", 5500);
  } else {
    snd(120, 0.3, "square", 0.25, -20);
    say("Wrong code.", 2000);
  }
};
function mbPlay() {
  const N = [659, 622, 659, 622, 659, 494, 587, 523, 440];
  let i = 0;
  (function nx() {
    if (!PRI.mbOn) return;
    snd(N[i % N.length], 0.35, "sine", 0.18, 0);
    i++;
    later(nx, i % 9 === 0 ? 900 : 380);
  })();
}
function prMb(dt) {
  if (PRI.mbOn) {
    PRI.mbT -= dt;
    if (PRI.mbT <= 0) {
      PRI.mbOn = false;
      say("The music stops. The guards wake up!", 3500);
    }
  }
}
function gdot(g, d) {
  return (
    ((PL.x - g.position.x) * Math.sin(g.rotation.y) +
      (PL.z - g.position.z) * Math.cos(g.rotation.y)) /
    (d || 1)
  );
}
function bendBar() {
  if (PRI.g.some((f) => f.g.visible && Math.abs(f.g.position.z + 201) < 7)) {
    say("Too loud! A guard is close. Wait until it walks away.", 3000);
    return;
  }
  PRI.bb++;
  snd(120, 0.5, "sawtooth", 0.3, -40);
  noise(0.4, 0.5);
  if (PRI.bb < 2) POLE.crack(); // ο θόρυβος φέρνει αμέσως την επιθεώρηση (js/22b-pole.js)
  if (PRI.bb < 2) say("Crack! The first bar bends. One more.", 3500);
  else {
    PRI.free = true;
    say(
      "The second bar gives way. You can squeeze through. Take the key from the guard's back. You will need it later.",
      5000,
    );
  }
}
function keyNear() {
  const kg = PRI.g[0];
  if (PRI.key || !kg || !kg.g.visible) return false;
  const d = Math.hypot(PL.x - kg.g.position.x, PL.z - kg.g.position.z);
  return d < 1.9 && gdot(kg.g, d) < -0.4;
}
function endGame() {
  PRI.done = true;
  snd(90, 1.5, "sawtooth", 0.3, -30);
  say("The prison is empty at last...", 3000);
  later(() => {
    const f = $("fade");
    f.style.opacity = 1;
    later(() => {
      startHome();
      setTimeout(() => {
        f.style.opacity = 0;
      }, 400);
    }, 1000);
  }, 1500);
}
function prGrab() {
  if ((TLK.on && !(PRI.gtk && !PRI.free)) || PRI.done || PRI.vph === 1 || PRI.vph === 2 || PRI.vph === 5) return;
  if (!PRI.free) {
    const nb = Math.hypot(PL.x + 2.3, PL.z + 201) < 1.7;
    if (!PRI.hold) {
      if (Math.hypot(PL.x - PRI.tp[0], PL.z - PRI.tp[1]) < 2.2) {
        PRI.hold = true;
        PRI.tool.visible = false;
        PRH.visible = true;
        snd(300, 0.12, "square", 0.2, 100);
        say("You grab the iron rod.", 3000);
      } else if (nb)
        say("You need something strong to break these bars. Look around your cell.", 3000);
      return;
    }
    if (nb) {
      bendBar();
    }
    return;
  }
  if (PRI.fac && !PRI.lever && Math.hypot(PL.x, PL.z + 131.9) < 2.7) {
    pullLever();
    return;
  }
  if (!PRI.fac && PRI.key) {
    for (const c of CEL)
      if (!c.fr && Math.hypot(PL.x - c.x, PL.z - c.z) < 2.3) {
        if (!PRI.lever)
          say(
            "The key fits, but a whisper warns you: 'Not yet, child. See what lies behind the iron door first.'",
            4500,
          );
        else if (!PRI.mbGot)
          say(
            "The guards would catch you. The General mentioned a music box in the warden's safe...",
            4500,
          );
        else if (!PRI.mbOn) {
          PRI.mbOn = true;
          PRI.mbT = 45;
          mbPlay();
          say("You wind the music box. The guards freeze! Free everyone, quickly!", 4500);
        } else freeCell(c);
        return;
      }
  }
  if (!PRI.fac && !PRI.mbGot && Math.hypot(PL.x - 21, PL.z + 188.8) < 2.4) {
    if (!PRI.lever) say("The safe is locked tight.", 2500);
    else openKp();
    return;
  }
  if (keyNear()) {
    PRI.key = true;
    PRI.g[0].key.visible = false;
    snd(900, 0.15, "sine", 0.2, 300);
    say("You silently grab the key. Keep it safe. You will need it later.", 4500);
  }
}
function prE() {
  if (PRI.vph > 0 || PRI.done) return;
  if (!PRI.free) {
    prGrab();
    return;
  }
  if (
    keyNear() ||
    (PRI.fac && !PRI.lever && Math.hypot(PL.x, PL.z + 131.9) < 2.7) ||
    (!PRI.fac && PRI.key && CEL.some((c) => !c.fr && Math.hypot(PL.x - c.x, PL.z - c.z) < 2.3)) ||
    (!PRI.fac && !PRI.mbGot && Math.hypot(PL.x - 21, PL.z + 188.8) < 2.4)
  ) {
    prGrab();
    return;
  }
  for (const p of PRI.pr)
    if (!p.free && Math.hypot(PL.x - p.x, PL.z - p.z) < 3) {
      talk(p.t);
      return;
    }
  if (Math.hypot(PL.x - 21, PL.z + 188.8) < 2.2) say("The safe is locked tight.", 2500);
}
function prHint() {
  if (msgT > 0 || PRI.vph !== 0 || TLK.on || PRI.done) return;
  if (!PRI.free) {
    const G = TOUCH ? "Tap Grab" : "Click";
    if (!PRI.hold && Math.hypot(PL.x - PRI.tp[0], PL.z - PRI.tp[1]) < 2.2)
      say(G + " to grab the iron rod", 1200);
    else if (PRI.hold && PRI.hint && Math.hypot(PL.x + 2.3, PL.z + 201) < 1.7)
      say(G + " to break a bar (" + PRI.bb + "/2)", 1200);
  } else if (PRI.fac && !PRI.lever && Math.hypot(PL.x, PL.z + 131.9) < 2.7)
    say((TOUCH ? "Tap Grab" : "Click") + " to pull the lever", 1200);
  else if (
    !PRI.fac &&
    PRI.key &&
    PRI.lever &&
    CEL.some((c) => !c.fr && Math.hypot(PL.x - c.x, PL.z - c.z) < 2.3)
  )
    say(
      (TOUCH ? "Tap Grab" : "Click") +
        (PRI.mbOn
          ? " to unlock the cell"
          : PRI.mbGot
            ? " to wind the music box"
            : " to try the lock"),
      1200,
    );
  else if (PRI.lever && !PRI.mbGot && Math.hypot(PL.x - 21, PL.z + 188.8) < 2.4)
    say((TOUCH ? "Tap Grab" : "Click") + " to open the safe", 1200);
  else if (keyNear()) say((TOUCH ? "Tap Grab" : "Click") + " to grab the key", 1200);
  else if (PRI.pr.some((p) => !p.free && Math.hypot(PL.x - p.x, PL.z - p.z) < 3)) say("Press E to talk", 1200);
  else if (!PRI.key && Math.hypot(PL.x, PL.z + 171.6) < 3.2)
    say("Take the key from the guard first. You will need it later.", 1500);
}
function prSanta(dt) {
  if (PRI.key && !PRI.fac && PL.z > -170.4 && PL.z < -165 && Math.abs(PL.x) < 1.5) enterFactory();
  if (PRI.fac && PL.z < -170.9) leaveFactory();
  if (PRI.done) return;
  const near = (d) => PRI.g.some((f) => Math.abs(f.g.position.z + 201) < d);
  if (PRI.gtk) {
    if (near(4.5)) {
      PRI.gsL = PRI.gb + TLK.i;
      TLK.on = false;
      $("idlg").style.display = "none";
      PRI.gtk = false;
      PRI.gt = 3;
      say("Shh! A guard is coming...", 2500);
      shh();
    }
    return;
  }
  if (PRI.vph !== 0 || TLK.on || PRI.gsI >= GS.length || (PRI.gsI === 4 && !PRI.lever)) return;
  PRI.gt -= dt;
  if (PRI.gt <= 0 && !near(6.5) && Math.hypot(PL.x - 3.8, PL.z + 201) < 9) {
    PRI.gtk = true;
    PRI.gb = PRI.gsL;
    talk(GS[PRI.gsI].slice(PRI.gsL), () => {
      PRI.gtk = false;
      PRI.gsI++;
      PRI.gsL = 0;
      PRI.gt = 4;
      if (PRI.gsI === 3) PRI.hint = true;
    });
  }
}
function prNotes() {
  let pn = -1;
  if (!TLK.on && PRI.vph !== 1 && PRI.vph !== 5 && PRI.vph !== 7)
    PRI.pn.forEach((q, i) => {
      const r = i === PRI.pc || !GUIDE.seen[i] ? 2.2 : 1.25; // διαβασμένο: ανοίγει ξανά μόνο από κοντά
      if (pn < 0 && Math.hypot(PL.x - q.x, PL.z - q.z) < r && Math.abs(PL.y) < 2.5) pn = i;
    });
  if (pn === PRI.pc) return;
  PRI.pc = pn;
  const el = $("note");
  if (pn < 0) {
    el.style.display = "none";
    el.style.pointerEvents = "none";
    el.onclick = null;
  } else {
    el.innerHTML =
      "<small>Note " +
      (pn + 1) +
      " of " +
      PRI.pn.length +
      "</small><p>" +
      PRI.pn[pn].tx +
      "</p><small style='margin-top:12px;margin-bottom:0'>" +
      (TOUCH ? "Tap" : "Click") +
      " the note to close it</small>";
    el.style.display = "block";
    el.style.pointerEvents = "auto";
    el.style.cursor = "pointer";
    el.onclick = () => {
      el.style.display = "none";
      el.style.pointerEvents = "none";
      el.onclick = null;
    };
  }
}
{
  const HP = 5.2,
    wall = 0x3a3530,
    fl = 0x241c16,
    std2 = PROPS.std,
    ob = (x, z, a, b, h) => PRI.ob.push([x, z, a, b, h]);
  ob(-4.72, -201, 0.45, 0.95, 0.42);
  CEL.forEach((c) => ob(Math.sign(c.x) * 4.72, c.z, 0.45, 0.95, 0.42)); // τα ράντζα στα κελιά που ανοίγουν
  ob(4.85, -199.68, 0.17, 0.17, 0.34); // κουβάς
  skin(box(28.3, 0.3, 22.4, fl, 0, -0.15, -181.7), "pFloor");
  skin(box(28.3, 0.3, 22.4, 0x14100c, 0, HP + 0.15, -181.7), "pCeil");
  skin(box(12.35, HP, 0.3, wall, -7.975, HP / 2, -192.8), "pWall");
  skin(box(12.35, HP, 0.3, wall, 7.975, HP / 2, -192.8), "pWall");
  skin(box(3.6, HP - 2.8, 0.3, wall, 0, 2.8 + (HP - 2.8) / 2, -192.8), "pWall");
  skin(box(28.3, HP, 0.3, wall, 0, HP / 2, -170.5), "pWall");
  [-14, 14].forEach((x) => {
    skin(box(0.3, HP, 6.8, wall, x, HP / 2, -189.4), "pWall");
    skin(box(0.3, HP, 12.5, wall, x, HP / 2, -176.75), "pWall");
    skin(box(0.3, HP - 2.6, 3, wall, x, 2.6 + (HP - 2.6) / 2, -184.5), "pWall");
  });
  [-1, 1].forEach((s) => {
    const cx = s * 18.1;
    skin(box(7.9, 0.3, 12.4, fl, cx, -0.15, -184.9), "pFloor");
    skin(box(7.9, 0.3, 12.4, 0x14100c, cx, HP + 0.15, -184.9), "pCeil");
    skin(box(0.3, HP, 12.6, wall, s * 22, HP / 2, -184.9), "pWall");
    skin(box(8.2, HP, 0.3, wall, cx, HP / 2, -191.15), "pWall");
    skin(box(8.2, HP, 0.3, wall, cx, HP / 2, -178.85), "pWall");
  });
  const MT = KIT.mats(),
    lampAt = (x, z, col, k, dist, fl) => {
      WORKS.lamp(scene, x, 3.7, z, HP);
      const sp = WORKS.spr(col === 0xffa860 ? 0xffa030 : col, 2.3, 0.85, true);
      sp.position.set(x, 3.68, z);
      scene.add(sp);
      WORKS.light("pr", sp, col, k, dist, fl);
    };
  // τραπεζαρία των φρουρών: τραπέζι, δύο πάγκοι, τενεκεδένια πιάτα
  table(3.4, 0.9, 1.4, -6, 0, -181);
  WORKS.bench(scene, -6, -179.8, 3.4);
  WORKS.bench(scene, -6, -182.2, 3.4);
  ob(-6, -181, 1.7, 0.7, 0.9);
  ob(-6, -179.8, 1.7, 0.25, 0.5);
  ob(-6, -182.2, 1.7, 0.25, 0.5);
  [[-7.2, -180.7], [-6.9, -181.4], [-5, -180.75], [-4.8, -181.35]].forEach((q, i) => {
    PROPS.put(scene, PROPS.lathe([[0, 0], [0.09, 0], [0.12, 0.022], [0.112, 0.024], [0.086, 0.008], [0, 0.008]], 20), PROPS.STEEL, q[0], 0.9, q[1]);
    PROPS.put(scene, PROPS.lathe([[0, 0], [0.036, 0], [0.04, 0.09], [0.035, 0.09], [0.032, 0.01], [0, 0.01]], 16), PROPS.STEEL, q[0] + 0.2, i === 2 ? 0.94 : 0.9, q[1] + 0.06, i === 2 ? Math.PI / 2 : 0, 0, 0.4);
  });
  candle(-5.35, 0.9, -181.1, 0.14);
  // πάγκος φρουράς με το ημερολόγιο
  table(3, 0.9, 1.2, -6, 0, -174.6);
  candle(-6.9, 0.9, -174.5, 0.2);
  WORKS.stool(scene, -6, -173.5, 0.55);
  ob(-6, -173.5, 0.22, 0.22, 0.55);
  ob(-6, -174.6, 1.5, 0.6, 0.9);
  [-176, -174.8, -173.6].forEach((z, i) => {
    WORKS.locker(scene, -13.5, z, Math.PI / 2, i === 1);
    ob(-13.5, z, 0.3, 0.55, 2.2);
  });
  KIT.crate(scene, 1.1, 1, 1.1, MT.wood, 11, 0.5, -174.5);
  KIT.crate(scene, 1.1, 1, 1.1, MT.wood, 12.3, 0.5, -174.5);
  KIT.crate(scene, 1.1, 1, 1.1, MT.wood, 11.6, 1.5, -174.5);
  ob(11, -174.5, 0.55, 0.55, 1);
  ob(12.3, -174.5, 0.55, 0.55, 1);
  ob(11.6, -174.5, 0.55, 0.55, 2);
  [
    [7, -173.8],
    [8.2, -173.6],
    [7.6, -172.6],
  ].forEach((q) => {
    KIT.barrel(scene, q[0], q[1], 0.45, 1);
    ob(q[0], q[1], 0.45, 0.45, 1);
  });
  // πέρασμα προς το εργοστάσιο: σιδερένια κάσα με ρίγες, και πινακίδα «μόνο φρουροί»
  {
    const d = new THREE.Mesh(
      new THREE.BoxGeometry(3, 3.4, 0.3),
      new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }),
    );
    d.position.set(0, 1.7, -170.6);
    scene.add(d);
  }
  [-1.6, 1.6].forEach((x) => {
    PROPS.bx(scene, 0.24, 3.6, 0.36, MT.iron, x, 1.8, -170.62);
    boxUV(PROPS.bx(scene, 0.25, 1.1, 0.012, WORKS.hazard, x, 0.75, -170.806), 0.5);
    for (let y = 0.35; y < 3.5; y += 0.45) PROPS.put(scene, new THREE.SphereGeometry(0.022, 8, 6), PROPS.STEEL, x - Math.sign(x) * 0.07, y, -170.805);
  });
  PROPS.bx(scene, 3.44, 0.26, 0.36, MT.iron, 0, 3.5, -170.62);
  {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.56),
      new THREE.MeshBasicMaterial({ map: WORKS.signTex(["💂", "✋"], { w: 190, h: 64, bg: "#3a1010" }), side: THREE.DoubleSide, fog: false }),
    );
    m.position.set(0, 3.98, -170.7);
    scene.add(m);
    const back = PROPS.bx(scene, 1.78, 0.64, 0.05, MT.iron, 0, 3.98, -170.665);
    back.castShadow = false;
    m.rotation.y = Math.PI;
    m.position.z = -170.705;
  }
  [
    [-8, -186],
    [8, -186],
    [-8, -175],
    [8, -176],
    [0, -181],
  ].forEach((q, i) => lampAt(q[0], q[1], 0xffa860, 1.45, 11, i === 3 ? 0.25 : 0));
  lampAt(-18, -185, 0xa4d0ac, 1, 9.5, 0.45); // αναρρωτήριο: άρρωστο πρασινωπό φως που τρεμοπαίζει
  lampAt(18, -185, 0xffae70, 0.95, 9.5); // γραφείο: ζεστό φως
  // αλυσίδες από το ταβάνι
  [
    [-10, -188],
    [10, -182],
    [3, -174],
    [-3, -190],
  ].forEach((q, i) => WORKS.chain(scene, q[0], HP - 0.1, q[1], 44 + i * 6, i * 0.7));
  [
    [1, -12.6, -190.2],
    [3, 12.6, -190.2],
    [2, -12.6, -172],
    [5, 12.6, -172],
  ].forEach((q) => {
    const f = HALL.mk(q[0], q[1], q[2]);
    f.g.rotation.y = q[1] < 0 ? Math.PI / 2 : -Math.PI / 2;
    ob(q[1], q[2], 0.5, 0.5, 9);
    PRI.st.push({
      f,
      o: PRI.ob[PRI.ob.length - 1],
      z0: q[2],
      x0: q[1],
      d: 1,
      lo: q[2] < -180 ? q[2] : q[2] - 4.5,
      hi: q[2] < -180 ? q[2] + 4.5 : q[2],
    });
  });
  // αναρρωτήριο: τρία κρεβάτια με ιμάντες, οροί, ντουλάπι φαρμάκων, κηλίδες υγρασίας
  [-188.5, -185.5, -182.5].forEach((z, i) => {
    WORKS.ward(scene, -20.98, z, Math.PI / 2 + (i === 1 ? 0.06 : 0), i !== 1);
    ob(-21.0, z, 1.0, 0.48, 0.6);
  });
  WORKS.medicine(scene, -21.6, -180.0, Math.PI / 2);
  ob(-21.6, -180.0, 0.25, 0.8, 1.8);
  table(2, 0.8, 1, -17.5, 0, -189.2);
  WORKS.stool(scene, -17.3, -188.1, 0.5);
  ob(-17.3, -188.1, 0.22, 0.22, 0.5);
  ob(-17.5, -189.2, 1, 0.5, 0.8);
  [
    [-17, -184, 0.62],
    [-19, -182.5, 0.5],
    [-16, -187, 0.7],
  ].forEach((q) => stain(q[0], q[1], q[2]));
  // γραφείο του διευθυντή: γραφείο με λάμπα, καρέκλα, βιβλιοθήκη, χρηματοκιβώτιο, αρχειοθήκη
  table(3.2, 0.9, 1.4, 18, 0, -186);
  ob(18, -186, 1.6, 0.7, 0.9);
  chair(18, -187.5, 0.12, 0);
  ob(18, -187.6, 0.5, 0.5, 0.5);
  {
    const l = new THREE.Group();
    l.position.set(19.2, 0.9, -186.2);
    scene.add(l);
    PROPS.put(l, PROPS.lathe([[0, 0], [0.1, 0], [0.1, 0.02], [0.03, 0.035], [0.014, 0.06], [0.014, 0.34]], 18), CANDLE.brass);
    const h = PROPS.put(l, new THREE.CylinderGeometry(0.075, 0.075, 0.3, 18, 1, false, 0, Math.PI), std2(0x1d4a34, 0.25), 0, 0.35, 0, 0, 0, Math.PI / 2);
    h.material.side = THREE.DoubleSide;
    PROPS.put(l, new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10), MT.bulb, 0, 0.335, 0, 0, 0, Math.PI / 2).castShadow = false;
    const sp = WORKS.spr(0xffc070, 1.1, 0.6, true);
    sp.position.set(0, 0.28, 0);
    l.add(sp);
  }
  [[17.2, 0.3], [17.45, -0.2], [18.9, 0.5]].forEach((q, i) => PROPS.put(scene, NT.sheet.geo, NT.sheet.mat, q[0], 0.905 + i * 0.002, -185.8 - i * 0.12, -Math.PI / 2, 0, q[1]));
  {
    const sh = new THREE.Group();
    sh.position.set(21.62, 1.15, -182);
    sh.rotation.y = -Math.PI / 2;
    scene.add(sh);
    PROPS.bx(sh, 3, 2.3, 0.46, woodM);
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.14), new THREE.MeshLambertMaterial({ map: BT }));
    bk.position.z = 0.236;
    sh.add(bk);
    useModel(sh, "bookshelf.glb", [3, 2.3, 0.46], { base: -1.15, fit: "stretch", keep: [bk], done: () => (bk.position.z = -0.14) });
  }
  ob(21.6, -182, 0.25, 1.5, 2.2);
  WORKS.safe(scene, 21, -188.8, -Math.PI / 2);
  ob(21, -188.8, 0.6, 0.6, 1.2);
  WORKS.cabinet(scene, 14.72, -180, Math.PI / 2);
  ob(14.72, -180, 0.44, 0.45, 1.5);
  [-1, 1].forEach((s) => ob(s * 2, -193.05, 0.16, 0.28, 9)); // οι άκρες του τοίχου στο τέλος του διαδρόμου των κελιών
  const pn = addNote;
  pn(
    1.3,
    0.012,
    -213,
    "I drew the lamp for the top of the stack again. The thing in his suit smiled once. Then its red eye lit up and it stopped. — Marta",
  );
  pn(
    -1.3,
    0.012,
    -195.5,
    "Do not trust the guards. They never obeyed the General. They obey the Imposter. — Tobias",
  );
  pn(
    -6,
    0.905,
    -174.6,
    "GUARD LOG, night 41. Prisoner 7 sleeps in cell 5. The Imposter wants the new one kept alive. Believers are rare. Do not frighten them more than needed.",
  );
  pn(
    -17.5,
    0.805,
    -189.2,
    "INFIRMARY. The workers here do not get sick. They fade. The machine drinks what they believe in, a little more each night.",
  );
  pn(
    18,
    0.905,
    -186.1,
    "The stack will be lit on the night of the parade. The Imposter must reach the top before the lamp ignites. It was built in the attic, piece by piece.",
  );
  pn(
    1.4,
    0.012,
    -172.2,
    "Scratched into the door: DO NOT GO IN WITHOUT THE GUARD'S KEY. TAKE IT WHEN IT TURNS ITS BACK.",
  );
  {
    const tl = new THREE.Group(),
      r = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 8), E(0x7a8088));
    r.rotation.z = Math.PI / 2;
    r.rotation.y = 0.5;
    r.position.y = 0.06;
    tl.add(r);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: GLOW,
        color: 0xcfe0ff,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.7,
      }),
    );
    sp.position.y = 0.3;
    sp.scale.set(1.1, 1.1, 1);
    tl.add(sp);
    tl.position.set(-3.1, 0, -202.2);
    scene.add(tl);
    PRI.tool = tl;
    PRI.tp = [-3.1, -202.2];
    PRI.hold = false;
  }
  const pri = (x, z, coat, ry, t) => {
    const g = person({
      coat,
      pants: 0x4a3a5a,
      skin: 0xe3c9a8,
      boots: 0x2a1c12,
      glove: 0x2a1c12,
      hair: 0x6a3a1a,
      elf: 1,
      s: 0.66,
      who: t[0][0].toLowerCase(),
    });
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    walk(g, 0, 0);
    PRI.pr.push({ x, z, t, g });
  };
  pri(-3.8, -208, 0x3a8fd0, Math.PI / 2, [
    ["PETER", "You... you are not a guard. Are you the one who read my message?"],
    ["PETER", "I cannot open this door either. Be careful. The guards never sleep."],
  ]);
  pri(3.8, -204.5, 0xd03a6a, -Math.PI / 2, [
    ["MARTA", "Shh! Quietly. The guards hear everything."],
    [
      "MARTA",
      "The real General used to bring us cocoa on winter evenings. The thing walking these halls only counts us.",
    ],
  ]);
  {
    const gs = person({
      coat: 0x3f4d2e,
      pants: 0x2f3a25,
      skin: 0xe3b896,
      boots: 0x1a1a1a,
      glove: 0xeeeeee,
      hair: 0xeeeeee,
      trim: 0xd4af37,
      gen: 1,
      belt: 1,
      s: 1.55,
      fat: 1.4,
    });
    gs.position.set(3.5, 0, -201);
    gs.rotation.y = -Math.PI / 2;
    walk(gs, 0, 0);
    PRI.gs = gs;
    const up = gs.userData.up,
      wm = E(0xf0f0f0),
      a = (r, x, y, z, sx, sy, sz) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), wm);
        m.position.set(x, y, z);
        m.scale.set(sx, sy, sz);
        up.add(m);
      };
    a(0.12, 0, 1.62, 0.09, 1, 1.2, 0.8);
    a(0.08, 0, 1.7, 0.13, 1.6, 0.4, 0.6);
  }
  pri(3.8, -211.5, 0x3ad06a, -Math.PI / 2, [
    ["TOBIAS", "Do not look into the red eye. It sees you better than the yellow one does."],
    [
      "TOBIAS",
      "There is a sealed door at the end of the hall. The guards walk the corridor, never the hall. Remember that.",
    ],
  ]);
}
function ambStep(dt) {
  if (!AMB.on) return;
  AMB.t += dt;
  seen = 0;
  const f = santa;
  if (AMB.ph === 0) {
    if (AMB.t > 1.6) {
      AMB.ph = 1;
      cam.getWorldDirection(V3);
      const l = Math.hypot(V3.x, V3.z) || 1,
        fx = V3.x / l,
        fz = V3.z / l,
        sd = Math.random() < 0.5 ? 1 : -1;
      f.position.set(
        clamp(PL.x + fx * 9 - fz * sd * 7, -13, 13),
        0,
        clamp(PL.z + fz * 9 + fx * sd * 7, ZN + 2, 7),
      );
      f.visible = true;
      st = "cut";
      snd(70, 0.6, "sawtooth", 0.5, -30);
      noise(0.4, 0.5);
    }
  } else if (AMB.ph === 1) {
    const dx = PL.x - f.position.x,
      dz = PL.z - f.position.z,
      d = Math.hypot(dx, dz) || 1;
    f.position.x += (dx / d) * 13 * dt;
    f.position.z += (dz / d) * 13 * dt;
    f.rotation.y = Math.atan2(dx, dz);
    walk(f, AMB.t * 14, 1);
    if (d < 2) {
      AMB.ph = 2;
      if (!CAUGHT.show(startPrison, f)) scare(true, startPrison); // ο ίδιος ο Στρατηγός (js/21b-caught.js)
    }
  }
}
const PV = [
  [
    ["IMPOSTER", "SCANNING... PRISONER 7."],
    ["IMPOSTER", "BELIEF LEVEL: ACCEPTABLE. KEEP ALIVE."],
  ],
  [
    ["IMPOSTER", "CHRISTMAS EVE PROTOCOL: 71 PERCENT COMPLETE."],
    ["IMPOSTER", "THE STACK WILL BE LIT. THE CHILDREN WILL FORGET."],
  ],
  [
    ["IMPOSTER", "WHY DO YOU WATCH THE OTHER CELL? ...ERROR."],
    ["IMPOSTER", "NO ONE LEAVES. EVERYONE FORGETS."],
  ],
  [
    ["IMPOSTER", "INSPECTION COMPLETE. NO ANOMALIES."],
    ["IMPOSTER", "DO NOT TRY TO LEAVE, PRISONER 7."],
  ],
  [
    ["IMPOSTER", "THE STACK IS NEARLY READY."],
    ["IMPOSTER", "SOON NO ONE WILL REMEMBER HIM."],
  ],
];
const GS = [
  [
    ["GENERAL", "Psst... child. Over here, in the cell across from you. Keep your voice down."],
    [
      "GENERAL",
      "Yes, it is me. The General. The real one. The one who walks these halls at night is not me.",
    ],
    [
      "GENERAL",
      "It is a machine. A robot, built to look like me and dressed in my suit. The guards made it, and they locked me in here.",
    ],
    [
      "GENERAL",
      "Careful. I can only talk when the guards are far away. They obey the machine, not me.",
    ],
  ],
  [
    [
      "GENERAL",
      "The robot has those strange eyes, one yellow and one red. They are its power cores.",
    ],
    [
      "GENERAL",
      "It runs on the letters of children who stopped believing. Every lost letter keeps it awake.",
    ],
    [
      "GENERAL",
      "It copies everything I did, but it cannot love anyone. It wants to light the stack on the night of the parade, so that every child forgets me.",
    ],
    [
      "GENERAL",
      "Your friends in the workshop are brave. If they burn those letters, the robot will weaken.",
    ],
  ],
  [
    ["GENERAL", "Now listen. You can get out of there. The bars of your cell are old and rusted."],
    [
      "GENERAL",
      "Look around your cell. There is an old iron rod on the floor. Grab it and break two bars, the ones in the middle, until you can slip through. It makes a terrible noise, so wait until the guards are far away.",
    ],
    ["GENERAL", "Do it quickly. Once you are in the corridor, you will not have long."],
  ],
  [
    [
      "GENERAL",
      "Now take the key. It hangs from the belt of the guard who walks the corridor, the one with the golden glint on its back. You will need it later.",
    ],
    [
      "GENERAL",
      "Guards see only what is in front of them. Never let one face you. Wait until it walks away, then take the key from behind its back.",
    ],
    [
      "GENERAL",
      "At the end of the great hall there is an iron door. It is not locked, but behind it there is only darkness. Take the key first, child. If a guard catches you, it will throw you back in the cell. I will be here, praying for you.",
    ],
  ],
  [
    ["GENERAL", "You are alive! And the factory is silent. Well done, child."],
    [
      "GENERAL",
      "Now listen. The guards freeze when an old music box plays. The warden keeps it in his safe, in the office on the right.",
    ],
    [
      "GENERAL",
      "The code has three numbers. The guards wrote them down in three different places: the factory, the great hall and the infirmary.",
    ],
    [
      "GENERAL",
      "Find the music box, wind it near the cells, and free everyone before the music stops.",
    ],
  ],
];
const prEy = [];
santa.traverse((m) => {
  if (m.isMesh && m.material && m.material.type === "MeshBasicMaterial") {
    const h = m.material.color.getHex();
    if (h === 0xffc000 || h === 0x6a0000) {
      m.userData.y = h === 0xffc000;
      prEy.push(m);
    }
  }
});
prEy.forEach((m) => {
  const ws = m.scale.x * 1.9;
  m.scale.multiplyScalar(1.5);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: GLOW,
      color: 0xff2410, // και τα δύο μάτια κόκκινα
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  sp.scale.set(0.9 / ws / 1.5, 0.9 / ws / 1.5, 1);
  m.add(sp);
  m.userData.g = sp;
});
santa.traverse((m) => {
  if (m.isMesh && m.material && m.material.color && m.material.color.getHex() === dim(0x0e0e0e)) {
    m.material = m.material.clone();
    m.material.color.setHex(0x4a5058);
    m.material.metalness = 0.85;
    m.material.roughness = 0.35;
  }
});
{
  const U = santa.userData,
    st = new THREE.MeshStandardMaterial({ color: 0x4a5058, metalness: 0.9, roughness: 0.3 }),
    jt = (g, r) => {
      if (!g) return;
      const j = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), st);
      g.add(j);
    };
  jt(U.eL, 0.075);
  jt(U.eR, 0.075);
  jt(U.kL, 0.09);
  jt(U.kR, 0.09);
  const up = U.up,
    dk = new THREE.MeshBasicMaterial({ color: 0x1a1c20 }),
    ln = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dk);
      m.position.set(x, y, z);
      up.add(m);
    };
  ln(0.2, 0.005, 0.005, 0, 1.81, 0.145);
  ln(0.005, 0.14, 0.005, 0, 1.75, 0.158);
  ln(0.005, 0.1, 0.005, -0.1, 1.7, 0.11);
  ln(0.005, 0.1, 0.005, 0.1, 1.7, 0.11);
  [-1, 1].forEach((x) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), st);
    b.position.set(x * 0.135, 1.69, 0.03);
    up.add(b);
    const w = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6),
      new THREE.MeshBasicMaterial({ color: x < 0 ? 0xff6a00 : 0x30c0ff }),
    );
    w.position.set(x * 0.04, 1.5, 0.06);
    up.add(w);
  });
}
santa.traverse((m) => {
  if (m.isMesh && m.material && m.material.color && m.material.color.getHex() === dim(0xd8c8bc)) {
    m.material = m.material.clone();
    m.material.color.setHex(0x7a828e);
    m.material.metalness = 0.85;
    m.material.roughness = 0.35;
  }
});
{
  const up = santa.userData.up,
    mm = new THREE.MeshStandardMaterial({ color: 0x5a616c, metalness: 0.9, roughness: 0.3 });
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.016, 6, 16), mm);
  t.rotation.x = Math.PI / 2;
  t.position.set(0, 1.55, 0);
  up.add(t);
  [
    [-0.14, 1.64, 0.07],
    [0.14, 1.64, 0.07],
    [-0.27, 1.48, 0.02],
    [0.27, 1.48, 0.02],
  ].forEach((q) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mm);
    b.position.set(q[0], q[1], q[2]);
    up.add(b);
  });
  const an = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), mm);
  an.position.set(0.08, 2.12, 0);
  up.add(an);
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xff2010 }),
  );
  tip.position.set(0.08, 2.28, 0);
  up.add(tip);
  const cp = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.12, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xff3010 }),
  );
  cp.position.set(0, 1.1, 0.2);
  up.add(cp);
}
function prEye(ev) {
  prEy.forEach((m) => {
    const y = m.userData.y,
      on = ev === null || (ev ? !y : y);
    m.material.color.setHex(y ? (on ? 0xffe45a : 0x4a3a00) : on ? 0xff2a1a : 0x4a0000);
    m.userData.g.material.opacity = on ? 1 : 0.15;
  });
}
prEye(null);
TLK.hook = (sp) => {
  if (!PRI.on) return;
  if (sp === "IMPOSTER") {
    prEye(null);
    snd(220, 0.3, "triangle", 0.15, -80);
    noise(0.2, 0.2);
  }
};
// Στο κελί: στην αρχή, και κάθε φορά που τον πιάνουν.
function toCell(ms) {
  PL.set(-3.5, 0, -201);
  vy = jy = 0;
  player.rotation.y = Math.PI / 2;
  camYaw = Math.PI / 2;
  pitch = 0;
  cut(ms);
  camPos.set(-4.4, 2.2, -201);
}
function startPrison() {
  AMB.on = false;
  PRI.on = true;
  PRI.free = false;
  PRI.gp = 0;
  PRI.pc = -1;
  prL.distance = 22;
  PRI.vt = 25;
  PRI.gsI = 0;
  PRI.gsL = 0;
  PRI.gtk = false;
  PRI.gt = 4;
  PRI.hint = false;
  PRI.mbGot = false;
  PRI.mbOn = false;
  PRI.kp = false;
  $("kp").style.display = "none";
  PRI.fac = false;
  PRI.lever = false;
  PRI.fa = false;
  PRI.nfree = 0;
  FAC.stop = false;
  PRI.hold = false;
  PRH.visible = false;
  if (PRI.tool) PRI.tool.visible = true;
  $("bAtk").textContent = "Grab";
  PRI.bb = 0;
  cellsReset(false);
  PRI.key = false;
  PRI.done = false;
  PRI.vis = 0;
  PRI.vph = 0;
  TK.s = 21;
  elves.forEach((x) => {
    x.carried = false;
  });
  CARRY = null;
  lvl = "down";
  climb = false;
  cPipe = false;
  newCode();
  toCell(900);
  santa.visible = false;
  st = "out";
  tm = 1e9;
  amb.intensity = 0.3;
  scene.fog.density = 0.038;
  scene.fog.color.setHex(0x0a0d12);
  scene.background.setHex(0x0a0d12);
  rend.toneMappingExposure = 0.95;
  torch.intensity = 0;
  cone.visible = false;
  prL.intensity = 1.6;
  $("idlg").style.display = "none";
  say("You wake up in a cold cell. Guards walk the corridor.", 5000);
}
// Υπάρχει ελεύθερη ευθεία (χωρίς τοίχο) από το (x, z) ως το (x1, z1);
function prLine(x, z, x1, z1, r, all) {
  const n = Math.max(14, Math.ceil(Math.hypot(x1 - x, z1 - z) / 0.5));
  for (let k = 1; k < n; k++) if (!prOK(x + ((x1 - x) * k) / n, z + ((z1 - z) * k) / n, r || 0, all)) return false;
  return true;
}
const prClear = (x, z) => prLine(x, z, PL.x, PL.z);
// Το επόμενο σημείο της περιπολίας. Αν μετά από κυνηγητό δεν βλέπει το σημείο που είχε σειρά, πηγαίνει στο
// κοντινότερο που βλέπει, αντί να κόψει δρόμο μέσα από τον τοίχο.
function patrolTo() {
  const R = PRI.route,
    p = santa.position,
    see = (w) => prLine(p.x, p.z, w[0], w[1]);
  let w = R[PRI.wi % R.length];
  if (Math.hypot(w[0] - p.x, w[1] - p.z) < 1.2) w = R[++PRI.wi % R.length];
  if (see(w)) return w;
  let b = -1,
    d = 1e9;
  R.forEach((q, i) => {
    const e = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (e > 1.2 && e < d && see(q)) {
      d = e;
      b = i;
    }
  });
  if (b < 0) return w;
  PRI.wi = b;
  return R[b];
}
function priStep(rdt) {
  let dt = rdt;
  const mvi = moveIn(dt),
    fw = mvi.fw,
    sd = mvi.sd;
  let mv = false;
  PRI.cells.tick(dt);
  cellWalk(POW.wd(dt));
  // Το σκύψιμο δουλεύει και εδώ, όπως στο σπίτι: ο ήρωας χαμηλώνει και πάει πιο αργά.
  crouchAmt += ((keys.KeyC || keys.ShiftLeft ? 1 : 0) - crouchAmt) * Math.min(1, dt * 10);
  if (keys.ArrowUp) pitch = Math.min(1, pitch + 1.4 * dt);
  if (keys.ArrowDown) pitch = Math.max(-1.1, pitch - 1.4 * dt);
  const fly = POW.fly(dt); // άλμα του Executioner
  if (!fly && (fw || sd) && PRI.vph !== 2 && !PRI.done && !PRI.kp) {
    const Y = camYaw,
      dx0 = Math.sin(Y) * fw - Math.cos(Y) * sd,
      dz0 = Math.cos(Y) * fw + Math.sin(Y) * sd,
      dd = Math.hypot(dx0, dz0) || 1;
    player.rotation.y += ad(player.rotation.y, Math.atan2(dx0, dz0)) * Math.min(1, dt * 10);
    {
      const sp = 2.8 * POW.pace() * mvi.k * (1 - crouchAmt * 0.5),
        n = hops(sp * dt), // js/10-main-loop.js
        free = (x, z, m) => prOK(x, z, m) && !prBlk(x, z, m),
        // 0,34 μ. απόσταση από κάθε επιφάνεια· αν βρεθεί ήδη πιο κοντά (π.χ. μετά από άλμα), βγαίνει χωρίς να κολλήσει
        body = free(PL.x, PL.z, 0.34) ? 0.34 : 0.3,
        okp = (x, z) => free(x, z, body);
      for (let i = 0; i < n; i++) {
        const nx = PL.x + ((dx0 / dd) * sp * dt) / n,
          nz = PL.z + ((dz0 / dd) * sp * dt) / n;
        if (okp(nx, nz)) {
          PL.x = nx;
          PL.z = nz;
        } else if (okp(nx, PL.z)) PL.x = nx;
        else if (okp(PL.x, nz)) PL.z = nz;
      }
    }
    mv = true;
  }
  if (PRI.vph !== 2 && !POW.air) slipOut((x, z) => prOK(x, z, 0.3) && !prBlk(x, z, 0.3), dt, 2); // π.χ. ένα άγαλμα κινήθηκε πάνω του
  INT.mv = mv;
  prL.position.set(PRI.free ? PL.x : 0, 3.4, PL.z);
  if (fly) PL.y = jy;
  else prPhys(dt);
  dt = POW.wd(rdt); // από εδώ και κάτω: ο κόσμος
  PRI.gp -= dt;
  prNotes();
  prHint();
  prSanta(dt);
  prStatues(dt);
  facStep(dt);
  prMb(dt);
  // Φωτίζουν οι λάμπες που φαίνονται. Το prL μένει μόνο σαν αχνό φως γύρω από τον ήρωα (το μάτι που
  // συνηθίζει στο σκοτάδι) και σαν κόκκινος συναγερμός· παλιά φώτιζε μόνο του όλη τη φυλακή.
  prL.intensity =
    PRI.vph === 7 ? 2.2 : PRI.vph === 1 || PRI.vph === 2 ? 0.95 + 0.3 * Math.sin(performance.now() / 160) : PRI.free ? 0.42 : 0.8;
  WORKS.shine("pr", PRI.vph === 7 ? 0.3 : 1);
  WORKS.shine("fac", FAC.stop ? 0 : 1);
  prL.color.setHex(
    PRI.vph === 7 ? (Math.sin(performance.now() / 160) > 0 ? 0xff2010 : 0x701008) : 0xffb070,
  );
  if (PRI.fac) {
    prL.intensity = PRI.lever ? 1.1 + 0.5 * Math.sin(performance.now() / 180) : 0.36;
    prL.color.setHex(PRI.lever ? 0xff2010 : 0x8a3020);
  }
  if (POW.stop || POW.gone) return; // σταματημένος χρόνος, ή ο Θάνατος τους έδιωξε όλους
  if (PRI.vph === 0) {
    if ((!PRI.free || PL.z < -193) && !PRI.gtk && !TLK.on && !PRI.done && !PRI.fac && !PRI.mbOn) PRI.vt -= dt;
    if (PRI.vt <= 0 && !PRI.fac) {
      PRI.vph = 5;
      PRI.vs = 0;
      PRI.post = [[[-1.28, -196.2]], [[1.28, -198.8]]];
      PRI.back = [
        [[0, -196.2]],
        [
          [0, -191.5],
          [-10, -177.7],
        ],
      ];
      PRI.g.forEach((f, i) => {
        if (f.g.position.z > -191.8) PRI.post[i].unshift([0, -191.5]);
      });
      snd(50, 0.7, "square", 0.35, -15);
      noise(0.3, 0.4);
      say(
        PRI.free
          ? "Heavy footsteps! Get back to your cell, quick!"
          : POLE.cell
            ? "Heavy footsteps... Hide the bent bar with your body!"
            : "Heavy footsteps... the guards are lining up.",
        3500,
      );
    }
  } else if (PRI.vph === 5) {
    PRI.vs += dt;
    let ok = true;
    PRI.g.forEach((f, i) => {
      if (!guardGo(f, PRI.post[i], dt, POLE.cell === 2 ? 5 : 3.4)) ok = false;
    });
    if ((ok && PRI.vs > POLE.warn()) || PRI.vs > 14) {
      PRI.g.forEach((f, i) => {
        const p = i ? [1.28, -198.8] : [-1.28, -196.2];
        f.g.position.set(p[0], 0, p[1]);
        saluteOn(f, i);
      });
      PRI.vph = 1;
      PRI.vs = 0;
      santa.visible = true;
      santa.position.set(0, 0, -193.6);
      santa.rotation.y = Math.PI;
      prEye(null);
      snd(50, 0.7, "square", 0.35, -15);
    }
  } else if (PRI.vph === 7) {
    PRI.alT += dt;
    PRI.vs += dt;
    const dx = PL.x - santa.position.x,
      dz = PL.z - santa.position.z,
      d = Math.hypot(dx, dz) || 1,
      inC = PL.x < -2.1 && PL.z > -202.9 && PL.z < -199.1,
      seen =
        !inC &&
        d < (crouchAmt > 0.5 ? 5 : 9) && // σκυφτός: σε βλέπει από πιο κοντά, όπως στο σπίτι
        jy < 1.5 &&
        (dx * Math.sin(santa.rotation.y) + dz * Math.cos(santa.rotation.y)) / d > 0.3 &&
        prClear(santa.position.x, santa.position.z);
    let tx,
      tz,
      sp = 2.4;
    if (seen) {
      tx = PL.x;
      tz = PL.z;
      sp = 2.7 * GROW.ease();
    } else {
      [tx, tz] = patrolTo();
    }
    const w = prPath(santa, tx, tz),
      mx = w[0] - santa.position.x,
      mz = w[1] - santa.position.z,
      md = Math.hypot(mx, mz) || 1;
    santa.position.x += (mx / md) * sp * dt;
    santa.position.z += (mz / md) * sp * dt;
    santa.rotation.y += ad(santa.rotation.y, Math.atan2(mx, mz)) * Math.min(1, dt * 6);
    walk(santa, PRI.vs * 6, 1);
    if (PRI.vs % 0.65 < dt) snd(45, 0.25, "square", 0.4, 0);
    if (!inC && d < 1.7 && !POW.safe(santa)) {
      leaveFactory();
      toCell();
      PRI.gp = 5;
      alarmEnd("The Imposter caught you and threw you back into the cell.");
    } else if ((inC && PRI.alT > 5) || PRI.alT > 50 || (PRI.fa && !PRI.fac && PRI.alT > 3))
      alarmEnd(
        inC ? "You are back in your cell. The alarm stops." : "The Imposter gives up the search.",
      );
  } else if (PRI.vph === 6) {
    let ok = true;
    PRI.g.forEach((f, i) => {
      if (!guardGo(f, PRI.back[i], dt, 3.4)) ok = false;
    });
    if (ok) {
      PRI.g.forEach((f) => {
        f.dir = 1;
      });
      PRI.g[1].ax = "x";
      PRI.vph = 0;
    }
  } else if (PRI.vph === 1) {
    PRI.vs += dt;
    santa.position.z -= (POLE.cell === 2 ? 2.5 : 1.7) * dt;
    walk(santa, PRI.vs * 6, 1);
    if (PRI.vs % 0.65 < dt) snd(45, 0.25, "square", 0.4, 0);
    if (santa.position.z <= -201) {
      santa.position.z = -201;
      if (POLE.stare(dt)); // σταμάτησε μπροστά στη λυγισμένη μπάρα
      else if (PRI.free && PL.x > -2.1) {
        alarmStart();
      } else {
        PRI.vph = 2;
        walk(santa, 0, 0);
        talk(PV[PRI.vis % PV.length], () => {
          PRI.vph = 3;
          PRI.vs = 0;
          prEye(null);
        });
      }
    }
  } else if (PRI.vph === 2) {
    POLE.bar(dt);
    santa.rotation.y += ad(santa.rotation.y, -Math.PI / 2) * Math.min(1, dt * 3);
    camYaw +=
      ad(camYaw, Math.atan2(santa.position.x - PL.x, santa.position.z - PL.z)) *
      Math.min(1, dt * 2);
    walk(santa, 0, 0);
  } else if (PRI.vph === 3) {
    PRI.vs += dt;
    santa.rotation.y += ad(santa.rotation.y, 0) * Math.min(1, dt * 3);
    santa.position.z += (POLE.cell === 2 ? 3 : 1.9) * dt;
    walk(santa, PRI.vs * 6, 1);
    if (PRI.vs % 0.65 < dt) snd(45, 0.25, "square", 0.4, 0);
    if (santa.position.z > -192) {
      santa.visible = false;
      PRI.vph = 6;
      PRI.g.forEach(saluteOff);
      PRI.vis++;
      PRI.vt = 14 + Math.random() * 8;
      say("The heavy footsteps fade away.", 3000);
    }
  }
  if ((PRI.vph === 0 || PRI.vph === 7) && !PRI.mbOn)
    PRI.g.forEach((f, i) => {
      const g = f.g;
      if (PRI.vph === 7 && f.go && f.go.length) guardGo(f, f.go, dt, 2.8);
      else if (f.ax === "x") {
        g.position.x += f.dir * (PRI.vph === 7 ? 2.8 : 1.2) * dt;
        if (g.position.x > 10) f.dir = -1;
        if (g.position.x < -10) f.dir = 1;
        g.rotation.y = f.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        g.position.z += f.dir * (PRI.vph === 7 ? 2.8 : 1.2) * dt;
        if (g.position.z > -186) f.dir = -1;
        if (g.position.z < -216) f.dir = 1;
        g.rotation.y = f.dir > 0 ? 0 : Math.PI;
      }
      const dg = Math.hypot(g.position.x - PL.x, g.position.z - PL.z);
      if (
        PRI.free &&
        !PRI.done &&
        !TLK.on && // ποτέ στη μέση ενός διαλόγου
        PRI.gp <= 0 &&
        jy < 1.2 &&
        ((dg < 1.2 && gdot(g, dg) > -0.3) ||
          (dg < (crouchAmt > 0.5 ? 2.8 : 5) && gdot(g, dg) > 0.7)) &&
        prClear(g.position.x, g.position.z) &&
        !POW.safe(g)
      ) {
        toCell();
        PRI.gp = 5;
        say("A guard grabbed you and threw you back into the cell.", 4000);
        snd(60, 0.4, "square", 0.4, -20);
      }
      f.sT = (f.sT || 0) - dt;
      if (g.visible && f.sT <= 0 && dg < 14) {
        f.sT = 0.9;
        snd(55, 0.12, "square", 0.14 * Math.max(0.1, 1 - dg / 14), 0);
      }
    });
}
