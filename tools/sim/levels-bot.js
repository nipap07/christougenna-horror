// Παίκτης-ρομπότ για τις πίστες, σε εικονικό ρολόι 60 βημάτων το δευτερόλεπτο. Το χρησιμοποιεί το levels.test.js.
// Βλέπει μόνο ό,τι και ο παίκτης: τον τρέχοντα στόχο και τον χώρο. Κινείται με τα ίδια πλήκτρα, άρα με τα ίδια όρια.
//   late   πόσο αργεί να ξεκινήσει μετά από κάθε στόχο    wob  πόσο λοξοδρομεί (0,15 = 15% μακρύτερος δρόμος)
//   ice    στη Γροιλανδία: "light" βαδίζει ελαφρά στον λεπτό πάγο, "run" τρέχει πάντα, "stop" σταματά συχνά, "late" τρέχει και
//          αντιδρά 0,7 δευτ. αφού δει ή ακούσει την προειδοποίηση
//          "thumb" ανθρώπινος αντίχειρας στο χειριστήριο: τέρμα μπροστά, 0,8 δευτ. ως να αντιδράσει στην προειδοποίηση, μετά
//          μισή διαδρομή με τρέμουλο για 3,5 δευτ., και ξανά τέρμα (δεν θυμάται τίποτα, άρα ο χειρότερος λογικός παίκτης)
//   way    σημεία από τα οποία περνά πριν από κάθε στόχο: { αριθμός στόχου: [[x, z], …] } (οι εναλλακτικοί δρόμοι)
//   Αλάσκα: όταν στέκεται, στρέφει τον φακό στον πιο κοντινό αφώτιστο (blind: true δεν στρέφει ποτέ)· steer: [-1|1, -1|1] οι δύο κλάδοι
//   quiet  σκύβει όταν είναι κοντά κάτι που ακούει        via  σημεία από τα οποία περνά στο τελικό κυνηγητό
"use strict";
const boot = require("./boot.js");
const BOT = `var BOT = (() => {
  const B = { o: {}, D: null, path: null, t: 0, goal: "", wait: 0, warm: false, n: 0 }, C = 0.5, h = Math.hypot;
  B.set = (o) => { Object.assign(B, { o, D: null, t: 0, goal: "", wait: 0, warm: false, n: 0, vi: 0, wi: {} }); };
  const field = (gx, gz, soft) => {
    const b = LVL.d.bounds, W = Math.round((b.x1 - b.x0) / C), H = Math.round((b.z1 - b.z0) / C), D = new Int32Array(W * H).fill(-1),
      X = (c) => b.x0 + ((c % W) + 0.5) * C, Z = (c) => b.z0 + (Math.floor(c / W) + 0.5) * C, o = LVL.open;
    LVL.open = new Set([...o, ...LVL.keys]);
    const hz = LVL.haz.filter((q) => soft || q.h.kind !== "vent"), key = [...o, ...LVL.keys].join() + LVL.block.length + "|" + hz.length, ok = (B.ck === key && B.id === LVL.id ? B.ok : ((B.ck = key), (B.id = LVL.id), (B.ok = new Map()))),
      fine = (c) => { if (!ok.has(c)) { const x = X(c), z = Z(c); ok.set(c, LVL.body(x, z) && !hz.some((q) => h(x - q.h.x, z - q.h.z) < q.h.r + 0.4)); } return ok.get(c); };
    let s = -1; for (let c = 0; c < W * H; c++) if (h(X(c) - gx, Z(c) - gz) < 1.4 && (s < 0 || h(X(c) - gx, Z(c) - gz) < h(X(s) - gx, Z(s) - gz)) && fine(c)) s = c;
    const Q = [s]; D[s] = 0;
    for (let i = 0; i < Q.length && s >= 0; i++) { const c = Q[i]; for (const e of [c - 1, c + 1, c - W, c + W]) if (e >= 0 && e < W * H && Math.abs((e % W) - (c % W)) < 2 && D[e] < 0 && fine(e)) (D[e] = D[c] + 1), Q.push(e); }
    LVL.open = o;
    return { D, W, X, Z, at: (x, z) => Math.floor((z - b.z0) / C) * W + Math.floor((x - b.x0) / C), hz };
  };
  const line = (F, ax, az, bx, bz) => { const l = h(bx - ax, bz - az), n = Math.ceil(l / 0.2); for (let i = 1; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (!LVL.body(x, z) || F.hz.some((q) => h(x - q.h.x, z - q.h.z) < q.h.r + 0.25)) return false; } return true; };
  B.step = (dt) => {
    const px = PL.x, pz = PL.z - 400, o = B.o, cur = LVL.objs[LVL.i];
    keys.KeyW = false; keys.KeyC = false;
    if (o.ice === "thumb") (STICK.on = true), (STICK.x = STICK.y = 0);
    if (state !== "play" || !LVL.on) return;
    let g = cur ? cur.pts.filter((p) => !p.got).sort((a, b) => h(a.x - px, a.z - pz) - h(b.x - px, b.z - pz))[0] : LVL.d.exit, id = LVL.i + "";
    if (!g) return;
    if (LVL.d.mechanic.type === "dark") {
      const R = LVL.ride, turn = (y) => { const a = Math.atan2(Math.sin(y - camYaw), Math.cos(y - camYaw)); manualT = 0.5; camYaw += Math.max(-4.2 * dt, Math.min(4.2 * dt, a)); };
      if (R && R.kind !== "ladder") {
        const q = MINE.rides.hint(R); STICK.on = false;
        if (q.duck && !o.nod) keys.KeyC = true;
        if (q.yaw != null && !o.blind) turn(q.yaw);
        if (R.kind === "cart" && R.b && o.steer) { const n = R.b[0] ? 1 : 0; keys[o.steer[n] > 0 ? "KeyD" : "KeyA"] = true; keys[o.steer[n] > 0 ? "KeyA" : "KeyD"] = false; }
        return;
      }
      keys.KeyA = keys.KeyD = false;
      const PX = LVL.i === 10 && LVL.block.length && !o.gate && MINE.racks[3].lamp.to ? [1.4, -28.9] : [-1.4, -43.6]; // στην αναμονή: στο φως, όσο υπάρχει
      const wait = cur && ((cur.o.hold && h(g.x - px, g.z - pz) < 0.8) || (cur.o.id === "lift" && LVL.block.length));
      if (wait && !(cur.o.id === "lift" && h(px - PX[0], pz - PX[1]) > 1.2)) {
        const f = LVL.foes.filter((f) => f.act && !f.stage && f.g.visible && f.un > 0.15).map((f) => [h(f.g.position.x - px, f.g.position.z - 400 - pz), f]).filter((q) => q[0] < 13).sort((a, b) => a[0] - b[0])[0];
        if (f && !o.blind) turn(Math.atan2(f[1].g.position.x - px, f[1].g.position.z - 400 - pz));
        return;
      }
      if (wait) (g = { x: PX[0], z: PX[1] }), (id += "w" + PX[0]);
    }
    if (!cur && o.via && B.vi < o.via.length) { const v = o.via[B.vi]; if (h(v[0] - px, v[1] - pz) < 1.6) B.vi++; else (g = { x: v[0], z: v[1] }), (id = "v" + B.vi); }
    const wy = cur && o.way && o.way[LVL.i];
    if (wy) { B.wi = B.wi || {}; const k = B.wi[LVL.i] || 0; if (k < wy.length) { if (h(wy[k][0] - px, wy[k][1] - pz) < 1.1) B.wi[LVL.i] = k + 1; else (g = { x: wy[k][0], z: wy[k][1] }), (id += "v" + k); } }
    if (LVL.d.mechanic.type === "cold" && cur) {
      const w = LVL.warm.filter((w) => w.on).sort((a, b) => h(a.w.x - px, a.w.z - pz) - h(b.w.x - px, b.w.z - pz))[0];
      if (w && (hurt > 0.5 || (B.warm && hurt > 0.12))) { B.warm = true; if (h(w.w.x - px, w.w.z - pz) < 1.9) return; g = { x: w.w.x, z: w.w.z }; id = "fire"; } else B.warm = false;
    }
    if (LVL.d.links) { const q = LVL.via({ x: g.x, z: g.z + 400 }); if (q.link) (g = { x: q.x, z: q.z - 400 }), (id = "lad" + LVL.i); }
    if (LVL.ride) return;
    if (B.goal.split("v")[0] !== id.split("v")[0] && id !== "fire" && B.goal !== "fire") B.wait = o.late || 0;
    B.t -= dt; B.n += dt;
    if (id !== B.goal || g.x !== B.gx || B.t <= 0) { B.goal = id; B.gx = g.x; B.t = 0.5; let F = field(g.x, g.z, true); if (F.D[F.at(px, pz)] < 0) F = field(g.x, g.z, false); B.F = F; }
    if ((B.wait -= dt) > 0) return;
    const F = B.F; let c = F.at(px, pz);
    if (F.D[c] < 0) { let b = -1; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const e = c + j * F.W + i; if (F.D[e] >= 0 && (b < 0 || F.D[e] + h(i, j) * 3 < F.D[b] + B.bd)) (b = e), (B.bd = h(i, j) * 3); } if (b < 0) return void (B.lost = (B.lost || 0) + 1); c = b; }
    let to = [F.X(c), F.Z(c)];
    for (let k = 0; k < 16 && F.D[c] > 0; k++) { let m = c; for (const e of [c - 1, c + 1, c - F.W, c + F.W]) if (F.D[e] >= 0 && F.D[e] < F.D[m]) m = e; if (m === c) break; c = m; if (k > 0 && !line(F, px, pz, F.X(c), F.Z(c))) break; to = [F.X(c), F.Z(c)]; }
    // στόχος που θέλει να μείνει εκεί (hold)
    if (cur && cur.o.hold && id !== "lad" + LVL.i && h(g.x - px, g.z - pz) < 0.7) return;
    if (LVL.d.mechanic.type === "ice" && cur) {
      const m = o.ice || "light", L = FEAR.log, thin = LVL.thin(px, pz) || LVL.thin(px + Math.sin(camYaw) * 1.1, pz + Math.cos(camYaw) * 1.1);
      if (thin && m === "light") keys.KeyC = true;
      if (thin && m === "stop") { keys.KeyC = true; B.sp = (B.sp || 0) + dt; const u = B.sp % 6.4; if (u > 2.6 && u < 2.6 + [1.2, 2.2, 3.4][Math.floor(B.sp / 6.4) % 3]) return; }
      if (m === "late") {
        const e = L.filter((q) => q[1] === "warn" || q[1] === "found"), T = FEAR.t;
        if (e.length && T - e[e.length - 1][0] > 0.7 && T - e[e.length - 1][0] < 3.2) keys.KeyC = true;
      }
    }
    // ο κανόνας της Ισλανδίας: ακίνητος δεν ακούγεσαι. Αν κάτι έρχεται πολύ κοντά, περιμένει να φύγει
    if (o.quiet && LVL.d.mechanic.type === "noise" && cur && LVL.foes.some((f) => f.g.visible && h(f.g.position.x - px, f.g.position.z - 400 - pz) < 4.2)) { B.st = (B.st || 0) + dt; if (B.st < 7) return; if (B.st > 9) B.st = 0; } else B.st = Math.max(0, (B.st || 0) - dt);
    const near = LVL.foes.some((f) => f.g.visible && h(f.g.position.x - px, f.g.position.z - 400 - pz) < 10);
    if (o.quiet && LVL.d.mechanic.type === "noise" && (cur || (typeof FEAR !== "undefined" && FEAR.hush)) && near && !(typeof FEAR !== "undefined" && FEAR.deaf(px, pz))) keys.KeyC = true;
    camYaw = Math.atan2(to[0] - px, to[1] - pz) + (o.wob ? Math.sin(B.n * 3.1) * Math.sqrt(o.wob) * 1.95 : 0);
    keys.KeyW = true;
    if (LVL.d.mechanic.type === "timer") {
      // Σιβηρία: σκυφτός έξω όταν έρχεται σήραγγα, άλμα πάνω από τα κενά, και κρύβεται από τον ελεγκτή (o.bold: όχι)
      const G = SIB.state(), T = G.tun, out = LVL.here && (LVL.here.id === "step" || LVL.here.area === "roof"), f = LVL.foes[0], cell = LVL.here && /^[cd]\d$/.test(LVL.here.id);
      if (out && T && !o.bold && ((T.ph === "warn" && T.t > 3.2) || T.ph === "dark")) keys.KeyC = true;
      const sx = Math.sin(camYaw), sz = Math.cos(camYaw), H = LVL.d.holes.find((h) => { const x = px + sx * 0.55, z = pz + sz * 0.55; return x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1 && !(pz > h.z0 && pz < h.z1); });
      if (H && jy === 0 && !o.bold) vy = 7.2, jy = 0.001;
      if (H || jy > 0) keys.KeyC = false;
      if (G.b && !o.bold && cur && f.g.visible && !G.b.blind && !G.b.mute && LVL.here.area !== "engine") {
        const fx = f.g.position.x, fz = f.g.position.z - 400, r = h(fx - px, fz - pz);
        if (cell) { if (r < 9 && (h(px - LVL.here.x0 - 1.6, 0) < 0.5 || B.hid)) { B.hid = true; keys.KeyW = false; } else if (r < 9) keys.KeyW = true; else B.hid = false; }
        else if (r < 9.5) {
          const S = LVL.d.hides.filter((q) => LVL.body(q.x, q.z)).sort((a, b) => h(a.x - px, a.z - pz) - h(b.x - px, b.z - pz))[0];
          if (S && h(S.x - px, S.z - pz) < 7) { const E = field(S.x, S.z, false); let c = E.at(px, pz), t2 = [S.x, S.z]; for (let k = 0; k < 6 && E.D[c] > 0; k++) { let m = c; for (const e of [c - 1, c + 1, c - E.W, c + E.W]) if (E.D[e] >= 0 && E.D[e] < E.D[m]) m = e; if (m === c) break; c = m; if (k > 0 && !line(E, px, pz, E.X(c), E.Z(c))) break; t2 = [E.X(c), E.Z(c)]; } camYaw = Math.atan2(t2[0] - px, t2[1] - pz); if (h(S.x - px, S.z - pz) < 0.6) keys.KeyW = false, keys.KeyC = true; }
        }
      }
    }
    if (o.ice === "thumb") {
      const e = FEAR.log.filter((q) => q[1] === "warn" || q[1] === "found" || q[1] === "spare").pop(), a = e ? FEAR.t - e[0] : 99;
      STICK.y = a > 0.8 && a < 4.3 ? 0.55 + 0.08 * Math.sin(B.n * 5.3) + 0.03 * Math.sin(B.n * 13) : 1 - 0.04 * Math.abs(Math.sin(B.n * 7));
    }
  };
  return B;
})();`;
const names = { lapland: "Lapland", iceland: "Iceland", greenland: "Greenland", alaska: "Alaska", siberia: "Siberia" };
async function open(id, store) {
  store = store || new Map();
  store.set("sg_test", "1"); // όλες οι πίστες ανοιχτές
  const G = boot({ patch: [], store, AC: module.exports.AC });
  await G.run(0.4);
  G.ev(BOT);
  if (G.ev("LV.state('" + id + "')") === "soon") { G.click("#bPlay"); G.ev("SG_START&&0"); G.ev("LVL.play('" + id + "'," + !!store.get("sg_lv") + ")"); for (let i = 0; i < 60 && !G.ev("LVL.on"); i++) await G.run(0.1); return G; }
  G.click("#bMap");
  const pin = G.D.document.querySelectorAll(".lk").find((g) => g.dataset.n === names[id]);
  pin.dispatchEvent({ type: "click", clientX: 420, clientY: 200 });
  G.click(G.$("dLvC") ? "#dLvC" : "#dLv");
  for (let i = 0; i < 40 && !G.ev("LVL.on"); i++) await G.run(0.1);
  return G;
}
// Παίζει ως το τέλος (ή ως max δευτερόλεπτα). each(t, κατάσταση) σε κάθε καρέ· αν γυρίσει false, σταματά.
async function play(G, o, max, each) {
  G.ctx.__o = o || {};
  G.ev("BOT.set(__o)");
  let t = 0, r = null;
  await G.run(max || 600, () => {
    t += 1 / 60;
    G.ev("BOT.step(1/60)");
    const s = G.ev("[state, LVL.on, LVL.i, hurt, PL.x, PL.z - 400, LVL.won]");
    r = { t, state: s[0], on: s[1], i: s[2], hurt: s[3], x: s[4], z: s[5], won: s[6] };
    if (each && each(t, r) === false) return false;
    return s[0] === "play";
  });
  return r;
}
module.exports = { open, play };
