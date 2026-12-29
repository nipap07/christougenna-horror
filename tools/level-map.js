#!/usr/bin/env node
// Κάτοψη πίστας σε SVG:  node tools/level-map.js levels/lapland.json docs/levels/lapland.svg
// Ζωγραφίζει δωμάτια, πόρτες, εμπόδια, ζεστές ζώνες, στόχους με αρίθμηση, εχθρούς και τη διαδρομή
// που υπολόγισε ο ελεγκτής. Ανοίγει σε κάθε φυλλομετρητή και φαίνεται απευθείας στο GitHub.
"use strict";
const fs = require("fs"),
  T = require("./level-lib.js"),
  { check } = require("./level-check.js");
const [, , src, out] = process.argv;
if (!src || !out) {
  console.log("Χρήση: node tools/level-map.js levels/<πίστα>.json <έξοδος>.svg");
  process.exit(2);
}
const L = T.load(src),
  R = check(L),
  S = 16, // εικονοστοιχεία ανά μέτρο
  M = 30,
  b = L.bounds,
  LEG = 250,
  W = (b.x1 - b.x0) * S + M * 2 + LEG,
  H = Math.max((b.z1 - b.z0) * S + M * 2 + 46, 560),
  X = (x) => M + (x - b.x0) * S,
  Z = (z) => M + 46 + (z - b.z0) * S,
  esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"),
  CH = ["#e0b860", "#6fc3ff", "#ff7a6b"];
let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Georgia, serif">
<rect width="100%" height="100%" fill="#0b0d14"/>
<text x="${M}" y="30" fill="#e0b860" font-size="22">${esc(L.name)} — ${esc(L.goal.icon)} ${esc(L.goal.title)}</text>
<text x="${M}" y="52" fill="#9aa3b5" font-size="13">μηχανισμός: ${esc(L.mechanic.type)} · ${R.err.length ? "✗ " + R.err.length + " σφάλματα" : "✓ ελέγχθηκε"} · ${esc(R.info[0] || "")}</text>\n`;
// ζεστές ζώνες κάτω από όλα
(L.warm || []).forEach((w) => (s += `<circle cx="${X(w.x)}" cy="${Z(w.z)}" r="${w.r * S}" fill="#ff8a2a" fill-opacity="${w.after ? 0.14 : 0.3}" stroke="#ff8a2a" stroke-dasharray="${w.after ? "5 5" : "0"}"/>\n`));
L.rooms.forEach((r) => {
  s += `<rect x="${X(r.x0)}" y="${Z(r.z0)}" width="${(r.x1 - r.x0) * S}" height="${(r.z1 - r.z0) * S}" fill="${r.outside ? "#16202b" : "#221a17"}" fill-opacity="0.85" stroke="#8a7350" stroke-width="3"/>
