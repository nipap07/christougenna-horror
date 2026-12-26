# Η ηρωίδα

Χτίζει τα `assets/models/lady.glb`, `lady_hair.glb`, `lady_mask.png` από τη βάση MakeHuman (CC0), πάνω στον σκελετό κινήσεων του παιχνιδιού.

1. `mh/mhrepo`: https://github.com/makehumancommunity/makehuman (σώμα, μορφοποιήσεις, βάρη)
2. `mh/pk/sys`: το πακέτο `legacy-mh_system_CC0.zip` από https://github.com/Makehuman-2/MH2_Asset_Repository_CCO (δέρμα, μαλλιά long01, φρύδια, βλεφαρίδες, μάτια)
3. `old_hero_f.glb`: το `assets/models/hero_f.glb` πριν από τις 27/12/2026 (`git show 419b171:assets/models/hero_f.glb`), μόνο για τον σκελετό
4. `mkdir out && python build.py out`, αντιγραφή στο `assets/models`, `python tools/pack-assets.py`

`shape.py` πρόσωπο και σώμα (οι αριθμοί που αλλάζουν τη μορφή) · `paint.py` μακιγιάζ · `hair.py` χτένισμα · `build.py` σκελετός, μπότες, αρχεία.
