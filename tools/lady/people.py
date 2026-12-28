# Χτίζει το folk.glb: τέσσερις άνθρωποι (folk.py) σε ένα αρχείο, πάνω στον σκελετό των κινήσεων του παιχνιδιού.
#   mkdir -p out && python people.py out          (θέλει ό,τι και το build.py)
# Όλοι έχουν τα ίδια τρίγωνα, τον ίδιο χάρτη υφής και τα ίδια βάρη· ο καθένας φέρνει μόνο θέσεις, κάθετες και την εικόνα του.
import sys, os, json, math
OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
import shape, cv2, bpy, numpy as np
from folk import FOLK; from glb import Glb; from PIL import Image, ImageFilter
from mhlib import *
from mathutils.bvhtree import BVHTree
from scipy.interpolate import LinearNDInterpolator, PchipInterpolator
P_ = "mh/pk/"; SRC_ = open("build.py").read().split("# ---------------------------------------------------------------- σώμα: νησίδες")[0]
def stage(q):
    """σώμα και σκελετός ενός ανθρώπου, με τον κώδικα του build.py αλλά πάντα πάνω στον ίδιο σκελετό"""
    shape.WHO = "man" if q["man"] else "npcw"; shape.BODY = q["body"]; shape.FACE = q["face"]; shape.BIG, shape.NECK = q.get("big", 1.04), .002
    s = SRC_.replace('"old_hero.glb" if MAN else "old_hero_f.glb"', '"old_hero.glb"').replace("S = 1.025 if MAN else 1.042", "S = %g" % q["tall"]); assert "S = %g" % q["tall"] in s
    n = {"__name__": "x"}; a = sys.argv; sys.argv = ["build.py", OUT]; exec(s, n); sys.argv = a; return n
X = {k: stage(q) for k, q in FOLK.items()}; A = X["neos"]
sm = A["sm"]; T = BASE[1]; F = [f for f, q in zip(BASE[2], BASE[3]) if q == "body"]; NAMES = A["NAMES"]; ID = A["ID"]
# ---------------------------------------------------------------- κοινά τρίγωνα: ελάφρυνση πάνω στον νέο
V, JM, W, SKJ = A["V"], A["JM"], A["W"], A["SK"]; S = FOLK["neos"]["tall"]; neck = JM["neck_01"]; eye = A["eye"]
fy = JM["foot_l"][1] - .072
def isl(f):
    if np.mean([V[c[0]][1] for c in f]) - fy < .05 and abs(V[f[0][0]][0]) < .35 and V[f[0][0]][1] < 0: return "drop"
    u = np.mean([T[c[1]] for c in f], 0)
    if u[0] > .755 and u[1] < .145: return "drop"
    if u[0] < .16 and .54 < u[1] < .64 and not (V[f[0][0]][1] > .1 and V[f[0][0]][2] < 0 and abs(V[f[0][0]][0]) < .1): return "drop" # όχι και τρία τρίγωνα της ράχης
    if u[0] > .63 and u[1] > .14 and (u[0] > .76 or u[1] < .83) and V[f[0][0]][1] > .55 * S: return "head"
    return "hand" if u[0] > .355 and u[1] < .21 and abs(V[f[0][0]][0]) > .3 else "foot" if u[1] < .175 and V[f[0][0]][1] < -.7 * S else "body"
IS = [isl(f) for f in F]; print({k: IS.count(k) for k in set(IS)})
SRC = dict(head=(.638, .992, .148, .826), hand=(.355, .77, .0, .205), body=(0, .762, .12, .985))
DST = dict(head=(0, 0, 1, .80), hand=(0, .808, .50, .124), body=(.51, .808, .22, .124)); IW, IH = 512, 1024
SPOT = dict(coat=(.80, .9), pants=(.86, .9), shoe=(.95, .92))
# το πρόσωπο παίρνει πολύ περισσότερα σημεία της εικόνας από το κρανίο: ο χάρτης απλώνεται εκεί
WU = ([0, .30, .42, 1], [0, .13, .22, 1]); WV = ([0, .23, .77, 1], [0, .10, .90, 1])
def at(k, uv):
    a, b, c, d = SRC[k]; x, y, w, h = DST[k]; s, t = (uv[:, 0] - a) / (b - a), (d - uv[:, 1]) / (d - c)
    if k == "head": s, t = np.interp(s, *WU), np.interp(t, *WV)
    return np.stack([x + s * w, y + t * h], 1)
