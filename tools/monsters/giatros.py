# Ο Γιατρός: ψηλός και λιγνός, βαθιά κουκούλα, δερμάτινη μάσκα με μακρύ ράμφος και γυάλινα μάτια, παλτό ως τον αστράγαλο,
# σταυρωτή ζώνη με φιαλίδια, παλιά γυάλινη σύριγγα που φέγγει αρρωστημένα.
from outfit import *
from chasapis import arms_w
from thermastis import sleeves

NAME = "giatros"
EXTRA = {"upperarm_l": [("z", 6)], "upperarm_r": [("z", -6)], "spine_02": [("x", 6)], "spine_03": [("x", 10)], "neck_01": [("x", 6)], "Head": [("x", 0)]}
INFO = dict(vis=1.4, wide=0.96, rim=[0.014, 0.10, 0.05], gait=dict(pace=1.2, eyes=[0x7CFFA0, 0.043, 0.108, 0.14, 0.12], tic=[0.12, 0.75, 0.6, 0.35, 1.5, 26]))  # tic: απότομα, σαν πουλί


def build():
    pose = {"upperarm_l": [("z", -64)], "upperarm_r": [("z", 64)], "lowerarm_l": [("y", -10)], "lowerarm_r": [("y", 12)], "hand_r": [("y", -6)]}
    pose.update(grip(-1))
    pose.update(grip(1, **CLAW))
    r = start({"upperarm_l": 0.98, "upperarm_r": 0.98, "neck_01": 1.05, "index_02_l": 1.15, "middle_02_l": 1.15, "ring_02_l": 1.15, "pinky_02_l": 1.15}, pose, arm=0.86, fore=0.86, hand=1.0, sx=0.94, sz=0.94, leg=0.9)
    J = r.PJ
    coatm = cloth("coat", srgb(0x211F20), stain=0.15, low=0.4, fuzz=1.5)
    tailm = torn(leather("tail", srgb(0x1E1B1B), gloss=0.55, wear=0.45, stain=0.2, low=0.85, cracks=0.8), deep=0.1, seed=7, holes=0.35, fray=(0.06, 0.055, 0.05))
    robem = torn(cloth("robe", srgb(0x2B2726), stain=0.3, low=0.9, fuzz=1.6), deep=0.08, seed=17, holes=0.4, fray=(0.1, 0.09, 0.08))
    capem = torn(cloth("cape", srgb(0x1D1B1C), stain=0.15, low=0.0, fuzz=1.5), deep=0.1, seed=11, holes=0.4, fray=(0.08, 0.075, 0.07))
    hoodm = cloth("hood", srgb(0x1C1A1B), stain=0.12, low=0.0, fuzz=1.6)
    strapm = leather("strap", srgb(0x30211A), gloss=0.42, wear=0.8, cracks=0.5, edge=0.7)
    beakm = leather("beak", srgb(0x4A3A2B), gloss=0.42, wear=0.8, grain=1.0, cracks=0.9, stain=0.3, edge=0.5)
    glovem = leather("glove", srgb(0x1B1716), gloss=0.4, wear=0.45, grain=0.8, stain=0.35, edge=0.3)
    bootm = leather("boot", srgb(0x1C1715), gloss=0.42, wear=0.6, low=0.35, edge=0.4)
    solem = leather("sole", srgb(0x15110E), gloss=0.7, wear=0.2, edge=0.3)
    brass = iron("brass", (0.36, 0.24, 0.1), rust=0.2, rough=0.38, edge=0.7, pit=0.5)
    ironm = iron("iron", (0.2, 0.19, 0.18), rust=0.35, rough=0.42, edge=0.8)
    lens = ember("lens", (0.16, 0.5, 0.26), 0.17)
    vialm = ember("vial", (0.05, 0.26, 0.08), 0.2)
    thread = cloth("thread", srgb(0x15110E), stain=0.0, low=0.0)

    v = vest(r, coatm, seams=False, top=1.53, arm=0.55, off=0.022, amp=0.012, soft=20)
    sleeves(r, coatm, off=0.026, upto=1.8, amp=0.016)
    boot_pair(r, bootm, solem, strapm, ironm, fat=0.7, off=0.012, straps=((0.28, -0.07, (0, 1, 0)), (0.2, -0.07, (0, 1, 0)), (0.11, -0.05, (0, 1, -0.75))))
    LW = legs_w(r, 1.02, 0.7, 0.86, calf=0.5)
    # μέσα ράσο, έξω δερμάτινο παλτό ανοιχτό μπροστά
    rb = skirt(r, [v], robem, [1.08, 1.04, 0.98, 0.9, 0.81, 0.72, 0.62, 0.52, 0.42, 0.33, 0.26], hem=(0.24, 0.23), n=44, wave=0.022, bend=0.7, mass=0.35, frames_=32, w=LW, name="robe", k=0.8)
    tl = skirt(r, [v, rb], tailm, [1.1, 1.06, 1.0, 0.92, 0.83, 0.73, 0.63, 0.53, 0.43, 0.33, 0.24, 0.16], hem=(0.33, 0.33), n=56, open_=0.24, wave=0.03, bend=2.0, mass=0.5, frames_=36, w=LW, name="tail", cuts=4)
    bl = belt(r, [v, tl, rb], strapm, brass, y=1.075, h=0.055, buckle_=(0.06, 0.072, 0.01), studs=18, thick=0.01)
    # κάπα με σκισμένη άκρη, δύο στρώσεις
    rows = [(1.55, 0.112, 0.118, -0.03), (1.54, 0.14, 0.138, -0.034), (1.532, 0.18, 0.16, -0.038), (1.526, 0.22, 0.186, -0.042), (1.52, 0.262, 0.214, -0.044), (1.514, 0.305, 0.244, -0.044), (1.508, 0.348, 0.275, -0.042), (1.502, 0.392, 0.306, -0.04), (1.496, 0.436, 0.338, -0.038)]
    cp = cowl(r, [v], capem, rows, n=46, frames_=36, step=0.045, wave=0.02, w=lambda P: arms_w(r, P, 0.66), name="cape", bend=0.6, k=1.0)
    # λουρί σταυρωτά με φιαλίδια και θήκες
    tr = bvh(v, cp, bl)
    p = line([(0.16, 1.5, 0.05), (0.13, 1.42, 0.16), (0, 1.27, 0.2), (-0.13, 1.12, 0.16), (-0.17, 1.075, 0.08)], 26)
    a, n = drape_on(p, tr, 0.004)
    sl = [sweep(a, flat(0.036, 0.006), up=n, bottom=False)]
    p = line([(0.16, 1.5, -0.1), (0.1, 1.38, -0.22), (-0.05, 1.22, -0.2), (-0.17, 1.075, -0.08)], 20)
    a2, n2 = drape_on(p, tr, 0.004)
    sl.append(sweep(a2, flat(0.036, 0.006), up=n2, bottom=False))
    Part("sling", mesh("sling", *join(sl)), strapm, w="body", hard=50)
    B, G = [], []
    d = unit(a[14] - a[10])
    for i in (8, 10, 12, 14, 16):
        q = a[i] + n[i] * 0.017
        m = np.eye(4)
        y = unit(np.cross(n[i], d))
        y = y if y[1] > 0 else -y
        m[:3, 1], m[:3, 2], m[:3, 0], m[:3, 3] = y, n[i], np.cross(y, n[i]), q - y * 0.028
        G.append(moved(m, lathe([(0, 0), (0.0095, 0.002), (0.0095, 0.038), (0.005, 0.045)], 9)))
        B.append(moved(m, lathe([(0.006, 0.044), (0.0068, 0.046), (0.0068, 0.056), (0, 0.057)], 9)))
        B.append(moved(m, lathe([(0.0104, 0.012), (0.0112, 0.013), (0.0112, 0.021), (0.0104, 0.022)], 9)))
    Part("vials", mesh("vials", *join(G)), vialm, w="spine_02", k=1.2)
    Part("corks", mesh("corks", *join(B)), strapm, w="spine_02", k=1.0)
    a, n = drape_on([(-0.13, 1.03, 0.25), (0.15, 1.02, 0.22)], bvh(tl, bl, rb), 0.002, up=[(-0.35, 0, 1), (0.5, 0, 1)], reach=0.4)
    P = []
    for q, u in zip(a, n):
        x = box(0.075, 0.085, 0.036, (0, -0.012, 0.018))
        y = box(0.081, 0.036, 0.042, (0, 0.018, 0.019))
        P += [place((x[0], x[1]), q, unit(u * V3(1, 0, 1))), place((y[0], y[1]), q, unit(u * V3(1, 0, 1)))]
    Part("pouch", bevel(mesh("pouch", *join(P)), 0.006, 1), strapm, w="pelvis", hard=45)

    # ---- κουκούλα ανοιχτή μπροστά
    H = J["Head"]
    dy = H[1] - 1.6
    R = [(1.955, 0.014, 0.022, -0.115, 0), (1.93, 0.05, 0.06, -0.088, 0), (1.895, 0.09, 0.108, -0.05, 0), (1.85, 0.12, 0.15, -0.012, 0.3), (1.79, 0.134, 0.18, 0.006, 0.52), (1.72, 0.139, 0.178, 0.004, 0.62), (1.65, 0.138, 0.168, 0.0, 0.62), (1.585, 0.142, 0.16, -0.006, 0.5), (1.53, 0.165, 0.165, -0.014, 0.3)]
    n = 45
    G = []
    for y, x, z, c, o in R:
        th = np.linspace(o + 0.02, 2 * math.pi - o - 0.02, n)
        wv = 0.006 * np.sin(th * 5 + y * 20) * smooth(1.95, 1.8, y)
        G.append(np.stack([(x + wv) * np.sin(th), np.full(n, y + dy) - 0.02 * np.cos(th / 2) * 0, c + (z + wv) * np.cos(th)], 1))
    q, f, uv = grid(G, cuts=3)
    hi = folds(dense(q, f, 2, "hood_h"), 0.011, (8, 12, 8), 41)
    hh = verts(hi)
    lo = mesh("hood", hh[: len(q)], f, uv=uv)
    t = bvh(hi)
    edge = [G[i][0] for i in range(3, len(R))][::-1] + [G[i][-1] for i in range(3, len(R))]
    e = curve(np.array(edge), 44)
    ue = unit(np.c_[e[:, 0] * 0.5, 0 * e[:, 0], np.full(len(e), 1.0)])
    Part("hood", lo, hoodm, hi=hi, w=neck_w(r, H[1] - 0.09, H[1] + 0.0), cage=0.016, k=1.1)
    Part("hem", mesh("hem", *sweep(e, ring(0.0095, 6), up=ue)), hoodm, w=neck_w(r, H[1] - 0.09, H[1]), hard=70, k=0.9)

    beak(r, beakm, strapm, brass, lens, thread)
    bracers(r, glovem, strapm, ironm, a=0.5, straps=(0.6, 0.76, 0.92), off=0.016)
    gloves(r, glovem, off=0.003)
    # νύχια στο ελεύθερο χέρι
    C = []
    for fn in FINGERS + ["thumb"]:
        a, b = J["%s_03_l" % fn], J["%s_04_leaf_l" % fn]
        d = unit(b - a)
        C.append(sweep([b - d * 0.012, b + d * 0.012, b + d * 0.034 + V3(-0.004, 0, 0)], ring(0.0068, 6), up=(0, 0, 1), scale=[1, 0.72, 0.05]))
    Part("claws", mesh("claws", *join(C)), ironm, w="body", hard=60)
    syringe(r, brass, vialm, ironm)
    return r


