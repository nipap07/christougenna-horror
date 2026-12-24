# Ο Θερμαστής: το κεφάλι του είναι μια μικρή σιδερένια σόμπα με πορτάκι, και μέσα της καίει κάρβουνο. Σακάκι, λερωμένη ποδιά,
# τσιμπίδα της φωτιάς στο δεξί, αλυσίδα με σιδερένια μπάλα στο αριστερό.
from outfit import *

NAME = "thermastis"
EXTRA = {"upperarm_l": [("z", 8)], "upperarm_r": [("z", -8)], "spine_02": [("x", 6)], "spine_03": [("x", 7)], "Head": [("x", 0)]}
INFO = dict(vis=1.46, wide=1.02, rim=[0.21, 0.065, 0.008], gait=dict(eyes=[0xFF5A12, 0.045, 0.16, 0.175, 0.16], tic=[0.1, 0.18, 0.12, 0.05, 0.4, 20]))  # tic: τρέμει, σαν καπάκι που βράζει


def sleeves(r, mat, off=0.026, upto=1.72, amp=0.02, frm=0.2, soft=22, seed=60, k=1.0):
    """μανίκια από τον ώμο ως πάνω από τον καρπό"""
    for s in (1, -1):
        t, a = along(r, s)
        g = np.maximum.reduce([(t - upto) * 0.2, (frm - a) * 0.3])
        q, f, w = shell(r, g, off=off, soft=soft, gap=0.007, tree=r.tree)
        hi = folds(dense(q, f, 2, "sl_h"), amp, (7, 11, 7), seed + s)
        Part("sleeve%d" % s, lowres(hi, q, f), mat, hi=hi, w=w, cage=0.02, uv=84, k=k)


