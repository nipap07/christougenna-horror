# Τα σκληρά κομμάτια: κρανίο, κόκαλα, χέρια, ξύλο, λεπίδα, αλυσίδες. Κάθε ένα είναι πλέγμα (σειρές × στήλες) σε μεγάλη ανάλυση.
from base import *
def frame(path):  # παράλληλη μεταφορά: εφαπτομένη, δύο κάθετες
    T = unit(np.gradient(path, axis=0)); a = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([0, 1., 0]); S = [unit(np.cross(T[0], a))]
    for t in T[1:]: S.append(unit(S[-1] - t * (S[-1] @ t)))
    S = np.array(S); return T, S, np.cross(T, S)
def pipe(path, rad, nu, ell=1.0):  # στήλες: κατά μήκος, σειρές: γύρω
    path = np.asarray(path, float); T, S, U = frame(path); a = np.arange(nu) / nu * 2 * np.pi; rad = np.broadcast_to(rad, (nu, len(path)))
    return path[None] + S[None] * (np.cos(a)[:, None] * rad)[..., None] + U[None] * (np.sin(a)[:, None] * rad * ell)[..., None]
# ---- Κρανίο ----
def skull(h=256, w=256):
    t = np.linspace(-1, 1, w, endpoint=False); lon = np.sign(t) * np.abs(t) ** 1.35 * np.pi; k = np.linspace(-1, 1, h); lat = -k * np.pi / 2 * .999
    O = np.array([0, -.022, .012]); D = np.stack([np.cos(lat)[:, None] * np.sin(lon), np.repeat(np.sin(lat)[:, None], w, 1), np.cos(lat)[:, None] * np.cos(lon)], -1)
    R = np.linspace(.135, .012, 220); alive = np.full((h, w), .012); done = np.zeros((h, w), bool)
    def ell(p, c, r): q = (p - np.array(c)) / np.array(r); l = np.linalg.norm(q, axis=-1); return (l - 1) * min(r)
    def capsule(p, a, b, r): a, b = np.array(a), np.array(b); ab = b - a; u = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - a - u[..., None] * ab, axis=-1) - r
    sm = lambda a, b, k: (lambda h: np.minimum(a, b) - h * h * k / 4)(np.maximum(k - np.abs(a - b), 0) / k)
    cut = lambda a, b, k: -sm(-a, b, k)
    prev = None
    for r in R:
        p = O + D * r; q = p * [1, 1, 1]; q[..., 0] = np.abs(q[..., 0]); x, y, z = q[..., 0], q[..., 1], q[..., 2]
        d = ell(q, (0, .028, -.004), (.071, .066, .090)); d = sm(d, ell(q, (0, -.030, .042), (.050, .050, .042)), .02)
        d = sm(d, capsule(q, (.012, .004, .083), (.046, .002, .066), .0095), .012); d = sm(d, capsule(q, (.040, -.030, .066), (.066, -.022, .02), .0085), .010)
        d = sm(d, capsule(q, (0, -.066, .064), (.022, -.064, .054), .019), .014); d = sm(d, capsule(q, (0, -.105, .058), (.020, -.104, .050), .0125), .010); d = sm(d, capsule(q, (.024, -.102, .048), (.052, -.052, .000), .010), .012)
        d = cut(d, ell(q, (.0275, -.0165, .084), (.0185, .0165, .034)), .006); d = cut(d, ell(q, (.078, -.004, .040), (.018, .030, .030)), .014)
        d = cut(d, np.maximum(np.maximum(x - .0045 - (-.030 - y) * .42, y + .028), np.maximum(-.056 - y, .07 - z)), .004)
        d = cut(d, ell(q, (.050, -.062, .040), (.016, .015, .03)), .010)
        te = np.exp(-((y + .080) / .012) ** 2) * (z > .04) * ss(.034, .026, x); d = d + te * (.0016 * np.abs(np.sin(x * 420)) ** .5 * -1 + .0016) + .004 * np.exp(-((y + .0815) / .0016) ** 2) * (z > .035) * ss(.036, .03, x)
        hit = (d < 0) & ~done; alive[hit] = r; done |= hit
    alive = nd.gaussian_filter(alive, .8, mode=("nearest", "wrap")); n = noise(h, w, 14, 14, 3, True, 3) * .0012; crack = -.0018 * np.exp(-(noise(h, w, 5, 5, 9, True, 2) / .035) ** 2)
    return O + D * (alive + n + crack * (lat[:, None] > .1))[..., None]
