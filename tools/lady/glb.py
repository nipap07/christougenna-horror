import json, struct, numpy as np
class Glb:
    def __init__(s): s.b = b""; s.j = dict(asset=dict(version="2.0", generator="Afterlight lady lab"), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)])
    def view(s, d, t=None):
        s.b += b"\0" * (-len(s.b) % 4); v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(d))
        if t: v["target"] = t
        s.b += d; s.j["bufferViews"].append(v); return len(s.j["bufferViews"]) - 1
    def acc(s, a, typ, t=34962):
        a = np.ascontiguousarray(a); c = {"float32": 5126, "uint16": 5123, "uint8": 5121, "uint32": 5125}[str(a.dtype)]
        d = dict(bufferView=s.view(a.tobytes(), t), componentType=c, count=a.size if typ == "SCALAR" else len(a), type=typ)
        if typ == "VEC3": d["min"], d["max"] = a.min(0).tolist(), a.max(0).tolist()
        s.j["accessors"].append(d); return len(s.j["accessors"]) - 1
    def tex(s, path, name):
        s.j["images"].append(dict(name=name, mimeType="image/png" if path.endswith("png") else "image/webp" if path.endswith("webp") else "image/jpeg", bufferView=s.view(open(path, "rb").read())))
        s.j["textures"].append(dict(source=len(s.j["images"]) - 1, sampler=0)); return dict(index=len(s.j["textures"]) - 1)
    def mat(s, name, **k):
        s.j["materials"].append(dict(name=name, **k)); return len(s.j["materials"]) - 1
    def mesh(s, name, p, n, uv, tri, mat, ji=None, jw=None):
        A = dict(POSITION=s.acc(p.astype("f4"), "VEC3"), NORMAL=s.acc(n.astype("f4"), "VEC3"), TEXCOORD_0=s.acc(uv.astype("f4"), "VEC2"))
        if ji is not None: A["JOINTS_0"] = s.acc(ji.astype("u1"), "VEC4"); A["WEIGHTS_0"] = s.acc(jw.astype("f4"), "VEC4")
        s.j["meshes"].append(dict(name=name, primitives=[dict(attributes=A, indices=s.acc(tri.astype("u2").ravel(), "SCALAR", 34963), material=mat)]))
        return len(s.j["meshes"]) - 1
    def save(s, path):
        s.b += b"\0" * (-len(s.b) % 4); s.j["buffers"] = [dict(byteLength=len(s.b))]
        for k in ("materials", "textures", "images"):
            if not s.j[k]: del s.j[k]
        j = json.dumps(s.j, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4)
        open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(s.b)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(s.b), b"BIN\0") + s.b)
