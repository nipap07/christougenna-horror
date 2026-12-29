# Τα τέρατα με ξεχωριστά υλικά: κάθε ρούχο, λουρί, σίδερο και δέρμα έχει δικό του χρώμα και δική του φθορά. Μένουν σκοτεινά.
#   python3 tools/colour/monsters.py [demios archiereas chasapis thermastis plasma drowned]
# Διαβάζει τα παλιά αρχεία από το ιστορικό του git, γράφει τα _c. Ο Γιατρός έχει δικό του αρχείο (giatros.py).
# Μαζί γράφει σε κάθε κορυφή από ποιο υλικό είναι (_PART), για τις σκοτεινές εμφανίσεις (js/02f-looks.js: mats).
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
from glbtex import *
def load(f, rev="5b626ff"):
    p = "/tmp/%s_src.glb" % f; open(p, "wb").write(subprocess.check_output(["git", "show", rev + ":assets/models/" + f + ".glb"])); return Painter(Glb(p))
def rust(s, ids, k=.7, col=0x6a3418): s.tint(ids, sm(.50, .68, s.B * .6 + s.D * .4) * k, col)
def write(s, table):
    P, N, uv, tri = s.mesh; parts(s.g, P, tri, uv, table, (np.clip(s.out, 0, 1) ** (1 / 2.2) * 255).astype("u1"))
BLOOD = .5  # οι λίγοι παλιοί λεκέδες μένουν, πιο ξεραμένοι· δεν προστίθεται κανένας

def demios():
    # Δήμιος: βυσσινί δέρμα, μαύρο-καφέ φούστα, σκουριασμένο κλουβί, γυμνά μπράτσα. Το κόκκινο μένει το χρώμα του
    s = load("mon_demios"); SK, TU, AP, ARM, AXE = [5288], [2908], [5471], [881, 373], [16500, 16911]
    s.paint(SK, 0x33201c, 0x241c1e, .8, 1.1, 0x6a4838, .5, .15, .5); s.paint(TU, 0x4c1a18, 0x33171a, .8, .8, 0x86503a, .5, .2); s.paint(AP, 0x4c1a16, 0x331613, .8, .62, 0x7d5038, .55, 0, .5)
    s.paint(ARM, 0x76503f, 0x5a4348, .8, 1.0, None, 0, .1); b = s.B; s.tint(ARM, sm(.55, .72, b) * .5, (1.12, .72, .66), True); s.tint(ARM, sm(.46, .5, noise(s.pos, (30, 60, 60), 3)) * sm(.54, .5, noise(s.pos, (30, 60, 60), 3)) * .35, (.72, .84, .95), True)
    s.paint([9272], 0x2a1412, 0x191315, .6, 1.1); s.paint([8885], 0x4b3a2a, 0x2f2720, .7, 1.1, None, 0, .2); s.paint([1519], 0x4a2a1c, 0x2b1a16, .7, 1.1, 0x86603f, .5, .3)
    s.paint([5860, 14168, 14341, 17129], 0x4b2f1c, 0x2a1c13, .6, 1.05, 0x916a44, .6); s.paint([14584, 14826], 0x40261a, 0x271a15, .6, 1.05, 0x80583c, .5); s.paint([3084, 3296], 0x57493a, 0x3a2d26, .7, 1.05, None, 0, 0, .4)
    s.paint([16225, 15479], 0x231a1a, 0x181416, .6, 1.2, 0x5a4236, .5); s.paint([4351, 3732, 4393, 3769], 0x201813, 0x17161a, .6, 1.1, 0x5c4937, .5, 0, .28)
    cage = [i for i in s.rest() if box(s, i)[0][1] > 1.45]; s.paint(cage, 0x4a4442, 0x39302b, .6, 1.05, 0x8d8580, .5); rust(s, cage, .85, 0x743a1b)
    s.paint(AXE, 0x55524f, 0x3e3835, .6, 1.05, 0xaaa49a, .6); rust(s, AXE, .55); br = s.rest(s.metal); s.paint(br, 0x7a5c30, 0x514630, .6, .9, 0xc0a068, .5); s.tint(br, sm(.55, .68, s.B) * .5, 0x3a5f50)
    s.paint(s.rest(), 0x3a251a, 0x231813, .6, 1.05, 0x7c583c, .5)
    write(s, {1: AP, 2: SK, 3: TU, 4: ARM, 6: [9272], 8: [5860, 14584, 14826, 1519, 14168, 14341], 9: [16225, 15479], 10: [3084, 3296, 8885], 11: [4351, 3732, 4393, 3769], 12: cage + AXE, 13: br}); s.finish("mon_demios_c", .85)
