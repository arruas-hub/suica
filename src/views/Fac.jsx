import { Px, Led, Rows, Line, I, Card, Add, Check, Keys, Weekly } from '../parts.jsx';
const ADD = 'width: 44px; height: 44px; border-radius: 10px; background: #161A1D; display: flex; align-items: center; justify-content: center';

export const Agenda = ({ v }) => <>
<div class="r" style="margin-bottom: 12px">
  <h2 class="t">{v.weekLabel}</h2>
  <div style="display: flex; gap: 6px">{v.today ? <button class="k" onClick={v.today} style="background: #161A1D">Hoje</button> : null}
    <button onClick={v.prevWeek} aria-label="Semana anterior" style={ADD}><I d="M15 5l-7 7 7 7" s={20} w={2.2} /></button><button onClick={v.nextWeek} aria-label="Próxima semana" style={ADD}><I d="M9 5l7 7-7 7" s={20} w={2.2} /></button></div>
</div>
<div class="cols">
 <div class="wide">
  <section style="background: #161A1D; border-radius: 14px; padding: 10px 10px 16px 8px; display: grid; grid-template-columns: 26px repeat(7, minmax(0, 1fr)); gap: 3px">
    <span></span>
    {v.cols.map((c) => <button key={c.day} onClick={c.pick} aria-label={c.aria} aria-pressed={c.on} style={`height: 52px; border-radius: 8px; background: ${c.bg}; color: ${c.fg}; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.2`}><span style="font-size: 13px">{c.wd}</span><span class="mono" style="font-size: 16px; font-weight: 600">{c.n}</span></button>)}
    <div class="week mono" style="position: relative; font-size: 13px; color: #A9B3B8">{v.hours.map((h) => <span key={h.t} style={`position: absolute; right: 4px; top: ${h.y}; transform: translateY(-50%)`}>{h.t}</span>)}</div>
    {v.cols.map((c) => <div key={'w' + c.day} class="week" data-day={c.day} style={`position: relative; border-radius: 6px; background-color: ${c.tint}; background-image: ${c.off ? 'repeating-linear-gradient(135deg, #20262A 0 4px, transparent 4px 10px)' : 'linear-gradient(#2B3136 1px, transparent 1px)'}; background-size: ${c.off ? 'auto' : '100% ' + v.gridH}`}>
        {c.blocks.map((b, k) => <button key={k} data-move={b.move} onClick={b.tap} aria-label={b.aria} style={`position: absolute; left: 1px; right: 1px; top: ${b.y}; height: ${b.h}; box-sizing: border-box; border-radius: 6px; padding: 4px; background: ${b.bg}; color: ${b.fg}; font-size: 13px; font-weight: 600; line-height: 1.15; overflow: hidden; display: flex; align-items: flex-start`}><span class="sm">{b.short}</span><span class="lg">{b.title}</span></button>)}
        {c.now ? <span style={`position: absolute; left: 0; right: 0; top: ${c.now}; height: 2px; background: #FFFFFF; pointer-events: none`}></span> : null}
      </div>)}
  </section>
  <div class="late col" style="gap: 6px">{v.tipMv ? <p class="m">Segure um estudo, treino ou compromisso e arraste para mudar o horário.</p> : null}<Keys l={v.kinds} /></div>
 </div>
 <div>
  <section class="col" style="gap: 8px; padding-top: 8px">
    <div class="r"><h2 class="t">{v.dayTitle}</h2><Add t="Marcar" tap={v.addHere} /></div>
    {v.hol ? <p class="none r"><span>{v.hol}</span><button class="lk" onClick={v.holTap}>Vai ter aula</button></p> : null}
    {v.dayEmpty ? <p class="none">Dia livre.</p> : <Rows l={v.rows} />}
    {v.noClass ? <button class="lk" onClick={v.noClass} style="align-self: flex-start">Não vai ter aula nesse dia</button> : null}
  </section>
  <Card t="Matérias" side={<Add t="Adicionar" tap={v.addSub} />} g={0} late>{v.subs.map((u) => <Line key={u.name} t={u.name} s={u.sub} tap={u.tap} />)}<Line t="Datas do semestre" s={v.termT} tap={v.openTerm} line="transparent" /></Card>
  {v.routines.length ? <Card t="Toda semana" g={0} late>{v.routines.map((u) => <Line key={u.name} t={u.name} s={u.sub} tap={u.tap} />)}</Card> : null}
  <Card t="Prazos e documentos" side={<Add t="Adicionar" tap={v.addDoc} />} g={0} late>{v.docs.length ? v.docs.map((d) => <Line key={d.name} t={d.name} s={d.when} tap={d.tap} line={d.line} />) : <p class="m" style="padding: 8px 0 4px">Rematrícula, passe estudantil, CNH: anote e eu lembro no Hoje quando estiver perto.</p>}</Card>
 </div>
</div>
</>;

