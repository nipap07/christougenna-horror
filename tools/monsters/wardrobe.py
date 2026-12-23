# Κοινά κομμάτια για όλα τα τέρατα: σώμα με άλλες αναλογίες, χέρια που κρατούν, ρούχα κομμένα από το σώμα, μπότες, λουριά.
from lab import *

THUMB = [[("z", 30), ("y", 25)], [("z", -20)], [("z", -40)]]


def grip(side, a=(62, 78, 48), thumb=THUMB, fan=0.05):
    """δάχτυλα: πόσο κλείνουν οι τρεις φάλαγγες. side 1 αριστερό, −1 δεξί"""
    q = "l" if side > 0 else "r"
    R = {}
    for i, f in enumerate(FINGERS):
        for j, d in enumerate(a):
            R["%s_0%d_%s" % (f, j + 1, q)] = [("z", -side * d * (1 + fan * i))]
    for j, t in enumerate(thumb or []):
        R["thumb_0%d_%s" % (j + 1, q)] = [(ax, (side if ax in "zy" else 1) * d) for ax, d in t]
    return R


RELAX = dict(a=(24, 32, 20), thumb=[[("z", 8), ("y", 10)], [("z", -8)], [("z", -14)]], fan=0.12)
CLAW = dict(a=(8, 46, 40), thumb=[[("z", 0), ("y", -8)], [("z", -20)], [("z", -34)]], fan=0.02)


def bulk(r, arm=1.0, fore=1.0, hand=1.0, sx=1.0, sz=1.0, belly=0.0, neck=1.0, leg=1.0, head=1.0):
    """παχαίνει ή λεπταίνει το σώμα στην όρθια στάση του σκελετού"""
    P, J = r.P1.copy(), r.J
    wa = r.weight("upperarm", "lowerarm")
    wh = r.weight("hand", *FINGERS, "thumb")
    for s, q in ((1, "l"), (-1, "r")):
        A, B, C = (J[n + q] for n in ("upperarm_", "lowerarm_", "hand_"))
        el = (B[0] - A[0]) / (C[0] - A[0])
        t = (P[:, 0] - A[0]) / (C[0] - A[0])
        yc = np.interp(t, [0, el, 1, 1.4], [A[1], B[1], C[1], C[1]])
        zc = np.interp(t, [0, el, 1, 1.4], [A[2], B[2], C[2], C[2] + 0.005])
        f = np.interp(t, [-0.25, 0.0, 0.24, 0.44, 0.62, 0.85, 1.0, 1.12], [1, lerp(1, arm, 0.6), arm, lerp(arm, fore, 0.5), fore, lerp(fore, hand, 0.5), hand, hand])
        w = np.clip((wa + wh) * 1.4, 0, 1) * (P[:, 0] * s > 0)
        P[:, 1] += (P[:, 1] - yc) * (f - 1) * w
        P[:, 2] += (P[:, 2] - zc) * (f - 1) * w
    wt = np.clip(r.weight("spine", "clavicle", "pelvis") * 1.2, 0, 1)
    P[:, 0] *= 1 + (sx - 1) * wt
    zc = -0.03
    P[:, 2] += (P[:, 2] - zc) * (sz - 1) * wt
    if belly:
        g = np.exp(-(((P[:, 1] - 1.12) / 0.14) ** 2)) * np.exp(-((P[:, 0] / 0.17) ** 2))
        P[:, 2] += belly * g * wt * (P[:, 2] > -0.02)
        P[:, 0] *= 1 + belly * 0.8 * np.exp(-(((P[:, 1] - 1.1) / 0.13) ** 2)) * wt
    wn = r.weight("neck")
    P[:, 0] *= 1 + (neck - 1) * wn
    P[:, 2] += (P[:, 2] + 0.03) * (neck - 1) * wn
    wl = np.clip(r.weight("thigh", "calf") * 1.1, 0, 1)
    for s in (1, -1):
        m = wl * (P[:, 0] * s > 0)
        cx = s * J["thigh_l"][0]
        P[:, 0] += (P[:, 0] - cx) * (leg - 1) * m
        P[:, 2] += (P[:, 2] + 0.04) * (leg - 1) * m
    hd = r.weight("Head")
    c = J["Head"]
    P += (P - c) * ((head - 1) * hd)[:, None]
    r.P1 = P
    return r


