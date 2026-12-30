#!/usr/bin/env python3
"""Οι δύο ήχοι του Πέτρου (φτιαγμένοι με το ChatGPT) ➜ μικρά ξεχωριστά κομμάτια για το παιχνίδι.

    python3 tools/sound/prep.py ΦΑΚΕΛΟΣ_ΜΕ_death.wav_ΚΑΙ_ambience.wav [φάκελος για τα .wav πριν από τη συμπίεση]

Τα πρωτότυπα δεν μπαίνουν στο repository. Από το καθένα:
  · φεύγει ο συνεχής βόμβος (48 έως 86 Hz): το ηχείο του κινητού δεν τον βγάζει, και η μουσική μας δεν έχει ποτέ βόμβο
  · ό,τι ήταν χαμηλό (χτυπήματα, βοή) δίνει αρμονικές στα 200 έως 1500 Hz: μία οκτάβα πάνω και απαλή παραμόρφωση
  · καθαρή αρχή και τέλος, ίδια ακουστή ένταση, κορυφή ως 0,85
Γράφει assets/sounds/*.mp3, μονοφωνικά, 64 kbps.
"""
import os, subprocess, sys
import numpy as np, scipy.io.wavfile as W
from scipy.signal import butter, sosfiltfilt, resample_poly, fftconvolve

SR = 44100
src, tmp = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else "/tmp/petros-wav")
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/sounds")
os.makedirs(tmp, exist_ok=True), os.makedirs(out, exist_ok=True)
rd = lambda f: W.read(os.path.join(src, f))[1] / 32768
D, A = rd("death.wav"), rd("ambience.wav")
D, A = D.mean(1), A[:, 0]  # στο ambience οι δύο πλευρές είναι αντίθετες: μαζί θα έσβηναν η μία την άλλη
rng = np.random.default_rng(30122026)

filt = lambda x, f, kind, n=4: sosfiltfilt(butter(n, f, kind, fs=SR, output="sos"), x)
cut = lambda x, a, b: x[int(a * SR):int(b * SR)].copy()
rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-9
def fade(x, a, b):  # ημίτονο στην αρχή και στο τέλος
    a, b = int(a * SR), int(b * SR)
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x
def pad(x, s): return np.concatenate([x, np.zeros(int(s * SR))])
def slow(x, k): return resample_poly(x, 100, int(round(k * 100)))  # k < 1: πιο αργά και πιο χαμηλά
def low_to_mid(x, drive=5):
    """Τα χαμηλά (30–220 Hz) γίνονται αρμονικές που ακούγονται σε μικρό ηχείο."""
    y = filt(x, [30, 220], "band")
    y /= np.abs(y).max() + 1e-9
    o = np.abs(y) - np.abs(y).mean()          # μία οκτάβα πάνω
    z = np.tanh(drive * (y + 0.8 * o) + 0.35)  # μονές και ζυγές αρμονικές
    return filt(z, [170, 1600], "band")
def room(x, rt, wet, top=2600):
    """Ουρά ενός μεγάλου πέτρινου χώρου."""
    n = int(rt * 1.1 * SR)
    ir = filt(rng.standard_normal(n), [180, top], "band") * 10 ** (-3 * np.arange(n) / SR / rt)
    ir *= np.minimum(1, np.arange(n) / (0.012 * SR))
    w = fftconvolve(x, ir / np.sqrt((ir ** 2).sum()))
    return pad(x, len(w) / SR - len(x) / SR + 1 / SR)[:len(w)] + w * wet
