const HOME_EL = $("home");
let cellD = 2.2; // απόσταση της κάμερας από τον ήρωα μέσα στο κελί
// πάνω στην εξέδρα των τοίχων (js/20b-ladders.js) ο παίκτης κινείται όπως στο πάτωμα
const onDeck = () => climb && typeof LAD !== "undefined" && LAD.on;
// Ζωή και κόκκινη κορνίζα, σε ΚΑΘΕ χώρο. Γράφονται στη σελίδα μόνο όταν αλλάζουν.
let hvLast = -1,
  vgLast = -1;
let slotsOn = null;
function hudLive() {
  // οι θήκες των ενθυμίων φαίνονται μόνο στα κεφάλαια που τα μαζεύεις
  const so = !INT.on && !PRI.on && TK.s >= 3 && TK.s <= 11 && TK.s !== 12;
  if (so !== slotsOn) $("hb").style.display = (slotsOn = so) ? "" : "none";
  const vg = Math.round(100 * Math.min(0.58, seen * 0.45 + hurt * 0.4 + (st === "chase" ? 0.22 : 0))) / 100,
    hv = Math.round((1 - Math.min(1, hurt)) * POW.life); // Butcher: ζωή 200, Mythic Butcher 250
  if (vg !== vgLast) {
    vgLast = POST.danger = vg;
    if (!POST.on) $("vig").style.opacity = vg;
  }
  if (hv === hvLast) return;
  hvLast = hv;
  $("hp").style.width = (hv * 100) / POW.life + "%";
  $("hpw").classList.toggle("low", hv < 40);
  $("hpn").textContent = hv;
}
// ---- Πού πατά ο παίκτης στο σπίτι ----
// Ο διάδρομος του ορόφου και τα τέσσερα δωμάτια: εδώ πατιέται μόνο ό,τι λένε αυτοί οι δύο κανόνες.
const upHall = (x, z, w) => Math.abs(z - DZ) <= w,
  upRoom = (x, z, w) =>
    ROOMS.some(
      (r) =>
        r.open &&
        Math.abs(x - r.x) <= (Math.abs(z - DZ) > 2.15 ? 2.45 : 0.25) &&
        (r.s < 0 ? z < DZ + w && z > 3.6 : z > DZ - w && z < 19.4),
    ),
  upOK = (x, z) => {
    const w = x < 15.75 ? 0.6 : CW / 2 - 0.55;
    return upHall(x, z, w) || upRoom(x, z, w);
  };
// Το (px, pz) μέσα στα όρια του χώρου όπου βρίσκεται τώρα ο παίκτης: τοίχοι, πόρτες, κουπαστή, στοίβα.
function homeBound(px, pz) {
  const oz = PL.z;
  px = clamp(
    px,
    lvl === "down" && PL.z < ZN + 0.3 ? -19.3 : lvl === "down" && HALL.on && (PL.x < -14.3 || Math.abs(PL.z + 8) < 0.8) ? -74 : -14.3,
    lvl === "up" ? CX1 - 0.85 : lvl === "down" && PL.z < ZN + 0.3 ? 19.3 : 14.3,
  );
  if (lvl === "up") {
    if (PL.x > 14.4) {
      if (!upOK(px, pz)) {
        const w = px < 15.75 ? 0.6 : CW / 2 - 0.55;
        if (upHall(px, PL.z, w) || upRoom(px, PL.z, w)) pz = PL.z;
        else if (upHall(PL.x, pz, w) || upRoom(PL.x, pz, w)) px = PL.x;
        else (px = PL.x), (pz = PL.z);
      }
    } else {
      if (px > 14.3 && Math.abs(pz - DZ) >= 0.6) px = 14.3;
      if (oz < 8.2 && PL.x < -12.6) {
        if (px > -12.75 && jy < 0.8) px = -12.75;
        px = Math.max(px, -14.3);
      } else if (oz < 8.2 && !onR) px = clamp(px, TX - 0.6, TX + 0.6);
      else if (pz < 8.2 && px > -12.75 && jy < 0.8 && !onR) pz = 8.25;
    }
    pz = clamp(pz, PL.x < -12.6 || px < -12.6 ? (onR === 3 ? MZ0 - 0.9 : MZ0 + 0.38) : BE, PL.x > 14.4 ? 20 : 14.3);
  } else {
    if (px < -14.3 && PL.z > ZN + 0.3) pz = px < -15.6 ? clamp(pz, -11.44, -4.58) : clamp(pz, -8.6, -7.5);
    const tx = px - TX,
      tz = pz - TZ,
      td = Math.hypot(tx, tz);
    if (td < 4.72) {
      px = TX + (tx / td) * 4.72;
      pz = TZ + (tz / td) * 4.72;
    }
    const zlo = WS.open && (PL.z < ZN + 0.4 || Math.abs(px - 9) < 0.5) ? -69.5 : ZN + 0.7;
    pz = clamp(pz, zlo, Math.max(7.3, PL.z));
    // εργαστήριο: στον βόρειο τοίχο σταματά, και μόνο μπροστά στην πόρτα γλιστρά προς τη μέση της. Παλιά όποιος ακουμπούσε τον τοίχο, σε
    // όποιο σημείο του κι αν ήταν, βρισκόταν ξαφνικά στην πόρτα, ως 28 μέτρα πιο πέρα.
    if (pz >= -35.6 && PL.z < -35.6 && Math.abs(px - 9) > 0.7) pz = -35.601;
    if (pz < ZN + 0.69) px = pz < -35.6 ? clamp(px, -19.3, 19.3) : clamp(px, 8.8, 9.2);
  }
  return [px, pz];
}
// Χωράει το σώμα στο (x, z), σε ύψος h από το πάτωμα; Και μέσα στα όρια, και έξω από κάθε έπιπλο.
function homeFree(x, z, h) {
  h = h === undefined ? jy : h;
  const up = lvl === "up";
  for (const o of OB) if (!!o[4] === up && h < o[5] - 0.05 && Math.abs(x - o[0]) < o[2] - 1e-4 && Math.abs(z - o[1]) < o[3] - 1e-4) return false;
  if (up && PL.x > 14.4 && !upOK(x, z)) return false;
  const b = homeBound(x, z);
  return Math.abs(b[0] - x) < 1e-3 && Math.abs(b[1] - z) < 1e-3;
}
// Το κοντινότερο σημείο γύρω από το (x, z) όπου χωράει το σώμα, ως R μέτρα μακριά. free(x, z): ο κανόνας του κάθε χώρου.
function nearFree(free, x, z, R) {
  for (let r = 0.04; r <= R; r += 0.04)
    for (let i = 0; i < 24; i++) {
      const a = x + Math.cos(i * 0.2618) * r,
        b = z + Math.sin(i * 0.2618) * r;
      if (free(a, b)) return [a, b];
    }
  return null;
}
const homeNear = (R, h) => nearFree((x, z) => homeFree(x, z, h), PL.x, PL.z, R);
// Δίχτυ ασφαλείας σε κάθε χώρο: όποιος βρεθεί εκεί που δεν χωρά (κάτι έπεσε ή κινήθηκε πάνω του) βγαίνει ήρεμα στο κοντινότερο
// ελεύθερο σημείο. Χωρίς αυτό κάθε του βήμα θα απορριπτόταν και θα έμενε κολλημένος.
function slipOut(free, dt, R) {
  if (free(PL.x, PL.z)) return true;
  const p = nearFree(free, PL.x, PL.z, R || 1.2);
  if (!p) return false;
  const k = Math.min(1, (6 * dt) / Math.hypot(p[0] - PL.x, p[1] - PL.z));
  PL.x += (p[0] - PL.x) * k;
  PL.z += (p[1] - PL.z) * k;
  return true;
}
// Ένα βήμα προς το (px, pz). Πρώτα τα όρια του χώρου, μετά γλιστρά γύρω από τα έπιπλα. Το σημείο όπου καταλήγει ελέγχεται
// πάντα ολόκληρο: παλιά ένα έπιπλο κοντά σε τοίχο έσπρωχνε τον παίκτη έξω από τα όρια του δωματίου, και εκεί κάθε επόμενο
// βήμα απορριπτόταν. Έτσι κολλούσε για πάντα στη γωνία με τα σακιά (δωμάτιο με τα γράμματα).
function homeStep(px, pz) {
  [px, pz] = homeBound(px, pz);
  if (homeFree(px, pz)) return [px, pz];
  const C = [[px, PL.z], [PL.x, pz]],
    e = 1e-3;
  for (const o of OB)
    if (!!o[4] === (lvl === "up") && jy < o[5] - 0.05 && Math.abs(px - o[0]) < o[2] && Math.abs(pz - o[1]) < o[3])
      C.push([o[0] - o[2] - e, pz], [o[0] + o[2] + e, pz], [px, o[1] - o[3] - e], [px, o[1] + o[3] + e]);
  let best = null,
    bd = 0.45;
  for (const c of C) {
    const d = Math.hypot(c[0] - px, c[1] - pz);
    if (d < bd && homeFree(c[0], c[1])) (bd = d), (best = c);
  }
  return best || [PL.x, PL.z]; // δεν χωράει πουθενά: μένει εκεί που ήταν (αν ούτε εκεί χωρά, τον βγάζει το js/20c-body.js)
}
// σε πόσα κομμάτια σπάει ένα βήμα m μέτρων
const hops = (m) => Math.max(1, Math.ceil(m / 0.25));
const clock = new THREE.Clock(),
  V3 = new THREE.Vector3();
