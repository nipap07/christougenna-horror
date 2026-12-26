# Χτίζει την ηρωίδα: hero_f.glb, lady_hair.glb, lady_mask.png, πάνω στον σκελετό των κινήσεων του παιχνιδιού.
import sys, json, struct, math, cv2, bpy
from scipy.spatial import cKDTree
from scipy.interpolate import LinearNDInterpolator
from shape import *; from glb import Glb; from PIL import Image, ImageFilter
OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
MAN = WHO == "man"; NAME = WHO
OLD = "old_hero.glb" if MAN else "old_hero_f.glb"
S = 1.025 if MAN else 1.065  # ύψος
unit = lambda v: v / np.linalg.norm(v)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
V = lady() * S
# λείο στήθος κάτω από το πουλόβερ
_F = [[c[0] for c in f] for f, q in zip(BASE[2], BASE[3]) if q == "body"]; _nb = {}
for f in _F:
    for i in range(len(f)): _nb.setdefault(f[i], set()).update((f[i - 1], f[(i + 1) % len(f)]))
_b = np.array(sorted(_nb))
YB = .18 if MAN else 0 # το στήθος του άντρα είναι ψηλότερα από την αρχή των αξόνων
for sg in (1, -1):
    m_ = _b[(V[_b][:, 0] * sg > 0) & (V[_b][:, 2] > .02)]; zz = m_[(np.abs(V[m_][:, 0] * sg - (.105 if MAN else .075)) < .04) & (V[m_][:, 1] > .2 + YB) & (V[m_][:, 1] < .36 + YB)]; tip_ = V[zz[V[zz][:, 2].argmax()]]; print("στήθος", tip_.round(3))
    r_ = np.linalg.norm(V[m_][:, :2] - tip_[:2], axis=1); RD = .05 if MAN else .085; L_n = m_[r_ < RD]; wt = 1 - (r_[r_ < RD] / RD) ** 4
    for _ in range(40 if MAN else 260): V[L_n] += .5 * wt[:, None] * (np.array([V[list(_nb[v])].mean(0) for v in L_n]) - V[L_n])
