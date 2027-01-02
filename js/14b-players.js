// Παίκτες: λίστα με ονόματα, σκορ και ιστορικό, αποθηκευμένη στη συσκευή (localStorage "sg_players").
//
// Κάθε παίκτης κρατά: καλύτερο και τελευταίο σκορ, πόσα παιχνίδια έπαιξε, τα 200 πιο πρόσφατα σκορ,
// την εμφάνιση που διάλεξε, MAN ή LADY, και το κεφάλαιο όπου έφτασε (σπίτι, φυλακή, τελικό). Όταν
// πατήσει PLAY και έχει φτάσει πέρα από το σπίτι, ρωτιέται αν θέλει να συνεχίσει από εκείνο το
// κεφάλαιο ή να ξεκινήσει από την αρχή.
//
// Η αλλαγή παίκτη ξαναφορτώνει τη σελίδα: τα υπόλοιπα αρχεία διαβάζουν τις ρυθμίσεις τους από τα
// παλιά κλειδιά (sg_app, sg_prog, sg_girl, nk_best), οπότε εδώ απλώς τα αντιγράφουμε από και προς
// τον ενεργό παίκτη.
const PLAYERS = (function () {
  const KEY = "sg_players",
    KEYS = ["sg_app", "sg_prog", "sg_pts", "sg_girl", "sg_lady", "nk_best", "sg_ck", "sg_lv", "sg_at"],
    CHAP = ["🏠", "⛓", "🌙"], // σπίτι, φυλακή, τελευταία νύχτα
    get = (k) => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set = (k, v) => {
      try {
        if (v == null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
      } catch (e) {}
    };
  let D;
  try {
    D = JSON.parse(get(KEY) || "null");
  } catch (e) {
    D = null;
  }
  const mk = (name) => ({
    id: "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    name,
    best: 0,
    last: 0,
    games: 0,
    chap: 0,
    hist: [],
    keys: {},
  });
  if (!D || !D.list || !D.list.length) {
    // πρώτη φορά: ό,τι υπήρχε ήδη στη συσκευή γίνεται ο «Player 1»
    const p = mk("Player 1");
    p.best = +get("nk_best") || 0;
    D = { active: p.id, list: [p] };
  }
  const cur = () => D.list.find((p) => p.id === D.active) || D.list[0],
    stash = () => {
      const p = cur();
      KEYS.forEach((k) => (p.keys[k] = get(k)));
    },
    save = () => set(KEY, JSON.stringify(D));
  save();

  const api = {
    cur,
    save,
    // γράφει ένα τελειωμένο παιχνίδι στο ιστορικό του ενεργού παίκτη
    // τα περισσότερα αστέρια που έχει μαζέψει ο παίκτης σε μια πίστα
    stars(id, n) {
      const p = cur(),
        lv = (p.lv = p.lv || {}),
        r = (lv[id] = lv[id] || { best: 0, last: 0, games: 0, done: false }),
        k = POW.marked(id) ? "pstars" : "stars"; // με ήρωα που έχει ιδιότητα: χωριστά (js/34-powers.js)
      r[k] = Math.max(r[k] || 0, n);
      save();
    },
    // Το καλύτερο ποσοστό του παίκτη σε μια πίστα: μόνο ανεβαίνει, δεν το μηδενίζει ούτε η ήττα ούτε το «από την αρχή».
    pct(id, n) {
      const p = cur(),
        lv = (p.lv = p.lv || {}),
        r0 = lv[id],
        // παλιός παίκτης χωρίς καρτέλα Πόλου: κρατά τα συνολικά του νούμερα
        r = r0 || (id === "pole" && !Object.keys(lv).length ? { best: p.best, last: p.last, games: p.games, done: false } : { best: 0, last: 0, games: 0, done: false });
      n = Math.max(0, Math.min(100, Math.round(+n || 0)));
      if (n <= (r.pc || 0)) return;
      r.pc = n;
      lv[id] = r;
      save();
    },
    record(score, win) {
      const p = cur();
      p.last = score;
      const pw = POW.marked(); // πέρασμα με ιδιότητα: τα ρεκόρ του δεν αγγίζουν τα παλιά
      if (!pw) p.best = Math.max(p.best, score);
      p.games++;
      p.hist.unshift(Object.assign({ t: Date.now(), s: score, w: !!win }, pw ? { p: 1 } : {}));
      p.hist.length = Math.min(p.hist.length, 200);
      // ρεκόρ και προηγούμενο σκορ ΑΝΑ ΠΙΣΤΑ (βλ. js/30-levels.js)· «done» σημαίνει ότι κατακτήθηκε ο στόχος της
      const id = (typeof LV !== "undefined" && LV.cur) || "pole",
        lv = (p.lv = p.lv || {}),
        r = (lv[id] = lv[id] || { best: 0, last: 0, games: 0, done: false });
      r.last = score;
      if (pw) r.pb = Math.max(r.pb || 0, score);
      else r.best = Math.max(r.best, score);
      r.games++;
      // Ο Πόλος έχει κι άλλες «νίκες» στη μέση (τέλος νύχτας). Κατακτημένος θεωρείται μόνο όταν
      // πετύχει ο στόχος του: να κοπούν και τα τρία καλώδια (P8.end).
      if (win && (id !== "pole" || (typeof P8 !== "undefined" && P8.end))) {
        r.done = true;
        if (id === "pole") p.chap = 0;
      }
      save();
    },
    chapter(n) {
      const p = cur();
      if (n > p.chap) {
        p.chap = n;
        save();
      }
    },
    resetChapter() {
      cur().chap = 0;
      save();
    },
    use(id) {
      if (id === D.active) return;
      stash();
      D.active = id;
      const p = cur();
      KEYS.forEach((k) => set(k, p.keys[k] == null ? null : p.keys[k]));
      save();
      location.href = location.pathname;
    },
    add(name) {
      name = String(name || "").trim().slice(0, 14);
      if (!name || api.busy) return;
      api.busy = true;
      stash();
      const p = mk(name);
      D.list.push(p);
      save();
      api.use(p.id);
    },
    // Για τη μεταφορά στην εγκατεστημένη εφαρμογή (js/14c-move.js)
    pack() {
      stash();
      return JSON.parse(JSON.stringify(D));
    },
    // Γράφει ολόκληρη την κατάσταση και ξανανοίγει τη σελίδα, ώστε να τη διαβάσουν όλα από την αρχή.
    unpack(d) {
      D = d;
      const p = cur();
      KEYS.forEach((k) => set(k, p.keys[k] == null ? null : p.keys[k]));
      save();
      location.href = location.pathname;
    },
    remove(id) {
      if (D.list.length < 2 || id === D.active) return;
      D.list = D.list.filter((p) => p.id !== id);
      save();
      render();
    },
  };

  // ---- οθόνη ----
  const P = document.getElementById("plPanel"),
    B = document.getElementById("bPlayers"),
    esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    day = (t) => {
      const d = new Date(t);
      return d.getDate() + "/" + (d.getMonth() + 1);
    };
  function render() {
    const rows = D.list
      .slice()
      .sort((a, b) => b.best - a.best)
      .map((p) => {
        const on = p.id === D.active,
          h = p.hist.length
            ? p.hist
                .slice(0, 5)
                .map((x) => "<i class=\"" + (x.w ? "w" : "") + "\">" + (x.p ? "⚡" : "") + x.s + " <small>" + day(x.t) + "</small></i>")
                .join("")
            : "";
        return (
          "<div class=\"plRow" + (on ? " on" : "") + "\"><div class=\"plN\"><b>" + esc(p.name) + "</b></div>" +
          ICONS.html(
            "<div class=\"plS\"><span>" + CHAP[p.chap] + "</span></div>" +
              "<div class=\"plS\"><span>🏆</span><b>" + p.best + "</b></div>" +
              "<div class=\"plS\"><span>🕘</span><b>" + p.last + "</b></div>" +
              "<div class=\"plS\"><span>🎮</span><b>" + p.games + "</b></div>",
          ) +
          "<div class=\"plH\">" + h + "</div>" +
          "<div class=\"plB\">" +
          (on ? "<em>" + ICONS.html("▶") + "</em>" : "<button data-use=\"" + p.id + "\">Play</button><button data-del=\"" + p.id + "\" class=\"x\" aria-label=\"Delete player\">" + ICONS.html("✕") + "</button>") +
          "</div></div>"
        );
      })
      .join("");
    P.innerHTML =
      "<div class=\"plBox\"><h2 aria-label=\"Players\">" + ICONS.html("👥") + "</h2><div class=\"plList\">" + rows + "</div>" +
      "<div class=\"plNew\"><input id=\"plName\" maxlength=\"14\" aria-label=\"New player name\" autocomplete=\"off\" autocapitalize=\"words\" spellcheck=\"false\"><button id=\"plAdd\">" + ICONS.html("➕") + "Add</button><button id=\"plOut\" aria-label=\"Copy progress\">" + ICONS.svg("copy") + "Copy</button><button id=\"plIn\" aria-label=\"Paste progress\">" + ICONS.svg("paste") + "Paste</button><button id=\"plClose\">Close</button></div></div>";
    if (typeof PASSCODE !== "undefined") PASSCODE.wire(document.getElementById("plOut"), document.getElementById("plIn"));
    document.getElementById("plName").style.backgroundImage = ICONS.url("✏", "#a99b89");
    P.querySelectorAll("[data-use]").forEach((b) => (b.onclick = () => api.use(b.dataset.use)));
    P.querySelectorAll("[data-del]").forEach(
      (b) =>
        (b.onclick = () => {
          // δεύτερο πάτημα για επιβεβαίωση, χωρίς παράθυρο διαλόγου
          if (b.dataset.sure) performance.now() - b.dataset.sure > 500 && api.remove(b.dataset.del);
          else {
            b.dataset.sure = performance.now();
            b.textContent = "Sure?";
          }
        }),
    );
    document.getElementById("plAdd").onclick = () => api.add(document.getElementById("plName").value);
    document.getElementById("plName").onkeydown = (e) => e.key === "Enter" && document.getElementById("plAdd").onclick();
    document.getElementById("plClose").onclick = () => (P.style.display = "none");
  }
  if (B && P) {
    B.innerHTML = ICONS.html("👥") + esc(cur().name);
    B.onclick = () => {
      render();
      P.style.display = "flex";
    };
  }

  // ---- σύνδεση με το παιχνίδι ----
  if (typeof finish === "function") {
    const f0 = finish;
    finish = function (win) {
      if (state === "over") return;
      f0(win);
      try {
        api.record(score, win);
      } catch (e) {}
    };
  }
  // Τα startPrison / startHome ορίζονται σε αρχεία που φορτώνουν ΜΕΤΑ από αυτό, γι' αυτό τα
  // «τυλίγουμε» μόλις φορτωθεί όλη η σελίδα (αλλιώς το κεφάλαιο δεν καταγραφόταν ποτέ).
  addEventListener("DOMContentLoaded", () => {
    if (typeof startPrison === "function") {
      const s0 = startPrison;
      startPrison = function () {
        api.chapter(1);
        return s0.apply(this, arguments);
      };
    }
    if (typeof startHome === "function") {
      const s0 = startHome;
      startHome = function () {
        api.chapter(2);
        return s0.apply(this, arguments);
      };
    }
  });
  // PLAY: αν ο παίκτης έχει φτάσει πέρα από το σπίτι, διαλέγει «συνέχεια» ή «από την αρχή»
  const bp = document.getElementById("bPlay");
  if (bp && P) {
    const play0 = bp.onclick;
    const resume = (ch, pts) => {
      const t = setInterval(() => {
        if (state !== "play") return;
        clearInterval(t);
        try {
          if (INT.on) endIntro();
          if (ch) startPrison();
          else houseLoad(ls("sg_ck"));
          if (ch === 2) startHome();
          if (pts) score = pts;
          hud();
        } catch (e) {
          console.error(e);
        }
      }, 200);
    };
    // ---- Home χωρίς να χαθεί το παιχνίδι ----
    // Όταν ο παίκτης πατά Home μέσα από το παιχνίδι, το παιχνίδι μένει παγωμένο πίσω από την αρχική
    // οθόνη. Στο επόμενο PLAY διαλέγει: συνέχεια ακριβώς από εκεί (ίδια θέση, ίδιοι πόντοι) ή από την αρχή.
    let held = false,
      heldAt = 0;
    const ls = (k, v) => {
      try {
        if (v === undefined) return localStorage.getItem(k);
        localStorage.setItem(k, String(v));
      } catch (e) {}
      return null;
    };
    const onPole = () => typeof LV === "undefined" || LV.cur === "pole";
    // όσο τρέχει ή περιμένει ο Πόλος, το ποσοστό του μετριέται ζωντανά· αλλιώς ισχύει το αποθηκευμένο
    const prog = () => (onPole() && (state === "play" || held) && typeof window.SG_PROG === "function" ? window.SG_PROG() : +ls("sg_prog") || 0);
    const keep = () => {
      if (!onPole()) return LVL.save(); // οι άλλες πίστες γράφονται στο js/31-level-run.js
      ls("sg_at", "pole"); // πού έπαιζε τελευταία: από εκεί συνεχίζει το PLAY
      ls("sg_prog", prog());
      ls("sg_pts", score);
      if (INT.done && TK.s > 0 && TK.s < 21) ls("sg_ck", houseSave());
      api.pct("pole", prog());
      if (window.SG_POLE) window.SG_POLE();
    };
    window.SG_HOLD_GAME = () => {
      held = true;
      heldAt = P8.pausedAt();
      keep();
      if (window.__showHome) window.__showHome();
      return true;
    };
    // γράφεται κάθε λίγα δευτερόλεπτα, και τη στιγμή που ο παίκτης φεύγει σε άλλη εφαρμογή, ώστε να μη χάνεται αν κλείσει
    setInterval(() => state === "play" && keep(), 4000);
    document.addEventListener("visibilitychange", () => document.hidden && state === "play" && keep());
    // αν χάσει, η πίστα ξεκινά πάλι από το μηδέν
    if (typeof finish === "function") {
      const f1 = finish;
      finish = function (win) {
        const r = f1.apply(this, arguments);
        if (!win && onPole()) {
          // Έχασε: οι πόντοι μηδενίζονται, το κεφάλαιο μένει. Στο επόμενο PLAY διαλέγει ο ίδιος αν θα
          // ξαναρχίσει από την αρχή του κεφαλαίου (0% / 60% / 80%) ή από την αρχή του παιχνιδιού.
          if (window.SG_PROG) api.pct("pole", window.SG_PROG());
          const base = [0, 60, 80][cur().chap] || 0;
          ls("sg_prog", base);
          ls("sg_pts", 0);
          if (window.SG_POLE) window.SG_POLE();
        }
        return r;
      };
    }
    // ---- Καρτέλα προορισμού στον χάρτη ----
    // Πατώντας έναν προορισμό ανοίγει δίπλα του μια καρτέλα: ρεκόρ, καλύτερο ποσοστό (όχι του τελευταίου
    // παιχνιδιού, πρόοδος, και δύο κουμπιά — από την αρχή ή συνέχεια από εκεί που είχε μείνει.
    const wm = document.getElementById("wmap"),
      pole = document.getElementById("pole"),
      pole0 = pole && pole.onclick,
      card = document.createElement("div");
    card.id = "dCard";
    if (wm) wm.appendChild(card);
    const fresh = () => {
      api.resetChapter();
      ls("sg_ck", "");
      ls("sg_prog", 0);
      ls("sg_pts", 0);
      if (typeof REW !== "undefined") REW.fresh("pole");
    };
    const closeCard = () => (card.style.display = "none");
    // το παιχνίδι περίμενε παγωμένο: συνέχεια στο ίδιο ακριβώς σημείο
    const wake = () => {
      closeCard();
      if (pole0) pole0.call(pole);
      held = false;
      document.getElementById("home").style.display = "none";
      const d = performance.now() - heldAt;
      tStart += d;
      if (typeof P8 !== "undefined" && P8.dl) P8.dl += d;
      state = "play";
      initAudio();
    };
    window.SG_WAKE = wake;
    window.SG_HELD = () => (held ? LV.cur : ""); // ποια πίστα περιμένει
    const go = (cont) => {
      const p = cur(),
        was = held && onPole();
      if (was && cont) return wake();
      closeCard();
      if (pole0) pole0.call(pole); // ορίζει τον προορισμό και κλείνει τον χάρτη
      // αν περίμενε άλλη πίστα, είναι ήδη γραμμένη και συνεχίζει όποτε τη διαλέξει
      if (!was) held = false;
      if (LVL.on) LVL.stop();
      if (was || (!cont && INT.done)) {
        // καινούργιο παιχνίδι πάνω από παγωμένο, ή αφού παίχτηκε ήδη ο Πόλος σε αυτή τη σελίδα (Πόλος, πίστα, Πόλος:
        // ο παίκτης έμενε στο κενό πάνω από την αυλή): καθαρό ξεκίνημα με φρέσκια σελίδα
        // Η καρτέλα του Πόλου ανοίγει μόνη της μετά (js/30-levels.js). Αλλιώς το PLAY θα συνέχιζε την πίστα που έπαιζε τελευταία.
        fresh();
        ls("sg_at", "pole");
        try {
          sessionStorage.setItem("sg_next", "pole");
        } catch (e) {}
        location.href = location.pathname;
        return;
      }
      if (cont && (p.chap || ls("sg_ck"))) resume(p.chap, +ls("sg_pts") || 0);
      else fresh();
      play0.call(bp);
    };
    const openCard = () => {
      if (!wm || !pole) return;
      const p0 = cur(),
        // τα νούμερα της καρτέλας είναι της πίστας· για παλιούς παίκτες ισχύουν τα συνολικά τους
        rec = (p0.lv && p0.lv.pole) || p0,
        p = Object.assign({}, p0, { best: rec.best, last: rec.last, games: rec.games }),
        goal = typeof LV !== "undefined" ? LV.get("pole").goal : null,
        wait = held && onPole(),
        can = wait || p.chap > 0 || !!ls("sg_ck"),
        pr = prog(), // ως πού έχει φτάσει το παιχνίδι που περιμένει
        top = LV.best("pole"), // το καλύτερό του
        pts = wait ? score : +ls("sg_pts") || 0;
      card.innerHTML =
        "<button class=\"cls\" aria-label=\"Close\">" + ICONS.html("✕") + "</button>" +
        "<div class=\"dT\">North Pole</div><div class=\"dS\">" + esc(p.name) + "</div>" +
        (goal ? "<div class=\"dGoal\" title=\"" + goal[1] + "\">" + ICONS.html("🏠 ➜ " + goal[0]) + "</div>" : "") +
        "<div class=\"dBar\"><i style=\"width:" + top + "%\"></i></div>" +
        "<div class=\"dRow\"><span class=\"dTop\">" + top + "%</span>" + (can ? "<b>" + ICONS.html("💾 " + (wait ? "⏸" : CHAP[p.chap] || CHAP[0])) + " " + pts + "</b>" : "") + "</div>" +
        "<div class=\"dRow\"><span>" + ICONS.html("🏆") + "</span><b>" + p.best + "</b></div>" +
        (typeof REW !== "undefined" ? REW.row("pole") : "") +
        "<div class=\"dBtns\">" +
        (can ? "<button class=\"dGo\" id=\"dCont\">" + ICONS.html("▶") + "Continue<em>" + pr + "%</em></button>" : "") +
        "<button class=\"" + (can ? "dAlt" : "dGo") + "\" id=\"dNew\">" + ICONS.html(can ? "↺" : "▶") + (can ? "Start from the beginning" : "Start") + "</button></div>";
      card.style.display = "block";
      // δίπλα στον προορισμό: δεξιά του αν χωράει, αλλιώς αριστερά· πάντα μέσα στην οθόνη
      const r = bRect(pole),
        cw_ = card.offsetWidth,
        ch_ = card.offsetHeight,
        W = VW(),
        H = VH();
      let x = r.right + 14;
      if (x + cw_ > W - 10) x = r.left - cw_ - 14;
      x = Math.max(10, Math.min(W - cw_ - 10, x));
      const y = Math.max(10, Math.min(H - ch_ - 10, (r.top + r.bottom) / 2 - ch_ / 2));
      card.style.left = x + "px";
      card.style.top = y + "px";
      card.querySelector(".cls").onclick = closeCard;
      card.querySelector("#dNew").onclick = () => window.SG_GATE(() => go(false));
      const c = card.querySelector("#dCont");
      if (c) c.onclick = () => window.SG_GATE(() => go(true));
    };
    if (pole) {
      pole.onclick = openCard;
      const mb = document.getElementById("mBack");
      if (mb) mb.addEventListener("click", closeCard);
    }
    // Ξεκίνημα άλλης πίστας από τον χάρτη (js/31-level-run.js): ορίζει προορισμό και ξεκινά το παιχνίδι
    window.SG_START = (id) => {
      held = false;
      if (LVL.on) LVL.stop();
      if (id) LV.cur = id;
      closeCard();
      if (pole0) pole0.call(pole);
      play0.call(bp);
    };
    // PLAY: συνεχίζει κατευθείαν από εκεί που είχε μείνει ο παίκτης (παγωμένο παιχνίδι ή κεφάλαιο).
    // Το «από την αρχή» υπάρχει στην καρτέλα του προορισμού, στον χάρτη. Σε καινούργιο παίκτη, ή όταν ο Πόλος
    // έχει τελειώσει, ανοίγει ο χάρτης με την καρτέλα της επόμενης πίστας έτοιμη.
    bp.onclick = function () {
      const p = cur(),
        at = ls("sg_at");
      if (held) return wake();
      if (at && at !== "pole" && LV.state(at) === "open" && LVL.saved(at)) return LVL.play(at, true);
      if (DEST_OK() && (p.chap || ls("sg_ck"))) return go(true);
      if (!DEST_OK() || LV.rec("pole").done) {
        document.getElementById("bMap").onclick();
        return LV.openNext();
      }
      return play0.call(bp);
    };
  }
  // το PLAY ζητά πρώτα προορισμό στον χάρτη· μέχρι τότε αφήνουμε το παλιό κουμπί να το χειριστεί
  function DEST_OK() {
    return typeof window.SG_DEST !== "function" || !!window.SG_DEST();
  }
  return api;
})();
