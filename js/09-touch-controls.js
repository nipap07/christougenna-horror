const PL = player.position;
$("op").innerHTML =
  "A winter night. Downstairs in the hall: a giant stack of boxes full of keepsakes, 4 workers and the General. Go down only through the pipes: climb high on a wall (press E), find the grey pipes, get inside and crawl toward the stack (there is a hole every 4 meters to look down). Grab the 5 keepsakes, strike the workers and climb back up a wall. If he sees you, he chases you. You only lose if he catches you. <b>Warning: intense jump scares, flashing lights and loud sounds.</b><br><small>WASD move · Space jump · C crouch · E climb (A/D sideways, Space let go) · click help an worker</small>";
// χειριστήρια αφής
if (TOUCH) {
  document.body.classList.add("touch");
  $("op").innerHTML +=
    "<br><br>On mobile: hold the phone in landscape. Joystick on the left to move, drag a finger on the screen to turn the camera, buttons on the right.";
  addEventListener("contextmenu", (e) => e.preventDefault());
  const jy_ = $("joy"),
    kn = $("knob");
  let jid = null,
    jcx = 0,
    jcy = 0;
  const R = 48;
  const upd = (e) => {
    let dx = cX(e) - jcx,
      dy = cY(e) - jcy;
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    kn.style.transform = "translate(" + dx + "px," + dy + "px)";
    keys.KeyW = dy < -R * 0.35;
    keys.KeyS = dy > R * 0.35;
    keys.KeyD = dx > R * 0.35;
    keys.KeyA = dx < -R * 0.35;
  };
  jy_.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    jid = e.pointerId;
    try {
      jy_.setPointerCapture(jid);
    } catch (x) {}
    const r = bRect(jy_);
    jcx = r.left + r.width / 2;
    jcy = r.top + r.height / 2;
    upd(e);
  });
  jy_.addEventListener("pointermove", (e) => {
    if (e.pointerId === jid) upd(e);
  });
  const jend = (e) => {
    if (e.pointerId !== jid) return;
    jid = null;
    kn.style.transform = "";
    keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = false;
  };
  jy_.addEventListener("pointerup", jend);
  jy_.addEventListener("pointercancel", jend);
  const btn = (id, fn) => {
    const b = $(id);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      b.classList.add("on");
      fn();
    });
    const f = () => b.classList.remove("on");
    b.addEventListener("pointerup", f);
    b.addEventListener("pointercancel", f);
    b.addEventListener("pointerleave", f);
  };
  btn("bAtk", () => cv.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse" })));
  btn("bJmp", () => {
    if (state === "play" && climb && (cWall || cPipe)) {
      letGo();
      return;
    }
    if (state === "play" && !climb && vy === 0 && jy <= Math.max(supportH(), onR ? 0.9 : 0) + 0.01) {
      vy = crouchAmt > 0.5 ? 6 : 7.2;
      jy += 0.001;
    }
  });
  {
    const jb = $("bJmp");
    jb.addEventListener("pointerdown", () => {
      jh = !climb;
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) =>
      jb.addEventListener(n, () => {
        jh = false;
      }),
    );
  }
  btn("bCl", () => {
    if (state === "play") tryClimb();
  });
  btn("bFl", () => {
    if (state === "play") togTorch();
  });
  $("bCr").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    keys.KeyC = !keys.KeyC;
    $("bCr").classList.toggle("on", !!keys.KeyC);
  });
  let lk = null;
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") {
      lk = { id: e.pointerId, x: cX(e), y: cY(e) };
      touchLook = true;
    }
  });
  cv.addEventListener("pointermove", (e) => {
    if (!lk || e.pointerId !== lk.id) return;
    camYaw -= (cX(e) - lk.x) * 0.006;
    pitch = clamp(pitch + (lk.y - cY(e)) * 0.006, -1.1, 1);
    lk.x = cX(e);
    lk.y = cY(e);
  });
  ["pointerup", "pointercancel"].forEach((n) =>
    cv.addEventListener(n, (e) => {
      if (lk && e.pointerId === lk.id) {
        lk = null;
        touchLook = false;
      }
    }),
  );
}
