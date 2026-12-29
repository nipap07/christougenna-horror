# Ο Πνιγμένος: ναύτης χρόνια νεκρός κάτω από τον πάγο της Γροιλανδίας. Υπερβολικά μακρύς, δέρμα σαν κερί, νιτσεράδα που
# διαλύθηκε σε λωρίδες, σχοινί, και πάγος που φύτρωσε πάνω στον αριστερό ώμο και στο σαγόνι του.
#   python drowned_base.py && python drowned.py shape all face hand       (γρήγορη εικόνα)
#   python drowned.py bake                                                 (τελικό σχήμα και υφές, έπειτα drowned_anim.py)
# Σκούρος ολόκληρος· ανοιχτόχρωμα μένουν μόνο το πρόσωπο και οι παλάμες, για να διαβάζονται μέσα από τον πάγο.
import sys
from outfit import *
from drowned_rig import *

NAME = "drowned"
SKIN = "mh/pk/sys/skins/old_caucasian_male/old_lightskinned_male_diffuse.png"
J = B0["J"]
EYE = (B0["eyes"][0][0] + B0["eyes"][1][0]) / 2
HD = J["Head"]
RND = np.random.RandomState(7)

# ---------------------------------------------------------------- αλυσίδες: μαλλιά, κουρέλια, σχοινί (js/02e-monsters.js: drift)
CR = V3(0, EYE[1] + 0.055, EYE[2] - 0.085)  # κέντρο του κρανίου
HAIR = []  # (γωνία, ρίζα)
CH = []
for i, a in enumerate(np.radians([48, 82, 118, 152, 180, 208, 242, 278, 312])):
    d = V3(math.sin(a), 0, math.cos(a))
    p = CR + d * V3(0.074, 0, 0.098) + V3(0, 0.035, 0)
    HAIR.append((a, p))
    L = 0.115
    CH.append(("hair%d" % i, "Head", [p, p + d * 0.03 + V3(0, -L, 0), p + d * 0.035 + V3(0, -2 * L, 0), p + d * 0.035 + V3(0, -3 * L, 0), p + d * 0.035 + V3(0, -4 * L, 0)]))
WAIST = J["pelvis"][1] + 0.07
RAG = []  # (γωνία, μισό πλάτος σε ακτίνια, μήκος)
for a, w, L in ((38, 17, 0.8), (74, 18, 1.02), (110, 17, 0.72), (146, 18, 1.12), (182, 17, 0.95), (217, 17, 1.18), (252, 18, 0.78), (288, 18, 1.08), (322, 15, 0.62)):
    RAG.append((math.radians(a), math.radians(w), L))
for i, (a, w, L) in enumerate(RAG):
    d = V3(math.sin(a), 0, math.cos(a))
    p = V3(0, WAIST, -0.01) + d * V3(0.155, 0, 0.12)
    CH.append(("rag%d" % i, "pelvis", [p + d * 0.10 * (t ** 0.7) + V3(0, -t * L, 0) for t in np.linspace(0, 1, 5)]))
ROPE = [(math.radians(62), 1.15), (math.radians(236), 0.8)]
for i, (a, L) in enumerate(ROPE):
    d = V3(math.sin(a), 0, math.cos(a))
    p = V3(0, WAIST - 0.02, -0.01) + d * V3(0.175, 0, 0.14)
    CH.append(("rope%d" % i, "pelvis", [p + d * 0.05 * t + V3(0, -t * L, 0) for t in np.linspace(0, 1, 6)]))


# ---------------------------------------------------------------- υλικά
def dead(name):
    """κερωμένο δέρμα: η φωτογραφία του MakeHuman δίνει πόρους και ρυτίδες, το χρώμα είναι δικό μας.
    pale: πόσο ανοιχτό· sock: κόγχες· lip: χείλη και στόμα· scalp: κρανίο"""
    m = Mat(name)
    im = bpy.data.images.load(HERE + "/" + SKIN, check_existing=True)
    uv = m.t.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "src"
    t = m.t.nodes.new("ShaderNodeTexImage")
    t.image = im
    m.t.links.new(uv.outputs[0], t.inputs[0])
    lum = m.n("RGBToBW", {0: t.outputs[0]})
    at = lambda k: m.n("Attribute", out=2, attribute_name=k)
    pale, sock, lip, scalp = at("pale"), at("sock"), at("lip"), at("scalp")
    k = m.rng(lum, 0.17, 0.45)
    a, b = m.noise(9, 6, 0.62, 0.5), m.noise(42, 5, 0.6, seed=2)
    wax = m.mix((0.06, 0.078, 0.08), (0.31, 0.335, 0.3), k)
    wax = m.mix(wax, (0.15, 0.2, 0.215), m.mul(m.rng(a, 0.44, 0.66), 0.55))
    wax = m.mix(wax, (0.42, 0.41, 0.33), m.mul(m.rng(b, 0.56, 0.7), 0.35))
    dark = m.mix((0.022, 0.028, 0.03), (0.085, 0.1, 0.1), k)
    dark = m.mix(dark, m.mix((0.008, 0.011, 0.012), (0.036, 0.044, 0.045), k), m.rng(m.y, 0.8, 0.5))
    dark = m.mix(dark, (0.012, 0.016, 0.018), m.mul(m.rng(a, 0.45, 0.62), 0.7))
    col = m.mix(dark, wax, m.rng(m.add(pale, m.mul(m.m_("SUBTRACT", a, 0.5), 0.55)), 0.12, 0.9))
    # φλέβες κάτω από το κερί
    warp = m.n("VectorMath", {0: m.co, 1: m.n("VectorMath", {0: m.n("TexNoise", {"Vector": m.co, "Scale": 11.0, "Detail": 3.0}, out=1), 3: 0.07}, operation="SCALE")}, operation="ADD")
    v = m.n("TexVoronoi", {"Vector": warp, "Scale": 15.0}, feature="DISTANCE_TO_EDGE")
    vn = m.mul(m.rng(v, 0.045, 0.008), m.rng(m.noise(6, 2, seed=14), 0.42, 0.56))
    col = m.mix(col, (0.05, 0.085, 0.1), m.mul(vn, 0.4))
    col = m.mix(col, (0.035, 0.04, 0.048), m.mul(sock, 0.9))
    col = m.mix(col, (0.018, 0.02, 0.025), lip)
    col = m.mix(col, (0.018, 0.018, 0.017), m.mul(scalp, m.rng(m.noise(60, 4, 0.7, seed=5), 0.36, 0.56, 0.75, 1.0)))
    # μουλιασμένο δέρμα στις παλάμες: πυκνές ζάρες, και δάχτυλα που μαυρίζουν στην άκρη
    hnd, tip = at("hand"), at("tip")
    wr = m.rng(m.noise(48, 5, 0.6, 1.6, kind="RIDGED_MULTIFRACTAL"), 0.9, 1.7)
    big_ = m.rng(m.noise(17, 3, 0.5, 1.1, seed=9, kind="RIDGED_MULTIFRACTAL"), 1.15, 1.6)
    wr = m.mul(m.m_("MAXIMUM", m.mul(wr, 0.7), big_), hnd)
    col = m.mix(col, (0.045, 0.06, 0.064), m.mul(wr, 0.62))
    col = m.mix(col, (0.02, 0.024, 0.028), m.mul(m.rng(m.add(tip, m.mul(m.m_("SUBTRACT", a, 0.5), 1.1)), 0.55, 1.15), 0.85))
    col = grime(m, col, 0.55, dirt=(0.012, 0.016, 0.018), d=0.03)
    r = m.fmix(0.3, 0.5, m.rng(b, 0.35, 0.65))
    r = m.fmix(r, 0.24, lip)
    m.bump(m.m_("SUBTRACT", 1.0, wr), 0.0016, 0.8)
    m.bump(lum, 0.0045, 0.9)
    m.bump(m.voro(420), 0.0005, 0.4)
    m.bump(b, 0.0011, 0.5)
    m.bump(vn, 0.0006, 0.5)
    return m.done(col, r)


