// ΔΟΚΙΜΗ, κλειστή· ανοίγει με ?astc στη διεύθυνση. Υφές ASTC: μένουν συμπιεσμένες και μέσα στην κάρτα γραφικών, εννέα φορές
// μικρότερες (6×6). Τα αρχεία τα βγάζει το tools/pack-gpu.py. Αν η συσκευή δεν τις ξέρει, ή αν κάποιο αρχείο λείψει ή
// βγει λάθος, φορτώνει η κανονική εικόνα.
const GPUTEX = (() => {
  const HAS = { snow_2k_diff: 1, snow_2k_nor: 1, mon_demios_0: 1, mon_demios_1: 1, mon_demios_2: 1 },
    S = { on: false, can: false, used: 0, bad: 0, why: "" };
  const want = /[?&]astc\b/.test(location.search);
  // Τι λέει η συσκευή. Με ?astc και μια αληθινή δοκιμή: ένα μπλοκ 6×6 με ένα χρώμα ανεβαίνει χωρίς λάθος;
  try {
    const G = rend.getContext && rend.getContext(),
      X = G && G.getExtension("WEBGL_compressed_texture_astc");
    if (!X) S.why = "no astc";
    else if (X.getSupportedProfiles && !X.getSupportedProfiles().includes("ldr")) S.why = "no ldr";
    else if (!want) S.can = true;
    else {
      const t = G.createTexture();
      while (G.getError()) if (G.isContextLost()) break;
      G.bindTexture(G.TEXTURE_2D, t);
      G.compressedTexImage2D(G.TEXTURE_2D, 0, X.COMPRESSED_RGBA_ASTC_6x6_KHR, 6, 6, 0, new Uint8Array([0xfc, 0xfd, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0, 0x80, 0, 0x80, 0, 0x80, 0xff, 0xff]));
      S.can = G.getError() === 0;
      if (!S.can) S.why = "upload error";
      G.bindTexture(G.TEXTURE_2D, null);
      G.deleteTexture(t);
      rend.resetState(); // πειράξαμε την κάρτα πίσω από την πλάτη του three
    }
  } catch (e) {
    S.why = String(e.message || e).slice(0, 40);
  }
  S.on = S.can && LOAD.http && typeof DecompressionStream === "function" && want;
  S.has = (n) => S.on && !!HAS[n];
  // Αρχείο ➜ υφή, ή λάθος. Κάθε αριθμός της κεφαλίδας ελέγχεται πριν φτάσει στην κάρτα γραφικών.
  S.read = (b) => {
    const D = new DataView(b);
    if (b.byteLength < 32 || D.getUint32(0) !== 0x41465458) throw new Error("astx: header");
    const bx = D.getUint8(4),
      by = D.getUint8(5),
      n = D.getUint8(6),
      w = D.getUint32(8, true),
      h = D.getUint32(12, true),
      F = THREE["RGBA_ASTC_" + bx + "x" + by + "_Format"];
    if (!F || !w || !h || w > 4096 || h > 4096 || n !== 1 + Math.floor(Math.log2(Math.max(w, h)))) throw new Error("astx: numbers");
    const M = [];
    let at = 16;
    for (let i = 0; i < n; i++) {
      const mw = Math.max(1, w >> i),
        mh = Math.max(1, h >> i),
        len = Math.ceil(mw / bx) * Math.ceil(mh / by) * 16;
      if (at + len > b.byteLength) throw new Error("astx: short");
      M.push({ data: new Uint8Array(b, at, len), width: mw, height: mh });
      at += len;
    }
    const t = new THREE.CompressedTexture(M, w, h, F, THREE.UnsignedByteType);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  };
  S.load = (name, ok, no) => {
    const u = "assets/gpu/" + name + ".astx.gz",
      F = LOAD.ask(u, LOAD.fetch(u, "arrayBuffer", true), (b) =>
        JOBS.push(u, () => {
          try {
            const t = S.read(b);
            S.used++;
            ok(t);
          } catch (e) {
            S.bad++;
            no(e);
          } finally {
            LOAD.end(F);
          }
        }), (e) => (S.bad++, no(e)));
  };
  return S;
})();
