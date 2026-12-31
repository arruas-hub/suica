// Metas: progresso, sugestões calculadas dos seus dados, pedido em uma frase e a proposta da próxima semana
import { dayShort, dateLong, addMonths, ymd, dn, monday, wdOf, clock, gapT, hm, num, mon, MESES, WDL } from './dates.js';
import { real, br, brn, plain, sum, cap, cents, and } from './text.js';
import { dayItems, freeSlot, offName, pending, recsIn, invoiceItems, total, classes } from './agenda.js';
import { subOf, missOf, maxAbs, gradeOf, needIn, plan, blockNames, examNeed, exams, studyDay, studyWeek, studyLast7, bookedOn, scale } from './school.js';
import { money, spentOn, saved } from './money.js';
import { fitGym, gymWeek, lastOf, kgT, weightNow, shopOf, minOf, liteOf } from './body.js';

export const examOf = (db, id) => db.items.find((i) => i.id === id);
const firstDay = (db) => Math.min(...[...db.spends.map((x) => x.day), Infinity]);
export const hcTotal = (db) => (db.hc ? sum(db.hc.cats.map((c) => Math.min(c.h, c.max || Infinity))) : 0);

// ---- como cada meta está agora
export const progress = (db, g, now, R = real) => {
  const T = now.d, P = (v) => Math.max(0, Math.min(100, v));
  if (g.type === 'save') { const v = saved(db, g), left = g.target - v, months = g.by ? Math.max(1, Math.round((g.by - T) / 30.4)) : 0; return { name: g.title, text: R(v) + ' de ' + R(g.target), pct: P((v / g.target) * 100), tone: 'gold', note: left <= 0 ? 'Meta batida.' : g.by ? (g.by < T ? 'O prazo passou, e faltam ' + R(cents(left)) + '.' : 'Faltam ' + R(cents(left)) + ' até ' + dateLong(g.by, T) + ', uns ' + R(Math.ceil(left / months)) + ' por mês.') : 'Faltam ' + R(cents(left)) + '.' }; }
  if (g.type === 'exam' || g.type === 'ready') {
    const e = examOf(db, g.item); if (!e) return { name: g.title, text: 'prova removida', pct: 0, tone: 'aqua' }; const u = subOf(db, e.sub), gr = u && u.grades.find((x) => x.id === e.grade);
    if (gr && gr.val != null) return { name: g.title, text: 'nota ' + br(gr.val), pct: P(g.aim ? (gr.val / g.aim) * 100 : 100), tone: 'aqua' };
    const bl = db.items.filter((i) => i.kind === 'study' && i.exam === e.id), done = sum(bl.filter((i) => i.done).map((i) => i.dur)), all = sum(bl.map((i) => i.dur)), tp = e.topics || [];
    return tp.length ? { name: g.title, text: tp.filter((t) => t[1]).length + ' de ' + tp.length + ' assuntos', pct: P((tp.filter((t) => t[1]).length / tp.length) * 100), tone: 'aqua' } : { name: g.title, text: gapT(done) + ' de ' + gapT(all), pct: all ? P((done / all) * 100) : 0, tone: 'aqua' };
  }
  if (g.type === 'abs') { const u = subOf(db, g.sub), n = u ? missOf(db, u) - g.base : 0; return { name: 'Faltas em ' + (u ? u.name : 'matéria removida'), text: n + ' de ' + g.max + ' até o fim do semestre', pct: P((n / Math.max(1, g.max)) * 100), tone: n > g.max ? 'alert' : 'blue' }; }
  if (g.type === 'limit') { const v = spentOn(db, T); return { name: 'Gastar até ' + R(g.lim) + ' por dia', text: R(v) + ' hoje', pct: P((v / g.lim) * 100), tone: v > g.lim ? 'alert' : 'gold' }; }
  if (g.type === 'lift') { const h = lastOf({ name: g.name }, db.hist), v = h ? h.kg : g.from; return { name: g.name + ' com ' + kgT(g.kg), text: 'hoje ' + kgT(v), pct: P((v / g.kg) * 100), tone: 'rose' }; }
  if (g.type === 'hc') { const v = hcTotal(db); return { name: g.h + ' horas complementares', text: brn(v) + ' de ' + g.h + 'h', pct: P((v / g.h) * 100), tone: 'blue' }; }
  if (g.type === 'hours') { const v = studyWeek(db, T); return { name: 'Estudar ' + brn(g.h) + 'h por semana', text: hm(v) + ' de ' + brn(g.h) + 'h', pct: P((v / (g.h * 60)) * 100), tone: 'aqua' }; }
  if (g.type === 'gym') { const v = gymWeek(db, T); return { name: 'Treinar ' + g.n + ' vezes por semana', text: v + ' de ' + g.n + ' nesta semana', pct: P((v / g.n) * 100), tone: 'rose' }; }
  if (g.type === 'weight') { const v = weightNow(db); return { name: 'Pesar ' + br(g.kg) + ' kg', text: v ? 'hoje ' + br(v) + ' kg' : 'anote seu peso', pct: v ? P(Math.abs(g.kg - g.from) < 0.05 ? 100 : ((v - g.from) / (g.kg - g.from)) * 100) : 0, tone: 'rose' }; }
  return { name: g.title || 'Meta', text: '', pct: 0, tone: 'aqua' };
};

