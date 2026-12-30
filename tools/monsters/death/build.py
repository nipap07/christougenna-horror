# Ενώνει ύφασμα και σκληρά κομμάτια σε ΕΝΑ πλέγμα με μία εικόνα: python3 build.py [γρήγορα: q]  ➜ $DEATH_WORK/death.glb
from base import *
from parts import *
import sheet as SHT
import sys, json, struct, io, time, cv2
from PIL import Image
Q = "q" in sys.argv; AW, AH = 2048, 1024
BONES = [("root", None, J["root"]), ("waist", "root", J["waist"]), ("chest", "waist", J["chest"]), ("head", "chest", J["head"]), ("armR", "chest", J["armR"]), ("foreR", "armR", J["foreR"]), ("handR", "foreR", J["handR"]), ("scythe", "handR", HOLD),
         ("armL", "chest", J["armL"]), ("foreL", "armL", J["foreL"]), ("handL", "foreL", J["handL"]), ("drapeL", "foreL", mix(J["foreL"], J["handL"], .45)), ("drapeR", "foreR", mix(J["foreR"], J["handR"], .45)), ("loop", "waist", np.array([.24, 1.55, .22])), ("rag", "scythe", SW(188, 116)), ("rag2", "scythe", SW(277, 128, .04))]
FING = {}  # δάχτυλα του ανοιχτού χεριού, συμπληρώνονται πιο κάτω
BI = {b[0]: i for i, b in enumerate(BONES)}
srgb = lambda c: np.array(c, float) / 255
class Mesh:
    P, N, T, W, C, F = [], [], [], [], [], []; n = 0; tri = {}
    @classmethod
    def add(M, name, P, N, uv, w, c, F):  # w: λίστα από (κόκαλο, βάρος ανά κορυφή)
        M.P.append(P); M.N.append(N); M.T.append(uv); M.C.append(c); full = np.zeros((len(P), 64)); [full.__setitem__((slice(None), BI[b]), full[:, BI[b]] + k) for b, k in w]; M.W.append(full); M.F.append(F + M.n); M.n += len(P); M.tri[name] = M.tri.get(name, 0) + len(F)
IMG = np.zeros((AH, AW, 4)); NOR = np.full((AH, AW, 3), .5); ORM = np.zeros((AH, AW, 3)); ORM[..., 1] = 1; USED = np.zeros((AH, AW), bool)
samp = lambda A, y, x, mode: np.stack([nd.map_coordinates(A[..., k], [y, x], order=1, mode="nearest", prefilter=False) for k in range(A.shape[-1])], -1)
class Patch:
    # P: πλέγμα (σειρές, στήλες, 3)· wu wv: κλείνει γύρω· rows cols: ποιες γραμμές κρατά το ελαφρύ σχήμα (δείκτες)· rect: θέση στην εικόνα
    def __init__(s, P, rows, cols, rect, wu=False, wv=False, flip=1, smooth=0):
        s.wu, s.wv, s.rect, s.flip = wu, wv, rect, flip
        L = nd.gaussian_filter(P, (smooth, smooth, 0), mode=("wrap" if wv else "nearest", "wrap" if wu else "nearest", "nearest")) if smooth else P
        if wu: P = np.concatenate([P, P[:, :1]], 1); L = np.concatenate([L, L[:, :1]], 1); cols = np.r_[cols, P.shape[1] - 1]
        if wv: P = np.concatenate([P, P[:1]], 0); L = np.concatenate([L, L[:1]], 0); rows = np.r_[rows, P.shape[0] - 1]
        s.hi, s.rows, s.cols = P, np.asarray(rows, float), np.asarray(cols, float); s.H, s.Wd = P.shape[:2]; R, K = np.meshgrid(s.rows, s.cols, indexing="ij"); s.low = samp(L, R, K, 0)
        s.u, s.v = K / (s.Wd - 1), R / (s.H - 1); s.lown = s.normals(s.low)
        x, y, w, h = rect; p = 1.5; s.uv = np.stack([(x + p + s.u * (w - 2 * p)) / AW, (y + p + s.v * (h - 2 * p)) / AH], -1)
    def normals(s, L):
        A = np.concatenate([L[:, -2:-1], L, L[:, 1:2]], 1) if s.wu else np.concatenate([2 * L[:, :1] - L[:, 1:2], L, 2 * L[:, -1:] - L[:, -2:-1]], 1); du = A[:, 2:] - A[:, :-2]
        A = np.concatenate([L[-2:-1], L, L[1:2]], 0) if s.wv else np.concatenate([2 * L[:1] - L[1:2], L, 2 * L[-1:] - L[-2:-1]], 0); dv = A[2:] - A[:-2]; return unit(np.cross(dv, du)) * s.flip
    def faces(s, f=None):
        r, c = s.low.shape[:2]; F = grid_faces(r, c, False)
        if s.flip < 0: F = F[:, ::-1]
        if f is None: return F
        q = F.reshape(2, -1, 3); keep = np.zeros((r - 1, c - 1), bool); Y, X = s.rows / (s.H - 1) * (f.shape[0] - 1), s.cols / (s.Wd - 1) * (f.shape[1] - 1)
        for i in range(r - 1):
            for j in range(c - 1): keep[i, j] = (f[int(Y[i]):int(np.ceil(Y[i + 1])) + 1, int(X[j]):int(np.ceil(X[j + 1])) + 1] > -.012).any()
        return q[:, keep.reshape(-1)].reshape(-1, 3)
    def texels(s):
        x, y, w, h = s.rect; p = 1.5; U = np.clip((np.arange(w) + .5 - p) / (w - 2 * p), 0, 1); V_ = np.clip((np.arange(h) + .5 - p) / (h - 2 * p), 0, 1); return np.meshgrid(V_, U, indexing="ij")
    # κάθε εικονοστοιχείο: η κάθετη του λεπτομερούς σχήματος ως προς το ελαφρύ. bump: ύψος σε μέτρα πάνω στην εικόνα
    def bake(s, col, alpha, rough, metal, bump=None, aop=None, maxd=.45, rays=40, aomin=.0):
        x, y, w, h = s.rect; V_, U = s.texels(); yy, xx = V_ * (s.H - 1), U * (s.Wd - 1); hp = samp(s.hi, yy, xx, 0); hp = nd.gaussian_filter(hp, (.6, .6, 0)); du, dv = np.gradient(hp, axis=1), np.gradient(hp, axis=0); hn = unit(np.cross(dv, du)) * s.flip
        if bump is not None: g = hp + hn * bump[..., None]; du, dv = np.gradient(g, axis=1), np.gradient(g, axis=0); hn = unit(np.cross(dv, du)) * s.flip
        ry = np.interp(yy, s.rows, np.arange(len(s.rows))); rx = np.interp(xx, s.cols, np.arange(len(s.cols))); ln = unit(samp(s.lown, ry, rx, 0)); e = .35
        a = samp(s.low, ry, np.clip(rx - e, 0, None), 0); b = samp(s.low, ry, rx + e, 0); T = unit(b - a); a = samp(s.low, np.clip(ry - e, 0, None), rx, 0); b = samp(s.low, ry + e, rx, 0); Bt = -unit(b - a)
        M = np.stack([T, Bt, ln], -1); det = np.linalg.det(M); ok = np.abs(det) > .08; m = np.zeros_like(hn); m[..., 2] = 1; m[ok] = np.linalg.solve(M[ok], hn[ok][..., None])[..., 0]; m[..., 2] = np.maximum(m[..., 2], .25); m = unit(m)
        cav = ((hp - nd.gaussian_filter(hp, (3, 3, 0))) * hn).sum(-1) + (0 if bump is None else bump - nd.gaussian_filter(bump, 3))
        if Q: o = np.ones((h, w))
        else:
            st = 2; o = ao(hp[::st, ::st].reshape(-1, 3) if aop is None else aop, hn[::st, ::st].reshape(-1, 3), rays, maxd, .006).reshape(hp[::st, ::st].shape[:2]); o = cv2.resize(nd.gaussian_filter(o, .8), (w, h), interpolation=cv2.INTER_LINEAR)
        c = col(U, V_, hp, hn, cav, o); sl = (slice(y, y + h), slice(x, x + w)); IMG[sl][..., :3] = c; IMG[sl][..., 3] = alpha; NOR[sl] = m * .5 + .5; ORM[sl] = np.stack([np.maximum(o, aomin), np.broadcast_to(rough if not callable(rough) else rough(cav, o), (h, w)), np.broadcast_to(metal, (h, w))], -1); USED[sl] = True
