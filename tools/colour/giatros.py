# Ο Γιατρός με ξεχωριστά υλικά: κάθε ρούχο και λουρί έχει δικό του χρώμα και δική του φθορά. Μένει σκοτεινός.
#   python3 tools/colour/giatros.py      διαβάζει το mon_giatros.glb του git 5b626ff, γράφει το mon_giatros_c.glb
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
from glbtex import *
SRC = "/tmp/mon_giatros_src.glb"; open(SRC, "wb").write(subprocess.check_output(["git", "show", "5b626ff:assets/models/mon_giatros.glb"]))
g = Glb(SRC); P, N, uv, tri = g.mesh(0); n = 1024
pos, nor, part, near, has = atlas(P, N, uv, tri, n)
a = np.asarray(g.image(0).convert("RGB")).astype("f4") / 255; a = a ** 2.2; L = a @ np.array([.3, .59, .11], "f4")
red = sm(1.25, 1.7, a[..., 0] / np.maximum(1e-4, a[..., 1])) * (part >= 0); out = a.copy(); y, z, x = pos[..., 1], pos[..., 2], np.abs(pos[..., 0])
A, B, D = fbm(pos, 7), fbm(pos, 19, 5), fbm(pos, 55, 9); up = sm(.25, .95, nor[..., 1])
def rel(m): return np.clip(L / max(1e-5, np.median(L[m])), .15, 5)
def paint(ids, base, second, k=.5, gain=1., wear=None, w=0., dust=0., mud=0.):
    """base, second: τα δύο χρώματα του υλικού. wear, w: ό,τι φαίνεται στις φαγωμένες ακμές. dust: σκόνη στα οριζόντια. mud: λάσπη χαμηλά"""
    m = np.isin(part, ids); r = rel(m); c = mix(lin(base), lin(second), sm(.35, .68, A) * k + sm(.45, .7, B) * k * .5)
    c = c * (np.power(r, .8) * gain * (.8 + .4 * D))[..., None]
    if wear is not None: c = mix(c, lin(wear) * (.6 + .5 * D)[..., None], sm(1.35, 2.8, r * (.75 + .5 * B)) * w)
    c = mix(c, lin(0x5d574a), up * sm(.4, .7, B) * dust)
    if mud: c = mix(c, lin(0x3a2a1a) * (.5 + D)[..., None], sm(mud, mud * .35, y + (B - .5) * .35) * .8)
    global out; out = np.where(m[..., None], mix(c, a * .8, red * .6), out)
ids = np.unique(part[has]); info = {i: ((part == i) & has) for i in ids}
box = {i: (pos[m].min(0), pos[m].max(0)) for i, m in info.items()}
mr = np.asarray(g.image(g.src(1) if False else g.j["materials"][0]["pbrMetallicRoughness"]["metallicRoughnessTexture"]["index"]).convert("RGB").resize((n, n), Image.BILINEAR)).astype("f4")
metal = [i for i in ids if mr[info[i]][:, 2].mean() > 120]; glow = [i for i in ids if mr[info[i]][:, 0].mean() > 40]
small = [i for i in ids if i not in metal + glow and info[i].sum() < 3500]
COAT, UNDER, TUNIC, HOOD, CAPE = 4894, 4185, 1342, 7683, 5979; HEAD, BEAK, SLEEVE, BOOT = 8955, 8250, [2481, 1916], [2922, 3485]
paint(small, 0x2f2318, 0x1c1712, .6, 1., 0x6b5237, .7, .2)                      # τσέπες, πόρπες, μικρά λουριά
paint([COAT], 0x33261a, 0x1d211b, .8, 1.25, 0x6a5c46, .55, .15, .42)            # κερωμένο δέρμα: μαύρο-καφέ, πράσινη πατίνα
paint([UNDER], 0x35332a, 0x222a2b, .7, 1.1, None, 0, .2, .5)                    # παλιό λινό από κάτω, λεκιασμένο
paint([TUNIC], 0x1b2b2e, 0x26261f, .7, 1.1, None, 0, .15)                       # χιτώνας: γκρι-μπλε
paint(SLEEVE, 0x1b2b2e, 0x26261f, .7, 1.1, None, 0, .2)
paint([HOOD, 8004], 0x142820, 0x2a2c1a, .7, 1.05, None, 0, .5)                  # κουκούλα: μάλλινο σε πράσινο του μπουκαλιού
paint([CAPE], 0x152b22, 0x302d1a, .75, 1.15, None, 0, .55)
paint([5283, 6244, 6418], 0x4a2f1b, 0x2a1b12, .6, 1.05, 0x9a7247, .6, .1)       # ζώνη και λουριά: δέρμα σέλας
paint([10831, 11523], 0x2c1613, 0x181113, .6, 1.2, 0x64402f, .5)                # γάντια: σκούρο βυσσινί
paint([10214, 9972], 0x3a2818, 0x20180f, .6, 1.1, 0x80603e, .6)                 # μανσέτες
paint(BOOT + [3542, 2956], 0x1d1713, 0x14161a, .5, 1.1, 0x5a4a38, .5, 0, .26)   # μπότες με λάσπη
paint([HEAD], 0x6f6248, 0x51574c, .6, .75, 0xa08d68, .5)                        # μάσκα: δέρμα σαν κόκαλο, ώχρα και γκρι
paint([BEAK], 0x80694a, 0x4d4636, .6, .85, 0xb59c72, .5)
m = info[BEAK]; tip = sm(.17, .31, z) * (part == BEAK); out = mix(out, out * np.array([.42, .34, .3], "f4"), tip)     # η μύτη του ράμφους, καπνισμένη
paint(metal, 0x7a5f33, 0x4c4a33, .6, 1., 0xc7a566, .5)                          # ορείχαλκος
ver = np.isin(part, metal) * sm(.52, .66, B); out = mix(out, lin(0x2f6a58) * (.6 + .6 * D)[..., None], ver * .6)     # πρασινίλα
# πρόσωπο, βαθιά μέσα στην κουκούλα: ό,τι κοιτά προς τα μέσα μένει πιο σκούρο
for i in glow: q = part == i; out[q] = a[q]
out = np.where(near[..., None], out, a); out = np.where((near & ~np.isin(part, glow))[..., None], out * .74, out); im = Image.fromarray((np.clip(out, 0, 1) ** (1 / 2.2) * 255 + .5).astype("u1"))
print("μέση φωτεινότητα", a[has].mean(), out[has].mean(), "λείπουν", [int(i) for i in ids if i in small][:40])
parts(g, P, tri, uv, {1: [COAT], 2: [UNDER], 3: [TUNIC] + SLEEVE, 5: [HOOD, 8004, CAPE], 6: [HEAD, BEAK], 8: small + [5283, 6244, 6418, 10214, 9972], 9: [10831, 11523], 11: BOOT + [3542, 2956], 13: metal}, np.asarray(im))
g.put(0, im, 84); print(g.save("assets/models/mon_giatros_c.glb"), os.path.getsize("assets/models/mon_giatros_c.glb.gz"))
