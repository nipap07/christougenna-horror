# Οι κινήσεις του Πνιγμένου και το τελικό αρχείο: python drowned_anim.py     (μετά το drowned.py bake)
#
# Όλα είναι σε μέτρα, στους άξονες του μοντέλου (+y πάνω, +z μπροστά). Το y=0 κάθε κίνησης:
#   κάτω από τον πάγο (swim, reach, drag, strike, hang, look)  η κάτω όψη του πάγου
#   burst, climb                                               το χείλος (της τρύπας ή του καταστρώματος), στο z=0
#   crawl, idle                                                το πάτωμα
# Παλάμες που πατούν (burst, climb, crawl) λύνονται με αντίστροφη κινηματική και ελέγχονται αριθμητικά: check().
import pickle, sys
from lab import *

D = pickle.load(open(HERE + "/out/drowned.pkl", "rb"))
GEO, R_ = D[1], D[2]
NM, PR, W1 = R_["names"], R_["par"], R_["W1"]
IX = {n: i for i, n in enumerate(NM)}
J0 = {n: W1[i][:3, 3] for i, n in enumerate(NM)}
FN = ["index", "middle", "ring", "pinky"]
LA, LB = [np.linalg.norm(J0[b] - J0[a]) for a, b in (("upperarm_l", "lowerarm_l"), ("lowerarm_l", "hand_l"))]
HL = np.linalg.norm(J0["middle_04_leaf_l"] - J0["hand_l"])
VIS = 1.18  # μέγεθος στο παιχνίδι: όρθιος και τεντωμένος φτάνει τα 2,56 μ. Οι πόζες γράφονται στα μέτρα του σχήματος (2,17)
PALM = 0.024  # ο καρπός απέχει τόσο από την επιφάνεια που αγγίζει η παλάμη
sm = lambda a, b, t: float(smooth(a, b, t))
sin = lambda x: math.sin(2 * math.pi * x)


def rx(d): return rot("x", d)[:3, :3]
def ry(d): return rot("y", d)[:3, :3]
def rz(d): return rot("z", d)[:3, :3]


def key(t, *K):
    """ομαλή τιμή ανάμεσα σε στιγμές (t, τιμή)"""
    T = [k[0] for k in K]
    if t <= T[0]: return np.array(K[0][1], float)
    for (a, x), (b, y) in zip(K, K[1:]):
        if t <= b:
            return np.array(x, float) + (np.array(y, float) - np.array(x, float)) * sm(a, b, t)
    return np.array(K[-1][1], float)


def arc(a, b):
    a, b = unit(a), unit(b)
    v, c = np.cross(a, b), float(a @ b)
    if c < -0.9999: return rot(tuple(unit(np.cross(a, (0.3, 1, 0.2)))), 180)[:3, :3]
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def frame(f, n):
    f = unit(f)
    n = unit(np.asarray(n, float) - f * np.dot(n, f))
    return np.stack([f, n, np.cross(f, n)], 1)


