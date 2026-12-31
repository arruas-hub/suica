// Entende uma frase curta: "prova de estatística dia 22 às 10h", "gastei 18 no almoço no cartão", "comi 3 ovos"
import { wdOf, ymd, dn, addMonths, monthLen, mins, MESES } from './dates.js';
import { cap, plain, money as toNum, uid } from './text.js';
import { FOODS } from './body.js';
import { findSub, subOf } from './school.js';
import { classes, dayItems, withIds } from './agenda.js';
import { catOf } from './money.js';

const LINK = ['no', 'na', 'nos', 'nas', 'em', 'de', 'do', 'da', 'as', 'a', 'um', 'uma', 'por', 'e', 'para', 'pra', 'pro', 'com', 'das', 'ate', 'o', 'os'];
const DAYN = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6, dom: 0, seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6 };
const month = (w) => MESES.findIndex((m) => plain(m) === w || (w.length === 3 && plain(m).slice(0, 3) === w));
// próximo dia N do mês; se já passou, vai para o mês seguinte que tenha esse dia
export const nextDom = (T, n) => { const [y, m] = ymd(T); for (let k = 0; k < 13; k++) { const f = addMonths(dn(y, m, 1), k), [Y, M] = ymd(f); if (n <= monthLen(Y, M) && dn(Y, M, n) >= T) return dn(Y, M, n); } return T; };
const inYear = (T, d, m) => { const [y] = ymd(T); if (d < 1 || m < 0 || m > 11 || d > monthLen(2028, m)) return null; const a = dn(y, m, d); return a >= T ? a : dn(y + 1, m, d); };

export const parse = (db, raw, now) => {
  const T = now.d, words = raw.toLowerCase().replace(/r\$\s*/g, 'r$').replace(/,(?!\d)/g, ' ').replace(/[!?;]/g, ' ').trim().split(/\s+/).filter(Boolean); if (!words.length) return null;
  const w0 = plain(words[0]), todo = /..(ar|er|ir)$/.test(w0) && !/^(jantar|uber|celular|hamburguer|bazar|bar)$/.test(w0), slept = /^dormi$/.test(w0), body = /^(peso|pesei)$/.test(w0);
  let value = null, time = '', end = '', day = null, spend = false, card = false, parts = 1, late = false; const rest = [];
  for (let i = 0; i < words.length; i++) {
    const w = plain(words[i]), nx = plain(words[i + 1] || ''), n2 = plain(words[i + 2] || ''), n3 = plain(words[i + 3] || ''), wd = w.replace('-feira', '').replace(/\.$/, '');
    const t = w.match(/^(\d{1,2})(?:h(\d{2})?|:(\d{2}))$/), n = w.match(/^(r\$)?(\d+(?:\.\d{3})*(?:,\d{1,2})?|\d+\.\d{1,2})$/), date = w.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/), x = w.match(/^(\d{1,2})x$/);
    const clockAt = (h, m) => { const v = String(h).padStart(2, '0') + ':' + (m || '00'); if (!time) time = v; else if (!end) end = v; };
    if (date) { const y = date[3] ? +date[3] + (date[3].length === 2 ? 2000 : 0) : null, m = +date[2] - 1; const d = y ? (m < 12 && +date[1] <= monthLen(y, m) ? dn(y, m, +date[1]) : null) : inYear(T, +date[1], m); if (d != null) { day = d; continue; } }
    if (w === 'dia' && /^\d{1,2}$/.test(nx) && +nx >= 1 && +nx <= 31) { if (n2 === 'de' && month(n3) >= 0) { const d = inYear(T, +nx, month(n3)); if (d != null) day = d; i += 3; } else { day = nextDom(T, +nx); i++; } }
    else if (/^\d{1,2}$/.test(w) && nx === 'de' && month(n2) >= 0 && inYear(T, +w, month(n2)) != null) { day = inYear(T, +w, month(n2)); i += 2; }
    else if (x && !todo) { parts = Math.max(1, Math.min(24, +x[1])); card = true; }
    else if (t && +t[1] < 24 && +(t[2] || t[3] || 0) < 60) { if (slept && value == null) { value = +t[1] + (+(t[2] || t[3] || 0) >= 30 ? 0.5 : 0); } else clockAt(t[1], t[2] || t[3]); }
    else if (n && /^(h|hs|horas?)$/.test(nx) && +n[2].replace(',', '.') < 24) { if (slept) value = toNum(n[2]); else clockAt(parseInt(n[2], 10), /,5|\.5/.test(n[2]) ? '30' : '00'); i++; }
    else if (n && value == null && (n[1] || !todo || /^(reais|real)$/.test(nx))) { value = toNum(n[2]); if (/^(reais|real|kg|quilos?)$/.test(nx)) i++; }
    else if (/^(gastei|paguei|comprei)$/.test(w)) spend = true;
    else if (/^(cartao|credito)$/.test(w) && db.card) card = true;
    else if (w === 'hoje') day = T; else if (w === 'ontem') { day = T - 1; late = true; } else if (w === 'amanha') day = day === T + 0.5 ? T + 2 : T + 1;
    else if (w === 'depois' && nx === 'de' && n2 === 'amanha') { day = T + 2; i += 2; }
    else if (wd in DAYN && day == null && (wd.length > 3 || /-feira|\.$/.test(w)) && !(/^(segunda)$/.test(wd) && /^(chamada|fase|prova|lista|nota)$/.test(nx))) { const g = (DAYN[wd] - wdOf(T) + 7) % 7; day = T + (g || 7); }
    else rest.push(words[i]);
  }
  while (rest.length && LINK.includes(plain(rest[0]))) rest.shift(); while (rest.length && LINK.includes(plain(rest[rest.length - 1]))) rest.pop();
  let text = rest.join(' '); const u = findSub(db, text); if (u) { const w = plain(u.name).split(' ')[0]; text = text.split(' ').map((q) => (plain(q) === w ? u.name.split(' ')[0].toLowerCase() : q)).join(' '); } const title = cap(text), id = u && u.id;
  if (body && value > 25 && value < 300) return { type: 'weight', title: 'Peso', value: Math.round(value * 10) / 10 };
  if (slept && value != null && value > 0 && value <= 16) return { type: 'sleep', title: 'Sono', value: Math.round(value * 2) / 2 };
  if (/^(comi|tomei)$/.test(w0)) { const q = plain(raw), own = db.foods.find((f) => q.includes(plain(f[0]))), f = own || FOODS.find((k) => k[2].test(q)); if (f) return { type: 'food', title: f[0], value: Math.max(1, Math.min(12, Math.round(value || 1))), g: f[1] }; }
  if (/^(faltei|falta)$/.test(w0)) { const d = day == null || day > T ? T : day, c = classes(db, d).find((k) => !id || k.sub === id); if (c) return { type: 'miss', title: 'Falta em ' + c.title, day: d, cls: c.id }; }
  if (/^(recebi|ganhei)$/.test(w0)) return { type: 'income', title: cap(rest.slice(1).filter((q, k) => k || !LINK.includes(plain(q))).join(' ')) || 'Entrada', value, day: late ? day : T };
  if (/^(guardei|juntei)$/.test(w0)) { const pots = db.goals.filter((g) => g.type === 'save'), g = pots.find((k) => plain(raw).includes(plain(k.title).split(' ').find((q) => q.length > 3) || '\0')) || pots[0]; if (g) return { type: 'save', title: 'Guardar para ' + g.title.toLowerCase(), value, goal: g.id }; }
  const type = /^(prova|p[1-4]|entregar?|trabalho|seminario|apresentacao|teste|simulado)$/.test(w0) ? 'exam' : /^(estudar|revisar|estudo)$/.test(w0) ? 'study' : '';
  if (!type && (spend || (value != null && !time && (day == null || day <= T)))) return { type: 'spend', title: title || 'Gasto', value, day: day != null && day <= T ? day : T, card: card && !!db.card, parts: db.card ? parts : 1 };
  if (!type && !time && day == null) return { type: 'task', title, day: T };
  const dur = time && end && mins(end) > mins(time) ? mins(end) - mins(time) : null, deliver = type === 'exam' && /^(entregar?|trabalho)$/.test(w0);
  // a hora sozinha, já passada, quer dizer amanhã
  const d = day == null ? (time && mins(time) <= now.m && type !== 'exam' ? T + 1 : T) : day, cls = type === 'exam' && !time && !deliver && id ? classes(db, d).find((c) => c.sub === id) : null;
  let grade = null; if (type === 'exam' && u) { const m = plain(raw).match(/\bp([1-4])\b/), open = u.grades.filter((g) => g.val == null); grade = ((m && open.find((g) => plain(g.name) === 'p' + m[1])) || (!deliver && !m && open[0]) || {}).id || null; }
  return { type: type || 'event', title: title || 'Compromisso', day: d, time: cls ? cls.time : time || (deliver ? '23:59' : ''), dur: dur || (cls ? cls.dur : null), cost: type ? 0 : value || 0, sub: id || null, deliver, grade, guess: !!cls };
};
export const valid = (p) => !!p && !!p.title && (['spend', 'income', 'save', 'weight'].includes(p.type) ? p.value > 0 : true);

