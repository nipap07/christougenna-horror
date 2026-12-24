# Το Πλάσμα: πετσί και κόκαλο, χέρια ως το πάτωμα με μακριά νύχια, καρφιά στο κρανίο, στόμα σκισμένο, κουρέλια στη μέση.
from outfit import *

NAME = "plasma"
EXTRA = {"spine_01": [("x", 15)], "spine_02": [("x", 15)], "spine_03": [("x", 12)], "neck_01": [("x", -40)], "Head": [("x", -62)]}
INFO = dict(vis=1.42, wide=1.0, rim=[0.055, 0.085, 0.13], gait=dict(idle="Crouch_Idle_Loop", walk="Crouch_Fwd_Loop", jog="Crouch_Fwd_Loop", pace=0.95, run=9, max=2.9, crawl=True, eyes=[0xFFE2A0, 0.043, 0.1, 0.135, 0.1], tic=[0.35, 0.8, 1.1, 0.07, 1.8, 22]))  # crawl: στα τέσσερα (js/02e-monsters.js)


def build():
    pose = {"upperarm_l": [("z", -62)], "upperarm_r": [("z", 62)]}
    pose.update(grip(-1, **CLAW))
    pose.update(grip(1, **CLAW))
    prop = {"neck_01": 1.05, "Head": 1.25}
    for q in "lr":
        prop.update({"lowerarm_" + q: 1.3, "hand_" + q: 1.38, "upperarm_" + q: 1.05})
        for f in FINGERS + ["thumb"]:
            prop.update({"%s_01_%s" % (f, q): 1.25, "%s_02_%s" % (f, q): 1.75, "%s_03_%s" % (f, q): 1.85, "%s_04_leaf_%s" % (f, q): 1.7})
    r = start(prop, pose, arm=0.62, fore=0.62, hand=0.95, sx=0.9, sz=0.86, neck=0.72, leg=0.66, head=1.04)
    P, F, J = r.P, r.F, r.PJ
    # στεγνό σώμα: μέση ρουφηγμένη, πλευρά, σπονδυλική στήλη, κλείδες
    N = vnorm(P, F)
    y = P[:, 1]
    tw = np.clip(r.weight("spine", "pelvis", "clavicle") * 1.2, 0, 1)
    P = P.copy()
    hol = np.exp(-(((y - 1.13) / 0.085) ** 2)) * tw
    P[:, 0] *= 1 - 0.24 * hol
    P[:, 2] += (-0.03 - P[:, 2]) * 0.34 * hol * (P[:, 2] > 0)
    # πρόσωπο: βαθιές κόγχες, ρουφηγμένα μάγουλα, στόμα ανοιχτό προς τα κάτω
    H = J["Head"]
    hd = r.weight("Head")
    rel = P - H
    bl = lambda c, s: np.exp(-(((rel - np.array(c)) / np.array(s)) ** 2).sum(1)) * hd
    for s in (1, -1):
        P -= N * (0.02 * bl((s * 0.036, 0.1, 0.09), (0.018, 0.014, 0.05)))[:, None]
        P -= N * (0.02 * bl((s * 0.055, 0.045, 0.06), (0.02, 0.026, 0.04)))[:, None]
        P += N * (0.008 * bl((s * 0.06, 0.082, 0.07), (0.018, 0.01, 0.04)))[:, None]
    P[:, 1] -= 0.045 * hd * smooth(0.035, -0.03, rel[:, 1]) * smooth(0.0, 0.07, rel[:, 2])
    P[:, 2] -= 0.02 * bl((0, 0.075, 0.12), (0.014, 0.02, 0.03))  # φαγωμένη μύτη
    P[:, 2] -= 0.032 * bl((0, 0.012, 0.1), (0.027, 0.026, 0.05))
    r.P = P

    skinm = skin("skin", srgb(0x9C9283), dirt=0.75, blood=0.4, veins=0.55, src=HERE + "/src/T_Superhero_Male_Normal.jpg", muscle=1.9, rough=0.46, scars=0.8)
    ragm = torn(cloth("rag", srgb(0x25211F), stain=0.35, low=0.6, fuzz=1.7), deep=0.2, seed=4, freq=1.3, holes=0.9, fray=(0.09, 0.08, 0.07))
    scarf = torn(cloth("scarf", srgb(0x2C2523), stain=0.35, low=0.0, fuzz=1.7), deep=0.1, seed=6, freq=1.5, holes=0.8, fray=(0.1, 0.085, 0.07))
    bandm = cloth("band", srgb(0x4A4036), stain=0.7, low=0.4, fuzz=1.6)
    ironm = iron("iron", (0.2, 0.18, 0.16), rust=0.55, rough=0.45, edge=0.8)
    nailm = leather("claw", srgb(0x4A3C2C), gloss=0.34, wear=0.5, grain=0.4, cracks=0.4)
    toothm = leather("tooth", srgb(0x9A8862), gloss=0.36, wear=0.3, grain=0.3, cracks=0.3, stain=0.5)
    mouthm = black("mouth", 0.006, 0.4)
    eyem = ember("eye", (0.62, 0.55, 0.36), 0.16)

    # σώμα ολόκληρο, με το ανάγλυφο των πλευρών και της ράχης στο πυκνό
    legs = r.weight("thigh", "calf", "foot", "ball")
    o = mesh("body", P, F, face=None)
    o.data.uv_layers.new(name="src").data.foreach_set("uv", (r.FUV * (1, -1) + (0, 1)).astype(np.float32).ravel())
    hi = baked(o, ("SUBSURF", dict(levels=2, render_levels=2)))
    p, n = verts(hi), norms(hi)
    side = smooth(0.02, 0.07, np.abs(p[:, 0])) * smooth(0.235, 0.19, np.abs(p[:, 0]))
    arch = p[:, 1] + 0.32 * np.abs(p[:, 0]) * np.where(p[:, 2] > 0, 1, -0.6)
    rib = np.sin(arch * 2 * math.pi / 0.043)
    ribm = side * smooth(1.13, 1.19, p[:, 1]) * smooth(1.42, 1.37, p[:, 1]) * smooth(0.2, 0.15, np.abs(p[:, 0]))
    sp = np.maximum(0, np.sin(p[:, 1] * 2 * math.pi / 0.046)) * np.exp(-((p[:, 0] / 0.014) ** 2)) * (p[:, 2] < -0.04) * smooth(0.96, 1.02, p[:, 1]) * smooth(1.56, 1.5, p[:, 1])
    p = p + n * (0.0065 * rib * ribm + 0.017 * sp)[:, None]
    set_verts(hi, p)
    ten = np.clip(1 - 0 * p[:, 0], 0, 1)
    folds(hi, 0.0035, (26, 9, 26), 7)
    lo = mesh("body", verts(hi)[: len(P)], F, face=None)
    t = bvh(hi)

    # στόμα: σκοτεινή σχισμή, δόντια, κλωστές
    y0 = H[1]
    ring_ = [(0.0, 0.04), (0.017, 0.033), (0.026, 0.014), (0.023, -0.018), (0.011, -0.043), (0, -0.049), (-0.011, -0.043), (-0.023, -0.018), (-0.026, 0.014), (-0.017, 0.033)]
    c = curve([(x, y0 + yy, 0.3) for x, yy in ring_], 30, closed=True)
    a, nn = drape_on(c, t, 0.0008, up=(0, 0, 1), reach=0.35)
    cen, cn = drape_on([(0, y0, 0.3)], t, 0.0008, up=[(0, 0, 1)], reach=0.35)
    midr = drape_on(np.array([lerp(V3(0, y0, 0.3), q, 0.5) for q in c]), t, 0.0008, up=(0, 0, 1), reach=0.35)[0]
    V = np.concatenate([cen, midr, a])
    fan = [(0, i + 1, (i + 1) % 30 + 1) for i in range(30)] + [(i + 1, i + 31, (i + 1) % 30 + 31, (i + 1) % 30 + 1) for i in range(30)]
    H_ = [hi, tag((V, fan), mouthm)]
    lip = sweep(a, [(0.004, 0), (0.001, 0.004), (-0.004, 0)], up=nn, closed=True)
    H_.append(tag(lip[:2], skinm))
    Part("body", thin(lo, 0.62) if False else lo, skinm, hi=H_, w=r.W, cage=0.011, uv=78)
    T = []
    for up in (1, -1):
        for x in np.linspace(-0.017, 0.017, 6):
            yy = (0.034 - abs(x) * 0.45) if up > 0 else (-0.039 + abs(x) * 0.7)
            q, m = drape_on([(x, y0 + yy, 0.3)], t, -0.001, up=[(0, 0, 1)], reach=0.35)
            L = (0.021 if abs(x) > 0.008 else 0.015) * (0.8 + 0.4 * abs(math.sin(x * 900)))
            T.append(sweep([q[0], q[0] + V3(0, -up * L * 0.5, 0.004), q[0] + V3(0, -up * L, 0.001)], ring(0.0036, 5), up=(0, 0, 1), scale=[1, 0.8, 0.08]))
    Part("teeth", mesh("teeth", *join(T)), toothm, w="Head", k=1.4, hard=60)
    E = []
    for s in (1, -1):
        a, nn = drape_on([(s * 0.036, y0 + 0.099, 0.3)], t, 0.003, up=[(0, 0, 1)], reach=0.35)
        E.append(moved(place(None, a[0], nn[0]) @ rot("x", 90), lathe([(0.0062, 0), (0.004, 0.002), (0, 0.0028)], 10)))
    Part("eyes", mesh("eyes", *join(E)), eyem, w="Head")
    # νύχια
    C = []
    for q in "lr":
        for fn in FINGERS + ["thumb"]:
            a, b = J["%s_03_%s" % (fn, q)], J["%s_04_leaf_%s" % (fn, q)]
            d = unit(b - a)
            inw = V3(-0.022 if q == "l" else 0.022, 0, 0)
            C.append(sweep([b - d * 0.012, b + d * 0.018, b + d * 0.05 + inw * 0.4, b + d * 0.08 + inw], ring(0.0082, 6), up=(0, 0, 1), scale=[1, 0.85, 0.5, 0.04]))
    Part("claws", mesh("claws", *join(C)), nailm, w="body", hard=70, k=1.1)
    # σιδερένιο στεφάνι και καρφιά στο κρανίο
    a, d = around(t, (0, y0 + 0.158, -0.012), (0, 1, -0.12), 30, rmax=0.25, off=0.001)
    Part("crown", mesh("crown", *sweep(a, flat(0.017, 0.005), up=d, closed=True)), ironm, w="Head", hard=45, k=1.2)
    M = []
    rnd = np.random.RandomState(5)
    for el, m in ((0.16, 11), (0.62, 8), (1.05, 5), (1.5, 1)):
        for i in range(m):
            u = 2 * math.pi * (i + 0.5 * (m % 2) + rnd.rand() * 0.3) / m
            v = unit(V3(math.cos(el) * math.sin(u), math.sin(el), math.cos(el) * math.cos(u)))
            c0 = V3(0, y0 + 0.128, -0.012)
            h = t.ray_cast(Vector(c0 + v * 0.3), Vector(-v), 0.3)
            if h[0] is None:
                continue
            M.append(place(None, np.array(h[0]) - v * 0.006, unit(v + (rnd.rand(3) - 0.5) * 0.35), up=(0.2, 0.9, 0.3), k=0.8 + rnd.rand() * 0.5))
    nl = lathe([(0.003, 0), (0.0026, 0.042), (0.0075, 0.043), (0.0068, 0.0465), (0, 0.047)], 6)
    Part("nails", mesh("nail", nl[0][:, [0, 2, 1]], nl[1], nl[2]), ironm, inst=M, w="Head", hard=45, k=1.8)
    # κουρέλια
    v = mesh("bodys", *shell(r, torso_f(r, top=1.4, low=0.9, arm=0.4), off=0.004, soft=3, gap=0.003, tree=r.tree)[:2])
    v.hide_render = True
    sk = skirt(r, [v], ragm, [1.0, 0.965, 0.92, 0.86, 0.79, 0.72, 0.65, 0.58, 0.51, 0.44], hem=(0.25, 0.23), n=44, wave=0.03, bend=0.4, mass=0.3, frames_=34, tight=(0.97, 0.45), w=legs_w(r, 0.93, 0.68, 0.92), name="rag", y0=0.985)
    belt(r, [v, sk], bandm, ironm, y=0.992, h=0.034, buckle_=None, studs=0, thick=0.008, w="pelvis")
    cowl(r, [v], scarf, [(1.55, 0.066, 0.07, -0.03), (1.535, 0.085, 0.085, -0.035), (1.525, 0.115, 0.105, -0.04), (1.52, 0.148, 0.13, -0.045), (1.515, 0.184, 0.155, -0.048), (1.51, 0.22, 0.182, -0.05)], n=34, frames_=28, step=0.035, name="scarf", wave=0.02, w="spine_03")
    for s in (1, -1):
        q_ = "_l" if s > 0 else "_r"
        add = []
        for A, B, t0, k_, rm in ((J["lowerarm" + q_], J["hand" + q_], 0.72, 5, 0.1), (J["calf" + q_], J["foot" + q_], 0.62, 6, 0.12)):
            for i in range(k_):
                c = lerp(A, B, t0 + i * 0.05)
                a, d = around(t, c, unit(unit(B - A) + V3(0.1, 0.05, 0.3 * (-1) ** i)), 18, rmax=rm, off=0.0005)
                add.append(sweep(a, flat(0.026, 0.004), up=d, closed=True, bottom=False))
        Part("wrap%d" % s, mesh("wrap", *join(add)), bandm, w="body", hard=70, k=0.8)
    drop(v)
    return r


