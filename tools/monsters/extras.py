# Αλλάζει μόνο τις πληροφορίες ενός έτοιμου .glb (ύψος, στάση, βάδισμα), χωρίς νέο ψήσιμο: python extras.py demios ...
import sys, struct, json, importlib
for n in sys.argv[1:]:
    m = importlib.import_module(n); f = "out/mon_%s.glb" % n
    b = open(f, "rb").read(); jl = struct.unpack_from("<I", b, 12)[0]; J = json.loads(b[20:20 + jl]); rest = b[20 + jl:]
    e = J["nodes"][0]["extras"]; e.update(m.INFO); e["stance"] = m.EXTRA
    j = json.dumps(J, separators=(",", ":"), ensure_ascii=False).encode(); j += b" " * (-len(j) % 4)
    open(f, "wb").write(struct.pack("<III", 0x46546C67, 2, 20 + len(j) + len(rest)) + struct.pack("<II", len(j), 0x4E4F534A) + j + rest); print(n, e["vis"])