class Pose:
    """στροφές στους άξονες του μοντέλου, από τη λεκάνη προς τα έξω"""

    def __init__(s, at, body=np.eye(3)):
        s.M = {}
        s.at = np.array(at, float)
        s.G, s.p = {}, {}
        s.M["pelvis"] = np.asarray(body)

    def set(s, **k):
        for n, m in k.items(): s.M[n] = m
        return s

    def solve(s, upto=None):
        for i, n in enumerate(NM):
            q = PR[i]
            if n == "pelvis":
                s.G[n], s.p[n] = s.M[n], s.at
            elif q < 0:
                s.G[n], s.p[n] = np.eye(3), J0[n]
            else:
                q = NM[q]
                s.G[n] = s.G[q] @ s.M.get(n, np.eye(3))
                s.p[n] = s.p[q] + s.G[q] @ (J0[n] - J0[q])
        return s

    def world(s, n, G):
        """δίνει στο κόκαλο τη στροφή G στον κόσμο"""
        s.M[n] = s.G[NM[PR[IX[n]]]].T @ G
        return s.solve()

    def hand(s, q, wrist, f, n, pole, twist=0.55):
        """χέρι ως τον καρπό wrist, δάχτυλα προς f, η παλάμη κοιτά προς n, αγκώνας προς pole"""
        s.solve()
        sg = 1 if q == "l" else -1
        a, b, c = "upperarm_" + q, "lowerarm_" + q, "hand_" + q
        S, T = s.p[a], np.asarray(wrist, float)
        d = T - S
        L = min(np.linalg.norm(d), (LA + LB) * 0.995)
        d = unit(d)
        x = (LA ** 2 - LB ** 2 + L ** 2) / (2 * L)
        h = math.sqrt(max(0, LA ** 2 - x ** 2))
        o = np.asarray(pole, float)
        o = unit(o - d * (o @ d))
        E, H = S + d * x + o * h, S + d * L
        Ga = s.G["clavicle_" + q] @ arc(s.G["clavicle_" + q] @ (J0[b] - J0[a]), E - S)[:3, :3] if 0 else arc(s.G["clavicle_" + q] @ (J0[b] - J0[a]), E - S) @ s.G["clavicle_" + q]
        s.world(a, Ga)
        Gb = arc(Ga @ (J0[c] - J0[b]), H - E) @ Ga
        Gh = frame(f, n) @ frame(J0["middle_01_" + q] - J0[c], (0, -1, 0)).T
        # μέρος της στροφής του καρπού το παίρνει ο πήχης, αλλιώς το δέρμα στρίβει σαν καραμέλα
        ax = unit(H - E)
        u = Gb @ np.array([0, -1, 0.0])
        v = Gh @ np.array([0, -1, 0.0])
        u, v = unit(u - ax * (u @ ax)), unit(v - ax * (v @ ax))
        an = math.degrees(math.atan2(np.cross(u, v) @ ax, u @ v))
        Gb = rot(tuple(ax), an * twist)[:3, :3] @ Gb
        s.world(b, Gb)
        s.world(c, Gh)
        return s

    def curl(s, q, a=(14, 22, 16), fan=0.0, thumb=(0, 0, 0), each=(1, 1, 1, 1)):
        """δάχτυλα: πόσο κλείνουν οι φάλαγγες (αρνητικό: τεντώνουν πίσω), fan: άνοιγμα της παλάμης"""
        sg = 1 if q == "l" else -1
        for i, f in enumerate(FN):
            for j, d in enumerate(a):
                m = rz(-sg * d * each[i])
                if j == 0: m = ry(sg * fan * (i - 1.4)) @ m
                s.M["%s_0%d_%s" % (f, j + 1, q)] = m
        s.M["thumb_01_" + q] = ry(-sg * (thumb[0] + fan * 1.6)) @ rz(-sg * thumb[1])
        s.M["thumb_02_" + q] = s.M["thumb_03_" + q] = rz(-sg * thumb[2])
        return s

    def legs(s, hip, knee, foot=0, out=0, k2=None):
        """hip: μοίρες μπροστά, knee: λύγισμα, foot: πέλμα τεντωμένο· ζεύγη (αριστερό, δεξί)"""
        P2 = lambda v: v if isinstance(v, (tuple, list, np.ndarray)) else (v, v)
        for i, q in enumerate("lr"):
            sg = 1 if q == "l" else -1
            s.M["thigh_" + q] = rz(sg * P2(out)[i]) @ rx(-P2(hip)[i])
            s.M["calf_" + q] = rx(P2(knee)[i])
            s.M["foot_" + q] = rx(P2(foot)[i])
            s.M["ball_" + q] = rx(P2(foot)[i] * 0.35)
        return s

    def spine(s, bend=0, side=0, twist=0):
        for n, k in (("spine_01", 0.4), ("spine_02", 0.35), ("spine_03", 0.25)):
            s.M[n] = ry(twist * k) @ rz(side * k) @ rx(bend * k)
        return s

    def head(s, pitch=0, yaw=0, roll=0, neck=0.45, jaw=0):
        s.M["neck_01"] = ry(yaw * neck) @ rz(roll * neck) @ rx(pitch * neck)
        s.M["Head"] = ry(yaw * (1 - neck)) @ rz(roll * (1 - neck)) @ rx(pitch * (1 - neck))
        s.M["jaw"] = rx(jaw)
        return s

    def look(s, to, k=1.0, roll=0, neck=0.4, lim=78):
        """στρίβει λαιμό και κεφάλι ώστε το πρόσωπο να κοιτά προς την κατεύθυνση to (στον κόσμο)"""
        s.M["neck_01"] = s.M["Head"] = np.eye(3)
        s.solve()
        G = s.G["spine_03"]
        d = G.T @ unit(np.asarray(to, float))
        yaw = math.degrees(math.atan2(d[0], d[2]))
        pit = -math.degrees(math.atan2(d[1], math.hypot(d[0], d[2])))
        yaw, pit = np.clip(yaw, -lim, lim) * k, np.clip(pit, -lim, lim) * k
        return s.head(pit, yaw, roll, neck, s.jaw if hasattr(s, "jaw") else 0)


B0 = pickle.load(open(HERE + "/drowned_base.pkl", "rb"))
EYES = B0["eyes"][0][0] - J0["Head"] + (0, 0, np.linalg.norm(B0["eyes"][0][1] - B0["eyes"][0][0], axis=1).max() + 0.004)  # μπροστά από την κόρη
REST = 17  # τόσο ανοιχτό είναι το στόμα στο σχήμα· εδώ 0 είναι κλειστό σαγόνι
BACK = rx(-90)  # ξαπλωμένος ανάσκελα: πρόσωπο προς τα πάνω· το κεφάλι δείχνει προς −z
SUP = ry(180) @ BACK  # ανάσκελα με το κεφάλι μπροστά (+z)


