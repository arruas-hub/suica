// Dias são números inteiros (dias desde 1970, no calendário local). Horas são minutos desde a meia-noite.
export const DAY = 864e5;
export const dn = (y, m, d) => Math.round(Date.UTC(y, m, d) / DAY);
export const today = () => { const d = new Date(); return dn(d.getFullYear(), d.getMonth(), d.getDate()); };
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const ymd = (n) => { const d = new Date(n * DAY); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]; };
export const wdOf = (n) => (((n + 4) % 7) + 7) % 7;
export const monday = (n) => n - ((wdOf(n) + 6) % 7);
export const monthLen = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
// mesmo dia do mês, k meses depois; dia 31 cai no último dia dos meses curtos
export const addMonths = (n, k, dom) => { const [y, m, d] = ymd(n), t = new Date(Date.UTC(y, m + k, 1)), Y = t.getUTCFullYear(), M = t.getUTCMonth(); return dn(Y, M, Math.min(dom || d, monthLen(Y, M))); };
export const ymKey = (n) => { const [y, m] = ymd(n); return y + '-' + String(m + 1).padStart(2, '0'); };
export const iso = (n) => { if (n == null) return ''; const [y, m, d] = ymd(n); return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
export const fromIso = (s) => { const q = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return q ? dn(+q[1], q[2] - 1, +q[3]) : null; };

export const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const WDL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MES = MESES.map((m) => m.slice(0, 3));
export const num = (n) => ymd(n)[2];
export const mon = (n) => MESES[ymd(n)[1]];
const dayOrd = (d) => (d === 1 ? '1º' : String(d));
const year = (n, T) => (ymd(n)[0] !== ymd(T)[0] ? ' de ' + ymd(n)[0] : '');
export const dateLong = (n, T = today()) => dayOrd(num(n)) + ' de ' + mon(n) + year(n, T);
export const dayLong = (n, T = today()) => WDL[wdOf(n)] + ', ' + dateLong(n, T);
export const dayShort = (n, T = today()) => { const d = n - T; return d === 0 ? 'hoje' : d === 1 ? 'amanhã' : d === -1 ? 'ontem' : Math.abs(d) < 14 ? WD[wdOf(n)] + ' ' + num(n) : num(n) + ' ' + MES[ymd(n)[1]] + (ymd(n)[0] !== ymd(T)[0] ? ' ' + ymd(n)[0] : ''); };
export const range = (a, b) => { const p = ymd(a), q = ymd(b); return p[1] !== q[1] ? num(a) + ' ' + MES[p[1]] + ' a ' + num(b) + ' ' + MES[q[1]] : num(a) + ' a ' + num(b) + ' de ' + mon(b); };

export const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
export const clock = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
export const hm = (m) => Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0');
export const gapT = (n) => (n < 60 ? n + ' min' : Math.floor(n / 60) + 'h' + (n % 60 ? String(n % 60).padStart(2, '0') : ''));

// feriados nacionais e os dias em que faculdade quase nunca tem aula
const hol = new Map();
export const holidays = (y) => {
  if (hol.has(y)) return hol.get(y);
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1, P = dn(y, mo - 1, da);
  const M = new Map([[dn(y, 0, 1), 'Ano-Novo'], [P - 48, 'Carnaval'], [P - 47, 'Carnaval'], [P - 46, 'Quarta de Cinzas'], [P - 2, 'Sexta-feira Santa'], [dn(y, 3, 21), 'Tiradentes'], [dn(y, 4, 1), 'Dia do Trabalho'], [P + 60, 'Corpus Christi'], [dn(y, 8, 7), 'Independência'], [dn(y, 9, 12), 'Nossa Senhora Aparecida'], [dn(y, 10, 2), 'Finados'], [dn(y, 10, 15), 'Proclamação da República'], [dn(y, 10, 20), 'Consciência Negra'], [dn(y, 11, 25), 'Natal']]);
  hol.set(y, M); return M;
};
