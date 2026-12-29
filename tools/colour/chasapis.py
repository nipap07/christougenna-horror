# Ο Χασάπης: από ποιο υλικό είναι κάθε κομμάτι του (το χρειάζεται η σκοτεινή του εμφάνιση, js/02f-looks.js).
#   python3 tools/colour/chasapis.py      διαβάζει το mon_chasapis.glb του git 5b626ff, γράφει το mon_chasapis_c.glb
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
from glbtex import *
SRC = "/tmp/mon_chasapis_src.glb"; open(SRC, "wb").write(subprocess.check_output(["git", "show", "5b626ff:assets/models/mon_chasapis.glb"]))
g = Glb(SRC); P, N, uv, tri = g.mesh(0)
# 1 ποδιά, 2 παντελόνι, 3 χιτώνας, 4 μπράτσα, 5 πετσί στους ώμους, 6 κεφάλι, 7 σχοινιά, 8 ζώνη και λουριά, 9 γάντια, 10 επίδεσμοι, 11 μπότες, 12 σίδερο
parts(g, P, tri, uv, {1: [4909], 2: [4509], 3: [1296], 4: [2371, 1833], 5: [5878], 6: [7262], 7: [7531, 7986, 7755, 8099, 8041], 8: [5298, 5421, 5543, 8593, 8351, 10280], 9: [9224, 9957], 10: [2559, 2758], 11: [3799, 3190, 3225, 3835], 12: [10200, 10344, 10388]}, np.asarray(g.image(0).convert("RGB")))
print(g.save("assets/models/mon_chasapis_c.glb"), os.path.getsize("assets/models/mon_chasapis_c.glb.gz"))
