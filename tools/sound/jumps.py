# Τα απότομα περάσματα από ησυχία σε ήχο, πάνω από 200 Hz.   python3 tools/sound/jumps.py ΦΑΚΕΛΟΣ… [-v]
# Ένταση κάθε 25 ms (παράθυρο 50 ms). Κάτω από −55 dB μετρά σαν −55: τόσο μένει από το δωμάτιο γύρω από το κινητό.
# Απότομο = ανεβαίνει πάνω από 15 dB μέσα σε 0,25 δευτ., φτάνει πάνω από −38 dB, και ένα ολόκληρο δευτερόλεπτο πριν ήταν 15 dB πιο κάτω.
# «Όλα» είναι και όσα έρχονται πάνω σε άλλον ήχο (παλμός του κυνηγητού, βήματα).
import sys, os, json, re
import numpy as np
from scipy.signal import butter, sosfilt
SR, HOP, WIN = 22050, 551, 1102
HPF = butter(6, 200, "high", fs=SR, output="sos")
PLACES = ["yard", "house", "west", "workshop", "prison", "factory", "lapland", "iceland", "greenland"]

def level(x):
    y = sosfilt(HPF, x, axis=0)
    e = np.concatenate([[0], np.cumsum((y ** 2).mean(1))])
    a = np.arange(0, len(y) - WIN, HOP)
    return np.maximum(10 * np.log10((e[a + WIN] - e[a]) / WIN + 1e-12), -55)

def jumps(L, rise=15, top=-38, back=40):
    """(σε ποιο δευτερόλεπτο, πόσα dB ανέβηκε, ως πού, από ησυχία;)"""
    out, i, n = [], 0, len(L)
    while i < n - 10:
        p = L[i + 1 : i + 11].max()
        if p - L[i] > rise and p > top:
            # από πού ακριβώς ξεκινά η άνοδος
            j = i + int(np.argmax(L[i + 1 : i + 11] > L[i] + 6))
            k = i + 1 + int(np.argmax(L[i + 1 : i + 11]))
            before = L[max(0, j - back) : j + 1].max()
            out.append((j * HOP / SR + WIN / SR, p - L[i], p, p - before > rise))
            i = k + 8
        else:
            i += 1
    return out

# Τι σημαίνει ο κάθε ήχος. Πρώτο που ταιριάζει. S: μεγάλο χτύπημα, W: προειδοποίηση ή χτύπημα πάνω του, C: κυνηγητό, D: Θάνατος, P: δική του πράξη, A: όλα τα άλλα
CLASS = json.load(open(os.path.join(os.path.dirname(__file__), "classes.json"))) if os.path.exists(os.path.join(os.path.dirname(__file__), "classes.json")) else []

def tag(n):
    return (n.get("who") or "?") + " " + (n.get("cls") or "") + " " + (n.get("name") or n["type"] + ("%d" % n["freq"] if n.get("freq") else ""))

def cls(s):
    return next((c for c, r in CLASS if re.search(r, s)), "A")

def place(d, k):
    j = json.load(open(f"{d}/{k}.json")); t0 = j["t0"]
    x = np.fromfile(f"{d}/{k}.f32", "<f4").reshape(-1, 2)[int(t0 * SR):]
    S = sorted((n["t0"] - t0, tag(n)) for n in j["N"] if n.get("t0") is not None)
    R = []
    for t, r, p, q in jumps(level(x)):
        near = [s for u, s in S if t - 0.12 <= u <= t + 0.25] or [s for u, s in S if t - 1.6 <= u <= t][-2:]
        R.append((t, r, p, q, list(dict.fromkeys(near))[:3]))
    return len(x) / SR, R

if __name__ == "__main__":
    dirs = [a for a in sys.argv[1:] if a[0] != "-"]; v = "-v" in sys.argv; tot = {}
    for k in PLACES:
        T, A = 0, []
        for d in dirs:
            if os.path.exists(f"{d}/{k}.f32"):
                s, R = place(d, k); T += s; A += R
        if not T: continue
        Q = [r for r in A if r[3]]
        by = {}
        for r in Q:
            c = by.setdefault(cls(" + ".join(r[4])) + "  " + " + ".join(r[4][:2]), []); c.append(r)
        o = sum(1 for r in Q if cls(" + ".join(r[4])) == "A")
        print(f"{k:10} {T:4.0f} δευτ.  όλα {len(A) * 600 / T:4.0f}/10λ  από ησυχία {len(Q) * 600 / T:4.0f}/10λ  χωρίς νόημα {o * 600 / T:4.1f}/10λ ({o})  " + " ".join(f"{c}{sum(cls(' + '.join(r[4])) == c for r in Q)}" for c in "SDCWP"))
        if v:
            for s, L in sorted(by.items(), key=lambda q: -len(q[1])):
                print(f"     {len(L) * 600 / T:5.1f}/10λ  +{np.mean([r[1] for r in L]):.0f} dB ως {max(r[2] for r in L):.0f}  {s[:110]}   " + " ".join(f"{r[0]:.0f}" for r in L[:6]))