arm = W[:, [ID["lowerarm_l"], ID["lowerarm_r"]]].sum(1)
def tk(v): s = "_l" if V[v][0] > 0 else "_r"; a, b = JM["lowerarm" + s], JM["hand" + s]; return (V[v] - a) @ (b - a) / ((b - a) @ (b - a))
CH = neck[1] - .055
def bare(f, k):
    if k in ("head", "hand"): return True
    if k == "foot": return False
    v = [c[0] for c in f]; return min(tk(x) for x in v) > .8 and max(arm[x] for x in v) > .3 or min(V[x][1] for x in v) > CH and max(abs(V[x][0]) for x in v) < .11
FF = [(f, k) for f, k in zip(F, IS) if k != "drop"]; used = sorted({c[0] for f, _ in FF for c in f}); new = {v: i for i, v in enumerate(used)}
def slim(name, verts, faces, uvs, ratio, keep=None):
    """ελάφρυνση στο Blender ➜ κορυφές, ποια κορυφή/uv έχει η κάθε γωνία, τρίγωνα"""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); ul = me.uv_layers.new(name="u")
    for l, u in zip(ul.data, uvs): l.uv = u
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    o.modifiers.new("t", "TRIANGULATE"); m = o.modifiers.new("d", "DECIMATE"); m.ratio = ratio
    if keep is not None:
        g = o.vertex_groups.new(name="k")
        for i, x in enumerate(keep): g.add([i], float(x), "REPLACE")
        m.vertex_group = "k"; m.vertex_group_factor = 10; m.use_symmetry = True; m.symmetry_axis = "X"
    o.modifiers.new("t2", "TRIANGULATE"); d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.array([v.co[:] for v in d.vertices]); u = d.uv_layers[0].data
    C, vi, vu, tri = {}, [], [], []
    for f in d.polygons:
        t = []
        for l in f.loop_indices:
            v = d.loops[l].vertex_index; q = tuple(np.round(u[l].uv[:], 4))
            if (v, q) not in C: C[(v, q)] = len(vi); vi.append(v); vu.append(q)
            t.append(C[(v, q)])
        if len(set(t)) == 3: tri.append(t)
    return P, np.array(vi), np.array(vu), np.array(tri)
def bind(P, V, faces):
    """κάθε σημείο δεμένο σε ένα τρίγωνο του πυκνού σώματος: έτσι περνά αυτούσιο στα άλλα σώματα"""
    tr = [(f[0], f[i - 1], f[i]) for f in faces for i in range(2, len(f))]; B = BVHTree.FromPolygons([tuple(v) for v in V], tr); I, K = [], []
    for p in P:
        loc, _, k, _ = B.find_nearest(tuple(p)); a, b, c = [V[i] for i in tr[k]]; M = np.stack([b - a, c - a], 1); s, t = np.linalg.lstsq(M, np.array(loc) - a, rcond=None)[0]; w = np.clip([1 - s - t, s, t], 0, 1); I.append(tr[k]); K.append(w / w.sum())
    return np.array(I), np.array(K)
keep = np.zeros(len(used)); uvs = []; face_v = np.zeros(len(V), bool)
for f, k in FF:
    B = bare(f, k); q = at({"hand": "hand", "head": "head"}.get(k, "body"), np.array([T[c[1]] for c in f])) if B else np.array([SPOT["shoe" if k == "foot" else "coat" if np.mean([V[c[0]][1] for c in f]) > JM["pelvis"][1] + .08 else "pants"]] * len(f))
    uvs += list(q)
    for c in f:
        v = V[c[0]]; fr = k == "head" and v[2] > neck[2] + .055 and v[1] > eye[1] - .115 and v[1] < eye[1] + .035 # πρόσωπο: μένει πυκνό
        keep[new[c[0]]] = max(keep[new[c[0]]], 0 if fr else {"head": .75, "hand": .5, "foot": 1, "body": .72}[k])
