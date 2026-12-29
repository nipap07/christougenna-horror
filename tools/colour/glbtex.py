# Ξαναβάφει την εικόνα ενός έτοιμου .glb χωρίς να αγγίζει το σχήμα του.
# Κάθε σημείο της εικόνας μαθαίνει πού βρίσκεται πάνω στο σώμα: θέση (μέτρα, στάση Τ) και κατεύθυνση. Έτσι ο πίνακας
# χρωμάτων γράφεται σε μέτρα του σώματος («πάνω από τη ζώνη», «πίσω στην πλάτη»), όχι σε σημεία της εικόνας.
import gzip, io, json, struct
import numpy as np, cv2
from PIL import Image

TYPE = {5120: "i1", 5121: "u1", 5122: "i2", 5123: "u2", 5125: "u4", 5126: "f4"}
DIM = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}

class Glb:
    def __init__(s, path):
        b = open(path, "rb").read(); n = struct.unpack("<I", b[12:16])[0]
        s.j = json.loads(b[20:20 + n]); s.bin = b[28 + n:]
        s.V = [s.bin[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in s.j["bufferViews"]]
    def acc(s, i):
        a = s.j["accessors"][i]; v = s.j["bufferViews"][a["bufferView"]]; t = np.dtype(TYPE[a["componentType"]]); d = DIM[a["type"]]
        st = v.get("byteStride", t.itemsize * d); raw = np.frombuffer(s.V[a["bufferView"]], "u1")[a.get("byteOffset", 0):]
        r = np.stack([raw[k * st:k * st + t.itemsize * d] for k in range(a["count"])]) if st != t.itemsize * d else raw[:a["count"] * st].reshape(-1, st)
        x = np.ascontiguousarray(r).view(t).reshape(a["count"], d)
        return np.maximum(x.astype("f4") / np.iinfo(t).max, -1) if a.get("normalized") else x
    def mesh(s, i):
        p = s.j["meshes"][i]["primitives"][0]; A = p["attributes"]
        nd = next(k for k in s.j["nodes"] if k.get("mesh") == i)
        P = s.acc(A["POSITION"]) * np.array(nd.get("scale", [1, 1, 1]), "f4") + np.array(nd.get("translation", [0, 0, 0]), "f4")
        N = s.acc(A["NORMAL"]).astype("f4"); N = N / np.maximum(1e-6, np.linalg.norm(N, axis=1, keepdims=True))
        return P, N, s.acc(A["TEXCOORD_0"]).astype("f4"), s.acc(p["indices"]).reshape(-1, 3).astype("i4")
    def src(s, tex):
        t = s.j["textures"][tex]; return t.get("source", t.get("extensions", {}).get("EXT_texture_webp", {}).get("source"))
    def image(s, tex): return Image.open(io.BytesIO(s.V[s.j["images"][s.src(tex)]["bufferView"]]))
    def put(s, tex, im, q):
        a = s.image(tex)
        if a.mode == "RGBA" and im.mode == "RGB": im = im.copy(); im.putalpha(a.getchannel("A"))   # οι τρύπες (κουρέλια, μαλλιά) είναι στη διαφάνεια
        o = io.BytesIO(); im.save(o, "WEBP", quality=q, method=6, alpha_quality=95, exact=True)
        i = s.j["images"][s.src(tex)]; assert i["mimeType"] == "image/webp"; s.V[i["bufferView"]] = o.getvalue(); return len(o.getvalue())
    def save(s, path):
        out = bytearray()
        for v, d in zip(s.j["bufferViews"], s.V): out += b"\0" * (-len(out) % 4); v["byteOffset"] = len(out); v["byteLength"] = len(d); out += d
        out += b"\0" * (-len(out) % 4); s.j["buffers"][0]["byteLength"] = len(out)
        js = json.dumps(s.j, separators=(",", ":"), ensure_ascii=False).encode(); js += b" " * (-len(js) % 4)
        b = struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(out)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(out), b"BIN\0") + bytes(out)
        open(path, "wb").write(b); open(path + ".gz", "wb").write(gzip.compress(b, 9, mtime=0)); return len(b)