\n`;
});
// πάγος: λευκά νησιά, πλάκες και κιβώτια (λευκό), λεπτός πάγος (γαλάζιο), νερό (σκούρο)
const blob = (p, fill, op) => {
  if (p.rx === undefined) return `<rect x="${X(p.x0)}" y="${Z(p.z0)}" width="${(p.x1 - p.x0) * S}" height="${(p.z1 - p.z0) * S}" fill="${fill}" fill-opacity="${op}"/>\n`;
  const P = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 2 * Math.PI,
      r = 1 / (1 + 0.05 * Math.sin(3 * a + p.x) + 0.03 * Math.sin(7 * a + p.z));
    P.push(X(p.x + Math.cos(a) * r * p.rx).toFixed(1) + "," + Z(p.z + Math.sin(a) * r * p.rz).toFixed(1));
  }
  return `<polygon points="${P.join(" ")}" fill="${fill}" fill-opacity="${op}"/>\n`;
};
L.rooms.forEach((r, i) => {
  if (!r.ice && !r.pads) return;
  s += `<clipPath id="c${i}"><rect x="${X(r.x0)}" y="${Z(r.z0)}" width="${(r.x1 - r.x0) * S}" height="${(r.z1 - r.z0) * S}"/></clipPath><g clip-path="url(#c${i})">`;
  if (r.ice) (s += blob(r, "#1f6f86", 0.75)), (L.isles || []).forEach((p) => (s += blob(p, "#c9d6e2", 1)));
  else (s += blob(r, "#06131b", 1)), r.pads.forEach((p) => p.thin && (s += blob(p, "#2f8fa8", 0.9))), r.pads.forEach((p) => !p.thin && (s += blob(p, r.outside ? "#c9d6e2" : "#7a6248", 1)));
  s += "</g>\n";
});
(L.solids || []).forEach((o) => (s += `<rect x="${X(o.x0)}" y="${Z(o.z0)}" width="${(o.x1 - o.x0) * S}" height="${(o.z1 - o.z0) * S}" fill="#4a3a2c" stroke="#6b5640"><title>${esc(o.name || "")}</title></rect>\n`));
// σημεία κάλυψης (ατμός) και άνθρωποι που περιμένουν
(L.cover || []).forEach((c) => (s += `<circle cx="${X(c.x)}" cy="${Z(c.z)}" r="${c.r * S}" fill="#dfe8f0" fill-opacity="0.16" stroke="#dfe8f0" stroke-dasharray="3 4"/>\n`));
(L.people || []).forEach((q) => (s += `<text x="${X(q.x)}" y="${Z(q.z) + 5}" text-anchor="middle" font-size="15">🧍</text>\n`));
// τα ονόματα των δωματίων πάνω από τα εμπόδια, για να διαβάζονται πάντα
L.rooms.forEach((r) => {
  const t = esc(r.name || r.id);
  s += `<rect x="${X(r.x0) + 4}" y="${Z(r.z0) + 5}" width="${t.length * 7.6 + 10}" height="18" rx="3" fill="#0b0d14" fill-opacity="0.8"/><text x="${X(r.x0) + 9}" y="${Z(r.z0) + 18}" fill="#c9b48a" font-size="13">${t}</text>\n`;
});
// πόρτες: άνοιγμα στον τοίχο· κόκκινο αν είναι κλειδωμένη
(L.doors || []).forEach((d) => {
  const w = ((d.w || 1.4) * S) / 2,
    a = L.rooms.find((r) => r.id === d.a),
    v = Math.abs(a.x0 - d.x) < 0.01 || Math.abs(a.x1 - d.x) < 0.01,
    c = d.locked ? "#ff4d4d" : "#7be08a";
  s += v
    ? `<line x1="${X(d.x)}" y1="${Z(d.z) - w}" x2="${X(d.x)}" y2="${Z(d.z) + w}" stroke="${c}" stroke-width="6"/>`
    : `<line x1="${X(d.x) - w}" y1="${Z(d.z)}" x2="${X(d.x) + w}" y2="${Z(d.z)}" stroke="${c}" stroke-width="6"/>`;
  if (d.locked) s += `<text x="${X(d.x) + 6}" y="${Z(d.z) - 6}" fill="#ff8d8d" font-size="11">🔒 ${esc(d.locked)}</text>`;
  s += "\n";
});
// η διαδρομή του παίκτη, με χρώμα ανά κεφάλαιο
const objs = T.objectives(L);
const legObj = [];
objs.forEach((o) => T.points(o).forEach(() => legObj.push(o)));
R.route.forEach((leg, i) => {
  if (!leg.pts) return;
  const o = legObj[i],
    col = o ? CH[o.chapter % 3] : "#ffffff";
  s += `<polyline points="${leg.pts.map((p) => X(p[0]) + "," + Z(p[1])).join(" ")}" fill="none" stroke="${col}" stroke-width="2" stroke-opacity="0.55" stroke-dasharray="2 5" stroke-linecap="round"/>\n`;
});
// σκάλες που ενώνουν χώρους
(L.links || []).forEach((l) => {
  s += `<path d="M${X(l.a.x)},${Z(l.a.z)} Q${(X(l.a.x) + X(l.b.x)) / 2 + 40},${(Z(l.a.z) + Z(l.b.z)) / 2} ${X(l.b.x)},${Z(l.b.z)}" fill="none" stroke="#e0b860" stroke-width="2" stroke-dasharray="8 6" stroke-opacity="0.7"/>`;
  [l.a, l.b].forEach((q) => (s += `<text x="${X(q.x)}" y="${Z(q.z) + 6}" text-anchor="middle" font-size="18">🪜</text>\n`));
});
(L.ladders || []).forEach((l) => (s += `<text x="${X(l.x)}" y="${Z(l.z) + 6}" text-anchor="middle" font-size="18">🪜</text>\n`));
(L.enemies || []).forEach((e) => {
  if (e.patrol) s += `<polygon points="${e.patrol.map((p) => X(p[0]) + "," + Z(p[1])).join(" ")}" fill="none" stroke="#c04bff" stroke-dasharray="7 5" stroke-opacity="0.7"/>\n`;
  s += `<circle cx="${X(e.x)}" cy="${Z(e.z)}" r="11" fill="#2a0f3a" stroke="#c04bff" stroke-width="2"/><text x="${X(e.x)}" y="${Z(e.z) + 6}" text-anchor="middle" font-size="15">👁</text>\n`;
});
// κίνδυνοι, ροφήματα, αστέρια
(L.hazards || []).forEach((h) => (s += h.kind === "vent"
  ? `<circle cx="${X(h.x)}" cy="${Z(h.z)}" r="${h.r * S}" fill="#ff5a3a" fill-opacity="0.28" stroke="#ff5a3a"/><text x="${X(h.x)}" y="${Z(h.z) + 5}" text-anchor="middle" font-size="13">♨️</text>\n`
  : `<circle cx="${X(h.x)}" cy="${Z(h.z)}" r="${h.r * S}" fill="#888f99" fill-opacity="0.5" stroke="#d0d4da"/><text x="${X(h.x)}" y="${Z(h.z) + 5}" text-anchor="middle" font-size="12">⚠️</text>\n`));
(L.heals || []).forEach((q) => (s += `<text x="${X(q.x)}" y="${Z(q.z) + 6}" text-anchor="middle" font-size="16">☕</text>\n`));
(L.stars || []).forEach((q) => (s += `<text x="${X(q.x)}" y="${Z(q.z) + 6}" text-anchor="middle" font-size="18">⭐</text>\n`));
objs.forEach((o, i) => {
  const goal = o.id === L.goal.objective;
  T.points(o).forEach((q) => {
    s += `<circle cx="${X(q.x)}" cy="${Z(q.z)}" r="${goal ? 17 : 13}" fill="#10131c" stroke="${CH[o.chapter % 3]}" stroke-width="${goal ? 4 : 2}"/>
