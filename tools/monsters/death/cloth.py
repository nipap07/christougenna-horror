# Το ύφασμα: ράσο, εσωτερικό πανί, μπέρτα, μανίκια και κουκούλα πέφτουν με αληθινό βάρος πάνω στο σώμα.
#   python3 cloth.py [gown under mantle sleeveL sleeveR hood]   ➜ $DEATH_WORK/<όνομα>.npz
from base import *
import sys
def simulate(P, pin, rh, rv, f, wrap, caps, belt=None, wind=(0, 0, 0), under=None, th=.012, steps=500, iters=24, damp=.985, fric=.6, bend=.12):
    nv, nu, _ = P.shape; I = np.arange(nv * nu).reshape(nv, nu); a = f > 0; L = []
    def link(A, B, r, s, cut):
        A, B, r = A.ravel(), B.ravel(), np.broadcast_to(r, A.shape).ravel(); k = np.where(a.ravel()[A] & a.ravel()[B], s, cut * s); m = k > 0; L.append((A[m], B[m], r[m], k[m]))
    R = np.roll(I, -1, 1) if wrap else I[:, 1:]; S = I if wrap else I[:, :-1]; H = rh if wrap else rh[:, :-1]
    link(S, R, H, 1, 0); link(I[:-1], I[1:], rv, 1, 1)
    d = np.hypot((H[:-1] + H[1:]) / 2, rv if wrap else rv[:, :-1]); link(S[:-1], R[1:], d, .35, 0); link(R[:-1], S[1:], d, .35, 0)
    R2 = np.roll(I, -3, 1) if wrap else I[:, 3:]; S2 = I if wrap else I[:, :-3]; H2 = (rh if wrap else rh[:, :-3]) * 3
    link(S2, R2, H2, bend, 0); link(I[:-3], I[3:], rv[:-2] + rv[1:-1] + rv[2:], bend * .6, 1)
    c = i32(np.stack([np.concatenate([q[0] for q in L]), np.concatenate([q[1] for q in L])], 1)); o = np.argsort(c.min(1), kind="stable"); c = i32(c[o])
    r, s = (f32(np.concatenate([q[k] for q in L])[o]) for k in (2, 3)); p = f32(P.reshape(-1, 3)).copy(); w = f32(np.where(pin, 0, 1).ravel())
    caps = f32(caps).reshape(-1, 8); belt = f32(np.zeros((nv * nu, 4)) if belt is None else belt.reshape(-1, 4)); W = f32(np.broadcast_to(wind, P.shape).reshape(-1, 3))
    un = np.zeros((0, 6)) if under is None else under; up, uu = f32(un[:, :3]), f32(un[:, 3:]); F = ctypes.c_float
    C.sim(nv * nu, fp(p), fp(w), len(c), fp(c), fp(r), fp(s), len(caps), fp(caps), fp(belt), fp(W), len(up), fp(up), fp(uu), F(th), steps, iters, F(damp), F(fric))
    return p.reshape(P.shape)
cap = lambda a, b, r, q=None: [*a, *b, r, q or r]
j = J
TORSO = [cap((-.10, 1.05, 0), (-.11, 1.80, -.01), .15, .17), cap((.10, 1.05, 0), (.11, 1.80, -.01), .15, .17), cap((-.21, 1.965, -.01), (.21, 1.965, -.01), .115), cap((-.10, 2.06, -.01), (.10, 2.06, -.01), .10), cap((-.12, 1.75, -.01), (.12, 1.75, -.01), .19), cap((0, 1.95, -.02), (0, 2.25, -.01), .12, .10),
         cap((-.10, 1.55, 0), (-.22, 0, -.01), .15, .27), cap((.10, 1.55, 0), (.22, 0, -.01), .15, .27), cap((0, 1.55, .02), (.0, 0, .07), .15, .25), cap((0, 1.55, -.03), (0, 0, -.12), .14, .27)]
