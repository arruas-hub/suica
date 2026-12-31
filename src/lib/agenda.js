import { dn, ymd, wdOf, mins, clock, addMonths, holidays, monthLen } from './dates.js';
import { cents, sum } from './text.js';

// contas repetidas sobre o mesmo estado saem da memória; o estado nunca é alterado no lugar
const memo = new WeakMap();
export const cache = (db, k, fn) => { let m = memo.get(db); if (!m) memo.set(db, (m = new Map())); if (!m.has(k)) m.set(k, fn()); return m.get(k); };

// ---- faculdade: dias de aula
export const offName = (db, d) => (db.off[d] === 0 ? null : db.off[d] || holidays(ymd(d)[0]).get(d) || null);
export const inTerm = (db, d) => !db.term.start || (d >= db.term.start && d <= (db.term.end || Infinity));
export const classes = (db, d) => (!inTerm(db, d) || offName(db, d) ? [] : db.subs.flatMap((u) => u.slots.filter((x) => x[0] === wdOf(d)).map((x) => ({ id: 'c' + u.id + '.' + d + '.' + x[1], day: d, time: clock(x[1]), dur: x[2], kind: 'class', title: u.name, short: u.short, note: u.room || '', sub: u.id }))));
export const routines = (db, d) => db.routines.filter((r) => r.wds.includes(wdOf(d)) && d >= r.from && (!r.until || d <= r.until) && !(r.skip || {})[d]).map((r) => ({ id: 'w' + r.id + '.' + d, day: d, time: r.time, dur: r.dur, kind: 'event', title: r.title, short: r.title.slice(0, 4), note: r.note || 'Toda semana', rid: r.id }));

// ---- contas e entradas que se repetem
export const occ = (r, from, to) => {
  const out = [], a = Math.max(from, r.day), z = Math.min(to, r.end == null ? Infinity : r.end); if (a > z) return out;
  if (r.freq === 'once') { if (r.day >= from && r.day <= z) out.push(r.day); return out; }
  if (r.freq === 'week') { for (let d = r.day + Math.ceil((a - r.day) / 7) * 7; d <= z; d += 7) out.push(d); return out; }
  const [y0, m0, dom] = ymd(r.day), [y1, m1] = ymd(a), step = r.freq === 'year' ? 12 : 1; let k = Math.floor(((y1 - y0) * 12 + m1 - m0) / step) * step; if (k < 0) k = 0;
  for (; ; k += step) { const d = addMonths(r.day, k, r.dom || dom); if (d > z) break; if (d >= a) out.push(d); }
  return out;
};
export const recItem = (r, d) => { const dn1 = (r.done || {})[d]; return { id: 'r' + r.id + '.' + d, rec: r.id, day: d, time: '', kind: r.type === 'income' ? 'income' : 'bill', title: r.title, cost: dn1 ? dn1.v : (r.val || {})[d] != null ? r.val[d] : r.value, done: !!dn1, on: dn1 ? dn1.d : null, goal: r.goal, sub2: r.sub, freq: r.freq }; };
export const recsIn = (db, from, to) => db.recs.flatMap((r) => occ(r, from, to).filter((d) => !(r.skip || {})[d]).map((d) => recItem(r, d)));
export const pending = (db, type, to) => cache(db, 'pend' + type + to, () => db.recs.filter((r) => (r.type === 'income') === (type === 'income')).flatMap((r) => occ(r, r.day, to).filter((d) => !(r.skip || {})[d] && !(r.done || {})[d]).map((d) => recItem(r, d))).sort((a, b) => a.day - b.day));

