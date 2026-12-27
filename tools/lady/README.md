# Οι δύο ήρωες και οι υπόλοιποι άνθρωποι

Χτίζει τα `lady*` (στο παιχνίδι λέγονται `woman*`) και `man*` του `assets/models` από τη βάση MakeHuman (CC0), πάνω στον σκελετό κινήσεων του παιχνιδιού.

1. `mh/mhrepo`: https://github.com/makehumancommunity/makehuman (σώμα, μορφοποιήσεις, βάρη)
2. `mh/pk/sys`: το πακέτο `legacy-mh_system_CC0.zip` από https://github.com/Makehuman-2/MH2_Asset_Repository_CCO (δέρμα, μαλλιά long01, φρύδια, βλεφαρίδες, μάτια)
3. `old_hero_f.glb`: το `assets/models/hero_f.glb` πριν από τις 27/12/2026 (`git show 419b171:assets/models/hero_f.glb`), μόνο για τον σκελετό· `old_hero.glb`: το ίδιο για τον άντρα (`git show cc81009:assets/models/hero.glb`)
4. `mkdir out && python build.py out` (γυναίκα) ή `WHO=man python build.py out` (άντρας), αντιγραφή στο `assets/models`, `python tools/pack-assets.py`

`shape.py` πρόσωπο και σώμα (οι αριθμοί που αλλάζουν τη μορφή) · `paint.py` μακιγιάζ · `hair.py` χτένισμα · `paint_man.py`, `hair_man.py` τα ίδια για τον άντρα · `build.py` σκελετός, μπότες, αρχεία.

## Εργάτες, κρατούμενοι, Στρατηγός (`folk.glb`)

`mkdir -p out && python people.py out`, αντιγραφή του `out/folk.glb` στο `assets/models`, `python tools/pack-assets.py`. Αν αλλάξει το αρχείο αφού δημοσιευτεί, θέλει νέο όνομα (και στο `js/02c-npc.js`), γιατί το `sw.js` κρατά το παλιό.

Τέσσερις άνθρωποι σε ένα αρχείο: `neos` (νέος), `geros` (μεγάλος), `gynaika`, `stratigos`. Ίδια τρίγωνα, ίδιος χάρτης υφής και ίδια βάρη για όλους· ο καθένας έχει δικές του θέσεις, κάθετες και εικόνα προσώπου 512×1024. Οι πίνακες γράφονται σε 8/16 bit ως διαφορές, τους ξαναφτιάχνει το `js/02c-npc.js`.

`folk.py` σώμα, πρόσωπο, δέρμα του καθενός (εδώ αλλάζει η μορφή) · `paint_folk.py` τόνος, γένια, κρανίο · `people.py` ελάφρυνση, μαλλιά, μπότες, αρχείο. Ποιος παίζει ποιον, με τι ύψος, χρώμα μαλλιών και τόνο δέρματος: `PEOPLE` στο `js/02c-npc.js`.
