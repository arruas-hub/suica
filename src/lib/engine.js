// Gestos e a transição em pixels, usados pelo app inteiro
import { mins, clock, dayShort } from './dates.js';
import { dayItems } from './agenda.js';

export const engine = (Base) => class extends Base {
  // ---- gestos: arrastar uma régua, deslizar um item, levar um bloco na grade, passar de exercício
  gestures(root) {
    const at = (e, q) => e.target.closest && e.target.closest(q), slide = (g, e) => { const r = this.ranges[g.key], q = g.el.getBoundingClientRect(); if (!r) return; const v = Math.max(r.min, Math.min(r.max, r.min + Math.round((((e.clientX - q.left) / q.width) * (r.max - r.min)) / r.step) * r.step)), n = Math.round(v * 100) / 100; if (n !== g.last) { g.last = n; this.quick = true; r.set(n); } };
    const back = (el) => { el.style.transition = 'transform .22s'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; [...el.parentElement.children].forEach((c) => { if (c !== el) c.style.visibility = ''; }); }, 230); };
    const lift = () => { const g = this.g; if (!g || g.kind !== 'move') return; g.on = true; g.el.style.zIndex = 5; g.el.style.overflow = 'visible'; g.el.style.boxShadow = '0 0 0 3px #FFFFFF'; g.el.setAttribute('data-up', clock(mins((this.db.items.find((i) => i.id === g.key) || { time: '08:00' }).time))); };
    root.addEventListener('pointerdown', (e) => {
      if (e.button) return; const px = at(e, 'svg[data-px]'), r = at(e, '[data-range]'), sw = at(e, '[data-swipe]'), mv = at(e, '[data-move]'), fl = at(e, '[data-flip]'); this.g = null; clearTimeout(this.holdT);
      const g = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
      if (r) this.g = { ...g, kind: 'range', el: r, key: r.dataset.range };
      else if (mv) { this.g = { ...g, kind: 'move', el: mv, key: +mv.dataset.move }; if (e.pointerType !== 'mouse') this.holdT = setTimeout(lift, 260); }
      else if (sw && this.swipes[sw.dataset.swipe]) this.g = { ...g, kind: 'swipe', el: sw.lastElementChild, key: sw.dataset.swipe };
      else if (fl && !at(e, 'button')) this.g = { ...g, kind: 'flip' };
      if (px && !r) this.burst(px.dataset.px);
    });
    root.addEventListener('pointermove', (e) => {
      const g = this.g; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.on) {
        if (g.kind === 'move') { if (Math.hypot(dx, dy) < 6) return; if (e.pointerType !== 'mouse') { clearTimeout(this.holdT); this.g = null; return; } lift(); }
        else { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { this.g = null; return; } if (Math.abs(dx) < (g.kind === 'range' ? 4 : 10)) return; g.on = true; }
        try { root.setPointerCapture(g.id); } catch (_) {}
      }
      if (g.kind === 'range') slide(g, e);
      if (g.kind === 'swipe') { const a = this.swipes[g.key], ok = dx > 0 ? a.right : a.left, v = ok ? dx : dx * 0.15, [r, l] = g.el.parentElement.children; g.dx = v; g.el.style.transform = 'translateX(' + v + 'px)'; r.style.visibility = dx > 0 && ok ? 'visible' : ''; l.style.visibility = dx < 0 && ok ? 'visible' : ''; }
      if (g.kind === 'flip') g.dx = dx;
      if (g.kind === 'move') this.carry(g, e, root);
    });
    const end = (e) => {
      const g = this.g; if (!g || e.pointerId !== g.id) return; this.g = null; clearTimeout(this.holdT); this.quick = false; const tap = e.type === 'pointerup' && !g.on;
      if (g.on) this.noClick = performance.now();
      if (g.kind === 'range' && tap) slide(g, e);
      if (g.kind === 'swipe' && g.on) { const a = this.swipes[g.key], fn = g.dx > 84 ? a.right : g.dx < -84 ? a.left : null; back(g.el); if (fn && e.type === 'pointerup') { this.rowOut(g.el.parentElement, g.dx > 0 ? a.color : '#C9D1D5', g.dx > 0); this.tip('sw'); fn(); } }
      if (g.kind === 'flip' && g.on && Math.abs(g.dx) > 60 && this.flip) this.flip(g.dx < 0 ? 1 : -1);
      if (g.kind === 'move' && g.on) this.drop(g, e.type === 'pointerup');
    };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('touchmove', (e) => { if (this.g && this.g.on && e.cancelable) e.preventDefault(); }, { passive: false });
    root.addEventListener('contextmenu', (e) => { if (this.g && this.g.kind === 'move') e.preventDefault(); });
    root.addEventListener('click', (e) => { if (this.noClick && performance.now() - this.noClick < 350) { e.stopPropagation(); e.preventDefault(); } this.noClick = 0; }, true);
    root.addEventListener('keydown', (e) => { const el = at(e, '[data-range]'), r = el && this.ranges[el.dataset.range], k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!r || !k) return; e.preventDefault(); r.set(Math.round(Math.max(r.min, Math.min(r.max, r.v + k * r.step)) * 100) / 100); });
  }
  // leva o bloco de horário de casa em casa, de 30 em 30 minutos
  carry(g, e, root) {
    const cols = [...root.querySelectorAll('.week[data-day]')], to = cols.find((c) => { const q = c.getBoundingClientRect(); return e.clientX >= q.left && e.clientX <= q.right; }) || g.to || g.el.parentElement, it = this.db.items.find((i) => i.id === g.key); if (!it) return;
    const [A, B] = this.grade, L = B - A, now = this.now, q = to.getBoundingClientRect(), o = g.el.parentElement.getBoundingClientRect(), k = q.width / to.offsetWidth || 1, from = mins(it.time), t = Math.max(A, Math.min(B - it.dur, Math.round((from + ((e.clientY - g.y) / q.height) * L) / 30) * 30)), d = +to.dataset.day;
    g.to = to; g.day = d; g.t = t; g.hit = d < now.d || (d === now.d && t < now.m) ? 'esse horário já passou' : (dayItems(this.db, d).find((i) => i.id !== it.id && i.time && i.dur && mins(i.time) < t + it.dur && mins(i.time) + i.dur > t) || {}).title;
    g.el.style.transform = 'translate(' + (q.left - o.left) / k + 'px,' + ((t - from) / L) * to.offsetHeight + 'px)'; g.el.style.boxShadow = '0 0 0 3px ' + (g.hit ? '#FF9B8A' : '#FFFFFF'); g.el.style.opacity = g.hit ? '0.6' : '1'; g.el.setAttribute('data-up', clock(t));
  }
  drop(g, ok) {
    const it = this.db.items.find((i) => i.id === g.key), el = g.el; el.style.transform = el.style.zIndex = el.style.boxShadow = el.style.opacity = ''; el.style.overflow = 'hidden'; el.removeAttribute('data-up'); if (!it || !ok || g.day == null || (g.day === it.day && g.t === mins(it.time))) return;
    if (g.hit) { this.say(g.hit === 'esse horário já passou' ? 'Esse horário já passou' : 'Bate com ' + g.hit); return; }
    this.tip('mv'); this.change({ items: this.db.items.map((i) => (i === it ? { ...i, day: g.day, time: clock(g.t) } : i)) }, it.title + ' foi para ' + dayShort(g.day, this.now.d) + ', ' + clock(g.t), { sel: g.day });
  }
  // toque em um número: os pixels se espalham e voltam
  burst(key) {
    const f = this.frame(); if (!f || this.still() || (this.fly && this.fly[key])) return; const q = this.see(f)[key], o = this.tap; if (!q || !o || !q.P.length) return; const t0 = performance.now();
    this.fly = this.fly || {}; this.lay = this.lay || {}; q.on.style.opacity = '0';
    this.fly[key] = { on: q.on, P: q.P.map((p) => { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, w = Math.min(70, 1500 / (d + 14)) + Math.random() * 7; return { a: p, to: p, t0: t0 + d * 0.5, ms: 520, bx: (dx / d) * w, by: (dy / d) * w }; }) }; this.run(f);
  }
  rowOut(el, col, right) { const f = this.frame(); if (!f || this.still()) return; const q = this.rect(el, f); this.lay = this.lay || {}; this.fly = this.fly || {}; this.grid('row', q, { x: right ? q.x + q.w : q.x, y: q.y + q.h / 2 }, { col, kind: 'drop', ms: 220, wave: 200 }); this.run(f); }
  // régua: guarda limites e ação, e devolve o que a tela precisa
  slider(key, label, v, min, max, step, text, c, set) { this.ranges[key] = { min, max, step, v, set }; return { key, label, v, min, max, text, c, p: ((v - min) / (max - min)) * 100 + '%' }; }
  // ---- pixels: os pontos acesos se soltam da tela antiga e formam a nova; o resto aparece em pixels que crescem até se juntar
  still() { return typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches; }
  pxRef = (el) => {
    this.cv = el; if (!el || el.wired) return; el.wired = true; this.gestures(el.parentElement);
    el.parentElement.addEventListener('pointerdown', (e) => { const f = this.frame(); if (f) this.tap = { x: (e.clientX - f.R.left) / f.k, y: (e.clientY - f.R.top) / f.k, t: performance.now() }; }, true);
  };
  frame() { const root = this.cv && this.cv.parentElement; if (!root || !root.clientWidth) return null; const R = root.getBoundingClientRect(); return { root, R, k: R.width / root.clientWidth || 1, w: root.clientWidth, h: root.clientHeight, roll: root.querySelector('#tela') }; }
  rect(el, f) { const q = el.getBoundingClientRect(); return { x: (q.left - f.R.left) / f.k, y: (q.top - f.R.top) / f.k, w: q.width / f.k, h: q.height / f.k }; }
  // onde está cada pixel aceso que dá para ver
  see(f) {
    const lock = f.root.querySelector('.lock,.full,.intro'), clip = lock || !f.roll ? { x: 0, y: 0, w: f.w, h: f.h } : this.rect(f.roll, f), out = {};
    (lock || f.root).querySelectorAll('svg[data-px]').forEach((svg) => {
      const on = svg.lastElementChild, q = this.rect(svg, f), u = q.w / svg.viewBox.baseVal.width, rgb = on.getAttribute('stroke').match(/\w\w/g).map((v) => parseInt(v, 16)), d = on.getAttribute('d'), P = [];
      if (!u || q.y > clip.y + clip.h || q.y + q.h < clip.y) return;
      for (const m of d.matchAll(/M([\d.]+) ([\d.]+)h/g)) { const y = q.y + m[2] * u; if (y > clip.y && y < clip.y + clip.h) P.push({ g: m[1] + ',' + m[2], x: q.x + m[1] * u, y, r: svg.getAttribute('stroke-width') * u, c: rgb }); }
      out[svg.dataset.px] = { on, d, P };
    });
    return out;
  }
  before() {
    const f = this.frame(); this.old = null; if (!f) return; if (this.still()) { if (this.endPx) { this.endPx(); this.endPx = null; } return; }
    this.old = this.see(f);
    for (const key in this.fly || {}) if (this.old[key]) this.old[key].P = this.fly[key].P.filter((p) => p.now).map((p) => ({ ...p.now, g: p.to.g }));
  }
  origin(f) { const t = this.tap; return t && performance.now() - t.t < 900 ? t : { x: f.w / 2, y: f.h - 60 }; }
  pxMount() {
    this.was = this.view(); const f = this.frame(); if (!f || this.still()) return;
    const b = this.see(f), all = Object.values(b).flatMap((q) => q.P.map(() => ({ x: Math.random() * f.w, y: Math.random() * f.h, r: 3, c: [90, 100, 106] })));
    this.fly = {}; this.lay = {}; this.swarm(f, all, b, 900); this.run(f);
  }
  pxUpdate() {
    const s = this.view(), p = this.was, a = this.old; this.was = s; const f = this.frame(); if (!p || p === s || !f || !a || this.still()) return;
    const nav = p.tab !== s.tab, lock = p.locked !== s.locked || p.full !== s.full || (s.full === 'treino' && (p.ex !== s.ex || !p.rest !== !s.rest)), o = this.origin(f);
    if (nav && f.roll) f.roll.scrollTop = 0;
    const b = this.see(f); this.fly = this.fly || {}; this.lay = this.lay || {};
    if (nav || lock) {
      this.free(); this.fly = {}; this.lay = {};
      this.grid('page', lock || !f.roll ? { x: 0, y: 0, w: f.w, h: f.h } : this.rect(f.roll, f), o, { col: '#0D1012', kind: 'open', ms: 240, wave: 250 });
      this.swarm(f, Object.values(a).flatMap((q) => q.P), b, 560);
    } else {
      for (const key in b) if (a[key] && a[key].d !== b[key].d) this.morph(key, a[key].P, b[key], o, f);
      const wk = p.week !== s.week && f.root.querySelector('.week');
      if (wk) this.grid('page', this.rect(wk.parentElement, f), { x: s.week > p.week ? f.w : 0, y: this.rect(wk, f).y }, { col: '#161A1D', kind: 'open', ms: 220, wave: 240, round: 14 });
    }
    const box = f.root.querySelector('.box'), wide = f.w >= 700;
    if (!p.sheet && s.sheet && box) { const q = this.rect(box, f); box.style.opacity = '0'; this.boxAt = q; this.grid('box', q, o, { col: '#1E2327', kind: 'build', ms: 170, wave: 210, round: 18, foot: wide, done: () => { box.style.opacity = ''; } }); }
    else if (p.sheet && !s.sheet && this.boxAt && !nav) this.grid('box', this.boxAt, o, { col: '#1E2327', kind: 'drop', ms: 170, wave: 170, round: 18, foot: wide });
    else if (box && box.style.opacity === '0' && !(this.lay.box)) box.style.opacity = '';
    if (Object.keys(this.fly).length || Object.keys(this.lay).length) this.run(f);
  }
  free() { for (const key in this.fly || {}) this.fly[key].on.style.opacity = ''; for (const key in this.lay || {}) if (this.lay[key].done) this.lay[key].done(); }
  // tela inteira: todos os pixels antigos se redistribuem entre os números novos
  swarm(f, from, b, ms) {
    const by = (l) => l.map((p) => [p.x + p.y * 0.4 + Math.random() * 70, p]).sort((m, n) => m[0] - n[0]).map((q) => q[1]), to = Object.entries(b).flatMap(([key, q]) => q.P.map((p) => ({ ...p, key })));
    const o = this.origin(f), n = from.length, m = to.length, t0 = performance.now(), A = n ? by(from) : [{ x: o.x, y: o.y, r: 2, c: [241, 244, 243] }], B = m ? by(to) : [{ ...o, r: 0.5, c: [241, 244, 243], key: '*' }], max = Math.min(900, Math.max(n, m));
    for (const key in b) if (b[key].P.length) { this.fly[key] = { on: b[key].on, P: [] }; b[key].on.style.opacity = '0'; }
    if (!m) this.fly['*'] = { on: this.cv, P: [] };
    for (let i = 0; i < max; i++) { const q = B[Math.floor((i * B.length) / max)]; this.fly[q.key].P.push(this.pix(A[Math.floor((i * A.length) / max)], q, t0 + (i / max) * 150, ms)); }
  }
  // um número só: quem fica não se mexe, quem sobra vai para onde você tocou
  morph(key, from, q, o, f) {
    const quick = this.quick, ms = quick ? 170 : 420, jit = quick ? 30 : 110, t0 = performance.now(), has = new Set(q.P.map((p) => p.g)), was = new Map(from.map((p) => [p.g, p])), out = from.filter((p) => !has.has(p.g)), P = []; let i = 0;
    const tap = this.tap && !quick && t0 - this.tap.t < 900 ? { x: o.x, y: o.y, r: 2 } : null;
    q.P.forEach((p) => { if (was.has(p.g)) { P.push(this.pix({ ...p, c: was.get(p.g).c }, p, t0, 200)); return; } const s = out[i++] || (tap ? { ...tap, c: p.c } : from[(i * 7) % (from.length || 1)] || p); P.push(this.pix(s, p, t0 + Math.random() * jit, ms)); });
    for (; i < out.length; i++) P.push(this.pix(out[i], { ...(tap || q.P[(i * 5) % (q.P.length || 1)] || out[i]), c: out[i].c, r: tap ? 1 : out[i].r }, t0 + Math.random() * jit, ms));
    if (this.fly[key]) this.fly[key].on.style.opacity = ''; this.fly[key] = { on: q.on, P }; q.on.style.opacity = '0';
  }
  pix(a, b, t0, ms) { const dx = b.x - a.x, dy = b.y - a.y, w = (Math.random() - 0.5) * 0.5; return { a, to: b, t0, ms, bx: -dy * w, by: dx * w }; }
  grid(name, q, o, opt) {
    const n = q.w > 700 ? 18 : 13, C = [], far = Math.hypot(Math.max(o.x - q.x, q.x + q.w - o.x), Math.max(o.y - q.y, q.y + q.h - o.y)) || 1;
    for (let y = q.y + n / 2; y < q.y + q.h + n / 2; y += n) for (let x = q.x + n / 2; x < q.x + q.w + n / 2; x += n) C.push([x, y, (Math.hypot(x - o.x, y - o.y) / far) * opt.wave + Math.random() * 90]);
    this.lay[name] = { ...opt, q, n: n + 1, C, t0: performance.now(), end: opt.ms + opt.wave + 90 };
  }
  run(f) {
    const cv = this.cv, z = Math.min(2, window.devicePixelRatio || 1); if (cv.width !== Math.round(f.w * z) || cv.height !== Math.round(f.h * z)) { cv.width = Math.round(f.w * z); cv.height = Math.round(f.h * z); }
    const g = cv.getContext('2d'), end = this.endPx = () => { cancelAnimationFrame(this.raf); clearTimeout(this.pxT); this.free(); this.fly = {}; this.lay = {}; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); };
    cancelAnimationFrame(this.raf); clearTimeout(this.pxT); this.pxT = setTimeout(end, 2600);
    const step = () => {
      const t = performance.now(); let live = false; g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, f.w, f.h);
      for (const name in this.lay) {
        const l = this.lay[name], e = t - l.t0, q = l.q, fade = l.kind === 'build' ? Math.max(0, e - l.end) / 130 : 0;
        if (e > l.end && l.done) { l.done(); l.done = null; }
        if (e > l.end && (l.kind !== 'build' || fade >= 1)) { delete this.lay[name]; continue; }
        live = true; g.save(); if (l.round && g.roundRect) { g.beginPath(); g.roundRect(q.x, q.y, q.w, q.h, l.round === 18 && !l.foot ? [18, 18, 0, 0] : l.round); g.clip(); }
        g.globalAlpha = 1 - fade; g.fillStyle = l.col; if (l.kind === 'open') g.fillRect(q.x, q.y, q.w, q.h);
        if (e > l.end) g.fillRect(q.x, q.y, q.w, q.h); else for (const c of l.C) { let v = Math.min(1, Math.max(0, (e - c[2]) / l.ms)); v = 1 - (1 - v) * (1 - v); if (l.kind === 'drop') v = 1 - v; if (l.kind === 'open') v = 0.2 + 0.8 * v; if (!v) continue; const w = v > 0.86 ? l.n : l.n * v; if (l.kind === 'open') g.clearRect(c[0] - w / 2, c[1] - w / 2, w, w); else g.fillRect(c[0] - w / 2, c[1] - w / 2, w, w); }
        g.restore();
      }
      for (const key in this.fly) {
        const y = this.fly[key]; let more = false;
        for (const p of y.P) {
          const v = Math.min(1, Math.max(0, (t - p.t0) / p.ms)), k = v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2, h = Math.sin(Math.PI * k); if (v < 1) more = true;
          const c = p.a.c.map((m, i) => Math.round(m + (p.to.c[i] - m) * k)), n = p.now = { x: p.a.x + (p.to.x - p.a.x) * k + p.bx * h, y: p.a.y + (p.to.y - p.a.y) * k + p.by * h, r: p.a.r + (p.to.r - p.a.r) * k, c };
          g.fillStyle = 'rgb(' + c + ')'; g.fillRect(n.x - n.r / 2, n.y - n.r / 2, n.r, n.r);
        }
        if (more) live = true; else y.end = true;
      }
      for (const key in this.fly) if (this.fly[key].end && !this.lay.page) { this.fly[key].on.style.opacity = ''; delete this.fly[key]; } else if (this.fly[key].end) live = true;
      if (live) this.raf = requestAnimationFrame(step); else end();
    };
    step();
  }
};
