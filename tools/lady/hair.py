# ---------------------------------------------------------------- μαλλιά: μακριά, χαλαρός κυματισμός, μπροστινές τούφες πάνω από τους ώμους
v, t, f = proxy("sys/hair/long01/long01.mhclo"); s, uv, tr = corners(v, t, f)
chin = eye[1] - .112
u0 = np.zeros(len(v)); u0[s] = uv[:, 0]; c = np.where(u0 < .61, np.abs(u0 - .3) / .3, np.abs(u0 - .8) / .19)
FR = c > 9  # καμία τούφα μπροστά: στο προφίλ έμοιαζαν με σχοινιά
bz = cKDTree(V[bodyv][:, :2])
def chest(x, y):  # πόσο μπροστά είναι το στήθος σε αυτό το σημείο
    r = []
    for a, b2 in zip(x, y):
        i = bodyv[bz.query_ball_point([a, b2], .03)]; r.append(V[i][:, 2].max() if len(i) else neck[2])
    return np.array(r)
def style(v):
    p = v.copy(); lim = chin - .075; over = np.maximum(0, lim - p[:, 1]); p[:, 1] = np.where(over > 0, lim - over * np.where(FR, .55, .66), p[:, 1])
    d = np.maximum(0, chin + .035 - p[:, 1]); k = sm(0, .12, d)
    sgn = np.sign(p[:, 0]); g = np.where(FR, k, 0)
    tx = sgn * (.078 + .062 * (1 - c) / .48 - .10 * np.maximum(0, d - .12)); p[:, 0] += (tx - p[:, 0]) * g * .9
    zf = chest(tx, p[:, 1]); zf = np.maximum(zf, neck[2] + .012) + .010 + .022 * np.abs(np.sin(u0 * 57)) * (1 - .5 * k); p[:, 2] += (zf - p[:, 2]) * g
    en = np.where(FR, sm(.15, .33, d), 0); p[:, 0] += (sgn * (.080 + .012 * np.sin(u0 * 60)) - p[:, 0]) * en * .18
    # πίσω: πιο κοντά στην πλάτη και μαζεμένα στις άκρες
    p[:, 0] *= np.where(FR, 1, 1 - .06 * sm(.12, .34, d)); p[:, 2] += np.where(FR, 0, (-.012 + .030 * np.sin(u0 * 71)) * k)
    # όγκος πάνω στο κεφάλι
    top = sm(.03, .09, p[:, 1] - eye[1]); ctr = np.array([0, eye[1] + .02, neck[2] + .02]); q = p - ctr; p += q * (.035 * top)[:, None]
    ang = np.arctan2(p[:, 0], p[:, 2] - neck[2] + .02); ph = d * 27 + 1.6 * np.sin(u0 * 9) + 2 * sgn; o = np.stack([np.sin(ang), 0 * ang, np.cos(ang)], 1); a = k * np.where(FR, .005, .006)
    p += o * (a * np.sin(ph))[:, None]; p[:, 0] += a * .9 * np.cos(ph)
    return p
dep = sm(0, .12, chin + .035 - v[:, 1]); v = style(v)
q = s[tr]; bad = (FR[q].any(1) & ~FR[q].all(1)) & (dep[q].max(1) > .01); tr = tr[~bad]; print("μαλλιά", len(tr), "κόπηκαν", bad.sum())
f = [[(a, 0) for a in x] for x in s[tr]]
a = np.asarray(Image.open("mh/pk/sys/hair/long01/long01_diffuse.png").convert("RGBA").resize((768, 768), Image.LANCZOS)).astype("f4")
l = a[..., :3] @ [.3, .59, .11]; lo = cv2.GaussianBlur(l, (0, 0), 24); l = np.clip(150 + (l - lo) * 2.4 + (lo - 70) * .5, 30, 255); a[..., 0] = a[..., 1] = a[..., 2] = l
Image.fromarray(a.astype("u1")).save("out/hair.webp", quality=88, method=6, exact=True)
vn = normals(v, f); ro = v - np.array([0, 0, neck[2] + .01]); ro[:, 1] = np.maximum(0, v[:, 1] - eye[1]) * 1.1; ro /= np.maximum(np.linalg.norm(ro, axis=1, keepdims=True), 1e-6)
vn = vn * np.sign((vn * ro).sum(1) + 1e-6)[:, None] * .3 + ro; vn /= np.linalg.norm(vn, axis=1, keepdims=True)  # ομαλό γυάλισμα, όχι λωρίδες
w = head_only(v); d = np.where(FR, sm(chin + .01, chin - .09, v[:, 1]) * .95, sm(chin - .01, chin - .15, v[:, 1]) * .85); w[:, ID["Head"]] = 1 - d; w[:, ID["spine_03"]] = d
uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1)
g = Glb(); rig(g); mh = g.mat("MI_Hair_F", doubleSided=True, alphaMode="MASK", alphaCutoff=.4, pbrMetallicRoughness=dict(roughnessFactor=.66, metallicFactor=0, baseColorTexture=g.tex("out/hair.webp", "T_Hair")))
wrap(g, [add(g, "Hair_Long", v[s], vn[s], uv, tr, mh, w[s])]); g.save(OUT + "/lady_hair.glb")
