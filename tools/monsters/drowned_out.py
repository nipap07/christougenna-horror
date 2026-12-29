# Γράφει το drowned.glb: σχήμα, υφές, κόκαλα, κινήσεις (στροφές σε 16 bit) και οι πληροφορίες που διαβάζει το js/02e, js/02g.
from lab import *


def grade(B, G):
    """μετά το ψήσιμο: κρύο φως παντού, λίγο πιο σκούρα τα ρούχα· το πρόσωπο και οι παλάμες μένουν"""
    c = B["col"][..., :3]
    c *= np.array([0.96, 1.0, 1.03], np.float32)
    e = B["orm"][..., 0]
    B["orm"][..., 0] = np.where(e > 0.05, np.minimum(e * 1.45, 0.24), 0)  # οι κόρες πιάνουν το φως, δεν φέγγουν


def write(D, T, info, x):
    B, G, R = D
    NM, PR, W1 = R["names"], R["par"], R["W1"]
    nb = NM.index("jaw")
    grade(B, G)
    pics = pictures(B, 1024)
    from PIL import Image

    Image.fromarray(np.hstack([pics["col"][..., :3], pics["nor"], pics["orm"]])).resize((1536, 512)).save("out/drowned_maps.jpg", quality=88)
    loc = lambda i: np.linalg.inv(W1[PR[i]]) @ W1[i] if PR[i] >= 0 else W1[i]

    def quat(m):
        q = Matrix(m[:3, :3].tolist()).to_quaternion()
        return [round(v, 5) for v in (q.x, q.y, q.z, q.w)]

    pos = lambda m: [round(float(v), 5) for v in m[:3, 3]]
    chains = {}
    for n in NM[nb + 1 :]:
        chains.setdefault(n.rsplit("_", 1)[0], []).append(n)
    fing = {}
    for n in R["poses"]:
        if n.split("_")[0] in FINGERS + ["thumb"]:
            i = NM.index(n)
            m = np.eye(4)
            for ax, d in R["poses"][n]: m = m @ rot(ax, d)
            fing[n] = quat(np.linalg.inv(W1[PR[i]][:3, :3]) @ m[:3, :3] @ W1[i][:3, :3])
    J = {n: W1[i][:3, 3] for i, n in enumerate(NM)}
    ex = dict(
        name="drowned", vis=x["vis"], wide=1, rim=[0.04, 0.075, 0.095], climb=x["climb"], hits=x["hits"], touch=x["touch"], tall=round(2.17 * x["vis"], 2),
        bones={n: pos(loc(i)) for i, n in enumerate(NM[:nb]) if PR[i] >= 0},
        more=[[n, NM[PR[nb + k]], pos(loc(nb + k)), quat(loc(nb + k))] for k, n in enumerate(NM[nb:])],
        chains=[[k, len(v), "".join(c for c in k if not c.isdigit())] for k, v in chains.items()],
        eyes=x["eyes"], skull=[0, 0.125, 0.0, 0.098], fingers=fing, info=info,
        gait=dict(idle="idle", walk="crawl", jog="crawl", pace=x["pace"], max=1.6, run=99),
    )

    def more(js, put):
        nodes, node = js["nodes"], {}
        A = js["accessors"]

        def acc(a, ct, ty, **k):
            A.append(dict(bufferView=put(a.tobytes()), componentType=ct, count=len(a), type=ty, **k))
            return len(A) - 1

        def at(n):
            if n not in node:
                node[n] = len(nodes)
                nodes.append(dict(name=n))
                js["scenes"][0]["nodes"].append(node[n])
            return node[n]

        js["animations"] = []
        n0 = 0
        for c, (ts, Q, P) in T.items():
            tm = np.asarray(ts, "<f4")
            time_ = acc(tm, 5126, "SCALAR", min=[float(tm[0])], max=[float(tm[-1])])
            one = acc(tm[:1], 5126, "SCALAR", min=[0.0], max=[0.0])
            S, C = [], []
            for b, q in Q.items():
                still = np.abs(q - q[0]).max() < 6e-4
                q = q[:1] if still else q
                S.append(dict(input=one if still else time_, output=acc(np.round(q * 32767).astype("<i2"), 5122, "VEC4", normalized=True), interpolation="LINEAR"))
                C.append(dict(sampler=len(S) - 1, target=dict(node=at(b), path="rotation")))
                n0 += len(q)
            S.append(dict(input=time_, output=acc(P.astype("<f4"), 5126, "VEC3"), interpolation="LINEAR"))
            C.append(dict(sampler=len(S) - 1, target=dict(node=at("pelvis"), path="translation")))
            js["animations"].append(dict(name=c, samplers=S, channels=C))
        log("κινήσεις", len(T), "κλειδιά", n0)

    glb("out/drowned.glb", G, pics, ex, qn=86, qc=86, orm=512, more=more)
