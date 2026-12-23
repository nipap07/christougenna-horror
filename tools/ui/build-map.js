// Φτιάχνει το tools/ui/arctic-map.svg: ο χάρτης της Αρκτικής στην οθόνη επιλογής πίστας. Το παιχνίδι δείχνει
// την εικόνα του (assets/ui/arctic-map.webp, 2560 εικονοστοιχεία πλάτος), για να ανοίγει αμέσως σε κινητό:
//   ανοίγεις το svg σε browser στο ίδιο μέγεθος, το φωτογραφίζεις και το αποθηκεύεις ως webp (ποιότητα 82).
// Ακτογραμμές: Natural Earth (κοινό κτήμα), μέσα από το πακέτο world-atlas. Προβολή: αζιμουθιακή ισαπέχουσα
// με κέντρο τον Βόρειο Πόλο. Οι σταθερές K και ROT είναι ίδιες με του js/14c-map.js, που βάζει τις πινέζες.
//
//   npm i --prefix <φάκελος> world-atlas topojson-client d3-geo d3-geo-projection
//   node tools/ui/build-map.js <φάκελος>/node_modules
const path = require("path"),
  fs = require("fs"),
  { pathToFileURL } = require("url");
const NM = path.resolve(process.argv[2] || "node_modules");
const K = 14, // μονάδες του χάρτη ανά μοίρα γεωγραφικού πλάτους
  ROT = 0, // πόσες μοίρες στρίβει ο χάρτης· 0: ο μεσημβρινός του Γκρίνουιτς κοιτάζει κάτω
  W = 1960,
  H = 900;
