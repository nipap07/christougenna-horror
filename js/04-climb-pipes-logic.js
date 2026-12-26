// έπιπλα και ατμόσφαιρα
const OB = [],
  ob = (x, z, w, d, up, h) => OB.push([x, z, w / 2 + 0.35, d / 2 + 0.35, up ? 1 : 0, h || 9]);
function setW(w, l, y, abv) {
  climb = true;
  cWall = true;
  falling = false;
  cw = w;
  cx = l;
  cy = y;
  cAbv = abv;
  cUp = abv;
  jy = vy = 0;
}
function wallStart(P) {
  if (lvl === "down") {
    if (P.z < ZN + 1.6) setW("N", P.x, 0.15, false);
    else if (P.x < -13.4 && P.z < 7.4) setW("W", P.z, 0.15, false);
    else if (P.x > 13.4 && P.z < 7.4) setW("E", P.z, 0.15, false);
  } else {
    if (P.z > 13.4) setW("S", P.x, IY, true);
    else if (P.x < -13.2 && P.z > MZ0) setW("W", P.z, IY, true);
    else if (P.z < 9.2 && P.x > -12.6 && P.x < 13.4) setW("F", P.x, IY, false);
    else if (P.x >= -13.4 && P.x < -12.3 && P.z > MZ0 - 0.6 && P.z < 8.2)
      setW("W", Math.max(P.z, MZ0), IY - 0.4, false);
    else if (P.x > 13.4 && P.x < 14.9 && P.z > 8.2 && !(P.z > 9.9 && P.z < 13.1))
      setW("E", P.z, IY, true);
  }
}
function wallRange(w, l) {
  if (w === "N") return [0, WTOP];
  if (w === "S") return [IY, WTOP];
  if (w === "F") return [0, IY];
  if (w === "E" && l > 9.9 && l < 13.1) return [IY + 2.7, WTOP];
  if (l > 8.2) return [IY, WTOP];
  if (w === "W" && l > MZ0 - 0.3) return cAbv ? [IY, WTOP] : [0, IY - 0.4];
  return [cUp ? IY : 0, WTOP];
}
function wallSet() {
  if (cw === "N") {
    PL.set(cx, cy, ZN + 0.65);
    player.rotation.y = Math.PI;
  } else if (cw === "S") {
    PL.set(cx, cy, 14.35);
    player.rotation.y = 0;
  } else if (cw === "W") {
    PL.set(-14.35, cy, cx);
    player.rotation.y = -Math.PI / 2;
  } else if (cw === "E") {
    PL.set(14.35, cy, cx);
    player.rotation.y = Math.PI / 2;
  } else {
    PL.set(cx, cy, 7.19); // μπροστά από τη σκάλα του εξώστη (7,62), όπως και στις άλλες, όχι μέσα της
    player.rotation.y = 0;
  }
}
function wallStep(dt, fw, sd) {
  if (cw === "G") {
    gwStep(dt, fw, sd);
    return;
  }
  if (cx <= MZ0 - 0.3) cAbv = cy >= IY - 0.2;
  const dir = cw === "N" || cw === "E" ? 1 : -1;
  let nl = clamp(cx + sd * dir * 2.2 * dt, cw === "W" || cw === "E" ? ZN + 1 : -14, 14);

  for (const o of SH) {
    if (o[0] !== cw) continue;
    const inN = nl >= o[1] - 0.45 && nl <= o[2] + 0.45,
      inO = cx >= o[1] - 0.45 && cx <= o[2] + 0.45;
    if (inN && !inO && cy > o[3] - 0.9 && cy < o[4] + 0.05) {
      nl = cx;
      if (msgT <= 0) {
        say("You bump into the bookshelf!", 900);
        snd(110, 0.12, "triangle", 0.25, -30);
      }
    }
  }
  let r = wallRange(cw, nl);
  if (cy < r[0] - 0.01 || cy > r[1] + 0.01) {
    nl = cx;
    r = wallRange(cw, cx);
  }
  let ny = cy + fw * 2.2 * dt;
  for (const o of SH) {
    if (o[0] !== cw || cx < o[1] - 0.45 || cx > o[2] + 0.45) continue;
    if (cy >= o[4] + 0.05) ny = Math.max(ny, o[4] + 0.05);
    else if (cy <= o[3] - 0.9) ny = Math.min(ny, o[3] - 0.9);
  }
  if (cy >= WTOP - 0.6 && cw === "S" && Math.abs(nl - TX) < 2.3 && msgT <= 0 && TK.s !== 22)
    say("Pipe! Press W to enter.", 1500);
  if (fw > 0 && cy >= WTOP - 0.1 && cw === "S" && Math.abs(nl - TX) < 2.3) {
    // από τη σκάλα πιάνει τις μπάρες και πάει πλάγια ως το στόμιο
    LAD.slide = { to: TX, then: () => startPipe(1, 14.2, -1, 1) };
    return;
  }
  if (
    cy >= WTOP - 0.6 &&
    (cw === "W" || cw === "E") &&
    Math.abs(nl - TZ) < 1.3 &&
    msgT <= 0 &&
    TK.s !== 22
  )
    say("Pipe! Press W to hang on.", 1500);
  if (fw > 0 && cy >= WTOP - 0.1 && (cw === "W" || cw === "E") && Math.abs(nl - TZ) < 1.3) {
    startPipe(cw === "W" ? -1 : 1, cw === "W" ? -14.2 : 14.2, cw === "W" ? 1 : -1);
    return;
  }
  if (fw > 0 && ny > r[1]) {
    if (cw === "F") {
      climb = false;
      cWall = false;
      lvl = "up";
      PL.set(nl, IY, 8.7);
      return;
    }
    if (cw === "W" && r[1] < IY) {
      climb = false;
      cWall = false;
      lvl = "up";
      PL.set(-13.5, IY, nl);
      return;
    }
  }
  if (fw < 0 && ny < r[0]) {
    if (r[0] === 0) {
      climb = false;
      cWall = false;
      lvl = "down";
      const o = { N: [nl, ZN + 1.6], W: [-13.4, nl], E: [13.4, nl], F: [nl, 7.2] }[cw];
      PL.set(o[0], 0, o[1]);
      return;
    }
    if (r[0] === IY && (cw === "S" || (cw === "W" && nl > MZ0 - 0.3) || (cw === "E" && nl > 8.2))) {
      climb = false;
      cWall = false;
      lvl = "up";
      const o = { S: [nl, 13.4], W: [-13.4, nl], E: [13.4, nl] }[cw];
      PL.set(o[0], IY, o[1]);
      return;
    }
  }
  cx = nl;
  cy = clamp(ny, r[0], r[1]);
  wallSet();
}
function letGo() {
  if (climb && cWall && cw === "G") {
    gwLetGo();
    return;
  }
  if (cPipe) {
    const hh = holeAt(0.4);
    if (hh === null) {
      say("You must be above a hole.", 1600);
      return;
    }
    PL.set(pax ? TX : hh, PL.y, pax ? hh : TZ);
    cPipe = false;
    climb = false;
    if (pax && hh > 8.4) {
      lvl = "up";
      jy = PL.y - IY;
      say("You dropped onto the second floor.", 1800);
    } else {
      lvl = "down";
      jy = PL.y;
    }
    vy = 0;
    falling = true;
    fallY = jy;
    return;
  }
  const up = cAbv && (cw === "S" || (cw === "W" && cx > MZ0 - 0.3) || (cw === "E" && cx > 8));
  const off = { N: [cx, ZN + 1.5], S: [cx, 13.5], W: [-13.5, cx], E: [13.5, cx], F: [cx, 7.4] }[cw];
  if (cUp && !up) {
    say("You can't let go here. There is no floor below.", 2000);
    return;
  }
  climb = false;
  cWall = false;
  PL.set(off[0], PL.y, off[1]);
  if (up) {
    lvl = "up";
    jy = Math.max(0, cy - IY);
  } else {
    lvl = "down";
    jy = cy;
  }
  vy = 0;
  if (jy > 1.5) {
    falling = true;
    fallY = jy;
  }
}
function holeAt(tol) {
  if (pax) {
    const z = 14 - 4 * Math.round((14 - pu) / 4);
    return z <= 14 && z >= -18 && Math.abs(pu - z) < tol ? z : null;
  }
  const x = Math.round((pu + 14) / 4) * 4 - 14;
  return Math.abs(x) > 1.2 && Math.abs(x) <= 14 && Math.abs(pu - x) < tol ? x : null;
}
function startPipe(side, px0, dirv, ax) {
  if (TK.s === 22) return;
  climb = true;
  cWall = false;
  cPipe = true;
  pax = ax || 0;
  pside = side;
  pu = px0;
  pdir = dirv;
  cUp = false;
  player.rotation.y = pax ? (dirv > 0 ? 0 : Math.PI) : dirv > 0 ? Math.PI / 2 : -Math.PI / 2;
  falling = false;
  jy = vy = 0;
  lvl = "up";
  say("Crawling in the pipe. W/S: move. Above a hole: Space to drop.", 3500);
}
// Στην άκρη του σωλήνα που ακουμπά σε τοίχο, το Climb βγάζει τον ήρωα πίσω στον τοίχο, εκεί απ' όπου
// μπαίνει κανείς στον σωλήνα. Χωρίς αυτό, όποιος γύριζε στην άκρη δεν είχε τρόπο να βγει.
function pipeToWall() {
  if (TK.s === 22) return false;
  let w = null,
    l = 0;
  if (pax) {
    if (pu > 13.4) {
      w = "S";
      l = TX;
    }
  } else if (pu < -13.4) {
    w = "W";
    l = TZ;
  } else if (pu > 13.4) {
    w = "E";
    l = TZ;
  }
  if (!w) return false;
  const abv = w === "S" || l > 8.2 || (w === "W" && l > MZ0 - 0.3);
  cPipe = false;
  setW(w, l, WTOP - 0.4, abv);
  lvl = abv ? "up" : "down";
  LAD.slide = w === "S" ? { to: LAD.S[0] } : null; // κατεβαίνει από τη σκάλα, όχι μπροστά στην πόρτα
  wallSet();
  say("Back on the wall. S: climb down.", 2200);
  return true;
}
function pipeToTree() {
  if (TK.s === 22) return;
  // Το περιθώριο είναι 3 μέτρα και στους τρεις σωλήνες. Στους πλαϊνούς ήταν μόλις 25 εκατοστά, οπότε
  // το Climb έμοιαζε να μη δουλεύει αν ο παίκτης δεν ήταν ακριβώς στην άκρη.
  if (pax ? Math.abs(pu - TZ) < 2.95 : Math.abs(pu) < 3) {
    pipeOut = 1.2;
    cPipe = false;
    cWall = false;
    cy = TREE_TOP;
    ta = pax ? 0 : pside > 0 ? Math.PI / 2 : -Math.PI / 2;
    lvl = "up";
  }
}
let pbump = 0,
  lastBump = 0;