// devolve só o que muda no estado
export const apply = (db, p, now) => {
  const T = now.d;
  if (p.type === 'weight') return { weights: setDay(db.weights, T, { kg: p.value }) };
  if (p.type === 'sleep') return { sleep: { ...db.sleep, [T]: { en: 1, ...(db.sleep[T] || {}), h: p.value } } };
  if (p.type === 'food') return { food: [...db.food, { id: uid(), day: T, name: p.title, g: p.g * p.value, n: p.value }] };
  if (p.type === 'miss') return { missed: { ...db.missed, [p.cls]: 1 } };
  if (p.type === 'income') return { ins: [...db.ins, { id: uid(), day: p.day, title: p.title, value: p.value }] };
  if (p.type === 'save') return { moves: [...db.moves, { id: uid(), goal: p.goal, day: T, value: p.value }] };
  if (p.type === 'spend') {
    const key = plain(p.title.split(' ')[0]), id = uid(), hit = dayItems(db, p.day).find((i) => i.kind === 'event' && typeof i.id === 'number' && i.cost && i.paid == null && plain(i.title.split(' ')[0]) === key);
    return { spends: [...db.spends, { id, day: p.day, title: p.title, value: p.value, cat: catOf(p.title), ...(p.card ? { card: true, parts: p.parts || 1 } : {}), ...(hit ? { item: hit.id } : {}) }], ...(hit ? { items: db.items.map((i) => (i.id === hit.id ? { ...i, paid: p.value } : i)) } : {}) };
  }
  const u = p.sub && subOf(db, p.sub);
  return { items: withIds(db.items, [{ day: p.day, time: p.time || '', dur: p.type === 'task' || (p.type === 'exam' && p.deliver) ? null : p.dur || (p.type === 'exam' ? 120 : 60), kind: p.type, title: p.title, short: u ? u.short : p.title.slice(0, 4), sub: p.sub || null, note: '', cost: p.cost || 0, ...(p.type === 'exam' ? { deliver: !!p.deliver, topics: [], grade: p.grade || null } : {}) }]) };
};
export const setDay = (list, day, v) => [...list.filter((x) => x.day !== day), { day, ...v }].sort((a, b) => a.day - b.day);