def box(s, i): m = (s.part == i) & s.has; return s.pos[m].min(0), s.pos[m].max(0)

def archiereas():
    # Αρχιερέας: μοβ-μαύρο ράσο, βυσσινί επανωφόρι, λερωμένο λινό πετραχήλι, παλιό χρυσάφι με πρασινίλα, κερωμένα χέρια
    s = load("mon_archiereas"); OUT, IN, TU, MIT, STOLE = [4917], [3883], [1233], [10967, 11230], [4209]; CAPE, SL, ARM, HAND = [6240], [6464, 6688], [2178, 1708], [7427, 8160]
    s.paint(OUT, 0x231429, 0x1a1522, .8, .95, None, 0, .25, .5); s.paint(IN, 0x2c1a1c, 0x1c1719, .8, 1.1, None, 0, 0, .55); s.paint(TU, 0x2a1a2e, 0x201a22, .7, 1.1)
    s.paint(CAPE, 0x34162f, 0x261831, .8, .85, None, 0, .55); s.paint(SL, 0x2b1531, 0x211422, .8, .85, None, 0, .3); s.paint(ARM, 0x2e2224, 0x221b1f, .7, 1.1)
    s.paint(STOLE, 0x5b5138, 0x423a30, .8, 1., None, 0, .1, .55); s.tint(STOLE, sm(.58, .74, s.B) * .45, 0x38241a)
    s.paint(HAND, 0x6a5a4a, 0x4a4148, .7, 1.); s.tint(HAND, sm(.80, .92, s.x) * .55, 0x33232a); s.paint([3053, 2535, 2569, 3097], 0x1c1614, 0x15151a, .6, 1.1, 0x564636, .4, 0, .2)
    s.paint([5217, 5525], 0x4a1c16, 0x2f1615, .6, .5); s.paint([i for i in s.ids if 5590 <= i <= 5810], 0x4a1c16, 0x2f1615, .6, .5); s.paint([8424, 8305], 0x55503f, 0x3a3630, .6, 1.)
    GOLD = s.rest(s.metal); s.paint(GOLD, 0x7d5c2a, 0x574729, .7, 1., 0xc9a45c, .55); low = np.clip(1.6 - s.L / .12, 0, 1); s.tint(GOLD, sm(.54, .70, s.B) * .42, 0x2f5a4a); s.tint(GOLD, sm(.62, .78, s.D) * .5, 0x2c2018)
    s.tint(MIT, sm(.45, .62, s.A) * sm(1.62, 1.5, s.y) * .5, 0x3a2418); s.paint(s.rest(), 0x33241c, 0x211a18, .6, 1.)
    write(s, {1: OUT, 2: IN, 3: TU + ARM, 4: HAND, 5: CAPE + SL, 7: [5217, 5525], 10: STOLE, 11: [3053, 2535, 2569, 3097], 13: GOLD}); s.finish("mon_archiereas_c", .95)

def chasapis():
    # Χασάπης: τα ίδια κομμάτια με τη σκοτεινή του μορφή· κερωμένη ποδιά, λινάτσα στο κεφάλι, σκοινί, πετσί
    s = load("mon_chasapis"); T = {1: [4909], 2: [4509], 3: [1296], 4: [2371, 1833], 5: [5878], 6: [7262], 7: [7531, 7986, 7755, 8099, 8041], 8: [5298, 5421, 5543, 8593, 8351, 10280], 9: [9224, 9957], 10: [2559, 2758], 11: [3799, 3190, 3225, 3835], 12: [10200, 10344, 10388]}
    s.paint(T[1], 0x5e4c36, 0x44291f, .8, 1., 0x8d7656, .4, 0, .55, BLOOD); s.tint(T[1], sm(.56, .74, s.A) * .45, 0x2c1a14); s.paint(T[2], 0x24282c, 0x2a241d, .8, 1.1, None, 0, .1, .6); s.paint(T[3], 0x3a3a2a, 0x2a2a26, .8, 1.05, None, 0, .2, 0, BLOOD)
    s.paint(T[4], 0x44432f, 0x35312a, .8, 1., None, 0, .2, 0, BLOOD); s.paint(T[5], 0x4e3423, 0x33241d, .8, 1.05, 0x8a6546, .5, .25); s.paint(T[6], 0x695a42, 0x4b3a2e, .8, 1., None, 0, .15, 0, BLOOD); s.tint(T[6], sm(1.60, 1.52, s.y) * .5, 0x2c2019)
    s.paint(T[7], 0x6e5a38, 0x4c3e2a, .6, .9); s.paint(T[8], 0x4d301b, 0x2b1b12, .6, 1.05, 0x936a43, .6); s.paint(T[9], 0x2f1c19, 0x1c1518, .6, 1.2, 0x68473a, .5); s.paint(T[10], 0x5c5444, 0x40352a, .7, 1., None, 0, 0, .45)
    s.paint(T[11], 0x211812, 0x171619, .6, 1.1, 0x5e4a37, .5, 0, .28); s.paint(T[12], 0x585553, 0x3e3a38, .5, 1.05, 0xa39c92, .6); rust(s, T[12], .7); s.paint(s.rest(s.metal), 0x77592f, 0x4c4430, .6, .9, 0xb8955c, .5); s.paint(s.rest(), 0x4a3220, 0x2a1d15, .6, 1.)
    write(s, T); s.finish("mon_chasapis_c", .72)

