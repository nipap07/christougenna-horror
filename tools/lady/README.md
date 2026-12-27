# Οι δύο ήρωες

Χτίζει τα `lady*` (στο παιχνίδι λέγονται `woman*`) και `man*` του `assets/models` από τη βάση MakeHuman (CC0), πάνω στον σκελετό κινήσεων του παιχνιδιού.

1. `mh/mhrepo`: https://github.com/makehumancommunity/makehuman (σώμα, μορφοποιήσεις, βάρη)
2. `mh/pk/sys`: το πακέτο `legacy-mh_system_CC0.zip` από https://github.com/Makehuman-2/MH2_Asset_Repository_CCO (δέρμα, μαλλιά long01, φρύδια, βλεφαρίδες, μάτια)
3. `old_hero_f.glb`: το `assets/models/hero_f.glb` πριν από τις 27/12/2026 (`git show 419b171:assets/models/hero_f.glb`), μόνο για τον σκελετό· `old_hero.glb`: το `assets/models/hero.glb`
4. `mkdir out && python build.py out` (γυναίκα) ή `WHO=man python build.py out` (άντρας), αντιγραφή στο `assets/models`, `python tools/pack-assets.py`

`shape.py` πρόσωπο και σώμα (οι αριθμοί που αλλάζουν τη μορφή) · `paint.py` μακιγιάζ · `hair.py` χτένισμα · `paint_man.py`, `hair_man.py` τα ίδια για τον άντρα · `build.py` σκελετός, μπότες, αρχεία.
