# Εργαστήριο χαρακτήρων: φτιάχνει τα τέρατα του παιχνιδιού από την αρχή, με το Blender ως βιβλιοθήκη (pip install bpy).
#
# Όλα είναι σε μέτρα και στους άξονες του παιχνιδιού: +y πάνω, +z μπροστά, +x το αριστερό χέρι του χαρακτήρα.
# Ο σκελετός είναι του ήρωα (το παλιό hero.glb, δες README), ώστε να παίζουν οι ίδιες κινήσεις. Κάθε χαρακτήρας:
#   1. στήνεται σε φυσική στάση με τα χέρια κατεβασμένα (Rig.pose), όπου ράβονται ρούχα και οπλισμός
#   2. κάθε κομμάτι (Part) έχει ένα ελαφρύ σχήμα για το παιχνίδι και, όπου χρειάζεται, ένα πυκνό για το ανάγλυφο
#   3. ψήνονται οι εικόνες: χρώμα, ανάγλυφο, τραχύτητα/μέταλλο/λάμψη
#   4. το σχήμα γυρίζει στη στάση του σκελετού και γράφεται ένα .glb
import bpy, json, math, os, time
import numpy as np
from mathutils import Matrix, Vector, Quaternion, noise as mnoise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
T0 = time.time()


def log(*a):
    print("[%5.1f]" % (time.time() - T0), *a, flush=True)


# ---------------------------------------------------------------- αριθμητικά
def V3(*a):
    return np.array(a, dtype=float)


def smooth(a, b, v):
    t = np.clip((np.asarray(v, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lerp(a, b, k):
    return a + (b - a) * k


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def rot(axis, deg):
    a = {"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}[axis] if isinstance(axis, str) else axis
    return np.array(Matrix.Rotation(math.radians(deg), 4, Vector(a)))


def trans(v):
    m = np.eye(4)
    m[:3, 3] = v
    return m


def apply(m, P):
    P = np.asarray(P, float)
    return P @ m[:3, :3].T + m[:3, 3]


def trs(t, r, s):
    return np.array(Matrix.LocRotScale(Vector(t), Quaternion((r[3], r[0], r[1], r[2])), Vector(s)))


def fbm(P, f=1.0, oct=3, seed=0.0):
    """ομαλός θόρυβος −1..1 σε σημεία Nx3"""
    P = np.asarray(P, float) * f + seed * 7.31
    return np.array([mnoise.fractal(Vector(p), 1.0, 2.0, oct) for p in P])


# ---------------------------------------------------------------- σκελετός
FINGERS = ["index", "middle", "ring", "pinky"]


class Rig:
    """Ο σκελετός του ήρωα με άλλες αναλογίες (prop: πολλαπλασιαστής της απόστασης κάθε άρθρωσης από τη γονική)."""

    def __init__(s, prop=None, off=None):
        d = json.load(open(HERE + "/body.json"))
        s.names = d["joints"]
        s.ix = {n: i for i, n in enumerate(s.names)}
        s.par = [s.ix.get(n["parent"], -1) for n in d["nodes"]]
        s.prop, s.off = prop or {}, off or {}
        s.L0 = [(np.array(n["t"], float), n["r"], n["s"]) for n in d["nodes"]]
        s.W0 = s.fk([trs(*q) for q in s.L0])
        s.L1 = [(t * s.prop.get(n, 1) + np.array(s.off.get(n, (0, 0, 0)), float), r, k) for n, (t, r, k) in zip(s.names, s.L0)]
        s.W1 = s.fk([trs(*q) for q in s.L1])
        s.J = {n: s.W1[i][:3, 3].copy() for n, i in s.ix.items()}
        # σώμα: ενωμένες κορυφές
        P, inv = np.unique(np.round(np.array(d["pos"]) * 5e4).astype(int), axis=0, return_inverse=True)
        inv = inv.ravel()
        n = len(P)
        s.P0 = np.zeros((n, 3))
        s.P0[inv] = np.array(d["pos"])
        s.W = np.zeros((n, len(s.names)))
        ji, jw = np.array(d["ji"]).astype(int), np.array(d["jw"], float)
        for k in range(4):
            s.W[inv, ji[:, k]] = 0
        first = np.full(n, -1)
        for i, q in enumerate(inv):
            if first[q] < 0:
                first[q] = i
        for k in range(4):
            np.add.at(s.W, (np.arange(n), ji[first, k]), jw[first, k])
        s.W /= s.W.sum(1, keepdims=True)
        F = inv[np.array(d["idx"]).reshape(-1, 3)]
        ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
        s.F = F[ok]
        s.FUV = np.array(d["uv"])[np.array(d["idx"]).reshape(-1, 3)][ok]
        # το σώμα στις νέες αναλογίες
        D = np.array([s.W1[i] @ np.linalg.inv(s.W0[i]) for i in range(len(s.names))])
        s.P1 = s.skin(s.P0, s.W, D)
        s.S = np.array([np.eye(4)] * len(s.names))
        s.poses = {}

    def fk(s, L):
        W = [None] * len(L)
        for i in range(len(L)):
            W[i] = L[i] if s.par[i] < 0 else W[s.par[i]] @ L[i]
        return np.array(W)

    @staticmethod
    def skin(P, W, S):
        M = np.einsum("ij,jkl->ikl", W, S)
        return np.einsum("ikl,il->ik", M[:, :3, :3], P) + M[:, :3, 3]

    @staticmethod
    def unskin(P, W, S, N=None):
        M = np.linalg.inv(np.einsum("ij,jkl->ikl", W, S))
        Q = np.einsum("ikl,il->ik", M[:, :3, :3], P) + M[:, :3, 3]
        if N is None:
            return Q
        A = np.transpose(np.linalg.inv(M[:, :3, :3]), (0, 2, 1))
        return Q, unit(np.einsum("ikl,il->ik", A, N))

    def weight(s, *names):
        """άθροισμα βαρών των κοκάλων που αρχίζουν με κάποιο από τα ονόματα"""
        return s.W[:, [i for i, n in enumerate(s.names) if any(n.startswith(q) for q in names)]].sum(1)

    def pose(s, R):
        """R: κόκαλο ➜ λίστα στροφών (άξονας, μοίρες) γύρω από την άρθρωση, στους άξονες του μοντέλου"""
        s.poses = R
        M = [None] * len(s.names)
        for i, n in enumerate(s.names):
            m = np.eye(4) if s.par[i] < 0 else M[s.par[i]].copy()
            p = s.W1[i][:3, 3]
            for ax, deg in R.get(n, []):
                m = m @ trans(p) @ rot(ax, deg) @ trans(-p)
            M[i] = m
        s.S = np.array(M)
        s.P = s.skin(s.P1, s.W, s.S)
        s.PJ = {n: apply(s.S[i], s.W1[i][:3, 3]) for n, i in s.ix.items()}
        return s

    def clip(s, name, t, extra=None):
        """πίνακες σκελετού σε μια στιγμή έτοιμης κίνησης· extra: διορθώσεις στάσης όπως στο παιχνίδι"""
        A = json.load(open(HERE + "/anims.json")) if not hasattr(s, "_a") else s._a
        s._a = A
        T = A[name]["T"]
        L = []
        for i, n in enumerate(s.names):
            tr, r, k = s.L1[i]
            q = T.get(n + ".rotation")
            if q and not (n[:-2].rsplit("_", 1)[0] in FINGERS + ["thumb"]):
                j = min(np.searchsorted(q["t"], t % A[name]["d"]), len(q["t"]) - 1)
                r = q["v"][j]
            q = T.get(n + ".translation")
            if q and n == "pelvis":
                j = min(np.searchsorted(q["t"], t % A[name]["d"]), len(q["t"]) - 1)
                kk = np.linalg.norm(s.L1[i][0]) / np.linalg.norm(A["pelvis"])
                tr = np.array(q["v"][j]) * kk
            L.append([np.array(tr, float), r, k])
        W = s.fk([trs(*q) for q in L])
        # δάχτυλα και διορθώσεις: στροφές στους άξονες του μοντέλου σε όρθια στάση
        M = np.array([W[i] @ np.linalg.inv(s.W1[i]) for i in range(len(L))])
        for src in (extra or {},):
            pass
        fix = dict(extra or {})
        for n, R in s.poses.items():
            if n.split("_")[0] in FINGERS + ["thumb"]:
                fix[n] = R
        if fix:
            out = [None] * len(L)
            for i, n in enumerate(s.names):
                loc = M[i] if s.par[i] < 0 else np.linalg.inv(M[s.par[i]]) @ M[i]
                p = s.W1[i][:3, 3]
                for ax, deg in fix.get(n, []):
                    loc = loc @ trans(p) @ rot(ax, deg) @ trans(-p)
                out[i] = loc if s.par[i] < 0 else out[s.par[i]] @ loc
            M = np.array(out)
        return M


# ---------------------------------------------------------------- αντικείμενα
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.gravity = (0, -9.81, 0)
    w = bpy.data.worlds.new("w")
    sc.world = w
    sc.view_settings.view_transform = "Standard"
    return sc


def orient(P, F, uv=None, mode="vol"):
    """γυρίζει όσα συνεκτικά κομμάτια κοιτούν προς τα μέσα. vol: κλειστά σχήματα και σωλήνες· axis: φύλλα γύρω από το σώμα"""
    P = np.asarray(P, float)
    par = np.arange(len(P))

    def root(i):
        while par[i] != i:
            par[i] = par[par[i]]
            i = par[i]
        return i

    for f in F:
        a = root(f[0])
        for i in f[1:]:
            par[root(i)] = a
    comp = {}
    for k, f in enumerate(F):
        comp.setdefault(root(f[0]), []).append(k)
    flip = set()
    for ks in comp.values():
        ids = np.unique(np.concatenate([np.asarray(F[k]) for k in ks]))
        c = P[ids].mean(0)
        s = 0.0
        for k in ks:
            f = F[k]
            for i in range(2, len(f)):
                a, b, d = P[f[0]], P[f[i - 1]], P[f[i]]
                if mode == "axis":
                    m = (a + b + d) / 3
                    s += np.dot(np.cross(b - a, d - a), (m[0], 0, m[2] + 0.02))
                else:
                    s += np.dot(a - c, np.cross(b - c, d - c))
        if s < 0:
            flip.update(ks)
    if not flip:
        return F, uv
    G, U, n = [], [], 0
    for k, f in enumerate(F):
        u = None if uv is None else uv[n : n + len(f)]
        n += len(f)
        G.append(tuple(f)[::-1] if k in flip else f)
        if uv is not None:
            U.append(u[::-1] if k in flip else u)
    return G, (np.concatenate(U) if uv is not None else None)


def mesh(name, P, F, uv=None, smooth_=True, face="vol"):
    F = [tuple(int(i) for i in f) for f in F]
    if face:
        F, uv = orient(P, F, uv, face)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, p)) for p in P], [], [tuple(int(i) for i in f) for f in F])
    me.validate(clean_customdata=False)
    if smooth_:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if uv is not None:
        l = me.uv_layers.new(name="uv")
        l.data.foreach_set("uv", np.asarray(uv, np.float32).ravel())
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def verts(o, ev=False):
    me = o.data
    P = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", P)
    return P.reshape(-1, 3).astype(float)


