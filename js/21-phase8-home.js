/* PHASE 8: return home, cut the cables */
const P8 = { end: false },
  CAB = [];
CAB.cut = 0;
{
  const COL = [0xff2a2a, 0x2f8bff, 0x2fd16a];
  P8.COL = COL;
  P8.NM = ["RED", "BLUE", "GREEN"];
  [
    [-19.95, -51, 0, Math.PI / 2], // εργαστήριο, ανάμεσα στη ραφιέρα και τη σκάλα
    [8, -164.5, 0, 0], // εργοστάσιο
    [24, 10.02, IY, 0], // διάδρομος του πάνω ορόφου, εκεί που ήταν ένας πίνακας ζωγραφικής
  ].forEach((a) => {
    const b = WORKS.power(COL);
    b.g.position.set(a[0], a[2], a[1]);
    b.g.rotation.y = a[3];
    b.g.visible = false;
    scene.add(b.g);
    CAB.push(Object.assign(b, { x: a[0], y: a[2] + 1.45, z: a[1], cut: false, ok: 0 }));
  });
  const bm = WORKS.bomb();
  bm.position.set(0.16, 9.7, TZ + 1.2); // δεμένη στο πάνω πάνω κουτί, προς τη μεριά της αίθουσας
  bm.visible = false;
  scene.add(bm);
  P8.bomb = bm;
}
function startHome() {
  PRI.on = false;
  PRI.vph = 0;
  PRI.al = false;
  try {
    sirenOff();
  } catch (e) {}
  leaveFactory();
  prL.intensity = 0;
  PRI.kp = false;
  $("kp").style.display = "none";
  $("bAtk").textContent = "Cut";
  TK.s = 22;
  PRI.hold = true;
  PRH.visible = true;
  PRI.mbOn = false; // η μουσική της φυλακής δεν ακολουθεί στο σπίτι
  PW.off = false;
  P8.end = false;
  CAB.cut = 0;
  CAB.forEach((c) => {
    c.cut = false;
    c.g.visible = true;
    p8Roll(c);
  });
  state = "play";
  lvl = "down";
  climb = false;
  cPipe = false;
  jy = 0;
  vy = 0;
  WS.open = true;
  PL.set(0, 0, -13);
  player.rotation.y = Math.PI;
  camYaw = Math.PI;
  pitch = 0.1;
  cut(900);
  camPos.set(0, 2.2, -9);
  P8.bomb.visible = true;
  P8.first = false;
  P8.unl = false;
  P8.inPr = false;
  // οι εργάτες και τα δώρα της πρώτης μέρας δεν ξαναγυρίζουν (ο Dave έχει δική του λογική, daveStep)
  elves.forEach((e, i) => {
    if (i > 2) return;
    e.dead = e.rescued = true;
    e.carried = false;
    e.g.visible = false;
  });
  gifts.forEach((g) => (g.visible = false));
  done = false;
  p8Pipes();
  P8.dl = performance.now() + 240000;
  p8Run();
  santa.visible = false;
  st = "out";
  tm = 1e9;
  AL = null;
  AW.forEach(HALL.free);
  AW.length = 0;
  awT = 0;
  scene.fog.density = 0.075;
  scene.fog.color.setHex(DARK_IN);
  scene.background.setHex(DARK_IN);
  rend.toneMappingExposure = 0.85;
  amb.intensity = 0.3;
  cone.visible = true;
  say(
    "A bomb is wired to the top of the stack of boxes! Find the 3 electrical panels: workshop, factory (through the EXIT door), second-floor corridor. Read the note on the wall and cut the right wire.",
    9000,
  );
  DREAD.charge(1.2); // η τελευταία νύχτα αρχίζει (js/08e-dread.js)
}
function cableTry() {
  if (TK.s !== 22 || P8.end || state !== "play") return false;
  let b = null,
    bd = 2.8;
  CAB.forEach((c) => {
    const d = Math.hypot(PL.x - c.x, PL.z - c.z);
    if (!c.cut && d < bd && Math.abs(PL.y - c.y) < 2.6) {
      bd = d;
      b = c;
    }
  });
  if (!b) return false;
  if (!PRI.hold) {
    say("You need the iron rod.", 2000);
    return true;
  }
  p8Panel(b);
  return true;
}

