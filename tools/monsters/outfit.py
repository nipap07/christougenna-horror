# Έτοιμα κομμάτια ντυσίματος. Κάθε συνάρτηση φτιάχνει ένα ή περισσότερα Part και επιστρέφει ό,τι χρειάζονται τα επόμενα.
from wardrobe import *

A2 = lambda n: np.linspace(0, 2 * math.pi, n, endpoint=False)


def tag(shape, mat, name="hi"):
    """πυκνό κομμάτι με δικό του υλικό (ραφές, πόρπες, καρφιά): ψήνεται πάνω στο ελαφρύ"""
    o = mesh(name, *(shape if isinstance(shape, tuple) else join(shape)))
    o.data.materials.append(mat.m)
    return o


def start(prop, pose, **b):
    reset()
    Part.all.clear()
    MATS.clear()
    r = Rig(prop=prop)
    bulk(r, **b)
    r.pose(pose)
    r.tree = bvh((r.P, r.F))
    na = r.weight("upperarm", "lowerarm", "hand", *FINGERS, "thumb")
    r.solid = mesh("solid", *subset(r.P, r.F, na[r.F].max(1) < 0.4)[:2])
    r.solid.hide_render = True
    return r


def bare_arms(r, mat, upto=1.42, k=1.05, frm=0.06, body=None):
    for s in (1, -1):
        t, a = along(r, s)
        keep = (a[r.F].max(1) > frm) & (t[r.F].max(1) < upto)
        p, f, ids = subset(r.P - vnorm(r.P, r.F) * (0.012 * smooth(0.75, 0.3, a))[:, None], r.F, keep)
        o = mesh("arm", p, f, face=None)
        o.data.uv_layers.new(name="src").data.foreach_set("uv", (r.FUV[keep] * (1, -1) + (0, 1)).astype(np.float32).ravel())
        Part("arm%d" % s, o, mat, w=r.W[ids], k=k, uv=82)


def trousers(r, mat, top=0.55, low=0.25, off=0.018, amp=0.02, seed=5, k=0.7):
    P = r.P
    for s in (1, -1):
        g = np.maximum.reduce([P[:, 1] - top, low - P[:, 1], -P[:, 0] * s + 0.003])
        q, f, w = shell(r, g, off=off, soft=10, gap=0.007, tree=r.tree)
        hi = folds(dense(q, f, 1, "tr_h"), amp, (7, 16, 7), seed + s, mask=lambda p: 0.4 + 0.6 * smooth(0.5, 0.3, p[:, 1]))
        Part("trous%d" % s, thin(lowres(hi, q, f), 0.5), mat, hi=hi, w="body", cage=0.02, k=k, uv=86)


def boot_pair(r, mat, solem, strapm=None, metal=None, top=0.35, off=0.016, sole=0.026, fat=1.0, amp=0.011, straps=((0.295, -0.07, (0, 1, 0)), (0.215, -0.075, (0, 1, 0)), (0.115, -0.05, (0, 1, -0.75))), keep=0.6, lace=False):
    for s in (1, -1):
        x0 = r.PJ["foot_l"][0] * s
        (q, f, w), (qs, fs) = boots(r, s, top=top, off=off, sole=sole, fat=fat)
        hi = folds(dense(q, f, 2, "bt_h"), amp, (10, 22, 10), 8 + s, mask=lambda p: smooth(0.02, 0.09, p[:, 1]) * smooth(top, top - 0.08, p[:, 1]))
        lo = lowres(hi, q, f)
        tr = bvh(hi)
        H = [hi]
        add, met = [], []
        for y, z, ax in straps if strapm else ():
            a, n = around(tr, (x0, y, z), ax, 40, rmax=0.2)
            add.append(sweep(a, flat(0.026, 0.006), up=n, closed=True))
            i = 7 if s > 0 else 33
            met.append(place(buckle(0.03, 0.036, 0.006), a[i] + n[i] * 0.007, n[i]))
        if add:
            H += [tag(add, strapm), tag(met, metal)]
        Part("boot%d" % s, thin(lo, keep), mat, hi=H, w="body", cage=0.02, uv=84, k=0.9)
        Part("sole%d" % s, bevel(mesh("sole", qs, fs), 0.004), solem, w="body", k=0.45, hard=40)


