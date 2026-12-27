# Οι υπόλοιποι άνθρωποι: νέος, μεγάλος, γυναίκα, Στρατηγός. Οι αριθμοί που ορίζουν σώμα και πρόσωπο του καθενός. Όλοι ενήλικες.
M = "macrodetails/universal-%s-%s"; Q = "macrodetails/proportions/%s-%s-idealproportions"
def body(sex, young, old, L, prop):
    """L: {μύες-βάρος: ποσοστό}. old: πόσο ηλικιωμένος (0..1)"""
    r = {}
    for c, k in L.items():
        for age, a in (("young", young), ("old", old)):
            if a: r[M % (sex, age + "-" + c)] = k * a; r[Q % (sex, age + "-" + c)] = k * a * prop
    for age, a in (("young", young), ("old", old)):
        if a: r["macrodetails/caucasian-%s-%s" % (sex, age)] = a
    return r
FOLK = dict(
 neos=dict(man=True, skin="young_caucasian_male/young_lightskinned_male_diffuse", tall=1.0,
  body={**body("male", .82, .18, {"averagemuscle-averageweight": .8, "averagemuscle-minweight": .2}, .5), "measure/measure-waist-circ-decr": .2},
  face={"head/head-square": .25, "head/head-scale-horiz-decr": .05, "chin/chin-width-incr": .15, "chin/chin-bones-incr": .2, "cheek/l-cheek-bones-incr": .2, "cheek/l-cheek-volume-decr": .15,
   "eyes/l-eye-scale-incr": .35, "eyes/l-eye-bag-decr": .2, "eyes/l-eye-trans-in": .08, "nose/nose-scale-horiz-decr": .2, "nose/nose-hump-incr": .25, "nose/nose-scale-vert-incr": .1, "mouth/mouth-scale-horiz-incr": .15,
   "eyebrows/eyebrows-trans-down": .1, "ears/l-ear-scale-incr": .2}),
 geros=dict(man=True, skin="old_caucasian_male/old_lightskinned_male_diffuse", tall=.985,
  body={**body("male", .3, .7, {"averagemuscle-averageweight": .75, "averagemuscle-maxweight": .25}, .45)},
  face={"head/head-round": .2, "head/head-fat-decr": .1, "chin/chin-jaw-drop-incr": .15, "eyes/l-eye-bag-incr": .3, "eyes/l-eye-scale-incr": .35, "eyes/l-eye-corner2-down": .25, "nose/nose-scale-horiz-incr": .1, "nose/nose-point-width-incr": .2, "nose/nose-scale-depth-incr": .1,
   "cheek/l-cheek-volume-decr": .2, "mouth/mouth-upperlip-volume-decr": .2, "ears/l-ear-scale-incr": .3}),
 gynaika=dict(man=False, skin="middleage_caucasian_female/middleage_lightskinned_female_diffuse", tall=1.0,
  body={**body("female", .78, .22, {"averagemuscle-averageweight": .7, "averagemuscle-minweight": .3}, .5), "breast/female-young-averagemuscle-averageweight-mincup-averagefirmness": .3, "breast/breast-point-decr": 1, "armslegs/upperlegs-height-incr": .2, "armslegs/lowerlegs-height-incr": .2},
  face={"head/head-oval": .3, "head/head-fat-decr": .1, "chin/chin-width-decr": .3, "chin/chin-jaw-drop-decr": .2, "cheek/l-cheek-bones-incr": .3, "eyes/l-eye-scale-incr": .45, "eyes/l-eye-bag-decr": .2, "nose/nose-scale-horiz-decr": .3, "nose/nose-point-width-decr": .2, "nose/nose-scale-vert-decr": .1,
   "mouth/mouth-lowerlip-volume-incr": .1, "neck/neck-scale-horiz-decr": .1}),
 stratigos=dict(man=True, skin="old_asian_male/old_lightskinned_male_diffuse2", tall=1.02,
  body={**body("male", .45, .55, {"averagemuscle-averageweight": .45, "maxmuscle-averageweight": .4, "averagemuscle-maxweight": .15}, .6), "torso/torso-vshape-incr": .2},
  face={"head/head-rectangular": .35, "chin/chin-width-incr": .25, "chin/chin-bones-incr": .5, "chin/chin-prominent-incr": .25, "cheek/l-cheek-bones-incr": .45, "cheek/l-cheek-volume-decr": .35, "eyes/l-eye-scale-incr": .3, "eyes/l-eye-height2-decr": .1,
   "nose/nose-hump-incr": .3, "nose/nose-scale-vert-incr": .15, "nose/nose-scale-horiz-decr": .15, "eyebrows/eyebrows-trans-down": .35, "eyebrows/eyebrows-angle-down": .2, "mouth/mouth-angles-down": .15}),
)
