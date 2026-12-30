# Κινήσεις αληθινών ανθρώπων ➜ assets/models/moves_man.glb, moves_woman.glb. Πηγή, όροι και ευχαριστία: assets/CREDITS.md.
# Τα αρχεία της καταγραφής (BVH) δεν μπαίνουν στο αποθετήριο. Κατεβαίνουν χωριστά:
#   git clone --filter=blob:none --no-checkout --depth 1 https://github.com/una-dinosauria/cmu-mocap repo
#   (μέσα στο repo) git checkout HEAD -- data/035 data/077 data/091 data/132 data/139
# Σκελετοί:  THREE_DIR=... node tools/moves/skeleton.js <φάκελος παιχνιδιού> man|lady <δουλειά>/man.json (και lady.json)
# Μετά:      python3 tools/moves/moves.py <δουλειά> man|lady <έξοδος.glb>      (θέλει numpy, scipy)
#
# Τι μένει από τον άνθρωπο: ο χρόνος, οι γοφοί, η πλάτη, οι ώμοι, το κεφάλι, τα χέρια και τα πόδια, βήμα βήμα. Κάθε κύκλος είναι
# τέσσερις διαφορετικοί διασκελισμοί (οκτώ βήματα). Τι διορθώνεται: το πέλμα που πατά μένει στη θέση του, τα γόνατα δεν κλειδώνουν,
# και το δεξί χέρι κρατά το όπλο έξω από τον γοφό με το 45% της δικής του κίνησης πάνω σε αυτή τη στάση.
import json, sys, struct, itertools, os
import numpy as np
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d as g1
from scipy.signal import find_peaks

WORK, WHO, OUT = sys.argv[1:4]
FPS = 30
SK = json.load(open(f"{WORK}/{WHO}.json"))
HERE = os.path.dirname(os.path.abspath(__file__))
ARM = json.load(open(f"{HERE}/arm.json"))[WHO]
MAP = dict(pelvis="Hips", spine_01="LowerBack", spine_02="Spine", spine_03="Spine1", neck_01="Neck1", Head="Head")
for a, s in (("l", "Left"), ("r", "Right")):
    for k, v in dict(clavicle="Shoulder", upperarm="Arm", lowerarm="ForeArm", hand="Hand", thigh="UpLeg", calf="Leg", foot="Foot", ball="ToeBase").items():
        MAP[f"{k}_{a}"] = s + v
ORD = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head"] + [n + s for s in ("_l", "_r") for n in ("clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball")]
UP = [n for n in ORD if not n.startswith(("pelvis", "thigh", "calf", "foot", "ball"))]
W0 = {n: Ro.from_quat(SK[n]["q"]) for n in ORD}
P0 = {n: np.array(SK[n]["p"]) for n in SK}
CH = dict(upperarm=("lowerarm", "ForeArm"), lowerarm=("hand", "Hand"), thigh=("calf", "Leg"), calf=("foot", "Foot"))
LEG = np.linalg.norm(P0["calf_l"] - P0["thigh_l"]) + np.linalg.norm(P0["foot_l"] - P0["calf_l"])
BY, AY = P0["ball_l"][1], P0["foot_l"][1]
PQ, PP = Ro.from_quat(SK["pelvis"]["pq"]), np.array(SK["pelvis"]["pp"])
rad = np.radians


def ease(k):
    k = np.clip(k, 0, 1)
    return k * k * (3 - 2 * k)


