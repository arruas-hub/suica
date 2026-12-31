// Lê extrato OFX ou CSV baixado do banco. Nada sai do aparelho.
import { dn } from './dates.js';
import { money, plain, cap, cents, uid } from './text.js';
import { catOf } from './money.js';

export const tidy = (t) => { const s = String(t || '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); return cap((s === s.toUpperCase() ? s.toLowerCase() : s).slice(0, 60)) || 'Sem descrição'; };
const ofx = (text) => {
  const tag = (b, k) => { const q = new RegExp('<' + k + '>([^<\\r\\n]*)', 'i').exec(b); return q ? q[1].trim() : ''; };
  return [...text.matchAll(/<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi)].map(([, b]) => { const d = /^(\d{4})(\d{2})(\d{2})/.exec(tag(b, 'DTPOSTED')), v = money(tag(b, 'TRNAMT')); return d && v ? { day: dn(+d[1], d[2] - 1, +d[3]), value: v, title: tidy(tag(b, 'MEMO') || tag(b, 'NAME')), ref: tag(b, 'FITID') } : null; }).filter(Boolean);
};
const split = (line, sep) => { const out = []; let cur = '', q = false; for (const c of line) { if (c === '"') q = !q; else if (c === sep && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out.map((x) => x.trim()); };
const dateOf = (s) => { let q = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(s); if (q) return dn(+q[3] + (q[3].length === 2 ? 2000 : 0), q[2] - 1, +q[1]); q = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return q ? dn(+q[1], q[2] - 1, +q[3]) : null; };
const csv = (text) => {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()), sep = [';', '\t', ','].map((c) => [c, lines.slice(0, 10).reduce((n, l) => n + l.split(c).length - 1, 0)]).sort((a, b) => b[1] - a[1])[0][0], rows = lines.map((l) => split(l, sep));
  const hi = rows.findIndex((r) => r.some((c) => /^(data|date)\b/.test(plain(c))) && r.some((c) => /valor|amount|value|quantia/.test(plain(c)))), head = hi < 0 ? [] : rows[hi].map(plain), at = (re) => head.findIndex((c) => re.test(c));
  let iD = at(/^(data|date)\b/), iV = at(/^(valor|amount|value|quantia)/), iT = at(/descri|titulo|title|historico|lancamento|estabelecimento|memo|detalhe/), iR = at(/identificador|^id$|documento/);
  // fatura de cartão costuma vir com compra positiva; extrato de conta vem com gasto negativo
  const bill = head.includes('title') || head.includes('titulo') || head.some((c) => /estabelecimento|parcela/.test(c));
  const out = rows.slice(hi + 1).map((r) => {
    const d = iD >= 0 ? iD : r.findIndex((c) => dateOf(c) != null), day = d < 0 ? null : dateOf(r[d] || ''); if (day == null) return null;
    const v = iV >= 0 ? iV : r.findIndex((c, k) => k !== d && /^-?\s*(r\$)?\s*-?[\d.,]+$/i.test(c) && money(c) != null), n = v < 0 ? null : money(r[v]); if (!n) return null;
    const t = iT >= 0 && iT !== v ? r[iT] : r.filter((c, k) => k !== d && k !== v && /[a-z]{2}/i.test(c)).sort((a, b) => b.length - a.length)[0];
    return { day, value: bill ? -n : n, title: tidy(t), ref: iR >= 0 ? r[iR] : '' };
  }).filter(Boolean); out.bill = bill; return out;
};
// pagar a fatura e guardar dinheiro não são gastos novos: vêm desmarcados
export const skipOf = (x) => { const t = plain(x.title); return /fatura|pag\w* (de |do |com )?(cartao|recebido)/.test(t) ? 'pagamento de fatura' : /\b(aplicacao|resgate|rdb|cdb|poupanca|cofrinho|caixinha)\b/.test(t) ? 'dinheiro guardado' : ''; };
export const readBank = (text) => (/<OFX|<STMTTRN/i.test(text) ? ofx(text) : csv(text));
export const refOf = (x) => (x.ref ? 'i' + x.ref : x.day + '|' + x.value + '|' + plain(x.title));
// separa o que é novo do que você já anotou: mesmo valor, com até 2 dias de diferença
export const sortBank = (db, list, T) => {
  const used = new Set(), seen = {}; return list.filter((x) => x.day <= T).map((x) => {
    const base = refOf(x), n = (seen[base] = (seen[base] || 0) + 1), ref = x.ref ? base : base + '|' + n, v = Math.abs(x.value), hit = db.imported[ref] ? { id: '*' } : (x.value < 0 ? db.spends : db.ins).find((q) => !used.has(q.id) && Math.abs(q.value - v) < 0.005 && Math.abs(q.day - x.day) <= 2) || (() => { const rec = db.recs.filter((q) => (q.type === 'income') === (x.value > 0)).flatMap((q) => Object.entries(q.done || {}).map(([d, p]) => ({ id: q.id + d, v: p.v, d: p.d }))).find((q) => !used.has(q.id) && Math.abs(q.v - v) < 0.005 && Math.abs(q.d - x.day) <= 3); return rec; })();
    if (hit && hit.id !== '*') used.add(hit.id); const skip = skipOf(x); return { ...x, ref, skip, cat: x.value < 0 ? catOf(x.title) : null, dup: !!hit, on: !hit && !skip };
  }).sort((a, b) => b.day - a.day);
};
export const takeBank = (db, list, card) => { const on = list.filter((x) => x.on), imported = { ...db.imported }; on.forEach((x) => { imported[x.ref] = 1; }); return { spends: [...db.spends, ...on.filter((x) => x.value < 0).map((x) => ({ id: uid(), day: x.day, title: x.title, value: cents(-x.value), cat: x.cat, ...(card ? { card: true, parts: 1 } : {}) }))], ins: card ? db.ins : [...db.ins, ...on.filter((x) => x.value > 0).map((x) => ({ id: uid(), day: x.day, title: x.title, value: x.value }))], imported }; };