RATIO = .42
P, vi, vu, tri = slim("b", V[used], [[new[c[0]] for c in f] for f, _ in FF], uvs, RATIO, keep); print("σώμα: τρίγωνα", len(tri), "κορυφές", len(vi))
BF = [[c[0] for c in f] for f, _ in FF]; bi, bk = bind(P, V, BF)
def top4(w): i = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, i, 1); return i, x / x.sum(1, keepdims=True)
def cut4(w): i, x = top4(w); r = np.zeros_like(w); np.put_along_axis(r, i, x, 1); return r
def u8(w): # βάρη σε 8 bit που αθροίζουν ακριβώς 255
    q = np.round(w * 255).astype(int); q[np.arange(len(q)), q.argmax(1)] += 255 - q.sum(1); return q
bw = cut4(np.einsum("vk,vkb->vb", bk, W[bi]))
# ---------------------------------------------------------------- αρχείο: πίνακες σε 8/16 bit, κάθε στήλη χωριστά και ως διαφορά από την προηγούμενη τιμή (συμπιέζεται πολύ καλύτερα)
g = Glb(); J = dict(folk={}, hair={}); CEN, SC = np.array([0, .95, 0]), 1.1
def col(a, typ): # a: (n, k)
    a = np.asarray(a).T.ravel().astype("i8"); d = np.diff(a, prepend=0); v = d.astype(typ); s = {"int8": 5120, "uint8": 5121, "int16": 5122, "uint16": 5123}[str(v.dtype)]
    g.j["accessors"].append(dict(bufferView=g.view(v.tobytes()), componentType=s, count=len(v), type="SCALAR")); return len(g.j["accessors"]) - 1
def geo(p, n): return dict(p=col(np.round((p - CEN) / SC * 32767), "i2"), n=col(np.round(np.nan_to_num(n) * 127), "i1"))
def topo(uv, tri): return dict(uv=col(np.round(np.clip(uv, -.2, 1.2) * 16384), "i2"), ix=col(tri.reshape(-1, 3), "u2"))
J["body"] = topo(vu, tri); i, x = top4(bw); J["body"].update(j=col(i[vi], "u1"), w=col(u8(x)[vi], "u1"))
# ---------------------------------------------------------------- μπότα (κοινά τρίγωνα)
RING = np.array([[.053, .405, -.066, .405, .057], [.052, .34, -.068, .34, .056], [.046, .265, -.060, .265, .049], [.041, .195, -.048, .195, .041], [.043, .145, -.043, .132, .037], [.052, .117, -.047, .085, .0355],
 [.064, .101, -.052, .046, .035], [.079, .088, -.051, .010, .0345], [.096, .077, -.012, .003, .034], [.118, .065, .045, .009, .035], [.141, .053, .094, .003, .0405], [.166, .042, .134, -.004, .0425], [.189, .033, .170, -.004, .037], [.206, .025, .196, -.002, .027], [.2145, .016, .2125, .004, .013]])