# ---------------------------------------------------------------- κάτω από τον πάγο
def under(t, T, amp=1.0, deep=0.40, jaw=14):
    """γλιστρά ανάσκελα με το κεφάλι μπροστά: ένα αργό κύμα ξεκινά από το στήθος και σβήνει στα πόδια. Το πρόσωπο δεν κουνιέται σχεδόν"""
    ph = t / T
    w = lambda d: amp * sin(ph - d)
    b = SUP @ rx(2.5 * w(0.12)) @ rz(-6.0 * w(0.14))
    s = Pose((0, 0, 0), b)
    s.spine(bend=5 * w(0.1) - 6, side=11 * w(0.0), twist=5 * w(0.1))
    s.legs(hip=(6 * w(0.3) + 2, 6 * w(0.42) + 5), knee=(9 + 8 * w(0.5), 13 + 8 * w(0.62)), foot=(48 + 9 * w(0.8), 52 + 9 * w(0.9)), out=(2, 3))
    for q in "lr":
        s.M["thigh_" + q] = rz(-11 * w(0.3)) @ s.M["thigh_" + q]
        s.M["calf_" + q] = rz(-11 * w(0.46)) @ s.M["calf_" + q]
        s.M["foot_" + q] = rz(-9 * w(0.6)) @ s.M["foot_" + q]
    s.jaw = jaw
    s.look((0.0, 1, 0.22), roll=4 * sin(ph + 0.1))
    s.solve()
    # το πρόσωπο σταθερά κάτω από τον πάγο
    s.at += np.array([0.02 * w(0.05) - s.p["Head"][0], -deep + 0.055 - s.p["Head"][1], -s.p["Head"][2]]) + (0, 0.012 * w(0.1), 0)
    return s.solve()


def trail(s, q, ph, amp=1.0, out=0.0):
    """χέρι που σέρνεται δίπλα στο σώμα, η παλάμη λίγο προς τα πάνω"""
    S = s.p["upperarm_" + q]
    sg = np.sign(S[0])  # ανάσκελα, το αριστερό του χέρι είναι στο −x
    k = ph + (0.0 if q == "l" else 0.37)
    w = S + np.array([sg * (0.27 + out) + 0.09 * sin(ph - 0.12) * amp, -0.06 + 0.04 * sin(k) * amp, -0.66 + 0.03 * sin(k + 0.3)])
    s.hand(q, w, (sg * 0.16 + 0.24 * sin(ph - 0.28) * amp, -0.10 + 0.2 * sin(k - 0.22) * amp, -1), (-sg * 0.3, 1, 0.1), (sg, -0.45, 0))
    e = [1 + 0.35 * sin(k - 0.1 * i) for i in range(4)]
    return s.curl(q, (12, 20, 15), fan=2.5, thumb=(-8, 10, 12), each=e)


T_SWIM, V_SWIM = 3.6, 1.35


def swim(t):
    s = under(t, T_SWIM)
    trail(s, "l", t / T_SWIM)
    trail(s, "r", t / T_SWIM)
    return s


# το σημείο όπου κολλά η δεξιά παλάμη, δίπλα στο πρόσωπο ώστε να μην το κρύβει
TOUCH = np.array([0.31, -PALM, 0.20])


def press(s, q, k, ph=0.0, at=TOUCH, force=1.0):
    """k: 0 δίπλα στο σώμα ➜ 1 ολόκληρη η παλάμη στον πάγο"""
    sg = np.sign(s.p["upperarm_" + q][0])
    A = s.p["hand_" + q].copy()
    G0 = s.G["hand_" + q].copy()
    f0, n0 = G0 @ unit(J0["middle_01_" + q] - J0["hand_" + q]), G0 @ np.array([0, -1, 0])
    at = np.array([at[0] * sg, at[1], at[2]])
    m = lerp(A, at, k) + np.array([sg * 0.22, -0.10, 0.02]) * math.sin(math.pi * k)
    m[1] = min(m[1], -PALM)
    f1, n1 = np.array([sg * 0.22, 0, 1.0]), np.array([0, 1.0, 0])
    f = unit(f0 * (1 - k) + f1 * k + np.array([sg * 0.9, 0.25, 0]) * math.sin(math.pi * k) * 0.8)
    s.hand(q, m, f, unit(n0 * (1 - k) + n1 * k), (sg, -0.75, -0.35))
    fl = sm(0.82, 1.0, k) * force
    c = lerp(np.array([18, 26, 18.0]), np.array([0.0, 0.0, 0.0]), fl)
    e = [1 + 0.3 * sin(ph * 0.5 + 0.12 * i) * (1 - fl) for i in range(4)]
    return s.curl(q, c, fan=lerp(3, 10, fl), thumb=(lerp(-8, 14, fl), lerp(10, 0, fl), lerp(12, 0, fl)), each=e)


