// Οι παίκτες της ιστορίας (Appearance ➜ Players): κάρτες, η σελίδα του καθενός και οι εμφανίσεις του.
// Μην μπερδεύεται με το js/14b-players.js, που είναι τα προφίλ όσων παίζουν στο ίδιο κινητό.
//
// ΤΡΕΙΣ ΟΘΟΝΕΣ, μία δουλειά η καθεμιά:
//   κάρτες       ποιον κοιτάμε. Πρώτος ο αγαπημένος, μετά με τη σειρά της σπανιότητας (js/31f-rarity.js)
//   σελίδα       SELECT, καρδιά, Skins, και μια θέση για την ιδιότητά του. Κλειδωμένος: στη θέση του SELECT ο τρόπος που κερδίζεται
//                δεξιά το πινακάκι της αναβάθμισης (js/33b1-grow.js)
//   εμφανίσεις   η κανονική και η σκοτεινή. Το πάτημα σε μια ανοιχτή τη διαλέγει αμέσως
//                στους Common: ο άντρας και η Lady (απόφαση του Πέτρου, 1/1/2027)
// Στο βάθρο φαίνεται πάντα αυτός που κοιτάμε (SG_FORM.show), χωρίς να διαλεχτεί. Το μοντέλο ενός τέρατος κατεβαίνει μόνο τότε.
//
// ΚΛΕΙΔΙΑ. Μια εμφάνιση είναι μία μορφή του SG_FORM: «giatros» και «giatros2». Ο δρόμος, τα δώρα και οι παλιές αποθηκεύσεις ξέρουν μόνο
// αυτά, και δεν αλλάζουν. Ένας παίκτης είναι ανοιχτός όταν έχει ανοίξει έστω μία από τις εμφανίσεις του.
//
// ΙΔΙΟΤΗΤΑ. Αν υπάρχει POWERS[κλειδί].i (emoji του παιχνιδιού ή έτοιμο svg), φαίνεται δίπλα στην καρδιά. Αν όχι, τίποτα.
// POWERS[κλειδί].up = η εμφάνιση την έχει πιο δυνατή: στην κάρτα της μπαίνει η ίδια εικόνα με ένα βέλος προς τα πάνω.
//
// Αποθήκευση, στο ενεργό προφίλ: p.fav = ο αγαπημένος, p.skin = { κλειδί: η εμφάνιση που διάλεξε τελευταία }.
const HEROES = (() => {
  const F = window.SG_FORM.all,
    ORDER = ["survivor", "elf", "reindeer", "santa", "giatros", "archiereas", "chasapis", "thermastis", "plasma", "nutcracker", "shade"],
    PIC = ["survivor", "elf", "reindeer", "santa", "shade"], // η σειρά τους στο assets/ui/faces_c.webp, πάνω άντρας και κάτω γυναίκα
    HEART = "M256 464C120 368 40 288 40 184 40 110 96 60 160 60c42 0 76 22 96 58 20-36 54-58 96-58 64 0 120 50 120 124 0 104-80 184-216 280z",
    root = $("aForms"),
    apr = $("apr"),
    P = () => PLAYERS.cur(),
    base = (k) => F[k].of || k,
    skins = (k) => [k, k + "2"].filter((q) => F[q]),
    name = (k) => (k === "reindeer" && HUMAN.lady(k) ? "Grandma" : F[k].n),
    open = (k) => skins(k).some(REW.has),
    // ποια εμφάνισή του δείχνουμε: αυτή που φορά τώρα, αλλιώς η τελευταία που διάλεξε, αλλιώς όποια έχει
    look = (k) => {
      const now = window.SG_FORM.now(),
        s = (P().skin || {})[k];
      return base(now) === k ? now : s && F[s] && REW.has(s) ? s : skins(k).find(REW.has) || k;
    },
    face = (k) => {
      const i = PIC.indexOf(k),
        m = ["santa2", "shade2"].indexOf(k); // οι σκοτεινές τους έχουν δική τους εικόνα (assets/ui/mythic_c.webp)
      if (m >= 0) return "<i class=\"pt_ myP\" style=\"--i:" + m + ";--r:0\"></i>";
      return i < 0 ? "<i class=\"pt_ lkP\" style=\"--i:" + REW.MONS.indexOf(base(k)) + ";--r:" + (F[k].of ? 1 : 0) + "\"></i>" : "<i class=\"pt_ fcP\" style=\"--i:" + i + ";--r:" + fm(k) + "\"></i>";
    },
    heart = () => "<svg class=\"ic hrt\" viewBox=\"0 0 512 512\" aria-hidden=\"true\"><path d=\"" + HEART + "\"/></svg>",
    // General και Shadow έχουν σχεδόν την ίδια κουκούλα: στη σιλουέτα τους μένουν τα μάτια, κεχριμπαρένια λοξά και άσπρα στρογγυλά
    eyes = (k) => (k === "santa" || k === "shade" ? "<i class=\"ey_" + (k === "santa" ? " am" : "") + "\"></i>" : ""),
    lock = "<i class=\"lkI\">" + ICONS.html("🔒") + "</i>",
    fm = (k) => (HUMAN.lady(k) ? 1 : 0), // γυναίκα μόνο στους Common, και ο καθένας χωριστά
    long = (k) => (name(k).length > 12 ? " lg" : ""), // μεγάλο όνομα (The Deathbringer): δύο σειρές στην κάρτα, μικρότερα γράμματα στη σελίδα
    power = (k) => {
      const w = typeof POWERS === "undefined" ? null : POWERS,
        i = w && w[k] && w[k].i;
      return i ? "<span class=\"pw\">" + (/^</.test(i) ? i : ICONS.html(i)) + "</span>" : "";
    },
    stronger = (k) => {
      const w = typeof POWERS === "undefined" ? null : POWERS[k];
      return w && w.up ? "<i class=\"upP\">" + w.i + "<svg class=\"ic upA\" viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M32 5L58 33H43V59H21V33H6z\"/></svg></i>" : "";
    };
  let at = null, // ο παίκτης της ανοιχτής σελίδας
    sk = false, // οι εμφανίσεις του
    sig = "";

  const cards = () => {
    const f = P().fav,
      now = window.SG_FORM.now();
    return (
      "<div class=\"hG\">" +
      ORDER.slice()
        .sort((a, b) => (b === f) - (a === f))
        .map((k) => {
          const r = RARITY.form(k),
            c = (open(k) ? "" : " lk") + (base(now) === k ? " on" : "") + (f === k ? " fv" : "");
          return "<button class=\"fm hc r" + r + c + "\" data-f=\"" + k + "\" aria-label=\"" + name(k) + ", " + RARITY.NAME[r] + (open(k) ? "" : ", locked") + "\">" + face(look(k)) + (open(k) ? "" : eyes(k)) + RARITY.stars(r) + (open(k) ? "" : lock) + (f === k ? heart() : "") + "<b class=\"nm" + long(k) + "\">" + name(k) + "</b></button>";
        })
        .join("") +
      "</div>"
    );
  };
  // κεφαλίδα της σελίδας: πίσω, όνομα, αστέρια
  const head = (r) => "<div class=\"hT\"><button class=\"hB\" aria-label=\"Back\">" + ICONS.svg("left") + "Back</button></div><h3 class=\"hN r" + r + long(at) + "\">" + name(at) + "</h3>" + RARITY.stars(r);
  // ο Common που βλέπουμε έχει άλλο σώμα από αυτό που είναι φορτωμένο
  const off = () => at && !sk && HUMAN.LADY.includes(at) && !!fm(at) !== !!HUMAN.girl;
  const page = () => {
    const k = look(at),
      own = open(at),
      on = base(window.SG_FORM.now()) === at,
      many = skins(at),
      two = HUMAN.LADY.includes(at); // οι εμφανίσεις ενός Common είναι ο άντρας και η Lady, ανοιχτές και οι δύο
    return (
      "<div class=\"hP\">" + head(RARITY.form(k)) +
      "<div class=\"hR\">" +
      (many.length > 1 || two ? "<button class=\"hS\">" + ICONS.svg("drama-masks") + "Skins<u>" + (two ? "2/2" : many.filter(REW.has).length + "/" + many.length) + "</u></button>" : "") +
      (own ? "<button class=\"hF" + (P().fav === at ? " on" : "") + "\" aria-label=\"Favourite\" aria-pressed=\"" + (P().fav === at) + "\">" + heart() + "</button>" : "") +
      power(at) +
      "</div>" +
      (own ? "<button class=\"hGo " + (on ? "is" : "pri") + "\">" + ICONS.svg("check") + (on ? "Selected" : "Select") + "</button>" : "<div class=\"hHow\">" + REW.how(at) + "</div>") +
      "</div>" + (off() ? "<div class=\"hX\">" + face(at) + "</div>" : "") + (own ? GROW.html(at) : "")
    );
  };
  // ένας Common: ο άντρας και η Lady, με την ίδια κάρτα που έχουν οι εμφανίσεις των άλλων
  const pair = () =>
    "<div class=\"hP hK\">" + head(1) + "<div class=\"hW\">" +
    [0, 1].map((g) => "<button class=\"fm hc r1" + (g === fm(at) ? " on pk" : "") + "\" data-g=\"" + g + "\" aria-label=\"" + (g ? "Lady" : "Man") + "\" aria-pressed=\"" + (g === fm(at)) + "\"><i class=\"pt_ fcP\" style=\"--i:" + PIC.indexOf(at) + ";--r:" + g + "\"></i>" + RARITY.stars(1) + (g === fm(at) ? "<i class=\"ckI\">" + ICONS.svg("check") + "</i>" : "") + "</button>").join("") +
    "</div></div>";
  const wardrobe = () => {
    if (HUMAN.LADY.includes(at)) return pair();
    const see = REW.peek || look(at),
      cur = look(at);
    return (
      "<div class=\"hP hK\">" + head(RARITY.form(see)) +
      "<div class=\"hW\">" +
      skins(at)
        .map((k) => {
          const own = REW.has(k),
            r = RARITY.form(k);
          return "<button class=\"fm hc r" + r + (own ? "" : " lk") + (own && k === cur ? " on" : "") + (k === see ? " pk" : "") + "\" data-s=\"" + k + "\" aria-label=\"" + name(at) + ", " + RARITY.NAME[r] + (own ? "" : ", locked") + "\">" + face(k) + RARITY.stars(r) + (own ? "" : lock) + (own && k === cur ? "<i class=\"ckI\">" + ICONS.svg("check") + "</i>" : "") + stronger(k) + "</button>";
        })
        .join("") +
      "</div>" +
      (REW.has(see) ? "" : "<div class=\"hHow\">" + REW.how(see) + "</div>") +
      "</div>"
    );
  };

  function paint() {
    const h = !at ? cards() : sk ? wardrobe() : page(),
      full = !!at;
    apr.classList.toggle("pg", full);
    $("home").classList.toggle("gwO", full && !sk && open(at)); // ο ήρωας κάνει χώρο στο πινακάκι
    $("home").classList.toggle("gwP", !!off());
    apr.dataset.r = full ? RARITY.form(REW.peek || look(at)) : "";
    if (h === sig) return;
    sig = h;
    root.innerHTML = h;
  }
  const go = (k, s) => {
    at = k;
    sk = !!s;
    if (k) REW.show(look(k));
    else REW.back();
    $("aPanel").scrollTop = 0;
  };
  const wear = (k) => {
    const p = P();
    (p.skin = p.skin || {})[base(k)] = k;
    PLAYERS.save();
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.f) return go(b.dataset.f);
    if (b.dataset.g) {
      // αλλάζει σώμα: διαλέγεται αυτός ο παίκτης και ξανανοίγουν οι εμφανίσεις του
      if (+b.dataset.g === fm(at)) return;
      const k = at,
        L = HUMAN.ladies().filter((q) => q !== k);
      if (b.dataset.g === "1") L.push(k);
      try {
        localStorage.setItem("sg_lady", L.join());
      } catch (e) {}
      window.SG_PICK(look(k)), wear(window.SG_FORM.now());
      return HUMAN.girl === HUMAN.lady(k) ? go(k, true) : HUMAN.swap(HUMAN.lady(k), k);
    }
    if (b.dataset.s) {
      const k = b.dataset.s;
      if (REW.has(k)) {
        // ο διαλεγμένος αλλάζει εμφάνιση αμέσως· του άλλου μένει έτοιμη για το SELECT
        const on = base(window.SG_FORM.now()) === at;
        wear(k);
        if (on) return window.SG_PICK(k);
      }
      return REW.show(k);
    }
    const c = b.classList;
    if (c.contains("hB")) return sk ? go(at) : go(null);
    if (c.contains("gwU")) {
      if (!GROW.up(at)) return;
      snd(520, 0.16, "triangle", 0.16, 60);
      setTimeout(() => snd(780, 0.3, "triangle", 0.14, 20), 110);
      paint();
      const g = root.querySelector(".gw");
      if (g) g.classList.add("new");
      return;
    }
    if (c.contains("hS")) return go(at, true);
    if (c.contains("hF")) {
      const p = P();
      if (p.fav === at) delete p.fav;
      else p.fav = at;
      PLAYERS.save();
      return paint();
    }
    if (c.contains("hGo")) {
      if (!c.contains("is")) window.SG_PICK(look(at)), wear(window.SG_FORM.now());
      // το κουμπί γίνεται ✓, και οι κάρτες ξαναβγαίνουν μόνες τους με το δαχτυλίδι γύρω του
      go(null);
    }
  });
  return {
    ORDER, base, look, open, face, name, paint, go,
    // φεύγοντας από την οθόνη: πάλι από τις κάρτες την επόμενη φορά
    shut: () => ((at = null), (sk = false), $("home").classList.remove("gwO", "gwP")),
    get at() { return at; },
  };
})();
addEventListener("DOMContentLoaded", () => {
  REW.paint();
  // μετά από αλλαγή άντρα και Lady: πίσω εκεί που ήταν
  let k = null;
  try {
    k = sessionStorage.getItem("sg_see");
    sessionStorage.removeItem("sg_see");
  } catch (e) {}
  if (k === null || (k && !HEROES.ORDER.includes(k))) return;
  $("bApp").click();
  document.querySelector("#aTabs [data-t=f]").click();
  if (k) HEROES.go(k, HUMAN.LADY.includes(k));
});
