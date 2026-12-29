# Δέρμα και μαλλιά των ανθρώπων με όσα χρώματα έχει ένα πραγματικό πρόσωπο: ζεστά μάγουλα, μύτη, αυτιά και αρθρώσεις, πιο
# ψυχρό σαγόνι και κόγχες, φλέβες και φακίδες· στα μαλλιά πιο ανοιχτές και ζεστές άκρες, πιο σκούρες ρίζες.
#   python3 tools/colour/people.py [man woman folk]      διαβάζει τα παλιά αρχεία από το git 5b626ff, γράφει τα _c
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
from glbtex import *
def old(f): p = "/tmp/%s_src.glb" % f; open(p, "wb").write(subprocess.check_output(["git", "show", "5b626ff:assets/models/%s.glb" % f])); return Glb(p)
img = lambda im: (np.asarray(im).astype("f4") / 255) ** 2.2
enc = lambda o: Image.fromarray((np.clip(o, 0, 1) ** (1 / 2.2) * 255 + .5).astype("u1"))

def skin(a, at, eye, neck, lady=False, old_=False, stubble=0., boot=None):
    """a: εικόνα (γραμμική), at: atlas, eye: [x, y, z] του ματιού, neck: ύψος όπου αρχίζει το κεφάλι"""
    pos, nor, part, near, has = at; ax, Y, Z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]; y, z = Y - eye[1], Z - eye[2]; m = near if boot is None else near & ~boot; o = [a.copy()]; q = .72 if lady else 1.
    head = Y > neck; tip = ax[m & (Y > neck - .25)].max()
    spot = lambda cx, cy, sx, sy: np.exp(-(((ax - cx) / sx) ** 2 + ((y - cy) / sy) ** 2)) * sm(-.05, -.01, z) * head
    def tint(k, mul): o[0] = np.where(m[..., None], o[0] * (1 + (np.array(mul, "f4") - 1) * np.clip(k, 0, 1)[..., None]), o[0])
    b, f2 = fbm(pos, 60), fbm(pos, 260, 3)
    tint(sm(.35, .7, b) * q, (1.10, .95, .88)); tint(sm(.65, .3, b) * q, (.93, .97, 1.02))                      # το δέρμα δεν είναι ποτέ ένα χρώμα
    tint(spot(.045, -.040, .021, .016) * (.35 + .4 * b), (1.08, .80, .74)); tint(spot(0, -.036, .012, .012), (1.05, .84, .78))   # μάγουλα, μύτη
    tint(head * sm(.066, .076, ax) * np.exp(-((y + .02) / .035) ** 2), (1.14, .74, .66))                        # αυτιά
    tint(spot(0, .042, .05, .018), (1.06, .96, .87)); tint(spot(.031, -.004, .021, .012), (.80, .70, .76) if lady else (.70, .60, .68))   # μέτωπο, κόγχες
    tint(spot(.031, -.020, .015, .005) * (1.3 if old_ else 1), (.82, .70, .80)); tint(spot(0, -.068, .020, .0075) * (.5 if lady else 1), (1.02, .70, .70))   # σακούλες, χείλη
    if stubble: tint(head * sm(-.045, -.075, y - ax * .25) * sm(-.16, -.12, y) * sm(-.09, -.03, z) * (1 - spot(0, -.068, .024, .010)) * (.6 + .6 * f2) * stubble, (.62, .68, .74))   # γένια δύο ημερών
    tint(head * sm(.60, .72, f2) * spot(.02, -.030, .06, .022) * (.6 if lady else 1), (.80, .66, .55))          # φακίδες
    if old_: tint(sm(.66, .76, fbm(pos, 85, 12)) * (head * sm(.02, .07, y) + (ax > tip - .2)), (.72, .58, .48))   # κηλίδες της ηλικίας
    tint(head * sm(-.10, -.15, y), (1.04, .86, .80))                                                           # λαιμός, κοκκινισμένος από το μάλλινο
    back = sm(-.1, .5, nor[..., 1]); hand = (ax > tip - .20) & (Y > neck - .25); row = sum(np.exp(-((ax - tip + d) / .0075) ** 2) for d in (.030, .055, .095))
    tint(hand * back * row * .9, (1.08, .70, .62)); tint(hand * sm(.018, .0, tip - ax), (1.10, .84, .80))       # αρθρώσεις, άκρες
    tint(hand * back * sm(.055, .015, np.abs(noise(pos, (14, 14, 46), 5) - .5)) * (ax < tip - .10) * .8, (.74, .87, .98))   # φλέβες
    tint(hand * sm(.45, .75, b) * .7, (.84, .74, .66)); tint(hand * (1 - back), (1.06, .88, .82))
    return np.where(m[..., None], o[0], a)