def norms(o):
    me = o.data
    P = np.empty(len(me.vertices) * 3, np.float32)
    me.vertex_normals.foreach_get("vector", P)
    return P.reshape(-1, 3).astype(float)


def faces(o):
    return [tuple(p.vertices) for p in o.data.polygons]


def set_verts(o, P):
    o.data.vertices.foreach_set("co", np.asarray(P, np.float32).ravel())
    o.data.update()


def evald(o, name=None):
    """το αντικείμενο με τους τροποποιητές του εφαρμοσμένους"""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    q = bpy.data.objects.new(name or o.name + "_e", me)
    bpy.context.scene.collection.objects.link(q)
    return q


def mod(o, kind, **k):
    m = o.modifiers.new(kind.lower(), kind)
    for a, v in k.items():
        setattr(m, a, v)
    return m


def drop(*obs):
    for o in obs:
        if o is None:
            continue
        me = o.data
        bpy.data.objects.remove(o)
        if me and me.users == 0:
            bpy.data.meshes.remove(me)


def baked(o, *mods):
    """εφαρμόζει τροποποιητές και κρατά το αποτέλεσμα στη θέση του αρχικού"""
    for kind, k in mods:
        mod(o, kind, **k)
    q = evald(o, o.name)
    n = o.name
    drop(o)
    q.name = n
    return q


def subset(P, F, keep):
    """κρατά τα τρίγωνα keep και ξαναριθμεί· επιστρέφει θέσεις, τρίγωνα, παλιούς αριθμούς κορυφών"""
    F = np.asarray(F)[keep]
    ids, inv = np.unique(F.ravel(), return_inverse=True)
    return np.asarray(P)[ids], inv.reshape(F.shape), ids


def bvh(*obs):
    P, F, n = [], [], 0
    for o in obs:
        if isinstance(o, tuple):
            p, f = o
            p = np.asarray(p)
            f = [tuple(int(i) + n for i in q) for q in f]
        else:
            p, f = verts(o), [tuple(i + n for i in q) for q in faces(o)]
        P += [tuple(q) for q in p]
        F += f
        n += len(p)
    return BVHTree.FromPolygons(P, F)


# ---------------------------------------------------------------- εικόνα για έλεγχο
def look(cam, eye, at):
    eye, at = Vector(eye), Vector(at)
    f = (at - eye).normalized()
    r = f.cross(Vector((0, 1, 0))).normalized()
    u = r.cross(f)
    cam.matrix_world = Matrix(((r.x, u.x, -f.x, eye.x), (r.y, u.y, -f.y, eye.y), (r.z, u.z, -f.z, eye.z), (0, 0, 0, 1)))


def lights(kind="dark"):
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(o)

    def area(at, to, size, e, c):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.color, l.size = e, c, size
        o = bpy.data.objects.new("l", l)
        bpy.context.scene.collection.objects.link(o)
        look(o, at, to)

    w = bpy.context.scene.world
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
    if kind == "clay":
        area((2.2, 3.2, 3.2), (0, 1, 0), 1.6, 150, (1, 0.97, 0.92))
        area((-3, 2, 1.4), (0, 1, 0), 2, 50, (0.8, 0.88, 1))
        area((0, 2.6, -3), (0, 1.2, 0), 2, 90, (1, 1, 1))
        bg.inputs[0].default_value = (0.05, 0.055, 0.065, 1)
    else:
        area((1.4, 2.6, 3.0), (0, 1.1, 0), 0.9, 95, (1, 0.93, 0.82))
        area((-2.4, 2.2, 0.6), (0, 1.2, 0), 0.9, 75, (1, 0.12, 0.06))
        area((1.6, 3.2, -2.2), (0, 1.3, 0), 1.2, 160, (0.45, 0.62, 1))
        bg.inputs[0].default_value = (0.012, 0.014, 0.02, 1)


def shot(path, eye, at=(0, 0.95, 0), size=(420, 720), lens=50, spp=20, kind="dark"):
    sc = bpy.context.scene
    lights(kind)
    cam = sc.camera
    if not cam:
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        sc.collection.objects.link(cam)
        sc.camera = cam
    cam.data.lens = lens
    cam.data.sensor_fit = "VERTICAL"
    cam.data.sensor_height = 36
    look(cam, eye, at)
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.cycles.samples = spp
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    sc.render.filepath = path
    sc.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)


def sheet(path, views, size=(420, 720), **k):
    """πολλές όψεις σε μία εικόνα"""
    from PIL import Image

    ims = []
    for i, (eye, at) in enumerate(views):
        p = "/tmp/_v%d.png" % i
        shot(p, eye, at, size, **k)
        ims.append(Image.open(p).convert("RGB"))
    W = Image.new("RGB", (size[0] * len(ims), size[1]))
    for i, im in enumerate(ims):
        W.paste(im, (i * size[0], 0))
    W.save(path, quality=90)
    log("εικόνα", path)


ROUND = lambda h=0.95, d=5.6: [((d * math.sin(a), h + 0.25, d * math.cos(a)), (0, h, 0)) for a in (0.35, math.pi / 2, math.pi + 0.4)]


# ---------------------------------------------------------------- σχήματα
def join(parts):
    """ενώνει (P, F) ή (P, F, UV ανά γωνία)"""
    P, F, U, n = [], [], [], 0
    for q in parts:
        P.append(np.asarray(q[0], float))
        F += [tuple(int(i) + n for i in f) for f in q[1]]
        n += len(q[0])
        if len(q) > 2 and q[2] is not None:
            U.append(np.asarray(q[2], float) + (len(U) * 7.0, 0))
    return (np.concatenate(P), F) + ((np.concatenate(U),) if len(U) == len(parts) else ())


def grid(P, closed=False, flip=False, cuts=1):
    """πλέγμα σειρές×στήλες ➜ P, F, UV σε μέτρα (closed: ενώνεται γύρω-γύρω· cuts: σε πόσα φύλλα μοιράζεται η υφή)"""
    P = np.asarray(P, float)
    R, C = P.shape[:2]
    F, U = [], []
    # μήκη για υφή χωρίς παραμόρφωση
    Q = np.concatenate([P, P[:, :1]], 1) if closed else P
    dv = np.linalg.norm(np.diff(Q, axis=0), axis=2).mean(1)
    du = np.linalg.norm(np.diff(Q, axis=1), axis=2)
    v = np.concatenate([[0], -np.cumsum(dv)])
    wid = du.sum(1)
    nC = C if closed else C - 1
    cum = np.concatenate([np.zeros((R, 1)), np.cumsum(du, 1)], 1)
    lim = np.round(np.linspace(0, nC, cuts + 1)).astype(int)
    for r in range(R - 1):
        for c in range(nC):
            c1 = (c + 1) % C
            f = (r * C + c, (r + 1) * C + c, (r + 1) * C + c1, r * C + c1)
            k = np.searchsorted(lim, c, "right") - 1
            a, b = lim[k], lim[k + 1]
            u = lambda rr, cc: (cum[rr, cc] - (cum[rr, a] + cum[rr, b]) / 2 + k * 3.0, v[rr])
            uv = [u(r, c), u(r + 1, c), u(r + 1, c + 1), u(r, c + 1)]
            if flip:
                f, uv = f[::-1], uv[::-1]
            F.append(f)
            U += uv
    return P.reshape(-1, 3), F, np.array(U)


def frames(path, up=None, closed=False):
    """εφαπτομένη, πλάγιο και πάνω διάνυσμα κατά μήκος μιας διαδρομής· up: κάθετες (π.χ. της επιφάνειας)"""
    P = np.asarray(path, float)
    T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    T = unit(T)
    if up is None:
        u = V3(0, 1, 0) if abs(T[0][1]) < 0.9 else V3(0, 0, 1)
        N = []
        for t in T:
            u = unit(u - t * np.dot(u, t))
            N.append(u)
        N = np.array(N)
    else:
        N = np.asarray(up, float)
        N = np.broadcast_to(N, P.shape).copy()
        N = unit(N - T * (N * T).sum(1, keepdims=True))
    return T, np.cross(T, N), N


def sweep(path, prof, up=None, closed=False, caps=True, scale=None, bottom=True, chunk=0.26):
    """διατομή prof [(πλάγια, ύψος)] που τρέχει πάνω σε διαδρομή ➜ P, F, UV. bottom=False: χωρίς την κάτω όψη που δεν φαίνεται"""
    P = np.asarray(path, float)
    T, B, N = frames(P, up, closed)
    prof = np.asarray(prof, float)
    k = np.ones(len(P)) if scale is None else np.asarray(scale, float)
    G = P[:, None] + (B[:, None] * prof[None, :, :1] + N[:, None] * prof[None, :, 1:]) * k[:, None, None]
    n, m = len(P), len(prof)
    per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([prof, prof[:1]]), axis=0), axis=1))]) * k.mean()
    ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([P, P[:1]]), axis=0), axis=1))])
    F, U = [], []
    nn = n if closed else n - 1
    parts = max(1, int(round(ln[nn] / chunk))) if chunk else 1
    lim = np.round(np.linspace(0, nn, parts + 1)).astype(int)
    for i in range(nn):
        j = (i + 1) % n
        o = np.searchsorted(lim, i, "right") * 1.0
        for a in range(m if bottom else m - 1):
            b = (a + 1) % m
            F.append((i * m + a, i * m + b, j * m + b, j * m + a))
            U += [(per[a] + o, ln[i]), (per[a + 1] + o, ln[i]), (per[a + 1] + o, ln[i + 1]), (per[a] + o, ln[i + 1])]
    if caps and not closed and bottom:
        for ids, x in ((list(range(m))[::-1], -1.0), ([(n - 1) * m + a for a in range(m)], -2.0)):
            F.append(tuple(ids))
            kk = k[0] if x == -1.0 else k[-1]
            U += [(prof[i % m][0] * kk + x, prof[i % m][1] * kk) for i in ids]
    return G.reshape(-1, 3), F, np.array(U)


def flat(w, t, b=None):
    """διατομή λουριού: πλάτος w, πάχος t, σπασμένες ακμές"""
    b = min(w * 0.14, t * 0.9) if b is None else b
    return [(w / 2, 0), (w / 2, t * 0.55), (w / 2 - b, t), (-w / 2 + b, t), (-w / 2, t * 0.55), (-w / 2, 0)]


def ring(r, seg=12, k=1.0):
    return [(r * math.cos(a), r * k * math.sin(a)) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]


