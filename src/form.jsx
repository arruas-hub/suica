// Um formulário só para todos os cadastros: cada tela descreve os campos e o que fazer ao salvar
import { Component, Fragment as F } from 'preact';
import { iso, fromIso, clock, mins, WD } from './lib/dates.js';
import { money, plain } from './lib/text.js';
import { WHITE, INK } from './lib/ui.js';

const WEEK = [1, 2, 3, 4, 5, 6, 0], BR = (v) => (v == null || v === '' ? '' : String(v).replace('.', ','));
const Chip = ({ t, on, tap, label }) => <button type="button" class="k" onClick={tap} aria-pressed={!!on} aria-label={label} style={`background: ${on ? WHITE : '#2B3136'}; color: ${on ? INK : WHITE}`}>{t}</button>;
const Num = ({ id, v, set, ph, label, w }) => <input id={id} class="in mono" type="text" inputmode="decimal" autocomplete="off" aria-label={label} placeholder={ph || '0'} value={v} onInput={(e) => set(e.target.value)} onFocus={(e) => e.target.select()} style={w ? `width: ${w}` : ''} />;
const Bin = ({ tap, label }) => <button type="button" onClick={tap} aria-label={label} class="bin"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A9B3B8" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>;

// horários da matéria: um cartão por horário, com vários dias marcados de uma vez
const Slots = ({ v, set }) => <div class="col" style="gap: 10px">
  {v.map((q, k) => { const up = (p) => set(v.map((x, j) => (j === k ? { ...x, ...p } : x))); return <div key={k} class="sub">
    <div class="r"><div class="ks" style="gap: 4px">{WEEK.map((d) => <button type="button" key={d} class="wd" aria-pressed={q.wds.includes(d)} onClick={() => up({ wds: q.wds.includes(d) ? q.wds.filter((x) => x !== d) : [...q.wds, d] })}>{WD[d]}</button>)}</div>{v.length > 1 ? <Bin tap={() => set(v.filter((_, j) => j !== k))} label="Remover este horário" /> : null}</div>
    <div class="two" style="gap: 8px"><label class="fl">Começa<input class="in" type="time" value={q.a} onInput={(e) => up({ a: e.target.value })} /></label><label class="fl">Termina<input class="in" type="time" value={q.b} onInput={(e) => up({ b: e.target.value })} /></label></div>
  </div>; })}
  <button type="button" class="b" onClick={() => set([...v, { wds: [], a: '08:00', b: '10:00' }])}>Outro horário</button>
</div>;
const Grades = ({ v, set, max }) => <div class="col" style="gap: 8px">
  <div class="gr m"><span>Avaliação</span><span>Peso</span><span>Nota</span><span></span></div>
  {v.map((q, k) => { const up = (p) => set(v.map((x, j) => (j === k ? { ...x, ...p } : x))); return <div key={q.id} class="gr"><input class="in" type="text" aria-label="Nome da avaliação" value={q.name} onInput={(e) => up({ name: e.target.value })} /><Num v={BR(q.w)} set={(x) => up({ w: x })} label={'Peso de ' + q.name} /><Num v={BR(q.val)} set={(x) => up({ val: x })} ph="falta" label={'Nota de ' + q.name + ', de 0 a ' + max} /><Bin tap={() => set(v.filter((_, j) => j !== k))} label={'Remover ' + q.name} /></div>; })}
  <button type="button" class="b" onClick={() => set([...v, { id: 'g' + Date.now().toString(36), name: 'P' + (v.length + 1), w: 1, val: null }])}>Outra avaliação</button>