def region(r, *names):
    return r.weight(*names)


def shell(r, f, off=0.01, soft=8, gap=0.006, tree=None, P=None, puff=None):
    """ρούχο κομμένο από το σώμα: κρατά όπου f<=0, σβήνει τους μύες, απέχει off από το δέρμα ➜ P, F, W"""
    Q, F, W = clip_mesh(r.P if P is None else P, r.F, f, r.W)
    Q = relax(Q, F, soft, 0.5)
    N = vnorm(Q, F)
    o = off if puff is None else off + puff(Q)
    Q = Q + N * (o[:, None] if np.ndim(o) else o)
    t = tree or bvh((r.P, r.F))
    if gap:
        Q = clear(Q, t, gap)
        Q = relax(Q, F, 2, 0.35)
        Q = clear(Q, t, gap * 0.8)
    return Q, F, W


def dense(P, F, times=2, name="hi"):
    """πυκνό αντίγραφο με λεία επιφάνεια (οι πρώτες κορυφές είναι οι αρχικές)"""
    o = mesh(name, P, F)
    return baked(o, ("SUBSURF", dict(levels=times, render_levels=times, subdivision_type="CATMULL_CLARK")))


def torso_f(r, top=1.54, low=1.0, arm=0.5, neck=0.6):
    """σχήμα γιλέκου χωρίς μανίκια: από τη ζώνη ως τον λαιμό"""
    P = r.P
    a = r.weight("upperarm", "lowerarm", "hand", *FINGERS, "thumb")
    l = r.weight("thigh", "calf", "foot", "ball")
    h = r.weight("Head")
    return np.maximum.reduce([(a - arm) * 0.3, low - P[:, 1], P[:, 1] - top, (h - neck) * 0.3, (l - 0.75) * 0.3])


def along(r, side, k="arm"):
    """απόσταση κάθε κορυφής πάνω στο χέρι ή στο πόδι, 0 στον ώμο/γοφό, 1 στον αγκώνα/γόνατο, 2 στον καρπό/αστράγαλο"""
    q = "_l" if side > 0 else "_r"
    a, b, c = [r.PJ[n + q] for n in (("upperarm", "lowerarm", "hand") if k == "arm" else ("thigh", "calf", "foot"))]
    P = r.P

    def seg(s, e):
        d = e - s
        t = ((P - s) @ d) / (d @ d)
        return t, np.linalg.norm(P - (s + np.clip(t, 0, 1)[:, None] * d), axis=1)

    t1, d1 = seg(a, b)
    t2, d2 = seg(b, c)
    low = d2 < d1
    t = np.where(low, 1 + t2, t1)
    w = r.W[:, [i for i, n in enumerate(r.names) if n.endswith(q) and (n.split("_")[0] in (["upperarm", "lowerarm", "hand", "thumb"] + FINGERS if k == "arm" else ["thigh", "calf", "foot", "ball"]))]].sum(1)
    return t, w