def even(n, k): return np.linspace(0, n - 1, k)
def ring_i(n, k): return np.arange(k) * n / k
def body_w(p):
    y = p[..., 1]; c = ss(1.18, 1.62, y); r = ss(1.10, .55, y); return [("chest", c), ("root", (1 - c) * r), ("waist", (1 - c) * (1 - r))]
CL = {k: np.load(f"{WORK}/{k}.npz") for k in ("gown", "under", "over", "mantle", "cowl", "sleeveL", "sleeveR", "hood")}
CL = {k: {q: d[q] for q in ("P", "f", "wrap")} for k, d in CL.items()}
# κουκούλα όπως στο φύλλο: μυτερή πάνω, ανοίγει σαν καμπάνα προς τους ώμους
_p = CL["hood"]["P"].astype(float); _y = _p[..., 1]; _k = np.interp(_y, [2.10, 2.18, 2.30, 2.40, 2.48, 2.54, 2.60], [1.42, 1.40, 1.24, 1.06, .92, .78, .60]); _p[..., 0] = _p[..., 0] * nd.gaussian_filter(_k, 2); _p[..., 1] = _y + .035 * np.exp(-(_p[..., 0] / .05) ** 2) * ss(2.44, 2.56, _y); CL["hood"]["P"] = _p
# πιο άγριος ποδόγυρος: βαθιά σκισίματα σε άνισα ύψη, από μέσα φαίνεται το μαύρο πανί
_h, _w = CL["gown"]["f"].shape; _q = np.random.default_rng(41); CL["gown"]["f"] = np.minimum(CL["gown"]["f"], tears(_h, _w, [.9, 2.3, 3.0, 3.6, 4.3, 5.0, 5.6], 2.14, [((i + _q.uniform(-.3, .3)) / 17, _q.uniform(.62, .86), _q.uniform(.025, .06), _q.uniform(.7, 1.1)) for i in range(17)], 43, .13, 0))
V, Fc, n0 = [], [], 0
for k, d in CL.items():
    if k == "hood" and False: continue
    f = grid_faces(*d["P"].shape[:2], bool(d["wrap"]), d["f"] > 0); V.append(d["P"].reshape(-1, 3)); Fc.append(f + n0); n0 += d["P"].size // 3
CV, CF = np.concatenate(V).astype(float), np.concatenate(Fc)
nb = len(CL["gown"]["P"].reshape(-1, 3)) + len(CL["under"]["P"].reshape(-1, 3)) + len(CL["over"]["P"].reshape(-1, 3)) + len(CL["mantle"]["P"].reshape(-1, 3)) + len(CL["cowl"]["P"].reshape(-1, 3)); nh = len(CV) - CL["hood"]["P"].size // 3; bvh(CV, CF[(CF < nb).all(1) | (CF >= nh).all(1)])  # οι αλυσίδες πατούν και πάνω στην κουκούλα
# ---- Αλυσίδες και κρανία πάνω στο ύφασμα ----
def hug(a, y, lift=.017, smooth=5):  # γωνία και ύψος ➜ σημεία που ακουμπούν στο ρούχο
    d = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); t, i, _ = trace(np.stack([d[:, 0] * 2, y, d[:, 2] * 2], 1), -d); r = np.where(i >= 0, 2 - t, .2); r = np.where(r > 1.2, .3, r); r = np.maximum(nd.maximum_filter1d(r, 5, mode="nearest") * .5 + r * .5, 0); r = nd.gaussian_filter1d(r, smooth, mode="nearest"); return np.stack([d[:, 0] * (r + lift), y, d[:, 2] * (r + lift)], 1), d
LINKS = []  # (θέση, άξονες, κλίμακα, κόκαλο ή None)
def chain(p, nrm, k, bone=None, roll=.7):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; pitch = .0715 * k; n = int(s[-1] / pitch); q = np.linspace(0, s[-1], n + 1); q = (q[1:] + q[:-1]) / 2; X = np.stack([np.interp(q, s, p[:, i]) for i in range(3)], 1); T = unit(np.stack([np.interp(q + .01, s, p[:, i]) - np.interp(q - .01, s, p[:, i]) for i in range(3)], 1)); Nn = np.stack([np.interp(q, s, nrm[:, i]) for i in range(3)], 1); r = np.random.default_rng(int(s[-1] * 1e4))
    for i in range(n):
        N_ = unit(Nn[i] - T[i] * (Nn[i] @ T[i])); S = np.cross(N_, T[i]); a = (roll if i % 2 else roll - np.pi / 2) + r.uniform(-.2, .2); LINKS.append((X[i], np.stack([T[i], S * np.cos(a) + N_ * np.sin(a), N_ * np.cos(a) - S * np.sin(a)]), k * r.uniform(.96, 1.04), bone))
def path(ctrl, n=160): c = curve(np.array([(a, y, 0) for a, y in ctrl]), np.linspace(0, 1, n)); return c[:, 0], c[:, 1]
def onto(pts, back=False, n=140, lift=.026, smooth=4):  # διαδρομή σε εικονοστοιχεία του φύλλου ➜ πάνω στο ρούχο, από μπροστά ή από πίσω
    p = curve(np.array([(x, y, 0) for x, y in pts]), np.linspace(0, 1, n)); sg = -1 if back else 1; x, y = (p[:, 0] - (790 if back else 200)) / 295 * sg, (775 - p[:, 1]) / 295; b = np.linspace(-1.75, 1.75, 90); A = np.repeat(b, n) + (np.pi if back else 0); Y = np.tile(y, 90)
    d = np.stack([np.sin(A), 0 * A, np.cos(A)], 1); t, i, _ = trace(np.stack([d[:, 0] * 2, Y, d[:, 2] * 2], 1), -d); r = np.where((i >= 0) & (t < 1.95), 2 - t, .2).reshape(90, n); a = A.reshape(90, n); e = np.abs(r * np.sin(a) - x); j = e.argmin(0); a = nd.gaussian_filter1d(a[j, np.arange(n)], 3, mode="nearest"); return hug(a, y, lift, smooth)
