import test from 'node:test'; import assert from 'node:assert/strict';
import * as D from '../src/lib/dates.js'; import * as A from '../src/lib/agenda.js'; import * as S from '../src/lib/school.js'; import * as M from '../src/lib/money.js'; import { money as toNum } from '../src/lib/text.js';
const d = (y, m, x) => D.dn(y, m - 1, x);
const base = (p) => ({ off: {}, term: { start: null, end: null, pass: 6, abs: 25 }, subs: [], routines: [], items: [], recs: [], spends: [], ins: [], moves: [], logs: [], missed: {}, card: null, cash: null, ...p });
test('datas', () => {
  assert.equal(D.wdOf(d(2027, 4, 13)), 2); assert.equal(D.iso(D.fromIso('2028-02-29')), '2028-02-29');
  assert.equal(D.iso(D.addMonths(d(2027, 1, 31), 1)), '2027-02-28'); assert.equal(D.iso(D.addMonths(d(2027, 11, 30), 3)), '2028-02-29');
  const h = D.holidays(2027); assert.equal(h.get(d(2027, 3, 26)), 'Sexta-feira Santa'); assert.equal(h.get(d(2027, 2, 9)), 'Carnaval'); assert.equal(h.get(d(2027, 5, 27)), 'Corpus Christi');
  assert.equal(D.monday(d(2027, 4, 18)), d(2027, 4, 12)); assert.equal(D.dayShort(d(2027, 4, 14), d(2027, 4, 13)), 'amanhã');
});
test('contas que se repetem', () => {
  const r = { id: 1, day: d(2027, 1, 31), freq: 'month', dom: 31, value: 10 };
  assert.deepEqual(A.occ(r, d(2027, 1, 1), d(2027, 4, 30)).map(D.iso), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(A.occ({ ...r, end: d(2027, 3, 1) }, d(2027, 2, 1), d(2027, 9, 1)).map(D.iso), ['2027-02-28']);
  assert.deepEqual(A.occ({ day: d(2027, 4, 5), freq: 'week' }, d(2027, 4, 13), d(2027, 4, 27)).map(D.iso), ['2027-04-19', '2027-04-26']);
  assert.deepEqual(A.occ({ day: d(2027, 4, 5), freq: 'once' }, d(2027, 4, 6), d(2027, 5, 1)), []);
});
test('fatura do cartão', () => {
  const c = { close: 10, due: 17 }; assert.equal(D.iso(A.dueOf(c, d(2027, 4, 9))), '2027-04-17'); assert.equal(D.iso(A.dueOf(c, d(2027, 4, 10))), '2027-05-17');
  const c2 = { close: 28, due: 5 }; assert.equal(D.iso(A.dueOf(c2, d(2027, 4, 9))), '2027-05-05'); assert.equal(D.iso(A.dueOf(c2, d(2027, 12, 29))), '2028-02-05');
  const db = base({ card: { ...c, paid: {} }, spends: [{ id: 1, day: d(2027, 4, 9), title: 'Tênis', value: 300, card: true, parts: 3 }] });
  assert.deepEqual([...A.invoices(db).values()].map((q) => [D.iso(q.due), q.total]), [['2027-04-17', 100], ['2027-05-17', 100], ['2027-06-17', 100]]);
});
test('livre por dia', () => {
  const T = d(2027, 4, 13), db = base({ cash: 1000, recs: [{ id: 1, type: 'income', title: 'Bolsa', value: 900, freq: 'month', day: d(2027, 5, 3), dom: 3 }, { id: 2, type: 'bill', title: 'Luz', value: 100, freq: 'month', day: d(2027, 4, 20) }, { id: 3, type: 'bill', title: 'Depois', value: 500, freq: 'once', day: d(2027, 5, 10) }], spends: [{ id: 1, day: T, title: 'Café', value: 10 }] });
  const m = M.money(db, T); assert.equal(m.days, 20); assert.equal(m.balance, 990); assert.equal(m.perDay, 45); assert.equal(m.left, 35);
  // pagar a conta não muda o limite do dia
  const p = { ...db, recs: db.recs.map((r) => (r.id === 2 ? { ...r, done: { [r.day]: { d: T, v: 100 } } } : r)) }; assert.equal(M.money(p, T).perDay, 45); assert.equal(M.balance(p), 890);
  // cartão: a compra de hoje conta uma vez só
  const c = { ...db, card: { close: 15, due: 22, paid: {} }, spends: [...db.spends, { id: 2, day: T, title: 'Livro', value: 30, card: true }] }; assert.equal(M.money(c, T).perDay, 45); assert.equal(M.money(c, T).left, 5); assert.equal(M.money(c, T + 1).perDay, Math.floor((990 - 100 - 30) / 19));
  assert.equal(M.money(base({ cash: 60 }), d(2027, 4, 30)).perDay, 2); assert.equal(M.balAt(db, T, d(2027, 5, 3)), 1790);
  const late = M.money(db, d(2027, 5, 4)); assert.equal(late.until.late.title, 'Bolsa'); assert.equal(late.days, 3);
});
test('notas e faltas', () => {
  const u = { id: 'a', name: 'Cálculo II', short: 'CAL', slots: [[1, 480, 120], [3, 480, 120]], grades: [{ id: 1, name: 'P1', w: 1, val: 5 }, { id: 2, name: 'P2', w: 1, val: null }] };
  const db = base({ subs: [u], term: { start: d(2027, 3, 1), end: d(2027, 7, 3), pass: 6, abs: 25 }, missed: {} });
  assert.equal(S.gradeOf(db, u).need, 7); assert.equal(S.needIn(db, u, 2), 7); assert.equal(S.meetings(db, u), 35); assert.equal(S.maxAbs(db, u), 8);
  assert.equal(A.classes(db, d(2027, 4, 21)).length, 0); assert.equal(A.classes({ ...db, off: { [d(2027, 4, 21)]: 0 } }, d(2027, 4, 21)).length, 1);
  assert.equal(S.findSub(db, 'p2 de calculo').id, 'a'); assert.equal(S.findSub(db, 'recalculo geral'), undefined);
  const P = S.plan(db, { d: d(2027, 4, 13), m: 600 }, { sub: 'a', from: d(2027, 4, 13), to: d(2027, 4, 19), need: 300, names: ['X'] }); assert.equal(P.out.reduce((t, x) => t + x.dur, 0), 300); assert.ok(P.out.every((x) => x.day < d(2027, 4, 19)));
});
test('valores digitados', () => { assert.equal(toNum('1.234,56'), 1234.56); assert.equal(toNum('12.5'), 12.5); assert.equal(toNum('1.200'), 1200); assert.equal(toNum('R$ 7'), 7); assert.equal(toNum('abc'), null); });
