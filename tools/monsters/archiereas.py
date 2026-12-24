# Ο Αρχιερέας: μπρούντζινη προσωπίδα με άδεια μάτια μέσα σε μια μεγάλη ραβδωτή άλω, μαύρο ράσο ως το πάτωμα, λερωμένη στολή
# από μέσα, στο στήθος το κλειδί της φυλακής αντί για σταυρό, και βαρύ σκήπτρο.
from outfit import *
from chasapis import arms_w
from thermastis import sleeves

NAME = "archiereas"
EXTRA = {"upperarm_l": [("z", 9)], "upperarm_r": [("z", -10)], "lowerarm_l": [("y", -10)], "Head": [("x", 9)]}
INFO = dict(vis=1.52, wide=0.98, rim=[0.065, 0.026, 0.14], gait=dict(pace=1.25, eyes=[0xFF7A1E, 0.037, 0.107, 0.142, 0.075], tic=[0.02, 0.5, 0.0, 2.5, 6, 0.8]))  # tic: γυρίζει το κεφάλι αργά, σαν άγαλμα


def bells(r, mat, k=1.0):
    """φαρδιά μανίκια που ανοίγουν στον καρπό και κρέμονται"""
    J = r.PJ
    for s in (1, -1):
        q_ = "_l" if s > 0 else "_r"
        A, B, D = J["upperarm" + q_], J["lowerarm" + q_], J["hand" + q_]
        n = 26
        T = [(0.62, 0.028), (0.86, 0.034), (1.02, 0.042), (1.2, 0.054), (1.4, 0.07), (1.6, 0.088), (1.78, 0.104), (1.92, 0.116)]
        G = []
        for t, off in T:
            a, b, u = (A, B, t) if t < 1 else (B, D, t - 1)
            ax = unit(lerp(unit(B - A), unit(D - B), smooth(0.75, 1.3, t)))
            f = unit(V3(0, 0, 1) - ax * ax[2])
            e = np.cross(ax, f)
            c = lerp(a, b, u) - V3(0, 0.012, 0) * smooth(1.0, 1.9, t)
            wv = 1 + 0.1 * smooth(1.1, 1.9, t) * np.sin(A2(n) * 5 + s)
            G.append(c + (f[None] * np.cos(A2(n))[:, None] * 1.1 + e[None] * np.sin(A2(n))[:, None]) * ((0.052 + off) * wv)[:, None])
        q, f, uv = grid(np.array(G), closed=True, cuts=2)
        o = mesh("bell_h", q, f, uv=uv)
        i = np.repeat(np.arange(len(T)), n)
        attr(o, "hem", (len(T) - 1 - i) * 0.045)
        attr(o, "side", np.tile(A2(n) * 0.13, len(T)))
        attr(o, "pin", np.where(i == 0, 1.0, np.where(i == 1, 0.6, 0)))
        F2, uv = faces(o), get_uv(o)
        o = baked(o, ("SUBSURF", dict(levels=2, render_levels=2)))
        hi = simulate(o, [r.armso], 26, pin=get_attr(o, "pin"), mass=0.35, stretch=20, bend=0.8, gap=0.005, quality=5)
        lo = mesh("bell", verts(hi)[: len(q)], F2, uv=uv, face=None)
        folds(hi, 0.005, (12, 8, 12), 70 + s)
        Part("bell%d" % s, lo, mat, hi=hi, w="body", cage=0.012, alpha=True, k=k)


