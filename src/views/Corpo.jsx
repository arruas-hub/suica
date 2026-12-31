import { Px, Led, Line, I, X, Card, Add, Bars, Check } from '../parts.jsx';
const Step = ({ less, more, v, a, b, tap }) => <span class="stp" style="gap: 6px"><button class="p" onClick={less} aria-label={a}>−</button><button class="mono" onClick={tap} style="min-width: 74px; min-height: 44px; text-align: center; font-weight: 600">{v}</button><button class="p" onClick={more} aria-label={b}>+</button></span>;

export const Treino = ({ v }) => (v.none ? <div class="cols"><div class="wide"><Card t="Monte seu treino"><p>Diga seu objetivo, os dias e onde você treina. Eu monto a semana, encaixo nos horários livres da faculdade e subo a carga conforme você evolui.</p><button class="b" onClick={v.openPf} style="min-height: 52px; background: #FF7AD9; color: #0D1012; font-size: 17px">Começar</button></Card></div><div></div></div> : <div class="cols">
 <div class="wide">
  <section class="c">
    <div class="day7">{v.gDays.map((d) => <button key={d.n} onClick={d.tap} aria-pressed={d.on} aria-label={d.aria} style={`height: 64px; border-radius: 10px; background: ${d.bg}; color: ${d.fg}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; line-height: 1.2`}><span style="font-size: 13px">{d.wd}</span><span class="mono" style="font-size: 16px; font-weight: 600">{d.n}</span><span style={`width: 16px; height: 6px; margin-top: 4px; border-radius: 3px; box-sizing: border-box; border: 1.5px solid ${d.bd}; background: ${d.dot}`}></span></button>)}</div>
    <div class="r"><button class="gw" onClick={v.rename || v.when} disabled={!v.rename} aria-label={v.rename ? 'Trocar o nome de ' + v.gTitle : v.gTitle}><h2 class="t" style="font-size: 22px">{v.gTitle}</h2></button>{v.gLite ? <button class="k soft" onClick={v.gLite}>{v.gLiteT}</button> : null}</div>
    {v.when ? <button class="m r" onClick={v.when} style="font-size: 15px; min-height: 44px; margin: -10px 0 -4px; justify-content: flex-start; gap: 8px"><span>{v.gSub}</span><span class="lk" style="min-height: 0">mudar</span></button> : <p class="m" style="font-size: 15px; margin-top: -8px">{v.gSub}</p>}
    {v.gStart ? <button class="b" onClick={v.gStart} style="min-height: 52px; background: #FF7AD9; color: #0D1012; font-size: 17px">{v.gStartT}</button> : null}
    {v.gFull ? <button class="b" onClick={v.gFull}>Voltar para a tela cheia</button> : null}
    {v.gRest ? <p>{v.gRest}</p> : null}{v.gExtra ? <button class="b" onClick={v.gExtra}>{v.gExtraT}</button> : null}
  </section>
  {v.gHas ? <section class="c" style="gap: 0; padding: 4px 16px 8px">
    {v.exs.map((x) => <div key={x.name} style={`border-bottom: 1px solid ${x.line}`}>
      <button onClick={x.flip} disabled={x.done} aria-expanded={x.exp} style="width: 100%; min-height: 62px; display: flex; align-items: center; gap: 12px"><span class="gw col"><span style="font-weight: 600">{x.name}</span><span class="m">{x.sub}</span></span><span class="mono" style={`font-size: 15px; font-weight: 600; color: ${x.cf}`}>{x.count}</span>{x.done ? null : <I d={x.arrow} s={20} c="#A9B3B8" w={2.2} />}</button>
      {x.isOpen ? <div class="col" style="gap: 10px; padding-bottom: 14px">
        <p style="font-size: 15px">{x.tip}</p>
        {x.live ? <><div class="set m"><span></span><span style="text-align: center">Peso (kg)</span><span style="text-align: center">Repetições</span><span></span></div>
        {x.rows.map((q) => <div key={q.n} class="set"><span class="mono" style="color: #A9B3B8">{q.n}</span><span class="stp"><button class="p" onClick={q.kgLess} aria-label="Menos peso">−</button><span class="mono" style="font-weight: 600">{q.kg}</span><button class="p" onClick={q.kgMore} aria-label="Mais peso">+</button></span><span class="stp"><button class="p" onClick={q.rLess} aria-label="Menos repetições">−</button><span class="mono" style="font-weight: 600">{q.reps}</span><button class="p" onClick={q.rMore} aria-label="Mais repetições">+</button></span><button onClick={q.ok} aria-pressed={q.on} aria-label={q.aria} style={`width: 44px; height: 44px; border-radius: 10px; box-sizing: border-box; border: 2px solid ${q.bd}; background: ${q.bg}; display: flex; align-items: center; justify-content: center`}><I d="M5 12.500l4.500 4.500L19 7.500" s={22} w={3} c={q.tick} /></button></div>)}</> : null}
        <div class="ks">{x.swap ? <Add t={'Trocar por outro de ' + x.mus} tap={x.swap} /> : null}{x.edit ? <Add t="Editar" tap={x.edit} /> : null}{x.up ? <Add t="Subir" tap={x.up} /> : null}</div>
      </div> : null}
    </div>)}
    {v.gCardio ? <p style="padding: 16px 0 10px">{v.gCardio}</p> : null}{v.addEx ? <button class="b" onClick={v.addEx} style="margin: 10px 0 8px">Adicionar exercício</button> : null}
  </section> : null}
 </div>
 <div>
  <Card t={v.pfTitle}><p>{v.pfText}</p><button class="b" onClick={v.openPf}>Mudar objetivo e rotina</button></Card>
  <Card t="Séries por músculo na semana" note="A linha marca 10, a referência para ganhar músculo." g={9}>
    {v.muscles.map((u) => <div key={u.name} class="mu"><span>{u.name}</span><span style="position: relative"><Led w={u.w} c={u.bg} /><span style="position: absolute; left: 50%; top: -3px; bottom: -3px; width: 2px; background: #FFFFFF"></span></span><span class="mono" style="text-align: right; font-weight: 600">{u.n}</span></div>)}
    {v.muNote ? <p class="m">{v.muNote}</p> : null}
  </Card>
 </div>
</div>);