<text x="${X(q.x)}" y="${Z(q.z) + 6}" text-anchor="middle" font-size="${goal ? 19 : 15}">${esc(o.icon || "?")}</text>
<text x="${X(q.x) + 15}" y="${Z(q.z) - 11}" fill="${CH[o.chapter % 3]}" font-size="13" font-weight="bold">${i + 1}</text>\n`;
  });
});
s += `<circle cx="${X(L.spawn.x)}" cy="${Z(L.spawn.z)}" r="10" fill="#7be08a"/><text x="${X(L.spawn.x)}" y="${Z(L.spawn.z) + 5}" text-anchor="middle" font-size="12">▶</text>
<rect x="${X(L.exit.x) - 10}" y="${Z(L.exit.z) - 10}" width="20" height="20" fill="#ffffff"/><text x="${X(L.exit.x)}" y="${Z(L.exit.z) + 5}" text-anchor="middle" font-size="12">⚑</text>\n`;
// κλίμακα και υπόμνημα
const lx = W - LEG + 6;
let ly = M + 60;
const row = (t, c) => ((s += `<text x="${lx}" y="${ly}" fill="${c || "#c9b48a"}" font-size="13">${esc(t)}</text>\n`), (ly += 20));
row("ΥΠΟΜΝΗΜΑ", "#e0b860");
row("▶ αφετηρία   ⚑ έξοδος");
row("— πράσινη: ανοιχτή πόρτα", "#7be08a");
row("— κόκκινη: κλειδωμένη πόρτα", "#ff8d8d");
row("○ πορτοκαλί: ζεστή ζώνη", "#ff8a2a");
row("👁 εχθρός και περιπολία", "#c04bff");
if ((L.hazards || []).length) row("⚠️ παγίδα   ♨️ καυτός ατμός", "#ff8d8d");
row("⭐ αστέρι   ☕ ρόφημα (ζωή)", "#e0b860");
if (L.isles) row("■ γαλάζιο: λεπτός πάγος · λευκό: ασφαλές", "#8fd0e0"), row("┅ σκάλα από χώρο σε χώρο");
if ((L.cover || []).length) row("○ λευκό: κάλυψη θορύβου (ατμός)", "#dfe8f0");
ly += 8;
L.chapters.forEach((ch, ci) => {
  row(ci + 1 + ". " + ch.name, CH[ci % 3]);
  objs.forEach((o, i) => o.chapter === ci && row("   " + (i + 1) + "  " + o.icon + "  " + o.id + (o.parts ? " ×" + o.parts.length : "") + (o.gives ? "  → " + o.gives : ""), "#c9b48a"));
});
ly += 8;
row("ΣΤΟΧΟΣ ΠΙΣΤΑΣ", "#e0b860");
row(L.goal.icon + "  " + L.goal.title, "#ffffff");
s += `<line x1="${M}" y1="${H - 14}" x2="${M + 10 * S}" y2="${H - 14}" stroke="#9aa3b5" stroke-width="2"/><text x="${M + 10 * S + 8}" y="${H - 10}" fill="#9aa3b5" font-size="12">10 μέτρα</text>\n</svg>\n`;
fs.writeFileSync(out, s);
console.log("Γράφτηκε " + out + " (" + W + "×" + H + ")" + (R.err.length ? " — ΠΡΟΣΟΧΗ: " + R.err.length + " σφάλματα στο σχέδιο" : ""));
