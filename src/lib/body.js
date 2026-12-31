// Biblioteca de treino e comida, montagem da semana e progressão de carga
import { wdOf, clock, monday } from './dates.js';
import { dayItems, freeSlot } from './agenda.js';
import { sum } from './text.js';

export const GOALS = {
  massa: { t: 'Ganhar massa', lo: 8, hi: 12, rest: 90, prot: 1.8, aim: 76, cardio: 0 },
  gordura: { t: 'Perder gordura', lo: 8, hi: 12, rest: 75, prot: 2, aim: 68, cardio: 15 },
  forca: { t: 'Ganhar força', lo: 4, hi: 6, rest: 150, prot: 1.8, aim: 74, cardio: 0 },
};
export const PLACES = { gym: 'Academia', db: 'Halteres em casa', body: 'Só o corpo' };
export const MUS = { peito: 'Peito', cost: 'Costas', ombro: 'Ombros', bic: 'Bíceps', tri: 'Tríceps', quad: 'Quadríceps', post: 'Posterior de coxa', glut: 'Glúteos', pant: 'Panturrilha', abd: 'Abdômen' };
// nome, carga inicial, quanto sobe por vez, o que força (j joelho, o ombro, l lombar), músculos que ajudam
export const LIB = {
  peito: { gym: [['Supino reto', 50, 2.5, 'o', ['tri', 'ombro']], ['Supino inclinado com halteres', 18, 2, 'o', ['tri', 'ombro']], ['Crucifixo na máquina', 40, 5, '', []]], db: [['Supino no chão com halteres', 18, 2, '', ['tri', 'ombro']], ['Crucifixo com halteres', 10, 2, 'o', []]], body: [['Flexão', 0, 0, '', ['tri', 'ombro']], ['Flexão com pés elevados', 0, 0, 'o', ['tri', 'ombro']]] },
  cost: { gym: [['Puxada na frente', 50, 5, '', ['bic']], ['Remada baixa', 45, 5, '', ['bic']], ['Remada com halter', 22, 2, 'l', ['bic']]], db: [['Remada com halter', 20, 2, 'l', ['bic']], ['Pullover com halter', 14, 2, 'o', []]], body: [['Barra fixa', 0, 0, 'o', ['bic']], ['Remada invertida', 0, 0, '', ['bic']]] },
  ombro: { gym: [['Desenvolvimento com halteres', 14, 2, 'o', ['tri']], ['Elevação lateral', 8, 1, '', []], ['Crucifixo inverso', 25, 5, '', []]], db: [['Desenvolvimento com halteres', 14, 2, 'o', ['tri']], ['Elevação lateral', 8, 1, '', []]], body: [['Flexão pike', 0, 0, 'o', ['tri']], ['Elevação em Y no chão', 0, 0, '', []]] },
  bic: { gym: [['Rosca direta', 20, 2.5, '', []], ['Rosca martelo', 10, 2, '', []]], db: [['Rosca direta com halteres', 10, 2, '', []], ['Rosca martelo', 10, 2, '', []]], body: [['Barra fixa supinada', 0, 0, 'o', ['cost']], ['Rosca com mochila', 6, 1, '', []]] },
  tri: { gym: [['Tríceps na polia', 25, 2.5, '', []], ['Tríceps francês', 14, 2, 'o', []]], db: [['Tríceps francês', 12, 2, 'o', []], ['Tríceps coice', 7, 1, '', []]], body: [['Flexão fechada', 0, 0, '', ['peito']], ['Mergulho no banco', 0, 0, 'o', []]] },
  quad: { gym: [['Agachamento livre', 60, 5, 'jl', ['glut']], ['Leg press', 120, 10, '', ['glut']], ['Cadeira extensora', 40, 5, 'j', []]], db: [['Agachamento com halter', 20, 2, 'j', ['glut']], ['Afundo com halteres', 12, 2, 'j', ['glut']], ['Subida no banco', 8, 2, '', ['glut']]], body: [['Agachamento búlgaro', 0, 0, 'j', ['glut']], ['Agachamento pausado', 0, 0, '', ['glut']]] },
  post: { gym: [['Terra romeno', 50, 5, 'l', ['glut']], ['Mesa flexora', 35, 5, '', []], ['Cadeira flexora', 40, 5, '', []]], db: [['Terra romeno com halteres', 18, 2, 'l', ['glut']], ['Flexora com halter', 8, 1, '', []]], body: [['Ponte com pés afastados', 0, 0, '', ['glut']], ['Flexora deslizando', 0, 0, '', ['glut']]] },
  glut: { gym: [['Elevação pélvica', 60, 5, '', ['post']], ['Abdutora', 45, 5, '', []]], db: [['Elevação pélvica com halter', 20, 2, '', ['post']], ['Abdução deitado', 0, 0, '', []]], body: [['Elevação pélvica', 0, 0, '', ['post']], ['Abdução deitado', 0, 0, '', []]] },
  pant: { gym: [['Panturrilha em pé', 50, 5, '', []], ['Panturrilha sentado', 30, 5, '', []]], db: [['Panturrilha com halteres', 16, 2, '', []]], body: [['Panturrilha em um pé', 0, 0, '', []]] },
  abd: { gym: [['Abdominal na polia', 25, 2.5, '', []], ['Elevação de pernas', 0, 0, 'l', []]], db: [['Abdominal com halter', 6, 1, '', []]], body: [['Abdominal bicicleta', 0, 0, '', []], ['Elevação de pernas', 0, 0, 'l', []]] },
};
export const PUSH = 'peito ombro peito tri ombro tri peito', PULL = 'cost bic cost post cost bic ombro', LEGS = 'quad post glut quad pant abd post';
export const SPLIT = {
  2: [['Corpo inteiro A', 'quad peito cost post ombro bic abd'], ['Corpo inteiro B', 'post cost peito quad ombro tri pant']],
  3: [['Corpo inteiro A', 'quad peito cost post ombro bic abd'], ['Corpo inteiro B', 'post cost peito quad ombro tri pant'], ['Corpo inteiro C', 'glut peito cost quad bic tri pant']],
  4: [['Inferior A', LEGS], ['Superior A', 'peito cost ombro cost bic tri peito'], ['Inferior B', 'post quad glut post pant abd quad'], ['Superior B', 'cost peito ombro peito tri bic cost']],
  5: [['Empurrar', PUSH], ['Puxar', PULL], ['Pernas', LEGS], ['Superior', 'peito cost ombro cost bic tri peito'], ['Inferior', 'post quad glut post pant abd quad']],
  6: [['Empurrar A', PUSH], ['Puxar A', PULL], ['Pernas A', LEGS], ['Empurrar B', PUSH], ['Puxar B', PULL], ['Pernas B', 'post quad glut post pant abd quad']],
};
export const GYMDAYS = { 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] };
export const minutesOf = (list, g, cardio) => Math.round((5 + cardio + list.reduce((t, x) => t + (x.sets * (40 + g.rest)) / 60 + 1.5, 0)) / 5) * 5;
export const kgT = (v) => (v ? String(v).replace('.', ',') + ' kg' : 'peso do corpo');
export const setsOf = (week) => { const n = Object.fromEntries(Object.keys(MUS).map((k) => [k, 0])); week.forEach((ss) => ss.list.forEach((x) => { n[x.mus] += x.sets; x.help.forEach((h) => { n[h] += x.sets / 2; }); })); return n; };
export const FOODS = [['Ovo', 6, /\bovos?\b/], ['Frango, 120 g', 37, /frango/], ['Whey, 1 dose', 24, /whey/], ['Bandejão', 30, /bandejao/], ['Atum, 1 lata', 26, /atum/], ['Leite, 1 copo', 6, /leite/]];
export const ING = { ovo: ['Ovos', 12, 11, 'dúzia', 'dúzias'], arroz: ['Arroz', 1000, 6, 'kg', 'kg'], feijao: ['Feijão', 1000, 8, 'kg', 'kg'], frango: ['Frango', 1000, 22, 'kg', 'kg'], macarrao: ['Macarrão', 500, 5, 'pacote', 'pacotes'], atum: ['Atum', 1, 8, 'lata', 'latas'], batata: ['Batata', 1000, 6, 'kg', 'kg'], legumes: ['Legumes', 500, 5, 'pacote', 'pacotes'], carne: ['Carne moída', 500, 20, 'bandeja', 'bandejas'], molho: ['Molho de tomate', 2, 3, 'sachê', 'sachês'] };
export const MEALS = [['Frango, arroz e feijão', 48, { frango: 150, arroz: 80, feijao: 60 }], ['Omelete com arroz', 25, { ovo: 3, arroz: 80, legumes: 100 }], ['Macarrão com atum', 38, { macarrao: 100, atum: 1, molho: 1 }], ['Carne moída com batata', 36, { carne: 125, batata: 250, legumes: 100 }], ['Frango com batata', 42, { frango: 150, batata: 250, legumes: 100 }]];
export const LUNCH = ['Bandejão', 'Marmita', 'Fora'];
export const shopOf = (meals) => { const q = {}; const add = (k) => Object.entries(MEALS[k][2]).forEach(([a, n]) => { q[a] = (q[a] || 0) + n; }); meals.forEach(([l, d], k) => { add(d); if (l === 1) add(k ? meals[k - 1][1] : d); }); return Object.entries(q).map(([id, n]) => { const g = ING[id], packs = Math.ceil(n / g[1]); return { id, name: g[0], qty: packs + ' ' + (packs > 1 ? g[4] : g[3]), cost: packs * g[2] }; }).sort((a, b) => b.cost - a.cost); };
const LITE = { ex: 4, sets: 2 };
// monta a semana: divisão pelos dias, exercícios até caber no tempo, prioridade vem primeiro e com uma série a mais
export const buildWeek = (prof) => {
  const g = GOALS[prof.goal], seen = {}, avoid = prof.avoid.join(''), n0 = Math.max(2, Math.min(6, prof.wds.length)), start = prof.level === 'novo' ? 0.5 : 1;
  return SPLIT[n0].map(([name, ms], w) => {
    const order = ms.split(' ').map((mu, k) => [mu, k]).sort((a, b) => prof.pri.includes(b[0]) - prof.pri.includes(a[0]) || a[1] - b[1]), used = new Set(), list = [];
    for (const [mu, k] of order) {
      const pool = LIB[mu][prof.place].filter((x) => ![...x[3]].some((c) => avoid.includes(c)));
      if (!pool.length) continue;
      let i = seen[mu] || 0, n = 0; while (n < pool.length && used.has(pool[i % pool.length][0])) { i++; n++; }
      if (n === pool.length) continue;
      const x = pool[i % pool.length], inc = x[2], kg = inc ? Math.max(inc, Math.round((x[1] * start * (prof.goal === 'forca' ? 1.15 : 1)) / inc) * inc) : x[1];
      const ex = { key: w + ':' + k, name: x[0], mus: mu, help: x[4], kg, inc, sets: prof.pri.includes(mu) ? 4 : 3, lo: g.lo, hi: g.hi, rest: g.rest };
      if (list.length >= 3 && minutesOf([...list, ex], g, g.cardio) > prof.time) break;
      seen[mu] = (seen[mu] || 0) + 1; used.add(x[0]); list.push(ex);
    }
    return { name, w, wd: prof.wds[w], list, cardio: g.cardio };
  });
};
export const minOf = (ss) => (ss.list.length ? Math.round((5 + (ss.cardio || 0) + ss.list.reduce((t, x) => t + (x.sets * (40 + x.rest)) / 60 + 1.5, 0)) / 5) * 5 : 30);
export const liteOf = (ss) => ({ ...ss, lite: true, cardio: 0, list: ss.list.slice(0, LITE.ex).map((x) => ({ ...x, sets: Math.min(x.sets, LITE.sets) })) });
// outra opção para o mesmo músculo que ainda não está no treino
export const swapOf = (prof, ss, x) => { const avoid = prof.avoid.join(''), pool = (LIB[x.mus] || {})[prof.place] || [], ok = pool.filter((q) => ![...q[3]].some((c) => avoid.includes(c))), at = ok.findIndex((q) => q[0] === x.name); for (let i = 1; i <= ok.length; i++) { const q = ok[(at + i + ok.length) % ok.length]; if (q && q[0] !== x.name && !ss.list.some((y) => y.name === q[0])) return { ...x, name: q[0], help: q[4], inc: q[2], kg: q[2] && prof.level === 'novo' ? Math.max(q[2], Math.round((q[1] * 0.5) / q[2]) * q[2]) : q[1] }; } return null; };

