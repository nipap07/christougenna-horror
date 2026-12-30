# Εργαστήριο χαρακτήρων

Φτιάχνει τα έξι τέρατα (`assets/models/mon_*.glb`) από την αρχή, με το Blender ως βιβλιοθήκη της Python.

```
pip install bpy==5.3.1 numpy pillow scipy opencv-python-headless xatlas
git show cc81009:assets/models/hero.glb > hero.glb   # το βασικό σώμα έφυγε από το παιχνίδι στις 27/12/2026
node body.js && node anims.js && mkdir -p out      # σκελετός και κινήσεις του ήρωα
python demios.py shape all face                     # γρήγορη εικόνα στο out/
python demios.py bake                               # τελικό αρχείο, περίπου 7 λεπτά
python extras.py demios                             # μόνο ύψος, στάση, βάδισμα (INFO, EXTRA), χωρίς ψήσιμο
```

`lab.py` σκελετός, σχήματα, ύφασμα, υλικά, ψήσιμο, αρχείο · `wardrobe.py` και `outfit.py` ρούχα και λουριά · ένα αρχείο ανά τέρας.

## Ο Πνιγμένος (`assets/models/drowned.glb`, Greenland)

Δικό του σώμα (βάση MakeHuman, CC0) στον ίδιο σκελετό, συν σαγόνι και 13 αλυσίδες για μαλλιά, κουρέλια και σχοινί. Θέλει δίπλα του και τα `mhlib.py`, `shape.py`, `glb.py`, `build.py`, `folk.py` του `tools/lady`, τον φάκελο `mh` και το `old_hero.glb` (δες `tools/lady/README.md`).

```
python drowned_base.py                    # σώμα, αναλογίες (STRETCH, THIN), πρόσωπο (FACE) ➜ drowned_base.pkl
python drowned.py shape all face top hand  # γρήγορη εικόνα στο out/ (με + στο τέλος: φως στούντιο)
python drowned.py bake                     # σχήμα και υφές ➜ out/drowned.pkl, 6–8 λεπτά
python drowned_anim.py check               # έλεγχος κινήσεων: γλίστρημα, ραφές, κλείσιμο κύκλων
python drowned_anim.py                     # τελικό out/drowned.glb, λίγα δευτερόλεπτα
```

Αντιγραφή στο `assets/models`, `python tools/pack-assets.py`, `node tools/sim/drowned.test.js`. Οι κινήσεις γράφονται με συναρτήσεις (`swim`, `reach`, ...) και αντίστροφη κινηματική· αλλάζουν χωρίς νέο ψήσιμο.

| κίνηση | διάρκεια | ταχύτητα | το y=0 της ομάδας |
|---|---|---|---|
| `idle` κύκλος | 6,0 δ. | – | πάτωμα |
| `swim` κύκλος | 3,6 δ. | 1,59 μ/δ | κάτω όψη πάγου |
| `reach` ➜ `drag` (κύκλος) | 1,8 ➜ 3,6 δ. | 1,59 μ/δ | κάτω όψη πάγου· η παλάμη ακουμπά στο 1,25 δ. |
| `strike` | 2,0 δ. | – | κάτω όψη πάγου· χτυπά στα 0,62 και 1,12 δ. |
| `hang` κύκλος, `look` | 8,0 δ. | – | κάτω όψη πάγου |
| `burst` ➜ `climb` | 2,6 ➜ 1,9 δ. | – | χείλος της τρύπας στο z=0, τρύπα προς −z· το `climb` τελειώνει 1,24 μ. μπροστά |
| `crawl` κύκλος | 0,63 δ. | 3,02 μ/δ | πάτωμα· τα πόδια σέρνονται επίτηδες |

Στο παιχνίδι: `js/02g-drowned.js`.

## Ο Θάνατος (`assets/models/death.glb`, μορφή Deathbringer)

Σχέδιο του Πέτρου. Χωρίς Blender: μόνο Python (`numpy scipy opencv-python-headless pillow`) και ένα μικρό αρχείο C. Δικός του σκελετός, στημένος στη στάση της διαταγής.

```
export DEATH_WORK=/φάκελος/για/πρόχειρα DEATH_REF=/φάκελος/με/τα/φύλλα     # thanatos-opseis.jpg, thanatos-drepani.jpg: δεν είναι στο αποθετήριο, τα έχει ο Πέτρος
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC cloth.c -o $DEATH_WORK/cloth.so -lm     # μέσα στο tools/monsters/death
python3 cloth.py                # το ύφασμα πέφτει πάνω στο σώμα, περίπου 5 λεπτά (ή μόνο ένα: cloth.py hood)
python3 look.py out.jpg         # γρήγορη εικόνα του υφάσματος
python3 build.py q              # όλα μαζί χωρίς σκιές, 20 δευτερόλεπτα· χωρίς q το τελικό $DEATH_WORK/death.glb
```

`sheet.py` τα φύλλα του Πέτρου: καθαρίζει αλυσίδες, κρανία και ζωγραφισμένο φως, δίνει χρώμα ανά όψη · `base.py` σκελετός, θόρυβος, σχισίματα · `cloth.py` ρούχα · `parts.py` κρανίο, κόκαλα, κρίκοι, δρεπάνι · `build.py` αλυσίδες, χέρια, υφές, βάρη, αρχείο. Στο παιχνίδι: `js/02h-death.js`. Έλεγχος: `node tools/sim/death.test.js`.