</div>;
// o que ficou digitado e não foi somado com + entra junto ao salvar
const cut = (t) => String(t || '').split(/\s*[;\n]\s*/).map((x) => x.trim()).filter(Boolean).map((x) => [x, 0]);
const Lines = ({ v, set, ph, draft, setDraft }) => { const add = () => { if (cut(draft).length) set([...v, ...cut(draft)]); }; return <div class="col" style="gap: 6px">{v.map((q, k) => <div key={k} class="r" style="gap: 4px"><span style="flex: 1 1 0; min-width: 0; overflow-wrap: anywhere">{q[0]}</span><Bin tap={() => set(v.filter((_, j) => j !== k))} label={'Remover ' + q[0]} /></div>)}<div class="r" style="gap: 8px"><input class="in" type="text" placeholder={ph} aria-label={ph} value={draft || ''} onInput={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><button type="button" class="p" onClick={add} aria-label="Adicionar" style="width: 52px; height: 52px">+</button></div></div>; };

// ida e volta entre o que está guardado e o que o campo mostra
const show = (f, v) => (f.t === 'money' || f.t === 'num' ? BR(v) : f.t === 'date' ? iso(v) : f.t === 'slots' ? pack(v) : f.t === 'multi' || f.t === 'lines' || f.t === 'grades' ? v || [] : v == null ? '' : v);
const pack = (slots) => { const M = new Map(); (slots || []).forEach(([wd, a, dur]) => { const k = a + '.' + dur, q = M.get(k) || { wds: [], a: clock(a), b: clock(Math.min(1439, a + dur)) }; q.wds.push(wd); M.set(k, q); }); return M.size ? [...M.values()] : [{ wds: [], a: '08:00', b: '10:00' }]; };
const read = (f, v) => {
  if (f.t === 'money' || f.t === 'num') { const n = money(v); return n != null && f.int ? Math.round(n) : n; }
  if (f.t === 'date') return fromIso(v);
  if (f.t === 'text') return String(v).trim().replace(/\s+/g, ' ');
  if (f.t === 'slots') return v.filter((q) => q.wds.length && q.a && q.b).flatMap((q) => q.wds.map((d) => [d, mins(q.a), mins(q.b) - mins(q.a)]));
  if (f.t === 'grades') return v.filter((q) => q.name.trim()).map((q) => ({ id: q.id, name: q.name.trim(), w: money(q.w) || 1, val: money(q.val) }));
  return v;
};
const wrong = (f, v, all) => {
  const val = read(f, v);
  if (f.req && (val == null || val === '' || (Array.isArray(val) && !val.length))) return f.need || 'Falta: ' + (f.label || f.k).toLowerCase();
  if ((f.t === 'money' || f.t === 'num') && val != null) { if (f.min != null && val < f.min) return (f.label || '') + ': o mínimo é ' + BR(f.min); if (f.max != null && val > f.max) return (f.label || '') + ': o máximo é ' + BR(f.max); }
  if (f.t === 'slots' && v.some((q) => q.wds.length && q.a >= q.b)) return 'O fim precisa ser depois do começo';
  if (f.t === 'grades' && v.some((q) => money(q.val) != null && (money(q.val) < 0 || money(q.val) > f.max))) return 'As notas vão de 0 a ' + f.max;
  return f.check ? f.check(val, all) : null;
};

export class Form extends Component {
  constructor(p) { super(p); const d = {}; p.f.fields.forEach((f) => { if (f.k) d[f.k] = show(f, (p.f.init || {})[f.k]); }); this.state = { d, tried: false, sure: false }; }
  vis() { return this.props.f.fields.filter((f) => !f.when || f.when(this.state.d)); }
  err() { for (const f of this.vis()) if (f.k) { const e = wrong(f, this.state.d[f.k], this.state.d); if (e) return e; } return null; }
  save = () => { const e = this.err(); if (e) { this.setState({ tried: true }); return; } const out = {}; this.props.f.fields.forEach((f) => { if (f.k) out[f.k] = this.vis().includes(f) ? (f.t === 'lines' ? [...this.state.d[f.k], ...cut(this.state.d[f.k + '~'])] : read(f, this.state.d[f.k])) : null; }); this.props.f.save(out); };
  render({ f, close }, { d, tried, sure }) {
    const set = (k, v) => { const n = { ...d, [k]: v }, h = f.fields.find((x) => x.k === k); this.setState({ d: h && h.also ? { ...n, ...h.also(v, n) } : n }); }, e = this.err();
    return <form class="col" onSubmit={(ev) => { ev.preventDefault(); this.save(); }}>
      <h2 class="h">{f.title}</h2>{f.note ? <p class="m" style="font-size: 15px">{f.note}</p> : null}
      {this.vis().map((x) => { const v = d[x.k], id = 'f-' + x.k;
        if (x.t === 'info') return <p key={x.text} class="m">{typeof x.text === 'function' ? x.text(d) : x.text}</p>;
        const inner = x.t === 'text' ? <input id={id} class="in" type="text" autocomplete="off" autocapitalize={x.caps || 'sentences'} placeholder={x.ph} value={v} onInput={(ev) => set(x.k, ev.target.value)} />
          : x.t === 'money' ? <span class="cur"><span class="mono">R$</span><Num id={id} v={v} set={(q) => set(x.k, q)} ph={x.ph || '0,00'} /></span>
          : x.t === 'num' ? <span class={x.unit ? 'cur end' : ''}><Num id={id} v={v} set={(q) => set(x.k, q)} ph={x.ph} />{x.unit ? <span class="mono">{x.unit}</span> : null}</span>
          : x.t === 'date' ? <input id={id} class="in" type="date" value={v} onInput={(ev) => set(x.k, ev.target.value)} />
          : x.t === 'time' ? <input id={id} class="in" type="time" value={v} onInput={(ev) => set(x.k, ev.target.value)} />
          : x.t === 'pick' ? <div class="ks" role="group" aria-label={x.label}>{(typeof x.of === 'function' ? x.of(d) : x.of).map(([a, t]) => <Chip key={String(a)} t={t} on={v === a} tap={() => set(x.k, v === a && x.none ? '' : a)} />)}</div>
          : x.t === 'multi' && x.of.length === 7 ? <div class="ks" style="flex-wrap: nowrap; gap: 4px" role="group" aria-label={x.label}>{x.of.map(([a, t]) => <button type="button" key={a} class="wd" aria-pressed={v.includes(a)} onClick={() => set(x.k, v.includes(a) ? v.filter((q) => q !== a) : [...v, a])}>{t}</button>)}</div>
          : x.t === 'multi' ? <div class="ks" role="group" aria-label={x.label}>{x.of.map(([a, t]) => <Chip key={String(a)} t={t} on={v.includes(a)} tap={() => set(x.k, v.includes(a) ? v.filter((q) => q !== a) : [...v, a].slice(-(x.most || 99)))} />)}</div>
          : x.t === 'bool' ? <div class="r"><span>{x.label}</span><Chip t={v ? 'Sim' : 'Não'} on={v} tap={() => set(x.k, !v)} label={x.label + ': ' + (v ? 'sim' : 'não')} /></div>
          : x.t === 'slots' ? <Slots v={v} set={(q) => set(x.k, q)} /> : x.t === 'grades' ? <Grades v={v} set={(q) => set(x.k, q)} max={x.max} /> : x.t === 'lines' ? <Lines v={v} set={(q) => this.setState({ d: { ...d, [x.k]: q, [x.k + '~']: '' } })} ph={x.ph} draft={d[x.k + '~']} setDraft={(q) => this.setState({ d: { ...d, [x.k + '~']: q } })} /> : null;
        return x.t === 'bool' ? <F key={x.k}>{inner}{x.hint ? <p class="m" style="margin-top: -8px">{x.hint}</p> : null}</F> : <div key={x.k} class="fl"><label for={id}>{x.label}</label>{inner}{x.hint ? <span class="m">{typeof x.hint === 'function' ? x.hint(d) : x.hint}</span> : null}</div>; })}
      {tried && e ? <p role="alert" style="color: #FF9B8A; font-weight: 500">{e}</p> : null}
      <button type="submit" class="b go" style={`background: ${e ? '#6B757B' : f.tone || WHITE}`}>{f.ok || 'Salvar'}</button>
      {(f.more || []).map((x) => <button type="button" key={x.t} class="b" onClick={x.tap}>{x.t}</button>)}
      {f.del ? <button type="button" class="b" onClick={() => (sure || !f.sure ? f.del() : this.setState({ sure: true }))} style={`background: ${sure ? '#FF9B8A' : 'transparent'}; color: ${sure ? INK : '#FF9B8A'}`}>{sure ? f.sure : f.delT || 'Remover'}</button> : null}
    </form>;
  }
}
export { Chip, plain };
