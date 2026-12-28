// Mini DOM + fake clock, only for auditing. Not part of the game.
"use strict";
const VOID = new Set(["img", "br", "input", "meta", "link", "hr"]);
const ENT = { "&nbsp;": "\u00a0", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const dec = (s) => s.replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => ENT[m]);
module.exports = function makeDom(clock, stats) {
  const observers = [];
  let queue = [];
  const note = (rec) => {
    for (const o of observers)
      for (const w of o.watch) {
        const hit = w.node === rec.target || (w.opt.subtree && w.node.contains && w.node.contains(rec.target));
        if (!hit) continue;
        if (rec.type === "childList" && !w.opt.childList) continue;
        if (rec.type === "characterData" && !w.opt.characterData) continue;
        o.q.push(rec);
        break;
      }
  };
  class MutationObserver {
    constructor(cb) { this.cb = cb; this.watch = []; this.q = []; observers.push(this); }
    observe(node, opt) { this.watch.push({ node, opt }); }
    disconnect() { this.watch = []; }
  }
  const flushMO = () => {
    let n = 0;
    for (;;) {
      const o = observers.find((x) => x.q.length);
      if (!o) return n;
      const q = o.q; o.q = [];
      n++; stats.moCalls++; stats.moRecords += q.length;
      o.cb(q, o);
      if (n > 2000) throw new Error("observer loop does not settle");
    }
  };
  class Node_ {
    constructor(type) { this.nodeType = type; this.childNodes = []; this.parentNode = null; this._l = {}; }
    get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
    contains(o) { for (let n = o; n; n = n.parentNode) if (n === this) return true; return false; }
    replaceWith(...ns) {
      const p = this.parentNode; if (!p) return;
      const i = p.childNodes.indexOf(this);
      ns.forEach((n) => { if (n.parentNode) n.parentNode.childNodes = n.parentNode.childNodes.filter((x) => x !== n); n.parentNode = p; });
      p.childNodes.splice(i, 1, ...ns); this.parentNode = null;
      note({ type: "childList", target: p, addedNodes: ns, removedNodes: [this] });
    }
    addEventListener(t, f, o) { (this._l[t] = this._l[t] || []).push(f); }
    removeEventListener(t, f) { this._l[t] = (this._l[t] || []).filter((x) => x !== f); }
    dispatchEvent(e) {
      e.target = e.target || this;
      e.preventDefault = e.preventDefault || (() => {});
      for (let n = this; n; n = n.parentNode) {
        const h = n["on" + e.type];
        if (typeof h === "function") h.call(n, e);
        (n._l[e.type] || []).slice().forEach((f) => f.call(n, e));
      }
      return true;
    }
    get textContent() { return this.nodeType === 3 ? this._v : this.childNodes.map((c) => c.textContent).join(""); }
    set textContent(v) {
      if (this.nodeType === 3) { this.nodeValue = v; return; }
      stats.textSets++;
      const old = this.childNodes; old.forEach((c) => (c.parentNode = null));
      this.childNodes = [];
      const add = [];
      v = v == null ? "" : String(v);
      if (v !== "") { const t = new Text_(v); t.parentNode = this; this.childNodes.push(t); add.push(t); }
      if (old.length || add.length) note({ type: "childList", target: this, addedNodes: add, removedNodes: old });
    }
  }
  class Text_ extends Node_ {
    constructor(v) { super(3); this._v = v; }
    get nodeValue() { return this._v; }
    set nodeValue(v) { this._v = String(v); note({ type: "characterData", target: this, addedNodes: [], removedNodes: [] }); }
    remove() { this.parentNode && this.parentNode.removeChild(this); }
  }
  const mkStyle = () => {
    const s = {};
    return new Proxy(s, {
      get: (t, k) => {
        if (k === "setProperty") return (a, b) => (t[a] = b);
        if (k === "cssText") return Object.entries(t).map((e) => e[0] + ":" + e[1]).join(";");
        return k in t ? t[k] : typeof k === "string" ? "" : undefined;
      },
      set: (t, k, v) => {
        if (k === "cssText") {
          for (const q of Object.keys(t)) delete t[q];
          String(v).split(";").forEach((p) => { const i = p.indexOf(":"); if (i > 0) t[p.slice(0, i).trim().replace(/-([a-z])/g, (m, c) => c.toUpperCase())] = p.slice(i + 1).trim(); });
        } else { stats.styleSets++; t[k] = String(v); }
        return true;
      },
    });
  };
  const parseSel = (sel) =>
    sel.split(",").map((s) => {
      const out = []; let comb = " ";
      s.trim().replace(/>/g, " > ").split(/\s+/).forEach((tok) => {
        if (tok === ">") { comb = ">"; return; }
        const c = { comb, tag: null, id: null, cls: [], at: [] }; comb = " ";
        const re = /^([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="?([^"\]]*)"?)?\]|:[\w-]+(\([^)]*\))?/g; let m;
        while ((m = re.exec(tok))) {
          if (m[1]) c.tag = m[1].toLowerCase(); else if (m[2]) c.id = m[2]; else if (m[3]) c.cls.push(m[3]); else if (m[4]) c.at.push([m[4], m[5]]);
          if (re.lastIndex === m.index) re.lastIndex++;
        }
        out.push(c);
      });
      return out;
    });
  const cache = {};
  const sel_ = (s) => cache[s] || (cache[s] = parseSel(s));
  const one = (el, c) => (!c.tag || el.tagName.toLowerCase() === c.tag) && (!c.id || el.id === c.id) && c.cls.every((k) => el.classList.contains(k)) && c.at.every((a) => el.hasAttribute(a[0]) && (a[1] === undefined || el.getAttribute(a[0]) === a[1]));
  const matchSeq = (el, seq) => {
    const go = (e, i) => {
      if (!one(e, seq[i])) return false;
      if (i === 0) return true;
      if (seq[i].comb === ">") return e.parentElement ? go(e.parentElement, i - 1) : false;
      for (let p = e.parentElement; p; p = p.parentElement) if (go(p, i - 1)) return true;
      return false;
    };
    return go(el, seq.length - 1);
  };
  const ctx2d = () => {
    const g = { addColorStop() {} };
    const o = { canvas: null };
    return new Proxy(o, {
      get: (t, k) => {
        if (k in t) return t[k];
        if (k === "createLinearGradient" || k === "createRadialGradient" || k === "createPattern") return () => g;
        if (k === "createImageData" || k === "getImageData") return (a, b, c, d) => { const w = c || a, h = d || b; return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; };
        if (k === "measureText") return () => ({ width: 10 });
        return typeof k === "string" ? () => {} : undefined;
      },
      set: (t, k, v) => ((t[k] = v), true),
    });
  };
  class Element_ extends Node_ {
    constructor(tag) {
      super(1); this.tagName = tag.toUpperCase(); this.localName = tag; this.attrs = {}; this.style = mkStyle();
      this.scrollLeft = 0; this.scrollTop = 0; this.clientWidth = 300; this.clientHeight = 200; this.scrollWidth = 1700; this.scrollHeight = 1700; this.offsetLeft = 0; this.offsetHeight = 100;
      const self = this;
      this.classList = {
        get _s() { return (self.attrs.class || "").split(/\s+/).filter(Boolean); },
        contains(c) { return this._s.includes(c); },
        add(...a) { self.attrs.class = [...new Set(this._s.concat(a))].join(" "); },
        remove(...a) { self.attrs.class = this._s.filter((x) => !a.includes(x)).join(" "); },
        toggle(c, f) { const on = f === undefined ? !this.contains(c) : !!f; on ? this.add(c) : this.remove(c); return on; },
      };
      this.dataset = new Proxy({}, {
        get: (t, k) => (typeof k === "string" ? self.attrs["data-" + k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())] : undefined),
        set: (t, k, v) => ((self.attrs["data-" + k] = String(v)), true),
      });
      if (tag === "canvas") { this.width = 300; this.height = 150; }
    }
    get offsetWidth() { stats.forcedLayout++; return 100; }
    get id() { return this.attrs.id || ""; } set id(v) { this.attrs.id = String(v); }
    get className() { return this.attrs.class || ""; } set className(v) { stats.classSets++; this.attrs.class = String(v); if (this.id === "gToast") stats.toast.push([clock.now, this.attrs.class, this.textContent]); }
    get children() { return this.childNodes.filter((c) => c.nodeType === 1); }
    get firstChild() { return this.childNodes[0] || null; }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    removeAttribute(k) { delete this.attrs[k]; }
    hasAttribute(k) { return k in this.attrs; }
    get placeholder() { return this.attrs.placeholder || ""; } set placeholder(v) { this.attrs.placeholder = v; }
    get src() { return this.attrs.src || ""; }
    set src(v) { this.attrs.src = String(v); if (clock.loadImages && this.localName === "img") { this.width = this.height = this.naturalWidth = /^data:image\/webp/.test(v) ? 1 : 1024; this.complete = true; clock.timers.push({ id: clock.id++, at: clock.now + 5, f: () => this.dispatchEvent({ type: "load" }) }); } }
    get value() { return this._val || ""; } set value(v) { this._val = v; }
    appendChild(n) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.push(n); note({ type: "childList", target: this, addedNodes: [n], removedNodes: [] }); return n; }
    prepend(n) { n.parentNode = this; this.childNodes.unshift(n); note({ type: "childList", target: this, addedNodes: [n], removedNodes: [] }); }
    removeChild(n) { this.childNodes = this.childNodes.filter((x) => x !== n); n.parentNode = null; note({ type: "childList", target: this, addedNodes: [], removedNodes: [n] }); return n; }
    remove() { this.parentNode && this.parentNode.removeChild(this); }
    get innerHTML() { return this.childNodes.map((c) => (c.nodeType === 3 ? c._v : c.outerHTML)).join(""); }
    get outerHTML() { return "<" + this.localName + Object.entries(this.attrs).map((a) => " " + a[0] + '="' + a[1] + '"').join("") + ">" + this.innerHTML + "</" + this.localName + ">"; }
    set innerHTML(h) {
      const old = this.childNodes; old.forEach((c) => (c.parentNode = null)); this.childNodes = [];
      const add = parse(String(h), this);
      note({ type: "childList", target: this, addedNodes: add, removedNodes: old });
    }
    get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
    insertAdjacentHTML(p, h) { const n0 = this.childNodes.length, add = parse(String(h), this); if (p === "afterbegin") this.childNodes = this.childNodes.slice(n0).concat(this.childNodes.slice(0, n0)); note({ type: "childList", target: this, addedNodes: add, removedNodes: [] }); }
    matches(s) { return sel_(s).some((q) => matchSeq(this, q)); }
    closest(s) { for (let e = this; e; e = e.parentElement) if (e.matches(s)) return e; return null; }
    querySelectorAll(s) { const q = sel_(s), out = []; const go = (n) => n.childNodes.forEach((c) => { if (c.nodeType !== 1) return; if (q.some((z) => matchSeq(c, z))) out.push(c); go(c); }); go(this); return out; }
    querySelector(s) { return this.querySelectorAll(s)[0] || null; }
    getContext() { return this._c || (this._c = ctx2d()); }
    toDataURL() { return "data:image/png;base64,AAAA"; }
    getBoundingClientRect() { return { left: 400, top: 180, right: 440, bottom: 220, width: 40, height: 40, x: 400, y: 180 }; }
    setPointerCapture() {} releasePointerCapture() {} focus() {} blur() {}
  }
  function parse(h, parent) {
    const top = []; const stack = [parent];
    const re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[\w:@.-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g; let m;
    while ((m = re.exec(h))) {
      const cur = stack[stack.length - 1];
      if (m[5] !== undefined) { const t = new Text_(dec(m[5])); t.parentNode = cur; cur.childNodes.push(t); if (cur === parent) top.push(t); }
      else if (m[2]) {
        const e = new Element_(m[2]);
        (m[3] || "").replace(/([\w:@.-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g, (z, k, a, b, c) => { const v = a !== undefined ? a : b !== undefined ? b : c || ""; if (k === "style") e.style.cssText = v; else e.attrs[k] = dec(v); return ""; });
        e.parentNode = cur; cur.childNodes.push(e); if (cur === parent) top.push(e);
        if (!m[4] && !VOID.has(m[2].toLowerCase())) stack.push(e);
      } else if (m[1]) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].localName.toLowerCase() === m[1].toLowerCase()) { stack.length = i; break; } }
    }
    return top;
  }
  const document = new Element_("#document"); document.nodeType = 9;
  document.createElement = (t) => new Element_(t);
  document.createElementNS = (ns, t) => new Element_(t);
  document.createTextNode = (t) => new Text_(t);
  document.getElementById = (id) => { const go = (n) => { for (const c of n.childNodes) { if (c.nodeType !== 1) continue; if (c.attrs.id === id) return c; const r = go(c); if (r) return r; } return null; }; return go(document); };
  document.createTreeWalker = (root) => { const list = []; const go = (n) => n.childNodes.forEach((c) => (c.nodeType === 3 ? list.push(c) : go(c))); go(root); let i = -1; return { nextNode() { i++; this.currentNode = list[i]; return i < list.length ? list[i] : null; }, currentNode: root }; };
  return { document, Element_, Text_, MutationObserver, flushMO, parse };
};