def minrot(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v = np.cross(a, b)
    s = np.linalg.norm(v)
    return Ro.from_rotvec(v / s * np.arctan2(s, a @ b)) if s > 1e-9 else Ro.identity()


# ---- Διάβασμα BVH: στροφές και θέσεις στον κόσμο ----
def load(p):
    L = open(p, encoding="latin1").read().split("\n")
    N, P, O, C, st, i = [], [], [], [], [], 0
    while "MOTION" not in L[i]:
        t = L[i].split()
        if t and t[0] in ("ROOT", "JOINT", "End"):
            N.append(N[st[-1]] + "_end" if t[0] == "End" else t[1])
            P.append(st[-1] if st else -1)
            C.append(0)
            O.append(None)
        elif t and t[0] == "{":
            st.append(len(N) - 1)
        elif t and t[0] == "}":
            st.pop()
        elif t and t[0] == "OFFSET":
            O[-1] = [float(x) for x in t[1:4]]
        elif t and t[0] == "CHANNELS":
            C[-1] = int(t[1])
        i += 1
    n = int(L[i + 1].split()[1])
    D = np.array([[float(x) for x in l.split()] for l in L[i + 3 : i + 3 + n] if l.strip()])[1:]  # το πρώτο καρέ είναι στάση Τ
    O = np.array(O)
    G, X, k = [None] * len(N), np.zeros((len(D), len(N), 3)), 0
    for j in range(len(N)):
        if P[j] < 0:
            X[:, j], G[j], k = D[:, 0:3], Ro.from_euler("ZYX", D[:, 3:6], degrees=True), 6
        else:
            X[:, j] = X[:, P[j]] + G[P[j]].apply(O[j])
            G[j] = G[P[j]]
            if C[j]:
                G[j] = G[j] * Ro.from_euler("ZYX", D[:, k : k + 3], degrees=True)
                k += 3
    s = LEG / (np.linalg.norm(O[N.index("LeftLeg")]) + np.linalg.norm(O[N.index("LeftFoot")]))
    ix = {n: j for j, n in enumerate(N)}
    return {n: G[j] for n, j in ix.items()}, {n: X[:, j] * s for n, j in ix.items()}, {n: O[j] for n, j in ix.items()}


# Η λήψη πάνω στον σκελετό μας, ξετυλιγμένη: κάθε καρέ στους άξονες της πορείας του. S: πόσο δρόμο έκανε
def prep(p, sm, still, clip):
    G, X, off = load("%s/repo/data/%03d/%s.bvh" % (WORK, int(p.split("_")[0]), p))
    i, j = clip or (0, len(X["Hips"]))
    D = {}
    for n in ORD:
        C, k = Ro.identity(), n.split("_")[0]
        if k in CH:
            c, cc = CH[k]
            C = minrot(P0[c + n[-2:]] - P0[n], off[("Left" if n[-1] == "l" else "Right") + cc])
        D[n] = G[MAP[n]][i:j] * C * W0[n]
    H = X["Hips"][i:j].copy()
    H[:, 1] -= min(np.percentile(X[t][i:j, 1], 2) for t in ("LeftToeBase", "RightToeBase"))
    h = g1(H[:, [0, 2]], sm, axis=0, mode="nearest")
    if still:
        f = (D["pelvis"] * W0["pelvis"].inv()).apply([0, 0, 1])
        a, S, h = np.full(len(H), np.arctan2(f[:, 0].mean(), f[:, 2].mean())), np.zeros(len(H)), h.mean(0)
    else:
        v = np.gradient(h, axis=0)
        a, S = g1(np.unwrap(np.arctan2(v[:, 0], v[:, 1])), 20), np.cumsum(np.hypot(*v.T))
    d, c, s = H[:, [0, 2]] - h, np.cos(a), np.sin(a)
    U = Ro.from_rotvec(np.c_[0 * a, -a, 0 * a])
    return {n: U * D[n] for n in ORD}, np.c_[d[:, 0] * c - d[:, 1] * s, H[:, 1], d[:, 0] * s + d[:, 1] * c], S, a


CACHE = {}


def take(p, sm, still=False, clip=None):
    k = (p, sm, still, clip)
    if k not in CACHE:
        CACHE[k] = prep(*k)
    return CACHE[k]


def fk(D, pel):
    X = {"pelvis": pel}
    for n in ORD[1:]:
        pr = SK[n]["par"]
        X[n] = X[pr] + (D[pr] * W0[pr].inv()).apply(P0[n] - P0[pr])
    return X


# ---- Ποιοι διασκελισμοί κάνουν τον καλύτερο κύκλο: όσοι ήταν στη σειρά και στην αλήθεια δεν έχουν καμία ένωση ----
def cycle(ps, vmin, vmax, Tm, K=4, sm=45, turn=14, skip=()):
    R = []
    for p in ps:
        D, Y, S, a = take(p, sm)
        X = fk(D, Y)
        f = np.concatenate([X[n] for n in ("Head", "hand_l", "hand_r", "calf_l", "calf_r", "foot_l", "foot_r", "pelvis")], 1)
        g = np.c_[f, np.gradient(f, axis=0) * 12]
        pk = find_peaks(g1(X["foot_l"][:, 2], 4), distance=int(Tm * 72), prominence=0.15)[0]
        for i, j in zip(pk[:-1], pk[1:]):
            T, V = (j - i) / 120, (S[j] - S[i]) / (j - i) * 120
            if T > Tm * 1.5 or not vmin < V < vmax or np.degrees(np.ptp(a[i : j + 1])) > turn or i < 14 or j > len(Y) - 15 or (p, int(i)) in skip:
                continue
            q = np.diff(S[i : j + 1])
            R.append(dict(p=p, i=int(i), j=int(j), V=V, a=g[i], b=g[j], s=q.std() / q.mean()))
    W = np.array([[(0 if a["p"] == b["p"] and a["j"] == b["i"] else np.sqrt(((a["b"] - b["a"]) ** 2).sum() / 8)) + 0.6 * abs(a["V"] - b["V"]) / a["V"] + 0.3 * b["s"] for b in R] for a in R])
    n = len(R)
    ids = range(n) if n < 12 else np.argsort(W.min(0) + W.min(1))[:12]
    best = (9, None)
    for c in itertools.permutations(ids, min(K, n)):
        if c[0] == min(c):
            m = [W[c[q], c[(q + 1) % len(c)]] for q in range(len(c))]
            best = min(best, (np.mean(m) + 0.35 * max(m), c))
    return [(R[q]["p"], R[q]["i"], R[q]["j"]) for q in best[1]]


def at(R, t):
    q = R.as_quat()
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0:
            q[i] *= -1
    i = np.clip(np.floor(t).astype(int), 0, len(q) - 2)
    f = (t - i)[:, None]
    return Ro.from_quat(q[i] * (1 - f) + q[i + 1] * f)


def tip(R, deg):  # σκύβει (+) τον άξονα «μπροστά» κάθε καρέ
    ax = np.cross([0, 1, 0], R.apply([0, 0, 1]))
    return Ro.from_rotvec(ax / np.linalg.norm(ax, axis=1)[:, None] * (rad(deg) * np.ones(len(ax)))[:, None])


# φέρνει τον αστράγαλο στο tgt χωρίς να αλλάξει το επίπεδο του γόνατου ή η κλίση του πέλματος. Κοντά στο τέντωμα μαλακώνει
def ik(D, X, s, tgt):
    H, K, A = X["thigh" + s], X["calf" + s], X["foot" + s]
    a, b = np.linalg.norm(P0["calf" + s] - P0["thigh" + s]), np.linalg.norm(P0["foot" + s] - P0["calf" + s])
    d = tgt - H
    n = np.linalg.norm(d, axis=1)
    L = (a + b) * 0.998
    e = 0.03 * L
    m = np.where(n > L - e, L - e + e * (1 - np.exp(-np.maximum(n - L + e, 0) / e)), n)
    u = d / n[:, None]
    po = (K - H) - ((K - H) * u).sum(1)[:, None] * u
    f = (D["foot" + s] * W0["foot" + s].inv()).apply([0, 0, 1])
    f = f - (f * u).sum(1)[:, None] * u
    po = po + np.maximum(0.02, 0.05 - (po * f).sum(1) / np.maximum((f * f).sum(1), 1e-6))[:, None] * f
    po /= np.linalg.norm(po, axis=1)[:, None]
    c = (a * a + m * m - b * b) / (2 * a * m)
    K2 = H + u * (a * c)[:, None] + po * (a * np.sqrt(np.maximum(0, 1 - c * c)))[:, None]
    A2 = H + u * m[:, None]
    D["thigh" + s] = Ro.concatenate([minrot(p, q) for p, q in zip(K - H, K2 - H)]) * D["thigh" + s]
    D["calf" + s] = Ro.concatenate([minrot(p, q) for p, q in zip(A - K, A2 - K2)]) * D["calf" + s]


def toe(D, X, s):
    return X["ball" + s] + (D["ball" + s] * W0["ball" + s].inv()).apply([0, -BY, 0])


def heel(D, X, s):
    return X["foot" + s] + (D["foot" + s] * W0["foot" + s].inv()).apply([0, -AY, -0.05])


# τα δάχτυλα λυγίζουν στο πάτωμα, δεν το τρυπούν
def bend(D, X, s):
    R = D["ball" + s] * W0["ball" + s].inv()
    down = np.degrees(-np.arcsin(R.apply([0, 0, 1])[:, 1]))
    room = np.degrees(np.arcsin(np.clip(toe(D, X, s)[:, 1] / 0.08, 0, 1)))
    D["ball" + s] = tip(R, -g1(np.maximum(0, down - room), 0.5, mode="wrap")) * D["ball" + s]


def make(G, still=False, sm=45, M=6, pitch=2, lean=0, low=0.014, wide=0, arm="Walk_Loop", keep=0.45, side=6, nod=12, out=0, name=""):
    TK = [take(g[0], sm, still, (g[1], g[2]) if still else None) for g in G]
    if still:
        G, V = [(g[0], g[3], g[4]) for g in G], 0
    else:
        V = sum(t[2][j] - t[2][i] for (p, i, j), t in zip(G, TK)) / sum((j - i) / 120 for p, i, j in G)
    ns, ex = [], []
    for (p, i, j), (D, Y, S, a) in zip(G, TK):
        n = int(round((j - i) / 120 * FPS if still else (S[j] - S[i]) / V * FPS))
        u, F = np.arange(-M, n + M + 1), np.arange(len(Y))
        t = np.clip(i + u * (j - i) / n if still else np.interp(S[i] + u * (S[j] - S[i]) / n, S + F * 1e-9, F), 0, len(Y) - 1)  # σταθερή μέση ταχύτητα
        ns.append(n)
        ex.append(({k: at(D[k], t) for k in ORD}, np.stack([np.interp(t, F, Y[:, q]) for q in range(3)], 1)))
    n = sum(ns)
    T, K, Q, P = n / FPS, len(G), {k: [] for k in ORD}, []
    for q in range(K):
        A, B, C, nq = ex[q - 1], ex[q], ex[(q + 1) % K], ns[q]
        for f in range(nq):
            w, O, o = 1, None, 0
            if f < M:
                w, O, o = ease((f + M) / (2 * M)), A, ns[q - 1] + f + M
            elif f > nq - M:
                w, O, o = 1 - ease((f - nq + M) / (2 * M)), C, f - nq + M
            P.append(B[1][f + M] if O is None else B[1][f + M] * w + O[1][o] * (1 - w))
            for k in ORD:
                r = B[0][k][f + M]
                Q[k].append((r if O is None else Ro.from_rotvec((O[0][k][o] * r.inv()).as_rotvec() * (1 - w)) * r).as_quat())
    P = np.array(P)
    if not still:
        P[:, 0] -= 0.6 * g1(P[:, 0], FPS * 0.5, mode="wrap")
        P[:, 0] -= P[:, 0].mean()
    Q = {k: Ro.from_quat(np.array(v)) for k, v in Q.items()}
    for k in UP:
        Q[k] = Ro.from_rotvec([rad(lean), 0, 0]) * Q[k]
    for s in ("_l", "_r"):  # το πέλμα που πατά ολόκληρο είναι οριζόντιο
        R = Q["foot" + s] * W0["foot" + s].inv()
        p, y = np.degrees(np.arcsin(R.apply([0, 0, 1])[:, 1])), fk(Q, P)["foot" + s][:, 1]
        c = tip(R, np.median(p[y < np.percentile(y, 35)]))
        Q["foot" + s], Q["ball" + s] = c * Q["foot" + s], c * Q["ball" + s]
    f = (Q["Head"] * W0["Head"].inv()).apply([0, 0, 1])
    h, y = np.degrees(np.arcsin(-f[:, 1])).mean(), np.arctan2(f[:, 0], f[:, 2]).mean()
    for k, z in (("Head", 1), ("neck_01", 0.5)):  # κοιτά μπροστά, όχι το πάτωμα
        Q[k] = Ro.from_rotvec([0, -y * z, 0]) * Q[k]
        Q[k] = tip(Q[k] * W0[k].inv(), (pitch - h) * z) * Q[k]
    f = np.degrees(np.arcsin(-(Q["Head"] * W0["Head"].inv()).apply([0, 0, 1])[:, 1])) - pitch  # ως nod μοίρες πάνω-κάτω όπως είναι, από εκεί και πέρα μαλακώνει
    for k, z in (("Head", 0.65 if nod > 9 else 0.9), ("neck_01", 0.5 if nod > 9 else 0.8)):
        Q[k] = tip(Q[k] * W0[k].inv(), -z * np.sign(f) * np.maximum(0, abs(f) - nod)) * Q[k]
    old = dict(Q)
    for k in ("upperarm_r", "lowerarm_r", "hand_r"):
        l = old[SK[k]["par"]].inv() * old[k]
        Q[k] = Q[SK[k]["par"]] * (Ro.from_quat(ARM[arm][k]) * Ro.from_rotvec((l.mean().inv() * l).as_rotvec() * keep))
    for k in ("upperarm_r", "lowerarm_r", "hand_r"):
        Q[k] = Ro.from_rotvec([0, 0, rad(-side)]) * Q[k]
    if out:  # πιο ογκώδες σώμα: το αριστερό χέρι ανοίγει
        for k in ("upperarm_l", "lowerarm_l", "hand_l"):
            Q[k] = Ro.from_rotvec([0, 0, rad(out)]) * Q[k]
    X = fk(Q, P)
    P[:, 1] -= np.percentile(np.min([g(Q, X, s)[:, 1] for g in (toe, heel) for s in ("_l", "_r")], 0), 50 if still else 40)
    X = fk(Q, P)
    base = {s: X["foot" + s].copy() + [wide * np.sign(P0["foot" + s][0]), 0, 0] for s in ("_l", "_r")}
    if still:
        P[:, 2] += (base["_l"][:, 2] + base["_r"][:, 2]).mean() / 2 - P[:, 2].mean() + 0.045
    P[:, 1] -= low
    roll = lambda A, k: np.roll(A, k, 0)
    CON = {}
    for s in ("_l", "_r"):
        tgt = base[s]
        for it in range(1 if still else 6):
            X = fk(Q, P)
            ik(Q, X, s, tgt)
            X = fk(Q, P)
            if not still:
                bend(Q, X, s)
            t, h = toe(Q, X, s), heel(Q, X, s)
            if still:
                y = (Q["foot" + s] * W0["foot" + s].inv()).apply([0, 0, 1])
                y = Ro.from_rotvec([0, np.arctan2(y[:, 0], y[:, 2]).mean(), 0])  # ολόκληρο το πέλμα κάτω
                for k in ("foot", "ball"):
                    Q[k + s] = Ro.concatenate([y * W0[k + s]] * n)
                t, h = toe(Q, X, s), heel(Q, X, s)
                tgt = np.repeat(tgt.mean(0)[None], n, 0)
                tgt[:, 1] = X["foot" + s][:, 1] - np.minimum(t[:, 1], h[:, 1])
                ik(Q, X, s, tgt)
                break
            vel = lambda A: (roll(A, -1) - roll(A, 1)) * FPS / 2 + [0, 0, V]
            vt, vh = vel(t), vel(h)
            if it == 0:  # πότε πατά: το αποφασίζει η ίδια η λήψη
                lim = max(0.45, 0.42 * V)
                y0 = lambda A: A[:, 1] - np.percentile(A[:, 1], 8)
                ct = (y0(t) < 0.09) & (np.hypot(vt[:, 0], vt[:, 2]) < lim)
                ch = (y0(h) < 0.075) & (np.hypot(vh[:, 0], vh[:, 2]) < lim)
                con = ct | ch
                for _ in range(2):
                    con = con | (roll(con, 1) & roll(con, -1))
                con &= roll(con, 1) | roll(con, -1)
                CON[s] = con
                # φτέρνα ➜ όλο το πέλμα ➜ δάχτυλα: πόσο στηρίζεται στα δάχτυλα σε κάθε καρέ
                wt = g1(np.where(ct & ~ch, 1.0, np.where(ch & ~ct, 0.0, ease((h[:, 1] - t[:, 1]) / 0.03 + 0.5))), 0.7, mode="wrap")[:, None]
            step = lambda A: roll(A, -1) - A + [0, 0, V / FPS]
            v = step(t) * wt + step(h) * (1 - wt)
            C = np.full((n, 3), np.nan)
            for i in range(n):
                if con[i] and not con[i - 1]:
                    j, acc, run = i, np.zeros(3), []
                    while con[j % n]:
                        run.append((j % n, acc.copy()))
                        acc = acc - v[j % n] * [1, 0, 1]
                        j += 1
                    m = np.mean([r[1] for r in run], 0)
                    for q, c in run:
                        C[q] = c - m
            ok = np.where(con)[0]
            for q in np.where(~con)[0]:
                a, b = max(z for z in np.r_[ok - n, ok] if z < q), min(z for z in np.r_[ok, ok + n] if z > q)
                k = ease((q - a) / (b - a))
                C[q] = C[a % n] * (1 - k) + C[b % n] * k
            lo = np.minimum(t[:, 1], h[:, 1])
            C[:, 1] = g1(np.where(con, -lo, np.maximum(0, 0.006 - lo)), 0.7, mode="wrap")
            tgt = X["foot" + s] + g1(C, 0.6 if it < 4 else 0.3, axis=0, mode="wrap")
        X = fk(Q, P)
        if not still:
            ik(Q, X, s, tgt)
    # έλεγχος: ταχύτητα του σημείου που πατά, και απότομες αλλαγές
    X, sl = fk(Q, P), []
    if not still:
        for s in ("_l", "_r"):
            for A in (toe(Q, X, s), heel(Q, X, s)):
                v = np.linalg.norm((roll(A, -1) - A + [0, 0, V / FPS])[:, [0, 2]], axis=1) * FPS
                g = CON[s] & roll(CON[s], -1) & (A[:, 1] < 0.012) & (roll(A, -1)[:, 1] < 0.012)
                sl += list(100 * v[g])
    jerk = lambda k: np.linalg.norm(roll(X[k], -1) - 2 * X[k] + roll(X[k], 1), axis=1).max() * FPS**2
    kn = 180 - np.degrees(np.arccos(np.clip([(p @ q) / np.linalg.norm(p) / np.linalg.norm(q) for p, q in zip(X["thigh_l"] - X["calf_l"], X["foot_l"] - X["calf_l"])], -1, 1)))
    print("%-10s V %.2f T %.2f | γλίστρημα %s | κεφάλι %.0f χέρι %.0f γόνατο %.0f %.0f | λύγισμα %.0f-%.0f | πλάτος %.0f εκ. | %s" % (name, V, T, "%.1f, 90%% %.1f εκ/δ" % (np.median(sl), np.percentile(sl, 90)) if sl else "-", jerk("Head"), jerk("hand_l"), jerk("calf_l"), jerk("calf_r"), kn.min(), kn.max(), 100 * np.median(abs(X["foot_l"] - X["foot_r"])[:, 0]), " ".join(g[0] for g in G)))
    return dict(V=float(V), n=n, cuts=np.cumsum([0] + ns).tolist(), X=X, P=PQ.inv().apply(P - PP), q={k: ((Q[SK[k]["par"]] if k != "pelvis" else PQ).inv() * Q[k]).as_quat() for k in ORD})


# ---- Εγγραφή: ένα .glb με έναν πίνακα 16 bit. Κάθε στήλη ως διαφορά από την προηγούμενη τιμή (συμπιέζεται καλύτερα) ----
def write(sets, path):
    data, info = [], {}
    for st, clips in sets.items():
        info[st] = {}
        for nm, c in clips.items():
            at_ = sum(len(d) for d in data)
            cols = []
            for k in ORD:
                q = c["q"][k].copy()
                for i in range(1, len(q)):
                    if q[i] @ q[i - 1] < 0:
                        q[i] *= -1
                cols += [np.round(q[:, j] * 8191) for j in range(4)]
            cols += [np.round(c["P"][:, j] * 8191) for j in range(3)]
            data += [np.diff(np.r_[0, a]).astype(np.int64).astype(np.int16) for a in cols]
            info[st][nm] = dict(at=at_, n=c["n"], V=round(c["V"], 4), cuts=c["cuts"], **({"from": c["from"]} if "from" in c else {}))
    raw = np.concatenate(data).astype("<i2").tobytes()
    J = dict(asset=dict(version="2.0"), scene=0, scenes=[dict(extras=dict(fps=FPS, bones=ORD, sets=info))], buffers=[dict(byteLength=len(raw))], bufferViews=[dict(buffer=0, byteLength=len(raw))], accessors=[dict(bufferView=0, componentType=5122, count=len(raw) // 2, type="SCALAR")])
    j = json.dumps(J, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    raw += b"\0" * (-len(raw) % 4)
    open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(raw)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(raw), 0x004E4942) + raw)
    print(path, os.path.getsize(path))


f = lambda s, *r: ["%02d_%02d" % (s, i) for i in r]
if WHO == "man":
    walk = cycle(f(132, 17, 18, 19, 20, 21, 22), 1.3, 2.3, 1.0)
    run = cycle(f(35, 18, 21, 24, 25, 26), 2.3, 5.5, 0.7, sm=30, turn=20)
    slow = cycle(f(139, 28), 0.75, 1.3, 1.2)
    A = dict(walk=dict(pitch=6, lean=2), run=dict(pitch=5, lean=1, wide=0.022, side=11), slow=dict(nod=8, pitch=7, lean=6, wide=0.02), idle=dict(pitch=8, lean=4, low=0.03, wide=-0.03))
    idle = ("77_02", 0, 900, 228, 816)
else:
    walk = cycle(f(91, 17), 1.4, 2.1, 0.95)
    run = cycle(f(35, 17, 19, 20, 22, 23), 2.3, 5.5, 0.7, sm=30, turn=20)
    slow = cycle(f(91, 10, 27), 0.55, 1.2, 1.7, turn=20)
    A = dict(walk=dict(pitch=5, lean=1, wide=0.075), run=dict(pitch=4, lean=2, wide=0.045), slow=dict(nod=8, pitch=6, lean=3, wide=0.07), idle=dict(pitch=6, lean=3, low=0.03, wide=-0.075))
    idle = ("77_02", 0, 900, 60, 600)


def person(**k):
    b = lambda n: {**A[n], **{q: A[n].get(q, dict(low=0.014, side=6, nod=12).get(q, 0)) + v for q, v in k.items() if q != "arm"}}
    c = dict(
        Walk_Loop=make(walk, name="Walk_Loop", **b("walk")),
        Run_Loop=make(run, sm=30, arm="Run_Loop", name="Run_Loop", **b("run")),
        Walk_Slow=make(slow, arm="Walk_Slow", name="Walk_Slow", **b("slow")),
        Idle_Loop=make([idle], still=True, M=12, arm="Idle_Loop", name="Idle_Loop", **b("idle")),
    )
    pose = lambda z, i: np.concatenate([z["X"][k][i] for k in ("foot_l", "foot_r", "calf_l", "calf_r")])
    for w in ("Walk_Loop", "Walk_Slow", "Run_Loop"):  # από πού ξεκινά όποιος στεκόταν: εκεί που τα πόδια μοιάζουν πιο πολύ
        c[w]["from"] = round(float(np.argmin([np.linalg.norm(pose(c[w], i) - pose(c["Idle_Loop"], 0)) for i in range(c[w]["n"])])) / c[w]["n"], 3)
    return c


own = person()
ARM = json.load(open(f"{HERE}/arm.json"))[WHO + "_heavy"]
heavy = person(lean=5, pitch=4, low=0.028, wide=0.022, out=7, side=2)
write(dict(own=own, heavy=heavy), OUT)