# ---- Δάχτυλο: ίσιο, μήκος 1 στον άξονα x, για την υφή. Οι αρθρώσεις στα JT, το νύχι στο τέλος. ----
JT = (.0, .43, .70, .86)
def fr(t):  # ακτίνα κατά μήκος, ως μέρος του μήκους
    t = np.asarray(t, float); r = .050 + .034 * np.exp(-((t - .43) / .045) ** 2) + .026 * np.exp(-((t - .70) / .038) ** 2) + .032 * np.exp(-((t - .02) / .06) ** 2) - .010 * ss(.1, .8, t)
    return np.where(t < .80, r, np.interp(t, [.80, .84, .93, 1], [.040, .047, .026, .003]))
def finger_tex(h=48, w=512):
    t = np.linspace(0, 1, w); a = np.arange(h) / h * 2 * np.pi; g = noise(w, h, 30, 5, 4, True, 3).T * .006 + np.abs(noise(w, h, 3, 9, 6, True).T) * -.008
    g -= .012 * sum(np.exp(-((t - c) / .006) ** 2) for c in (.405, .455, .68, .72, .815))[None]; return pipe(np.stack([t, 0 * t, 0 * t], 1), fr(t)[None] + g * (t < .97), h)
def bone_tex(h=40, w=512):
    t = np.linspace(0, 1, w); return pipe(np.stack([t, 0 * t, 0 * t], 1), .07 + .045 * np.exp(-(t / .1) ** 2) + .045 * np.exp(-((1 - t) / .1) ** 2) + noise(w, h, 26, 5, 14, True, 3).T * .012, h)
def link_tex(h=32, w=128):  # ο κρίκος ανοιγμένος: στήλες γύρω από τον κρίκο, σειρές γύρω από το σύρμα
    return ring(w, h, noise(w, h, 9, 4, 24, True, 3).T * .0016)
def ring(n, m, g=0, L=.0275, W=.0200, r=.0120):  # κρίκος στο επίπεδο xy, μακρύς στο x
    a = np.arange(n) / n * 2 * np.pi; c = np.stack([np.cos(a) * W + np.sign(np.cos(a)) * np.minimum(1, np.abs(np.cos(a)) * 3) * L, np.sin(a) * W, 0 * a], 1); o = np.stack([np.cos(a), np.sin(a), 0 * a], 1); b = np.arange(m) / m * 2 * np.pi
    return c[None] + o[None] * ((r + g) * np.cos(b)[:, None])[..., None] + np.array([0, 0, 1.]) * ((r + g) * np.sin(b)[:, None])[..., None]