def thermastis():
    # Θερμαστής: χάλκινο κράνος με πράσινη πατίνα και κάπνα, λαδωμένη μπλε φόρμα, καμένη ποδιά, σίδερο
    s = load("mon_thermastis"); HE, TR, TU, AP, VI = [6164], [4520], [1273], [4861], [6484]; ARM, BOOT = [2386, 1814], [3195, 3768, 3229, 3805]
    s.paint(TR, 0x1d2126, 0x211d1a, .8, 1.25, None, 0, .15, .6, BLOOD); s.paint(TU, 0x1c2329, 0x25211c, .8, 1.25, None, 0, .25, 0, BLOOD); s.paint(ARM, 0x1c2329, 0x27221c, .8, 1.25, None, 0, .25)
    s.paint(AP, 0x3f2e22, 0x292120, .8, 1.05, 0x6d5039, .5, 0, .5); s.tint(AP, sm(.60, .72, s.A) * .7, 0x100d0c); s.tint(AP, sm(.70, .78, s.B) * .5, 0x4f4a44); s.paint([5904], 0x33281f, 0x231f1d, .7, 1.2, 0x6b5038, .4, .3)
    s.paint([5250, 5755, 5635, 8504, 8746], 0x4a2e1b, 0x291b13, .6, 1.1, 0x8c623c, .6); s.paint([9482, 10218], 0x3a2519, 0x201917, .6, 1.2, 0x785338, .5); s.paint([2558, 2754], 0x3a3630, 0x292523, .7, 1.05, None, 0, 0, .4); s.paint(BOOT, 0x1e1713, 0x161619, .6, 1.15, 0x564434, .5, 0, .28)
    IRON = [11545, 10419, 10609, 11362, 10685, 11979, 11594, 10440, 10455, 10630, 10645]; s.paint(IRON, 0x3f3b3a, 0x2c2826, .6, 1., 0x8a837b, .6); rust(s, IRON, .75)
    CO = s.rest(s.metal) + HE + VI; CO = list(dict.fromkeys(CO)); s.paint(CO, 0x74482c, 0x54382a, .8, .95, 0xb97f50, .45); s.tint(CO, sm(.50, .64, s.B * .65 + s.D * .35) * .75, 0x2f6456); s.tint(CO, sm(.55, .75, s.A) * sm(1.62, 1.9, s.y) * .7, 0x14100f); s.tint(HE, sm(-.1, .9, s.nor[..., 1]) * .25, 0x1a1512)
    s.paint(s.rest(), 0x2f241d, 0x201b19, .6, 1.1)
    write(s, {1: AP, 2: TR, 3: TU + ARM, 5: [5904], 8: [5250, 5755, 5635, 8504, 8746], 9: [9482, 10218], 10: [2558, 2754], 11: BOOT, 12: IRON, 13: CO}); s.finish("mon_thermastis_c", .95)

