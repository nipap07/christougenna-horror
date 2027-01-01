// Ποιος σε έπιασε: η οθόνη της ήττας. Αντί για το κόκκινο μάτι, το ίδιο το τέρας που έπιασε τον παίκτη, από κοντά, με το όπλο του.
//
//   CAUGHT.by(g)          το λέει όποιος χτυπά, τη στιγμή που τελειώνει η ζωή (js/31b, js/31, js/31e). Στον Πόλο βρίσκεται μόνο του.
//   CAUGHT.show(cb)       από το finish(false) (js/07), όταν η ήττα είναι ΟΡΙΣΤΙΚΗ. false: δεν τον έπιασε κανείς, μένει το κόκκινο μάτι.
//                         cb: ανοίγει τα κουμπιά, στον ίδιο χρόνο με πριν, ή αμέσως μόλις ακουμπήσει την οθόνη.
//   CAUGHT.show(cb, g)    ο g τον άρπαξε χωρίς να χάσει (ο Στρατηγός: αιχμαλωσία, αυλή). Παίζει και φεύγει μόνο του.
//   CAUGHT.draw()         ζωγραφίζει αυτό στη θέση του κόσμου (js/10)
//   CAUGHT.stop()         δεν μένει τίποτα (reset, js/07)
//
// Δική του σκηνή, μαύρη, με δική του κάμερα: δεν το νοιάζει αν ο παίκτης ήταν σε σκάλα, σε σωλήνα ή σε κελί. Το σώμα είναι
// αντίγραφο του σκελετού πάνω στο ΙΔΙΟ σχήμα, υλικό και υφές, άρα ούτε λήψη ούτε μνήμη· και τα φώτα είναι όσα και του κόσμου, σε
// πλήθος και είδος, άρα κανένα πρόγραμμα σχεδίασης δεν ξαναφτιάχνεται. Το τέρας του κόσμου δεν αγγίζεται.
//
// Σκηνοθεσία: σκοτάδι και σιωπή για μια ανάσα· ένα φως από χαμηλά ή από το πλάι, που ανάβει ΜΙΑ φορά· σκύβει αργά προς τον
// παίκτη, γέρνει το κεφάλι, το όπλο μπαίνει στο φως· μετά μένει ακίνητη, σκοτεινή εικόνα πίσω από τα κουμπιά. Το όπλο δεν χτυπά
// ποτέ, η εικόνα δεν κουνιέται, τίποτα δεν αναβοσβήνει.
//
// Καινούργιο τέρας: μία γραμμή στο ACT. Όλα σε μέτρα ενός ανθρώπου, με αρχή τα ΜΑΤΙΑ του: x δεξιά της εικόνας, y πάνω, z προς εμάς.
const CAUGHT = (() => {
  const S = { on: false, kind: "", t: 0, n: 0, alt: 0, who: null, ready: false },
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    Q = () => new THREE.Quaternion(),
    mix = (a, b, k) => a + (b - a) * k,
    sat = (v) => Math.max(0, Math.min(1, v)),
    ss = (a, b, v) => ((v = sat((v - a) / (b - a))), v * v * (3 - 2 * v));

  // ---- Πώς κρατά ο καθένας το όπλο (tools/monsters: held). t: γωνία της λαβής μέσα στην παλάμη ----
  // ---- Οι ερμηνείες ----
  // keys: [δευτερόλεπτο, στάση]. Ό,τι δεν γράφεται μένει όπως ήταν.
  //   z σκύψιμο προς εμάς, x και y μετατόπιση, b λύγισμα του κορμού (μπρος, στροφή, πλάι), h κεφάλι (μπρος, στροφή, πλάι), πάνω στο βλέμμα
  //   r: δεξί χέρι (αριστερά στην εικόνα), θέση της παλάμης · rl: προς τα πού δείχνει το όπλο · re: προς τα πού η κόψη
  //   l, ll, le: το ίδιο για το αριστερό. Χέρι χωρίς gripr / gripl είναι άδειο: rl τα δάχτυλα, re ο αντίχειρας
  // key, rim, rm2, low: φώτα [χρώμα, ένταση, x, y, z] · fill: πόσα μέτρα χωρά το ύψος της εικόνας στο πρόσωπο · at: πού στέκουν τα μάτια
  const ACT = {};
  // Δήμιος: αργός και βαρύς. Σηκώνει τον μπαλτά όρθιο δίπλα στο κλουβί, και το κεφάλι πέφτει στο πλάι.
  ACT.demios = {
    eye: [0, 0.096, 0.125], gripr: 0.3, fill: 0.56, at: [0.56, 0.47, 0.45],
    key: [0xffa070, 7, -0.75, -0.55, 0.75], rim: [0xff2a10, 5, 0.75, 0.35, -0.55], rm2: [0xff5a30, 2.5, -0.7, 0.5, -0.5], haze: [0x3a0a06, 1],
    keys: [
      [0, { z: -0.3, y: -0.03, b: [0.1, 0, 0], h: [0.38, 0, 0], r: [-0.5, -0.62, 0.05], rl: [0.3, 0.6, 0.6], re: [1, 0, 0.2] }],
      [0.55, { r: [-0.5, -0.62, 0.05], h: [0.3, 0, 0] }],
      [1.5, { r: [-0.33, -0.3, 0.08], rl: [-0.3, 1, -0.2], re: [1, 0.3, 0.3], h: [0.06, 0, 0] }],
      [2.2, { z: 0, y: 0, b: [0.24, 0, 0], h: [0.05, 0, -0.26] }],
    ],
  };
  // Γιατρός: σαν πουλί. Κοιτά με το ένα μάτι, μετά με το άλλο, και η βελόνα έρχεται προς το φως.
  ACT.giatros = {
    eye: [0, 0.108, 0.14], gripr: 0.35, fill: 0.44, at: [0.55, 0.45, 0.48],
    key: [0xc8ffb0, 5, -0.8, -0.35, 0.6], rim: [0x40ff90, 2.2, 0.7, 0.3, -0.5], rm2: [0x7090c0, 3, -0.7, 0.5, -0.5], haze: [0x0a2a14, 1],
    keys: [
      [0, { z: -0.2, b: [0.05, 0, 0], h: [0.1, 0.5, 0], r: [-0.4, -0.5, 0.05], rl: [0, 0.7, 0.7], re: [1, 0, 0] }],
      [0.7, { h: [0.05, 0.42, 0.1], r: [-0.4, -0.5, 0.05] }],
      [1.15, { h: [0.05, -0.35, -0.25] }],
      [1.6, { r: [-0.31, -0.235, 0.12], rl: [0.34, 0.75, 0.62], re: [1, 0, 0.1] }],
      [2.2, { z: 0, b: [0.22, 0, 0], h: [0.06, -0.12, -0.34] }],
    ],
  };
  // Αρχιερέας: ατάραχος. Σκυφτός σαν σε προσευχή, σηκώνει το χρυσό πρόσωπο και το σκήπτρο μαζί.
  ACT.archiereas = {
    eye: [0, 0.107, 0.142], gripr: -0.42, fill: 0.5, at: [0.57, 0.55, 0.49], cam: [0, -0.22],
    key: [0xffc070, 6, -0.55, -0.7, 0.7], rim: [0xff5a18, 4, 0.8, 0.4, -0.5], rm2: [0x8050ff, 3, -0.8, 0.5, -0.5], haze: [0x2a0c1a, 1],
    keys: [
      [0, { z: -0.15, y: -0.06, b: [0.1, 0, 0], h: [0.75, 0, 0], r: [-0.4, -0.75, 0.05], rl: [0.05, 1, 0.1], re: [1, 0, 0] }],
      [0.35, { h: [0.72, 0, 0], r: [-0.4, -0.75, 0.05] }],
      [1.6, { r: [-0.36, -0.41, 0.08], h: [0.1, 0, 0] }],
      [2.3, { z: 0.02, y: 0, b: [-0.14, 0, 0], h: [0.12, 0, 0.07] }],
    ],
  };
  // Χασάπης: ορμητικός. Έρχεται πιο κοντά από όλους· ο γάντζος από τη μία, ο μπαλτάς του κάτω από το πηγούνι.
  ACT.chasapis = {
    eye: [0, 0.096, 0.125], gripr: 0.75, gripl: 0.3, fill: 0.47, at: [0.5, 0.42, 0.42], cam: [0, -0.06],
    arm: [0xc8d4e0, 0.3, 0.1, -0.7, 0.9], key: [0xffc0a0, 5, 0.7, -0.6, 0.45], rim: [0xff2810, 5, -0.75, 0.35, -0.5], rm2: [0x9fb4d0, 2.5, 0.7, 0.6, -0.5], haze: [0x300a06, 1],
    keys: [
      [0, { z: -0.5, b: [0.1, 0.35, 0], h: [0.25, 0, 0.2], r: [-0.45, -0.5, 0.05], rl: [0, 0.8, 0.5], re: [1, 0, 0], l: [0.3, -0.78, -0.02], ll: [0.16, 1, 0], le: [-1, 0.16, 0.3] }],
      [0.5, { z: -0.1, l: [0.3, -0.78, -0.02], r: [-0.45, -0.5, 0.05] }],
      [1.3, { l: [0.215, -0.275, 0.08], ll: [0.16, 1, 0], le: [-1, 0.16, 0.3] }],
      [1.7, { r: [-0.3, -0.26, 0.0], rl: [-0.12, 1, -0.1], re: [1, 0.2, 0.1] }],
      [2.2, { z: 0.03, b: [0.26, 0.05, 0], h: [0.12, 0, -0.18] }],
    ],
  };
  // Θερμαστής: η σόμπα ανάβει πρώτη, μέσα στο μαύρο. Η τσιμπίδα ανεβαίνει ανοιχτή.
  ACT.thermastis = {
    eye: [0, 0.16, 0.175], gripr: 0.42, fill: 0.55, at: [0.57, 0.46, 0.49], arm: [0xff9040, 1.6, -0.7, 0.05, 0.6],
    key: [0xff8038, 5, -0.7, -0.6, 0.7], rim: [0xff4a10, 4, 0.75, 0.3, -0.5], rm2: [0x506080, 2.5, -0.8, 0.5, -0.5], haze: [0x341004, 1],
    keys: [
      [0, { z: -0.25, y: -0.05, b: [0, -0.2, 0], h: [0.2, -0.3, 0], r: [-0.45, -0.7, 0.05], rl: [0.2, 0.9, 0.3], re: [1, 0, 0] }],
      [0.7, { r: [-0.45, -0.7, 0.05], h: [0.15, -0.2, 0] }],
      [1.6, { r: [-0.32, -0.36, 0.1], rl: [-0.34, 1, -0.1], re: [1, 0.3, 0] }],
      [2.2, { z: 0, y: 0, b: [0.2, 0, 0], h: [0.08, 0, 0.2] }],
    ],
  };
  // Πλάσμα: έρχεται από κάτω, με το κεφάλι ανάποδα γερμένο, και τα νύχια πατούν μπροστά στο γυαλί.
  ACT.plasma = {
    eye: [0, 0.1, 0.1], fill: 0.41, at: [0.53, 0.42, 0.42],
    key: [0xffd8b0, 5, 0.5, -0.8, 0.6], rim: [0xff2010, 4, -0.7, 0.3, -0.5], rm2: [0x6080c0, 3, 0.7, 0.5, -0.5], haze: [0x240808, 1],
    keys: [
      [0, { z: -0.25, y: -0.34, b: [0.3, 0, 0.2], h: [-0.2, 0, 0.9], r: [-0.4, -0.6, 0.1], rl: [0, 1, 0.3], re: [1, 0, 0], l: [0.4, -0.6, 0.1], ll: [0, 1, 0.3], le: [-1, 0, 0] }],
      [0.6, { y: -0.05, h: [0, 0, 0.75], r: [-0.4, -0.6, 0.1] }],
      [1.2, { r: [-0.19, -0.06, 0.15], rl: [0.2, 1, 0.35], re: [1, -0.2, 0], l: [0.4, -0.6, 0.1] }],
      [1.7, { l: [0.1, -0.24, 0.15], ll: [-0.25, 1, 0.45], le: [-1, -0.25, 0], h: [0.05, 0, 0.5] }],
      [2.3, { z: 0.02, y: 0, b: [0.35, 0, -0.1], h: [0.1, 0, -0.35] }],
    ],
  };
  // Στρατηγός: σχεδόν ακίνητος. Μόνο τα μάτια στο κενό, και η κυρτή λεπίδα που περνά αργά από κάτω τους.
  ACT.gen = {
    eye: [0, 0.14, 0.12], gripr: 0, fill: 0.48, at: [0.55, 0.42, 0.42], arm: [0xffa090, 0.4, 0.75, 0.2, 0.9],
    key: [0xff6a50, 5, -0.8, -0.3, 0.6], rim: [0xff2010, 6, 0.75, 0.4, -0.45], rm2: [0x90a0c0, 3, -0.7, 0.6, -0.5], haze: [0x30060a, 1],
    keys: [
      [0, { z: -0.3, b: [0, 0, 0], h: [0.45, 0, 0], r: [-0.5, -0.6, 0.1], rl: [1, 0.3, -0.42], re: [-0.3, 1, 0.05] }],
      [0.4, { h: [0.4, 0, 0], r: [-0.5, -0.6, 0.1] }],
      [1.7, { r: [-0.33, -0.27, 0.2], rl: [1, 0.44, -0.42], re: [-0.45, 1, 0.05], h: [0.04, 0, 0] }],
      [2.4, { z: 0.02, b: [0.18, 0, 0], h: [0.02, 0, 0.12] }],
    ],
  };
  // Σκιά (χολ και Λαπωνία): μόνο δύο λευκά μάτια στο μαύρο. Μετά τα δάχτυλα, από τις δύο άκρες.
  ACT.shade = {
    eye: [0, 0.14, 0.12], open: [0.42, 1], fill: 0.4, at: [0.5, 0.43, 0.42],
    key: [0xc8d4e0, 0.7, -0.8, -0.2, 0.4], rim: [0xb8c8d8, 5.5, 0.6, 0.45, -0.45], rm2: [0xa0b4cc, 4.2, -0.6, 0.5, -0.45], haze: [0x0c1218, 1],
    keys: [
      [0, { z: -0.45, b: [0, 0, 0], h: [0, 0, 0], r: [-0.4, -0.5, 0.1], rl: [0.25, 0.7, 0.8], re: [1, -0.2, 0], l: [0.36, -0.5, 0.1], ll: [-0.25, 0.7, 0.8], le: [-1, -0.2, 0] }],
      [0.9, { r: [-0.4, -0.5, 0.1], l: [0.36, -0.5, 0.1] }],
      [1.9, { r: [-0.2, -0.08, 0.2], l: [0.15, -0.13, 0.2] }],
      [2.4, { z: 0.04, b: [0.2, 0, 0], h: [0.05, 0, 0.3] }],
    ],
  };
  // Πνιγμένος: κρύο φως από ψηλά. Το σαγόνι ανοίγει αργά, το χέρι ψάχνει.
  ACT.drowned = {
    eye: [0, 0.1, 0.1], fill: 0.4, at: [0.52, 0.42, 0.44],
    key: [0xa0e8e0, 5, -0.7, 0.5, 0.6], rim: [0x30a0a0, 4, 0.7, 0.3, -0.5], rm2: [0x4070b0, 4, -0.7, 0.5, -0.5], haze: [0x06201f, 1],
    keys: [
      [0, { z: -0.35, y: -0.12, b: [0.1, 0, 0.15], h: [0.35, 0, 0.35], jaw: -0.3, r: [-0.45, -0.6, 0.1], rl: [0.1, 1, 0.3], re: [1, 0, 0] }],
      [0.6, { h: [0.25, 0, 0.3], r: [-0.45, -0.6, 0.1], jaw: -0.25 }],
      [1.7, { r: [-0.23, -0.1, 0.18], rl: [0.15, 0.9, 0.5], re: [1, 0, 0], h: [0.02, 0, -0.1], jaw: 0.12 }],
      [2.3, { z: 0.02, y: 0, b: [0.25, 0, 0], h: [0, 0, -0.22] }],
    ],
  };
  // Μεταλλωρύχος: σκυφτός κάτω από το γείσο. Σηκώνει πρώτα το κεφάλι, μετά την αξίνα, αργά, σαν να θυμάται τη δουλειά του.
  ACT.miner = {
    eye: [0, 0.088, 0.1], gripr: 0, fill: 0.56, at: [0.56, 0.5, 0.47],
    key: [0xd8e4f0, 4.5, -0.7, -0.35, 0.8], rim: [0x8fb0d8, 4, 0.75, 0.4, -0.5], rm2: [0x90a0b0, 2.2, -0.75, 0.5, -0.5], haze: [0x10161e, 1],
    keys: [
      [0, { z: -0.3, y: -0.05, b: [0.1, 0, 0], h: [0.62, 0, 0.1], r: [-0.42, -0.72, 0.05], rl: [-0.2, 1, 0.1], re: [0.5, 0.2, 0.8], l: [0.34, -0.7, 0.1], ll: [0, 0.9, 0.5], le: [-1, 0, 0] }],
      [0.7, { h: [0.5, 0, 0.06], r: [-0.42, -0.72, 0.05], l: [0.34, -0.7, 0.1] }],
      [1.5, { h: [0.05, 0, -0.05], l: [0.34, -0.7, 0.1] }],
      [1.9, { r: [-0.235, -0.44, 0.14], rl: [-0.12, 1, 0.05], re: [0.35, 0.1, 0.9], l: [0.25, -0.22, 0.18], ll: [-0.15, 0.9, 0.45], le: [-1, -0.1, 0.1] }],
      [2.4, { z: 0, y: 0, b: [0.2, 0, 0], h: [0.02, 0, -0.24] }],
    ],
  };
  // Επιβάτης: ένα πρόσωπο που λείπει. Κοιτά αλλού, γυρίζει, σκύβει, και τα δύο χέρια έρχονται να σε ψηλαφίσουν.
  ACT.rider = {
    eye: [0, 0.088, 0.1], fill: 0.43, at: [0.54, 0.45, 0.45],
    key: [0xffe0b8, 2.3, -0.8, 0.15, 0.7], rim: [0x7090c8, 4, 0.7, 0.35, -0.5], rm2: [0x5068a0, 3, -0.7, 0.5, -0.5], haze: [0x0e1220, 1],
    keys: [
      [0, { z: -0.3, b: [0, 0.2, 0], h: [0.15, 1.15, 0], r: [-0.4, -0.6, 0.1], rl: [0.1, 0.9, 0.5], re: [1, 0, 0], l: [0.38, -0.6, 0.1], ll: [-0.1, 0.9, 0.5], le: [-1, 0, 0] }],
      [0.6, { h: [0.15, 1.05, 0], r: [-0.4, -0.6, 0.1], l: [0.38, -0.6, 0.1] }],
      [1.3, { h: [0.02, 0, 0.1], b: [0.1, 0, 0] }],
      [2, { r: [-0.17, -0.055, 0.19], rl: [0.25, 0.85, 0.5], re: [1, -0.2, 0], l: [0.15, -0.1, 0.19], ll: [-0.2, 0.85, 0.5], le: [-1, -0.2, 0] }],
      [2.4, { z: 0.03, b: [0.24, 0, 0], h: [0.02, 0, 0.3] }],
    ],
  };
  // Ελεγκτής: πρώτα ανεβαίνει το φανάρι, και το φως του βρίσκει το στόμα και το πηγούνι. Τα μάτια μένουν κάτω από το γείσο. Μετά απλώνει το χέρι: το εισιτήριο.
  ACT.conductor = {
    eye: [0, 0.088, 0.1], fill: 0.6, at: [0.5, 0.42, 0.42], cam: [0, -0.1],
    arm: [0xffb060, 2.4, 0.26, -0.34, 0.34], key: [0xffc890, 3.6, 0.45, -0.75, 0.6], rim: [0x8fa8d8, 4, -0.75, 0.4, -0.5], rm2: [0x6a84b8, 3, 0.7, 0.55, -0.5], haze: [0x101626, 1],
    keys: [
      [0, { z: -0.35, y: 0.05, b: [0, 0, 0], h: [0.4, 0, 0], l: [0.38, -0.72, 0.06], ll: [0.1, -1, 0.15], le: [0, 0.15, 1], r: [-0.4, -0.75, 0.1], rl: [0.1, 0.3, 1], re: [0.9, 0.5, 0] }],
      [0.4, { l: [0.38, -0.72, 0.06], r: [-0.4, -0.75, 0.1] }],
      [1.4, { l: [0.29, -0.16, 0.08], h: [0.2, 0, 0], r: [-0.4, -0.75, 0.1] }],
      [2, { r: [-0.19, -0.2, 0.26], rl: [0.2, 0.35, 1], re: [-1, 0.25, 0] }],
      [2.5, { z: 0.02, y: 0, b: [0.24, 0, 0], h: [0.1, 0, -0.2] }],
    ],
  };
  S.ACT = ACT;

  // ---- Σκηνή ----
  const box = new THREE.Scene(),
    eye = new THREE.PerspectiveCamera(26, 2, 0.05, 30),
    own = { scene: box, cam: eye, ex: 1 };
  let lamps = null,
    haze = null;
  // ίδια φώτα με του κόσμου, σε πλήθος και είδος
  const mirror = () => {
    if (!lamps) {
      lamps = { p: [], s: [], d: [], a: [] };
      scene.traverse((o) => {
        if (!o.isLight || LIGHTS.src.includes(o) || !o.layers.test(cam.layers)) return;
        let l;
        if (o.isPointLight) lamps.p.push((l = new LIGHTS.Real(0xffffff, 0, 0)));
        else if (o.isSpotLight) {
          lamps.s.push((l = new THREE.SpotLight(0xffffff, 0, 12, 0.5, 0.7)));
          l.shadow.mapSize.set(1024, 1024);
          l.shadow.bias = -0.0006;
          l.shadow.normalBias = 0.006;
          l.shadow.camera.near = 0.3;
          box.add(l.target);
        } else if (o.isDirectionalLight) lamps.d.push((l = new THREE.DirectionalLight(0xffffff, 0))), l.shadow.mapSize.set(16, 16);
        else if (o.isAmbientLight) lamps.a.push((l = new THREE.AmbientLight(0xffffff, 0)));
        else return;
        l.userData.of = o;
        box.add(l);
      });
      haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
      haze.renderOrder = -1;
      box.add(haze);
      box.background = new THREE.Color(0);
      box.fog = new THREE.FogExp2(0, 0);
    }
    for (const k in lamps) lamps[k].forEach((l) => ((l.castShadow = l.userData.of.castShadow), (l.visible = l.userData.of.visible), (l.intensity = 0)));
    box.environment = scene.environment && MOOD.env.fac ? MOOD.env.fac : scene.environment;
  };

  // ---- Αντίγραφο του σώματος ----
  let claws = null; // τα νύχια της Σκιάς, μία φορά
  let A = null; // { hold, B, base, H, h0, skel }
  let twin = null; // όσοι έχουν δικό τους φτιάξιμο (js/31i-beings.js) δίνουν καθαρό αντίγραφο, που φεύγει μαζί με την οθόνη
  const node = (g) => NPC.list.find((n) => n.g === g) || (typeof BEING !== "undefined" && BEING.of(g)) || (typeof GREEN !== "undefined" && g === GREEN.foe && GREEN.actor) || null;
  const nameOf = (n) => n.mon || (n.L.kind === "gen" ? "gen" : n.L.kind);
  const copy = (n) => {
    const hold = new THREE.Group(),
      w = n.wrap.clone(true),
      to = new Map(),
      pair = (a, b) => (to.set(a, b), a.children.forEach((c, i) => pair(c, b.children[i])));
    pair(n.wrap, w);
    delete w.updateMatrixWorld;
    w.visible = true;
    w.position.set(0, 0, 0);
    w.quaternion.identity();
    hold.scale.setScalar(1 / n.wrap.scale.y);
    hold.add(w);
    const skel = new Map(),
      B = {};
    to.forEach((b, a) => {
      b.matrixAutoUpdate = true;
      if (b.isBone) B[b.name] = b;
      if (!b.isSkinnedMesh) return;
      const s = a.skeleton;
      if (!skel.has(s)) skel.set(s, new THREE.Skeleton(s.bones.map((q) => to.get(q) || q), s.boneInverses));
      b.bind(skel.get(s), a.bindMatrix);
      b.frustumCulled = false;
      b.castShadow = true;
    });
    // καθαρή στάση: ακίνητος, όρθιος, με τη στάση του είδους
    const C = n.clips || {},
      m = new THREE.AnimationMixer(w),
      c = C.Idle_Loop || C.idle;
    if (c) m.clipAction(c).play(), m.setTime(0.4);
    (n.fix || []).forEach((f) => B[f.b.name].quaternion.multiply(f.q));
    hold.updateMatrixWorld(true);
    if (/^(chasapis|demios)$/.test(n.mon) && MON.G.demios) {
      // Ο μπαλτάς είναι στο αρχείο του Δήμιου, τα τελευταία X.weapon τρίγωνα. Εδώ γίνεται χωριστό κομμάτι, με σκουριά καφέ και όχι
      // κόκκινη. Στον Χασάπη πάει στο αριστερό χέρι. Ίδια υφή, ίδιο πρόγραμμα σχεδίασης· καινούργιος μόνο ο κατάλογος τριγώνων.
      const M = MON.G.demios,
        own = n.mon === "demios",
        sk0 = n.mesh.skeleton,
        r = sk0.bones.findIndex((q) => q.name === "hand_r");
      if (!M.iron) {
        const I = M.geo.index,
          at = I.count - M.x.weapon * 3,
          part = (p, q) => {
            const g = new THREE.BufferGeometry();
            for (const k in M.geo.attributes) g.setAttribute(k, M.geo.attributes[k]);
            return g.setIndex(new THREE.BufferAttribute(I.array.slice(p, q), 1));
          };
        M.iron = part(at, I.count);
        M.trunk = part(0, at);
        M.rust = MON.finish(M.mat.clone(), M.x.rim);
        M.rust.userData.rust.value = 1;
      }
      const m = new THREE.SkinnedMesh(M.iron, M.rust),
        s = own
          ? skel.get(sk0)
          : new THREE.Skeleton(sk0.bones.map(() => B.hand_l), sk0.boneInverses.map((q, i) => (i === r ? new THREE.Matrix4().makeScale(0.78, 0.78, 0.78).setPosition(0.08, 0.02, 0).multiply(q) : q)));
      m.frustumCulled = false;
      m.castShadow = true;
      if (own) to.get(n.mesh).geometry = M.trunk;
      w.add(m);
      m.bind(s, new THREE.Matrix4());
      skel.set(own ? sk0 : m, s);
    }
    if (n.L.kind === "shade") {
      // Στο παιχνίδι τα νύχια της κρέμονται από την παλάμη και φαίνονται από μακριά. Από κοντά πρέπει να φυτρώνουν από τα δάχτυλα:
      // εκείνα βγαίνουν από το σχήμα και μπαίνουν δέκα καινούργια, δεμένα το καθένα στο τελευταίο κόκαλο του δαχτύλου του.
      const o = [...to.values()].find((q) => q.isSkinnedMesh && q.geometry.attributes.pbr);
      if (o) {
        if (!claws) {
          const N = o.skeleton.bones.map((q) => q.name),
            G = o.geometry,
            si = G.attributes.skinIndex,
            I = G.index.array,
            hands = [N.indexOf("hand_l"), N.indexOf("hand_r")],
            keep = [];
          for (let i = 0; i < I.length; i += 3) if (!hands.includes(si.getX(I[i]))) keep.push(I[i], I[i + 1], I[i + 2]);
          const bare = new THREE.BufferGeometry(),
            nail = new THREE.BufferGeometry(),
            P = { position: [], normal: [], color: [], pbr: [], skinIndex: [], skinWeight: [] },
            X = [],
            c = new THREE.Color(0x4a3f33).convertSRGBToLinear();
          for (const k in G.attributes) bare.setAttribute(k, G.attributes[k]);
          bare.setIndex(new THREE.BufferAttribute(new I.constructor(keep), 1));
          ["_l", "_r"].forEach((q) =>
            [["index", 0.105], ["middle", 0.12], ["ring", 0.11], ["pinky", 0.085], ["thumb", 0.075]].forEach(([f, len]) => {
              const b = N.indexOf(f + "_03" + q),
                tip = b >= 0 && o.skeleton.bones[b].children.find((t) => t.isBone);
              if (!tip) return;
              const M = new THREE.Matrix4().copy(o.skeleton.boneInverses[b]).invert(),
                e = tip.position.clone().applyMatrix4(M),
                d = e.clone().sub(V().setFromMatrixPosition(M)),
                k = d.length() / tip.position.length();
              d.normalize();
              const g = new THREE.ConeGeometry(0.0062 * k, len * k, 7).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(Q().setFromUnitVectors(V(0, 1, 0), d)));
              e.addScaledVector(d, (len / 2 - 0.012) * k);
              g.translate(e.x, e.y, e.z);
              const at = P.position.length / 3;
              P.position.push(...g.attributes.position.array);
              P.normal.push(...g.attributes.normal.array);
              X.push(...[...g.index.array].map((i) => i + at));
              for (let i = 0; i < g.attributes.position.count; i++) P.color.push(c.r, c.g, c.b), P.pbr.push(0.45, 0.1), P.skinIndex.push(b, 0, 0, 0), P.skinWeight.push(1, 0, 0, 0);
            }),
          );
          [["position", 3], ["normal", 3], ["color", 3], ["pbr", 2], ["skinWeight", 4]].forEach(([k, z]) => nail.setAttribute(k, new THREE.Float32BufferAttribute(P[k], z)));
          nail.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(P.skinIndex, 4));
          nail.setIndex(X);
          claws = { bare, nail };
        }
        const m = new THREE.SkinnedMesh(claws.nail, o.material);
        o.geometry = claws.bare;
        m.frustumCulled = false;
        m.castShadow = true;
        o.parent.add(m);
        m.bind(o.skeleton, o.bindMatrix);
      }
    }
    const list = Object.values(B),
      sk = n.mesh ? n.mesh.skeleton : [...skel.keys()][0],
      bind = (b) => Q().setFromRotationMatrix(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.findIndex((q) => q.name === b)]).invert());
    return { hold, B, skel, list, base: list.map((b) => [b.quaternion.clone(), b.position.clone()]), h0: bind("Head"), n0: bind("neck_01"), fing: list.filter((b) => /^(index|middle|ring|pinky|thumb)_0[1-3]/.test(b.name)).map((b) => [b, bind(b.parent.name).invert().multiply(bind(b.name))]), k: 1 / n.wrap.scale.y };
  };
  // Δεύτερη φορά στη σειρά ο ίδιος: βρίσκεται ήδη μπροστά σου, με το φως και το γέρσιμο από την άλλη μεριά
  const again = (K) => {
    const P = at(K.keys, 9),
      flip = (q) => q && [q[0], q[1], -q[2], q[3], q[4]],
      a = P.h;
    return Object.assign({}, K, {
      rim: flip(K.rim), rm2: flip(K.rm2), key: flip(K.key), low: flip(K.low),
      keys: [
        [0, Object.assign({}, P, { z: (P.z || 0) - 0.16, h: [a[0] + 0.3, a[1], -a[2] * 0.2] })],
        [1.5, { z: P.z || 0, h: [a[0], -a[1], -a[2]] }],
      ],
    });
  };
  const wash = () => {
    if (twin) twin.dispose(), (twin = null);
    if (!A) return;
    box.remove(A.hold);
    A.skel.forEach((s) => (s.dispose ? s.dispose() : s.boneTexture && s.boneTexture.dispose()));
    A = null;
  };

  // ---- Στάση ----
  const v1 = V(),
    v2 = V(),
    v3 = V(),
    q1 = Q(),
    q2 = Q(),
    m1 = new THREE.Matrix4(),
    E = new THREE.Euler();
  // η στροφή R (του κόσμου) πάνω στο κόκαλο b
  const turn = (b, R) => {
    b.parent.getWorldQuaternion(q2);
    b.quaternion.premultiply(q2).premultiply(R).premultiply(q2.invert());
    b.updateMatrixWorld(true);
  };
  const face = (b, W) => {
    b.parent.getWorldQuaternion(q2);
    b.quaternion.copy(q2.invert().multiply(W));
    b.updateMatrixWorld(true);
  };
  const aim = (b, c, to) => {
    b.getWorldPosition(v1);
    c.getWorldPosition(v2).sub(v1).normalize();
    v3.copy(to).sub(v1).normalize();
    turn(b, q1.setFromUnitVectors(v2, v3));
  };
  // χέρι: ώμος, αγκώνας, παλάμη. P: θέση της παλάμης, Y: δάχτυλα, Z: αντίχειρας
  const arm = (s, P, Y, Z, el) => {
    const up = A.B["upperarm_" + s],
      lo = A.B["lowerarm_" + s],
      ha = A.B["hand_" + s],
      sd = s === "r" ? -1 : 1,
      y = Y.clone().normalize(),
      z = Z.clone().addScaledVector(y, -Z.dot(y)).normalize(),
      W = q1.clone().setFromRotationMatrix(m1.makeBasis(v1.crossVectors(y, z), y, z)),
      T = P.clone().addScaledVector(y, -0.085), // καρπός
      c = A.B["clavicle_" + s];
    if (c) {
      // ο ώμος ακολουθεί λίγο
      up.getWorldPosition(v1);
      const L = T.clone().sub(v1).length(),
        r = sat((L - 0.42) / 0.3) * 0.5;
      if (r > 0) aim(c, up, v1.clone().lerp(T, r * 0.35));
    }
    const O = up.getWorldPosition(V(0, 0, 0)),
      a = lo.getWorldPosition(V(0, 0, 0)).distanceTo(O),
      b = ha.getWorldPosition(V(0, 0, 0)).distanceTo(lo.getWorldPosition(V(0, 0, 0))),
      D = T.clone().sub(O),
      d = Math.min(D.length(), (a + b) * 0.985);
    D.normalize();
    const x = (a * a - b * b + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, a * a - x * x)),
      o = el ? V(...el) : V(sd * 0.8, -0.7, -0.2);
    o.addScaledVector(D, -o.dot(D)).normalize();
    aim(up, lo, O.clone().addScaledVector(D, x).addScaledVector(o, h));
    aim(lo, ha, O.clone().addScaledVector(D, d));
    // το μισό στρίψιμο της παλάμης το παίρνει ο πήχης, αλλιώς ο καρπός στρίβει σαν καραμέλα
    const n = ha.getWorldPosition(V(0, 0, 0)).sub(lo.getWorldPosition(V(0, 0, 0))).normalize(),
      now = ha.getWorldQuaternion(Q()),
      R = W.clone().multiply(now.invert()),
      p = n.dot(v1.set(R.x, R.y, R.z));
    let tw = 2 * Math.atan2(p, R.w);
    while (tw > Math.PI) tw -= 2 * Math.PI;
    while (tw < -Math.PI) tw += 2 * Math.PI;
    turn(lo, Q().setFromAxisAngle(n, tw * 0.55));
    face(ha, W);
  };
  // οι τιμές των κλειδιών τη στιγμή t
  const at = (K, t) => {
    const o = {};
    for (const [T, P] of K)
      for (const k in P) (o[k] = o[k] || []).push([T, P[k]]);
    for (const k in o) {
      const L = o[k];
      let i = 0;
      while (i < L.length - 1 && L[i + 1][0] <= t) i++;
      const a = L[i],
        b = L[Math.min(i + 1, L.length - 1)],
        u = a === b ? 0 : ss(a[0], b[0], t);
      o[k] = Array.isArray(a[1]) ? a[1].map((v, j) => mix(v, b[1][j], u)) : mix(a[1], b[1], u);
    }
    return o;
  };
  const F = V(), // τα μάτια, εκεί που θα καταλήξουν
    G = V(),
    look = V();
  const eyes = (K, out) => A.B.Head.localToWorld(out.set(0, 0, 0)).add(v1.set(...K.eye).applyQuaternion(A.B.Head.getWorldQuaternion(q1).multiply(q2.copy(A.h0).invert())));
  const pose = (K, t, first) => {
    const P = at(K.keys, t);
    A.list.forEach((b, i) => (b.quaternion.copy(A.base[i][0]), b.position.copy(A.base[i][1])));
    A.hold.position.set(P.x || 0, P.y || 0, P.z || 0);
    A.hold.updateMatrixWorld(true);
    const b = P.b || [0, 0, 0];
    ["spine_01", "spine_02", "spine_03"].forEach((n) => turn(A.B[n], Q().setFromEuler(E.set(b[0] * 0.33, b[1] * 0.33, b[2] * 0.33))));
    // το βλέμμα: πάντα πάνω στον παίκτη, όσο κι αν γέρνει
    eyes(K, G);
    if (first) look.set(0, G.y, 9);
    const h = P.h || [0, 0, 0],
      dir = look.clone().sub(G),
      W = Q().setFromEuler(E.set(h[0] - Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), h[1] + Math.atan2(dir.x, dir.z), h[2], "YXZ"));
    face(A.B.neck_01, A.B.neck_01.getWorldQuaternion(Q()).slerp(W.clone().multiply(A.n0), 0.45));
    face(A.B.Head, W.clone().multiply(A.h0));
    if (first) return eyes(K, F);
    const w = (q) => V(q[0] + F.x, q[1] + F.y, q[2] + F.z);
    ["r", "l"].forEach((q) => {
      if (!P[q]) return;
      const L = V(...P[q + "l"]).normalize(),
        e = V(...P[q + "e"]),
        T = K["grip" + q];
      if (T === undefined) return arm(q, w(P[q]), L, e); // άδειο χέρι: δάχτυλα, αντίχειρας
      e.addScaledVector(L, -e.dot(L)).normalize(); // με όπλο: προς τα πού δείχνει, προς τα πού η κόψη
      arm(q, w(P[q]), L.clone().multiplyScalar(Math.sin(T)).addScaledVector(e, Math.cos(T)), L.clone().multiplyScalar(Math.cos(T)).addScaledVector(e, -Math.sin(T)));
    });
    // ανοιχτά δάχτυλα, λίγο γαμψά· open: πόσο
    if (K.open) A.fing.forEach(([b, q]) => b.quaternion.copy(q).multiply(q1.setFromAxisAngle(v1.set(K.open[1], 0, 0), K.open[0])));
    if (P.jaw && A.B.jaw) turn(A.B.jaw, Q().setFromEuler(E.set(P.jaw, 0, 0)));
    return P;
  };

  // ---- Κάμερα και φώτα ----
  const lens = (K, k) => {
    const wd = VW(),
      ht = VH(),
      asp = wd / ht,
      // σε πιο στενή οθόνη η κάμερα κάνει λίγο πίσω, ώστε να χωρά και το όπλο
      fill = K.fill * Math.max(1, 2.1 / asp) * mix(1, 1.18, k), // και μαζί με τα κουμπιά, που παίρνουν το δεξί μέρος
      d = fill / 2 / Math.tan((eye.fov * Math.PI) / 360),
      a = K.at || [0.46, 0.45];
    eye.aspect = asp;
    eye.position.set(F.x + (K.cam ? K.cam[0] : 0), F.y + (K.cam ? K.cam[1] : 0), F.z + d);
    look.copy(eye.position);
    eye.rotation.set(0, 0, 0);
    eye.lookAt(F.x, F.y, F.z);
    eye.setViewOffset(wd, ht, (0.5 - mix(a[0], a[2] || a[0], k)) * wd, (0.5 - a[1]) * ht, wd, ht);
    eye.updateMatrixWorld(true);
  };
  const lamp = (l, q, k) => {
    l.color.set(q[0]).convertSRGBToLinear();
    l.intensity = q[1] * k;
    l.position.set(F.x + q[2], F.y + q[3], F.z + q[4]);
    l.updateMatrixWorld(true);
  };
  const light = (K, k, dim) => {
    const on = k * mix(1, 0.42, dim),
      rim = k * mix(1, 0.62, dim),
      key = lamps.s.find((l) => l.castShadow) || lamps.s[0];
    if (key) {
      lamp(key, K.key, on);
      key.angle = 0.42;
      key.target.position.set(F.x, F.y - 0.08, F.z);
      key.target.updateMatrixWorld(true);
    }
    [[K.low, on], [K.rim, rim], [K.rm2, rim], [K.arm, on]].forEach(([q, v], i) => q && lamp(lamps.p[i], q, v));
    lamps.a.forEach((l) => ((l.intensity = 0.05 * on), l.color.set(0x6a7080)));
    const z = K.haze || [0x2a0806, 1];
    haze.material.color.set(z[0]).convertSRGBToLinear().multiplyScalar(z[1] * rim);
    haze.position.set(F.x - 0.1, F.y - 0.1, F.z - 1.7);
    haze.scale.set(5.2, 2.9, 1);
  };

  // ---- Πορεία ----
  let K = null,
    cb = null,
    t0 = 0,
    last = 0,
    timer = 0,
    size = "",
    soft = 0;
  const NOW = () => performance.now();
  // Ισχύει μόνο για εκείνη τη στιγμή: αν ο παίκτης σωθεί, και αργότερα χαθεί από το κρύο, δεν φταίει αυτός.
  S.by = (g) => ((S.who = g), (S.hit = NOW()));
  // Στον Πόλο: όποιος στέκεται δίπλα του. Η Σκιά έχει ήδη κρυφτεί μόλις τον άγγιξε, μένει όμως εκεί που ήταν.
  const near = () => {
    if (LVL.on) return null;
    const d = (g) => Math.hypot(g.position.x - PL.x, g.position.z - PL.z),
      f = PRI.on ? null : AW.filter((q) => q.g.visible).sort((a, b) => d(a.g) - d(b.g))[0];
    if (f && d(f.g) < 1.7) return f.g;
    return !PRI.on && d(WATCH.g) < 1.4 ? WATCH.g : null;
  };
  const panel = () => {
    if (!cb) return;
    const f = cb;
    cb = null;
    clearTimeout(timer);
    if (S.brief) S.stop();
    else {
      S.cut = (NOW() - t0) / 1000;
      const o = $("ov");
      o.style.pointerEvents = "none"; // το ίδιο άγγιγμα δεν πατά και το κουμπί που μόλις φάνηκε
      setTimeout(() => (o.style.pointerEvents = ""), 220);
    }
    f();
  };
  const tap = () => S.on && NOW() - t0 > 250 && panel();
  S.show = (f, g) => {
    const who = g || (S.who && NOW() - S.hit < 400 ? S.who : null) || near();
    S.who = null;
    S.stop();
    const n = who && node(who),
      k = n && nameOf(n);
    if (!n || !ACT[k] || !n.wrap) return (S.kind = ""), false;
    try {
      S.alt = S.kind === k ? S.alt + 1 : 0; // δεύτερη φορά στη σειρά ο ίδιος: άλλη στάση, πιο σύντομα
      S.kind = k;
      K = S.alt % 2 ? again(ACT[k]) : ACT[k];
      S.short = S.alt > 0;
      mirror();
      A = copy(n.twin ? (twin = n.twin()) : n);
      box.add(A.hold);
      pose(K, 9, true);
      lens(K, 0);
      pose(K, 0);
    } catch (e) {
      console.error(e);
      S.stop();
      return false;
    }
    S.brief = !!g;
    scareId++; // ένα μικρό τρόμαγμα που έπαιζε ακόμη δεν μένει πάνω του
    $("scare").style.display = "none";
    S.on = true;
    S.n++;
    S.cut = 0;
    S.still = S.heard = false;
    S.t = 0;
    size = "";
    cb = f;
    t0 = NOW();
    timer = setTimeout(panel, S.short ? 1150 : 1900);
    document.documentElement.classList.add("caught");
    return true;
  };
  S.stop = () => {
    clearTimeout(timer);
    cb = null;
    if (!S.on && !A) return;
    S.on = false;
    wash();
    document.documentElement.classList.remove("caught");
  };
  // Μια στιγμή t: δική της συνάρτηση, ώστε κάθε καρέ να βγαίνει το ίδιο (δοκιμές, φωτογραφίες)
  const DARK = () => (S.short ? 0.12 : 0.34);
  S.frame = (t) => {
    const u = Math.max(0, t - DARK()) * (S.short ? 1.35 : 1),
      p = S.brief ? 0 : S.cut ? ss(S.cut, S.cut + 0.45, t) : 0;
    A.hold.visible = haze.visible = u > 0; // πρώτα τίποτα, ούτε τα μάτια
    lens(K, p);
    pose(K, u);
    light(K, ss(0, 0.22, u), Math.max(ss(1.75, 2.35, u), p));
  };
  S.draw = (dt) => {
    if (!S.brief && state !== "over") return void S.stop();
    S.t = (NOW() - t0) / 1000;
    if (!S.heard && S.t >= DARK()) (S.heard = true), screamSnd(S.short ? "brief" : true);
    const sz = VW() + "x" + VH();
    // ακίνητη εικόνα: ξαναβγαίνει δύο φορές το δευτερόλεπτο, για αλλαγή μεγέθους ή αν χαθεί η κάρτα γραφικών
    S.still = S.t > 3.1 && !(S.cut && S.t < S.cut + 0.6);
    if (S.still && sz === size && NOW() - last < 500) return;
    size = sz;
    last = NOW();
    S.frame(S.t);
    S.paint(dt);
  };
  S.paint = (dt) => (POST.on ? POST.render(dt, own) : rend.render(box, eye));
  S.scene = box;
  S.eye = eye; // για τις δοκιμές
  addEventListener("pointerdown", tap, true);
  S.tap = tap;
  return S;
})();
