# Ο σκελετός του Πνιγμένου για το εργαστήριο: ίδια κόκαλα με όλους, συν σαγόνι και αλυσίδες για μαλλιά, κουρέλια και σχοινί.
import pickle
from lab import *

B0 = pickle.load(open(HERE + "/drowned_base.pkl", "rb"))


class DRig(Rig):
    def __init__(s, chains=()):
        """chains: [(όνομα, γονικό κόκαλο, σημεία στην όρθια στάση)]"""
        s.names, s.par = list(B0["names"]), list(B0["par"])
        J, R = dict(B0["J"]), dict(B0["R"])
        for n, p, pts in chains:
            for i, q in enumerate(pts):
                k = "%s_%d" % (n, i)
                s.par.append(s.names.index(p if i == 0 else "%s_%d" % (n, i - 1)))
                s.names.append(k)
                J[k], R[k] = np.array(q, float), np.eye(3)
        s.ix = {n: i for i, n in enumerate(s.names)}
        W = np.array([np.eye(4)] * len(s.names))
        for i, n in enumerate(s.names):
            W[i, :3, :3], W[i, :3, 3] = R[n], J[n]
        s.W1, s.J = W, J
        s.L1 = []
        for i, n in enumerate(s.names):
            m = W[i] if s.par[i] < 0 else np.linalg.inv(W[s.par[i]]) @ W[i]
            q = Matrix(m[:3, :3].tolist()).to_quaternion()
            s.L1.append((m[:3, 3].copy(), (q.x, q.y, q.z, q.w), np.ones(3)))
        s.prop, s.off = {}, {}
        used = np.unique(np.concatenate([np.array(f) for f in B0["F"]]))
        new = np.full(len(B0["P"]), -1)
        new[used] = np.arange(len(used))
        s.P1 = B0["P"][used]
        s.W = np.concatenate([B0["W"][used], np.zeros((len(used), len(s.names) - B0["W"].shape[1]))], 1)
        s.W /= s.W.sum(1, keepdims=True)
        s.FQ = [tuple(new[i] for i in f) for f in B0["F"]]
        s.UVQ = B0["UV"]
        s.F, s.FUV = [], []
        for f, u in zip(s.FQ, s.UVQ):
            for i in range(2, len(f)):
                s.F.append((f[0], f[i - 1], f[i]))
                s.FUV.append((u[0], u[i - 1], u[i]))
        s.F, s.FUV = np.array(s.F), np.array(s.FUV)
        s.S = np.array([np.eye(4)] * len(s.names))
        s.poses = {}
