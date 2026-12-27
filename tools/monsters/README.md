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
