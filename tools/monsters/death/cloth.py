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
TORSO = [cap((-.10, 1.05, 0), (-.11, 1.80, -.01), .15, .17), cap((.10, 1.05, 0), (.11, 1.80, -.01), .15, .17), cap((-.22, 1.90, -.01), (.22, 1.90, -.01), .10), cap((-.10, 1.98, -.01), (.10, 1.98, -.01), .10), cap((0, 1.95, -.02), (0, 2.2, .0), .12, .10),
         cap((-.10, 1.55, 0), (-.34, 0, -.03), .15, .30), cap((.10, 1.55, 0), (.34, 0, -.03), .15, .30), cap((0, 1.55, .02), (.03, 0, .20), .15, .24), cap((0, 1.55, -.03), (0, 0, -.28), .14, .36)]
ARMS = [cap(j["armR"], j["foreR"], .085, .075), cap(j["foreR"], j["handR"], .07, .058), cap(j["armL"], j["foreL"], .085, .075), cap(j["foreL"], j["handL"], .07, .058)]
def tube(nv, nu, path, circ, L):  # path: (s, ημιάξονας x, ημιάξονας z, y, κέντρο z)
    s = np.linspace(0, 1, nv); q = np.array(path, float); A = np.stack([np.interp(s, q[:, 0] / L, q[:, k]) for k in (1, 2, 3, 4)], 1)
    a = np.arange(nu) / nu * 2 * np.pi; P = np.stack([A[:, :1] * np.sin(a), np.broadcast_to(A[:, 2:3], (nv, nu)), A[:, 1:2] * np.cos(a) + A[:, 3:4]], -1)  # u=0 μπροστά, προς +x
    c = np.interp(s, np.linspace(0, 1, len(circ)), circ); return P, np.repeat((c / nu)[:, None], nu, 1), np.full((nv - 1, nu), L / (nv - 1)), s
GAPS = {}
def gown():
    L = 2.50; nv, nu = 196, 360; circ = [.9, 2.3, 3.3, 4.4, 5.8, 7.4, 9.0]
    P, rh, rv, s = tube(nv, nu, [(0, .125, .12, 2.10, 0), (.24, .36, .20, 2.03, 0), (.9, .42, .34, 1.45, 0), (1.3, .55, .48, 1.12, 0), (L, 1.15, 1.05, .10, -.06)], circ, L)
    P[:30, :, 1] -= (.05 * ss(0, 1, np.cos(np.arange(nu) / nu * 6.2832)))[None] * ss(29, 0, np.arange(30))[:, None]
    f = tears(nv, nu, circ, L, GAPS["gown"], 11, .24, .34)
    sm = s * L; k = np.exp(-((sm - .86) / .035) ** 2); belt = np.zeros((nv, nu, 4)); m = k > .3; belt[m] = [0, .30, .25, 0]
    pin = np.zeros((nv, nu), bool); pin[:2] = True
    x = P[..., 0]; wind = np.zeros(P.shape); lo = ss(.55, 1, s)[:, None]; wind[..., 0] = lo * (5.0 * np.sign(x) * ss(0, .5, np.abs(x)) + 1.2); wind[..., 2] = -1.0 * lo + 4.4 * lo * np.sign(P[..., 2]) * ss(0, .4, np.abs(P[..., 2])) - 1.2 * lo * (P[..., 2] < 0); wind[..., 1] = lo * 3.0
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
    L = 1.0; nv, nu = 100, 340; circ = [.92, 2.5, 3.9, 4.7, 5.2]
    P, rh, rv, s = tube(nv, nu, [(0, .125, .13, 2.15, .005), (.12, .22, .20, 2.11, 0), (.36, .52, .30, 2.10, 0), (L, .72, .52, 1.75, 0)], circ, L)
    q = ss(0, 1, np.cos(np.arange(nu) / nu * 6.2832))[None]; P[..., 1] -= .09 * q
    f = tears(nv, nu, circ, L, GAPS["mantle"], 31, .22, .4); pin = np.zeros((nv, nu), bool); pin[:2] = True
    P = simulate(P, pin, rh, rv, f, True, TORSO + [[*q[:6], q[6] + .045, q[7] + .045] for q in ARMS], under=outer("gown"), th=.02, steps=420, iters=22); return P, f