def ready(name, x, rate, a, b):
    x = fade(x, a, b)
    n = int(0.3 * SR)
    m = filt(x, 200, "high")
    loud = max(rms(m[i:i + n]) for i in range(0, max(1, len(m) - n), n // 4))
    x = x * (0.16 / loud)
    top = np.abs(x).max()
    if top > 0.8:  # λίγες κορυφές μαζεύονται απαλά, δεν κόβονται
        x = np.where(np.abs(x) > 0.55, np.sign(x) * (0.55 + 0.27 * np.tanh((np.abs(x) - 0.55) / 0.27)), x)
    p = os.path.join(tmp, name + ".wav")
    W.write(p, SR, (x * 32767).astype(np.int16))
    q = os.path.join(out, name + ".mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", p, "-ac", "1", "-map_metadata", "-1", "-b:a", rate, q], check=True, stdin=subprocess.DEVNULL)
    f, P = np.fft.rfftfreq(len(x), 1 / SR), np.abs(np.fft.rfft(x)) ** 2
    print(f"{name:8} {len(x)/SR:5.2f} s  πάνω από 200 Hz {100*P[f>200].sum()/P.sum():3.0f}%  κορυφή {np.abs(x).max():.2f}  {os.path.getsize(q)/1024:5.1f} KB")

# ---- Ο Θάνατος ----
air = lambda a, b: filt(cut(D, a, b), 230, "high", 8)
ready("breath", room(pad(air(0.28, 2.1), 0.1), 0.9, 0.35), "64k", 0.08, 0.5)
ready("exhale", room(slow(air(6.22, 7.46), 0.84), 0.9, 0.35), "64k", 0.06, 0.5)  # η τρίτη ανάσα, πιο βαριά
ready("sweep", room(air(2.24, 2.99), 0.7, 0.3), "64k", 0.02, 0.4)
ready("scythe", room(slow(air(5.42, 6.2), 0.8), 0.9, 0.4), "64k", 0.02, 0.4)  # το δεύτερο δρεπάνι, πιο βαρύ
# Η καμπάνα: αρχή ακριβώς στο χτύπημα. Στο αρχείο του τη σκεπάζει γρήγορα η ανάσα, γι' αυτό η ουρά της είναι δική μας.
b = filt(cut(D, 3.0, 4.1), 90, "high", 6)
b *= np.exp(-np.arange(len(b)) / SR / 0.55)
ready("bell", room(b, 3.0, 0.55, 3500)[:int(3.0 * SR)], "64k", 0.0015, 1.2)
# ---- Χτυπήματα: το σώμα τους είναι κάτω από τα 100 Hz, άρα σχεδόν όλο γίνεται αρμονικές ----
def hit(x, body, keep, rt, drive):
    e = np.exp(-np.arange(len(x)) / SR / body) * np.minimum(1, np.arange(len(x)) / (0.004 * SR))
    m = low_to_mid(x, drive) * e
    y = filt(x, 230, "high") * 1.0
    y = y / rms(y[:SR // 4]) * 0.7 + m / rms(m[:SR // 4]) + filt(x, [60, 170], "band") * e / rms(filt(x, [60, 170], "band")[:SR // 4]) * keep
    return room(y, rt, 0.35, 1800)
ready("hit", hit(cut(D, 7.5, 8.1), 0.16, 0.5, 1.2, 6)[:int(1.6 * SR)], "64k", 0.002, 0.8)
ready("thud", hit(cut(A, 9.27, 10.2), 0.24, 0.5, 2.2, 5)[:int(2.6 * SR)], "64k", 0.002, 1.2)
# ---- Άνεμος: σχεδόν μόνο σφύριγμα πάνω από τα 4 kHz. Πιο αργός και χαμηλός, μαζί με μια βοή από τον δικό του βόμβο,
# που ανεβαίνει και σβήνει με τον άνεμο: κύμα, όχι συνεχής ----
def wind(a, b, k):
    w = slow(filt(cut(A, a, b), 900, "high"), k)
    n = len(w)
    g = filt(np.abs(w), 1.2, "low", 2).clip(0)
    g = (g / g.max()) ** 1.3
    t = cut(A, 5.0, 5.0 + min(4.2, n / SR))
    t = np.resize(np.concatenate([t, t[::-1]]), n)
    m = low_to_mid(t, 4) * g
    return room(w / rms(w) + filt(m, 1000, "low") / rms(m) * 0.8, 1.2, 0.3)
ready("wind", wind(1.0, 4.9, 0.7), "56k", 0.5, 1.4)
ready("wind2", wind(10.2, 13.9, 0.62), "56k", 0.5, 1.6)
