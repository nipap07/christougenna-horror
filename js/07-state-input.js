// κατάσταση
let state = "menu",
  ph = 0,
  atk = 0,
  camYaw = Math.PI,
  pitch = 0.1,
  got = 0,
  kills = 0,
  msgT = 0,
  seen = 0,
  done = false,
  lvl = "up",
  climb = false,
  cy = 0;
let st = "out",
  tm = 6,
  door = D[0],
  wpI = 0,
  AL = null,
  sph_ = 0;
const WP = [
  [-11, -4],
  [-10, -13],
  [-9, -22],
  [-10, -30],
  [-1, -26.5],
  [9, -30],
  [10, -22],
  [9, -13],
  [12, -6],
  [12, 1],
  [4, 5.5],
  [-5, 4],
];
const camPos = new THREE.Vector3(),
  ray = new THREE.Raycaster(),
  hit = new THREE.Vector3();
const say = (t, ms = 3200) => {
  // οι οδηγίες δείχνονται ως εικονίδιο (js/13b-guide.js)· κείμενο μένουν μόνο οι ατάκες της ιστορίας
  if (typeof GUIDE !== "undefined" && GUIDE.say && GUIDE.say(t))
    return void (msgT = Math.min(ms, 2000) / 1000); // οι έλεγχοι «msgT <= 0» βασίζονται σε αυτό
  if (TOUCH)
    t = t
      .replace(/Press E/g, "Press “Climb”")
      .replace(/Press W/g, "Push the joystick up")
      .replace(/W\/S/g, "joystick up/down")
      .replace(/A\/D/g, "left/right")
      .replace(/Space/g, "“Jump”");
  $("msg").textContent = t;
  msgT = ms / 1000;
};
// Σαν setTimeout, αλλά ο χρόνος δεν τρέχει στην παύση ούτε πίσω από την αρχική οθόνη.
// real: τρέχει και όσο ο Priest έχει σταματήσει τον χρόνο (js/34-powers.js), π.χ. το μαύρο ενός κοψίματος.
const later = (fn, ms, real) => {
  let t = performance.now();
  const iv = setInterval(() => {
    const n = performance.now();
    if (state !== "paused" && (real || typeof POW === "undefined" || !POW.stop)) ms -= n - t;
    t = n;
    if (ms > 0) return;
    clearInterval(iv);
    fn();
  }, 40);
};
// Κόψιμο όπως στον κινηματογράφο: όταν ο παίκτης βρίσκεται ξαφνικά αλλού (τον έπιασαν, πέρασε μια πόρτα), η
// εικόνα μαυρίζει την ίδια στιγμή και ανοίγει στο νέο σημείο, με την κάμερα ήδη πίσω του. Παλιά η κάμερα
// ταξίδευε ως εκεί μέσα από τους τοίχους. Καλείται αφού έχουν οριστεί η νέα θέση και το camYaw.
const cut = (ms = 650) => {
  const f = $("fade");
  f.style.transition = "none";
  f.style.opacity = 1;
  camPos.set(PL.x - Math.sin(camYaw) * 2.2, PL.y + 2.2, PL.z - Math.cos(camYaw) * 2.2);
  later(() => {
    f.style.transition = "opacity " + ms / 1000 + "s";
    f.style.opacity = 0;
    later(() => (f.style.transition = ""), ms, true);
  }, 110, true);
};
const GC = ["#ff3b5c", "#2f8bff", "#ffd23f", "#2fd16a", "#c05cff"];
const hud = () => {
  const hb = $("hb");
  if (!hb.children.length)
    GC.forEach((c, i) => {
      const d = document.createElement("div");
      d.className = "slot";
      d.innerHTML = "<b>" + (i + 1) + "</b>";
      d.style.setProperty("--c", c);
      hb.appendChild(d);
    });
  [...hb.children].forEach((d, i) => {
    d.classList.toggle("on", !gifts[i].visible); // ανάβει η θήκη αυτού ακριβώς που μάζεψε
    if (state === "play" && !d.querySelector("img") && typeof GUIDE !== "undefined" && GUIDE.gift)
      d.innerHTML = "<img alt=\"\" src=\"" + GUIDE.gift(i).url + "\">";
  });
  if (typeof GUIDE !== "undefined" && GUIDE.on) $("h2").innerHTML = ICONS.html("★") + score;
  else $("h2").textContent = "Workers " + kills + "/4 · Score " + score;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ad = (a, b) => {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
};
function reset() {
  player.position.set(0, IY, 12);
  player.rotation.y = Math.PI;
  camYaw = Math.PI;
  pitch = 0.1;
  camPos.set(0, IY + 2.2, 14.6); // αλλιώς ερχόταν από την αυλή και η πρώτη εικόνα ήταν η πλάτη της πόρτας
  lvl = "up";
  climb = false;
  got = 0;
  kills = 0;
  seen = 0;
  done = false;
  hurt = 0;
  falling = false;
  cWall = false;
  cPipe = false;
  scareT = 40;
  scareCd = 0;
  corrScare = false;
  if (dr.g) {
    dr.g.visible = false;
    dr.t = 20;
  }
  hush = 0;
  onR = false;
  NT.cur = -1;
  bat = 1;
  tOn = true;
  san = 1;
  PW.off = false;
  musT = 60 + Math.random() * 30;
  mbSt = 0;
  MB.visible = false;
  pwT = 100 + Math.random() * 50;
  AW.forEach(HALL.free);
  AW.length = 0;
  CU.fill(0);
  for (let n = 0; n < 2;) {
    const i = Math.floor(Math.random() * 5);
    if (!CU[i]) {
      CU[i] = 1;
      n++;
    }
  }
  MK.got = false;
  mkM.visible = true;
  deathBy = "";
  if (typeof CAUGHT !== "undefined") CAUGHT.stop();
  CARRY = null;
  rend.domElement.style.filter = "";
  $("note").style.display = "none";
  HALL.said = false;
  HALL.end = false;
  // τα αγάλματα του διαδρόμου ξαναγυρίζουν στις θέσεις τους
  HALL.place();
  peekPrev = false;
  scareId++;
  scareEnd = 0;
  AMB.ph = AMB.t = 0;
  $("scare").style.display = "none";
  gifts.forEach((g) => (g.visible = true));
  elves.forEach((e, i) => {
    e.dead = false;
    e.carried = false;
    e.rescued = false;
    e.g.visible = true;
    e.fall = 0;
    e.scream = false;
    e.alert = 0;
    e.wait = 0;
    e.g.rotation.x = 0;
    const a = i * 1.57 + 0.5;
    e.g.position.set(TX + Math.cos(a) * 4.7, 0, TZ + Math.sin(a) * 4.7);
    e.tgt = null;
  });
  st = "out";
  tm = 6;
  santa.visible = false;
  AL = null;
  hud();
  $("vig").style.opacity = 0;
}
function finish(win) {
  if (win && (TK.s === 3 || TK.s === 10)) {
    TK.s = TK.s === 3 ? 4 : 11;
    say("Day complete.", 2500);
  }
  state = "over";
  lastWin = win;
  if (win) score += 500 + Math.max(0, Math.round(600 - (performance.now() - tStart) / 250));
  const nb = score > best && !POW.marked(); // με ιδιότητα: χωριστό ρεκόρ
  if (nb) {
    best = score;
    try {
      localStorage.setItem("nk_best", best);
    } catch (e) {}
  }
  $("ot").textContent = win
    ? "You Escaped"
    : deathBy === "bomb"
      ? "BOOM"
      : deathBy === "fall"
        ? "You Fell"
        : "You Were Caught";
  $("ot").style.color = win ? "#d9b25a" : "#b3121f";
  $("op").innerHTML =
    (win
      ? "You made it to the second floor with all the keepsakes. Below, you hear a heavy laugh searching for you."
      : deathBy === "bomb"
        ? "The bomb went off. Nobody was left to tell the children."
        : deathBy === "fall"
          ? "The fall was too much. The house swallowed the sound."
          : "The General slowly turned his head. His laughter was the last thing you heard.") +
    "<br><br><b>Score: " +
    score +
    "</b>" +
    (nb ? " · new record!" : " · record: " + best) +
    "<br>Night " +
    dif +
    (win ? ". The next one is harder." : ".");
  // Με το τελευταίο καλώδιο (P8.end) ο Πόλος έχει κατακτηθεί: δεν υπάρχει επόμενη νύχτα, ανοίγει ο χάρτης.
  const all = win && P8.end;
  if (win && !all) dif++;
  $("go").innerHTML = ICONS.html(all ? "▶" : win ? "🌙" : "↺") + (all ? "Continue" : win ? "Next night" : "Retry");
  $("hm").style.display = win && !all ? "none" : "";
  const open = () => ($("ov").style.display = "flex");
  if (win || deathBy === "fall" || deathBy === "bomb") open();
  else if (CAUGHT.show(open)) return; // αυτός που τον έπιασε, με τον δικό του ήχο (js/21b-caught.js)
  else scare(true, open, 0); // δεν τον έπιασε κανείς: το κόκκινο μάτι
  if (!win) snd(90, 0.9, "sawtooth", 0.5, -60);
}
$("go").onclick = () => {
  if (TOUCH) {
    try {
      const d = document.documentElement;
      if (d.requestFullscreen) d.requestFullscreen().catch(() => {});
      else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
      if (screen.orientation && screen.orientation.lock)
        screen.orientation.lock("landscape").catch(() => {});
    } catch (e) {}
  }
  if (!lastWin) {
    score = 0;
    dif = 1;
  }
  initAudio();
  startMusic();
  reset();
  tStart = performance.now();
  state = "play";
  $("ov").style.display = "none";
  // με εικόνες τον δρόμο τον δείχνει ο χρυσός δείκτης· το εικονίδιο του σκαρφαλώματος εδώ έλεγε άλλα
  if (!GUIDE.on) say("There is no staircase. Walk to the stack of boxes and press E to climb.", 6000);
};
const cv = rend.domElement;
const keys = {};

function tryClimb() {
  if (POW.hold) return; // η σκηνή του Θανάτου (js/34-powers.js)
  if (cableTry() || p8Door()) return;
  if (PRI.on && !TLK.on) {
    prE();
    return;
  }
  if (INT.on || TLK.on) {
    advanceDlg();
    return;
  }
  if (climb) {
    if (cPipe && !pipeToWall()) pipeToTree();
    return;
  }
  const P = player.position;
  if (lvl === "up" && P.z < BE + 0.8 && Math.abs(P.x - TX) < 0.8) {
    climb = true;
    cWall = false;
    falling = false;
    jy = vy = 0;
    cy = IY;
  } else if (lvl === "down" && Math.hypot(P.x - TX, P.z - TZ) < 5.4) {
    climb = true;
    cWall = false;
    falling = false;
    jy = vy = 0;
    cy = Math.max(0.15, P.y);
    ta = Math.atan2(P.x - TX, P.z - TZ);
  } else if (lvl === "down" && P.z > 7.1) {
    climb = true;
    cWall = true;
    falling = false;
    cx = P.x;
    cw = "F";
    cAbv = false;
    cUp = false;
    jy = vy = 0;
    cy = 0.15;
  } else if ((lvl === "down" && (P.z < ZN - 0.4 || P.x < -15.1)) || (lvl === "up" && P.x > 15.1)) {
    gwStart(P);
  } else {
    wallStart(P);
  }
}
var jh = false;
addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Space") jh = !climb;
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  if (e.code === "Space" && state === "play" && climb && (cWall || cPipe) && !e.repeat) letGo();
  if (
    e.code === "Space" &&
    state === "play" &&
    !climb &&
    vy === 0 &&
    jy <= supportH() + 0.01 &&
    !e.repeat
  ) {
    vy = crouchAmt > 0.5 ? 6 : 7.2;
    jy += 0.001;
  }
  if (e.code === "KeyM") $("mus").onclick();
  if (e.code === "KeyF" && state === "play" && !e.repeat) togTorch();
  if (e.code === "KeyE" && state === "play") tryClimb();
});
addEventListener("keyup", (e) => {
  keys[e.code] = false;
  if (e.code === "Space") jh = false;
});
// Αφήνει όλα τα πλήκτρα (παύση, πίνακας, άλλη εφαρμογή). Το σκύψιμο είναι διακόπτης και μένει όπως ήταν.
function dropKeys() {
  for (const k in keys) if (k !== "KeyC") keys[k] = false;
  if (typeof STICK !== "undefined") STICK.on = false;
  jh = false;
}
addEventListener("blur", dropKeys);
cv.addEventListener("pointerdown", (e) => {
  if (state === "play" && climb && cableTry()) return;
  if (state !== "play" || climb || (e.pointerType && e.pointerType !== "mouse")) return;
  if (cableTry() || p8Door()) return;
  if (PRI.on) {
    prGrab();
    return;
  }
  ray.setFromCamera(new THREE.Vector2(0, 0), cam);
  const hs = ray.intersectObjects(
    elves.filter((x) => !x.dead).map((x) => x.g),
    true,
  );
  const P = player.position;
  let el = null;
  if (hs.length) {
    let o = hs[0].object;
    while (o && o.userData.eid === undefined) o = o.parent;
    if (o) el = elves[o.userData.eid];
  }
  if (!el) {
    let b = 2.4;
    const fx = Math.sin(camYaw),
      fz = Math.cos(camYaw);
    elves.forEach((x) => {
      if (x.dead) return;
      const dx = x.g.position.x - P.x,
        dz = x.g.position.z - P.z,
        d = Math.hypot(dx, dz);
      if (d < b && (dx * fx + dz * fz) / d > 0.2) {
        b = d;
        el = x;
      }
    });
  }
  if (!el) {
    atk = 0.35;
    return;
  }
  if (Math.hypot(el.g.position.x - P.x, el.g.position.z - P.z) > 2.3) {
    say("Get closer.", 1500);
    return;
  }
  if (el.dave3) {
    say("Dave: Not me. Rescue the others. I will wait here.", 2500);
    return;
  }
  if (el.carried) {
    say("Keep going! Take them to the EXIT.", 1500);
    return;
  }
  if (CARRY) {
    say("The workers are already following you. Take them to the EXIT.", 2200);
    return;
  }
  elves.forEach((x) => {
    if (!x.dead && !x.dave3) x.carried = true;
  });
  CARRY = el;
  atk = 0.35;
  snd(520, 0.2, "sine", 0.15, 100);
  say("Come with me, all of you! I will take you to the EXIT.", 2800);
});
// Σε όρθια οθόνη το οπτικό πεδίο ανοίγει, αλλιώς η εικόνα είναι πολύ «ζουμαρισμένη».
const fitFov = () => (cam.fov = VW() < VH() ? 92 : 70); // 92 μόνο σε στενό παράθυρο υπολογιστή
fitFov();
cam.updateProjectionMatrix();
// Προσαρμογή της εικόνας στο μέγεθος της οθόνης. Στο iPhone, όταν γυρίζει το κινητό, το
// "resize" έρχεται καμιά φορά πριν αλλάξουν οι διαστάσεις και η εικόνα έμενε στη μισή οθόνη.
// Γι' αυτό ξαναελέγχουμε και λίγο αργότερα, και μία φορά κάθε μισό δευτερόλεπτο.
let fitW = VW(),
  fitH = VH();
