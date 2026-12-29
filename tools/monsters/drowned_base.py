# Το σώμα του Πνιγμένου: βάση MakeHuman (CC0) πάνω στον σκελετό του παιχνιδιού, με δικές του αναλογίες.
#   python drowned_base.py          ➜ drowned_base.pkl          (θέλει ό,τι και το tools/lady/build.py)
# Κάθε κόκαλο τεντώνει το κρέας του κατά μήκος του (STRETCH) και το αδυνατίζει γύρω του (THIN)· το σαγόνι παίρνει δική του άρθρωση.
import pickle, sys
import numpy as np
import shape
from folk import body
from mhlib import *

TALL = 1.0
BODY = {**body("male", .72, .28, {"minmuscle-minweight": .75, "averagemuscle-minweight": .25}, .3), "torso/torso-vshape-incr": .15, "stomach/stomach-tone-decr": .3}
FACE = {
    "head/head-oval": .6, "head/head-fat-decr": .55, "head/head-scale-horiz-decr": .45, "head/head-scale-vert-incr": .25,
    "forehead/forehead-temple-decr": .4,
    "cheek/l-cheek-volume-decr": .75, "cheek/l-cheek-bones-incr": .3, "chin/chin-width-decr": .55, "chin/chin-height-incr": .35, "chin/chin-jaw-drop-decr": .1,
    "eyes/l-eye-scale-incr": 1.0, "eyes/l-eye-height1-incr": .35, "eyes/l-eye-height2-incr": .55, "eyes/l-eye-height3-incr": .35, "eyes/l-eye-corner2-down": .45, "eyes/l-eye-bag-decr": .3, "eyes/l-eye-eyefold-concave": .6,
    "nose/nose-scale-horiz-decr": .75, "nose/nose-width2-decr": .5, "nose/nose-width3-decr": .5, "nose/nose-point-width-decr": .7, "nose/nose-scale-depth-decr": .5, "nose/nose-hump-decr": .2, "nose/nose-flaring-decr": .5, "nose/nose-volume-decr": .5,
    "mouth/mouth-upperlip-volume-decr": .6, "mouth/mouth-lowerlip-volume-decr": .5, "mouth/mouth-scale-horiz-decr": .35, "mouth/mouth-laugh-lines-out": .5, "mouth/mouth-trans-backward": .2,
    "eyebrows/eyebrows-trans-up": .35, "eyebrows/eyebrows-angle-up": .35, "ears/l-ear-scale-decr": .4,
    "neck/neck-scale-horiz-decr": .7, "neck/neck-scale-depth-decr": .5,
}
STRETCH = dict(pelvis=1.0, spine_01=1.12, spine_02=1.12, spine_03=1.06, clavicle=.97, neck_01=1.75, upperarm=1.42, lowerarm=1.72, hand=1.42, thigh=1.32, calf=1.36, foot=1.16, ball=1.25)
THIN = dict(pelvis=.9, spine_01=.84, spine_02=.88, spine_03=.94, clavicle=.92, neck_01=.86, upperarm=.86, lowerarm=.86, hand=1.28, thigh=.86, calf=.84, foot=.95, ball=.95, Head=1.05)
PHAL = dict(s=(1.58, 1.62, 1.5, 1.4), w=1.06, thumb=(1.2, 1.35, 1.35, 1.3))  # δάχτυλα: μήκος ανά φάλαγγα, πάχος

shape.WHO, shape.BODY, shape.FACE, shape.BIG, shape.NECK = "man", BODY, FACE, 1.0, 0.0
src = open("build.py").read().split("# ---------------------------------------------------------------- σώμα: νησίδες")[0].replace("S = 1.025 if MAN else 1.042", "S = %g" % TALL)
n = {"__name__": "x"}
a = sys.argv
sys.argv = ["build.py", "out"]
exec(src, n)
sys.argv = a
V, W, NAMES, ID, JR, JM, HW, PAR, rest = (n[k] for k in "V W NAMES ID JR JM HW PAR rest".split())
NB = len(NAMES)
# ---- σαγόνι: ό,τι κουνά το σαγόνι, το κάτω χείλος και η γλώσσα του MakeHuman, παιδί του κεφαλιού
I_, X_ = target("expression/units/caucasian/mouth-open")  # όσο κατεβαίνει κάθε κορυφή όταν ανοίγει το στόμα, τόσο ανήκει στο σαγόνι
jw = np.zeros(len(V))
jw[I_] = np.clip(-X_[:, 1] / np.percentile(-X_[:, 1], 97), 0, 1)
print("σαγόνι", (jw > .5).sum(), V[jw > .8].min(0).round(3), V[jw > .8].max(0).round(3))
jaw = joint(V, SK["bones"]["jaw"]["head"])
F = [[c[0] for c in f] for f, q in zip(BASE[2], BASE[3]) if q == "body"]
UV = [[BASE[1][c[1]] for c in f] for f, q in zip(BASE[2], BASE[3]) if q == "body"]
N = normals(V, [[(i,) for i in f] for f in F])
W = np.concatenate([W, np.zeros((len(V), 1))], 1)
k = np.minimum(jw, W[:, ID["Head"]])
W[:, NB] = k
W[:, ID["Head"]] -= k
names = NAMES + ["jaw"]
# από τη στάση του MakeHuman στη στάση του σκελετού (το σαγόνι πάει με το κεφάλι)
w0 = W[:, :NB].copy()
w0[:, ID["Head"]] += W[:, NB]
P, _ = rest(V, N, w0)
eyes = [(joint(V, SK["bones"]["eye" + s]["head"]), V[sorted({c[0] for f, q in zip(BASE[2], BASE[3]) if q == "helper-%s-eye" % s2 for c in f})]) for s, s2 in ((".L", "l"), (".R", "r"))]
tv, tt, tf = clo("mh/pk/sys/teeth/teeth_shape01/teeth_shape01.mhclo", V * 10)
tv = tv / 10
hd = NAMES.index("Head")
off = JR["Head"] - JM["Head"]  # το κεφάλι δεν στρίβει ανάμεσα στις δύο στάσεις
# ---------------------------------------------------------------- νέες αναλογίες
base = lambda q: q if q in STRETCH or q in THIN else q.rsplit("_", 1)[0]
J0 = {q: np.array(JR[q], float) for q in NAMES}
J0["Head"] = joint(V, SK["bones"]["head"]["head"]) + off  # εδώ στρίβει πραγματικά το κεφάλι, στην κορυφή του λαιμού
_e = (joint(V, SK["bones"]["eye.L"]["head"]) + joint(V, SK["bones"]["eye.R"]["head"])) / 2
J0["jaw"] = np.array([0, _e[1] - .032, _e[2] - .082]) + off  # μπροστά από το αυτί
PAR = dict(PAR)
PAR["jaw"] = "Head"
kid = {"pelvis": "spine_01", "spine_01": "spine_02", "spine_02": "spine_03", "spine_03": "neck_01", "neck_01": "Head"}
for s in "_l", "_r":
    kid.update({x + s: y + s for x, y in (("clavicle", "upperarm"), ("upperarm", "lowerarm"), ("lowerarm", "hand"), ("hand", "middle_01"), ("thigh", "calf"), ("calf", "foot"), ("foot", "ball"), ("ball", "ball_leaf"))})
    for f in ("thumb", "index", "middle", "ring", "pinky"):
        for i in (1, 2, 3):
            kid["%s_0%d%s" % (f, i, s)] = "%s_0%d%s%s" % (f, i + 1, "_leaf" if i == 3 else "", s)