def reach(t):
    s = under(t, T_SWIM, lerp(1, 0.55, sm(0, 1.6, t)), jaw=lerp(14, 22, sm(0.9, 1.8, t)))
    trail(s, "l", t / T_SWIM)
    trail(s, "r", t / T_SWIM)
    return press(s, "r", sm(0.0, 1.25, t), t)


T_REACH = 1.8  # το δείγμα του τέλους είναι η αρχή του drag (ίδια φάση: 1.8 = μισός κύκλος)


def drag(t):
    """η παλάμη μένει κολλημένη, το σώμα κυματίζει πιο λίγο"""
    s = under(t + T_REACH, T_SWIM, 0.55, jaw=22 + 1.5 * sin(t / T_SWIM))
    trail(s, "l", (t + T_REACH) / T_SWIM)
    trail(s, "r", (t + T_REACH) / T_SWIM)
    return press(s, "r", 1.0, t)


HITS = (0.62, 1.12)


def strike(t):
    """δύο χτυπήματα με τις δύο παλάμες στον πάγο"""
    k = key(t, (0, 0), (0.42, 0.55), (HITS[0], 1), (HITS[0] + 0.05, 1), (0.92, 0.62), (HITS[1], 1), (1.35, 1), (2.0, 0))
    k = float(k)
    s = under(t * T_SWIM / 2.0 * 0 + 0.0, T_SWIM, 1.0, deep=lerp(0.40, 0.31, k), jaw=lerp(14, 36, sm(0.3, 0.6, t) * sm(2.0, 1.4, t)))
    ph = t / T_SWIM
    trail(s, "l", 0)
    trail(s, "r", 0)
    press(s, "l", k * 0.999, 0, at=TOUCH + (0.02, 0, 0.02))
    return press(s, "r", k, 0)


T_HANG = 8.0


def hang(t, face=1.0, yaw=0.0, jaw=16):
    """όρθιος μέσα στο νερό, το πρόσωπο προς τα πάνω, σχεδόν ακίνητος· τα χέρια επιπλέουν ανοιχτά"""
    ph = t / T_HANG
    s = Pose((0, 0, 0), ry(2.0 * sin(ph)) @ rx(-7 + 1.2 * sin(ph + 0.2)))
    s.spine(bend=-8 + 1.5 * sin(ph + 0.1), side=1.5 * sin(ph + 0.4), twist=1.5 * sin(ph))
    s.legs(hip=(7 + 2 * sin(ph + 0.3), -3 + 2 * sin(ph + 0.55)), knee=(16 + 3 * sin(ph + 0.4), 24 + 3 * sin(ph + 0.6)), foot=(46, 50), out=(2, 4))
    s.jaw = jaw
    s.head(pitch=(-58 + 1.2 * sin(ph + 0.15)) * face, yaw=yaw, roll=5 * face + 2 * sin(ph + 0.3), neck=0.42, jaw=jaw + 1.5 * sin(2 * ph))
    s.solve()
    s.at += np.array([0, -0.34, 0]) - s.p["Head"] + (0, 0.018 * sin(ph + 0.25), 0)
    s.solve()
    for q in "lr":
        sg = 1 if q == "l" else -1
        k = ph + (0 if sg > 0 else 0.4)
        S = s.p["upperarm_" + q]
        w = S + np.array([sg * (0.5 + 0.02 * sin(k)), -0.34 + (0.16 if sg > 0 else 0) + 0.03 * sin(k + 0.2), 0.30])
        s.hand(q, w, (sg * 0.45, -0.35 + 0.1 * sin(k - 0.2) + (0.5 if sg > 0 else 0), 0.8), (-sg * 0.2, 0.75, 0.6), (sg * 0.7, -0.8, -0.35))
        s.curl(q, (14, 24, 18), fan=3, thumb=(-4, 8, 10), each=[1 + 0.25 * sin(k - 0.12 * i) for i in range(4)])
    return s


def look(t):
    """από το hang: το κεφάλι κατεβαίνει αργά και καρφώνεται ίσια μπροστά, γέρνει, και ξαναγυρίζει ψηλά. Το σώμα δεν το ακολουθεί"""
    k = float(key(t, (0.0, 1), (0.5, 1), (1.7, 0.02), (4.4, 0.02), (6.4, 1), (8.0, 1)))
    s = hang(t)
    tl = float(key(t, (1.9, 0), (2.5, 1), (4.4, 1), (5.6, 0)))
    s.head(pitch=lerp(9, -58 + 1.2 * sin(t / T_HANG + 0.15), k), yaw=0, roll=lerp(-24 * tl, 5 + 2 * sin(t / T_HANG + 0.3), k), neck=0.42, jaw=16 + 1.5 * sin(2 * t / T_HANG) + 12 * tl)
    return s.solve()


