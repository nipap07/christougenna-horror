const wsSign = (() => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = "#2a1a10";
  x.fillRect(0, 0, 256, 64);
  x.strokeStyle = "#d9b25a";
  x.lineWidth = 4;
  x.strokeRect(3, 3, 250, 58);
  x.fillStyle = "#ffd890";
  x.font = "bold 34px Georgia";
  x.textAlign = "center";
  x.fillText("WORKSHOP", 128, 44);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  const g = new THREE.Group(),
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 0.5),
      new THREE.MeshBasicMaterial({ map: t, fog: false }),
    );
  g.add(m);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: GLOW,
      color: 0xffb050,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  sp.scale.set(3.5, 1.6, 1);
  sp.position.z = 0.1;
  g.add(sp);
  g.position.set(9, 2.9, ZN + 0.2);
  g.visible = false;
  scene.add(g);
  return g;
})();
let GW = null;
function gwWalls() {
  const L = [];
  if (lvl === "down") {
    L.push(
      { x0: -75, z0: -12, x1: -15, z1: -12, nx: 0, nz: 1, ym: 5.8 },
      { x0: -75, z0: -4, x1: -15, z1: -4, nx: 0, nz: -1, ym: 5.8 },
      { x0: -75, z0: -12, x1: -75, z1: -4, nx: 1, nz: 0, ym: 5.8 },
      { x0: -20, z0: -70, x1: 20, z1: -70, nx: 0, nz: 1, ym: 4.8 },
      { x0: -20, z0: -70, x1: -20, z1: -35, nx: 1, nz: 0, ym: 4.8 },
      { x0: 20, z0: -70, x1: 20, z1: -35, nx: -1, nz: 0, ym: 4.8 },
      { x0: -20, z0: -35, x1: 8.45, z1: -35, nx: 0, nz: -1, ym: 4.8 },
      { x0: 9.55, z0: -35, x1: 20, z1: -35, nx: 0, nz: -1, ym: 4.8 },
    );
  } else {
    L.push(
      { x0: 15, z0: 10, x1: 38, z1: 10, nx: 0, nz: 1, ym: 3.1 },
      { x0: 15, z0: 13, x1: 38, z1: 13, nx: 0, nz: -1, ym: 3.1 },
      { x0: 38, z0: 10, x1: 38, z1: 13, nx: -1, nz: 0, ym: 3.1 },
    );
    ROOMS.forEach((r) => {
      if (!r.open) return;
      const n = r.s < 0,
        a = n ? 3 : 13,
        b = n ? 10 : 20,
        bz = n ? 3 : 20;
      L.push(
        { x0: r.x - 3, z0: bz, x1: r.x + 3, z1: bz, nx: 0, nz: n ? 1 : -1, ym: 3.1 },
        { x0: r.x - 3, z0: a, x1: r.x - 3, z1: b, nx: 1, nz: 0, ym: 3.1 },
        { x0: r.x + 3, z0: a, x1: r.x + 3, z1: b, nx: -1, nz: 0, ym: 3.1 },
      );
    });
  }
  return L;
}
function gwSet() {
  PL.set(GW.x0 + GW.dx * GW.cx + GW.nx * 0.65, cy, GW.z0 + GW.dz * GW.cx + GW.nz * 0.65);
  player.rotation.y = Math.atan2(-GW.nx, -GW.nz);
}
function gwStart(P) {
  for (const w of gwWalls()) {
    const dx = w.x1 - w.x0,
      dz = w.z1 - w.z0,
      len = Math.hypot(dx, dz),
      ux = dx / len,
      uz = dz / len,
      ax = P.x - w.x0,
      az = P.z - w.z0,
      u = ax * ux + az * uz,
      dn = ax * w.nx + az * w.nz;
    if (u >= 0 && u <= len && dn > -0.1 && dn < 1.3) {
      const base = lvl === "up" ? IY : 0;
      GW = {
        ...w,
        base,
        len,
        dx: ux,
        dz: uz,
        cx: clamp(u, 0.6, len - 0.6),
        s: Math.sign(ux * w.nz - uz * w.nx) || 1,
      };
      climb = true;
      cWall = true;
      cw = "G";
      falling = false;
      cUp = false;
      cAbv = false;
      jy = vy = 0;
      cy = base + 0.15;
      cx = GW.cx;
      gwSet();
      say("Climbing: W/S up and down, A/D sideways, Space to let go.", 2500);
      return true;
    }
  }
  return false;
}
function gwStep(dt, fw, sd) {
  const g = GW;
  let nl = clamp(g.cx + sd * g.s * 2.2 * dt, 0.6, g.len - 0.6),
    ny = cy + fw * 2.2 * dt;
  if (fw < 0 && ny < g.base) {
    climb = false;
    cWall = false;
    PL.set(g.x0 + g.dx * nl + g.nx * 1.3, g.base, g.z0 + g.dz * nl + g.nz * 1.3);
    jy = 0;
    return;
  }
  g.cx = nl;
  cx = nl;
  cy = clamp(ny, g.base, g.base + g.ym);
  gwSet();
}
function gwLetGo() {
  const g = GW;
  climb = false;
  cWall = false;
  PL.set(g.x0 + g.dx * g.cx + g.nx * 1.2, cy, g.z0 + g.dz * g.cx + g.nz * 1.2);
  jy = cy - g.base;
  vy = 0;
  if (jy > 1.5) {
    falling = true;
    fallY = jy;
  }
}
box(23.4, 0.3, 3.6, 0x1a120e, 26.5, IY + 3.3, DZ);
[-13.6, 13.6].forEach((x) =>
  [-30, -22, -14, -6, 2].forEach((z) => OB.push([x, z, 0.3, 0.3, 0, 9])),
);
ROOMS.forEach((r) => {
  const wz = r.s < 0 ? CZ0 : CZ1,
    cz2 = wz + r.s * 3.5;
  OB.push([r.x, cz2 + r.s * 2.6, 0.9, 0.45, 1, 0.75]);
  OB.push([r.x, cz2 + r.s * 1.7, 0.25, 0.25, 1, 0.5]);
});
[
  [-3.6, 75],
  [3.6, 75],
  [-3.6, 95],
  [3.6, 95],
  [-3.6, 112],
  [3.6, 112],
].forEach((q) => TRE.push([q[0], q[1], 0.4]));
let sjy = 0,
  sjv = 0,
  rCd = 0;
let onR = false;
let hush = 0;
const dr = { t: 20, g: null, life: 0, look: 0, off: 0, b: 0, fk: 0 };
{
  const g = new THREE.Group(),
    eb = new THREE.MeshBasicMaterial({ color: 0xff1408, fog: false }),
    bb = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
  [-0.17, 0.17].forEach((x) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eb);
    e.position.set(x, 0, 0.22);
    g.add(e);
  });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.4, 0.5), bb);
  b.position.y = -1.5;
  g.add(b);
  g.visible = false;
  scene.add(g);
  dr.g = g;
}
try {
  torch.castShadow = true;
  torch.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048);
  torch.shadow.bias = -0.0004;
  scene.traverse((o) => {
    if (o.isMesh) {
      {
        o.castShadow = true;
        o.receiveShadow = true;
      }
      [].concat(o.material).forEach((m) => {
        if (m && m.map && m.map.encoding !== THREE.sRGBEncoding) {
          m.map.encoding = THREE.sRGBEncoding;
          m.needsUpdate = true;
        }
      });
    }
  });
} catch (e) {}
reset();
camPos.set(0, IY + 2.2, 14.6);
