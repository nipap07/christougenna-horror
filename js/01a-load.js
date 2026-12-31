// Φόρτωση σε στάδια: ποια αρχεία κατεβαίνουν πρώτα, και πότε γίνεται η δουλειά που φέρνει το καθένα.
//
// Κάθε μέρος του παιχνιδιού είναι ένας «τόπος» (LOAD.NEED). Τα scripts ζητούν τα μοντέλα και τις υφές τους όπως πάντα·
// εδώ μπαίνουν σε ουρά, και πρώτα περνούν όσα χρειάζεται ο τόπος που θα παιχτεί (LOAD.order). Ποιος τόπος είναι
// έτοιμος και τι γίνεται αν ο παίκτης φτάσει νωρίτερα: js/40b-stages.js.
//
//   LOAD.ask(url, ξεκίνα)   ένα αρχείο στην ουρά· αν κολλήσει ή αποτύχει ξαναζητιέται, ως τρεις φορές
//   JOBS.push(url, δουλειά)  δουλειά του επεξεργαστή, σε μικρές δόσεις, με την ίδια σειρά προτεραιότητας
//   PREP.run(τι, ...)        βαριά αριθμητική σε δεύτερο νήμα (js/prep-worker.js): ούτε ένα καρέ δεν χάνεται
const LOAD = {
  files: {}, // διεύθυνση ➜ { st: wait | on | got | done | bad, f: πόσο κατέβηκε (0–1), left: πόσοι το περιμένουν }
  on: 0,
  at: 0, // πότε προχώρησε κάτι τελευταία φορά
  MAX: 6, // πόσα μαζί
  STALL: 15, // τόσα δευτερόλεπτα χωρίς κανένα byte: ξανά από την αρχή
  TRIES: 3,
  again: 0, // πόσες φορές χρειάστηκε να ξαναζητηθεί κάτι
  first: 1, // ως ποια θέση της σειράς φτάνει ο πρώτος τόπος. Μηδενίζεται όταν ανάψει το PLAY
  order: ["core", "yard", "people", "house", "mon", "west", "ws", "pr", "fac"],
  // Τι χρειάζεται κάθε τόπος. Ό,τι δεν γράφεται πουθενά κατεβαίνει αμέσως. (Τα 2K τα ζητούν μόνο οι πίστες, όταν ανοίξουν.)
  NEED: {
    core: /models\/(man|woman|hero_anims|moves)|eye\.jpg/,
    yard: /textures\/(snow|prison_wall|floor|room_wall)_[a-z]+\.|fir_/,
    people: /folk/,
    house: /textures\/(wall|ceiling|floor|brick|rug|room_wall|pipe)_[a-z]+\.|bookshelf|chandelier|chair|sofa|picture|clock/,
    mon: /mon_/,
    west: /textures\/(wall|prison_floor|prison_wall)_[a-z]+\./,
    ws: /textures\/(wall|floor|ceiling|rug|brick)_[a-z]+\./,
    pr: /textures\/(prison_floor|prison_wall)_[a-z]+\.|bookshelf/,
    fac: /factory_/,
    lvl: /textures\/(snow|floor|pipe)_[a-z]+\.|fir_|folk|mon_|drowned/,
    form: /models\/death/, // ό,τι ζητά μια μορφή του παίκτη μέσα στο παιχνίδι (js/02h-death.js)
    snd: /assets\/sounds\//, // οι ήχοι του Πέτρου (js/08e-dread.js): ζητιούνται αφού ανάψει το PLAY, μετά τους τρεις πρώτους τόπους
  },
};
// Από πού θα συνεχίσει ο παίκτης; Πρώτη ματιά, πριν φορτώσουν οι παίκτες και οι πίστες, για να μην κατεβαίνει στην αρχή η
// αυλή σε όποιον είναι ήδη στη φυλακή. Την τελική απάντηση τη δίνει το STAGE.guess.
try {
  const g = (k) => localStorage.getItem(k),
    P = JSON.parse(g("sg_players") || "{}"),
    p = (P.list || []).find((q) => q.id === P.active) || {},
    at = g("sg_at"),
    ck = g("sg_ck"),
    f = /[?&]prison\b/.test(location.search) ? ["people", "mon", "pr"]
      : at && at !== "pole" && (g("sg_lv") || "").includes(at) ? ["people", "mon", "lvl"]
        : p.chap === 1 ? ["people", "mon", "pr"]
          : p.chap === 2 ? ["people", "house", "mon", "ws"]
            : ck ? (JSON.parse(ck).w ? ["people", "house", "mon", "ws"] : ["people", "house"])
              : ["yard"];
  LOAD.order = ["core"].concat(f, LOAD.order.filter((k) => k !== "core" && !f.includes(k)));
  LOAD.first = f.length;
} catch (e) {}
LOAD.rank = (url) => {
  const c = LOAD.cap(); // μέσα σε πίστα ο Θάνατος κατεβαίνει μαζί με τα δικά της: τον καλεί ο παίκτης εκεί (js/02h-death.js)
  if (LOAD.NEED.snd.test(url)) return Math.min(c, 3.5);
  if (c < 1e9 && LOAD.NEED.form.test(url)) return c;
  if (LOAD.soon && LOAD.NEED.form.test(url)) return LOAD.order.indexOf("mon") + 0.5; // θα τον χρειαστεί στην πρώτη νύχτα (js/34c-first.js)
  const i = LOAD.order.findIndex((k) => LOAD.NEED[k].test(url));
  return i < 0 ? (Object.values(LOAD.NEED).some((r) => r.test(url)) ? 90 : 0) : i;
};
// Έφτασαν (ή χάθηκαν οριστικά) όλα τα αρχεία ενός τόπου, και έγινε η δουλειά τους;
LOAD.done = (k) => {
  const R = LOAD.NEED[k];
  for (const u in LOAD.files) if (R.test(u) && !/done|bad/.test(LOAD.files[u].st)) return false;
  return !JOBS.q.some((j) => R.test(j.u));
};
// από 0 ως 1
LOAD.part = (ks) => {
  let n = 0,
    of = 0;
  for (const u in LOAD.files) if (ks.some((k) => LOAD.NEED[k].test(u))) of++, (n += /got|done|bad/.test(LOAD.files[u].st) ? 1 : 0.95 * LOAD.files[u].f);
  return of ? n / of : 1;
};
// go(ok, no, prog): μία προσπάθεια. Επιστρέφει πώς σταματά, αν γίνεται.
LOAD.ask = (url, go, got, lost) => {
  const F = { url, st: "wait", f: 0, left: 1, n: 0, go, got, lost };
  while (LOAD.files[url]) url += "#"; // η ίδια εικόνα για δεύτερη φορά (άλλη υφή, άλλος πίνακας)
  LOAD.files[url] = F;
  setTimeout(LOAD.pump, 0); // όλα τα αιτήματα του ίδιου script μαζί, ώστε να μπουν πρώτα στη σειρά
  return F;
};
// Όσο λείπει έστω ένα αρχείο του πρώτου τόπου, κανένα άλλο δεν ξεκινά: σε αργή σύνδεση όλη η γραμμή είναι δική του.
LOAD.cap = () => 1e9;
LOAD.pump = () => {
  for (;;) {
    let best = null,
      r = 1e9,
      need = false;
    for (const u in LOAD.files) {
      const F = LOAD.files[u];
      if (/got|done|bad/.test(F.st)) continue;
      const k = LOAD.rank(u);
      if (k <= LOAD.first) need = true;
      if (F.st === "wait" && k < r) (r = k), (best = F);
    }
    // Όσο παίζεται πίστα, ό,τι δεν χρειάζεται εκείνη περιμένει (js/40b-stages.js)
    if (best && r > LOAD.cap()) return void (LOAD.capped = true);
    if (!best || LOAD.on >= LOAD.MAX + (r <= LOAD.first ? 6 : 0) || (need && r > LOAD.first)) return;
    LOAD.start(best);
  }
};
LOAD.start = (F) => {
  F.st = "on";
  F.n++;
  F.f = 0;
  LOAD.on++;
  LOAD.at = performance.now();
  let over = false,
    quiet = 0,
    stop = null;
  const end = () => {
      if (over) return false;
      over = true;
      clearInterval(iv);
      LOAD.on--;
      LOAD.at = performance.now();
      return true;
    },
    no = (e) => {
      if (!end()) return;
      if (F.n < LOAD.TRIES) {
        LOAD.again++;
        F.st = "rest";
        setTimeout(() => ((F.st = "wait"), LOAD.pump()), 300 * F.n * F.n);
      } else {
        F.st = "bad";
        try {
          F.lost && F.lost(e);
        } catch (x) {
          console.error(x);
        }
      }
      LOAD.pump();
    },
    ok = (v) => {
      if (!end()) return;
      F.st = "got";
      F.f = 1;
      F.got(v);
      LOAD.pump();
    },
    iv = setInterval(() => {
      if (++quiet < LOAD.STALL) return; // μετρά χτύπους και όχι ώρα: όσο ο επεξεργαστής είναι απασχολημένος, δεν φταίει το δίκτυο
      if (stop) stop();
      no(new Error("stalled " + F.url));
    }, 1000);
  try {
    stop = F.go(ok, no, (f) => ((F.f = f), (quiet = 0), (LOAD.at = performance.now())), F.n);
  } catch (e) {
    no(e);
  }
};
// Κατέβασμα με μέτρημα. how: "arrayBuffer" ή "blob".
LOAD.fetch = (url, how, unzip) => (ok, no, prog) => {
  const C = typeof AbortController === "function" ? new AbortController() : null;
  fetch(url, C ? { signal: C.signal } : undefined).then(async (r) => {
    if (!r.ok) throw new Error(r.status + " " + url);
    const all = +r.headers.get("content-length") || 0;
    let n = 0,
      s = r.body;
    if (s && s.pipeThrough && typeof TransformStream === "function")
      s = s.pipeThrough(new TransformStream({ transform: (c, q) => ((n += c.byteLength), prog(all ? Math.min(1, n / all) : 0.5), q.enqueue(c)) }));
    if (unzip) s = s.pipeThrough(new DecompressionStream("gzip"));
    ok(await (s ? new Response(s, how === "blob" ? { headers: { "content-type": r.headers.get("content-type") || "" } } : undefined) : r)[how]());
  }).catch(no);
  return () => C && C.abort();
};