def beak(r, m, strapm, brass, lens, thread):
    J = r.PJ
    H = J["Head"]
    y0 = H[1]
    # πρόσωπο: δέρμα κολλητό στο κεφάλι
    q, f, w = shell(r, np.maximum(0.55 - r.weight("Head"), H[1] - 0.035 - r.P[:, 1]), off=0.008, soft=10, gap=0.004, tree=r.tree)
    hf = folds(dense(q, f, 1, "face_h"), 0.004, (16, 12, 16), 12)
    # ράμφος: ελλειπτικές τομές πάνω σε καμπύλη που γέρνει προς τα κάτω
    ax = curve([(0, y0 + 0.068, 0.05), (0, y0 + 0.066, 0.1), (0, y0 + 0.052, 0.165), (0, y0 + 0.022, 0.235), (0, y0 - 0.022, 0.295), (0, y0 - 0.062, 0.33)], 13)
    rx = np.interp(np.linspace(0, 1, 13), [0, 0.15, 0.4, 0.7, 0.92, 1], [0.062, 0.05, 0.0345, 0.021, 0.0095, 0.002])
    ry = np.interp(np.linspace(0, 1, 13), [0, 0.15, 0.4, 0.7, 0.92, 1], [0.07, 0.058, 0.04, 0.0245, 0.0115, 0.002])
    T = unit(np.gradient(ax, axis=0))
    G = []
    n = 16
    for c, t, a, b in zip(ax, T, rx, ry):
        up = unit(V3(0, 1, 0) - t * t[1])
        G.append([c + V3(1, 0, 0) * a * math.sin(u) + up * b * math.cos(u) * (1.0 if math.cos(u) > 0 else 0.82) for u in A2(n)])
    q2, f2, uv2 = grid(np.array(G), closed=True, cuts=2)
    hb = folds(dense(q2, f2, 2, "beak_h"), 0.0035, (22, 22, 9), 6)
    tb = bvh(hb)
    add = []
    top = np.array([g[0] for g in G])
    a, nn = drape_on(curve(top[:12], 60), tb, 0.0, up=(0, 1, 0.3), reach=0.05)
    add.append(sweep(a, flat(0.013, 0.003), up=nn)[:2] + (None,))
    b = np.cross(unit(np.gradient(a, axis=0)), nn) * 0.0062
    st = [stitches(a + b, nn, 0.011, 0.012, 0.0014, lean=0.8, lift=0.0036), stitches(a - b, nn, 0.011, 0.012, 0.0014, lean=-0.8, lift=0.0036)]
    for s in (1, -1):
        side = np.array([g[4 if s > 0 else 12] - V3(0, 0.004, 0) for g in G])[1:12]
        a, nn = drape_on(curve(side, 60), tb, 0.0, up=(s, 0, 0.2), reach=0.05)
        add.append(sweep(a, flat(0.007, 0.0022), up=nn)[:2] + (None,))
        st.append(stitches(a, nn, 0.011, 0.014, 0.0013, lean=0.9, lift=0.003))
    Part("beak", lowres(hb, q2, f2, uv2), m, hi=[hb, tag(add, m), tag([x[:2] + (None,) for x in st], thread)], w="Head", cage=0.009, k=1.8)
    tf = bvh(hf)
    add = []
    for y, th0 in ((y0 + 0.145, 0.0), (y0 + 0.03, 0.0)):
        a, d = around(tf, (0, y, -0.01), (0, 1, 0), 40, rmax=0.2)
        add.append(sweep(a, flat(0.018, 0.004), up=d, closed=True))
    Part("face", thin(lowres(hf, q, f), 0.35), m, hi=[hf, tag(add, strapm)], w="Head", cage=0.012, k=1.3, uv=80)
    # γυάλινα μάτια σε μπρούντζινα στεφάνια
    tt = bvh(hf, hb)
    rim, gl = [], []
    for s in (1, -1):
        a, nn = drape_on([(s * 0.041, y0 + 0.108, 0.3)], tt, 0.0, up=[(0, 0, 1)], reach=0.3)
        z = unit(V3(s * 0.42, 0.06, 1))
        M = place(None, a[0] + z * 0.004, z) @ rot("x", 90)
        rim.append(moved(M, lathe([(0.0225, -0.02), (0.0265, -0.016), (0.0275, 0.006), (0.0255, 0.011), (0.0215, 0.011), (0.0195, 0.006)], 16)))
        for u in A2(6):
            rim.append(moved(M @ trans((0.0238 * math.cos(u), 0.0105, 0.0238 * math.sin(u))), dome(0.0024, 0.8, 6, 2)))
        gl.append(moved(M, lathe([(0.0205, 0.006), (0.014, 0.0095), (0, 0.0112)], 14)))
    Part("rims", mesh("rims", *join(rim)), brass, w="Head", hard=45, k=1.7)
    Part("lens", mesh("lens", *join(gl)), lens, w="Head", k=1.6)


