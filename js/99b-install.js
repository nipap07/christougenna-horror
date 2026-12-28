// Το παιχνίδι σαν εφαρμογή: παίζει χωρίς δίκτυο, σε πλήρη οθόνη, και η οθόνη δεν σβήνει όσο παίζεις.

// ---- Χωρίς δίκτυο (sw.js) ----
// Μπαίνει αφού ετοιμαστούν όλοι οι τόποι (ή ένα λεπτό μετά το PLAY), για να μην κλέβει χρόνο από το πρώτο φόρτωμα. Τότε
// κρατά στο κινητό και όσα δεν ζητήθηκαν ακόμη: χάρτη, πίστες, δεύτερο ήρωα. Με ?nosw σβήνεται μαζί με ό,τι έχει
// αποθηκεύσει· σε τοπικές δοκιμές (χωρίς https) μένει κλειστή, εκτός αν γράψεις ?sw.
{
  const sw = navigator.serviceWorker,
    q = location.search;
  if (sw && /[?&]nosw\b/.test(q)) {
    sw.getRegistrations().then((l) => l.forEach((r) => r.scope.startsWith(location.origin + location.pathname.replace(/[^/]*$/, "")) && r.unregister()));
    if (window.caches) caches.keys().then((l) => l.forEach((k) => k.startsWith("afterlight-") && caches.delete(k)));
  } else if (sw && (location.protocol === "https:" || /[?&]sw\b/.test(q))) {
    const t = setInterval(() => {
      if (!SPEED.ready || !(STAGE.all() || performance.now() - STAGE.t.play > 60000)) return;
      clearInterval(t);
      sw.register("sw.js").catch(() => {});
      sw.ready.then((r) => r.active && r.active.postMessage({ all: 1 }));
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

// ---- Πλήρης οθόνη στο iPhone ----
// Το Safari δεν κρύβει τις μπάρες του για μια σελίδα. Κρύβονται μόνο αν το παιχνίδι μπει στην αρχική οθόνη του
// κινητού, και τότε το iPhone δεν σβήνει και την πρόοδο μετά από επτά μέρες χωρίς παιχνίδι. Το κουμπί δείχνει
// με εικόνες τα τρία πατήματα: ⋯, κοινοποίηση, προσθήκη στην οθόνη Αφετηρίας.
{
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent),
    app = navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches),
    b = $("bFull"),
    c = $("fsCard");
  if (ios && !app && b && c) {
    b.style.display = "inline-flex";
    const tile = (n) => "<i>" + ICONS.svg(n) + "</i>",
      nx = ICONS.svg("next", "i-next");
    c.innerHTML =
      "<div class=\"plBox\"><button class=\"cls\" aria-label=\"Close\">" + ICONS.svg("x") + "</button>" +
      tile("dots") + nx + tile("share") + nx + tile("addbox") + nx + "<img src=\"assets/ui/logo-180.png\" alt=\"Add to Home Screen\"></div>";
    b.onclick = () => (c.style.display = "flex");
    c.onclick = () => (c.style.display = "none");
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