export const lastOf = (x, hist) => { const h = hist[x.name]; return h && h.length ? h[h.length - 1] : null; };
// progressão: fechou o topo em todas as séries, sobe a carga; senão, uma repetição a mais
export const nextOf = (x, hist) => {
  const l = lastOf(x, hist), fill = (f) => Array.from({ length: x.sets }, (_, k) => f(l ? l.reps[Math.min(k, l.reps.length - 1)] : 0));
  if (!l) return { first: true, up: false, kg: x.kg, reps: fill(() => x.lo), tip: x.inc ? 'Primeira vez. Use um peso em que ainda sobrem 2 repetições, e eu cuido da progressão daqui para a frente.' : 'Primeira vez. Pare quando ainda sobrarem 2 repetições.' };
  const full = l.reps.length >= x.sets && l.reps.every((r) => r >= x.hi), was = 'Última vez: ' + kgT(l.kg) + ', ' + l.reps.join(', ') + '. ';
  if (full && x.inc) return { up: true, kg: l.kg + x.inc, reps: fill(() => Math.max(x.lo, x.hi - 3)), tip: was + 'Você fechou todas, então suba para ' + kgT(l.kg + x.inc) + '.' };
  if (full) return { up: true, kg: l.kg, reps: fill(() => x.hi), tip: was + 'Você fechou todas, então desça em 3 segundos para dificultar.' };
  return { up: false, kg: l.kg, reps: fill((r) => Math.min(x.hi, r + 1)), tip: was + 'Mantenha a carga e tente uma repetição a mais.' };
};
export const sessionOf = (db, it) => { const base = db.week.find((x) => x.w === it.w) || db.week[0]; return base ? (it.lite ? liteOf(base) : base) : null; };
// coloca os treinos na agenda, no horário livre mais perto do preferido; véspera e dia de prova ganham treino curto
export const fitGym = (db, now, from, to, { extra = [], plan } = {}) => {
  const out = []; if (!db.prof) return out;
  for (let d = Math.max(from, now.d); d <= to; d++) {
    const ss = db.week.find((x) => x.wd === wdOf(d)); if (!ss || dayItems(db, d, extra).some((i) => i.kind === 'gym')) continue;
    const exam = (n) => dayItems(db, n).find((i) => i.kind === 'exam' && i.dur && !i.done), e = exam(d) || exam(d + 1), min = minOf(e ? liteOf(ss) : ss), t = freeSlot(db, d, min, { now, extra: [...extra, ...out], want: db.prof.at, a: 360, b: 1380, gap: 15 });
    // hoje já passou muito da sua hora de treinar: não empurro para tarde da noite
    if (t != null && (d > now.d || t <= db.prof.at + 150)) out.push({ day: d, time: clock(t), dur: min, kind: 'gym', title: ss.name, short: 'TRE', w: ss.w, lite: !!e, ...(plan ? { why: e ? 'Curto: ' + e.title + (exam(d) ? ' no mesmo dia' : ' no dia seguinte') : 'Treino completo' } : {}) });
  }
  return out;
};
export const gymWeek = (db, T) => { const a = monday(T); return db.items.filter((i) => i.kind === 'gym' && i.done && i.day >= a && i.day <= a + 6).length; };
export const protGoal = (db) => { const kg = weightNow(db); return kg ? Math.round((kg * (db.prof ? GOALS[db.prof.goal].prot : 1.6)) / 5) * 5 : 0; };
export const weightNow = (db) => (db.weights.length ? db.weights[db.weights.length - 1].kg : null);
export const protOn = (db, d) => sum(db.food.filter((f) => f.day === d).map((f) => f.g));
// ritmo de peso: reta que melhor passa pelos últimos 45 dias, em kg por semana
export const pace = (db, T) => { const p = db.weights.filter((w) => w.day >= T - 45); if (p.length < 2 || p[p.length - 1].day - p[0].day < 7) return null; const mx = sum(p.map((q) => q.day)) / p.length, my = sum(p.map((q) => q.kg)) / p.length, den = sum(p.map((q) => (q.day - mx) ** 2)); return Math.round((sum(p.map((q) => (q.day - mx) * (q.kg - my))) / den) * 700) / 100; };