def boots(JR, man, m=14, nr=19):
    R = RING.copy(); R[:, 4] *= .97; k = (JR["ball_l"][2] - JR["foot_l"][2]) / .122
    if man: R = R[3:]; R[:, [0, 2]] *= k * 1.02; R[:, 4] *= 1.17; R[:4, 0] += .006; R[:4, 2] -= .006; R[4:, 1] *= 1.12
    rs = PchipInterpolator(np.arange(len(R)), R)(np.linspace(0, len(R) - 1, nr)); fp, ow, ot = [], [], []
    for sd, s_ in ((1, "_l"), (-1, "_r")):
        b0 = len(fp); an = JR["foot_l"]; to = math.radians(5)
        for r in rs:
            a, b = np.array([r[1], r[0]]), np.array([r[3], r[2]]); ce, ha = (a + b) / 2, (b - a) / 2
            for q in range(m):
                th = 2 * np.pi * q / m; co, si = np.cos(th), np.sin(th); pw = 2 / (2 + 1.4 * max(0, co) * sm(.12, .03, b[0])); co, si = np.sign(co) * abs(co) ** pw, np.sign(si) * abs(si) ** pw
                y, z = ce + ha * co; x = r[4] * si; z += float(np.interp(y, [.13, .53], [0, JR["calf_l"][2] - an[2]])); fp.append([sd * (an[0] + x * np.cos(to) + max(z, 0) * np.sin(to)), y, an[2] + z])
                wf = float(sm(.155, .075, y)); wb = float(sm(.095, .15, z)) * wf; w = np.zeros(len(NAMES)); w[ID["calf" + s_]] = 1 - wf; w[ID["foot" + s_]] = wf - wb; w[ID["ball" + s_]] = wb; ow.append(w)
        fp.append([sd * (an[0] + rs[-1][0] * np.sin(to)), .009, an[2] + rs[-1][0] + .002]); w = np.zeros(len(NAMES)); w[ID["ball" + s_]] = 1; ow.append(w); t = []
        for q in range(nr - 1):
            for l in range(m): a, b, c, d = q * m + l, q * m + (l + 1) % m, (q + 1) * m + (l + 1) % m, (q + 1) * m + l; t += [[a, b, c], [a, c, d]]
        for l in range(m): t.append([(nr - 1) * m + l, (nr - 1) * m + (l + 1) % m, nr * m])
        t = np.array(t) + b0; p = np.array(fp)[t][0]
        if np.cross(p[1] - p[0], p[2] - p[0]) @ (p.mean(0) - np.array(fp[b0:b0 + m]).mean(0)) < 0: t = t[:, ::-1]
        ot.append(t)
    fp, ot = np.array(fp), np.vstack(ot); return fp, normals(fp, [[(a, 0) for a in t] for t in ot]), np.array(ow), ot
# ---------------------------------------------------------------- μαλλιά: τρία χτενίσματα
STYLE = dict(short04=(1, ["neos"]), short02=(.42, ["neos", "geros", "stratigos"]), ponytail01=(.42, ["gynaika"]))
def proxy(n, path): v, t, f = clo(P_ + path, n["V"] / n["S"] * 10); return v * n["S"] / 10, t, f
HAIR = {}
for st, (r, who) in STYLE.items():
    v, t, f = proxy(X[who[0]], "sys/hair/%s/%s.mhclo" % (st, st)); fs = [[c[0] for c in q] for q in f]; hu = [(t[c[1]][0], 1 - t[c[1]][1]) for q in f for c in q]
    p, hi, uv, tr = slim(st, v, fs, hu, r); HAIR[st] = (hi, *bind(p, v, fs)); print(st, "τρίγωνα", len(tr), "κορυφές", len(hi))
    n = 512; a = np.asarray(Image.open(P_ + "sys/hair/%s/%s_diffuse.png" % (st, st)).convert("RGBA").resize((n, n), Image.LANCZOS)).astype("f4")
    l = a[..., :3] @ [.3, .59, .11]; al = a[..., 3] > 60; lo = cv2.GaussianBlur(l * al, (0, 0), 18) / np.maximum(cv2.GaussianBlur(al.astype("f4"), (0, 0), 18), 1e-3); sd = max(6, np.abs(l - lo)[al].mean())
    l = np.where(al, np.clip(150 + (l - lo) * 26 / sd, 40, 255), 150); a[..., 0] = a[..., 1] = a[..., 2] = l; Image.fromarray(a.astype("u1")).save("out/h_%s.webp" % st, quality=55, alpha_quality=70, method=6, exact=True)
    J["hair"][st] = dict(topo(uv, tr), tex=g.tex("out/h_%s.webp" % st, "T_" + st)["index"])
# ---------------------------------------------------------------- φρύδια, βλεφαρίδες, μάτια
c = Image.new("RGBA", (768, 256)); BROW = dict(neos="eyebrow001", gynaika="eyebrow001", geros="eyebrow009", stratigos="eyebrow009")
for i, (q, k, rgb) in enumerate((("sys/eyebrows/eyebrow001/eyebrow001.png", 1.7, [96, 90, 86]), ("sys/eyebrows/eyebrow009/eyebrow009.png", 1.3, [150, 145, 140]), ("sys/eyelashes/eyelashes01/eyelashes01.png", .8, [26, 22, 20]))):
    a = np.asarray(Image.open(P_ + q).convert("RGBA").resize((256, 256), Image.LANCZOS)).astype("f4").copy(); a[..., :3] = rgb; a[..., 3] = np.clip(a[..., 3] * k, 0, 255); c.paste(Image.fromarray(a.astype("u1")), (i * 256, 0))
