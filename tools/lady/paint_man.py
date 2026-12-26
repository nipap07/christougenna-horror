# ---------------------------------------------------------------- πρόσωπο άντρα: δέρμα και ελαφρύ αξύριστο
soft = cv2.bilateralFilter(head.astype("f4"), 0, 22, 5); head = head * .5 + soft * .5
tone = np.array([.95, .79, .67], "f4"); head = head * tone; atl[:, hx:] *= tone
rng = np.random.default_rng(3); y_ = Y - eye[1]; mouth_ = np.sqrt((X / .030) ** 2 + ((y_ + .068) / .010) ** 2)
beard = sm(-.040, -.062, y_ - np.abs(X) * .22) * sm(-.150, -.118, y_) * sm(neck[2] + .0, neck[2] + .045, Z) * sm(.95, 1.25, mouth_)
grain = cv2.GaussianBlur(rng.random(X.shape).astype("f4"), (0, 0), .6); grain = np.clip((grain - .5) * 5 + .5, 0, 1)
head = lin(head, beard * (.16 + .20 * grain), (.50, .43, .41))
for s, e in EY.items():
    sh = np.exp(-(((X - e[0]) / .019) ** 2 + ((Y - e[1] - .009) / .008) ** 2)) * front; head = lin(head, .22 * sh, (.75, .62, .56))
scalp = sm(.062, .080, y_) * .85; head = lin(head, scalp * (X < 5), (46, 34, 28), False)