// ---- Δουλειά σε μικρές δόσεις ----
const JOBS = { q: [], n: 0 };
JOBS.push = (u, f) => JOBS.q.push({ u, f, r: 0 });
// Κάνει την επόμενη δουλειά όποιου αρχείου προηγείται. false: δεν υπάρχει καμία.
// top: ως ποια σειρά προτεραιότητας (πριν από το PLAY μόνο όσα χρειάζεται ο πρώτος τόπος).
JOBS.one = (top = 1e9) => {
  if (!JOBS.q.length) return false;
  let b = 0,
    r = 1e9;
  for (let i = 0; i < JOBS.q.length; i++) {
    const k = LOAD.rank(JOBS.q[i].u);
    if (k < r) (r = k), (b = i);
  }
  if (r > top) return false;
  const j = JOBS.q.splice(b, 1)[0];
  JOBS.n++;
  try {
    j.f();
  } catch (e) {
    console.error(e);
  }
  return true;
};
LOAD.end = (F) => --F.left <= 0 && F.st === "got" && (F.st = "done");

// ---- Εικόνες ----
// Αποκωδικοποιούνται έξω από το νήμα του παιχνιδιού (createImageBitmap), ήδη αναποδογυρισμένες όπως τις θέλει το WebGL.
// Αν ο φυλλομετρητής δεν το κάνει σωστά (δοκιμή με μια εικόνα 1×2), μένει ο κλασικός τρόπος.
LOAD.http = typeof fetch === "function" && /^http/.test(location.protocol || "");
LOAD.bitmaps = (async () => {
  if (!LOAD.http || typeof createImageBitmap !== "function") return false;
  try {
    const b = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAACCAIAAAAW4yFwAAAADUlEQVR4nGP4zwAC/wEIAAH/2ZC7NQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0)),
      m = await createImageBitmap(new Blob([b], { type: "image/png" }), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }),
      c = document.createElement("canvas"),
      x = c.getContext("2d", { willReadFrequently: true });
    c.width = 1;
    c.height = 2;
    x.drawImage(m, 0, 0);
    const d = x.getImageData(0, 0, 1, 2).data;
    return d[2] > 200 && d[0] < 50 && d[4] > 200 && d[6] < 50; // πάνω μπλε, κάτω κόκκινο: γύρισε
  } catch (e) {
    return false;
  }
})();
{
  const plain = THREE.TextureLoader.prototype.load;
  THREE.TextureLoader.prototype.load = function (url, done, prog, fail) {
    if (/^(blob|data):/.test(url)) return plain.apply(this, arguments); // εικόνες μέσα σε μοντέλο: είναι ήδη εδώ
    const me = this;
    let F = null;
    const t = new THREE.Texture();
    if (!LOAD.http) {
      F = LOAD.ask(url, (ok, no) => void plain.call(me, url, ok, undefined, no), (q) => {
        t.image = q.image;
        t.format = q.format;
        JOBS.push(url, () => ((t.needsUpdate = true), done && done(t), LOAD.end(F)));
      }, fail);
      return t;
    }
    const open = async (b) => {
      let im = null;
      if (await LOAD.bitmaps) im = await createImageBitmap(b, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }).catch(() => null);
      if (im) t.flipY = false;
      else {
        im = new Image();
        im.src = URL.createObjectURL(b);
        await im.decode().catch(() => {});
        URL.revokeObjectURL(im.src);
      }
      JOBS.push(url, () => {
        if (im.width) {
          t.image = im;
          t.needsUpdate = true;
          t.src = b; // το συμπιεσμένο αρχείο, για το TEXMEM.keep
          done && done(t);
        } else fail && fail(new Error(url));
        LOAD.end(F);
      });
    };
    // Ό,τι δεν είναι για τον πρώτο τόπο μένει συμπιεσμένο ώσπου να έρθει η σειρά του: ανοιχτή, μια εικόνα πιάνει 4 έως 17 MB
    F = LOAD.ask(url, LOAD.fetch(url, "blob"), (b) => (LOAD.rank(url) > LOAD.first ? JOBS.push(url, () => open(b)) : open(b)), fail);
    return t;
  };
}

