import { Px, Led, Slide, I, X, Card, Add } from '../parts.jsx';

export const Metas = ({ v }) => <>
<h1 class="h1" style="line-height: 44px; margin-bottom: 14px">Metas</h1>
<div class="cols">
 <div>
  <section class="c" style="gap: 14px">
    <span style="font-size: 15px; color: #A9B3B8">{v.examLabel}</span>
    {v.has ? <Px k="dExam" d={v.dExam} c="#F1F4F3" /> : null}
    <p>{v.examText}</p>{v.has ? null : <button class="b" onClick={v.addExam}>Marcar prova ou entrega</button>}
    {v.load ? <><div role="img" aria-label="Estudo marcado e sugerido nos próximos 14 dias" style="display: grid; grid-template-columns: repeat(14, minmax(0, 1fr)); gap: 4px; height: 122px">{v.load.map((o, k) => <div key={k} style="display: flex; flex-direction: column; justify-content: flex-end; align-items: center"><span style={`width: 9px; height: 9px; border-radius: 5px; margin-bottom: 5px; background: ${o.dot}`}></span><span style={`width: 100%; height: ${o.b}; background: repeating-linear-gradient(0deg, #2A8C79 0 5px, #161A1D 5px 7px)`}></span><span style={`width: 100%; height: ${o.a}; background: repeating-linear-gradient(0deg, #4DE3C1 0 5px, #161A1D 5px 7px)`}></span><span style="width: 100%; height: 2px; background: #4A545A"></span><span class="mono" style={`margin-top: 5px; font-size: 13px; line-height: 1.2; text-align: center; color: ${o.fg}`}>{o.wd}<span style="display: block">{o.n}</span></span></div>)}</div>
    <p class="m">Verde claro: estudo já marcado. Verde escuro: sugerido. Ponto branco: prova ou entrega.</p></> : null}
  </section>
  <Card t="Minhas metas" side={<Add t="Guardar dinheiro" tap={v.addSave} />} g={0} late>
    {v.mine.map((g, k) => <div key={k} style={`padding: 12px 0; border-bottom: 1px solid ${g.line}; display: flex; align-items: center; gap: 8px`}><div class="gw col" style="gap: 6px"><div class="r" onClick={g.edit} style="flex-wrap: wrap; gap: 0 10px"><span style="font-weight: 500">{g.name}</span><span class="m" style="font-size: 15px">{g.text}</span></div><Led w={g.w} c={g.bg} />{g.note ? <span class="m">{g.note}</span> : null}</div>{g.save ? <button class="k soft" onClick={g.save} aria-label={g.saveAria}>+50</button> : null}<button class="bin" onClick={g.drop} aria-label={g.dropAria} style="margin-right: -12px"><I d={X} s={18} c="#A9B3B8" w={2.2} /></button></div>)}
    {!v.mine.length ? <p class="m" style="padding: 8px 0 4px">Aceite uma sugestão ou escreva a sua em “Peça uma meta”.</p> : null}
  </Card>
  <Card t="Hábitos da semana" side={<Add t="Adicionar" tap={v.addHabit} />} g={6} late>
    {v.habits.length ? <div class="hb m"><span></span>{v.days.map((d, k) => <span key={k} style={`text-align: center; color: ${d.fg}`}>{d.t}</span>)}</div> : null}
    {v.habits.map((h) => <div key={h.name} class="hb"><button class="col" onClick={h.edit} aria-label={'Editar ' + h.name} style="font-size: 15px; min-height: 44px; justify-content: center; line-height: 1.25"><span>{h.name}</span>{h.sub ? <span class="m">{h.sub}</span> : null}</button>{h.dots.map((o, k) => <button key={k} onClick={o.tap} disabled={o.off} aria-label={o.aria} aria-pressed={o.on} style="height: 44px; display: flex; align-items: center; justify-content: center"><span style={`width: 20px; height: 20px; border-radius: 4px; background: ${o.bg}`}></span></button>)}</div>)}
    {v.sugH ? <><p class="m">Toque para começar com um destes:</p><div class="ks">{v.sugH.map((q) => <Add key={q.t} t={q.t} tap={q.tap} />)}</div></> : null}
  </Card>
 </div>
 <div>
  <div class="r" style="align-items: baseline; padding-top: 10px"><h2 class="t">Sugeridas para você</h2><span class="m">{v.sugN}</span></div>
  {v.sugs.map((g) => <section key={g.id} class="c" style="gap: 10px">
    <h3 style="margin: 0"><button onClick={g.flip} aria-expanded={g.exp} style="width: 100%; min-height: 44px; margin: -8px 0; font-size: 18px; font-weight: 600; line-height: 1.25; display: flex; align-items: center; gap: 10px"><span style={`flex: none; width: 12px; height: 12px; border-radius: 3px; background: ${g.bg}`}></span><span class="gw">{g.title}</span><I d={g.arrow} s={20} c="#A9B3B8" w={2.2} /></button></h3>
    {g.isOpen ? <><p style="font-size: 15px">{g.why}</p>
    {g.lines.map((l, k) => <div key={k} style="display: grid; grid-template-columns: 116px minmax(0, 1fr) auto; gap: 10px; font-size: 15px; padding: 7px 10px; border-radius: 8px; background: #262C30"><span class="mono" style="font-size: 14px; line-height: 1.45">{l.when}</span><span>{l.what}</span><span style="color: #C9D1D5">{l.dur}</span></div>)}
    {g.sl ? <div><div class="r" style="align-items: baseline"><span style="font-size: 15px; color: #A9B3B8">{g.knob}</span><span class="mono" style="font-size: 18px; font-weight: 600">{g.val}</span></div><Slide q={g.sl} /></div> : null}
    <div style="display: flex; gap: 8px"><button class="b" onClick={g.accept} style={`flex: 1 1 0; background: ${g.bg}; color: ${g.fg}`}>{g.habit ? 'Criar hábito' : 'Aceitar meta'}</button><button onClick={g.skip} style="min-height: 48px; padding: 0 14px; color: #A9B3B8; font-weight: 500">Dispensar</button></div></> : null}
  </section>)}
  {!v.sugs.length ? <section style="border: 1.5px dashed #6B757B; border-radius: 14px; padding: 16px" class="col"><p>{v.again ? 'Você já viu todas as sugestões de agora.' : 'Conforme você anota matérias, provas, gastos e treinos, eu sugiro metas aqui.'}</p>{v.again ? <button class="b" onClick={v.again} style="margin-top: 12px">Analisar de novo</button> : null}</section> : null}
  <section class="c" style="gap: 10px">
    <label for="pedido" class="t">Peça uma meta</label>
    <input id="pedido" class="in" type="text" autocomplete="off" placeholder={v.samples[0].t} value={v.ask} onInput={(e) => v.setAsk(e.target.value)} style="background: #0D1012" />
    {!v.ask ? v.samples.map((x) => <button key={x.t} onClick={x.tap} style="min-height: 44px; padding: 0 14px; border-radius: 10px; background: #262C30">{x.t}</button>) : null}
    {v.ans ? <><p style="font-weight: 600; font-size: 17px">{v.ans.title}</p><p style="font-size: 15px">{v.ans.why}</p>{v.ans.ok ? <button class="b wh" onClick={v.ans.ok}>Criar meta</button> : null}</> : null}
  </section>
 </div>
</div>
</>;
