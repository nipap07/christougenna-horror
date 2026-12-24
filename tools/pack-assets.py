# Μικραίνει τα βαριά αρχεία χωρίς να αλλάζει τα σχήματα: οι εικόνες μέσα στα .glb γίνονται webp όταν έτσι βγαίνουν μικρότερες,
# και δίπλα σε κάθε .glb γράφεται συμπιεσμένο αντίγραφο (.glb.gz) που κατεβάζει το παιχνίδι.
#   python3 tools/pack-assets.py            (θέλει Pillow)
import glob, gzip, io, json, os, struct
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
def webp(data, normal):
    im = Image.open(io.BytesIO(data)); im.load()
    a = im.mode in ("RGBA", "LA", "P")
    im = im.convert("RGBA" if a else "RGB"); o = io.BytesIO()
    im.save(o, "WEBP", quality=90 if normal else 85, method=6, alpha_quality=95, exact=True); return o.getvalue()
for f in sorted(glob.glob("assets/models/*.glb")):
    b = open(f, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
    V = j["bufferViews"]; img = {i["bufferView"]: i for i in j.get("images", []) if "bufferView" in i}
    nor = {j["textures"][m["normalTexture"]["index"]].get("source") for m in j.get("materials", []) if "normalTexture" in m}
    out = bytearray(); ch = False
    for k, v in enumerate(V):
        d = bin_[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]
        if k in img and img[k]["mimeType"] == "image/jpeg":
            w = webp(d, j["images"].index(img[k]) in nor)
            if len(w) < len(d): d = w; img[k]["mimeType"] = "image/webp"; ch = True
        out += b"\0" * (-len(out) % 4); v["byteOffset"] = len(out); v["byteLength"] = len(d); out += d
    if ch:
        out += b"\0" * (-len(out) % 4); j["buffers"][0]["byteLength"] = len(out)
        for t in j["textures"]:
            s = t.get("source")
            if s is not None and j["images"][s]["mimeType"] == "image/webp":
                t.setdefault("extensions", {})["EXT_texture_webp"] = {"source": s}; del t["source"]
        for q in ("extensionsUsed", "extensionsRequired"):
            if "EXT_texture_webp" not in j.setdefault(q, []): j[q].append("EXT_texture_webp")
        js = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode(); js += b" " * (-len(js) % 4)
        b = struct.pack("<4sIIII", b"glTF", 2, 28 + len(js) + len(out), len(js), 0x4E4F534A) + js + struct.pack("<II", len(out), 0x004E4942) + out
        open(f, "wb").write(b)
    open(f + ".gz", "wb").write(gzip.compress(b, 9, mtime=0))
