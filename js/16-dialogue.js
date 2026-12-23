// Διάλογοι. Κάθε ατάκα μένει γραμμένη με λόγια στον κώδικα (τα κείμενα του Πέτρου, φαίνονται με ?text), αλλά ο
// παίκτης βλέπει εικόνες: ποιος μιλά, και τι λέει. Φωνή δεν υπάρχει. Την επόμενη ατάκα τη φέρνει ένα άγγιγμα.
const TLK = { on: false, i: 0, lines: [], cb: null },
  LT = {
    got: 0,
    ms: [],
    pos: [
      [-6, -29.5, 0.3, "down"],
      [7.5, -1.5, 0.3, "down"],
      [-10, 12, IY + 0.95, "up"],
      [-13.9, 3, IY + 0.3, "up"],
      [-66, -6.2, 0.3, "down"],
    ],
  };
// Ποιος μιλά
const WHO = (n) => ({ GENERAL: "👴", IMPOSTER: "🤖" })[n] || "👷"; // 👴 ο αληθινός Στρατηγός, με το πηλήκιο· 🎖️ ο κουκουλοφόρος
// Τι λέει: [μέρος της ατάκας, εικόνες]. Το ➜ σημαίνει «οδηγεί σε», το · αλλάζει σειρά. Καινούργια ατάκα
// θέλει μία γραμμή εδώ· χωρίς αυτήν φαίνεται μόνο ένα συννεφάκι, και το tools/sim/play.test.js το λέει.
const SAID = [
  // αυλή: ο εργάτης στην πόρτα
  [/You came! Thank goodness/, "🙏 🧍 ❤️"],
  [/We need help/, "🆘 👣 ➜ 🏚️"],
  [/very wrong with the General/, "🎖️ ❓ 😈 · 🏃"],
  // ο Dave στην αίθουσα
  [/Not me\. Rescue the others/, "✋ ➜ 👥 🤝"],
  [/Psst! Follow me/, "🤫 👣 ➜ 👷"],
  [/Come on, this way/, "👣 ➜ 👷"],
  [/This is the hidden door/, "💂 🔑 ➜ 🚪 🔓"],
  // εργαστήριο: ο Alex εξηγεί
  [/You brought someone/, "🧍 ✔️ · 🚪 🔒"],
  [/the one who read our notes/, "🧍 📜 ✔️"],
  [/But that is not the General/, "🎖️ 🚫 👴"],
  [/The evzones (built it in the attic|made it)/, "💂 🔧 ➜ 🤖 🎭 · 👴 ⛓️"],
  [/runs on the letters/, "🧒 💭 🚫 ➜ ✉️ · ✉️ ➜ 🤖 ⚡"],
  [/Five of them are hidden/, "🔍 5 ✉️ · ✉️ ➜ 🔥 ➜ 🤖 💤"],
  [/evzones are not on our side/, "🌙 🤖 👣 · 💂 🚫 🤝"],
  [/They are burning/, "✉️ 🔥 ➜ 🤖 😱"],
  [/It is weaker now/, "🤖 💔 · 🌙 👣"],
  [/only the beginning/, "▶ 🌙"],
  // φυλακή: οι κρατούμενοι
  [/you are not a guard/, "💂 🚫 · 🧍 📜 ❓"],
  [/cannot open this door either/, "🚪 🔒 · 💂 👁 🌙"],
  [/The guards hear everything/, "🤫 · 💂 🔊"],
  [/bring us cocoa/, "👴 ☕ ❤️ · 🤖 👁 👥"],
  [/It sees you better than the yellow/, "🔴👁 ➜ 🧍 🚫"],
  [/sealed door at the end of the hall/, "🚪 🔒 ➜ 🏭 · 💂 👣 ⛓️"],
  // φυλακή: ο αληθινός Στρατηγός
  [/in the cell across from you/, "🤫 🧒 ➜ ⛓️"],
  [/Yes, it is me/, "👴 ✔️ ⛓️ · 🌙 👣 🎭"],
  [/only talk when the guards are far/, "💂 👣 ➜ 💬 · 💂 ➜ 🤖"],
  [/They are its power cores/, "🤖 🟡👁 🔴👁 ⚡"],
  [/cannot love anyone/, "🤖 🚫 ❤️ · 📦💡 ➜ 🧒 💭 🚫"],
  [/friends in the workshop are brave/, "👷 🔥 ✉️ ➜ 🤖 💔"],
  [/bars of your cell are old/, "⛓️ 💔 ➜ 🏃"],
  [/old iron rod on the floor/, "✋ 🔨 ➜ ⛓️ 💥 · 💂 👣 🤫"],
  [/you will not have long/, "🏃 ⏱️"],
  [/hangs from the belt/, "💂 🔑 ➜ ✋"],
  [/see only what is in front/, "💂 👁 🚫 · 💂 ↩️ ➜ ✋ 🔑"],
  [/behind it there is only darkness/, "🔑 ➜ 🚪 🔦 · 💂 ✋ ➜ ⛓️"],
  [/the factory is silent/, "🧍 ❤️ · 🏭 💤"],
  [/freeze when an old music box/, "🔐 ➜ 🎵 ➜ 💂 ⏸"],
  [/code has three numbers/, "🔐 ❓❓❓ · 🏭 💂 🏥"],
  [/wind it near the cells/, "🎵 ➜ 🔓 👥 ⏱️"],
  // απελευθέρωση
  [/and with the key/, "🧍 🔑 ❤️"],
  [/never stopped believing in you/, "🙏 · 👷 ❤️ 🧍"],
  [/I can hardly believe it/, "🚪 🔓 ❤️"],
  [/someone would find a way/, "💭 ✔️"],
  [/knew you would make it/, "👷 💭 🧍 ✔️"],
  [/never look into the red eye/, "👥 👣 · 🔴👁 🚫"],
  [/You really did it/, "🧒 ✔️ ❤️"],
  [/I am free at last/, "⛓️ ➜ 🔓 🙏"],
  [/gave me back my hands/, "🙏 🧒 ✋"],
  [/The robot has two hearts/, "🟡👁 ✖️ ➕ 🔴👁 ✖️ · ➜ 🤖 💤"],
  [/will be lit tonight/, "🌙 🤖 ⬆️ 📦💡 · ➜ 🧒 💭 🚫"],
  [/We will help/, "👷 👷 🤝"],
  [/let us go home/, "👥 ➜ 🏠 🌙"],
  // ο ψεύτικος Στρατηγός: επιθεώρηση στο κελί
  [/SCANNING/, "👁 🔍 7"],
  [/BELIEF LEVEL/, "💭 ✔️ ➜ ❤️"],
  [/71 PERCENT/, "📦💡 71%"],
  [/THE CHILDREN WILL FORGET/, "📦💡 ➜ 🧒 💭 🚫"],
  [/WATCH THE OTHER CELL/, "👁 ➜ ⛓️ ❓ ✖️"],
  [/NO ONE LEAVES/, "🏃 🚫 · 💭 🚫"],
  [/INSPECTION COMPLETE/, "🔍 ✔️"],
  [/DO NOT TRY TO LEAVE/, "7 🏃 🚫"],
  [/STACK IS NEARLY READY/, "📦 📦 ⬆️ ⏱️"],
  [/NO ONE WILL REMEMBER HIM/, "👴 💭 🚫"],
  // ο Στρατηγός φωνάζει τους τσολιάδες
  [/An intruder in the house/, "📢 💂 ➜ 🧍"],
];
const SAYS = (t) => (SAID.find((q) => q[0].test(t)) || [0, "💬"])[1];
function shh() {
  try {
    if (!AC || mMute) return;
    const t = AC.currentTime,
      len = Math.floor(AC.sampleRate * 0.8),
      b = AC.createBuffer(1, len, AC.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const sr = AC.createBufferSource();
    sr.buffer = b;
    const f = AC.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 5200;
    f.Q.value = 0.8;
    const g = AC.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    sr.connect(f);
    f.connect(g);
    g.connect(AC.destination);
    sr.start(t);
  } catch (e) {}
}
function showLine() {
  const b = $("idlg"),
    [who, line] = TLK.lines[TLK.i];
  b.querySelector("b").textContent = who;
  b.querySelector("p").textContent = line;
  b.style.display = "block";
  snd(420, 0.08, "sine", 0.1, 0); // ο ίδιος μικρός ήχος με την εισαγωγή: καινούργια ατάκα
  if (TLK.hook) TLK.hook(who);
}
function talk(lines, cb) {
  TLK.lines = lines;
  TLK.i = 0;
  TLK.cb = cb || null;
  TLK.on = true;
  showLine();
}
function nextLine() {
  TLK.i++;
  if (TLK.i < TLK.lines.length) showLine();
  else {
    TLK.on = false;
    $("idlg").style.display = "none";
    const c = TLK.cb;
    TLK.cb = null;
    if (c) c();
  }
}
