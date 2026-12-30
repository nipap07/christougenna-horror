// Μνήμη των υφών: κάθε εικόνα υπάρχει ΜΙΑ φορά, στην κάρτα γραφικών.
//
// Πριν, η αποκωδικοποιημένη εικόνα έμενε και στη μνήμη της σελίδας (4 MB για 1024×1024, 17 MB για 2048×2048), παρότι
// δεν την ξαναδιάβαζε κανείς. Εδώ σβήνει μόλις ανέβει. Το συμπιεσμένο αρχείο μένει (0,1 έως 1,3 MB), ώστε η εικόνα να
// ξαναγίνει αν χρειαστεί: όταν το κινητό πάρει πίσω την κάρτα γραφικών (webglcontextrestored) ή όταν μια πίστα ξανανοίξει.
//
//   TEXMEM.keep(t, blob, o)   η υφή t βγήκε από αυτό το αρχείο με αυτές τις ρυθμίσεις του createImageBitmap
//   TEXMEM.view(t, c)         το c δείχνει στην ίδια μνήμη με το t (texView, js/01-models.js)
//   TEXMEM.sleep(λίστα)       φεύγουν και από την κάρτα γραφικών
//   TEXMEM.wake(λίστα)        ξανανεβαίνουν (Promise)
// Μόνο για υφές που τις ζωγραφίζει ένας σχεδιαστής (rend). Ήρωες και τέρατα φαίνονται και στην αρχική, άρα δεν μπαίνουν εδώ.
const TEXMEM = (() => {
  const S = { all: new Map(), on: !/[?&]notexmem\b/.test(location.search), slept: 0, woken: 0, poor: 0, redo: 0 };
  // Θέση της εικόνας που έσβησε: κρατά μόνο το μέγεθος. complete: false σημαίνει για το three «δεν ανεβαίνει ακόμη».
  const shell = (w, h) => ({ width: w, height: h, complete: false });
  const drop = (t) => {
    const im = t.image,
      q = S.all.get(t);
    if (!q || !im || !im.close) return;
    t.image = shell(im.width, im.height);
    q.views.forEach((c) => (c.image = t.image));
    im.close();
  };
  const link = (t, c) => {
    Object.assign(rend.properties.get(c), rend.properties.get(t));
    c.version = t.version;
  };
  S.keep = (t, blob, o) => {
    if (!S.on || !blob || S.all.has(t) || !t.image || typeof t.image.close !== "function") return;
    S.all.set(t, { blob, o, views: [], asleep: false, job: null });
    t.onUpdate = () => drop(t); // το three το καλεί αμέσως μόλις ανέβει η εικόνα
    if (rend.properties && rend.properties.get(t).__version === t.version) drop(t); // είχε ήδη ανέβει
  };
  S.view = (t, c) => {
    const q = S.all.get(t);
    if (!q) return false;
    q.views.push(c);
    if (q.asleep) S.wake([t]);
    return !!q.job;
  };
  S.sleep = (L) => {
    for (const t of L) {
      const q = S.all.get(t);
      if (!q || q.asleep) continue;
      q.asleep = true;
      drop(t);
      t.dispose(); // σβήνει τη μνήμη της κάρτας
      q.views.forEach((c) => rend.properties.remove(c)); // και όσα έδειχναν εκεί
      S.slept++;
    }
  };
  // Τέσσερις μαζί: όλες μαζί ανοιχτές θα έπιαναν για μια στιγμή 200 έως 400 MB.
  let run = 0;
  const line = [];
  const turn = (f) =>
    new Promise((ok) => {
      const go = () => {
        run++;
        f().then(ok, ok).finally(() => (run--, line.length && line.shift()()));
      };
      run < 4 ? go() : line.push(go);
    });
  const nap1 = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // Μια υφή που ξυπνά δεν μένει ποτέ μαύρη: τρεις προσπάθειες, μετά ο απλός δρόμος (Image), και στο τέλος ένα γκρίζο.
  const picture = async (q) => {
    for (let i = 0; i < 3; i++) {
      try {
        return await createImageBitmap(q.blob, q.o);
      } catch (e) {
        await nap1(150 * (i + 1));
      }
    }
    S.poor++;
    const u = URL.createObjectURL(q.blob),
      im = new Image();
    im.src = u;
    const ok = await im.decode().then(() => true, () => false);
    URL.revokeObjectURL(u);
    const c = document.createElement("canvas"),
      w = (c.width = ok ? im.naturalWidth : 4),
      h = (c.height = ok ? im.naturalHeight : 4),
      x = c.getContext("2d");
    x.fillStyle = "#808080";
    x.fillRect(0, 0, w, h);
    if (ok) {
      if (q.o.imageOrientation === "flipY") x.translate(0, h), x.scale(1, -1);
      x.drawImage(im, 0, 0);
    }
    return c;
  };
  const load = (t, q) =>
    (q.job = q.job || turn(async () => {
      const im = q.asleep ? null : await picture(q);
      q.job = null;
      if (q.asleep || !im) return im && im.close && im.close();
      t.image = im;
      t.needsUpdate = true;
      rend.initTexture(t);
      if (!im.close) q.views.forEach((c) => (c.image = im)); // ο απλός δρόμος: μένει ανοιχτή
      q.views.forEach((c) => link(t, c));
      S.woken++;
    }));
  S.wake = (L) =>
    Promise.all([...L].map((t) => {
      const q = S.all.get(t);
      if (!q || !q.asleep) return q && q.job;
      q.asleep = false;
      return load(t, q);
    }));
  // Όσο παίζεται πίστα κοιμούνται οι υφές του Πόλου (έπιπλα, τοίχοι, πατώματα): ό,τι δεν το φορά κανείς έξω από τις ζώνες του.
  let nap = [];
  S.polar = (zones) => {
    const used = new Set(),
      look = (o) => {
        if (zones.includes(o)) return;
        [].concat(o.material || []).forEach((m) => {
          for (const k in m) if (m[k] && m[k].isTexture) used.add(m[k]);
        });
        o.children.forEach(look);
      };
    look(scene);
    const L = [...S.all].filter(([t, q]) => !q.asleep && !used.has(t) && !q.views.some((c) => used.has(c))).map(([t]) => t);
    nap = [...new Set(nap.concat(L))];
    S.sleep(L);
  };
  let busy = false;
  // true: ο Πόλος δεν έχει ακόμη τις υφές του (js/40b-stages.js). go: ξύπνησέ τες.
  S.missing = (go) => {
    if (!nap.length) return false;
    if (go && !busy) (busy = true), S.wake(nap).then(() => {
      nap = nap.filter((t) => S.all.get(t).asleep); // άνοιξε πίστα στο μεταξύ: όσες ξανακοιμήθηκαν μένουν στη λίστα
      busy = false;
    });
    return true;
  };
  // Το κινητό έκλεισε την κάρτα γραφικών (άλλη εφαρμογή, λίγη μνήμη) και την ξανάδωσε άδεια: όσες δεν κοιμούνται, από την αρχή.
  // Ώσπου να γίνουν (redo), το παιχνίδι στέκεται (S.wait στο js/40b-stages.js).
  S.again = () => {
    S.redo++;
    return Promise.all([...S.all].filter(([, q]) => !q.asleep).map(([t, q]) => (q.views.forEach((c) => rend.properties.remove(c)), load(t, q)))).finally(() => S.redo--);
  };
  if (typeof rend !== "undefined" && rend.domElement && rend.domElement.addEventListener) rend.domElement.addEventListener("webglcontextrestored", () => setTimeout(S.again, 0));
  return S;
})();