function bump(wall) {
  const n = performance.now();
  if (n - lastBump > 450) {
    lastBump = n;
    snd(70, 0.15, "square", 0.4, -30);
    pbump = 0.3;
    say(
      wall
        ? "The pipe ends here. Press E to climb out onto the wall."
        : "A wall! The pipe ends here.",
      1800,
    );
  }
}
function pipeStep(dt, fw) {
  let raw = pu + fw * pdir * 3.2 * dt;
  if (pax) {
    if (raw < TZ + 1.35) {
      raw = TZ + 1.35;
      bump();
    }
    if (raw > 14.3) {
      raw = 14.3;
      bump(true);
    }
    pu = raw;
    PL.set(TX, PYf, pu);
    if (fw) player.rotation.y = fw * pdir > 0 ? 0 : Math.PI;
    if (pu < TZ + 3 && msgT <= 0) say("Press E to get out onto the stack.", 1500);
    return;
  }
  if (pside > 0) {
    if (raw < 1.35) {
      raw = 1.35;
      bump();
    }
  } else {
    if (raw > -1.35) {
      raw = -1.35;
      bump();
    }
  }
  if (raw > 14.3) {
    raw = 14.3;
    bump(true);
  }
  if (raw < -14.3) {
    raw = -14.3;
    bump(true);
  }
  pu = raw;
  PL.set(pu, PYf, TZ);
  if (fw) player.rotation.y = fw * pdir > 0 ? Math.PI / 2 : -Math.PI / 2;
  if (Math.abs(pu) < 3 && msgT <= 0) say("Press E to get out onto the stack.", 1500);
}
function startChase() {
  st = "chase";
  seen = 0;
  chaseLost = 0;
  AL = null;
  GN.lost = 0;
  GN.target = [PL.x, PL.z];
  callEvz();
  snd(62, 0.9, "sawtooth", 0.45, -22); // βαθύ χτύπημα αντί για στριγκό ανέβασμα
  if (state === "play") scare(false, null, 0);
}
function fallHit(d) {
  const dmg = Math.max(0, Math.min(1 - hurt, (d - 1.2) / 9));
  hurt += dmg;
  if (hurt >= 0.999) {
    hurt = 1;
    deathBy = "fall";
    hud();
    finish(false);
    return;
  }
  const h = Math.round(d * 10) / 10;
  snd(60, 0.3 + dmg * 0.6, "sawtooth", 0.2 + dmg * 0.6, -35);
  if (dmg <= 0) return;
  say(
    dmg < 0.25
      ? "Minor injury. Fall: " + h + " m."
      : dmg < 0.55
        ? "You are hurt badly! Fell from " + h + " m."
        : "Serious injury! Fell from " + h + " m.",
    3200,
  );
  if (santa.visible && Math.hypot(santa.position.x - PL.x, santa.position.z - PL.z) < 8 + dmg * 12)
    alertAt(PL);
}
function supportH() {
  let S = 0;
  const up = lvl === "up";
  OB.forEach((o) => {
    if (
      !!o[4] === up &&
      o[5] < 5 &&
      Math.abs(PL.x - o[0]) < o[2] - 0.3 &&
      Math.abs(PL.z - o[1]) < o[3] - 0.3 &&
      jy >= o[5] - 0.05
    )
      S = Math.max(S, o[5]);
  });
  return S;
}
function pushOb(p, up, jj) {
  OB.forEach((o) => {
    if (!!o[4] !== up || (jj === undefined ? jy : jj) >= o[5] - 0.05) return;
    const dx = p[0] - o[0],
      dz = p[1] - o[1];
    if (Math.abs(dx) < o[2] && Math.abs(dz) < o[3]) {
      if (o[2] - Math.abs(dx) < o[3] - Math.abs(dz)) p[0] = o[0] + (dx < 0 ? -1 : 1) * o[2];
      else p[1] = o[1] + (dz < 0 ? -1 : 1) * o[3];
    }
  });
  return p;
}
