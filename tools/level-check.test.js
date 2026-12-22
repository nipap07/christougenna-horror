#!/usr/bin/env node
// Δοκιμή του ίδιου του ελεγκτή:  node tools/level-check.test.js
// Παίρνει τη σωστή πίστα, της βάζει ένα-ένα γνωστά λάθη και βεβαιώνει ότι ο ελεγκτής τα πιάνει.
"use strict";
const T = require("./level-lib.js"),
  { check } = require("./level-check.js"),
  path = require("path");
const base = () => T.load(path.join(__dirname, "..", "levels", "lapland.json"));
const obj = (L, id) => T.objectives(L) && L.chapters.flatMap((c) => c.objectives).find((o) => o.id === id);
const ice = () => T.load(path.join(__dirname, "..", "levels", "iceland.json"));
const ICE = [
  ["Iceland: η σωστή πίστα περνά", (L) => L, null],
  ["Iceland: θόρυβος χωρίς κάλυψη", (L) => delete L.cover, /κανένα σημείο κάλυψης/],
  ["Iceland: θόρυβος χωρίς εχθρό που ακούει", (L) => L.enemies.forEach((e) => (e.kind = "shade")), /δεν έχει εχθρό που ακούει/],
  ["Iceland: εχθρός που ακούει και τρέχει πιο γρήγορα", (L) => (L.enemies[0].speed = 4.5), /πιο γρήγορος από τον παίκτη/],
  ["Iceland: ατμός που δεν αφήνει χρόνο να περάσεις", (L) => (L.hazards[0].on = 4), /δεν αφήνει χρόνο/],
  ["Iceland: αστέρι που δεν φτάνεται", (L) => ((L.stars[0].x = 5), (L.stars[0].z = -5)), /δεν φτάνεται/],
  ["Iceland: κάλυψη μέσα σε τοίχο", (L) => ((L.cover[0].x = 14), (L.cover[0].z = 0)), /κάλυψη στο/],
];
const CASES = [
  ["η σωστή πίστα περνά", (L) => L, null],
  ["κλειδωμένη πόρτα χωρίς κλειδί", (L) => delete obj(L, "key").gives, /κανένας στόχος δεν το δίνει/],
  ["στόχος μέσα σε τοίχο", (L) => ((obj(L, "note").x = -14), (obj(L, "note").z = -20)), /μέσα σε τοίχο/],
  ["στόχος πίσω από κλειστή πόρτα", (L) => (obj(L, "lantern").x = 3) && (obj(L, "lantern").z = -11), /ΔΕΝ ΦΤΑΝΕΤΑΙ/],
  ["εχθρός πάνω στον παίκτη", (L) => ((L.enemies[0].x = 2), (L.enemies[0].z = 20)), /θέλει τουλάχιστον 10/],
  ["στόχος πίστας που δεν είναι ο τελευταίος", (L) => (L.goal.objective = "stove"), /ΤΕΛΕΥΤΑΙΟΣ/],
  ["πίστα χωρίς στόχο", (L) => delete L.goal, /Λείπει το πεδίο «goal»/],
  ["στόχος χωρίς εικονίδιο", (L) => delete obj(L, "note").icon, /δεν έχει εικονίδιο/],
  ["κρύο που σκοτώνει", (L) => (L.mechanic.drain = 0.2), /Κρύο: ο στόχος/],
  ["πόρτα εκτός τοίχου", (L) => (L.doors[3].x = -12), /δεν βρίσκεται πάνω στον κοινό τους τοίχο/],
  ["δωμάτια το ένα πάνω στο άλλο", (L) => (L.rooms[5].x0 = 6), /πέφτουν το ένα πάνω στο άλλο/],
  ["προαπαιτούμενο που έρχεται αργότερα", (L) => (obj(L, "stove").needs = ["sled"]), /έρχεται αργότερα/],
  ["γρήγορος εχθρός χωρίς κρυψώνες", (L) => (L.enemies[0].speed = 5), /δεν έχει κρυψώνες/],
  ["άγνωστος μηχανισμός", (L) => (L.mechanic.type = "lava"), /Άγνωστος μηχανισμός/],
  ["παγίδα πάνω σε στόχο", (L) => ((L.hazards[0].x = 14), (L.hazards[0].z = 20)), /δεν αποφεύγεται/],
  ["παγίδα που κλείνει τη μόνη πόρτα", (L) => ((L.hazards[0].x = 0), (L.hazards[0].z = 8.5), (L.hazards[0].r = 1.6)), /ΔΕΝ ΦΤΑΝΕΤΑΙ/],
  ["κομμάτι στόχου μέσα σε τοίχο", (L) => (obj(L, "wood").parts[0] = [-30, 22]), /μέσα σε τοίχο/],
  ["αφετηρία μέσα σε εμπόδιο", (L) => ((L.spawn.x = -28.5), (L.spawn.z = 5)), /αφετηρία του παίκτη/],
];
let fail = 0;
for (const [name, mut, want] of CASES.concat(ICE)) {
  const L = name.startsWith("Iceland") ? ice() : base();
  mut(L);
  const r = check(L),
    ok = want ? r.err.some((e) => want.test(e)) : r.err.length === 0;
  console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : "   → " + JSON.stringify(r.err)));
  if (!ok) fail++;
}
console.log(fail ? fail + " δοκιμές ΑΠΕΤΥΧΑΝ" : "Και οι " + (CASES.length + ICE.length) + " δοκιμές πέρασαν.");
process.exit(fail ? 1 : 0);
