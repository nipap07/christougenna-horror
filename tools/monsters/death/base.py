# Κοινά του Θανάτου: σκελετός στη στάση της εικόνας του Πέτρου, θόρυβος, σχισίματα, ακτίνες.
# Άξονες όπως στο παιχνίδι: y πάνω, κοιτά προς +z, το αριστερό του χέρι στο +x. Μέτρα.
import numpy as np, ctypes, os
from scipy import ndimage as nd
WORK = os.environ.get("DEATH_WORK", "/home/claude/death-work")
C = ctypes.CDLL(WORK + "/cloth.so")
J = dict(root=(0, 0, 0), waist=(0, 1.12, 0), chest=(0, 1.55, 0), head=(0, 2.13, .02),
         armR=(-.29, 1.915, 0), foreR=(-.64, 1.70, .05), handR=(-.97, 1.60, .25),
         armL=(.29, 1.915, 0), foreL=(.65, 1.76, .17), handL=(.93, 1.83, .50))
J = {k: np.array(v, float) for k, v in J.items()}
fp = lambda a: a.ctypes.data_as(ctypes.c_void_p)
f32 = lambda a: np.ascontiguousarray(a, np.float32)
i32 = lambda a: np.ascontiguousarray(a, np.int32)
def bvh(v, f): v, f = f32(v), i32(f); C.bvh(len(v), fp(v), len(f), fp(f))
def trace(o, d):
    o, d = f32(o), f32(d); n = len(o); t = np.zeros(n, np.float32); i = np.zeros(n, np.int32); uv = np.zeros((n, 2), np.float32)
    C.trace(n, fp(o), fp(d), fp(t), fp(i), fp(uv)); return t, i, uv
def ao(p, n, rays=48, maxd=.5, bias=.004):
    p, n = f32(p), f32(n); o = np.zeros(len(p), np.float32); C.ao(len(p), fp(p), fp(n), rays, ctypes.c_float(maxd), ctypes.c_float(bias), fp(o)); return o
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * k
def curve(pts, t):  # ομαλή καμπύλη από σημεία (t 0–1 κατά μήκος)
    from scipy.interpolate import PchipInterpolator
    P = np.asarray(pts, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return PchipInterpolator(s / s[-1], P)(t)
def noise(h, w, sy, sx, seed, wrap=True, oct=1):  # -1..1, sy sx: πόσα κελιά στην εικόνα
    r = np.random.default_rng(seed); out = np.zeros((h, w)); A = 1; T = 0
    for o in range(oct):
        ny, nx = max(2, int(round(sy * 2 ** o))), max(2, int(round(sx * 2 ** o))); g = r.uniform(-1, 1, (ny + 3, nx + (0 if wrap else 3)))
        Y, X = np.mgrid[0:h, 0:w]; Y = Y / h * ny + 1; X = X / w * nx + (0 if wrap else 1)
        out += A * nd.map_coordinates(g, [Y, X], order=3 if ny * nx < 1e5 else 1, mode="grid-wrap" if wrap else "nearest"); T += A; A *= .5
    return out / T * 1.6
def grid_normals(P, wrap):
    du = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) if wrap else np.gradient(P, axis=1); dv = np.gradient(P, axis=0)
    return unit(np.cross(dv, du))
def grid_faces(nv, nu, wrap, alive=None):
    U = nu if wrap else nu - 1; i, j = np.meshgrid(np.arange(nv - 1), np.arange(U), indexing="ij"); k = (j + 1) % nu
    a, b, c, d = i * nu + j, i * nu + k, (i + 1) * nu + k, (i + 1) * nu + j
    q = np.stack([a, d, c, b], -1).reshape(-1, 4)
    if alive is not None: q = q[alive.reshape(-1)[q].all(1)]
    return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
# Σχισίματα: κάθε ένα ξεκινά από ψηλά (s) και ανοίγει ως τον ποδόγυρο. Θετικό: ύφασμα, αρνητικό: κενό (περίπου μέτρα).
def tears(h, w, width, length, gaps, seed, trim=.0, holes=0, wrap=True):
    r = np.random.default_rng(seed); s = np.linspace(0, 1, h)[:, None]; u = (np.arange(w) / w if wrap else np.linspace(0, 1, w))[None]
    W = np.interp(s[:, 0], np.linspace(0, 1, len(width)), width)[:, None]; f = np.full((h, w), .2)
    wob = noise(h, w, length / .16, W.max() / .3, seed + 1, wrap, 2) * .02; rag = noise(h, w, length / .035, W.max() / .03, seed + 2, wrap, 2) * .009
    for (c, top, wid, p) in gaps:
        k = np.clip((s - top) / max(1e-3, 1 - top), 0, 1); d = u - c
        if wrap: d = (d + .5) % 1 - .5
        lean = r.uniform(-.06, .06); g = np.abs(d * W - lean * k + wob) - wid * k ** p
        f = np.minimum(f, np.where(s > top - .02, np.where(s < top, np.hypot(np.abs(d * W + wob), (top - s) * length), g), .2))
    low = 1 - trim * (.5 + .5 * noise(1, w, 1, W.max() / .16, seed + 3, wrap)); f = np.minimum(f, (low - s) * length)
    f = f + rag * ss(.2, .02, np.abs(f))
    if holes:
        n = noise(h, w, length / .16, W.max() / .045, seed + 4, wrap, 2); near = ss(1 - holes, 1, s) ; f = np.minimum(f, (1.28 - .62 * near - n) * .05)  # στενόμακρα
    return f
