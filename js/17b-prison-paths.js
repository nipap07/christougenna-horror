// Δρόμοι μέσα σε φυλακή και εργοστάσιο: φρουροί και Imposter πάνε γύρω από τραπέζια, κρεβάτια, πρέσες και ιμάντες,
// ποτέ μέσα από αυτά. Τα εμπόδια είναι τα ίδια που σταματούν τον ήρωα (PRI.ob).
//
//   prPath(ποιος, tx, tz) ➜ [x, z]   το επόμενο σημείο του πιο σύντομου δρόμου προς τον στόχο
//
// Κάθε εμπόδιο δίνει τις τέσσερις γωνίες του. Ποια γωνία βλέπει ποια το βρίσκουμε μία φορά· μετά ψάχνουμε μόνο τον
// δρόμο, τέσσερις φορές το δευτερόλεπτο.
const PNAV = { r: 0.42, box: null, node: null, link: null };
const navCut = (ax, az, bx, bz, b) => {
  let t0 = 0,
    t1 = 1;
  for (let k = 0; k < 2; k++) {
    const a = k ? az : ax,
      d = (k ? bz : bx) - a,
      lo = b[k * 2] + 0.02,
      hi = b[k * 2 + 1] - 0.02;
    if (Math.abs(d) < 1e-6) {
      if (a <= lo || a >= hi) return false;
      continue;
    }
    const u = (lo - a) / d,
      v = (hi - a) / d;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
    if (t0 >= t1) return false;
  }
  return true;
};
const navIn = (x, z, b) => x > b[0] + 0.02 && x < b[1] - 0.02 && z > b[2] + 0.02 && z < b[3] - 0.02;
// ελεύθερη ευθεία από το ένα σημείο στο άλλο (όποιος βρεθεί μέσα σε εμπόδιο μπορεί να βγει από αυτό)
const navFree = (ax, az, bx, bz) => {
  for (const b of PNAV.box) if (!navIn(ax, az, b) && navCut(ax, az, bx, bz, b)) return false;
  return prLine(ax, az, bx, bz, 0.1, true);
};
function navInit() {
  const r = PNAV.r,
    e = 0.05;
  PNAV.box = PRI.ob.filter((o) => o[4] > 0.3 && !PRI.st.some((q) => q.o === o)).map((o) => [o[0] - o[2] - r, o[0] + o[2] + r, o[1] - o[3] - r, o[1] + o[3] + r]);
  const N = (PNAV.node = []);
  PNAV.box.forEach((b) =>
    [b[0] - e, b[1] + e].forEach((x) =>
      [b[2] - e, b[3] + e].forEach((z) => {
        if (prOK(x, z, 0.25, true) && !PNAV.box.some((q) => navIn(x, z, q))) N.push([x, z]);
      }),
    ),
  );
  // τα περάσματα: κελί, διάδρομος, αναρρωτήριο, γραφείο, εργοστάσιο
  [[-2, -201], [0, -201], [0, -192.2], [0, -188], [-12.6, -184.5], [-15.2, -184.5], [12.6, -184.5], [15.2, -184.5], [0, -172], [0, -163.4]].forEach((q) => N.push(q));
  PNAV.link = N.map(() => []);
  for (let i = 0; i < N.length; i++)
    for (let j = i + 1; j < N.length; j++) {
      const d = Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]);
      if (d < 34 && navFree(N[i][0], N[i][1], N[j][0], N[j][1])) PNAV.link[i].push([j, d]), PNAV.link[j].push([i, d]);
    }
}
function navFind(x, z, tx, tz) {
  if (!PNAV.box) navInit();
  // στόχος πάνω ή δίπλα σε έπιπλο: το κοντινότερο σημείο έξω από αυτό
  for (let k = 0; k < 3; k++)
    for (const b of PNAV.box)
      if (navIn(tx, tz, b)) {
        const L = [tx - b[0], b[1] - tx, tz - b[2], b[3] - tz],
          m = L.indexOf(Math.min(...L));
        if (m < 2) tx = b[m] + (m ? 0.03 : -0.03);
        else tz = b[m] + (m > 2 ? 0.03 : -0.03);
      }
  if (navFree(x, z, tx, tz)) return [tx, tz];
  const N = PNAV.node,
    n = N.length,
    D = new Array(n).fill(1e9),
    first = new Array(n).fill(-1),
    done = new Array(n).fill(false);
  N.forEach((q, i) => {
    if (navFree(x, z, q[0], q[1])) {
      D[i] = Math.hypot(q[0] - x, q[1] - z);
      first[i] = i;
    }
  });
  let best = 1e9,
    hop = -1;
  for (;;) {
    let i = -1;
    for (let k = 0; k < n; k++) if (!done[k] && D[k] < 1e8 && (i < 0 || D[k] < D[i])) i = k;
    if (i < 0 || D[i] >= best) break;
    done[i] = true;
    const e = Math.hypot(N[i][0] - tx, N[i][1] - tz);
    if (D[i] + e < best && navFree(N[i][0], N[i][1], tx, tz)) {
      best = D[i] + e;
      hop = first[i];
    }
    for (const [j, d] of PNAV.link[i])
      if (D[i] + d < D[j]) {
        D[j] = D[i] + d;
        first[j] = first[i];
      }
  }
  return hop < 0 ? [tx, tz] : N[hop];
}
function prPath(g, tx, tz) {
  const p = g.position,
    n = g.userData.nav || (g.userData.nav = { t: 0, hop: null, tx: 1e9, tz: 1e9 }),
    now = performance.now();
  if (!n.hop || now > n.t || Math.hypot(n.hop[0] - p.x, n.hop[1] - p.z) < 0.12 || Math.hypot(n.tx - tx, n.tz - tz) > 0.6) {
    n.hop = navFind(p.x, p.z, tx, tz);
    n.t = now + 250;
    n.tx = tx;
    n.tz = tz;
  }
  return n.hop;
}
