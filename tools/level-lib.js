// Κοινός κώδικας των εργαλείων πιστών: διάβασμα, πλέγμα βαδίσματος, συντομότερες διαδρομές.
// Τρέχει με σκέτο Node, χωρίς πρόσθετα πακέτα.
"use strict";
const fs = require("fs");

const STEP = 0.5; // μέγεθος κελιού του πλέγματος, σε μέτρα
const BODY = 0.35; // ακτίνα του παίκτη: τόσο απέχει από κάθε εμπόδιο
const WALK = 4.2; // ταχύτητα βαδίσματος του παίκτη στο παιχνίδι (μ./δευτ.)

function load(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
const inRect = (r, x, z, pad) => x >= r.x0 - (pad || 0) && x <= r.x1 + (pad || 0) && z >= r.z0 - (pad || 0) && z <= r.z1 + (pad || 0);

// Το δωμάτιο όπου βρίσκεται ένα σημείο (ή null). Τα σημεία πάνω σε τοίχο δεν ανήκουν πουθενά.
function roomAt(L, x, z) {
  for (const r of L.rooms) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r;
  return null;
}

// Σχήματα πάνω στον πάγο και στο νερό (Γροιλανδία): ορθογώνιο { x0, z0, x1, z1 } ή έλλειψη { x, z, rx, rz } με άκρη που
// κυματίζει λίγο. Ο ίδιος τύπος υπάρχει στο js/31-level-run.js: ό,τι ελέγχεται εδώ είναι ό,τι πατιέται στο παιχνίδι.
function inPad(p, x, z) {
  if (p.rx === undefined) return x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1;
  const dx = (x - p.x) / p.rx,
    dz = (z - p.z) / p.rz,
    a = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) * (1 + 0.05 * Math.sin(3 * a + p.x) + 0.03 * Math.sin(7 * a + p.z)) < 1;
}
// Λεπτός πάγος; Μέσα σε χώρο με ice όλα είναι λεπτά εκτός από τα νησιά (isles)· σε χώρο με pads όσα γράφουν thin.
function thinAt(L, x, z) {
  const r = roomAt(L, x, z);
  if (!r) return false;
  if (r.ice) return !(L.isles || []).some((p) => inPad(p, x, z));
  const on = (r.pads || []).filter((p) => inPad(p, x, z));
  return on.length > 0 && on.every((p) => p.thin);
}

