// Γράφει το version.json: κάθε αρχείο που κατεβαίνει στο κινητό, με το αποτύπωμά του (sha-256, τα πρώτα 16 ψηφία).
// Το sw.js ζητά ΜΟΝΟ αυτό το μικρό αρχείο σε κάθε άνοιγμα: αν δεν άλλαξε, όλα τα άλλα δίνονται από το κινητό.
//
//   node tools/build-version.js           το ξαναγράφει. Τρέχει ΠΑΝΤΑ τελευταίο, πριν από κάθε δημοσίευση και μετά από κάθε συγχώνευση
//   node tools/build-version.js --check   μόνο ελέγχει· βγαίνει με λάθος αν είναι παλιό
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const list = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(d + "/" + e.name) : [d + "/" + e.name]));
const make = () => {
  const all = ["css", "js", "levels", "vendor", "assets"].flatMap(list),
    // το σκέτο .glb το χρειάζονται μόνο φυλλομετρητές που δεν ξεδιπλώνουν gzip: κατεβαίνει από το δίκτυο όταν ζητηθεί
    use = all.filter((f) => !/\.(md|txt)$|LICENSE/i.test(f) && !(/\.glb$/.test(f) && all.includes(f + ".gz")) && !/logo-wide|^assets\/gpu\//.test(f)),
    files = {};
  for (const f of ["index.html", "credits.html", "manifest.webmanifest", ...use].sort()) files[f] = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 16);
  const v = crypto.createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 12);
  return JSON.stringify({ v, files }, null, 1) + "\n";
};
module.exports = make;
if (require.main === module) {
  const f = path.join(ROOT, "version.json"), now = make(), old = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
  if (process.argv.includes("--check")) {
    console.log(now === old ? "version.json: εντάξει" : "version.json: ΠΑΛΙΟ. Τρέξε: node tools/build-version.js");
    process.exit(now === old ? 0 : 1);
  }
  fs.writeFileSync(f, now);
  console.log("version.json " + JSON.parse(now).v + ", " + Object.keys(JSON.parse(now).files).length + " αρχεία");
}