def syringe(r, brass, glass, ironm):
    M = held(r, -1, 0.35)
    P = lambda *q, s=12: moved(M, lathe_x(list(q), s))
    Part("syg", mesh("syg", *P((0.0, 0.052), (0.0195, 0.052), (0.0195, 0.215), (0.0, 0.215))), glass, w="hand_r", k=1.2, hard=50)
    g = [P((0.0, 0.04), (0.025, 0.04), (0.025, 0.056), (0.0205, 0.058)), P((0.0205, 0.205), (0.0245, 0.207), (0.0245, 0.225), (0.012, 0.236), (0.006, 0.25), (0.005, 0.27), (0, 0.27))]
    for a in (0.6, 2.7, 4.8):
        y, z = 0.0212 * math.cos(a), 0.0212 * math.sin(a)
        g.append(moved(M, sweep([(0.05, y, z), (0.215, y, z)], ring(0.0024, 5), up=(0, 0, 1))))
    g.append(P((0.0, -0.09), (0.0075, -0.09), (0.0075, 0.045), (0.0, 0.045), s=8))
    c = np.array([(-0.108, 0.02 * math.cos(a), 0.02 * math.sin(a)) for a in A2(14)])
    g.append(moved(M, sweep(c, ring(0.0042, 6), up=(1, 0, 0), closed=True)))
    Part("sybr", mesh("sybr", *join(g)), brass, w="hand_r", hard=40, k=1.2)
    Part("needle", mesh("needle", *moved(M, sweep([(0.265, 0, 0), (0.33, 0, 0), (0.4, 0.0, 0)], ring(0.0026, 5), up=(0, 0, 1), scale=[1.2, 1, 0.3]))), ironm, w="hand_r")


def grade(B, G):
    darken(B, G, k=0.5, hem=(0.5, 0.1), hands=0.5, tears=[(0.041, 1.70, 0.1)], glow=1.5, metal=0.8, dye=(0.0062, 0.0165, 0.0125), light=(0.21, 0.20, 0.145), split=0.05, steel_=(0.8, 1.0, 0.7))


if __name__ == "__main__":
    run(None, build, NAME, INFO, EXTRA)