def build():
    pose = {"upperarm_l": [("z", -62)], "upperarm_r": [("z", 62)], "lowerarm_l": [("y", -12)], "lowerarm_r": [("y", 14)], "hand_r": [("y", -14)], "hand_l": [("y", 6)]}
    pose.update(grip(-1))
    pose.update(grip(1))
    r = start({"upperarm_l": 1.13, "upperarm_r": 1.13, "neck_01": 0.95, "Head": 0.9, "thigh_l": 1.1, "thigh_r": 1.1}, pose, arm=1.1, fore=1.08, hand=1.12, sx=1.1, sz=1.16, belly=0.03, neck=1.2, leg=1.08)
    J = r.PJ
    coatm = cloth("coat", srgb(0x2C2A28), stain=0.2, low=0.4, fuzz=1.5)
    shirtm = coatm
    apronm = torn(cloth("apron", srgb(0x8A7A62), stain=0.75, low=0.9, blood=(0.05, 0.016, 0.01), fuzz=1.0), deep=0.075, seed=3, holes=0.5, fray=(0.3, 0.25, 0.18))
    strapm = leather("strap", srgb(0x2A1C14), gloss=0.42, wear=0.8, cracks=0.5, edge=0.7)
    glovem = leather("glove", srgb(0x2A1F18), gloss=0.46, wear=0.6, grain=0.8, stain=0.2, edge=0.3)
    bootm = leather("boot", srgb(0x1F1814), gloss=0.45, wear=0.7, low=0.35, edge=0.4)
    solem = leather("sole", srgb(0x15110E), gloss=0.7, wear=0.2, edge=0.3)
    trousm = cloth("trous", srgb(0x24211F), stain=0.15, low=0.7, fuzz=1.3)
    ironm = iron("iron", (0.13, 0.12, 0.112), rust=0.62, rough=0.52, edge=0.8)
    stovem = iron("stove", (0.1, 0.094, 0.09), rust=0.5, rough=0.55, edge=0.95, pit=1.6)
    chainm = iron("chain", (0.2, 0.19, 0.18), rust=0.45, rough=0.42, edge=0.6)
    firem = coals("fire", 0.75)

    # σακάκι: κορμός και μανίκια, από κάτω παλτό ως το γόνατο
    v = vest(r, coatm, seams=False, top=1.52, arm=0.55, off=0.03, amp=0.018, soft=24, fr=(6, 9, 6))
    sleeves(r, shirtm)
    trousers(r, trousm)
    boot_pair(r, bootm, solem, strapm, ironm, fat=1.2, straps=((0.27, -0.07, (0, 1, 0)), (0.12, -0.05, (0, 1, -0.75))))
    coat = torn(cloth("coatd", srgb(0x2A2826), stain=0.2, low=0.8, fuzz=1.5), deep=0.07, seed=12, holes=0.3, fray=(0.09, 0.08, 0.07))
    sk = skirt(r, [v], coat, [1.1, 1.06, 1.01, 0.95, 0.88, 0.8, 0.72, 0.64, 0.56, 0.49], hem=(0.3, 0.27), bend=1.5, mass=0.4, tight=(1.05, 0.48), frames_=32)
    # ποδιά με στήθος: στενή πάνω, αγκαλιάζει τη μέση
    ys = np.concatenate([np.linspace(1.43, 1.12, 7), np.linspace(1.07, 0.36, 13)])
    hf = np.interp(ys, [0.36, 1.07, 1.12, 1.2, 1.43], [1.02, 1.12, 1.02, 0.86, 0.74])
    pin = lambda q, t: np.maximum(smooth(1.40, 1.425, q[:, 1]) * (np.abs(t) > 0.5), smooth(0.02, 0.0, np.abs(q[:, 1] - 1.095)) * 0.9)
    tb = panel(r, [sk, v], apronm, ys, hf, name="apron", cols=17, frames_=40, bend=2.0, mass=0.45, stitch=strapm, yref=0.0, tight=(1.02, 0.4), pin=pin, side=0.34, out=0.36, amp=0.006)
    belt(r, [sk, tb, v], strapm, ironm, y=1.095, h=0.05, buckle_=(0.055, 0.066, 0.01), studs=0, thick=0.009)
    # λουριά της ποδιάς ως τον γιακά
    tr = bvh(v, tb)
    st = []
    for s in (1, -1):
        a, n = drape_on(line([(s * 0.118, 1.415, 0.16), (s * 0.115, 1.48, 0.1), (s * 0.1, 1.54, 0.02), (s * 0.075, 1.56, -0.06)], 14), tr, 0.004)
        st.append(sweep(a, flat(0.03, 0.006), up=n, bottom=False))
    Part("strap", mesh("strap", *join(st)), strapm, w="body", hard=50)
    # γιακάς σηκωμένος
    th = A2(28)
    rows = [(1.545, 0.125, 0.13, -0.012), (1.54, 0.122, 0.126, -0.014), (1.525, 0.13, 0.136, -0.018), (1.505, 0.15, 0.146, -0.024), (1.48, 0.185, 0.16, -0.028)]
    q, f, uv = grid([np.stack([a * np.sin(th), np.full(28, y) - 0.035 * np.maximum(0, np.cos(th)) ** 2, c + b * np.cos(th)], 1) for y, a, b, c in rows], closed=True, cuts=2)
    q = clear(q, bvh(v), 0.012)
    hi = folds(dense(q, f, 2, "col_h"), 0.007, (9, 9, 9), 50)
    Part("collar", lowres(hi, q, f, uv), coatm, hi=hi, w=neck_w(r, 1.5, 1.62), cage=0.015)

    stove(r, stovem, ironm, firem)
    bracers(r, glovem, strapm, ironm, a=0.55, straps=(0.66, 0.86), tree=None, off=0.02)
    gloves(r, glovem)
    tongs(r, ironm)
    ball(r, chainm, ironm)
    return r


