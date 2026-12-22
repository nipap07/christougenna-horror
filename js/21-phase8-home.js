/* PHASE 8: return home, cut the cables */
const P8 = { end: false },
  CAB = [];
CAB.cut = 0;
{
  const COL = [0xff2a2a, 0x2f8bff, 0x2fd16a];
  P8.COL = COL;
  P8.NM = ["RED", "BLUE", "GREEN"];
  [
    [-19.35, -52, 0, Math.PI / 2],
    [8, -164.55, 0, 0],
    [24, 10, IY, 0],
  ].forEach((a) => {
    const g = new THREE.Group(),
      M = (c, m, r) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r }),
      bx = (w, h, d, mat, x, y, z, p) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        o.position.set(x, y, z);
        (p || g).add(o);
        return o;
      };
    bx(0.92, 1.32, 0.14, M(0x2b3136, 0.1, 0.9), 0, 1.45, 0.07);
    bx(0.76, 1.16, 0.02, M(0x121518, 0, 1), 0, 1.45, 0.15);
    const wg = new THREE.Group();
    [-0.22, 0, 0.22].forEach((x, i) => {
      const w = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8),
        new THREE.MeshBasicMaterial({ color: COL[i] }),
      );
      w.position.set(x, 1.45, 0.17);
      wg.add(w);
      bx(0.1, 0.06, 0.03, M(0x9aa0a6, 0.8, 0.3), x, 1.95, 0.17, wg);
      bx(0.1, 0.06, 0.03, M(0x9aa0a6, 0.8, 0.3), x, 0.95, 0.17, wg);
    });
    wg.visible = false;
    g.add(wg);
    const dg = new THREE.Group();
    dg.position.set(-0.42, 1.45, 0.19);
    g.add(dg);
    bx(0.84, 1.24, 0.04, M(0x3a4249, 0.1, 0.9), 0.42, 0, 0, dg);
    bx(0.5, 0.16, 0.01, new THREE.MeshBasicMaterial({ color: 0xffd23f }), 0.42, 0.4, 0.025, dg);
    bx(0.08, 0.08, 0.02, M(0xc9a24a, 0.9, 0.3), 0.72, 0, 0.03, dg);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff3322 }),
    );
    lamp.position.set(0, 2.02, 0.2);
    g.add(lamp);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: GLOW,
        color: 0xff4433,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        fog: false,
        opacity: 0.8,
      }),
    );
    glow.position.set(0, 1.45, 0.35);
    glow.scale.set(2.6, 3.2, 1);
    g.add(glow);
    const nc = document.createElement("canvas");
    nc.width = 256;
    nc.height = 180;
    const nt = new THREE.CanvasTexture(nc);
    nt.encoding = THREE.sRGBEncoding;
    const np = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.39),
      new THREE.MeshBasicMaterial({ map: nt }),
    );
    np.position.set(-1.15, 1.6, 0.09);
    g.add(np);
    g.position.set(a[0], a[2], a[1]);
    g.rotation.y = a[3];
    g.visible = false;
    scene.add(g);
    CAB.push({
      g,
      x: a[0],
      y: a[2] + 1.45,
      z: a[1],
      cut: false,
      dg,
      wg,
      lamp,
      glow,
      nc,
      nt,
      ok: 0,
    });
  });
  const bm = new THREE.Group();
  [-0.18, 0, 0.18].forEach((o) => {
    const d = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.9, 10),
      new THREE.MeshBasicMaterial({ color: 0xd01818 }),
    );
    d.position.set(TX + o, 10.6, TZ);
    bm.add(d);
  });
  const tb = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.3, 0.3),
    new THREE.MeshBasicMaterial({ color: 0x111111 }),
  );
  tb.position.set(TX, 10.0, TZ);
  bm.add(tb);
  bm.visible = false;
  scene.add(bm);
  P8.bomb = bm;
}
function p8t() {
  if (TK.s === 22 && PL.z < ZN && santa.position.z > ZN - 0.5)
    return Math.abs(santa.position.x - 9) > 0.8 && santa.position.z > -33.3 ? [9, -32.6] : [9, -37];
  return [PL.x, PL.z];
}
function startHome() {
  PRI.on = false;
  PRI.vph = 0;
  PRI.al = false;
  try {
    sirenOff();
  } catch (e) {}
  stopSpeech();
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
}
function toBeCont() {
  const d = document.createElement("div");
  d.style.cssText =
    "position:fixed;inset:0;z-index:250;background:#000;color:#d9b25a;display:flex;align-items:center;justify-content:center;font:2rem Georgia,serif;opacity:0;transition:opacity 3s";
  d.textContent = "To be continued...";
  document.body.appendChild(d);
  setTimeout(() => {
    d.style.opacity = 1;
  }, 50);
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
    el.style.cssText =
      "position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:6;pointer-events:none;font:700 1.7rem Georgia,serif;letter-spacing:.1em;color:#ff4a3a;text-shadow:0 0 8px #000,0 0 14px #a00;display:none";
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
      const s = "\u{1F4A3} " + p8fmt(r);
      if (el._s !== s) {
        el._s = s;
        el.style.display = "block";
        el.textContent = s;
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

{
  const css =
    "font:700 .85rem Georgia,serif;letter-spacing:.08em;color:#f3e6c4;background:rgba(10,4,6,.7);border:1px solid rgba(217,178,90,.6);border-radius:6px;padding:8px 16px;cursor:pointer";
  const b = document.createElement("button");
  b.id = "exBtn";
  b.textContent = "Exit";
  b.classList.add("gx"); // εικονίδιο αντί για λέξη (js/13b-guide.js)
  b.style.cssText =
    css +
    ";position:fixed;left:calc(14px + env(safe-area-inset-left,0px));top:calc(104px + env(safe-area-inset-top,0px));z-index:70;display:none";
  document.body.appendChild(b);
  const o = document.createElement("div");
  o.style.cssText =
    "position:fixed;inset:0;z-index:800;background:rgba(0,0,0,.75);display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px";
  const mk = (t, f) => {
    const x = document.createElement("button");
    x.textContent = t;
    x.style.cssText = css + ";min-width:200px;font-size:1.1rem;padding:14px 22px";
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
      stopSpeech();
      try {
        if (AC) AC.suspend();
      } catch (e) {}
    };
  P8.pausedAt = () => pa;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) op();
  });
  mk("Home", () => {
    o.style.display = "none";
    $("hm").onclick();
  });
  mk("Continue", cl);
  document.body.appendChild(o);
  b.onclick = op;
  addEventListener("keydown", (e) => {
    if (e.code === "Escape") {
      if (state === "play") op();
      else if (state === "paused") cl();
    }
  });
  setInterval(() => {
    b.style.display = state === "play" ? "block" : "none";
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
  setTimeout(() => {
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
  c.wg.visible = false;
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
  x.fillRect(10, 72, 236, 36);
  x.fillStyle = "#" + P8.COL[c.ok].toString(16).padStart(6, "0");
  x.fillRect(14, 76, 228, 28);
  x.font = "96px system-ui, 'Apple Color Emoji', sans-serif";
  x.textBaseline = "middle";
  x.fillText("✂️", 128, 92);
  c.nt.needsUpdate = true;
}
function p8Ui() {
  let o = document.getElementById("p8w");
  if (o) return o;
  o = document.createElement("div");
  o.id = "p8w";
  o.style.cssText =
    "position:fixed;inset:0;z-index:790;background:rgba(0,0,0,.78);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;font:700 1.1rem Georgia,serif;color:#f3e6c4;text-align:center";
  const t = document.createElement("div");
  t.innerHTML =
    'Electrical panel<br><span style="font-weight:400;font-size:.85rem">Which wire do you cut? A wrong choice sets off the bomb.</span>';
  o.appendChild(t);
  P8.NM.forEach((n, i) => {
    const b = document.createElement("button");
    b.textContent = n;
    b.style.cssText =
      "min-width:220px;padding:14px;font:700 1.1rem Georgia,serif;color:#fff;border:2px solid #fff6;border-radius:8px;background:#" +
      P8.COL[i].toString(16).padStart(6, "0");
    b.onclick = () => p8Pick(i);
    o.appendChild(b);
  });
  const x = document.createElement("button");
  x.textContent = "Close";
  x.style.cssText =
    "padding:8px 20px;font:1rem Georgia,serif;color:#f3e6c4;background:#0008;border:1px solid #d9b25a99;border-radius:6px";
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
  b.wg.visible = true;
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
  b.wg.visible = false;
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
function p8Pipes() {
  const bx = new THREE.Box3();
  scene.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color || !o.visible) return;
    const h = o.material.color.getHex(),
      t = o.geometry.type;
    bx.setFromObject(o);
    const lo = bx.min.y,
      hi = bx.max.y;
    if ((o.material === PM || o.material === PM2 || h === 0x65686a) && hi >= 9 && lo > 4.3)
      o.visible = false;
    else if (h === 0x4a4d52 && t === "ShapeGeometry" && lo > 9) o.visible = false;
    else if (h === 0 && t === "PlaneGeometry" && lo > 8.9 && hi < 9.6) o.visible = false;
  });
}
