// Η οθόνη του δρόμου των ανταμοιβών (λογική και δώρα: js/33-road.js).
//
// Ένα χιονισμένο μονοπάτι τη νύχτα, που το περπατάς με το δάχτυλο. Κάθε βήμα είναι ένα φανάρι με το δώρο του μέσα στο
// τζάμι: όσα πέρασες καίνε, όσα έρχονται είναι σβηστά και κρύα. Μέσα στο σκοτάδι μπροστά περιμένουν μάτια.
// Το τοπίο ζωγραφίζεται σε έναν καμβά στο μέγεθος της οθόνης, μόνο όσο η οθόνη είναι ανοιχτή· τα δώρα είναι κουμπιά
// από πάνω του. Χωρίς λέξεις: μόνο αριθμοί, εικονίδια και τα ονόματα των τόπων.
const ROADV = (() => {
  let ALL = [];
  const S = ROAD.S,
    BX = GIFTS.BOX,
    // όλα τα βήματα με τη σειρά: τα γνωστά δώρα και τα κλειστά κουτιά (js/33a-gifts.js), όσα έχουν δώρο γι' αυτόν τον παίκτη
    steps = () => S.concat(BX.slice(0, GIFTS.size())).sort((a, b) => a.at - b.at).map((s, a) => ((s.a = a), s)),
    from = (s) => (s && s.a ? ALL[s.a - 1].at : 0), // πόντοι του προηγούμενου βήματος
    rank = (p) => ALL.filter((s) => s.at <= p).length,
    box = $("road"),
    hex = (n) => "#" + n.toString(16).padStart(6, "0"),
    num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, " "),
    rnd = (i, k) => {
      const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };

  // ---- Εικόνες των δώρων ----
  const path = (n) => /d="([^"]+)"/.exec(ICONS.svg(n))[1];
  const TC = { amber: "#ffb03a", ice: "#8fdcff", green: "#8bf06a", violet: "#c58bff", rose: "#ff7d74", moon: "#eef3ff" },
    POD = { blue: "#2f8bff", violet: "#a24bff", green: "#22e68a", lava: "#ff8a1c" };
  // ύφασμα σε πλακίδιο 40×40
  const FAB = {
    plaid: "<rect width='40' height='40' fill='#5b2020'/><path d='M0 0h20v40H0z' fill='#2b0f12' opacity='.7'/><path d='M0 0h40v20H0z' fill='#2b0f12' opacity='.6'/><path d='M10 0v40M0 10h40' stroke='#d9b25a' stroke-width='2.4' opacity='.85'/>",
    nordic: "<rect width='40' height='40' fill='#253a55'/><path d='M0 12 10 3l10 9 10-9 10 9' stroke='#efe8d8' stroke-width='3.4' fill='none'/><path d='M4 22h6M17 22h6M30 22h6' stroke='#efe8d8' stroke-width='4'/><path d='M10 29v8M6 33h8M30 29v8M26 33h8' stroke='#efe8d8' stroke-width='2.6'/>",
    patch: "<rect width='40' height='40' fill='#57503f'/><path d='M0 0h20v20H0z' fill='#6e3b2c'/><path d='M20 20h20v20H20z' fill='#3d4a56'/><path d='M20 0v40M0 20h40' stroke='#120c0a' stroke-width='2'/><path d='M23 0v40M0 23h40M17 0v40M0 17h40' stroke='#d8cba6' stroke-width='1.8' stroke-dasharray='4 4'/>",
    rune: "<rect width='40' height='40' fill='#0a1418'/><path d='M10 6v28M10 14l9-7M10 22l9 7M29 6v28M24 12l10 10-10 10' stroke='#2ce0ec' stroke-width='3' fill='none'/>",
    camo: "<rect width='40' height='40' fill='#8b939a'/><path d='M0 6q14-8 18 5T36 16v14Q20 38 14 26T0 24z' fill='#dfe6ea'/><path d='M22 0q12 2 18 12v8Q26 18 22 0M4 30q10-2 14 10H0z' fill='#2f3941'/>",
    aurora: "<rect width='40' height='40' fill='#08201d'/><path d='M4 40Q14 22 6 0h8q8 22-2 40z' fill='#23e08c' opacity='.9'/><path d='M24 40Q34 20 24 0h9q9 20-1 40z' fill='#8a43e6' opacity='.9'/>",
    scale: "<rect width='40' height='40' fill='#1c2830'/><path d='M0 0a10 13 0 0 0 20 0a10 13 0 0 0 20 0M-10 20a10 13 0 0 0 20 0a10 13 0 0 0 20 0a10 13 0 0 0 20 0' stroke='#8fa9b5' stroke-width='2.6' fill='#33444f'/>",
    magma: "<rect width='40' height='40' fill='#120b0a'/><path d='M0 9 12 14 18 0M12 14l3 14L0 34M15 28l14 4 11-9M29 32l-2 8M18 0l10 12 12-3M28 12l1 20' stroke='#ff6a14' stroke-width='3' fill='none'/><path d='M12 14l3 14 14 4M28 12l1 20' stroke='#ffd070' stroke-width='1.1' fill='none'/>",
  };
  // πλαίσια για το όνομα του παίκτη: μια εικόνα 60×60 που κόβεται σε εννιά κομμάτια (border-image)
  const FR = {
    thorn: "<path d='M8 10Q30 4 52 10Q56 30 52 50Q30 56 8 50Q4 30 8 10z' fill='none' stroke='#7d6248' stroke-width='3'/><path d='M20 7l3-7 4 7M34 7l5-6 2 7M20 53l3 7 4-7M35 53l5 6 1-7M7 22l-7 3 7 4M7 36l-6 4 7 2M53 21l7 4-7 3M53 36l6 3-7 3' fill='#b99a72'/><circle cx='8' cy='9' r='4' fill='#a3121c'/><circle cx='52' cy='51' r='4' fill='#a3121c'/>",
    gold: "<g fill='none' stroke='#e3b95a'><path d='M7 7h46v46H7z' stroke-width='3'/><path d='M12 12h36v36H12z' stroke-width='1' opacity='.7'/></g><g fill='#f7dfa0' stroke='#6d4a14'><path d='M7 0l7 7-7 7-7-7zM53 0l7 7-7 7-7-7zM7 46l7 7-7 7-7-7zM53 46l7 7-7 7-7-7z'/></g>",
    chain: "<g fill='none' stroke='#9aa3ad'><path d='M20 7h20M20 53h20M7 20v20M53 20v20' stroke-dasharray='7 3' stroke-width='6'/><path d='M20 7h20M20 53h20M7 20v20M53 20v20' stroke='#30363d' stroke-width='2' stroke-dasharray='4 6' stroke-dashoffset='-1.5'/></g><g fill='#59626c' stroke='#c7d0d8' stroke-width='2'><circle cx='8' cy='8' r='6'/><circle cx='52' cy='8' r='6'/><circle cx='8' cy='52' r='6'/><circle cx='52' cy='52' r='6'/></g>",
    aurora: "<defs><linearGradient id='a' x2='1' y2='1'><stop stop-color='#35f0a0'/><stop offset='.5' stop-color='#3aa8ff'/><stop offset='1' stop-color='#a44bff'/></linearGradient></defs><rect x='6' y='6' width='48' height='48' rx='9' fill='none' stroke='url(#a)' stroke-width='9' opacity='.28'/><rect x='6' y='6' width='48' height='48' rx='9' fill='none' stroke='url(#a)' stroke-width='3'/>",
    lava: "<path d='M6 6h48v48H6z' fill='none' stroke='#2a1510' stroke-width='11'/><path d='M4 14 9 8l9-3 7 4 10-4 8 3 11-2 0 12-4 9 4 8-3 9 2 10-11 2-9-3-9 4-9-4-10 2 1-12-3-8 4-10z' fill='none' stroke='#ff6a14' stroke-width='3'/><path d='M4 14 9 8l9-3 7 4 10-4' fill='none' stroke='#ffd27a' stroke-width='1.4'/>",
  };
  const uri = (s, w) => "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + w + "' viewBox='0 0 " + w + " " + w + "'>" + s + "</svg>").replace(/'/g, "%27") + "\")";
  {
    // τα πλαίσια περνούν στο CSS σαν μεταβλητές, ώστε τα σχέδια να είναι γραμμένα μία φορά
    const s = document.createElement("style");
    s.textContent = Object.keys(FR).map((k) => "#home[data-frame=" + k + "]{--fr:" + uri(FR[k], 60) + "}").join("");
    document.body.appendChild(s);
  }
  let gid = 0;
  const svg = (s, d) => "<svg class=\"rdP\" viewBox=\"0 0 64 64\" aria-hidden=\"true\">" + (d ? "<defs>" + d + "</defs>" : "") + s + "</svg>",
    lg = (id, a, v) => "<linearGradient id=\"" + id + "\"" + (v || "") + ">" + a.map((c, i) => "<stop offset=\"" + i / (a.length - 1) + "\" stop-color=\"" + c + "\"/>").join("") + "</linearGradient>",
    q2 = (s) => s.replace(/'/g, "\"");
  const PRINTS = {};
  const PICS = {
    torch(k) {
      const g = "rd" + ++gid;
      return svg(
        q2(
          "<path d='M25 34 50 3Q64 5 62 20L31 40z' fill='url(#" + g + ")'/><path d='M27 35 54 10' stroke='#fff' stroke-opacity='.5' stroke-width='2'/>" +
            "<g transform='rotate(-45 22 42)'><rect x='3' y='37' width='22' height='11' rx='2.5' fill='#4a4d55'/><rect x='3' y='38.5' width='22' height='3' fill='#8d929c' opacity='.7'/><path d='M24 37l9-4v19l-9-4z' fill='#6d727c'/><rect x='32' y='32' width='4' height='21' rx='1.6' fill='" + TC[k] + "'/><rect x='12' y='35.4' width='6' height='3' rx='1' fill='#a3121c'/></g>",
        ),
        lg(g, [TC[k], TC[k] + "00"], " x1=\".25\" y1=\".85\" x2=\".85\" y2=\".15\""),
      );
    },
    trail(k) {
      const u = PRINTS[k] || (PRINTS[k] = ROAD.print(k, hex(ROAD.TRAIL[k]), 14).toDataURL());
      return svg("<ellipse cx=\"32\" cy=\"36\" rx=\"30\" ry=\"25\" fill=\"#cfdcf2\" opacity=\".13\"/>" + [[4, 34, 23], [22, 18, 23], [36, -1, 22]].map((q, i) => "<image href=\"" + u + "\" x=\"" + q[0] + "\" y=\"" + q[1] + "\" width=\"" + q[2] + "\" height=\"" + (q[2] * 1.2).toFixed(1) + "\" transform=\"rotate(32 " + (q[0] + 12) + " " + (q[1] + 14) + ")\" opacity=\"" + (0.6 + i * 0.2).toFixed(1) + "\"/>").join(""));
    },
    knife(k) {
      const g = "rd" + ++gid,
        c = { ice: ["#f2fcff", "#7cc4f4", "#2f6d9c"], blood: ["#ff8b84", "#b3202a", "#4a060b"], obsidian: ["#8a7aa8", "#1d1728", "#07050b"], gold: ["#fff0b8", "#e0ac42", "#7d5310"], lava: ["#ffd070", "#ff5a10", "#3a0f06"] }[k];
      return svg(
        q2("<g transform='rotate(45 32 32)'><path d='M27 38Q22 12 33-6Q41 14 38 38z' fill='url(#" + g + ")'/><path d='M33-2Q36 16 34 37' stroke='#fff' stroke-opacity='.45' fill='none' stroke-width='1.4'/><rect x='20' y='37' width='25' height='5' rx='2' fill='" + c[1] + "' stroke='#0008'/><rect x='28.5' y='42' width='8' height='19' rx='3' fill='" + hex(ROAD.KNIFE[k].h) + "' stroke='#fff3'/><path d='M28.5 47h8M28.5 52h8M28.5 57h8' stroke='#0009' stroke-width='1.6'/><circle cx='32.5' cy='63' r='4.4' fill='" + c[1] + "'/></g>"),
        lg(g, c),
      );
    },
    podium(k) {
      const g = "rd" + ++gid,
        c = POD[k];
      return svg(
        q2(
          "<ellipse cx='32' cy='26' rx='31' ry='14' fill='" + c + "' opacity='.22'/><path d='M5 27v21q0 11 27 11t27-11V27z' fill='url(#" + g + ")'/><ellipse cx='32' cy='27' rx='27' ry='10' fill='#3a3740' stroke='#1a1a20'/><ellipse cx='32' cy='27' rx='22.5' ry='7.6' fill='none' stroke='" + c + "' stroke-width='2.8'/>" +
            "<circle cx='32' cy='46' r='9' fill='#0c0a0d' stroke='#8b8f99' stroke-width='2.4'/><path d='M24.5 46q7.5-7 15 0q-7.5 7-15 0z' fill='" + c + "'/><ellipse cx='32' cy='46' rx='1.5' ry='3.6' fill='#050304'/>" +
            "<path d='M32 2q5 0 5 5.5 0 3-1.5 4.5 5 1.5 5 7l-1 8q-7.5 2.5-15 0l-1-8q0-5.5 5-7Q27 10.5 27 7.5 27 2 32 2z' fill='#0b0709' stroke='" + c + "' stroke-opacity='.75'/>",
        ),
        lg(g, ["#30333a", "#7b808a", "#2a2c32"]),
      );
    },
    frame: (k) => "<span class=\"rdP rdF\" style='border-image:" + uri(FR[k], 60) + " 20 round'><i></i></span>",
    cloth(k) {
      const g = "rd" + ++gid;
      return svg(
        "<path transform=\"scale(.125)\" d=\"" + path("shirt") + "\" fill=\"url(#" + g + ")\" stroke=\"#f3e6cc\" stroke-opacity=\".55\" stroke-width=\"9\"/>",
        "<pattern id=\"" + g + "\" width=\"40\" height=\"40\" patternUnits=\"userSpaceOnUse\" patternTransform=\"scale(3.6)\">" + q2(FAB[k]) + "</pattern>",
      );
    },
    mood(k) {
      const g = "rd" + ++gid,
        hill = "<path d='M2 47q10-9 20-4t18-4 22 6v20H2z' fill='#07060a'/><path d='M12 46l4-13 4 13zM18 47l5-17 5 17zM44 46l4-14 4 14z' fill='#050407'/>",
        art = {
          storm: "<rect width='64' height='64' fill='#22344f'/><path d='M0 14q30 10 64-6M0 30q34 10 64-8' stroke='#b9cdec' stroke-width='5' opacity='.22' fill='none'/>" + hill + "<g stroke='#fff' stroke-width='1.8' stroke-linecap='round'>" + Array.from({ length: 26 }, (_, i) => "<path d='M" + (rnd(i, 1) * 62).toFixed(1) + " " + (rnd(i, 2) * 60).toFixed(1) + "l5 2.5' opacity='" + (0.4 + rnd(i, 3) * 0.6).toFixed(2) + "'/>").join("") + "</g>",
          moon: "<rect width='64' height='64' fill='#22060a'/><circle cx='36' cy='25' r='20' fill='#ff3a24' opacity='.2'/><circle cx='36' cy='25' r='14' fill='#d92a1c'/><circle cx='31' cy='21' r='3.5' fill='#8f1410' opacity='.6'/><circle cx='41' cy='29' r='4.5' fill='#8f1410' opacity='.5'/>" + hill,
          lights: "<rect width='64' height='64' fill='#06121f'/><path d='M2 34Q16 8 30 22T64 6v12Q44 38 30 34T2 48z' fill='#2cf09a' opacity='.75'/><path d='M2 24Q18 0 34 12T64 0v8Q46 26 32 23T2 36z' fill='#8a49f0' opacity='.6'/>" + hill,
          volcano: "<rect width='64' height='64' fill='#1d0a08'/><circle cx='33' cy='20' r='20' fill='#ff5a14' opacity='.28'/><path d='M3 58 26 21h13l23 37z' fill='#0c0708'/><path d='M26 21h13l-3 9 3 10-5 14 1-15-5-9z' fill='#ff6a14'/><path d='M31 18 28 6M35 17l5-12M38 19l9-6' stroke='#ffb04a' stroke-width='2.6' stroke-linecap='round'/>",
        }[k];
      return svg(q2("<g clip-path='url(#" + g + ")'>" + art + "</g><circle cx='32' cy='32' r='29.5' fill='none' stroke='#d9b25a' stroke-width='2'/>"), "<clipPath id=\"" + g + "\"><circle cx=\"32\" cy=\"32\" r=\"29\"/></clipPath>");
    },
  };
  const pic = (s) => (s.slot === "box" ? GIFTS.box(ROAD.pts() >= s.at ? 1 : 0) : (s.gift && GIFTS.art(s)) || PICS[s.slot](s.id));
  const star = ICONS.html("★");

  // ---- Αρχική οθόνη: το κουμπί λέει μόνο του ποιο είναι το επόμενο δώρο και πόσο λείπει ----
  const bR = $("bRoad");
  function home() {
    ALL = steps();
    const n = ROAD.next(),
      pts = ROAD.pts(),
      a = from(n),
      owed = GIFTS.owed(), // κουτιά που περιμένουν να ανοίξουν
      fresh = owed > 0 || rank(pts) > rank(ROAD.data().seen || 0);
    // Πρώτα πόσους πόντους έχει ο παίκτης, πάντα. Μετά η μπάρα, πόσοι λείπουν, και δεξιά το επόμενο δώρο ή τα κουτιά που περιμένουν.
    bR.innerHTML =
      ICONS.svg("footsteps") + "<span>Road</span><b>" + star + num(pts) + "</b>" +
      (n
        ? "<em class=\"rb\"><i style=\"width:" + Math.max(3, (100 * (pts - a)) / (n.at - a)).toFixed(1) + "%\"></i></em><span class=\"rm\">+" + num(n.at - pts) + "</span><span class=\"rn\">" + (owed ? GIFTS.box(1) + "<u>" + owed + "</u>" : pic(n)) + "</span>"
        : "<em class=\"rb\"><i style=\"width:100%\"></i></em>" + (owed ? "<span class=\"rn\">" + GIFTS.box(1) + "<u>" + owed + "</u></span>" : ICONS.svg("check")));
    bR.classList.toggle("new", fresh);
    bR.setAttribute("aria-label", n ? "Road, " + pts + " points, next reward in " + (n.at - pts) : "Road, " + pts + " points, all rewards earned");
  }

  // ---- Οθόνη τέλους: ο οδοιπόρος προχωρά, και ό,τι κέρδισε ανάβει ----
  function end(p0, to) {
    ALL = steps();
    const n = ROAD.next(),
      won = ALL.filter((s) => s.at > p0 && s.at <= to),
      a = n ? from(n) : ALL[ALL.length - 2].at,
      b = n ? n.at : ALL[ALL.length - 1].at,
      pc = (v) => Math.max(0, Math.min(100, (100 * (v - a)) / (b - a))).toFixed(1),
      e = document.createElement("span");
    e.className = "rdE";
    e.innerHTML =
      "<span class=\"g\">" + ICONS.svg("footsteps") + "<b>+" + num(to - p0) + "</b></span>" +
      (won.length ? "<span class=\"w\">" + won.slice(-4).map(pic).join("") + (won.length > 4 ? "<small>+" + (won.length - 4) + "</small>" : "") + ICONS.svg("check") + "</span>" : "") +
      "<span class=\"t\"><i style=\"width:" + pc(p0) + "%\"></i><u style=\"left:" + pc(p0) + "%\">" + ICONS.svg("run") + "</u></span>" +
      (n ? "<span class=\"n\">" + pic(n) + "<b>" + num(n.at - to) + star + "</b></span>" : ICONS.svg("check"));
    $("op").appendChild(e);
    setTimeout(() => {
      const i = e.querySelector(".t i"),
        u = e.querySelector(".t u");
      if (i) (i.style.width = pc(to) + "%"), (u.style.left = pc(to) + "%");
    }, 900);
  }

  // ---- Μικρό, βουβό σημάδι μέσα στο παιχνίδι ----
  let tb = null,
    tbT = 0;
  function toast(s) {
    if (!tb) {
      tb = document.createElement("div");
      tb.id = "rdT";
      document.body.appendChild(tb);
    }
    tb.innerHTML = pic(s) + ICONS.svg("check");
    tb.classList.add("on");
    clearTimeout(tbT);
    tbT = setTimeout(hush_, 3200);
  }
  const hush_ = () => tb && tb.classList.remove("on");

  // ---- Θέσεις πάνω στον δρόμο ----
  let W = 0,
    H = 0,
    U = 1,
    DP = 1,
    LEN = 0,
    X = [],
    signs = [],
    beasts = [],
    cx = 0, // αριστερή άκρη της οθόνης πάνω στον δρόμο
    vx = 0,
    open = false,
    shown = 0; // ως πού έχει φτάσει ο οδοιπόρος στην κίνηση
  const roadY = (x) => H * 0.815 + Math.sin(x / (210 * U)) * H * 0.028 + Math.sin(x / (97 * U) + 1) * H * 0.012,
    lampY = (i) => H * (H < 330 ? 0.475 : 0.46) + (i % 2 ? 1 : -1) * H * 0.028,
    boxR = () => 33 * U,
    lampR = (s) => (s.slot === "box" ? boxR() : (s.big ? 35 : 25) * U);
  let inBox = []; // τι βγήκε από κάθε κουτί που έχει ανοίξει
  // τα έξι τέρατα στέκονται στον Πόλο, ο Στρατηγός στο τέλος του, η Σκιά στο τέλος της Λαπωνίας
  const BEAST = { 3: "nutcracker", 6: "giatros", 9: "archiereas", 12: "chasapis", 15: "thermastis", 18: "plasma", 21: "santa", 29: "shade" };
  function layout() {
    ALL = steps();
    W = VW();
    H = VH();
    U = Math.max(0.78, Math.min(1.14, H / 393));
    let x = 130 * U;
    X = [];
    signs = [];
    beasts = [];
    ALL.forEach((s) => {
      const i = s.i;
      if (s.slot === "box") {
        if (s.at > S[S.length - 1].at && !signs.some((q) => q.deep)) signs.push({ deep: true, x: x + 70 * U }), (x += 150 * U); // εδώ αρχίζει το βαθύ σκοτάδι
        x += 78 * U;
        X.push(x);
        x += 78 * U;
        return;
      }
      const l = ROAD.LAND.find((q) => (q[1] ? s.at > q[1] && S[i - 1].at <= q[1] : !i));
      if (BEAST[i]) beasts.push({ k: BEAST[i], x: x + 62 * U }), (x += (l ? 210 : 112) * U);
      if (l) signs.push({ id: l[0], x: x + 6 * U }), (x += 118 * U);
      x += (s.big ? 66 : 47) * U;
      X.push(x);
      x += (s.big ? 66 : 47) * U;
    });
    const nx = LV.list[ROAD.LAND.length];
    signs.push({ id: nx.id, x: x + 150 * U, soon: !nx.built });
    LEN = x + 420 * U;
  }
  const xOf = (p) => {
    const n = rank(p),
      a = n ? ALL[n - 1].at : 0,
      xa = n ? X[n - 1] : 40 * U;
    return n < ALL.length ? xa + ((X[n] - 30 * U - xa) * (p - a)) / (ALL[n].at - a) : xa + 40 * U;
  };
  const clampX = (v) => Math.max(0, Math.min(LEN - W, v));

  // ---- Το τοπίο ----
  // Χρώματα ανά τόπο: [ουρανός ψηλά, ουρανός χαμηλά, μακρινά βουνά, χιόνι φωτεινό, χιόνι σκοτεινό]
  const SKY = [
    [[5, 8, 20], [30, 44, 78], [15, 21, 40], [88, 106, 146], [16, 21, 38]],
    [[3, 13, 20], [15, 50, 62], [9, 27, 38], [80, 118, 134], [12, 25, 34]],
    [[13, 5, 9], [70, 25, 22], [27, 12, 16], [120, 88, 92], [27, 17, 23]],
    [[2, 2, 5], [30, 10, 30], [9, 5, 13], [58, 44, 68], [9, 6, 13]], // μετά το τέλος του δρόμου
    [[3, 3, 5], [16, 17, 23], [8, 9, 13], [52, 55, 66], [9, 10, 14]],
  ];
  const land = (x) => {
    // πόσο μέσα στον κάθε τόπο: 0 Πόλος, 1 Λαπωνία, 2 Ισλανδία, 3 βαθύ σκοτάδι, 4 ομίχλη, με μαλακό πέρασμα
    let v = 0;
    for (let i = 1; i < signs.length; i++) v += Math.max(0, Math.min(1, (x - signs[i].x + 170 * U) / (340 * U)));
    return Math.min(4, v);
  };
  const mix = (v, k) => {
    const i = Math.min(3, Math.floor(v)),
      t = v - i;
    return SKY[i][k].map((c, q) => Math.round(c + (SKY[i + 1][k][q] - c) * t));
  };
  const rgb = (c, a) => "rgba(" + c.join() + "," + (a == null ? 1 : a) + ")";
  let g, layer, glowT, glowC, glowR;
  const glowOf = (c) => {
    const q = document.createElement("canvas"),
      x = q.getContext("2d");
    q.width = q.height = 128;
    const f = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, rgb(c, 0.95));
    f.addColorStop(0.22, rgb(c, 0.42));
    f.addColorStop(0.55, rgb(c, 0.11));
    f.addColorStop(1, rgb(c, 0));
    x.fillStyle = f;
    x.fillRect(0, 0, 128, 128);
    return q;
  };
  const glow = (t, x, y, w, h, a) => {
    g.globalAlpha = Math.max(0, Math.min(1, a));
    g.drawImage(t, x - w, y - h, w * 2, h * 2);
    g.globalAlpha = 1;
  };
  const poly = (a, fill) => {
    g.beginPath();
    a.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  const line = (a, c, w) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    a.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.stroke();
  };
  // έλατο με χιόνι στα κλαδιά
  const pine = (x, y, h, c, snow) => {
    const w = h * 0.42,
      a = [[x, y - h]];
    for (let i = 1; i <= 5; i++) {
      const t = i / 5,
        b = y - h + h * 0.94 * t;
      a.push([x + w * 0.5 * t, b], [x + w * 0.24 * t, b - h * 0.035]);
      a.unshift([x - w * 0.5 * t, b]);
      a.unshift([x - w * 0.24 * t, b - h * 0.035]);
    }
    poly(a, c);
    g.fillRect(x - h * 0.02, y - h * 0.08, h * 0.04, h * 0.1);
    g.strokeStyle = snow;
    g.lineWidth = Math.max(1, h * 0.014);
    g.beginPath();
    for (let i = 1; i <= 5; i++) {
      const t = i / 5,
        b = y - h + h * 0.94 * t;
      g.moveTo(x - w * 0.5 * t, b);
      g.lineTo(x - w * 0.12 * t, b - h * 0.09);
    }
    g.stroke();
  };
  const bare = (x, y, h, c, k) => {
    g.lineCap = "round";
    const br = (a, b, l, an, w, d) => {
      const e = a + Math.sin(an) * l,
        f = b - Math.cos(an) * l;
      line([[a, b], [e, f]], c, w);
      if (d) br(e, f, l * 0.68, an - 0.35 - rnd(k, d) * 0.4, w * 0.6, d - 1), br(e, f, l * 0.62, an + 0.3 + rnd(k, d + 9) * 0.5, w * 0.6, d - 1);
    };
    br(x, y, h * 0.36, (rnd(k, 1) - 0.5) * 0.2, h * 0.045, 3);
  };
  // το σπίτι του Στρατηγού
  const house = (x, y, h) => {
    const c = "#080a14",
      p = (a) => a.map((q) => [x + q[0] * h, y - q[1] * h]),
      f = 0.75 + 0.25 * Math.sin(now / 900) * Math.sin(now / 370);
    glow(glowR, x + h * 0.08, y - h * 0.4, h * 1.1, h * 0.9, 0.3);
    poly(p([[-0.62, 0], [-0.62, 0.48], [-0.7, 0.48], [-0.3, 0.86], [0.1, 0.5], [0.1, 0.86], [0.28, 1.12], [0.46, 0.86], [0.44, 0.42], [0.72, 0.42], [0.7, 0]]), c);
    g.fillRect(x - h * 0.5, y - h * 0.92, h * 0.09, h * 0.25);
    line(p([[-0.7, 0.48], [-0.3, 0.86], [0.1, 0.5]]), "rgba(176,196,232,.5)", 2 * U);
    line(p([[0.1, 0.86], [0.28, 1.12], [0.46, 0.86]]), "rgba(176,196,232,.5)", 2 * U);
    [[-0.48, 0.36], [-0.35, 0.62], [0.22, 0.78], [0.22, 0.34], [0.52, 0.28]].forEach((q, i) => {
      g.fillStyle = i === 2 ? "rgba(255,52,30," + f + ")" : "rgba(255,168,78," + (0.55 + 0.35 * f) + ")";
      g.fillRect(x + q[0] * h, y - q[1] * h, h * 0.09, h * 0.13);
      g.fillStyle = c;
      g.fillRect(x + (q[0] + 0.038) * h, y - q[1] * h, h * 0.012, h * 0.13);
    });
  };
  // σκηνή-καλύβα της Λαπωνίας
  const hut = (x, y, h) => {
    const p = (a) => a.map((q) => [x + q[0] * h, y - q[1] * h]);
    glow(glowT, x, y - h * 0.2, h * 0.9, h * 0.6, 0.35);
    poly(p([[-0.55, 0], [-0.06, 0.9], [-0.13, 1.06], [0, 0.94], [0.12, 1.07], [0.06, 0.9], [0.55, 0]]), "#071118");
    poly(p([[-0.13, 0], [0, 0.42], [0.13, 0]]), "rgba(255,160,70,.85)");
    line(p([[-0.53, 0], [-0.05, 0.88]]), "rgba(190,225,235,.4)", 2 * U);
  };
  const volcano = (x, y, h) => {
    const p = (a) => a.map((q) => [x + q[0] * h, y - q[1] * h]),
      f = 0.8 + 0.2 * Math.sin(now / 700);
    glow(glowR, x, y - h, h * 1.3, h * 0.95, 0.75 * f);
    poly(p([[-1.5, 0], [-0.7, 0.5], [-0.24, 0.98], [-0.08, 0.93], [0.1, 0.99], [0.22, 0.95], [0.66, 0.52], [1.5, 0]]), "#12080c");
    g.lineJoin = "round";
    [[[0, 0.95], [0.05, 0.75], [-0.03, 0.6], [0.09, 0.4], [0.05, 0.16]], [[0.05, 0.75], [0.2, 0.6], [0.22, 0.42]], [[-0.03, 0.6], [-0.2, 0.42], [-0.24, 0.22]]].forEach((L) => (line(p(L), "rgba(255,96,24," + f + ")", 3.4 * U), line(p(L), "rgba(255,214,130," + 0.7 * f + ")", 1.1 * U)));
    for (let i = 0; i < 16; i++) {
      const t = (now / 2600 + rnd(i, 3)) % 1;
      g.fillStyle = "rgba(255," + Math.round(190 - 120 * t) + ",60," + ((1 - t) * 0.9).toFixed(2) + ")";
      g.fillRect(x + (rnd(i, 4) - 0.5) * 1.6 * h * t * 0.7, y - h - h * (0.75 * t - 0.62 * t * t) * (0.7 + rnd(i, 5)), 2.2 * U, 2.2 * U);
    }
  };
  const eyes = (x, y, w, k) => {
    // κοιτούν και ανοιγοκλείνουν
    const t = (now / 1000 + rnd(k, 1) * 9) % (4 + rnd(k, 2) * 4),
      o = t < 0.16 ? Math.abs(t - 0.08) / 0.08 : 1,
      a = 0.6 + 0.4 * Math.sin(now / 1300 + k);
    [-1, 1].forEach((s) => {
      glow(glowR, x + s * w, y, w * 1.5, w * 1.1, 0.75 * a * o);
      g.save();
      g.translate(x + s * w, y);
      g.rotate(s * 0.28);
      g.fillStyle = "rgba(255,72,50," + a.toFixed(2) + ")";
      g.beginPath();
      g.ellipse(0, 0, w * 0.46, w * 0.23 * o, 0, 0, 7);
      g.fill();
      g.restore();
    });
  };
  // τέρας δίπλα στον δρόμο: μια κουκουλωμένη σιλουέτα· got: το φως τη δείχνει (Στρατηγός και Σκιά, όταν έχουν ανοίξει)
  const beast = (x, y, h, won, k) => {
    const sw = Math.sin(now / 1500 + k) * 0.012,
      f = k % 2 ? 1 : -1, // προς τα πού γέρνει
      P = (a, b) => [x + f * (a + sw * Math.min(1, b * 1.4)) * h, y - b * h],
      curve = (L) => L.forEach((q) => g.quadraticCurveTo(...P(q[0], q[1]), ...P(q[2], q[3])));
    if (won) glow(glowT, x, y - h * 0.5, h * 0.62, h * 0.72, 0.24);
    else glow(glowR, x, y - h * 0.8, h * 0.5, h * 0.4, 0.12);
    const G = g.createLinearGradient(0, y - h, 0, y);
    G.addColorStop(0, won ? "#2a1e22" : "#0c0c14");
    G.addColorStop(0.75, won ? "#140e12" : "#05060a");
    G.addColorStop(1, won ? "rgba(20,14,18,.6)" : "rgba(5,6,10,.55)");
    g.fillStyle = G;
    g.beginPath();
    g.moveTo(...P(-0.2, 0));
    // σκυφτή πλάτη, μυτερή κουκούλα, μακρύ χέρι με νύχια
    curve([[-0.3, 0.3, -0.27, 0.56], [-0.26, 0.75, -0.1, 0.83], [-0.08, 0.97, 0.03, 1], [0.15, 0.97, 0.155, 0.83], [0.15, 0.76, 0.11, 0.74], [0.24, 0.72, 0.29, 0.58], [0.34, 0.48, 0.42, 0.44]]);
    [[0.52, 0.43], [0.44, 0.415], [0.53, 0.37], [0.43, 0.385], [0.49, 0.31], [0.4, 0.365], [0.42, 0.29], [0.36, 0.375]].forEach((q) => g.lineTo(...P(q[0], q[1])));
    curve([[0.27, 0.42, 0.21, 0.5], [0.17, 0.3, 0.24, 0]]);
    [[0.19, 0.06], [0.16, -0.01], [0.1, 0.07], [0.05, 0], [0, 0.05], [-0.05, -0.015], [-0.11, 0.06], [-0.15, 0]].forEach((q) => g.lineTo(...P(q[0], q[1])));
    g.closePath();
    g.fill();
    g.strokeStyle = won ? "rgba(255,176,96,.5)" : "rgba(130,152,208,.3)";
    g.lineWidth = 1.3 * U;
    g.stroke();
    // πτυχές
    g.strokeStyle = won ? "rgba(255,176,96,.14)" : "rgba(130,152,208,.1)";
    [[-0.12, 0.72, -0.15, 0.1], [0, 0.66, -0.02, 0.09], [0.1, 0.62, 0.12, 0.1]].forEach((q) => {
      g.beginPath();
      g.moveTo(...P(q[0], q[1]));
      g.quadraticCurveTo(...P(q[0] + 0.03, 0.4), ...P(q[2], q[3]));
      g.stroke();
    });
    const e = P(0.055, 0.865);
    // το κενό της κουκούλας
    g.fillStyle = "#020203";
    g.beginPath();
    g.ellipse(e[0], e[1], h * 0.07, h * 0.085, f * 0.15, 0, 7);
    g.fill();
    if (!won) eyes(e[0], e[1], h * 0.034, k);
  };
  // φανάρι: στύλος με γάντζο, και το σώμα του γύρω από το δώρο
  const lamp = (s, x, lit, near) => {
    const y = lampY(s.a),
      r = lampR(s),
      by = roadY(x + cx) - H * 0.062,
      px = x - r - 11 * U,
      iron = lit ? "#4a3a30" : "#1c202c",
      rar = "rgba(" + RARITY.RGB[s.r].join() + ",", // το σίδερο γύρω από το τζάμι έχει το χρώμα της σπανιότητας
      edge = lit ? "rgba(255,190,110,.75)" : "rgba(138,160,208,.36)",
      f = lit ? 0.9 + 0.1 * Math.sin(now / 190 + s.i * 2.1) * Math.sin(now / 430 + s.i) : 0;
    if (lit) {
      glow(glowT, x, y, r * (s.big ? 4 : 3.3), r * (s.big ? 4 : 3.3), 0.62 * f);
      glow(glowT, x, by + H * 0.055, r * 3.4, H * 0.075, 0.62 * f); // το φως πέφτει στο χιόνι
    } else if (near) glow(glowC, x, y, r * 3, r * 3, 0.3 + 0.14 * Math.sin(now / 420));
    g.strokeStyle = iron;
    g.lineCap = "round";
    g.lineWidth = 5 * U;
    g.beginPath();
    g.moveTo(px, by + 5 * U);
    g.lineTo(px, y - r - 2 * U);
    g.quadraticCurveTo(px, y - r - 19 * U, px + (r + 11 * U) * 0.55, y - r - 19 * U);
    g.quadraticCurveTo(x, y - r - 19 * U, x, y - r - 11 * U);
    g.stroke();
    line([[px + 2 * U, by], [px + 2 * U, y - r]], edge, U);
    g.fillStyle = lit ? "#8b98b8" : "#39435c"; // χιόνι στη βάση
    g.beginPath();
    g.ellipse(px, by + 5 * U, 11 * U, 4 * U, 0, 0, 7);
    g.fill();
    // καπάκι, βάση, τζάμι
    poly([[x - r * 0.42, y - r - 6 * U], [x - 4 * U, y - r - 12 * U], [x + 4 * U, y - r - 12 * U], [x + r * 0.42, y - r - 6 * U], [x + r * 0.95, y - r + 5 * U], [x - r * 0.95, y - r + 5 * U]], iron);
    poly([[x - r * 0.8, y + r - 3 * U], [x + r * 0.8, y + r - 3 * U], [x + r * 0.6, y + r + 5 * U], [x - r * 0.6, y + r + 5 * U]], iron);
    const q = g.createRadialGradient(x, y + r * 0.4, 0, x, y, r * 1.25);
    if (lit) q.addColorStop(0, "rgba(150,88,34,.96)"), q.addColorStop(0.6, "rgba(74,34,16,.96)"), q.addColorStop(1, "rgba(30,13,9,.96)");
    else q.addColorStop(0, "rgba(40,50,76,.94)"), q.addColorStop(1, "rgba(11,14,25,.96)");
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(x - r * 0.84, y - r + 5 * U);
    g.quadraticCurveTo(x - r * 1.16, y, x - r * 0.78, y + r - 3 * U);
    g.lineTo(x + r * 0.78, y + r - 3 * U);
    g.quadraticCurveTo(x + r * 1.16, y, x + r * 0.84, y - r + 5 * U);
    g.closePath();
    g.fill();
    g.lineWidth = (s.big ? 3 : 2) * U;
    g.strokeStyle = rar + (lit ? ".95)" : ".6)");
    g.stroke();
    if (!s.big) return;
    // τα μεγάλα δώρα: αγκάθινο στεφάνι γύρω από το φανάρι
    g.strokeStyle = rar + (lit ? ".85)" : ".42)");
    g.lineWidth = 2.2 * U;
    g.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.17,
        c = Math.cos(a),
        n = Math.sin(a),
        l = (i % 3 ? 7 : 14) * U;
      if (n < -0.82 || n > 0.8) continue;
      g.moveTo(x + c * r * 1.24, y + n * r * 1.2);
      g.lineTo(x + c * (r * 1.24 + l), y + n * (r * 1.2 + l));
    }
    g.stroke();
  };
  // κουτί που κρέμεται με αλυσίδες από ένα ξερό κλαδί. Το ίδιο το κουτί είναι το κουμπί από πάνω (js/33a-gifts.js)
  const hung = (s, x, got, near) => {
    const y = lampY(s.a) + Math.sin(now / 1700 + s.a * 1.7) * 1.5 * U,
      r = boxR(),
      wait = got && !inBox[s.box];
    if (wait) glow(glowT, x, y, r * 2.9, r * 2.9, 0.5 + 0.12 * Math.sin(now / 900)), glow(glowT, x, roadY(x + cx), r * 2.6, H * 0.06, 0.42);
    else if (got) glow(glowT, x, y, r * 2.2, r * 2.2, 0.26);
    else if (near) glow(glowC, x, y, r * 2.4, r * 2.4, 0.26 + 0.1 * Math.sin(now / 420));
    // το δέντρο: κορμός που χάνεται πάνω από την οθόνη και ένα κλαδί σαν χέρι
    const f = s.a % 2 ? 1 : -1,
      tx = x - f * (r + 25 * U),
      by = roadY(tx + cx) - H * 0.05,
      top = y - r - H * 0.17,
      bark = "#07050a";
    poly([[tx - 11 * U, by + 4 * U], [tx - 5 * U, by - H * 0.12], [tx - 6 * U - f * 3 * U, H * 0.2], [tx - 5 * U + f * 8 * U, -5], [tx + 6 * U + f * 8 * U, -5], [tx + 6 * U - f * 3 * U, H * 0.2], [tx + 7 * U, by - H * 0.12], [tx + 13 * U, by + 4 * U]], bark);
    g.lineCap = "round";
    line([[tx, top + 26 * U], [tx + f * 15 * U, top + 6 * U], [x - f * 4 * U, top], [x + f * 15 * U, top - 4 * U], [x + f * 24 * U, top + 7 * U]], bark, 6.5 * U);
    [[8, 14], [16, 9], [24, 20]].forEach((q, i) => line([[x + f * q[0] * U, top - 2 * U], [x + f * (q[0] + 7) * U, top + q[1] * U]], bark, (2.6 - i * 0.4) * U));
    line([[tx - f * 4 * U, by - H * 0.1], [tx - f * 3 * U, H * 0.22]], wait ? "rgba(255,170,90,.22)" : "rgba(146,120,190,.2)", 1.4 * U);
    // δύο αλυσίδες
    g.setLineDash([4.5 * U, 2.5 * U]);
    [-1, 1].forEach((k) => line([[x, top], [x + k * r * 0.62, y - r * 0.55]], wait ? "#a5835a" : got ? "#7a6550" : "#4a4860", 2.6 * U));
    g.setLineDash([]);
  };
  // ο οδοιπόρος: μια μικρή φιγούρα με τον φακό αναμμένο μπροστά
  const walker = (x, moving) => {
    const y = roadY(x + cx) + 3 * U,
      h = 62 * U,
      t = moving ? now / 95 : now / 900,
      a = moving ? Math.sin(t) * 0.5 : 0.13,
      bob = moving ? Math.abs(Math.cos(t)) * 2.4 * U : Math.sin(t) * 0.7 * U,
      c = "#0a080c",
      hy = y - h * 0.47 - bob,
      sh = y - h * 0.8 - bob,
      col = TC[ROAD.on("torch")] || "#ffe9bd",
      len = 176 * U,
      ha = [x + h * 0.25, y - h * 0.57 - bob],
      b = g.createLinearGradient(ha[0], 0, ha[0] + len, 0);
    b.addColorStop(0, col + "aa");
    b.addColorStop(0.35, col + "44");
    b.addColorStop(1, col + "00");
    g.globalCompositeOperation = "lighter";
    poly([[ha[0], ha[1] - 2 * U], [ha[0] + len, ha[1] - 32 * U], [ha[0] + len, ha[1] + 62 * U], [ha[0], ha[1] + 2 * U]], b);
    g.globalCompositeOperation = "source-over";
    glow(glowT, ha[0] + 2 * U, ha[1], 13 * U, 13 * U, 0.9);
    g.lineCap = g.lineJoin = "round";
    [a, -a].forEach((k) => line([[x, hy], [x + Math.sin(k) * h * 0.24 + 1.5 * U, hy + h * 0.24], [x + Math.sin(k) * h * 0.42 - (k < 0 ? 3 * U : 0), y], [x + Math.sin(k) * h * 0.42 + 5 * U, y]], c, 5.4 * U));
    poly([[x - h * 0.13, hy + h * 0.1], [x - h * 0.12, sh], [x - h * 0.03, sh - h * 0.05], [x + h * 0.1, sh], [x + h * 0.14, hy + h * 0.1]], c);
    line([[x + U, sh + 3 * U], [x + h * 0.1, sh + h * 0.17], ha], c, 4.6 * U);
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + 2 * U, sh - h * 0.13, h * 0.088, h * 0.105, 0.12, 0, 7);
    g.fill();
    poly([[x - h * 0.1, sh], [x - h * 0.11, sh - h * 0.16], [x + h * 0.02, sh - h * 0.27], [x + h * 0.09, sh - h * 0.2], [x, sh - h * 0.13]], c);
    // κόκκινο κασκόλ που ανεμίζει, για να τον βρίσκει αμέσως το μάτι
    const wv = Math.sin(now / 260) * 3 * U;
    line([[x + h * 0.08, sh - U], [x - h * 0.08, sh - U], [x - h * 0.24, sh + 2 * U + wv], [x - h * 0.38, sh - 2 * U - wv]], "#d8242f", 4.2 * U);
    line([[x + h * 0.115, sh + 2 * U], [x + h * 0.145, hy + h * 0.06]], "rgba(255,206,140,.5)", 1.3 * U);
  };

  let now = 0,
    me = 0; // πού στέκεται ο οδοιπόρος
  function paint(moving) {
    const v = land(cx + W / 2),
      hz = H * 0.6; // ύψος όπου αρχίζει το χιόνι
    g.setTransform(DP, 0, 0, DP, 0, 0);
    let q = g.createLinearGradient(0, 0, 0, hz + 20);
    q.addColorStop(0, rgb(mix(v, 0)));
    q.addColorStop(1, rgb(mix(v, 1)));
    g.fillStyle = q;
    g.fillRect(0, 0, W, hz + 24);
    // αστέρια
    for (let i = 0; i < 70; i++) {
      const w = W * 1.3,
        x = (((rnd(i, 1) * w - cx * 0.03) % w) + w) % w,
        a = (0.25 + 0.6 * rnd(i, 3)) * (0.7 + 0.3 * Math.sin(now / 700 + i * 2)) * (v > 1.4 ? Math.max(0.12, 2.2 - v) : 1);
      g.fillStyle = "rgba(220,230,255," + Math.max(0, a).toFixed(2) + ")";
      g.fillRect(x, rnd(i, 2) * hz * 0.85, 1.4, 1.4);
    }
    // φεγγάρι του Πόλου: μένει σχεδόν ακίνητο όσο περπατάς
    const near = (i) => Math.max(0, 1 - Math.abs(v - i) * 1.25);
    if (near(0)) {
      const x = W * 0.72 - cx * 0.035,
        y = H * 0.27,
        r = H * 0.075;
      glow(glowC, x, y, H * 0.42, H * 0.42, 0.6 * near(0));
      g.globalAlpha = near(0);
      const m = g.createRadialGradient(x - r * 0.35, y - r * 0.3, r * 0.1, x, y, r);
      m.addColorStop(0, "#f1eee2");
      m.addColorStop(0.7, "#c9cddb");
      m.addColorStop(1, "#8a93ad");
      g.fillStyle = m;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      // θάλασσες με μαλακές άκρες
      [[-0.3, -0.15, 0.5], [0.3, 0.15, 0.42], [0.05, -0.5, 0.3], [-0.2, 0.45, 0.36], [0.45, -0.3, 0.22]].forEach((k) => {
        const q = g.createRadialGradient(x + k[0] * r, y + k[1] * r, 0, x + k[0] * r, y + k[1] * r, k[2] * r);
        q.addColorStop(0, "rgba(84,94,126,.55)");
        q.addColorStop(0.55, "rgba(84,94,126,.3)");
        q.addColorStop(1, "rgba(84,94,126,0)");
        g.fillStyle = q;
        g.fillRect(x - r * 0.95, y - r * 0.95, r * 1.9, r * 1.9);
      });
      // σύννεφα που περνούν μπροστά του
      [[0.2, 2.6, 0.16, 8000], [-0.35, 1.9, 0.11, 11000], [0.62, 3.1, 0.13, 9500]].forEach((k, i) => {
        g.fillStyle = "rgba(14,19,38,.62)";
        g.beginPath();
        g.ellipse(x + Math.sin(now / k[3] + i * 2) * r * 0.9, y + k[0] * r, r * k[1], r * k[2], -0.06, 0, 7);
        g.fill();
      });
      g.globalAlpha = 1;
    }
    // βόρειο σέλας της Λαπωνίας
    if (near(1)) {
      g.globalCompositeOperation = "lighter";
      [["60,240,150", 0.3, 0], ["130,70,240", 0.2, 2.4], ["40,200,220", 0.19, 4.4]].forEach((k, n) => {
        const top = H * (0.03 + n * 0.07),
          G = g.createLinearGradient(0, top, 0, top + H * 0.46),
          w = 12; // ακέραιο πλάτος, αλλιώς φαίνονται ραφές
        G.addColorStop(0, "rgba(" + k[0] + ",0)");
        G.addColorStop(0.62, "rgba(" + k[0] + "," + (k[1] * near(1)).toFixed(3) + ")");
        G.addColorStop(1, "rgba(" + k[0] + ",0)");
        g.fillStyle = G;
        for (let x = -w; x < W + w; x += w) {
          const u = (x + cx * 0.12) / (150 * U) + k[2];
          g.globalAlpha = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(u * 2.7 + now / 2600), 2);
          g.save();
          g.translate(0, Math.sin(u + now / 4200) * H * 0.07 + Math.sin(u * 2.2 - now / 3300) * H * 0.03);
          g.fillRect(x, top, w, H * 0.46);
          g.restore();
        }
      });
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }
    // μακρινά βουνά
    const M = mix(v, 2);
    [[0.12, 0.19, 260], [0.24, 0.12, 170]].forEach(([par, hh, st_], n) => {
      const s = st_ * U,
        off = cx * par,
        a = [[0, hz + 6]];
      for (let i = Math.floor(off / s) - 1; i * s - off < W + s * 2; i++) a.push([i * s - off, hz - H * hh * (0.35 + 0.65 * rnd(i, 21 + n))], [(i + 0.45) * s - off, hz - H * hh * 0.28 * rnd(i, 31 + n)]);
      a.push([W + 10, hz + 6]);
      poly(a, rgb(M.map((c) => Math.round(c * (n ? 0.8 : 1.35)))));
    });
    // χιόνι: φωτεινό στον ορίζοντα, σκοτεινό κοντά μας
    const A = mix(v, 3),
      B = mix(v, 4),
      par = 0.62, // πόσο αργά κινείται το επίπεδο του δάσους
      off = cx * par;
    q = g.createLinearGradient(0, hz - 6, 0, H);
    q.addColorStop(0, rgb(A.map((c) => Math.round(c * 0.62))));
    q.addColorStop(0.45, rgb(A.map((c, i) => Math.round(c * 0.42 + B[i] * 0.4))));
    q.addColorStop(1, rgb(B));
    {
      const a = [[0, H]];
      for (let x = 0; x <= W + 20; x += 20) a.push([x, hz + Math.sin((x + off) / (130 * U)) * 5 * U + Math.sin((x + off) / (57 * U)) * 2 * U]);
      a.push([W + 20, H]);
      poly(a, q);
    }
    // μεγάλα τοπόσημα: φαίνονται στη μέση της οθόνης όταν ο δρόμος φτάσει στο σημείο τους
    const far = (x) => (x - W / 2) * par + W / 2 - off;
    [[0, 330, house, 0.34], [0, 1700, house, 0.2], [1, 420, hut, 0.2], [1, 560, hut, 0.13], [2, 560, volcano, 0.42]].forEach(([i, d, f, h]) => {
      const x = far(signs[i].x + d * U);
      if (x > -H * 0.9 && x < W + H * 0.9) f(x, hz + 6 * U, H * h);
    });
    // βαθύ σκοτάδι: κάτι τεράστιο κοιτά πίσω από τα βουνά, και κλείνει τα μάτια αργά
    if (v > 2.3) {
      const k = Math.min(1, (v - 2.3) / 0.7);
      for (let i = 0; i < 4; i++) {
        const x = far(signs[3].x + (520 + i * 900) * U),
          t = (now / 1000 + i * 3.1) % 9,
          o = t < 0.9 ? Math.abs(t - 0.45) / 0.45 : 1,
          w = (17 + 5 * (i % 2)) * U,
          y = hz - H * (0.2 + 0.05 * (i % 2));
        if (x < -200 || x > W + 200) continue;
        [-1, 1].forEach((s) => {
          glow(glowR, x + s * w * 1.9, y, w * 3, w * 2.1, 0.5 * k * o);
          g.save();
          g.translate(x + s * w * 1.9, y);
          g.rotate(s * 0.2);
          g.globalAlpha = k;
          g.fillStyle = "#c22a18";
          g.beginPath();
          g.ellipse(0, 0, w, w * 0.4 * o, 0, 0, 7);
          g.fill();
          g.fillStyle = "#0a0204";
          g.beginPath();
          g.ellipse(Math.sin(now / 2300 + i) * w * 0.3, 0, w * 0.13, w * 0.4 * o, 0, 0, 7);
          g.fill();
          g.restore();
        });
        g.globalAlpha = 1;
      }
    }
    // δάσος
    const tree = 58 * U,
      dark = rgb(M.map((a) => Math.round(a * 0.45)));
    for (let i = Math.floor(off / tree) - 2; i * tree - off < W + tree * 2; i++) {
      const x = i * tree + (rnd(i, 1) - 0.5) * tree * 0.8 - off,
        z = land((x + off - (W / 2) * (1 - par)) / par), // ποιος τόπος είναι σε αυτό το σημείο
        h = H * (0.13 + 0.17 * rnd(i, 2));
      if (rnd(i, 5) < (z > 1.5 ? 0.62 : z > 0.6 ? 0.18 : 0.34)) continue; // ξέφωτα
      if (z > 1.5 || rnd(i, 6) < 0.16) bare(x, hz + (8 + 8 * rnd(i, 3)) * U, h * 0.9, dark, i);
      else pine(x, hz + (8 + 10 * rnd(i, 3)) * U, h, dark, "rgba(170,192,230,.26)");
    }
    // μάτια στο δάσος, μόνο εκεί που δεν έχει φτάσει ακόμη ο οδοιπόρος
    for (let i = Math.floor(off / (150 * U)) - 1; i * 150 * U - off < W + 200; i++) {
      const x = (i + rnd(i, 7) * 0.7) * 150 * U - off;
      if (x + cx < me + 200 * U || rnd(i, 8) < 0.35) continue;
      eyes(x, hz - H * (0.02 + 0.07 * rnd(i, 9)), (3.4 + 2.6 * rnd(i, 10)) * U, i);
    }
    // ομίχλη στη ρίζα του δάσους
    q = g.createLinearGradient(0, hz - H * 0.1, 0, hz + H * 0.09);
    q.addColorStop(0, rgb(A, 0));
    q.addColorStop(0.6, rgb(A, 0.2 + 0.1 * Math.max(0, v - 2)));
    q.addColorStop(1, rgb(A, 0));
    g.fillStyle = q;
    g.fillRect(0, hz - H * 0.1, W, H * 0.19);

    // κόκκοι που γυαλίζουν στο χιόνι
    for (let i = Math.floor(cx / 13) - 1; i * 13 - cx < W + 13; i++) {
      const a = 0.12 + 0.3 * Math.pow(0.5 + 0.5 * Math.sin(now / 600 + i * 1.7), 6);
      g.fillStyle = "rgba(225,235,255," + a.toFixed(2) + ")";
      g.fillRect(i * 13 + rnd(i, 51) * 13 - cx, hz + H * 0.05 + rnd(i, 52) * H * 0.33, 1.3, 1.3);
    }
    // ο δρόμος: πατημένο χιόνι με υπερυψωμένες άκρες
    const strip = (dy, c) => {
      const a = [];
      for (let x = -10; x <= W + 20; x += 16) a.push([x, roadY(x + cx) - H * dy + Math.sin((x + cx) / (23 * U)) * 1.3 * U]);
      for (let x = W + 20; x >= -10; x -= 16) a.push([x, roadY(x + cx) + H * dy * 1.25 + Math.sin((x + cx) / (31 * U) + 2) * 1.6 * U]);
      poly(a, c);
    };
    strip(0.066, rgb(A.map((c) => Math.round(c * 0.78))));
    strip(0.056, rgb(B.map((c, i) => Math.round(c * 0.75 + A[i] * 0.17))));
    strip(0.036, rgb(B.map((c, i) => Math.round(c * 0.7 + A[i] * 0.27))));
    // πατημασιές ως εκεί που στέκεται
    const gap = 17 * U;
    for (let i = Math.max(1, Math.floor(cx / gap)); i * gap < Math.min(me - 12 * U, cx + W + 20); i++) {
      const x = i * gap - cx,
        y = roadY(i * gap) + (i % 2 ? -5 : 7) * U;
      g.fillStyle = "rgba(4,6,14,.6)";
      g.beginPath();
      g.ellipse(x, y, 5.6 * U, 2.5 * U, 0.05, 0, 7);
      g.fill();
      g.fillStyle = "rgba(205,218,245,.28)";
      g.fillRect(x - 4 * U, y + 2.3 * U, 8 * U, 1);
    }
    beasts.forEach((b, i) => {
      const x = b.x - cx;
      if (x > -80 && x < W + 80) beast(x, roadY(b.x) - H * 0.05, H * 0.36, b.got, i + 3);
    });
    const nx = ALL.findIndex((s) => s.at > shown);
    ALL.forEach((s, i) => {
      const x = X[i] - cx;
      if (x > -150 * U && x < W + 150 * U) (s.slot === "box" ? hung : lamp)(s, x, s.at <= shown, i === nx);
    });
    // στύλοι στις πινακίδες των τόπων
    signs.forEach((s) => {
      if (s.deep) return;
      const x = s.x - cx;
      if (x < -120 || x > W + 120) return;
      const y = roadY(s.x) - H * 0.055;
      g.fillStyle = "#17110f";
      g.fillRect(x - 3 * U, y - H * 0.27, 6 * U, H * 0.275);
      g.fillStyle = "rgba(190,204,235,.5)";
      g.beginPath();
      g.ellipse(x, y, 11 * U, 4 * U, 0, 0, 7);
      g.fill();
    });
    if (me - cx > -60 && me - cx < W + 60) walker(me - cx, moving);
    // πρώτο πλάνο: χιόνι που σκεπάζει έναν σπασμένο φράχτη· κινείται πιο γρήγορα από τον δρόμο
    {
      const pf = 1.35,
        s = 46 * U,
        o = cx * pf,
        top = (i) => H * (0.93 + 0.035 * rnd(i, 41)),
        wood = "#07070d",
        L = Math.floor(o / s) - 1;
      for (let i = L; i * s - o < W + s; i++) {
        if (((i % 23) + 23) % 23 > 12) continue; // κομμάτια που λείπουν
        const x = i * s - o,
          t = (rnd(i, 42) - 0.5) * 9 * U,
          y = top(i);
        poly([[x - 4 * U, H + 4], [x - 3.5 * U + t, y + 2 * U], [x + t, y - 5 * U], [x + 3.5 * U + t, y + 1 * U], [x + 4 * U, H + 4]], wood);
        line([[x - 3 * U + t, y + U], [x + t, y - 5 * U], [x + 3 * U + t, y]], "rgba(168,186,226,.5)", 1.6 * U);
        if (rnd(i, 43) > 0.25) line([[x + t, y + 9 * U], [x + s + (rnd(i + 1, 42) - 0.5) * 9 * U, top(i + 1) + (9 + 5 * rnd(i, 44)) * U]], wood, 3.4 * U);
      }
      const a = [[0, H + 2]];
      for (let x = 0; x <= W + 16; x += 16) a.push([x, H * 0.985 + Math.sin((x + o) / (88 * U)) * 4 * U]);
      a.push([W + 16, H + 2]);
      poly(a, rgb(B.map((c, i) => Math.round(c * 0.7 + A[i] * 0.12))));
    }
    // το άγνωστο μπροστά: όσο πιο μακριά από τον οδοιπόρο, τόσο πιο σκοτεινά
    const d0 = me - cx + 240 * U;
    if (d0 < W) {
      q = g.createLinearGradient(d0, 0, d0 + 620 * U, 0);
      q.addColorStop(0, "rgba(3,3,8,0)");
      q.addColorStop(1, "rgba(3,3,8,.42)");
      g.fillStyle = q;
      g.fillRect(Math.max(0, d0), 0, W, H);
    }
    // ομίχλη στο τέλος του χτισμένου δρόμου
    const e0 = X[ALL.length - 1] + 70 * U - cx;
    if (e0 < W) {
      q = g.createLinearGradient(e0, 0, e0 + 330 * U, 0);
      q.addColorStop(0, "rgba(30,33,42,0)");
      q.addColorStop(1, "rgba(24,26,34,.93)");
      g.fillStyle = q;
      g.fillRect(Math.max(0, e0), 0, W, H);
      eyes(e0 + 262 * U, H * 0.44, 10 * U, 77);
      eyes(e0 + 330 * U, H * 0.56, 5 * U, 78);
    }
    // νιφάδες· στην Ισλανδία μαζί τους ανεβαίνουν σπίθες
    const hot = v > 1.6 && v < 2.6;
    for (let i = 0; i < 46; i++) {
      const sp = 0.4 + rnd(i, 3),
        up = hot && i % 3 === 0,
        x = (((rnd(i, 1) * W + now * 0.012 * sp - cx * (0.4 + sp * 0.8)) % W) + W) % W,
        y = (((rnd(i, 2) * H + (up ? -1 : 1) * now * 0.026 * sp) % H) + H) % H,
        r = 0.8 + rnd(i, 4) * 1.5;
      g.fillStyle = up ? "rgba(255,140,70,.8)" : "rgba(232,240,255,.7)";
      g.beginPath();
      g.arc(x + Math.sin(now / 900 + i) * 6, y, r * 0.62, 0, 7);
      g.fill();
    }
    // σκοτεινές άκρες
    q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, "rgba(2,2,5,.72)");
    q.addColorStop(0.2, "rgba(2,2,5,0)");
    q.addColorStop(0.86, "rgba(2,2,5,0)");
    q.addColorStop(1, "rgba(2,2,5,.6)");
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    layer.style.transform = "translate3d(" + (-cx).toFixed(1) + "px,0,0)";
  }

  // ---- Κίνηση, μόνο όσο είναι ανοιχτή ----
  let last = 0,
    drew = 0,
    down = null,
    moved = false,
    trip = null, // ο οδοιπόρος προχωρά από εκεί που τον είδες τελευταία φορά ως εκεί που έφτασε
    pan = null;
  function frame(t) {
    if (!open) return;
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(60, t - last));
    last = t;
    let mv = false;
    if (!down && Math.abs(vx) > 0.02) {
      cx = clampX(cx + vx * dt);
      vx *= Math.pow(0.995, dt);
      mv = true;
    }
    if (pan !== null) {
      cx += (pan - cx) * Math.min(1, dt / 140);
      if (Math.abs(pan - cx) < 0.6) (cx = pan), (pan = null);
      mv = true;
    }
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.d);
      const u = Math.max(0, trip.t);
      me = trip.a + (trip.b - trip.a) * u * u * (3 - 2 * u);
      ALL.forEach((s, i) => s.at > shown && s.at <= trip.to && me >= X[i] - 30 * U && light(s));
      cx = clampX(me - W * 0.36);
      if (trip.t >= 1) land_();
      mv = true;
    }
    if (!mv && !down && t - drew < 32) return; // ακίνητη: τριάντα εικόνες το δευτερόλεπτο αρκούν
    drew = now = t;
    paint(!!trip);
  }
  const light = (s) => {
    shown = Math.max(shown, s.at);
    if (typeof snd === "function") snd(392 + 30 * (s.i % 8), 0.9, "sine", 0.1, 0);
    dressSteps();
    const b = layer.querySelector(".rdS[data-n=\"" + s.a + "\"]");
    if (b) b.classList.add("pop");
  };
  const land_ = () => {
    me = trip.b;
    shown = trip.to;
    trip = null;
    dressSteps();
  };
  function dressSteps() {
    const nx = ALL.findIndex((s) => s.at > shown);
    inBox = BX.map(GIFTS.inside);
    layer.querySelectorAll(".rdS").forEach((b) => {
      const s = ALL[b.dataset.n];
      if (s.slot === "box") {
        // κλειστό και σκοτεινό, κλειστό με φως στις χαραμάδες, ή ανοιχτό με το δώρο του μέσα
        const it = inBox[s.box],
          k = it ? 2 : s.at <= shown ? 1 : 0,
          h = k + (it ? it.key : "");
        if (b.dataset.k !== h) (b.dataset.k = h), (b.querySelector(".in").innerHTML = it ? pic(it) + RARITY.stars(it.r) : GIFTS.box(k)), [1, 2, 3].forEach((r) => b.classList.toggle("r" + r, !!it && it.r === r));
        b.classList.toggle("wait", k === 1);
        b.classList.toggle("on", k === 2);
        b.classList.toggle("nx", s.a === nx);
        b.classList.toggle("use", !!it && worn(it));
        return;
      }
      b.classList.toggle("on", s.at <= shown);
      b.classList.toggle("nx", s.a === nx);
      b.classList.toggle("use", ROAD.on(s.slot) === s.id);
    });
  }

  // ---- Στήσιμο της οθόνης ----
  function build() {
    layout();
    DP = Math.min(2, window.devicePixelRatio || 1);
    box.innerHTML =
      "<canvas id=\"rdCv\"></canvas><div id=\"rdDrag\"><div id=\"rdL\"></div></div>" +
      "<div id=\"rdTop\"><button id=\"rdBack\">" + ICONS.svg("left") + "Back</button><div class=\"tot\">" + star + "<b></b><small></small></div><button class=\"go nx\"></button><button class=\"go bg\"></button></div><div id=\"rdCard\"></div><div id=\"rdOdds\"></div><div id=\"rdOpen\"></div>";
    const cv = $("rdCv");
    cv.width = Math.round(W * DP);
    cv.height = Math.round(H * DP);
    g = cv.getContext("2d");
    layer = $("rdL");
    glowT = glowT || glowOf([255, 168, 84]);
    glowC = glowC || glowOf([150, 186, 255]);
    glowR = glowR || glowOf([255, 44, 22]);
    layer.style.width = LEN + "px";
    const px = (v) => v.toFixed(1) + "px";
    layer.innerHTML =
      S.map((s) => {
        const r = lampR(s);
        return "<button class=\"rdS" + (s.big ? " big" : "") + "\" data-n=\"" + s.a + "\" aria-label=\"" + s.slot + " " + s.id + ", " + s.at + " points\" style=\"left:" + px(X[s.a] - r) + ";top:" + px(lampY(s.a) - r) + ";width:" + px(2 * r) + ";height:" + px(2 * r) + "\">" + pic(s) + RARITY.stars(s.r) + "<i class=\"ck\">" + ICONS.svg("check") + "</i><span>" + num(s.at) + "</span></button>";
      }).join("") +
      ALL.filter((s) => s.slot === "box").map((s) => {
        const r = boxR();
        return "<button class=\"rdS bx\" data-n=\"" + s.a + "\" aria-label=\"gift, " + s.at + " points\" style=\"left:" + px(X[s.a] - r) + ";top:" + px(lampY(s.a) - r) + ";width:" + px(2 * r) + ";height:" + px(2 * r) + "\"><em class=\"in\"></em><i class=\"ck\">" + ICONS.svg("check") + "</i><span>" + num(s.at) + "</span></button>";
      }).join("") +
      // μόνο ο Στρατηγός και η Σκιά έχουν σημάδι: ανοίγουν με την πίστα τους. Τα έξι τέρατα είναι σκέτες σιλουέτες
      beasts.filter((b) => !REW.MONS.includes(b.k)).map((b) => ((b.got = REW.has(b.k)), "<div class=\"rdM" + (b.got ? " on" : "") + "\" style=\"left:" + px(b.x) + ";top:" + px(roadY(b.x) - H * 0.41 - 15 * U) + "\">" + ICONS.html(window.SG_FORM.all[b.k].i) + ICONS.svg(b.got ? "check" : "padlock", "st") + "</div>")).join("") +
      signs.filter((s) => !s.deep).map((s) => "<div class=\"rdSign\" style=\"left:" + px(s.x) + ";top:" + px(roadY(s.x) - H * 0.33) + "\"><span>" + LV.get(s.id).name + "</span>" + ICONS.html(s.soon ? "🚧" : LV.get(s.id).goal[0]) + "</div>").join("");
    $("rdBack").onclick = hide;
    layer.querySelectorAll(".rdS").forEach((b) => (b.onclick = () => !moved && tap(ALL[b.dataset.n])));
    const D = $("rdDrag");
    let lx = 0,
      lt = 0;
    D.onpointerdown = (e) => {
      if (trip) land_();
      down = { x: cX(e), c: cx };
      lx = down.x;
      lt = performance.now();
      vx = 0;
      pan = null;
      moved = false;
    };
    D.onpointermove = (e) => {
      if (!down) return;
      const x = cX(e),
        t = performance.now();
      if (!moved && Math.abs(x - down.x) > 7) {
        moved = true;
        shut();
      }
      if (!moved) return;
      cx = clampX(down.c - (x - down.x));
      vx = vx * 0.6 + ((lx - x) / Math.max(1, t - lt)) * 0.4;
      lx = x;
      lt = t;
    };
    D.onpointerup = D.onpointercancel = D.onpointerleave = () => {
      if (!down) return;
      down = null;
      if (performance.now() - lt > 90) vx = 0;
      setTimeout(() => (moved = false), 0); // το πάτημα που ακολουθεί ένα σύρσιμο δεν ανοίγει κάρτα
    };
    D.onclick = (e) => !moved && !e.target.closest(".rdS") && shut();
    D.onwheel = (e) => {
      pan = null;
      cx = clampX(cx + (e.deltaX || 0) + (e.deltaY || 0));
      e.preventDefault();
    };
    head();
  }
  // πάντα στην κορυφή: το σύνολο, το επόμενο δώρο και το επόμενο ΜΕΓΑΛΟ, με το πόσο λείπει
  function head() {
    const p = ROAD.pts(),
      n = ROAD.next(),
      b = ROAD.nextBig(),
      put = (q, s, a) => {
        q.style.display = s ? "" : "none";
        if (!s) return;
        q.innerHTML = "<span class=\"pp\">" + pic(s) + "</span><span class=\"q\"><b>" + num(s.at - p) + star + "</b><em><i style=\"width:" + Math.max(3, (100 * (p - a)) / (s.at - a)).toFixed(1) + "%\"></i></em></span>";
        q.onclick = () => goTo(s);
        q.setAttribute("aria-label", "In " + (s.at - p) + " points");
      },
      big = b === n && n ? S.find((s) => s.big && s.at > n.at) : b,
      was = S.filter((s) => s.big && s.at <= p).pop(),
      left = GIFTS.certain(),
      boxed = GIFTS.earned(p) > 0 || !n || n.slot === "box"; // έφτασε στα κουτιά
    box.querySelector(".tot b").textContent = num(p);
    put(box.querySelector(".go.nx"), n, from(n));
    put(box.querySelector(".go.bg"), big, was ? was.at : 0);
    // μετά το τελευταίο γνωστό δώρο: πόσα κουτιά ανοίχτηκαν, και σε πόσα το πολύ έρχεται μορφή τέρατος
    const t = box.querySelector(".tot small");
    t.style.display = boxed ? "" : "none";
    t.innerHTML = GIFTS.all() ? ICONS.svg("check") + GIFTS.box(2) + GIFTS.size() : GIFTS.box(2) + GIFTS.opened() + "/" + GIFTS.size();
    const q = box.querySelector(".go.bg");
    if (!big && n && left && boxed) {
      q.style.display = "";
      q.innerHTML = "<span class=\"pp\">" + GIFTS.art(villain()) + "</span><span class=\"q\">" + pips(left) + "</span>";
      q.onclick = () => goTo(GIFTS.turn());
      q.setAttribute("aria-label", "A villain form within " + left + " gifts");
    }
  }

  const villain = () => GIFTS.chances().flatMap((t) => t.items).find((g) => g.big); // μια μορφή τέρατος που του λείπει
  const goTo = (s) => {
    if (trip) land_();
    vx = 0;
    pan = clampX(X[s.a] - W * 0.5);
    tap(s);
  };

  // ---- Τα κουτιά: τι μπορεί να βγει, πόσο σπάνιο είναι, και το άνοιγμα ----
  // Χωρίς ποσοστό (απόφαση του Πέτρου, 1/1/2027): αστέρια, και μια μπάρα γεμάτη όσο η πραγματική πιθανότητα. Κοντή μπάρα = σπάνιο
  // κουκίδες ως το σίγουρο: γεμάτες όσα κουτιά πέρασαν χωρίς μορφή τέρατος, και ο αριθμός όσων μένουν το πολύ
  const pips = (left) => "<span class=\"pips\">" + Array.from({ length: GIFTS.SURE }, (_, i) => "<i class=\"" + (i < GIFTS.SURE - left ? "f" : i === GIFTS.SURE - 1 ? "l" : "") + "\"></i>").join("") + "<b>" + (left > 1 ? "≤ " : "") + left + "</b></span>",
    worn = (it) => (it.big ? window.SG_FORM.now() === it.id : ROAD.on(it.slot) === it.id),
    wearIt = (it, off) => {
      if (it.big) window.SG_FORM.set(off ? "survivor" : it.id), REW.paint();
      else ROAD.use(it, off);
    };
  function tap(s) {
    if (s.slot !== "box") return card(s);
    const it = GIFTS.inside(s);
    if (it) return card(it, s);
    if (s.at <= ROAD.pts()) s = GIFTS.turn(); // τα κουτιά ανοίγουν με τη σειρά, ένα τη φορά
    odds(s);
  }
  function odds(s) {
    shut();
    const T = GIFTS.chances(),
      p = ROAD.pts(),
      c = $("rdOdds"),
      left = GIFTS.certain();
    pan = clampX(X[s.a] - W * 0.5);
    layer.querySelectorAll(".rdS").forEach((b) => b.classList.toggle("sel", +b.dataset.n === s.a));
    // ό,τι έχει ήδη φαίνεται σβηστό με ✓· δεν ξαναβγαίνει
    const has = (g) => GIFTS.mine(g.key) || (g.slot === "form" && (PLAYERS.cur().won || []).includes(g.id)),
      cell = (t) =>
        "<div class=\"sort r" + t.r + (t.pc ? "" : " no") + "\"><span class=\"hd_\">" + RARITY.stars(t.r) + "<u class=\"od\" style=\"--p:" + t.pc + "%\"></u></span><span class=\"its\">" +
        // nt: δεν το έχει, αλλά δεν μπορεί να βγει από αυτό το κουτί (το σίγουρο έχει μόνο μορφές)
        GIFTS.POOL.filter((g) => g.r === t.r).map((g) => "<i data-g=\"" + g.key + "\" class=\"" + (has(g) ? "got" : t.items.includes(g) ? "" : "nt") + "\">" + pic(g) + (has(g) ? ICONS.svg("check") : "") + "</i>").join("") +
        "</span></div>";
    c.innerHTML =
      "<div class=\"hd\">" + GIFTS.box(s.at <= p ? 1 : 0) +
      (s.at <= p ? "<button class=\"pri\" id=\"rdGo\">Open</button>" : "<span class=\"mis\"><b>" + num(s.at - p) + star + "</b><em><i style=\"width:" + Math.max(3, Math.min(100, (100 * (p - from(s))) / (s.at - from(s)))).toFixed(1) + "%\"></i></em></span>") +
      (left ? "<div class=\"by\">" + pic(villain()) + pips(left) + "</div>" : "") +
      "<button class=\"cls\" aria-label=\"Close\">" + ICONS.svg("x") + "</button></div><div class=\"ks\">" + T.map(cell).join("") + "</div>";
    c.classList.add("on");
    c.querySelector(".cls").onclick = shut;
    // με το κλειδί δοκιμών κάθε δώρο δοκιμάζεται από εδώ, χωρίς να γραφτεί τίποτα
    if (LV.test) c.querySelectorAll(".its i").forEach((q) => (q.onclick = () => card(GIFTS.of(q.dataset.g))));
    const b = $("rdGo");
    if (b) b.onclick = () => ceremony(s);
  }
  // Η σκηνή, κάτω από τέσσερα δευτερόλεπτα (πέντε και κάτι για ένα Mythic)· ένα πάτημα την τελειώνει. Το δώρο έχει ήδη γραφτεί πριν αρχίσει.
  // Σκοτάδι, τα μάτια πλησιάζουν γύρω από το κουτί, οι αλυσίδες πέφτουν, και το φως δείχνει τι έχει μέσα.
  let cerT = [];
  function ceremony(s) {
    const it = GIFTS.open(),
      c = $("rdOpen");
    if (!it) return shut();
    shut();
    let over = false;
    c.className = "on r" + it.r + (it.big ? " big" : "");
    c.innerHTML =
      "<div class=\"ey\">" + Array.from({ length: 9 }, (_, i) => "<i style=\"--a:" + (i * 40 + 12 + rnd(i, 71) * 18).toFixed(0) + "deg;--d:" + (0.15 + rnd(i, 72) * 0.9).toFixed(2) + "s;--s:" + (0.7 + rnd(i, 73) * 0.8).toFixed(2) + "\"></i>").join("") + "</div>" +
      "<div class=\"lt\"></div><div class=\"bxA\">" + GIFTS.box(0) + "</div><div class=\"bxB\">" + GIFTS.box(1) + "</div><div class=\"ch\"><i></i><i></i></div><div class=\"gf\">" + pic(it) + "</div><div class=\"sr\">" + RARITY.stars(it.r) + "</div>" +
      "<div class=\"bt\"><button class=\"pri\" id=\"rdPut\">" + ICONS.svg("check") + "Use</button><button id=\"rdOk\">" + ICONS.svg(GIFTS.earned(ROAD.pts()) > GIFTS.opened() + 1 ? "next" : "x") + "</button></div>";
    void c.offsetWidth;
    c.classList.add("go");
    const S_ = (t, f) => cerT.push(setTimeout(f, t)),
      tone = (f, l, w, v, to) => typeof snd === "function" && snd(f, l, w, v, to || 0);
    const show = () => {
      if (over) return;
      over = true;
      cerT.splice(0).forEach(clearTimeout);
      c.classList.remove("hush");
      c.classList.add("end");
      GIFTS.seen();
      dressSteps();
      head();
      tone(it.big ? 98 : 196, 2.4, "sine", 0.16);
      tone(it.big ? 147 : 294, 2, "sine", 0.1);
      // ένας τόνος για κάθε αστέρι
      for (let i = 0; i < it.r; i++) cerT.push(setTimeout(() => tone([392, 466, 370][i], 1.6, "sine", 0.07), 60 + 400 * i));
      if (it.r === 3) tone(41, 3.6, "sine", 0.24), tone(49, 3.2, "triangle", 0.08);
    };
    tone(46, 2.6, "sine", 0.22);
    S_(900, () => tone(61, 0.5, "triangle", 0.16));
    S_(1700, () => tone(55, 0.5, "triangle", 0.2));
    if (it.r < 3) S_(3200, show);
    else {
      // Mythic: το φως σβήνει, δύο χτύποι καρδιάς, και μετά
      S_(3200, () => c.classList.add("hush"));
      [3500, 3780, 4500, 4780].forEach((t, i) => S_(t, () => tone(i % 2 ? 44 : 52, 0.35, "sine", 0.26)));
      S_(5300, show);
    }
    const done = () => {
      c.className = "";
      c.innerHTML = "";
      const more = GIFTS.owed() > 0;
      if (more) odds(GIFTS.turn()); // το επόμενο περιμένει κλειστό, ώσπου να το πατήσει
    };
    c.onclick = () => (over ? 0 : show());
    $("rdOk").onclick = () => (over ? done() : 0);
    $("rdPut").onclick = () => {
      if (!over) return;
      wearIt(it, false);
      dressSteps();
      done();
    };
    void s;
  }

  // ---- Κάρτα ενός δώρου: πώς είναι, πόσο λείπει, ή «Use» ----
  function shut() {
    $("rdCard").classList.remove("on");
    $("rdOdds").classList.remove("on");
    layer.querySelectorAll(".sel").forEach((b) => b.classList.remove("sel"));
  }
  // b: το κουτί απ' όπου βγήκε, αν είναι δώρο-έκπληξη
  function card(s, b) {
    shut();
    const c = $("rdCard"),
      p = ROAD.pts(),
      used = worn(s),
      kin = S.filter((q) => q.slot === s.slot && ROAD.has(q)).concat(GIFTS.POOL.filter((q) => q.slot === s.slot && GIFTS.has(q.key))),
      home_ = b || (s.gift ? GIFTS.whence(s.key) : s),
      sel = home_ ? home_.a : -1;
    layer.querySelectorAll(".rdS").forEach((b) => b.classList.toggle("sel", +b.dataset.n === sel));
    c.innerHTML =
      "<span class=\"pv\">" + pic(s) + RARITY.stars(s.r) + "</span>" +
      (ROAD.has(s)
        ? (kin.length > 1 ? "<span class=\"kin\">" + kin.map((q, i) => "<button data-k=\"" + i + "\" class=\"r" + q.r + " " + (q === s ? "me " : "") + (worn(q) ? "use" : "") + "\" aria-label=\"" + q.slot + " " + q.id + "\">" + pic(q) + "</button>").join("") + "</span>" : "") +
          "<button class=\"" + (used ? "off" : "pri") + "\" id=\"rdUse\">" + (used ? "Remove" : ICONS.svg("check") + "Use") + "</button>"
        : "<span class=\"mis\"><b>" + num(s.at - p) + star + "</b><em><i style=\"width:" + ((100 * p) / s.at).toFixed(1) + "%\"></i></em></span>") +
      "<button class=\"cls\" aria-label=\"Close\">" + ICONS.svg("x") + "</button>";
    c.classList.add("on");
    c.querySelector(".cls").onclick = shut;
    c.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => card(kin[b.dataset.k])));
    const u = $("rdUse");
    if (u)
      u.onclick = () => {
        wearIt(s, used);
        dressSteps();
        card(s, b);
      };
  }

  function show() {
    const p = ROAD.pts();
    box.style.display = "block";
    $("home").classList.add("rd");
    build();
    shown = Math.min(p, ROAD.data().seen || 0);
    me = xOf(shown);
    cx = clampX(me - W * 0.36);
    const to = xOf(p);
    if (to - me > 4) trip = { a: me, b: to, t: -0.12, to: p, d: Math.min(5200, 900 + (to - me) * 2.4) };
    else (me = to), (shown = p);
    dressSteps();
    ROAD.saw(p);
    vx = 0;
    pan = null;
    open = true;
    last = now = performance.now();
    paint(false);
    requestAnimationFrame(frame);
  }
  function hide() {
    open = false;
    cerT.splice(0).forEach(clearTimeout); // στη μέση της σκηνής: το δώρο είναι γραμμένο και το κουτί ξαναδείχνεται κλειστό
    trip = down = null;
    box.style.display = "none";
    box.innerHTML = "";
    $("home").classList.remove("rd");
    home();
  }
  bR.onclick = show;
  // αλλαγή μεγέθους ή στροφή του κινητού: ο δρόμος ξαναμετριέται και μένει στο ίδιο σημείο
  let rz = 0;
  addEventListener("resize", () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (!open) return;
      const k = (cx + W * 0.36) / LEN;
      trip = down = null;
      build();
      shown = ROAD.pts();
      me = xOf(shown);
      cx = clampX(k * LEN - W * 0.36);
      dressSteps();
      paint(false);
    }, 180);
  });
  return { home, end, toast, show, hide, pic, card, tap, go: (i) => (pan = null, (cx = clampX(X[(i < S.length ? S[i] : BX[i - S.length]).a] - W * 0.5))), get open() { return open; } };
})();
