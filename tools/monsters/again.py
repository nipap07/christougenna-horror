# Ξαναγράφει τα .glb από τα φυλαγμένα ψησίματα (out/*.pkl): για αλλαγές στις εικόνες ή στις πληροφορίες, χωρίς νέο ψήσιμο.
import sys, pickle, importlib
from outfit import *
for n in sys.argv[1:]:
    m = importlib.import_module(n)
    B, G, S, poses, prop = pickle.load(open("out/%s.pkl" % n, "rb"))
    if hasattr(m, "grade"):
        m.grade(B, G)
    r = Rig(prop=prop); r.poses = poses
    ex = dict(name=n, prop=prop, stance=m.EXTRA, **m.INFO)
    ex["fingers"] = {k: finger_quat(r, k, R) for k, R in poses.items() if k.split("_")[0] in FINGERS + ["thumb"]}
    glb("out/mon_%s.glb" % n, G, pictures(B, 1024), ex, qn=84, qc=88, orm=512)
