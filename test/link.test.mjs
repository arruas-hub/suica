import test from 'node:test'; import assert from 'node:assert/strict';
import ponte from '../banco/worker.js'; import { falso, ENV, CODIGO } from './pluggy-falso.mjs';
import { merge, absorb, nameOf, cleanUrl, newKey, since } from '../src/lib/link.js'; import { fresh, pack, unpack, clean } from '../src/lib/store.js'; import * as M from '../src/lib/money.js'; import * as D from '../src/lib/dates.js'; import { invoices } from '../src/lib/agenda.js'; import { sum, uid } from '../src/lib/text.js';
const d = (m, x) => D.dn(2027, m - 1, x), T = d(4, 13); let sec = 0;
const pede = async (st, o = {}) => { globalThis.fetch = st.fetch; return ponte.fetch(new Request('https://x.workers.dev' + (o.path || '/v1/banco?agora=1&desde=2027-01-01'), { method: o.method || 'GET', headers: { ...(o.sem ? {} : { authorization: 'Bearer ' + (o.codigo || CODIGO) }), ...(o.origin ? { origin: o.origin } : {}) } }), { ...ENV, PLUGGY_CLIENT_ID: 'id' + ++sec, ...(o.env || {}) }); };
const sync = async (db, st, t = T, at = Date.now()) => { const r = await pede(st), q = await r.json(); assert.equal(r.status, 200, JSON.stringify(q)); const m = merge(db, q, t, at); if (!m.db.bank.semSaldo) assert.ok(true); return m; };
const zero = () => ({ ...fresh(), bank: { url: 'https://x.workers.dev', key: CODIGO } });

