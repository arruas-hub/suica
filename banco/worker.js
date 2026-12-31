// Ponte entre o app Suíça e o Pluggy.
// Guarda a chave longe do código público, só lê e não grava nada: cada pedido busca, resume e esquece.
const PLUGGY = 'https://api.pluggy.ai';
let chave = null; // vale 2 horas no Pluggy; aqui fica só na memória

class Falha extends Error { constructor(erro, status) { super(erro); this.erro = erro; this.status = status; } }
const hash = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
// compara sem parar no primeiro erro, para o tempo de resposta não entregar o código
const igual = async (a, b) => { const [x, y] = await Promise.all([hash(a), hash(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0; };

const entrar = async (env) => {
  if (chave && chave.id === env.PLUGGY_CLIENT_ID && chave.ate > Date.now()) return chave.v;
  const r = await fetch((env.PLUGGY_API || PLUGGY) + '/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId: String(env.PLUGGY_CLIENT_ID).trim(), clientSecret: String(env.PLUGGY_CLIENT_SECRET).trim() }), redirect: 'manual' });
  const q = await r.json().catch(() => ({}));
  if (!r.ok || !q.apiKey) throw new Falha(q.codeDescription === 'CLIENT_SECRET_EXPIRED' ? 'chave-vencida' : r.status === 429 || r.status >= 500 ? 'fora-do-ar' : 'chave-errada', 502);
  chave = { id: env.PLUGGY_CLIENT_ID, v: q.apiKey, ate: Date.now() + 100 * 6e4 }; return chave.v;
};
// única porta de saída além da entrada: sempre GET, então nada aqui consegue mover dinheiro
const ler = async (env, caminho, de = {}) => {
  const u = new URL((env.PLUGGY_API || PLUGGY) + caminho); for (const k in de) if (de[k] != null) u.searchParams.set(k, de[k]);
  const r = await fetch(u, { method: 'GET', headers: { 'X-API-KEY': await entrar(env) }, redirect: 'manual' });
  if (r.status === 401) chave = null;
  if (!r.ok) throw new Falha(r.status === 404 ? 'conexao-nao-achada' : r.status === 429 ? 'limite' : 'fora-do-ar', r.status);
  return r.json();
};

// data no horário de Brasília; quando o banco manda só o dia, ele já vem certo
const dia = (t) => { const s = String(t || ''); if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return null; if (!s.includes('T') || /T0[03]:00:00(\.0+)?Z$/.test(s)) return s.slice(0, 10); const d = new Date(s); return Number.isNaN(+d) ? s.slice(0, 10) : new Date(+d - 108e5).toISOString().slice(0, 10); };
const nomeDe = (p) => (p && p.name ? String(p.name).trim() : '');
const doc = (p) => (p && p.documentNumber && p.documentNumber.value ? String(p.documentNumber.value).replace(/\D/g, '') : '');
const gasto = (x, conta) => {
  const cartao = conta.type === 'CREDIT', bruto = Number(x.amountInAccountCurrency != null ? x.amountInAccountCurrency : x.amount), v = Math.abs(bruto), p = x.paymentData || {}, c = x.creditCardMetadata || {};
  const saiu = cartao ? bruto > 0 : x.type === 'DEBIT', quem = nomeDe(saiu ? p.receiver : p.payer), a = doc(p.payer), b = doc(p.receiver);
  return {
    ref: String(x.providerId || x.id), conta: conta.id, dia: dia(x.date), texto: String(x.description || x.descriptionRaw || '').slice(0, 120), quem: quem.slice(0, 60), valor: Math.round((saiu ? -v : v) * 100) / 100,
    pend: x.status === 'PENDING', tipo: x.operationType || p.paymentMethod || '', minha: !!a && a === b, // o CPF serve só para esta comparação e não sai daqui
    ...(cartao && c.totalInstallments > 1 ? { parc: { n: c.installmentNumber || 1, de: c.totalInstallments, total: c.totalAmount ? Math.abs(c.totalAmount) : null, dia: dia(c.purchaseDate) } } : {}),
  };
};

const banco = async (env, desde, naHora) => {
  const ids = String(env.PLUGGY_ITENS || '').split(/[\s,;]+/).filter(Boolean); if (!ids.length) throw new Falha('sem-conexao', 502);
  await entrar(env); const contas = [], gastos = [], conexoes = [];
  for (const id of ids.slice(0, 5)) {
    let item; try { item = await ler(env, '/items/' + encodeURIComponent(id)); } catch (e) { if (ids.length === 1) throw e; conexoes.push({ banco: '', estado: e.erro }); continue; }
    const nome = (item.connector && item.connector.name) || 'Banco', vence = item.consentExpiresAt || null, parado = item.status === 'LOGIN_ERROR' || (vence && new Date(vence) < new Date());
    conexoes.push({ banco: nome, estado: parado ? 'autorizar' : 'ok', em: item.lastUpdatedAt || item.updatedAt || null, vence });
    const lista = (await ler(env, '/accounts', { itemId: id })).results || [];
    await Promise.all(lista.map(async (c) => {
      const cartao = c.type === 'CREDIT', q = { id: c.id, banco: nome, nome: String(c.marketingName || c.name || (cartao ? 'Cartão' : 'Conta')).slice(0, 60), cartao, poupanca: c.subtype === 'SAVINGS_ACCOUNT', saldo: Number(c.balance) || 0, em: item.lastUpdatedAt || item.updatedAt || null, naHora: false };
      if (cartao && c.creditData) { q.fecha = dia(c.creditData.balanceCloseDate); q.vence = dia(c.creditData.balanceDueDate); q.livre = c.creditData.availableCreditLimit; }
      if (!cartao && naHora && !parado) try { const s = await ler(env, '/accounts/' + encodeURIComponent(c.id) + '/balance'); if (typeof s.balance === 'number') { q.saldo = s.balance; q.naHora = true; q.em = new Date().toISOString(); } } catch { /* o banco não respondeu agora: fica o último saldo */ }
      contas.push(q); let after = null;
      for (let k = 0; k < 6; k++) { const p = await ler(env, '/v2/transactions', { accountId: c.id, dateFrom: desde, after }); for (const x of p.results || []) { const g = gasto(x, c); if (g.dia && g.valor) gastos.push(g); } after = p.next ? new URL(p.next, PLUGGY).searchParams.get('after') : null; if (!after) break; }
    }));
  }
  return { v: 1, em: new Date().toISOString(), conexoes, contas, gastos };
};

export default {
  async fetch(req, env) {
    const origem = req.headers.get('origin'), aceita = String(env.ORIGEM || '').trim(), base = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', vary: 'Origin', ...(origem && origem === aceita ? { 'access-control-allow-origin': aceita } : {}) };
    const diz = (q, status = 200) => new Response(JSON.stringify(q), { status, headers: { ...base, 'content-type': 'application/json; charset=utf-8' } });
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...base, 'access-control-allow-methods': 'GET', 'access-control-allow-headers': 'authorization', 'access-control-max-age': '86400' } });
    if (req.method !== 'GET') return diz({ erro: 'nao-existe' }, 405);
    if (u.pathname === '/') return new Response('Ponte do Suíça no ar. Copie o endereço desta página e cole no app.', { headers: { ...base, 'content-type': 'text/plain; charset=utf-8' } });
    if (u.pathname !== '/v1/banco') return diz({ erro: 'nao-existe' }, 404);
    const certo = String(env.CODIGO_DO_APP || '').trim(), veio = (/^Bearer (.{1,200})$/.exec(req.headers.get('authorization') || '') || [])[1] || '';
    if (certo.length < 24) return diz({ erro: 'codigo-fraco' }, 503);
    if (!(await igual(veio, certo))) return diz({ erro: 'codigo' }, 401);
    if (!env.PLUGGY_CLIENT_ID || !env.PLUGGY_CLIENT_SECRET) return diz({ erro: 'falta-chave' }, 502);
    const d = u.searchParams.get('desde'), limite = new Date(Date.now() - 370 * 864e5).toISOString().slice(0, 10), desde = /^\d{4}-\d{2}-\d{2}$/.test(d || '') && d > limite ? d : limite;
    try { return diz(await banco(env, desde, u.searchParams.get('agora') === '1')); } catch (e) { return diz({ erro: e.erro || 'fora-do-ar' }, 502); }
  },
};