def boots(r, side, top=0.33, off=0.013, sole=0.022, fat=1.0):
    """μπότα: καλάμι και πόδι από το σώμα, χωρίς δάχτυλα, και χωριστή σόλα ➜ (P, F, W), (Ps, Fs)"""
    P = r.P
    f = np.maximum(P[:, 1] - top, -P[:, 0] * side + 0.004)
    Q, F, W = clip_mesh(P, r.F, f, r.W)
    foot = smooth(0.13, 0.05, Q[:, 1])
    Q = relax(Q, F, 14, 0.5)
    N = vnorm(Q, F)
    Q = Q + N * (off * (1 - 0.25 * foot))[:, None]
    c = Q[foot > 0.5].mean(0)
    Q[:, 0] = c[0] + (Q[:, 0] - c[0]) * (1 + (0.1 * fat) * foot)
    Q[:, 1] = np.maximum(Q[:, 1], sole * 0.9)
    # μύτη πιο φουσκωτή
    toe = smooth(c[2] + 0.02, c[2] + 0.1, Q[:, 2]) * foot
    Q[:, 1] += toe * 0.012 * smooth(sole, 0.06, Q[:, 1])
    # σόλα: περίγραμμα του ποδιού από κάτω
    import cv2

    b = Q[Q[:, 1] < 0.055][:, [0, 2]]
    h = cv2.convexHull((b * 1e4).astype(np.float32)).reshape(-1, 2) / 1e4
    m = h.mean(0)
    h = curve(np.c_[h[:, 0], 0 * h[:, 0], h[:, 1]], 22, closed=True)[:, [0, 2]]
    h = m + (h - m) * 1.03
    u, v = h[1] - h[0], h[2] - h[1]
    if u[0] * v[1] - u[1] * v[0] > 0:
        h = h[::-1]
    n = len(h)
    heel = smooth(m[1] - 0.035, m[1] - 0.05, h[:, 1])
    lo_ = [(x, 0.0, z) for (x, z) in h]
    mid = [(m[0] + (x - m[0]) * 1.03, sole * 0.55, m[1] + (z - m[1]) * 1.03) for (x, z) in h]
    up = [(x, sole * 1.2, z) for x, z in h]
    S = np.array(lo_ + mid + up)
    Fs = []
    for a in (0, 1):
        for i in range(n):
            j = (i + 1) % n
            Fs.append((a * n + i, a * n + j, (a + 1) * n + j, (a + 1) * n + i))
    Fs.append(tuple(range(n))[::-1])
    return (Q, F, W), (S, Fs)


def legs_w(r, top=1.0, low=0.74, k=0.9, side=0.1, calf=0.4):
    """βάρη για φούστα ή ρόμπα: πάνω ακολουθεί τη λεκάνη, κάτω τα δύο πόδια"""

    def f(P):
        W = np.zeros((len(P), len(r.names)))
        x, y = P[:, 0], P[:, 1]
        w = smooth(top, low, y) * k
        s = smooth(-side, side, x)
        c = smooth(0.52, 0.24, y) * calf
        u = smooth(1.04, 1.3, y)
        ix = r.ix
        W[:, ix["thigh_l"]] = w * s * (1 - c)
        W[:, ix["calf_l"]] = w * s * c
        W[:, ix["thigh_r"]] = w * (1 - s) * (1 - c)
        W[:, ix["calf_r"]] = w * (1 - s) * c
        W[:, ix["pelvis"]] = (1 - w) * (1 - u)
        W[:, ix["spine_02"]] = (1 - w) * u
        return W

    return f


def waist_w(r):
    return {"pelvis": 0.6, "spine_01": 0.4}


def ringcut(P, y, tree=None, n=64, off=0.0, cx=0.0, cz=0.0, reach=0.6):
    """οριζόντια τομή μιας επιφάνειας στο ύψος y: η εξωτερική ακτίνα σε κάθε γωνία (0 μπροστά)"""
    out = []
    for k in range(n):
        a = 2 * math.pi * k / n
        d = Vector((math.sin(a), 0, math.cos(a)))
        h = tree.ray_cast(Vector((cx, y, cz)) + d * reach, -d, reach)
        out.append((h[0] - Vector((cx, y, cz))).length + off if h[0] is not None else np.nan)
    R = np.array(out)
    bad = np.isnan(R)
    if bad.all():
        return None
    if bad.any():
        i = np.arange(n)
        R[bad] = np.interp(i[bad], i[~bad], R[~bad], period=n)
    return R


def around(tree, c, axis, n=40, front=(0, 0, 1), rmax=0.3, off=0.0, soft=1, a0=0.0):
    """δαχτυλίδι γύρω από ένα σημείο, πάνω στην εξωτερική επιφάνεια, στο επίπεδο κάθετο στον άξονα ➜ σημεία, κατευθύνσεις"""
    c, ax = np.asarray(c, float), unit(axis)
    f = unit(np.asarray(front, float) - ax * np.dot(front, ax))
    s = np.cross(ax, f)
    D = np.array([f * math.cos(a) + s * math.sin(a) for a in a0 + np.linspace(0, 2 * math.pi, n, endpoint=False)])
    R = []
    for d in D:
        h = tree.ray_cast(Vector(c + d * rmax), Vector(-d), rmax)
        R.append(np.linalg.norm(np.array(h[0]) - c) if h[0] is not None else np.nan)
    R = np.array(R)
    b = np.isnan(R)
    if b.any() and not b.all():
        i = np.arange(n)
        R[b] = np.interp(i[b], i[~b], R[~b], period=n)
    for _ in range(soft):
        R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
    return c + D * (R + off)[:, None], D


