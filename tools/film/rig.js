// Στούντιο: ανοίγει το παιχνίδι με δικό μας ρολόι και κάμερα σκηνοθέτη. Κάθε καρέ είναι ακριβώς 1/30.
const open = require('./lib.js'), start = require('./lib-start.js');
module.exports = async (q = '?f', W = 1280, H = 720) => {
  const o = await open(process.env.GAME || '.', { wait: 500, dpr: 1, query: q, viewport: { width: W, height: H } }), p = o.pg;
  for (let i = 0; i < 400; i++) { if (await p.evaluate(() => !!SPEED.ready && HUMAN.ready && !!HUMAN.list[0].hair).catch(() => 0)) break; await p.waitForTimeout(250) }
  await start(p); await p.waitForTimeout(1200);
  await p.addStyleTag({ content: 'body > *:not(canvas){visibility:hidden!important}' });
  await p.evaluate(([W, H]) => {
    window.F = { T: performance.now(), cb: null, t: 0, pre: null, cam: null, hold: true };
    const real = performance.now.bind(performance); F.real = real;
    performance.now = () => F.T; window.requestAnimationFrame = f => ((F.cb = f), 1);
    const r0 = POST.render; POST.render = function (dt) { if (F.cam) { F.cam(F.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true) } if (F.draw) return r0.call(POST, dt) };
    QUAL.tick = () => { };
    F.look = (x, y, z, a, b, c, fov) => { cam.position.set(x, y, z); if (fov) cam.fov = fov; cam.lookAt(a, b, c) };
    F.go = (x, z) => { STICK.on = true; STICK.x = 0; STICK.y = 1; camYaw = Math.atan2(x - PL.x, z - PL.z) }; F.stop = () => { STICK.on = false; STICK.x = STICK.y = 0 };
    F.safe = () => { hurt = 0; scareCd = 99; manualT = 99; tm = 1e9 };
    F.step = async (n, draw) => { for (let i = 0; i < n; i++) { F.T += 1000 / 30; F.t += 1 / 30; F.draw = draw; if (F.hold) state = 'play'; F.safe(); F.pre && F.pre(F.t); const f = F.cb || loop; F.cb = null; f(F.T); if (i % 10 === 9) await new Promise(r => setTimeout(r, 0)) } };
    F.shot = async () => { await F.step(1, true); return rend.domElement.toDataURL('image/jpeg', .93) };
    F.e = k => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t) };
  }, [W, H]);
  await p.waitForTimeout(300);
  o.ev = (f, a) => p.evaluate(f, a); return o;
};