def lathe(prof, seg=20, sx=1.0, sz=1.0, at=(0, 0, 0), a0=0.0):
    """prof [(ακτίνα, ύψος)] από κάτω προς τα πάνω· ακτίνα 0 στις άκρες κλείνει το σχήμα ➜ P, F, UV"""
    P, F, U, rows = [], [], [], []
    ln = np.concatenate([[0], np.cumsum([math.dist(p, q) for p, q in zip(prof, prof[1:])])])
    for r, y in prof:
        if r < 1e-6:
            rows.append([len(P)])
            P.append((0, y, 0))
        else:
            rows.append(list(range(len(P), len(P) + seg)))
            for i in range(seg):
                a = a0 + 2 * math.pi * i / seg
                P.append((r * math.sin(a) * sx, y, r * math.cos(a) * sz))
    # επίπεδοι δίσκοι: ακτινωτή υφή· τοιχώματα: ξετυλιγμένη
    for k, (A, B) in enumerate(zip(rows, rows[1:])):
        (ra, ya), (rb, yb) = prof[k], prof[k + 1]
        disc = abs(ra - rb) > 1.2 * abs(yb - ya)
        rm = max(ra, rb)
        w = 2 * math.pi / seg

        def uv(i, r, l):
            if disc:
                return (r * math.sin(i * w) + 2.0 * k, r * math.cos(i * w))
            return ((i - seg / 2) * w * lerp(r, rm, 0.35) + 40.0, l)

        for i in range(seg):
            j = (i + 1) % seg
            if len(A) == 1:
                F.append((A[0], B[j], B[i]))
                U += [uv(i + 0.5, 0, ln[k]), uv(i + 1, rb, ln[k + 1]), uv(i, rb, ln[k + 1])]
            elif len(B) == 1:
                F.append((A[i], A[j], B[0]))
                U += [uv(i, ra, ln[k]), uv(i + 1, ra, ln[k]), uv(i + 0.5, 0, ln[k + 1])]
            else:
                F.append((A[i], A[j], B[j], B[i]))
                U += [uv(i, ra, ln[k]), uv(i + 1, ra, ln[k]), uv(i + 1, rb, ln[k + 1]), uv(i, rb, ln[k + 1])]
    return np.array(P, float) + np.array(at), F, np.array(U)


def box(sx, sy, sz, at=(0, 0, 0)):
    P = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float) * (sx / 2, sy / 2, sz / 2) + np.array(at)
    return P, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]


def plate(out, t, holes=()):
    """επίπεδο σχήμα (περίγραμμα x,y) με πάχος t στον z· λοξεμένες ακμές με bevel από τον καλούντα"""
    import bmesh

    bm = bmesh.new()
    loops = [out] + list(holes)
    edges = []
    for L in loops:
        vs = [bm.verts.new((x, y, 0)) for x, y in L]
        edges += [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.triangle_fill(bm, edges=edges, use_beauty=True, use_dissolve=False)
    geom = bm.faces[:]
    r = bmesh.ops.extrude_face_region(bm, geom=geom)
    vv = [v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=vv, vec=(0, 0, t))
    for v in bm.verts:
        v.co.z -= t / 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.verts.index_update()
    P = np.array([v.co[:] for v in bm.verts])
    F = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return P, F


def link(L=0.05, W=0.034, r=0.0055, seg=10, sec=5):
    """κρίκος αλυσίδας κατά μήκος του z"""
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    hw, hl = W / 2 - r, L / 2 - r
    st = max(0, hl - hw)
    path = np.stack([hw * np.cos(a), 0 * a, hw * np.sin(a) + np.sign(np.round(np.sin(a), 6)) * st], 1)
    return sweep(path, ring(r, sec), up=(0, 1, 0), closed=True)


def chain(path, L=0.05, W=0.034, r=0.0055, up=None, roll=0.0, sag=1.0):
    """πίνακες θέσης για κάθε κρίκο πάνω σε μια διαδρομή"""
    P = np.asarray(path, float)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    pitch = L - 2 * r * 1.25
    n = int(d[-1] // pitch)
    s = (np.arange(n) + 0.5) * d[-1] / n
    C = np.stack([np.interp(s, d, P[:, k]) for k in range(3)], 1)
    U = None
    if up is not None:
        U = np.stack([np.interp(s, d, np.broadcast_to(up, P.shape)[:, k]) for k in range(3)], 1)
    T, B, N = frames(C, U)
    out = []
    for i in range(n):
        a = math.radians(45 if i % 2 else -45) + roll
        y = N[i] * math.cos(a) + B[i] * math.sin(a)
        x = np.cross(y, T[i])
        m = np.eye(4)
        m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, y, T[i], C[i]
        out.append(m)
    return out


def curve(pts, n=40, closed=False):
    """ομαλή καμπύλη (Catmull-Rom) από λίγα σημεία, με ίσα βήματα"""
    P = np.asarray(pts, float)
    m = len(P)
    out = []
    K = 24
    rng = range(m) if closed else range(m - 1)
    for i in rng:
        g = lambda j: P[j % m] if closed else P[min(max(j, 0), m - 1)]
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.linspace(0, 1, K, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(P[-1])
    out = np.array(out)
    Q = np.concatenate([out, out[:1]]) if closed else out
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))])
    s = np.linspace(0, d[-1], n, endpoint=not closed)
    return np.stack([np.interp(s, d, Q[:, k]) for k in range(3)], 1)


def line(pts, n=40):
    """τεθλασμένη με ίσα βήματα"""
    P = np.asarray(pts, float)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    s = np.linspace(0, d[-1], n)
    return np.stack([np.interp(s, d, P[:, k]) for k in range(3)], 1)


def drape_on(path, tree, off=0.004, up=None, reach=0.2, back=None):
    """φέρνει μια διαδρομή πάνω σε επιφάνεια· επιστρέφει σημεία και κάθετες"""
    A, N = [], []
    for i, p in enumerate(np.asarray(path, float)):
        if up is not None:
            d = Vector(unit(np.broadcast_to(up, np.shape(path))[i]))
            h = tree.ray_cast(Vector(p) + d * reach, -d, reach * 2)
        else:
            h = tree.find_nearest(Vector(p))
        if h[0] is None:
            h = tree.find_nearest(Vector(p))
        n = h[1]
        if up is not None and n.dot(d) < 0:
            n = -n
        A.append(np.array(h[0] + n * off))
        N.append(np.array(n))
    N = np.array(N)
    for _ in range(3):
        N[1:-1] = unit(N[:-2] + 2 * N[1:-1] + N[2:])
    return np.array(A), N


def limb(tree, A, B, t0, t1, rows, seg, off, front=(0, 0, 1), rmax=0.3, prof=None, relax=2):
    """σωλήνας που αγκαλιάζει ένα μέλος: ακτίνες από τον άξονα Α➜Β ως την επιφάνεια· επιστρέφει πλέγμα"""
    A, B = np.asarray(A, float), np.asarray(B, float)
    ax = unit(B - A)
    f = unit(np.asarray(front, float) - ax * np.dot(front, ax))
    s = np.cross(ax, f)
    G = np.zeros((rows, seg))
    for r in range(rows):
        c = A + (B - A) * lerp(t0, t1, r / (rows - 1))
        for k in range(seg):
            a = 2 * math.pi * k / seg
            d = Vector(f * math.cos(a) + s * math.sin(a))
            o, best = Vector(c), 0
            for _ in range(6):
                h = tree.ray_cast(o, d, rmax)
                if h[0] is None:
                    break
                D = (h[0] - Vector(c)).length
                if D > rmax:
                    break
                best = D
                o = h[0] + d * 1e-4
            G[r, k] = best
    for r in range(rows):
        z = G[r] == 0
        if z.any() and not z.all():
            G[r][z] = np.median(G[r][~z])
        elif z.all():
            G[r] = G[r - 1] if r else 0.05
    for _ in range(relax):
        G = (np.roll(G, 1, 1) + 2 * G + np.roll(G, -1, 1)) / 4
        if rows > 2:
            G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    P = np.zeros((rows, seg, 3))
    for r in range(rows):
        c = A + (B - A) * lerp(t0, t1, r / (rows - 1))
        o = off if np.isscalar(off) else np.interp(r / (rows - 1), np.linspace(0, 1, len(off)), off)
        for k in range(seg):
            a = 2 * math.pi * k / seg
            P[r, k] = c + (f * math.cos(a) + s * math.sin(a)) * (G[r, k] + o)
    return P


# ---------------------------------------------------------------- ρούχα από το σώμα
def clip_mesh(P, F, f, *attr):
    """κόβει ένα πλέγμα τριγώνων στη γραμμή f=0 και κρατά το f<=0· οι άκρες βγαίνουν καθαρές"""
    P, f = np.asarray(P, float), np.asarray(f, float)
    f = np.where(np.abs(f) < 1e-7, 0, f)
    nP, nA, ed = [], [[] for _ in attr], {}
    out = []
    n = len(P)

    def cut(a, b):
        k = (min(a, b), max(a, b))
        if k not in ed:
            t = f[k[0]] / (f[k[0]] - f[k[1]])
            ed[k] = n + len(nP)
            nP.append(P[k[0]] + (P[k[1]] - P[k[0]]) * t)
            for q, A in zip(nA, attr):
                q.append(A[k[0]] + (A[k[1]] - A[k[0]]) * t)
        return ed[k]

    for t in F:
        t = [int(i) for i in t]
        s = [f[i] <= 0 for i in t]
        if all(s):
            out.append(tuple(t))
        elif any(s):
            poly = []
            for i in range(3):
                a, b = t[i], t[(i + 1) % 3]
                if f[a] <= 0:
                    poly.append(a)
                if (f[a] < 0 < f[b]) or (f[b] < 0 < f[a]):
                    poly.append(cut(a, b))
            for i in range(2, len(poly)):
                out.append((poly[0], poly[i - 1], poly[i]))
    Q = np.concatenate([P, np.array(nP).reshape(-1, 3)])
    A2 = [np.concatenate([A, np.array(q).reshape((-1,) + A.shape[1:])]) for A, q in zip(attr, nA)]
    ids, inv = np.unique(np.array(out).ravel(), return_inverse=True)
    G = inv.reshape(-1, 3)
    ok = (G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2])
    return (Q[ids], G[ok]) + tuple(A[ids] for A in A2)


def topo(F, n):
    """γείτονες κάθε κορυφής και γείτονες πάνω στο περίγραμμα"""
    nb, cnt = [set() for _ in range(n)], {}
    for f in F:
        for i in range(len(f)):
            a, b = int(f[i]), int(f[(i + 1) % len(f)])
            nb[a].add(b)
            nb[b].add(a)
            k = (min(a, b), max(a, b))
            cnt[k] = cnt.get(k, 0) + 1
    rim = [set() for _ in range(n)]
    for (a, b), c in cnt.items():
        if c == 1:
            rim[a].add(b)
            rim[b].add(a)
    return nb, rim


