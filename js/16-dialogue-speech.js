const TLK = { on: false, i: 0, t: 0, lines: [], cb: null },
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
const SPK = {
  WORKER: { p: 1.35, r: 0.97, g: "f" },
  PETER: { p: 1.1, r: 0.95, g: "m" },
  MARTA: { p: 1.2, r: 0.95, g: "f" },
  TOBIAS: { p: 0.95, r: 0.93, g: "m" },
  ALEX: { p: 0.9, r: 0.92, g: "m" },
  DAVE: { p: 1.1, r: 0.95, g: "m" },
  GENERAL: { p: 0.78, r: 0.88, g: "m" },
  IMPOSTER: { p: 0.6, r: 0.85, g: "m" },
};
let SPV = [],
  spT = 0;
function loadV() {
  try {
    SPV = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  } catch (e) {
    SPV = [];
  }
}
try {
  loadV();
  speechSynthesis.onvoiceschanged = loadV;
} catch (e) {}
function vScore(v) {
  let n = 0;
  if (/natural|neural|online/i.test(v.name)) n += 5;
  if (/premium|enhanced/i.test(v.name)) n += 4;
  if (/google/i.test(v.name)) n += 3;
  if (/en[-_]US/i.test(v.lang)) n += 1;
  if (/espeak/i.test(v.name)) n -= 5;
  return n;
}
function pickV(g, who) {
  if (!SPV.length) return null;
  const F =
      /female|zira|samantha|susan|hazel|karen|moira|tessa|fiona|victoria|catherine|linda|heera|aria|jenny|sonia|libby|emma|michelle|natasha|clara|ava|nova|allison/i,
    Mm =
      /male|david|mark|daniel|alex|fred|george|ryan|james|guy|tom|oliver|davis|christopher|eric|roger|brian|andrew|steffan|arthur/i;
  let l = SPV.filter((v) =>
    g === "f" ? F.test(v.name) : Mm.test(v.name) && !/female/i.test(v.name),
  );
  if (!l.length) l = SPV.slice();
  l.sort((a, b) => vScore(b) - vScore(a));
  let top = l.filter((v) => vScore(v) === vScore(l[0]));
  if (top.length < 2) top = l.slice(0, Math.min(3, l.length));
  let h = 0;
  for (const c of who) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return top[h % top.length];
}
let spR = 0,
  SPU = null;
function speak(who, text) {
  try {
    if (!window.speechSynthesis || !text || mMute) return;
    if (!SPV.length) loadV();
    speechSynthesis.cancel();
    clearTimeout(spT);
    clearTimeout(spR);
    spT = setTimeout(() => spGo(who, text, 0), 90);
  } catch (e) {}
}
function spGo(who, text, n) {
  try {
    if (mMute) return;
    speechSynthesis.resume();
    const c = SPK[who] || { p: 1, r: 0.95, g: "m" },
      u = new SpeechSynthesisUtterance(text),
      v = n ? null : pickV(c.g, who);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = "en-US";
    u.pitch = n ? 1 : c.p;
    u.rate = c.r;
    u.volume = 1;
    let st = false;
    u.onstart = () => {
      st = true;
    };
    u.onerror = (e) => {
      if (e && (e.error === "canceled" || e.error === "interrupted")) return;
      if (!st && n < 2) setTimeout(() => spGo(who, text, n + 1), 150);
    };
    SPU = u;
    speechSynthesis.speak(u);
    clearTimeout(spR);
    spR = setTimeout(() => {
      if (!st && n < 2 && SPU === u && !mMute) {
        speechSynthesis.cancel();
        spGo(who, text, n + 1);
      }
    }, 1000);
  } catch (e) {}
}
function stopSpeech() {
  try {
    clearTimeout(spT);
    clearTimeout(spR);
    speechSynthesis.cancel();
  } catch (e) {}
}
let spN = 0;
function spUnlock() {
  if (spN >= 4) return;
  spN++;
  try {
    if (speechSynthesis.speaking) return;
    const u = new SpeechSynthesisUtterance(".");
    u.volume = 0;
    u.rate = 2;
    speechSynthesis.speak(u);
  } catch (e) {}
}
["touchend", "click", "keydown"].forEach((n) => addEventListener(n, spUnlock, true));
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
  const b = $("idlg");
  b.querySelector("b").textContent = TLK.lines[TLK.i][0];
  b.querySelector("p").textContent = TLK.lines[TLK.i][1];
  b.style.display = "block";
  TLK.t = 5;
  if (TLK.hook) TLK.hook(TLK.lines[TLK.i][0]);
  speak(TLK.lines[TLK.i][0], TLK.lines[TLK.i][1]);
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
    stopSpeech();
    const c = TLK.cb;
    TLK.cb = null;
    if (c) c();
  }
}