def parts(g, P, tri, uv, table, im):
    """γράφει σε κάθε κορυφή από ποιο υλικό είναι (_PART: x αριθμός υλικού, y μέση φωτεινότητα του υλικού στην εικόνα im).
    table: { αριθμός υλικού: [κομμάτια] }, τα κομμάτια με τον αριθμό που τους δίνει το atlas· ό,τι λείπει παίρνει 0"""
    R = islands(P, tri); of = {i: k for k, L in table.items() for i in L}; n = im.shape[0]; out = np.zeros((len(P), 4), "u1")
    out[:, 0] = [of.get(r, 0) for r in R]; q = np.clip((uv * n).astype(int), 0, n - 1); L = (im[q[:, 1], q[:, 0], :3].astype("f4") / 255) ** 2.2 @ np.array([.3, .59, .11], "f4")
    for k in np.unique(out[:, 0]): out[out[:, 0] == k, 1] = max(4, round(255 * float(np.median(L[out[:, 0] == k])) ** (1 / 2.2)))
    g.V.append(out.tobytes()); g.j["bufferViews"].append(dict(buffer=0, byteOffset=0, byteLength=out.size, byteStride=4, target=34962))
    g.j["accessors"].append(dict(bufferView=len(g.V) - 1, componentType=5121, count=len(P), type="VEC4")); g.j["meshes"][0]["primitives"][0]["attributes"]["_PART"] = len(g.j["accessors"]) - 1