def relax(P, F, times=10, k=0.5, keep=None, rims=True):
    """λείανση· οι άκρες λειαίνονται μόνο κατά μήκος τους"""
    import scipy.sparse as sp

    P = np.asarray(P, float).copy()
    n = len(P)
    nb, rim = topo(F, n)
    I, Jx, V = [], [], []
    for i in range(n):
        L = rim[i] if rim[i] else nb[i]
        if rim[i] and not rims:
            L = {i}
        for j in L:
            I.append(i), Jx.append(j), V.append(1 / len(L))
    A = sp.csr_matrix((V, (I, Jx)), shape=(n, n))
    m = np.ones(n) if keep is None else 1 - np.asarray(keep, float)
    for _ in range(times):
        P += (A @ P - P) * (k * m)[:, None]
    return P


def vnorm(P, F):
    N = np.zeros_like(P)
    for f in F:
        f = list(f)
        for i in range(2, len(f)):
            a, b, c = P[f[0]], P[f[i - 1]], P[f[i]]
            n = np.cross(b - a, c - a)
            for j in (f[0], f[i - 1], f[i]):
                N[j] += n
    return unit(N)


def clear(P, tree, gap, F=None, times=1):
    """σπρώχνει τα σημεία τουλάχιστον gap έξω από μια επιφάνεια"""
    P = np.asarray(P, float).copy()
    g = np.broadcast_to(gap, len(P))
    for _ in range(times):
        for i, p in enumerate(P):
            h = tree.find_nearest(Vector(p))
            if h[0] is None:
                continue
            d = (Vector(p) - h[0]).dot(h[1])
            if d < g[i]:
                P[i] = p + np.array(h[1]) * (g[i] - d)
    return P


# ---------------------------------------------------------------- ύφασμα
def simulate(o, solids, frames_=40, pin=None, mass=0.35, stretch=15, bend=0.6, shrink=0.0, gap=0.004, friction=6, quality=7, damp=6, self_=False, air=1.2, wind=None):
    """αφήνει ένα ύφασμα να πέσει πάνω στα στερεά και κρατά το αποτέλεσμα"""
    sc = bpy.context.scene
    t = time.time()
    if os.environ.get("QUICK"):
        frames_ = 4
    if pin is not None:
        g = o.vertex_groups.new(name="pin")
        for i, w in enumerate(pin):
            if w > 0:
                g.add([i], float(w), "REPLACE")
    m = o.modifiers.new("cloth", "CLOTH")
    s, c = m.settings, m.collision_settings
    s.quality, s.mass, s.air_damping = quality, mass, air
    s.tension_stiffness = s.compression_stiffness = stretch
    s.shear_stiffness = stretch * 0.6
    s.bending_stiffness = bend
    s.tension_damping = s.compression_damping = s.shear_damping = damp
    s.bending_damping = 0.6
    s.shrink_min = shrink
    if pin is not None:
        s.vertex_group_mass = "pin"
        s.pin_stiffness = 1
    c.use_collision = True
    c.distance_min = gap
    c.collision_quality = 3
    c.use_self_collision = self_
    if self_:
        c.self_distance_min = gap
    for q in solids:
        if "coll" not in q.modifiers:
            q.modifiers.new("coll", "COLLISION")
        q.collision.thickness_outer = gap
        q.collision.cloth_friction = friction
        q.collision.use_culling = False
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames_
    sc.frame_start, sc.frame_end = 1, frames_
    for f in range(1, frames_ + 1):
        sc.frame_set(f)
    q = evald(o, o.name)
    n = o.name
    drop(o)
    q.name = n
    sc.frame_set(1)
    log("ύφασμα", n, len(q.data.vertices), "κορυφές, %.1f δ." % (time.time() - t))
    return q


# ---------------------------------------------------------------- υλικά
def srgb(h):
    """0xRRGGBB ➜ γραμμικό χρώμα"""
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


SOCK = bpy.types.NodeSocket


class Mat:
    """Υλικό από κόμβους του Cycles. Οι συντεταγμένες είναι του μοντέλου σε μέτρα, άρα η υφή συνεχίζει από κομμάτι σε κομμάτι."""

    def __init__(s, name):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.t.nodes.clear()
        s.out = s.t.nodes.new("ShaderNodeOutputMaterial")
        s.co = s.n("TexCoord", out="Object")
        s.nor = s.n("NewGeometry", out="Normal")
        s.y = s.n("SeparateXYZ", {0: s.co}, out=1)
        s.bump_ = None
        s.ch = {"alpha": 1.0, "emi": 0.0}

    def n(s, kind, ins=None, out=0, **props):
        nd = s.t.nodes.new("ShaderNode" + kind)
        for k, v in props.items():
            setattr(nd, k, v)
        for k, v in (ins or {}).items():
            q = nd.inputs[k]
            if isinstance(v, SOCK):
                s.t.links.new(v, q)
            else:
                if q.type in ("RGBA",) and len(v) == 3:
                    v = tuple(v) + (1,)
                q.default_value = v
        return nd.outputs[out]

    def m_(s, op, a, b=0.0, c=None, clamp=False):
        i = {0: a, 1: b}
        if c is not None:
            i[2] = c
        return s.n("Math", i, operation=op, use_clamp=clamp)

    def add(s, a, b):
        return s.m_("ADD", a, b)

    def mul(s, a, b, clamp=False):
        return s.m_("MULTIPLY", a, b, clamp=clamp)

    def rng(s, v, a, b, c=0.0, d=1.0):
        """απαλή μετάβαση: v από a ως b γίνεται c ως d"""
        return s.n("MapRange", {"Value": v, "From Min": a, "From Max": b, "To Min": c, "To Max": d}, interpolation_type="SMOOTHSTEP")

    def mix(s, a, b, f, mode="MIX"):
        nd = s.t.nodes.new("ShaderNodeMix")
        nd.data_type, nd.blend_type, nd.clamp_factor = "RGBA", mode, True
        for k, v in ((0, f), (6, a), (7, b)):
            q = nd.inputs[k]
            if isinstance(v, SOCK):
                s.t.links.new(v, q)
            else:
                q.default_value = v if k == 0 else (tuple(v) + (1,))[:4]
        return nd.outputs[2]

    def fmix(s, a, b, f):
        nd = s.t.nodes.new("ShaderNodeMix")
        nd.data_type, nd.clamp_factor = "FLOAT", True
        for k, v in ((0, f), (2, a), (3, b)):
            q = nd.inputs[k]
            if isinstance(v, SOCK):
                s.t.links.new(v, q)
            else:
                q.default_value = v
        return nd.outputs[0]

    def vec(s, scale=(1, 1, 1), off=(0, 0, 0), v=None):
        return s.n("Mapping", {"Vector": v or s.co, "Scale": scale, "Location": off})

    def noise(s, scale, detail=4.0, rough=0.55, dist=0.0, v=None, seed=0.0, kind="FBM"):
        return s.n("TexNoise", {"Vector": s.vec(off=(seed, seed * 1.7, -seed), v=v) if seed else (v or s.co), "Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": dist}, noise_type=kind)

    def voro(s, scale, feat="F1", v=None, rnd=1.0):
        return s.n("TexVoronoi", {"Vector": v or s.co, "Scale": scale, "Randomness": rnd}, feature=feat)

    def ao(s, dist=0.06, local=False, n=8):
        return s.n("AmbientOcclusion", {"Distance": dist}, out=1, samples=n, only_local=local)

    def edge(s, r=0.004, k=6.0, n=4):
        """φθαρμένες ακμές: εκεί που η στρογγυλεμένη κάθετος διαφέρει από την πραγματική"""
        b = s.n("Bevel", {"Radius": r}, samples=n)
        d = s.n("VectorMath", {0: b, 1: s.nor}, out=1, operation="DOT_PRODUCT")
        return s.mul(s.m_("SUBTRACT", 1.0, d), k, clamp=True)

    def bump(s, h, dist, strength=1.0):
        """προσθέτει ανάγλυφο (dist: μέτρα για ύψος 1)"""
        i = {"Height": h, "Distance": dist, "Strength": strength}
        if s.bump_ is not None:
            i["Normal"] = s.bump_
        s.bump_ = s.n("Bump", i)
        return s.bump_

    def done(s, col, rough, metal=0.0, emi=0.0, alpha=1.0):
        s.ch = {"col": col, "rough": rough, "metal": metal, "emi": emi, "alpha": alpha}
        s.use("pbr")
        return s

    def use(s, what):
        """τι βγάζει το υλικό: pbr για προβολή, ή ένα κανάλι για ψήσιμο"""
        for l in list(s.out.inputs[0].links):
            s.t.links.remove(l)
        c = s.ch
        if what in ("pbr", "nor"):
            col = c["col"]
            i = {"Base Color": col, "Roughness": c["rough"], "Metallic": c["metal"]}
            if s.bump_ is not None:
                i["Normal"] = s.bump_
            sh = s.n("BsdfPrincipled", i)
            if not isinstance(c["emi"], float) or c["emi"] > 0:
                e = s.n("Emission", {"Color": col, "Strength": s.mul(c["emi"], 12.0)})
                sh = s.n("AddShader", {0: sh, 1: e})
            if not isinstance(c["alpha"], float):
                sh = s.n("MixShader", {0: s.m_("GREATER_THAN", c["alpha"], 0.5), 1: s.n("BsdfTransparent"), 2: sh})
        elif what == "col":
            sh = s.n("Emission", {"Color": c["col"]})
        elif what == "orm":
            sh = s.n("Emission", {"Color": s.n("CombineXYZ", {0: c["emi"], 1: c["rough"], 2: c["metal"]})})
        elif what == "alpha":
            a = c["alpha"]
            sh = s.n("Emission", {"Color": s.n("CombineXYZ", {0: a, 1: a, 2: a})})
        s.t.links.new(sh, s.out.inputs[0])


def grime(m, col, ao=0.75, dirt=(0.012, 0.009, 0.007), low=0.0, d=0.07):
    """βρωμιά στις εσοχές, και προς τα κάτω όσο πλησιάζει το πάτωμα"""
    a = m.ao(d)
    c = m.mix(m.mix(col, dirt, 0.92), col, m.rng(a, 1 - ao, 0.95))
    if low:
        g = m.mul(m.rng(m.add(m.y, m.mul(m.noise(7, 3), 0.35)), 0.75, 0.12), low)
        c = m.mix(c, dirt, g)
    return c


