// Σπανιότητα: ο ΜΟΝΟΣ πίνακας. 1 Common (γκρι, ένα αστέρι), 2 Legendary (χρυσό, δύο), 3 Mythic (κόκκινο, τρία).
//
// Στην οθόνη φαίνεται με το χρώμα και τα αστέρια. Με λέξη γράφεται μόνο στην κάρτα των κουτιών (Πέτρος, 2/1/2027). Τα χρώματα είναι οι μεταβλητές --r1, --r2, --r3
// στο css/style.css και, για τον καμβά του δρόμου, το RGB εδώ.
//
// ΠΑΙΚΤΕΣ. Common: Survivor, Cleaner, Grandpa. Legendary: όλοι οι άλλοι. Κάθε σκοτεινή μορφή είναι Mythic (οκτώ: των έξι τεράτων, του General και του Deathbringer). Βγαίνει από το
// όνομα της μορφής, άρα ένας καινούργιος παίκτης είναι Legendary χωρίς να γραφτεί πουθενά.
// ΑΝΤΙΚΕΙΜΕΝΑ. Ό,τι δεν είναι γραμμένο εδώ είναι Common. Τα κλειδιά είναι «είδος.όνομα», όπως στο S (js/33-road.js) και στο POOL
// (js/33a-gifts.js).
//
// Η σπανιότητα είναι ΑΛΗΘΙΝΗ: από το ODDS κληρώνουν τα κουτιά, και η κάρτα τους δείχνει τη σειρά, όχι τα νούμερα. Στον δρόμο, που δεν έχει
// τύχη, τα Mythic είναι τρία, ένα στο τέλος κάθε τόπου.
const RARITY = (() => {
  const LEG =
      // δώρα-έκπληξη
      "pal.raven hat.eye aura.moths altar.skulls knife.sceptre knife.clapper " +
      // δρόμος
      "mood.moon knife.obsidian knife.gold mood.lights frame.aurora trail.ember podium.lava cloth.scale knife.lava frame.lava mood.volcano",
    MYTH = "pal.skull knife.lantern cloth.rune cloth.aurora cloth.magma",
    T = {},
    COMMON = ["survivor", "elf", "reindeer"],
    ODDS = { 1: 60, 2: 30, 3: 10 }, // τοις εκατό σε ένα κουτί, όσο υπάρχουν και οι τρεις βαθμίδες (js/33a-gifts.js, table)
    RGB = { 1: [176, 184, 196], 2: [240, 188, 84], 3: [238, 52, 44] },
    NAME = { 1: "Common", 2: "Legendary", 3: "Mythic" }; // στην κάρτα των κουτιών και στην ανάγνωση οθόνης
  LEG.split(" ").forEach((k) => (T[k] = 2));
  MYTH.split(" ").forEach((k) => (T[k] = 3));
  const form = (k) => (/2$/.test(k) ? 3 : COMMON.includes(k) ? 1 : 2),
    // g: ένα δώρο { slot, id, key }· null: το απλό, που το έχουν όλοι
    of = (g) => (!g ? 1 : g.slot === "form" || g.slot === "look" ? form(g.id) : T[g.key] || 1),
    stars = (r) => "<span class=\"rs r" + r + "\" role=\"img\" aria-label=\"" + NAME[r] + "\">" + ICONS.html("★".repeat(r)) + "</span>";
  return { of, form, stars, ODDS, RGB, NAME, T };
})();