export const Comida = ({ v }) => <div class="cols">
 <div>
  <section class="c">
    <div class="r" style="font-size: 15px; color: #A9B3B8"><span>Proteína hoje</span><span>{v.goalT}</span></div>
    <Px k="dProtBig" d={v.dProt} c="#FF7AD9" /><Led w={v.w} c="#FF7AD9" />
    <p class="m">{v.why}</p>{v.weigh ? <button class="b" onClick={v.weigh}>Anotar meu peso</button> : null}
    <div class="g2">{v.foods.map((f) => <span key={f.name} style="display: flex; min-width: 0"><button class="k r soft gw" onClick={f.tap} aria-label={f.aria} style="gap: 6px; font-weight: 500"><span>{f.name}</span><span class="mono" style="color: #C9D1D5">{f.g}</span></button>{f.del ? <button class="bin" onClick={f.del} aria-label={'Tirar ' + f.name + ' da lista'} style="margin: 0 -6px 0 0"><I d={X} s={16} c="#A9B3B8" /></button> : null}</span>)}<button class="k" onClick={v.addFood} style="border: 1.5px dashed #6B757B; font-weight: 500">Outra comida</button></div>
    {v.ate.length ? <div class="col"><span class="m">Você comeu hoje</span>{v.ate.map((f, k) => <div key={k} class="r" style="gap: 4px"><span class="gw">{f.t}</span><span class="mono m">{f.g}</span><button class="bin" onClick={f.del} aria-label={f.aria}><I d={X} s={16} c="#A9B3B8" /></button></div>)}</div> : null}
  </section>
  <Card t="Refeições da semana" side={<Add t="Sortear" tap={v.mix} />} note="Toque em uma refeição para trocar." g={8}>
    {v.meals.map((d) => <div key={d.t} style="display: grid; grid-template-columns: 38px 92px minmax(0, 1fr); gap: 6px; align-items: center"><span style={`font-size: 15px; color: ${d.fg}`}>{d.t}</span><button class="k soft" onClick={d.lTap} aria-label={d.lAria} style="padding: 0 8px; font-weight: 500">{d.lunch}</button><button class="k soft" onClick={d.dTap} aria-label={d.dAria} style="padding: 4px 10px; font-weight: 500; line-height: 1.2">{d.dinner}</button></div>)}
  </Card>
 </div>
 <div>
  <Card t="Lista de compras" side={<span class="mono" style="font-weight: 600">{v.shopSum}</span>} note="Vem das refeições da semana. Preços estimados." g={2}>
    {v.shop.map((x) => <button key={x.name} class="tk" onClick={x.tap} aria-pressed={x.on} style="min-height: 46px"><Check q={x} /><span class="gw" style={`text-decoration: ${x.deco}; color: ${x.fg}`}>{x.name}</span><span class="m">{x.qty}</span><span class="mono" style="min-width: 52px; text-align: right">{x.cost}</span></button>)}
    <button class="b" onClick={v.shopTap} style={`margin-top: 10px; background: ${v.shopBg}; color: ${v.shopFg}`}>{v.shopBtn}</button>
    <p class="m" style="margin-top: 6px">{v.shopNote}</p>
  </Card>
 </div>