// ---- cartão: a compra entra na fatura que fecha depois dela; parcelas caem nas faturas seguintes
export const dueOf = (card, d) => {
  const [y, m, day] = ymd(d), close = day < Math.min(card.close, monthLen(y, m)) ? dn(y, m, Math.min(card.close, monthLen(y, m))) : addMonths(dn(y, m, 1), 1, card.close), [cy, cm, cd] = ymd(close), here = Math.min(card.due, monthLen(cy, cm));
  return here > cd ? dn(cy, cm, here) : addMonths(dn(cy, cm, 1), 1, card.due);
};
export const invoices = (db) => cache(db, 'inv', () => {
  const M = new Map(); if (!db.card) return M;
  const add = (due, v, x) => { const q = M.get(due) || { due, total: 0, list: [] }; q.total = cents(q.total + v); q.list.push([x, v]); M.set(due, q); };
  db.spends.filter((x) => x.card).forEach((x) => { const n = x.parts || 1, d0 = dueOf(db.card, x.day); for (let i = 0; i < n; i++) add(i ? addMonths(d0, i, db.card.due) : d0, x.value / n, x); });
  return M;
});
export const invItem = (db, q) => { const p = (db.card.paid || {})[q.due]; return { id: 'f' + q.due, inv: q.due, day: q.due, time: '', kind: 'bill', title: 'Fatura do cartão', cost: p ? p.v : q.total, done: !!p, on: p ? p.d : null, n: q.list.length }; };
export const invoiceItems = (db, from, to) => [...invoices(db).values()].filter((q) => q.due >= from && q.due <= to).map((q) => invItem(db, q));

// ---- tudo que acontece em um dia, em ordem de horário
const k = (i) => i.time || '99';
const order = (l) => l.sort((a, b) => (k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0));
const baseDay = (db, d) => cache(db, 'day' + d, () => order([...classes(db, d), ...routines(db, d), ...db.items.filter((i) => i.day === d), ...recsIn(db, d, d), ...invoiceItems(db, d, d)]));
export const dayItems = (db, d, extra) => { const e = extra && extra.filter((i) => i.day === d); return e && e.length ? order([...baseDay(db, d), ...e]) : baseDay(db, d); };
// hoje também mostra o que ficou para trás: tarefa aberta, conta vencida, entrada que não foi confirmada
export const lateItems = (db, T) => cache(db, 'late' + T, () => [...pending(db, 'bill', T - 1), ...pending(db, 'income', T - 1), ...[...invoices(db).values()].filter((q) => q.due < T).map((q) => invItem(db, q)).filter((i) => !i.done), ...db.items.filter((i) => i.kind === 'task' && !i.done && i.day < T)].map((i) => ({ ...i, late: true })));
export const findItem = (db, id) => {
  if (id == null) return null; if (typeof id === 'number') return db.items.find((i) => i.id === id) || null;
  const d = +id.split('.')[1];
  if (id[0] === 'c') return classes(db, d).find((i) => i.id === id) || null;
  if (id[0] === 'w') return routines(db, d).find((i) => i.id === id) || null;
  if (id[0] === 'f') { const q = invoices(db).get(+id.slice(1)); return q ? invItem(db, q) : null; }
  if (id[0] === 'r') { const r = db.recs.find((x) => 'r' + x.id + '.' + d === id); return r ? recItem(r, d) : null; }
  return null;
};

export const timed = (i) => i.time && i.dur;
// faixa de horas da grade: das 8h às 22h, e abre mais se você tiver algo antes ou depois
export const span = (db, days) => { let a = 480, b = 1320; const see = (s, e) => { a = Math.min(a, Math.floor(s / 60) * 60); b = Math.max(b, Math.ceil(Math.min(1440, e) / 60) * 60); }; db.subs.forEach((u) => u.slots.forEach((x) => see(x[1], x[1] + x[2]))); db.routines.forEach((r) => see(mins(r.time), mins(r.time) + r.dur)); (days || []).forEach((d) => dayItems(db, d).filter(timed).forEach((i) => see(mins(i.time), mins(i.time) + i.dur))); return [a, b]; };

// melhor horário livre do dia, perto do que você prefere, com meia hora de folga dos vizinhos
export const freeSlot = (db, day, dur, { want = 960, extra, now, gap = 30, a = 480, b = 1320, but } = {}) => {
  if (now && day < now.d) return null;
  const busy = dayItems(db, day, extra).filter((i) => timed(i) && !i.done && (but == null || i.id !== but)).map((i) => [mins(i.time) - gap, mins(i.time) + i.dur + gap]); let best = null;
  for (let t = a; t + dur <= b; t += 30) if ((!now || day > now.d || t > now.m + 30) && !busy.some((q) => t < q[1] && t + dur > q[0]) && (best === null || Math.abs(t - want) < Math.abs(best - want))) best = t;
  return best;
};
export const withIds = (items, add) => { let n = Math.max(0, ...items.map((i) => i.id)); return [...items, ...add.map((x) => ({ ...x, id: ++n }))]; };
export const total = (l) => cents(sum(l.map((i) => i.cost || 0)));