def oilskin(name, c, seed=0.0):
    """νιτσεράδα: σκασμένο λάδι πάνω σε πανί, βρεγμένη, με αλάτι στις τσακίσεις"""
    m = Mat(name)
    big, fine = m.noise(5, 6, 0.62, 0.4, seed=seed), m.noise(70, 4, 0.6)
    col = m.mix([x * 0.45 for x in c], [x * 1.5 for x in c], m.rng(big, 0.35, 0.66))
    cr = m.noise(13, 7, 0.66, 0.7, seed=seed + 1, kind="RIDGED_MULTIFRACTAL")
    ck = m.rng(cr, 1.0, 1.55)
    col = m.mix(col, [x * 0.25 for x in c], m.mul(ck, 0.8))
    salt = m.mul(m.rng(m.noise(8, 7, 0.7, 0.6, seed=seed + 7), 0.56, 0.68), m.rng(fine, 0.4, 0.62))
    col = m.mix(col, (0.16, 0.19, 0.2), m.mul(salt, 0.55))
    col = grime(m, col, 0.7, dirt=(0.006, 0.008, 0.009), d=0.05)
    r = m.fmix(m.fmix(0.26, 0.46, m.rng(fine, 0.35, 0.65)), 0.75, m.mul(salt, 0.8))
    m.bump(m.m_("SUBTRACT", 1.0, ck), 0.0026, 0.7)
    m.bump(big, 0.012, 0.4)
    m.bump(fine, 0.0009, 0.5)
    return m.done(col, r)


def knit(name, c):
    m = Mat(name)
    big = m.noise(6, 5, 0.6)
    col = m.mix([x * 0.5 for x in c], [x * 1.5 for x in c], m.rng(big, 0.35, 0.65))
    rib = m.n("Math", {0: m.mul(m.n("SeparateXYZ", {0: m.co}, out=0), 900.0)}, operation="SINE")
    row = m.n("Math", {0: m.mul(m.y, 1500.0)}, operation="SINE")
    m.bump(m.add(rib, m.mul(row, 0.45)), 0.0007, 0.6)
    m.bump(m.noise(60, 4), 0.0016, 0.6)
    return m.done(grime(m, col, 0.7, dirt=(0.005, 0.006, 0.007)), 0.82)


def ropem(name):
    m = Mat(name)
    a = m.noise(40, 5)
    col = m.mix((0.035, 0.034, 0.028), (0.16, 0.155, 0.125), m.rng(a, 0.35, 0.68))
    m.bump(m.noise(240, 3), 0.0012, 0.7)
    return m.done(grime(m, col, 0.85, dirt=(0.006, 0.007, 0.007), d=0.02), 0.72)


def icem(name):
    """πάγος: σκούρο βάθος, άσπρες φλέβες και ακμές"""
    m = Mat(name)
    a = m.noise(9, 7, 0.62, 1.2)
    bub = m.rng(m.noise(55, 5, 0.7, seed=3), 0.5, 0.72)
    cr = m.rng(m.noise(7, 4, 0.55, 1.4, kind="RIDGED_MULTIFRACTAL"), 1.25, 1.6)
    col = m.mix((0.012, 0.022, 0.026), (0.058, 0.082, 0.087), m.rng(a, 0.36, 0.7))
    col = m.mix(col, (0.2, 0.245, 0.25), m.mul(bub, 0.4))
    col = m.mix(col, (0.3, 0.36, 0.37), m.mul(cr, 0.3))
    e = m.edge(0.005, 6)
    col = m.mix(col, (0.38, 0.46, 0.475), m.mul(e, 0.55))
    r = m.fmix(0.16, 0.5, m.rng(m.noise(26, 5), 0.4, 0.65))
    m.bump(m.noise(22, 5, 0.6), 0.004, 0.6)
    m.bump(cr, 0.001, 0.5)
    return m.done(col, r)


def hairm(name):
    """τούφα πάνω σε λωρίδα: πολλές λεπτές τρίχες που αραιώνουν προς την άκρη"""
    m = Mat(name)
    at = lambda k: m.n("Attribute", out=2, attribute_name=k)
    u, v, s = at("hu"), at("hv"), at("hs")  # πλάτος 0–1, μήκος 0–1, ποια τούφα
    w = m.noise(1, 2, 0.5, v=m.n("CombineXYZ", {0: m.mul(u, 1.3), 1: m.mul(v, 1.6), 2: s}))
    uu = m.add(u, m.mul(m.m_("SUBTRACT", w, 0.5), 0.55))
    q = m.n("CombineXYZ", {0: m.mul(uu, 15.0), 1: m.mul(v, 0.8), 2: m.mul(s, 3.1)})
    st = m.noise(1, 3, 0.65, v=q)
    ed = m.m_("MINIMUM", m.rng(u, 0.0, 0.2), m.rng(u, 1.0, 0.8))
    lim = m.add(m.add(m.rng(v, 0.05, 1.0, 0.4, 0.64), m.mul(m.m_("SUBTRACT", 1.0, ed), 0.3)), 0.0)
    lim = m.add(lim, m.rng(v, 0.07, 0.0, 0.0, 0.25))
    al = m.rng(m.m_("SUBTRACT", st, lim), -0.012, 0.012)
    col = m.mix((0.008, 0.009, 0.009), (0.06, 0.062, 0.055), m.rng(st, 0.4, 0.75))
    m.bump(st, 0.004, 0.8)
    return m.done(col, 0.34, 0.0, 0.0, al)