def rim_loops(F, n):
    """οι άκρες ενός ρούχου σαν κλειστές διαδρομές κορυφών"""
    _, rim = topo(F, n)
    left, out = {i for i in range(n) if rim[i]}, []
    while left:
        i = left.pop()
        L = [i]
        while True:
            q = [j for j in rim[L[-1]] if j in left]
            if not q:
                break
            left.discard(q[0])
            L.append(q[0])
        if len(L) > 5:
            out.append(L)
    return out


def rivets(tree, pts, r=0.006, up=None, seg=8, h=0.5):
    """καρφιά: μισές σφαίρες πάνω σε επιφάνεια ➜ (P, F) για το πυκνό σχήμα ή πίνακες"""
    A, N = drape_on(pts, tree, 0.0, up)
    out = []
    for p, n in zip(A, N):
        n = unit(n)
        x = unit(np.cross(n, (0.13, 0.91, 0.37)))
        m = np.eye(4)
        m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, n, np.cross(x, n), p
        out.append(m)
    return out


def dome(r=0.006, h=0.55, seg=10, rings=3):
    return lathe([(r * math.cos(a), r * h * math.sin(a) if i else -r * 0.4) for i, a in enumerate(np.linspace(0, math.pi / 2, rings + 1)[:-1])] + [(0, r * h)], seg)


def spread_inst(shape, mats):
    """ένα σχήμα σε πολλές θέσεις, ενωμένο (για πυκνά κομμάτια)"""
    P, F = shape[:2]
    return join([(apply(m, P), F) for m in mats])


def stitches(path, normals, step=0.014, L=0.009, w=0.0022, lean=0.0, lift=0.0012):
    """βελονιές κατά μήκος μιας γραμμής· lean: πόσο λοξά (1: κάθετα στη ραφή)"""
    P = np.asarray(path, float)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    n = max(2, int(d[-1] / step))
    s = (np.arange(n) + 0.5) * d[-1] / n
    C = np.stack([np.interp(s, d, P[:, k]) for k in range(3)], 1)
    U = unit(np.stack([np.interp(s, d, np.asarray(normals)[:, k]) for k in range(3)], 1))
    T, B, N = frames(C, U)
    out = []
    for c, t, b, u in zip(C, T, B, N):
        a = unit(t * (1 - lean) + b * lean)
        q = [c - a * L / 2 - u * 0.001, c - a * L * 0.25 + u * lift, c + a * L * 0.25 + u * lift, c + a * L / 2 - u * 0.001]
        out.append(sweep(q, ring(w, 6), up=u))
    return join(out)


def buckle(w=0.06, h=0.07, t=0.008, prong=True):
    """πόρπη στο επίπεδο x,y που κοιτά προς +z"""
    c = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    path = curve([(x * k1, y * k2, 0) for (x, y) in c for k1, k2 in ((1, 0.55), (1, 1))][0:0] or [(-w / 2, -h * 0.32, 0), (-w * 0.36, -h / 2, 0), (w * 0.36, -h / 2, 0), (w / 2, -h * 0.32, 0), (w / 2, h * 0.32, 0), (w * 0.36, h / 2, 0), (-w * 0.36, h / 2, 0), (-w / 2, h * 0.32, 0)], 16, closed=True)
    q = [sweep(path, [(t * 0.55, -t * 0.4), (t * 0.55, t * 0.2), (t * 0.25, t * 0.5), (-t * 0.25, t * 0.5), (-t * 0.55, t * 0.2), (-t * 0.55, -t * 0.4)], up=(0, 0, 1), closed=True)]
    if prong:
        q.append(sweep([(-w / 2, 0, t * 0.3), (0, 0, t * 0.75), (w / 2 + t * 0.3, 0, t * 0.55)], ring(t * 0.3, 6), up=(0, 0, 1)))
        q.append(sweep([(-w * 0.02 - w / 2, -h * 0.36, 0), (-w * 0.02 - w / 2, h * 0.36, 0)], ring(t * 0.42, 6), up=(0, 0, 1)))
    return join(q)


