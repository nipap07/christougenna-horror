#!/usr/bin/env python3
"""Υφές έτοιμες για την κάρτα γραφικών: ASTC, με όλα τα μικρότερα μεγέθη (mipmaps) μέσα.

  python3 tools/pack-gpu.py <astcenc> <εικόνα ή μοντέλο.glb#αριθμός εικόνας> <έξοδος.astx.gz> [--block 6x6] [--flip]

astcenc: https://github.com/ARM-software/astc-encoder (Apache-2.0), χτισμένο εδώ από τον κώδικά του, έκδοση 5.7.1.
--flip: για όσες εικόνες δεν βγαίνουν από glTF (το WebGL τις θέλει ανάποδα και μια συμπιεσμένη υφή δεν γυρίζει μετά).
Τα μικρότερα μεγέθη βγαίνουν με μέσο όρο 2×2, ακριβώς όπως τα έβγαζε η κάρτα γραφικών: ίδια εικόνα από μακριά.

Μορφή: "AFTX", πλάτος μπλοκ, ύψος μπλοκ, πόσα μεγέθη, 0, πλάτος (u32), ύψος (u32), και μετά τα μπλοκ από το μεγάλο στο μικρό.
Διαβάζεται από το js/01d-gputex.js.
"""
import gzip, io, json, os, struct, subprocess, sys, tempfile
import numpy as np
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith("--")]
enc, src, out = args[:3]
block = sys.argv[sys.argv.index("--block") + 1] if "--block" in sys.argv else "6x6"
bx, by = map(int, block.split("x"))
if "#" in src:
    f, i = src.split("#")
    b = open(f, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20 : 20 + n])
    v = j["bufferViews"][j["images"][int(i)]["bufferView"]]
    im = Image.open(io.BytesIO(b[28 + n :][v.get("byteOffset", 0) :][: v["byteLength"]]))
else:
    im = Image.open(src)
im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
if "--flip" in sys.argv:
    im = im.transpose(Image.FLIP_TOP_BOTTOM)
a = np.asarray(im, float)
h, w = a.shape[:2]
assert not (w & (w - 1)) and not (h & (h - 1)), "μόνο δυνάμεις του 2"
data, levels = b"", 0
with tempfile.TemporaryDirectory() as d:
    while True:
        Image.fromarray(np.round(a).astype("uint8")).save(d + "/a.png")
        subprocess.run([enc, "-cl", d + "/a.png", d + "/a.astc", block, "-thorough", "-silent"], check=True, stdin=subprocess.DEVNULL)
        data += open(d + "/a.astc", "rb").read()[16:]
        levels += 1
        if a.shape[0] == 1 and a.shape[1] == 1:
            break
        if a.shape[0] > 1:
            a = (a[0::2] + a[1::2]) / 2
        if a.shape[1] > 1:
            a = (a[:, 0::2] + a[:, 1::2]) / 2
os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
raw = b"AFTX" + bytes([bx, by, levels, 0]) + struct.pack("<II", w, h) + data
open(out, "wb").write(gzip.compress(raw, 9, mtime=0))
print(out, w, "x", h, block, "κάρτα", len(data) // 1024, "KB, αρχείο", os.path.getsize(out) // 1024, "KB")
