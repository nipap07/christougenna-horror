// Κάθε σκηνή: φάση του παιχνιδιού, διάρκεια, στήσιμο, τι γίνεται σε κάθε καρέ, πού είναι η κάμερα.
const L = (a, b, k) => a + (b - a) * k;
module.exports = {
  yard: { ph: 'yard', d: 7, set: () => { PL.set(-1, 0, 74); F.stop() }, pre: t => F.go(0, 20), cam: t => { const k = F.e(t / 7); F.look(5.5 - 4 * k, 5.6 - 2.6 * k, 92 - 9 * k, 0, 3.6, 40, 42) } },
  door: { ph: 'yard', d: 3.5, set: () => { PL.set(0, 0, 34) }, pre: t => F.go(0, 16), cam: t => { F.look(PL.x + 1.1, 1.5, PL.z + 3.6 - t * .1, PL.x, 1.75, PL.z - 6, 46) } },
  hall: { ph: 'hall', d: 5.5, set: () => { lvl = 'down'; climb = false; jy = 0; PL.set(0, 0, 10) }, pre: t => F.go(1.5, -8), cam: t => { const k = F.e(t / 5.5); F.look(9 - 5 * k, 5.8 - 3.6 * k, 12.5 - 1 * k, 0, 3.4 - .8 * k, -14, 50) } },
  chase: { ph: 'hall', d: 5, set: () => { lvl = 'down'; jy = 0; PL.set(8, 0, -4); F.m = HALL.mk(0, 8, 1.6) }, pre: t => { F.go(8, -34); F.m.g.visible = true; F.m.g.position.set(8.2, 0, PL.z + 3.3 - t * .16); F.m.g.rotation.y = Math.PI }, cam: t => { F.look(PL.x - 1.2, 1.35, PL.z - 3.4, PL.x + .1, 1.35, PL.z + 1.6, 48) }, end: () => { HALL.free(F.m) } },
  key: { ph: 'hall', d: 3, set: () => { ROOMS.forEach(r => r.open = true); lvl = 'up'; jy = 0; PL.set(ROOMS[0].x, IY, 15) }, pre: t => F.go(ROOMS[0].x, 19), cam: t => { F.look(PL.x + 1.3, IY + 1.8, PL.z - 2.6, PL.x - .1, IY + 1.1, PL.z + 3, 50) } },
  ladder: { ph: 'hall', d: 4, set: () => { lvl = 'down'; climb = cWall = cPipe = false; LAD.on = false; jy = vy = 0; PL.set(8, 0, -33.8); F.k = 0 }, pre: t => { if (!F.k && t > .15) { F.k = 1; tryClimb() } STICK.on = F.k; STICK.x = 0; STICK.y = 1 }, cam: t => { F.look(5.3, PL.y + 1.0, -30.6, 8, PL.y + 1.5, -34.2, 48) } },
  crouch: { ph: 'hall', d: 3, set: () => { lvl = 'down'; climb = false; jy = 0; PL.set(-9, 0, -2); F.m = HALL.mk(4, -4, -9) }, pre: t => { keys.KeyC = 1; F.go(-9, -20); F.m.g.visible = true; F.m.g.position.set(-5.2 + t * .9, 0, -12); F.m.g.rotation.y = Math.PI / 2 }, cam: t => { F.look(PL.x - 1.4, 1.15, PL.z + 2.4, -5.6 + t * .6, 1.25, -12, 44) }, end: () => { keys.KeyC = 0; HALL.free(F.m) } },
  work: { ph: 'hall', d: 4.5, set: () => { WS.open = true; lvl = 'down'; jy = 0; PL.set(3, 0, -38) }, pre: t => F.go(3, -46), cam: t => { const k = F.e(t / 4.5); F.look(9 - 3 * k, 2.6 - .7 * k, -37.6, 0, 1.3, -47, 52) } },
  cages: { ph: 'west', d: 4, set: () => { lvl = 'down'; jy = 0; PL.set(-22, 0, -8); HALL.on = true; HALL.figs.forEach(f => f.g.visible = true); HALL.n = 6 }, pre: t => F.go(-60, -8), cam: t => { F.look(PL.x + 3.4, 1.75, PL.z + .7, PL.x - 5, 1.5, PL.z - .1, 50) } },
  prison: { ph: 'prison', d: 4.5, set: () => { PRI.free = true; PL.set(0, 0, -203); F.dump = PRI.g.map(g => { const o = g.g || g; return [o.position.x.toFixed(1), o.position.z.toFixed(1), o.visible] }) }, pre: t => F.go(0, -180), cam: t => { F.look(PL.x + 1.1, 1.9, PL.z - 3.2, PL.x, 1.5, PL.z + 5, 52) } },
  belt: { ph: 'factory', d: 4.5, set: () => { PL.set(-5, .75, FAC.belt[1].z); jy = .75; vy = 0 }, pre: t => { F.stop() }, cam: t => { const k = F.e(t / 4.5); F.look(PL.x + 2.6 - k, 2.3, PL.z + 4.2, PL.x, 1.5, PL.z, 50) } },
  bomb: { ph: 'home', d: 4, set: () => { const b = P8.bomb.g || P8.bomb; F.b = new THREE.Vector3(); (b.getWorldPosition ? b : b.g).getWorldPosition(F.b); PL.set(F.b.x + 1.2, 0, F.b.z + 3) }, pre: t => { F.stop() }, cam: t => { const k = F.e(t / 4); F.look(F.b.x + 1.6 - k, F.b.y + 1.1, F.b.z + 3.6 - 1.4 * k, F.b.x, F.b.y + .4, F.b.z, 44) } },
  lapland: { ph: 'lapland', d: 4.5, set: () => { PL.set(-3, 0, 423) }, pre: t => F.go(0, 409), cam: t => { const k = F.e(t / 4.5); F.look(6 - 2.5 * k, 3.2 - .9 * k, 427, 0, 1.7, 412, 50) } },
  iceland: { ph: 'iceland', d: 4.5, set: () => { PL.set(3, 0, 419); F.f = LVL.foes[0]; }, pre: t => { keys.KeyC = 1; F.go(10, 410) }, cam: t => { F.look(PL.x - 1.6, 1.7, PL.z + 3.3, PL.x + 2.6, 1.3, PL.z - 5, 52) }, end: () => { keys.KeyC = 0 } },
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(k => ['m' + k, { ph: 'hall', d: 1.7, set: Function(`lvl='down';climb=false;jy=0;PL.set(4,0,3);player.visible=false;F.m=HALL.mk(${k},5,-6)`), pre: Function('t', `F.stop();player.visible=false;F.m.g.visible=true;F.m.g.position.set(5,0,-6+t*.75);F.m.g.rotation.y=0`), cam: Function('t', `const s=${k % 2 ? -1 : 1};F.look(5+s*(.75-t*.12),1.5,-3.1+t*.35,5,1.62,-6+t*.75,34)`), end: Function('HALL.free(F.m);player.visible=true') }])),
};
module.exports.phase = async (o, ph, cur) => {
  const e = (f, a) => o.ev(f, a), run = n => e(n => F.step(n, false), n);
  if (ph === 'yard') { await run(30); return }
  if (cur === undefined || cur === 'yard') { await e(() => endIntro()); await run(60) }
  if (ph === 'west') { await e(() => { dif = 2 }); await run(40) }
  if (ph === 'prison' || ph === 'factory' || ph === 'home') { await e(() => startPrison()); await o.pg.waitForTimeout(1500); await run(60) }
  if (ph === 'factory') { await e(() => { PRI.free = PRI.key = true; enterFactory() }); await o.pg.waitForTimeout(500); await run(40) }
  if (ph === 'home') { await e(() => { startHome() }); await o.pg.waitForTimeout(800); await run(40) }
  if (ph === 'lapland' || ph === 'iceland') { await e(id => { LV.setTest(true); LVL.play(id) }, ph); for (let i = 0; i < 12; i++) { await o.pg.waitForTimeout(1200); await run(4) } await e(() => LVL.foes.forEach(f => f.cool = 0)) }
};