function fitView(force) {
  rotClass();
  if (!force && VW() === fitW && VH() === fitH) return;
  fitW = VW();
  fitH = VH();
  cam.aspect = fitW / fitH;
  fitFov();
  cam.updateProjectionMatrix();
  rend.setSize(fitW, fitH);
  if (POST.on) POST.size();
}
const fitSoon = () => {
  fitView(true);
  setTimeout(fitView, 250);
  setTimeout(fitView, 800);
};
addEventListener("resize", fitSoon);
addEventListener("orientationchange", fitSoon);
if (window.visualViewport) visualViewport.addEventListener("resize", fitSoon);
setInterval(fitView, 500);

function alertAt(p) {
  AL = p.clone();
  if ((st === "out" && !POLE.first) || st === "leave") enter(); // στα πρώτα 20 δευτερόλεπτα της πρώτης νύχτας δεν έρχεται
}
function enter() {
  door = D[POLE.side()];
  const s = door[0] < 0 ? -1 : 1;
  santa.position.set(s * 17, 0, door[1]);
  santa.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
  santa.visible = true;
  st = "enter";
  snd(140, 0.8, "sawtooth", 0.18, -70);
  say("The door opened. The General is coming in!", 3500);
}
let lapDir = 0;
function treeDet(sx, sz, tx, tz) {
  const R = 4.2,
    dx = tx - sx,
    dz = tz - sz,
    L = Math.hypot(dx, dz);
  if (L < 0.01) {
    lapDir = 0;
    return [tx, tz];
  }
  const ux = dx / L,
    uz = dz / L,
    wx = TX - sx,
    wz = TZ - sz,
    t = wx * ux + wz * uz;
  let blk = Math.hypot(tx - TX, tz - TZ) < R + 0.3;
  if (!blk && t > 0) {
    const tc = Math.min(t, L),
      qx = sx + ux * tc - TX,
      qz = sz + uz * tc - TZ;
    blk = Math.hypot(qx, qz) < R;
  }
  if (!blk) {
    lapDir = 0;
    return [tx, tz];
  }
  const as = Math.atan2(sz - TZ, sx - TX);
  if (!lapDir) {
    let df = Math.atan2(tz - TZ, tx - TX) - as;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    lapDir = df >= 0 ? 1 : -1;
  }
  const a = as + lapDir * 0.7;
  return [TX + Math.cos(a) * R, TZ + Math.sin(a) * R];
}
function treePush() {
  const a = santa.position.x - TX,
    b = santa.position.z - TZ,
    r = Math.hypot(a, b) || 0.01;
  if (r < 3.7) {
    santa.position.x = TX + (a / r) * 3.7;
    santa.position.z = TZ + (b / r) * 3.7;
  }
}
function stp(tx, tz, sp, dt) {
  const dx = tx - santa.position.x,
    dz = tz - santa.position.z,
    d = Math.hypot(dx, dz);
  if (d < 0.5) return true;
  const w = treeDet(santa.position.x, santa.position.z, tx, tz),
    wx = w[0] - santa.position.x,
    wz = w[1] - santa.position.z,
    wd = Math.hypot(wx, wz) || 1;
  santa.position.x += (wx / wd) * sp * dt;
  santa.position.z += (wz / wd) * sp * dt;
  treePush();
  santa.rotation.y += ad(santa.rotation.y, Math.atan2(wx, wz)) * Math.min(1, dt * 4);
  return false;
}
function blocked(ax, az, bx, bz) {
  const cx = TX,
    cz = TZ,
    vx = bx - ax,
    vz = bz - az,
    L = vx * vx + vz * vz || 1;
  const u = clamp(((cx - ax) * vx + (cz - az) * vz) / L, 0, 1);
  return Math.hypot(ax + vx * u - cx, az + vz * u - cz) < 3.2;
}
let crouchAmt = 0,
  jy = 0,
  vy = 0,
  cWall = false,
  cw = "F",
  cAbv = false,
  cUp = false,
  ta = 0,
  cx = 0,
  hurt = 0,
  falling = false,
  fallY = 0,
  manualT = 0,
  touchLook = false,
  cPipe = false,
  pu = 0,
  pdir = 1,
  pside = 1,
  pipeOut = 0,
  pax = 0,
  scareT = 40,
  scareCd = 0,
  peekPrev = false,
  corrScare = false,
  AC = null,
  nearD = 99,
  lastSf = 0,
  heartT = 0,
  score = 0,
  best = 0,
  dif = 1,
  tStart = 0,
  lastWin = false,
  blackT = 18,
  blk = 0;
try {
  best = +localStorage.getItem("nk_best") || 0;
} catch (e) {}
const DM = () => 1 + 0.12 * (dif - 1);