def build():
    pose = {"upperarm_l": [("z", -60)], "upperarm_r": [("z", 58)], "lowerarm_l": [("y", -14)], "lowerarm_r": [("y", 26)], "hand_r": [("y", 16)]}
    pose.update(grip(-1))
    pose.update(grip(1, **CLAW))
    r = start({"upperarm_l": 1.04, "upperarm_r": 1.04, "neck_01": 1.0, "Head": 0.95}, pose, arm=0.95, fore=0.95, hand=1.04, sx=1.0, sz=1.02, leg=0.95)
    J = r.PJ
    ha = r.weight("upperarm", "lowerarm", "hand", *FINGERS, "thumb")
    r.armso = mesh("armso", *subset(r.P, r.F, ha[r.F].min(1) > 0.35)[:2])
    black_ = cloth("robe", srgb(0x1B191B), stain=0.12, low=0.75, fuzz=1.5)
    robem = torn(cloth("robet", srgb(0x1B191B), stain=0.12, low=0.8, fuzz=1.5), deep=0.07, seed=3, holes=0.25, fray=(0.08, 0.075, 0.07))
    capem = torn(cloth("cape", srgb(0x201D1F), stain=0.1, low=0.0, fuzz=1.6), deep=0.05, seed=13, holes=0.15, fray=(0.1, 0.09, 0.08))
    vestm = torn(cloth("stole", srgb(0xA8966F), stain=0.85, low=0.95, blood=(0.08, 0.016, 0.01), fuzz=0.9), deep=0.07, seed=8, holes=0.3, fray=(0.36, 0.3, 0.2))
    bronze = iron("bronze", (0.33, 0.205, 0.085), rust=0.12, rough=0.42, edge=0.9, pit=0.7)
    maskm = patina("mask")
    gold = iron("gold", (0.42, 0.27, 0.1), rust=0.1, rough=0.36, edge=0.8, pit=0.5)
    ironm = iron("iron", (0.2, 0.19, 0.18), rust=0.35, rough=0.42, edge=0.8)
    ropem = cloth("rope", srgb(0x6E5A3A), stain=0.2, low=0.0, fuzz=1.5)
    skinm = skin("skin", srgb(0x8E8578), dirt=0.8, blood=0.25, veins=0.9, rough=0.52, scars=0.5)
    bandm = cloth("band", srgb(0x7F7159), stain=0.7, low=0.0, fuzz=1.6)
    void = black("void")
    bootm = leather("boot", srgb(0x181311), gloss=0.5, wear=0.4, low=0.35)
    solem = leather("sole", srgb(0x120F0D), gloss=0.7, wear=0.2)
    glint = ember("glint", (1.0, 0.1, 0.02), 0.3)

    v = vest(r, black_, seams=False, top=1.52, arm=0.55, off=0.022, amp=0.012, soft=20)
    sleeves(r, black_, off=0.016, upto=1.35, amp=0.009)
    boot_pair(r, bootm, solem, fat=0.6, off=0.01, straps=(), top=0.2, amp=0.004)
    LW = legs_w(r, 1.0, 0.62, 0.8, calf=0.5)
    # στολή μπροστά, μέσα από το ανοιχτό ράσο: από τον λαιμό ως το πάτωμα
    base = skirt(r, [v], black_ if False else robem, [1.09, 1.05, 0.99, 0.91, 0.82, 0.72, 0.61, 0.5, 0.39, 0.28, 0.17, 0.07], hem=(0.29, 0.28), n=52, wave=0.03, bend=0.9, mass=0.4, frames_=36, w=LW, name="robe", cuts=4, at=0.0)
    ys = np.concatenate([np.linspace(1.47, 1.12, 8), np.linspace(1.06, 0.13, 17)])
    hf = np.interp(ys, [0.13, 1.06, 1.2, 1.47], [0.5, 0.66, 0.72, 0.62])
    pin = lambda q, t: np.maximum(smooth(1.44, 1.465, q[:, 1]), smooth(0.02, 0.0, np.abs(q[:, 1] - 1.09)) * 0.9)
    st = panel(r, [base, v], vestm, ys, hf, name="stole", cols=13, frames_=40, bend=1.6, mass=0.4, yref=0.0, tight=(1.0, 0.2), pin=pin, side=0.16, out=0.32, amp=0.005, stitch=gold, w=LW)
    # έξω ράσο, ανοιχτό μπροστά
    ov = skirt(r, [base, st, v], robem, [1.12, 1.08, 1.02, 0.94, 0.85, 0.75, 0.64, 0.53, 0.42, 0.31, 0.2, 0.09], hem=(0.4, 0.37), n=56, open_=0.42, wave=0.034, bend=1.0, mass=0.45, frames_=36, w=LW, name="over", cuts=4)
    # σκοινί στη μέση με κόμπους
    tr = bvh(v, base, st, ov)
    th = A2(40)
    rp = []
    for d in (0.0, 0.017):
        a, n = around(tr, (0, 1.09 + d, -0.02), (0, 1, 0), 40, rmax=0.5, off=0.004, soft=2)
        rp.append(sweep(a, ring(0.0088, 6), up=n, closed=True))
    fz = around(tr, (0, 1.09, -0.02), (0, 1, 0), 40, rmax=0.5, soft=2)[0][1]
    for s, L in ((1, 0.34), (-1, 0.27)):
        c = curve([(0.018 * s + 0.03, 1.095, fz[2] + 0.006), (0.03 * s + 0.03, 1.0, fz[2] + 0.035), (0.028 * s + 0.032, 1.09 - L, fz[2] + 0.05)], 9)
        rp.append(sweep(c, ring(0.0085, 6), up=(0, 0, 1)))
        rp.append(moved(trans(c[-1] - V3(0, 0.02, 0)), lathe([(0, -0.03), (0.02, -0.03), (0.011, 0.004), (0.014, 0.012), (0.011, 0.022), (0, 0.024)], 8)))
    rp.append(moved(trans((0.03, 1.098, fz[2] + 0.008)), lathe([(0, -0.02), (0.017, -0.012), (0.02, 0.0), (0.017, 0.012), (0, 0.02)], 9)))
    Part("rope", mesh("rope", *join(rp)), ropem, w=LW, k=1.0)
    # πελερίνα στους ώμους, δύο στρώσεις
    rows = [(1.56, 0.1, 0.11, -0.022), (1.548, 0.13, 0.13, -0.028), (1.54, 0.17, 0.156, -0.034), (1.533, 0.212, 0.184, -0.038), (1.526, 0.256, 0.214, -0.04), (1.52, 0.3, 0.246, -0.04), (1.514, 0.344, 0.278, -0.038), (1.508, 0.386, 0.308, -0.036)]
    cp = cowl(r, [v, st], capem, rows, n=46, frames_=36, step=0.045, wave=0.02, w=lambda P: arms_w(r, P, 0.66), name="cape", bend=0.8, k=1.0)
    bells(r, robem)
    # χέρια με επιδέσμους
    gloves(r, skinm, frm=1.62, off=0.0, amp=0.0015, keep=0.45, k=1.0)
    for s in (1, -1):
        q_ = "_l" if s > 0 else "_r"
        B, D = J["lowerarm" + q_], J["hand" + q_]
        G = limb(r.tree, B, D, 0.62, 1.02, 7, 16, 0.006, rmax=0.1)
        q, f, uv = grid(G, closed=True, flip=True)
        hh = dense(q, f, 2, "bd_h")
        t = bvh(hh)
        add = []
        for i in range(6):
            c = lerp(B, D, 0.64 + i * 0.066)
            a, d = around(t, c, unit(unit(D - B) + V3(0.1 * s, 0.05, 0.28 * (-1) ** i)), 34, rmax=0.13)
            add.append(sweep(a, flat(0.021, 0.0032), up=d, closed=True))
        Part("wrap%d" % s, mesh("wrap", q, f, uv=uv), bandm, hi=[hh, tag(add, bandm)], w="body", cage=0.012)

    head(r, maskm, bronze, gold, void, glint)
    # αλυσίδα με το κλειδί της φυλακής
    tr = bvh(cp, st, v)
    p = curve([(0.1, 1.535, 0.03), (0.088, 1.46, 0.16), (0.045, 1.36, 0.2), (0.0, 1.318, 0.22)], 40)
    p2 = p * V3(-1, 1, 1)
    chains(r, tr, [(p, 0.007), (p2, 0.007)], gold, L=0.034, W=0.022, t=0.0036, k=2.0, w="spine_03")
    a, n = drape_on([(0, 1.25, 0.35)], tr, 0.011, up=[(0, 0, 1)], reach=0.4)
    Part("key", mesh("key", *place(key(), a[0], unit(n[0] + V3(0, 0, 2)))), gold, w="spine_02", hard=45, k=1.9)
    mace(r, gold, bronze, ironm)
    drop(r.armso)
    return r


