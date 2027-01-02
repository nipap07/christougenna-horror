// Καθόλου γράμματα: ό,τι κείμενο εμφανίζεται σε μενού, εισαγωγή, διαλόγους και οθόνες τέλους γίνεται
// εικονίδιο. Δεν αλλάζουμε τα κείμενα του Πέτρου μέσα στον κώδικα· τα «μεταφράζουμε» την ώρα που
// εμφανίζονται. Με ?text στη διεύθυνση το παιχνίδι δείχνει τα αρχικά κείμενα.
//  1. Γνωστές φράσεις έχουν δικό τους εικονίδιο (πίνακας DICT).
//  2. Ό,τι άλλο περιέχει γράμματα χάνει τα γράμματα και κρατά αριθμούς, εικονίδια και σύμβολα.
// Εξαιρούνται: ΟΛΑ τα κουμπιά (κρατούν τις λέξεις τους, όπως πριν), ο τίτλος του παιχνιδιού, τα ονόματα των παικτών, τα ονόματα των τόπων στον χάρτη, οι λέξεις της σπανιότητας στα κουτιά, τα
// σημειώματα (έχουν δικές τους εικόνες στο js/13b-guide.js) και τα κουμπιά αφής (έχουν ήδη εικονίδια).
(function () {
  if (typeof GUIDE === "undefined" || !GUIDE.on) return;
  const DICT = [
    // αρχική, εμφάνιση, χάρτης
    [/^MAN$/, "👨"],
    [/^LADY$/, "👩"],
    [/^PLAY$/, "▶"],
    [/^Done$/, "✔"],
    [/^Colors$/, ""],
    [/^Skin$/, "✋"],
    [/^Coat$/, "🧥"],
    [/^Pants$/, "👖"],
    [/^Hat$/, "🧢"],
    [/^Some things are better left in the dark\.$/, ""],
    // οθόνη έναρξης / τέλους, μενού εξόδου
    [/^Start$/, "▶"],
    [/^Retry$/, "↺"],
    [/^Next night$/, "▶ 🌙"],
    [/^Home$/, "🏠"],
    [/^Continue$/, "▶"],
    [/^Exit$/, "⏏"],
    [/^Close$/, "✕"],
    [/^To be continued/, "⏳ …"],
    // παίκτες
    [/^Players$/, "👥"],
    [/^Add$/, "➕"],
    [/^Play$/, "▶"],
    [/^playing$/, "🎮"],
    [/^paused$/, "⏸"],
    [/^best$/, "🏆"],
    [/^last$/, "⏱️"],
    [/^games$/, "🎮"],
    [/^The house$/, "🏠"],
    [/^The prison$/, "⛓️"],
    [/^The last night$/, "🌙"],
    // καρτέλα προορισμού
    [/^Progress$/, "📊"],
    [/Record$/, "🏆"],
    [/^Last game$/, "⏱️"],
    [/^Saved game$/, "💾"],
    [/Start from the beginning$/, "↺"],
    [/Start$/, "▶"],
    // χρηματοκιβώτιο και πίνακας καλωδίων
    [/^Warden's safe$/, "🔐"],
    [/^OPEN$/, "🔓"],
    [/^Electrical panel$/, "⚡ ✂️"],
    [/^Which wire do you cut/, "❓ ➜ 💣"],
    [/^(RED|BLUE|GREEN)$/, "✂️"],
    // εισαγωγή
    [/^THE NORTH POLE$/, "🧭 ❄️"],
    [/^A blizzard\. No stars/, "🌨️ 🌑 🧍⬇️"],
    [/^A blizzard\. A key is hidden/, "👣 ➜ ⬆️ 🔑"],
    [/^A NOTE UNDER THE KEY$/, "🔑 📜"],
    [/^Go to the General's house\.$/, "➜ 🏚️ 🎖️"],
    [/^SANTA'S HOUSE$/, "🏚️"],
    [/^Tap to continue$/, "👆"],
    [/^Tap the door$/, "👆 🚪"],
    [/^(Tap|Click) /, "👆"],
  ];
  // πού ΔΕΝ πειράζουμε το κείμενο
  const SKIP = "button, a, .tb, #hT, .plN b, #dCard .dT, #dCard .dS, svg, #note, #touch, .gx, script, style, input, textarea, #gChip, #gToast, #gArrow, #lvChip, .rdSign, #rdOdds .sort, .hN, #ldRep, #say";
  // κείμενα που απλώς εξαφανίζονται: οδηγίες πληκτρολογίου, η παλιά περιγραφή της οθόνης έναρξης
  const DROP = "#hint, #op, #aTit";
  const LET = /[A-Za-z\u0370-\u03ff\u1f00-\u1fff]/;
  const conv = (node) => {
    const t = node.nodeValue;
    if (!t || !LET.test(t)) return;
    const el = node.parentElement;
    if (!el || el.closest(SKIP)) return;
    const s = t.trim();
    let out;
    if (/^Whitegrave$/.test(s)) return; // ο τίτλος του παιχνιδιού μένει
    if (el.closest(DROP) && !el.closest(".lvEnd, .lvNext")) out = "";
    else if (el.closest("#idlg b")) out = WHO(s); // διάλογος: ποιος μιλά και τι λέει, με εικόνες (js/16-dialogue.js)
    else if (el.closest("#idlg p")) out = SAYS(s);
    else {
      const d = DICT.find((q) => q[0].test(s));
      out = d
        ? d[1]
        : s
            .replace(/[A-Za-z\u0370-\u03ff\u1f00-\u1fff][A-Za-z\u0370-\u03ff\u1f00-\u1fff'’]*/g, "")
            .replace(/[,;:.!?()"“”'’—–-]+/g, " ")
            .replace(/\s{2,}/g, " ")
            .trim();
    }
    if (out === t) return;
    // ό,τι έγινε emoji εμφανίζεται με τα εικονίδια του παιχνιδιού
    let h = ICONS.html(out);
    if (h === out) return void (node.nodeValue = out);
    if (el.closest("#idlg p")) h = "<i>" + h.replace(/ · /g, "</i><i>") + "</i>"; // κάθε σκέψη στη δική της σειρά
    const box = document.createElement("span");
    box.innerHTML = h;
    node.replaceWith(...box.childNodes);
  };
  const walk = (root) => {
    if (root.nodeType === 3) return conv(root);
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(conv);
  };
  addEventListener("DOMContentLoaded", () => {
    document.getElementById("idlg").classList.add("pics");
    walk(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === "characterData") conv(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
  });

  // Οθόνη τέλους του Πόλου: αποτέλεσμα, πόντοι, ρεκόρ και νύχτα, χωρίς την ιστορία σε λόγια.
  addEventListener("DOMContentLoaded", () => {
    if (typeof finish !== "function") return;
    const f0 = finish;
    finish = function (win) {
      const r = f0.apply(this, arguments);
      if (typeof LV !== "undefined" && LV.cur !== "pole") return r;
      const all = win && P8.end; // κόπηκαν και τα τρία καλώδια: η πίστα κατακτήθηκε
      $("ov").classList.toggle("lost", !win);
      $("ot").innerHTML = ICONS.html(all ? "🏆 ✓" : win ? "🏁 ✓" : deathBy === "bomb" ? "💥" : deathBy === "fall" ? "💔" : "🎖️");
      $("op").innerHTML = ICONS.html("<span>★ " + score + "</span><span>🏆 " + LV.rec("pole").best + "</span><span>🌙 " + dif + "</span>");
      return r;
    };
  });
})();