export const Estudo = ({ v }) => <div class="cols">
 <div>
  <section class="c" style="gap: 14px">
    <div class="r"><h2 class="t">Foco</h2><div style="display: flex; gap: 6px">{v.lens.map((l) => <button key={l.t} class="k" onClick={l.tap} aria-pressed={l.on} style={`background: ${l.bg}; color: ${l.fg}`}>{l.t}</button>)}</div></div>
    <Px k="dTimer" d={v.dTimer} c="#4DE3C1" role="timer" />
    {v.focusFor ? <p>{v.focusFor}</p> : v.noSubs ? <p class="m">Sem matéria cadastrada, o tempo conta como estudo geral.</p> : <div class="g2">{v.chips.map((u) => <button key={u.name} class="k" onClick={u.pick} aria-pressed={u.on} style={`background: ${u.bg}; color: ${u.fg}; font-weight: 500; font-size: 16px`}>{u.name}</button>)}</div>}
    <div style="display: flex; gap: 8px"><button class="b" onClick={v.playTimer} style="flex: 1 1 0; min-height: 52px; background: #4DE3C1; color: #0D1012; font-size: 17px">{v.playLabel}</button>{v.started ? <button class="b" onClick={v.stopTimer}>Encerrar e salvar</button> : null}</div>
    {v.openFull ? <button class="lk mid" onClick={v.openFull}>Voltar para a tela cheia</button> : null}
  </section>
  <Card t={v.exam ? v.exam.title : 'Próxima prova'} side={v.exam ? <button class="k soft mono" onClick={v.exam.edit} aria-label={'Editar ' + v.exam.title} style="color: #7FA0FF">{v.exam.days}</button> : null} g={4}>
    {v.tabs ? <div class="ks" style="padding: 4px 0 6px">{v.tabs.map((t, k) => <button key={k} class="k" onClick={t.tap} aria-pressed={t.on} aria-label={t.aria} style={`background: ${t.bg}; color: ${t.fg}`}>{t.t}</button>)}</div> : null}
    <p class="m" style="font-size: 15px">{v.exam ? v.exam.note : 'Marque a data e o que cai, e eu divido o estudo até lá.'}</p>
    {v.exam && v.exam.has ? <><div style="margin: 8px 0 4px"><Led w={v.exam.w} c="#4DE3C1" /></div>{v.exam.topics.map((t, k) => <button key={k} onClick={t.tap} aria-pressed={t.on} class="tk"><Check q={t} /><span style={`color: ${t.fg}`}>{t.t}</span></button>)}</> : null}
    <div class="ks" style="margin-top: 8px">{v.exam && !v.exam.has ? <Add t="Dizer o que cai" tap={v.exam.edit} /> : null}<Add t={v.exam ? 'Outra prova ou entrega' : 'Marcar prova'} tap={v.addExam} /></div>
  </Card>
 </div>
 <div>
  <section class="c" style="gap: 0; padding-bottom: 4px">
    <div class="r"><h2 class="t">Notas e faltas</h2><Add t="Adicionar" tap={v.addSub} /></div>
    <button class="m" onClick={v.openTerm} style="font-size: 15px; min-height: 44px">{v.ruleT}</button>
    {v.waiting.map((w) => <button key={w.t} class="b" onClick={w.tap} style="background: #F1F4F3; color: #0D1012; margin-bottom: 8px">{w.t}</button>)}
    {v.subs.map((u) => <div key={u.name} class="col" style={`padding: 12px 0; border-bottom: 1px solid ${u.line}; gap: 6px`}>
        <button class="r" onClick={u.edit} aria-label={'Editar ' + u.name} style="min-height: 36px"><span style="font-weight: 600">{u.name}</span><span class="m">{u.time} em 7 dias</span></button>
        <div style="display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 8px; align-items: stretch">
          <button class="box2" onClick={u.grades} aria-label={'Notas de ' + u.name}><span class="col"><span class="m">{u.avgT}</span><b class="mono">{u.avg}</b></span><span class="col"><span class="m">{u.needT}</span><b class="mono" style={`color: ${u.needFg}`}>{u.need}</b></span></button>
          <button class="box2" onClick={u.miss} aria-label={u.missAria} style="flex-direction: column; gap: 5px; justify-content: center"><span class="r" style="width: 100%; font-size: 14px; gap: 6px"><span>{u.missText}</span><span style="font-weight: 600">+1</span></span><span style="display: flex; gap: 3px; width: 100%">{u.cells.map((q, k) => <span key={k} style={`flex: 1 1 0; height: 6px; background: ${q.bg}`}></span>)}</span></button>
        </div>
      </div>)}
    {v.noSubs ? <p class="none" style="background: none; padding: 8px 0 14px">Cadastre suas matérias para eu acompanhar média, faltas e tempo de estudo.</p> : null}
  </section>
  <Card t={v.mapT}>
    <div role="img" aria-label="Mapa com dias estudados e provas" style="display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, auto); grid-auto-columns: minmax(0, 1fr); gap: 3px">{v.map.map((m, k) => <span key={k} style={`aspect-ratio: 1; border-radius: 2px; background: ${m.bg}`}></span>)}</div>
    <p class="m">{v.mapNote} Em azul, provas e entregas. Cada coluna é uma semana.</p>
  </Card>
 </div>
</div>;