def stove(r, m, trim, fire):
    """σόμπα με στρογγυλεμένες γωνίες, πορτάκι με σχάρα που φέγγει, δύο τρύπες αέρα για μάτια, μπουρί με καπέλο"""
    W, D, y0, y1 = 0.128, 0.132, 1.555, 1.845
    zc = -0.005
    n = 4

    def sq(w, d, y, c=0.03):
        """τετράγωνο με σπασμένες γωνίες"""
        p = [(w - c, d), (w, d - c), (w, -d + c), (w - c, -d), (-w + c, -d), (-w, -d + c), (-w, d - c), (-w + c, d)]
        return [(x, y, zc + z) for x, z in p]

    rows = [sq(W - 0.02, D - 0.02, y0 - 0.004), sq(W + 0.012, D + 0.012, y0), sq(W + 0.012, D + 0.012, y0 + 0.022), sq(W, D, y0 + 0.03), sq(W, D, y1 - 0.03), sq(W + 0.012, D + 0.012, y1 - 0.022), sq(W + 0.012, D + 0.012, y1), sq(W - 0.012, D - 0.012, y1 + 0.016), sq(W - 0.05, D - 0.05, y1 + 0.03, 0.02)]
    q, f, uv = grid(rows, closed=True, cuts=4)
    k = len(rows)
    f = list(f) + [tuple(range(8))[::-1], tuple((k - 1) * 8 + i for i in range(8))]
    lo = bevel(mesh("stove", q, f), 0.004, 1, 30)
    hi = baked(mesh("stove_h", q, f), ("BEVEL", dict(width=0.005, segments=3, limit_method="ANGLE", angle_limit=math.radians(30))))
    t = bvh(hi)
    # καρφιά γύρω στις πλάκες, χυτό ανάγλυφο στα πλάγια
    H, riv = [hi], []
    for y in (y0 + 0.045, y1 - 0.045):
        for x in np.linspace(-0.085, 0.085, 5):
            riv += [((x, y, -0.5), (0, 0, -1))]
        for z in np.linspace(-0.085, 0.085, 5):
            riv += [((0.5, y, zc + z), (1, 0, 0)), ((-0.5, y, zc + z), (-1, 0, 0))]
    for y in np.linspace(y0 + 0.08, y1 - 0.08, 4):
        for z in (-0.095, 0.095):
            riv += [((0.5, y, zc + z), (1, 0, 0)), ((-0.5, y, zc + z), (-1, 0, 0))]
    A = np.array([p for p, _ in riv]) * np.array([0.4, 1, 0.4])
    U = np.array([u for _, u in riv], float)
    for i, u in enumerate(U):
        if u[0]:
            A[i, 0], A[i, 2] = u[0] * 0.13, riv[i][0][2]
        else:
            A[i, 0], A[i, 2] = riv[i][0][0], -0.13
    H.append(tag(spread_inst(dome(0.0075, 0.6), rivets(t, A, up=U)), m))
    for sx in (1, -1):
        c = []
        for rr in (0.05, 0.03):
            p = np.array([(sx * 0.13, 1.7 + rr * math.cos(a) * 1.25, zc + rr * math.sin(a)) for a in A2(40)])
            a, nn = drape_on(p, t, 0.0, up=(sx, 0, 0), reach=0.1)
            c.append(sweep(a, flat(0.008, 0.004), up=nn, closed=True))
        for i in range(6):
            aa = i * math.pi / 3
            p = np.array([(sx * 0.13, 1.7 + rr * math.cos(aa) * 1.25, zc + rr * math.sin(aa)) for rr in np.linspace(0.004, 0.05, 6)])
            a, nn = drape_on(p, t, 0.0, up=(sx, 0, 0), reach=0.1)
            c.append(sweep(a, flat(0.006, 0.003), up=nn))
        H.append(tag(c, m))
    Part("stove", lo, m, hi=H, w="Head", cage=0.012, hard=35, k=1.45, uv=60)
    # πορτάκι: πλάκα με άνοιγμα-στόμα (κάθετες σχισμές) και δύο στρογγυλές τρύπες
    zf = zc + D
    dw, dy0, dy1 = 0.094, 1.592, 1.812
    out = [(-dw, dy0 + 0.02), (-dw + 0.02, dy0), (dw - 0.02, dy0), (dw, dy0 + 0.02), (dw, dy1 - 0.05)] + [(dw * math.cos(a), dy1 - 0.05 + 0.05 * math.sin(a)) for a in np.linspace(0.25, math.pi - 0.25, 8)] + [(-dw, dy1 - 0.05)]
    holes = [[(s * 0.016, 1.725), (s * 0.04, 1.727), (s * 0.068, 1.752), (s * 0.072, 1.764), (s * 0.046, 1.75), (s * 0.02, 1.737)][:: s] for s in (-1, 1)]
    for i, x in enumerate(np.linspace(-0.068, 0.068, 9)):
        up, dn = (0.03, 0.02, 0.026, 0.034, 0.016, 0.03, 0.024, 0.036, 0.026)[i], (0.018, 0.03, 0.036, 0.028, 0.04, 0.03, 0.038, 0.026, 0.016)[i]
        holes.append([(x - 0.0042, 1.652 - dn), (x + 0.0042, 1.652 - dn + 0.004), (x + 0.0052, 1.652 + up - 0.005), (x - 0.0035, 1.652 + up)])
    d = plate(out, 0.013, holes)
    d = (d[0] + V3(0, 0, zf + 0.012), d[1])
    Part("door", bevel(mesh("door", *d), 0.0022, 1, 50), m, w="Head", hard=35, k=1.8, uv=60)
    g = [sweep([(-0.03, 1.602, zf + 0.02), (0.0, 1.598, zf + 0.03), (0.03, 1.602, zf + 0.02)], ring(0.005, 6), up=(0, 0, 1))]
    for y in (1.63, 1.77):  # μεντεσέδες
        g.append(moved(trans((-dw - 0.006, y - 0.018, zf + 0.012)), lathe([(0, 0), (0.0085, 0), (0.0085, 0.036), (0, 0.036)], 8)))
    g.append(sweep([(dw - 0.018, 1.7, zf + 0.02), (dw + 0.006, 1.7, zf + 0.026), (dw + 0.024, 1.694, zf + 0.02)], flat(0.016, 0.007), up=(0, 0, 1)))  # μάνταλο
    Part("latch", mesh("latch", *join(g)), trim, w="Head", hard=40, k=1.4)
    # κάρβουνα πίσω από τις τρύπες
    p = [(-0.078, 1.61), (0.078, 1.61), (0.078, 1.77), (-0.078, 1.77)]
    Part("fire", mesh("fire", [(x, y, zf + 0.002) for x, y in p], [(0, 1, 2, 3)], [(0, 0), (0.05, 0), (0.05, 0.05), (0, 0.05)], face=None), fire, w="Head")
    # μπουρί λοξά πίσω
    c = V3(-0.045, y1 + 0.012, -0.05)
    pipe = [(0.052, 0), (0.054, 0.012), (0.04, 0.02), (0.039, 0.075), (0.044, 0.078), (0.044, 0.09), (0.039, 0.093), (0.038, 0.128)]
    Part("pipe", mesh("pipe", *moved(trans(c) @ rot("x", -9) @ rot("z", 7), lathe(pipe, 14))), m, w="Head", hard=40, k=1.2)
    cap = [(0.0, 0.157), (0.058, 0.142), (0.06, 0.147), (0.02, 0.176), (0.0, 0.181)]
    g = [lathe(cap, 14)] + [sweep([(0.038 * math.sin(a), 0.12, 0.038 * math.cos(a)), (0.046 * math.sin(a), 0.15, 0.046 * math.cos(a))], flat(0.01, 0.003), up=(math.sin(a), 0.01, math.cos(a))) for a in (0.5, 2.6, 4.7)]
    Part("hat", mesh("hat", *moved(trans(c) @ rot("x", -9) @ rot("z", 7), join(g))), m, w="Head", hard=40, k=1.2)
    # σιδερένιο κολάρο που τη δένει στους ώμους
    th = A2(24)
    L = np.array([(0.118 * math.sin(a), 1.548, zc - 0.004 + 0.122 * math.cos(a)) for a in th])
    Part("ringn", mesh("ringn", *sweep(L, flat(0.034, 0.012), up=np.stack([np.sin(th), 0 * th, np.cos(th)], 1), closed=True)), trim, w="Head", hard=40)


