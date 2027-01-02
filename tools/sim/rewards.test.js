// Μορφές, αποδράσεις και προκλήσεις (js/32-rewards.js). Τα τέρατα κερδίζονται μόνο από τα δώρα-έκπληξη.   node tools/sim/rewards.test.js
const boot = require("./boot.js");
let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log((v ? "PASS " : "FAIL ") + n + "  [" + JSON.stringify(x) + "]"); };
const home = async (store) => { const G = boot({ patch: [], store }); await G.run(0.5); return G; };
const play = async (G) => { G.click("#bMap"); G.click("#pole"); G.click("#dNew"); await G.run(0.5); G.ev("if (INT.on) endIntro()"); await G.run(0.5); };
const quiet = "tm=1e9;pwT=musT=scareT=blackT=1e9;WATCH.on=false;WATCH.next=1e9;";
(async () => {
  const S = new Map([["sg_app", JSON.stringify({ form: "giatros" })]]);
  let G = await home(S), v;
  v = G.ev("Object.keys(SG_FORM.all).filter(REW.has).join()"); ok("νέος παίκτης: τρεις ανοιχτές μορφές", v === "survivor,elf,reindeer", v);
  v = G.ev("SG_FORM.now()"); ok("κλειδωμένη μορφή που είχε διαλεχτεί παλιά γυρίζει στον Survivor", v === "survivor", v);
  G.ev("SG_PICK('santa')"); v = [G.ev("HUMAN.form"), G.ev("SG_FORM.now()"), JSON.parse(S.get("sg_app")).form]; ok("κλειδωμένη: φαίνεται στη βιτρίνα, δεν διαλέγεται", v.join() === "santa,survivor,survivor", v);
  G.click("#aBack"); v = G.ev("HUMAN.form"); ok("με το Done γυρίζει η κανονική μορφή", v === "survivor", v);
  await play(G);
  v = G.ev("JSON.stringify(PLAYERS.cur().run.pole)"); ok("από την αρχή: νέο πέρασμα", JSON.parse(v).t < 5 && !JSON.parse(v).old, v);
  const chase = async (dist) => {
    G.ev(`TK.s=14;lvl='down';PL.set(6,0,-8);${dist.map((d, k) => `{const f=HALL.mk(${k},6+${d},-8);f.gd=false;AW.push(f)}`).join("")}awT=60`);
    for (let i = 0; i < 6; i++) { G.ev(quiet + `st='out';santa.visible=false;hurt=0;PL.set(6,0,-8);AW.forEach((f,i)=>f.g.position.set(6+${JSON.stringify(dist)}[i],0,-8))`); await G.run(0.1); }
    G.ev("AW.forEach(HALL.free);AW.length=0"); await G.run(0.4);
    return G.ev("(PLAYERS.cur().esc||[]).join()");
  };
  v = await chase([12, 9]); ok("τέρατα που έμειναν μακριά: δεν μετρά καμία απόδραση", v === "", v);
  let p0 = G.ev("ROAD.pts()");
  v = await chase([5, 3]); ok("ξέφυγε: γράφεται μόνο εκείνο που ήρθε πιο κοντά (Doctor), με 150 πόντους στον δρόμο", v === "giatros" && G.ev("ROAD.pts()") - p0 === 150, [v, G.ev("ROAD.pts()") - p0]);
  v = await chase([5, 3]); ok("δεύτερο κυνηγητό: γράφεται το επόμενο", v === "giatros,nutcracker", v);
  p0 = G.ev("ROAD.pts()"); v = await chase([5, 3]); ok("τρίτο: τίποτα δεύτερη φορά", v === "giatros,nutcracker" && G.ev("ROAD.pts()") === p0, v);
  ok("η απόδραση δεν χαρίζει μορφή ούτε βγάζει μήνυμα", G.ev("REW.MONS.filter(REW.has).length") === 0 && !G.ev("(PLAYERS.cur().won||[]).length") && !G.$("won"), "");
  G.ev("SG_PICK('giatros')"); v = [G.ev("SG_FORM.now()"), G.$("aHow").textContent]; ok("μένει κλειδωμένη, και ο τρόπος φαίνεται μόνο με εικονίδια", v.join() === "survivor,", v); G.click("#aBack");
  G.ev("ROAD.data().gf={got:['form.giatros','look.chasapis2']};PLAYERS.save();SG_PICK('giatros')"); v = [G.ev("SG_FORM.now()")]; G.ev("SG_PICK('chasapis2')"); v.push(G.ev("SG_FORM.now()"), G.ev("REW.has('chasapis')")); ok("βγήκε από κουτί: διαλέγεται· η σκοτεινή και χωρίς την κανονική", v.join() === "giatros,chasapis2,false", v); G.ev("SG_PICK('giatros')");
  await G.run(0.3); ok("φορώντας τον Doctor κρατά το μαχαίρι του Survivor, όπως όλες οι μορφές", G.ev("knife.geometry === ARMS.bare()") && G.ev("ROAD.on('knife')") === "", "");
  const R = () => JSON.parse(G.ev("JSON.stringify(PLAYERS.cur().run.pole||{})"));
  ok("ως εδώ ούτε χτύπημα ούτε κυνηγητό του Στρατηγού", !R().h && !R().s, R());
  G.ev("hurt=0"); await G.run(0.3); G.ev("hurt=0.2"); await G.run(0.3); ok("χτύπημα: χάνεται η ❤", R().h === 1 && !R().s, R());
  // ο στόχος της πίστας
  const before = G.ev("score"); G.ev("SG_FORM.set('survivor');PLAYERS.cur().run.pole={t:900};P8.end=true;finish(true)"); // με ήρωα που έχει ιδιότητα θα γραφόταν χωριστά (powers.test.js)
  v = JSON.parse(G.ev("JSON.stringify([PLAYERS.cur().lv.pole.md,PLAYERS.cur().lv.pole.tm,REW.has('santa'),REW.has('shade'),PLAYERS.cur().run.pole||null])"));
  ok("Πόλος χωρίς χτύπημα, στον χρόνο: τρεις προκλήσεις και ο General", v[0] === 7 && v[1] >= 900 && v[2] && !v[3] && !v[4], v);
  ok("πόντοι προκλήσεων στο σκορ", G.ev("score") - before >= 750 + 500, G.ev("score") - before);
  G = await home(S); v = G.ev("Object.keys(SG_FORM.all).filter(REW.has).join()"); ok("μετά από επανεκκίνηση μένουν", v.split(",").sort().join() === "chasapis2,elf,giatros,reindeer,santa,survivor", v);
  // παλιός παίκτης: ό,τι είχε ανοίξει ξεφεύγοντας μένει δικό του
  const O = new Map([["sg_players", JSON.stringify({ active: "a", list: [{ id: "a", name: "A", best: 0, last: 0, games: 1, chap: 0, hist: [], keys: {}, won: ["giatros", "plasma"] }] })]]);
  G = await home(O); v = G.ev("Object.keys(SG_FORM.all).filter(REW.has).join()"); p0 = G.ev("ROAD.pts()"); ok("παλιός παίκτης: οι μορφές του μένουν, και οι αποδράσεις τους πληρώθηκαν μία φορά", v === "survivor,elf,reindeer,giatros,plasma" && p0 === 300, [v, p0]);
  await play(G); p0 = G.ev("ROAD.pts()"); v = await chase([5, 3]); ok("ξεφεύγει ξανά από τον Doctor: μετρά μόνο ο άλλος", v === "nutcracker" && G.ev("ROAD.pts()") - p0 === 150, [v, G.ev("ROAD.pts()") - p0]);
  // παλιό παιχνίδι που είχε μείνει στη μέση πριν υπάρξουν οι προκλήσεις
  G = await home(new Map()); await play(G); G.ev("delete PLAYERS.cur().run.pole;TK.s=7"); await G.run(0.5); ok("παλιό πέρασμα στη μέση: δεν δίνει προκλήσεις", R().old === true, R());
  // πίστα κρύου: το κρύο δεν είναι χτύπημα
  G.ev("PLAYERS.cur().run.pole={t:0};hurt=0"); for (let i = 0; i < 30; i++) { G.ev("hurt+=0.003"); await G.run(0.1); } ok("αργή απώλεια ζωής (κρύο) δεν μετρά ως χτύπημα", !R().h, R());
  G.ev("finish(false)"); ok("ήττα: χάνεται η ❤", R().h === 1, R());

  // ==== Οθόνη PLAYERS (js/33c-heroes.js) ====
  { const save = (form, more) => new Map([["sg_app", JSON.stringify({ form, coat: 0x123456, pants: 0x3f4c61, skin: 0xc68d62 })], ["sg_players", JSON.stringify({ active: "a", list: [Object.assign({ id: "a", name: "A", best: 0, last: 0, games: 1, chap: 0, hist: [], keys: {}, lv: {}, road: { v: 1, pts: 9000, first: {}, run: {}, old: {}, on: {}, seen: 9000, gf: { got: ["look.giatros2", "form.plasma"], at: [9250, 13750] } } }, more)] })]]);
  const tab = (Q) => { Q.click("#bApp"); Q.click("#aTabs [data-t=f]"); }, cards = (Q) => Q.D.document.querySelectorAll("#aForms [data-f]"), order = (Q) => cards(Q).map((b) => b.dataset.f).join(), now = (Q) => Q.ev("SG_FORM.now()"), has = (Q, s) => !!Q.D.document.querySelector("#aForms " + s), app = (Q) => JSON.parse(Q.store.get("sg_app"));
  let T = save("giatros2"); G = await home(T); tab(G);
  ok("παλιός παίκτης με σκοτεινή μορφή: την κρατά, και η κάρτα του είναι η διαλεγμένη", now(G) === "giatros2" && cards(G).filter((b) => b.classList.contains("on")).map((b) => b.dataset.f).join() === "giatros", now(G));
  v = cards(G).filter((b) => !b.classList.contains("lk")).map((b) => b.dataset.f).join(); ok("ανοιχτοί: οι τρεις πρώτοι, ο Doctor μόνο με τη σκοτεινή του, και η Creature", v === "survivor,elf,reindeer,giatros,plasma", v);
  v = cards(G).map((b) => (b.querySelectorAll(".rs svg").length)).join(""); ok("αστέρια: ένα στους τρεις Common, δύο στους οκτώ Legendary", v === "11122222222", v);
  // βλέπω κάποιον: δεν διαλέγεται, και τα χρώματά μου μένουν
  G.click("[data-f=plasma]"); ok("πατώντας μια κάρτα: φαίνεται στο βάθρο, δεν διαλέγεται", G.ev("HUMAN.form") === "plasma" && now(G) === "giatros2" && has(G, ".hGo") && has(G, ".hF") && has(G, ".hS"), G.ev("HUMAN.form"));
  // js/34-powers.js: το Creature έχει ιδιότητα, και η σελίδα τη δείχνει· αν το αρχείο λείψει, η θέση της μένει άδεια
  ok("η ιδιότητά του φαίνεται με εικονίδιο", has(G, ".pw svg"), "");
  G.ev("globalThis.PW0=POWERS;globalThis.POWERS=undefined"); G.click("#aForms .hB"); G.click("[data-f=plasma]"); ok("χωρίς POWERS δεν φαίνεται τίποτα στη θέση της ιδιότητας", !has(G, ".pw"), "");
  G.ev("globalThis.POWERS=PW0"); G.click("#aForms .hB"); G.click("[data-f=plasma]");
  G.click("#aForms .hB"); ok("πίσω: ξαναφαίνεται ο δικός του", G.ev("HUMAN.form") === "giatros2" && cards(G).length === 11, G.ev("HUMAN.form"));
  G.click("[data-f=plasma]"); G.click("#aForms .hGo"); ok("SELECT: διαλέγεται και γράφεται", now(G) === "plasma" && app(G).form === "plasma", now(G));
  // κλειδωμένος
  G.click("[data-f=santa]"); ok("κλειδωμένος: ούτε SELECT ούτε καρδιά, μόνο ο τρόπος, χωρίς λέξεις", !has(G, ".hGo") && !has(G, ".hF") && has(G, ".hS") && has(G, ".hHow") && !/[A-Za-z]/.test(G.D.document.querySelector("#aForms .hHow").textContent) && now(G) === "plasma", ""); G.click("#aBack"); ok("Done από σελίδα κλειδωμένου: μένει ο διαλεγμένος", G.ev("HUMAN.form") === "plasma", G.ev("HUMAN.form"));
  // εμφανίσεις
  tab(G); G.click("[data-f=giatros]"); G.click("#aForms .hS"); G.click("[data-s=giatros]"); ok("κλειδωμένη εμφάνιση: φαίνεται, δεν διαλέγεται", G.ev("HUMAN.form") === "giatros" && has(G, ".hHow") && now(G) === "plasma" && G.ev("HEROES.look('giatros')") === "giatros2", G.ev("HEROES.look('giatros')"));
  G.ev("ROAD.data().gf.got.push('form.giatros');ROAD.data().gf.at.push(17650);PLAYERS.save();REW.paint()"); G.click("[data-s=giatros]"); G.click("#aForms .hB"); G.click("#aForms .hGo"); ok("διαλέγει εμφάνιση και μετά SELECT: παίζει με αυτήν", now(G) === "giatros", now(G));
  G.click("[data-f=giatros]"); G.click("#aForms .hS"); G.click("[data-s=giatros2]"); ok("του διαλεγμένου αλλάζει αμέσως", now(G) === "giatros2" && app(G).form === "giatros2", now(G)); G.click("#aForms .hB");
  // MAN / LADY: μόνο στους Common, και η γυναίκα δεν μένει ποτέ σε άλλον
  G.click("#aForms .hB"); { const L = cards(G).map((b) => b.dataset.f).filter((k) => { G.click("[data-f=" + k + "]"); if (!has(G, ".hS")) { G.click("#aForms .hB"); return false; } G.click("#aForms .hS"); const h = G.D.document.querySelectorAll("#aForms [data-g]").length === 2 && !has(G, "[data-s]"); G.click("#aForms .hB"); const m = has(G, "[data-g]"); G.click("#aForms .hB"); return h && !m; }); ok("άντρας και Lady στα Skins, μόνο στους τρεις Common, όχι στην αρχική", L.sort().join() === "elf,reindeer,survivor" && !G.D.document.querySelector("#hBadge") && G.ev("HUMAN.LADY.every((k)=>RARITY.form(k)===1)"), L.join()); }
  G.click("[data-f=giatros]");
  // η Lady είναι του καθενός χωριστά (Πέτρος, 2/1)
  { const U = new Map(T), L0 = await home(U), W0 = now(L0), till = async (G, q) => { G.ev("for(const k of [0,1])HUMAN.kits[k]&&(HUMAN.kits[k].set=()=>true)"); await G.run(0.3); return !!G.ev(q); }; // τα μοντέλα δεν διαβάζονται στη δοκιμή: το σώμα δηλώνεται έτοιμο
    tab(L0); L0.click("[data-f=elf]"); L0.click("#aForms .hS"); L0.click("#aForms [data-g=\"1\"]"); ok("Lady στον Cleaner: μόνο αυτός", U.get("sg_lady") === "elf", U.get("sg_lady"));
    ok("  αλλάζει επιτόπου πάνω στο βάθρο, χωρίς να ξαναφορτώσει", await till(L0, "HUMAN.girl&&HUMAN.form==='elf'"), L0.ev("HUMAN.form")); ok("  όπως κάθε skin: δεν διαλέγεται μόνη της", now(L0) === W0, now(L0));
    L0.click("#aForms [data-g=\"0\"]"); ok("  και πίσω στον άντρα αμέσως", L0.ev("!HUMAN.girl") && U.get("sg_lady") === "", U.get("sg_lady")); L0.click("#aForms [data-g=\"1\"]"); L0.click("#aForms .hB"); L0.click("#aForms .hGo"); ok("  SELECT: αυτή μπαίνει και στο παιχνίδι", now(L0) === "elf" && L0.ev("HUMAN.girl&&HUMAN.dbg.wrap.visible"), now(L0));
    L0.click("[data-f=survivor]"); ok("  στη σελίδα του Survivor: ο άντρας, όχι πορτρέτο", !has(L0, ".hX") && L0.ev("!HUMAN.girl"), ""); L0.click("#aForms .hB"); ok("  πίσω στις κάρτες: πάλι η δική του Lady", L0.ev("HUMAN.girl&&HUMAN.form==='elf'"), L0.ev("HUMAN.form"));
    const V = new Map(T); V.delete("sg_lady"); V.set("sg_girl", "1"); V.set("sg_app", JSON.stringify({ form: "reindeer" })); const L2 = await home(V); ok("  παλιό παιχνίδι με Lady: μένει μόνο σε όποιον φορούσε", V.get("sg_lady") === "reindeer" && L2.ev("HUMAN.girl"), V.get("sg_lady")); }
  // αγαπημένος
  G.click("#aForms .hF"); G.click("#aForms .hB"); ok("αγαπημένος: πρώτος, με καρδιά", order(G).startsWith("giatros,survivor,elf") && cards(G)[0].classList.contains("fv") && cards(G).filter((b) => b.classList.contains("fv")).length === 1, order(G));
  G.click("[data-f=elf]"); G.click("#aForms .hF"); G.click("#aForms .hB"); G = await home(T); tab(G); ok("ένας μόνο, και μένει μετά από επανεκκίνηση μαζί με την εμφάνιση", order(G).startsWith("elf,survivor") && G.ev("PLAYERS.cur().fav") === "elf" && now(G) === "giatros2", order(G));
  G.click("[data-f=elf]"); G.click("#aForms .hF"); ok("ξαναπατώντας την καρδιά φεύγει", G.ev("PLAYERS.cur().fav") === undefined, "");
  // τα χρώματα του παίκτη
  T = save("survivor"); G = await home(T); tab(G); G.click("[data-f=reindeer]"); G.click("#aForms .hB"); G.click("[data-f=survivor]"); G.click("#aForms .hB"); G.click("#aBack"); ok("κοιτάζοντας άλλους, τα χρώματα που είχε διαλέξει μένουν", app(G).coat === 0x123456, app(G).coat.toString(16));
  G.ev("globalThis.POWERS={giatros:{i:'⏱'}}"); tab(G); G.click("[data-f=giatros]"); ok("με POWERS: φαίνεται το εικονίδιό του", has(G, ".pw svg"), "");
  ok("οθόνη PLAYERS: κανένα σφάλμα", !G.stats.errors.length, G.stats.errors[0] || "0"); }

  console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
})();
