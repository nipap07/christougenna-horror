// Φτιάχνει το js/01b-icons.js: ένα ενιαίο σετ εικονιδίων για όλο το παιχνίδι.
// Πηγή: game-icons.net (άδεια CC BY 3.0, βλ. assets/CREDITS.md και credits.html), μέσα από το πακέτο
// @iconify-json/game-icons. Το εργαλείο κρατά μόνο όσα χρειάζεται το παιχνίδι και στρογγυλεύει τα σχήματα.
//
//   npm i --prefix <φάκελος> @iconify-json/game-icons svgo
//   node tools/ui/build-icons.js <φάκελος>/node_modules
const path = require("path"),
  fs = require("fs");
const NM = path.resolve(process.argv[2] || "node_modules"),
  set = require(path.join(NM, "@iconify-json/game-icons/icons.json")).icons,
  { optimize } = require(path.join(NM, "svgo/dist/svgo-node.cjs"));

// εικονίδιο ➜ ποια emoji αντικαθιστά
const USE = {
  "skeleton-key": "🔑",
  "wooden-door": "🚪",
  "scroll-unfurled": "📜",
  person: "🧍",
  "checkered-flag": "🏁",
  ladder: "🪜",
  run: "🏃",
  scissors: "✂",
  electric: "⚡",
  "musical-notes": "🎵 ♪",
  footsteps: "👣",
  envelope: "✉",
  mailbox: "📬 📪 📭",
  campfire: "🔥",
  "combination-lock": "🔢",
  lever: "🕹",
  crowbar: "🔨",
  screw: "🔩",
  strongbox: "🔐",
  "padlock-open": "🔓",
  padlock: "🔒",
  cowled: "🫣",
  talk: "💬",
  silenced: "🤐",
  siren: "🚨",
  hand: "✋",
  megaphone: "📢",
  "executioner-hood": "💂",
  hearts: "❤",
  "mountain-climbing": "🧗",
  "round-star": "⭐ ★",
  "semi-closed-eye": "👁",
  "evil-eyes": "👀",
  "jump-across": "⤴",
  kneeling: "🧎",
  flashlight: "🔦",
  "broken-heart": "💔 🤕",
  "light-bulb": "💡",
  "shaking-hands": "🤝",
  "exit-door": "⏏",
  "bowie-knife": "🗡",
  "wood-pile": "🪵",
  gears: "⚙",
  "rope-coil": "🪢",
  "war-pick": "⛏",
  "ice-cube": "🧊",
  "crystal-cluster": "💎",
  "treasure-map": "🗺",
  "monkey-wrench": "🔧",
  valve: "🚰",
  "power-button": "🎚",
  plug: "🔌",
  "radio-tower": "📡",
  elevator: "🛗",
  "boss-key": "🗝",
  "death-skull": "💀",
  "laurels-trophy": "🏆",
  "coffee-mug": "☕ 🥤",
  "snowflake-2": "❄",
  stopwatch: "⏱",
  house: "🏠",
  "spooky-house": "🏚",
  hood: "🎖",
  "police-officer-head": "👴",
  "backward-time": "🕘",
  moon: "🌙",
  "three-friends": "👥",
  clothes: "👕",
  palette: "🎨",
  "drama-masks": "🎭",
  "play-button": "▶",
  "anticlockwise-rotation": "↺",
  "pause-button": "⏸",
  "bubbling-flask": "🧪",
  click: "👆",
  save: "💾",
  miner: "👷",
  "vintage-robot": "🤖",
  "crossed-chains": "⛓",
  "daemon-skull": "😈",
  crown: "👑",
  factory: "🏭",
  "hospital-cross": "🏥",
  trumpet: "🎺",
  drum: "🥁",
  "checked-shield": "🛡",
  "magnifying-glass": "🔍",
  "jigsaw-piece": "🧩",
  calendar: "📅",
  ghost: "👻",
  "cardboard-box": "📦",
  prayer: "🙏",
  "wind-slap": "💨",
  brain: "🧠",
  "settings-knobs": "🎛",
  "night-sleep": "💤 😴",
  ages: "🧒 👦",
  "thought-bubble": "💭",
  "angry-eyes": "😡",
  pencil: "✏",
  "return-arrow": "↩",
  "life-buoy": "🆘",
  "unlit-bomb": "💣",
  "bright-explosion": "💥",
  "wolf-trap": "🪤",
  "photo-camera": "📷",
  "sound-on": "🔊",
  "sound-off": "🔇",
  help: "❓",
  gamepad: "🎮",
  barricade: "🚧",
  "sharp-smile": "🙂",
  shirt: "🧥",
  trousers: "👖",
  headphones: "🎧",
  screaming: "😱",
  sunbeams: "🔆",
};
// δικά μας σχήματα, όπου το σετ δεν έχει κάτι κατάλληλο (512×512)
const OWN = {
  canary: ["🐤", "M150 200a74 74 0 0 1 140-34c12 24 38 38 66 54 56 32 90 74 108 130l-92-18c-28 56-86 88-148 82-70-8-116-62-108-132l4-34-66-10zM214 168a15 15 0 1 0 0 30 15 15 0 0 0 0-30zM216 412h20v56h-20zm50 0h20v56h-20z"],
  lantern: ["🏮", "M216 36h80v34h-80zM176 84h160v32H176zM188 132h136l20 224H168zm36 32-14 160h92l-14-160zM256 196c26 34 34 54 34 74a34 34 0 0 1-68 0c0-20 8-40 34-74zM156 372h200v40H156zM200 428h112v36H200z"],
  rails: ["🛤", "M52 150h408l-52 196H104zM96 192l28 112h264l28-112zM30 118h452v40H30zM150 356a44 44 0 1 1 0 88 44 44 0 0 1 0-88zM362 356a44 44 0 1 1 0 88 44 44 0 0 1 0-88zM24 456h464v22H24zM140 104l44-52 54 30 40-44 70 42 24 24z"],
  bell: ["🔔", "M256 36a28 28 0 0 1 28 28v12c62 12 100 64 100 128v92l44 64v24H84v-24l44-64v-92c0-64 38-116 100-128V64a28 28 0 0 1 28-28zM202 404h108a54 54 0 0 1-108 0z"],
  battery: ["🔋", "M196 52h120v44h44a24 24 0 0 1 24 24v324a24 24 0 0 1-24 24H152a24 24 0 0 1-24-24V120a24 24 0 0 1 24-24h44zM164 132v300h184V132zM190 158h132v66H190zm0 84h132v66H190zm0 84h132v80H190z"],
  sled: ["🛷", "M40 150c0-44 36-80 80-80h20v44h-20c-20 0-36 16-36 36 0 14 8 26 20 32h300c34 0 62 28 62 62v6h-44v-6c0-10-8-18-18-18H112v46h48v-26h40v26h96v-26h40v26h50v40H396l16 56h60c18 0 32-14 32-32h-8 40c0 42-34 76-76 76H72c-22 0-40-18-40-40v-4h40v0h48l16-56H40zm136 162-16 56h84v-56zm108 0v56h84l-16-56z"],
  volcano: ["🌋", "M160 286l34 28 30-20 32 36 32-36 30 20 34-28 122 178H38zM196 232h120l18 28-22 20-28-19-28 32-28-32-28 19-22-20zM236 210c-26-42-62-46-86-84 36 12 62 20 82 48 2-46-14-78 4-132 14 38 32 64 32 106 14-32 38-48 74-54-28 34-44 66-60 116z"],
  hush: ["🤫", "M256 36a200 200 0 1 0 0 400 200 200 0 0 0 0-400zM182 172a26 26 0 1 1 0 52 26 26 0 0 1 0-52zM330 172a26 26 0 1 1 0 52 26 26 0 0 1 0-52zM152 296h48v22h-48zM312 296h48v22h-48zM210 262a46 46 0 0 1 92 0v168h-92zM256 234a28 28 0 0 0-28 28v242h150c20 0 34-14 34-34v-20H284V262a28 28 0 0 0-28-28z"],
  up: ["⬆", "M256 60 440 260H320v190H192V260H72z"],
  locomotive: ["🚂", "M104 122h84l-16 26v56h-52v-56zM84 204h216v-92h-18V76h206v36h-18v236H84zM336 128v86h94v-86zM206 204a34 34 0 0 1 68 0zM84 300 18 424h72v-40h392v-36H84zM98 404a50 50 0 1 0 100 0a50 50 0 1 0-100 0zM132 404a16 16 0 1 1 32 0a16 16 0 1 1-32 0zM228 404a50 50 0 1 0 100 0a50 50 0 1 0-100 0zM262 404a16 16 0 1 1 32 0a16 16 0 1 1-32 0zM358 404a50 50 0 1 0 100 0a50 50 0 1 0-100 0zM392 404a16 16 0 1 1 32 0a16 16 0 1 1-32 0zM118 78a26 26 0 1 0 52 0a26 26 0 1 0-52 0zM172 44a20 20 0 1 0 40 0a20 20 0 1 0-40 0z"], // από το πλάι· το έτοιμο διαβαζόταν σαν πιστόλι
  down: ["⬇", "M256 452 72 252h120V62h128v190h120z"],
  left: ["⬅", "M60 256 260 72v120h190v128H260v120z"],
  next: ["➜ →", "M452 256 262 90v96H60v140h202v96z"],
  check: ["✓ ✔", "M196 412 54 270l58-58 84 84 204-204 58 58z"],
  x: ["✕ ✖ ❌", "M120 64 256 200 392 64l56 56-136 136 136 136-56 56-136-136-136 136-56-56 136-136L64 120z"],
  plus: ["➕", "M212 70h88v142h142v88H300v142h-88V300H70v-88h142z"],
  no: ["🚫", "M256 40a216 216 0 1 0 0 432 216 216 0 0 0 0-432zm0 60c32 0 62 10 87 26L126 343a156 156 0 0 1 130-243zm0 312c-32 0-62-10-87-26l217-217a156 156 0 0 1-130 243z"],
  stop: ["⏹", "M90 90h332v332H90z"],
  blades: ["⚔", "M423 89 409 140 225 324 259 358 235 382 199 347 120 426 86 392 165 313 130 277 154 253 188 287 372 103zM89 89 140 103 246 209 209 246 103 140zM303 266 324 287 358 253 382 277 347 313 426 392 392 426 313 347 277 382 253 358 287 324 266 303z"],
  raven: ["🐦‍⬛ 🐦", "M64 376Q104 200 256 164 252 72 336 72 404 72 418 126L496 166 412 188Q418 322 298 378L296 452h40v20h-104v-20h40v-66l-30 8v58h32v20h-96v-20h40v-48L176 412 32 484zM344 116a18 18 0 1 0 0 36 18 18 0 0 0 0-36z"],
  dots: ["⋯", "M96 256a44 44 0 1 1 88 0 44 44 0 0 1-88 0zm116 0a44 44 0 1 1 88 0 44 44 0 0 1-88 0zm116 0a44 44 0 1 1 88 0 44 44 0 0 1-88 0z"],
  share: ["⎙", "M256 40l104 104-34 34-46-46v196h-48V132l-46 46-34-34zM112 212h72v44h-40v176h224V256h-40v-44h72a12 12 0 0 1 12 12v240a12 12 0 0 1-12 12H112a12 12 0 0 1-12-12V224a12 12 0 0 1 12-12z"],
  addbox: ["⊞", "M116 60h280a56 56 0 0 1 56 56v280a56 56 0 0 1-56 56H116a56 56 0 0 1-56-56V116a56 56 0 0 1 56-56zM116 104a12 12 0 0 0-12 12v280a12 12 0 0 0 12 12h280a12 12 0 0 0 12-12V116a12 12 0 0 0-12-12zM234 160h44v74h74v44h-74v74h-44v-74h-74v-44h74z"],
  expand: ["⛶", "M64 64h140v44H139l86 86-31 31-86-86v65H64zM448 448H308v-44h65l-86-86 31-31 86 86v-65h44z"],
  install: ["📲", "M140 30h232a36 36 0 0 1 36 36v380a36 36 0 0 1-36 36H140a36 36 0 0 1-36-36V66a36 36 0 0 1 36-36zM148 74v364h216V74zM232 130h48v130h62L256 356 170 260h62z"],
  copy: ["🗐", "M190 150h230v300H190zM230 190v220h150V190zM100 60h230v60h-40v-20H140v220h20v40h-60z"],
  paste: ["📋", "M110 90h292v380H110zM150 130v300h212V130zM196 50h120v70H196zM236 180h40v100h56l-76 90-76-90h56z"],
  offline: ["📴", "M140 30h232a36 36 0 0 1 36 36v380a36 36 0 0 1-36 36H140a36 36 0 0 1-36-36V66a36 36 0 0 1 36-36zM148 74v364h216V74zM238 338l-78-78 32-32 46 46 84-84 32 32z"],
  dot: ["🔴 🟡 ●", "M256 76a180 180 0 1 0 0 360 180 180 0 0 0 0-360z"],
  duct: ["🕳", "M30 52h52v178H30zM430 52h52v178h-52zM98 78h316v126h-74v-52H172v52H98zM256 232l92 104h-56v128h-72V336h-56z"], // ο σωλήνας με την τρύπα του: από εδώ μπαίνεις (πρώτο κυνηγητό)
  aegis: ["🪦", "M256 20 456 82v168c0 122-82 202-200 246C138 452 56 372 56 250V82zM256 62 94 112v138c0 100 66 168 162 205 96-37 162-105 162-205V112zM256 112c74 12 110 78 114 150 2 44-4 78-18 104-26 30-60 50-96 64-36-14-70-34-96-64-14-26-20-60-18-104 4-72 40-138 114-150zM256 186c-42 18-60 56-58 98 2 42 28 68 58 84 30-16 56-42 58-84 2-42-16-80-58-98zM216 274l32 20-7 16-23-9zM296 274l-2 27-23 9-7-16z"], // η κουκούλα του Θανάτου μέσα σε ασπίδα: «αυτή τη φορά σε καλύπτω»
  star0: ["☆", "M256 36l64 146 158 14-120 104 36 154-138-82-138 82 36-154L34 196l158-14zm0 98-36 84-91 8 69 60-21 89 79-47 79 47-21-89 69-60-91-8z"],
};