def tongs(r, m):
    """τσιμπίδα της φωτιάς: δύο μπράτσα με άρθρωση και καμπύλες δαγκάνες"""
    M = held(r, -1, 0.42)
    g = []
    for s in (1, -1):
        a = curve([(-0.12, s * 0.02, 0), (0.0, s * 0.006, 0), (0.16, s * 0.012, s * 0.004), (0.24, 0, s * 0.006), (0.33, -s * 0.045, s * 0.006), (0.43, -s * 0.062, s * 0.005), (0.51, -s * 0.03, s * 0.004), (0.535, -s * 0.004, s * 0.004)], 17)
        g.append(sweep(a, [(0.011, -0.0055), (0.011, 0.0055), (-0.011, 0.0055), (-0.011, -0.0055)], up=(0, 0, 1), scale=np.interp(np.arange(17), [0, 5, 9, 16], [0.9, 0.95, 1.25, 0.8])))
        for x, y in ((0.47, -0.056), (0.505, -0.034)):  # δόντια
            g.append(moved(trans((x, s * y, s * 0.005)) @ rot("z", 0 if s < 0 else 180), lathe([(0.008, 0), (0, 0.026)], 5)))
    g.append(moved(trans((0.24, 0, -0.016)) @ rot("x", 90), lathe([(0, 0), (0.017, 0), (0.017, 0.032), (0, 0.032)], 10)))
    Part("tongs", mesh("tongs", *moved(M, join(g))), m, w="hand_r", hard=40, k=1.2)


