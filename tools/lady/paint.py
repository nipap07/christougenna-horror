# ---------------------------------------------------------------- πρόσωπο: καθαρό δέρμα, μακιγιάζ
L_, A_, B_ = lab[..., 0], lab[..., 1], lab[..., 2]
import math
mc = np.array([0, np.nan, 0.])
sk0 = np.median(A_[(np.abs(X) < .05) & (np.abs(Y - eye[1] + .03) < .015) & (Z > eye[2] - .01)]); lipa = cv2.GaussianBlur(A_, (0, 0), 2.5) - sk0
zone = (np.abs(X) < .034) & (np.abs(Y - eye[1] + .065) < .02) & (Z > eye[2]); top_a = np.percentile(lipa[zone], 88); print("χείλη: δέρμα", sk0, "χρώμα", np.percentile(lipa[zone], [10, 30, 50, 70, 88, 98]).round(1))
core = zone & (lipa > top_a * .6); my = Y[core].mean(); print("ύψος στόματος", my - eye[1])
soft = cv2.bilateralFilter(head.astype("f4"), 0, 26, 7); head = head * .35 + soft * .65   # πιο λείο δέρμα
lip = cv2.GaussianBlur(sm(top_a * .42, top_a * .7, lipa) * sm(1.12, .95, np.sqrt((X / .0275) ** 2 + ((Y - my) / .0145) ** 2)) * (Z > eye[2]), (0, 0), 1.6)
# τόνος: λίγο πιο ζεστό και σταρένιο, ίδιο με το βασικό δέρμα του παιχνιδιού
allm = np.ones_like(X); tone = np.array([1.0, .88, .80], "f4"); head = head * tone; atl[:, hx:] *= tone
head = lin(head, .45 * (blob((.044, eye[1] - .034), (.021, .012)) + blob((-.044, eye[1] - .034), (.021, .012))), (1.04, .80, .78))  # ρουζ
head = lin(head, .0 * (blob((.053, eye[1] - .052), (.014, .012)) + blob((-.053, eye[1] - .052), (.014, .012))), (.84, .74, .70))   # κάτω από τα ζυγωματικά
head = lin(head, .75 * lip, (.90, .66, .66)); 
for s, e in EY.items():
    sh = np.exp(-(((X - e[0] - s * .004) / .019) ** 2 + ((Y - e[1] - .0085) / .0085) ** 2)) * front
    head = lin(head, .42 * sh, (.80, .64, .58))                                   # σκιά στο βλέφαρο
    out = np.exp(-(((X - e[0] - s * .014) / .010) ** 2 + ((Y - e[1] - .004) / .006) ** 2)) * front
    head = lin(head, .42 * out, (.66, .50, .46))
# κάτω από τα μαλλιά το κρανίο σκουραίνει, ώστε να μη φαίνεται δέρμα στη χωρίστρα
scalp = sm(.052, .072, Y - eye[1]) * .8 + sm(.075, .05, Z - neck[2] + (Y - eye[1]) * .1) * sm(-.02, .02, Y - eye[1]) * .8
head = lin(head, np.clip(scalp, 0, .88) * (X < 5), (52, 36, 28), False)

# απαλό φως κάτω από τα μάτια και στη μέση του προσώπου
head = lin(head, .5 * (blob((.030, eye[1] - .017), (.016, .008)) + blob((-.030, eye[1] - .017), (.016, .008))), (1.13, 1.12, 1.11))
