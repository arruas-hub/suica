import { cache, classes, dayItems, freeSlot, offName, timed } from './agenda.js';
import { sum, plain } from './text.js';
import { clock, monday } from './dates.js';

export const subOf = (db, id) => db.subs.find((u) => u.id === id);
export const scale = (db) => (db.term.pass > 10 ? 100 : 10);

// ---- faltas
export const meetings = (db, u) => cache(db, 'meet' + u.id, () => { const { start, end } = db.term; if (!start || !end) return u.slots.length * 18; let n = 0; for (let d = start; d <= end; d++) n += classes(db, d).filter((c) => c.sub === u.id).length; return n; });
export const maxAbs = (db, u) => (u.max != null ? u.max : Math.floor((meetings(db, u) * db.term.abs) / 100));
export const missOf = (db, u) => (u.miss0 || 0) + Object.keys(db.missed).filter((q) => db.missed[q] && q.startsWith('c' + u.id + '.')).length;

// ---- notas: média pelo peso, e quanto falta tirar no que ainda não tem nota
export const gradeOf = (db, u) => {
  const W = sum(u.grades.map((g) => g.w)), done = u.grades.filter((g) => g.val != null), got = sum(done.map((g) => g.w * g.val)), w = sum(done.map((g) => g.w)), left = W - w, need = left > 0 ? (db.term.pass * W - got) / left : null;
  return { W, w, left, avg: w ? got / w : null, final: left > 0 || !W ? null : got / W, need: need == null ? null : Math.max(0, Math.ceil(need * 10 - 1e-6) / 10), next: u.grades.find((g) => g.val == null) || null, none: !W };
};
// nota que falta em uma prova só, supondo a média mínima nas outras que faltam
export const needIn = (db, u, gid) => { const g = u.grades.find((x) => x.id === gid); if (!g || g.val != null) return null; const W = sum(u.grades.map((x) => x.w)), rest = sum(u.grades.filter((x) => x !== g).map((x) => x.w * (x.val == null ? db.term.pass : x.val))); return Math.max(0, Math.ceil(((db.term.pass * W - rest) / g.w) * 10 - 1e-6) / 10); };

// ---- estudo
export const studyDay = (db, d) => cache(db, 'std' + d, () => { const l = db.logs.filter((x) => x.day === d), has = new Set(l.map((x) => x.item).filter(Boolean)); return sum(l.map((x) => x.m)) + sum(db.items.filter((i) => i.kind === 'study' && i.done && i.day === d && !has.has(i.id)).map((i) => i.dur)); });
export const studySub = (db, sub, from, to) => { const l = db.logs.filter((x) => x.sub === sub && x.day >= from && x.day <= to), has = new Set(l.map((x) => x.item).filter(Boolean)); return sum(l.map((x) => x.m)) + sum(db.items.filter((i) => i.kind === 'study' && i.done && i.sub === sub && i.day >= from && i.day <= to && !has.has(i.id)).map((i) => i.dur)); };
export const studyWeek = (db, T) => { let n = 0; for (let d = monday(T); d <= T; d++) n += studyDay(db, d); return n; };
export const studyLast7 = (db, T) => { let n = 0; for (let d = T - 6; d <= T; d++) n += studyDay(db, d); return n; };
export const bookedOn = (db, d, sub, extra) => sum(dayItems(db, d, extra).filter((i) => i.kind === 'study' && !i.done && (!sub || i.sub === sub)).map((i) => i.dur));

// encaixa horas de estudo antes de uma data: dias mais vazios primeiro, sem passar do que dá para render
export const plan = (db, now, { sub, from, to, need, names, extra = [] }) => {
  let have = 0; const out = [], days = [];
  for (let d = Math.max(from, now.d); d < to; d++) { have += bookedOn(db, d, sub, extra); days.push(d); }
  let left = Math.max(0, need - have);
  const free = (d) => !!offName(db, d) || !classes(db, d).length, weight = (d) => bookedOn(db, d, null, extra) - (free(d) ? 60 : 0);
  const spread = days.sort((a, b) => weight(a) - weight(b) || a - b);
  for (const d of spread) {
    if (left < 30) break;
    const room = (free(d) ? 210 : 150) - bookedOn(db, d, null, extra), dur = Math.floor(Math.min(left, free(d) ? 120 : 90, room) / 30) * 30, t = dur >= 30 ? freeSlot(db, d, dur, { extra, now, want: free(d) ? 600 : 960 }) : null;
    if (t != null) { out.push({ day: d, time: clock(t), dur }); left -= dur; }
  }
  out.sort((a, b) => a.day - b.day).forEach((x, i) => { x.title = names[i] || names[names.length - 1]; });
  return { have, out, left };
};
export const exams = (db, T) => cache(db, 'ex' + T, () => db.items.filter((i) => i.kind === 'exam' && !i.done && i.day >= T).sort((a, b) => a.day - b.day || (a.time < b.time ? -1 : 1)));
export const awaiting = (db, T) => db.items.filter((i) => i.kind === 'exam' && i.day < T && i.sub && i.grade && T - i.day < 60 && ((subOf(db, i.sub) || { grades: [] }).grades.find((g) => g.id === i.grade) || { val: 0 }).val == null);
// nomes dos blocos: primeiro os assuntos que faltam, depois revisão ou entrega
export const blockNames = (db, e) => { const booked = new Set(db.items.filter((i) => i.kind === 'study' && i.exam === e.id).map((i) => i.title)), pend = (e.topics || []).filter((t) => !t[1]).map((t) => t[0]).filter((t) => !booked.has(t)), u = subOf(db, e.sub); return [...pend, e.deliver ? 'Fechar: ' + e.title.replace(/^Entregar? /i, '') : 'Revisão' + (u ? ' de ' + u.name : ': ' + e.title)]; };
export const examNeed = (e) => { const p = (e.topics || []).filter((t) => !t[1]).length; return (e.topics || []).length ? p * 75 + 75 : e.deliver ? 180 : 300; };
export const findSub = (db, text) => { const q = ' ' + plain(text).replace(/[^a-z0-9]+/g, ' ') + ' '; return db.subs.find((u) => q.includes(' ' + plain(u.name) + ' ')) || db.subs.find((u) => { const w = plain(u.name).split(/[^a-z0-9]+/).find((x) => x.length > 3); return (w && q.includes(' ' + w + ' ')) || (u.short && q.includes(' ' + plain(u.short) + ' ')); }); };
export { timed };