export const Curso = ({ v }) => <div class="cols">
 <div>
  {v.set ? <section class="c">
    <span style="font-size: 15px; color: #A9B3B8">Do curso concluído</span>
    <Px k="dCurso" d={v.dCurso} c="#7FA0FF" />
    <div class="ks" style="flex-wrap: nowrap; gap: 4px" role="img" aria-label={v.semsAria}>{v.sems.map((q, k) => <span key={k} class="mono" style={`flex: 1 1 0; min-width: 0; height: 30px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600; background: ${q.bg}; color: ${q.fg}`}>{q.t}</span>)}</div>
    <p>{v.semText}</p><button class="lk" onClick={v.openTerm} style="align-self: flex-start">Mudar</button>
  </section> : <Card t="Seu curso"><p>Diga em que semestre você está e quantos o curso tem. Eu mostro quanto já foi e quando você se forma.</p><button class="b wh" onClick={v.openTerm}>Preencher</button></Card>}
  <Card t="O que este semestre destrava" g={0}>{v.frees.length ? v.frees.map((f) => <button key={f.name} class="ln" onClick={f.tap} style={`border-color: ${f.line}`}><span class="gw col"><span style="font-weight: 500">{f.name}</span><span class="m">{f.t}</span></span><span style="flex: none; text-align: right; font-size: 14px; color: #A9B3B8">{f.nt}<span class="mono" style={`display: block; font-size: 18px; font-weight: 600; line-height: 1.2; color: ${f.fg}`}>{f.need}</span></span></button>) : <p class="m" style="padding-top: 8px">Aparece aqui quando você cadastrar as matérias.</p>}</Card>
 </div>
 <div>
  {v.hc ? <Card t="Horas complementares" side={<button class="mono" onClick={v.openHc} aria-label="Mudar o total de horas" style="font-weight: 600; min-height: 44px; white-space: nowrap">{v.hcSum}</button>} note={v.hcNote}>
    {v.hcs.map((h) => <div key={h.name} style="display: flex; align-items: center; gap: 10px"><button class="gw col" onClick={h.edit} aria-label={'Editar ' + h.name} style="gap: 6px"><span class="r" style="align-items: baseline"><span>{h.name}</span><span class="m" style={`color: ${h.fg}`}>{h.t}</span></span><Led w={h.w} c="#7FA0FF" /></button><button class="p" onClick={h.add} aria-label={h.aria} style="width: 52px; font-size: 15px; font-weight: 600">+2h</button></div>)}
    <button class="b" onClick={v.addCat}>Outro tipo de atividade</button>
  </Card> : <Card t="Horas complementares"><p>Diga quantas horas o curso pede e eu somo por tipo, com o limite de cada um.</p><button class="b" onClick={v.openHc}>Começar a contar</button></Card>}
  <Card t="TCC e etapas" side={<Add t="Adicionar" tap={v.addStep} />} g={4}>
    {v.steps.map((t, k) => <div key={k} class="r" style="gap: 4px"><button class="tk gw" onClick={t.tap} aria-pressed={t.on}><Check q={t} /><span style={`color: ${t.fg}`}>{t.t}</span></button><button class="m" onClick={t.edit} aria-label={'Editar ' + t.t} style="min-height: 44px; min-width: 60px; text-align: right">{t.when || 'Editar'}</button></div>)}
    {v.tcc ? <><p class="m">TCC, estágio, intercâmbio: marque as etapas e vá riscando.</p><button class="b" onClick={v.tcc}>Criar etapas do TCC</button></> : null}
  </Card>
 </div>
</div>;

export const Plano = ({ v }) => <>
<div class="head" style="flex-wrap: nowrap"><h1>{v.title}</h1><button class="k" onClick={v.back} style="background: #161A1D">Voltar</button></div>
<div class="cols">
 <div class="wide">
  <section class="c"><Weekly l={v.wpDays} label={v.aria} hours={v.hours} /><Keys l={v.kinds} /></section>
  <Card t={v.listT} g={2}>{v.list.map((x, k) => <button key={k} class="ln" onClick={x.tap} aria-pressed={x.on} style={`border-color: ${x.line}`}><Check q={x} /><span class="gw col"><span style="font-weight: 500">{x.title}</span><span class="m">{x.why}</span></span><span class="mono" style="flex: none; font-size: 14px; text-align: right">{x.when}<span style="display: block; color: #A9B3B8">{x.dur}</span></span></button>)}{v.none ? <p class="m">Nada marcado para essa semana.</p> : null}</Card>
 </div>
 <div>
  <Card t="O que eu ajustei">
    {v.why.map((w) => <p key={w.t} style="display: grid; grid-template-columns: 12px minmax(0, 1fr); gap: 10px"><span style={`width: 12px; height: 12px; margin-top: 5px; border-radius: 3px; background: ${w.bg}`}></span><span>{w.t}</span></p>)}
    {v.open ? <button class="b wh" onClick={v.ok} style="min-height: 52px; font-size: 17px">{v.btn}</button> : null}{v.done ? <button class="b" onClick={v.see}>Ver na grade</button> : null}
  </Card>
 </div>
</div>
</>;
