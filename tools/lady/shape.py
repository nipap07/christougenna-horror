from mhlib import *
U = "macrodetails/universal-female-young-"
BODY = {
 "macrodetails/caucasian-female-young": 0.8, "macrodetails/asian-female-young": 0.2,
 U + "averagemuscle-averageweight": 0.55, U + "averagemuscle-minweight": 0.45,
 "macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions": 0.55,
 "macrodetails/proportions/female-young-averagemuscle-minweight-idealproportions": 0.45,
}
FACE = {
 "head/head-oval": 0.35, "head/head-scale-horiz-decr": 0.1,
 "chin/chin-width-decr": 0.35, "chin/chin-triangle": 0.25, "chin/chin-jaw-drop-decr": 0.2, "chin/chin-bones-decr": 0.3,
 "cheek/l-cheek-bones-incr": 0.35, "cheek/l-cheek-inner-decr": 0.1,
 "eyes/l-eye-scale-incr": 0.45, "eyes/l-eye-corner2-up": 0.35, "eyes/l-eye-height2-incr": 0.25, "eyes/l-eye-bag-decr": 0.5,
 "nose/nose-scale-horiz-decr": 0.35, "nose/nose-point-up": 0.3, "nose/nose-width2-decr": 0.3, "nose/nose-point-width-decr": 0.35, "nose/nose-hump-decr": 0.3, "nose/nose-scale-vert-decr": 0.15,
 "mouth/mouth-lowerlip-volume-incr": 0.5, "mouth/mouth-upperlip-volume-incr": 0.45, "mouth/mouth-upperlip-height-incr": 0.35, "mouth/mouth-lowerlip-height-incr": 0.3, "mouth/mouth-angles-up": 0.3, "mouth/mouth-cupidsbow-incr": 0.3,
 "eyebrows/eyebrows-trans-up": 0.25, "eyebrows/eyebrows-angle-up": 0.2,
 "neck/neck-scale-horiz-decr": 0.25, "neck/neck-scale-depth-decr": 0.2,
}

FACE = {
 "eyes/l-eye-push1-out": 0.2,
 "cheek/l-cheek-volume-incr": 0.08,
 "head/head-oval": .35, "head/head-invertedtriangular": .3, "head/head-fat-decr": 0, "head/head-scale-horiz-decr": .32, "head/head-scale-vert-decr": .12, "forehead/forehead-scale-vert-decr": .25, "head/head-age-decr": 0.3,
 "chin/chin-width-decr": 0.45, "chin/chin-triangle": .4, "chin/chin-bones-decr": 0.6, "chin/chin-jaw-drop-decr": .35, "chin/chin-height-decr": .2,
 "cheek/l-cheek-volume-decr": 0, "cheek/l-cheek-bones-incr": 0.32, "cheek/l-cheek-inner-incr": 0.25,
 "eyes/l-eye-height2-decr": .1, "eyes/l-eye-height1-decr": .12, "eyes/l-eye-scale-incr": 0.8, "eyes/l-eye-corner2-up": .45, "eyes/l-eye-bag-decr": .6, "eyes/l-eye-trans-out": .06,
 "nose/nose-scale-horiz-decr": .5, "nose/nose-width1-decr": .3, "nose/nose-width3-decr": .45, "nose/nose-width2-decr": .3, "nose/nose-point-width-decr": .5, "nose/nose-nostrils-width-decr": .4, "nose/nose-flaring-decr": .4, "nose/nose-scale-depth-decr": 0.3, "nose/nose-point-up": .35, "nose/nose-hump-decr": .3, "nose/nose-scale-vert-decr": .28,
 "mouth/mouth-lowerlip-volume-incr": .25, "mouth/mouth-upperlip-volume-incr": .25, "mouth/mouth-scale-horiz-decr": .12, "mouth/mouth-lowerlip-height-incr": .15, "mouth/mouth-upperlip-height-incr": .28, "mouth/mouth-angles-up": 0.7, "mouth/mouth-cupidsbow-incr": .3, "mouth/mouth-trans-backward": .12,
 "eyebrows/eyebrows-trans-up": .25, "eyebrows/eyebrows-angle-up": .15,
 "neck/neck-scale-horiz-decr": .3, "neck/neck-scale-depth-decr": .25,
}
BODY.update({"breast/female-young-averagemuscle-averageweight-mincup-averagefirmness": .55, "breast/breast-point-decr": 1, "breast/breast-trans-up": .3, "measure/measure-waist-circ-decr": .25, "measure/measure-shoulder-dist-decr": .1, "armslegs/l-hand-scale-decr": .1, "armslegs/upperlegs-height-incr": .2, "armslegs/lowerlegs-height-incr": .25})