# ---------------------------------------------------------------- βοηθητικά
def bone_line(r, n):
    return [r.W1[r.ix[k]][:3, 3] for k in r.names if k.rsplit("_", 1)[0] == n and k.rsplit("_", 1)[1].isdigit()]


def chain_w(r, T, C):
    """T: θέση 0–1 κατά μήκος της αλυσίδας· C: [(όνομα, βάρος N)]. Η άκρη i της αλυσίδας στρίβει το κομμάτι i➜i+1"""
    W = np.zeros((len(T), len(r.names)))
    for n, k in C:
        m = sum(1 for q in r.names if q.rsplit("_", 1)[0] == n and q.rsplit("_", 1)[1].isdigit())
        x = np.clip(np.asarray(T) * (m - 1) - 0.5, 0, m - 2)
        a = np.floor(x).astype(int)
        b = np.minimum(a + 1, m - 2)
        f = x - a
        for i in range(len(T)):
            W[i, r.ix["%s_%d" % (n, a[i])]] += (1 - f[i]) * k[i]
            W[i, r.ix["%s_%d" % (n, b[i])]] += f[i] * k[i]
    return W


def inside(P, F, N, rel, hd):
    """το μέσα μέρος των χειλιών και τα τοιχώματα: κρύβονται πίσω από το δέρμα και δεν κοιτούν μπροστά"""
    t = bvh((P, F))
    k = np.zeros(len(P))
    for i in np.where((hd > 0.5) & (np.abs(rel[:, 0]) < 0.045) & (rel[:, 1] < -0.045) & (rel[:, 1] > -0.125) & (rel[:, 2] > -0.05))[0]:
        h = t.ray_cast(Vector(P[i] + N[i] * 0.0008 + (0, 0, 0.0005)), Vector((0, 0, 1)), 0.09)
        k[i] = h[0] is not None and N[i, 2] < 0.35
    return k


def sculpt(r):
    """στέγνωμα του σώματος στην όρθια στάση: κόγχες, κρόταφοι, μάγουλα, κλείδες, τένοντες"""
    P = r.P1
    N = vnorm(P, r.F)
    hd = np.clip(r.weight("Head", "jaw"), 0, 1)
    rel = P - EYE
    g = lambda c, s: np.exp(-(((rel - np.array(c)) / np.array(s)) ** 2).sum(1)) * hd
    ex = abs(B0["eyes"][0][0][0])
    P = P.copy()
    # το στόμα στενεύει μέσα, αλλιώς βγαίνει από τα ρουφηγμένα μάγουλα
    k = inside(P, r.F, N, rel, hd) 
    r.inn = k
    P[:, 2] -= 0.006 * k
    P[:, 0] *= 1 - 0.45 * k * smooth(0.012, 0.03, np.abs(P[:, 0]))
    for s in (1, -1):
        P -= N * (1 - k)[:, None] * (0.009 * g((s * 0.066, 0.03, 0.0), (0.018, 0.03, 0.03)))[:, None]  # κρόταφοι
        P -= N * (1 - k)[:, None] * (0.007 * g((s * 0.043, -0.062, 0.0), (0.018, 0.024, 0.04)))[:, None]  # μάγουλα
        P += N * (0.004 * g((s * 0.05, -0.024, 0.0), (0.02, 0.009, 0.03)))[:, None]  # ζυγωματικά
        # η κόγχη γύρω από το βλέφαρο: δαχτυλίδι προς τα μέσα
        d = np.hypot((rel[:, 0] - s * ex) / 1.25, rel[:, 1])
        P[:, 2] -= 0.006 * np.exp(-(((d - 0.021) / 0.0065) ** 2)) * hd * (rel[:, 2] > -0.03)
        P[:, 2] += 0.003 * g((s * (ex + 0.002), 0.031, 0.01), (0.02, 0.007, 0.03))  # φρύδι
    r.P1 = P
    return r