// ---- sugestões
export const suggest = (db, now, adj, R = real) => {
  const T = now.d, out = [], live = (id) => !(db.skipped[id] > T - 14), has = (f) => db.goals.some(f), dec = scale(db) === 10 ? 1 : 0, nota = (v) => br(v, dec), pull = (id, lo, hi, def) => Math.max(lo, Math.min(hi, adj[id] == null ? def : adj[id]));
  const lines = (q) => q.out.map((x) => ({ when: cap(dayShort(x.day, T)) + ', ' + x.time, what: x.title, dur: gapT(x.dur) })), fit = (q) => (q.left >= 30 ? ' Não coube tudo: faltaram ' + gapT(q.left) + '.' : ''), extra = [];
  exams(db, T + 1).filter((e) => e.day <= T + 21 && !has((g) => (g.type === 'exam' || g.type === 'ready') && g.item === e.id)).slice(0, 3).forEach((e) => {
    const id = 'e' + e.id; if (!live(id)) return; const u = subOf(db, e.sub), need = u && e.grade ? needIn(db, u, e.grade) : null, days = e.day - T, max = scale(db), pend = (e.topics || []).filter((t) => !t[1]).length, inD = days === 1 ? 'amanhã' : 'em ' + days + ' dias', names = blockNames(db, e), step = max === 100 ? 5 : 0.5;
    if (need != null && need <= max && !e.deliver) {
      const lo = Math.max(step, Math.floor(need / step) * step), aim = pull(id, lo, max, Math.min(max, Math.max(need, db.term.pass) + step)), P = plan(db, now, { sub: e.sub, from: T, to: e.day, need: examNeed(e) + ((aim - Math.max(need, db.term.pass)) / max) * 600, names, extra });
      extra.push(...P.out.map((x) => ({ ...x, kind: 'study', sub: e.sub })));
      out.push({ id, tone: 'aqua', title: 'Tirar ' + nota(aim) + ' em ' + e.title, why: (need > 0 ? 'Você precisa de ' + nota(need) + ' para fechar com ' + nota(db.term.pass) + '. ' : 'Você já tem a média mínima garantida. ') + (pend ? 'Faltam ' + pend + (pend > 1 ? ' assuntos' : ' assunto') : 'A prova é') + ' ' + inD + '. ' + (P.have ? 'Você já tem ' + gapT(P.have) + ' marcadas' : 'Nada marcado ainda') + (P.out.length ? ', e eu encaixaria:' : P.have ? ', e isso basta.' : '.') + fit(P), lines: lines(P), knob: 'Nota que você quer', v: aim, lo, hi: max, by: step, val: nota(aim), plan: P, exam: e, goal: { type: 'exam', item: e.id, aim, title: 'Tirar ' + nota(aim) + ' em ' + e.title } });
    } else {
      const h = pull(id, 1, 12, Math.round(examNeed(e) / 60)), P = plan(db, now, { sub: e.sub, from: T, to: e.day + (e.time >= '20' ? 1 : 0), need: h * 60, names, extra }), title = (e.deliver ? 'Terminar: ' : 'Chegar pronto em ') + e.title.replace(/^Entregar? /i, '');
      extra.push(...P.out.map((x) => ({ ...x, kind: 'study', sub: e.sub })));
      out.push({ id, tone: 'aqua', title, why: (e.deliver ? 'A entrega é ' : 'É ') + inD + '. ' + (need != null && need > max ? 'Só essa nota não fecha a média, então veja as próximas também. ' : '') + (P.have ? 'Você já tem ' + gapT(P.have) + ' marcadas' : 'Nada marcado ainda') + (P.out.length ? ', e eu encaixaria:' : P.have ? ', e isso basta.' : '.') + fit(P), lines: lines(P), knob: 'Horas de preparo', v: h, lo: 1, hi: 12, by: 1, val: h + 'h', plan: P, exam: e, goal: { type: 'ready', item: e.id, title } });
    }
  });
  const risk = db.subs.map((u) => ({ u, n: missOf(db, u), max: maxAbs(db, u) })).filter((q) => q.max > 0 && q.n / q.max >= 0.4 && !has((g) => g.type === 'abs' && g.sub === q.u.id)).sort((a, b) => b.n / b.max - a.n / a.max)[0];
  if (risk && live('f' + risk.u.id) && (!db.term.end || db.term.end > T + 7)) { const id = 'f' + risk.u.id, rest = Math.max(0, risk.max - risk.n), cut = pull(id, 0, Math.max(1, rest), Math.min(1, rest)), wk = db.term.end ? Math.ceil((db.term.end - T) / 7) : 0; out.push({ id, tone: 'blue', title: cut ? 'Ter no máximo ' + cut + (cut > 1 ? ' faltas' : ' falta') + ' em ' + risk.u.name : 'Não faltar mais em ' + risk.u.name, why: 'Você já usou ' + risk.n + ' de ' + risk.max + (wk ? ', e ainda faltam ' + wk + ' semanas' : '') + '.' + (rest > cut ? ' Assim sobra ' + (rest - cut) + ' de reserva para um imprevisto.' : ''), lines: [], knob: 'Faltas que você aceita', v: cut, lo: 0, hi: Math.max(1, rest), by: 1, val: String(cut), goal: { type: 'abs', sub: risk.u.id, base: risk.n, max: cut } }); }
  const m = money(db, T), f0 = firstDay(db);
  if (m.set && m.perDay > 10 && T - f0 >= 5 && !has((g) => g.type === 'limit') && live('lim')) { const days = Math.min(7, T - f0), avg = Math.round(sum(Array.from({ length: days }, (_, k) => spentOn(db, T - 1 - k))) / days), lo = Math.max(5, Math.floor(m.perDay * 0.4)), lim = pull('lim', lo, m.perDay - 1, Math.min(m.perDay - 1, Math.max(lo, Math.round(m.perDay * 0.9)))); out.push({ id: 'lim', tone: 'gold', title: 'Gastar até ' + R(lim) + ' por dia', why: 'Sua média recente foi ' + R(avg) + ' por dia, e o máximo agora é ' + R(m.perDay) + '. Assim sobram ' + R((m.perDay - lim) * m.days) + ' a mais até ' + dateLong(m.until.day, T) + '.', lines: [], knob: 'Limite por dia', v: lim, lo, hi: m.perDay - 1, by: 1, val: R(lim), goal: { type: 'limit', lim } }); }
  const lift = db.week.flatMap((x) => x.list.slice(0, 2)).filter((x) => x.inc && (db.hist[x.name] || []).length >= 3 && !has((g) => g.type === 'lift' && g.name === x.name)).sort((a, b) => db.hist[b.name].length - db.hist[a.name].length)[0];
  if (lift && live('l' + lift.name)) { const id = 'l' + lift.name, h = db.hist[lift.name], best = h[h.length - 1].kg, n = pull(id, 1, 6, 2), kg = best + n * lift.inc, up = best - h[Math.max(0, h.length - 8)].kg; out.push({ id, tone: 'rose', title: lift.name + ' com ' + kgT(kg), why: 'Hoje você faz ' + kgT(best) + '. ' + (up > 0 ? 'Nas últimas ' + Math.min(8, h.length) + ' vezes você subiu ' + kgT(up) + '. ' : '') + 'Subindo ' + kgT(lift.inc) + ' a cada duas semanas, chega lá em ' + n * 2 + ' semanas.', lines: [], knob: 'Carga', v: n, lo: 1, hi: 6, by: 1, val: kgT(kg), goal: { type: 'lift', name: lift.name, kg, from: best } }); }
  if (db.hc && db.hc.need && hcTotal(db) < db.hc.need && !has((g) => g.type === 'hc') && live('hc')) { const t = hcTotal(db), left = db.term.sem && db.term.of ? Math.max(1, db.term.of - db.term.sem + 1) : 4, per = Math.ceil((db.hc.need - t) / left), lo = Math.ceil((t + 1) / 5) * 5, h = pull('hc', lo, db.hc.need, Math.min(db.hc.need, Math.ceil((t + per) / 5) * 5)), wk = db.term.end && db.term.end > T ? Math.max(1, Math.ceil((db.term.end - T) / 7)) : 0; if (lo <= db.hc.need) out.push({ id: 'hc', tone: 'blue', title: 'Chegar a ' + h + ' horas complementares neste semestre', why: 'Você tem ' + brn(t) + ' de ' + db.hc.need + ', e o ritmo seguro é umas ' + per + ' por semestre.' + (wk ? ' Dá ' + gapT(Math.ceil((((h - t) * 60) / wk) / 10) * 10) + ' por semana.' : ''), lines: [], knob: 'Horas até o fim do semestre', v: h, lo, hi: db.hc.need, by: 5, val: h + 'h', goal: { type: 'hc', h } }); }
  if (db.subs.length && !has((g) => g.type === 'hours') && live('h')) { const w = studyLast7(db, T), def = Math.min(20, Math.max(3, Math.round((w * 1.2) / 60) || Math.round(db.subs.length * 1.5))), h = pull('h', 2, 30, def); out.push({ id: 'h', tone: 'aqua', title: 'Estudar ' + h + 'h por semana', why: (w ? 'Nos últimos 7 dias você estudou ' + hm(w) + '. ' : 'Você ainda não registrou estudo nesta semana. ') + 'Dá uns ' + gapT(Math.round((h * 60) / 5 / 5) * 5) + ' por dia, de segunda a sexta.', lines: [], knob: 'Horas por semana', v: h, lo: 2, hi: 30, by: 1, val: h + 'h', goal: { type: 'hours', h } }); }
  const nights = Object.entries(db.sleep).filter(([d]) => +d > T - 7 && +d <= T).map(([, q]) => q.h), avg = nights.length ? sum(nights) / nights.length : 8;
  if (nights.length >= 4 && avg < 7 && !db.habits.some((h) => h.auto === 'sleep') && live('s')) out.push({ id: 's', tone: 'white', title: 'Dormir 7 horas por noite', why: 'Sua média nas últimas ' + nights.length + ' noites foi ' + br(avg) + 'h. O hábito se marca sozinho quando você responde como acordou.', lines: [], habit: { name: 'Dormir 7 horas', auto: 'sleep' } });
  return out;
};
export const goalItems = (g, sug, db) => sug.plan.out.map((x) => ({ ...x, kind: 'study', sub: sug.exam.sub, short: (subOf(db, sug.exam.sub) || { short: 'EST' }).short, exam: sug.exam.id, goal: g }));

