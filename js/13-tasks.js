let CARRY = null;
const TK = { s: 0 },
  EXT = { x: -11.6, z: -34.3 },
  taskEl = $("task");
mkExitDoor(EXT.x, 0, ZN + 0.06, 0);
function taskTick() {
  let t;
  wsSign.visible = TK.s >= 13;
  const T = (n) => "DAY " + dif + " · TASK " + n + " · ";
  elves[3].dave3 = TK.s >= 11;
  if (st !== "out") TK.seen = true;
  if (TK.s === 0) {
    t = T(1) + "Find the key in the corner by the fireplace (ground floor)";
    if (KEYS.has[0]) TK.s = 1;
  } else if (TK.s === 1) {
    t = T(1) + "Unlock the first door in the second-floor corridor";
    if (ROOMS[0].open) TK.s = 2;
  } else if (TK.s === 2) {
    t = T(1) + "Read the note inside the room";
    if (NT.got[0]) {
      TK.s = 3;
      say("New task!", 1800);
    }
  } else if (TK.s === 3)
    t =
      T(2) +
      "Rescue the workers and bring them to the EXIT, all together (" +
      kills +
      "/4). Keepsakes " +
      got +
      "/5" +
      (CARRY ? " · The workers are following you" : "");
  else if (TK.s === 4) {
    t = T(3) + "Find the key in the corner of the second-floor balcony (across from the stack)";
    if (KEYS.has[1]) TK.s = 5;
  } else if (TK.s === 5) {
    t = T(3) + "Unlock the second door in the corridor";
    if (ROOMS[1].open) TK.s = 6;
  } else if (TK.s === 6) {
    t = T(3) + "Read the note inside the room";
    if (NT.got[1]) {
      TK.s = 7;
      say("New task!", 1800);
    }
  } else if (TK.s === 7) {
    t = T(4) + "Go to the hall of the guards (red light above the door, first floor) and take the key";
    if (KEYS.has[2]) TK.s = 8;
  } else if (TK.s === 8) {
    t = T(4) + "Go back to the second-floor corridor and unlock the third door";
    if (ROOMS[2].open) TK.s = 9;
  } else if (TK.s === 9) {
    t = T(4) + "Read both notes inside the room";
    if (NT.got[2] && NT.got[6]) {
      TK.s = 10;
      say("New task!", 1800);
    }
  } else if (TK.s === 10)
    t =
      T(5) +
      "Rescue the workers and bring them to the EXIT, all together (" +
      kills +
      "/4). Keepsakes " +
      got +
      "/5" +
      (CARRY ? " · The workers are following you" : "");
  else if (TK.s === 11) {
    t =
      T(6) +
      "Take the General's bad keepsakes (" +
      got +
      "/5) and rescue the workers (" +
      kills +
      "/3). Leave Dave alone" +
      (CARRY ? " · The workers are following you" : "");
    if (got === 5 && kills >= 3) {
      TK.s = 12;
      TK.seen = false;
      TK.ext = false;
      say("New task!", 1800);
    }
  } else if (TK.s === 12) {
    t = T(7) + "Hide and wait until the General leaves the hall. Dave will signal you";
    if (TK.seen && st === "out") {
      TK.s = 13;
      tm += 5;
      say("Dave: Psst! Follow me. Quickly!", 4500);
    }
  } else if (TK.s === 13) t = T(7) + "Follow Dave";
  else if (TK.s === 14) {
    t = T(8) + "Unlock the hidden door on the north wall with the guards' key";
    if (WS.open) TK.s = 15;
  } else if (TK.s === 15) {
    t = T(9) + "Go inside the workshop";
    alexN.visible = true;
    if (lvl === "down" && PL.z < ZN - 2 && !TK.talk) {
      TK.talk = true;
      talk(
        [
          ["ALEX", "Dave. You brought someone. Good. Close the door behind you."],
          ["DAVE", "This is the one who read our notes."],
          ["ALEX", "Then you know the General changed. But that is not the General."],
          [
            "ALEX",
            "It is a machine. The guards built it in the attic and dressed it in his suit. The real General is locked away somewhere.",
          ],
          [
            "ALEX",
            "It runs on the letters of children who stopped believing. As long as it keeps them, it stays awake.",
          ],
          [
            "ALEX",
            "Five of them are hidden around the house. Find them and bring them to the furnace in this room. If we burn them, it will lose its power.",
          ],
          ["DAVE", "Be careful. It walks all night, and the guards are not on our side."],
        ],
        () => {
          TK.s = 16;
          LT.ms.forEach((m) => (m.visible = true));
          say("New task!", 1800);
        },
      );
    }
  } else if (TK.s === 16) {
    t = T(10) + "Find the 5 lost letters hidden around the house (" + LT.got + "/5)";
    LT.ms.forEach((m, i) => {
      if (
        m.visible &&
        lvl === LT.pos[i][3] &&
        !climb &&
        !cPipe &&
        Math.hypot(PL.x - LT.pos[i][0], PL.z - LT.pos[i][1]) < 1.4
      ) {
        m.visible = false;
        LT.got++;
        snd(760, 0.3, "sine", 0.2, 200);
        say("Lost letter " + LT.got + "/5", 2200);
      }
    });
    if (LT.got >= 5) {
      TK.s = 17;
      say("New task!", 1800);
    }
  } else if (TK.s === 17) {
    t = T(11) + "Bring the letters to the furnace in the workshop";
    if (lvl === "down" && Math.hypot(PL.x - 17.2, PL.z + 52) < 3) {
      TK.s = 18;
      snd(80, 1.2, "sawtooth", 0.3, -30);
      noise(1.2, 0.3);
      talk(
        [
          ["ALEX", "They are burning... Do you hear it? The machine is screaming."],
          ["ALEX", "It is weaker now. But it is still out there. We are not finished."],
          ["DAVE", "This is only the beginning."],
        ],
        () => {
          TK.s = 19;
          say("Leave the workshop. Stay quiet.", 3500);
        },
      );
    }
  } else if (TK.s === 18) t = T(11) + "Listen to Alex and Dave";
  else if (TK.s === 19) {
    t = T(12) + "Leave the workshop. Stay quiet.";
    if (lvl === "down" && PL.z > ZN + 4 && !climb && !cPipe && !AMB.on && !TLK.on) {
      AMB.on = true;
      AMB.t = 0;
      AMB.ph = 0;
      TK.s = 20;
      hush = 2;
      noise(0.8, 0.2);
    }
  } else if (TK.s === 20) t = T(12) + "...";
  else if (TK.s === 22)
    t =
      T(14) +
      (P8.end
        ? "..."
        : "Cut the right wire in the 3 panels (" +
          CAB.cut +
          "/3): workshop, factory, second-floor corridor. Read the wall notes");
  else
    t =
      T(13) +
      (PRI.done
        ? "To be continued."
        : PRI.lever && !PRI.fac
          ? PRI.mbOn
            ? "Free everyone now! The guards are frozen."
            : PRI.mbGot
              ? "Wind the music box near the cells (Grab) and free everyone with the key."
              : "Find the safe code (3 numbers: factory, great hall, infirmary) and open the warden's safe in the east office."
          : PRI.fac
            ? PRI.lever
              ? "Run! Get back to the prison!"
              : "Explore the dark factory. Find out how the robots work, and find the main lever."
            : PRI.key
              ? "You have the key. Go through the iron door at the end of the great hall."
              : PRI.free
                ? "Take the key from behind a guard's back, when it is not looking. You will need it later."
                : PRI.hint
                  ? "Grab the iron rod in your cell and break two bars, while the guards are far away."
                  : "You are locked in a cell. Someone is whispering from the cell across from you.");
  if (TK.tx !== t) taskEl.textContent = TK.tx = t;
}
function daveStep(e, dt) {
  const g = e.g;
  g.visible = true;
  e.dead = false;
  e.carried = false;
  e.rescued = false;
  g.rotation.x = 0;
  let m = false;
  if (!e.home) {
    e.home = true;
    g.position.set(-7, 0, -27);
  }
  const mv = (tx, tz, sp) => {
    const dx = tx - g.position.x,
      dz = tz - g.position.z,
      d = Math.hypot(dx, dz);
    if (d > 0.45) {
      if (g.position.z > ZN + 0.8) evzMove(e, dx, dz, d, sp, dt); // γύρω από στοίβα και έπιπλα
      else {
        g.position.x += (dx / d) * sp * dt;
        g.position.z += (dz / d) * sp * dt;
        g.position.y = 0;
      }
      g.rotation.y += ad(g.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
      m = true;
    }
    return d;
  };
  if (TK.s < 13)
    g.rotation.y +=
      ad(g.rotation.y, Math.atan2(PL.x - g.position.x, PL.z - g.position.z)) * Math.min(1, dt * 3);
  else if (TK.s === 13) {
    if (Math.hypot(PL.x - g.position.x, PL.z - g.position.z) < 9) {
      if (mv(8.2, -33.2, 3.4) <= 0.45) {
        TK.s = 14;
        say("Dave: This is the hidden door. The key from the guards opens it.", 4500);
      }
    } else if (msgT <= 0) say("Dave: Come on, this way!", 2000);
  } else if (TK.s === 14)
    g.rotation.y +=
      ad(g.rotation.y, Math.atan2(9 - g.position.x, -35 - g.position.z)) * Math.min(1, dt * 5);
  else if (g.position.z > -35.4) mv(9, -36, 2.6);
  else mv(9, -47, 2.6);
  e.ph += m ? dt * 9 : 0;
  walk(g, e.ph, m ? 0.9 : 0);
}
const houseSave = () =>
  JSON.stringify({ s: TK.s === 18 ? 17 : TK.s === 20 ? 19 : TK.s, d: dif, k: KEYS.has, r: ROOMS.map((r) => r.open), n: NT.got, g: LT.got, l: LT.ms.map((m) => m.visible), w: WS.open });
function houseLoad(t) {
  const c = JSON.parse(t);
  TK.s = c.s;
  dif = c.d;
  KEYS.has = c.k;
  ROOMS.forEach((r, i) => (r.open = c.r[i]));
  NT.got = c.n;
  LT.got = c.g;
  LT.ms.forEach((m, i) => (m.visible = c.l[i]));
  WS.open = c.w;
  alexN.visible = c.s >= 15;
}
const origGo = $("go").onclick;
$("go").onclick = () => {
  if (state === "over" && lastWin && P8.end) return LV.next("pole");
  if (INT.done) {
    origGo();
    if (TK.s === 22) startHome();
    return;
  }
  startIntro3D();
};