def leather(name, c, gloss=0.5, wear=0.6, grain=1.0, stain=0.0, low=0.0, cracks=0.6, edge=0.0):
    m = Mat(name)
    big = m.noise(5.5, 5, 0.6)
    fine = m.noise(60, 4, 0.6)
    col = m.mix([x * 0.5 for x in c], [min(1, x * 1.75) for x in c], m.rng(big, 0.33, 0.7))
    cr = m.noise(16, 6, 0.62, 0.6, kind="RIDGED_MULTIFRACTAL")
    crk = m.rng(cr, 0.9, 1.5)
    rub = m.rng(m.noise(9, 6, 0.7, seed=3), 0.5, 0.72)
    col = m.mix(col, [min(1, x * 3.2 + 0.02) for x in c], m.mul(rub, wear * 0.55))
    if edge:
        e = m.edge(0.006, 7)
        col = m.mix(col, [min(1, x * 5 + 0.05) for x in c], m.mul(e, edge))
    col = m.mix(col, [x * 0.35 for x in c], m.mul(crk, cracks))
    r = m.fmix(gloss + 0.2, gloss - 0.08, m.rng(fine, 0.35, 0.65))
    if stain:
        k = m.mul(m.rng(m.noise(3.4, 6, 0.62, 0.7, seed=11), 0.53, 0.62), stain)
        col = m.mix(col, (0.045, 0.006, 0.004), k)
        r = m.fmix(r, 0.34, k)
    col = grime(m, col, 0.7, low=low)
    cell = m.voro(230 / grain)
    m.bump(cell, 0.0009 * grain, 0.55)
    m.bump(m.m_("SUBTRACT", 1.0, crk), 0.0022, 0.7 * cracks)
    m.bump(big, 0.012, 0.35)
    return m.done(col, r)


def cloth(name, c, stain=0.5, low=0.7, rough=0.93, blood=(0.085, 0.012, 0.008), fuzz=1.0, vstain=0.0, wet=0.0):
    m = Mat(name)
    big = m.noise(4.2, 5, 0.6, 0.3)
    mid = m.noise(26, 5, 0.65)
    col = m.mix([x * 0.55 for x in c], [min(1, x * 1.25) for x in c], m.rng(m.add(m.mul(big, 0.7), m.mul(mid, 0.3)), 0.36, 0.64))
    # παλιοί κιτρινωποί λεκέδες με σκούρο γύρο
    w = m.noise(3.1, 4, 0.55, 0.9, seed=5)
    halo = m.mul(m.rng(w, 0.5, 0.56), m.rng(w, 0.63, 0.56))
    col = m.mix(col, [c[0] * 0.42, c[1] * 0.3, c[2] * 0.2], m.mul(halo, 0.7))
    r = rough
    if stain:
        # ξεραμένοι σκούροι λεκέδες: μεγάλοι, και πιτσιλιές
        f = m.noise(3.0, 9, 0.66, 0.22, seed=21)
        k = m.rng(f, 0.62 - 0.12 * stain, 0.68 - 0.1 * stain)
        sp = m.mul(m.rng(m.voro(34, v=m.n("VectorMath", {0: m.co, 1: m.n("VectorMath", {0: m.noise(9, 2), 3: 0.05}, operation="SCALE")}, operation="ADD")), 0.2, 0.12), m.rng(m.noise(5, 3, seed=9), 0.5, 0.62))
        k = m.m_("MAXIMUM", k, sp)
        if vstain:
            k = m.mul(k, m.rng(m.y, vstain - 0.25, vstain + 0.1))
        dk = m.mix(blood, [x * 0.35 for x in blood], m.rng(f, 0.62, 0.78))
        col = m.mix(col, dk, m.mul(k, 0.9))
        r = m.fmix(rough, 0.55, m.mul(k, 0.8))
    col = grime(m, col, 0.7, dirt=(0.02, 0.015, 0.011), low=low)
    th = m.noise(1, 2, 0.5, v=m.vec((420, 60, 420)))
    m.bump(th, 0.0012 * fuzz, 0.5)
    m.bump(m.noise(85, 4, 0.6), 0.0016 * fuzz, 0.6)
    m.bump(m.noise(14, 4, 0.55, 0.5, kind="RIDGED_MULTIFRACTAL"), 0.0035, 0.35)
    return m.done(col, r)


def iron(name, c=(0.2, 0.19, 0.18), rust=0.5, rough=0.5, edge=0.8, blood=0.0, pit=1.0):
    m = Mat(name)
    a = m.noise(11, 7, 0.68, 0.3)
    b = m.noise(70, 5, 0.65)
    rm = m.rng(m.add(m.mul(a, 0.72), m.mul(b, 0.28)), 0.66 - 0.3 * rust, 0.74 - 0.26 * rust)
    base = m.mix([x * 0.45 for x in c], [min(1, x * 1.5) for x in c], m.rng(b, 0.3, 0.7))
    rc = m.mix(m.mix((0.05, 0.017, 0.008), (0.17, 0.058, 0.02), m.rng(b, 0.35, 0.65)), (0.028, 0.012, 0.008), m.rng(m.noise(23, 4, seed=4), 0.45, 0.65))
    col = m.mix(base, rc, rm)
    met = m.fmix(1.0, 0.12, rm)
    r = m.fmix(m.fmix(rough - 0.12, rough + 0.16, m.rng(m.noise(38, 4, seed=2), 0.35, 0.65)), 0.9, rm)
    if edge:
        e = m.mul(m.edge(0.0045, 8), m.rng(m.noise(48, 4, seed=8), 0.25, 0.55, 0.25, 1.0))
        e = m.mul(e, edge)
        col = m.mix(col, [min(1, x * 2.6 + 0.12) for x in c], e)
        met = m.fmix(met, 1.0, e)
        r = m.fmix(r, 0.3, e)
    if blood:
        f = m.noise(9, 7, 0.65, 0.6, seed=31)
        k = m.rng(f, 0.6 - 0.12 * blood, 0.64 - 0.1 * blood)
        col = m.mix(col, (0.06, 0.007, 0.005), m.mul(k, 0.92))
        met = m.fmix(met, 0.0, k)
        r = m.fmix(r, 0.36, k)
    col = grime(m, col, 0.65, d=0.035)
    m.bump(b, 0.0014 * pit, 0.6)
    m.bump(rm, 0.0009 * pit, 0.7)
    m.bump(m.voro(120), 0.0005 * pit, 0.4)
    return m.done(col, r, met)


def steel(name, c=(0.34, 0.335, 0.33), axis=(1, 0, 0), stain=0.5, rust=0.35, near=None):
    """λεπίδα: σχεδόν ομοιόμορφο ατσάλι με μακριές γρατζουνιές, θαμπάδες, σκουριά σε σημεία και ξεραμένους λεκέδες"""
    m = Mat(name)
    u = m.n("Attribute", out=1, attribute_name="bl")  # συντεταγμένες της λεπίδας: μήκος, προς την κόψη
    long = m.n("Mapping", {"Vector": u, "Scale": (6, 160, 1), "Rotation": (0, 0, 0.12)})
    sc = m.noise(1, 5, 0.62, v=long)
    sc2 = m.noise(1, 3, 0.6, v=m.n("Mapping", {"Vector": u, "Scale": (190, 14, 1), "Rotation": (0, 0, 0.5)}))
    dull = m.noise(8, 6, 0.62, 0.5, v=u)
    col = m.mix([x * 0.5 for x in c], [min(1, x * 1.25) for x in c], m.rng(m.add(m.mul(dull, 0.7), m.mul(sc, 0.3)), 0.36, 0.62))
    r = m.fmix(0.3, 0.52, m.rng(dull, 0.4, 0.6))
    r = m.fmix(r, 0.22, m.mul(m.rng(sc, 0.62, 0.72), 0.6))
    e = m.n("SeparateXYZ", {0: u}, out=1)
    grind = m.rng(e, 0.128, 0.134)
    col = m.mix(col, [min(1, x * 1.9) for x in c], m.mul(grind, 0.55))
    r = m.fmix(r, 0.24, m.mul(grind, 0.7))
    met = 1.0
    if rust:
        k = m.m_("MAXIMUM", m.rng(m.noise(13, 7, 0.68, 0.5, v=u, seed=3), 0.62 - 0.1 * rust, 0.69 - 0.08 * rust), 0.0)
        col = m.mix(col, m.mix((0.055, 0.02, 0.01), (0.15, 0.052, 0.02), m.rng(m.noise(60, 3), 0.35, 0.65)), m.mul(k, 0.9))
        r = m.fmix(r, 0.85, k)
        met = m.fmix(1.0, 0.15, k)
    if stain:
        # λεκέδες που τρέχουν από την κόψη προς τα πάνω
        run = m.noise(1, 5, 0.6, 0.5, v=m.n("Mapping", {"Vector": u, "Scale": (24, 7, 1), "Location": (3, 5, 0)}))
        k = m.rng(m.add(run, m.mul(m.rng(e, 0.02, 0.17), 0.3 * stain)), 0.66, 0.7)
        k = m.m_("MAXIMUM", k, m.mul(m.rng(m.voro(60, v=u), 0.2, 0.13), m.rng(m.noise(9, 2, v=u), 0.5, 0.58)))
        col = m.mix(col, (0.05, 0.006, 0.004), m.mul(k, 0.93))
        r = m.fmix(r, 0.36, k)
        met = m.fmix(met, 0.0, k)
    m.bump(sc, 0.0004, 0.5)
    m.bump(sc2, 0.0003, 0.4)
    m.bump(m.noise(45, 4), 0.001, 0.35)
    return m.done(col, r, met)