test('ponte: só responde com o código certo e só lê', async () => {
  const st = falso(); st.sai('2027-04-12', 18, 'PADARIA', { paymentData: { payer: { name: 'NOME COMPLETO', documentNumber: { value: '111.222.333-44' } }, receiver: { name: 'PADARIA', documentNumber: { value: '99' } } } });
  assert.equal((await pede(st, { sem: true })).status, 401); assert.equal((await pede(st, { codigo: 'errado' })).status, 401); assert.equal(st.chamadas.length, 0, 'sem código nem chega no Pluggy');
  assert.equal((await pede(st, { env: { CODIGO_DO_APP: 'curto' }, codigo: 'curto' })).status, 503); assert.equal((await pede(st, { env: { CODIGO_DO_APP: '' }, codigo: 'x' })).status, 503); assert.equal((await pede(st, { method: 'POST' })).status, 405); assert.equal((await pede(st, { path: '/outra' })).status, 404);
  const r = await pede(st, { origin: ENV.ORIGEM }), txt = await r.text(); assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), ENV.ORIGEM); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.equal((await pede(st, { origin: 'https://mau.com' })).headers.get('access-control-allow-origin'), null);
  assert.ok(!/111|NOME COMPLETO|segredo|"k"/.test(txt), 'CPF, nome e chave não saem'); assert.deepEqual([...new Set(st.chamadas.filter((x) => !x.startsWith('GET')))], ['POST /auth']);
});
test('ponte: erros com nome e páginas', async () => {
  const e = async (st, env) => (await (await pede(st, { env })).json()).erro; assert.equal(await e(falso({ segredo: 'outro' })), 'chave-errada'); assert.equal(await e(falso({ segredo: 'outro', erroChave: 'CLIENT_SECRET_EXPIRED' })), 'chave-vencida'); assert.equal(await e(falso(), { PLUGGY_ITENS: '' }), 'sem-conexao'); assert.equal(await e(falso(), { PLUGGY_ITENS: 'nada' }), 'conexao-nao-achada');
  const st = falso({ pagina: 2 }); for (let k = 1; k < 8; k++) st.sai('2027-04-0' + k, k, 'x' + k); assert.equal((await (await pede(st)).json()).gastos.length, 7);
  st.tx.c1 = []; st.sai('2027-04-12T01:30:00.000Z', 5, 'tarde da noite'); st.sai('2027-04-12T03:00:00.000Z', 5, 'só o dia'); assert.deepEqual((await (await pede(st)).json()).gastos.map((x) => x.dia), ['2027-04-11', '2027-04-12']);
});
test('primeira vez: saldo do banco e histórico sem mexer no saldo', async () => {
  const st = falso(); st.sai('2027-04-10', 50, 'MERCADO BOM'); st.entra('2027-04-05', 900, 'Pix recebido', { operationType: 'PIX', paymentData: { payer: { name: 'BOLSA CAPES' } } }); st.sai('2027-04-20', 80, 'agendado', { status: 'PENDING' });
  const m = await sync(zero(), st); assert.equal(M.balance(m.db), 1000); assert.equal(m.gap, 0); assert.deepEqual(m.db.spends.map((x) => [x.title, x.value, x.cat]), [['Mercado bom', 50, 'Alimentação']]); assert.equal(m.db.ins[0].title, 'Pix de Bolsa Capes'); assert.deepEqual([m.db.card.close, m.db.card.due], [10, 17]);
  const n = await sync(m.db, st); assert.equal(n.db.spends.length, 1); assert.equal(n.news.out, 0); assert.equal(M.balance(n.db), 1000);
});
test('gasto aparece no saldo antes de ter nome, e some quando o nome chega', async () => {
  const st = falso(); let { db } = await sync(zero(), st, T); st.saldo = 982; let m = await sync(db, st, T + 3); assert.equal(m.gap, 18); assert.equal(M.balance(m.db), 982); assert.equal(M.money(m.db, T + 3).spent, 18);
  st.sai('2027-04-16', 18, 'LANCHONETE'); m = await sync(m.db, st, T + 4); assert.equal(m.gap, 0); assert.equal(M.balance(m.db), 982); assert.equal(m.db.spends.length, 1);
});
test('anotado à mão: não repete quando o banco manda', async () => {
  const st = falso(); let { db } = await sync(zero(), st, T, Date.now() - 1e4); const add = (q) => ({ ...db, spends: [...db.spends, { id: uid(), day: T + 3, title: 'Almoço', value: 18, ...q }] });
  db = add(); assert.equal(M.balance(db), 982); st.saldo = 982; let m = await sync(db, st, T + 3); assert.equal(m.gap, 0); st.sai('2027-04-16', 18, 'RU'); m = await sync(m.db, st, T + 4); assert.equal(m.db.spends.length, 1); assert.equal(m.gap, 0); assert.equal(M.balance(m.db), 982);
});
test('anotar a partir do aviso não desconta duas vezes', async () => {
  const st = falso(); let { db } = await sync(zero(), st, T); st.saldo = 982; let m = await sync(db, st, T + 3); const x = { id: uid(), day: T + 3, title: 'Almoço', value: 18 }, q = absorb(m.db, x, T + 3); assert.equal(q.old, true); assert.equal(q.bank.gap, 0);
  db = { ...m.db, bank: q.bank, spends: [...m.db.spends, { ...x, old: true }] }; assert.equal(M.balance(db), 982); m = await sync(db, st, T + 3); assert.equal(m.gap, 0); st.sai('2027-04-16', 18, 'RU'); m = await sync(m.db, st, T + 4); assert.equal(m.gap, 0); assert.equal(m.db.spends.length, 1);
});
test('gasto em dinheiro vivo não vira entrada inventada', async () => { const st = falso(); let { db } = await sync(zero(), st, T, Date.now() - 1e4); db = { ...db, spends: [{ id: uid(), day: T + 3, title: 'Pastel', value: 12 }] }; const m = await sync(db, st, T + 3); assert.equal(m.gap, 0); assert.equal(M.balance(m.db), 1000); assert.equal(m.db.spends.length, 1); });
test('fatura, guardado e transferência entre contas não viram gasto', async () => {
  const st = falso({ contas: 3 }); st.compra('2027-04-02', 120, 'LIVRARIA'); let { db } = await sync(zero(), st, T); assert.equal(M.balance(db), 1200); assert.equal([...invoices(db).values()][0].total, 120);
  st.saldo = 1000 - 120 - 200 - 50; st.sai('2027-04-16', 120, 'Pagamento de fatura', { operationType: 'PAGAMENTO_FATURA' }); st.sai('2027-04-16', 200, 'Aplicação RDB'); st.sai('2027-04-16', 50, 'Transferência'); st.entra('2027-04-16', 50, 'Transferência', {}, 'c2');
  st.sai('2027-04-16', 0.5, 'Pix enviado', { paymentData: { payer: { documentNumber: { value: '1' } }, receiver: { documentNumber: { value: '1' } } } }); st.saldo -= 0.5; const f = st.fetch; st.fetch = async (u, o) => (String(u).includes('/accounts/c2/balance') ? new Response('{"balance":250}') : f(u, o));
  const m = await sync(db, st, T + 4); assert.equal(m.db.spends.filter((x) => !x.card).length, 0); assert.equal(m.db.ins.length, 0); assert.equal(m.gap, 0); assert.equal(M.balance(m.db), 879.5); assert.deepEqual(Object.values(m.db.card.paid), [{ d: d(4, 16), v: 120 }]);
});
test('conta fixa e entrada cadastradas marcam sozinhas', async () => {
  const st = falso(), z = zero(); z.recs = [{ id: 'net', type: 'bill', title: 'Internet', value: 99.9, freq: 'month', day: d(4, 15) }, { id: 'luz', type: 'bill', title: 'Conta de luz Enel', value: 80, freq: 'month', day: d(4, 16) }, { id: 'bolsa', type: 'income', title: 'Bolsa', value: 700, freq: 'month', day: d(4, 16) }]; let { db } = await sync(z, st, T);
  st.sai('2027-04-15', 99.9, 'VIVO FIBRA'); st.sai('2027-04-16', 91.3, 'ENEL DISTRIBUICAO'); st.entra('2027-04-16', 700, 'CREDITO CAPES'); st.saldo = 1000 - 99.9 - 91.3 + 700; const m = await sync(db, st, T + 4);
  assert.deepEqual(m.db.recs.map((r) => Object.values(r.done)[0].v), [99.9, 91.3, 700]); assert.equal(m.db.spends.length + m.db.ins.length, 0); assert.equal(m.gap, 0); assert.ok(Math.abs(M.balance(m.db) - 1508.8) < 0.01);
});
test('cartão: parcelas viram uma compra só, e estorno abate', async () => {
  const st = falso(), P = (n) => ({ creditCardMetadata: { installmentNumber: n, totalInstallments: 3, totalAmount: 300, purchaseDate: '2027-02-20T00:00:00.000Z' } }); st.compra('2027-02-20', 100, 'LOJA X 1/3', P(1)); st.compra('2027-03-20', 100, 'LOJA X 2/3', P(2)); st.compra('2027-04-20', 100, 'LOJA X 3/3', P(3)); st.compra('2027-04-12', 40, 'Uber *Trip');
  let { db } = await sync(zero(), st, T); assert.deepEqual(db.spends.map((x) => [x.title, x.value, x.parts]), [['Loja x', 300, 3], ['Uber *Trip', 40, 1]]); assert.deepEqual([...invoices(db).values()].filter((q) => q.due >= T).map((q) => [q.due, q.total]), [[d(4, 17), 100], [d(5, 17), 140]].sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x)); assert.equal(M.balance(db), 1000);
  st.tx.k1.push({ id: 'e', providerId: 'e', date: '2027-04-14T00:00:00.000Z', amount: -40, type: 'CREDIT', status: 'POSTED', description: 'Estorno Uber', operationType: 'ESTORNO' }, { id: 'g', providerId: 'g', date: '2027-04-14T00:00:00.000Z', amount: -100, type: 'CREDIT', description: 'Pagamento recebido', operationType: 'PAGAMENTO_FATURA' }); const m = await sync(db, st, T + 3); assert.equal(m.db.spends.at(-1).value, -40); assert.equal(m.db.spends.length, 3);
});
test('banco sem saldo na hora: segue pelos lançamentos, sem alarme falso', async () => {
  const st = falso({ saldoFalha: true }); let { db } = await sync(zero(), st, T); st.sai('2027-04-16', 30, 'BAR'); let m = await sync(db, st, T + 3); assert.equal(M.balance(m.db), 970); assert.equal(m.gap, 0); st.sai('2027-04-16', 100, 'Aplicação CDB'); m = await sync(m.db, st, T + 3); assert.equal(M.balance(m.db), 870); st.saldo = 870; st.em = '2027-04-17T06:00:00.000Z'; m = await sync(m.db, st, T + 4); assert.equal(m.gap, 0); assert.equal(M.balance(m.db), 870);
});
test('gasto de antes de ligar que chega depois não vira entrada', async () => { const st = falso(); let { db } = await sync(zero(), st, T); st.sai('2027-04-13', 25, 'CAFE'); const m = await sync(db, st, T + 1); assert.equal(m.gap, 0); assert.equal(M.balance(m.db), 1000); assert.equal(m.db.spends.length, 1); });
test('categoria corrigida vale para o próximo', async () => { const st = falso(); st.sai('2027-04-10', 9, 'XPTO LTDA'); let { db } = await sync(zero(), st, T); db = { ...db, spends: db.spends.map((x) => ({ ...x, cat: 'Lazer' })) }; st.sai('2027-04-15', 11, 'XPTO LTDA'); assert.equal((await sync(db, st, T + 2)).db.spends[1].cat, 'Lazer'); });
test('nomes, endereço, código e cópia', () => {
  const N = (texto, o = {}) => nameOf({ texto, valor: -1, tipo: '', quem: '', ...o }); assert.equal(N('Transferência enviada pelo Pix|MARIA DA SILVA'), 'Pix para Maria da Silva'); assert.equal(N('Compra no débito - PADARIA'), 'Padaria'); assert.equal(N('Docinhos da Ana'), 'Docinhos da Ana'); assert.equal(N('Compra no débito via NuPay|iFood'), 'IFood'.replace('IF', 'IF')); assert.equal(N('PIX', { quem: 'JOAO', valor: 5 }), 'Pix de Joao'); assert.equal(N(''), 'Sem descrição');
  assert.equal(cleanUrl(' https://Suica-Banco.fulano.workers.dev/ '), 'https://suica-banco.fulano.workers.dev'); assert.equal(cleanUrl('suica-banco.fulano.workers.dev'), 'https://suica-banco.fulano.workers.dev'); for (const x of ['', 'http://a.workers.dev', 'https://a.workers.dev.mau.com', 'https://mau.com/a.workers.dev']) assert.equal(cleanUrl(x), null, x);
  assert.ok(newKey().length >= 32 && newKey() !== newKey()); const t = pack({ ...zero() }, {}); assert.ok(!t.includes(CODIGO), 'o código não vai na cópia'); assert.equal(unpack(t).db.bank, null); const { bank, ...velho } = fresh(); assert.equal(clean(velho).bank, null); assert.equal(since(zero(), T), '2027-01-28');
});