// ---- "Peça uma meta"
export const answer = (db, raw, now) => {
  const T = now.d, q = plain(raw), n = q.match(/\d+(?:\.\d{3})*(?:,\d+)?/), v = n ? parseFloat(n[0].replace(/\./g, '').replace(',', '.')) : 0, m = money(db, T), [y, mo] = ymd(T);
  if (/juntar|guardar|economizar|poupar/.test(q) && v) {
    const k = MESES.findIndex((x) => new RegExp('\\b' + plain(x) + '\\b').test(q)), n2 = k < 0 ? 3 : Math.max(0, (k - mo + 12) % 12), by = addMonths(dn(y, mo, 1), n2 + 1) - 1, parts = Math.max(1, n2 + (k === mo ? 1 : 0)), per = Math.ceil(v / parts), base = m.set ? m.perDay * 30 : 0, share = base ? Math.round((per / base) * 100) : 0, what = (raw.match(/(?:para|pra|pro)\s+(?:a|o|as|os|um|uma)?\s*([^\d]+?)(?:\s+até.*|\s+ate.*)?$/i) || [])[1], far = base ? Math.ceil(v / (base * 0.25)) : 0;
    return { ok: true, title: 'Juntar ' + real(v) + (what ? ' para ' + what.trim() : '') + ' até ' + mon(by), why: (parts > 1 ? 'São ' + parts + ' meses: ' : 'É neste mês: ') + real(per) + (parts > 1 ? ' por mês. ' : '. ') + (!base ? 'Quando você cadastrar seu saldo, eu digo se cabe.' : share > 35 ? 'É puxado, leva ' + share + '% do que você tem para gastar.' + (far > parts && far <= 24 ? ' Em ' + far + ' meses cairia para ' + real(Math.ceil(v / far)) + ' por mês.' : '') : 'Cabe no seu ritmo: leva ' + share + '% do que você tem para gastar no mês.'), goal: { type: 'save', title: what ? cap(what.trim()) : 'Juntar até ' + mon(by), target: v, by, base: 0 } };
  }
  if (/hora|\dh/.test(q) && /estud|foco/.test(q) && v) { const h = /por dia|ao dia|diari/.test(q) ? v * 7 : v, w = studyLast7(db, T), step = Math.max(1, Math.ceil((w * 1.25) / 30) / 2); if (h > 100) return { ok: false, title: 'É hora demais', why: 'Uma semana tem 168 horas, e você ainda precisa dormir. Tente um número menor.' }; return { ok: true, title: 'Estudar ' + brn(h) + 'h por semana', why: 'Nos últimos 7 dias você estudou ' + hm(w) + '. ' + (w && h * 60 > w * 1.6 ? 'Pular direto para ' + brn(h) + 'h é difícil de manter. Comece com ' + brn(step) + 'h e aumente aos poucos.' : w && h * 60 <= w ? 'Você já faz isso, dá para mirar mais alto.' : 'Dá uns ' + Math.ceil((h * 60) / 7) + ' minutos por dia.'), goal: { type: 'hours', h } }; }
  if (/trein|academia/.test(q) && v && v <= 7) return { ok: true, title: 'Treinar ' + v + ' vezes por semana', why: !db.prof ? 'Monte seu treino em Corpo e eu marco os dias.' : v > db.week.length ? 'Seu plano atual tem ' + db.week.length + ' treinos. Para chegar a ' + v + ', mude os dias em Corpo.' : v < db.week.length ? 'Seu plano já tem ' + db.week.length + ' treinos, então essa meta é tranquila.' : 'É exatamente o que seu plano já prevê.', goal: { type: 'gym', n: v } };
  if (/pes(o|ar)|kg|quilo/.test(q) && v > 35 && v < 250) { const kg = weightNow(db), g = kg ? v - kg : 0, w = Math.ceil(Math.abs(g) / (g > 0 ? 0.25 : 0.5)); return { ok: true, title: 'Pesar ' + br(v) + ' kg', why: !kg ? 'Anote seu peso de hoje para eu calcular o ritmo.' : 'Hoje você está com ' + br(kg) + ' kg. ' + (Math.abs(g) < 0.1 ? 'Você já chegou.' : g > 0 ? 'Ganhando uns 0,25 kg por semana, para vir mais músculo que gordura, leva umas ' + w + ' semanas.' : 'Perdendo uns 0,5 kg por semana, para segurar o músculo, leva umas ' + w + ' semanas.'), goal: { type: 'weight', kg: v, from: kg || v } }; }
  const u = db.subs.find((x) => plain(x.name).split(/\s+/).some((w) => w.length > 3 && q.includes(w))), max = scale(db);
  if (u && v && v <= max) { const g = gradeOf(db, u), e = exams(db, T).find((x) => x.sub === u.id && x.grade); if (!g.next) return { ok: false, title: 'As notas já estão fechadas', why: 'Todas as avaliações de ' + u.name + ' já têm nota.' }; const need = needIn(db, u, g.next.id); return { ok: !!e, title: 'Tirar ' + br(v) + ' em ' + g.next.name + ' de ' + u.name, why: (v < need ? 'Não chega na média: o mínimo é ' + br(need) + '.' : 'Dá para passar, com folga de ' + br(v - need) + ' na nota.') + (e ? '' : ' Marque a data dessa prova no + e eu crio a meta com horários de estudo.'), goal: e ? { type: 'exam', item: e.id, aim: v, title: 'Tirar ' + br(v) + ' em ' + e.title } : null }; }
  return { ok: false, title: 'Ainda não entendi', why: 'Escreva uma meta de dinheiro, nota, horas de estudo, treino ou peso, com um número.' };
};