const P = {},
  E = {};
const add = (n, d, em) => {
  P[n] = d;
  em.split(" ").forEach((e) => (E[e] = n));
};
for (const n in USE) {
  if (!set[n]) throw new Error("λείπει το εικονίδιο " + n);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' + set[n].body + "</svg>",
    out = optimize(svg, { multipass: true, floatPrecision: 0, plugins: ["preset-default", { name: "mergePaths", params: { force: true } }] }).data,
    d = [...out.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join("");
  if (/<(circle|rect|ellipse|g )|transform=/.test(out)) throw new Error("σύνθετο σχήμα: " + n);
  add(n, d, USE[n]);
}
for (const n in OWN) add(n, OWN[n][1], OWN[n][0]);

const js = `// ΑΥΤΟΜΑΤΟ ΑΡΧΕΙΟ, μην το αλλάζεις με το χέρι: βγαίνει από το tools/ui/build-icons.js.
// Ένα ενιαίο σετ εικονιδίων για όλο το παιχνίδι. Σχέδια: game-icons.net (CC BY 3.0, οι δημιουργοί στο
// credits.html) και λίγα δικά μας. Ο υπόλοιπος κώδικας συνεχίζει να γράφει emoji· εδώ μεταφράζονται.
//   ICONS.html(κείμενο)  το ίδιο κείμενο με τα emoji του ως σχέδια   ICONS.url(emoji)  εικόνα για CSS
//   ICONS.draw(...)      σχεδιάζει σε καμβά                         ICONS.has(emoji)
const ICONS = (() => {
  const P = ${JSON.stringify(P)},
    E = ${JSON.stringify(E)},
    TINT = { "🔴": "#d8302a", "🟡": "#f0b428" },
    clean = (s) => String(s).replace(/[\\uFE0E\\uFE0F]|\\u200D[\\u2640\\u2642]/g, ""),
    RX = new RegExp(Object.keys(E).sort((a, b) => b.length - a.length).map((e) => e.replace(/[*+?.]/g, "\\\\$&")).join("|"), "gu"),
    I = { P };
  const name = (ch) => E[clean(ch).trim()];
  I.has = (ch) => !!name(ch);
  I.svg = (n, cls, col) => "<svg class=\\"ic" + (cls ? " " + cls : "") + "\\" viewBox=\\"0 0 512 512\\" aria-hidden=\\"true\\"" + (col ? " style=\\"color:" + col + "\\"" : "") + "><path fill=\\"currentColor\\" d=\\"" + P[n] + "\\"/></svg>";
  I.html = (s) => clean(s).replace(RX, (e) => I.svg(E[e], "i-" + E[e], TINT[e]));
  I.url = (ch, col) => {
    const n = P[ch] ? ch : name(ch);
    return n ? "url(\\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'><path fill='" + (col || "#000") + "' d='" + P[n] + "'/></svg>") + "\\")" : "";
  };
  // σχεδιάζει ένα ή περισσότερα εικονίδια σε καμβά, κεντραρισμένα στο (x, y)· επιστρέφει false αν δεν τα ξέρει
  I.draw = (g, s, x, y, size, col) => {
    const L = clean(s).match(RX);
    if (!L || clean(s).replace(RX, "").trim()) return false;
    const w = size * (L.length > 1 ? 0.62 : 1);
    L.forEach((e, i) => {
      g.save();
      g.translate(x + (i - (L.length - 1) / 2) * w - w / 2, y - w / 2);
      g.scale(w / 512, w / 512);
      g.fillStyle = TINT[e] || col || "#f1dfb4";
      g.fill(new Path2D(P[E[e]]));
      g.restore();
    });
    return true;
  };
  // βάζει το εικονίδιο μπροστά από τη λέξη σε ό,τι έχει data-i="όνομα" μέσα στη σελίδα
  I.dress = (root) =>
    (root || document).querySelectorAll("[data-i]").forEach((e) => {
      if (!e.querySelector("svg.ic")) e.insertAdjacentHTML("afterbegin", I.svg(e.getAttribute("data-i")));
    });
  I.dress();
  return I;
})();
`;
const out = path.join(__dirname, "../../js/01b-icons.js");
fs.writeFileSync(out, js);
console.log(Object.keys(P).length + " εικονίδια, " + Object.keys(E).length + " emoji, " + (js.length / 1024).toFixed(0) + " KB");