def route(pts, k, bone=None, back=False, **q): chain(*onto(pts, back, **q), k, bone)
K = 1.02
for l in ([(103, 134), (138, 128), (165, 148), (200, 146), (235, 130), (264, 118), (302, 130)], [(112, 128), (131, 165), (150, 187), (185, 182), (225, 150), (268, 128), (304, 140)], [(292, 134), (258, 130), (215, 155), (165, 205), (120, 256)]): route(l, K)
for l in ([(690, 134), (722, 128), (755, 144), (790, 150), (830, 138), (886, 134)], [(698, 132), (735, 182), (770, 225), (866, 262)], [(820, 292), (865, 350), (888, 400)]): route(l, K, None, True, lift=.004)
route([(247, 335), (262, 385), (290, 402), (303, 378), (292, 325), (270, 285)], K * 1.05, "loop", lift=.03, smooth=8); route([(150, 292), (122, 325), (108, 360)], K)
def belt(ctrl, n=260): c = np.array([(a, (775 - y) / 295, 0) for a, y in ctrl]); a = np.linspace(0, 1, n) * 6.283; y = np.interp(a, c[:, 0], c[:, 1]); y = nd.gaussian_filter1d(y, 6, mode="wrap"); a = np.r_[a, a[:1] + 6.283]; y = np.r_[y, y[:1]]; chain(*hug(a, y, .022, 4), K * 1.22)
# ζώνες: κλειστές γύρω γύρω (0 μπροστά, προς το αριστερό του χέρι), δεν τελειώνουν στον αέρα
belt([(0, 251), (.7, 262), (1.4, 282), (2.3, 280), (3.14, 268), (4.0, 262), (4.9, 266), (5.6, 257), (6.283, 251)]); belt([(0, 291), (.6, 287), (1.4, 276), (2.3, 272), (3.14, 288), (4.0, 296), (4.8, 312), (5.6, 292), (6.283, 291)])
z = np.array([0, 0, 1.])
def free(c, k, bone, n=60): p = curve(np.array(c), np.linspace(0, 1, n)); chain(p, np.tile(z, (n, 1)), k, bone)
free([SW(188, 112), SW(183, 220), SW(185, 316)], .78, "rag"); free([SW(277, 122, .045), SW(282, 260, .05), SW(286, 402, .05)], .74, "rag2"); free([SW(330, 462, .045), SW(311, 512, .03), SW(326, 575, .045), SW(362, 592, .045)], .74, "scythe")
SK = []
for px, py, k, yaw, pit, tw in ((207, 236, .62, -.08, .05, .05), (218, 288, .72, -.25, .05, -.08), (247, 325, .94, .10, .08, .06), (112, 378, .74, -.75, .12, .16)):
    x, y = (px - 200) / 295, (775 - py) / 295; g_ = np.linspace(-.05, .05, 7); gx, gy = (q.ravel() for q in np.meshgrid(x + g_, y + g_)); t, i, _ = trace(np.stack([gx, gy, 0 * gx + 2], 1), np.tile([0, 0, -1.], (49, 1))); zz = np.percentile(2 - t[i >= 0], 75) if (i >= 0).any() else print("κρανίο στον αέρα", x, y) or .1; cy, sy, cp, sp, cr, sr = np.cos(yaw), np.sin(yaw), np.cos(pit), np.sin(pit), np.cos(tw), np.sin(tw)
    Rm = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]); SK.append((np.array([x, y, zz + .03]), Rm, k, None))
for a_, y_ in ((np.pi - .80, 1.585), (np.pi + .80, 1.585)):  # δύο ακόμη πίσω, στους γοφούς, όπως στο φύλλο
    p_, d_ = hug(np.linspace(a_ - .08, a_ + .08, 9), np.full(9, y_), .035, 1); c_, s_ = np.cos(a_), np.sin(a_); SK.append((p_[4], np.array([[c_, 0, s_], [0, 1, 0], [-s_, 0, c_]]), .86, None))
# ---- Σκληρά κομμάτια ----
def solid(name, pt, pose=None, w=None, F=None, c=None):
    L = pt.low if pose is None else pose(pt.low); N_ = pt.normals(L); n = L.reshape(-1, 3); Mesh.add(name, n, N_.reshape(-1, 3), pt.uv.reshape(-1, 2), w(n) if callable(w) else [(w, np.ones(len(n)))], np.tile([0, 0, 255, 0], (len(n), 1)) if c is None else c, pt.faces() if F is None else F)
