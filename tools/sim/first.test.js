// Τα πρώτα τρία λεπτά ενός καινούργιου παίκτη: node tools/sim/first.test.js   (THREE_DIR όπως στο play.test.js)
// Κάθε εικόνα που βλέπει πρέπει να λέει το ίδιο με τον στόχο του.
const boot = require("./boot.js");
let bad = 0;
const ok = (n, c, x) => {
  if (!c) bad++;
  console.log((c ? "PASS " : "FAIL ") + n + (x === undefined ? "" : "  [" + x + "]"));
};
(async () => {
  const G = boot({ first: true }),
    toast = () => (G.$("gToast").innerHTML.match(/i-[a-z-]+/g) || []).join(" "),
    clear = () => (G.$("gToast").innerHTML = ""),
    climbOff = () => G.$("bCl").classList.contains("off"),
    calm = "st='out';tm=1e9;santa.visible=false;WATCH.on=false;WATCH.next=1e9;blackT=scareT=1e9;pwT=musT=1e9;dr.t=1e9;";
  await G.run(0.5);
  G.click("#bPlay");
  G.click("#warnOk");
  G.click("#dNew");
  await G.run(0.6);
  // ---- αυλή ----
  ok("yard: Climb is dark, there is no ladder", G.ev("INT.on&&INT.p===0") && climbOff());
  clear();
  G.ev("PL.set(0,0,124)");
  await G.run(0.3);
  ok("door without the key: padlock and key", toast() === "i-padlock i-skeleton-key", toast());
  clear();
  await G.run(3);
  ok("only once per visit to the door", toast() === "", toast());
  G.ev("PL.set(0,0,110)");
  await G.run(90);
  ok("a minute and a half in the yard: torch still full, no torch message", G.ev("bat===1&&tOn") && toast() === "", G.ev("bat"));
  G.ev("PL.set(KY.position.x,0,KY.position.z)");
  await G.run(0.5);
  ok("the note opens and Climb can close it", G.$("note").style.display === "block" && !climbOff());
  // ---- είσοδος στο σπίτι ----
  G.ev("advanceDlg();INT.p=4;INT.open=true;PL.set(0,0,121);camPos.set(0,3,117)");
  clear();
  G.ev("endIntro()");
  const c0 = G.ev("Math.hypot(camPos.x-PL.x,camPos.z-PL.z)");
  ok("house: the camera is already inside, behind the hero", c0 < 3 && G.ev("camPos.z") < 15, c0.toFixed(1) + " m");
  await G.run(0.8, () => G.ev(calm));
  ok("first picture in the house: the key", toast() === "i-skeleton-key", toast());
  ok("the way down is the ladder", G.ev("GUIDE.dn"));
  clear();
  G.ev("PL.set(-5,IY,8.6)");
  await G.run(3, () => G.ev(calm));
  ok("at the rail, while the ladder is the goal: no picture says jump", toast() === "", toast());
  G.ev("PL.set(LAD.F[0],IY,8.6)");
  await G.run(0.5, () => G.ev(calm));
  ok("at the ladder: the ladder, and Climb is lit", toast() === "i-ladder" && !climbOff(), toast());
  // ---- Στρατηγός ----
  G.ev("st='out';enter()");
  const door = toast();
  ok("the General comes in: his hood, not just a door", /i-wooden-door/.test(door) && door.split(" ").length === 3, door);
  G.ev("say(\"The General can't reach you up there.\")");
  ok("safe upstairs: ladder and a tick", /^i-ladder /.test(toast()), toast());
  // ---- ήττα και Retry ----
  G.ev("st='out';santa.visible=false;finish(false)");
  await G.run(3);
  G.ev("camPos.set(9,2,-30)");
  clear();
  G.click("#go");
  G.frame();
  ok("Retry: no climbing picture, camera behind the hero", !/climbing/.test(toast()) && G.ev("Math.hypot(camPos.x-PL.x,camPos.z-PL.z)") < 3, toast());
  ok("no errors", G.stats.errors.length === 0, G.stats.errors[0]);
  console.log(bad ? "FAILED " + bad : "ALL PASS");
  process.exit(bad ? 1 : 0);
})();