def skin(name, c=(0.42, 0.27, 0.2), dirt=0.6, blood=0.35, veins=0.6, src=None, muscle=1.0, rough=0.5, scars=0.4):
    """δέρμα· src: η εικόνα αναγλύφου του αρχικού σώματος (μύες), στις δικές της συντεταγμένες"""
    m = Mat(name)
    a = m.noise(7, 6, 0.62, 0.4)
    b = m.noise(38, 5, 0.6)
    col = m.mix([c[0] * 0.72, c[1] * 0.62, c[2] * 0.6], [min(1, x * 1.18) for x in c], m.rng(m.add(m.mul(a, 0.6), m.mul(b, 0.4)), 0.36, 0.62))
    col = m.mix(col, (c[0] * 0.8, c[1] * 0.42, c[2] * 0.38), m.mul(m.rng(m.noise(15, 4, seed=6), 0.52, 0.68), 0.45))  # κοκκινίλες
    warp = m.n("VectorMath", {0: m.co, 1: m.n("VectorMath", {0: m.n("TexNoise", {"Vector": m.co, "Scale": 9.0, "Detail": 3.0}, out=1), 3: 0.09}, operation="SCALE")}, operation="ADD")
    v = m.n("TexVoronoi", {"Vector": warp, "Scale": 11.0}, feature="DISTANCE_TO_EDGE")
    vn = m.mul(m.rng(v, 0.05, 0.012), m.rng(m.noise(5, 2, seed=14), 0.42, 0.58))
    col = m.mix(col, (c[0] * 0.4, c[1] * 0.42, c[2] * 0.52), m.mul(vn, veins * 0.75))
    r = m.fmix(rough - 0.08, rough + 0.16, m.rng(b, 0.35, 0.65))
    d = m.rng(m.noise(4.5, 7, 0.68, 0.5, seed=17), 0.62 - 0.2 * dirt, 0.72 - 0.12 * dirt)
    col = m.mix(col, (0.03, 0.02, 0.014), m.mul(d, 0.62 * dirt + 0.1))
    r = m.fmix(r, 0.72, m.mul(d, 0.7))
    if blood:
        f = m.noise(6.5, 7, 0.66, 0.8, seed=27)
        k = m.rng(f, 0.63 - 0.12 * blood, 0.67 - 0.1 * blood)
        sp = m.mul(m.rng(m.voro(52), 0.2, 0.13), m.rng(m.noise(6, 3, seed=19), 0.5, 0.6))
        k = m.m_("MAXIMUM", k, m.mul(sp, min(1, blood * 2)))
        col = m.mix(col, (0.075, 0.008, 0.006), m.mul(k, 0.9))
        r = m.fmix(r, 0.36, k)
    col = grime(m, col, 0.6, dirt=(0.05, 0.02, 0.014), d=0.05)
    if src:
        im = bpy.data.images.load(src, check_existing=True)
        im.colorspace_settings.name = "Non-Color"
        uv = m.t.nodes.new("ShaderNodeUVMap")
        uv.uv_map = "src"
        t = m.t.nodes.new("ShaderNodeTexImage")
        t.image = im
        m.t.links.new(uv.outputs[0], t.inputs[0])
        nm = m.t.nodes.new("ShaderNodeNormalMap")
        nm.uv_map = "src"
        nm.inputs[0].default_value = muscle
        m.t.links.new(t.outputs[0], nm.inputs[1])
        m.bump_ = nm.outputs[0]
    m.bump(m.voro(330), 0.0005, 0.5)
    m.bump(b, 0.0022, 0.5)
    m.bump(vn, 0.0022, 0.7 * veins)
    if scars:
        sc = m.rng(m.n("TexVoronoi", {"Vector": m.vec((9, 3.2, 9), (3, 1, 2), v=warp), "Scale": 1.0}, feature="DISTANCE_TO_EDGE"), 0.022, 0.0)
        m.bump(m.mul(sc, m.rng(m.noise(3.5, 2, seed=23), 0.54, 0.62)), 0.003, scars)
    return m.done(col, r)


def wood(name, c=(0.09, 0.045, 0.022)):
    m = Mat(name)
    g = m.noise(1, 5, 0.6, 0.6, v=m.vec((95, 95, 12)))
    col = m.mix([x * 0.4 for x in c], [x * 1.7 for x in c], m.rng(g, 0.35, 0.65))
    col = grime(m, col, 0.7)
    m.bump(g, 0.0012, 0.6)
    return m.done(col, m.fmix(0.5, 0.75, m.rng(g, 0.4, 0.6)))


def ember(name, c=(1.0, 0.16, 0.03), k=1.0):
    m = Mat(name)
    return m.done(tuple(c), 0.6, 0.0, float(k))


def coals(name, k=1.0):
    """αναμμένα κάρβουνα: μαύρες πέτρες με κόκκινες ρωγμές, πιο φωτεινές χαμηλά"""
    m = Mat(name)
    c = m.voro(75)
    n = m.noise(40, 4, 0.6)
    h = m.mul(m.rng(m.add(c, m.mul(n, 0.35)), 0.45, 0.85), 1.0)
    base = m.mix((0.32, 0.012, 0.002), (1.0, 0.2, 0.025), h)
    return m.done(base, 0.8, 0.0, m.mul(m.fmix(0.3, 1.0, h), k))


def black(name="void", c=0.004, rough=0.9):
    return Mat(name).done((c, c, c), rough)


# ---------------------------------------------------------------- κομμάτια
class Part:
    """Ένα κομμάτι του χαρακτήρα.
    lo: ελαφρύ αντικείμενο (αυτό μπαίνει στο παιχνίδι)· hi: πυκνά αντικείμενα που ψήνονται πάνω του (ή None)
    w: βάρη σκελετού — όνομα κοκάλου, 'body' (από το πιο κοντινό σημείο του σώματος), πίνακας NxΚόκαλα ή συνάρτηση(P)➜πίνακας
    k: πόση υφή παίρνει σε σχέση με το μέγεθός του· inst: πίνακες θέσης αν επαναλαμβάνεται (κρίκοι, καρφιά)"""

    all = []

    def __init__(s, name, lo, mat=None, hi=None, w="body", k=1.0, cage=0.012, inst=None, hard=None, uv=None, alpha=False, far=None):
        s.name, s.lo, s.w, s.k, s.cage, s.inst, s.alpha = name, lo, w, k, cage, inst, alpha
        s.hi = [] if hi is None else hi if isinstance(hi, list) else [hi]
        s.far = far
        lo.name = name
        if mat is not None:
            for o in [lo] + [h for h in s.hi if not h.data.materials]:
                o.data.materials.clear()
                o.data.materials.append(mat.m)
        s.mats = mat
        if hard:
            lo.data.set_sharp_from_angle(angle=math.radians(hard))
        s.uv = uv
        Part.all.append(s)

    def tris(s):
        return sum(len(p.vertices) - 2 for p in s.lo.data.polygons) * (len(s.inst) if s.inst is not None else 1)


MATS = {}


def use_all(what):
    for m in bpy.data.materials:
        if m.name in MATS:
            MATS[m.name].use(what)


_done = Mat.done


def _reg(s, *a, **k):
    MATS[s.m.name] = s
    return _done(s, *a, **k)


Mat.done = _reg


def edit(o, *ops):
    for q in bpy.context.selected_objects:
        q.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    for f in ops:
        f()
    bpy.ops.object.mode_set(mode="OBJECT")
    o.select_set(False)


def get_uv(o, name=None):
    l = o.data.uv_layers[name] if name else o.data.uv_layers.active
    u = np.empty(len(o.data.loops) * 2, np.float32)
    l.data.foreach_get("uv", u)
    return u.reshape(-1, 2).astype(float)


def areas(o, U):
    """εμβαδά στον χώρο και στην υφή"""
    P = verts(o)
    a3 = a2 = 0.0
    for p in o.data.polygons:
        v, l = list(p.vertices), list(p.loop_indices)
        for i in range(2, len(v)):
            a3 += np.linalg.norm(np.cross(P[v[i - 1]] - P[v[0]], P[v[i]] - P[v[0]])) / 2
            x, y = U[l[i - 1]] - U[l[0]], U[l[i]] - U[l[0]]
            a2 += abs(x[0] * y[1] - x[1] * y[0]) / 2
    return a3, a2


def unwrap(margin=0.0035):
    """ξετυλίγει κάθε κομμάτι και τα χωρά όλα σε μία εικόνα"""
    P, F, U, n, cut = [], [], [], 0, []
    for q in Part.all:
        o = q.lo
        if "uv" not in o.data.uv_layers:
            o.data.uv_layers.new(name="uv")
            o.data.uv_layers.active = o.data.uv_layers["uv"]
            if callable(q.uv):
                q.uv(o)
            else:
                edit(o, lambda: bpy.ops.uv.smart_project(angle_limit=math.radians(q.uv or 66), island_margin=0.0, area_weight=0.6))
        o.data.uv_layers.active = o.data.uv_layers["uv"]
        o.data.uv_layers["uv"].active_render = True
        u = get_uv(o, "uv")
        a3, a2 = areas(o, u)
        u = u * math.sqrt(a3 / max(a2, 1e-12)) * q.k
        p = verts(o)
        P.append(p)
        F += [tuple(i + n for i in f.vertices) for f in o.data.polygons]
        n += len(p)
        U.append(u)
        cut.append(len(u))
    U = np.concatenate(U)
    i = 0
    for j, c in enumerate(cut):
        U[i : i + c] += (j * 100.0, 0)
        i += c
    V, fill = pack(F, U)
    i = 0
    for q, c in zip(Part.all, cut):
        q.lo.data.uv_layers["uv"].data.foreach_set("uv", V[i : i + c].astype(np.float32).ravel())
        i += c
    a = sum(areas(q.lo, get_uv(q.lo, "uv"))[1] for q in Part.all)
    log("υφή: πλήρωση %.0f%%, κομμάτια %d, νησιά %d" % (a * 100, len(cut), fill))