def islands(P, tri):
    key = {}; up = np.arange(len(P))
    def root(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for i, k in enumerate(map(tuple, np.round(P * 5000).astype(int))):
        if k in key: up[root(i)] = root(key[k])
        else: key[k] = i
    for a, b, c in tri: up[root(a)] = root(b); up[root(b)] = root(c)
    return np.array([root(i) for i in range(len(P))])

def atlas(P, N, uv, tri, n):
    """θέση, κατεύθυνση, κομμάτι (συνεκτικό) και μάσκα για κάθε σημείο εικόνας n×n ή (πλάτος, ύψος)"""
    w, h = (n, n) if np.isscalar(n) else n; n = np.array([w, h])
    pos = np.zeros((h, w, 3), "f4"); nor = np.zeros((h, w, 3), "f4"); part = np.full((h, w), -1, "i4"); has = np.zeros((h, w), bool)
    R = islands(P, tri); U = uv * n - .5
    for t in tri:
        q = U[t]; lo = np.maximum(np.floor(q.min(0) - 1).astype(int), 0); hi = np.minimum(np.ceil(q.max(0) + 2).astype(int), n)
        if (hi <= lo).any(): continue
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(d) < 1e-9: continue
        w1 = ((gx - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (gy - q[0, 1])) / d
        w2 = ((q[1, 0] - q[0, 0]) * (gy - q[0, 1]) - (gx - q[0, 0]) * (q[1, 1] - q[0, 1])) / d; w0 = 1 - w1 - w2
        m = (np.minimum(np.minimum(w0, w1), w2) > -.06)
        s = np.s_[lo[1]:hi[1], lo[0]:hi[0]]; m &= ~has[s] | (np.minimum(np.minimum(w0, w1), w2) >= 0)
        W = np.stack([w0, w1, w2], -1)
        pos[s][m] = (W @ P[t])[m]; nor[s][m] = (W @ N[t])[m]; part[s][m] = R[t[0]]; has[s] |= m
    # λίγα σημεία γύρω από κάθε κομμάτι, για να μη φαίνονται ραφές
    from scipy.ndimage import distance_transform_edt
    ds, (iy, ix) = distance_transform_edt(~has, return_indices=True); near = ds < 6
    pos[near], nor[near], part[near] = pos[iy, ix][near], nor[iy, ix][near], part[iy, ix][near]
    nor /= np.maximum(1e-6, np.linalg.norm(nor, axis=-1, keepdims=True))
    return pos, nor, part, near, has

_g = np.random.default_rng(11).random((64, 64, 64), "f4")
def noise(p, f, off=0.0):
    """ομαλός θόρυβος 0..1 πάνω στο σώμα· f: πόσες κηλίδες στο μέτρο (ένας αριθμός ή τρεις)"""
    q = p * np.asarray(f, "f4") + off + 100; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                r = r + _g[(i[..., 0] + a) & 63, (i[..., 1] + b) & 63, (i[..., 2] + c) & 63] * np.abs(1 - a - t[..., 0]) * np.abs(1 - b - t[..., 1]) * np.abs(1 - c - t[..., 2])
    return r
def fbm(p, f, off=0.0): f = np.asarray(f, "f4"); return .55 * noise(p, f, off) + .3 * noise(p, f * 2.1, off + 9) + .15 * noise(p, f * 4.3, off + 21)
def sm(a, b, v): v = np.clip((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v)
def lin(h): c = np.array([(h >> s) & 255 for s in (16, 8, 0)], "f4") / 255; return c ** 2.2
def mix(a, b, k): return a + (b - a) * np.clip(k, 0, 1)[..., None]

class Painter:
    """Μία εικόνα τέρατος και τα πινέλα της. Κάθε υλικό: δύο συγγενικά χρώματα σε αργές κηλίδες, πάνω στο ανάγλυφο φως-σκιά της παλιάς εικόνας"""
    def __init__(s, g, n=1024, mesh=0):
        s.g, s.n = g, n; P, N, uv, tri = s.mesh = g.mesh(mesh); s.pos, s.nor, s.part, s.near, s.has = atlas(P, N, uv, tri, n)
        m = g.j["materials"][0]["pbrMetallicRoughness"]; s.tex = m["baseColorTexture"]["index"]
        im = g.image(s.tex).convert("RGB"); assert im.size[0] == n
        s.a = (np.asarray(im).astype("f4") / 255) ** 2.2; s.L = s.a @ np.array([.3, .59, .11], "f4"); s.out = s.a.copy()
        s.mr = np.asarray(g.image(m["metallicRoughnessTexture"]["index"]).convert("RGB").resize((n, n), Image.BILINEAR)).astype("f4")
        p = s.pos; s.x, s.y, s.z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; s.A, s.B, s.D = fbm(p, 7), fbm(p, 19, 5), fbm(p, 55, 9); s.up = sm(.25, .95, s.nor[..., 1])
        s.red = sm(1.25, 1.7, s.a[..., 0] / np.maximum(1e-4, s.a[..., 1])); s.ids = np.unique(s.part[s.has]); info = {i: (s.part == i) & s.has for i in s.ids}
        s.size = {i: int(m.sum()) for i, m in info.items()}; s.metal = [i for i, m in info.items() if s.mr[m][:, 2].mean() > 80]; s.glow = [i for i, m in info.items() if s.mr[m][:, 0].mean() > 40]
        s.done = set()
    def rest(s, of=None): return [i for i in (of if of is not None else s.ids) if i not in s.done and i not in s.glow]
    def paint(s, ids, base, second, k=.5, gain=1., wear=None, w=0., dust=0., mud=0., keep=0., only=None):
        """base, second: τα δύο χρώματα. wear, w: φαγωμένες ακμές. dust: σκόνη στα οριζόντια. mud: ως ποιο ύψος έχει λάσπη. keep: πόσοι από τους παλιούς κόκκινους λεκέδες μένουν"""
        m = np.isin(s.part, ids); s.done |= set(ids); r = np.clip(s.L / max(1e-5, np.median(s.L[m & s.has])), .15, 5); c = mix(lin(base), lin(second), sm(.35, .68, s.A) * k + sm(.45, .7, s.B) * k * .5)
        c = c * (np.power(r, .8) * gain * (.8 + .4 * s.D))[..., None]
        if wear is not None: c = mix(c, lin(wear) * (.6 + .5 * s.D)[..., None], sm(1.35, 2.8, r * (.75 + .5 * s.B)) * w)
        c = mix(c, lin(0x5d574a), s.up * sm(.4, .7, s.B) * dust)
        if mud: c = mix(c, lin(0x3a2a1a) * (.5 + s.D)[..., None], sm(mud, mud * .35, s.y + (s.B - .5) * .35) * .8)
        if keep: c = mix(c, s.a * .8, s.red * keep)
        if only is not None: m = m & (only > .01); c = mix(s.out, c, only)
        s.out = np.where(m[..., None], c, s.out)
    def tint(s, ids, k, col, mul=False):
        """βάφει (ή πολλαπλασιάζει) όπου το k: μάσκα 0..1"""
        c = np.array(col, "f4") * s.out if mul else lin(col) * (.6 + .6 * s.D)[..., None]
        s.out = np.where(np.isin(s.part, ids)[..., None], mix(s.out, c, k), s.out)
    def finish(s, file, gain=1., q=84):
        o = np.where((s.near & ~np.isin(s.part, s.glow))[..., None], s.out * gain, s.a); print(file, "φως πριν/μετά", s.a[s.has].mean().round(4), o[s.has].mean().round(4), "αβαφα", len(s.rest()))
        s.g.put(s.tex, Image.fromarray((np.clip(o, 0, 1) ** (1 / 2.2) * 255 + .5).astype("u1")), q); s.g.save("assets/models/" + file + ".glb")
