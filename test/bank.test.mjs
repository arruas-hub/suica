import test from 'node:test'; import assert from 'node:assert/strict';
import * as D from '../src/lib/dates.js'; import { fresh } from '../src/lib/store.js'; import { readBank, sortBank, takeBank } from '../src/lib/bank.js'; import * as M from '../src/lib/money.js'; import * as G from '../src/lib/goals.js'; import { buildWeek } from '../src/lib/body.js';
const d = (y, m, x) => D.dn(y, m - 1, x), T = d(2027, 4, 13), db = { ...fresh(), cash: 1000, cashAt: d(2027, 4, 10), card: { close: 10, due: 17, paid: {} } };
const OFX = `OFXHEADER:100\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>\n<STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20270412000000[-3:BRT]</DTPOSTED><TRNAMT>-45.90</TRNAMT><FITID>abc1</FITID><MEMO>COMPRA NO DEBITO - PADARIA</MEMO></STMTTRN>\n<STMTTRN>\n<TRNTYPE>CREDIT\n<DTPOSTED>20270408\n<TRNAMT>900.00\n<FITID>abc2\n<MEMO>Pix recebido - Bolsa\n</STMTTRN>\n<STMTTRN><DTPOSTED>20270411</DTPOSTED><TRNAMT>-320.00</TRNAMT><FITID>abc3</FITID><MEMO>Pagamento de fatura</MEMO></STMTTRN></BANKTRANLIST></OFX>`;
test('extrato OFX', () => {
  const l = readBank(OFX); assert.equal(l.length, 3); assert.deepEqual([l[0].day, l[0].value], [d(2027, 4, 12), -45.9]); assert.equal(l[1].value, 900);
  const s = sortBank(db, l, T); assert.deepEqual(s.map((x) => x.on), [true, false, true]); const n = { ...db, ...takeBank(db, s, false) }; assert.equal(n.spends.length, 1); assert.equal(n.ins.length, 1);
  assert.ok(sortBank(n, l, T).filter((x) => x.dup).length === 2, 'importar de novo não repete');
  const had = { ...db, spends: [{ id: 'a', day: T, title: 'Pão', value: 45.9 }] }; assert.equal(sortBank(had, l, T).find((x) => x.ref === 'iabc1').dup, true);
});
test('extrato CSV', () => {
  let l = readBank('Data,Valor,Identificador,Descrição\n12/04/2027,-18.50,x1,Compra no débito - "RU"\n11/04/2027,250.00,x2,Transferência recebida'); assert.deepEqual(l.map((x) => [x.day, x.value]), [[d(2027, 4, 12), -18.5], [d(2027, 4, 11), 250]]); assert.equal(l.bill, false);
  l = readBank('date,title,amount\n2027-04-05,Uber *Trip,22.40\n2027-04-02,Pagamento recebido,-300.00'); assert.equal(l.bill, true); assert.deepEqual(l.map((x) => x.value), [-22.4, 300]); assert.deepEqual(sortBank(db, l, T).map((x) => x.on), [true, false]);
  l = readBank('Extrato\nPeríodo: abril\n\nData;Histórico;Valor\n12/04/2027;Mercado Bom;"-1.234,56"\n;;\n'); assert.deepEqual(l.map((x) => [x.value, x.title]), [[-1234.56, 'Mercado Bom']]); assert.equal(readBank('oi, tudo bem?').length, 0);
});
test('gasto de antes do acerto não desconta de novo', () => { const s = { ...db, spends: [{ id: 'a', day: d(2027, 4, 9), title: 'x', value: 50, old: true }, { id: 'b', day: T, title: 'y', value: 30 }] }; assert.equal(M.balance(s), 970); assert.equal(M.spentOn(s, d(2027, 4, 9)), 50); });
test('semana proposta não bate horário', () => {
  const subs = ['Cálculo', 'Física', 'Química', 'Direito', 'Lógica'].map((name, k) => ({ id: 's' + k, name, short: name.slice(0, 3), room: '', slots: [[1 + k, 480, 120], [1 + ((k + 2) % 5), 840, 180]], grades: [{ id: 'g1', name: 'P1', w: 1, val: null }] })); let n = 0;
  for (let k = 0; k < 40; k++) {
    const T2 = T + k * 3, now = { d: T2, m: 500 }, mon = G.nextWeek(T2), wds = [[2, 5], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6]][k % 4], prof = { goal: 'massa', wds, at: [420, 720, 1050, 1200][(k >> 2) % 4], time: 60, place: 'gym', level: 'ja', pri: [], avoid: [] }, week = buildWeek(prof);
    const s = { ...db, subs, prof, week, term: { ...db.term, start: d(2027, 3, 1), end: d(2027, 12, 3) }, items: subs.slice(0, 1 + (k % 4)).map((u, j) => ({ id: j + 1, day: mon + 1 + j * 2, time: '08:00', dur: 120, kind: 'exam', title: 'P1 ' + u.name, short: u.short, sub: u.id, grade: 'g1', topics: [['A', 0], ['B', 0]] })) };
    const l = G.weekPlan(s, now, mon).map((x) => ({ ...x, a: x.day * 1440 + D.mins(x.time) })); n += l.length; l.forEach((x, i) => l.slice(i + 1).forEach((y) => assert.ok(x.a + x.dur <= y.a || y.a + y.dur <= x.a, `${x.title} bate com ${y.title}`)));
  }
  assert.ok(n > 100, 'propôs ' + n);
});