def pack(F, U, pad=5, res=1024):
    """χωρά τα νησιά της υφής σε ένα τετράγωνο (xatlas), με pad εικονοστοιχεία κενό ανάμεσά τους"""
    import xatlas

    # νησιά: γωνίες με ίδια υφή ενώνονται
    key = np.round(U * 20000).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.ravel()
    par = np.arange(inv.max() + 1)

    def root(i):
        while par[i] != i:
            par[i] = par[par[i]]
            i = par[i]
        return i

    n, loops = 0, []
    for f in F:
        ids = list(range(n, n + len(f)))
        n += len(f)
        loops.append(ids)
        a = root(inv[ids[0]])
        for i in ids[1:]:
            par[root(inv[i])] = a
    isl = {}
    for k, ids in enumerate(loops):
        isl.setdefault(root(inv[ids[0]]), []).append(k)
    # κάθε νησί: στροφή στο πιο στενό ορθογώνιο
    import cv2

    V = U.copy()
    boxes, idx = [], []
    for ks in isl.values():
        ids = np.concatenate([loops[k] for k in ks])
        p = U[ids]
        (_, _), (w, h), ang = cv2.minAreaRect(((p - p.mean(0)) * 1000).astype(np.float32))
        t = math.radians(ang)
        c, s = math.cos(t), math.sin(t)
        q = (p - p.mean(0)) @ np.array([[c, -s], [s, c]])
        q -= q.min(0)
        if q[:, 0].max() < q[:, 1].max():
            q = np.stack([q[:, 1], q[:, 0].max() - q[:, 0]], 1)
        V[ids] = q
        boxes.append(q.max(0))
        idx.append(ids)
    boxes = np.array(boxes)
    area = (boxes[:, 0] * boxes[:, 1]).sum()

    def go(scale):
        """ράφια με «ουρανό» (skyline), τα μεγάλα πρώτα· επιστρέφει θέσεις ή None αν δεν χωρούν"""
        wh = np.ceil(boxes * scale).astype(int) + pad
        order = np.argsort(-(wh.max(1) * 10000 + wh.min(1)))
        sky = np.zeros(res, int)
        at = np.zeros((len(wh), 3), int)
        for o in order:
            best = None
            for turn in (0, 1):
                w, h = wh[o] if not turn else wh[o][::-1]
                if w > res or h > res:
                    continue
                # ύψος κάθε θέσης: μέγιστο του ουρανού σε παράθυρο w
                from scipy.ndimage import maximum_filter1d

                m = maximum_filter1d(sky, w, origin=-((w - 1) // 2) if w % 2 else -(w // 2) + 0, mode="nearest")[: res - w + 1] if w > 1 else sky.copy()
                m = np.array([sky[x : x + w].max() for x in range(0, res - w + 1, 3)])
                x = int(m.argmin()) * 3
                y = int(m.min())
                waste = (y - sky[x : x + w]).sum()
                sc = y + h + waste / res
                if y + h <= res and (best is None or sc < best[0]):
                    best = (sc, x, y, w, h, turn)
            if best is None:
                return None
            _, x, y, w, h, turn = best
            sky[x : x + w] = y + h
            at[o] = (x, y, turn)
        return at

    lo_, hi_ = 0.0, res / math.sqrt(area)
    ok = None
    for _ in range(9):
        mid = (lo_ + hi_) / 2 if lo_ else hi_ * 0.8 if ok is None and _ == 0 else (lo_ + hi_) / 2
        a = go(mid)
        if a is None:
            hi_ = mid
        else:
            lo_, ok = mid, a
    for ids, (x, y, turn) in zip(idx, ok):
        q = V[ids] * lo_
        if turn:
            q = np.stack([q[:, 1], q[:, 0].max() - q[:, 0]], 1)
        V[ids] = (q + (x + pad / 2, y + pad / 2)) / res
    return V, len(isl)


def bake(N=1024, spp=12, only=None):
    """ψήνει χρώμα+διαφάνεια, (λάμψη, τραχύτητα, μέταλλο), ανάγλυφο. Επιστρέφει πίνακες float με πάνω-πάνω την πρώτη γραμμή"""
    sc = bpy.context.scene
    sc.cycles.samples = spp
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    B = sc.render.bake
    B.margin = 0
    B.use_clear = False
    B.normal_space = "TANGENT"
    tgt = bpy.data.materials.new("target")
    tgt.use_nodes = True
    out = {}
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = True
    for q in Part.all:
        for h in q.hi or [q.lo]:
            h.hide_render = False
    for what in ("col", "orm", "nor", "alpha"):
        t = time.time()
        im = bpy.data.images.new("b_" + what, N, N, alpha=True, float_buffer=True)
        im.generated_color = (0, 0, 0, 0)
        im.colorspace_settings.name = "Non-Color"
        use_all(what)
        for m in list(bpy.data.materials):
            if not m.use_nodes or m.name == "w":
                continue
            nd = m.node_tree.nodes.get("bk") or m.node_tree.nodes.new("ShaderNodeTexImage")
            nd.name = "bk"
            nd.image = im
            m.node_tree.nodes.active = nd
        for q in Part.all:
            if (only and q.name not in only) or (what == "alpha" and not q.alpha):
                continue
            for o in bpy.context.selected_objects:
                o.select_set(False)
            q.lo.data.uv_layers.active = q.lo.data.uv_layers["uv"]
            bpy.context.view_layer.objects.active = q.lo
            keep = None
            vis = [o for o in bpy.data.objects if o.type == "MESH" and not o.hide_render] if q.inst is not None else []
            for o in vis:
                o.hide_render = True
            if q.hi:
                for h in q.hi:
                    h.hide_render = False
                    h.select_set(True)
                q.lo.hide_render = False
                q.lo.select_set(True)
                keep = [m for m in q.lo.data.materials]
                q.lo.data.materials.clear()
                q.lo.data.materials.append(tgt)
            else:
                q.lo.hide_render = False
                q.lo.select_set(True)
            try:
                bpy.ops.object.bake(type="NORMAL" if what == "nor" else "EMIT", use_selected_to_active=bool(q.hi), cage_extrusion=q.cage, max_ray_distance=q.far or q.cage * 2.6, margin=0, use_clear=False)
            finally:
                if keep is not None:
                    q.lo.data.materials.clear()
                    for m in keep:
                        q.lo.data.materials.append(m)
                    q.lo.hide_render = True
                for o in vis:
                    o.hide_render = False
                if q.inst is not None and q.hi:
                    for h in q.hi:
                        h.hide_render = False
        a = np.empty(N * N * 4, np.float32)
        im.pixels.foreach_get(a)
        out[what] = a.reshape(N, N, 4)[::-1].copy()
        bpy.data.images.remove(im)
        log("ψήσιμο", what, "%.0f δ." % (time.time() - t))
    use_all("pbr")
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = False
    return out


def spread(a, mask, reach=0):
    """απλώνει τα χρώματα έξω από τα νησιά, ώστε να μη φαίνονται ραφές όταν μικραίνει η εικόνα"""
    from scipy import ndimage

    d, ix = ndimage.distance_transform_edt(~mask, return_indices=True)
    return a[ix[0], ix[1]]


def paint(G, val, N):
    """γράφει μια τιμή ανά κορυφή (0–1) πάνω στην υφή, ομαλά μέσα σε κάθε τρίγωνο"""
    im = np.zeros((N, N), np.float32)
    U = np.stack([G["U"][:, 0] * N, (1 - G["U"][:, 1]) * N], 1)
    for t in G["I"].reshape(-1, 3):
        p = U[t]
        x0, y0 = np.maximum(np.floor(p.min(0)).astype(int) - 1, 0)
        x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int) + 2, N)
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        (ax, ay), (bx, by), (cx, cy) = p
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9:
            continue
        a = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d
        b = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d
        c = 1 - a - b
        m = (a > -0.15) & (b > -0.15) & (c > -0.15)
        im[y0:y1, x0:x1][m] = (a * val[t[0]] + b * val[t[1]] + c * val[t[2]])[m]
    return np.clip(im, 0, 1)


def pictures(B, size=1024, path=None, ao=None):
    """από τους πίνακες του ψησίματος στις τρεις τελικές εικόνες (uint8)"""
    import cv2

    # όπου η ακτίνα δεν βρήκε το πυκνό σχήμα, η τραχύτητα βγαίνει 0: εκεί συνεχίζει το διπλανό χρώμα, αλλιώς γυαλίζει σαν καθρέφτης
    hit = B["orm"][..., 1] > 0.12
    m = (B["col"][..., 3] > 0.5) & hit
    fit = lambda a: cv2.resize(a, (size, size), interpolation=cv2.INTER_AREA) if a.shape[0] != size else a
    lin = np.clip(spread(B["col"][..., :3], m), 0, 1)
    al = B["alpha"][..., 0].copy()
    al[B["alpha"][..., 3] < 0.5] = 1
    al = spread(al, m | (B["alpha"][..., 3] > 0.5))
    full = (al > 0.5) & hit  # κάτω από τις τρύπες δεν υπάρχει ύφασμα: εκεί συνεχίζει το διπλανό χρώμα
    lin = spread(lin, m & full)
    n = spread(B["nor"][..., :3], (B["nor"][..., 3] > 0.5) & full & (B["nor"][..., 2] > 0.6)) * 2 - 1  # ανάποδες κάθετες: εκεί που δύο υφάσματα μπλέκονται
    orm = np.clip(spread(B["orm"][..., :3], (B["orm"][..., 3] > 0.5) & full), 0, 1)
    lin, al, n, orm = fit(lin), fit(al), fit(n), fit(orm)
    n = unit(n)
    s = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(np.maximum(lin, 1e-7), 1 / 2.4) - 0.055)
    u8 = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
    return {"col": np.dstack([u8(s), u8(al)]), "nor": u8(n * 0.5 + 0.5), "orm": u8(orm)}


# ---------------------------------------------------------------- τελικό αρχείο
def body_weights(rig, P, soft=0):
    t = BVHTree.FromPolygons([tuple(p) for p in rig.P], [tuple(int(i) for i in f) for f in rig.F])
    W = np.zeros((len(P), len(rig.names)))
    for i, p in enumerate(P):
        h = t.find_nearest(Vector(p))
        f = rig.F[h[2]]
        a, b, c = rig.P[f]
        q = np.array(h[0])
        n = np.cross(b - a, c - a)
        A = np.dot(n, n) + 1e-15
        u = np.dot(np.cross(c - b, q - b), n) / A
        v = np.dot(np.cross(a - c, q - c), n) / A
        w = np.clip([u, v, 1 - u - v], 0, 1)
        W[i] = (rig.W[f] * (w / w.sum())[:, None]).sum(0)
    return W


def weights_of(rig, q, P):
    w = q.w
    if callable(w):
        w = w(P)
    if isinstance(w, str):
        if w == "body":
            return body_weights(rig, P)
        W = np.zeros((len(P), len(rig.names)))
        W[:, rig.ix[w]] = 1
        return W
    if isinstance(w, dict):
        W = np.zeros((len(P), len(rig.names)))
        for n, v in w.items():
            W[:, rig.ix[n]] = v
        return W
    return np.asarray(w)