ARMS = [cap(j["armR"], j["foreR"], .085, .075), cap(j["foreR"], j["handR"], .07, .058), cap(j["armL"], j["foreL"], .085, .075), cap(j["foreL"], j["handL"], .07, .058)]
def tube(nv, nu, path, circ, L):  # path: (s, ημιάξονας x, ημιάξονας z, y, κέντρο z)
    s = np.linspace(0, 1, nv); q = np.array(path, float); A = np.stack([np.interp(s, q[:, 0] / L, q[:, k]) for k in (1, 2, 3, 4)], 1)
    a = np.arange(nu) / nu * 2 * np.pi; P = np.stack([A[:, :1] * np.sin(a), np.broadcast_to(A[:, 2:3], (nv, nu)), A[:, 1:2] * np.cos(a) + A[:, 3:4]], -1)  # u=0 μπροστά, προς +x
    c = np.interp(s, np.linspace(0, 1, len(circ)), circ); return P, np.repeat((c / nu)[:, None], nu, 1), np.full((nv - 1, nu), L / (nv - 1)), s
GAPS = {}
def gown():
    L = 2.50; nv, nu = 196, 360; circ = [.9, 2.3, 3.0, 3.6, 4.3, 5.0, 5.6]
    P, rh, rv, s = tube(nv, nu, [(0, .125, .12, 2.17, 0), (.24, .36, .20, 2.10, 0), (.9, .40, .32, 1.47, 0), (1.3, .46, .40, 1.12, 0), (L, .80, .66, .07, -.03)], circ, L)
    P[:30, :, 1] -= (.05 * ss(0, 1, np.cos(np.arange(nu) / nu * 6.2832)))[None] * ss(29, 0, np.arange(30))[:, None]
    f = tears(nv, nu, circ, L, GAPS["gown"], 11, .16, .55)
    sm = s * L; k = np.exp(-((sm - .73) / .035) ** 2); belt = np.zeros((nv, nu, 4)); m = k > .3; belt[m] = [0, .285, .235, 0]
    pin = np.zeros((nv, nu), bool); pin[:2] = True
    x = P[..., 0]; wind = np.zeros(P.shape); lo = ss(.55, 1, s)[:, None]; wind[..., 0] = lo * (2.2 * np.sign(x) * ss(0, .5, np.abs(x)) + .3); wind[..., 2] = -1.0 * lo + 1.6 * lo * np.sign(P[..., 2]) * ss(0, .4, np.abs(P[..., 2])) - .8 * lo * (P[..., 2] < 0); wind[..., 1] = lo * 3.0
    P = simulate(P, pin, rh, rv, f, True, TORSO, belt, wind, steps=620, iters=26); return P, f
def under():
    L = 1.35; nv, nu = 90, 200; circ = [1.35, 2.0, 2.9, 3.6]
    P, rh, rv, s = tube(nv, nu, [(0, .17, .14, 1.2, 0), (L, .6, .5, .03, 0)], circ, L); f = tears(nv, nu, circ, L, GAPS["under"], 21, .12, .25); pin = np.zeros((nv, nu), bool); pin[:2] = True
    c = [[*q[:6], q[6] * .8, q[7] * .78] for q in TORSO]; P = simulate(P, pin, rh, rv, f, True, c, steps=260, iters=16); return P, f
def outer(*names):
    o = []
    for n in names:
        d = np.load(f"{WORK}/{n}.npz"); P = d["P"].astype(float); N = grid_normals(P, d["wrap"]); a = d["f"] > 0; o.append(np.concatenate([P[a], N[a]], 1))
    return np.concatenate(o)
def mantle():
    L = .74; nv, nu = 80, 340; circ = [.92, 2.2, 3.2, 3.8, 4.2]
    P, rh, rv, s = tube(nv, nu, [(0, .125, .13, 2.22, .005), (.12, .22, .20, 2.18, 0), (.36, .50, .30, 2.15, 0), (L, .66, .48, 1.90, 0)], circ, L)
    q = ss(0, 1, np.cos(np.arange(nu) / nu * 6.2832))[None]; P[..., 1] -= .09 * q
    f = tears(nv, nu, circ, L, GAPS["mantle"], 31, .22, .4); pin = np.zeros((nv, nu), bool); pin[:2] = True
    P = simulate(P, pin, rh, rv, f, True, TORSO + [[*q[:6], q[6] + .045, q[7] + .045] for q in ARMS], under=outer("gown"), th=.02, steps=420, iters=22); return P, f