def patina(name):
    """παλιός μπρούντζος: σκούρος, πράσινος στις εσοχές, γυαλισμένος στις ακμές"""
    m = Mat(name)
    a = m.noise(9, 6, 0.62, 0.4)
    b = m.noise(46, 5, 0.65)
    col = m.mix((0.13, 0.075, 0.03), (0.36, 0.225, 0.095), m.rng(m.add(m.mul(a, 0.6), m.mul(b, 0.4)), 0.36, 0.62))
    ao = m.ao(0.03, n=12)
    g = m.mul(m.rng(ao, 0.82, 0.4), m.rng(m.noise(17, 4, seed=3), 0.3, 0.6))
    run = m.rng(m.noise(1, 4, 0.6, v=m.vec((38, 5, 38))), 0.56, 0.7)
    g = m.m_("MAXIMUM", g, m.mul(run, 0.5))
    col = m.mix(col, (0.055, 0.1, 0.075), m.mul(g, 0.75))
    e = m.mul(m.edge(0.006, 7, 6), m.rng(b, 0.25, 0.5, 0.35, 1.0))
    col = m.mix(col, (0.62, 0.42, 0.2), e)
    d = m.rng(m.noise(5, 6, 0.65, 0.6, seed=12), 0.6, 0.7)
    col = m.mix(col, (0.035, 0.012, 0.008), m.mul(d, 0.65))
    r = m.fmix(m.fmix(0.34, 0.56, m.rng(b, 0.35, 0.65)), 0.85, m.m_("MAXIMUM", m.mul(g, 0.8), m.mul(d, 0.5)))
    r = m.fmix(r, 0.26, e)
    met = m.fmix(1.0, 0.25, m.m_("MAXIMUM", g, d))
    col = m.mix((0.01, 0.008, 0.006), col, m.rng(ao, 0.15, 0.85))
    m.bump(b, 0.0011, 0.6)
    m.bump(m.voro(90), 0.0006, 0.35)
    return m.done(col, r, met)


