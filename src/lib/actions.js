// Tudo que muda dados: concluir, adiar, treinar, focar, encaixar. Cada ação grava e oferece Desfazer.
import { clock, mins, dayShort, monday, hm } from './dates.js';
import { dayItems, freeSlot, withIds, findItem, lateItems } from './agenda.js';
import { subOf, exams, studySub } from './school.js';
import { fitGym, sessionOf, nextOf, lastOf, liteOf, minOf } from './body.js';
import { cents } from './text.js';
import { vibe } from './ui.js';

const without = (o, k) => { const n = { ...o }; delete n[k]; return n; };
export const setRec = (db, id, p) => db.recs.map((r) => (r.id === id ? { ...r, ...(typeof p === 'function' ? p(r) : p) } : r));
export const patchItem = (db, id, p) => db.items.map((i) => (i.id === id ? { ...i, ...p } : i));

export const actions = (Base) => class extends Base {
  // marca ou desmarca qualquer coisa que tem "feito": tarefa, estudo, conta, fatura, entrada
  toggle(it) {
    const db = this.db, T = this.now.d, done = !it.done; vibe();
    if (it.inv) return this.change({ card: { ...db.card, paid: done ? { ...db.card.paid, [it.inv]: { d: T, v: it.cost } } : without(db.card.paid || {}, it.inv) } }, done ? 'Fatura paga' : 'Fatura voltou para a lista');
    if (it.rec) return this.change({ recs: setRec(db, it.rec, (r) => ({ done: done ? { ...r.done, [it.day]: { d: T, v: it.cost } } : without(r.done || {}, it.day) })) }, it.kind === 'income' ? (done ? it.title + ' entrou no saldo' : it.title + ' voltou para a espera') : it.title + (done ? (it.goal ? ', guardado' : ' marcada como paga') : ' voltou para a lista'));
    return this.change({ items: db.items.map((i) => (i.id === it.id ? { ...i, done, ...(i.kind === 'task' && done && i.day < T ? { day: T } : {}) } : i)) }, done ? 'Concluído' : 'Reaberto');
  }
  postpone(i) {
    const T = this.now.d; let d = Math.max(i.day, T) + (i.late ? 0 : 1), time = i.time; if (i.late) d = T + 1;
    if (i.time && i.dur) { let t = null; const a = d; for (; d < a + 7 && t == null; d++) t = freeSlot(this.db, d, i.dur, { want: mins(i.time), now: this.now, a: 360, b: 1410 }); d--; if (t == null) { this.say('Não achei horário livre nos próximos dias'); return; } time = clock(t); }
    this.change({ items: patchItem(this.db, i.id, { day: d, time }) }, i.title + ' foi para ' + dayShort(d, T) + (time ? ', ' + time : ''));
  }
  miss(id, title) { const m = this.db.missed[id]; this.change({ missed: m ? without(this.db.missed, id) : { ...this.db.missed, [id]: 1 } }, m ? 'Falta desmarcada' : 'Falta marcada em ' + title); }
  remove(it) {
    const db = this.db;
    if (it.rid) return this.change({ routines: db.routines.map((r) => (r.id === it.rid ? { ...r, skip: { ...(r.skip || {}), [it.day]: 1 } } : r)) }, it.title + ' removido só neste dia');
    if (it.rec) return this.change({ recs: setRec(db, it.rec, (r) => ({ skip: { ...(r.skip || {}), [it.day]: 1 } })) }, it.title + ' removida só desta vez');
    return this.change({ items: db.items.filter((i) => i.id !== it.id), spends: db.spends.map((x) => (x.item === it.id ? without(x, 'item') : x)) }, it.title + ' removido');
  }
  // dia pesado: leva estudo e treino que faltam para os próximos dias, sem passar da prova
  rescue() {
    const { d: T, m } = this.now, move = dayItems(this.db, T).filter((i) => typeof i.id === 'number' && !i.done && ['study', 'gym'].includes(i.kind) && i.time && mins(i.time) > m); let db = { ...this.db, items: this.db.items.filter((i) => !move.some((x) => x.id === i.id)) }; const names = [];
    for (const i of move) {
      const e = i.exam && exams(this.db, T).find((x) => x.id === i.exam), sub = !e && i.sub && exams(this.db, T + 1).find((x) => x.sub === i.sub), due = e ? e.day : sub ? sub.day : T + 7; let to = null;
      for (let d = T + 1; d < Math.max(due, T + 2) && !to; d++) { if (i.kind === 'gym' && dayItems(db, d).some((x) => x.kind === 'gym')) continue; const t = freeSlot(db, d, i.dur, { now: this.now, want: mins(i.time), a: i.kind === 'gym' ? 360 : 480, b: 1380 }); if (t != null) to = { ...i, day: d, time: clock(t) }; }
      db = { ...db, items: [...db.items, to || i] }; if (to) names.push(i.title + ' foi para ' + dayShort(to.day, T));
    }
    this.change({ items: db.items }, names.length ? names.join(', ') : 'Não achei outro horário livre antes do prazo');
  }
  ease(it) { const ss = sessionOf(this.db, it), lite = !it.lite, base = this.db.week.find((x) => x.w === it.w) || ss; this.change({ items: patchItem(this.db, it.id, { lite, dur: minOf(lite ? liteOf(base) : base) }) }, lite ? 'Treino mais curto' : 'Treino completo de volta'); }

  // ---- treino
  startGym(it) {
    const db = this.db, ss = sessionOf(db, it); if (!ss || !ss.list.length) { this.say('Este treino está sem exercícios'); return; }
    if (db.wo && db.wo.id === it.id) { this.go({ tab: 'treino', corpo: 'treino', sheet: null, gDay: it.day, full: 'treino' }); return; }
    const sets = {}; ss.list.forEach((x) => { const n = nextOf(x, db.hist); sets[x.name] = Array.from({ length: x.sets }, (_, k) => ({ kg: n.kg, reps: n.reps[k], ok: false })); });
    this.put({ wo: { id: it.id, sets, at: Date.now() } }); this.go({ tab: 'treino', corpo: 'treino', sheet: null, gDay: it.day, ex: 0, full: 'treino', restEnd: null }); this.awake(true);
  }
  setQ(name, k, p) { const wo = this.db.wo; if (wo) this.put({ wo: { ...wo, sets: { ...wo.sets, [name]: wo.sets[name].map((q, j) => (j === k ? { ...q, ...p } : q)) } } }); }
  endGym(ss) {
    const db = this.db, T = this.now.d, wo = db.wo, it = wo && findItem(db, wo.id), hist = { ...db.hist }; let n = 0, vol = 0, x1 = 0; const rec = []; this.awake(false);
    if (!wo || !it) { this.put({ wo: null }); this.setState({ full: '', restEnd: null }); return; }
    ss.list.forEach((x) => { const ok = (wo.sets[x.name] || []).filter((q) => q.ok); if (!ok.length) return; n += ok.length; x1++; ok.forEach((q) => { vol += q.kg * q.reps; }); const kg = Math.max(...ok.map((q) => q.kg)), was = lastOf(x, db.hist); if (was && kg > Math.max(...hist[x.name].map((h) => h.kg))) rec.push(x.name); hist[x.name] = [...(hist[x.name] || []), { day: T, kg, reps: ok.filter((q) => q.kg === kg).map((q) => q.reps) }].slice(-60); });
    if (!n) { this.put({ wo: null }); this.setState({ full: '', restEnd: null }); this.say('Treino fechado sem séries marcadas'); return; }
    const day = it.day > T ? T : it.day, full = this.state.full ? 'fim' : '';
    this.change({ items: patchItem(db, it.id, { done: true, day, time: it.day > T ? clock(Math.max(0, this.now.m - 60)) : it.time, vol: Math.round(vol), n }), hist, wo: null }, n + (n > 1 ? ' séries salvas' : ' série salva') + (vol ? ', ' + Math.round(vol).toLocaleString('pt-BR') + ' kg no total' : ''), { full, fim: { n, vol: Math.round(vol), rec, x: x1 }, gDay: day, restEnd: null });
  }
  rest(sec) { this.setState({ restEnd: Date.now() + sec * 1000, restOf: sec, restKey: (this.state.restKey || 0) + 1 }); this.beat(); }
  restLeft() { const e = this.state.restEnd; return e ? Math.max(0, Math.ceil((e - Date.now()) / 1000)) : 0; }

  // ---- foco: conta pelo relógio, então continua certo com o app fechado
  focusLeft() { const t = this.db.timer; return t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : t.left; }
  focus(it) { const t = this.db.timer, u = (it && it.sub) || t.sub || (this.db.subs[0] || {}).id || null; if (t.end || t.left < t.len * 60) { this.go({ tab: 'estudo', fac: 'estudo', sheet: null }); this.say('Já tem um foco em andamento'); return; } const len = it && it.dur <= 30 ? 25 : t.len; this.put({ timer: { ...t, len, left: len * 60, sub: u, item: it ? it.id : null } }); this.go({ tab: 'estudo', fac: 'estudo', sheet: null }); this.play(); }
  play() {
    const t = this.db.timer; this.sound();
    if (t.end) { this.put({ timer: { ...t, left: this.focusLeft(), end: null } }); this.awake(false); return; }
    this.put({ timer: { ...t, end: Date.now() + t.left * 1000 } }); this.setState({ full: 'foco' }); this.awake(true); this.beat();
  }
  finish(auto) {
    const db = this.db, T = this.now.d, t = db.timer, left = this.focusLeft(), m = Math.round((t.len * 60 - left) / 60), it = t.item && findItem(db, t.item), timer = { ...t, left: t.len * 60, end: null, item: null }; this.awake(false); if (auto) this.ding();
    if (m < 1) { this.put({ timer }); this.setState({ full: '' }); this.say('Menos de 1 minuto, não salvei'); return; }
    const u = subOf(db, t.sub), day = auto && t.end ? Math.min(T, T + Math.floor((t.end - new Date().setHours(0, 0, 0, 0)) / 864e5)) : T, logs = [...db.logs, { day, sub: t.sub, m, item: it ? it.id : null }], got = it ? logs.filter((l) => l.item === it.id).reduce((a, l) => a + l.m, 0) : 0;
    this.change({ timer, logs, ...(it && !it.done && got >= it.dur * 0.75 ? { items: patchItem(db, it.id, { done: true }) } : {}) }, m + ' min' + (u ? ' de ' + u.name : '') + ' salvos', { full: '' });
  }
  // completa a semana atual com os treinos do plano, sem mexer no que você já marcou
  rollover(db, now) {
    const mon = monday(now.d); let out = db;
    if (db.prof && db.weekOk.gym !== mon) { const add = fitGym(db, now, now.d, mon + 6); out = { ...out, items: withIds(out.items, add), weekOk: { ...out.weekOk, gym: mon } }; }
    if (out.bought.week !== mon) out = { ...out, bought: { week: mon } };
    const past = Object.keys(out.weekOk).filter((k) => k !== 'gym' && +k < mon - 14); if (past.length) { const w = { ...out.weekOk }; past.forEach((k) => delete w[k]); out = { ...out, weekOk: w }; }
    return out;
  }
  // troca o plano de treino: tira os treinos futuros não feitos e marca os novos
  regym(p, msg) {
    const { db, now } = this, mon = monday(now.d), base = { ...db, ...p, wo: null, items: db.items.filter((i) => i.kind !== 'gym' || i.done || i.day < now.d) }, z = db.weekOk[mon + 7] ? mon + 13 : mon + 6, items = withIds(base.items, fitGym(base, now, now.d, z));
    this.change({ ...p, wo: null, items, weekOk: { ...db.weekOk, gym: mon } }, msg, { gDay: now.d, ex: 0, restEnd: null });
  }
  save50(g, v) { this.change({ moves: [...this.db.moves, { id: Date.now().toString(36), goal: g.id, day: this.now.d, value: cents(v) }] }, 'R$ ' + v + ' guardados para ' + g.title.toLowerCase()); }
};
export { lateItems, studySub, hm };
