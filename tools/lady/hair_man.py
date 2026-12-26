# ---------------------------------------------------------------- κοντά μαλλιά, χτενισμένα πίσω
HN = "short01"; v, t, f = proxy("sys/hair/%s/%s.mhclo" % (HN, HN)); s, uv, tr = corners(v, t, f); print("μαλλιά", len(tr))
a = np.asarray(Image.open("mh/pk/sys/hair/%s/%s_diffuse.png" % (HN, HN)).convert("RGBA").resize((512, 512), Image.LANCZOS)).astype("f4")
l = a[..., :3] @ [.3, .59, .11]; lo = cv2.GaussianBlur(l, (0, 0), 20); l = np.clip(150 + (l - lo) * 4 + (lo - lo.mean()) * 1.0, 40, 255); a[..., 0] = a[..., 1] = a[..., 2] = l
Image.fromarray(a.astype("u1")).save("out/hair.webp", quality=82, method=6, exact=True)
vn = normals(v, f); w = head_only(v); uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1)
g = Glb(); rig(g); mh = g.mat("MI_Hair_M", doubleSided=True, alphaMode="MASK", alphaCutoff=.4, pbrMetallicRoughness=dict(roughnessFactor=.55, metallicFactor=0, baseColorTexture=g.tex("out/hair.webp", "T_Hair")))
wrap(g, [add(g, "Hair_Short", v[s], vn[s], uv, tr, mh, w[s])]); g.save(OUT + "/man_hair.glb")
