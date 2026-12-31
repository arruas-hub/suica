// Banco ligado: recebe saldo e lançamentos da ponte e encaixa no que você já tem, sem repetir nada
import { fromIso, iso, addMonths } from './dates.js';
import { cents, plain, uid, sum } from './text.js';
import { tidy, skipOf } from './bank.js';
import { catOf, balance } from './money.js';
import { pending, invoices } from './agenda.js';

const DAY = 864e5, near = (a, b) => Math.abs(a - b) < 0.005;
export const newKey = () => { const b = crypto.getRandomValues(new Uint8Array(24)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_'); };
export const cleanUrl = (t) => { const q = /^(?:https:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.workers\.dev)(?:[/?#].*)?$/i.exec(String(t || '').trim()); return q ? 'https://' + q[1].toLowerCase() : null; };

// "Transferência enviada pelo Pix|FULANO" vira "Pix para Fulano"
export const nameOf = (x) => {
  const raw = String(x.texto || '').replace(/\s*\|\s*/g, ' - ').trim(), q = /^(?:transfer[eê]ncia|pix|ted|doc)(?![a-zà-ú])\s*(?:-\s*)?(enviad[ao]|recebid[ao]|efetuad[ao]|realizad[ao])?(?:\s+(?:pelo|via|por)\s+pix)?\s*[-:]?\s*(.*)$/i.exec(raw);
  if (q && (q[1] || x.quem)) { const who = x.quem || q[2].split(' - ')[0]; return tidy((/pix/i.test(raw + x.tipo) ? 'Pix ' : 'Transferência ') + (who ? (x.valor < 0 ? 'para ' : 'de ') + tidy(who).replace(/\S+/g, (w) => (/^(d[aeo]s?|e)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())) : x.valor < 0 ? 'enviado' : 'recebido')); }
  return tidy(raw.replace(/^(?:compra (?:no|com|de) (?:d[eé]bito|cart[aã]o)(?: via nupay)?|compra (?:d[eé]bito|cart[aã]o)|pagamento (?:efetuado|de boleto(?: efetuado)?)|d[eé]bito autom[aá]tico)\s*[-:]\s*/i, '') || raw);
};
// não é gasto nem ganho: fatura paga, dinheiro guardado, transferência entre contas suas
const why = (x) => (x.tipo === 'PAGAMENTO_FATURA' ? 'fatura' : x.minha ? 'minha' : /RESGATE_APLIC|RENDIMENTO_APLIC/.test(x.tipo) ? 'guardado' : (() => { const s = skipOf({ title: x.texto }); return /fatura/.test(s) ? 'fatura' : s ? 'guardado' : ''; })());
const words = (t) => plain(t).split(/[^a-z0-9]+/).filter((w) => w.length > 3);
const alike = (a, b) => { const w = words(b); return words(a).some((q) => w.includes(q)); };

export const since = (db, T) => iso(!db.bank || !db.bank.at ? T - 75 : Math.min(T - 12, (db.bank.day == null ? T : db.bank.day) - 12));

export const merge = (db, data, T, at) => {
  const was = db.bank || {}, first = !was.at || was.rebase, off = was.off || {}, on = data.contas.filter((c) => !off[c.id]), accs = Object.fromEntries(on.map((c) => [c.id, c])), imported = { ...db.imported }, taken = new Set(Object.values(imported).filter((v) => v !== 1)), linked = new Set(taken);
  let spends = db.spends.slice(), ins = db.ins.slice(), recs = db.recs, card = db.card, net = 0; const news = { out: 0, inn: 0 }, learned = {};
  spends.forEach((x) => { if (x.cat) learned[plain(x.title)] = x.cat; });
  const plastic = on.find((c) => c.cartao); if (!card && plastic && plastic.vence) { const v = fromIso(plastic.vence), f = plastic.fecha ? fromIso(plastic.fecha) : v - 7, dom = (d) => new Date(d * DAY).getUTCDate(); card = { close: dom(f), due: dom(v), paid: {} }; }
  const list = data.gastos.filter((x) => accs[x.conta]).map((x) => ({ ...x, day: fromIso(x.dia), card: accs[x.conta].cartao, key: 'b' + x.ref })).filter((x) => x.day != null).sort((a, b) => a.day - b.day);

  // ida e volta entre duas contas suas: some dos gastos
  const pair = new Set(), acct = list.filter((x) => !x.card && !x.pend && !imported[x.key]); acct.filter((x) => x.valor < 0).forEach((x) => { const y = acct.find((q) => !pair.has(q.key) && q.valor > 0 && q.conta !== x.conta && near(q.valor, -x.valor) && Math.abs(q.day - x.day) <= 1); if (y) { pair.add(x.key); pair.add(y.key); } });
  const mark = (rec, day, x) => { recs = recs.map((r) => (r.id === rec ? { ...r, done: { ...(r.done || {}), [day]: { d: x.day, v: Math.abs(x.valor) } } } : r)); };
  const known = (l, x, v) => l.filter((q) => !taken.has(q.id) && !!q.card === !!x.card && near(q.value, v) && Math.abs(q.day - x.day) <= 2).sort((a, b) => Math.abs(a.day - x.day) - Math.abs(b.day - x.day))[0];

  for (const x of list) {
    if (imported[x.key]) continue; const v = Math.abs(x.valor), title = nameOf(x);
    if (x.card) {
      if (x.valor > 0) { if (why(x) === 'fatura' || /pagamento/i.test(x.texto) || x.day > T) { if (x.day <= T) imported[x.key] = 1; continue; } const id = uid(); spends.push({ id, day: x.day, title: 'Estorno: ' + title, value: -v, cat: learned[plain(title)] || catOf(title), card: true, parts: 1 }); imported[x.key] = id; news.out++; continue; }
      const p = x.parc, base = tidy(title.replace(/\s*[-(]?\s*(?:parc(?:ela)?\.?\s*)?\d{1,2}\s*(?:\/|de)\s*\d{1,2}\)?\s*$/i, '')), n = p ? p.de : 1, day = p ? (p.dia ? fromIso(p.dia) : addMonths(x.day, 1 - p.n)) : x.day, value = p ? cents(p.total || v * n) : v;
      if (day > T) continue; const group = p ? ['p' + x.conta, plain(base), n, p.dia || 'v' + Math.round(v)].join('|') : null;
      // cada parcela chega como uma linha: a compra entra uma vez só, dividida em n
      if (group && imported[group]) { imported[x.key] = 1; continue; }
      const had = known(spends, { ...x, day }, value), id = had ? had.id : uid(); taken.add(id); imported[x.key] = id; if (group) imported[group] = 1;
      if (!had) { spends.push({ id, day, title: base, value, cat: learned[plain(base)] || catOf(base), card: true, parts: n }); news.out++; } continue;
    }
    if (x.pend || x.day > T) continue; const no = pair.has(x.key) ? 'minha' : why(x), inn = x.valor > 0;
    // já anotado por você, ou conta fixa que você já marcou: só liga os dois
    const had = known(inn ? ins : spends, x, v); if (had) { taken.add(had.id); imported[x.key] = had.id; continue; }
    const paid = recs.filter((r) => (r.type === 'income') === inn).flatMap((r) => Object.entries(r.done || {}).map(([d, q]) => ({ id: r.id + '@' + d, v: q.v, d: q.d }))).find((q) => !taken.has(q.id) && near(q.v, v) && Math.abs(q.d - x.day) <= 3); if (paid) { taken.add(paid.id); imported[x.key] = paid.id; continue; }
    net = cents(net + x.valor); imported[x.key] = 1;
    if (no === 'fatura' && card) {
      const q = [...invoices({ ...db, spends, card }).values()].filter((f) => Math.abs(f.due - x.day) <= 12).sort((a, b) => Math.abs(a.total - v) - Math.abs(b.total - v) || Math.abs(a.due - x.day) - Math.abs(b.due - x.day)).find((f) => !(card.paid || {})[f.due]), done = Object.entries(card.paid || {}).find(([d, f]) => !taken.has('f' + d) && near(f.v, v) && Math.abs(f.d - x.day) <= 5);
      if (done) { net = cents(net - x.valor); taken.add('f' + done[0]); imported[x.key] = 'f' + done[0]; } else if (q) { card = { ...card, paid: { ...(card.paid || {}), [q.due]: { d: x.day, v } } }; taken.add('f' + q.due); imported[x.key] = 'f' + q.due; } continue;
    }
    // conta ou entrada que você cadastrou e ainda estava aberta: marca sozinha
    const want = pending({ ...db, recs }, inn ? 'income' : 'bill', x.day + 7).filter((r) => Math.abs(r.day - x.day) <= 7 && (no !== 'guardado' || r.goal) && (near(r.cost, v) || (alike(r.title, title) && Math.abs(r.cost - v) <= r.cost * 0.4))).sort((a, b) => Math.abs(a.cost - v) - Math.abs(b.cost - v) || Math.abs(a.day - x.day) - Math.abs(b.day - x.day))[0];
    if (want) { mark(want.rec, want.day, x); const id = want.rec + '@' + want.day; taken.add(id); imported[x.key] = id; news[inn ? 'inn' : 'out']++; continue; }
    if (no) continue; const id = uid(); imported[x.key] = id; taken.add(id);
    if (inn) { ins.push({ id, day: x.day, title, value: v }); news.inn++; } else { spends.push({ id, day: x.day, title, value: v, cat: learned[plain(title)] || catOf(title) }); news.out++; }
  }

  // primeira vez: fatura que já passou conta como paga
  if (first && card) { const paid = { ...(card.paid || {}) }; for (const q of invoices({ ...db, spends, card }).values()) if (q.due < T && !paid[q.due]) paid[q.due] = { d: q.due, v: q.total }; card = { ...card, paid }; }

  const money = on.filter((c) => !c.cartao), total = cents(sum(money.map((c) => c.saldo))), seen = was.seen || {}, live = money.length > 0 && (first || money.every((c) => c.naHora || (c.em || '') > (seen[c.id] || '')));
  const next = { ...db, spends, ins, recs, card, imported }, level = (v) => { next.cash = cents((db.cash || 0) + v - balance({ ...next, cash: db.cash || 0 })); }; let gap = first ? 0 : was.gap || 0, gapDay = was.gapDay == null ? T : was.gapDay;
  if (live) {
    // o que o saldo mostra que saiu (ou entrou) e nenhum lançamento explica ainda
    if (!first) { const g = cents(gap + balance(db) + net - total), start = was.since == null ? T : was.since, born = (q) => parseInt(String(q.id).slice(0, 8), 36) > was.at, hand = (l) => cents(sum(l.filter((q) => !q.card && !q.old && !linked.has(q.id) && born(q)).map((q) => q.value))),
      // gasto que você anotou e o saldo não sentiu: foi em dinheiro vivo
      h = g < 0 ? Math.min(0, g + hand(db.spends)) : Math.max(0, g - hand(db.ins)), eps = Math.abs(h) < 0.01 ? 0 : cents(h); if (eps !== gap) gapDay = T; gap = eps < 0 && T <= start + 2 ? 0 : eps; }
    level(total); next.cashAt = T;
  } else if (db.cash != null) level(cents(balance(db) + net));
  if (gap && T - gapDay > 3) gap = 0;
  next.bank = { ...was, rebase: false, at, day: T, since: was.since == null || !was.at ? T : was.since, gap, gapDay: gap ? gapDay : null, live: live && money.some((c) => c.naHora), accs: data.contas.map((c) => ({ id: c.id, banco: c.banco, nome: c.nome, cartao: c.cartao, saldo: c.saldo })), seen: Object.fromEntries(money.map((c) => [c.id, c.em || ''])), links: data.conexoes, err: null, soft: false };
  return { db: next, news, gap };
};
// gasto anotado à mão com o banco ligado: se o saldo já caiu por causa dele, não desconta de novo
export const absorb = (db, x, T) => { const b = db.bank; if (!b || !b.at || x.card || x.old || !(x.value > 0)) return null; const out = !x.inn, g = out ? b.gap || 0 : -(b.gap || 0); if (g + 0.005 < x.value && x.day >= T) return null; const left = cents(Math.max(0, g - x.value)); return { old: true, bank: { ...b, gap: g > 0 ? (out ? left : -left) || 0 : b.gap || 0 } }; };

const SAY = { codigo: 'O código do app não bate com o do servidor. Copie de novo e troque lá.', 'codigo-fraco': 'Falta o código do app no servidor.', 'falta-chave': 'Falta a chave do Pluggy no servidor.', 'chave-errada': 'O Pluggy recusou a chave. Confira o Client ID e o Client Secret no servidor.', 'chave-vencida': 'A chave do Pluggy venceu. Gere outra no Passport e troque no servidor.', 'sem-conexao': 'Falta o itemId do seu banco no servidor.', 'conexao-nao-achada': 'O Pluggy não achou esse banco. Confira o itemId.', limite: 'O banco pediu para esperar. Tento de novo mais tarde.', 'fora-do-ar': 'O banco não respondeu agora. Tento de novo mais tarde.' };
export const call = async (b, desde, agora) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
  try {
    const r = await fetch(b.url + '/v1/banco?desde=' + desde + (agora ? '&agora=1' : ''), { headers: { authorization: 'Bearer ' + b.key }, signal: c.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }), q = await r.json().catch(() => null);
    if (!r.ok || !q || q.v !== 1 || !Array.isArray(q.contas) || !Array.isArray(q.gastos)) return { soft: !!q && ['limite', 'fora-do-ar'].includes(q.erro), err: (q && SAY[q.erro]) || 'Esse endereço não respondeu como o servidor do Suíça.' };
    return { data: q };
  } catch { return { soft: true, err: navigator.onLine === false ? 'Sem internet agora.' : 'Não consegui falar com o servidor. Confira o endereço.' }; } finally { clearTimeout(t); }
};