function loop() {
  requestAnimationFrame(loop);
  const rdt = Math.min(clock.getDelta(), 0.05), // ο αληθινός χρόνος, του παίκτη
    t = clock.elapsedTime;
  POW.tick(rdt); // ιδιότητες των ηρώων (js/34-powers.js)
  POW.before();
  let dt = POW.wd(rdt); // ο χρόνος του κόσμου: 0 όσο τον κρατά ο Priest
  let moving = false,
    sm = 0;
  if (typeof NPC !== "undefined" && NPC.tick) NPC.tick(dt);
  if (state === "play") PROPS.tick(dt);
  WSHOP.tick(dt);
  POLE.tick(dt);
  if (typeof WATCH !== "undefined") WATCH.tick(dt);
  dt = rdt;
  if (typeof GUIDE !== "undefined" && GUIDE.tick) GUIDE.tick(dt);
  if (state === "play" && !INT.on && !PRI.on && typeof frontDoorStep === "function") frontDoorStep(dt);
  if (state === "play" && INT.on) introStep(dt);
  else if (state === "play" && PRI.on) {
    try {
      priStep(dt);
    } catch (e) {
      console.error(e);
    }
  } else if (state === "play") {
    crouchAmt +=
      (((keys.KeyC || keys.ShiftLeft) && (!climb || onDeck()) ? 1 : 0) - crouchAmt) * Math.min(1, dt * 10);
    if (keys.ArrowUp) pitch = Math.min(1, pitch + 1.4 * dt);
    if (keys.ArrowDown) pitch = Math.max(-1.1, pitch - 1.4 * dt);
    const mvi = moveIn(dt),
      axis = climb && !onDeck(), // σε σκάλα, σωλήνα ή στη στοίβα: μόνο καθαρά πάνω-κάτω ή δεξιά-αριστερά
      fw = axis ? (Math.abs(mvi.fw) > 0.4 ? Math.sign(mvi.fw) * mvi.k : 0) : mvi.fw,
      sd = axis ? (Math.abs(mvi.sd) > 0.6 ? Math.sign(mvi.sd) * mvi.k : 0) : mvi.sd;
    if (climb) {
      if (cPipe) {
        pipeStep(dt, fw);
        if (fw) moving = true;
      } else if (cWall) {
        wallStep(dt, fw, sd);
        if (fw || sd) moving = true;
      } else {
        if (fw) {
          cy += fw * 2.2 * dt;
          moving = true;
        }
        if (sd) {
          ta += (sd * 2.2 * dt) / rcAt(cy);
          moving = true;
        }
        if (cy >= TREE_TOP && fw > 0 && pipeOut <= 0) {
          if (Math.cos(ta) > 0.7071 && Math.abs(Math.sin(ta)) < 0.7071)
            startPipe(1, TZ + 1.35, 1, 1);
          else {
            const sd2 = Math.sin(ta) >= 0 ? 1 : -1;
            startPipe(sd2, sd2 * 1.35, sd2);
          }
        } else if (cy <= 0.12 && fw < 0) {
          climb = false;
          lvl = "down";
          if (cWall) PL.set(cx, 0, 7.2);
          else
            PL.set(
              TX + Math.sin(ta) * Math.max(4.74, rcAt(0.15) + 0.7),
              0,
              TZ + Math.cos(ta) * Math.max(4.74, rcAt(0.15) + 0.7),
            );
        } else {
          cy = clamp(cy, 0.1, TREE_TOP);
          const cr = STK.at(dt);
          PL.set(TX + Math.sin(ta) * cr, cy, TZ + Math.cos(ta) * cr);
          player.rotation.y = ta + Math.PI;
        }
      }
    } else {
      if (POW.fly(dt));
      else if (fw || sd) {
        const Y = camYaw,
          dx0 = Math.sin(Y) * fw - Math.cos(Y) * sd,
          dz0 = Math.cos(Y) * fw + Math.sin(Y) * sd,
          dd = Math.hypot(dx0, dz0) || 1,
          dx = dx0 / dd,
          dz = dz0 / dd,
          sp = runSpeed(mvi) * (1 - crouchAmt * 0.5) * (1 - hurt * 0.3);
        player.rotation.y += ad(player.rotation.y, Math.atan2(dx0, dz0)) * Math.min(1, dt * 10);
        const oz = PL.z;
        let px, pz;
        // σε ένα αργό καρέ ο Creature κάνει ως μισό μέτρο: μικρότερα βήματα, για να μην περάσει ένα λεπτό φύλλο πόρτας
        for (let i = 0, n = hops(sp * dt); i < n; i++) {
          if (i) BODY.leafs(lvl === "up" ? 1 : 0);
          [px, pz] = homeStep(PL.x + (dx * sp * dt) / n, PL.z + (dz * sp * dt) / n);
          PL.x = px;
          PL.z = pz;
        }
        moving = true;
        if (lvl === "up") {
          if (!onR && pz < 8.2 && pz > 7.4 && px > -12.6 && px < 14.3 && jy > 0.5) {
            onR = 1;
            pz = 8;
            PL.z = 8;
            jy = 0.9;
            vy = 0;
            say("You're standing on the railing! Step forward to drop down.", 2400);
          } else if (!onR && pz < 7.9 && pz > MZ0 && px > -12.5 && px < -12.2 && jy > 0.5) {
            lvl = "down";
            jy = IY + jy;
            falling = true;
            fallY = jy;
            say("You jumped down from the balcony!", 1800);
          } else if (!onR && pz <= 7.4 && px > -12.6 && px < 14.3 && jy > 0.5) {
            lvl = "down";
            jy = IY + jy;
            falling = true;
            fallY = jy;
          } else if (onR === 1 && pz < 7.7) {
            onR = 0;
            lvl = "down";
            jy = IY + jy;
            falling = true;
            fallY = jy;
            say("You fell off the railing!", 1800);
          } else if (onR === 1 && (pz > 8.3 || px < -12.55)) onR = 0;
          else if (onR === 2) {
            if (px > -12.1) {
              onR = 0;
              lvl = "down";
              jy = IY + jy;
              falling = true;
              fallY = jy;
              say("You fell off the railing!", 1800);
            } else if (px < -12.9) onR = 0;
            else {
              PL.z = clamp(PL.z, MZ0, 8.2);
            }
          } else if (onR === 3) {
            if (pz < MZ0 - 0.5) {
              onR = 0;
              lvl = "down";
              jy = IY + jy;
              falling = true;
              fallY = jy;
              say("You fell off the railing!", 1800);
            } else if (pz > MZ0 + 0.4) onR = 0;
            else {
              PL.x = clamp(PL.x, -14.8, -12.4);
            }
          }
        }
      }
      if (typeof BODY !== "undefined" && !POW.air) BODY.tick(dt);
      const base = lvl === "up" ? IY : 0;
      const S = Math.max(supportH(), onR ? 0.9 : 0);
      if (!POW.air && (jy > S + 0.001 || vy > 0)) {
        vy -= 22 * dt;
        jy += vy * dt;
        const lid = Math.max(S, CEIL() - (TOP - 0.2));
        if (vy > 0 && jy > lid) (jy = lid), (vy = 0.001); // το κεφάλι ακούμπησε στο ταβάνι
        if (jy <= S && vy <= 0) {
          const hit = vy < -2;
          if (falling) {
            falling = false;
            fallHit(fallY - S);
          }
          jy = S;
          vy = 0;
          if (hit) snd(90, 0.15, "triangle", 0.3 * (1 - crouchAmt * 0.6), -30);
          if (
            hit &&
            lvl === "down" &&
            santa.visible &&
            Math.hypot(santa.position.x - PL.x, santa.position.z - PL.z) < (crouchAmt > 0.5 ? 4 : 8)
          ) {
            alertAt(PL);
            say("Your footstep was heard!", 2000);
          }
        }
      }
      PL.y = base + jy;
      const nearBr = lvl === "up" && PL.z < BE + 0.8 && Math.abs(PL.x - TX) < 0.8,
        nearTree = lvl === "down" && done && Math.hypot(PL.x - TX, PL.z - TZ) < 5.4;
      const lad = (w, l) => LAD[w].some((q) => Math.abs(q - l) < 1.1); // υπόδειξη μόνο δίπλα σε σκάλα
      if (msgT <= 0 && lvl === "down" && PL.z > 7.1 && lad("F", PL.x))
        say("Press E to climb the wall. This is how you get up to the second floor.", 1500);
      else if (
        msgT <= 0 &&
        (lvl === "up"
          ? (PL.z > 13.4 && lad("S", PL.x)) || (PL.x < -13.2 && lad("W", PL.z))
          : PL.x > -15 && PL.x < 15 && PL.z > ZN && PL.z < 7.4 &&
            ((PL.z < ZN + 1.6 && lad("N", PL.x)) || (PL.x < -13.4 && lad("W", PL.z)) || (PL.x > 13.4 && lad("E", PL.z))))
      )
        say("Press E to climb the wall. W/S up/down, A/D left/right, Space to let go.", 1800);
      else if ((nearBr || nearTree) && msgT <= 0)
        say("Press E to climb the boxes. On it: W goes up, S goes down.", 1500);
    }
    dt = POW.wd(rdt); // από εδώ και κάτω: ο κόσμος
    gifts.forEach((g, gi) => {
      if (g.visible && Math.hypot(g.position.x - PL.x, g.position.z - PL.z) < 1.4 && PL.y < 1) {
        g.visible = false;
        got++;
        score += 100;
        snd(660, 0.2, "sine", 0.2, 300);
        hud();
        maybeScare(0.22, 0);
        say("You picked up a keepsake.", 2000);
        if (CU[gi]) curse();
      }
    });
    if (TK.s < 11 && !done && got === 5 && kills === 4) {
      done = true;
      say("All 4 workers saved, all 5 keepsakes taken. Go to the second floor!", 6000);
    } else if (TK.s < 11 && done && lvl === "down" && msgT <= 0)
      say("Go to the second floor! Climb the stack.", 2500);
    if (done && lvl === "up" && !climb && PL.y > 3.8 && (PL.z > 9 || PL.x < -12.6)) finish(true);
    // ξωτικά
    elves.forEach((e) => {
      const g = e.g;
      if (e.dave3) {
        daveStep(e, dt);
        return;
      }
      if (e.dead) {
        if (e.rescued) {
          g.visible = false;
          return;
        }
        e.fall = Math.min(1, e.fall + dt * 2.5);
        g.rotation.x = (-Math.PI / 2) * e.fall;
        g.position.y = 0.14 * e.fall;
        walk(g, 0, 0);
        return;
      }
      if (e.carried) {
        // ακολουθούν τον παίκτη· όταν εκείνος φτάσει κοντά στην έξοδο, τον αφήνουν και τρέχουν στην πόρτα
        const out = lvl === "down" && Math.hypot(PL.x - EXT.x, PL.z - EXT.z) < 4.5,
          dx = (out ? EXT.x : PL.x) - g.position.x,
          dz = (out ? EXT.z : PL.z) - g.position.z,
          d = Math.hypot(dx, dz),
          fol = d > (out ? 0.6 : 1.7);
        if (fol) {
          // Γύρω από τη στοίβα και τα ψηλά έπιπλα, με ένα πήδημα πάνω από τα χαμηλά (evzMove, js/22). Παλιά έρχονταν σε
          // ευθεία, και όποιος ήταν πίσω από τη στοίβα κολλούσε εκεί.
          evzMove(e, dx, dz, d, 3.8, dt);
          g.position.x = clamp(g.position.x, -14.3, 14.3);
          g.position.z = clamp(g.position.z, ZN + 0.7, 7.85);
          g.rotation.y += ad(g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
          e.ph += dt * 10;
        }
        elves.forEach((o) => {
          if (o !== e && o.carried && !o.dead) {
            const ox = g.position.x - o.g.position.x,
              oz = g.position.z - o.g.position.z,
              od = Math.hypot(ox, oz);
            if (od < 0.9 && od > 0.001) {
              g.position.x += (ox / od) * (0.9 - od) * 0.5;
              g.position.z += (oz / od) * (0.9 - od) * 0.5;
            }
          }
        });
        walk(g, e.ph, fol ? 0.9 : 0);
        if (out && Math.hypot(g.position.x - EXT.x, g.position.z - EXT.z) < 2.4) {
          e.carried = false;
          e.dead = true;
          e.rescued = true;
          CARRY = elves.find((x) => x.carried && !x.dead) || null;
          kills++;
          score += 200;
          hud();
          snd(700, 0.3, "sine", 0.2, 300);
          say("The worker thanks you and runs away! " + kills + "/4 rescued.", 3200);
        }
        return;
      }
      if (e.wait > 0) e.wait -= dt;
      else {
        if (!e.tgt) {
          // σημείο γύρω από τη στοίβα, όχι πάνω σε έπιπλο
          for (let k = 0; k < 12; k++) {
            const a = Math.random() * 6.28,
              r = 4.6 + Math.random() * 4;
            e.tgt = [clamp(TX + Math.cos(a) * r, -13, 13), clamp(TZ + Math.sin(a) * r, ZN + 2, 7.3)];
            if (!evzObs(e.tgt[0], e.tgt[1])) break;
          }
          e.tgtT = 14;
        }
        const dx = e.tgt[0] - g.position.x,
          dz = e.tgt[1] - g.position.z,
          d = Math.hypot(dx, dz);
        if (d < 0.3 || (e.tgtT -= dt) < 0) {
          e.tgt = null;
          e.wait = 1 + Math.random() * 2.5;
        } else {
          evzMove(e, dx, dz, d, 1.1, dt);
          g.rotation.y += ad(g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 5);
          e.ph += dt * 8;
        }
      }
      walk(g, e.ph, e.wait > 0 ? 0 : 0.8);
      const dx = PL.x - g.position.x,
        dz = PL.z - g.position.z,
        d = Math.hypot(dx, dz),
        dot = (dx * Math.sin(g.rotation.y) + dz * Math.cos(g.rotation.y)) / d;
      if (!e.scream && PL.y < 3 && !outReach() && d < (crouchAmt > 0.5 ? 3.2 : 6) && dot > 0.25) {
        e.alert += dt;
        if (e.alert > 1.3) {
          e.scream = true;
          say("A worker screamed!", 3000);
          maybeScare(1, 1);
          alertAt(PL);
        }
      } else e.alert = Math.max(0, e.alert - dt * 0.5);
    });
    // Αϊ-Βασίλης
    if (POW.scared) sm = POW.flee > 0 ? 1 : 0; // ο Θάνατος τον έδιωξε: η ώρα του στέκεται ώσπου να ξαναγυρίσει (js/34-powers.js)
    else if (st === "out") {
      tm -= dt;
      if (Math.random() < dt * 0.03) {
        snd(90, 0.35, "square", 0.25, -30);
        noise(0.3, 0.12);
      }
      if (tm <= 0) enter();
    } else if (st === "enter") {
      sm = 1;
      if (stp(door[0] * 0.84, door[1], 1.9 * DM(), dt)) {
        st = "in";
        tm = 14 + Math.random() * 6;
        if (!POLE.lure() && Math.random() < 0.4)
          AL = new THREE.Vector3(
            TX + (Math.random() < 0.5 ? -4 : 4),
            0,
            TZ + (Math.random() < 0.5 ? -4 : 4),
          );
      }
    } else if (st === "in") {
      const own = POLE.hold(dt); // js/22b-pole.js
      sm = own === 2 ? 0 : 1;
      if (own);
      else if (AL) {
        if (stp(AL.x, AL.z, 2.4 * DM(), dt)) AL = null;
      } else if (stp(WP[wpI][0], WP[wpI][1], 1.7 * DM(), dt)) wpI = (wpI + 1) % WP.length;
      tm -= dt;
      if (tm <= 0) {
        st = "leave";
        door = santa.position.x < 0 ? D[0] : D[1];
      }
    } else if (st === "leave") {
      sm = 1;
      if (POLE.stays()); // κάνει πως φεύγει
      else if (stp(door[0] * 1.13, door[1], 2 * DM(), dt)) {
        st = "out";
        tm = POW.away(POLE.rest());
        santa.visible = false;
        say("The General has left. You have a little time.", 3000);
      }
    } else if (st === "chase") {
      sm = 0; // στέκεται και φωνάζει τα τέρατα· παλιά περπατούσε επί τόπου
      const cdx = PL.x - santa.position.x,
        cdz = PL.z - santa.position.z,
        cd = Math.hypot(cdx, cdz) || 1;
      if (
        outReach() ||
        lvl === "up" ||
        (PL.z < ZN + 0.3 && TK.s !== 22) ||
        (PL.x < -14.5 && TK.s !== 22)
      ) {
        st = "in";
        tm = 10;
        AL = PL.clone();
        say(
          outReach() || lvl === "up"
            ? "The General can't reach you up there."
            : "The General lost sight of you.",
          3000,
        );
      } else {
        if (GN.sees) {
          GN.lost = 0;
          GN.target = [PL.x, PL.z];
        } else GN.lost += dt;
        if (GN.lost > 7) {
          st = "in";
          tm = 10;
          AL = PL.clone();
          say("The General lost track of you. He keeps searching.", 3000);
          awT = Math.min(awT, 8);
        }
        awT = Math.max(awT, 10);
        santa.rotation.y += ad(santa.rotation.y, Math.atan2(cdx, cdz)) * Math.min(1, dt * 6);
      }
    }
    if (st !== "chase") {
      sjy = 0;
      sjv = 0;
    } else if (sjv !== 0 || sjy > 0.005) {
      sjv -= 22 * dt;
      sjy += sjv * dt;
      if (sjy <= 0) {
        sjy = 0;
        sjv = 0;
        noise(0.4, 0.35);
      }
    }
    santa.position.y = sjy;
    if (sm) sph_ += dt * (st === "in" ? 4.4 : 5);
    if (santa.visible) {
      const dx = PL.x - santa.position.x,
        dz = PL.z - santa.position.z,
        d = Math.hypot(dx, dz),
        dot = (dx * Math.sin(santa.rotation.y) + dz * Math.cos(santa.rotation.y)) / d;
      const rg = crouchAmt > 0.5 ? 13 : 24,
        vis =
          !outReach() &&
          ((d < rg && dot > 0.55) || d < (crouchAmt > 0.5 ? 1.8 : 3)) &&
          !blocked(santa.position.x, santa.position.z, PL.x, PL.z);
      nearD = d;
      const sf = Math.floor(sph_ / Math.PI);
      if (sf !== lastSf) {
        lastSf = sf;
        stepSnd(d); // js/08-audio.js
      }
      // μόνο αφού περάσει την πόρτα: παλιά έβλεπε μέσα από τον τοίχο και έμενε να φωνάζει έξω από την αίθουσα
      GN.sees = !!(vis && !(POW.order > 0) && PL.x > -14.5 && PL.z > ZN + 0.3 && Math.abs(santa.position.x) < 14);
      // με ανώτατο όριο: αλλιώς σε μακρύ κυνηγητό οι χτύποι της καρδιάς πολλαπλασιάζονταν και ο φακός έσβηνε
      seen = GN.sees
        ? Math.min(1, seen + dt * (0.7 + (24 - Math.min(d, 24)) / 20))
        : Math.max(0, seen - dt * 0.6);
      if (seen >= 1 && GN.sees && st !== "chase" && !(POW.mer > 0)) startChase();
    } else {
      GN.sees = false;
      seen = Math.max(0, seen - dt);
      nearD = 99;
    }
  }
  dt = rdt;
  if (state === "play") hudLive();
  if (INT.on || PRI.on) moving = INT.mv;
  if (moving) ph += dt * 8.5;
  walk(player, ph, moving ? 1 : 0);
  {
    const U = player.userData,
      c = crouchAmt;
    const ca = c * 1,
      ck = c * 1.7,
      cr = c * 0.5,
      sw = 1 - 0.6 * c;
    U.body.position.y -= 0.92 - 0.46 * Math.cos(ca) - 0.44 * Math.cos(ca - ck);
    U.tL.rotation.x = U.tL.rotation.x * sw - ca;
    U.tR.rotation.x = U.tR.rotation.x * sw - ca;
    U.kL.rotation.x = U.kL.rotation.x * sw + ck;
    U.kR.rotation.x = U.kR.rotation.x * sw + ck;
    U.up.rotation.x = cr + (U.lean || 0);
    U.up.position.set(0, 0.92 - 0.92 * Math.cos(cr), -0.92 * Math.sin(cr));
    U.aL.rotation.x -= c * 0.6;
    U.aR.rotation.x -= c * 0.6;
    U.eL.rotation.x -= c * 0.5;
    U.eR.rotation.x -= c * 0.5;
    if (!climb && (vy !== 0 || jy > (PRI.on ? prGround(PL.x, PL.z) : Math.max(supportH(), onR ? 0.9 : 0)) + 0.01)) {
      const u = vy > 0;
      U.tL.rotation.x = (u ? -1 : -0.45) - c * 0.7;
      U.tR.rotation.x = (u ? 0.15 : -0.2) - c * 0.7;
      U.kL.rotation.x = (u ? 1.3 : 0.7) + c * 0.6;
      U.kR.rotation.x = (u ? 0.5 : 0.3) + c * 0.6;
      U.aL.rotation.x = u ? -2.3 : -1.2;
      U.aR.rotation.x = u ? -2 : -1;
      U.eL.rotation.x = -0.4;
      U.eR.rotation.x = -0.4;
    }
    if (climb && !cPipe) {
      const sw = Math.sin(ph);
      {
        const A = cWall ? 0.55 : 1.15,
          E2 = cWall ? 0.5 : 1.2;
        U.aL.rotation.x = -2.5 + sw * A;
        U.aR.rotation.x = -2.5 - sw * A;
        U.eL.rotation.x = -0.5 - Math.max(0, sw) * E2;
        U.eR.rotation.x = -0.5 - Math.max(0, -sw) * E2;
        if (!cWall) {
          U.aL.rotation.z = 0.15 + sw * 0.25;
          U.aR.rotation.z = -0.15 + sw * 0.25;
        }
      }
      U.tL.rotation.x = -0.9 - Math.max(0, -sw) * 0.5;
      U.tR.rotation.x = -0.9 - Math.max(0, sw) * 0.5;
      U.kL.rotation.x = 1.2 + Math.max(0, -sw) * 0.4;
      U.kR.rotation.x = 1.2 + Math.max(0, sw) * 0.4;
      U.up.rotation.x = 0.18;
      U.torso.rotation.y = sw * 0.15;
    }
    U.body.rotation.x = cPipe ? 1.25 : 0;
    if (cPipe) {
      const sw = Math.sin(ph);
      U.body.position.y = 0.12;
      U.aL.rotation.x = -2.7 + sw * 0.5;
      U.aR.rotation.x = -2.7 - sw * 0.5;
      U.tL.rotation.x = -0.2 + sw * 0.4;
      U.tR.rotation.x = -0.2 - sw * 0.4;
      U.kL.rotation.x = 1.3 + Math.max(0, sw) * 0.5;
      U.kR.rotation.x = 1.3 + Math.max(0, -sw) * 0.5;
    }
  }
  if (atk > 0) {
    atk -= dt;
    player.userData.aR.rotation.x = -1.6 + Math.sin((0.35 - atk) * 9) * 0.9;
  }
  if (typeof HUMAN !== "undefined" && HUMAN.tick) HUMAN.tick(dt, moving);
  walk(santa, sph_, sm);
  genLamp();
  if (msgT > 0) {
    msgT -= dt;
    if (msgT <= 0) $("msg").textContent = "";
  }
  // Έξω από το χολ (αυλή, φυλακή, άλλες πίστες) δεν τρέχουν τα χρονόμετρα και οι φόβοι του σπιτιού.
  const away = INT.on || PRI.on;
  if (away) {
    seen = 0;
    nearD = 99;
    GN.sees = false;
  }
  if (state === "play") {
    dt = POW.wd(rdt);
    const stress = Math.max(seen, nearD < 14 ? 1 - nearD / 14 : 0);
    heartT -= dt;
    if (stress > 0.08 && heartT <= 0) {
      heartT = 1.15 - stress * 0.8;
      heartSnd(stress); // js/08-audio.js
    }
    {
      if (hush > 0) hush -= dt;
      tickX(dt);
      if (jh && !climb && !cPipe && vy === 0 && jy <= Math.max(supportH(), onR ? 0.9 : 0) + 0.01) {
        vy = crouchAmt > 0.5 ? 6 : 7.2;
        jy += 0.001;
      }
      if (onR) rCd = 0.6;
      else rCd -= dt;
      if (lvl === "up" && !onR && !POW.air && rCd <= 0 && !climb && !cPipe && jy > 0.8 && vy <= 1) {
        let t = 0;
        if (PL.z >= 8.2 && PL.z < 8.9 && PL.x > -12.6 && PL.x < 14.3) {
          t = 1;
          PL.z = 8;
        } else if (PL.x < -12.6 && PL.x > -13.5 && PL.z > MZ0 + 0.4 && PL.z < 8.2) {
          t = 2;
          PL.x = -12.5;
        } else if (PL.z > MZ0 && PL.z < MZ0 + 0.8 && PL.x < -12.6 && PL.x > -14.8) {
          t = 3;
          PL.z = MZ0 + 0.1;
        }
        if (t) {
          onR = t;
          jy = 0.9;
          vy = 0;
          say("You are standing on the railing. Walk along it, or step off to drop down.", 2600);
        }
      }
      if (lvl === "up" && !climb && PL.z < 9.2 && PL.x > -12 && PL.x < 14.4 && msgT <= 0)
        if (LAD.can()) say("The ladder. Press E to go down.", 2200);
        else if (!GUIDE.dn) say("Space: jump onto the railing.", 2200); // όσο ο δείκτης στέλνει στη σκάλα, δεν του λέμε να πηδήξει
      KEYS.ms.forEach((g, i) => {
        const q = KEYS.pos[i];
        const act = (i === 0 && TK.s === 0) || (i === 1 && TK.s === 4) || (i === 2 && TK.s === 7) || (i === 3 && TK.s >= 3 && TK.s < 21);
        g.visible = !KEYS.has[i] && act;
        if (g.userData.b) g.userData.b.visible = g.visible;
        g.rotation.y += dt * 1.5;
        g.position.y =
          q[2] + (q[3] === "pipe" ? 0 : 0.7) + 0.12 * Math.sin(performance.now() / 500 + i);
        if (KEYS.has[i] || !act) return;
        if (
          q[3] === "pipe"
            ? cPipe && pax === 1 && Math.abs(pu + 8) < 1.3
            : lvl === q[3] && !climb && !cPipe && Math.hypot(PL.x - q[0], PL.z - q[1]) < 1.5
        ) {
          KEYS.has[i] = 1;
          say(KEYS.tx[i] + " found!", 3500);
          snd(880, 0.3, "sine", 0.25, 200);
        }
      });
      ROOMS.forEach((r) => {
        r.t += ((r.open ? (r.s < 0 ? 1.6 : -1.6) : 0) - r.t) * Math.min(1, rdt * 4);
        swing(r.g, r.t);
        if (
          !r.open &&
          lvl === "up" &&
          PL.x > 14.4 &&
          Math.hypot(PL.x - r.x, PL.z - (r.s < 0 ? CZ0 : CZ1)) < 1.6
        ) {
          if (KEYS.has[r.k]) {
            r.open = true;
            say("Unlocked.", 1800);
            snd(140, 0.3, "square", 0.2, -20);
          } else if (msgT <= 0) say(r.k === 3 ? "Locked. Its key is up in the pipe." : "Locked. You need a key.", 2200);
        }
      });
      {
        const rn = ROOMS.find(
          (r) =>
            lvl === "up" &&
            r.open &&
            Math.abs(PL.x - r.x) < 4 &&
            Math.abs(PL.z - DZ) > 1.2 &&
            r.s < 0 === PL.z < DZ,
        );
        roomL.intensity = rn ? 1.6 : 0;
        if (rn) roomL.position.set(rn.x, IY + 2.8, rn.s < 0 ? 6.5 : 16.5);
        else if (lvl === "down" && PL.z < ZN + 0.3) {
          roomL.intensity = 0.35; // λίγο μόνο: τον χώρο τον φωτίζουν οι δικές του λάμπες (js/12g)
          roomL.position.set(PL.x, 3.6, PL.z);
        }
      }
      {
        let nr = -1,
          nb = 9;
        NT.ms.forEach((m, i) => {
          const dd = Math.hypot(PL.x - m.position.x, PL.z - m.position.z);
          if (lvl === NT.pos[i][3] && !climb && !cPipe && st !== "chase" && dd < (i === NT.cur || !NT.got[i] ? 2.2 : 1.1) && dd < nb) {
            nb = dd;
            nr = i;
          }
        });
        if (nr !== NT.cur) {
          NT.cur = nr;
          const el = $("note");
          if (nr < 0) {
            el.style.display = "none";
            el.style.pointerEvents = "none";
            el.onclick = null;
          } else {
            el.innerHTML =
              "<small>Note " +
              (nr + 1) +
              " of " +
              NT.pos.length +
              "</small><p>" +
              NT.tx[nr] +
              "</p><small style='margin-top:12px;margin-bottom:0'>" +
              (TOUCH ? "Tap" : "Click") +
              " the note to close it</small>";
            el.style.display = "block";
            el.style.pointerEvents = "auto";
            el.style.cursor = "pointer";
            el.onclick = () => {
              el.style.display = "none";
              el.style.pointerEvents = "none";
              el.onclick = null;
            };
            if (!NT.got[nr]) {
              NT.got[nr] = true;
              score += 50;
              hud();
              snd(520, 0.3, "sine", 0.2, 0);
            }
          }
        }
      }
      if (!POW.stop) FL.forEach((f) => f.scale.set(0.2 + Math.random() * 0.05, 0.28 + Math.random() * 0.08, 1));
      cone.material.opacity = 0.0175 * torch.intensity;
      HALL.on = dif > 1 || TK.s >= 4;
      {
        const pu = 0.5 + 0.5 * Math.sin(performance.now() / 280);
        lamp.visible = spr.visible = HALL.on;
        lampL.intensity = HALL.on ? 0.8 + 2.2 * pu : 0;
        lamp.material.color.setRGB(1, 0.1, 0.05).multiplyScalar(0.7 + 2.3 * pu);
        spr.scale.setScalar(1.5 + 1.1 * pu);
      }
      const hn = lvl === "down" && PL.x < -9 && PL.x > -76 && Math.abs(PL.z + 8) < 3.8;
      // οι μεγάλες πόρτες ανοίγουν για τον Στρατηγό· η δυτική και για τον παίκτη, όταν ξυπνήσει η αίθουσα
      HALL.o += (((HALL.on && hn) || generalAt(D[0]) ? -1.65 : 0) - HALL.o) * Math.min(1, rdt * 3);
      swing(hdoor, HALL.o);
      swing(EDOOR, EDOOR.rotation.y + ((generalAt(D[1]) ? -1.65 : 0) - EDOOR.rotation.y) * Math.min(1, dt * 3));
      if (HALL.on && hn && !HALL.said && PL.x < -10.5) {
        HALL.said = true;
        say("The door opened by itself...", 2600);
        snd(110, 0.9, "sawtooth", 0.3, -60);
        DREAD.instead("wind");
      }
      if (PL.x < -15.5) {
        const ht = performance.now() / 1000;
        cam.getWorldDirection(V3);
        HALL.tc -= dt;
        HALL.next(dt);
        HALL.figs.forEach((f) => {
          if (!f.g.visible) return;
          const dx = PL.x - f.g.position.x,
            dz = PL.z - f.g.position.z,
            dd = Math.hypot(dx, dz) || 1;
          const eyed = !PW.off && dd < 45 && (V3.x * dx + V3.z * dz) / dd > 0.72;
          if (eyed && !MON.bold(f)) return;
          f.g.rotation.y = Math.atan2(dx, dz);
          if (dd > 1.7) {
            const sp = (HALL.end ? 2.2 : 1.1) * (eyed ? 0.6 : 1) * dt;
            f.g.position.x += (dx / dd) * sp;
            f.g.position.z = Math.max(-11.2, Math.min(-4.8, f.g.position.z + (dz / dd) * sp));
          } else if (HALL.tc <= 0) {
            HALL.tc = 6;
            scareCd = 0;
            maybeScare(1, 1);
            noise(0.5, 0.4);
          }
        });
        HALL.ls.forEach((l, i) => {
          l.intensity = HALL.dk > 0 ? 0.03 : Math.random() < 0.03 ? 0.12 : 0.85 + 0.5 * Math.abs(Math.sin(ht * 2 + i));
          HALL.glow[i].opacity = l.intensity * 0.68; // το φανάρι τρεμοπαίζει μαζί με το φως του
        });
        if (!HALL.end && PL.x < -68) {
          HALL.end = true;
          scareCd = 0;
          maybeScare(1, 1);
          noise(0.8, 0.5);
          say("Turn back... they are all watching you.", 2800);
        }
      }
      if (dr.off > 0) {
        dr.off -= dt;
        torch.intensity = tOn ? 1.7 : 0; // χαμηλώνει ήρεμα για λίγο, δεν αναβοσβήνει
      } else {
        torch.intensity = tOn
          ? 2.6 * (1 - stress * 0.15) * (bat < 0.2 ? 0.7 + 0.15 * Math.sin(performance.now() / 260) : 1)
          : 0;
        if (nearD < 11 && st !== "chase" && Math.random() < dt * 0.6) {
          dr.off = 0.2 + Math.random() * 0.5;
        }
      }
      dr.b -= dt;
      // (το βουητό που δυνάμωνε όσο πλησίαζαν τα τέρατα αφαιρέθηκε)
      const g = dr.g;
      dr.t -= dt;
      if (!g.visible && dr.t <= 0) {
        if (cPipe || climb || st === "chase" || hush > 0) {
          dr.t = 4;
        } else {
          cam.getWorldDirection(V3);
          const a = Math.atan2(V3.x, V3.z) + (Math.random() - 0.5) * 0.6,
            r = 15 + Math.random() * 5,
            gx = PL.x + Math.sin(a) * r,
            gz = PL.z + Math.cos(a) * r;
          if (
            gx > -13.5 &&
            gx < 13.5 &&
            gz > -33 &&
            gz < 14.5 &&
            Math.hypot(gx - TX, gz - TZ) > 4
          ) {
            g.position.set(gx, PL.y + 3.3, gz);
            g.visible = true;
            dr.life = 0;
            dr.look = 0;
            if (!DREAD.instead("exhale")) snd(45, 1.2, "sine", 0.4, -10), noise(0.9, 0.08);
          } else dr.t = 2;
        }
      }
      if (g.visible) {
        dr.life += dt;
        const dx = PL.x - g.position.x,
          dz = PL.z - g.position.z,
          dd = Math.hypot(dx, dz);
        g.rotation.y = Math.atan2(dx, dz);
        g.position.x += (dx / dd) * 1.1 * dt;
        g.position.z += (dz / dd) * 1.1 * dt;
        cam.getWorldDirection(V3);
        const dot = (-dx * V3.x - dz * V3.z) / dd;
        dr.look = dot > 0.9 ? dr.look + dt : Math.max(0, dr.look - dt);
        g.children[0].visible = g.children[1].visible = Math.random() > 0.04;
        if (dr.look > 0.7 || dr.life > 8 || dd < 5) {
          g.visible = false;
          dr.t = 40 + Math.random() * 60;
          noise(0.7, 0.25);
          snd(300, 0.5, "sawtooth", 0.12, -250);
        }
      }
    }
    if (lvl === "up" && !climb) hurt = Math.max(0, hurt - POW.heal(0.03) * dt);
    if (pipeOut > 0) pipeOut -= dt;
    if (scareCd > 0) scareCd -= dt;
    if (!INT.on) scareT -= dt;
    if (scareT <= 0) {
      scareT = 30 + Math.random() * 50;
      if (st !== "chase") {
        if (Math.random() < 0.6) {
          hush = 2.6;
          setTimeout(() => maybeScare(1, Math.random() < 0.3 ? 1 : 0), 2500);
        } else {
          if (!DREAD.instead("thud", 0.8)) noise(0.6, 0.7), snd(60, 0.5, "sawtooth", 0.5, -20);
          say("A loud thud from somewhere...", 2500);
        }
      }
    }
    if (PL.x > 35 && lvl === "up" && !corrScare) {
      corrScare = true;
      scareCd = 0;
      maybeScare(1, 0);
      noise(0.5, 0.8);
      say("Something hit the door from the other side!", 3000);
    }
    if (!away) blackT -= dt;
    if (blackT <= 0) {
      blk = 0.7;
      blackT = 16 + Math.random() * 16;
      snd(80, 0.7, "sawtooth", 0.25, -50);
      maybeScare(0.3, 0);
    }
    if (blk > 0) blk -= dt;
  }
  if (!POW.stop && !FIRST.hush) musicUpdate(dt), VOICE.tick(dt);
  if (!POW.stop) {
    // η σκόνη κρέμεται ακίνητη όταν σταματά ο χρόνος
    for (let i = 0; i < DN; i++) {
      dp[i * 3 + 1] -= dt * 0.15;
      dp[i * 3] += Math.sin(t * 0.3 + i) * 0.002;
      if (dp[i * 3 + 1] < 0) dp[i * 3 + 1] = 12;
    }
    dstG.attributes.position.needsUpdate = true;
    dust.position.set(PL.x, 0, PL.z);
    mistT.offset.x = t * 0.01;
    mistT.offset.y = t * 0.006;
  }
  const dark = !away && ((blk > 0 && Math.random() < 0.85) || PW.off);
  amb.intensity = dark ? 0.05 : 0.14;
  chand.intensity = dark ? 0 : 0.7;
  if (!POW.stop) fl.intensity = dark ? 0.1 : 1.1 + Math.sin(t * 9) * 0.2 + Math.random() * 0.15;
  cl.intensity = dark ? 0 : 0.35 + Math.random() * 0.2;
  cr1.intensity = dark ? 0 : 0.25 + Math.random() * 0.3;
  pmk.forEach((m) => (m.visible = Math.sin(t * 3) > -0.3));
  tl.intensity = 0.9 + Math.sin(t * 5) * 0.1 + (Math.random() < 0.02 ? -0.4 : 0);
  dt = rdt;
  // Η κάμερα γυρίζει μόνη της πίσω από τον ήρωα όσο εκείνος περπατά. Προς τα πίσω όλο και λιγότερο, ως
  // καθόλου, και όταν στέκεται μένει όπου κοιτάζει: αλλιώς γύριζε την πλάτη στον εχθρό τη στιγμή που ο
  // παίκτης οπισθοχωρούσε κοιτάζοντάς τον.
  const follow = MOVE.k * clamp((MOVE.fw + 0.9) / 0.5, 0, 1);
  if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown || touchLook) manualT = 3;
  else if (manualT > 0) manualT -= dt;
  if (keys.ArrowLeft) camYaw += 1.8 * dt;
  if (keys.ArrowRight) camYaw -= 1.8 * dt;
  const wallCam = climb && !onDeck();
  if (state === "play" && POW.look());
  else if (state === "play" && manualT <= 0 && (wallCam || follow > 0)) {
    camYaw += ad(camYaw, player.rotation.y) * Math.min(1, dt * (wallCam ? 7 : 2.4 * follow));
    pitch += (0.1 - pitch) * Math.min(1, dt * 2.5);
  }
  if (state === "play" && typeof BODY !== "undefined") BODY.people(dt);
  if (GUARD.on && state === "play") GUARD.step(dt); // ο Θάνατος δίπλα στον παίκτη (js/34b-guard.js)
  POW.after(dt);
  POW.still(dt);
  const Y = camYaw,
    fx = Math.sin(Y),
    fz = Math.cos(Y),
    rx = -Math.cos(Y),
    rz = Math.sin(Y);
  const wy = Math.max(PL.y + 0.6, PL.y + 2.8 - crouchAmt * 0.5 - QUAD.low * 0.95), // στα τέσσερα η κάμερα κατεβαίνει μαζί του (js/34a-quad.js)
    zm = wy < IY + 0.4 ? 7.6 : 14.6;
  const inC = lvl === "up" && PL.x > 14.6;
  const want = cPipe
    ? pax
      ? new THREE.Vector3(
          TX,
          PY - 0.12,
          clamp(pu - (Math.cos(player.rotation.y) > 0 ? 1 : -1) * 2.6, TZ + 1.5, 14.4),
        )
      : new THREE.Vector3(
          clamp(pu - (Math.sin(player.rotation.y) > 0 ? 1 : -1) * 2.6, -14.3, 14.3),
          PY - 0.12,
          TZ,
        )
    : new THREE.Vector3(
        clamp(PL.x - fx * 3.3 + rx * 0.8, PL.x < -14.3 ? -74 : -14.6, inC ? CX1 - 0.6 : 14.6),
        Math.min(wy, inC ? IY + 2.7 : H - 0.6),
        inC
          ? clamp(PL.z - fz * 3.3 + rz * 0.8, CZ0 + 0.5, CZ1 - 0.5)
          : PL.x < -15.2
            ? clamp(PL.z - fz * 3.3 + rz * 0.8, -11.6, -4.4)
            : clamp(PL.z - fz * 3.3 + rz * 0.8, ZN + 0.4, zm),
      );
  if (INT.on || PRI.on) {
    const bm = PRI.on && !PRI.free ? 2 : 3.3; // στη φυλακή η κάμερα στέκεται όσο πίσω και στο σπίτι
    want.set(PL.x - fx * bm + rx * 0.8, wy, PL.z - fz * bm + rz * 0.8);
    if (PRI.on) {
      if (PRI.free) {
        for (let q = 0; q < 10 && !prOK(want.x, want.z, 0.3); q++) {
          want.x = PL.x + (want.x - PL.x) * 0.75;
          want.z = PL.z + (want.z - PL.z) * 0.75;
        }
      } else {
        // Το κελί είναι μικρό. Η κάμερα μένει πάντα ακριβώς πίσω από τον ήρωα και απλώς πλησιάζει
        // όσο χρειάζεται για να μη βγει από τον τοίχο· όσο πλησιάζει, ανεβαίνει. Έτσι το δεξιά-αριστερά
        // γυρίζει την εικόνα ομαλά. (Παλιά πηδούσε από γωνία σε γωνία του κελιού και η εικόνα
        // αναποδογύριζε με μια μικρή στροφή.)
        let cd = 2.2;
        if (fx > 1e-6) cd = Math.min(cd, (PL.x + 5) / fx);
        if (fx < -1e-6) cd = Math.min(cd, (PL.x + 2.2) / fx);
        if (fz > 1e-6) cd = Math.min(cd, (PL.z + 202.6) / fz);
        if (fz < -1e-6) cd = Math.min(cd, (PL.z + 199.4) / fz);
        cd = Math.max(0.3, cd);
        cellD = cd;
        want.set(PL.x - fx * cd, PL.y + 1.7 + (2.2 - cd) * 0.85, PL.z - fz * cd);
      }
      want.y = Math.min(want.y, 3.6);
    }
    // μέσα σε πίστα (js/31-level-run.js) η κάμερα μένει μέσα στους τοίχους της
    if (typeof LVL !== "undefined" && LVL.on) LVL.cam(want);
  }
  if (!cPipe && !PRI.on && !(LVL.on && (LVL.eye || (LVL.ride && LVL.ride.cam)))) {
    const hx = PL.x,
      hy = PL.y + 1.6,
      hz = PL.z,
      qx = PL.x - fx * 3.3 + rx * 0.8,
      qz = PL.z - fz * 3.3 + rz * 0.8,
      qy = wy;
    let t = 1;
    [
      [want.x, qx, hx],
      [want.z, qz, hz],
      [want.y, qy, hy],
    ].forEach((a) => {
      if (Math.abs(a[0] - a[1]) > 0.001 && Math.abs(a[1] - a[2]) > 0.001)
        t = Math.min(t, (a[0] - a[2]) / (a[1] - a[2]));
    });
    t = clamp(t, 0.18, 1);
    if (t < 1) want.set(hx + (qx - hx) * t, hy + (qy - hy) * t, hz + (qz - hz) * t);
  }
  if (!PRI.on && lvl === "down" && PL.z < ZN) {
    want.x = clamp(PL.x - fx * 2.6 + rx * 0.8, -19.2, 19.2);
    want.z = clamp(PL.z - fz * 2.6 + rz * 0.8, -69.4, -35.4);
    want.y = Math.min(want.y, 4.4);
  }
  if (!INT.on && !PRI.on && lvl === "down" && PL.x < -15) want.y = Math.min(want.y, 5.5); // κάτω από το ταβάνι της αίθουσας των τεράτων
  if (inC) want.y = Math.min(want.y, IY + 2.7);
  if (inC && Math.abs(PL.z - DZ) > CW / 2 + 0.15) {
    const rm = ROOMS.find((r) => r.s * (PL.z - DZ) > 0 && Math.abs(PL.x - r.x) < 3.2);
    if (rm) {
      want.x = clamp(PL.x - fx * 2.4 + rx * 0.8, rm.x - 2.4, rm.x + 2.4);
      want.z =
        PL.z < DZ
          ? clamp(PL.z - fz * 2.4 + rz * 0.8, 3.6, 9.4)
          : clamp(PL.z - fz * 2.4 + rz * 0.8, 13.6, 19.4);
      want.y = Math.min(want.y, IY + 2.7);
    }
  }
  if (!cPipe) {
    if (!INT.on && !PRI.on) camFollow(want, fx, fz, rx, rz);
    if (!INT.on || LVL.on) camDoor(want, fx, fz, rx, rz);
    if (!(LVL.on && LVL.eye)) camClear(want, dt); // κάδρο σκηνής (Αλάσκα): το διαλέγει η πίστα
  }
  // στους λόφους της αυλής η κάμερα δεν μπαίνει ποτέ μέσα στο χιόνι
  const yard = INT.on && !LVL.on && PL.z < 121;
  if (yard) want.y = Math.max(want.y, SNH(want.x, want.z) + 0.9);
  camPos.lerp(want, Math.min(1, dt * 9));
  if (yard) camPos.y = Math.max(camPos.y, SNH(camPos.x, camPos.z) + 0.6);
  cam.position.copy(camPos);
  camNear();
  if (pbump > 0) {
    cam.position.x += (Math.random() - 0.5) * pbump * 0.25;
    cam.position.y += (Math.random() - 0.5) * pbump * 0.25;
    pbump = Math.max(0, pbump - dt);
  }
  cam.position.y +=
    Math.sin(performance.now() / 1100) * 0.012 +
    (moving && !cPipe && !climb ? Math.sin(ph * 2) * 0.025 : 0);
  const sh = seen * 0.03; // μόνο ελαφρύ λίκνισμα όταν σε βλέπει ο Στρατηγός· τα τέρατα δεν κουνούν την οθόνη
  // Όταν ο Στρατηγός είναι κοντά η κάμερα «ανασαίνει» βαριά: αργό, ομαλό λίκνισμα. Παλιά πηδούσε
  // τυχαία σε κάθε καρέ και η εικόνα τρεμόπαιζε.
  if (sh > 0) {
    const tt = performance.now() / 1000;
    cam.position.x += Math.sin(tt * 5.1) * sh * 0.3;
    cam.position.y += Math.sin(tt * 6.7 + 1.3) * sh * 0.35;
  }
  if (cPipe)
    cam.lookAt(
      pax ? TX : pu + (Math.sin(player.rotation.y) > 0 ? 1 : -1) * 3,
      PY - 0.5,
      pax ? pu + (Math.cos(player.rotation.y) > 0 ? 1 : -1) * 3 : TZ,
    );
  else if (PRI.on && !PRI.free)
    cam.lookAt(PL.x + fx * 1.2, PL.y + 1.2 + pitch * 2 - (2.2 - cellD) * 0.2, PL.z + fz * 1.2);
  else cam.lookAt(PL.x + fx * 4 + rx * 0.8, PL.y + 1.6 - QUAD.low * 0.95 + pitch * 5, PL.z + fz * 4 + rz * 0.8);
  if (LVL.on && LVL.look) LVL.look(); // σκηνή που ορίζει και πού κοιτά (Αλάσκα)
  SHOCK.tick(POW.wd(dt));
  if (!DEATH.gone) DEATH.step(state === "play" ? dt : 0); // ο Θάνατος (js/02h-death.js), στον χρόνο του παίκτη
  ZONES.tick();
  SPEED.tick();
  QUAL.tick();
  if (HOME_EL.style.display !== "none") return; // η αρχική οθόνη τα σκεπάζει όλα: δεν ζωγραφίζεται ο χώρος πίσω της
  if (CAUGHT.on) return CAUGHT.draw(rdt); // ποιος τον έπιασε, στη θέση του κόσμου (js/21b-caught.js)
  LIGHTS.tick(dt);
  {
    // στους σωλήνες, πάνω από μια τρύπα: μικρή εικόνα του δωματίου από κάτω
    const hh = cPipe ? holeAt(0.5) : null,
      show = hh !== null;
    if (show && !peekPrev) maybeScare(0.3, 0);
    if (show !== peekPrev) $("peek").style.display = show ? "block" : "none";
    peekPrev = show;
    const peek = !show
      ? null
      : (to) => {
          const r = bRect($("peek")),
            k = to ? to.width / VW() : 1,
            box = [r.left * k, (VH() - r.bottom) * k, r.width * k, r.height * k].map(Math.round),
            hx = pax ? TX : hh,
            hz = pax ? hh : TZ;
          cam2.position.set(hx, PY - PR - 0.1, hz);
          cam2.lookAt(hx, 0, hz);
          rend.shadowMap.autoUpdate = false; // ο χάρτης σκιών αυτού του καρέ υπάρχει ήδη
          if (to) {
            to.viewport.set(...box);
            to.scissor.set(...box);
            to.scissorTest = true;
            rend.setRenderTarget(to);
            rend.render(scene, cam2);
            to.viewport.set(0, 0, to.width, to.height);
            to.scissor.set(0, 0, to.width, to.height);
            to.scissorTest = false;
          } else {
            rend.setScissorTest(true);
            rend.setViewport(...box);
            rend.setScissor(...box);
            rend.render(scene, cam2);
            rend.setScissorTest(false);
            rend.setViewport(0, 0, VW(), VH());
          }
          rend.shadowMap.autoUpdate = true;
        };
    if (POST.on) {
      POST.beam = cone.visible ? 0.0125 * torch.intensity : 0;
      POST.peek = peek;
      POST.render(dt);
    } else {
      rend.render(scene, cam);
      if (peek) peek(null);
    }
  }
}
