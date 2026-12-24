# Ο Δήμιος: τεράστιος, γυμνά χέρια, κράνος-κλουβί με καρφιά και λουκέτο, αλυσίδες σταυρωτά, δερμάτινη φούστα, μπαλτάς.
from outfit import *

NAME = "demios"
EXTRA = {"upperarm_l": [("z", 9)], "upperarm_r": [("z", -9)], "spine_02": [("x", 6)], "spine_03": [("x", 8)], "Head": [("x", 2)]}  # χέρια ανοιχτά, ώμοι σκυφτοί
INFO = dict(vis=1.48, wide=1.03, weapon=808, rim=[0.15, 0.014, 0.008], gait=dict(eyes=[0xFF2A08, 0.036, 0.096, 0.125, 0.1], tic=[0.08, 0.22, 0.12, 0.9, 2.6, 5]))  # weapon: τα τελευταία τρίγωνα, ο μπαλτάς


def build():
    pose = {"upperarm_l": [("z", -61)], "upperarm_r": [("z", 61)], "lowerarm_l": [("y", -14)], "lowerarm_r": [("y", 14)], "hand_r": [("y", -20)]}
    pose.update(grip(-1))
    pose.update(grip(1, **RELAX))
    r = start({"upperarm_l": 1.2, "upperarm_r": 1.2, "neck_01": 0.92, "Head": 0.8, "thigh_l": 1.12, "thigh_r": 1.12}, pose, arm=1.3, fore=1.28, hand=1.16, sx=1.12, sz=1.2, belly=0.03, neck=1.4, leg=1.12)
    J = r.PJ
    vestm = leather("vest", srgb(0x3A2A22), gloss=0.46, wear=0.55, stain=0.5, cracks=0.7, edge=0.35)
    skirtm = torn(leather("skirt", srgb(0x33261F), gloss=0.5, wear=0.5, stain=0.45, low=0.75, cracks=0.8), deep=0.11, holes=0.4, seed=2, fray=(0.09, 0.06, 0.045))
    apronm = torn(leather("tab", srgb(0x46301F), gloss=0.44, wear=0.7, stain=0.75, low=0.6, cracks=0.9, edge=0.3), deep=0.08, seed=5, holes=0.3, fray=(0.12, 0.08, 0.055))
    strapm = leather("strap", srgb(0x2A1C14), gloss=0.42, wear=0.8, cracks=0.5, edge=0.7)
    glovem = leather("glove", srgb(0x261C17), gloss=0.42, wear=0.5, grain=0.8, stain=0.45, edge=0.25)
    bootm = leather("boot", srgb(0x241A14), gloss=0.45, wear=0.7, low=0.35, edge=0.4)
    solem = leather("sole", srgb(0x15110E), gloss=0.7, wear=0.2, edge=0.3)
    trousm = cloth("trous", srgb(0x2B2724), stain=0.25, low=0.6, fuzz=1.3)
    coifm = torn(cloth("coif", srgb(0x211C1A), stain=0.25, low=0.0, fuzz=1.2), deep=0.045, seed=8, freq=1.3, fray=(0.05, 0.043, 0.038))
    ironm = iron("iron", (0.15, 0.135, 0.12), rust=0.58, rough=0.5, edge=0.75)
    chainm = iron("chain", (0.24, 0.23, 0.22), rust=0.3, rough=0.38, edge=0.6)
    bladem = steel("blade", stain=0.5, rust=0.35)
    skinm = skin("skin", srgb(0xB48C74), dirt=0.7, blood=0.6, veins=0.7, src=HERE + "/src/T_Superhero_Male_Normal.jpg", muscle=1.5)
    woodm = wood("wood", (0.075, 0.038, 0.02))
    eyem = ember("eye", (1.0, 0.07, 0.012), 0.5)
    hoodm = leather("mask", srgb(0x1A1310), gloss=0.5, wear=0.3)

    bare_arms(r, skinm)
    v = vest(r, vestm, strapm)
    trousers(r, trousm)
    boot_pair(r, bootm, solem, strapm, ironm, fat=1.2)
    sk = skirt(r, [v], skirtm, [1.09, 1.055, 1.01, 0.95, 0.88, 0.8, 0.72, 0.64, 0.56, 0.48, 0.41, 0.34, 0.28])
    tb = panel(r, [sk, v], apronm, np.linspace(1.085, 0.33, 14), 0.86, stitch=strapm)
    belt(r, [sk, tb, v], strapm, ironm)
    vt = bvh(v)
    P = []
    for s in (1, -1):
        P.append((line([(s * 0.155, 1.53, -0.03), (s * 0.15, 1.45, 0.12), (0, 1.27, 0.2), (-s * 0.165, 1.1, 0.16)], 90), 0.011 if s > 0 else 0.021))
        P.append((line([(s * 0.155, 1.53, -0.03), (s * 0.15, 1.42, -0.2), (0, 1.27, -0.2), (-s * 0.165, 1.1, -0.16)], 90), 0.011 if s > 0 else 0.021))
    chains(r, vt, P, chainm)
    a, nn = drape_on([(0, 1.27, 0.4)], vt, 0.02, up=[(0, 0, 1)], reach=0.5)
    c = np.array([(0.04 * math.cos(t), 0.04 * math.sin(t), 0) for t in A2(18)])
    Part("ring", mesh("rg", *place(sweep(c, ring(0.008, 6), up=(0, 0, 1), closed=True), a[0], nn[0])), chainm, w="spine_02", k=1.3)

    cowl(r, [v], coifm, [(1.63, 0.108, 0.12, -0.004), (1.6, 0.112, 0.123, -0.004), (1.57, 0.122, 0.13, -0.008), (1.545, 0.14, 0.142, -0.014), (1.535, 0.17, 0.158, -0.02), (1.53, 0.2, 0.176, -0.026), (1.525, 0.23, 0.195, -0.03), (1.52, 0.258, 0.212, -0.034)])
    # κεφάλι κάτω από το κλουβί: δερμάτινη κουκούλα με ραφή και δύο μάτια που καίνε
    q, f, w = shell(r, np.maximum(0.55 - r.weight("Head"), 1.57 - r.P[:, 1]), off=0.007, soft=12, gap=0.003, tree=r.tree)
    hi = folds(dense(q, f, 1, "head_h"), 0.006, (14, 9, 14), 9)
    ht = bvh(hi)
    a, nn = drape_on(curve([(0, 1.80, 0.02), (0, 1.76, 0.2), (0, 1.62, 0.2)], 50), ht, 0, up=(0, 0.2, 1), reach=0.3)
    Part("head", thin(lowres(hi, q, f), 0.17), hoodm, hi=[hi, tag(stitches(a, nn, 0.011, 0.016, 0.0018, lean=0.85), strapm)], w="Head", cage=0.012, uv=84)
    e = []
    for s in (1, -1):
        a, nn = drape_on([(s * 0.036, J["Head"][1] + 0.0955, 0.3)], ht, 0.001, up=[(0, 0, 1)], reach=0.4)
        d = lathe([(0, -0.0045), (0.0115, -0.002), (0.0115, 0.0005), (0, 0.004)], 10)
        d = place((d[0][:, [0, 2, 1]] * (1.25, 0.5, 1),) + d[1:], a[0], unit(nn[0] + V3(0, 0, 1)))
        e.append(moved(trans(a[0]) @ rot("z", s * 14) @ trans(-a[0]), d))
    Part("eyes", mesh("eyes", *join(e)), eyem, w="Head", k=1.5)

    # ---- το κλουβί
    C = V3(0, 0, -0.004)
    prof = curve([(0.146, 1.548, 0), (0.15, 1.62, 0), (0.151, 1.69, 0), (0.142, 1.755, 0), (0.113, 1.812, 0), (0.066, 1.848, 0), (0.02, 1.86, 0)], 40)
    Rq = lambda y: np.interp(y, prof[:, 1], prof[:, 0])
    SX, SZ = 0.93, 1.06
    pt = lambda a, y, rr: V3(rr * math.sin(a) * SX, y, rr * math.cos(a) * SZ) + C
    ribs, K = [], 12
    for i in range(K):
        a = 2 * math.pi * (i + 0.5) / K
        L = np.array([pt(a, y, x) for x, y, _ in prof[::5]] + [pt(a, prof[-1][1], prof[-1][0])])
        N = np.array([unit(V3(math.sin(a), 0, math.cos(a)) * max(0.02, 1 - smooth(1.74, 1.87, p[1])) + V3(0, 1, 0) * smooth(1.70, 1.86, p[1])) for p in L])
        ribs.append(sweep(L, flat(0.0165, 0.0068), up=N))
    Part("ribs", mesh("ribs", *join(ribs)), ironm, w="Head", hard=40, k=1.25)
    hoops = []
    for y, wd, tk, o_ in ((1.566, 0.046, 0.0085, 0.0045), (1.632, 0.0185, 0.007, 0.006), (1.703, 0.0185, 0.007, 0.006), (1.772, 0.0175, 0.007, 0.006)):
        L = np.array([pt(a, y, Rq(y) + o_) for a in A2(22)])
        N = np.array([V3(math.sin(a), 0.0 if y < 1.75 else 0.5, math.cos(a)) for a in A2(22)])
        hoops.append(sweep(L, flat(wd, tk), up=N, closed=True))
    Part("hoops", mesh("hoops", *join(hoops)), ironm, w="Head", hard=40, k=1.25)
    Part("cap", mesh("cap", *lathe([(0, 1.852), (0.05, 1.848), (0.052, 1.856), (0.03, 1.872), (0.012, 1.878), (0.008, 1.9), (0, 1.94)], 14, SX, SZ, C)), ironm, w="Head", hard=40, k=1.2)
    M = []
    for y in (1.632, 1.703, 1.772):
        for i in range(K):
            a = 2 * math.pi * (i + 0.5) / K
            M.append(place(None, pt(a, y, Rq(y) + 0.012), unit(V3(math.sin(a), 0.0 if y < 1.75 else 0.55, math.cos(a)))))
    sp = lathe([(0.0092, 0), (0.0088, 0.004), (0.0046, 0.0075), (0, 0.04)], 6)
    Part("spikes", mesh("spk", sp[0][:, [0, 2, 1]], sp[1], sp[2]), ironm, inst=M, w="Head", hard=50, k=2.0)
    lk = V3(0, 1.532, Rq(1.566) * SZ + 0.018)
    sh = curve([(-0.013, 0.012, 0), (-0.013, 0.03, 0), (0, 0.043, 0), (0.013, 0.03, 0), (0.013, 0.012, 0)], 12)
    pl = join([box(0.052, 0.046, 0.022, (0, -0.006, 0)), box(0.006, 0.014, 0.004, (0, -0.012, 0.011)), box(0.04, 0.034, 0.003, (0, -0.006, 0.0115)), sweep(sh, ring(0.0042, 6), up=(0, 0, 1)), lathe([(0, 0), (0.0075, 0), (0.0075, 0.0015), (0, 0.0015)], 10)])
    Part("lock", bevel(mesh("lock", pl[0] + lk, pl[1]), 0.004, 1), iron("lockm", (0.14, 0.1, 0.05), rust=0.45, rough=0.45), w="Head", hard=40, k=1.6)

    armband(r, strapm, ironm)
    bracers(r, glovem, strapm, ironm)
    gloves(r, glovem)
    cleaver(r, bladem, woodm, ironm)
    return r