</div>;

export const Evolucao = ({ v }) => <div class="cols">
 <div>
  <section class="c">
    <div class="r"><h2 class="t">Peso</h2>{v.kg ? <Step less={v.wLess} more={v.wMore} v={v.kg} tap={v.addW} a="Menos 100 gramas" b="Mais 100 gramas" /> : null}</div>
    {v.chart ? <><div style="position: relative; height: 130px"><svg width="100%" height="130" viewBox="0 0 300 130" preserveAspectRatio="none" role="img" aria-label="Linha do seu peso" style="display: block"><path d={v.wAim || 'M0 0'} stroke="#6B757B" stroke-width="2" stroke-dasharray="4 6" fill="none" vector-effect="non-scaling-stroke"></path><path d={v.wPath} stroke="#FF7AD9" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none" vector-effect="non-scaling-stroke"></path></svg>{v.aimT ? <span class="m" style={`position: absolute; left: 0; top: ${v.wAimY}`}>meta {v.aimT}</span> : null}</div>
    <div class="r mono" style="font-size: 13px; color: #A9B3B8"><span>{v.from}</span><span>{v.to}</span></div></> : null}
    <p>{v.text}</p>{!v.kg ? <button class="b" onClick={v.addW} style="background: #FF7AD9; color: #0D1012">Anotar meu peso</button> : null}
    {v.kg ? <div class="r"><span class="m" style="font-size: 15px">Peso que você quer</span>{v.aimT ? <Step less={v.aimLess} more={v.aimMore} v={v.aimT} tap={v.setAim} a="Diminuir a meta de peso" b="Aumentar a meta de peso" /> : <Add t="Definir" tap={v.setAim} />}</div> : null}
  </section>
  <Card t="Medidas" side={<Add t="Outra" tap={v.addM} />}>
    {v.meas.map((q) => <div key={q.name} class="r"><button class="col gw" onClick={q.edit} aria-label={'Editar ' + q.name} style="min-height: 44px; justify-content: center"><span style="font-weight: 500">{q.name}</span><span class="m">{q.diff}</span></button><Step less={q.less} more={q.more} v={q.v} tap={q.edit} a={q.name + ', menos meio centímetro'} b={q.name + ', mais meio centímetro'} /></div>)}
    {v.sugM.length ? <div class="ks">{v.sugM.map((q) => <Add key={q.t} t={'+ ' + q.t} tap={q.tap} />)}</div> : null}
  </Card>
 </div>
 <div>
  <Card t="Carga nos exercícios">
    {v.lifts.length > 1 ? <div class="ks">{v.lifts.map((q) => <button key={q.t} class="k" onClick={q.tap} aria-pressed={q.on} style={`background: ${q.bg}; color: ${q.fg}`}>{q.t}</button>)}</div> : null}
    {v.bars.length > 1 ? <Bars l={v.bars} label={v.liftAria} small /> : null}<p>{v.liftText}</p>
  </Card>
  <Card t={v.slT}>{v.sleeps ? <><Bars l={v.sleeps} label="Horas de sono nos últimos 7 dias" h={128} /><p class="m">Em branco, as noites com 7 horas ou mais.</p></> : <p>Responda “Como você acordou?” no Hoje e a semana aparece aqui.</p>}</Card>
  <Card t="Fotos do mês">
    {v.pair ? <div class="g2" style="gap: 8px">{v.pair.map((p) => <button key={p.t} onClick={p.open} class="col" style="gap: 4px" aria-label={'Abrir foto de ' + p.t}><img src={p.src} alt="" style="width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 10px; background: #262C30" /><span class="m">{p.t}</span></button>)}</div> : <p>Mesma luz e mesma pose, uma vez por mês, para comparar lado a lado.</p>}
    {v.months ? <div class="ks">{v.months.map((q) => <button key={q.t} class="k" onClick={q.tap} aria-pressed={q.on} style={`background: ${q.bg}; color: ${q.fg}`}>{q.t}</button>)}</div> : null}
    <button class="b" onClick={v.photo}>{v.photoT}</button><p class="m">Ficam só neste aparelho e na cópia que você guardar.</p>
  </Card>
 </div>
</div>;