# ---- Δρεπάνι ----
SH = np.array([(-.775, -.18, .19), (-.875, .55, .235), (-.95, 1.05, .25), (-1.03, 1.585, .285), (-1.085, 2.02, .285), (-1.15, 2.42, .29), (-1.175, 2.72, .285)])
HOLD = SH[3]; SAX = unit(SH[4] - SH[2])
COLLAR = [.13, .40, .635, .70, .735, .80, .84, .875, .93]
def shaft(h=96, w=1536):
    t = np.linspace(0, 1, w); p = curve(SH, t); p[:, 0] += .012 * np.sin(t * 17) * ss(0, .1, t); p[:, 2] += .010 * np.sin(t * 13 + 1); a = np.arange(h) / h
    r = np.interp(t, [0, .03, .5, .8, .92, .97, 1], [.012, .026, .029, .035, .046, .050, .030])[None] + 0 * a[:, None]
    fib = np.abs(noise(w, h, 9, 10, 31, True, 2).T); r = r + .016 * (fib - .5) + noise(w, h, 60, 14, 33, True, 2).T * .0016 + .016 * np.maximum(0, noise(w, h, 17, 2, 35, True).T - .1)
    m = np.zeros(w)
    for i, c in enumerate(COLLAR):
        wd = .010 + .006 * (i % 3); q = np.clip(1 - np.abs(t - c) / wd, 0, 1); coil = np.sqrt(np.abs(np.sin((t - c + a[:, None] * .0045) / .0045 * np.pi))); r = np.where(q > 0, .038 + (r.mean() - .03) * 0 + .010 * np.minimum(1, q * 5) * coil + np.interp(t, [0, .8, .92], [-.004, .002, .012]), r); m = np.maximum(m, np.minimum(1, q * 9))
    return pipe(p, r, h), np.broadcast_to(m, (h, w))
def spur(h=64, w=512):
    t = np.linspace(0, 1, w); p = curve([(-1.13, 2.60, .285), (-1.25, 2.57, .29), (-1.345, 2.47, .285), (-1.385, 2.34, .28), (-1.41, 2.20, .285)], t); r = np.interp(t, [0, .3, .45, .7, 1], [.055, .040, .046, .026, .003])[None] + np.abs(noise(w, h, 9, 8, 41, True, 2).T) * .016 * np.interp(t, [0, .8, 1], [1, .7, .1]) - .006
    return pipe(p, np.maximum(r, .002), h)
def blade(h=160, w=1024):  # σειρές: ράχη ➜ μπροστινή όψη ➜ κόψη (μέση) ➜ πίσω όψη ➜ ράχη
    t = np.linspace(0, 1, w); sp = curve([(-1.17, 2.655, .30), (-.98, 2.715, .305), (-.76, 2.715, .305), (-.55, 2.635, .30), (-.40, 2.495, .295), (-.315, 2.30, .29)], t); T = unit(np.gradient(sp, axis=0)); Z = np.array([0, 0, 1.]); D = unit(np.cross(T, Z)); D *= -np.sign(D[:, 1:2] * 1 + 1e-9) * 1.0
    D = np.where((D @ np.array([-.3, -1, 0]))[:, None] < 0, -D, D); r = np.random.default_rng(5)
    W = np.interp(t, [0, .06, .10, .35, .7, .9, 1], [.10, .13, .155, .150, .118, .060, .0]); step = np.interp(t, [0, .27, .275, .55, .555, .74, .745, 1], [.012, .012, .004, .010, .002, .008, .0, 0]) + noise(1, w, 1, 60, 51, False, 2)[0] * .003 * (t < .95)
    k = np.arange(h) / h; q = 1 - np.abs(k * 2 - 1); sd = np.where(k < .5, 1, -1); th = np.interp(q, [0, .06, .55, .62, 1], [.0075, .0105, .0085, .0060, .0004])[:, None] * np.interp(t, [0, .8, 1], [1.25, .9, .3])
    pit = noise(h, w, 12, 60, 53, True, 3) * .0016 * (q < .93)[:, None]; bite = np.zeros(w)
    for c in np.r_[r.uniform(.12, .95, 15), .33, .61]: bite = np.maximum(bite, r.uniform(.006, .026) * np.clip(1 - np.abs(t - c) / r.uniform(.006, .016), 0, 1))
    P = sp[None] + D[None] * (q[:, None] * W - step * (1 - q[:, None]))[..., None] + Z * (sd[:, None] * (th + pit * (q > .03)[:, None]))[..., None]
    f = (1 - q[:, None]) * W - bite - .001; return P, np.maximum(f, -.05) + (q[:, None] < .5) * .1, q