# ---------------------------------------------------------------- έξω από το νερό
T_CR = 0.63
REACHF, REACHB = 0.98, -0.02  # πού πατά και πού σηκώνεται η παλάμη, σε σχέση με τον ώμο (z)
DUTY = 0.62
V_CR = (REACHF - REACHB) / (DUTY * T_CR)
ZSH = 0.52  # ο ώμος στο z του μοντέλου


def crawl(t):
    """σέρνεται με τα χέρια: τραβά με τη μία παλάμη, πετά την άλλη μπροστά. Τα πόδια δεν τα χρησιμοποιεί, τα κουβαλά.
    Ο κορμός μαστιγώνει, το κεφάλι μένει ακίνητο στραμμένο πάνω σου"""
    ph = t / T_CR
    b = ry(9 * sin(ph + 0.10)) @ rz(-13 * sin(ph + 0.02)) @ rx(80 + 3 * sin(2 * ph))
    s = Pose((0, 0.2, 0), b)
    s.spine(bend=-30 + 5 * sin(2 * ph + 0.2), side=-13 * sin(ph + 0.12), twist=12 * sin(ph))
    s.legs(hip=(-3 + 9 * sin(ph + 0.55), -3 - 9 * sin(ph + 0.55)), knee=(7 + 7 * sin(ph + 0.8), 7 - 7 * sin(ph + 0.8)), foot=(52, 52), out=(7 + 7 * sin(ph + 0.3), 7 - 7 * sin(ph + 0.3)))
    s.solve()
    sh = (s.p["upperarm_l"] + s.p["upperarm_r"]) / 2
    s.at += np.array([0.03 * sin(ph) - sh[0], 0.36 + 0.03 * sin(2 * ph + 0.1) - sh[1], ZSH - sh[2]])
    s.solve()
    for q, sg in (("l", 1), ("r", -1)):
        want, lo, hi, M0 = 0.045 + 0.07 * max(0, sin(ph + (0.1 if sg > 0 else 0.6))), -45, 45, s.M["thigh_" + q]
        for _ in range(12):  # η γωνία του γοφού που αφήνει το πόδι σε αυτό το ύψος
            m = (lo + hi) / 2
            s.M["thigh_" + q] = M0 @ rx(m)
            s.solve()
            lo, hi = (m, hi) if min(s.p["ball_leaf_" + q][1], s.p["foot_" + q][1], s.p["calf_" + q][1] - 0.02) < want else (lo, m)
    s.jaw = 24 + 5 * sin(2 * ph)
    s.look((-0.02, 0.1, 1), roll=17 * np.sign(sin(ph)) * min(1, abs(sin(ph)) * 3) * 0.35 + 9)
    for i, q in enumerate("lr"):
        sg = 1 if q == "l" else -1
        u = (ph + 0.5 * i) % 1
        x = sg * (0.36 + 0.02 * i)
        if u < DUTY:
            k = u / DUTY
            w = np.array([x, PALM, ZSH + REACHF - (REACHF - REACHB) * k])
            tip = sm(0.86, 1, k)
            f, n = np.array([-sg * 0.12, -0.55 * tip, 1]), np.array([0, -1, -0.55 * tip])
            w[1] += 0.10 * tip
            c = (lerp(-4, -22, tip), 8, 6)
        else:
            k = (u - DUTY) / (1 - DUTY)
            e = sm(0, 1, k)
            w = np.array([x + sg * 0.17 * math.sin(math.pi * e), PALM + 0.10 * (1 - e) + 0.30 * math.sin(math.pi * e ** 0.85), ZSH + lerp(REACHB, REACHF, e)])
            g = math.sin(math.pi * k)
            f = np.array([-sg * 0.12 + sg * 0.5 * g, lerp(-0.55, 0, e) - 0.35 * g * (1 - k), 1])
            n = np.array([sg * 0.3 * g, -1, lerp(-0.55, 0, e) + 0.5 * g * k])
            c = (lerp(-22, -4, e) + 20 * g, 8 + 30 * g, 6 + 24 * g)
        s.hand(q, w, f, n, (sg * 1.0, 0.95, -0.35))
        s.curl(q, c, fan=9, thumb=(12, 0, 6))
    return s.solve()


# burst ➜ climb ➜ crawl: η κάθε κίνηση αρχίζει στη στάση όπου τελειώνει η προηγούμενη
T_BU, T_CL, Z_CL = 2.6, 1.9, 1.05
RIM = {"l": np.array([0.40, PALM, 0.34]), "r": np.array([-0.36, PALM, 0.30])}


