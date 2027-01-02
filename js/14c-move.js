// Μεταφορά προόδου χωρίς διακομιστή. Στο iPhone η εγκατεστημένη εφαρμογή έχει δική της, άδεια αποθήκη: ο παίκτης αντιγράφει
// έναν κωδικό στο Safari (📋⬆) και τον επικολλά στην εφαρμογή (📋⬇).
//
// Κωδικός: AFL1.<τρόπος>.<έλεγχος>.<δεδομένα σε base64url>. Μέσα έχει τους παίκτες της συσκευής, με τα ονόματα που έγραψε ο
// ίδιος ο παίκτης, και τίποτα άλλο.
//
// Ό,τι επικολλάται θεωρείται ξένο. Περνούν ΜΟΝΟ τα πεδία του πίνακα PLAYER, με τον τύπο και τα όριά τους· ό,τι άλλο
// πετιέται. Καινούργιο πεδίο στον παίκτη που πρέπει να μεταφέρεται: μία γραμμή εκεί. Κανένας παίκτης δεν σβήνεται: αν ο
// ίδιος υπάρχει και εδώ με διαφορετική πρόοδο, ο παίκτης διαλέγει ανάμεσα σε δύο κάρτες.
const PASSCODE = (() => {
  const TAG = "AFL1",
    CODE = 200000, // χαρακτήρες: ένας παίκτης με 200 παιχνίδια θέλει περίπου 4.000
    RAW = 600000, // bytes αφού ξεδιπλωθεί· σταματά εκεί, όσο μικρός κι αν ήταν ο κωδικός
    MAX = 20; // παίκτες

  // ---- Τι επιτρέπεται. Κάθε κανόνας δίνει την καθαρή τιμή, ή undefined ----
  const num = (a, b, whole) => (v) => (typeof v === "number" && isFinite(v) && v >= a && v <= b && (!whole || Number.isInteger(v)) ? v : undefined),
    int = (a, b) => num(a, b, true),
    bool = (v) => (typeof v === "boolean" ? v : v === 0 || v === 1 ? v : undefined),
    str = (rx) => (v) => (typeof v === "string" && rx.test(v) ? v : undefined),
    list = (f, max) => (v) => (Array.isArray(v) && v.length <= max ? v.map(f).filter((x) => x !== undefined) : undefined),
    // όσα πρέπει να μείνουν στη θέση τους: ένα λάθος ακυρώνει όλη τη λίστα
    row = (f, n) => (v) => {
      if (!Array.isArray(v) || v.length > n) return undefined;
      const a = v.map(f);
      return a.includes(undefined) ? undefined : a;
    },
    obj = (S, must) => (v) => {
      if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
      const o = {};
      for (const k in S) {
        const x = Object.prototype.hasOwnProperty.call(v, k) ? S[k](v[k]) : undefined;
        if (x !== undefined) o[k] = x;
      }
      return (must || []).every((k) => k in o) ? o : undefined;
    },
    map = (rx, f, max) => (v) => {
      if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
      const o = {};
      Object.keys(v).slice(0, max).forEach((k) => {
        const x = rx.test(k) && !/^(__proto__|constructor|prototype)$/.test(k) ? f(v[k]) : undefined;
        if (x !== undefined) o[k] = x;
      });
      return o;
    },
    // κείμενο που είναι το ίδιο JSON (sg_ck, sg_lv, sg_app)
    json = (f) => (v) => {
      if (typeof v !== "string" || v.length > 20000) return undefined;
      if (v === "") return "";
      try {
        const x = f(JSON.parse(v));
        return x === undefined ? undefined : JSON.stringify(x);
      } catch (e) {
        return undefined;
      }
    };
  const PTS = num(0, 1e7),
    ID = /^[a-z0-9][a-z0-9._-]{0,31}$/i,
    WORD = str(ID),
    PLACE = new RegExp("^(" + LV.list.map((l) => l.id).concat("all").join("|") + ")$"),
    BITS = str(/^[01]{0,64}$/),
    COL = int(0, 0xffffff),
    digits = (max) => (v) => (typeof v === "string" && /^\d{1,8}(\.\d{1,3})?$/.test(v) && +v <= max ? v : undefined),
    LEVEL = obj({ v: int(0, 99), fl: int(0, 1e4), n: int(0, 200), i: int(0, 200), got: BITS, keys: row(WORD, 40), open: row(WORD, 40), st: BITS, he: BITS, hurt: num(0, 1), score: PTS, t: num(0, 1e9), x: num(-1000, 1000), z: num(-1000, 1000), yaw: num(-1000, 1000), pc: num(0, 100) },
      ["v", "n", "i", "got", "keys", "open", "st", "he", "hurt", "score", "t", "x", "z", "yaw"]),
    HOUSE = obj({ s: int(0, 22), d: int(0, 9), k: row(bool, 5), r: row(bool, 8), n: row(bool, 12), g: int(0, 9), l: row(bool, 9), w: bool }, ["s", "d", "k", "r", "n", "g", "l", "w"]),
    KEYS = {
      sg_app: json(obj({ form: WORD, coat: COL, pants: COL, skin: COL })),
      sg_prog: digits(100),
      sg_pts: digits(1e7),
      sg_girl: str(/^[01]$/),
      sg_lady: str(/^(survivor|elf|reindeer)?(,(survivor|elf|reindeer)){0,2}$/), // ποιοι Common είναι γυναίκα
      nk_best: digits(1e7),
      sg_ck: json(HOUSE),
      sg_lv: json(map(PLACE, LEVEL, 12)),
      sg_at: str(PLACE),
    },
    KEYL = list(WORD, 400),
    PLAYER = obj({
      id: str(/^p[a-z0-9]{1,24}$/),
      name: (v) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>&"'`]/g, "").trim().slice(0, 14) || "Player" : undefined),
      best: PTS, last: PTS, games: int(0, 1e6), chap: int(0, 2),
      hist: list(obj({ t: num(0, 4e12), s: PTS, w: bool, p: int(0, 1) }, ["t", "s", "w"]), 200),
      keys: obj(KEYS),
      lv: map(PLACE, obj({ best: PTS, last: PTS, games: int(0, 1e6), done: bool, stars: int(0, 20), pc: num(0, 100), md: int(0, 7), tm: num(0, 1e6), pb: PTS, pstars: int(0, 20), pmd: int(0, 7), ptm: num(0, 1e6) }), 12),
      run: map(PLACE, obj({ t: num(0, 1e7), old: bool, h: bool, s: bool, pw: bool }, ["t"]), 12),
      mercy: int(0, 1), way: int(0, 1), // η χάρη του Θανάτου και ο δείκτης διαφυγής δόθηκαν (js/34c-first.js)
      gx: map(ID, PTS, 30), gl: map(ID, int(1, 7), 30), // αναβάθμιση των παικτών (js/33b1-grow.js)
      won: list(WORD, 30), esc: list(WORD, 30), fav: WORD, skin: map(ID, WORD, 30),
      road: obj({
        v: int(0, 99), pts: PTS, seen: PTS, from: PTS,
        first: map(PLACE, KEYL, 12), run: map(PLACE, obj({ k: KEYL, u: KEYL, b: PTS, x: map(ID, PTS, 40), lost: bool }, ["k", "u", "b", "x"]), 12), old: map(PLACE, num(0, 1000), 12), on: map(ID, WORD, 20),
        gf: obj({ got: row(WORD, 60), at: row(PTS, 60), now: bool, tl: list(WORD, 20) }, ["got"]),
      }, ["v", "pts", "first", "run", "old", "on", "seen"]),
    }, ["id", "name", "best", "last", "games", "chap", "hist", "keys"]);
  // Ολόκληρο το πακέτο, ή null
  const clean = (d) => {
    if (!d || typeof d !== "object" || !Array.isArray(d.list) || !d.list.length || d.list.length > MAX) return null;
    const L = [];
    for (const p of d.list) {
      const q = PLAYER(p);
      if (q && !L.some((o) => o.id === q.id)) L.push(q);
    }
    return L.length ? { active: L.some((p) => p.id === d.active) ? d.active : L[0].id, list: L } : null;
  };

  // ---- Κωδικός ----
  const sum = (b) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 0x01000193) >>> 0;
    return h.toString(36);
  };
  const b64 = (b) => {
    let s = "";
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  // Περνά τα bytes από ένα ρεύμα, ως ένα όριο
  const pipe = async (b, T, max) => {
    const r = new Blob([b]).stream().pipeThrough(T).getReader(),
      out = [];
    let n = 0;
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      if ((n += value.length) > max) {
        r.cancel().catch(() => {});
        throw new Error("too big");
      }
      out.push(value);
    }
    const a = new Uint8Array(n);
    let at = 0;
    out.forEach((q) => (a.set(q, at), (at += q.length)));
    return a;
  };
  const S = { clean };
  S.code = async (d) => {
    const b = new TextEncoder().encode(JSON.stringify(clean(d || PLAYERS.pack()))),
      z = typeof CompressionStream === "function" ? await pipe(b, new CompressionStream("deflate"), RAW).catch(() => null) : null,
      q = z || b;
    return [TAG, z ? "z" : "j", sum(q), b64(q)].join(".");
  };
  // Κείμενο ➜ πακέτο. null σε ό,τι δεν είναι σωστός κωδικός.
  S.read = async (t) => {
    try {
      if (typeof t !== "string" || t.length > CODE) return null;
      const m = t.trim().match(/^AFL1\.([zj])\.([a-z0-9]{1,7})\.([A-Za-z0-9_-]+)$/);
      if (!m) return null;
      let b = unb64(m[3]);
      if (sum(b) !== m[2]) return null;
      if (m[1] === "z") b = await pipe(b, new DecompressionStream("deflate"), RAW);
      if (b.length > RAW) return null;
      return clean(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(b)));
    } catch (e) {
      return null;
    }
  };

  // ---- Ένωση ----
  const pts = (p) => (p.road && p.road.pts) || 0,
    pct = (p) => Math.max(0, ...Object.values(p.lv || {}).map((q) => q.pc || 0), +(p.keys || {}).sg_prog || 0),
    // παίκτης που δεν έχει κάνει τίποτα ακόμη
    blank = (p) => !p.games && !p.best && !p.chap && !pts(p) && !pct(p),
    same = (a, b) => JSON.stringify(PLAYER(a)) === JSON.stringify(PLAYER(b));
  // Τι θα γίνει: { list, ask: [[εδώ, κωδικός]] }. Όποιος δεν υπάρχει εδώ προστίθεται· όποιος υπάρχει ίδιος μένει.
  S.merge = (mine, got) => {
    let L = mine.list.filter((p) => !blank(p) || got.list.some((q) => q.id === p.id));
    const ask = [];
    got.list.forEach((q) => {
      const k = L.findIndex((p) => p.id === q.id);
      if (k < 0) L.push(q);
      else if (blank(L[k])) L[k] = q;
      else if (!blank(q) && !same(L[k], q)) ask.push([L[k], q]);
    });
    if (L.length > MAX) L = L.slice(0, MAX); // οι δικοί μας είναι πρώτοι
    const keep = L.find((p) => p.id === mine.active);
    // όποιος παίζει ήδη εδώ συνεχίζει να είναι ο ενεργός
    return { active: keep && !blank(keep) ? keep.id : L.some((p) => p.id === got.active) ? got.active : L[0].id, list: L, ask };
  };
  S.fresh = () => PLAYERS.pack().list.every(blank);

  // ---- Οθόνη ----
  const C = document.getElementById("mvCard"),
    ic = (n) => ICONS.svg(n),
    shut = () => C && ((C.style.display = "none"), (C.textContent = ""));
  const box = (h, cls) => {
    C.innerHTML = "<div class=\"plBox " + (cls || "") + "\"><button class=\"cls\" aria-label=\"Close\">" + ic("x") + "</button>" + h + "</div>";
    C.style.display = "flex";
    C.querySelector(".cls").onclick = shut;
  };
  const flash = (b, n) => {
    const was = b.innerHTML;
    b.innerHTML = ic(n);
    b.classList.add(n === "check" ? "ok" : "bad");
    setTimeout(() => ((b.innerHTML = was), b.classList.remove("ok", "bad")), 1600);
  };
  // Αν το κινητό δεν αφήνει το πρόχειρο, ο κωδικός φαίνεται σε κουτί για να αντιγραφεί ή να επικολληθεί με το χέρι.
  const byHand = (text) => {
    box("<textarea spellcheck=\"false\" autocomplete=\"off\" autocapitalize=\"off\" maxlength=\"" + CODE + "\" aria-label=\"Code\"></textarea>" + (text ? "" : "<button class=\"mb gold\" aria-label=\"Done\">" + ic("paste") + "Load</button>"), "hand");
    const a = C.querySelector("textarea"),
      b = C.querySelector(".mb");
    if (text) (a.value = text), (a.readOnly = true), a.focus(), a.select();
    if (b) b.onclick = () => S.take(a.value, b);
  };
  let ready = null; // ο κωδικός ετοιμάζεται πριν από το πάτημα: το Safari δίνει το πρόχειρο μόνο μέσα στο ίδιο το πάτημα
  S.prep = () => S.code().then((c) => (ready = c), () => (ready = null));
  S.out = (b) => {
    if (!ready) return void S.prep();
    const c = ready;
    try {
      navigator.clipboard.writeText(c).then(() => flash(b, "check"), () => byHand(c));
    } catch (e) {
      byHand(c);
    }
  };
  S.in = (b) => {
    try {
      navigator.clipboard.readText().then((t) => S.take(t, b), () => byHand());
    } catch (e) {
      byHand();
    }
  };
  S.take = async (t, b) => {
    const got = await S.read(t);
    if (!got) return b && b.isConnected ? flash(b, "x") : undefined;
    const r = S.merge(PLAYERS.pack(), got);
    next(r);
  };
  // Ένας παίκτης υπάρχει και εδώ και στον κωδικό, με άλλη πρόοδο: δύο κάρτες, και μένει όποια πατηθεί.
  const next = (r) => {
    const q = r.ask.shift();
    if (!q) return shut(), PLAYERS.unpack({ active: r.active, list: r.list });
    const card = (p, n) => "<button class=\"mvP\"><i>" + ic(n) + "</i><b></b><span>" + ic("footsteps") + Math.round(pts(p)) + "</span><span>" + ic("laurels-trophy") + p.best + "</span><span>" + Math.round(pct(p)) + "%</span></button>";
    box(card(q[0], "offline") + card(q[1], "paste"), "two");
    C.querySelectorAll(".mvP").forEach((b, i) => {
      b.querySelector("b").textContent = q[i].name;
      b.onclick = () => {
        r.list[r.list.findIndex((p) => p.id === q[0].id)] = q[i];
        next(r);
      };
    });
  };
  S.wire = (out, inn) => {
    S.prep();
    if (out) out.onclick = () => S.out(out);
    if (inn) inn.onclick = () => S.in(inn);
  };
  return S;
})();