c.save("out/f_brow.webp", quality=70, method=6, exact=True); J["brow"] = g.tex("out/f_brow.webp", "T_Brow")["index"]
Image.open(P_ + "sys/eyes/materials/brownlight_eye.png").convert("RGB").resize((256, 256), Image.LANCZOS).point(lambda v: int(v * .78)).save("out/f_eye.webp", quality=88, method=6); J["eye"] = g.tex("out/f_eye.webp", "T_Eye")["index"]
def parts(n, L):
    Ps, Ns, Us, Ts, n0 = [], [], [], [], 0
    for path, (ox, sx) in L: v, t, f = proxy(n, path); s, uv, tr = corners(v, t, f); Ps.append(v[s]); Ns.append(normals(v, f)[s]); Us.append(np.stack([ox + uv[:, 0] * sx, 1 - uv[:, 1]], 1)); Ts.append(tr + n0); n0 += len(s)
    return [np.concatenate(q) for q in (Ps, Ns, Us, Ts)]
# ---------------------------------------------------------------- ο καθένας
exec(open("paint_folk.py").read())
def safe(nn, pp):
    """σε λεπτά μέρη (αυτί) το πλησιέστερο τρίγωνο μπορεί να είναι της πίσω πλευράς: εκεί μετρά η κλίση του ίδιου του ελαφρού πλέγματος"""
    d = normals(pp, [[(vi[k], 0) for k in t] for t in tri]); nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-6); bad = (nn * d).sum(1) < .6; print("κάθετες που διορθώθηκαν", bad.sum()); nn[bad] = d[bad]; return nn
hf = [f for f, k in zip(F, IS) if k == "head"]; hc = np.array(sorted({c for f in hf for c in f}))
for who, n in X.items():
    q = FOLK[who]; V = n["V"]; NV = normals(V, F); rest = n["rest"]; JR = n["JR"]; bodyv = np.array(sorted({c[0] for f in F for c in f}))
    fl = rest(V[bodyv], NV[bodyv], cut4(W[bodyv]))[0][:, 1].min(); UP = np.array([0, -fl, 0]); nn = np.einsum("vk,vkj->vj", bk, NV[bi]); pp = np.einsum("vk,vkj->vj", bk, V[bi]); nn = safe(nn, pp)
    rp, rn = rest(pp, nn, bw); hd = lambda p: (lambda w: (w.__setitem__((slice(None), ID["Head"]), 1), w)[1])(np.zeros((len(p), len(NAMES))))
    D = J["folk"][who] = dict(body=geo(rp[vi] + UP, rn[vi]), man=int(q["man"]))
    bp, bn, bow, bt = boots(JR, q["man"])
    if "boot" not in J: J["boot"] = topo(np.tile(SPOT["shoe"], (len(bp), 1)), bt); print("μπότες", len(bt))
    i, x = top4(bow); D["boot"] = dict(geo(bp, bn), j=col(i, "u1"), w=col(u8(x), "u1"))
    p, nr, u, t = parts(n, [("sys/eyebrows/%s/%s.mhclo" % (BROW[who], BROW[who]), (1 / 3 if BROW[who] == "eyebrow009" else 0, 1 / 3)), ("sys/eyelashes/eyelashes01/eyelashes01.mhclo", (2 / 3, 1 / 3))]); p = p + nr * np.sign(nr[:, 2:]) * [.6, .6, 1.3] * .0011; p, nr = rest(p, nr, hd(p)); D["brow"] = dict(geo(p + UP, nr), **topo(u, t))
    p, nr, u, t = parts(n, [("sys/eyes/low-poly/low-poly.mhclo", (0, 1))]); p, nr = rest(p, nr, hd(p)); D["eyes"] = dict(geo(p + UP, nr), **topo(u, t)); D["eye"] = [float(z) for z in (p + UP).mean(0)]
    D["hs"] = float(n["hs"]); D["hair"] = {}
    for st, (r, L) in STYLE.items():
        if who not in L: continue
        hi, hb, hk = HAIR[st]; v, t, f = proxy(n, "sys/hair/%s/%s.mhclo" % (st, st)); vn = normals(v, f); e = n["eye"]; ro = v - np.array([0, 0, JM["neck_01"][2] + .01]); ro[:, 1] = np.maximum(0, v[:, 1] - e[1]) * 1.1; ro /= np.maximum(np.linalg.norm(ro, axis=1, keepdims=True), 1e-6)
        vn = vn * np.sign((vn * ro).sum(1) + 1e-6)[:, None] * .5 + ro; vn /= np.linalg.norm(vn, axis=1, keepdims=True); p = np.einsum("vk,vkj->vj", hk, v[hb]); nr = np.einsum("vk,vkj->vj", hk, vn[hb]); p, nr = rest(p, nr, hd(p)); D["hair"][st] = geo((p + UP)[hi], nr[hi])
    pos = {b: JR[b] + UP for b in NAMES}; pos["root"] = np.zeros(3); D["J"] = {}
    for b in NAMES:
        pa = n["PAR"].get(b); D["J"][b] = [round(float(z), 5) for z in ((n["HW"][pa][:3, :3].T @ (pos[b] - pos[pa])) if pa in pos else pos[b])]
    D["ball"], D["foot"] = float(pos["ball_l"][1]), float(pos["foot_l"][1]); D["pel"] = float(np.linalg.norm(D["J"]["pelvis"]))
    im = paint(who, n, q); im.save("out/f_%s.webp" % who, quality=90, method=6); D["tex"] = g.tex("out/f_%s.webp" % who, "T_" + who)["index"]
    print(who, "ύψος", round(float((rp[:, 1]).max() - fl), 3), "μάτια", np.round(D["eye"], 3), "κλίμακα κεφαλιού", round(D["hs"], 3), "Head", np.round(pos["Head"], 3))
