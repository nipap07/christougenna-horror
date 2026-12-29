# Το δέρμα και τα μαλλιά του άντρα με όσα χρώματα έχει ένα πραγματικό πρόσωπο: ζεστά μάγουλα, μύτη, αυτιά και αρθρώσεις,
# πιο ψυχρό σαγόνι και κόγχες, φλέβες και φακίδες· στα μαλλιά πιο ανοιχτές και ζεστές άκρες, πιο σκούρες ρίζες.
#   python3 tools/colour/man.py      διαβάζει τα man.glb, man_hair.glb του git 5b626ff, γράφει τα man_c.glb, man_hair_c.glb
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
from glbtex import *
def old(f): p = "/tmp/%s_src.glb" % f; open(p, "wb").write(subprocess.check_output(["git", "show", "5b626ff:assets/models/%s.glb" % f])); return Glb(p)
g = old("man"); P, N, uv, tri = g.mesh(2); tex = g.j["materials"][g.j["meshes"][2]["primitives"][0]["material"]]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
im = g.image(tex).convert("RGB"); n = im.size[0]; a = np.asarray(im).astype("f4") / 255; a = a ** 2.2
pos, nor, part, near, has = atlas(P, N, uv, tri, n); X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]; ax = np.abs(X)
E = g.mesh(1)[0]; E = E[E[:, 0] > 0]; eye = (E.max(0) + E.min(0)) / 2; print("μάτι", eye.round(3)); y = Y - eye[1]; z = Z - eye[2]
sk = g.j["skins"][0]; ib = g.acc(sk["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1); J = {g.j["nodes"][k]["name"]: np.linalg.inv(m)[:3, 3] for k, m in zip(sk["joints"], ib)}
boot = (np.arange(n)[None] / n > .53) & (np.arange(n)[:, None] / n > .81); m = near & ~boot; o = a.copy()
def spot(cx, cy, sx, sy, front=True): return np.exp(-(((ax - cx) / sx) ** 2 + ((y - cy) / sy) ** 2)) * (sm(-.05, -.01, z) if front else 1) * (Y > 1.5)
def tint(k, mul): global o; o = np.where(m[..., None], o * (1 + (np.array(mul, "f4") - 1) * np.clip(k, 0, 1)[..., None]), o)
b, f2 = fbm(pos, 60), fbm(pos, 260, 3); head = Y > 1.5
tint(sm(.35, .7, b), (1.10, .95, .88)); tint(sm(.65, .3, b), (.93, .97, 1.02))                                   # το δέρμα δεν είναι ποτέ ένα χρώμα
tint(spot(.043, -.040, .021, .017) * (.45 + .5 * b), (1.14, .74, .66)); tint(spot(0, -.036, .013, .013), (1.08, .78, .70))   # μάγουλα, μύτη
tint(head * sm(.066, .076, ax) * np.exp(-((y + .02) / .035) ** 2), (1.20, .68, .60))                             # αυτιά
tint(spot(0, .042, .05, .018), (1.08, .95, .84)); tint(spot(.031, -.006, .021, .013), (.70, .60, .68))           # μέτωπο, κόγχες
tint(spot(.031, -.020, .015, .005), (.80, .68, .80)); tint(spot(0, -.068, .020, .0075), (1.02, .66, .66))        # σακούλες, χείλη
jaw = head * sm(-.045, -.075, y - ax * .25) * sm(-.16, -.12, y) * sm(-.09, -.03, z) * (1 - spot(0, -.068, .024, .010)); tint(jaw * (.6 + .6 * f2), (.62, .68, .74))   # γένια δύο ημερών: ψυχρός τόνος
tint(head * sm(.60, .72, f2) * spot(.02, -.030, .06, .022), (.80, .66, .55))                                     # φακίδες
tint(head * sm(-.10, -.15, y), (1.05, .84, .78))                                                                # λαιμός, κοκκινισμένος από το μάλλινο
back = sm(-.1, .5, nor[..., 1]); hand = ax > J["hand_l"][0] - .01
for k, p in J.items():
    if k.endswith("_l") and k.split("_")[0] in ("index", "middle", "ring", "pinky", "thumb") and k[-4:-2] in ("01", "02", "03"):
        d = np.exp(-(((ax - p[0]) ** 2 + (Z - p[2]) ** 2) / .0085 ** 2)); tint(d * hand * (.35 + .65 * back), (1.10, .66, .58))
tint(hand * back * sm(.52, .47, np.abs(noise(pos, (14, 14, 46), 5) - .5) + .47) * (ax < J["middle_01_l"][0]), (.72, .86, .98))    # φλέβες
tint(hand * sm(.45, .75, b) * .8, (.80, .70, .62)); tint(hand * (1 - back), (1.08, .86, .80))
o = np.where(m[..., None], o, a); im = Image.fromarray((np.clip(o, 0, 1) ** (1 / 2.2) * 255 + .5).astype("u1")); im.save("/tmp/man_c.png")
print("δέρμα", a[has & ~boot].mean(0).round(3), o[has & ~boot].mean(0).round(3), g.put(tex, im, 86), g.save("assets/models/man_c.glb"), os.path.getsize("assets/models/man_c.glb.gz") - os.path.getsize("assets/models/man.glb.gz"))

g = old("man_hair"); P, N, uv, tri = g.mesh(0); im = g.image(0).convert("RGBA"); n = im.size[0]; a = np.asarray(im).astype("f4") / 255; c = a[..., :3] ** 2.2; L = c.mean(-1)
pos, nor, part, near, has = atlas(P, N, uv, tri, n); s = fbm(pos, (90, 30, 60)); t = np.clip(.75 * L / np.percentile(L[has], 90) + .55 * (s - .5), 0, 1)
top = sm(eye[1] + .06, eye[1] + .13, pos[..., 1]); k = mix(np.array([.62, .66, .80], "f4") * np.ones_like(c), np.array([1.75, 1.22, .74], "f4"), t * (.55 + .45 * top))
grey = sm(.70, .78, fbm(pos, (240, 40, 240), 8)) * sm(.055, .075, np.abs(pos[..., 0])) * sm(eye[1] + .07, eye[1] + .02, pos[..., 1]); k = mix(k, np.array([2.1, 2.3, 2.6], "f4"), grey * .7)   # λίγες γκρίζες στους κροτάφους
c = np.where(near[..., None], c * k, c); im = Image.fromarray((np.dstack([np.clip(c, 0, 1) ** (1 / 2.2), a[..., 3]]) * 255 + .5).astype("u1"), "RGBA")
print("μαλλιά", g.put(0, im, 84), g.save("assets/models/man_hair_c.glb"), os.path.getsize("assets/models/man_hair_c.glb.gz") - os.path.getsize("assets/models/man_hair.glb.gz"))
