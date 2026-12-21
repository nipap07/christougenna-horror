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
    KEYS = ["sg_app", "sg_prog", "sg_pts", "sg_girl", "nk_best"],
    CHAP = ["The house", "The prison", "The last night"],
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
    // γράφει ένα τελειωμένο παιχνίδι στο ιστορικό του ενεργού παίκτη
    record(score, win) {
      const p = cur();
      p.last = score;
      p.best = Math.max(p.best, score);
      p.games++;
      p.hist.unshift({ t: Date.now(), s: score, w: !!win });
      p.hist.length = Math.min(p.hist.length, 200);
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
      if (!name) return;
      stash();
      const p = mk(name);
      D.list.push(p);
      save();
      api.use(p.id);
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
                .map((x) => "<i class=\"" + (x.w ? "w" : "") + "\">" + x.s + " <small>" + day(x.t) + "</small></i>")
                .join("")
            : "<i>no games yet</i>";
        return (
          "<div class=\"plRow" + (on ? " on" : "") + "\"><div class=\"plN\"><b>" + esc(p.name) + "</b><span>" + CHAP[p.chap] + "</span></div>" +
          "<div class=\"plS\"><b>" + p.best + "</b><span>best</span></div>" +
          "<div class=\"plS\"><b>" + p.last + "</b><span>last</span></div>" +
          "<div class=\"plS\"><b>" + p.games + "</b><span>games</span></div>" +
          "<div class=\"plH\">" + h + "</div>" +
          "<div class=\"plB\">" +
          (on ? "<em>playing</em>" : "<button data-use=\"" + p.id + "\">Play</button><button data-del=\"" + p.id + "\" class=\"x\">✕</button>") +
          "</div></div>"
        );
      })
      .join("");
    P.innerHTML =
      "<div class=\"plBox\"><h2>Players</h2><div class=\"plList\">" + rows + "</div>" +
      "<div class=\"plNew\"><input id=\"plName\" maxlength=\"14\" placeholder=\"New player name\" autocomplete=\"off\"><button id=\"plAdd\">Add</button><button id=\"plClose\">Close</button></div></div>";
    P.querySelectorAll("[data-use]").forEach((b) => (b.onclick = () => api.use(b.dataset.use)));
    P.querySelectorAll("[data-del]").forEach(
      (b) =>
        (b.onclick = () => {
          // δεύτερο πάτημα για επιβεβαίωση, χωρίς παράθυρο διαλόγου
          if (b.dataset.sure) api.remove(b.dataset.del);
          else {
            b.dataset.sure = 1;
            b.textContent = "Sure?";
          }
        }),
    );
    document.getElementById("plAdd").onclick = () => api.add(document.getElementById("plName").value);
    document.getElementById("plClose").onclick = () => (P.style.display = "none");
  }
  if (B && P) {
    B.innerHTML = "👥 " + esc(cur().name);
    B.onclick = () => {
      render();
      P.style.display = "flex";
    };
  }

  // ---- σύνδεση με το παιχνίδι ----
  if (typeof finish === "function") {
    const f0 = finish;
    finish = function (win) {
      f0(win);
      try {
        api.record(score, win);
      } catch (e) {}
    };
  }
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
  // PLAY: αν ο παίκτης έχει φτάσει πέρα από το σπίτι, διαλέγει «συνέχεια» ή «από την αρχή»
  const bp = document.getElementById("bPlay");
  if (bp && P) {
    const play0 = bp.onclick;
    const resume = (ch, pts) => {
      const t = setInterval(() => {
        if (state !== "play") return;
        clearInterval(t);
        try {
          if (pts) score = pts; // οι πόντοι που είχε όταν σταμάτησε
          if (INT.on) endIntro();
          startPrison();
          if (ch === 2) startHome();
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
    // όσο τρέχει ή περιμένει παιχνίδι, το ποσοστό μετριέται ζωντανά· αλλιώς ισχύει το αποθηκευμένο
    const prog = () => ((state === "play" || held) && typeof window.SG_PROG === "function" ? window.SG_PROG() : +ls("sg_prog") || 0);
    const keep = () => {
      ls("sg_prog", prog());
      ls("sg_pts", score);
      if (window.SG_POLE) window.SG_POLE(prog(), score);
    };
    window.SG_HOLD_GAME = () => {
      held = true;
      heldAt = performance.now();
      keep();
      if (window.__showHome) window.__showHome();
      return true;
    };
    // οι πόντοι και το ποσοστό γράφονται κάθε λίγα δευτερόλεπτα, ώστε να μη χάνονται αν κλείσει η εφαρμογή
    setInterval(() => {
      if (state === "play") keep();
    }, 4000);
    // αν χάσει, η πίστα ξεκινά πάλι από το μηδέν
    if (typeof finish === "function") {
      const f1 = finish;
      finish = function (win) {
        const r = f1.apply(this, arguments);
        if (!win) {
          // Έχασε: οι πόντοι μηδενίζονται, το κεφάλαιο μένει. Στο επόμενο PLAY διαλέγει ο ίδιος αν θα
          // ξαναρχίσει από την αρχή του κεφαλαίου (0% / 60% / 80%) ή από την αρχή του παιχνιδιού.
          const base = [0, 60, 80][cur().chap] || 0;
          ls("sg_prog", base);
          ls("sg_pts", 0);
          if (window.SG_POLE) window.SG_POLE(base, 0);
        }
        return r;
      };
    }
    const ask = (title, line, onCont, onFresh) => {
      P.innerHTML =
        "<div class=\"plBox sm\"><h2>" + title + "</h2><p>" + line + "</p>" +
        "<div class=\"plNew\"><button id=\"plCont\">▶ Continue</button><button id=\"plFresh\">↺ Start from the beginning</button><button id=\"plClose\">Back</button></div></div>";
      P.style.display = "flex";
      document.getElementById("plCont").onclick = () => {
        P.style.display = "none";
        onCont();
      };
      document.getElementById("plFresh").onclick = () => {
        P.style.display = "none";
        onFresh();
      };
      document.getElementById("plClose").onclick = () => (P.style.display = "none");
    };
    const fresh = () => {
      api.resetChapter();
      ls("sg_prog", 0);
      ls("sg_pts", 0);
    };
    bp.onclick = function () {
      const p = cur();
      if (!DEST_OK()) return play0.call(bp);
      const line = "<b>" + prog() + "%</b> &nbsp;·&nbsp; ★ <b>" + (held ? score : +ls("sg_pts") || 0) + "</b>";
      if (held) {
        // το παιχνίδι περιμένει παγωμένο: συνέχεια στο ίδιο σημείο
        return ask(esc(p.name), line, () => {
          held = false;
          document.getElementById("home").style.display = "none";
          const d = performance.now() - heldAt;
          tStart += d;
          if (typeof P8 !== "undefined" && P8.dl) P8.dl += d;
          state = "play";
        }, () => {
          fresh();
          location.href = location.pathname;
        });
      }
      if (!p.chap) return play0.call(bp);
      ask(esc(p.name), "You reached: <b>" + CHAP[p.chap] + "</b><br>" + line, () => {
        const pts = +ls("sg_pts") || 0;
        resume(p.chap, pts);
        play0.call(bp);
      }, () => {
        fresh();
        play0.call(bp);
      });
    };
  }
  // το PLAY ζητά πρώτα προορισμό στον χάρτη· μέχρι τότε αφήνουμε το παλιό κουμπί να το χειριστεί
  function DEST_OK() {
    return typeof window.SG_DEST !== "function" || !!window.SG_DEST();
  }
  return api;
})();