// Φτιάχνει το πλέγμα: ποιο κελί πατιέται και σε ποιο δωμάτιο ανήκει.
function grid(L) {
  const b = L.bounds,
    nx = Math.round((b.x1 - b.x0) / STEP),
    nz = Math.round((b.z1 - b.z0) / STEP),
    room = new Int16Array(nx * nz).fill(-1);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = b.x0 + (i + 0.5) * STEP,
        z = b.z0 + (j + 0.5) * STEP;
      const ri = L.rooms.findIndex((r) => x > r.x0 + BODY && x < r.x1 - BODY && z > r.z0 + BODY && z < r.z1 - BODY);
      // τα κελιά μέσα στο άνοιγμα μιας πόρτας πατιούνται κι αυτά (ανήκουν στο πλησιέστερο δωμάτιο)
      let k = ri;
      if (k < 0) {
        const d = (L.doors || []).find((d) => Math.abs(x - d.x) <= (d.w || 1.4) / 2 && Math.abs(z - d.z) <= (d.w || 1.4) / 2);
        if (d) {
          const r = roomAtLoose(L, x, z, [d.a, d.b]);
          if (r >= 0) k = r;
        }
      }
      if (ri >= 0 && L.rooms[ri].pads && !L.rooms[ri].pads.some((p) => inPad(p, x, z))) k = -1; // νερό
      if (k >= 0 && (L.solids || []).some((s) => inRect(s, x, z, BODY))) k = -1;
      room[j * nx + i] = k;
    }
  return { nx, nz, room, b };
}
function roomAtLoose(L, x, z, ids) {
  let best = -1,
    bd = 1e9;
  L.rooms.forEach((r, i) => {
    if (!ids.includes(r.id)) return;
    const dx = Math.max(r.x0 - x, 0, x - r.x1),
      dz = Math.max(r.z0 - z, 0, z - r.z1),
      d = Math.hypot(dx, dz);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return bd < 1.2 ? best : -1;
}
const cellOf = (G, x, z) => {
  const i = Math.floor((x - G.b.x0) / STEP),
    j = Math.floor((z - G.b.z0) / STEP);
  return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? -1 : j * G.nx + i;
};
const posOf = (G, c) => [G.b.x0 + ((c % G.nx) + 0.5) * STEP, G.b.z0 + (Math.floor(c / G.nx) + 0.5) * STEP];

// Μπορεί ο παίκτης να περάσει από το κελί a στο γειτονικό b; Ανάμεσα σε δύο δωμάτια περνά μόνο
// από ανοιχτή πόρτα που τα ενώνει.
function canStep(L, G, a, b, open) {
  const ra = G.room[a],
    rb = G.room[b];
  if (ra < 0 || rb < 0) return false;
  if (ra === rb) return true;
  const [ax, az] = posOf(G, a),
    [bx, bz] = posOf(G, b),
    mx = (ax + bx) / 2,
    mz = (az + bz) / 2,
    ia = L.rooms[ra].id,
    ib = L.rooms[rb].id;
  return (L.doors || []).some(
    (d) =>
      ((d.a === ia && d.b === ib) || (d.a === ib && d.b === ia)) &&
      (!d.locked || open.has(d.locked)) &&
      Math.abs(mx - d.x) <= (d.w || 1.4) / 2 + 0.01 &&
      Math.abs(mz - d.z) <= (d.w || 1.4) / 2 + 0.01,
  );
}

// Dijkstra από ένα ή περισσότερα σημεία. Γυρίζει αποστάσεις (μέτρα) και «από πού ήρθα» για κάθε κελί.
function dist(L, G, starts, open) {
  const n = G.nx * G.nz,
    D = new Float64Array(n).fill(Infinity),
    P = new Int32Array(n).fill(-1),
    heap = [];
  const push = (c, d) => {
    heap.push([d, c]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const t = heap[0],
      l = heap.pop();
    if (heap.length) {
      heap[0] = l;
      let i = 0;
      for (;;) {
        const a = i * 2 + 1,
          b = a + 1;
        let m = i;
        if (a < heap.length && heap[a][0] < heap[m][0]) m = a;
        if (b < heap.length && heap[b][0] < heap[m][0]) m = b;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return t;
  };
  for (const s of starts) {
    const c = cellOf(G, s[0], s[1]);
    if (c >= 0 && G.room[c] >= 0) {
      D[c] = 0;
      push(c, 0);
    }
  }
  // σκάλες που ενώνουν χώρους (links): ένα βήμα από το ένα πάτημα στο άλλο, όσο είναι ξεκλείδωτες
  const J = {};
  (L.links || []).forEach((l) => {
    if (l.locked && !open.has(l.locked)) return;
    const a = cellOf(G, l.a.x, l.a.z),
      b = cellOf(G, l.b.x, l.b.z);
    (J[a] = J[a] || []).push(b);
    (J[b] = J[b] || []).push(a);
  });
  const N = [
    [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  while (heap.length) {
    const [d, c] = pop();
    if (d > D[c]) continue;
    for (const q of J[c] || [])
      if (d + 3 < D[q]) (D[q] = d + 3), (P[q] = c), push(q, d + 3);
    const i = c % G.nx,
      j = Math.floor(c / G.nx);
    for (const [di, dj] of N) {
      const ni = i + di,
        nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= G.nx || nj >= G.nz) continue;
      const q = nj * G.nx + ni;
      if (di && dj) {
        // διαγώνια μόνο αν περνιούνται και τα δύο πλαϊνά κελιά (όχι «κόψιμο» γωνίας τοίχου)
        const s1 = j * G.nx + ni,
          s2 = nj * G.nx + i;
        if (!canStep(L, G, c, s1, open) || !canStep(L, G, c, s2, open) || !canStep(L, G, s1, q, open) || !canStep(L, G, s2, q, open)) continue;
      } else if (!canStep(L, G, c, q, open)) continue;
      const nd = d + STEP * (di && dj ? Math.SQRT2 : 1);
      if (nd < D[q]) {
        D[q] = nd;
        P[q] = c;
        push(q, nd);
      }
    }
  }
  return { D, P };
}
// Η διαδρομή ως το (x, z), σαν λίστα σημείων, από το αποτέλεσμα της dist().
function pathTo(G, R, x, z) {
  let c = cellOf(G, x, z);
  if (c < 0 || !isFinite(R.D[c])) return null;
  const pts = [];
  while (c >= 0) {
    pts.push(posOf(G, c));
    c = R.P[c];
  }
  return pts.reverse();
}
// Όλοι οι στόχοι με τη σειρά που παίζονται.
function objectives(L) {
  const out = [];
  (L.chapters || []).forEach((ch, ci) => (ch.objectives || []).forEach((o) => out.push(Object.assign({ chapter: ci }, o))));
  return out;
}
// Τα σημεία ενός στόχου: ένα, ή πολλά όταν έχει κομμάτια (parts) που μαζεύονται με όποια σειρά.
function points(o) {
  return o.parts ? o.parts.map((q) => ({ x: q[0], z: q[1] })) : [{ x: o.x, z: o.z }];
}
module.exports = { inPad, thinAt, points, STEP, BODY, WALK, load, inRect, roomAt, grid, cellOf, posOf, dist, pathTo, objectives };