skp = skull(200, 200); lon = np.array([0, .13, .23, .31, .37, .415, .455, .5, .545, .585, .63, .69, .77, .87]) * 200; lat = np.array([.004, .12, .27, .40, .465, .50, .54, .585, .635, .705, .79, .996]) * 199
SKP = Patch(skp, lat, lon, (1728, 352, 320, 336), wu=True)
FNG = Patch(finger_tex(), ring_i(48, 6), np.array([0, .06, .36, .43, .50, .65, .70, .75, .85, 1]) * 511, (1536, 688, 512, 96), wv=True)
BON = Patch(bone_tex(), ring_i(40, 6), np.array([0, .14, .5, .86, 1]) * 511, (1536, 784, 512, 64), wv=True)
LNK = Patch(link_tex(), ring_i(32, 3) + 5, ring_i(128, 6), (256, 968, 256, 56), wu=True, wv=True, flip=-1)
shP, shM = shaft(); BLP, BLX = blade()
SHF = Patch(shP, ring_i(96, 7), np.r_[0, .045, .07, .10, .16, .25, .33, .40, .43, .52, .60, .635, .665, .70, .735, .765, .80, .84, .875, .91, .93, .955, 1] * 1535, (0, 688, 1024, 120), wv=True)
MSK = nd.binary_fill_holes(nd.binary_closing(SHT.MS, iterations=2)); SD = nd.distance_transform_edt(MSK) - nd.distance_transform_edt(~MSK)
BLF = SHT.look(BLX[..., 0], BLX[..., 1], SD.astype(np.float32)) / 290
BLD = Patch(BLP, np.r_[0, .06, .28, .44, .56, .72, .94] * 160, np.linspace(0, 1, 15) * 1023, (0, 808, 1024, 160), wv=True)
hm = MSK.copy(); hm[:, 338:] = False; hm[140:] = False; hm[118:, :178] = False; hm[132:, :250] = False; hd_ = nd.distance_transform_edt(hm) - nd.distance_transform_edt(~hm); HX, HY = np.meshgrid(np.linspace(174, 340, 200), np.linspace(8, 142, 160)); HF_ = SHT.look(HX, HY, hd_.astype(np.float32)); HT_ = .062 * np.sqrt(np.clip(1 - (1 - np.clip(HF_ / 30, 0, 1)) ** 2, 0, 1)) + .002 + .35 * np.clip(SHT.look(HX, HY, cv2.GaussianBlur(SHT.SC.mean(-1), (0, 0), 1.5)), 0, .35) * .06
HDF = Patch(SW(HX, HY, HT_), even(160, 9), even(200, 11), (1536, 848, 512, 176), flip=1); HDB = Patch(SW(HX, HY, -HT_), even(160, 9), even(200, 11), (1536, 848, 512, 176), flip=-1)
for p, R, k, b in SK: solid("skull", SKP, lambda L: (L * k) @ R.T + p, "loop" if False else body_w)
Lk = LNK.low
for p, R, k, b in LINKS: solid("chain", LNK, lambda L: (L * k) @ R + p, b or body_w, c=np.tile([0, 0, 255, 0], (Lk.size // 3, 1)))
solid("shaft", SHF, None, "scythe")
for q in (HDF, HDB): solid("blade", q, None, "scythe", q.faces(HF_ / 290))
solid("blade", BLD, None, "scythe", BLD.faces(BLF))
def along(pt, path, L, fat=1.32):  # λυγίζει ένα ίσιο κομμάτι (μήκος 1 στον x) πάνω σε καμπύλη
    x = pt.low[..., 0]; t = np.linspace(0, 1, 200); P = path(t); T, S, U = frame(P); i = np.clip(x, 0, 1) * 199; g = lambda A: samp(A[None], 0 * i, i, 0); return g(P) + g(S) * (pt.low[..., 1:2] * L * fat) + g(U) * (pt.low[..., 2:3] * L * fat)
F_ = unit(np.array([.78, .20, .52])); Np = np.array([-.36, .34, .87]); Np = unit(Np - F_ * (Np @ F_)); Sd = np.cross(Np, F_); Sd *= np.sign(Sd[1]); H0_ = J["handL"]
def arc(o, d, n, L, bend):  # δάχτυλο: αρχή, κατεύθυνση, προς τα πού κλείνει, μήκος, γωνίες στις τρεις αρθρώσεις
    def f(t):
        g = bend[0] * ss(-.05, .05, t) + bend[1] * ss(.36, .50, t) + bend[2] * ss(.63, .77, t) + bend[3] * ss(.8, 1, t); s = d[None] * np.cos(g)[:, None] + n[None] * np.sin(g)[:, None]; return o + np.r_[np.zeros((1, 3)), np.cumsum((s[1:] + s[:-1]) / 2, 0)] * L / (len(t) - 1)
    return f
fw = lambda s, f, n=0: H0_ + F_ * f + Sd * s + Np * n
SPEC = [("thumb", fw(0.044, 0.041), unit(F_ * .35 + Sd * 1.0 + Np * .10), 0.221, (0, .10, .22, .35)), ("index", fw(0.044, 0.127), unit(F_ + Sd * .62 - Np * .12), 0.250, (0, .22, .30, .45)), ("middle", fw(0.014, 0.138), unit(F_ + Sd * .14 - Np * .20), 0.271, (0, .28, .34, .45)), ("ring", fw(-0.016, 0.131), unit(F_ - Sd * .36 - Np * .12), 0.250, (.05, .36, .42, .5)), ("pinky", fw(-0.043, 0.113), unit(F_ - Sd * .85 + Np * .02), 0.217, (.1, .42, .45, .5))]
for n, o, d, L, b in SPEC:
    f = arc(o, d, Np, L, b); m = f(np.linspace(0, 1, 200))[86]
    for q, up, at in ((n + "0", "handL", o), (n + "1", n + "0", m)): BI[q] = len(BONES); BONES.append((q, up, at))
    t = FNG.low[..., 0].reshape(-1); k = ss(.38, .48, t); solid("hand", FNG, lambda P: along(FNG, f, L), lambda p: [(n + "0", 1 - k), (n + "1", k)])
    e = o + d * .012; st = H0_ + (o - H0_ - F_ * ((o - H0_) @ F_)) * .45 + F_ * .012; solid("hand", BON, lambda P: along(BON, lambda t: st + (e - st) * t[:, None] - Np * (.012 * np.sin(t * 3.14))[:, None], np.linalg.norm(e - st) * (1.35 if n != "thumb" else 2.2)), "handL")
def slab(o, F, S, N_, bone, L=.137, W=.056, T=.022):  # σκούρο δέρμα ανάμεσα στα κόκαλα της παλάμης
    pt = PLM; solid("hand", pt, lambda P: o + F * (P[..., :1] * L) + S * (P[..., 1:2] * (W * (.62 + .38 * ss(0, .8, P[..., :1])))) + N_ * (P[..., 2:3] * T), bone)
x = np.linspace(0, 1, 64); g = np.arange(48) / 48 * 6.283; ten = np.abs(np.sin(g[:, None] * 5)) * .16
PLM = Patch(np.stack([np.broadcast_to(x, (48, 64)), np.cos(g)[:, None] * np.sin(np.clip(x * 1.1 + .1, 0, 1) * 3.0) ** .5, np.sin(g)[:, None] * np.sin(np.clip(x * 1.1 + .1, 0, 1) * 3.0) ** .5 * (1 + ten)], -1), ring_i(48, 6), np.array([0, .3, .7, 1]) * 63, (0, 968, 256, 56), wv=True)
slab(H0_ + F_ * .005, F_, Sd, Np, "handL")
def arm(h, el, S, N_, bone):
    d = unit(el - h)
    for s in (-1, 1): p0, p1 = h + S * .010 * s - d * .01, h + S * .012 * s + d * .27; solid("hand", BON, lambda P: along(BON, lambda t: p0 + (p1 - p0) * t[:, None], .24), bone)
arm(H0_, J["foreL"], Sd, Np, "foreL")
wr = J["handR"]; E1 = wr - HOLD; E1 = unit(E1 - SAX * (E1 @ SAX)); E2 = np.cross(SAX, E1); E2 *= np.sign(E2[2]); W0 = HOLD + E1 * .125 + E2 * .035
for i, (off, L) in enumerate(((.050, .205), (.017, .215), (-.017, .205), (-.050, .18))):
    def f(t, off=off, i=i): g = np.radians(42 + t * (238 - i * 6)); r = np.interp(t, [0, .2, .5, 1], [.064, .057, .050, .040]); return HOLD + SAX * (off - .012 * t)[:, None] + E1 * (np.cos(g) * r)[:, None] + E2 * (np.sin(g) * r)[:, None]
    solid("hand", FNG, lambda P: along(FNG, f, L), "handR"); k = f(np.linspace(0, 1, 9))[0]; st = W0 + SAX * off * .42; solid("hand", BON, lambda P: along(BON, lambda t: st + (k - st) * t[:, None] + E2 * (.012 * np.sin(t * 3.14))[:, None], np.linalg.norm(k - st) * 1.5), "handR")
def f(t): g = np.radians(-28 - t * 170); r = np.interp(t, [0, .2, 1], [.085, .058, .043]); return HOLD + SAX * (.062 + .02 * t)[:, None] + E1 * (np.cos(g) * r)[:, None] + E2 * (np.sin(g) * r)[:, None]
solid("hand", FNG, lambda P: along(FNG, f, .19), "handR"); slab(W0 - E1 * .0, unit(HOLD + E1 * .045 + E2 * .045 - W0), SAX, E2, "handR", .085, .055, .014); arm(W0, J["foreR"], SAX, E2, "foreR")
HV, HF = np.concatenate(Mesh.P), np.concatenate(Mesh.F)  # τα σκληρά, για τις σκιές πάνω στο ύφασμα
bvh(np.concatenate([CV, HV]), np.concatenate([CF, HF + len(CV)]))
# ---- Ύφασμα ----
def cloth_col(name, img, edge=None, seed=0, gain=1.0, tip=(84, 74, 72)):
    def f(U, V_, hp, hn, cav, o):
        h, w = U.shape; n2 = noise(h, w, h / 9, w / 2.4, seed + 1, False, 1); c = img * gain * (1 + .08 * n2)[..., None]; c = c * (1 + np.clip(cav / .005, -.35, .45))[..., None]
        return mix(c, srgb(tip) * (1 + .3 * n2)[..., None], (np.exp(-np.abs(edge) / .008) * .40)[..., None])
    return f
def extents(name):  # πόσο φτάνει κάθε ρούχο ανά ύψος, για να ταιριάξει με το περίγραμμα του φύλλου
    P = CL[name]["P"].reshape(-1, 3)[CL[name]["f"].reshape(-1) > 0].astype(float); ys = np.linspace(0, 2.7, 55); E = np.array([[np.max((P[np.abs(P[:, 1] - y) < .06][:, k] * s_), initial=.05) for k, s_ in ((0, 1), (0, -1), (2, 1), (2, -1))] for y in ys]); return ys, nd.gaussian_filter1d(E, 1.2, axis=0)
def paint(name, hp):  # κάθε σημείο του ρούχου παίρνει χρώμα και ανάγλυφο από την όψη που το βλέπει
    ys, E = extents(name); y = hp[..., 1]; e = [np.interp(y, ys, E[:, k]) for k in range(4)]; x, z_ = hp[..., 0], hp[..., 2]; tx = np.clip(np.where(x > 0, x / e[0], x / e[1]), -1, 1); tz = np.clip(np.where(z_ > 0, z_ / e[2], z_ / e[3]), -1, 1); py = np.clip(775 - np.where(y < .1, .2 - y, y) * 295, 8, 748); C, T_, S_ = 0, 0, 0
    n = np.stack([tx, tz], -1); n = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6)
    for v, w_, t in (("front", n[..., 1], tx), ("back", -n[..., 1], -tx), ("left", n[..., 0], -tz), ("right", -n[..., 0], tz)):
        a, b = SHT.span(v, py); px = (a + b) / 2 + t * (b - a) / 2 * .97; w_ = np.clip(w_ * (.92 if v in ("left", "right") else 1), 0, 1) ** 7; C = C + SHT.look(px, py) * w_[..., None]; T_ = T_ + SHT.look(px, py, SHT.HT) * w_; S_ = S_ + w_
    return C / (S_[..., None] + 1e-6), T_ / (S_ + 1e-6)
ARM_F = np.array([(118, 150), (100, 195), (78, 250), (58, 300), (42, 345), (55, 400), (62, 455)], float); ARM_S = np.array([(528, 150), (532, 195), (528, 250), (520, 300), (515, 345), (540, 390), (558, 430)], float); ARM_W = np.array([26, 30, 34, 34, 30, 22, 10], float); ARM_Z = np.array([34, 36, 38, 38, 34, 26, 14], float)
def paint_arm(sd, U, V_, dropk=.45):  # μανίκι: η θέση στο ύφασμα ➜ η θέση στο ζωγραφισμένο χέρι
    a = U * 2 * np.pi; low = (1 - np.cos(a)) / 2; t = np.clip(V_ * (.68 + .32 * low), 0, 1) * 6; g = lambda A: np.interp(t, np.arange(7), A); lat = np.sin(a) * (1 if sd == "L" else -1); cz = -np.cos(a)  # κάτω μέρος του μανικιού: η εσωτερική πλευρά όταν το χέρι κρέμεται
    f = np.stack([g(ARM_F[:, 0]) + cz * g(ARM_W) * .85, g(ARM_F[:, 1])], -1); s = np.stack([g(ARM_S[:, 0]) - lat * g(ARM_Z) * .85, g(ARM_S[:, 1])], -1); fx = f[..., 0]; bx = 790 + (200 - fx) * 1.0; m = sd == "L"
    F1 = 400 - fx if m else fx; B1 = 790 - (200 - fx) if m else 790 + (200 - fx); S1 = s[..., 0] if m else 1592 - s[..., 0]; wf = np.clip(lat, 0, 1) ** 5; wb = np.clip(-lat, 0, 1) ** 5; ws = np.clip(np.cos(a), 0, 1) ** 5; wi = np.clip(-np.cos(a), 0, 1) ** 5; W_ = wf + wb + ws + wi; C, T_ = 0, 0
    for w_, X, Y in ((wf + wi, F1, f[..., 1]), (wb, B1, f[..., 1]), (ws, S1, s[..., 1])): C = C + SHT.look(X, Y) * w_[..., None]; T_ = T_ + SHT.look(X, Y, SHT.HT) * w_
    return C / W_[..., None], T_ / W_
def cloth(name, nr, nc, rect, base, w, col, red, length, circ, seed, edge_tip=(92, 82, 78), flip=1):
    d = CL[name]; P, f = d["P"].astype(float), d["f"].astype(float); wu = bool(d["wrap"]); H, W = f.shape; pt = Patch(P, even(H, nr), ring_i(W, nc) if wu else even(W, nc), rect, wu=wu, smooth=1.2, flip=flip)
    f2 = np.concatenate([f, f[:, :1]], 1) if wu else f; V_, U = pt.texels(); e = nd.map_coordinates(f2, [V_ * (H - 1), U * (f2.shape[1] - 1)], order=1); h, wd = e.shape
    th = noise(h, wd, h / 26, wd / 2.6, seed + 9, False, 1); e2 = e + np.clip(th - .25, 0, 1) * .040 * (e < .015); px = length / h; al = np.clip(.5 + e2 / (2.2 * px), 0, 1)
    if name == "hood": e = V_ * .8 - .004 - .016 * np.clip(noise(h, wd, 3, wd / 9, 77, False, 3), 0, 1); e = np.where(V_ > .6, np.minimum(e, (2.17 - .03 * noise(h, wd, 3, 14, 78, False, 2) - V_ * 0 < samp(pt.hi, V_ * (pt.H - 1), U * (pt.Wd - 1), 0)[..., 1]) * .1 - .05), e); al = np.clip(.5 + e / .005, 0, 1)
    yy, xx = V_ * (pt.H - 1), U * (pt.Wd - 1); hp = samp(pt.hi, yy, xx, 0); img, rel = paint_arm(name[-1], U, V_) if name[:6] == "sleeve" else paint(name, hp); bump = rel * .016 + noise(h, wd, h / 3.2, wd / 2.4, seed + 5, False, 1) * .0003
    pt.bake(cloth_col(name, img, e, seed, base), al, .93, 0, bump)
    low_ = np.concatenate([P, P[:, :1]], 1)[..., 1] if wu else P[..., 1]; f2 = np.where(low_ < .10, -1, f2) if name in ("gown", "under") else f2  # κομμάτια πεσμένα στο πάτωμα
    n = pt.low.reshape(-1, 3); fr_ = np.clip(pt.v.reshape(-1), 0, 1); Mesh.add(name, n, pt.lown.reshape(-1, 3), pt.uv.reshape(-1, 2), w(n, fr_), col(n, fr_, pt.u.reshape(-1)), pt.faces(np.where(np.linspace(0, 1, H)[:, None] < dict(gown=.05, mantle=.07).get(name, -1), -1, f2) if name != "hood" else None)); return pt
def C4(sw, ph, fr_, void=0): n = len(sw); return np.stack([np.clip(sw, 0, 1) * 255, (np.asarray(ph) % 1) * 255, np.full(n, 255. - 255 * void), np.clip(fr_, 0, 1) * 255], 1)
def arm_w(sd):
    A, B_, H = J["arm" + sd], J["fore" + sd], J["hand" + sd]
    def f(p, v):
        k = ss(.42, .62, v); below = np.maximum(0, np.interp(v, [0, .5, 1], [A[1], B_[1], H[1]]) - p[:, 1]); d = ss(.10, .42, below) * ss(.35, .6, v); s = ss(.12, 0, v) * .5; return [("chest", s), ("arm" + sd, (1 - k) * (1 - s) * (1 - d * .5)), ("fore" + sd, k * (1 - d) * (1 - s)), ("drape" + sd, (d * k + d * .5 * (1 - k)) * (1 - s))]
    return f
def mantle_w(p, v):
    k = ss(.22, .52, np.abs(p[:, 0])) * ss(1.45, 1.8, p[:, 1]) * .8; L = p[:, 0] > 0; b = body_w(p); return [(n, q * (1 - k)) for n, q in b] + [("armL", k * L), ("armR", k * ~L)]
def cowl_w(p, v): h = ss(.55, 0, v) * .45; return [("head", h), ("chest", 1 - h)]
def hood_w(p, v): h = ss(1.98, 2.16, p[:, 1]) * .92 + .08; return [("head", h), ("chest", 1 - h)]
def facing(n): d = CL[n]; P = d["P"].astype(float); N = grid_normals(P, bool(d["wrap"])); c = P.mean(1, keepdims=True) if d["wrap"] else P.mean((0, 1), keepdims=True); return 1 if ((P - c) * N).sum(-1).mean() > 0 else -1
FL = {n: facing(n) for n in CL}  # ποια όψη είναι η έξω
T0 = time.time()
cloth("gown", 26, 51, (0, 0, 1280, 448), 1.15, lambda p, v: body_w(p), lambda p, v, u: C4(ss(1.15, .05, p[:, 1]) * .8, u * 3, ss(.75, .0, p[:, 1])), .55, 2.14, 5.6, 100)
cloth("under", 6, 18, (832, 560, 448, 128), .70, lambda p, v: body_w(p), lambda p, v, u: C4(ss(1.0, .05, p[:, 1]) * .5, u * 2, ss(.6, 0, p[:, 1])), .2, 1.35, 3.6, 120)
cloth("over", 10, 34, (1024, 688, 512, 280), 1.2, lambda p, v: body_w(p), lambda p, v, u: C4(ss(.25, 1, v) * .4, u * 3, ss(.7, 1.1, v) * .35), 0, .98, 4.2, 130)
cloth("mantle", 11, 48, (0, 448, 832, 240), 1.2, mantle_w, lambda p, v, u: C4(ss(.35, 1, v) * .45, u * 3, ss(.8, 1.1, v) * .3), .35, .74, 4.2, 140)
cloth("cowl", 6, 34, (832, 448, 448, 112), 1.2, cowl_w, lambda p, v, u: C4(ss(.6, 1, v) * .12, u * 2, 0 * v), .2, .36, 2.9, 160)
cloth("sleeveL", 17, 30, (1280, 0, 448, 384), 1.15, arm_w("L"), lambda p, v, u: C4(ss(.45, 1, v) * ss(1.75, 1.2, p[:, 1]) * .9, u * 2, ss(1.3, .8, p[:, 1]) * .45), .5, 1.6, 2.9, 180, flip=FL["sleeveL"])
cloth("sleeveR", 15, 24, (1728, 0, 320, 320), 1.15, arm_w("R"), lambda p, v, u: C4(ss(.45, 1, v) * ss(1.6, 1.0, p[:, 1]) * .7, u * 2, ss(1.3, .8, p[:, 1]) * .45), .5, 1.4, 1.9, 200, flip=FL["sleeveR"])
hd = cloth("hood", 13, 24, (1280, 384, 448, 304), 1.2, hood_w, lambda p, v, u: C4(0 * v, u, 0 * v), .12, .75, 1.3, 220, flip=FL["hood"])
print("tri χωρίς κενό", Mesh.tri, sum(Mesh.tri.values()), "%.0fs" % (time.time() - T0), flush=True)
# κουρέλια: μυτερές λωρίδες που κρέμονται από το ράσο και σπάνε το περίγραμμα. Οκτώ σχέδια, κομμένα από το κάτω μέρος του φύλλου.
RAG = (512, 968, 1024, 56); rr = np.random.default_rng(12)  # στην εικόνα ξαπλωμένες: 4 στη σειρά, μήκος 256 πλάτος 28
rx, ry, rw, rh_ = RAG; YY, XX = np.mgrid[0:rh_, 0:rw]; col_r = np.zeros((rh_, rw, 3)); al_r = np.zeros((rh_, rw)); rel_r = np.zeros((rh_, rw))
SRC = [(100, 430), (150, 560), (235, 470), (285, 520), (720, 480), (765, 420), (850, 500), (905, 520)]
for q in range(8):
    x0, y0 = (q % 4) * 256, (q // 4) * 28; T_, S_ = np.meshgrid((np.arange(256) + .5) / 256, (np.arange(28) + .5) / 28 * 2 - 1); wob = noise(1, 256, 1, 9, 500 + q, False, 3)[0]; wd = (1 - T_ ** 1.6) * (.86 + .25 * noise(1, 256, 1, 26, 520 + q, False, 2)[0]) - .02; e = wd - np.abs(S_ - wob * .30 * T_)
    al_r[y0:y0 + 28, x0:x0 + 256] = np.clip(.5 + e * 6, 0, 1) * (T_ < .985); px, py = SRC[q][0] + S_ * 17, SRC[q][1] + T_ * 205; col_r[y0:y0 + 28, x0:x0 + 256] = SHT.look(px, np.minimum(py, 740)) * 1.2 * (1 + .9 * np.exp(-np.abs(e) / .12))[..., None]; rel_r[y0:y0 + 28, x0:x0 + 256] = SHT.look(px, np.minimum(py, 740), SHT.HT)
sl = (slice(ry, ry + rh_), slice(rx, rx + rw)); IMG[sl][..., :3] = col_r; IMG[sl][..., 3] = al_r; NOR[sl] = np.stack([.5 - np.gradient(rel_r, axis=1) * 2.2, .5 + np.gradient(rel_r, axis=0) * 2.2, np.full_like(rel_r, .97)], -1); ORM[sl] = [.85, .93, 0]
body_bvh = lambda: bvh(CV, CF[(CF < nb).all(1)])
def rag(a, y, Ln, Wd_, out, q, w, tw=0):  # γωνία, ύψος, μήκος, πλάτος, πόσο ανοίγει κάτω
    t = np.linspace(0, 1, 4); p, d = hug(np.full(8, a), np.linspace(y, max(.03, y - Ln), 8), .012, 1); p = np.stack([np.interp(t * 7, np.arange(8), p[:, k]) for k in range(3)], 1); R0 = np.hypot(p[:, 0], p[:, 2]); R0 = np.maximum.accumulate(R0 * .6 + R0.max() * .4 * t) ; dr = d[0]; sd_ = np.array([dr[2], 0, -dr[0]]); wd_ = unit(sd_ + dr * (.8 if q % 2 else -.8)); c_ = dr * (R0 + out * t ** 1.5)[:, None] + np.array([0, 1, 0]) * p[:, 1:2] + sd_ * (tw * t ** 1.3)[:, None]
    c_ = c_ + dr * Wd_ * .16 * ss(0, .4, t)[:, None]; P = np.concatenate([c_ - wd_ * Wd_ / 2, c_ + wd_ * Wd_ / 2]); N_ = np.tile(unit(dr + np.array([0, .15, 0])), (8, 1)); x0, y0 = rx + (q % 4) * 256, ry + (q // 4) * 28; uv = np.concatenate([np.stack([(x0 + 1 + t * 254) / AW, np.full(4, (y0 + 1) / AH)], 1), np.stack([(x0 + 1 + t * 254) / AW, np.full(4, (y0 + 27) / AH)], 1)]); tt = np.r_[t, t]
    F = np.concatenate([[[i, i + 1, i + 5], [i, i + 5, i + 4]] for i in range(3)]); Mesh.add("rags", P, N_, uv, w(P), C4(tt * .75 + .05, np.full(8, rr.uniform()), ss(.8, 0, P[:, 1]) * .9), F)
body_bvh(); G_ = 2.39996
for i in range(50): y = 1.34 - 1.00 * ((i * .618) % 1); rag(i * G_, y, rr.uniform(.34, .56) * (1 if y > .7 else .85), rr.uniform(.12, .20), rr.uniform(.01, .07), i % 8, body_w, rr.uniform(-.05, .05))
bvh(np.concatenate([CV, HV]), np.concatenate([CF, HF + len(CV)]))
# το κενό μέσα στην κουκούλα: μια μαύρη κοιλότητα
r = 3; edge = hd.low[r] * [.96, 1, 1]; ctr = edge.mean(0); pts = np.concatenate([[ctr], edge, [[.15, 2.02, .12], [-.15, 2.02, .12]]]); m = len(pts) - 1; Mesh.add("void", pts, np.tile([0, 0, 1.], (len(pts), 1)), np.tile([(1736) / AW, 328 / AH], (len(pts), 1)), [("head", np.ones(len(pts)))], C4(np.zeros(len(pts)), np.zeros(len(pts)), np.zeros(len(pts)), 1), np.array([[0, 1 + i, 1 + (i + 1) % m] for i in range(m)]))
IMG[320:336, 1728:1744] = [0, 0, 0, 1]
# ---- Υφές των σκληρών ----
def bone_c(U, V_, hp, hn, cav, o): h, w = U.shape; n = noise(h, w, h / 30, w / 30, 300, False, 3); c = mix(srgb((88, 78, 66)), srgb((42, 35, 30)), np.clip(.45 + n * .8, 0, 1)[..., None]); return c * np.clip(1 + cav / .0011, .30, 1.35)[..., None] * (.35 + .65 * o ** .8)[..., None]
SKP.bake(bone_c, 1, .72, 0, None, maxd=.05, aomin=.35)
finc = lambda U, V_, hp, hn, cav, o: bone_c(U, V_, hp, hn, cav, np.ones_like(o)) * (1 - .55 * sum(np.exp(-((U - c) / .02) ** 2) for c in (.40, .46, .675, .725, .815)))[..., None] * mix(np.ones(3), np.array([.50, .44, .40]), ss(.82, 1, U)[..., None]) * (.75 + .25 * ss(0, .3, U))[..., None]
FNG.bake(finc, 1, .7, 0, aop=None, maxd=.01, aomin=1); BON.bake(bone_c, 1, .75, 0, maxd=.01, aomin=1)
PLM.bake(lambda U, V_, hp, hn, cav, o: srgb((62, 48, 38)) * (1 + .5 * noise(*U.shape, 20, 12, 5, False, 3))[..., None], 1, .85, 0, maxd=.01, aomin=.9)
def iron(U, V_, hp, hn, cav, o): h, w = U.shape; n = noise(h, w, h / 16, w / 18, 400, False, 3); c = mix(srgb((86, 84, 85)), srgb((72, 57, 49)), np.clip(n * 1.6 + .15, 0, 1)[..., None]); return c * np.clip(1 + cav / .0009, .45, 1.15)[..., None]
LNK.bake(iron, 1, .55, .35, maxd=.004, aomin=1)
def forged(X, Y, soft=0):  # το χρώμα του φύλλου: το κόκκινο γίνεται σκουριά, ποτέ αίμα
    c = np.clip(SHT.look(X, Y, SHT.SC), 0, 1); g = c.mean(-1, keepdims=True); r = np.clip((c[..., :1] - c[..., 1:].max(-1, keepdims=True)) * 2.6, 0, 1); return mix(g * [1, .97, .95], (g * .75 + .05) * [1.38, .90, .66], r)
SF = cv2.GaussianBlur(SHT.SC.mean(-1), (0, 0), .8) - cv2.GaussianBlur(SHT.SC.mean(-1), (0, 0), 7)
def wrap_xy(hp):
    X, Y = SI(hp); ax = np.interp(Y, [14, 60, 110, 220, 341, 400, 500, 550, 600, 650, 700, 760, 797], [272, 284, 293, 311, 326, 332, 343, 346, 349, 351, 349, 346, 343]); hw = np.interp(Y, [14, 60, 200, 380, 400, 420, 690, 715, 740, 780, 797], [6, 14, 13, 13, 20, 13, 12, 18, 8, 6, 1]); return ax + np.clip((X - ax) / 12, -1, 1) * hw * .75, Y
V_, U = SHF.texels(); hp = samp(SHF.hi, V_ * (SHF.H - 1), U * (SHF.Wd - 1), 0); X, Y = wrap_xy(hp)
SHF.bake(lambda U, V_, hp, hn, cav, o: forged(X, Y) * .62, 1, .85, .05, SHT.look(X, Y, SF) * .007, maxd=.03, aomin=.5)
V_, U = HDF.texels(); HX2, HY2 = samp(np.stack([HX, HY], -1), V_ * 159, U * 199, 0).transpose(2, 0, 1); e = nd.map_coordinates(HF_, [V_ * 159, U * 199], order=1)
HDF.bake(lambda U, V_, hp, hn, cav, o: forged(HX2, HY2) * .75, np.clip(.5 + e / 1.6, 0, 1), .7, .15, SHT.look(HX2, HY2, SF) * .012, maxd=.03, aomin=.6)
V_, U = BLD.texels(); X, Y = samp(np.concatenate([BLX, BLX[:1]]), V_ * 160, U * 1023, 0).transpose(2, 0, 1); e = nd.map_coordinates(np.concatenate([BLF, BLF[:1]]), [V_ * 160, U * 1023], order=1)
BLD.bake(lambda U, V_, hp, hn, cav, o: forged(X, Y) * .85, np.clip(.5 + e / .005, 0, 1), .48, .28, SHT.look(X, Y, SF) * .006, maxd=.05, aomin=.7)
# ---- Αρχείο ----
P, N_, T, W, Cc, F = (np.concatenate(getattr(Mesh, k)) for k in ("P", "N", "T", "W", "C", "F")); W = W / W.sum(1, keepdims=True); a = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F[np.linalg.norm(a, axis=1) > 1e-9]
hv = Mesh.n  # σκιά του συνόλου πάνω στα σκληρά, ανά κορυφή
solidn = len(HV); vo = np.ones(len(P)) if Q else ao(P[:solidn] + N_[:solidn] * .012, N_[:solidn], 48, .3, .01); Cc = Cc.astype(float); Cc[:solidn, 2] = 255 * np.clip(.25 + .75 * vo[:solidn], .02, 1)
full = np.concatenate([vo[:solidn], np.ones(len(P) - solidn)]); F = F[full[F].max(1) > .20]  # ό,τι είναι θαμμένο στο ύφασμα δεν χρειάζεται
# το πίσω μέρος πρέπει να είναι σωστά γυρισμένο: οι κάθετες του πλέγματος μαζί με τη φορά των τριγώνων
ge = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); print("ανάποδα τρίγωνα %.1f%%" % (100 * ((ge * N_[F].sum(1)).sum(1) < 0).mean()))
o = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o, 1); w4 /= w4.sum(1, keepdims=True); wq = np.round(w4 * 255); wq[:, 0] += 255 - wq.sum(1)
used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); P, N_, T, Cc, o, wq = (x[used] for x in (P, N_, T, Cc, o, wq)); s = np.abs(P).max() * 1.0001
def bleed(I, mask, n=6):  # το χρώμα απλώνεται έξω από τα όρια, για να μη φαίνονται γραμμές
    for _ in range(n): k = cv2.blur(mask.astype(np.float32), (3, 3)); q = cv2.blur((I * mask[..., None]).astype(np.float32), (3, 3)); new = (~mask) & (k > 0); I[new] = (q[new] / k[new][:, None]); mask = mask | new
    return I
m = IMG[..., 3] > .02; col = bleed(IMG[..., :3].copy(), m, 10); col[~cv2.dilate(m.astype(np.uint8), np.ones((21, 21))).astype(bool)] = .16
def webp(a, q, **k): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(b, "WEBP", quality=q, method=6, **k); return b.getvalue()
rs = lambda I, k: cv2.resize(I, (int(AW * k), int(AH * k)), interpolation=cv2.INTER_AREA)
im = [webp(np.concatenate([np.clip(col, 0, 1), IMG[..., 3:]], -1), 58, alpha_quality=50), webp(rs(NOR, .75), 58), webp(rs(ORM, .5), 60)]
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(WORK + "/atlas.png"); Image.fromarray((NOR * 255).astype(np.uint8)).save(WORK + "/nor.png"); Image.fromarray((np.clip(ORM, 0, 1) * 255).astype(np.uint8)).save(WORK + "/orm.png")
bufs, views, acc = b"", [], []
def view(b, **k):
    global bufs; bufs += b"\0" * (-len(bufs) % 4); views.append(dict(buffer=0, byteOffset=len(bufs), byteLength=len(b), **k)); bufs += b; return len(views) - 1
def attr(a, ct, ty, norm=False, tgt=34962, pad=0, **k):
    a = np.concatenate([a, np.zeros((len(a), pad), a.dtype)], 1) if pad else a; v = view(a.tobytes(), target=tgt, **({"byteStride": a.shape[1] * a.itemsize} if pad else {})); acc.append(dict(bufferView=v, componentType=ct, count=len(a) if a.ndim > 1 else a.size, type=ty, **({"normalized": True} if norm else {}), **k)); return len(acc) - 1
at = dict(POSITION=attr(np.round(P / s * 32767).astype(np.int16), 5122, "VEC3", True, pad=1, min=[-1, -1, -1], max=[1, 1, 1]), NORMAL=attr(np.round(unit(N_) * 127).astype(np.int8), 5120, "VEC3", True, pad=1), TEXCOORD_0=attr(np.round(T * 65535).astype(np.uint16), 5123, "VEC2", True), JOINTS_0=attr(o.astype(np.uint8), 5121, "VEC4"), WEIGHTS_0=attr(wq.astype(np.uint8), 5121, "VEC4", True), COLOR_0=attr(np.clip(np.round(Cc), 0, 255).astype(np.uint8), 5121, "VEC4", True))
ix = attr(F.astype(np.uint16).reshape(-1), 5123, "SCALAR", tgt=34963); iv = [view(b) for b in im]
ex = dict(scale=float(s), bones=[[b, u, [round(float(q), 4) for q in p]] for b, u, p in BONES], eyes=[.037, 2.385, .15], hold=[round(float(q), 4) for q in HOLD], axis=[round(float(q), 4) for q in SAX], palm=[round(float(q), 4) for q in Np], fwd=[round(float(q), 4) for q in F_], tri=len(F))
g = dict(asset=dict(version="2.0", generator="Afterlight tools/monsters/death"), extensionsUsed=["KHR_mesh_quantization", "EXT_texture_webp"], extensionsRequired=["KHR_mesh_quantization", "EXT_texture_webp"], scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name="death", extras=ex)], meshes=[dict(primitives=[dict(attributes=at, indices=ix, material=0)])],
         materials=[dict(name="death", doubleSided=True, alphaMode="MASK", alphaCutoff=.5, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2)), normalTexture=dict(index=1))], textures=[dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=i))) for i in range(3)], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], images=[dict(bufferView=v, mimeType="image/webp") for v in iv], accessors=acc, bufferViews=views)
bufs += b"\0" * (-len(bufs) % 4); g["buffers"] = [dict(byteLength=len(bufs))]; js = json.dumps(g, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); b = struct.pack("<4sIIII", b"glTF", 2, 28 + len(js) + len(bufs), len(js), 0x4E4F534A) + js + struct.pack("<II", len(bufs), 0x004E4942) + bufs; open(WORK + "/death.glb", "wb").write(b)
import gzip; print("τρίγωνα", len(F), "κορυφές", len(P), "κόκαλα", len(BONES), "κρίκοι", len(LINKS), "εικόνες", [len(i) // 1024 for i in im], "αρχείο KB", len(b) // 1024, "gz", len(gzip.compress(b, 9)) // 1024)