def sleeve(sd):
    A = [j["arm" + sd], j["fore" + sd], j["hand" + sd]]; x = 1 if sd == "L" else -1; big = sd == "L"; nv, nu = (110, 220) if big else (100, 180)
    s = np.linspace(0, 1, nv); ax = curve([A[0] - .10 * unit(A[1] - A[0]), A[0], mix(A[0], A[1], .5), A[1], mix(A[1], A[2], .5), A[2] + .015 * unit(A[2] - A[1])], s); T = unit(np.gradient(ax, axis=0))
    up = np.array([0, 1., 0]); S = unit(np.cross(T, up)); U = np.cross(S, T); a = np.arange(nu) / nu * 2 * np.pi  # u=0 πάνω, 0.5 κάτω
    L = .98; circ = [.76, 1.0, 1.6, 2.5, 3.4] if big else [.72, .9, 1.25, 1.8, 2.4]; c = np.interp(s, np.linspace(0, 1, 5), circ); R = c / 6.283
    dn = (1 - np.cos(a)) / 2; k = (.72 if big else .42) * ss(.35, 1, s)
    P = ax[:, None] + S[:, None] * (np.sin(a) * R[:, None])[..., None] + U[:, None] * (np.cos(a) * R[:, None] - .75 * (R[:, None] - R[0]))[..., None]
    f = tears(nv, nu, circ, L * 1.3, GAPS["sleeve" + sd], 41 + big, .14, .42); q = np.abs((np.arange(nu) + nu // 2) % nu - nu // 2) / nu; f = np.where((q[None] < .17) & (s[:, None] < .985 - .25 * np.maximum(0, q[None] - .08) / .09), np.maximum(f, .05), f); pin = np.zeros((nv, nu), bool); pin[:2] = True
    pin[-1, np.abs((np.arange(nu) + nu // 2) % nu - nu // 2) < 3] = True; pin[-1] &= f[-1] > -9; P[-1][pin[-1]] = ax[-1] + U[-1] * .055 + S[-1] * (np.sin(a[pin[-1]]) * .06)[:, None]
    rh = np.repeat((c / nu)[:, None], nu, 1); rv = (L / (nv - 1)) * (1 + 1.0 * dn[None] * (k[1:, None])); wind = np.zeros(P.shape); wind[..., 0] = x * ss(.4, 1, s)[:, None] * (4.2 if big else 1.6); wind[..., 2] = -1.4 * ss(.4, 1, s)[:, None]
    P = simulate(P, pin, rh, rv, f, True, ARMS + TORSO[:3], wind=wind, under=outer("gown"), th=.016, steps=420, iters=22); return P, f
def cowl():  # το πανί που τυλίγει τον λαιμό και σκεπάζει το κάτω μέρος της κουκούλας
    L = .46; nv, nu = 50, 240; circ = [1.15, 2.1, 3.1, 3.7]
    P, rh, rv, s = tube(nv, nu, [(0, .165, .175, 2.13, .03), (.09, .25, .25, 2.17, .03), (L, .42, .38, 2.04, .02)], circ, L); a = np.arange(nu) / nu * 2 * np.pi
    P[..., 1] -= .13 * ss(0, 1, np.cos(a))[None]; P[..., 2] += .03 * ss(0, 1, np.cos(a))[None]; f = tears(nv, nu, circ, L, GAPS["cowl"], 61, .25, .3); pin = np.zeros((nv, nu), bool); pin[:2] = True
    P = simulate(P, pin, rh, rv, f, True, TORSO, under=outer("mantle"), th=.018, steps=300, iters=18); return P, f
def hood():
    nv, nu = 100, 150; v = np.linspace(0, 1, nv); th = np.linspace(-1, 1, nu); t = np.abs(th); K = lambda q: curve(q, v)
    top = K([(0, 2.485, .315), (0, 2.60, .225), (0, 2.69, .08), (0, 2.585, -.09), (0, 2.40, -.195), (0, 2.25, -.235), (0, 1.97, -.265)]); bot = K([(.115, 2.00, .225), (.18, 2.05, .12), (.215, 2.06, .0), (.20, 2.03, -.12), (.17, 1.98, -.21), (.11, 1.90, -.255)])
    W = np.interp(v, [0, .2, .5, .8, 1], [.225, .245, .235, .20, .13])
    x = np.sign(th) * (W[:, None] * (1 - (1 - t) ** 1.55) * (1 - ss(.55, 1, t)) + ss(.55, 1, t) * (mix(W, bot[:, 0], 1)[:, None]) ); h = 1 - t ** mix(1.28, 1.9, ss(.1, .7, v))[:, None]
    P = np.stack([x, bot[:, 1:2] + (top[:, 1:2] - bot[:, 1:2]) * h, bot[:, 2:3] + (top[:, 2:3] - bot[:, 2:3]) * h ** .8], -1)
    P[..., 2] -= .05 * (ss(0, .5, t) * ss(1, .5, t))[None] * ss(.4, 0, v)[:, None]  # το χείλος κάνει καμπύλη
    P = (P - [0, 2.05, 0]) * [1.12, 1.12, 1.08] + [0, 2.05, 0]; f = np.full((nv, nu), .1); D = lambda a, b: np.linalg.norm(a - b, axis=-1)
    rh = np.zeros((nv, nu)); rh[:, :-1] = D(P[:, 1:], P[:, :-1]) * 1.09; rv = D(P[1:], P[:-1]) * (1.03 + .15 * ss(.1, .5, v))[1:, None]
    n = noise(nv, nu, 5, 7, 5, False, 2); N = grid_normals(P, False); P = P + N * (n * .022 * ss(0, .2, v)[:, None])[..., None]
    pin = np.zeros((nv, nu), bool); pin[:3] = True; pin[:, :2] = pin[:, -2:] = True; pin[-2:] = True
    H = [cap((0, 2.37, .06), (0, 2.42, -.03), .165, .168), cap((0, 2.50, .20), (0, 2.655, .075), .06, .058), cap((0, 2.655, .075), (0, 2.50, -.10), .058, .10), cap((0, 2.1, 0), (0, 2.3, -.03), .13, .14)]
    P = simulate(P, pin, rh, rv, f, False, H, steps=200, iters=20, bend=.3); return P, f
# (θέση γύρω 0–1, από ποιο ύψος, μισό άνοιγμα κάτω σε μέτρα, καμπυλότητα)
r = np.random.default_rng(3)
def spread(n, lo, hi, w0, w1, p0=.7, p1=1.3, seed=0):
    r = np.random.default_rng(seed); c = (np.arange(n) + r.uniform(-.32, .32, n)) / n; return [(c[i], r.uniform(lo, hi), r.uniform(w0, w1), r.uniform(p0, p1)) for i in range(n)]
GAPS["gown"] = spread(24, .66, .9, .12, .24, .8, 1.3, seed=1) + [(.025, .50, .52, .8), (.925, .55, .36, .9), (.10, .63, .24, .9), (.86, .57, .2, 1.0), (.22, .6, .25, .9), (.78, .62, .24, .9), (.5, .68, .3, .8), (.38, .66, .25, .9), (.62, .7, .25, .9)]
GAPS["under"] = spread(16, .55, .85, .10, .2, seed=2)
GAPS["mantle"] = spread(17, .36, .72, .10, .19, .8, 1.3, seed=4) + [(.93, .40, .15, .9), (.12, .36, .18, .8)]
GAPS["cowl"] = spread(9, .5, .85, .05, .12, seed=8)
GAPS["sleeveL"] = spread(13, .5, .8, .10, .2, .8, 1.3, seed=6) + [(.45, .45, .2, .8), (.6, .5, .2, .9)]
GAPS["sleeveR"] = spread(10, .55, .85, .08, .16, seed=7)
WRAP = dict(hood=False)
MAKE = dict(gown=gown, under=under, mantle=mantle, cowl=cowl, sleeveL=lambda: sleeve("L"), sleeveR=lambda: sleeve("R"), hood=hood)
if __name__ == "__main__":
    import time
    for n in sys.argv[1:] or list(MAKE):
        t = time.time(); P, f = MAKE[n](); np.savez(f"{WORK}/{n}.npz", P=f32(P), f=f32(f), wrap=WRAP.get(n, True)); print(n, P.shape, "%.0fs" % (time.time() - t), P.reshape(-1, 3).min(0).round(2), P.reshape(-1, 3).max(0).round(2), flush=True)