HJ = A["HJ"]; g.j["nodes"] = json.loads(json.dumps(HJ["nodes"][:65])); g.j["skins"] = [dict(name="Armature", joints=A["sk"]["joints"])]; g.j["nodes"].append(dict(name="Armature", children=[64])); g.j["scenes"] = [dict(name="Scene", nodes=[65], extras=dict(folk=J, names=NAMES, eye0=[0, float(A["hero_eye"][1]), float(A["hero_eye"][2])], c=CEN.tolist(), s=SC))]
del g.j["meshes"]; g.save(OUT + "/folk.glb")
import gzip; print("folk.glb", os.path.getsize(OUT + "/folk.glb"), "gz", len(gzip.compress(open(OUT + "/folk.glb", "rb").read(), 9)), {f: os.path.getsize("out/" + f) for f in sorted(os.listdir("out")) if f.endswith("webp")})
if os.environ.get("DBG"):
    V = X["neos"]["V"]; e = X["neos"]["eye"]; pp = np.einsum("vk,vkj->vj", bk, V[bi])
    m = [t for t in tri if abs(pp[vi[t]][:, 0]).min() > .07 and pp[vi[t]][:, 1].mean() > e[1] - .03 and pp[vi[t]][:, 1].mean() < e[1] + .02]
    dr = [np.mean([V[c[0]] for c in f], 0).round(3).tolist() for f, k in zip(F, IS) if k == "drop" and abs(V[f[0][0]][0]) < .1 and .2 < V[f[0][0]][1] < e[1] and V[f[0][0]][2] < 0]; print("άκρες drop", dr[:10])
    print("αυτί uv", np.array([vu[t].mean(0) for t in m]).round(2)[:40].tolist())
    from collections import Counter
    c = Counter(tuple(sorted((vi[t[i]], vi[t[(i + 1) % 3]]))) for t in tri for i in range(3)); r = {v for k, q in c.items() if q == 1 for v in k}; print("άκρες", [pp[v].round(3).tolist() for v in r if abs(pp[v][0]) < .2 and .2 < pp[v][1] < e[1] and pp[v][2] < .1])
    print("eye0", A["hero_eye"], A["HP"]["Head"], "Head neos", X["neos"]["JM"]["Head"], e)