def head(r, maskm, bronze, gold, void, glint):
    H = r.PJ["Head"]
    y0 = H[1]
    P = r.P
    hw = r.weight("Head")
    # προσωπίδα: τα χαρακτηριστικά του κεφαλιού, εξευγενισμένα, μόνο το μπροστινό μέρος
    g = np.maximum.reduce([(0.5 - hw) * 0.3, 0.012 - P[:, 2], (y0 - 0.012) - P[:, 1]])
    q, f, w = clip_mesh(P, r.F, g, r.W)
    q = relax(q, f, 2, 0.4)
    n = vnorm(q, f)
    q = q + n * 0.012
    # πιο μακρύ, πιο ήρεμο πρόσωπο, έντονη μύτη και χείλη
    c = V3(0, y0 + 0.09, 0.0)
    q = c + (q - c) * V3(1.02, 1.1, 1.06)
    q[:, 0] *= 1 - 0.3 * np.exp(-(((q[:, 1] - y0 - 0.06) / 0.03) ** 2) - (q[:, 0] / 0.024) ** 2)  # λεπτή μύτη
    hi = dense(q, f, 2, "mask_h")
    t = bvh(hi)
    hol, add, eyes = [], [], []
    for s in (1, -1):
        e = curve([(s * 0.018, y0 + 0.101, 0.3), (s * 0.036, y0 + 0.108, 0.3), (s * 0.056, y0 + 0.104, 0.3)], 16)
        a, nn = drape_on(e, t, 0.0006, up=(0, 0, 1), reach=0.3)
        hol.append(sweep(a, [(0.0058, 0), (0.003, 0.0012), (-0.003, 0.0012), (-0.0058, 0)], up=nn, scale=np.sin(np.linspace(0.12, math.pi - 0.12, 16)) + 0.12))
        l = curve([(s * 0.014, y0 + 0.112, 0.3), (s * 0.036, y0 + 0.121, 0.3), (s * 0.061, y0 + 0.113, 0.3)], 16)
        a, nn = drape_on(l, t, 0.0, up=(0, 0, 1), reach=0.3)
        add.append(sweep(a, [(0.004, 0), (0.001, 0.0016), (-0.003, 0)], up=nn))
        b = curve([(s * 0.012, y0 + 0.128, 0.3), (s * 0.038, y0 + 0.142, 0.3), (s * 0.068, y0 + 0.13, 0.3)], 16)
        a, nn = drape_on(b, t, 0.0, up=(0, 0, 1), reach=0.3)
        add.append(sweep(a, [(0.0055, 0), (0.001, 0.0026), (-0.0045, 0)], up=nn))
        a, nn = drape_on([(s * 0.037, y0 + 0.1055, 0.3)], t, 0.0022, up=[(0, 0, 1)], reach=0.3)
        eyes.append(moved(place(None, a[0], nn[0]) @ rot("x", 90), lathe([(0.0026, 0), (0, 0.001)], 8)))
    m = curve([(-0.026, y0 + 0.028, 0.3), (0, y0 + 0.0255, 0.3), (0.026, y0 + 0.028, 0.3)], 14)
    a, nn = drape_on(m, t, 0.0005, up=(0, 0, 1), reach=0.3)
    hol.append(sweep(a, [(0.0024, 0), (0, 0.001), (-0.0024, 0)], up=nn))
    # ρωγμή που κατεβαίνει από το μέτωπο
    k = np.array([(0.03, 0.215), (0.036, 0.19), (0.028, 0.172), (0.044, 0.152), (0.05, 0.128), (0.043, 0.112)])
    a, nn = drape_on(line([(x, y0 + y, 0.3) for x, y in k], 30), t, 0.0004, up=(0, 0, 1), reach=0.3)
    hol.append(sweep(a, [(0.0017, 0), (0, 0.0008), (-0.0017, 0)], up=nn, scale=np.linspace(1.4, 0.4, 30)))
    lo = thin(lowres(hi, q, f), 0.72)
    Part("mask", lo, maskm, hi=[hi, tag([x[:2] for x in hol], void), tag([x[:2] for x in add], maskm)], w="Head", cage=0.012, k=2.0, uv=85)
    # σκούφια μέσα από την άλω
    g = np.maximum((0.5 - hw) * 0.3, (y0 - 0.02) - P[:, 1])
    q, f, w = shell(r, g, off=0.006, soft=12, gap=0.003, tree=r.tree)
    Part("cap", thin(mesh("cap", q, f), 0.3), bronze, w="Head", k=0.5, uv=85)
    # ---- άλως: ραβδωτή βεντάλια γύρω από το πρόσωπο, ως τους ώμους
    cy, cz = y0 + 0.095, -0.004
    A = 2.42  # μισό άνοιγμα σε ακτίνια
    R = [(0.088, 0.052), (0.1, 0.062), (0.112, 0.058), (0.135, 0.044), (0.16, 0.026), (0.185, 0.004), (0.2, -0.012), (0.212, -0.014), (0.216, -0.028), (0.205, -0.04), (0.13, -0.03), (0.09, -0.016)]
    nr = 27
    seg = nr * 2
    th = np.linspace(-A, A, seg + 1)
    G = []
    for i, (rr, z) in enumerate(R):
        amp = 0.011 if 2 < i < 6 else 0.0
        rib = np.abs(np.sin((th + A) / (2 * A) * nr * math.pi))
        st = 1 + 0.12 * smooth(1.0, 0.0, np.abs(th))  # ψηλότερη στην κορυφή
        x = rr * np.sin(th) * (1 + 0.1 * smooth(1.5, 2.3, np.abs(th)))
        y = cy + rr * np.cos(th) * st * np.where(np.cos(th) < 0, 1.12, 1)
        G.append(np.stack([x, y, cz + z + amp * rib], 1))
    q, f, uv = grid(np.array(G), cuts=3)
    lo = mesh("halo", q, *orient_front(q, f, uv), face=None)
    # πυκνό: πραγματικές στρογγυλές ραβδώσεις και καρφιά
    n2 = nr * 12
    t2 = np.linspace(-A, A, n2 + 1)
    G2 = []
    for i, (rr, z) in enumerate(R):
        amp = 0.013 if 2 < i < 6 else 0.0
        rib = np.sqrt(np.abs(np.sin((t2 + A) / (2 * A) * nr * math.pi)))
        st = 1 + 0.12 * smooth(1.0, 0.0, np.abs(t2))
        x = rr * np.sin(t2) * (1 + 0.1 * smooth(1.5, 2.3, np.abs(t2)))
        y = cy + rr * np.cos(t2) * st * np.where(np.cos(t2) < 0, 1.12, 1)
        G2.append(np.stack([x, y, cz + z + amp * rib], 1))
    # περισσότερες σειρές ανάμεσα
    G2 = np.array(G2)
    s0 = np.arange(len(R))
    s1 = np.linspace(0, len(R) - 1, (len(R) - 1) * 5 + 1)
    G3 = np.stack([np.stack([np.interp(s1, s0, G2[:, j, k]) for k in range(3)], 1) for j in range(G2.shape[1])], 1)
    q2, f2, u2 = grid(G3)
    f2, u2 = orient_front(q2, f2, u2)
    hh = mesh("halo_h", q2, f2, face=None)
    tt = bvh(hh)
    pts = []
    for rr, m_ in ((0.106, 40), (0.206, 44)):
        for a in np.linspace(-A + 0.06, A - 0.06, m_):
            st = 1 + 0.12 * smooth(1.0, 0.0, abs(a))
            pts.append((rr * math.sin(a) * (1 + 0.1 * smooth(1.5, 2.3, abs(a))), cy + rr * math.cos(a) * st * (1.12 if math.cos(a) < 0 else 1), 0.3))
    bd = tag(spread_inst(dome(0.0052, 0.8, 8, 2), rivets(tt, np.array(pts), up=(0, 0, 1))), gold)
    Part("halo", lo, bronze, hi=[hh, bd], w="Head", cage=0.012, hard=60, k=1.35)
    # χοντρό στεφάνι γύρω-γύρω
    e = np.array([(0.213 * math.sin(a) * (1 + 0.1 * smooth(1.5, 2.3, abs(a))), cy + 0.213 * math.cos(a) * (1 + 0.12 * smooth(1.0, 0.0, abs(a))) * (1.12 if math.cos(a) < 0 else 1), cz - 0.022) for a in np.linspace(-A, A, 30)])
    c = V3(0, cy, cz - 0.022)
    Part("rim", mesh("rim", *sweep(e, ring(0.0115, 7), up=unit(e - c))), gold, w="Head", hard=70, k=1.2)
    # κάτω άκρες: μικρές μπάλες, και στην κορυφή ένα φυτίλι-λόγχη
    g = [moved(trans(p), lathe([(0, -0.02), (0.014, -0.014), (0.02, 0), (0.014, 0.014), (0, 0.02)], 10)) for p in (e[0], e[-1])]
    top = e[len(e) // 2] + V3(0, 0.006, 0)
    g.append(moved(trans((0, top[1], top[2])), lathe([(0.012, 0), (0.018, 0.008), (0.012, 0.018), (0.008, 0.024), (0.014, 0.038), (0.007, 0.056), (0, 0.086)], 9)))
    Part("knobs", mesh("knobs", *join(g)), gold, w="Head", hard=60, k=1.2)


def orient_front(P, F, U):
    """όλες οι όψεις προς +z"""
    s = 0.0
    P = np.asarray(P)
    for f in F[:: max(1, len(F) // 400)]:
        a, b, c = P[f[0]], P[f[1]], P[f[2]]
        s += np.cross(b - a, c - a)[2]
    if s >= 0:
        return F, U
    G, V, n = [], [], 0
    for f in F:
        G.append(tuple(f)[::-1])
        V.append(U[n : n + len(f)][::-1])
        n += len(f)
    return G, np.concatenate(V)


def key(k=1.0):
    """μεγάλο κλειδί φυλακής, όρθιο, κοιτά προς +z· το μάτι του πάνω στο 0,06"""
    g = []
    for x, y in ((0, 0.083), (-0.019, 0.055), (0.019, 0.055)):  # τρίφυλλο
        c = np.array([(x + 0.0175 * math.cos(a), y + 0.0175 * math.sin(a), 0) for a in A2(12)])
        g.append(sweep(c, ring(0.0046, 6), up=(0, 0, 1), closed=True))
    g.append(sweep([(0, 0.042, 0), (0, 0.03, 0), (0, -0.08, 0)], ring(0.0062, 8), up=(0, 0, 1)))
    g.append(moved(trans((0, 0.026, 0)), lathe([(0.006, -0.006), (0.0105, -0.004), (0.0105, 0.004), (0.006, 0.006)], 10)))
    for y, w in ((-0.071, 0.03), (-0.055, 0.02), (-0.041, 0.028)):
        b = box(w, 0.0095, 0.007, (w / 2, y, 0))
        g.append((b[0], b[1], np.tile([(0, 0), (0.01, 0), (0.01, 0.01), (0, 0.01)], (6, 1)) + np.repeat(np.arange(6) * 0.05, 4)[:, None] * (1, 0)))
    return join(g)


def mace(r, gold, bronze, ironm):
    M = held(r, -1, -0.42)
    P = lambda *q, s=10: moved(M, lathe_x(list(q), s))
    sh = [P((0, -0.36), (0.011, -0.35), (0.016, -0.335), (0.012, -0.32), (0.012, 0.42), (0, 0.42))]
    Part("shaft", mesh("shaft", *join(sh)), bronze, w="hand_r", hard=50)
    g = [P((0.012, -0.33), (0.021, -0.325), (0.024, -0.345), (0.017, -0.375), (0, -0.4)), P((0.0125, -0.09), (0.018, -0.085), (0.018, -0.07), (0.0125, -0.065)), P((0.0125, 0.09), (0.018, 0.095), (0.018, 0.11), (0.0125, 0.115)), P((0.0125, 0.3), (0.02, 0.306), (0.016, 0.32), (0.024, 0.335), (0.024, 0.35), (0.015, 0.362))]
    Part("collars", mesh("collars", *join(g)), gold, w="hand_r", hard=50, k=1.1)
    core = P((0.014, 0.355), (0.034, 0.37), (0.047, 0.4), (0.05, 0.43), (0.047, 0.46), (0.034, 0.49), (0.016, 0.505), (0.02, 0.515), (0.011, 0.53), (0, 0.555), s=14)
    Part("core", mesh("core", *core), bronze, w="hand_r", hard=60, k=1.2)
    fl, kn = [], []
    prof = [(0.372, 0.03), (0.392, 0.062), (0.41, 0.066), (0.428, 0.084), (0.445, 0.066), (0.468, 0.06), (0.488, 0.03)]
    for i in range(7):
        a = 2 * math.pi * i / 7
        out = [(x, y) for x, y in prof] + [(0.488, 0.012), (0.372, 0.012)]
        p = plate(out, 0.0085)
        R_ = rot("x", math.degrees(a))
        fl.append((apply(M @ R_, p[0]), p[1]))
        kn.append(moved(M @ R_ @ trans((0.428, 0.086, 0)), lathe([(0, -0.009), (0.0095, -0.004), (0.0095, 0.004), (0, 0.011)], 8)))
    Part("flange", bevel(mesh("flange", *join(fl)), 0.0018, 1, 45), gold, w="hand_r", hard=35, k=1.1, uv=60)
    Part("knob", mesh("knob", *join(kn)), gold, w="hand_r", hard=60)


def grade(B, G):
    darken(B, G, k=0.32, cold=0.2, hem=(0.5, 0.1), hands=0.55, tears=[(0.037, 1.695, 0.15)], mouth=(1.615, 0.07), metal=0.8, dye=(0.0155, 0.0066, 0.027), light=(0.125, 0.105, 0.078), only_grey=True, steel_=(1.15, 1.0, 0.6))


if __name__ == "__main__":
    run(None, build, NAME, INFO, EXTRA)