def sleeve(sd):
    A = [j["arm" + sd], j["fore" + sd], j["hand" + sd]]; x = 1 if sd == "L" else -1; big = sd == "L"; nv, nu = (110, 220) if big else (100, 180)
    s = np.linspace(0, 1, nv); ax = curve([A[0] - .10 * unit(A[1] - A[0]), A[0], mix(A[0], A[1], .5), A[1], mix(A[1], A[2], .5), A[2] + .015 * unit(A[2] - A[1])], s); T = unit(np.gradient(ax, axis=0))
    up = np.array([0, 1., 0]); S = unit(np.cross(T, up)); U = np.cross(S, T); a = np.arange(nu) / nu * 2 * np.pi  # u=0 πάνω, 0.5 κάτω
    L = .98; circ = [.80, .85, .95, 1.35, 2.0] if big else [.80, .85, .95, 1.35, 2.0]; c = np.interp(s, np.linspace(0, 1, 5), circ); R = c / 6.283
    dn = (1 - np.cos(a)) / 2; k = 1.05 * ss(.45, 1, s)
    P = ax[:, None] + S[:, None] * (np.sin(a) * R[:, None])[..., None] + U[:, None] * (np.cos(a) * R[:, None] - .75 * (R[:, None] - R[0]))[..., None]
    f = tears(nv, nu, circ, L * 1.3, GAPS["sleeve" + sd], 41 + big, .14, .42); q = np.abs((np.arange(nu) + nu // 2) % nu - nu // 2) / nu; f = np.where((q[None] < .17) & (s[:, None] < .985 - .25 * np.maximum(0, q[None] - .08) / .09), np.maximum(f, .05), f); pin = np.zeros((nv, nu), bool); pin[:2] = True
    pin[-1, np.abs((np.arange(nu) + nu // 2) % nu - nu // 2) < 3] = True; pin[-1] &= f[-1] > -9; P[-1][pin[-1]] = ax[-1] + U[-1] * .055 + S[-1] * (np.sin(a[pin[-1]]) * .06)[:, None]
    rh = np.repeat((c / nu)[:, None], nu, 1); rv = (L / (nv - 1)) * (1 + 1.0 * dn[None] * (k[1:, None])); wind = np.zeros(P.shape); wind[..., 0] = x * ss(.4, 1, s)[:, None] * (1.5 if big else 1.0); wind[..., 2] = -1.4 * ss(.4, 1, s)[:, None]
    P = simulate(P, pin, rh, rv, f, True, ARMS + TORSO[:3], wind=wind, under=outer("gown"), th=.016, steps=420, iters=22); return P, f
def over():  # τα κουρέλια που πέφτουν από τη μέση πάνω από το ράσο
    L = .98; nv, nu = 84, 280; circ = [2.0, 2.9, 3.6, 4.2]
    P, rh, rv, s = tube(nv, nu, [(0, .295, .25, 1.62, 0), (L, .56, .48, .68, 0)], circ, L); f = tears(nv, nu, circ, L, GAPS["over"], 71, .45, .5); pin = np.zeros((nv, nu), bool); pin[:2] = True
    P = simulate(P, pin, rh, rv, f, True, TORSO, under=outer("gown"), th=.022, steps=340, iters=20); return P, f
def cowl():  # το πανί που τυλίγει τον λαιμό και σκεπάζει το κάτω μέρος της κουκούλας
    L = .36; nv, nu = 44, 240; circ = [1.05, 1.8, 2.5, 2.9]
    P, rh, rv, s = tube(nv, nu, [(0, .150, .155, 2.21, .02), (.08, .22, .21, 2.24, .02), (L, .38, .33, 2.12, .01)], circ, L); a = np.arange(nu) / nu * 2 * np.pi
    P[..., 1] -= .13 * ss(0, 1, np.cos(a))[None]; P[..., 2] += .03 * ss(0, 1, np.cos(a))[None]; f = tears(nv, nu, circ, L, GAPS["cowl"], 61, .25, .3); pin = np.zeros((nv, nu), bool); pin[:2] = True
    P = simulate(P, pin, rh, rv, f, True, TORSO, under=outer("mantle"), th=.018, steps=300, iters=18); return P, f
def hood():
    nv, nu = 100, 150; v = np.linspace(0, 1, nv); th = np.linspace(-1, 1, nu); t = np.abs(th); K = lambda q: curve(q, v)
    top = K([(0, 2.49, .185), (0, 2.565, .13), (0, 2.605, .035), (0, 2.575, -.055), (0, 2.455, -.135), (0, 2.32, -.175), (0, 2.12, -.225)]); bot = K([(.085, 2.145, .185), (.15, 2.16, .11), (.185, 2.15, .0), (.18, 2.13, -.09), (.15, 2.11, -.16), (.10, 2.08, -.215)])
    W = np.interp(v, [0, .15, .5, .8, 1], [.150, .172, .182, .165, .12])
    x = np.sign(th) * (W[:, None] * (1 - (1 - t) ** 1.6) * (1 - ss(.55, 1, t)) + ss(.55, 1, t) * bot[:, :1]); h = 1 - t ** mix(1.45, 2.0, ss(.1, .6, v))[:, None]
    P = np.stack([x, bot[:, 1:2] + (top[:, 1:2] - bot[:, 1:2]) * h, bot[:, 2:3] + (top[:, 2:3] - bot[:, 2:3]) * h ** .8], -1)
    P[..., 2] += (.035 * np.sin(np.clip(t, 0, 1) * np.pi))[None] * ss(.3, 0, v)[:, None]  # το χείλος φουσκώνει μπροστά στη μέση, όπως στο φύλλο
    D = lambda a, b: np.linalg.norm(a - b, axis=-1); rh = np.zeros((nv, nu)); rh[:, :-1] = D(P[:, 1:], P[:, :-1]) * 1.05; rv = D(P[1:], P[:-1]) * (1.02 + .07 * ss(.1, .5, v))[1:, None]
    N = grid_normals(P, False); n = noise(nv, nu, 6, 7, 5, False, 2); fold = np.sin(v[:, None] * 26 + 3 * t[None] ** 1.5 * 3 + n * 2.2) * ss(.25, .8, t)[None]; P = P - N * ((n * .012 + fold * .007) * ss(0, .12, v)[:, None])[..., None]
    pin = np.zeros((nv, nu), bool); pin[:3] = True; pin[:, :2] = pin[:, -2:] = True; pin[-2:] = True
    H = [cap((0, 2.32, .04), (0, 2.40, -.01), .135, .14), cap((0, 2.40, .0), (0, 2.51, .03), .12, .065)]
    P = simulate(P, pin, rh, rv, np.full((nv, nu), .1), False, H, steps=26, iters=20, bend=.3); return P, np.full((nv, nu), .1)
# (θέση γύρω 0–1, από ποιο ύψος, μισό άνοιγμα κάτω σε μέτρα, καμπυλότητα)
r = np.random.default_rng(3)
def spread(n, lo, hi, w0, w1, p0=.7, p1=1.3, seed=0):
    r = np.random.default_rng(seed); c = (np.arange(n) + r.uniform(-.32, .32, n)) / n; return [(c[i], r.uniform(lo, hi), r.uniform(w0, w1), r.uniform(p0, p1)) for i in range(n)]
GAPS["gown"] = spread(30, .58, .88, .07, .15, .8, 1.3, seed=1) + [(.02, .55, .16, .8), (.93, .60, .13, 1.0), (.10, .63, .13, .9), (.86, .57, .12, 1.0), (.5, .68, .16, .8)]
GAPS["over"] = spread(19, .12, .55, .09, .17, .8, 1.3, seed=5) + [(.03, .06, .22, .8)]
GAPS["under"] = spread(16, .6, .88, .08, .15, seed=2)
GAPS["mantle"] = spread(17, .22, .62, .09, .17, .8, 1.4, seed=4)
GAPS["cowl"] = spread(14, .5, .85, .05, .10, seed=8)
GAPS["sleeveL"] = spread(13, .5, .8, .05, .10, .8, 1.3, seed=6)
GAPS["sleeveR"] = spread(13, .5, .8, .05, .10, .8, 1.3, seed=7)
WRAP = dict(hood=False)
MAKE = dict(gown=gown, under=under, mantle=mantle, over=over, cowl=cowl, sleeveL=lambda: sleeve("L"), sleeveR=lambda: sleeve("R"), hood=hood)
if __name__ == "__main__":
    import time
    for n in sys.argv[1:] or list(MAKE):
        t = time.time(); P, f = MAKE[n](); np.savez(f"{WORK}/{n}.npz", P=f32(P), f=f32(f), wrap=WRAP.get(n, True)); print(n, P.shape, "%.0fs" % (time.time() - t), P.reshape(-1, 3).min(0).round(2), P.reshape(-1, 3).max(0).round(2), flush=True)