function p8fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
function p8Run() {
  if (P8.raf) return;
  P8.raf = 1;
  let el = document.getElementById("p8c");
  if (!el) {
    el = document.createElement("div");
    el.id = "p8c";
    document.body.appendChild(el);
  }
  const f = () => {
    if (TK.s !== 22 || P8.end || state === "over") {
      el.style.display = "none";
      P8.raf = 0;
      return;
    }
    if (state === "play") {
      const r = P8.dl - performance.now();
      if (!PRI.on) scene.fog.density = lvl === "down" && PL.z < ZN - 1 ? 0.03 : 0.075;
      if (msgT <= 0 && !climb) {
        if (!PRI.on && lvl === "down" && Math.hypot(PL.x - EXT.x, PL.z - EXT.z) < 2.8)
          say("The EXIT door. Press E to go through.", 1200);
        else if (PRI.on && P8.inPr && Math.hypot(PL.x, PL.z + 217.5) < 2.4)
          say("Press E to go back to the house.", 1200);
        else if (
          CAB.some(
            (c) => !c.cut && Math.hypot(PL.x - c.x, PL.z - c.z) < 2.6 && Math.abs(PL.y - c.y) < 2.6,
          )
        )
          say("Press E / Cut to open the electrical panel.", 1200);
      }
      // όσο λιγοστεύει ο χρόνος, το λαμπάκι της βόμβας χτυπά πιο γρήγορα
      P8.bomb.userData.led.visible = performance.now() % (r < 30000 ? 260 : 1000) < 150;
      const s = p8fmt(r);
      if (el._s !== s) {
        el._s = s;
        el.style.display = "flex";
        el.innerHTML = ICONS.html("💣") + s;
      }
      el.style.opacity = r < 30000 ? 0.6 + 0.4 * Math.abs(Math.sin(performance.now() / 180)) : 1;
      if (r <= 0) {
        P8.raf = 0;
        el.style.display = "none";
        bombBlast();
        return;
      }
    }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
function bombBlast() {
  const w = document.createElement("div");
  w.style.cssText =
    "position:fixed;inset:0;z-index:240;background:#fff;opacity:1;transition:opacity 2.2s;pointer-events:none";
  document.body.appendChild(w);
  setTimeout(() => {
    w.style.opacity = 0;
  }, 80);
  setTimeout(() => w.remove(), 2600);
  snd(45, 1.6, "sawtooth", 0.7, -30);
  noise(1.6, 0.9);
  deathBy = "bomb";
  hud();
  finish(false);
}

// Κουμπί Exit και παύση: Home ή Continue, μέσα σε οθόνη που σκεπάζει το παιχνίδι.
{
  const b = document.createElement("button");
  b.id = "exBtn";
  b.innerHTML = ICONS.html("⏏") + "Exit";
  document.body.appendChild(b);
  const o = document.createElement("div");
  o.id = "pause";
  o.className = "modal";
  const mk = (ic, t, f, pri) => {
    const x = document.createElement("button");
    x.innerHTML = ICONS.html(ic) + t;
    if (pri) x.className = "pri";
    x.onclick = f;
    o.appendChild(x);
  };
  let pa = 0;
  const cl = () => {
      o.style.display = "none";
      if (state === "paused") {
        state = "play";
        if (P8.dl) P8.dl += performance.now() - pa;
        initAudio();
      }
    },
    op = () => {
      if (state !== "play") return;
      state = "paused";
      dropKeys();
      pa = performance.now();
      o.style.display = "flex";
      try {
        if (AC) AC.suspend();
      } catch (e) {}
    };
  P8.pausedAt = () => pa;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) op();
  });
  mk("🏠", "Home", () => {
    o.style.display = "none";
    $("hm").onclick();
  });
  mk("▶", "Continue", cl, true);
  document.body.appendChild(o);
  b.onclick = op;
  addEventListener("keydown", (e) => {
    if (e.code === "Escape") {
      if (state === "play") op();
      else if (state === "paused") cl();
    }
  });
  setInterval(() => {
    b.style.display = state === "play" ? "flex" : "none";
  }, 200);
}

