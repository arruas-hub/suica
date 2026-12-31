import { cache, pending, recsIn, invoiceItems, invoices, invItem, dayItems, total } from './agenda.js';
import { cents, sum, plain } from './text.js';
import { addMonths, ymd, dn, ymKey } from './dates.js';

export const CATS = ['Alimentação', 'Transporte', 'Lazer', 'Material', 'Saúde', 'Casa', 'Roupas', 'Outros'];
export const catOf = (t) => { const q = plain(t); return /almoco|cafe|jantar|lanche|restaurante|pizza|ifood|padaria|mercado|bandejao|cantina|acai|hamburguer|comida|sorvete|mc ?donald|supermerc|atacad|lanchonete|burger|bk brasil|subway|starbucks|rappi|carrefour|assai|pao de acucar|hortifruti|confeitaria|churrasc|sushi|doceria/.test(q) ? 'Alimentação' : /uber|\b99|taxi|onibus|metro|gasolina|passe|trem|combust|posto|estacion|bilhete|passagem|\bshell\b|ipiranga|petrobras|buser|blablacar|pedagio|\bsptrans\b/.test(q) ? 'Transporte' : /xerox|livro|apostila|caderno|caneta|impress|papelaria|livraria|kalunga|copiadora/.test(q) ? 'Material' : /cinema|show|\bbar\b|festa|jogo|balada|cerveja|ingresso|steam|viagem|cinemark|netflix|spotify|prime video|disney|playstation|nintendo|airbnb/.test(q) ? 'Lazer' : /farmacia|remedio|consulta|dentista|drogaria|whey|creatina|drogasil|droga raia|pague menos|smart ?fit|academia|hospital|laboratorio/.test(q) ? 'Saúde' : /aluguel|condominio|\bluz\b|energia|internet|\bagua\b|\bgas\b|limpeza|movel|\benel\b|sabesp|\bvivo\b|\bclaro\b|leroy/.test(q) ? 'Casa' : /roupa|tenis|camisa|calca|renner|shein|riachuelo|\bzara\b|\bc ?& ?a\b|centauro|\bnike\b|adidas/.test(q) ? 'Roupas' : 'Outros'; };

// ---- saldo: o que você informou, mais o que entrou, menos o que saiu
export const balance = (db) => cache(db, 'bal', () => {
  if (db.cash == null) return 0;
  const inn = sum(db.ins.filter((x) => !x.old).map((x) => x.value)), out = sum(db.spends.filter((x) => !x.card && !x.old).map((x) => x.value)), recs = sum(db.recs.flatMap((r) => Object.values(r.done || {}).map((q) => (r.type === 'income' ? q.v : -q.v)))), inv = db.card ? sum(Object.values(db.card.paid || {}).map((p) => p.v)) : 0, pots = sum(db.moves.map((x) => x.value));
  return cents(db.cash + inn - out + recs - inv - pots);
});
export const partOf = (x) => cents(x.value / (x.parts || 1));
export const spentOn = (db, d) => cents(sum(db.spends.filter((x) => x.day === d).map(partOf)));
// até quando o dinheiro precisa durar: a próxima entrada marcada, ou o fim do mês
export const until = (db, T) => cache(db, 'until' + T, () => {
  const p = pending(db, 'income', T + 62), late = p.filter((i) => i.day <= T), nx = p.find((i) => i.day > T);
  if (late.length) { const i = late[late.length - 1], end = i.day === T ? T + 1 : T + 3; return { end: nx ? Math.min(end, nx.day) : end, name: i.title, late: i, day: i.day }; }
  if (nx) return { end: nx.day, name: nx.title, day: nx.day };
  // sem entrada cadastrada, o saldo precisa durar 30 dias: assim o fim do mês não libera tudo de uma vez
  return { end: T + 30, name: null, day: T + 29 };
});
// o que ainda vai sair entre dois dias: contas, faturas e reservas de compromissos
export const outflows = (db, T, end) => cache(db, 'out' + T + '.' + end, () => [
  ...pending(db, 'bill', end), ...[...invoices(db).values()].filter((q) => q.due <= end).map((q) => invItem(db, q)).filter((i) => !i.done),
  ...db.items.filter((i) => i.kind === 'event' && i.cost && i.paid == null && i.day > T && i.day <= end),
].sort((a, b) => a.day - b.day));
export const money = (db, T) => cache(db, 'money' + T, () => {
  const set = db.cash != null, bal = balance(db), u = until(db, T), days = Math.max(1, u.end - T), gap = db.bank && db.bank.gap > 0 ? db.bank.gap : 0, cashToday = cents(gap + sum(db.spends.filter((x) => x.day === T && !x.card).map((x) => x.value)));
  const plans = outflows(db, T, u.end - 1), dues = new Set(plans.filter((i) => i.inv).map((i) => i.inv));
  // compra de hoje no cartão já aparece em "gasto hoje": sai da fatura para não contar duas vezes
  const cardToday = db.card ? cents(sum([...invoices(db).values()].filter((q) => dues.has(q.due)).flatMap((q) => q.list.filter(([x]) => x.day === T).map(([, v]) => v)))) : 0;
  const committed = cents(total(plans) - cardToday), start = cents(bal + cashToday), avail = cents(start - committed), perDay = Math.max(0, Math.floor(avail / days)), spent = cents(spentOn(db, T) + gap), planned = cents(sum(dayItems(db, T).filter((i) => i.kind === 'event' && i.cost && i.paid == null).map((i) => i.cost)));
  return { set, balance: bal, until: u, days, plans, committed, start, avail, perDay, spent, planned, left: cents(perDay - spent - planned), end: cents(bal - total(plans)) };
});
// saldo previsto no fim de um dia, só com o que já se sabe
export const balAt = (db, T, d) => cents(balance(db) - total(outflows(db, T, d)) + total(pending(db, 'income', d)));
export const spendsIn = (db, from, to) => db.spends.filter((x) => x.day >= from && x.day <= to);
export const monthRange = (T, k = 0) => { const [y, m] = ymd(T), a = dn(y, m + k, 1); return [a, addMonths(a, 1) - 1]; };
export const byCat = (list) => { const c = {}; list.forEach((x) => { const n = x.cat || catOf(x.title); c[n] = cents((c[n] || 0) + partOf(x)); }); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
export const saved = (db, g) => cents((g.base || 0) + sum(db.moves.filter((x) => x.goal === g.id).map((x) => x.value)) + sum(db.recs.filter((r) => r.goal === g.id).flatMap((r) => Object.values(r.done || {}).map((q) => q.v))));
export const monthly = (r) => (r.freq === 'week' ? cents((r.value * 52) / 12) : r.freq === 'year' ? cents(r.value / 12) : r.value);
export { recsIn, invoiceItems, ymKey };
