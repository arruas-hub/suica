// Imita as respostas do Pluggy com um banco inventado, no formato da documentação
export const falso = (o = {}) => {
  const st = { saldo: 1000, cai: 0, tx: { c1: [], k1: [], c2: [] }, chamadas: [], vencido: false, segredo: 'segredo', saldoFalha: false, contas: 2, ...o };
  const J = (q, status = 200) => new Response(JSON.stringify(q), { status, headers: { 'content-type': 'application/json' } });
  st.fetch = async (url, op = {}) => {
    const u = new URL(url), m = op.method || 'GET'; st.chamadas.push(m + ' ' + u.pathname);
    if (u.pathname === '/auth') { const b = JSON.parse(op.body); return b.clientSecret === st.segredo ? J({ apiKey: 'k' }) : J({ codeDescription: st.erroChave || 'CLIENT_KEYS_UNAUTHORIZED' }, 401); }
    if (op.headers['X-API-KEY'] !== 'k') return J({}, 401);
    if (u.pathname === '/items/i1') return J({ id: 'i1', status: st.vencido ? 'LOGIN_ERROR' : 'UPDATED', connector: { name: 'Banco Falso' }, lastUpdatedAt: st.em || '2027-04-13T06:00:00.000Z', consentExpiresAt: st.vence || null });
    if (u.pathname === '/accounts') return J({ results: [{ id: 'c1', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta', number: '123', taxNumber: '111.222.333-44', owner: 'NOME COMPLETO', balance: st.saldo + st.cai }, ...(st.contas > 1 ? [{ id: 'k1', type: 'CREDIT', subtype: 'CREDIT_CARD', name: 'Cartão', balance: 300, creditData: { balanceCloseDate: '2027-04-10', balanceDueDate: '2027-04-17', availableCreditLimit: 900 } }] : []), ...(st.contas > 2 ? [{ id: 'c2', type: 'BANK', subtype: 'SAVINGS_ACCOUNT', name: 'Poupança', balance: 200 }] : [])] });
    const s = /^\/accounts\/(\w+)\/balance$/.exec(u.pathname); if (s) return st.saldoFalha ? J({}, 429) : J({ balance: s[1] === 'c1' ? st.saldo : 200, updateDateTime: 'x' });
    if (u.pathname === '/v2/transactions') { const l = (st.tx[u.searchParams.get('accountId')] || []).filter((x) => x.date.slice(0, 10) >= u.searchParams.get('dateFrom')), a = +(u.searchParams.get('after') || 0), n = st.pagina || 500; return J({ results: l.slice(a, a + n), next: a + n < l.length ? '?after=' + (a + n) : null }); }
    return J({}, 404);
  };
  let n = 0; const T = (dia) => (dia.length > 10 ? dia : dia + 'T00:00:00.000Z');
  st.sai = (dia, v, description, p = {}, c = 'c1') => st.tx[c].push({ id: 'x' + ++n, providerId: 'p' + n, date: T(dia), amount: -v, type: 'DEBIT', status: 'POSTED', description, ...p });
  st.entra = (dia, v, description, p = {}, c = 'c1') => st.tx[c].push({ id: 'x' + ++n, providerId: 'p' + n, date: T(dia), amount: v, type: 'CREDIT', status: 'POSTED', description, ...p });
  st.compra = (dia, v, description, p = {}) => st.tx.k1.push({ id: 'x' + ++n, providerId: 'p' + n, date: T(dia), amount: v, type: 'DEBIT', status: 'PENDING', description, ...p });
  return st;
};
export const CODIGO = 'codigo-de-teste-com-32-caracteres', ENV = { ORIGEM: 'https://arruas-hub.github.io', CODIGO_DO_APP: CODIGO, PLUGGY_CLIENT_ID: 'id', PLUGGY_CLIENT_SECRET: 'segredo', PLUGGY_ITENS: 'i1' };
