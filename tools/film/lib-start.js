// Ξεκίνημα παιχνιδιού όπως ο παίκτης: PLAY -> Πόλος -> από την αρχή
module.exports = async (pg) => {
  await pg.evaluate(() => document.getElementById('bPlay').click()); await pg.waitForTimeout(400);
  await pg.evaluate(() => { const p = document.querySelector('#pole'); if (p) p.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await pg.waitForTimeout(400);
  await pg.evaluate(() => { const b = document.getElementById('dNew'); if (b) b.click(); }); await pg.waitForTimeout(200); await pg.evaluate(() => { const w = document.getElementById('warnOk'); if (w && w.offsetParent !== null) w.click(); }); await pg.waitForTimeout(600);
};