def place(shape, at, z, up=(0, 1, 0), k=1.0):
    """βάζει ένα σχήμα σε σημείο ώστε το +z του να κοιτά προς z"""
    z = unit(z)
    x = unit(np.cross(up, z))
    y = np.cross(z, x)
    m = np.eye(4)
    m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x * k, y * k, z * k, at
    return ((apply(m, shape[0]),) + tuple(shape[1:])) if isinstance(shape, tuple) else m


def bevel(o, w=0.003, seg=1, ang=35):
    return baked(o, ("BEVEL", dict(width=w, segments=seg, limit_method="ANGLE", angle_limit=math.radians(ang))))


def thin(o, ratio):
    """λιγότερα τρίγωνα χωρίς να χαλάσει το περίγραμμα"""
    return baked(o, ("DECIMATE", dict(ratio=ratio, use_collapse_triangulate=True)))


def inst_show():
    """για προβολή χωρίς ψήσιμο: δείχνει τα πυκνά κομμάτια και τα επαναλαμβανόμενα στις θέσεις τους"""
    for q in Part.all:
        if q.inst is not None:
            for m in q.inst:
                o = bpy.data.objects.new("i", q.lo.data)
                bpy.context.scene.collection.objects.link(o)
                o.matrix_world = Matrix(m)
            q.lo.hide_render = True
        elif q.hi:
            q.lo.hide_render = True


def finish(r, name, N=2048, size=1024, spp=6, extras=None, views=True, qc=86, qn=88, orm=512, extra=None, grade=None):
    """ξετύλιγμα, ψήσιμο, αρχείο, και εικόνα ελέγχου του τελικού μοντέλου σε στάσεις του παιχνιδιού"""
    import pickle

    unwrap()
    B = bake(N, spp)
    G = collect(r)
    pickle.dump((B, G, r.S, r.poses, r.prop), open(HERE + "/out/%s.pkl" % name, "wb"))
    if grade:
        grade(B, G)
    pics = pictures(B, size)
    ex = dict(name=name, prop=r.prop, **(extras or {}))
    ex["fingers"] = {n: finger_quat(r, n, R) for n, R in r.poses.items() if n.split("_")[0] in FINGERS + ["thumb"]}
    glb("out/mon_%s.glb" % name, G, pics, ex, qn=qn, qc=qc, orm=orm)
    from PIL import Image

    Image.fromarray(np.hstack([pics["col"][..., :3], pics["nor"], pics["orm"]])).resize((1536, 512)).save("out/%s_maps.jpg" % name, quality=88)
    if views:
        for o in list(bpy.data.objects):
            if o.type == "MESH":
                drop(o)
        poses = [("Idle_Loop", 0.0), ("Walk_Loop", 0.33), ("Walk_Loop", 1.0)]
        ims = []
        for i, (c, t) in enumerate(poses):
            o = preview(G, pics, r.clip(c, t, extra), "p%d" % i)
            a = (0.35, 0.8, math.pi + 0.5)[i]
            shot("/tmp/_p%d.png" % i, (5.6 * math.sin(a), 1.2, 5.6 * math.cos(a)), (0, 0.95, 0), (420, 720), 92, 24)
            ims.append(Image.open("/tmp/_p%d.png" % i).convert("RGB"))
            drop(o)
        W = Image.new("RGB", (1260, 720))
        [W.paste(im, (420 * i, 0)) for i, im in enumerate(ims)]
        W.save("out/%s_game.jpg" % name, quality=90)
        log("εικόνα out/%s_game.jpg" % name)
    return G, pics


def finger_quat(r, n, R):
    """η στροφή ενός δαχτύλου στους δικούς του άξονες, όπως τη θέλει το παιχνίδι (x, y, z, w)"""
    i = r.ix[n]
    W, Wp = r.W1[i], r.W1[r.par[i]]
    m = np.eye(4)
    for ax, d in R:
        m = m @ rot(ax, d)
    loc = np.linalg.inv(Wp[:3, :3]) @ m[:3, :3] @ W[:3, :3]
    q = Matrix(loc).to_quaternion()
    return [round(v, 5) for v in (q.x, q.y, q.z, q.w)]