// ---- Μοντέλα ----
// Κατεβαίνουν συμπιεσμένα (.glb.gz, από το tools/pack-assets.py) και ξεδιπλώνονται στο κινητό. Όποιο ζητηθεί από δύο
// μέρη κατεβαίνει μία φορά. Αν κάτι δεν γίνεται έτσι (παλιός φυλλομετρητής), κατεβαίνει το απλό .glb.
if (THREE.GLTFLoader) {
  const gz = LOAD.http && typeof DecompressionStream === "function",
    raw = {};
  const want = (url, use, fail) => {
    let F = LOAD.files[url];
    if (F) {
      if (F.st === "bad") return void (fail && fail());
      F.left++;
      if (F.st === "done") F.st = "got";
    } else {
      raw[url] = [];
      F = LOAD.ask(
        url,
        (ok, no, prog, n) => {
          if (LOAD.http) return LOAD.fetch(gz && n < LOAD.TRIES ? url + ".gz" : url, "arrayBuffer", gz && n < LOAD.TRIES)(ok, no, prog);
          const L = new THREE.FileLoader();
          L.setResponseType("arraybuffer");
          L.load(url, ok, undefined, no);
        },
        (b) => ((raw[url].b = b), raw[url].splice(0).forEach((q) => q[0](b))),
        (e) => raw[url].splice(0).forEach((q) => q[1] && q[1](e)),
      );
    }
    raw[url].b ? use(raw[url].b) : raw[url].push([use, fail]);
  };
  LOAD.pre = (url) => want(url, () => LOAD.end(LOAD.files[url])); // μόνο κατέβασμα, για ό,τι θα ζητηθεί σε λίγο
  THREE.GLTFLoader.prototype.load = function (url, done, prog, fail) {
    want(url, (b) =>
      JOBS.push(url, () => {
        const F = LOAD.files[url];
        this.parse(
          b,
          THREE.LoaderUtils.extractUrlBase(url),
          (g) =>
            JOBS.push(url, () => {
              try {
                done(g);
              } finally {
                LOAD.end(F);
              }
            }),
          (e) => (LOAD.end(F), fail ? fail(e) : console.error(e)),
        );
      }), fail);
  };
} else LOAD.pre = () => {};

// ---- Δεύτερο νήμα ----
const PREP = { w: null, id: 0, wait: {} };
PREP.run = (what, ...a) => {
  if (PREP.w === null) {
    try {
      PREP.w = LOAD.http && typeof Worker === "function" ? new Worker("js/prep-worker.js") : false;
      if (PREP.w) {
        PREP.w.onmessage = (e) => {
          const q = PREP.wait[e.data.id];
          delete PREP.wait[e.data.id];
          q && (e.data.err ? q[1](new Error(e.data.err)) : q[0](e.data.v));
        };
        PREP.w.onerror = (e) => {
          console.warn("prep-worker:", e.message);
          PREP.w = false;
          for (const k in PREP.wait) PREP.wait[k][1](new Error("worker"));
          PREP.wait = {};
        };
      }
    } catch (e) {
      PREP.w = false;
    }
  }
  if (!PREP.w) return Promise.reject(new Error("no worker"));
  return new Promise((ok, no) => {
    PREP.wait[++PREP.id] = [ok, no];
    PREP.w.postMessage({ id: PREP.id, what, a });
  });
};
