import { Component, render } from 'preact';
import { engine } from './lib/engine.js';
import { actions } from './lib/actions.js';
import { today, nowMin, monday, iso, ymKey, clock, dayShort } from './lib/dates.js';
import { cache } from './lib/agenda.js';
import { weekPlan } from './lib/goals.js';
import { minOf, liteOf } from './lib/body.js';
import { load, save, flush, wipe, keep, photos, pack, unpack, hashPin, checkPin, fresh } from './lib/store.js';
import { readBank, sortBank, takeBank } from './lib/bank.js';
import { merge, absorb, call, since, newKey, cleanUrl } from './lib/link.js';
import { vibe, AQUA, ROSE, MUTE, on } from './lib/ui.js';
import * as V1 from './vm.js';
import * as V2 from './vm2.js';
import { intro } from './intro.js';
import { exemplo } from './exemplo.js';
import { Hoje } from './views/Hoje.jsx';
import { Agenda, Estudo, Curso, Plano } from './views/Fac.jsx';
import { Dinheiro } from './views/Dinheiro.jsx';
import { Treino, Comida, Evolucao } from './views/Corpo.jsx';
import { Metas } from './views/Metas.jsx';
import { Full, Sheet, Pin } from './views/Over.jsx';
import { Intro } from './views/Intro.jsx';

const FAC = [['agenda', 'Grade'], ['estudo', 'Estudo'], ['curso', 'Curso']], CORPO = [['treino', 'Treino'], ['comida', 'Comida'], ['evolucao', 'Evolução']], isFac = (t) => FAC.some((x) => x[0] === t), isCorpo = (t) => CORPO.some((x) => x[0] === t);
const VIEWS = { hoje: [Hoje, V1.hoje], plano: [Plano, V1.plano], agenda: [Agenda, V1.agenda], estudo: [Estudo, V1.estudo], curso: [Curso, V1.curso], dinheiro: [Dinheiro, V2.dinheiro], treino: [Treino, V2.treino], comida: [Comida, V2.comida], evolucao: [Evolucao, V2.evolucao], metas: [Metas, V2.metas] };
const pickFile = (accept, cb) => { const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept; i.style.display = 'none'; i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; i.oncancel = () => i.remove(); document.body.append(i); i.click(); };
const readText = async (f) => { const b = new Uint8Array(await f.arrayBuffer()); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } };
const tries = { get: () => { try { return JSON.parse(localStorage.getItem('suica-senha')) || { n: 0, at: 0 }; } catch { return { n: 0, at: 0 }; } }, set: (v) => { try { localStorage.setItem('suica-senha', JSON.stringify(v)); } catch { /* nada */ } } };

class App extends actions(engine(Component)) {
  constructor(p) {
    super(p); this.ranges = {}; this.swipes = {}; this.now = this.clock(); this.db = this.rollover(p.db, this.now); if (this.db !== p.db) save(this.db);
    const T = this.now.d, tab = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'hoje';
    this.state = { db: this.db, tab, fac: isFac(tab) ? tab : 'agenda', corpo: isCorpo(tab) ? tab : 'treino', at: null, week: monday(T), sel: T, gDay: T, ex: null, full: '', sheet: null, toast: '', prev: null, adj: {}, wpOff: {}, ask: '', locked: !!this.db.pin, intro: this.db.setup ? null : 0, kept: null, tick: 0 };
  }
  vibe = vibe;
  clock() { return { d: today(), m: nowMin() }; }
  weekOf(d) { return monday(d); }
  view() { const s = this.state; return { tab: s.tab, locked: s.locked || !!s.newPin || s.intro != null, full: s.full, ex: s.ex, rest: this.restLeft() > 0, week: s.week, sheet: !!s.sheet }; }