def plasma():
    # Πλάσμα: νεκρό δέρμα με λαδί και μελανιές, μαύρα δάχτυλα, κουρέλι, λινές λωρίδες, σκουριασμένα καρφιά
    s = load("mon_plasma"); SK, RAG = [9683], [13116]; o = s.out; m = SK; r = np.clip(s.L / np.median(s.L[np.isin(s.part, SK) & s.has]), .05, 8)
    c = mix(lin(0x34362d), lin(0x3a2e2d), sm(.35, .68, s.A)); c = mix(c, lin(0x272a36), sm(.52, .72, s.B) * .7) * (np.power(np.minimum(r, 3.2), .8) * (.8 + .4 * s.D))[..., None]; s.out = np.where(np.isin(s.part, SK)[..., None], c, s.out); s.done |= set(SK)
    v = np.abs(noise(s.pos, (16, 11, 16), 4) - .5); s.tint(SK, sm(.045, .012, v) * .45, (.55, .55, .78), True); s.tint(SK, sm(.56, .74, fbm(s.pos, 11, 31)) * .55, (1.0, .62, .70), True); s.tint(SK, sm(1.66, 1.74, s.y) * .25, (1.15, .98, .78), True)
    s.tint(SK, np.maximum(sm(.78, 1.02, s.x), sm(.16, .03, s.y)) * .75, 0x171315); s.tint(SK, s.red * .5, 0x3a1a18)
    s.paint(RAG, 0x292019, 0x1c1a1c, .8, 1.3, None, 0, .1, .75); s.paint([13724], 0x3a3022, 0x26211d, .7, 1.3); s.paint([13506], 0x4a3826, 0x2c241d, .6, 1.); MET = s.rest(s.metal); s.paint(MET, 0x4d4a48, 0x393330, .5, 1., 0x8f8880, .5); rust(s, MET, .9, 0x75391a)
    CL = [i for i in s.rest() if s.size[i] < 700 and (box(s, i)[1][0] > 1.1 or box(s, i)[0][0] < -1.1)]; s.paint(CL, 0x2c2320, 0x1a1617, .6, 1.); s.paint(s.rest(), 0x4a4336, 0x322a24, .7, 1.)
    write(s, {2: RAG, 4: SK, 9: CL, 10: [13724, 13506] + [i for i in s.ids if 13800 < i < 16400], 12: MET}); s.finish("mon_plasma_c", .85)

def drowned():
    # Ο Πνιγμένος: βρεγμένο ναυτικό μάλλινο, κιτρινισμένος μουσαμάς, γκριζογάλανο δέρμα με μοβ αρθρώσεις, σκοινί, σκουριά
    s = load("drowned", "ef5baa9"); SK, HD = [4555, 4575, 2772], [2772]; OIL = [8198, 8432, 8762, 8542, 8872, 8652, 8707, 8817, 8597, 8487, 8927]
    ALL = [i for i in s.ids if s.size[i] > 40]; A, B = s.A, s.B
    s.tint(SK, sm(.40, .62, A) * .55, (.86, 1.0, 1.06), True); s.tint(SK, sm(.52, .72, B) * .5, (.98, .72, .86), True); s.tint(SK, sm(.62, .78, fbm(s.pos, 9, 40)) * .5, (1.02, .98, .62), True)
    s.tint([4555, 4575], sm(.98, 1.20, s.x) * .55, (.62, .46, .56), True); s.tint(OIL, .75, (1.75, 1.22, .52), True); s.tint(OIL, sm(.50, .70, B) * .5, 0x2b2a1c); s.tint(OIL, sm(.60, .72, s.D) * .35, 0x7d6a34)
    WOOL = [6615, 6849, 7064]; s.tint(WOOL, .8, (.80, 1.05, 1.75), True); s.tint(WOOL, sm(.52, .72, B) * .45, 0x2a3430)
    ROPE = [9616, 9722, 9907, 9088, 9424, 9256]; s.tint(ROPE, .8, (1.18, .98, .68), True); s.tint(ROPE, sm(.48, .66, B) * .6, 0x2f3a24); s.tint([5146, 5116], sm(.40, .62, A) * .6, 0x3a2a22)
    s.tint([12429, 12655, 12727, 12679, 12751], .6, (.92, 1.05, .98), True); HAIR = [i for i in ALL if 10100 < i < 11100]; s.tint(HAIR, .7, (.82, .86, .66), True); s.tint(HAIR, sm(.5, .7, B) * .5, 0x2a2a1a)
    s.tint(s.metal, sm(.42, .60, B * .6 + s.D * .4) * .8, 0x6e3517); s.done |= set(s.ids); s.finish("drowned_c", .97)

if __name__ == "__main__":
    for k in sys.argv[1:] or ["demios", "archiereas", "chasapis", "thermastis", "plasma", "drowned"]: globals()[k]()