import os
WHO = os.environ.get("WHO", "lady")
if WHO == "man":
    U = "macrodetails/universal-male-young-"; Q = "macrodetails/proportions/male-young-"
    BODY = {"measure/measure-waist-circ-decr": .6, "stomach/stomach-tone-incr": .7, "torso/torso-vshape-incr": .3, "macrodetails/caucasian-male-young": 1.0, U + "averagemuscle-averageweight": .55, U + "maxmuscle-averageweight": .25, U + "averagemuscle-minweight": .2,
     Q + "averagemuscle-averageweight-idealproportions": .45, Q + "maxmuscle-averageweight-idealproportions": .2, Q + "averagemuscle-minweight-idealproportions": .15}
    FACE = {"head/head-oval": .2, "head/head-scale-horiz-decr": .12, "head/head-fat-decr": .25,
     "chin/chin-width-incr": .1, "chin/chin-bones-incr": .45, "chin/chin-prominent-incr": .3, "head/head-age-decr": .35, "chin/chin-triangle": .2, "chin/chin-jaw-drop-decr": .15,
     "cheek/l-cheek-bones-incr": .35, "cheek/l-cheek-volume-decr": .2,
     "eyes/l-eye-scale-incr": .85, "eyes/l-eye-bag-decr": .5, "eyes/l-eye-height2-decr": .05, "eyes/l-eye-corner2-up": .4,
     "nose/nose-scale-horiz-decr": .5, "nose/nose-scale-vert-decr": .15, "nose/nose-hump-decr": .3, "nose/nose-point-width-decr": .25, "nose/nose-width3-decr": .2, "nose/nose-scale-depth-decr": .3,
     "mouth/mouth-lowerlip-volume-incr": .15, "mouth/mouth-upperlip-volume-incr": .3, "mouth/mouth-angles-up": .3,
     "eyebrows/eyebrows-angle-up": .15, "eyebrows/eyebrows-trans-down": .2}
HEADW = np.zeros(len(BASE[0]))
for _k, _L in WT.items():
    if not any(_k.startswith(q) for q in ("neck", "spine", "clav", "should", "upper", "lower", "wrist", "finger", "meta", "breast", "pelvis", "root", "foot", "toe")): _a = np.array(_L); np.add.at(HEADW, _a[:, 0].astype(int), _a[:, 1])
BIG, NECK = (1.05, .004) if WHO == "man" else (1.12, .016)   # λίγο μεγαλύτερο κεφάλι, πιο κοντός λαιμός
def lady():
    V = morph({**BODY, **FACE}) * .1; c = joint(V, SK["bones"]["head"]["head"]); y0 = joint(V, SK["bones"]["neck01"]["head"])[1]
    H = np.clip((V[:, 1] - c[1] + .03) / .06, 0, 1) ** 2 * (3 - 2 * np.clip((V[:, 1] - c[1] + .03) / .06, 0, 1)); H = np.maximum(H, np.clip(HEADW, 0, 1)); H[13380:] = np.where(V[13380:, 1] > c[1] - .1, np.maximum(H[13380:], (V[13380:, 1] > c[1] - .035)), 0)
    V = V + (V - c) * ((BIG - 1) * H)[:, None]; V[:, 1] -= NECK * np.clip((V[:, 1] - y0) / (c[1] - y0), 0, 1); return V