  // ---- guardar e mostrar
  put(p) { if (!p) return; this.db = { ...this.db, ...p }; this.store(); if (this.state.prev) this.setState({ prev: null }); }
  store() { this.setState({ db: this.db }); save(this.db, () => { if (this.warned) return; this.warned = true; let can = true; try { localStorage.getItem('suica'); } catch { can = false; } this.say(can ? 'Sem espaço para salvar. Guarde uma cópia nos Ajustes e apague fotos.' : 'Aqui não dá para salvar: o que você anotar some ao fechar.'); }); }
  change(p, msg, ui) {
    const prev = this.db, next = { ...prev, ...p };
    if (next.bank && next.bank === prev.bank) for (const k of ['spends', 'ins']) if (next[k] !== prev[k]) { const had = new Set(prev[k].map((x) => x.id)); next[k] = next[k].map((x) => { const q = had.has(x.id) ? null : absorb(next, { ...x, inn: k === 'ins' }, this.now.d); if (!q) return x; next.bank = q.bank; return { ...x, old: true }; }); }
    // gasto ou entrada de antes do último acerto de saldo já está dentro dele
    if (next.cashAt != null) for (const k of ['spends', 'ins']) if (next[k] !== prev[k]) { const had = new Set(prev[k].map((x) => x.id)); next[k] = next[k].map((x) => (!had.has(x.id) && x.day < next.cashAt ? { ...x, old: true } : x)); }
    this.db = next; this.setState({ sheet: null, text: '', ...(ui || {}) }); this.store(); this.say(msg, prev);
  }
  undo = () => { const p = this.state.prev; if (!p) return; this.db = p; this.setState({ toast: '', prev: null }); this.store(); };
  say(msg, prev) { clearTimeout(this.toastT); if (!msg) return; this.toastT = setTimeout(() => this.setState({ toast: '', prev: null }), 6000); this.setState({ toast: msg, prev: prev || null }); }
  tip(k) { if (!this.db.prefs.tips[k]) this.put({ prefs: { ...this.db.prefs, tips: { ...this.db.prefs.tips, [k]: 1 } } }); }
  go(next) { this.setState({ toast: '', prev: null, ...next }); clearTimeout(this.topT); this.topT = setTimeout(() => { const e = document.getElementById('tela'); if (e) e.scrollTop = 0; }, 40); }
  form(f) { this.setState({ toast: '', prev: null, sheet: { k: 'form', f, n: (this.formN = (this.formN || 0) + 1) } }); }
  open(i) { this.setState({ toast: '', prev: null, sheet: { k: 'item', id: i.id, late: !!i.late } }); }
  close = () => this.setState({ sheet: null, text: '' });
  proposal(mon1) { return cache(this.db, 'wp' + mon1, () => weekPlan(this.db, this.now, mon1)); }
  editWeek(w, fn, msg) {
    const db = this.db, base = db.week.find((x) => x.w === w), n = { ...base, list: fn(base.list) }, week = db.week.map((x) => (x.w === w ? n : x)); let wo = db.wo; const it = wo && db.items.find((i) => i.id === wo.id);
    if (it && it.w === w) { const ss = it.lite ? liteOf(n) : n, sets = {}; ss.list.forEach((x) => { sets[x.name] = wo.sets[x.name] || Array.from({ length: x.sets }, () => ({ kg: x.kg, reps: x.lo, ok: false })); }); wo = { ...wo, sets }; }
    this.change({ week, wo, items: db.items.map((i) => (i.kind === 'gym' && i.w === w && !i.done ? { ...i, dur: minOf(i.lite ? liteOf(n) : n) } : i)) }, msg);
  }
  setup(n) { this.setState({ intro: n, sheet: null, solo: this.db.setup }); }