def hair(a, L, at, eyeY, grey=0.):
    """γκρι εικόνα μαλλιών ➜ σκούρες ψυχρές ρίζες, ζεστές ανοιχτές άκρες, και (grey) λίγες άσπρες στους κροτάφους"""
    pos, nor, part, near, has = at; c = a.copy(); s = fbm(pos, (90, 30, 60)); t = np.clip(.75 * L / np.percentile(L[has], 90) + .55 * (s - .5), 0, 1); y = pos[..., 1] - eyeY
    k = mix(np.array([.62, .66, .80], "f4") * np.ones_like(c), np.array([1.75, 1.22, .74], "f4"), t * (.55 + .45 * np.maximum(sm(.06, .13, y), sm(-.10, -.32, y))))
    if grey: k = mix(k, np.array([2.1, 2.3, 2.6], "f4"), sm(.70, .78, fbm(pos, (240, 40, 240), 8)) * sm(.055, .075, np.abs(pos[..., 0])) * sm(.07, .02, y) * grey)
    return np.where(near[..., None], c * k, c)

def hero(name, lady):
    g = old(name); P, N, uv, tri = g.mesh(2); tex = g.j["materials"][g.j["meshes"][2]["primitives"][0]["material"]]["pbrMetallicRoughness"]["baseColorTexture"]["index"]; im = g.image(tex).convert("RGB"); n = im.size[0]; a = img(im)
    E = g.mesh(1)[0]; E = E[E[:, 0] > 0]; eye = (E.max(0) + E.min(0)) / 2; boot = (np.arange(n)[None] / n > .53) & (np.arange(n)[:, None] / n > .81)
    o = skin(a, atlas(P, N, uv, tri, n), eye, eye[1] - .2, lady, stubble=0 if lady else 1, boot=boot); print(name, eye.round(3), a.mean().round(4), o.mean().round(4), g.put(tex, enc(o), 86)); g.save("assets/models/%s_c.glb" % name)
    g = old(name + "_hair"); P, N, uv, tri = g.mesh(0); im = g.image(0).convert("RGBA"); a = np.asarray(im).astype("f4") / 255; c = a[..., :3] ** 2.2; o = hair(c, c.mean(-1), atlas(P, N, uv, tri, im.size[0]), eye[1], 0 if lady else .7)
    g.put(0, Image.fromarray(np.dstack([np.asarray(enc(o)), np.asarray(im)[..., 3]]), "RGBA"), 80); g.save("assets/models/%s_hair_c.glb" % name)

def folk():
    g = old("folk"); X = next(n["extras"] for n in g.j["nodes"] + g.j["scenes"] if "folk" in (n.get("extras") or {})); F = X["folk"]
    def col(i, k, f): v = g.acc(i).ravel().astype("i8"); t = g.acc(i).dtype; v = np.cumsum(v).astype(t); return f(v.reshape(k, -1).T.astype("f8")).astype("f4")
    pos = lambda i: col(i, 3, lambda v: v / 32767 * X["s"] + np.array(X["c"])); nor = lambda i: col(i, 3, lambda v: v / 127); uvs = lambda i: col(i, 2, lambda v: v / 16384); ids = lambda i: col(i, 3, lambda v: v).astype("i4") % 65536
    for k, x in F["folk"].items():
        im = g.image(x["tex"]).convert("RGB"); W, H = im.size; a = img(im); at = atlas(pos(x["body"]["p"]), nor(x["body"]["n"]), uvs(F["body"]["uv"]), ids(F["body"]["ix"]), (W, H)); boot = (np.arange(W)[None] / W > .74) & (np.arange(H)[:, None] / H > .80)
        o = skin(a, at, x["eye"], x["eye"][1] - .2, k == "gynaika", k in ("geros", "stratigos"), {"neos": .7, "geros": .35, "stratigos": .2}.get(k, 0), boot); print(k, a.mean().round(4), o.mean().round(4), g.put(x["tex"], enc(o), 84))
    for h, q in F["hair"].items():
        x = next(v for v in F["folk"].values() if h in v["hair"]); im = g.image(q["tex"]).convert("RGBA"); a = np.asarray(im).astype("f4") / 255; c = a[..., :3] ** 2.2; o = hair(c, c.mean(-1), atlas(pos(x["hair"][h]["p"]), nor(x["hair"][h]["n"]), uvs(q["uv"]), ids(q["ix"]), im.size), x["eye"][1], .5)
        print(h, g.put(q["tex"], Image.fromarray(np.dstack([np.asarray(enc(o)), np.asarray(im)[..., 3]]), "RGBA"), 80))
    g.save("assets/models/folk_c.glb")
if __name__ == "__main__":
    for k in sys.argv[1:] or ["man", "woman", "folk"]: folk() if k == "folk" else hero(k, k == "woman")
