export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const br = (v, n = 1) => Number(v).toFixed(n).replace('.', ',');
export const brn = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
export const real = (v) => 'R$\u00a0' + v.toLocaleString('pt-BR', Number.isInteger(v) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const cents = (v) => Math.round(v * 100) / 100;
export const sum = (xs) => xs.reduce((t, x) => t + x, 0);
export const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]);
// "1.234,56", "1234.56" ou "12" viram número; vazio ou lixo vira null
export const money = (s) => { const t = String(s == null ? '' : s).replace(/[^\d.,-]/g, ''); if (!/\d/.test(t)) return null; const v = /,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : /^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t; const n = parseFloat(v); return Number.isFinite(n) ? cents(n) : null; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