def torso_out(t, at, pitch, bend, jaw, roll=0.0, legs=((10, 4), (22, 34)), yaw=0, side=0, to=(0, 0.08, 1)):
    s = Pose(at, ry(yaw) @ rz(side) @ rx(pitch))
    s.spine(bend=bend)
    s.legs(hip=legs[0], knee=legs[1], foot=(46, 48), out=(3, 5))
    s.jaw = jaw
    s.solve()
    s.look(to, roll=roll)
    return s.solve()


def burst(t):
    """πρώτα το ένα χέρι, ύστερα το άλλο, μετά το κεφάλι και το στήθος. Στο τέλος στέκεται, κρεμασμένος στις παλάμες"""
    at = key(t, (0, (0, -2.05, -0.34)), (0.62, (0, -1.62, -0.36)), (0.95, (0, -1.5, -0.36)), (1.38, (0, -0.42, -0.30)), (1.62, (0, -0.55, -0.28)), (T_BU, (0, -0.51, -0.28)))
    pit = float(key(t, (0, -6), (0.95, -10), (1.38, 10), (1.65, 20), (T_BU, 18)))
    bend = float(key(t, (0, -4), (0.95, -14), (1.38, 6), (1.65, 14), (T_BU, 12)))
    jaw = float(key(t, (0, 14), (0.9, 14), (1.3, 44), (1.75, 36), (T_BU, 24)))
    roll = float(key(t, (0, 0), (1.3, 0), (1.55, -13), (T_BU, -16)))
    up = sm(1.55, 1.1, t)
    s = torso_out(t, at, pit, bend, jaw, roll, legs=((8 + 8 * sin(t * 0.8), 2 - 8 * sin(t * 0.8)), (22, 34)), to=(0, 0.04 + 1.3 * up, 1))
    for q, t0 in (("r", 0.10), ("l", 0.48)):
        sg = 1 if q == "l" else -1
        hit = t0 + 0.36
        S = s.p["upperarm_" + q]
        hi = np.array([sg * 0.24, 0.42, -0.12])
        lo = np.array([sg * 0.2, S[1] + 0.1, -0.1])
        # από το νερό κατακόρυφα ψηλά, και κάτω με δύναμη στον πάγο
        w = key(t, (t0 - 0.35, lo), (t0 + 0.12, hi), (hit, RIM[q]))
        if t > t0 + 0.12:
            k = min(1, (t - t0 - 0.12) / (hit - t0 - 0.12))
            w = lerp(hi, RIM[q], k ** 1.6) + np.array([0, 0.05 * math.sin(math.pi * k), 0])
        k = sm(t0 + 0.12, hit, t)
        f = lerp(np.array([sg * 0.1, 1.0, 0.1]), np.array([-sg * 0.1, 0, 1.0]), k)
        n = lerp(np.array([0, 0.15, 1.0]), np.array([0, -1.0, 0]), k)
        s.hand(q, w, f, n, (sg * 1.0, 0.25 + 0.3 * sm(0.9, 1.4, t), -0.7))
        g = 1 - sm(hit - 0.05, hit + 0.05, t)
        cl = float(key(t, (hit + 0.05, 0), (hit + 0.3, 1), (T_BU, 0.85)))
        s.curl(q, (lerp(-4, 16, g) + 4 * cl, 8 + 8 * g + 10 * cl, 6 + 8 * g + 12 * cl), fan=9, thumb=(12, 0, 6))
    return s.solve()


