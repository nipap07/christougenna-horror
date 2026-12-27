# ---------------------------------------------------------------- πρόσωπα των άλλων ανθρώπων: τόνος, γένια, κρανίο κάτω από τα μαλλιά
TONE = dict(neos=(.93, .80, .70), geros=(.90, .80, .72), gynaika=(.98, .86, .78), stratigos=(1.0, .90, .84)) # προς τον τόνο δέρματος των ηρώων
def paint(who, n, q):
    src = Image.open(P_ + "sys/skins/%s.png" % q["skin"]).convert("RGB"); K = src.size[0]; img = np.full((IH, IW, 3), 160, "f4")
    for k in ("body", "hand", "head"):
        a, b, c, d = SRC[k]; x, y, w, h = DST[k]; x, w, y, h = round(x * IW), round(w * IW), round(y * IH), round(h * IH); p = src.crop((int(a * K), int((1 - d) * K), int(b * K), int((1 - c) * K)))
        if k == "body": p = p.filter(ImageFilter.GaussianBlur(28))
        p = np.asarray(p, "f4")
        if k == "head": # ο ίδιος απλωμένος χάρτης με το at()
            s = np.interp((np.arange(w) + .5) / w, WU[1], WU[0]) * p.shape[1]; t = np.interp((np.arange(h) + .5) / h, WV[1], WV[0]) * p.shape[0]; p = cv2.remap(cv2.GaussianBlur(p, (0, 0), .6), *np.meshgrid(s.astype("f4") - .5, t.astype("f4") - .5), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        else: p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA)
        img[y:y + h, x:x + w] = p
    img *= np.array(TONE[who], "f4"); hy = round(DST["head"][3] * IH); head = img[:hy].copy(); V = n["V"]; e = n["eye"]; nk = n["JM"]["neck_01"]
    huv = at("head", T[hc[:, 1]]) * [IW, IH]; gy, gx = np.mgrid[0:hy:2, 0:IW:2]; POS = np.nan_to_num(LinearNDInterpolator(huv, V[hc[:, 0]])(gx + .5, gy + .5), nan=9.0); POS = cv2.resize(POS.astype("f4"), (IW, hy)); X_, Y_, Z_ = POS[..., 0], POS[..., 1] - e[1], POS[..., 2]
    soft = cv2.bilateralFilter(head, 0, 20, 4); k = dict(neos=.55, gynaika=.6, geros=.15, stratigos=.2)[who]; head = head * (1 - k) + soft * k
    mix = lambda c, m, col, mul=True: c * (1 - m[..., None]) + (c * np.array(col, "f4") if mul else np.array(col, "f4")) * m[..., None]
    rng = np.random.default_rng(3); gr = cv2.GaussianBlur(rng.random(X_.shape).astype("f4"), (0, 0), .7); gr = np.clip((gr - .5) * 4 + .5, 0, 1); on = X_ < 5
    mouth = np.sqrt((X_ / .030) ** 2 + ((Y_ + .068) / .010) ** 2); beard = sm(-.040, -.062, Y_ - np.abs(X_) * .22) * sm(-.150, -.118, Y_) * sm(nk[2], nk[2] + .045, Z_) * sm(.95, 1.25, mouth) * on
    if who == "neos": head = mix(head, beard * (.10 + .16 * gr), (.52, .45, .43))
    if who == "geros": head = mix(head, beard * (.16 + .30 * gr), (172, 166, 160), False)  # άσπρα γένια λίγων ημερών
    if who == "stratigos": head = mix(head, beard * (.35 + .3 * gr), (150, 142, 134), False)
    # κρανίο: το χρώμα των κοντών μαλλιών που φαίνεται ανάμεσα στις τούφες
    ax = np.abs(X_); sc = np.maximum(sm(.066, .082, Y_), sm(.045, .015, Z_ - nk[2]) * sm(-.03, .0, Y_)) * on
    if who in ("geros", "stratigos"): l = head @ np.array([.3, .59, .11], "f4"); head = head * (1 - sc[..., None] * .75) + (np.clip(l * .5 + 62, 0, 255)[..., None] * np.array([1, .96, .92], "f4")) * sc[..., None] * .75
    else: head = mix(head, sc * .6, (.55, .47, .42))
    head[Y_ > 5] = np.array([198, 148, 118]) * np.array(TONE[who]) * .95 # έξω από το δέρμα: ουδέτερο
    img[:hy] = head; y = round(.808 * IH); img[y:, round(.75 * IW):] = (23, 23, 26); return Image.fromarray(np.clip(img, 0, 255).astype("u1"))
