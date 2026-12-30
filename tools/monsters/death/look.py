# Γρήγορη εικόνα του υφάσματος, πριν από τις υφές: python3 look.py out.jpg [μπροστά πλάι πίσω εικόνα]
from base import *
import sys, cv2, glob
def shoot(eye, at, fov, w, h, v, f, col, nr):
    z = unit(np.array(at, float) - eye); x = unit(np.cross(z, [0, 1, 0])); y = np.cross(x, z); k = np.tan(np.radians(fov) / 2)
    X, Y = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, 1 - (np.arange(h) + .5) / h * 2); D = unit(z + x * (X * k * w / h)[..., None] + y * (Y * k)[..., None]).reshape(-1, 3)
    O = np.broadcast_to(np.array(eye, float), D.shape); t, i, uv = trace(O, D); m = i >= 0; p = O[m] + D[m] * t[m, None]; F = f[i[m]]; b = np.stack([1 - uv[m].sum(1), uv[m][:, 0], uv[m][:, 1]], 1)
    n = unit((nr[F] * b[..., None]).sum(1)); n = np.where((n * D[m]).sum(1, keepdims=True) > 0, -n, n); a = ao(p, n, 24, .4)
    key, fill, rim = unit(np.array([.55, .7, .55])), unit(np.array([-.8, .1, .1])), unit(np.array([.6, .3, -.8])); c = col[F[:, 0]]
    L = c * ((np.clip((n * key).sum(1), 0, 1) * 1.3 + .25)[:, None] * [.9, .97, 1.1] + np.clip((n * fill).sum(1), 0, 1)[:, None] * [.9, .3, .25] + np.clip((n * rim).sum(1), 0, 1)[:, None] * [.5, .7, 1.]) * (a[:, None] ** 1.3)
    I = np.full((h * w, 3), [.10, .115, .14]); I[m] = L; return (np.clip(I, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8).reshape(h, w, 3)[..., ::-1]
VIEW = dict(front=((0, 1.5, 6.2), (0, 1.38, 0), 28), side=((6.2, 1.5, 0), (0, 1.38, 0), 28), back=((0, 1.5, -6.2), (0, 1.38, 0), 28), pic=((.25, .95, 3.3), (.06, 1.78, 0), 44), hood=((.3, 2.3, 1.5), (0, 2.25, 0), 30))
if __name__ == "__main__":
    V, Fc, Nr, K, n0 = [], [], [], [], 0; COL = dict(under=(.16, .11, .08), hood=(.12, .115, .12), mantle=(.13, .12, .125), cowl=(.13, .12, .125))
    for q in ["gown", "under", "over", "mantle", "cowl", "sleeveL", "sleeveR", "hood"]:
        try: d = np.load(f"{WORK}/{q}.npz")
        except Exception: continue
        P = d["P"].astype(float); f = grid_faces(*P.shape[:2], bool(d["wrap"]), d["f"] > 0); V.append(P.reshape(-1, 3)); Fc.append(f + n0); Nr.append(grid_normals(P, d["wrap"]).reshape(-1, 3)); K.append(np.tile(COL.get(q, (.10, .092, .095)), (P.size // 3, 1))); n0 += P.size // 3
    V, Fc, Nr, K = map(np.concatenate, (V, Fc, Nr, K)); bvh(V, Fc); names = sys.argv[2:] or ["front", "side", "back", "pic"]
    cv2.imwrite(sys.argv[1], np.concatenate([shoot(*VIEW[n], 520, 620, V, Fc, K, Nr) for n in names], 1), [1, 88])