A = {}
for q in names:
    f = q.split("_")[0]
    if f in ("thumb", "index", "middle", "ring", "pinky"):
        i = int(q.split("_")[1]) - 1
        s, t = (PHAL["thumb"] if f == "thumb" else PHAL["s"])[i], PHAL["w"]
    else:
        s, t = STRETCH.get(base(q), 1.0), THIN.get(base(q), 1.0)
        if q in ("Head", "jaw"):
            s = t = THIN["Head"]
    d = J0[kid[q]] - J0[q] if q in kid else np.array([0, 1.0, 0])
    if q in ("pelvis", "spine_01", "spine_02", "spine_03"):
        d = np.array([0, 1.0, 0])
    if "leaf" in q and PAR[q] in A:
        A[q] = A[PAR[q]]
        continue
    d = d / np.linalg.norm(d)
    A[q] = np.eye(3) * t + np.outer(d, d) * (s - t)
J1 = {}
for q in names:
    p = PAR.get(q)
    J1[q] = J0[q].copy() if p not in J1 else J1[p] + A[p] @ (J0[q] - J0[p])
M = np.zeros((len(names), 4, 4))
for i, q in enumerate(names):
    M[i, :3, :3], M[i, :3, 3], M[i, 3, 3] = A[q], J1[q] - A[q] @ J0[q], 1
def mv(P, W):
    m = np.einsum("ij,jkl->ikl", W, M)
    return np.einsum("ikl,il->ik", m[:, :3, :3], P) + m[:, :3, 3]
P1 = mv(P, W)
one = lambda q, k: np.eye(len(names))[[names.index(q)] * k]
E = [(mv(c[None] + off, one("Head", 1))[0], mv(v + off, one("Head", len(v)))) for c, v in eyes]
# δόντια: τα κάτω κρέμονται από το σαγόνι
low = np.zeros(len(tv), bool)
par = list(range(len(tv)))
def root(i):
    while par[i] != i: i = par[i]
    return i
for f in tf:
    for c in f[1:]: par[root(c[0])] = root(f[0][0])
G = {}
for i in range(len(tv)): G.setdefault(root(i), []).append(i)
print("δόντια", len(tf), [(len(g), tv[g].min(0).round(3).tolist(), tv[g].max(0).round(3).tolist()) for g in G.values()][:6])
ymin = P1[[i for f in F for i in f]][:, 1].min()
sh = np.array([0, -ymin, 0])
for q in J1:
    if q != "root": J1[q] = J1[q] + sh
HW2 = {q: np.array(HW[q]) for q in NAMES}
out = dict(names=names, par=[names.index(PAR[q]) if PAR.get(q) in names else -1 for q in names], J=J1, R={q: (HW2[q][:3, :3] if q in HW2 else np.eye(3)) for q in names}, P=P1 + sh, W=W, F=F, UV=UV, eyes=[(c + sh, v + sh) for c, v in E],
           teeth=(mv(tv + off, one("Head", len(tv))) + sh, [[c[0] for c in f] for f in tf], list(G.values())))
pickle.dump(out, open("drowned_base.pkl", "wb"))
for q in ("pelvis", "neck_01", "Head", "jaw", "upperarm_l", "lowerarm_l", "hand_l", "middle_01_l", "middle_04_leaf_l", "thigh_l", "calf_l", "foot_l", "ball_l"): print(q.ljust(18), J1[q].round(3), np.linalg.norm(J1[q] - J1[PAR[q]]).round(3))
print("ύψος", (P1 + sh)[[i for f in F for i in f]].max(0), "μήκος χεριού", np.linalg.norm(J1["hand_l"] - J1["middle_04_leaf_l"]))