  // ---- relógio: a cada segundo com foco ou descanso, a cada minuto no resto
  beat() {
    clearTimeout(this.beatT); const fast = !!this.db.timer.end || this.restLeft() > 0 || (this.state.locked && this.lockWait() > 0), ms = fast ? 1000 - (Date.now() % 1000) + 8 : Math.min(60000 - (Date.now() % 60000) + 20, 60000);
    this.beatT = setTimeout(() => { this.pulse(); this.beat(); }, ms);
  }
  pulse() {
    const n = this.clock(), was = this.now; this.now = n;
    if (n.d !== was.d) { const db = this.rollover(this.db, n); if (db !== this.db) { this.db = db; this.store(); } const s = this.state; this.setState({ at: null, ckEdit: false, ckH: null, ckE: null, mday: 0, wpOff: {}, gDay: n.d, ...(s.sel === was.d || s.sel < n.d ? { sel: n.d, week: monday(n.d) } : {}) }); }
    if (this.db.timer.end && this.focusLeft() <= 0) { this.finish(true); return; }
    if (this.state.restEnd && this.restLeft() <= 0) { this.ding(); vibe(200); this.setState({ restEnd: null }); return; }
    this.setState({ tick: this.state.tick + 1 });
  }
  sound() { try { const C = window.AudioContext || window.webkitAudioContext; if (C && !this.ac) this.ac = new C(); if (this.ac && this.ac.state === 'suspended') this.ac.resume(); } catch { /* sem som */ } }
  ding() { const c = this.ac; if (!c || document.hidden) return; try { [660, 880, 1320].forEach((f, k) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + k * 0.13; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.13); }); } catch { /* sem som */ } }
  async awake(v) { try { if (!v) { if (this.wl) await this.wl.release(); this.wl = null; } else if (navigator.wakeLock && !this.wl) { this.wl = await navigator.wakeLock.request('screen'); this.wl.addEventListener('release', () => { this.wl = null; }); } } catch { this.wl = null; } }

  // ---- cópia, extrato, fotos
  // no iPhone, compartilhar precisa sair direto do toque: por isso nada de esperar antes
  async backup() {
    if (TESTE) { this.say('Na versão de teste a cópia não funciona. No app instalado, sim.'); return; }
    const pics = this.state.photos, text = pack(this.db, pics), name = 'suica-' + iso(this.now.d), ok = () => { this.put({ backup: this.now.d }); this.setState({ sheet: null }); this.say('Cópia guardada'); };
    for (const [ext, type] of [['json', 'application/json'], ['txt', 'text/plain']]) { const f = new File([text], name + '.' + ext, { type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); ok(); } catch (e) { if (e.name !== 'AbortError') this.say('Não consegui guardar a cópia. Tente de novo.'); } return; } }
    const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = name + '.json'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); ok();
  }
  restore() {
    pickFile('', async (f) => {
      const q = unpack(await readText(f)); if (!q) { this.say('Esse arquivo não é uma cópia do Suíça'); return; } const was = this.db;
      try { await photos.clear(); for (const k in q.fotos) await photos.put(k, q.fotos[k]); } catch { /* sem fotos */ }
      this.db = this.rollover({ ...q.db, setup: true, pin: was.pin, bank: was.bank ? { ...was.bank, rebase: true } : null, wo: null, backup: this.now.d }, this.now); this.setState({ sheet: null, intro: null, photos: q.fotos, tab: 'hoje' }); this.store(); this.say('Cópia de ' + (q.at ? dayShort(Math.floor((new Date(q.at) - new Date().getTimezoneOffset() * 6e4) / 864e5), this.now.d) : 'outro dia') + ' de volta', was.setup ? was : null);
    });
  }
  async erase() { this.awake(false); await wipe(); tries.set({ n: 0, at: 0 }); this.db = fresh(); this.setState({ db: this.db, sheet: null, intro: 0, tab: 'hoje', full: '', locked: false, photos: {}, toast: '', prev: null, restEnd: null }); }
  bank() { pickFile('', async (f) => { const raw = readBank(await readText(f)), l = sortBank(this.db, raw, this.now.d); if (!l.length) { this.say('Não achei lançamentos nesse arquivo. Baixe o extrato em OFX ou CSV.'); return; } this.setState({ sheet: { k: 'bank', list: l, card: !!(this.db.card && raw.bill) } }); }); }
  // ---- banco ligado
  linkOpen() { if (TESTE) { this.say('Na versão de teste não dá para ligar o banco. No app instalado, sim.'); return; } if (!this.db.bank) this.put({ bank: { key: newKey() } }); this.setState({ toast: '', prev: null, sheet: { k: 'link' } }); }
  async copyKey() { try { await navigator.clipboard.writeText(this.db.bank.key); this.say('Código copiado'); } catch { this.say('Segure o dedo no código para copiar'); } }
  async copyLink() { try { await navigator.clipboard.writeText(this.db.bank.url + '#' + this.db.bank.key); this.say('Copiado. Cole no passo 3 do outro aparelho.'); } catch { this.say('Não deu para copiar. Tente de novo.'); } }
  async linkTo(t) { const [end, cod] = String(t || '').trim().split('#'), url = cleanUrl(end), key = /^[\w-]{24,200}$/.test(cod || '') ? cod : this.db.bank.key; if (!url) { this.say('O endereço termina com workers.dev. Copie ele inteiro.'); return; } this.setState({ linkUrl: null }); this.put({ bank: { ...this.db.bank, url, key } }); if (await this.sync(true)) this.setState({ sheet: { k: 'link' } }); }
  linkOff() { this.change({ bank: null }, 'Banco desligado. O que já entrou continua aqui.'); }
  linkAcc(id) { const b = this.db.bank, off = { ...(b.off || {}) }; if (off[id]) delete off[id]; else off[id] = 1; this.put({ bank: { ...b, off, rebase: true } }); this.sync(true, true); }
  // sozinho: ao abrir, no máximo a cada hora e meia. O saldo na hora tem limite por mês, então guardo uma parte para quando você tocar
  async sync(hand, soft) {
    const b = this.db.bank, t = Date.now(); if (TESTE || !b || !b.url || this.syncing) return false; const age = b.at ? t - b.at : Infinity, used = b.use && b.use.d === this.now.d ? b.use.n : 0;
    if (!hand && (age < 54e5 || (b.tryAt && t - b.tryAt < 6e5) || navigator.onLine === false)) return false; if (hand && !soft && b.at && age < 6e4 && !b.err) { this.say('Acabei de atualizar'); return false; }
    this.syncing = true; this.setState({ syncing: true }); const now = used < (hand ? 6 : 4), q = await call(b, since(this.db, this.now.d), now); this.syncing = false; const cur = this.db.bank; if (!cur || cur.url !== b.url) { this.setState({ syncing: false }); return false; }
    const use = { d: this.now.d, n: used + (now ? 1 : 0) };
    if (q.err) { this.put({ bank: { ...cur, err: q.err, soft: !!q.soft, tryAt: t, use } }); this.setState({ syncing: false }); if (hand) this.say(q.err); return false; }
    const m = merge(this.db, q.data, this.now.d, t); this.db = { ...m.db, bank: { ...m.db.bank, tryAt: t, use } }; this.setState({ syncing: false }); this.store(); const n = m.news.out, i = m.news.inn;
    if (!b.at) this.say('Banco ligado'); else if (n || i) this.say([n ? n + (n > 1 ? ' gastos novos' : ' gasto novo') : '', i ? i + (i > 1 ? ' entradas novas' : ' entrada nova') : ''].filter(Boolean).join(' e ') + ' do banco'); else if (hand) this.say('Tudo em dia'); return true;
  }
  takeBank(l, card) { const n = l.filter((x) => x.on).length; this.change(takeBank(this.db, l, card), n + (n > 1 ? ' lançamentos salvos' : ' lançamento salvo')); }
  photo(k) {
    pickFile('image/*', async (f) => {
      try { const img = await createImageBitmap(f).catch(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(f); })), z = Math.min(1, 1080 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * z); c.height = Math.round(img.height * z); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const v = c.toDataURL('image/jpeg', 0.82); await photos.put(k, v); this.setState({ photos: { ...this.state.photos, [k]: v }, phB: k }); this.say('Foto guardada neste aparelho'); } catch { this.say('Não consegui guardar essa foto'); }
    });
  }
  async dropPhoto(k) { try { await photos.del(k); } catch { /* nada */ } const p = { ...this.state.photos }; delete p[k]; this.setState({ photos: p, sheet: null }); this.say('Foto apagada'); }

  sample() { if (TESTE) { this.db = this.rollover(exemplo(this.now.d), this.now); this.store(); this.go({ intro: null, tab: 'hoje', week: monday(this.now.d) }); } }

  // ---- senha
  lockWait() { const t = tries.get(); return t.n >= 5 ? Math.max(0, Math.ceil((t.at + 30000 * Math.min(10, t.n - 4) - Date.now()) / 1000)) : 0; }
  unlock = async (n) => { if (this.lockWait()) return false; const ok = await checkPin(n, this.db.pin); if (ok) { tries.set({ n: 0, at: 0 }); this.setState({ locked: false }); } else { tries.set({ n: tries.get().n + 1, at: Date.now() }); this.beat(); } return ok; };
  newPin = async (n) => { const pin = await hashPin(n); this.put({ pin }); this.setState({ newPin: false }); this.say('Senha ligada'); };

  componentDidMount() {
    window.suica = this; this.pxMount(); this.beat(); photos.all().then((p) => this.setState({ photos: p })).catch(() => {}); keep().then((kept) => this.setState({ kept })); setTimeout(() => this.sync(), 1600);
    if (this.props.from === 'copia') this.say('Voltei da cópia automática mais recente'); if (this.props.from === 'perdido') this.say('Os dados salvos não abriram. Restaure sua última cópia.');
    document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); this.awayAt = Date.now(); if (this.db.pin && !this.state.locked) this.setState({ cover: true }); } else { const long = this.db.pin && this.awayAt && Date.now() - this.awayAt > 60000; this.setState({ cover: false, ...(long ? { locked: true, sheet: null } : {}) }); this.pulse(); this.beat(); this.sync(); if (this.db.wo || this.db.timer.end) this.awake(true); } });
    addEventListener('pagehide', flush);
    // teclado aberto: a folha sobe junto e o campo continua à vista
    const vv = window.visualViewport; if (vv) { const fit = () => { const k = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty('--kb', (k > 80 ? k : 0) + 'px'); }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.state.sheet) this.close(); });
    window.novaVersao = (go) => this.setState({ fresh: go });
  }
  getSnapshotBeforeUpdate() { this.before(); return null; }
  componentDidUpdate(_, was) { this.pxUpdate(); if (was.tab !== this.state.tab) try { history.replaceState(null, '', '#' + this.state.tab); } catch { /* sem endereço */ } if (this.state.sheet && !was.sheet) { const b = document.querySelector('.box'); if (b && !b.contains(document.activeElement)) b.focus({ preventScroll: true }); } }
  componentDidCatch(e) { console.error(e); this.setState({ broken: String((e && e.message) || e) }); }

  render(_, s) {
    if (s.broken) return <div class="app"><div class="lock"><div class="pin"><h2 class="h">Essa tela travou</h2><p>Seus dados estão salvos. Volte para o Hoje e, se acontecer de novo, me mande esta frase: {s.broken}</p><button class="b wh" onClick={() => { this.setState({ broken: null, tab: 'hoje', sheet: null, full: '', intro: null }); }}>Voltar para o Hoje</button></div></div></div>;
    this.ranges = {}; this.swipes = {}; this.flip = null; const lock = s.locked && this.db.pin, [View, vm] = VIEWS[s.tab], full = V2.full(this), rest = this.restLeft(), sheet = lock ? null : V2.sheet(this), tabs = isFac(s.tab) ? [FAC, 'fac', 'Faculdade'] : isCorpo(s.tab) ? [CORPO, 'corpo', 'Corpo'] : null, home = { sheet: null, sel: this.now.d, week: monday(this.now.d), gDay: this.now.d }, c = (v, k) => (v ? k : MUTE);
    const nav = [['Hoje', () => this.go({ ...home, tab: 'hoje', at: null }), c(s.tab === 'hoje' || s.tab === 'plano', '#F1F4F3'), 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3.500 2'], ['Faculdade', () => this.go({ ...home, tab: s.fac }), c(isFac(s.tab), '#7FA0FF'), 'M12 5L2.500 9.500L12 14l9.500-4.500zM6.500 11.500V16c1.500 1.500 3.300 2.200 5.500 2.200s4-.700 5.500-2.200v-4.500'], ['Dinheiro', () => this.go({ ...home, tab: 'dinheiro', mday: 0, mOff: 0, allLogs: false }), c(s.tab === 'dinheiro', '#FFD23F'), 'M5 6h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM3 10.500h18M7 15h4'], ['Corpo', () => this.go({ ...home, tab: s.corpo, ex: this.db.wo ? s.ex : null }), c(isCorpo(s.tab), ROSE), 'M7 6.500v11M3.500 9.500v5M17 6.500v11M20.500 9.500v5M7 12h10'], ['Metas', () => this.go({ ...home, tab: 'metas' }), c(s.tab === 'metas', AQUA), 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 11.500a.5 .5 0 1 0 0 1a.5 .5 0 1 0 0-1']];
    return <div class="app">
      <div id="tela" class="roll"><main class="page">
        {tabs ? <div class="head"><h1>{tabs[2]}</h1><div class="ks">{tabs[0].map(([k, t]) => <button key={k} class="k" aria-pressed={s.tab === k} onClick={() => this.go({ tab: k, [tabs[1]]: k })} style={`background: ${on(s.tab === k).bg}; color: ${on(s.tab === k).fg}`}>{t}</button>)}</div></div> : null}
        <View v={vm(this)} />
      </main></div>
      <nav class="nav">{nav.map(([t, tap, col, d]) => <button key={t} onClick={tap} style={`color: ${col}`} aria-current={col !== MUTE ? 'page' : null}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d}></path></svg>{t}</button>)}<button class="plus" onClick={() => this.setState({ sheet: { k: 'add' }, text: '' })} aria-label="Anotar gasto, prova, comida, peso ou tarefa"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0D1012" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></button></nav>
      {full ? <Full v={full} /> : null}
      {s.intro != null ? <Intro v={intro(this)} /> : null}
      {sheet ? <Sheet v={sheet} close={this.close} /> : null}
      {s.toast ? <div role="status" class={"toast" + (s.intro != null || sheet ? " up" : "")}><span>{s.toast}</span>{s.prev ? <button onClick={this.undo} class="un">Desfazer</button> : null}</div> : s.fresh && !full && !sheet ? <div role="status" class="toast"><span>Versão nova pronta</span><button onClick={s.fresh} class="un">Atualizar</button></div> : rest > 0 && !full && !sheet ? <div class="toast" style="background: #FF7AD9"><span style="font-weight: 600">Descanso <span class="mono" role="timer" style="font-size: 20px">{clock(rest)}</span></span><span style="white-space: nowrap"><button class="un" style="text-decoration: none" onClick={() => this.rest(rest + 30)}>+30 s</button><button class="un" onClick={() => this.setState({ restEnd: null })}>Pular</button></span></div> : null}
      {s.newPin ? <Pin make ok={this.newPin} cancel={() => this.setState({ newPin: false })} /> : null}
      {lock ? <Pin ok={this.unlock} time={clock(this.now.m)} wait={this.lockWait()} forgot={() => this.erase()} /> : s.cover ? <div class="lock"></div> : null}
      <canvas ref={this.pxRef} aria-hidden="true" class="cv"></canvas>
    </div>;
  }
}
load().then(({ db, from }) => { const o = document.getElementById('abertura'); try { render(<App db={db} from={from} />, document.getElementById('app')); } finally { if (o) { o.classList.add('sai'); setTimeout(() => o.remove(), 360); } } });
export { ymKey };