# ---------------------------------------------------------------- σκελετός του παιχνιδιού
b = open(OLD, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; HJ = json.loads(b[20:20 + n]); HB = b[28 + n:]
sk = HJ["skins"][0]; a = HJ["accessors"][sk["inverseBindMatrices"]]; bv = HJ["bufferViews"][a["bufferView"]]
IB = np.frombuffer(HB, "f4", 16 * a["count"], bv.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, 4, 4).transpose(0, 2, 1)
NAMES = [HJ["nodes"][k]["name"] for k in sk["joints"]]; ID = {q: i for i, q in enumerate(NAMES)}
HW = {q: np.linalg.inv(IB[i]) for q, i in ID.items()}; HP = {q: m[:3, 3] for q, m in HW.items()}
PAR = {}
for i, q in enumerate(HJ["nodes"]):
    for c in q.get("children", []): PAR[HJ["nodes"][c]["name"]] = q["name"]
def acc(k):
    a = HJ["accessors"][k]; v = HJ["bufferViews"][a["bufferView"]]; st = v.get("byteStride", 12); o = v.get("byteOffset", 0) + a.get("byteOffset", 0); return np.stack([np.frombuffer(HB, "f4", 3, o + i * st) for i in range(a["count"])])
hero_eye = acc(HJ["meshes"][1]["primitives"][0]["attributes"]["POSITION"]).mean(0); hero_top = acc(HJ["meshes"][2]["primitives"][0]["attributes"]["POSITION"]).max(0)
mj = lambda q: joint(V, SK["bones"][q]["head"])
def arc(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def frame(f, s): f = unit(f); u = unit(np.cross(s, f)); return np.stack([f, u, np.cross(f, u)], 1)
JM, JR, R = {}, {}, {}  # αρθρώσεις στη στάση του σώματος, στη στάση του σκελετού, στροφή από τη δεύτερη στην πρώτη
I3 = np.eye(3)
def put(q, m, r=None, rot=I3): JM[q], JR[q], R[q] = np.array(m, float), np.array(m if r is None else r, float), rot
eye = (mj("eye.L") + mj("eye.R")) / 2
hs = (V[:, 1][[c[0] for f, g in zip(BASE[2], BASE[3]) if g == "body" for c in f]].max() - eye[1]) / (hero_top[1] - hero_eye[1])
print("κλίμακα κεφαλιού", hs)
th = mj("upperleg01.L"); pel = [0, th[1] - .012 * S, th[2] - .004]; put("root", [0, 0, 0]); put("pelvis", pel)
neck = (mj("neck01") + mj("neck02")) / 2
line = np.array([mj(q) for q in ("root", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02")])
for q in ("spine_01", "spine_02", "spine_03"):
    f = (HP[q][1] - HP["pelvis"][1]) / (HP["neck_01"][1] - HP["pelvis"][1]); y = pel[1] + f * (neck[1] - pel[1]); put(q, [0, y, np.interp(y, line[:, 1], line[:, 2])])
put("neck_01", neck); put("Head", [0, eye[1] - (hero_eye[1] - HP["Head"][1]) * hs, neck[2] + .02])
FING = {"thumb": 1, "index": 2, "middle": 3, "ring": 4, "pinky": 5}
MAP = {}
for s, M in (("_l", ".L"), ("_r", ".R")):
    put("clavicle" + s, mj("clavicle" + M)); put("upperarm" + s, mj("upperarm01" + M))
    chain = [("upperarm" + s, "lowerarm" + s, mj("lowerarm01" + M)), ("lowerarm" + s, "hand" + s, mj("wrist" + M))]
    for p, c, m in chain:
        dh, dm = HP[c] - HP[p], m - JM[p]; R[p] = arc(dh, dm); put(c, m, JR[p] + unit(dh) * np.linalg.norm(dm))
    tip = lambda k, i: mj("finger%d-%d%s" % (k, i, M)) if i < 4 else joint(V, SK["bones"]["finger%d-3%s" % (k, M)]["tail"])
    h = "hand" + s; R[h] = frame(tip(3, 1) - JM[h], tip(2, 1) - tip(5, 1)) @ frame(HP["middle_01" + s] - HP[h], HP["index_01" + s] - HP["pinky_01" + s]).T
    for f, k in FING.items():
        r = JR[h] + R[h].T @ (tip(k, 1) - JM[h]); rot = R[h]
        for i in range(1, 5):
            q = "%s_0%d%s%s" % (f, i, "_leaf" if i == 4 else "", s); put(q, tip(k, i), r, rot)
            if i < 4:
                nq = "%s_0%d%s%s" % (f, i + 1, "_leaf" if i == 3 else "", s); dh = HP[nq] - HP[q]; dm = tip(k, i + 1) - tip(k, i)
                rot = R[q] = arc(rot @ dh, dm) @ rot; r = JR[q] + unit(dh) * np.linalg.norm(dm)
                MAP["finger%d-%d%s" % (k, i, M)] = q
    put("thigh" + s, mj("upperleg01" + M)); ball = (mj("toe2-1" + M) + mj("toe3-1" + M)) / 2
    leaf = joint(V, SK["bones"]["toe2-3" + M]["tail"]); leaf[1] = ball[1]
    for p, c, m in (("thigh", "calf", mj("lowerleg01" + M)), ("calf", "foot", mj("foot" + M)), ("foot", "ball", ball), ("ball", "ball_leaf", leaf)):
        p += s; c += s; dh, dm = HP[c] - HP[p], m - JM[p]; R[p] = arc(dh, dm); put(c, m, JR[p] + unit(dh) * np.linalg.norm(dm)); R[c] = R[p]
    for m, q in {"clavicle": "clavicle", "shoulder01": "clavicle", "upperarm01": "upperarm", "upperarm02": "upperarm", "lowerarm01": "lowerarm", "lowerarm02": "lowerarm", "wrist": "hand", "upperleg01": "thigh", "upperleg02": "thigh", "lowerleg01": "calf", "lowerleg02": "calf", "foot": "foot"}.items(): MAP[m + M] = q + s
    for k in "1234": MAP["metacarpal" + k + M] = h
    for k in SK["bones"]:
        if k.startswith("toe") and k.endswith(M): MAP[k] = "ball" + s
    MAP["breast" + M] = "spine_03"; MAP["pelvis" + M] = "pelvis"
MAP.update(root="pelvis", spine05="pelvis", spine04="spine_01", spine03="spine_02", spine02="spine_03", spine01="spine_03", neck01="neck_01", neck02="neck_01", neck03="neck_01")
W = np.zeros((len(V), len(NAMES)))
for m, L in WT.items():
    q = MAP.get(m, "Head"); L = np.array(L); np.add.at(W[:, ID[q]], L[:, 0].astype(int), L[:, 1])
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
RR = np.array([R[q] for q in NAMES]); Jm = np.array([JM[q] for q in NAMES]); Jr = np.array([JR[q] for q in NAMES])
def rest(P, N, w):
    """από τη στάση του σώματος στη στάση του σκελετού: το αντίστροφο του παιξίματος, άρα στο παιχνίδι βγαίνει ακριβώς το αρχικό σχήμα"""
    A = np.einsum("vb,bij->vij", w, RR); t = np.einsum("vb,bi->vi", w, Jm - np.einsum("bij,bj->bi", RR, Jr)); Ai = np.linalg.inv(A)
    p = np.einsum("vij,vj->vi", Ai, P - t); q = np.einsum("vji,vj->vi", A, N); return p, q / np.linalg.norm(q, axis=1, keepdims=True)
def top4(w):
    i = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, i, 1); return i, x / x.sum(1, keepdims=True)
# ---------------------------------------------------------------- σώμα: νησίδες, ελάφρυνση
T = BASE[1]; F = [f for f, q in zip(BASE[2], BASE[3]) if q == "body"]
CUT = .05 if MAN else .285 # χαμηλότερα το πόδι έρχεται από το παλιό σώμα (μέσα στις μπότες, δεν φαίνεται ποτέ)· εκεί ράβονται σωστά οι μπότες
LEGY = lambda f: np.mean([V[c[0]][1] for c in f]) - (mj("foot.L")[1] - .072)
def isl(f):
    if LEGY(f) < CUT and abs(V[f[0][0]][0]) < .35 and V[f[0][0]][1] < 0: return "drop"
    u = np.mean([T[c[1]] for c in f], 0)
    if u[0] > .755 and u[1] < .145: return "drop"
    if u[0] < .16 and .54 < u[1] < .64: return "drop"
    if u[0] > .63 and u[1] > .14 and (u[0] > .76 or u[1] < .83) and V[f[0][0]][1] > .55 * S: return "head"
    return "hand" if u[0] > .355 and u[1] < .21 and abs(V[f[0][0]][0]) > .3 else "foot" if u[1] < .175 and V[f[0][0]][1] < -.7 * S else "body"
IS = [isl(f) for f in F]; print({k: IS.count(k) for k in set(IS)})
# νέος χάρτης: το κεφάλι παίρνει τη μισή εικόνα. ορθογώνια (u0, u1, από κάτω v0, v1) ➜ θέση στον άτλαντα (πάνω-αριστερά, 0..1)
SRC = dict(head=(.638, .992, .148, .826), hand=(.355, .77, .0, .205), body=(0, .762, .12, .985))
DST = dict(head=(0, 0, .53, 1), hand=(.54, 0, .46, .235), body=(.54, .245, .46, .56))
SPOT = dict(coat=(.6, .9), pants=(.77, .9), shoe=(.93, .9))
def at(k, uv): a, b2, c, d = SRC[k]; x, y, w, h = DST[k]; return np.stack([x + (uv[:, 0] - a) / (b2 - a) * w, y + (d - uv[:, 1]) / (d - c) * h], 1)
wrist = {}
arm = W[:, [ID["lowerarm_l"], ID["lowerarm_r"]]].sum(1)
def tk(v):  # θέση στον πήχη: 0 αγκώνας, 1 καρπός
    s = "_l" if V[v][0] > 0 else "_r"; a, b2 = JM["lowerarm" + s], JM["hand" + s]; return (V[v] - a) @ (b2 - a) / ((b2 - a) @ (b2 - a))
CH = neck[1] - .055
def bare(f, k):
    if k in ("head", "hand"): return True
    if k == "foot": return False
    v = [c[0] for c in f]
    return min(tk(x) for x in v) > .8 and max(arm[x] for x in v) > .3 or min(V[x][1] for x in v) > CH and max(abs(V[x][0]) for x in v) < .11
me = bpy.data.meshes.new("b"); FF = [(f, k) for f, k in zip(F, IS) if k != "drop"]
used = sorted({c[0] for f, _ in FF for c in f}); new = {v: i for i, v in enumerate(used)}
me.from_pydata([tuple(V[v]) for v in used], [], [[new[c[0]] for c in f] for f, _ in FF]); uvl = me.uv_layers.new(name="u"); li = 0
keep = np.zeros(len(used))
for f, k in FF:
    B = bare(f, k)
    q = at({"hand": "hand", "head": "head"}.get(k, "body"), np.array([T[c[1]] for c in f])) if B else np.array([SPOT["shoe" if k == "foot" else "coat" if np.mean([V[c[0]][1] for c in f]) > pel[1] + .08 else "pants"]] * len(f))
    for c, u in zip(f, q):
        uvl.data[li].uv = u; li += 1
        keep[new[c[0]]] = max(keep[new[c[0]]], {"head": 0, "hand": 1, "foot": 1, "body": 0}[k]) if k != "head" else 0
for i, v in enumerate(used):
    if abs(abs(V[v][0]) - (.10 if MAN else .065)) < .06 and .19 + YB < V[v][1] < .37 + YB and V[v][2] > .05: keep[i] = 1  # πυκνό πλέγμα που το πουλόβερ δεν χρειάζεται
o = bpy.data.objects.new("b", me); bpy.context.scene.collection.objects.link(o); g = o.vertex_groups.new(name="k")
for i, x in enumerate(keep): g.add([i], float(x), "REPLACE")
bpy.context.view_layer.objects.active = o
m = o.modifiers.new("t", "TRIANGULATE"); m = o.modifiers.new("d", "DECIMATE"); m.ratio = .80; m.vertex_group = "k"; m.vertex_group_factor = 10; m.use_symmetry = True; m.symmetry_axis = "X"
m = o.modifiers.new("t2", "TRIANGULATE")
d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.array([v.co[:] for v in d.vertices]); u = d.uv_layers[0].data
C, vi, vu, tri = {}, [], [], []
for f in d.polygons:
    t = []
    for l in f.loop_indices:
        v = d.loops[l].vertex_index; q = tuple(np.round(u[l].uv[:], 5))
        if (v, q) not in C: C[(v, q)] = len(vi); vi.append(v); vu.append(q)
        t.append(C[(v, q)])
    tri.append(t)
vi, vu, tri = np.array(vi), np.array(vu), np.array(tri); print("τρίγωνα", len(tri), "κορυφές", len(vi))
NV = normals(V, BASE[2][:len([1 for g in BASE[3] if g == "body"])] if BASE[3][0] == "body" else F)
bodyv = np.array(sorted({c[0] for f in F for c in f})); KT = cKDTree(V[bodyv])
def near(P, k=4, p=2):
    d, i = KT.query(P, k=k); w = 1 / (d + 1e-6) ** p; w /= w.sum(1, keepdims=True); return bodyv[i], w
def weights(P): i, w = near(P); return np.einsum("vk,vkb->vb", w, W[i])
def cut4(w): i, x = top4(w); r = np.zeros_like(w); np.put_along_axis(r, i, x, 1); return r
bw = cut4(weights(P)); i4, w4 = near(P); bn = np.einsum("vk,vkj->vj", w4, NV[i4]); bn /= np.linalg.norm(bn, axis=1, keepdims=True)
RP, RN = rest(P, bn, bw); FLOOR = rest(V[bodyv], NV[bodyv], cut4(W[bodyv]))[0][:, 1].min(); print("πάτωμα", FLOOR, "ύψος", RP[:, 1].max() - FLOOR)
UP = np.array([0, -FLOOR, 0])
# ---------------------------------------------------------------- σκελετός μέσα στο αρχείο
def rig(g):
    ns = json.loads(json.dumps(HJ["nodes"][:65])); w2 = {}
    pos = {q: JR[q] + UP for q in NAMES}; pos["root"] = np.zeros(3)
    for q in ns:
        n = q["name"]
        if n not in pos: print("χωρίς άρθρωση", n); continue
        p = PAR.get(n)
        q["translation"] = [float(x) for x in (HW[p][:3, :3].T @ (pos[n] - pos[p]) if p in pos else pos[n])]
    ib = []
    for n in NAMES: M = np.eye(4); M[:3, :3] = HW[n][:3, :3]; M[:3, 3] = pos[n]; ib.append(np.linalg.inv(M).T.ravel())
    g.j["nodes"] = ns; k = g.acc(np.array(ib, "f4"), "MAT4", None); g.j["skins"] = [dict(name="Armature", inverseBindMatrices=k, joints=sk["joints"])]
def wrap(g, ms):
    ids = []
    for m in ms: g.j["nodes"].append(dict(name=g.j["meshes"][m]["name"], mesh=m, skin=0)); ids.append(len(g.j["nodes"]) - 1)
    g.j["nodes"].append(dict(name="Armature", children=ids + [64])); g.j["scenes"] = [dict(name="Scene", nodes=[len(g.j["nodes"]) - 1])]
# ---------------------------------------------------------------- εικόνα δέρματος
N = 1536; src = Image.open(P_ + "sys/skins/%s.png" % ("young_caucasian_male2/young_lightskinned_male_diffuse2" if MAN else "young_caucasian_female2/young_lightskinned_female_diffuse2")).convert("RGB") if (P_ := "mh/pk/") else 0
K = src.size[0]; atl = np.full((N, N, 3), 0, "f4"); base = np.array([198, 148, 118], "f4")
for k in SRC:
    a0, b0, c0, d0 = SRC[k]; x, y, w, h = [int(round(q * N)) for q in DST[k]]; p = src.crop((int(a0 * K), int((1 - d0) * K), int(b0 * K), int((1 - c0) * K)))
    if k == "body": p = p.filter(ImageFilter.GaussianBlur(28))
    atl[y:y + h, x:x + w] = np.asarray(p.resize((w, h), Image.LANCZOS), "f4")
hx, hy = int(DST["head"][2] * N), N; head = atl[:hy, :hx].copy()
# θέση στον χώρο για κάθε σημείο της εικόνας του κεφαλιού: έτσι βάφεται σαν πραγματικό πρόσωπο
hf = [f for f, k in zip(F, IS) if k == "head"]; hc = {c for f in hf for c in f}; hc = np.array(sorted(hc)); huv = at("head", T[hc[:, 1]]) * N
gy, gx = np.mgrid[0:hy:2, 0:hx:2]; POS = LinearNDInterpolator(huv, V[hc[:, 0]])(gx + .5, gy + .5); POS = np.nan_to_num(POS, nan=9.0); POS = cv2.resize(POS.astype("f4"), (hx, hy))
EY = {1: mj("eye.L"), -1: mj("eye.R")}; X, Y, Z = POS[..., 0], POS[..., 1], POS[..., 2]; front = sm(.02, .07, Z - neck[2])
def blob(c, r): return np.exp(-(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2)) * front
lin = lambda c, m, col, mul=True: c * (1 - m[..., None]) + (c * np.array(col, "f4") if mul else np.array(col, "f4")) * m[..., None]
lab = cv2.cvtColor((head / 255).astype("f4"), cv2.COLOR_RGB2LAB)
mouth = joint(V, "mouth____head") if "mouth____head" in SK["joints"] else V[[5]].mean(0)
lipv = np.array([v for v in bodyv if abs(V[v][0]) < .03 * S]);
np.save("out/pos.npy", POS)
exec(open("paint_man.py" if MAN else "paint.py").read())
atl[:hy, :hx] = head
# έξω από τις νησίδες: ουδέτερο. κηλίδες για ό,τι σκεπάζουν ρούχα
yy = int(.82 * N); atl[yy:, int(.535 * N):] = 205
Image.fromarray(np.clip(atl, 0, 255).astype("u1")).save("out/body.jpg", quality=93, subsampling=0)
MK = np.zeros((256, 256), "u1"); y = int(.83 * 256); MK[y:, int(.545 * 256):int(.69 * 256)] = 85; MK[y:, int(.69 * 256):int(.85 * 256)] = 170; MK[y:, int(.85 * 256):] = 255; Image.fromarray(MK).save(OUT + "/%s_mask.png" % NAME)
# ---------------------------------------------------------------- αρχείο σώματος
def proxy(path): v, t, f = clo("mh/pk/" + path, V / S * 10); return v * S / 10, t, f
def head_only(p): w = np.zeros((len(p), len(NAMES))); w[:, ID["Head"]] = 1; return w
def add(g, name, p, nrm, uv, tri, mat, w):
    p, nrm = rest(p, nrm, w); i, x = top4(w); return g.mesh(name, p + UP, nrm, uv, tri, mat, i, x)
def parts(L):
    Ps, Ns, Us, Ts, n0 = [], [], [], [], 0
    for path, (ox, oy, sx, sy) in L:
        v, t, f = proxy(path); s, uv, tr = corners(v, t, f); Ps.append(v[s]); Ns.append(normals(v, f)[s]); Us.append(np.stack([ox + uv[:, 0] * sx, oy + (1 - uv[:, 1]) * sy], 1)); Ts.append(tr + n0); n0 += len(s)
    return [np.concatenate(q) for q in (Ps, Ns, Us, Ts)]
# φρύδια και βλεφαρίδες σε μία εικόνα
BR, LA = ("eyebrow009", "eyelashes01") if MAN else ("eyebrow010", "eyelashes02")
c = Image.new("RGBA", (1024, 512))
for i, q in enumerate(("sys/eyebrows/%s/%s.png" % (BR, BR), "sys/eyelashes/%s/%s.png" % (LA, LA))):
    a = np.asarray(Image.open("mh/pk/" + q).convert("RGBA").resize((512, 512), Image.LANCZOS)).copy(); a[..., :3] = ([70, 64, 60] if MAN else [135, 125, 118]) if i == 0 else [38, 34, 34]; a[..., 3] = np.clip(a[..., 3] * ((1.25 if MAN else .72) if i == 0 else (.7 if MAN else 1.0)), 0, 255); c.paste(Image.fromarray(a), (i * 512, 0))
c.save("out/brow.png")
Image.open("mh/pk/sys/eyes/materials/brownlight_eye.png").convert("RGB").resize((512, 512), Image.LANCZOS).point(lambda v: int(v * (.74 if MAN else .92))).save("out/eye.jpg", quality=92)
g = Glb(); rig(g)
mb = g.mat("MI_Hair_F", doubleSided=True, alphaMode="BLEND", pbrMetallicRoughness=dict(roughnessFactor=.8, metallicFactor=0, baseColorTexture=g.tex("out/brow.png", "T_Brow")))
mey = g.mat("MI_Eyes", pbrMetallicRoughness=dict(roughnessFactor=.18, metallicFactor=0, baseColorTexture=g.tex("out/eye.jpg", "T_Eye")))
msk = g.mat("MI_Superhero_Female", pbrMetallicRoughness=dict(roughnessFactor=.58, metallicFactor=0, baseColorTexture=g.tex("out/body.jpg", "T_Body")))
p, q, u, t = parts([("sys/eyebrows/%s/%s.mhclo" % (BR, BR), (0, 0, .5, 1)), ("sys/eyelashes/%s/%s.mhclo" % (LA, LA), (.5, 0, .5, 1))]); m1 = add(g, "Eyebrows", p, q, u, t, mb, head_only(p)); print("φρύδια", len(t))
p, q, u, t = parts([("sys/eyes/low-poly/low-poly.mhclo", (0, 0, 1, 1))]); m2 = add(g, "Eyes", p, q, u, t, mey, head_only(p)); print("μάτια", len(t))
# ψηλή μπότα: δαχτυλίδια από το γόνατο ως τη μύτη. (μπροστά z y, πίσω z y, μισό πλάτος), z από τον αστράγαλο
from scipy.interpolate import PchipInterpolator
RING = np.array([[.053, .405, -.066, .405, .057], [.052, .34, -.068, .34, .056], [.046, .265, -.060, .265, .049], [.041, .195, -.048, .195, .041], [.043, .145, -.043, .132, .037], [.052, .117, -.047, .085, .0355],
 [.064, .101, -.052, .046, .035], [.079, .088, -.051, .010, .0345], [.096, .077, -.012, .003, .034], [.118, .065, .045, .009, .035], [.141, .053, .094, .003, .0405], [.166, .042, .134, -.004, .0425], [.189, .033, .170, -.004, .037], [.206, .025, .196, -.002, .027], [.2145, .016, .2125, .004, .013]])
RING[:, 4] *= .97
if MAN: # χαμηλή, γερή μπότα
    RING = RING[3:]; RING[:, [0, 2]] *= (JR["ball_l"][2] - JR["foot_l"][2]) / .122 * 1.02; RING[:, 4] *= 1.17; RING[:4, 0] += .006; RING[:4, 2] -= .006; RING[4:, 1] *= 1.12
rs = PchipInterpolator(np.arange(len(RING)), RING)(np.linspace(0, len(RING) - 1, 34)); m = 24
fp, ow_, ot = [], [], []
for sd, s_ in ((1, "_l"), (-1, "_r")):
    b0 = len(fp); an = JR["foot_l"]; to = math.radians(5)
    for r in rs:
        A, B = np.array([r[1], r[0]]), np.array([r[3], r[2]]); ce, ha = (A + B) / 2, (B - A) / 2
        for k in range(m):
            th_ = 2 * np.pi * k / m; co, si = np.cos(th_), np.sin(th_); pw = 2 / (2 + 1.4 * max(0, co) * sm(.12, .03, B[0])); co_, si_ = np.sign(co) * abs(co) ** pw, np.sign(si) * abs(si) ** pw
            y, z = ce + ha * co_; x = r[4] * si_; z += float(np.interp(y, [.13, .53], [0, JR['calf_l'][2] - an[2]])); X_ = x * np.cos(to) + max(z, 0) * np.sin(to) * 1.0; fp.append([sd * (an[0] + X_), y, an[2] + z])
            wf = float(sm(.155, .075, y)); wb = float(sm(.095, .15, z)) * wf; q = np.zeros(len(NAMES)); q[ID["calf" + s_]] = 1 - wf; q[ID["foot" + s_]] = wf - wb; q[ID["ball" + s_]] = wb; ow_.append(q)
    fp.append([sd * (an[0] + .216 * np.sin(to)), .009, an[2] + .2165]); q = np.zeros(len(NAMES)); q[ID["ball" + s_]] = 1; ow_.append(q)
    T_ = []
    for i in range(len(rs) - 1):
        for k in range(m): a_, b_, c_, d_ = i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k; T_ += [[a_, b_, c_], [a_, c_, d_]]
    for k in range(m): T_.append([(len(rs) - 1) * m + k, (len(rs) - 1) * m + (k + 1) % m, len(rs) * m])
    T_ = np.array(T_) + b0; p3 = np.array(fp)[T_]; ctr_ = np.array(fp[b0:b0 + m]).mean(0); q0 = np.cross(p3[0][1] - p3[0][0], p3[0][2] - p3[0][0])
    if q0 @ (p3[0].mean(0) - ctr_) < 0: T_ = T_[:, ::-1]
    ot.append(T_)
fp = np.array(fp); ot = np.vstack(ot); oj, ow = top4(np.array(ow_)); ku = np.arange(len(fp)); re = ku; on_ = normals(fp, [[(a, 0) for a in t] for t in ot])
i, x = top4(bw); n0 = len(vi)
m3 = g.mesh("Superhero_Female", np.vstack([RP[vi] + UP, fp]), np.vstack([RN[vi], on_[ku]]), np.vstack([vu, np.tile(SPOT["shoe"], (len(ku), 1))]), np.vstack([tri, re[ot] + n0]), msk, np.vstack([i[vi], oj[ku]]), np.vstack([x[vi], ow[ku]])); print("σύνολο τρίγωνα", len(tri) + len(ot))
wrap(g, [m1, m2, m3]); g.save(OUT + "/%s.glb" % NAME)
exec(open("hair_man.py" if MAN else "hair.py").read())
print({q: (JR[q] + UP).round(3).tolist() for q in ("pelvis", "spine_03", "neck_01", "Head", "upperarm_l", "lowerarm_l", "hand_l", "thigh_l", "calf_l", "foot_l", "ball_l")})
print("ΜΑΤΙΑ", hero_eye, (eye), "πάτωμα", FLOOR)