function p8Door() {
  if (TK.s !== 22 || P8.end || state !== "play" || climb) return false;
  if (!PRI.on && lvl === "down" && Math.hypot(PL.x - EXT.x, PL.z - EXT.z) < 2.8) {
    p8ToPrison();
    return true;
  }
  if (PRI.on && P8.inPr && Math.hypot(PL.x, PL.z + 217.5) < 2.4) {
    p8ToHouse();
    return true;
  }
  return false;
}
function p8ToPrison() {
  P8.inPr = true;
  PRI.on = true;
  PRI.free = true;
  PRI.key = true;
  PRI.bb = 2;
  cellsReset(true); // όλοι ελευθερώθηκαν: πόρτες ανοιχτές, κελιά άδεια
  PRI.done = false;
  PRI.vph = 0;
  PRI.vt = 1e9;
  PRI.gp = 1e9;
  PRI.gsI = 99;
  PRI.gtk = false;
  PRI.hold = true;
  PRH.visible = true;
  PRI.lever = true;
  PRI.fa = false;
  PRI.fac = false;
  PRI.kp = false;
  TLK.on = false;
  PRI.g.forEach((f) => {
    f.g.visible = false;
  });
  santa.visible = false;
  lvl = "down";
  climb = false;
  cPipe = false;
  jy = 0;
  vy = 0;
  PL.set(0, 0, -217.5);
  player.rotation.y = -Math.PI / 2;
  camYaw = -Math.PI / 2;
  pitch = 0;
  cut();
  camPos.set(0.6, 2.2, -217.5);
  P8.door.visible = true;
  prL.distance = 22;
  prL.intensity = 1.6;
  amb.intensity = 0.3;
  scene.fog.density = 0.038;
  scene.fog.color.setHex(0x0a0d12);
  scene.background.setHex(0x0a0d12);
  rend.toneMappingExposure = 0.95;
  torch.intensity = 0;
  cone.visible = false;
  say(
    "You step through the door and find yourself in the prison corridor. Turn left: the way to the factory.",
    6000,
  );
}
function p8ToHouse() {
  P8.inPr = false;
  P8.door.visible = false;
  PRI.on = false;
  leaveFactory();
  prL.intensity = 0;
  lvl = "down";
  climb = false;
  jy = 0;
  vy = 0;
  PL.set(EXT.x, 0, EXT.z + 2.6);
  player.rotation.y = 0;
  camYaw = 0;
  pitch = 0.05;
  cut();
  camPos.set(EXT.x, 2.2, EXT.z + 2);
  scene.fog.density = 0.075;
  scene.fog.color.setHex(DARK_IN);
  scene.background.setHex(DARK_IN);
  rend.toneMappingExposure = 0.85;
  amb.intensity = 0.3;
  cone.visible = true;
  santa.visible = st !== "out";
  if (P8.first && !P8.unl) p8Unleash();
  else say("You are back in the hall.", 2500);
}
function p8Unleash() {
  P8.unl = true;
  say("Sparks! Something heavy is coming...", 3500);
  later(() => {
    if (TK.s !== 22 || P8.end) return;
    santa.position.set(0, 0, -26);
    santa.rotation.y = 0;
    santa.visible = true;
    startChase();
  }, 1800);
}

P8.door = mkExitDoor(1.95, 0, -217.5, -Math.PI / 2);
P8.door.visible = false;