def vest(r, mat, trim=None, top=1.515, low=1.0, arm=0.66, off=0.013, soft=7, amp=0.012, fr=(7, 11, 7), seams=True, seed=3, mask=None, k=1.0, name="vest"):
    """γιλέκο ή πουκάμισο χωρίς μανίκια, με ραφές και ρολό στις άκρες ➜ το πυκνό σχήμα"""
    q, f, w = shell(r, torso_f(r, top=top, low=low, arm=arm), off=off, soft=soft, gap=0.008, tree=r.tree)
    hi = folds(dense(q, f, 2, name + "_h"), amp, fr, seed, mask=mask or (lambda p: 0.35 + 0.65 * smooth(1.3, 1.08, p[:, 1])))
    lo = lowres(hi, q, f)
    H = [hi]
    if seams and trim:
        vt = bvh(hi)
        add = []
        for c in (curve([(0, 1.5, 0.3), (0, 1.3, 0.3), (0, 1.1, 0.3)], 60), curve([(0.13, 1.5, 0.3), (0.15, 1.33, 0.3), (0.12, 1.1, 0.3)], 60), curve([(-0.13, 1.5, 0.3), (-0.15, 1.33, 0.3), (-0.12, 1.1, 0.3)], 60)):
            a, n = drape_on(c, vt, 0.0, up=(0, 0, 1), reach=0.4)
            add.append(sweep(a, flat(0.02, 0.004), up=n))
            b = np.cross(unit(np.gradient(a, axis=0)), n) * 0.0065
            add += [stitches(a + b, n, 0.013, 0.008, 0.0016, lift=0.0052)[:2] + (None,), stitches(a - b, n, 0.013, 0.008, 0.0016, lift=0.0052)[:2] + (None,)]
        roll = []
        Q = verts(hi)
        for L in rim_loops(f, len(q)):
            c = Q[L]
            if c[:, 1].mean() < 1.1:
                continue
            c = curve(c, max(18, len(L) // 2), closed=True)
            a, n = drape_on(c, vt, 0.001)
            roll.append(sweep(a, flat(0.02, 0.008), up=n, closed=True, bottom=False))
            a2, n2 = drape_on(curve(a, len(a) * 4, closed=True), vt, 0.0085)
            add.append(stitches(a2, n2, 0.014, 0.009, 0.0019)[:2] + (None,))
        sm = tag(add, trim, "seams")
        H.append(sm)
        Part(name + "_pip", mesh("piping", *join(roll)), trim, hi=[dense(*join(roll)[:2], 1, "pip_h"), sm], w="body", cage=0.008, hard=60)
    Part(name, lo, mat, hi=H, w=w, cage=0.02, uv=84, k=k)
    return hi


def skirt(r, over, mat, Y, hem=(0.33, 0.3), n=56, waves=((9, 0.6, 0.5), (14, 2.1, 0.35), (5, 4, 0.3)), wave=0.03, flare=0.018, w=None, cuts=4, frames_=40, mass=0.6, stretch=30, bend=4.0, quality=5, gap=0.006, amp=0.004, seed=12, open_=0.0, name="skirt", k=1.0, zc=-0.02, y0=None, solids=(), at=0.0, tight=(1.05, 0.28)):
    """φούστα, ράσο ή παλτό από τη μέση και κάτω. open_: μισό άνοιγμα μπροστά σε ακτίνια (0: κλειστή)"""
    tree = bvh(*over)
    closed = open_ <= 0
    th = A2(n) if closed else np.linspace(open_, 2 * math.pi - open_, n)
    R0 = ringcut(None, y0 or Y[0] - 0.01, tree, 128, 0.006, cz=zc)
    R0 = np.interp(th, A2(128), R0, period=2 * math.pi)
    G = []
    for y in Y:
        k_ = smooth(tight[0], tight[1], y)
        wv = sum(a * np.sin(th * f + p) for f, p, a in waves)
        R = R0 * (1 - k_) + k_ * np.hypot(hem[0] * np.sin(th), hem[1] * np.cos(th)) + wave * wv * smooth(Y[0] - 0.04, Y[0] - 0.39, y) + flare * smooth(Y[0] - 0.01, Y[0] - 0.11, y) + at
        G.append(np.stack([R * np.sin(th), np.full(n, y), zc + R * np.cos(th)], 1))
    q, f, uv = grid(G, closed=closed, cuts=cuts)
    o = mesh(name + "_h", q, f, uv=uv, face="axis")
    attr(o, "hem", q[:, 1] - Y[-1])
    attr(o, "side", np.tile(th * 0.3, len(Y)))
    attr(o, "pin", smooth(Y[0] - 0.06, Y[0] - 0.015, q[:, 1]))
    F2 = faces(o)
    uv = get_uv(o)
    o = baked(o, ("SUBSURF", dict(levels=2, render_levels=2)))
    hi = simulate(o, [r.solid] + list(over) + list(solids), frames_, pin=get_attr(o, "pin"), mass=mass, stretch=stretch, bend=bend, gap=gap, quality=quality)
    lo = mesh(name, verts(hi)[: len(q)], F2, uv=uv, face=None)
    folds(hi, amp, (16, 6, 16), seed)
    Part(name, lo, mat, hi=hi, w=w or legs_w(r, 1.02, 0.74, 0.88), cage=0.012, alpha=True, k=k)
    return hi


def panel(r, over, mat, ys, half, name="tab", cols=13, frames_=40, mass=0.7, stretch=30, bend=6.0, quality=6, gap=0.007, amp=0.004, seed=15, w=None, stitch=None, zc=-0.02, back=False, k=1.0, out=0.37, side=0.28, pin=None, tight=(1.06, 0.4), lift=0.012, ripple=0.012, yref=1.08, solids=()):
    """φύλλο που κρέμεται μπροστά (ποδιά, στολή). half: μισό άνοιγμα σε ακτίνια για κάθε ύψος"""
    tree = bvh(*over)
    ta = np.linspace(-1, 1, cols)
    half = np.broadcast_to(half, len(ys))
    G = []
    for y, h in zip(ys, half):
        k_ = smooth(tight[0], tight[1], y)
        a = ta * h + (math.pi if back else 0)
        cut = ringcut(None, max(y, yref), tree, 128, 0.0, cz=zc)
        R1 = cut if cut is not None else R1
        R = np.interp(a % (2 * math.pi), A2(128), R1, period=2 * math.pi) * (1 - k_) + k_ * out + lift + ripple * k_ * np.sin(ta * 7 + 1)
        G.append(np.stack([R * np.sin(a), np.full(cols, y), zc + R * np.cos(a)], 1))
    q, f, uv = grid(G)
    o = mesh(name + "_h", q, f, uv=uv, face="axis")
    attr(o, "hem", q[:, 1] - ys[-1])
    attr(o, "side", np.tile(ta * side, len(ys)))
    pn = smooth(ys[0] - 0.045, ys[0] - 0.01, q[:, 1]) if pin is None else pin(q, np.tile(ta, len(ys)))
    attr(o, "pin", pn)
    F2, uv = faces(o), get_uv(o)
    o = baked(o, ("SUBSURF", dict(levels=2, render_levels=2)))
    hi = simulate(o, [r.solid] + list(over) + list(solids), frames_, pin=get_attr(o, "pin"), mass=mass, stretch=stretch, bend=bend, gap=gap, quality=quality)
    L = verts(hi)[: len(q)]
    lo = mesh(name, L, F2, uv=uv, face=None)
    folds(hi, amp, (14, 5, 14), seed)
    H = [hi]
    if stitch:
        t2 = bvh(hi)
        st = []
        for a, b in ((0, 1), (cols - 1, cols - 2)):
            c = curve([L[i * cols + a] * 0.62 + L[i * cols + b] * 0.38 for i in range(len(ys))][:-3], 80)
            p, nn = drape_on(c, t2, 0.0)
            d = np.stack([p[:, 0], 0 * p[:, 0], p[:, 2] + 0.02], 1)
            nn = np.where(((nn * d).sum(1) < 0)[:, None], -nn, nn)
            st.append(stitches(p, nn, 0.02, 0.013, 0.0022))
        H.append(tag(st, stitch))
    Part(name, lo, mat, hi=H, w=w or legs_w(r, 1.02, 0.74, 0.88), cage=0.012, alpha=True, k=k)
    return hi


def belt(r, over, mat, metal, y=1.085, h=0.08, n=44, buckle_=(0.082, 0.098, 0.013), rows=((-0.029,), (0.029,)), studs=26, stitch=None, name="belt", zc=-0.02, w=None, thick=0.013, k=1.0, cuts=5):
    tr = bvh(*over)
    th = A2(n)
    G = []
    for d in (-0.5, 0, 0.5):
        R = ringcut(None, y + d * h, tr, n, 0.0, cz=zc)
        for _ in range(3):
            R = np.maximum(R, (np.roll(R, 1) + np.roll(R, -1)) / 2)
        G.append(R)
    G = np.maximum(G, np.array(G)[1] - 0.004)
    Rb = lambda t: np.array([np.interp(t, (-0.5, 0, 0.5), q) for q in G.T])
    B = [np.stack([(Rb(t) + d) * np.sin(th), np.full(n, y + t * h), zc + (Rb(t) + d) * np.cos(th)], 1) for t, d in ((0.49, 0.0), (0.54, thick * 0.7), (0.44, thick), (-0.44, thick), (-0.54, thick * 0.7), (-0.49, 0.0))]
    q, f, uv = grid(B, closed=True, cuts=cuts)
    lo = mesh(name, q, f, uv=uv)
    hi = dense(q, f, 2, name + "_h")
    tb = bvh(hi)
    H = [hi]
    ring_ = lambda a: np.stack([np.sin(a), 0 * a, np.cos(a)], 1)
    add = []
    for t in (-0.36, 0.36):
        pts = ring_(np.linspace(0, 2 * math.pi, 180))
        a, nn = drape_on(pts * 0.3 + V3(0, y + t * h, zc), tb, 0.0, up=pts, reach=0.3)
        add.append(stitches(a, nn, 0.013, 0.008, 0.0017))
    H.append(tag(add, stitch or mat))
    if studs:
        pts = ring_(np.linspace(0.32, 2 * math.pi - 0.32, studs))
        H.append(tag(spread_inst(dome(0.0085, 0.5), rivets(tb, pts * 0.3 + V3(0, y, zc), up=pts)), metal))
    Part(name, lo, mat, hi=H, w=w or waist_w(r), cage=0.012, hard=50, k=k)
    if buckle_:
        a, nn = drape_on([(0, y, 0.4)], tb, 0.004, up=[(0, 0, 1)], reach=0.5)
        Part(name + "_bk", mesh("bk", *place(buckle(*buckle_), a[0] + nn[0] * 0.004, nn[0])), metal, w="pelvis", hard=45, k=1.2)
    return hi


def chains(r, tree, paths, mat, L=0.074, W=0.049, t=0.008, w="body", k=1.6, name="chain"):
    """paths: [(διαδρομή, απόσταση από την επιφάνεια)]"""
    M = []
    for p, off in paths:
        a, nn = drape_on(p, tree, off)
        M += chain(a, L, W, t, up=nn)
    Part(name, mesh("lk", *link(L, W, t, 8, 4)), mat, inst=M, w=w, k=k)


def armband(r, mat, metal, a=0.6, b=0.735, sides=(1, -1)):
    J = r.PJ
    for s in sides:
        q_ = "_l" if s > 0 else "_r"
        A, B = J["upperarm" + q_], J["lowerarm" + q_]
        G = limb(r.tree, A, B, a, b, 2, 22, 0.0, front=(0, 0, 1), rmax=0.12)
        rows = [(0, 0.001), (0.02, 0.0075), (0.12, 0.0095), (0.88, 0.0095), (0.98, 0.0075), (1, 0.001)]
        ctr = [lerp(A, B, lerp(a, b, t)) for t, _ in rows]
        q, f, uv = grid([(lerp(G[0], G[1], t) - c) * (1 + d / np.linalg.norm(lerp(G[0], G[1], t) - c, axis=1, keepdims=True)) + c for (t, d), c in zip(rows, ctr)], closed=True, flip=True, cuts=2)
        lo = mesh("band", q, f, uv=uv)
        i = 5 if s > 0 else 17
        c = lerp(A, B, (a + b) / 2)
        g = lerp(G[0][i], G[1][i], 0.5)
        d = unit(g - c)
        Part("band%d" % s, lo, mat, hi=[dense(q, f, 1, "band_h"), tag(place(buckle(0.04, 0.05, 0.007), g + d * 0.012, d, up=unit(B - A)), metal)], w="body", cage=0.012, hard=50)


def bracers(r, mat, strapm, metal, a=0.2, b=0.97, tree=None, straps=(0.3, 0.45, 0.6, 0.75, 0.9), off=0.01, amp=0.005, sides=(1, -1), rmax=0.12, k=1.0):
    J = r.PJ
    for s in sides:
        q_ = "_l" if s > 0 else "_r"
        B, D = J["lowerarm" + q_], J["hand" + q_]
        G = limb(tree or r.tree, B, D, a, b, 9, 20, [off + 0.006, off + 0.002] + [off] * 5 + [off + 0.001, off + 0.004], front=(0, 0, 1), rmax=rmax)
        cs = [lerp(B, D, t) for t in (a, b)]
        lip = lambda g, c, k_: c + (g - c) * k_
        q, f, uv = grid([lip(G[0], cs[0], 0.86)] + list(G) + [lip(G[-1], cs[1], 0.84)], closed=True, flip=True, cuts=2)
        lo = mesh("brac", q, f, uv=uv)
        hh = folds(dense(q, f, 2, "brac_h"), amp, (18, 18, 18), 33 + s)
        H = [hh]
        bt = bvh(hh)
        add, met = [], []
        for t in straps:
            c = lerp(B, D, t)
            g = limb(bt, B, D, t - 0.001, t + 0.001, 2, 40, 0.0, rmax=rmax + 0.01)[0]
            g = g + (unit(D - B) * 0.012) * np.cos(A2(40) + t * 9)[:, None]
            add.append(sweep(g, flat(0.021, 0.0055), up=unit(g - c), closed=True))
            i = 8 if s > 0 else 32
            d = unit(g[i] - c)
            met.append(place(buckle(0.026, 0.031, 0.005), g[i] + d * 0.0065, d, up=unit(D - B)))
        if add:
            H += [tag(add, strapm), tag(met, metal)]
        Part("brac%d" % s, lo, mat, hi=H, w="body", cage=0.016, k=k)


def gloves(r, mat, frm=1.9, off=0.0045, amp=0.0035, keep=0.4, sides=(1, -1), k=0.85):
    for s in sides:
        t, w = along(r, s)
        g = np.maximum((frm - t) * 0.2, (0.5 - w) * 0.3)
        q, f, _ = clip_mesh(r.P, r.F, g, r.W)
        q = q + vnorm(q, f) * off
        hh = folds(dense(q, f, 1, "gl_h"), amp, (40, 40, 40), 40 + s)
        Part("glove%d" % s, thin(lowres(hh, q, f), keep), mat, hi=hh, w="body", cage=0.008, k=k, uv=86)


def neck_w(r, a=1.5, b=1.6):
    def f(P):
        W = np.zeros((len(P), len(r.names)))
        k = smooth(a, b, P[:, 1])
        W[:, r.ix["Head"]] = k
        W[:, r.ix["spine_03"]] = 1 - k
        return W

    return f


def cowl(r, over, mat, rows, n=34, wave=0.012, frames_=30, mass=0.3, stretch=20, bend=0.5, w=None, k=0.85, name="coif", amp=0.005, pins=2, seed=21, cuts=2, step=0.03, solids=(), self_=False):
    """ύφασμα γύρω από τον λαιμό που πέφτει στους ώμους· rows: (ύψος, ακτίνα x, ακτίνα z, κέντρο z) από πάνω προς τα κάτω"""
    th = A2(n)
    wv = 0.5 * np.sin(th * 7 + 1) + 0.5 * np.sin(th * 11 + 3)
    q, f, uv = grid([np.stack([a * np.sin(th), np.full(n, y) + wave * wv * (i > pins), c + b * np.cos(th)], 1) for i, (y, a, b, c) in enumerate(rows)], closed=True, cuts=cuts)
    o = mesh(name + "_h", q, f, uv=uv, face="axis")
    i = np.repeat(np.arange(len(rows)), n)
    attr(o, "hem", (len(rows) - 1 - i) * step)
    attr(o, "side", np.tile(th * 0.22, len(rows)))
    attr(o, "pin", (i < pins) * 1.0)
    F2, uv = faces(o), get_uv(o)
    o = baked(o, ("SUBSURF", dict(levels=2, render_levels=2)))
    hi = simulate(o, [r.solid] + list(over) + list(solids), frames_, pin=get_attr(o, "pin"), mass=mass, stretch=stretch, bend=bend, gap=0.006, quality=5, self_=self_)
    lo = mesh(name, verts(hi)[: len(q)], F2, uv=uv, face=None)
    folds(hi, amp, (12, 12, 12), seed)
    Part(name, lo, mat, hi=hi, w=w or neck_w(r), cage=0.012, k=k, alpha=True)
    return hi


def held(r, side=-1, tilt=0.0, shift=(0, 0, 0)):
    """πίνακας για ό,τι κρατά το χέρι: x κατά μήκος της λαβής (προς τα εμπρός), y προς τα δάχτυλα, z πλάγια"""
    q = "r" if side < 0 else "l"
    S = r.S[r.ix["hand_" + q]][:3, :3]
    L, E = S @ V3(0, 0, 1), S @ V3(side, 0, 0)
    Lk = unit(L * math.cos(tilt) + E * math.sin(tilt))
    Ek = unit(E - Lk * np.dot(E, Lk))
    c = (r.PJ["middle_02_" + q] + r.PJ["middle_04_leaf_" + q]) / 2 + S @ V3(0.004 * side, -0.004, 0)
    m = np.eye(4)
    m[:3, 0], m[:3, 1], m[:3, 2] = Lk, Ek, np.cross(Lk, Ek)
    m[:3, 3] = c + Lk * shift[0] + Ek * shift[1] + np.cross(Lk, Ek) * shift[2]
    return m


def moved(m, shape):
    return (apply(m, shape[0]),) + tuple(shape[1:])


def lathe_x(prof, seg=12, sy=1.0, sz=1.0):
    """lathe γύρω από τον x"""
    P, F, U = lathe(prof, seg)
    return P[:, [1, 0, 2]] * (1, sy, sz), F, U


def darken(B, G, k=0.5, hem=(0.75, 0.12), hands=None, eyes=None, tears=None, mouth=None, glow=1.0, cold=0.5, metal=0.7, dye=None, light=None, split=0.16, steel_=None, stains=True, only_grey=False):
    """μετά το ψήσιμο: ξεβάφει και σκοτεινιάζει, ανεβάζει υγρή πίσσα από το στρίφωμα και τα χέρια, και τη στάζει από τα μάτια.
    hands: από ποιο |x| αρχίζει· tears: (x, y, μήκος) κάτω από κάθε μάτι· mouth: (y, μήκος)· glow: πόσο πιο δυνατά φέγγει ό,τι φέγγει"""
    from scipy.ndimage import map_coordinates

    P, N = G["posed"], B["col"].shape[0]
    lo, sz = P.min(0), P.max(0) - P.min(0)
    X, Y, Z = [paint(G, (P[:, i] - lo[i]) / sz[i], N) * sz[i] + lo[i] for i in range(3)]
    vol = np.random.RandomState(4).rand(64, 64, 64).astype(np.float32)
    nz = lambda f, g=1.0: map_coordinates(vol, [(X * f) % 64, (Y * f * g) % 64, (Z * f) % 64], order=1, mode="wrap") - 0.5
    n = nz(18, 0.4) * 0.6 + nz(44, 0.5) * 0.4 + nz(110) * 0.25
    ax = np.abs(X)
    tar = smooth(hem[0], hem[1], Y + n * 0.45)
    if hands:
        tar = np.maximum(tar, smooth(hands, hands + 0.12, ax + n * 0.12) * (Y < 1.35))
    tar = np.maximum(tar, 0.75 * smooth(0.18, 0.42, n))
    for q in tears or []:
        x0, y0, L = q
        d = np.clip((y0 - Y) / L, 0, 1)
        wob = 0.006 * np.sin(Y * 90 + np.sign(X)) + n * 0.008
        w = 0.013 * (1 - d) ** 0.6 + 0.003
        tar = np.maximum(tar, smooth(w, w * 0.45, np.abs(ax - x0 - wob)) * (Y < y0 + 0.006) * (Y > y0 - L) * (Z > 0.03))
        tar = np.maximum(tar, 0.8 * smooth(0.034, 0.016, np.hypot(ax - x0, (Y - y0) * 1.2) + n * 0.01) * (Z > 0.03))
    if mouth:
        y0, L = mouth
        w = 0.045 * (1 - np.clip((y0 - Y) / L, 0, 1)) + 0.004
        tar = np.maximum(tar, smooth(w, w * 0.4, np.abs(X) + n * 0.05) * (Y < y0 + 0.01) * (Y > y0 - L) * (Z > 0.03))
    c, r = B["col"], B["orm"]
    e = r[..., 0:1] > 0.06
    t = (np.clip(tar, 0, 1) * 0.94)[..., None].astype(np.float32)
    g = c[..., :3].mean(2, keepdims=True)
    met = r[..., 2:3]
    ash = (g * cold + c[..., :3] * (1 - cold)) * np.array([0.95, 0.98, 1.08], np.float32) * (k + (metal - k) * met)
    # δική του απόχρωση: dye για τα σκούρα υφάσματα και δέρματα, light για τα ανοιχτά, steel_ για τα μέταλλα (γραμμικά χρώματα)
    fill = (c[..., 3:4] > 0.5) & (met < 0.5) & ~e
    raw = c[..., :3]
    blood = (raw[..., 0:1] > 3.4 * raw[..., 2:3]) & (raw[..., 0:1] > 2.6 * raw[..., 1:2]) & fill if stains else np.zeros_like(fill)
    grey = raw[..., 0:1] < 1.7 * raw[..., 2:3]
    for tone, zone in ((dye, g < split), (light, g >= split)):
        z = fill & zone
        if tone is not None and z.any():
            v = np.clip(g / np.median(g[z]), 0.12, 3.2) ** 0.75
            soft = smooth(split * 0.75, split * 1.25, g)
            m = (soft if tone is light else 1 - soft).astype(np.float32)
            m = m * ~blood * (grey if only_grey and tone is dye else 1)
            ash = ash * (1 - m) + np.array(tone, np.float32) * v * m
    ash = np.where(blood, raw * np.array([1.0, 0.35, 0.35], np.float32) * 0.5, ash)
    ash = np.where(met > 0.5, c[..., :3] * metal * np.array(steel_ or (1, 1, 1), np.float32), ash)
    ash *= (0.75 + 0.5 * np.clip(n + 0.5, 0, 1))[..., None]
    c[..., :3] = np.where(e, c[..., :3], ash * (1 - t) + (0.005 + 0.05 * ash) * t)
    ok = r[..., 1:2] > 0.12
    r[..., 1:2] = np.where(ok, r[..., 1:2] * (1 - t) + np.maximum(0.25, r[..., 1:2] * 0.45) * t, r[..., 1:2])
    r[..., 2:3] = met * (1 - t)
    r[..., 0:1] = np.where(e, np.clip(r[..., 0:1] * glow, 0, 1), 0)


def run(mod_, build, name, extras, extra):
    """γραμμή εντολών για κάθε χαρακτήρα: shape [all top hand …] για γρήγορη εικόνα, bake για το τελικό αρχείο"""
    import sys

    what = sys.argv[1] if len(sys.argv) > 1 else "shape"
    r = build()
    log("τρίγωνα", sum(q.tris() for q in Part.all), {q.name: q.tris() for q in Part.all})
    drop(r.solid)
    if what == "shape":
        inst_show()
        V = {
            "all": (ROUND(0.95, 5.6), dict(lens=92, spp=14)),
            "top": ([((0.9, 1.7, 2.4), (0, 1.5, 0)), ((-0.8, 1.35, 2.4), (0, 1.2, 0.0)), ((-1.2, 1.7, -2.2), (0, 1.45, 0))], dict(lens=125, spp=14, size=(520, 640))),
            "face": ([((0.25, 1.68, 1.5), (0, 1.62, 0)), ((1.2, 1.7, 0.8), (0, 1.62, 0)), ((-0.9, 1.75, -1.2), (0, 1.6, 0))], dict(lens=125, spp=14, size=(520, 520))),
            "hand": ([((-1.6, 0.9, 1.6), (-0.5, 0.8, 0.15)), ((1.3, 0.35, 1.7), (0.1, 0.25, 0.0)), ((1.6, 0.9, 1.6), (0.5, 0.8, 0.1))], dict(lens=110, spp=14, size=(520, 640))),
        }
        for v in sys.argv[2:] or ["all"]:
            sheet("out/%s_%s.jpg" % (name, v), V[v][0], kind="dark", **V[v][1])
    if what == "bake":
        finish(r, name, extras=dict(extras, stance={k: v for k, v in extra.items()}), extra=extra, grade=getattr(sys.modules["__main__"], "grade", None))
