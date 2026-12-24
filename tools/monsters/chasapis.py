# Ο Χασάπης: μάσκα από λινάτσα ραμμένη με σπάγκο και δεμένη με σκοινί στον λαιμό, χοντρή ποδιά γεμάτη παλιούς λεκέδες, γάντζος.
from outfit import *
from thermastis import sleeves

NAME = "chasapis"
EXTRA = {"upperarm_l": [("z", 12)], "upperarm_r": [("z", -12)], "spine_02": [("x", 7)], "spine_03": [("x", 8)], "Head": [("z", 13)]}  # κεφάλι γερμένο στο πλάι
INFO = dict(vis=1.42, wide=1.08, rim=[0.10, 0.066, 0.02], gait=dict(eyes=[0xFFD9A0, 0.037, 0.096, 0.125, 0.05], tic=[0.15, 0.3, 0.75, 0.5, 2.2, 14]))


def build():
    pose = {"upperarm_l": [("z", -58)], "upperarm_r": [("z", 58)], "lowerarm_l": [("y", -16)], "lowerarm_r": [("y", 16)], "hand_r": [("y", -10)]}
    pose.update(grip(-1))
    pose.update(grip(1, **RELAX))
    r = start({"upperarm_l": 1.12, "upperarm_r": 1.12, "neck_01": 0.9, "Head": 0.84, "thigh_l": 1.16, "thigh_r": 1.16}, pose, arm=1.2, fore=1.18, hand=1.14, sx=1.14, sz=1.24, belly=0.085, neck=1.45, leg=1.14, head=1.03)
    J = r.PJ
    knit = cloth("shirt", srgb(0x5A5046), stain=0.45, low=0.3, fuzz=1.8)
    apronm = torn(cloth("apron", srgb(0x9C8A6C), stain=1.0, low=0.85, blood=(0.095, 0.012, 0.008), fuzz=0.9), deep=0.085, seed=6, holes=0.45, fray=(0.4, 0.32, 0.22))
    sack = cloth("sack", srgb(0xA68E68), stain=0.35, low=0.0, blood=(0.07, 0.014, 0.009), fuzz=2.2)
    sackt = torn(cloth("sackt", srgb(0x9A835F), stain=0.45, low=0.0, blood=(0.07, 0.014, 0.009), fuzz=2.0), deep=0.05, seed=4, freq=1.4, holes=0.3, fray=(0.4, 0.33, 0.22))
    cape = torn(cloth("cape", srgb(0x463C33), stain=0.3, low=0.0, fuzz=1.8), deep=0.06, seed=9, freq=1.2, holes=0.4, fray=(0.16, 0.13, 0.1))
    strapm = leather("strap", srgb(0x33231A), gloss=0.44, wear=0.8, cracks=0.5, edge=0.6)
    glovem = leather("glove", srgb(0x221A16), gloss=0.42, wear=0.5, grain=0.8, stain=0.6, edge=0.25)
    bootm = leather("boot", srgb(0x211914), gloss=0.42, wear=0.6, low=0.35, edge=0.4, stain=0.3)
    solem = leather("sole", srgb(0x15110E), gloss=0.7, wear=0.2, edge=0.3)
    trousm = cloth("trous", srgb(0x27231F), stain=0.3, low=0.7, fuzz=1.3)
    ironm = iron("iron", (0.16, 0.15, 0.14), rust=0.5, rough=0.45, edge=0.8)
    hookm = iron("hook", (0.3, 0.29, 0.28), rust=0.25, rough=0.32, edge=0.8, blood=0.5, pit=0.6)
    ropem = cloth("rope", srgb(0x8A7452), stain=0.2, low=0.0, fuzz=1.5)
    thread = cloth("thread", srgb(0x2A2018), stain=0.0, low=0.0)
    void = black("void")
    glint = ember("glint", (0.5, 0.12, 0.05), 0.12)
    woodm = wood("wood", (0.075, 0.038, 0.02))

    v = vest(r, knit, seams=False, top=1.52, arm=0.55, off=0.028, amp=0.018, soft=24, fr=(6, 9, 6))
    sleeves(r, knit, off=0.028, upto=1.5, amp=0.022)
    trousers(r, trousm)
    boot_pair(r, bootm, solem, strapm, ironm, fat=1.3, straps=((0.28, -0.07, (0, 1, 0)), (0.115, -0.05, (0, 1, -0.75))))
    under = torn(cloth("under", srgb(0x3E3730), stain=0.35, low=0.8, fuzz=1.6), deep=0.09, seed=14, holes=0.3, fray=(0.14, 0.12, 0.09))
    sk = skirt(r, [v], under, [1.08, 1.045, 1.0, 0.94, 0.87, 0.79, 0.71, 0.63, 0.55, 0.47], hem=(0.33, 0.31), bend=1.2, mass=0.4, tight=(1.03, 0.46), frames_=32, n=52)
    # ποδιά με στήθος
    ys = np.concatenate([np.linspace(1.41, 1.12, 7), np.linspace(1.065, 0.33, 14)])
    hf = np.interp(ys, [0.33, 1.065, 1.12, 1.2, 1.41], [1.12, 1.2, 1.12, 0.95, 0.72])
    pin = lambda q, t: np.maximum(smooth(1.38, 1.405, q[:, 1]) * (np.abs(t) > 0.5), smooth(0.02, 0.0, np.abs(q[:, 1] - 1.09)) * 0.9)
    tb = panel(r, [sk, v], apronm, ys, hf, name="apron", cols=19, frames_=44, bend=1.6, mass=0.42, stitch=thread, yref=0.0, tight=(1.0, 0.36), pin=pin, side=0.4, out=0.39, amp=0.006, k=1.1)
    belt(r, [sk, tb, v], strapm, ironm, y=1.09, h=0.032, buckle_=None, studs=0, thick=0.008)
    tr = bvh(v, tb)
    st = []
    for s in (1, -1):
        a, n = drape_on(line([(s * 0.125, 1.395, 0.18), (s * 0.12, 1.47, 0.12), (s * 0.1, 1.54, 0.02), (s * 0.07, 1.555, -0.07)], 14), tr, 0.004)
        st.append(sweep(a, flat(0.028, 0.006), up=n, bottom=False))
    Part("strap", mesh("strap", *join(st)), strapm, w="body", hard=50)

    # κάπα από χοντρό ύφασμα στους ώμους
    cp = cowl(r, [v, tb], cape, [(1.572, 0.115, 0.122, -0.014), (1.56, 0.135, 0.136, -0.018), (1.55, 0.17, 0.158, -0.024), (1.545, 0.205, 0.18, -0.03), (1.54, 0.24, 0.2, -0.034), (1.535, 0.275, 0.222, -0.036), (1.53, 0.31, 0.245, -0.036), (1.525, 0.345, 0.268, -0.034)], n=40, frames_=34, step=0.035, wave=0.016, w=lambda P: arms_w(r, P))

    # ---- μάσκα: λινάτσα πάνω στο κεφάλι
    H = J["Head"]
    q, f, w = shell(r, np.maximum(0.12 - r.weight("Head", "neck"), H[1] - 0.1 - r.P[:, 1]), off=0.013, soft=20, gap=0.005, tree=r.tree)
    hi = folds(dense(q, f, 2, "sack_h"), 0.011, (13, 11, 13), 14)
    t = bvh(hi)
    add, thr, hol = [], [], []
    y0 = H[1]
    seams = [curve([(0.012, y0 + 0.235, 0.0), (0.016, y0 + 0.2, 0.3), (0.012, y0 + 0.15, 0.3), (0.006, y0 + 0.13, 0.3)], 70), curve([(-0.085, y0 + 0.15, 0.2), (-0.05, y0 + 0.178, 0.3), (0.02, y0 + 0.172, 0.3)], 50)]
    for i, c in enumerate(seams):
        a, n = drape_on(c, t, 0.0, up=(0, 0.25, 1) if i < 2 else (0.7, 0, 1), reach=0.3)
        add.append(sweep(a, [(0.006, 0), (0.002, 0.005), (-0.002, 0.005), (-0.006, 0)], up=n))
        thr.append(stitches(a, n, 0.015, 0.023, 0.0022, lean=0.92 - 0.1 * i, lift=0.006))
    # στόμα: μια γραμμή κλεισμένη με μεγάλες βελονιές
    c = curve([(-0.045, y0 + 0.028, 0.3), (-0.015, y0 + 0.02, 0.3), (0.02, y0 + 0.022, 0.3), (0.048, y0 + 0.034, 0.3)], 40)
    a, n = drape_on(c, t, 0.0004, up=(0, 0, 1), reach=0.3)
    hol.append(sweep(a, [(0.0065, 0), (0.003, 0.0014), (-0.003, 0.0014), (-0.0065, 0)], up=n, scale=np.sin(np.linspace(0.15, math.pi - 0.15, 40)) + 0.15))
    thr.append(stitches(a, n, 0.0125, 0.034, 0.0021, lean=0.97, lift=0.004))
    eyes = []
    for s in (1, -1):
        a, n = drape_on([(s * 0.037, y0 + 0.096, 0.3)], t, 0.0005, up=[(0, 0, 1)], reach=0.3)
        nn = unit(n[0] + V3(0, 0, 0.6))
        pts = np.array([(s * 0.037 + (0.0225 + 0.003 * math.sin(3 * u + s)) * math.cos(u), y0 + 0.096 + (0.0225 + 0.003 * math.cos(2 * u)) * math.sin(u), 0.3) for u in A2(28)])
        p, m = drape_on(pts, t, 0.0, up=(0, 0, 1), reach=0.3)
        add.append(sweep(p, [(0.0034, 0), (0.001, 0.0034), (-0.001, 0.0034), (-0.0034, 0)], up=m, closed=True))
        c0 = p.mean(0)
        fan = np.concatenate([[c0 + nn * 0.004], p + m * 0.003])
        hol.append((fan, [(0, i + 1, (i + 1) % 28 + 1) for i in range(28)], None))
        eyes.append(place(lathe([(0, 0), (0.0042, 0.0006), (0, 0.0022)], 8), c0 + nn * 0.002 + V3(0, 0.001, 0), nn) if False else moved(place(None, c0 + nn * 0.0055, nn) @ rot("x", 90), lathe([(0.0032, 0), (0, 0.0014)], 10)))
        for u in (0.4, 1.5, 2.9, 4.3, 5.3):
            d = V3(math.cos(u + 0.2), math.sin(u + 0.2), 0)
            q0 = V3(s * 0.037, y0 + 0.096, 0.3)
            pp, mm = drape_on([q0 + d * 0.02, q0 + d * 0.036], t, 0.0, up=(0, 0, 1), reach=0.3)
            thr.append(sweep([pp[0] + mm[0] * 0.004, (pp[0] + pp[1]) / 2 + mm[0] * 0.0055, pp[1] - mm[1] * 0.0005], ring(0.0017, 6), up=mm[0])[:2] + (None,))
    Part("mask", thin(lowres(hi, q, f), 0.5), sack, hi=[hi, tag([x[:2] + (None,) for x in add], sack), tag([x[:2] + (None,) for x in thr], thread), tag([x[:2] for x in hol], void)], w="Head", cage=0.013, k=1.7, uv=80)
    Part("eyes", mesh("eyes", *join(eyes)), glint, w="Head")
    # το κάτω μέρος του σακιού, δεμένο με σκοινί
    fr = cowl(r, [v, cp], sackt, [(y0 + 0.012, 0.112, 0.124, -0.012), (y0 - 0.004, 0.112, 0.124, -0.013), (y0 - 0.012, 0.13, 0.138, -0.016), (y0 - 0.018, 0.152, 0.156, -0.019), (y0 - 0.022, 0.176, 0.174, -0.022), (y0 - 0.026, 0.2, 0.192, -0.024)], n=34, frames_=22, name="frill", wave=0.02, step=0.026, mass=0.25, bend=0.8, k=1.1, w=neck_w(r, H[1] - 0.07, H[1]), amp=0.006, seed=31)
    th = A2(30)
    L = np.array([(0.116 * math.sin(a), y0 + 0.006 + 0.004 * math.sin(2 * a), -0.012 + 0.129 * math.cos(a)) for a in th])
    up = np.stack([np.sin(th), 0 * th, np.cos(th)], 1)
    rp = []
    for d in (0.0, 0.0135):
        rp.append(sweep(L + V3(0, d - 0.006, 0) + up * 0.004, ring(0.0072, 6), up=up, closed=True))
    for s in (1, -1):
        rp.append(sweep(curve([(s * 0.01, y0 + 0.004, 0.125), (s * 0.017, y0 - 0.02, 0.17), (s * 0.022, y0 - 0.07, 0.2), (s * 0.03, y0 - 0.13, 0.205)], 8), ring(0.0062, 5), up=(0, 0, 1)))
    Part("rope", mesh("rope", *join(rp)), ropem, w=neck_w(r, H[1] - 0.07, H[1] - 0.01), k=1.2)

    bracers(r, glovem, strapm, ironm, a=0.42, straps=(0.52, 0.72, 0.9), off=0.012)
    gloves(r, glovem)
    # ---- γάντζος
    M = held(r, -1, 0.75)
    path = curve([(0.05, 0, 0), (0.16, 0, 0), (0.29, 0.0, 0), (0.38, 0.018, 0), (0.43, 0.075, 0), (0.4, 0.14, 0), (0.325, 0.152, 0), (0.268, 0.112, 0), (0.262, 0.078, 0)], 26)
    Part("hook", mesh("hook", *moved(M, sweep(path, ring(0.0088, 7), up=(0, 0, 1), scale=np.interp(np.arange(26), [0, 18, 25], [1, 1, 0.12])))), hookm, w="hand_r", hard=60, k=1.5)
    g = [moved(M, sweep([(0.012, -0.0, z) for z in (-0.062, -0.05, 0, 0.05, 0.062)], ring(0.0155, 9, 1.0), up=(0, 1, 0), scale=[0.75, 1, 1.05, 1, 0.75]))] if False else [moved(M, sweep([(x, 0, 0) for x in (-0.075, -0.066, -0.03, 0.02, 0.055, 0.066)], ring(0.0165, 10), up=(0, 1, 0), scale=[0.8, 1.05, 0.95, 1.0, 1.08, 0.85]))]
    Part("grip", mesh("grip", *join(g)), woodm, w="hand_r", hard=60)
    Part("gripr", mesh("gripr", *join([moved(M @ trans((x, 0, 0)), lathe_x([(0.0185, 0), (0.0195, 0.003), (0.0195, 0.01), (0.0185, 0.013)], 10)) for x in (0.054, -0.076)])), ironm, w="hand_r", hard=40)
    return r


def arms_w(r, P, k=0.62):
    """βάρη για κάπα: οι ώμοι ακολουθούν τα χέρια"""
    W = np.zeros((len(P), len(r.names)))
    x, y = P[:, 0], P[:, 1]
    a = smooth(0.12, 0.3, np.abs(x)) * smooth(1.56, 1.42, y) * k
    n = smooth(1.52, 1.6, y) * smooth(0.16, 0.11, np.abs(x))
    W[:, r.ix["upperarm_l"]] = a * (x > 0)
    W[:, r.ix["upperarm_r"]] = a * (x <= 0)
    W[:, r.ix["Head"]] = n * (1 - a)
    W[:, r.ix["spine_03"]] = (1 - a) * (1 - n)
    return W


def grade(B, G):
    darken(B, G, k=0.36, cold=0.0, hem=(0.45, 0.2), hands=0.42, tears=[(0.037, 1.667, 0.13)], mouth=(1.6, 0.16), metal=0.6, dye=(0.021, 0.0148, 0.0068), split=0.09)


if __name__ == "__main__":
    run(None, build, NAME, INFO, EXTRA)
