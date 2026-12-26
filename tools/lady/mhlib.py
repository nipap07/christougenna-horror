# Διαβάζει το σώμα του MakeHuman (CC0): βασικό πλέγμα, μορφοποιήσεις (targets), εξαρτήματα (mhclo), σκελετό, βάρη.
import json, os, numpy as np
D = "mh/mhrepo/makehuman/data/"
P = "mh/pk/"
def obj(path):
    V, T, F, g, G = [], [], [], None, []
    for l in open(path, errors="ignore"):
        q = l.split()
        if not q: continue
        if q[0] == "v": V.append([float(x) for x in q[1:4]])
        elif q[0] == "vt": T.append([float(x) for x in q[1:3]])
        elif q[0] == "g": g = q[1] if len(q) > 1 else ""
        elif q[0] == "f":
            c = [(p.split("/") + ["", ""])[:2] for p in q[1:]]
            F.append([(int(a) - 1, int(b) - 1 if b else 0) for a, b in c]); G.append(g)
    return np.array(V), np.array(T) if T else np.zeros((1, 2)), F, G
BASE = obj(D + "3dobjs/base.obj")
def target(n):
    I, X = [], []
    for l in open(D + "targets/" + n + ".target"):
        if l[0] == "#" or not l.strip(): continue
        q = l.split(); I.append(int(q[0])); X.append([float(x) for x in q[1:4]])
    return np.array(I, int), np.array(X)
def morph(M):
    V = BASE[0].copy()
    for n, k in M.items():
        for m in ([n, n.replace("/l-", "/r-")] if "/l-" in n else [n]):
            I, X = target(m)
            if len(I): V[I] += X * k
    return V
def clo(path, V):
    """προσαρμόζει ένα εξάρτημα πάνω στο σώμα V"""
    sc, vs, on, off = {}, [], False, None
    for l in open(path, errors="ignore"):
        q = l.split()
        if not q or q[0].startswith("#"): continue
        if q[0] in ("x_scale", "y_scale", "z_scale"): sc[q[0][0]] = (int(q[1]), int(q[2]), float(q[3]))
        elif q[0] == "obj_file": off = q[1]
        elif q[0] == "verts": on = True
        elif on:
            try: x = [float(a) for a in q]
            except ValueError: on = not vs; continue
            vs.append(x)
    s = np.array([abs(V[sc[a][0], i] - V[sc[a][1], i]) / sc[a][2] if a in sc else 1 for i, a in enumerate("xyz")])
    out = []
    for x in vs:
        if len(x) == 1: out.append(V[int(x[0])])
        else:
            a, b, c = map(int, x[:3]); out.append(V[a] * x[3] + V[b] * x[4] + V[c] * x[5] + np.array(x[6:9]) * s)
    o = obj(os.path.join(os.path.dirname(path), off))
    return np.array(out), o[1], o[2]
def corners(V, T, F):
    """πολύγωνα ➜ κορυφές (θέση+uv) και τρίγωνα· γυρίζει και ποια αρχική κορυφή είναι η καθεμία"""
    M, src, uv, tri = {}, [], [], []
    for f in F:
        id = []
        for c in f:
            if c not in M: M[c] = len(src); src.append(c[0]); uv.append(T[c[1]])
            id.append(M[c])
        for i in range(2, len(id)): tri.append([id[0], id[i - 1], id[i]])
    return np.array(src), np.array(uv), np.array(tri)
def normals(V, F):
    N = np.zeros_like(V)
    for f in F:
        i = [c[0] for c in f]
        n = np.cross(V[i[1]] - V[i[0]], V[i[2]] - V[i[0]])
        if len(i) > 3: n = n + np.cross(V[i[2]] - V[i[0]], V[i[3]] - V[i[0]])
        for k in i: N[k] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
SK = json.load(open(D + "rigs/default.mhskel"))
WT = json.load(open(D + "rigs/default_weights.mhw"))["weights"]
def joint(V, n): return V[SK["joints"][n]].mean(0)