// ---- próxima semana: estudo, treino, mercado e descanso em volta de aulas e provas
export const nextWeek = (T) => monday(T) + 7;
export const weekPlan = (db, now, mon1) => {
  const out = [], add = (x) => out.push(x), z = mon1 + 6;
  exams(db, mon1).filter((e) => e.day <= z + 7).forEach((e) => {
    const P = plan(db, now, { sub: e.sub, from: mon1, to: Math.min(e.day, z + 1), need: Math.max(0, examNeed(e) - bookedUntil(db, now.d, mon1, e.sub)), names: blockNames(db, e), extra: out }), u = subOf(db, e.sub);
    P.out.forEach((x) => add({ ...x, kind: 'study', sub: e.sub, short: u ? u.short : 'EST', exam: e.id, why: offName(db, x.day) ? offName(db, x.day) + ', dia com mais tempo' : 'Para ' + e.title + ', ' + dayShort(e.day, now.d) }));
  });
  const busy = new Set(out.map((x) => x.sub)); let left = Math.min(4, db.subs.length);
  db.subs.filter((u) => !busy.has(u.id) && u.slots.length).forEach((u) => { if (!left) return; left--; const last = classes(db, mon1).length >= 0 && [...Array(5).keys()].map((k) => mon1 + k).filter((d) => classes(db, d).some((c) => c.sub === u.id)).pop(), P = plan(db, now, { sub: u.id, from: last != null && last < z ? last : mon1, to: z, need: 60, names: ['Revisar ' + u.name], extra: out }); P.out.forEach((x) => add({ ...x, kind: 'study', sub: u.id, short: u.short, why: 'Revisão da semana' })); });
  fitGym(db, now, mon1, z, { extra: out, plan: true }).forEach(add);
  if (db.prefs.market) { const cost = total(shopOf([1, 2, 3, 4, 5, 6, 0].map((k) => db.menu[k])).map((x) => ({ cost: x.cost }))), t = freeSlot(db, z - 1, 60, { extra: out, now, want: 600 }); if (t != null && ![...Array(7).keys()].some((k) => dayItems(db, mon1 + k).some((i) => i.title === 'Mercado'))) add({ day: z - 1, time: clock(t), dur: 60, kind: 'event', title: 'Mercado', short: 'Merc', cost, why: 'Compras das refeições' }); }
  const ex = exams(db, mon1).filter((e) => e.day <= z), lastE = ex[ex.length - 1]; if (lastE && ex.length > 1) { const t = freeSlot(db, lastE.day, 150, { extra: out, now, want: 1140, b: 1380 }); if (t != null && t >= 1050) add({ day: lastE.day, time: clock(t), dur: 150, kind: 'event', title: 'Noite livre', short: 'Livre', why: 'Descanso depois das provas' }); }
  return out.sort((a, b) => a.day - b.day || (a.time < b.time ? -1 : 1));
};
const bookedUntil = (db, a, b, sub) => { let n = 0; for (let d = a; d < b; d++) n += bookedOn(db, d, sub); return n; };
export const weekWhy = (db, chosen, mon1, R) => {
  const z = mon1 + 6, lites = chosen.filter((x) => x.lite), gy = chosen.filter((x) => x.kind === 'gym'), days = [...Array(7).keys()].map((k) => mon1 + k), hol = days.filter((d) => offName(db, d)), ex = exams(db, mon1).filter((e) => e.day <= z), bl = [...recsIn(db, mon1, z).filter((i) => i.kind === 'bill'), ...invoiceItems(db, mon1, z)].filter((i) => !i.done), st = chosen.filter((x) => x.kind === 'study');
  const on = (d) => (wdOf(d) % 6 === 0 ? 'no ' : 'na ') + WDL[wdOf(d)].toLowerCase();
  return [
    ex.length && { bg: '#F1F4F3', t: (ex.length > 1 ? 'São ' + ex.length + ' provas ou entregas: ' : 'Tem ') + and(ex.map((e) => e.title + ' ' + on(e.day))) + '.' },
    st.length && { bg: '#4DE3C1', t: gapT(sum(st.map((x) => x.dur))) + ' de estudo em ' + new Set(st.map((x) => x.day)).size + ' dias, nos horários mais vazios.' },
    hol.length && { bg: '#7FA0FF', t: and(hol.map((d) => cap(WDL[wdOf(d)]) + ' é ' + (/^(Dia|Carnaval|Natal|Corpus|Ano|Tira|Finados)/.test(offName(db, d)) ? offName(db, d) : 'dia de ' + offName(db, d)))) + ', sem aula.' },
    lites.length && { bg: '#FF7AD9', t: (lites.length > 1 ? lites.length + ' treinos ficaram curtos' : 'Um treino ficou curto') + ', por causa de prova perto.' },
    gy.length && { bg: '#FF7AD9', t: gy.length + (gy.length > 1 ? ' treinos' : ' treino') + (gy.length < db.week.length ? ', menos que o normal para caber tudo.' : ', sem bater com nenhuma aula.') },
    bl.length && { bg: '#FFD23F', t: 'Vencem ' + R(total(bl)) + ' na semana: ' + and(bl.map((i) => i.title.toLowerCase())) + '.' },
  ].filter(Boolean);
};
export { minOf, liteOf, pending, num };