def ball(r, chainm, m):
    """αλυσίδα από το αριστερό χέρι ως τη γάμπα, με αγκαθωτή μπάλα"""
    c = held(r, 1)[:3, 3]
    top, bot = c + V3(0, 0.0, 0.0), V3(c[0] + 0.02, 0.36, c[2] + 0.01)
    L = line([top + V3(-0.01, 0.0, 0.05), top + V3(0.0, 0.0, 0.0), top + V3(0.004, -0.03, -0.05), top + V3(0.008, -0.1, -0.045), bot], 60)
    M = chain(L, 0.058, 0.038, 0.0066, up=(1, 0, 0))
    # η αλυσίδα κρέμεται: ακολουθεί το χέρι, και κάτω λίγο το πόδι
    Part("chain", mesh("lk", *link(0.058, 0.038, 0.0066, 8, 4)), chainm, inst=M, w="hand_l", k=1.6)
    R, b = 0.062, bot - V3(0, 0.075, 0)
    q = [moved(trans(b), lathe([(0, -R)] + [(R * math.cos(a), R * math.sin(a)) for a in np.linspace(-1.2, 1.2, 7)] + [(0, R)], 14)), moved(trans(b + V3(0, R - 0.004, 0)), lathe([(0.016, 0), (0.016, 0.014), (0.008, 0.02), (0, 0.022)], 8))]
    Part("ball", mesh("ball", *join(q)), m, w="hand_l", hard=60, k=1.3)
    D = []
    g = (1 + 5 ** 0.5) / 2
    for v in [(0, s1, s2 * g) for s1 in (1, -1) for s2 in (1, -1)] + [(s1, s2 * g, 0) for s1 in (1, -1) for s2 in (1, -1)] + [(s2 * g, 0, s1) for s1 in (1, -1) for s2 in (1, -1)]:
        n = unit(v)
        if n[1] > 0.8:
            continue
        D.append(place(None, b + n * (R - 0.004), n, up=(0.1, 0.9, 0.3)))
    sp = lathe([(0.015, 0), (0.012, 0.008), (0, 0.044)], 6)
    Part("spk", mesh("spk", sp[0][:, [0, 2, 1]], sp[1], sp[2]), m, inst=D, w="hand_l", hard=50, k=1.5)


def grade(B, G):
    darken(B, G, k=0.33, hem=(0.6, 0.2), hands=0.44, glow=1.5, metal=0.9, dye=(0.0075, 0.0070, 0.0075), light=(0.021, 0.0175, 0.016), steel_=(1.7, 0.75, 0.38))


if __name__ == "__main__":
    run(None, build, NAME, INFO, EXTRA)
