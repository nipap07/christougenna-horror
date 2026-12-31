// Loads the real game scripts into a vm context with stubs. Audit only, read-only on the repo.
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
const REPO = path.join(__dirname, "../.."), T3 = process.env.THREE_DIR || path.join(REPO, "node_modules/three");
const makeDom = require("./dom.js");
const src = {};
const read = (f) => src[f] || (src[f] = fs.readFileSync(f, "utf8"));
module.exports = function boot(opt) {
  opt = opt || {};
  // SIM_MODELS=death: κάθε παιχνίδι της δοκιμής φορτώνει τα αληθινά αρχεία που ταιριάζουν, και μόνο αυτά
  if (!opt.models && process.env.SIM_MODELS) opt.models = new RegExp(process.env.SIM_MODELS);
  const clock = { now: 1000, timers: [], id: 1, raf: [] };
  const stats = { moCalls: 0, moRecords: 0, textSets: 0, styleSets: 0, classSets: 0, forcedLayout: 0, toast: [], osc: [], reloads: 0, errors: [], lsWrites: [], fetches: [], renders: 0 };
  const D = makeDom(clock, stats);
  const store = opt.store || new Map();
  if (!opt.first) store.set("sg_warn", "1"); // η κάρτα της πρώτης εκκίνησης έχει δικό της έλεγχο
  const ls = {
    getItem: (k) => { if (opt.lsThrow) throw new Error("SecurityError"); return store.has(k) ? store.get(k) : null; },
    setItem: (k, v) => { if (opt.lsThrow || opt.lsFull) throw new Error("QuotaExceededError"); store.set(k, String(v)); stats.lsWrites.push([clock.now, k, String(v)]); },
    removeItem: (k) => store.delete(k),
  };
  const winL = {};
  const loc = { search: opt.search || "", pathname: "/", reload() { stats.reloads++; }, get href() { return "/"; }, set href(v) { stats.reloads++; } };
  const node = () => {
    const p = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} };
    return p;
  };
  class AC {
    constructor() { this.state = "running"; this.sampleRate = 8000; this.destination = {}; }
    get currentTime() { return clock.now / 1000; }
    suspend() { this.state = "suspended"; } resume() { this.state = "running"; }
    createOscillator() { const o = { type: "", frequency: node(), detune: node(), connect() {}, start: () => { stats.osc.push({ t: clock.now, f: o.frequency.value, type: o.type, o }); o.playing = true; }, stop: (t) => { if (t === undefined) o.playing = false; else o.until = t * 1000; } }; return o; }
    createGain() { return { gain: node(), connect() {}, disconnect() {} }; }
    createDynamicsCompressor() { return { connect() {} }; }
    createBuffer(c, n) { const a = new Float32Array(Math.max(1, Math.min(n, 4))); return { getChannelData: () => a }; }
    createBufferSource() { return { connect() {}, start() {}, stop() {} }; }
    createWaveShaper() { return { connect() {} }; }
    createBiquadFilter() { return { frequency: node(), Q: node(), connect() {} }; }
    createDelay() { return { delayTime: node(), connect() {} }; }
  }
  clock.loadImages = !!opt.models;
  const W = (opt.w || 852), H = (opt.h || 393);
  const g = {
    console: { log: console.log, warn() {}, error: (...a) => stats.errors.push(a.map((x) => (x && x.stack) || String(x)).join(" ")) },
    document: D.document, MutationObserver: D.MutationObserver, NodeFilter: { SHOW_TEXT: 4 },
    localStorage: ls, location: loc, navigator: { maxTouchPoints: 5, userAgent: "iPhone", language: "el" }, screen: {},
    innerWidth: W, innerHeight: H, devicePixelRatio: 3, ontouchstart: null,
    performance: { now: () => clock.now },
    setTimeout: (f, ms) => { const id = clock.id++; clock.timers.push({ id, at: clock.now + (ms || 0), f }); return id; },
    clearTimeout: (id) => { clock.timers = clock.timers.filter((t) => t.id !== id); },
    setInterval: (f, ms) => { const id = clock.id++; clock.timers.push({ id, at: clock.now + ms, f, every: ms }); return id; },
    clearInterval: (id) => { clock.timers = clock.timers.filter((t) => t.id !== id); },
    requestAnimationFrame: (f) => { clock.raf.push(f); return clock.id++; },
    cancelAnimationFrame() {},
    addEventListener: (t, f) => (winL[t] = winL[t] || []).push(f), removeEventListener() {}, dispatchEvent() {},
    AudioContext: opt.AC ? opt.AC(clock) : AC, // opt.AC: άλλο συνθεσάιζερ, π.χ. αυτό που καταγράφει (tools/sound/tape.js)
    PointerEvent: function (type, o) { Object.assign(this, { type, pointerType: "", pointerId: 1, clientX: 0, clientY: 0 }, o); },
    Image: function () { const e = D.document.createElement("img"); return e; },
    ImageData: function (a, w, h) { this.data = a; this.width = w; this.height = h; },
    XMLHttpRequest: opt.models ? function () {
      const l = {}, self = this; let url = "";
      this.open = (m, u) => (url = u); this.setRequestHeader = () => {}; this.overrideMimeType = () => {}; this.status = 200;
      this.addEventListener = (t, f) => (l[t] = f);
      this.send = () => { clock.timers.push({ id: clock.id++, at: clock.now + 5, f: () => { try { if (opt.models.test && !opt.models.test(url)) throw 0; const b = fs.readFileSync(path.join(REPO, url)); self.response = new ctx.Uint8Array(b).buffer; } catch (e) { self.status = 404; } l.load && l.load.call(self, {}); } }); };
    } : function () { return { open() {}, send() {}, setRequestHeader() {}, addEventListener() {}, overrideMimeType() {} }; },
    fetch: (u) => { stats.fetches.push(u); if (opt.fetchFail) return Promise.reject(new Error("offline")); return Promise.resolve({ json: () => Promise.resolve(JSON.parse(read(path.join(REPO, u)))) }); },
    Path2D: function () {},
    URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, TextDecoder, Blob: function () {}, self: null,
  };
  if (!opt.stages) g.SG_NOSTAGE = true; // χωρίς μοντέλα δεν υπάρχει τίποτα να περιμένει (js/40b-stages.js)· τα στάδια τα ελέγχει το load.test.js
  g.window = g; g.self = g; g.globalThis = g;
  const ctx = vm.createContext(g);
  ctx.Uint8Array = vm.runInContext('Uint8Array', ctx);
  // page
  const html = read(REPO + "/index.html").replace(/<script[^>]*>[\s\S]*?<\/script>/g, "");
  D.parse(html, D.document);
  D.document.documentElement = D.document.querySelector("html");
  D.document.body = D.document.querySelector("body");
  // three
  vm.runInContext(read(T3 + "/build/three.js"), ctx, { filename: "three.js" });
  vm.runInContext(`
    THREE.WebGLRenderer = function (p) {
      p = p || {};
      this.domElement = p.canvas || document.createElement("canvas");
      this.shadowMap = { enabled: false }; this.extensions = { has: () => false, get: () => null };
      this.capabilities = { isWebGL2: true, getMaxAnisotropy: () => 8, precision: "highp" };
      let pr = 1; const self = this; this.calls = 0;
      this.setPixelRatio = (v) => { pr = v; }; this.getPixelRatio = () => pr; this.setSize = () => {};
      this.setClearColor = () => {}; this.getClearAlpha = () => 1; this.setClearAlpha = () => {}; this.clear = () => {};
      this.getRenderTarget = () => null; this.setRenderTarget = () => {}; this.readRenderTargetPixels = () => {};
      this.setScissorTest = () => {}; this.setViewport = () => {}; this.setScissor = () => {};
      this.compile = () => {}; this.initTexture = () => {};
      this.render = (s, c) => { self.calls++; ${opt.matrices ? "s.updateMatrixWorld();" : ""} }; // opt.matrices: οι πόρτες που ανοίγουν αλλάζουν θέση και για την ακτίνα της κάμερας
    };`, ctx);
  if (!opt.noLoaders)
    for (const f of ["loaders/GLTFLoader.js", "utils/SkeletonUtils.js"]) vm.runInContext(read(T3 + "/examples/js/" + f), ctx, { filename: f });
  const files = [...read(REPO + "/index.html").matchAll(/<script src="(js\/[^"]+)"/g)].map((m) => m[1]);
  for (const f of files) { let code = read(path.join(REPO, f)); if (opt.patch) for (const [pf, a, b] of opt.patch) if (pf === f) { if (code.split(a).length !== 2) throw new Error("patch does not match once: " + pf + " :: " + a.slice(0, 60)); code = code.replace(a, () => b); } vm.runInContext(code, ctx, { filename: f }); D.flushMO(); }
  (winL.DOMContentLoaded || []).forEach((f) => { f({}); D.flushMO(); });
  const ev = (code) => vm.runInContext(code, ctx);
  const G = {
    ctx, ev, clock, stats, D, store, winL,
    async micro() { for (let i = 0; i < 12; i++) await null; D.flushMO(); },
    fireTimers() {
      for (;;) {
        const due = clock.timers.filter((t) => t.at <= clock.now).sort((a, b) => a.at - b.at)[0];
        if (!due) return;
        if (due.every) due.at += due.every; else clock.timers = clock.timers.filter((t) => t !== due);
        try { due.f(); } catch (e) { stats.errors.push("timer: " + e.stack); }
        D.flushMO();
      }
    },
    frame(ms) {
      ms = ms || 1000 / 60; clock.now += ms; G.fireTimers();
      if (opt.models && opt.models.test) ev("JOBS.one()"); // τα στάδια είναι κλειστά, άρα κανείς άλλος δεν στήνει ό,τι κατέβηκε
      const q = clock.raf; clock.raf = [];
      for (const f of q) { try { f(clock.now); } catch (e) { stats.errors.push("raf: " + e.stack); } D.flushMO(); }
    },
    async run(sec, each) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { G.frame(); if (each && each(i) === false) return i; if (i % 20 === 0) await G.micro(); } await G.micro(); return n; },
    click(sel) { const e = D.document.querySelector(sel); if (!e) throw new Error("no " + sel); e.dispatchEvent({ type: "click", clientX: 420, clientY: 200 }); D.flushMO(); return e; },
    $: (id) => D.document.getElementById(id),
  };
  return G;
};