function p8Roll(c) {
  c.ok = Math.floor(Math.random() * 3);
  c.dg.rotation.y = 0;
  c.wires.forEach((w) => (w.full.visible = w.cut.visible = false));
  c.lamp.material.color.setHex(0xff3322);
  c.glow.visible = true;
  const x = c.nc.getContext("2d");
  x.fillStyle = "#efe3b8";
  x.fillRect(0, 0, 256, 180);
  x.strokeStyle = "#8a6a30";
  x.lineWidth = 4;
  x.strokeRect(3, 3, 250, 174);
  x.fillStyle = "#3a2a10";
  x.font = "bold 30px Georgia";
  x.textAlign = "center";
  // χωρίς λόγια: ένα καλώδιο με το σωστό χρώμα και το ψαλίδι πάνω του
  x.fillStyle = "#1a0f06";
  x.fillRect(10, 116, 236, 36);
  x.fillStyle = "#" + P8.COL[c.ok].toString(16).padStart(6, "0");
  x.fillRect(14, 120, 228, 28);
  ICONS.draw(x, "✂️", 128, 66, 92, "#2a1608");
  c.nt.needsUpdate = true;
}
function p8Ui() {
  let o = document.getElementById("p8w");
  if (o) return o;
  o = document.createElement("div");
  o.id = "p8w";
  o.className = "modal";
  o.innerHTML = "<div class=\"t\">" + ICONS.html("⚡") + "</div><div class=\"wires\"></div>";
  P8.NM.forEach((n, i) => {
    const b = document.createElement("button");
    b.style.setProperty("--c", "#" + P8.COL[i].toString(16).padStart(6, "0"));
    b.innerHTML = ICONS.html("✂️") + "<i></i>" + n;
    b.onclick = () => p8Pick(i);
    o.lastChild.appendChild(b);
  });
  const x = document.createElement("button");
  x.textContent = "Close";
  x.onclick = () => {
    o.style.display = "none";
    p8Resume();
  };
  o.appendChild(x);
  document.body.appendChild(o);
  return o;
}
function p8Resume() {
  if (state !== "paused") return;
  state = "play";
  P8.dl += performance.now() - P8.pa;
}
function p8Panel(b) {
  P8.pa = performance.now();
  P8.cur = b;
  b.dg.rotation.y = -1.9;
  b.wires.forEach((w) => (w.full.visible = true));
  dropKeys();
  state = "paused";
  p8Ui().style.display = "flex";
}
function p8Pick(i) {
  document.getElementById("p8w").style.display = "none";
  p8Resume();
  const b = P8.cur;
  if (!b || b.cut) return;
  if (i !== b.ok) {
    say("Wrong wire!", 1500);
    bombBlast();
    return;
  }
  p8Cut(b);
}
function p8Cut(b) {
  b.cut = true;
  b.wires[b.ok].full.visible = false; // το σωστό κρέμεται κομμένο, τα άλλα δύο μένουν
  b.wires[b.ok].cut.visible = true;
  b.lamp.material.color.setHex(0x2fd16a);
  b.glow.visible = false;
  CAB.cut++;
  snd(1400, 0.15, "sawtooth", 0.3, -900);
  noise(0.4, 0.35);
  if (CAB.cut === 1) {
    P8.first = true;
    if (!PRI.on) p8Unleash();
    else say("The panel sparks. Something stirs back in the house...", 3500);
  } else if (CAB.cut < 3) say("Cable " + CAB.cut + "/3 cut. Keep going!", 2500);
  else {
    P8.end = true;
    P8.bomb.visible = false;
    say("The last cable falls. The bomb goes dark...", 3500);
    santa.visible = false;
    st = "out";
    tm = 1e9;
    AW.forEach(HALL.free);
    AW.length = 0;
    later(() => {
      if (state !== "over") finish(true);
    }, 3500);
  }
}
// Τελευταία νύχτα: οι αεραγωγοί λείπουν (δεν υπάρχει δρόμος από ψηλά, και η βόμβα φαίνεται από παντού), και ο
// πίνακας ζωγραφικής του διαδρόμου είναι κατεβασμένος στο πάτωμα: πίσω του ήταν τα καλώδια.
function p8Pipes() {
  DUCT.visible = false;
  SPEED.free(ART24);
  ART24.position.set(25.9, IY + 0.64, 10.32);
  ART24.rotation.set(-0.24, 0, 0);
}