def build():
    reset()
    Part.all.clear()
    MATS.clear()
    r = sculpt(DRig(CH))
    N0 = vnorm(r.P1, r.F)
    pose = {"upperarm_l": [("z", -66)], "upperarm_r": [("z", 66)], "jaw": [("x", 17)]}
    for q, s in (("l", 1), ("r", -1)):
        for i, f in enumerate(FINGERS):
            for j, d in enumerate((14, 22, 16)):
                pose["%s_0%d_%s" % (f, j + 1, q)] = [("z", -s * d * (1 + 0.15 * i))]
    r.pose(pose)
    r.tree = bvh((r.P, r.F))
    P, F, PJ = r.P, r.F, r.PJ
    arms = r.weight("upperarm", "lowerarm", "hand", *FINGERS, "thumb")
    r.solid = mesh("solid", *subset(P, F, arms[F].max(1) < 0.4)[:2])
    r.solid.hide_render = True

    skinm = dead("skin")
    coatm = oilskin("coat", srgb(0x2B2C22))
    ragm = torn(oilskin("rag", srgb(0x26281F), 3.0), deep=0.2, seed=4, freq=1.0, holes=0.75, fray=(0.05, 0.055, 0.05))
    sleevem = coatm
    knitm = knit("knit", srgb(0x1B2126))
    trm = cloth("trous", srgb(0x181C1E), stain=0, low=0, fuzz=1.5, rough=0.8)
    rm = ropem("rope")
    im = icem("ice")
    hm = hairm("hair")
    toothm = leather("tooth", srgb(0x77715C), gloss=0.3, wear=0.2, grain=0.3, cracks=0.3, stain=0)
    nailm = None

    # ---- δέρμα: ολόκληρο πυκνό, τρία ελαφρά κομμάτια (κεφάλι, χέρια, πόδια)
    hd = np.clip(r.weight("Head", "jaw"), 0, 1)
    rel = r.P1 - EYE
    hand = r.weight("hand", *FINGERS, "thumb")
    palm = hand * smooth(0.35, -0.35, N0[:, 1])
    face = hd * smooth(-0.075, -0.01, rel[:, 2]) * smooth(-0.15, -0.095, rel[:, 1])
    pale = np.clip(np.maximum(palm, face) + 0.06 * hand + 0.25 * hd, 0, 1)
    tips = np.clip(sum(r.weight("%s_03" % f) for f in FINGERS + ["thumb"]), 0, 1)
    ex = abs(B0["eyes"][0][0][0])
    dd = np.min([np.hypot((rel[:, 0] - s * ex) / 1.3, rel[:, 1] - 0.001) for s in (1, -1)], 0)
    sock = hd * smooth(0.034, 0.014, dd) * (rel[:, 2] > -0.03)
    o = mesh("body", P, r.FQ, face=None)
    src = np.array([u for f in r.UVQ for u in f], np.float32)
    o.data.uv_layers.new(name="src").data.foreach_set("uv", src.ravel())
    mouth = V3(0, J["jaw"][1] - 0.055, 0)
    # χείλη: γύρω από τη σχισμή του στόματος (εκεί που συναντιούνται κεφάλι και σαγόνι μπροστά)
    lipv = np.clip(4 * r.W[:, r.ix["jaw"]] * r.W[:, r.ix["Head"]], 0, 1) * (np.abs(rel[:, 0]) < 0.03) * (rel[:, 2] > -0.005)
    my = np.median(rel[(lipv > 0.5) & (np.abs(rel[:, 0]) < 0.008)][:, 1])
    lipv = lipv * smooth(0.014, 0.008, np.abs(rel[:, 1] - my)) * smooth(0.028, 0.022, np.abs(rel[:, 0]))
    # μέσα στο στόμα: ό,τι κρύβεται πίσω από τα χείλη κοιτώντας από μπροστά
    inner = r.inn
    log("μέσα στο στόμα", int((inner > 0.5).sum()))
    scalp = hd * smooth(0.045, 0.075, rel[:, 1] - 0.55 * np.maximum(-rel[:, 2] - 0.02, 0) * 0 + np.clip(-rel[:, 2] - 0.045, 0, 0.1) * 1.3)
    for k, v in (("pale", pale), ("sock", sock), ("lip", np.clip(np.maximum(lipv * 0.8, inner), 0, 1)), ("scalp", scalp), ("hand", hand), ("tip", tips), ("dors", hand * smooth(-0.1, 0.5, N0[:, 1])), ("neck", r.weight("neck", "spine_03") * (rel[:, 2] > -0.12))):
        attr(o, k, v)
    hi = baked(o, ("SUBSURF", dict(levels=2, render_levels=2)))
    hi.data.materials.clear()
    hi.data.materials.append(skinm.m)
    p, n = verts(hi), norms(hi)
    # τένοντες και αρθρώσεις στα χέρια, πτυχές λαιμού
    dors, nk = get_attr(hi, "dors"), get_attr(hi, "neck")

    def cord(A, B, rad, h, mask, a=0.0, b=1.0):
        """τένοντας: ράχη κατά μήκος μιας γραμμής"""
        d = B - A
        t = (p - A) @ d / (d @ d)
        q_ = np.linalg.norm(p - (A + np.clip(t, 0, 1)[:, None] * d), axis=1)
        # η απόσταση μετριέται πλάγια, όχι στο βάθος
        side = p - (A + t[:, None] * d)
        side = np.linalg.norm(side - n * (side * n).sum(1, keepdims=True), axis=1)
        return h * np.exp(-((side / rad) ** 2)) * mask * smooth(a - 0.08, a + 0.1, t) * smooth(b + 0.08, b - 0.08, t) * (q_ < 0.05)

    dp = np.zeros(len(p))
    for q in "lr":
        for i, f in enumerate(FINGERS):
            a, b = PJ["hand_" + q], PJ["%s_01_%s" % (f, q)]
            dp += cord(lerp(a, b, 0.12), b, 0.0042, 0.0042, dors)
            if i < 3:
                c_ = PJ["%s_01_%s" % (FINGERS[i + 1], q)]
                dp -= cord(a, (b + c_) / 2, 0.006, 0.0036, dors, 0.4, 0.95)
            for j in (1, 2, 3):
                x = PJ["%s_0%d_%s" % (f, j, q)]
                dp += (0.0034 if j < 3 else 0.0016) * np.exp(-((np.linalg.norm(p - x, axis=1) / 0.0125) ** 2)) * dors
                if j < 3:  # ανάμεσα στις αρθρώσεις το δάχτυλο αδυνατίζει
                    y_ = lerp(x, PJ["%s_0%d%s_%s" % (f, j + 1, "", q)], 0.5)
                    dp -= 0.0022 * np.exp(-((np.linalg.norm(p - y_, axis=1) / 0.014) ** 2))
    for s in (1, -1):
        dp += cord(V3(s * 0.06, EYE[1] - 0.06, EYE[2] - 0.085), V3(s * 0.012, PJ["neck_01"][1] - 0.03, PJ["neck_01"][2] + 0.05), 0.008, 0.007, nk)
        dp += cord(V3(s * 0.012, EYE[1] - 0.14, EYE[2] - 0.05), V3(s * 0.016, PJ["neck_01"][1] - 0.02, PJ["neck_01"][2] + 0.05), 0.005, 0.0045, nk)
    set_verts(hi, p + n * dp[:, None])
    folds(hi, 0.0012, (24, 10, 24), 7)
    hq = verts(hi)[: len(P)]
    tt = {}
    for s in (1, -1):
        t, a = along(r, s)
        tt[s] = np.where(a > 0.35, t, 0)
    zone = dict(head=(P[:, 1] > PJ["neck_01"][1] - 0.075) & (np.abs(P[:, 0]) < 0.13) & (arms < 0.3), arms=(tt[1] > 1.55) | (tt[-1] > 0.78), feet=(P[:, 1] < 0.66) & (arms < 0.1))
    cut = dict(head=0.6, arms=0.4, feet=0.17)
    dens = dict(head=2.1, arms=1.6, feet=0.55)
    for k, z in zone.items():
        fs = [i for i, f in enumerate(r.FQ) if all(z[list(f)])]
        ids = np.unique([j for i in fs for j in r.FQ[i]])
        new = {j: i for i, j in enumerate(ids)}
        lo = mesh("skin_" + k, hq[ids], [[new[j] for j in r.FQ[i]] for i in fs], face=None)
        lo.data.uv_layers.new(name="uv").data.foreach_set("uv", np.array([u for i in fs for u in r.UVQ[i]], np.float32).ravel())
        g = lo.vertex_groups.new(name="k")
        fr = smooth(-0.05, 0.0, rel[ids][:, 2]) * hd[ids] if k == "head" else smooth(0.5, 1, hand[ids]) * 0.55
        for i, x in enumerate(fr):
            g.add([i], float(1 - x), "REPLACE")
        lo = baked(lo, ("DECIMATE", dict(ratio=cut[k], vertex_group="k", vertex_group_factor=2.0, use_collapse_triangulate=True)))
        Part("skin_" + k, lo, skinm, hi=[hi], w="body", cage=0.006, far=0.02, k=dens[k])
    # ---- μάτια: θολός βολβός, αχνό φως στην κόρη
    m = Mat("eye")
    rr = m.n("Attribute", out=2, attribute_name="er")
    veil = m.rng(m.noise(120, 4), 0.35, 0.65)
    # καταρράκτης: η κόρη είναι το πιο ανοιχτό σημείο, το ασπράδι σκοτεινιάζει προς την άκρη
    c = m.mix(m.mix((0.34, 0.41, 0.38), (0.5, 0.57, 0.5), veil), (0.05, 0.065, 0.07), m.rng(rr, 0.2, 0.3))
    c = m.mix(c, (0.12, 0.135, 0.13), m.rng(rr, 0.4, 0.5))
    c = m.mix(c, (0.045, 0.05, 0.055), m.rng(rr, 0.6, 0.85))
    m.done(c, 0.13, 0.0, m.rng(rr, 0.34, 0.1, 0.0, 0.15))
    E = []
    for c0, v in B0["eyes"]:
        R = np.linalg.norm(v - c0, axis=1).max() * 0.985
        e = lathe([(R * math.sin(t), -R * math.cos(t)) for t in np.linspace(math.pi, math.pi * 0.42, 7)], 12)
        E.append((e[0][:, [0, 2, 1]] * (1, 1, -1) * (1, 1, -1) + c0, e[1]))
    q, f = join(E)
    e = mesh("eyes", q, f)
    cc = np.array([c0 for c0, _ in B0["eyes"]])
    dd = np.min([np.hypot(q[:, 0] - c0[0], q[:, 1] - c0[1]) / np.linalg.norm(q - c0, axis=1).mean().clip(0.01) if 0 else np.hypot(q[:, 0] - c0[0], q[:, 1] - c0[1]) / R for c0 in cc], 0)
    attr(e, "er", dd)
    Part("eyes", e, m, w="Head", k=2.2)
    # ---- δόντια
    tv, tf, isl = B0["teeth"]
    big = sorted(isl, key=len)[-1]
    keep = np.ones(len(tv), bool)
    keep[big] = False  # τα ούλα φεύγουν: μένουν μόνο τα δόντια, αραιά
    isl = [g for g in isl if len(g) < 200]
    up = np.array([tv[g][:, 1].mean() for g in isl])
    midy = (up.max() + up.min()) / 2
    lost = set(RND.choice(len(isl), 5, replace=False).tolist())
    T = np.zeros(len(tv), int)
    sj = r.S[r.ix["jaw"]]
    q = tv.copy()
    for i, g in enumerate(isl):
        if i in lost:
            keep[g] = False
        if up[i] < midy:
            q[g] = apply(sj, tv[g])
            T[g] = 1
    fs = [f for f in tf if keep[list(f)].all()]
    ids = np.unique([i for f in fs for i in f])
    new = {j: i for i, j in enumerate(ids)}
    th = mesh("teeth", q[ids], [[new[i] for i in f] for f in fs])
    th = baked(th, ("DECIMATE", dict(ratio=0.16, use_collapse_triangulate=True)))
    yy = (q[ids][T[ids] == 0][:, 1].min() + q[ids][T[ids] == 1][:, 1].max()) / 2 if T[ids].any() else -9

    def tw(P_):
        W = np.zeros((len(P_), len(r.names)))
        lowr = P_[:, 1] < yy
        W[lowr, r.ix["jaw"]] = 1
        W[~lowr, r.ix["Head"]] = 1
        return W

    Part("teeth", th, toothm, w=tw, k=1.0, hard=50)

    # ---- πουλόβερ και παντελόνι
    top = PJ["neck_01"][1] - 0.035
    q, f, w = shell(r, torso_f(r, top=top, low=WAIST - 0.12, arm=0.45), off=0.008, soft=6, gap=0.005, tree=r.tree)
    hh = folds(dense(q, f, 1, "kn_h"), 0.012, (9, 12, 9), 3)
    Part("knit", thin(lowres(hh, q, f), 0.16), knitm, hi=hh, w="body", cage=0.02, uv=84, k=0.6)
    kn = hh
    for s in (1, -1):
        low = 0.30 if s > 0 else 0.46
        jag = 0.05 * np.sin(np.arctan2(P[:, 2] + 0.05, P[:, 0] * s - 0.1) * 3 + s) + 0.03 * np.sin(np.arctan2(P[:, 2] + 0.05, P[:, 0] * s - 0.1) * 7)
        g = np.maximum.reduce([P[:, 1] - WAIST, low + jag - P[:, 1], (arms - 0.2) * 0.3, -P[:, 0] * s + 0.002])
        q, f, w = shell(r, g, off=0.012, soft=8, gap=0.006, tree=r.tree)
        hh = folds(dense(q, f, 1, "tr_h"), 0.016, (8, 5, 8), 5 + s)
        Part("trous%d" % s, thin(lowres(hh, q, f), 0.2), trm, hi=hh, w="body", cage=0.02, k=0.5, uv=86)

    # ---- νιτσεράδα πάνω από τη μέση: ανοιχτή μπροστά, το δεξί μανίκι κομμένο στον αγκώνα
    f_ = np.full(len(P), -1.0)
    ang = np.abs(np.arctan2(P[:, 0], P[:, 2] + 0.03))
    openw = lerp(0.62, 0.3, smooth(WAIST, top, P[:, 1])) + 0.05 * np.sin(P[:, 1] * 40)
    tors = np.clip(1 - arms * 1.6, 0, 1)
    lim = {1: 1.86, -1: 1.02}
    slv = np.full(len(P), -1.0)
    for s in (1, -1):
        t, a = along(r, s)
        j_ = 0.05 * np.sin(np.arctan2(P[:, 2], P[:, 1] * 0.4 + P[:, 0] * s) * 5 + s) + 0.03 * np.sin(P[:, 2] * 160)
        slv = np.maximum(slv, np.where(a > 0.3, (t - lim[s] + j_) * 0.35, -1))
    g = np.maximum.reduce([WAIST - 0.03 - P[:, 1], P[:, 1] - top - 0.03, np.where(tors > 0.3, (openw - ang) * 0.1, -1), slv, (hd - 0.05) * 0.3, r.weight("thigh") * 0.3 - 0.2, hand - 0.3])
    q, f, w = shell(r, g, off=0.02, soft=14, gap=0.012, tree=bvh(kn, (P, F)))
    hh = folds(dense(q, f, 1, "ct_h"), 0.02, (9, 7, 9), 11, mask=lambda p: 0.6 + 0.4 * smooth(0.2, 0.4, np.abs(p[:, 0])))
    ct = hh
    Part("coat", thin(lowres(hh, q, f), 0.3), coatm, hi=hh, w="body", cage=0.024, uv=84, k=0.72)
    tr = bvh(ct, (P, F))
    # γιακάς όρθιος, σπασμένος
    th_ = np.linspace(0.5, 2 * math.pi - 0.5, 26)
    G = []
    for y, a, b, z in ((-0.01, 0.098, 0.088, -0.012), (0.03, 0.088, 0.082, -0.012), (0.075, 0.098, 0.1, -0.02), (0.1, 0.112, 0.118, -0.03), (0.088, 0.122, 0.128, -0.035), (0.05, 0.128, 0.13, -0.035)):
        wv = 0.012 * np.sin(th_ * 5 + 1) + 0.007 * np.sin(th_ * 11)
        k = 0.55 + 0.45 * np.clip((1 - np.cos(th_)) / 2 * 1.4, 0, 1)
        G.append(np.stack([a * np.sin(th_) * (1 + 0.4 * wv), top + (y + wv * (y > 0.02)) * k + 0.012, z + 0.02 + b * np.cos(th_)], 1))
    q, f, uv = grid(G)
    hh = folds(dense(q, f, 2, "cl_h"), 0.006, (14, 14, 14), 4)
    Part("collar", mesh("collar", verts(hh)[: len(q)], f), coatm, hi=hh, w="spine_03", cage=0.02, k=0.8, uv=75)

    # ---- κουρέλια κάτω από τη μέση: κάθε λωρίδα στη δική της αλυσίδα
    for i, (a, hw, L) in enumerate(RAG):
        rows, cols = 11, 5
        G, TT = [], []
        c = np.array(bone_line(r, "rag%d" % i))
        for k in range(rows):
            t = k / (rows - 1)
            y0 = np.stack([np.interp(t, np.linspace(0, 1, len(c)), c[:, d]) for d in range(3)])
            x = np.linspace(-1, 1, cols)
            wd = lerp(1.1, 0.42 + 0.3 * ((i * 7) % 3) / 2, t ** 1.1) * hw
            rad = np.hypot(y0[0], y0[2] + 0.01)
            aa = a + x * wd * lerp(1, 0.8, t)
            rr_ = rad * (1 + 0.10 * np.sin(x * 2.6 + i * 1.7) * smooth(0, 0.3, t)) + 0.018 * np.sin(x * 5 + t * 7 + i) * t
            G.append(np.stack([rr_ * np.sin(aa) * (1 if t > 0 else 0.99), np.full(cols, y0[1]) + 0.02 * (t == 0), -0.01 + rr_ * np.cos(aa)], 1))
            TT += [t] * cols
        q, f, uv = grid(G)
        o = mesh("rag_h", q, f, uv=uv, face="axis")
        attr(o, "hem", (1 - np.array(TT)) * L)
        attr(o, "side", np.tile(np.linspace(-1, 1, cols) * 0.13, rows) + i * 1.3)
        F2, uv = faces(o), get_uv(o)
        hh = folds(baked(o, ("SUBSURF", dict(levels=3, render_levels=3))), 0.009, (12, 4, 12), 12 + i)
        lo = mesh("rag", verts(hh)[: len(q)], F2, uv=uv, face=None)
        W = chain_w(r, np.array(TT), [("rag%d" % i, np.ones(len(q)))])
        k0 = smooth(0.1, 0.0, np.array(TT))
        W = W * (1 - k0)[:, None]
        W[:, r.ix["pelvis"]] += k0
        Part("rag%d" % i, lo, ragm, hi=hh, w=W, cage=0.014, alpha=True, k=0.62)

    # ---- σχοινί: τρεις βόλτες στη μέση, μία λοξά στο στήθος, δύο άκρες που σέρνονται
    def rope(path, w, R=0.0115, up=None, closed=False, name="rope", ends=False):
        nn = len(path)
        ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])[-1]
        lo = mesh(name, *sweep(path, ring(R * 1.15, 5), up=up, closed=closed, chunk=0.5))
        m_ = max(nn * 3, int(ln / 0.008))
        c = curve(path, m_, closed=closed)
        T, B, Nn = frames(c, None if up is None else np.stack([np.interp(np.linspace(0, 1, m_), np.linspace(0, 1, nn), np.asarray(up)[:, d]) for d in range(3)], 1), closed)
        s_ = np.linspace(0, ln, m_, endpoint=not closed)
        turns = round(ln / 0.075) if closed else ln / 0.075
        S_ = []
        for k in range(3):
            a = 2 * math.pi * (s_ / ln * turns + k / 3)
            S_.append(sweep(c + B * (np.cos(a) * R * 0.52)[:, None] + Nn * (np.sin(a) * R * 0.52)[:, None], ring(R * 0.56, 7), up=Nn, closed=closed)[:2])
        Part(name, lo, rm, hi=tag(join(S_), rm), w=w, cage=0.006, k=0.95)

    base = bvh(ct, kn, (P, F))
    for i, (y, tl) in enumerate(((WAIST - 0.005, (0.05, 1, 0.06)), (WAIST - 0.03, (-0.04, 1, -0.03)), (WAIST + 0.022, (-0.03, 1, 0.1)))):
        a, d = around(base, (0, y, -0.01), tl, 26, rmax=0.3, off=0.009, soft=3)
        a[:, 1] += 0.0
        rope(a, "body", up=d, closed=True, name="loop%d" % i)
    c = curve([(0.175, WAIST + 0.02, 0.1), (0.08, WAIST + 0.2, 0.25), (-0.06, top - 0.17, 0.25), (-0.15, top - 0.03, 0.12), (-0.155, top - 0.01, -0.06), (-0.08, top - 0.18, -0.25), (0.08, WAIST + 0.18, -0.25), (0.18, WAIST + 0.02, -0.09)], 30)
    a, d = drape_on(c, base, 0.008, up=unit(np.stack([c[:, 0], 0 * c[:, 0] + 0.25 * (c[:, 1] > top - 0.08), c[:, 2] + 0.01], 1)), reach=0.25)
    for _ in range(14):
        a[1:-1] += 0.5 * ((a[:-2] + a[2:]) / 2 - a[1:-1])
        for i, x in enumerate(a):
            h = base.find_nearest(Vector(x))
            e = (x - np.array(h[0])) @ np.array(h[1])
            if e < 0.008:
                a[i] = x + np.array(h[1]) * (0.008 - e)
            d[i] = np.array(h[1])
    rope(a, "body", up=d, name="sash")
    for i in range(len(ROPE)):
        c = curve(bone_line(r, "rope%d" % i), 15)
        rope(c, chain_w(r, np.linspace(0, 1, 15).repeat(5), [("rope%d" % i, np.ones(75))]), name="tail%d" % i)
        # ξεφτισμένος κόμπος
        e = c[-1]
        Part("knot%d" % i, mesh("knot", *lathe([(0, -0.035), (0.019, -0.028), (0.013, -0.012), (0.024, 0.002), (0.022, 0.016), (0.011, 0.026)], 8, at=e)[:2]), rm, w=chain_w_name(r, "rope%d" % i), k=0.6)

    # ---- μαλλιά
    HC, HA, n0 = [], {k: [] for k in "uvs"}, 0
    ht = bvh((P, F))
    HW_ = []
    lock = 0
    for row, (el, cnt, L0, wd) in enumerate(((0.95, 7, 0.42, 0.05), (0.62, 12, 0.46, 0.055), (0.3, 14, 0.42, 0.055), (0.02, 11, 0.36, 0.05))):
        for i in range(cnt):
            a = math.radians(lerp(42 + row * 10, 318 - row * 10, (i + 0.5 * (row % 2) * 0.6) / (cnt - 1 + 0.3 * (row % 2)))) + RND.uniform(-0.05, 0.05)
            d = V3(math.sin(a) * math.cos(el), math.sin(el), math.cos(a) * math.cos(el))
            h = ht.ray_cast(Vector(CR + d * 0.3), Vector(-d), 0.4)
            if h[0] is None:
                continue
            p, nn = np.array(h[0]), np.array(h[1])
            out = unit(V3(math.sin(a), 0, math.cos(a)))
            L = L0 * RND.uniform(0.7, 1.15) * (1.25 if 1.2 < a < 5.1 else 0.85)
            pts, e_, gone = [], el, 0.0
            while e_ > -0.12:  # πάνω στο κρανίο
                d = V3(math.sin(a) * math.cos(e_), math.sin(e_), math.cos(a) * math.cos(e_))
                h = ht.ray_cast(Vector(CR + d * 0.3), Vector(-d), 0.4)
                pts.append(np.array(h[0]) + d * (0.003 + 0.006 * min(1, len(pts)) + 0.004 * RND.rand()))
                e_ -= 0.3
            p = pts[-1]
            for t in np.linspace(0.15, 1, 6):
                pts.append(p + V3(0, -t * L, 0) + out * (0.02 * smooth(0, 0.5, t) + 0.012 * math.sin(t * 5 + lock)) + np.cross(out, (0, 1, 0)) * 0.016 * math.sin(t * 4 + lock * 2.1))
            c = curve(pts, 11)
            side = np.cross(out, (0, 1, 0))
            wv = wd * RND.uniform(0.8, 1.2)
            t = np.linspace(0, 1, 11)
            tw_ = RND.uniform(-0.5, 0.5)
            S = np.stack([side * math.cos(tw_ * x) + out * math.sin(tw_ * x) for x in t])
            wid = wv * np.interp(t, [0, 0.2, 0.7, 1], [0.7, 1, 0.85, 0.5]) / 2
            q = np.stack([c - S * wid[:, None], c + out * 0.006 * np.sin(math.pi * t)[:, None], c + S * wid[:, None]], 1)
            HC.append(grid(q)[:3])
            HA["u"].append(np.tile([0, 0.5, 1], 11)), HA["v"].append(np.repeat(t, 3)), HA["s"].append(np.full(33, lock * 1.37))
            # βάρη: οι δύο πιο κοντινές αλυσίδες· η ρίζα στο κεφάλι
            da = np.array([abs((a - h_ + math.pi) % (2 * math.pi) - math.pi) for h_, _ in HAIR])
            o2 = np.argsort(da)[:2]
            k = 1 / (da[o2] + 0.12)
            k /= k.sum()
            tt_ = np.clip((HAIR[0][1][1] - q[:, :, 1].ravel()) / 0.46, 0, 1)
            W = chain_w(r, tt_, [("hair%d" % o2[0], np.full(33, k[0])), ("hair%d" % o2[1], np.full(33, k[1]))])
            r0 = smooth(0.12, 0.0, tt_)
            W = W * (1 - r0)[:, None]
            W[:, r.ix["Head"]] += r0
            HW_.append(W)
            lock += 1
    q, f, uv = join(HC)
    o = mesh("hair", q, f, uv=uv, face=None)
    for k in "uvs":
        attr(o, "h" + k, np.concatenate(HA[k]))
    Part("hair", o, hm, w=np.concatenate(HW_), alpha=True, k=0.8)
    log("τούφες", lock)

    # ---- πάγος: κρούστα που αγκαλιάζει τον ώμο και το σαγόνι, και κρύσταλλα που βγαίνουν από μέσα της
    def crust(name, src, f_, thick, seed, ratio, soft=3):
        """φέτα της επιφάνειας που παχαίνει: f_<0 μέσα, η άκρη σβήνει στο μηδέν"""
        q, f, _ = clip_mesh(src[0], src[1], f_, np.zeros((len(src[0]), 1)))
        d = clip_mesh(src[0], src[1], f_, f_[:, None])[2][:, 0]
        n_ = relax(vnorm(q, f), f, 6, 0.6)
        n_ = unit(n_)
        lump = 0.5 + 0.9 * np.clip(fbm(q, 11, 3, seed), -0.5, 1) + 0.5 * np.clip(fbm(q, 30, 2, seed + 3), -0.3, 1)
        q = relax(q + n_ * (0.002 + thick * smooth(0, -0.07, d) * np.clip(lump, 0.15, 2))[:, None], f, soft, 0.5)
        hh = dense(q, f, 1, name + "_h")
        folds(hh, 0.004, (34, 34, 34), seed)
        Part(name, thin(lowres(hh, q, f), ratio), im, hi=hh, w="body", cage=0.02, uv=80, k=0.8)
        return q, f

    def slabs(name, L):
        """σπασμένες πλάκες θαλάσσιου πάγου σφηνωμένες στην κρούστα: (σημείο, κατεύθυνση, κάθετος, μήκος, πλάτος, πάχος)"""
        S_ = []
        for at, d, nn, l, wd, th in L:
            # σπασμένη άκρη: λοξή, με δύο ή τρία δόντια σε άνισα ύψη
            sk = RND.uniform(-0.45, 0.45)
            out = [(-0.5 * wd, -0.12 * l), (0.5 * wd, -0.12 * l), (0.5 * wd * RND.uniform(0.75, 1.05), l * (0.35 + sk * 0.3))]
            for x in (0.3, 0.02, -0.28):
                out.append((wd * (x + RND.uniform(-0.08, 0.08)), l * (0.78 + sk * x + RND.uniform(-0.2, 0.22))))
            out.append((-0.5 * wd * RND.uniform(0.75, 1.05), l * (0.35 - sk * 0.3)))
            q, f = plate(out, th)
            q = q * (1 + 0 * q)
            q[:, 2] *= 1 - 0.55 * smooth(0.3 * l, l, q[:, 1])
            d = unit(d)
            z = unit(np.asarray(nn, float) - d * np.dot(nn, d))
            S_.append((np.asarray(at) + q @ np.stack([np.cross(d, z), d, z]), f))
        o = bevel(mesh(name, *join(S_), smooth_=False), 0.0035)
        Part(name, o, im, w="body", k=0.7, hard=25)

    def icicles(name, L):
        S_ = []
        for at, l, R_ in L:
            c = curve([np.asarray(at) + V3(0, 0.012, 0), np.asarray(at) + V3(0.002, -l * 0.5, 0), np.asarray(at) + V3(0.004, -l, 0.002)], 4)
            S_.append(sweep(c, ring(R_, 4), up=(0, 0, 1), scale=[1.25, 0.8, 0.45, 0.04], chunk=None)[:2])
        Part(name, mesh(name, *join(S_)), im, w="body", k=0.6, hard=70)

    sh_ = PJ["upperarm_l"] + V3(-0.03, 0.05, -0.02)
    cv, cf = verts(ct), np.array([t for f in faces(ct) for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))[: len(f) - 2]])
    d = np.linalg.norm((cv - sh_) * (0.9, 0.75, 1), axis=1) - 0.175 + 0.07 * fbm(cv, 9, 3, 2)
    crust("ice_s", (cv, cf), d, 0.075, 4, 0.16)
    jc = EYE + V3(0.062, -0.095, -0.05)
    # από το αριστερό σαγόνι ως τον λαιμό· το στόμα μένει ελεύθερο
    d = np.linalg.norm((P - jc) * (1, 0.8, 0.85), axis=1) - 0.058 + 0.03 * fbm(P, 16, 3, 5)
    d = np.maximum(d, 0.03 - (P[:, 0] + 0.2 * np.maximum(0, -0.13 - (P[:, 1] - EYE[1]))))
    jq = crust("ice_j", (P, F), d, 0.02, 9, 0.4)
    slabs("slab", [
        (sh_ + V3(-0.02, 0.0, -0.05), (0.15, 1, -0.75), (0.9, 0.1, 0.4), 0.22, 0.19, 0.04),
        (sh_ + V3(0.03, -0.01, -0.03), (0.75, 0.75, -0.55), (0.3, 0.3, 1), 0.17, 0.15, 0.036),
        (sh_ + V3(-0.05, 0.0, 0.0), (-0.25, 1, -0.1), (0.5, 0.1, 1), 0.13, 0.13, 0.03),
        (sh_ + V3(-0.02, -0.07, -0.09), (0.0, 0.2, -1), (1, 0.4, 0.1), 0.17, 0.17, 0.034),
        (sh_ + V3(0.05, -0.05, 0.02), (1, 0.5, 0.25), (-0.3, 1, 0.2), 0.12, 0.12, 0.028),
    ])
    t3 = bvh(ct, (P, F))
    L = []
    for i in range(15):
        x = i / 14
        c = lerp(PJ["upperarm_l"], PJ["hand_l"], 0.12 + 0.6 * x) + V3(0, 0, RND.uniform(-0.035, 0.03))
        h = t3.ray_cast(Vector(c + V3(0, -0.2, 0)), Vector((0, 1, 0)), 0.3)
        if h[0] is not None:
            L.append((np.array(h[0]), RND.uniform(0.05, 0.17) * (1.15 - 0.6 * x), RND.uniform(0.007, 0.013)))
    nq = vnorm(*jq)
    for i in np.argsort(jq[0][:, 1] + 0.05 * RND.rand(len(jq[0])))[:: max(1, len(nq) // 40)][:7]:
        L.append((jq[0][i], RND.uniform(0.025, 0.07), 0.0055))
    icicles("icicle", L)
    return r


def chain_w_name(r, n):
    return lambda P: chain_w(r, np.ones(len(P)), [(n, np.ones(len(P)))])


VIEWS = {
    "all": ([((7.2 * math.sin(a), 1.35, 7.2 * math.cos(a)), (0, 1.12, 0)) for a in (0.35, math.pi / 2, math.pi + 0.4)], dict(lens=92, spp=14, size=(480, 900))),
    "top": ([((3 * math.sin(a), 1.95, 3 * math.cos(a)), (0, 1.72, 0)) for a in (0.3, math.pi / 2, math.pi - 0.5)], dict(lens=110, spp=14, size=(560, 640))),
    "face": ([((1.5 * math.sin(a), EYE[1] + 0.02, 1.5 * math.cos(a)), (0, EYE[1] - 0.03, 0.02)) for a in (0, 0.75, math.pi / 2)], dict(lens=130, spp=20, size=(560, 640))),
    "hand": ([((-1.5, 1.0, 1.7), (-0.62, 0.98, 0.05)), ((0.2, 1.0, 1.6), (0.6, 0.98, 0.05)), ((0.7, 0.3, 1.8), (0.0, 0.2, 0.0))], dict(lens=95, spp=14, size=(560, 640))),
}
if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "shape"
    r = build()
    log("τρίγωνα", sum(q.tris() for q in Part.all), {q.name: q.tris() for q in Part.all})
    drop(r.solid)
    if what == "shape":
        inst_show()
        for v in sys.argv[2:] or ["all"]:
            kk = "clay" if v.endswith("+") else "dark"
            v = v.rstrip("+")
            sheet("out/%s_%s.jpg" % (NAME, v), VIEWS[v][0], kind=kk, **VIEWS[v][1])
    if what == "bake":
        import pickle

        unwrap()
        B = bake(2048, 6)
        G = collect(r)
        pickle.dump((B, G, dict(names=r.names, par=r.par, W1=r.W1, S=r.S, poses=r.poses)), open("out/drowned.pkl", "wb"))