def collect(rig):
    """όλα τα κομμάτια σε ένα σχήμα: θέσεις και κάθετες στη στάση του σκελετού, υφή, βάρη, τρίγωνα"""
    VP, VN, VU, VW, VI, n0, vt = [], [], [], [], [], 0, None
    for q in Part.all:
        o = q.lo
        me = o.data
        me.calc_loop_triangles()
        nl = len(me.loops)
        P = verts(o)
        U = get_uv(o, "uv")
        cn = np.empty(nl * 3, np.float32)
        me.corner_normals.foreach_get("vector", cn)
        cn = cn.reshape(-1, 3).astype(float)
        li = np.empty(nl, np.int32)
        me.loops.foreach_get("vertex_index", li)
        T = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get("loops", T)
        key = np.concatenate([li[:, None], np.round(U * 8192).astype(int), np.round(cn * 60).astype(int)], 1)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        inv = inv.ravel()
        p, nn, u, idx = P[li[first]], cn[first], U[first], inv[T]
        t = idx.reshape(-1, 3)
        idx = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])].ravel()
        if q.inst is None:
            sets = [(p, nn)]
            W = [weights_of(rig, q, P)[li[first]]]
        else:
            sets = [(apply(m, p), unit(nn @ m[:3, :3].T)) for m in q.inst]
            c = np.array([m[:3, 3] for m in q.inst])
            w = weights_of(rig, q, c)
            W = [np.repeat(w[i : i + 1], len(p), 0) for i in range(len(c))]
        for (p, nn), w in zip(sets, W):
            VP.append(p), VN.append(nn), VU.append(u), VW.append(w), VI.append(idx + n0)
            n0 += len(p)
    P, N, U, W, I = map(np.concatenate, (VP, VN, VU, VW, VI))
    # τα τέσσερα πιο δυνατά κόκαλα, ακέραια βάρη με άθροισμα 255
    o = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, o, 1)
    w /= w.sum(1, keepdims=True)
    b = np.floor(w * 255).astype(int)
    b[:, 0] += 255 - b.sum(1)
    W4 = np.zeros_like(W)
    np.put_along_axis(W4, o, b / 255, 1)
    P1, N1 = rig.unskin(P, W4, rig.S, N)
    o[b == 0] = 0
    log("σύνολο: %d κορυφές, %d τρίγωνα" % (len(P), len(I) // 3))
    return dict(P=P1, N=N1, U=U, J=o, B=b, W=W4, I=I, posed=P)


def ordered(I, nv):
    """σειρά τριγώνων φιλική στην κάρτα γραφικών, και κορυφές στη σειρά που χρησιμοποιούνται"""
    first = np.full(nv, -1)
    k = 0
    for i in I:
        if first[i] < 0:
            first[i] = k
            k += 1
    return first


def glb(path, G, pics, extras, qn=90, qc=88, orm=None, more=None):
    """γράφει το μοντέλο σε ένα αρχείο .glb με τις εικόνες του μέσα· more(js, put): για ό,τι άλλο χωρά (κινήσεις)"""
    import io, struct
    from PIL import Image

    first = ordered(G["I"], len(G["P"]))
    keep = first >= 0
    inv = np.argsort(np.where(keep, first, 1 << 30))[: keep.sum()]
    I = first[G["I"]]
    P, N, U, J, B = (G[k][inv] for k in ("P", "N", "U", "J", "B"))
    n = len(P)
    blobs, views, acc = [], [], []

    def put(raw, **k):
        off = sum(map(len, blobs))
        views.append(dict(buffer=0, byteOffset=off, byteLength=len(raw), **k))
        blobs.append(raw + b"\0" * (-len(raw) % 4))
        return len(views) - 1

    def attr(a, ct, ty, norm=False, **k):
        v = put(a.tobytes(), target=34962)
        d = dict(bufferView=v, componentType=ct, count=n, type=ty, **k)
        if norm:
            d["normalized"] = True
        acc.append(d)
        return len(acc) - 1

    mid, half = (P.max(0) + P.min(0)) / 2, float((P.max(0) - P.min(0)).max() / 2)
    p = np.zeros((n, 4), "<i2")
    p[:, :3] = np.round((P - mid) / half * 32767)
    n8 = np.zeros((n, 4), "i1")
    n8[:, :3] = np.round(N * 127)
    A = {
        "TEXCOORD_0": attr(np.round(np.clip(np.stack([U[:, 0], 1 - U[:, 1]], 1), 0, 1) * 65535).astype("<u2"), 5123, "VEC2", True),
        "JOINTS_0": attr(J.astype("u1"), 5121, "VEC4"),
        "WEIGHTS_0": attr(B.astype("u1"), 5121, "VEC4", True),
    }
    v = put(p.tobytes(), target=34962, byteStride=8)
    acc.append(dict(bufferView=v, componentType=5122, count=n, type="VEC3", normalized=True, min=[int(v) for v in p[:, :3].min(0)], max=[int(v) for v in p[:, :3].max(0)]))
    A["POSITION"] = len(acc) - 1
    v = put(n8.tobytes(), target=34962, byteStride=4)
    acc.append(dict(bufferView=v, componentType=5120, count=n, type="VEC3", normalized=True))
    A["NORMAL"] = len(acc) - 1
    v = put(I.astype("<u2" if n < 65536 else "<u4").tobytes(), target=34963)
    acc.append(dict(bufferView=v, componentType=5123 if n < 65536 else 5125, count=len(I), type="SCALAR"))
    ii = len(acc) - 1
    imgs = []

    def img(a, fmt, **k):
        f = io.BytesIO()
        Image.fromarray(a).save(f, fmt, **k)
        imgs.append(dict(bufferView=put(f.getvalue()), mimeType="image/" + fmt.lower()))
        log("  εικόνα", fmt, a.shape[1], "px, %d KB" % (len(f.getvalue()) // 1024))
        return len(imgs) - 1

    a = pics["col"]
    c = img(a if a.shape[2] == 4 and a[..., 3].min() < 250 else a[..., :3], "WEBP", quality=qc, method=6, alpha_quality=90)
    q = img(pics["nor"], "JPEG", quality=qn, subsampling=0, optimize=True)
    o = pics["orm"]
    if orm:
        import cv2

        o = cv2.resize(o, (orm, orm), interpolation=cv2.INTER_AREA)
    r = img(o, "JPEG", quality=88, subsampling=0, optimize=True)
    js = dict(
        asset=dict(version="2.0", generator="Afterlight character lab"),
        extensionsUsed=["KHR_mesh_quantization", "EXT_texture_webp"],
        extensionsRequired=["KHR_mesh_quantization"],
        scene=0,
        scenes=[dict(nodes=[0])],
        nodes=[dict(name=extras["name"], mesh=0, extras=extras, translation=[float(v) for v in mid], scale=[half] * 3)],
        meshes=[dict(primitives=[dict(attributes=A, indices=ii, material=0)])],
        materials=[dict(name="mon", doubleSided=True, alphaMode="MASK" if a.shape[2] == 4 and a[..., 3].min() < 250 else "OPAQUE", pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2)), normalTexture=dict(index=1))],
        textures=[dict(sampler=0, source=c, extensions=dict(EXT_texture_webp=dict(source=c))), dict(sampler=0, source=q), dict(sampler=0, source=r)],
        samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)],
        images=imgs,
        accessors=acc,
        bufferViews=views,
        buffers=[dict(byteLength=sum(map(len, blobs)))],
    )
    if more:
        more(js, put)
        js["buffers"][0]["byteLength"] = sum(map(len, blobs))
    j = json.dumps(js, separators=(",", ":"), ensure_ascii=False).encode()
    j += b" " * (-len(j) % 4)
    b = b"".join(blobs)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(b)))
        f.write(struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(b), 0x004E4942) + b)
    log("έγραψα", path, "%d KB" % (os.path.getsize(path) // 1024))


def preview(G, pics, S=None, name="game"):
    """το τελικό μοντέλο, όπως θα είναι στο παιχνίδι, σε όποια στάση δώσει ο πίνακας S"""
    P = Rig.skin(G["P"], G["W"], S) if S is not None else G["posed"]
    o = mesh(name, P, G["I"].reshape(-1, 3), uv=G["U"][G["I"]])
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes.get("Principled BSDF")

    def tex(a, cs):
        h, w = a.shape[:2]
        im = bpy.data.images.new(name + cs, w, h, alpha=True)
        im.colorspace_settings.name = cs
        q = np.ones((h, w, 4), np.float32)
        q[..., : a.shape[2]] = a[::-1] / 255
        im.pixels.foreach_set(q.ravel())
        n = t.nodes.new("ShaderNodeTexImage")
        n.image = im
        return n

    c = tex(pics["col"], "sRGB")
    t.links.new(c.outputs[0], b.inputs["Base Color"])
    t.links.new(c.outputs[1], b.inputs["Alpha"])
    r = tex(pics["orm"], "Non-Color")
    s = t.nodes.new("ShaderNodeSeparateColor")
    t.links.new(r.outputs[0], s.inputs[0])
    t.links.new(s.outputs[1], b.inputs["Roughness"])
    t.links.new(s.outputs[2], b.inputs["Metallic"])
    e = t.nodes.new("ShaderNodeMath")
    e.operation = "MULTIPLY"
    e.inputs[1].default_value = 8
    t.links.new(s.outputs[0], e.inputs[0])
    t.links.new(c.outputs[0], b.inputs["Emission Color"])
    t.links.new(e.outputs[0], b.inputs["Emission Strength"])
    n = tex(pics["nor"], "Non-Color")
    k = t.nodes.new("ShaderNodeNormalMap")
    t.links.new(n.outputs[0], k.inputs[1])
    t.links.new(k.outputs[0], b.inputs["Normal"])
    o.data.materials.append(m)
    return o


# ---------------------------------------------------------------- σκισμένες άκρες και πτυχές
def attr(o, name, v):
    a = o.data.attributes.new(name, "FLOAT", "POINT")
    a.data.foreach_set("value", np.asarray(v, np.float32).ravel())
    return o


def vattr(o, name, v):
    a = o.data.attributes.new(name, "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", np.asarray(v, np.float32).ravel())
    return o


def get_attr(o, name):
    a = np.empty(len(o.data.vertices), np.float32)
    o.data.attributes[name].data.foreach_get("value", a)
    return a.astype(float)


def torn(m, deep=0.1, freq=1.0, seed=0.0, holes=0.0, fray=(0.3, 0.26, 0.2), edge=0.6):
    """σκισμένο στρίφωμα: χρειάζεται τις ιδιότητες hem (απόσταση από το στρίφωμα, μ.) και side (μήκος γύρω, μ.) στο πλέγμα"""
    h = m.n("Attribute", out=2, attribute_name="hem")
    u = m.n("Attribute", out=2, attribute_name="side")
    v = m.n("CombineXYZ", {0: u, 1: m.mul(h, 0.12), 2: seed})
    a = m.rng(m.noise(5.5 * freq, 2, 0.5, v=v), 0.38, 0.62)
    b = m.noise(26 * freq, 5, 0.7, v=v)
    sl = m.mul(m.rng(m.noise(17 * freq, 2, 0.5, v=m.n("CombineXYZ", {0: u, 1: m.mul(h, 0.02), 2: seed + 4.0})), 0.62, 0.7), deep * 1.6)
    lim = m.add(m.add(m.mul(a, deep), m.mul(b, deep * 0.45)), m.m_("SUBTRACT", sl, deep * 0.2))
    d = m.m_("SUBTRACT", h, lim)
    al = m.rng(d, -0.0012, 0.0012)
    if holes:
        q = m.n("CombineXYZ", {0: u, 1: h, 2: seed + 9.0})
        w = m.add(m.noise(16, 4, 0.6, v=q), m.mul(m.rng(h, 0.0, 0.55), -0.16))
        al = m.mul(al, m.rng(w, 0.715 - 0.06 * holes, 0.7 - 0.06 * holes))
        d = m.m_("MINIMUM", d, m.mul(m.m_("SUBTRACT", 0.708 - 0.06 * holes, w), 0.25))
    c = m.ch
    near = m.rng(d, 0.03, 0.002)
    thread = m.rng(m.noise(1, 2, v=m.n("CombineXYZ", {0: m.mul(u, 700.0), 1: m.mul(h, 60.0)})), 0.45, 0.6)
    m.ch["col"] = m.mix(c["col"], m.mix([x * 0.3 for x in fray], fray, thread), m.mul(near, edge))
    m.ch["alpha"] = al
    m.use("pbr")
    return m


def folds(o, amp=0.008, f=(9, 3, 9), seed=1.0, sharp=2.0, mask=None):
    """πτυχές υφάσματος πάνω στο πυκνό πλέγμα: κορυφογραμμές θορύβου, τεντωμένες προς μία κατεύθυνση"""
    P, N = verts(o), norms(o)
    q = P * np.array(f) + seed * 3.7
    n = np.array([mnoise.fractal(Vector(p), 0.9, 2.1, 3) for p in q])
    r = 1 - np.abs(np.clip(n * 1.6, -1, 1)) ** (1 / sharp)
    d = amp * (r - 0.35)
    if mask is not None:
        d = d * (mask(P) if callable(mask) else mask)
    set_verts(o, P + N * d[:, None])
    return o


def lowres(hi, P, F, uv=None, name="lo"):
    """το ελαφρύ πλέγμα πάνω στο πυκνό: οι πρώτες κορυφές του πυκνού είναι οι δικές του"""
    return mesh(name, verts(hi)[: len(P)], F, uv=uv)