def climb(t):
    """τραβιέται έξω πάνω από το χείλος και πέφτει κατευθείαν στο σύρσιμο. Στο τέλος έχει προχωρήσει Z_CL μέτρα"""
    a, b = burst(T_BU), crawl(0)
    sh = np.array([0, 0, Z_CL])
    k = float(key(t, (0, 0), (0.75, 0.55), (0.95, 0.6), (T_CL, 1)))
    mid = float(np.sin(math.pi * min(1, t / 1.5))) if t < 1.5 else 0
    at = key(t, (0, a.at), (0.7, (0.03, -0.02, -0.14)), (0.95, (0.02, 0.12, 0.0)), (T_CL, b.at + sh))
    s = Pose(at)
    for n in set(a.M) | set(b.M):
        if n.split("_")[0] in ("upperarm", "lowerarm", "hand", "neck", "Head", "jaw"): continue
        A, B_ = a.M.get(n, np.eye(3)), b.M.get(n, np.eye(3))
        qa, qb = Matrix(A.tolist()).to_quaternion(), Matrix(B_.tolist()).to_quaternion()
        s.M[n] = np.array(qa.slerp(qb, k).to_matrix())
    # το ένα γόνατο ανεβαίνει στο χείλος
    g = float(key(t, (0.35, 0), (0.9, 1), (1.5, 0)))
    s.M["thigh_l"] = s.M["thigh_l"] @ rz(28 * g) @ rx(-52 * g)
    s.M["calf_l"] = s.M["calf_l"] @ rx(70 * g)
    ja, jb = 24, b.jaw
    s.jaw = lerp(ja, jb, k) + 10 * mid
    s.solve()
    s.look(lerp(np.array([0, 0.04, 1.0]), np.array([-0.02, 0.1, 1.0]), k), roll=lerp(-16, 9, k))
    s.solve()
    pb = {q: b.p["hand_" + q] + sh for q in "lr"}
    for q, t0, t1 in (("r", 0.80, 1.18), ("l", 1.22, 1.62)):
        sg = 1 if q == "l" else -1
        # η παλάμη που πατά μένει καρφωμένη· στο τέλος φτάνει εκεί που τη θέλει το πρώτο καρέ του crawl
        e = sm(t0, t1, t)
        g = math.sin(math.pi * e)
        fb, nb = b.G["hand_" + q] @ unit(J0["middle_01_" + q] - J0["hand_" + q]), b.G["hand_" + q] @ np.array([0, -1.0, 0])
        w = lerp(RIM[q], pb[q], e) + np.array([sg * 0.12 * g, 0.24 * g, 0])
        f = lerp(np.array([-sg * 0.1, 0, 1.0]), fb, e) + np.array([0, 0.3 * g, 0])
        s.hand(q, w, f, lerp(np.array([0, -1.0, 0]), nb, e) + np.array([0, 0, 0.4 * g]), lerp(np.array([sg * 1.0, 0.55, -0.7]), np.array([sg * 1.0, 0.95, -0.35]), float(sm(0, 0.8, t))))
        for f_ in FN + ["thumb"]:
            for j in (1, 2, 3):
                n = "%s_0%d_%s" % (f_, j, q)
                qa, qb = Matrix(a.M[n].tolist()).to_quaternion(), Matrix(b.M[n].tolist()).to_quaternion()
                s.M[n] = np.array(qa.slerp(qb, e).to_matrix())
    return s.solve()


T_ID = 6.0


def idle(t):
    """όρθιος έξω από το νερό: καμπουριασμένος από το βάρος του πάγου, τα χέρια κρέμονται ως τα γόνατα, το κεφάλι γερμένο"""
    ph = t / T_ID
    br = sin(2 * ph)
    s = Pose(J0["pelvis"] + (0.015 + 0.008 * sin(ph), -0.035, -0.02), rz(-2) @ rx(6))
    s.spine(bend=26 + 1.6 * br, side=5 + 1.0 * sin(ph), twist=-5)
    s.legs(hip=(17, 10), knee=(15, 12), foot=(-9, -9), out=(3, 4))
    s.solve()
    # τα πέλματα μένουν στη θέση τους όσο ο κορμός ταλαντεύεται
    FT = {"l": np.array([0.115, J0["foot_l"][1], 0.02]), "r": np.array([-0.115, J0["foot_l"][1], -0.08])}
    La, Lb = np.linalg.norm(J0["calf_l"] - J0["thigh_l"]), np.linalg.norm(J0["foot_l"] - J0["calf_l"])
    for q in "lr":
        a, b, c = "thigh_" + q, "calf_" + q, "foot_" + q
        S = s.p[a]
        d = FT[q] - S
        L = min(np.linalg.norm(d), (La + Lb) * 0.999)
        d = unit(d)
        x = (La ** 2 - Lb ** 2 + L ** 2) / (2 * L)
        h = math.sqrt(max(0, La ** 2 - x ** 2))
        o = np.array([0.1 if q == "l" else -0.1, 0, 1.0])
        o = unit(o - d * (o @ d))
        E = S + d * x + o * h
        Ga = arc(J0[b] - J0[a], E - S)
        s.world(a, Ga)
        s.world(b, arc(Ga @ (J0[c] - J0[b]), S + d * L - E) @ Ga)
        s.world(c, ry(7 if q == "l" else -10))
        s.M["ball_" + q] = np.eye(3)
    s.jaw = 19 + 4 * max(0, br)
    s.look((0.02, -0.12, 1), roll=-15 + 1.5 * sin(ph + 0.2), neck=0.5)
    s.solve()
    for q in "lr":
        sg = 1 if q == "l" else -1
        S = s.p["upperarm_" + q]
        w = S + np.array([sg * 0.13 + 0.008 * sin(ph + 0.1), -0.735, 0.13 + 0.008 * sin(ph)])
        s.hand(q, w, (sg * 0.02, -1, 0.12), (-sg * 0.8, 0, -0.45 + (0.9 if sg < 0 else 0)), (sg * 0.5, 0, -1), twist=0.6)
        s.curl(q, (12, 24, 18), fan=2, thumb=(-6, 10, 10), each=[1 + 0.2 * sin(ph + 0.1 * i) for i in range(4)])
    return s


