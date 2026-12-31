import test from 'node:test'; import assert from 'node:assert/strict';
import * as D from '../src/lib/dates.js'; import { fresh, clean, pack, unpack } from '../src/lib/store.js'; import { parse, apply, valid } from '../src/lib/parse.js'; import * as G from '../src/lib/goals.js'; import * as B from '../src/lib/body.js'; import * as M from '../src/lib/money.js'; import { dayItems } from '../src/lib/agenda.js';
const d = (y, m, x) => D.dn(y, m - 1, x), T = d(2027, 4, 13), now = { d: T, m: 560 };
const est = { id: 'e', name: 'Estatística', short: 'EST', room: 'C101', slots: [[2, 600, 120], [4, 600, 120]], grades: [{ id: 'g1', name: 'P1', w: 1, val: 7.5 }, { id: 'g2', name: 'P2', w: 1, val: null }] };
const cal = { id: 'c', name: 'Cálculo II', short: 'CAL', room: 'B204', slots: [[1, 480, 120], [3, 480, 120]], miss0: 5, grades: [{ id: 'g1', name: 'P1', w: 1, val: 5 }, { id: 'g2', name: 'P2', w: 1, val: null }] };
const db = { ...fresh(), subs: [cal, est], term: { ...fresh().term, start: d(2027, 3, 1), end: d(2027, 7, 3) }, cash: 1000, card: { close: 10, due: 17, paid: {} } };
const p = (t) => parse(db, t, now), at = (q) => D.iso(q.day);
test('frases', () => {
  let q = p('prova de estatística dia 22 às 10h'); assert.deepEqual([q.type, q.title, at(q), q.time, q.sub, q.grade], ['exam', 'Prova de estatística', '2027-04-22', '10:00', 'e', 'g2']);
  q = p('p2 de calculo segunda'); assert.deepEqual([q.type, at(q), q.time, q.sub, q.grade, q.guess], ['exam', '2027-04-19', '08:00', 'c', 'g2', true]);
  q = p('entregar relatório 05/05'); assert.deepEqual([q.type, q.deliver, at(q), q.time], ['exam', true, '2027-05-05', '23:59']);
  q = p('gastei 18 no almoço'); assert.deepEqual([q.type, q.title, q.value, q.card], ['spend', 'Almoço', 18, false]);
  q = p('tênis 300 reais 3x no cartão'); assert.deepEqual([q.type, q.title, q.value, q.card, q.parts], ['spend', 'Tênis', 300, true, 3]);
  q = p('uber 12,50 ontem'); assert.deepEqual([q.type, q.value, at(q)], ['spend', 12.5, '2027-04-12']);
  q = p('cinema sábado 17h 30 reais'); assert.deepEqual([q.type, q.title, at(q), q.time, q.cost], ['event', 'Cinema', '2027-04-17', '17:00', 30]);
  q = p('reunião amanhã das 14h às 16h'); assert.deepEqual([q.type, q.title, at(q), q.time, q.dur], ['event', 'Reunião', '2027-04-14', '14:00', 120]);
  q = p('dentista dia 3 de junho 9h30'); assert.deepEqual([at(q), q.time], ['2027-06-03', '09:30']);
  q = p('comi 3 ovos'); assert.deepEqual([q.type, q.value, q.g], ['food', 3, 6]); q = p('pesei 72,4'); assert.deepEqual([q.type, q.value], ['weight', 72.4]);
  q = p('dormi 7h30'); assert.deepEqual([q.type, q.value], ['sleep', 7.5]); q = p('faltei em estatística'); assert.equal(q.type, 'miss'); q = p('recebi 200 do freela'); assert.deepEqual([q.type, q.title, q.value], ['income', 'Freela', 200]);
  q = p('comprar 2 cadernos'); assert.deepEqual([q.type, q.title], ['task', 'Comprar 2 cadernos']); q = p('lavar roupa'); assert.equal(q.type, 'task');
  q = p('ligar para o banco 9h'); assert.equal(D.iso(q.day), '2027-04-14'); assert.equal(valid(p('gastei no almoço')), false); assert.equal(p('   '), null);
  assert.equal(p('prova dia 31').day, d(2027, 5, 31)); assert.equal(p('festa 31/12').day, d(2027, 12, 31)); assert.equal(at(p('viagem 10/02')), '2028-02-10');
});
test('aplicar frases', () => {
  let s = { ...db, ...apply(db, p('almoço com a Bia hoje 12h30 20 reais'), now) }; assert.equal(M.money(s, T).planned, 20); s = { ...s, ...apply(s, p('gastei 18 no almoço'), now) }; assert.equal(M.money(s, T).planned, 0); assert.equal(M.money(s, T).spent, 18);
  assert.equal(apply(db, p('faltei em estatística'), now).missed['ce.' + T + '.600'], 1);
});
test('treino', () => {
  for (const goal of ['massa', 'gordura', 'forca']) for (const place of ['gym', 'db', 'body']) for (const wds of [[2, 5], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 5, 6], [1, 2, 3, 4, 5, 6]]) for (const time of [30, 75]) { const prof = { goal, place, wds, time, pri: [], avoid: ['j', 'o', 'l'], level: 'novo', at: 1050 }, w = B.buildWeek(prof); assert.equal(w.length, wds.length); w.forEach((s) => { assert.ok(s.list.length >= 1, goal + place + time); s.list.forEach((x) => assert.ok(!x.inc || x.kg >= x.inc)); }); }
  const prof = { goal: 'massa', place: 'gym', wds: [1, 2, 4, 5], time: 60, pri: [], avoid: [], level: 'ja', at: 1050 }, s = { ...db, prof, week: B.buildWeek(prof), items: [{ id: 1, kind: 'exam', day: T + 3, time: '08:00', dur: 120, title: 'P2', sub: 'c' }] }, g = B.fitGym(s, now, T, T + 5);
  assert.deepEqual(g.map((x) => [x.day - T, !!x.lite]), [[0, false], [2, true], [3, true]]);
  assert.deepEqual(B.fitGym(s, { d: T, m: 1275 }, T, T + 5).map((x) => x.day - T), [2, 3], 'à noite não marca treino para hoje');
  const x = { name: 'Supino', sets: 3, lo: 8, hi: 12, kg: 50, inc: 2.5 }; assert.equal(B.nextOf(x, {}).first, true); assert.equal(B.nextOf(x, { Supino: [{ kg: 50, reps: [12, 12, 12] }] }).kg, 52.5); assert.equal(B.nextOf(x, { Supino: [{ kg: 50, reps: [12, 12] }] }).kg, 50);
});
test('metas e semana', () => {
  const s = { ...db, items: [{ id: 1, kind: 'exam', day: T + 6, time: '08:00', dur: 120, title: 'P2 de Cálculo II', sub: 'c', grade: 'g2', topics: [['A', 0], ['B', 0], ['C', 1]] }, { id: 2, kind: 'exam', day: T + 15, time: '23:59', dur: null, title: 'Entregar artigo', deliver: true, sub: 'e', topics: [] }] };
  const l = G.suggest(s, now, {}); assert.deepEqual(l.map((x) => x.id), ['e1', 'e2', 'fc', 'h']); assert.ok(/precisa de 7,0/.test(l[0].why)); assert.ok(l[0].plan.out.length > 1);
  const a = G.answer(s, 'juntar 600 até julho', now); assert.equal(a.goal.target, 600); assert.equal(D.iso(a.goal.by), '2027-07-31'); assert.ok(/3 meses: R\$\s200/.test(a.why)); assert.equal(G.answer(s, 'tirar 8 em estatística', now).ok, false); assert.equal(G.answer(s, 'tirar 8 em calculo', now).goal.item, 1); assert.equal(G.answer(s, 'oi', now).ok, false);
  const W = G.weekPlan(s, now, G.nextWeek(T)); assert.ok(W.length); W.forEach((x) => { assert.ok(x.day >= G.nextWeek(T) && x.day <= G.nextWeek(T) + 6); assert.ok(!dayItems(s, x.day).some((i) => i.time && i.dur && D.mins(i.time) < D.mins(x.time) + x.dur && D.mins(i.time) + i.dur > D.mins(x.time)), x.title); });
  assert.ok(G.weekWhy(s, W, G.nextWeek(T), (v) => 'R$ ' + v).length);
  // estado vazio não quebra nada
  assert.deepEqual(G.suggest(fresh(), now, {}), []); assert.deepEqual(G.weekPlan(fresh(), now, G.nextWeek(T)), []);
});
test('cópia', () => { const q = unpack(pack({ ...db, pin: { h: 'x' } }, { '2027-04': 'data:image/jpeg;base64,xx', ruim: 'x' })); assert.equal(q.db.cash, 1000); assert.equal(q.db.pin, null); assert.deepEqual(Object.keys(q.fotos), ['2027-04']); assert.equal(unpack('{}'), null); assert.equal(unpack('lixo'), null); assert.equal(clean({ v: 1, items: 'x' }), null); assert.equal(clean({ v: 99 }), null); assert.deepEqual(clean({ v: 1 }).items, []); });
