// Το παιχνίδι σαν εφαρμογή: παίζει χωρίς δίκτυο, σε πλήρη οθόνη, και η οθόνη δεν σβήνει όσο παίζεις.

const APP = !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches)); // άνοιξε από το εικονίδιο

// ---- Χωρίς δίκτυο (sw.js) ----
// Μπαίνει αφού ετοιμαστούν όλοι οι τόποι (ή ένα λεπτό μετά το PLAY), για να μην κλέβει χρόνο από το πρώτο φόρτωμα. Τότε
// κρατά στο κινητό και όσα δεν ζητήθηκαν ακόμη: χάρτη, πίστες, δεύτερο ήρωα. Στην εγκατεστημένη εφαρμογή ζητά και από το
// κινητό να μην τα σβήνει (persist), κατεβάζει και τις υφές 2K, και μόλις τα έχει όλα ανάβει το σημάδι (#hOff) στην αρχική.
// Με ?nosw σβήνεται μαζί με ό,τι έχει αποθηκεύσει· σε τοπικές δοκιμές (χωρίς https) μένει κλειστή, εκτός αν γράψεις ?sw.
{
  const sw = navigator.serviceWorker,
    q = location.search,
    off = $("hOff");
  if (sw && /[?&]nosw\b/.test(q)) {
    sw.getRegistrations().then((l) => l.forEach((r) => r.scope.startsWith(location.origin + location.pathname.replace(/[^/]*$/, "")) && r.unregister()));
    if (window.caches) caches.keys().then((l) => l.forEach((k) => k.startsWith("afterlight-") && caches.delete(k)));
  } else if (sw && (location.protocol === "https:" || /[?&]sw\b/.test(q))) {
    const all = () => sw.ready.then((r) => r.active && r.active.postMessage({ all: 1, full: APP ? 1 : 0 }));
    sw.addEventListener("message", (e) => {
      if (APP && off && e.data && e.data.have !== undefined) off.style.display = e.data.have ? "block" : "none";
    });
    const t = setInterval(() => {
      if (!SPEED.ready || !(STAGE.all() || performance.now() - STAGE.t.play > 60000)) return;
      clearInterval(t);
      sw.register("sw.js").catch(() => {});
      if (APP && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      all();
      addEventListener("online", all); // κόπηκε στη μέση: συνεχίζει με όσα λείπουν
    }, 1000);
  }
}

// ---- Η οθόνη μένει ανοιχτή όσο παίζεις ----
// Το κινητό ακυρώνει το κλείδωμα κάθε φορά που η σελίδα κρύβεται, γι' αυτό ζητιέται ξανά στην επιστροφή.
{
  let lock = null;
  const ask = () => {
    if (!navigator.wakeLock || document.hidden || state !== "play" || (lock && !lock.released)) return;
    navigator.wakeLock.request("screen").then((l) => (lock = l), () => {});
  };
  document.addEventListener("visibilitychange", ask);
  setInterval(ask, 5000);
}

// ---- INSTALL ----
// Μόνο σε κινητό, και μόνο αν δεν είναι ήδη εγκατεστημένο.
//   iPhone: δεν υπάρχει εντολή εγκατάστασης. Μια κάρτα δείχνει με εικόνες τα πατήματα: ⋯, κοινοποίηση, προσθήκη στην οθόνη
//   Αφετηρίας. Η εφαρμογή έχει δική της αποθήκη, γι' αυτό όποιος έχει πρόοδο βλέπει πρώτα το κουμπί που την αντιγράφει,
//   και στο τέλος το ίδιο σημάδι που θα βρει μέσα στην εφαρμογή (#bMove, js/14c-move.js).
//   Android: ο φυλλομετρητής δίνει το δικό του παράθυρο (beforeinstallprompt)· ως τότε το κουμπί δεν φαίνεται. Η αποθήκη είναι κοινή.
{
  const ua = navigator.userAgent,
    ios = /iPhone|iPod/.test(ua),
    droid = /Android/.test(ua) && /Mobile/.test(ua),
    b = $("bFull"),
    c = $("fsCard"),
    m = $("bMove");
  if (!APP && b && ios && c) {
    b.style.display = "inline-flex";
    b.onclick = () => {
      const tile = (n) => "<i>" + ICONS.svg(n) + "</i>",
        nx = ICONS.svg("next", "i-next"),
        mine = typeof PASSCODE !== "undefined" && !PASSCODE.fresh();
      c.innerHTML =
        "<div class=\"plBox" + (mine ? " six" : "") + "\"><button class=\"cls\" aria-label=\"Close\">" + ICONS.svg("x") + "</button>" +
        (mine ? "<button id=\"fsCopy\" aria-label=\"Copy progress\">" + ICONS.svg("copy") + "</button>" + nx : "") +
        tile("dots") + nx + tile("share") + nx + tile("addbox") + nx + "<img src=\"assets/ui/logo-180.png\" alt=\"Add to Home Screen\">" +
        (mine ? nx + tile("paste") : "") + "</div>";
      c.style.display = "flex";
      if (mine) PASSCODE.wire($("fsCopy"));
    };
    c.onclick = (e) => (e.target === c || e.target.closest(".cls")) && (c.style.display = "none");
  }
  if (!APP && b && droid) {
    let ask = null;
    addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      ask = e;
      b.style.display = "inline-flex";
    });
    addEventListener("appinstalled", () => (b.style.display = "none"));
    b.onclick = () => {
      if (!ask) return;
      ask.prompt();
      ask.userChoice.then(() => ((ask = null), (b.style.display = "none")), () => {});
    };
  }
  // Μέσα στην εφαρμογή του iPhone, όσο δεν υπάρχει καμία πρόοδος: επικόλληση
  if (APP && ios && m && typeof PASSCODE !== "undefined" && PASSCODE.fresh()) {
    m.style.display = "inline-flex";
    m.onclick = () => PASSCODE.in(m);
  }
}

// ---- Πρώτη εκκίνηση ----
// Πριν από το πρώτο παιχνίδι σε κάθε συσκευή: καλύτερα με ακουστικά, έχει φώτα που αναβοσβήνουν και ξαφνικά
// τρομάγματα. Με εικόνες, μία φορά. Όποιος έχει φωτοευαισθησία πρέπει να το ξέρει πριν ξεκινήσει, όχι μετά.
// Από εδώ περνά κάθε ξεκίνημα: το PLAY και τα κουμπιά στις καρτέλες του χάρτη (js/14b-players.js, js/30-levels.js).
{
  const b = $("bPlay"),
    c = $("warnCard"),
    KEY = "sg_warn";
  let seen = "1";
  try {
    seen = localStorage.getItem(KEY);
  } catch (e) {}
  window.SG_GATE = (start) => {
    if (seen || !c) return start();
    c.innerHTML =
      "<div class=\"plBox\"><div class=\"wr\"><i>" + ICONS.svg("headphones") + "</i><i class=\"blink\">" + ICONS.svg("sunbeams") + "</i><i>" + ICONS.svg("screaming") + "</i></div>" +
      "<button class=\"mb gold\" id=\"warnOk\">OK</button></div>";
    c.style.display = "flex";
    $("warnOk").onclick = () => {
      seen = "1";
      try {
        localStorage.setItem(KEY, "1");
      } catch (e) {}
      c.style.display = "none";
      start();
    };
  };
  if (b) {
    const play = b.onclick;
    b.onclick = () => window.SG_GATE(() => play.call(b));
  }
}