(async () => {
  const imp = (n) => import(pathToFileURL(path.join(NM, n)).href),
    geo = await imp("d3-geo/dist/d3-geo.mjs"),
    prj = await imp("d3-geo-projection/dist/d3-geo-projection.mjs"),
    topo = await imp("topojson-client/src/index.js"),
    atlas = JSON.parse(fs.readFileSync(path.join(NM, "world-atlas/land-50m.json"), "utf8"));
  const p = geo.geoAzimuthalEquidistant().rotate([-ROT + 0.03, -90]).scale((K * 180) / Math.PI).translate([0, 0]).clipAngle(74).precision(0.5);
  const land = prj.geoProject(topo.feature(atlas, atlas.objects.land), p);
  // απλοποίηση (Douglas–Peucker) και πέταμα των πολύ μικρών νησιών
  const dp = (P, e) => {
    const keep = new Uint8Array(P.length);
    keep[0] = keep[P.length - 1] = 1;
    const st = [[0, P.length - 1]];
    while (st.length) {
      const [a, b] = st.pop();
      let m = 0,
        mi = -1;
      const dx = P[b][0] - P[a][0],
        dy = P[b][1] - P[a][1],
        L = Math.hypot(dx, dy) || 1e-9;
      for (let i = a + 1; i < b; i++) {
        const d = L < 1e-6 ? Math.hypot(P[i][0] - P[a][0], P[i][1] - P[a][1]) : Math.abs((P[i][0] - P[a][0]) * dy - (P[i][1] - P[a][1]) * dx) / L;
        if (d > m) (m = d), (mi = i);
      }
      if (m > e) (keep[mi] = 1), st.push([a, mi], [mi, b]);
    }
    return P.filter((_, i) => keep[i]);
  };
  const area = (P) => Math.abs(P.reduce((s, q, i) => s + q[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * q[1], 0) / 2);
  const rings = [];
  const walk = (g) => {
    if (g.type === "Polygon") g.coordinates.forEach((r) => rings.push(r));
    else if (g.type === "MultiPolygon") g.coordinates.forEach((q) => q.forEach((r) => rings.push(r)));
    else if (g.type === "GeometryCollection") g.geometries.forEach(walk);
    else if (g.type === "Feature") walk(g.geometry);
    else if (g.type === "FeatureCollection") g.features.forEach(walk);
  };
  walk(land);
  let d = "",
    n = 0;
  const X = W / 2 + 60,
    Y = H / 2 + 60;
  rings.forEach((r) => {
    if (area(r) < 9) return;
    // δύο μισά: ένας κλειστός δακτύλιος έχει ίδια αρχή και τέλος
    const h = r.length >> 1,
      q = dp(r.slice(0, h + 1), 0.9).concat(dp(r.slice(h), 0.9).slice(1));
    if (q.length < 4 || q.every((v) => Math.abs(v[0]) > X || Math.abs(v[1]) > Y)) return;
    let lx = Math.round(q[0][0]),
      ly = Math.round(q[0][1]);
    d += "M" + lx + " " + ly + "l";
    for (let i = 1; i < q.length; i++) {
      const x = Math.round(q[i][0]),
        y = Math.round(q[i][1]);
      if (x === lx && y === ly) continue;
      d += x - lx + " " + (y - ly) + " ";
      lx = x;
      ly = y;
      n++;
    }
    d = d.trim() + "z";
  });
  // πλέγμα: παράλληλοι ανά 10°, μεσημβρινοί ανά 30°
  let grid = "";
  for (let a = 10; a <= 70; a += 10) grid += `<circle r="${a * K}"${a === 20 ? ' stroke-dasharray="2 7" stroke-opacity=".9"' : ""}/>`;
  for (let a = 0; a < 360; a += 30) {
    const t = (a * Math.PI) / 180;
    grid += `<path d="M${(Math.sin(t) * K * 3).toFixed(0)} ${(Math.cos(t) * K * 3).toFixed(0)}L${(Math.sin(t) * 1100).toFixed(0)} ${(Math.cos(t) * 1100).toFixed(0)}"/>`;
  }
  // θαλάσσιος πάγος γύρω από τον πόλο: ακανόνιστο περίγραμμα, δύο στρώσεις
  const ice = (r0, s) => {
    let q = "";
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2,
        r = r0 * (1 + 0.1 * Math.sin(t * 3 + s) + 0.06 * Math.sin(t * 7 + s * 2) + 0.035 * Math.sin(t * 17 + s * 3) + 0.02 * Math.sin(t * 31 + s));
      q += (i ? "L" : "M") + (Math.cos(t) * r).toFixed(0) + " " + (Math.sin(t) * r).toFixed(0);
    }
    return q + "z";
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="s" cx="0" cy="0" r="1000" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b3850"/><stop offset=".3" stop-color="#102539"/><stop offset=".65" stop-color="#081523"/><stop offset="1" stop-color="#03070d"/></radialGradient>
<radialGradient id="l" cx="0" cy="0" r="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#77899a"/><stop offset=".3" stop-color="#4c5a66"/><stop offset=".5" stop-color="#2c363d"/><stop offset="1" stop-color="#12171a"/></radialGradient>
<radialGradient id="v" cx="0" cy="0" r="1" gradientTransform="scale(1060 560)" gradientUnits="userSpaceOnUse"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#020308" stop-opacity=".92"/></radialGradient>
<filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".022 .03" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 .6  0 0 0 0 .7  0 0 0 0 .8  0 0 0 .9 -.36"/></filter>
</defs>
<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" fill="url(#s)"/>
<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" filter="url(#t)" opacity=".28"/>
<path d="${d}" fill="none" stroke="#5fb0e0" stroke-width="18" stroke-opacity=".3" filter="url(#g)"/>
<path d="${ice(196, 1.3)}" fill="#cfe2ef" fill-opacity=".1"/><path d="${ice(140, 4.1)}" fill="#e6f1f8" fill-opacity=".15" stroke="#fff" stroke-opacity=".3" stroke-dasharray="3 6"/>
<g fill="none" stroke="#9cc4dc" stroke-opacity=".2" stroke-width="1.2">${grid}</g>
<path d="${d}" fill="url(#l)" stroke="#bcd6e6" stroke-opacity=".62" stroke-width="1.4" stroke-linejoin="round"/>
<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" filter="url(#t)" opacity=".16"/>
<rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" fill="url(#v)"/>
</svg>
`;
  const out = path.join(__dirname, "arctic-map.svg");
  fs.writeFileSync(out, svg);
  console.log("σημεία " + n + ", " + (svg.length / 1024).toFixed(0) + " KB");
  const at = { pole: [90, 0], lapland: [67.8, 26], iceland: [64.9, -18.6], greenland: [72, -40], alaska: [64.5, -150], siberia: [66, 105], canada: [65, -100] };
  for (const k in at) {
    const t = ((at[k][1] + ROT) * Math.PI) / 180,
      r = (90 - at[k][0]) * K;
    console.log(k, (Math.sin(t) * r).toFixed(0), (Math.cos(t) * r).toFixed(0), p([at[k][1], at[k][0]]).map((v) => v.toFixed(0)).join(","));
  }
})();
