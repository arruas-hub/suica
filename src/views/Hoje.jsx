import { Px, Led, Slide, Rows, Big, Line, I, X, Card } from '../parts.jsx';

export const Hoje = ({ v }) => <>
<div class="r" style="margin-bottom: 10px">
  <h1 class="h1" style={v.title.length > 20 ? 'font-size: 21px' : null}>{v.title}</h1>
  <span style="display: flex; align-items: center; gap: 2px">
  {v.hBack ? <button class="k wh" onClick={v.hBack} aria-label="Voltar para agora">Agora</button> : null}
  {v.hNow ? <><button class="ib" onClick={v.toggleHide} aria-label={v.hideLabel}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F1F4F3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>
  <button class="ib" onClick={v.openSafe} aria-label="Ajustes, senha e cópia dos dados"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F1F4F3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5"></path><circle cx="15" cy="7" r="2"></circle><circle cx="9" cy="12" r="2"></circle><circle cx="13" cy="17" r="2"></circle></svg></button></> : null}
  </span>
</div>
<div class="cols">
 <div class="wide">
  <section class="col" style="gap: 10px">
    <div class="scr" data-range="dia" role="slider" tabindex="0" aria-label="Horário do dia, arraste para ver" aria-valuemin={v.A} aria-valuemax={v.Z - 10} aria-valuenow={v.sDia.v} aria-valuetext={v.sDia.text}>
      <Px k="dNow" d={v.dNow} c="#F1F4F3" off="#1B2023" hide />
      <svg viewBox={`0 0 ${v.cols} 5`} aria-hidden="true" fill="none" stroke-linecap="square" stroke-width="0.74" style="margin-top: -0.5px">{v.strip.map((p, k) => <path key={k} d={p.d} stroke={p.c} opacity={p.o}></path>)}</svg>
    </div>
    <div class="mono hrs" aria-hidden="true" style={`grid-template-columns: repeat(${v.marks.length + 1}, minmax(0, 1fr))`}><i></i>{v.marks.map((t) => <span key={t}>{t}</span>)}</div>
    <div class="r" data-hero style="min-height: 62px; margin-top: 4px"><p aria-live="polite" style="font-size: 20px; font-weight: 600; line-height: 1.2">{v.hTitle}<span style="display: block; font-size: 16px; font-weight: 400; color: #A9B3B8; margin-top: 3px">{v.hSub}</span></p>{v.hAct ? <button class="b" onClick={v.hAct} style={`flex: none; background: ${v.hBg}; color: ${v.hFg}`}>{v.hActT}</button> : null}</div>
  </section>
  {v.setup ? <Card t="Falta cadastrar" side={<span class="r" style="gap: 0"><span class="m">{v.setupN}</span><button class="ib" onClick={v.hideSetup} aria-label="Esconder esta lista" style="margin-right: -14px"><I d={X} s={18} c="#A9B3B8" /></button></span>} g={0}>{v.setup.map((q) => <button key={q.t} class="ln" onClick={q.tap} style={`border-color: ${q.line}; min-height: 50px`}><span class="ck" style={`border-color: ${q.bd}; background: ${q.bg}`}></span><span class="gw" style={q.ok ? 'color: #A9B3B8' : 'font-weight: 500'}>{q.t}</span></button>)}</Card> : null}
  {v.gap ? <section class="c" style="padding: 12px 16px"><div class="r"><h2 class="t">{v.gap.t}</h2><button class="k" onClick={v.gap.tap} style="flex: none; background: #FFD23F; color: #0D1012">Anotar</button></div></section> : null}
  {v.ckAsk ? <section class="c" style="gap: 4px">
    <div class="r"><h2 class="t">Como você acordou?</h2><button class="k wh" onClick={v.ckOk}>Pronto</button></div>
    {v.ckSl.map((q) => <div key={q.key} style="display: grid; grid-template-columns: 64px minmax(0, 1fr) 62px; gap: 12px; align-items: center"><span class="m" style="font-size: 15px">{q.label}</span><Slide q={q} /><span style="text-align: right; font-weight: 600">{q.text}</span></div>)}
  </section> : <section class="c">
    <div class="r"><p><strong style="font-weight: 600">{v.ckTitle}</strong> {v.ckText}</p><button onClick={v.ckEdit} class="lk" style="text-decoration: none">Mudar</button></div>
    {v.ckEase ? <button class="b wh" onClick={v.ckEase}>Aliviar meu dia</button> : null}
  </section>}
  <div class="four">{v.four.map((q) => <button key={q.t} onClick={q.tap} aria-label={q.aria}>{q.t}<b class="mono">{q.v}</b><Led w={q.w} c={q.c} /></button>)}</div>
  {v.showPlano ? <Big t={v.wpTitle} s={v.wpSub} tap={v.goPlano} /> : null}
  {v.showMetas ? <Big t={v.bannerTitle} s={v.bannerSub} tap={v.goMetas} dark /> : null}
 </div>
 <div>
  {v.grades.map((g) => <Big key={g.t} t={g.t} s="Toque para colocar e refazer a média" tap={g.tap} />)}
  <section>
    <div class="r" style="flex-wrap: wrap; align-items: baseline; gap: 2px 12px; margin: 6px 0 10px"><h2 class="t">Seu dia</h2><span class="m">{v.daySum}</span></div>
    {v.empty ? <p class="none">Nada marcado hoje. Toque no + e escreva do seu jeito.</p> : <Rows l={v.rows} />}
    {v.tipSw ? <p class="m" style="margin-top: 8px">Deslize para a direita para concluir ou para a esquerda para adiar.</p> : null}
  </section>
  {v.docs.length ? <Card t="Prazos chegando" g={0}>{v.docs.map((d) => <Line key={d.name} t={d.name} s={d.when} tap={d.tap} line={d.line} />)}</Card> : null}
  {v.rescue ? <button class="lk mid" onClick={v.rescue}>Não vou dar conta de hoje, reorganizar</button> : null}
  {v.backup ? <section class="c"><p>{v.backup.t}</p><button class="b" onClick={v.backup.tap}>Guardar cópia agora</button></section> : null}
 </div>
</div>
</>;