def cleaver(r, bladem, woodm, ironm):
    m = held(r, -1, 0.3, (0.01, 0, 0))
    top = [(0.082, -0.03), (0.13, -0.044), (0.3, -0.05), (0.47, -0.058), (0.497, -0.05)]
    front = [(0.505, 0.02), (0.507, 0.09), (0.5, 0.157)]
    edge = [(x, 0.157 + 0.021 * math.sin(math.pi * min(1, (0.5 - x) / 0.42) ** 0.8) - (0.007 if i in (4, 9, 10) else 0)) for i, x in enumerate(np.linspace(0.488, 0.1, 15))]
    ins = [(x, y - 0.026) for x, y in edge]
    main = plate(top + front[:2] + [(0.5, ins[0][1])] + ins + [(0.093, ins[-1][1])] + [(0.088, 0.05), (0.08, 0.024)], 0.0075, holes=[[(0.455 + 0.0165 * math.cos(a), -0.012 + 0.0165 * math.sin(a)) for a in A2(12)]])
    A_ = [(0.5, ins[0][1])] + ins + [(0.093, ins[-1][1])]
    B_ = [front[2]] + edge + [(0.092, 0.142)]
    wp = np.array([(x, y, z) for (x, y), z in [(p, 0.00375) for p in A_] + [(p, 0.0004) for p in B_] + [(p, -0.00375) for p in A_] + [(p, -0.0004) for p in B_]])
    k = len(A_)
    wf = []
    for i in range(k - 1):
        wf += [(i, i + 1, k + i + 1, k + i), (2 * k + i + 1, 2 * k + i, 3 * k + i, 3 * k + i + 1), (k + i, k + i + 1, 3 * k + i + 1, 3 * k + i)]
    wf += [(0, k, 3 * k, 2 * k), (k - 1, 2 * k + k - 1, 3 * k + k - 1, k + k - 1)]
    bl = bevel(mesh("blade", *join([main, (wp, wf)])), 0.0012, 1, 50)
    vattr(bl, "bl", verts(bl))
    set_verts(bl, apply(m, verts(bl)))
    Part("blade", bl, bladem, w="hand_r", hard=25, k=1.15)
    hs = [(-0.105, 0.0165), (-0.1, 0.021), (-0.085, 0.0195), (-0.03, 0.0165), (0.03, 0.017), (0.075, 0.019), (0.088, 0.0185)]
    q = sweep([(x, 0.0, 0) for x, _ in hs], [(a * 0.82, b) for a, b in ring(1.0, 12)], up=(0, 1, 0), scale=[y for _, y in hs])
    Part("haft", mesh("haft", *moved(m, q)), woodm, w="hand_r", hard=50)
    b = lathe_x([(0.0205, 0), (0.0225, 0.004), (0.0225, 0.014), (0.0205, 0.018)], 12, 1, 0.84)
    Part("bolst", mesh("bolst", *join([moved(m @ trans((0.072, 0, 0)), b), moved(m @ trans((-0.1, 0, 0)), b)])), ironm, w="hand_r", hard=40)


def grade(B, G):
    darken(B, G, k=0.42, hem=(0.55, 0.2), hands=0.5, glow=1.6, metal=0.6, dye=(0.034, 0.0062, 0.0052), light=(0.12, 0.066, 0.052), stains=False, steel_=(1.1, 0.72, 0.6))


if __name__ == "__main__":
    run(None, build, NAME, INFO, EXTRA)
