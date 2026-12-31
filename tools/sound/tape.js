// Μαγνητόφωνο: ένα ψεύτικο AudioContext που γράφει κάθε κόμβο, κάθε αυτοματισμό και κάθε ήχο που ζητά το πραγματικό παιχνίδι
// μέσα στην προσομοίωση (tools/sim/boot.js), και μετά τα παίζει ο Chromium, ίδια και απαράλλαχτα, σε OfflineAudioContext.
//   const T = tape(); boot({ AC: T.AC }) … T.save("αρχείο")          ➜ αρχείο.json, αρχείο.bin
//   await render(["αρχείο"], { sr })                                  ➜ αρχείο.f32 (στερεοφωνικό, εναλλάξ)
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "../..");
// ποια γραμμή του παιχνιδιού ζήτησε τον ήχο (για τη λίστα των απότομων στιγμών, tools/sound/jumps.py)
const who = () => (new Error().stack.split("\n").slice(3).map((q) => (q.match(/js\/([\w-]+\.js):(\d+)/) || []).slice(1).join(":")).filter((q) => q && !/^08/.test(q))[0] || "");
const mp3 = {};
const decode = (f, sr) => mp3[f + sr] || (mp3[f + sr] = (() => { const b = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", String(sr), "-"], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); })());
function tape(o = {}) {
  const SR = o.sr || 22050, N = [], B = [], T = { N, B, SR, all: [] };
  T.AC = (clock) => {
    const now = () => clock.now / 1000;
    const param = (n, k, v) => {
      const p = { v, e: [] };
      n.p[k] = p;
      const put = (m) => (x, t) => {
        if (!Number.isFinite(x) || !Number.isFinite(t)) throw new TypeError("non-finite " + k + "." + m + " " + x + " " + t);
        p.e.push([m, x, t]);
      };
      return { __p: [n.id, k], get value() { return p.v; }, set value(x) { if (!Number.isFinite(x)) throw new TypeError("non-finite " + k); p.v = x; p.e.push(["s", x, now()]); }, setValueAtTime: put("s"), linearRampToValueAtTime: put("l"), exponentialRampToValueAtTime: put("e"), setTargetAtTime: (x, t, c) => p.e.push(["t", x, t, c]), cancelScheduledValues: (t) => p.e.push(["c", 0, t]) };
    };
    const node = (type, ps) => {
      const n = { id: N.length, type, p: {}, to: [], at: now() }, r = { __n: n, connect(q) { n.to.push(q.__p || (q.__n ? q.__n.id : -1)); return q; }, disconnect() {} };
      N.push(n);
      for (const k in ps) r[k] = param(n, k, ps[k]);
      return r;
    };
    const src = (r) => {
      const n = r.__n;
      r.onended = null;
      r.start = (t, off) => {
        if (t !== undefined && !Number.isFinite(t)) throw new TypeError("non-finite start " + t);
        n.t0 = Math.max(t || 0, now()); n.off = off || 0; if (r.sc) n.cls = r.sc; if (o.who) n.who = who();
        n.freq = n.p.frequency && n.p.frequency.e.length ? n.p.frequency.e[0][1] : undefined;
        if (r.buffer) {
          let i = B.indexOf(r.buffer); if (i < 0) i = B.push(r.buffer) - 1;
          n.buf = i; n.loop = !!r.loop; n.name = r.buffer.name || "";
          if (!r.loop) { const d = (r.buffer.duration - n.off) / (r.playbackRate ? r.playbackRate.value : 1); n.t1 = n.t0 + d; clock.timers.push({ id: clock.id++, at: n.t1 * 1000, f: () => { if (!n.done) (n.done = 1), r.onended && r.onended({}); } }); }
        }
      };
      r.stop = (t) => { t = Math.max(t || 0, now()); n.t1 = n.t1 === undefined ? t : Math.min(n.t1, t); clock.timers.push({ id: clock.id++, at: n.t1 * 1000, f: () => { if (!n.done) (n.done = 1), r.onended && r.onended({}); } }); };
      return r;
    };
    return class {
      constructor() { this.state = "running"; this.sampleRate = SR; this.destination = {}; T.ac = this; }
      get currentTime() { return now(); }
      suspend() { this.state = "suspended"; } resume() { this.state = "running"; }
      createOscillator() { const r = src(node("osc", { frequency: 440, detune: 0 })); Object.defineProperty(r, "type", { set(v) { r.__n.wave = v; }, get() { return r.__n.wave; } }); return r; }
      createGain() { return node("gain", { gain: 1 }); }
      createStereoPanner() { return node("pan", { pan: 0 }); }
      createBiquadFilter() { const r = node("bq", { frequency: 350, Q: 1, gain: 0 }); Object.defineProperty(r, "type", { set(v) { r.__n.kind = v; } }); return r; }
      createDelay() { return node("delay", { delayTime: 0 }); }
      createDynamicsCompressor() { return node("comp", { threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 }); }
      createWaveShaper() { const r = node("shape", {}); Object.defineProperty(r, "curve", { set(v) { r.__n.curve = Array.from(v); } }); return r; }
      createBuffer(c, n, sr) { const a = Array.from({ length: c }, () => new Float32Array(n)); return { a, sampleRate: sr, length: n, duration: n / sr, numberOfChannels: c, getChannelData: (i) => a[i] }; }
      createBufferSource() { return src(node("buf", { playbackRate: 1 })); }
      decodeAudioData(b, ok) { const a = decode(b.file, 44100), q = { a: [a], sampleRate: 44100, length: a.length, duration: a.length / 44100, numberOfChannels: 1, name: path.basename(b.file, ".mp3"), getChannelData: () => a }; ok && ok(q); return Promise.resolve(q); }
    };
  };
  T.names = (I) => { for (const k in I) { const i = I[k].buf ? B.indexOf(I[k].buf) : -1; if (i >= 0) N.forEach((n) => n.buf === i && (n.name = n.name || k)); } };
  T.save = (f, info) => {
    const used = B.map((b) => ({ sr: b.sampleRate, n: b.length, c: b.numberOfChannels, at: 0 }));
    let at = 0; const fd = fs.openSync(f + ".bin", "w");
    B.forEach((b, i) => { used[i].at = at; for (let c = 0; c < b.numberOfChannels; c++) { const a = b.getChannelData(c); fs.writeSync(fd, Buffer.from(a.buffer, a.byteOffset, a.length * 4)); at += a.length * 4; } });
    fs.closeSync(fd);
    fs.writeFileSync(f + ".json", JSON.stringify(Object.assign({ N, B: used }, info)));
  };
  return T;
}
// Τι κάνει η σελίδα: στήνει ξανά τους κόμβους ενός κομματιού 60 δευτερολέπτων (με 14 δευτ. πριν, που πετιούνται) και το παίζει.
const PAGE = async (name, t0, t1, sr) => {
  const M = (window.M = window.M || {});
  if (!M[name]) { M[name] = { j: await (await fetch("/" + name + ".json")).json(), b: await (await fetch("/" + name + ".bin")).arrayBuffer(), B: {} }; }
  const { j, b, B } = M[name], pre = 14, a = t0 - pre, len = t1 - a, C = new OfflineAudioContext(2, Math.round(len * sr), sr), R = {}, want = new Set();
  const live = j.N.filter((n) => n.t0 !== undefined && n.t0 < t1 && n.t0 >= a - 0.001 && (n.t1 === undefined || n.t1 > a)), walk = (n) => { if (want.has(n.id)) return; want.add(n.id); n.to.forEach((i) => (i.length ? walk(j.N[i[0]]) : i >= 0 && walk(j.N[i]))); };
  live.forEach(walk);
  j.N.filter((n) => n.t0 !== undefined && n.t0 < a && (n.loop || n.type === "osc") && (n.t1 === undefined || n.t1 > a)).forEach(walk); // σειρήνες
  const S = [];
  for (const id of want) {
    const n = j.N[id];
    let q;
    if (n.type === "osc") (q = C.createOscillator()), (q.type = n.wave || "sine");
    else if (n.type === "buf") {
      q = C.createBufferSource();
      if (!B[n.buf]) { const m = j.B[n.buf], x = C.createBuffer(m.c, m.n, m.sr); for (let c = 0; c < m.c; c++) x.getChannelData(c).set(new Float32Array(b, m.at + c * m.n * 4, m.n)); B[n.buf] = x; }
      q.buffer = B[n.buf]; q.loop = !!n.loop;
    } else if (n.type === "gain") q = C.createGain();
    else if (n.type === "pan") q = C.createStereoPanner();
    else if (n.type === "bq") (q = C.createBiquadFilter()), (q.type = n.kind || "lowpass");
    else if (n.type === "delay") q = C.createDelay();
    else if (n.type === "comp") q = C.createDynamicsCompressor();
    else if (n.type === "shape") (q = C.createWaveShaper()), n.curve && (q.curve = new Float32Array(n.curve));
    R[id] = q;
    for (const k in n.p) for (const [m, x, t, c] of n.p[k].e) {
      const u = Math.max(0, t - a);
      if (m === "s") n.p[k].e.length === 1 ? (q[k].value = x) : q[k].setValueAtTime(x, u);
      else if (m === "l") t > a && q[k].linearRampToValueAtTime(x, u);
      else if (m === "e") t > a && q[k].exponentialRampToValueAtTime(x || 1e-5, u);
      else if (m === "t") q[k].setTargetAtTime(x, u, c);
      else if (m === "c") q[k].cancelScheduledValues(u);
    }
    if (n.t0 !== undefined) S.push([q, n]);
  }
  for (const id of want) j.N[id].to.forEach((i) => R[id].connect(i.length ? R[i[0]][i[1]] : i < 0 ? C.destination : R[i]));
  S.forEach(([q, n]) => { n.type === "buf" ? q.start(Math.max(0, n.t0 - a), n.off || 0) : q.start(Math.max(0, n.t0 - a)); if (n.t1 !== undefined) q.stop(Math.max(0, n.t1 - a)); });
  const o = await C.startRendering(), L = o.getChannelData(0), Q = o.getChannelData(1), s = Math.round(pre * sr), out = new Float32Array((L.length - s) * 2);
  for (let i = s; i < L.length; i++) (out[(i - s) * 2] = L[i]), (out[(i - s) * 2 + 1] = Q[i]);
  await fetch("/put", { method: "POST", body: out });
  return out.length / 2;
};
async function render(files, o = {}) {
  const { chromium } = require(process.env.PW || "/home/claude/tools/node_modules/playwright"), sr = o.sr || 22050, dir = path.dirname(files[0]);
  let fd = 0;
  const S = http.createServer((q, r) => {
    if (q.method === "POST") { const c = []; q.on("data", (x) => c.push(x)); q.on("end", () => { fs.writeSync(fd, Buffer.concat(c)); r.end("ok"); }); return; }
    const f = path.join(q.url.startsWith("/game/") ? ROOT : dir, q.url.replace("/game/", "/")); fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.createReadStream(f).pipe(r) : r.end("<html></html>");
  }).listen(0);
  await new Promise((k) => S.once("listening", k));
  const br = await chromium.launch({ args: ["--no-sandbox"] }), out = {};
  try {
    for (const f of files) {
      const pg = await br.newPage(), name = path.basename(f), end = o.end || JSON.parse(fs.readFileSync(f + ".json")).end;
      await pg.goto("http://127.0.0.1:" + S.address().port + "/x");
      fd = fs.openSync(f + ".f32", "w");
      for (let t = o.from || 0; t < end; t += 60) await pg.evaluate("(" + PAGE + ")(" + JSON.stringify(name) + "," + t + "," + Math.min(end, t + 60) + "," + sr + ")");
      fs.closeSync(fd);
      await pg.close();
    }
    if (o.page) out.page = await o.page(await br.newPage(), "http://127.0.0.1:" + S.address().port);
  } finally { await br.close(); S.close(); }
  return out;
}
module.exports = { tape, render, decode, ROOT };