def grade(B, G):
    """μετά το ψήσιμο: στάχτη στο δέρμα, και πίσσα που ανεβαίνει από τα νύχια και τα πόδια και τρέχει από τα μάτια και το στόμα"""
    P = G["posed"]
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    n = fbm(P * (1, 0.35, 1), 14, 4, 3) * 0.32 + fbm(P, 45, 2, 5) * 0.12
    arm = smooth(0.36, 0.56, x + n * 0.35)
    leg = smooth(0.62, 0.2, y + n * 0.5) * (x < 0.3)
    top = y.max()
    head = smooth(top - 0.42, top - 0.3, y) * (x < 0.14)
    face = head * smooth(0.03, 0.09, z) * smooth(top - 0.1, top - 0.17, y + n * 0.06) * (0.8 + n)
    back = 0.55 * smooth(-0.02, -0.12, z) * smooth(-0.1, 0.25, n)
    tar = paint(G, np.clip(np.maximum.reduce([arm, leg, face, back]) + 0.25 * n, 0, 1), B["col"].shape[0])[..., None]
    c, o = B["col"], B["orm"]
    eye = o[..., 0:1] > 0.06
    g = c[..., :3].mean(2, keepdims=True)
    ash = (g * 0.6 + c[..., :3] * 0.4) * np.array([0.24, 0.255, 0.29], np.float32)
    col = ash * (1 - tar) + (0.006 + 0.05 * ash) * tar
    c[..., :3] = np.where(eye, np.array([0.95, 0.86, 0.6], np.float32), col)
    rough = o[..., 1:2] * (1 - tar) + np.maximum(0.27, o[..., 1:2] * 0.5) * tar  # η πίσσα γυαλίζει υγρή
    o[..., 1:2] = np.where(o[..., 1:2] > 0.12, rough, o[..., 1:2])
    o[..., 0:1] = np.where(eye, 0.75, 0)


if __name__ == "__main__":
    run(None, build, NAME, INFO, EXTRA)