CLIPS = {  # όνομα: (συνάρτηση, διάρκεια, καρέ/δ., επανάληψη, ταχύτητα μ/δ)
    "idle": (idle, T_ID, 10, True, 0),
    "swim": (swim, T_SWIM, 12, True, V_SWIM),
    "reach": (reach, T_REACH, 20, False, V_SWIM),
    "drag": (drag, T_SWIM, 12, True, V_SWIM),
    "strike": (strike, 2.0, 30, False, 0),
    "hang": (hang, T_HANG, 6, True, 0),
    "look": (look, T_HANG, 12, False, 0),
    "burst": (burst, T_BU, 30, False, 0),
    "climb": (climb, T_CL, 30, False, 0),
    "crawl": (crawl, T_CR, 38.1, True, V_CR),
}


def sample():
    out = {}
    for n, (f, T, fps, loop, v) in CLIPS.items():
        k = int(round(T * fps))
        ts = np.linspace(0, T, k + 1)
        out[n] = (ts, [f(t) for t in ts])
    return out


def check(S):
    """παλάμες που πατούν: πόσο γλιστρούν στην ταχύτητα της κίνησης, και πόσο χαμηλά φτάνει το σώμα"""
    print("LA+LB %.2f  παλάμη %.2f  crawl %.2f μ/δ" % (LA + LB, HL, V_CR))
    for n, (ts, P) in S.items():
        f, T, fps, loop, v = CLIPS[n]
        out = []
        for q in "lr":
            slip, last = 0, None
            H = np.array([p.p["hand_" + q] for p in P])
            if n in ("burst", "climb", "crawl", "idle"):
                for i in range(1, len(ts)):
                    a, b = H[i - 1] + (0, 0, v * ts[i - 1]), H[i] + (0, 0, v * ts[i])
                    if max(H[i][1], H[i - 1][1]) < PALM + 0.004: slip = max(slip, np.hypot(*(b - a)[[0, 2]]))
            mis = 0
            out.append("%s: y %.3f..%.3f γλίστρημα %.1f χιλ." % (q, H[:, 1].min(), H[:, 1].max(), slip * 1000))
        low = min(min(p.p[b][1] for b in ("pelvis", "calf_l", "calf_r", "foot_l", "foot_r", "ball_l", "ball_r", "Head")) for p in P)
        hd = [p.p["Head"] for p in P]
        lo = 0
        if loop:
            a, b = P[0], P[-1]
            lo = max(np.abs(a.p[k] - b.p[k]).max() for k in a.p)
        print("%-7s %.2f δ. %s | χαμηλότερο %.2f κεφάλι y %.2f..%.2f | κλείσιμο κύκλου %.1f χιλ." % (n, T, " ".join(out), low, min(h[1] for h in hd), max(h[1] for h in hd), lo * 1000))
    for a, b, d in (("reach", "drag", 0), ("burst", "climb", 0), ("climb", "crawl", Z_CL)):
        p, q = S[a][1][-1], S[b][1][0]
        print("ραφή %s➜%s %.1f χιλ." % (a, b, 1000 * max(np.linalg.norm(p.p[k] - q.p[k] - (0, 0, d)) for k in p.p if k != "root")))


def tracks(S):
    """τοπικές στροφές κάθε κοκάλου, και η θέση της λεκάνης"""
    out = {}
    for n, (ts, P) in S.items():
        Tr = {}
        for i, b in enumerate(NM):
            if b not in P[0].M and not any(b in p.M for p in P): continue
            Rw, Rp = W1[i][:3, :3], W1[PR[i]][:3, :3]
            Q = []
            for p in P:
                m = Rp.T @ p.M.get(b, np.eye(3)) @ Rw
                q = Matrix(m.tolist()).to_quaternion()
                q = np.array([q.x, q.y, q.z, q.w])
                Q.append(q if not Q or Q[-1] @ q >= 0 else -q)
            Tr[b] = np.array(Q)
        i = IX["pelvis"]
        W = W1[PR[i]]
        pos = np.array([W[:3, :3].T @ (p.at - W[:3, 3]) for p in P])
        out[n] = (ts, Tr, pos)
    return out


if __name__ == "__main__":
    S = sample()
    check(S)
    if "check" in sys.argv: sys.exit()
    import drowned_out
    drowned_out.write(D, tracks(S), {n: dict(t=round(c[1], 3), loop=c[3], v=round(c[4] * VIS, 3)) for n, c in CLIPS.items()}, dict(eyes=[round(float(v), 4) for v in EYES], vis=VIS, pace=round(V_CR, 3), climb=round(Z_CL * VIS, 4), hits=HITS, touch=[1.25, *(TOUCH * VIS).round(3).tolist()]))
