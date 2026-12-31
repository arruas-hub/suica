import { Px, Led, Line, Bill, I, Card, Add, Bars } from '../parts.jsx';

export const Dinheiro = ({ v }) => <>
<h1 class="h1" style="line-height: 44px; margin-bottom: 14px">Dinheiro</h1>
<div class="cols">
 <div class="wide">
  {v.set ? <section style="background: #161A1D; border-radius: 14px; overflow: hidden">
    <div class="col" style="padding: 8px 16px 0; gap: 10px">
      <div class="r" style="font-size: 15px; color: #A9B3B8"><span>{v.mLabel}</span>{v.link.off ? <button class="lk" onClick={v.setCash}>Acertar saldo</button> : <button class="lk" onClick={v.link.go} disabled={v.link.busy}>Atualizar</button>}</div>
      <Px k="dSaldo" d={v.dSaldo} c="#FFD23F" />
      <p aria-live="polite" style="min-height: 44px">{v.mText}</p>
    </div>
    <div class="dial" data-range="saldo" role="slider" tabindex="0" aria-label="Saldo dia a dia, arraste para ver" aria-valuemin="0" aria-valuemax="30" aria-valuenow={v.sSaldo.v} aria-valuetext={v.sSaldo.text} style="padding: 8px 16px 6px"><svg viewBox="0 0 31 11" aria-hidden="true" fill="none" stroke-linecap="square" stroke-width="0.74">{v.mPix.map((p) => <path key={p.c} d={p.d} stroke={p.c}></path>)}</svg></div>
    <div class="mono" style="display: flex; justify-content: space-between; padding: 0 16px 10px; font-size: 13px; color: #A9B3B8"><span>hoje</span><span>{v.mEnd}</span></div>
    <button class="r" onClick={v.how} style="width: 100%; box-sizing: border-box; min-height: 52px; padding: 0 16px; border-top: 1px solid #2B3136"><span style="font-weight: 600">{v.perT}</span><I d="M10 6l6 6-6 6" s={20} c="#A9B3B8" /></button>
  </section> : <Card t="Comece pelo saldo"><p>Diga quanto você tem hoje, o que entra e o que precisa pagar. Eu calculo quanto dá para gastar por dia sem apertar no fim do mês.</p><button class="b" onClick={v.setCash} style="background: #FFD23F; color: #0D1012; min-height: 52px">Colocar meu saldo</button></Card>}
  {v.link.gap ? <section class="c"><h2 class="t">{v.link.gap.t}</h2><p class="m" style="font-size: 15px">{v.link.gap.s}</p><button class="b" onClick={v.link.gap.tap} style="background: #FFD23F; color: #0D1012">{v.link.gap.act}</button></section> : null}
  {v.link.err ? <section class="c"><p>{v.link.err}</p><button class="b" onClick={v.link.open}>Ver o banco</button></section> : null}
  {v.link.off ? <Card t="Ligar meu banco"><p>O saldo aparece sozinho e os gastos chegam sem você anotar. É grátis e só de leitura.</p><button class="b" onClick={v.link.open}>Ver como ligar</button></Card> : null}
  <Card t={v.billsT} side={<Add t="Adicionar" tap={v.addBill} />} g={0}>{v.billsNone ? <p class="m" style="padding: 8px 0 4px">Nenhuma conta até lá. Aluguel, internet, luz: cadastre uma vez e ela volta todo mês.</p> : v.bills.map((b, k) => <Bill key={k} b={b} />)}</Card>
  <Card t="Entradas" side={<Add t="Adicionar" tap={v.addInc} />} g={0}>{v.incs.length ? v.incs.map((b, k) => <Bill key={k} b={b} />) : <p class="m" style="padding: 8px 0 4px">Bolsa, mesada, estágio: com a data da próxima entrada, o cálculo por dia fica certo.</p>}</Card>
  {v.week ? <Card t={v.week.t} late>{v.week.n ? <p>{v.week.n}</p> : null}<Bars l={v.week.bars} label={v.week.t} h={140} />{v.week.lim ? <p class="m">{v.week.lim}</p> : null}</Card> : null}
 </div>
 <div>
  <Card t={v.monthT + ': ' + v.monthTotal} side={<span style="display: flex; gap: 6px"><button class="p" onClick={v.prevM} aria-label="Mês anterior">‹</button>{v.nextM ? <button class="p" onClick={v.nextM} aria-label="Próximo mês">›</button> : null}</span>}>
    {v.cats.map((c) => <div key={c.name} class="col" style="gap: 5px"><div class="r"><span>{c.name}</span><span class="mono" style="font-weight: 600">{c.value}</span></div><Led w={c.w} c="#FFD23F" /></div>)}
    <div style="border-top: 1px solid #2B3136; padding-top: 10px"><div class="r"><h3 class="t" style="font-size: 16px">Lançamentos</h3><Add t="Adicionar" tap={v.addSpend} /></div>
    {v.logs.map((x, k) => <Line key={k} t={x.title} s={x.sub} v={x.value} fg={x.fg} line={x.line} tap={x.tap} />)}{v.logsNone ? <p class="m" style="padding: 8px 0">Nada neste mês. No +, escreva “gastei 18 no almoço”.</p> : null}{v.more ? <button class="lk" onClick={v.showAll}>{v.more}</button> : null}</div>
    <div class="g2"><button class="b" onClick={v.addIns}>Entrou dinheiro</button><button class="b" onClick={v.bank}>Importar extrato</button></div>
  </Card>
  <Card t="Guardar para algo" side={<Add t="Nova meta" tap={v.addGoal} />}>
    {v.goals.map((g) => <div key={g.name} class="col" style="gap: 6px"><button class="r" onClick={g.edit} aria-label={'Editar ' + g.name} style="flex-wrap: wrap; gap: 0 10px; min-height: 32px"><span style="font-weight: 500">{g.name}</span><span class="m" style="font-size: 15px">{g.text}</span></button><Led w={g.w} c="#F1F4F3" /><p class="m">{g.note}</p><div class="ks"><Add t="Guardar ou tirar" tap={g.move} />{g.auto ? <Add t="Todo mês" tap={g.auto} /> : null}</div></div>)}
    {!v.goals.length ? <p class="m">Viagem, notebook, reserva: o que você guardar sai do livre para gastar.</p> : null}
  </Card>
  {v.subs ? <section style="background: #FFD23F; color: #0D1012; border-radius: 14px; padding: 16px" class="col"><p><strong style="font-weight: 600">{v.subs.t}</strong> Vale conferir se há plano de estudante.</p><div style="margin-top: 6px">{v.subs.l.map((x) => <button key={x.t} class="r" onClick={x.tap} style="width: 100%; min-height: 44px; border-top: 1px solid rgba(13, 16, 18, .22)"><span>{x.t}</span><span class="mono" style="font-weight: 600">{x.v}</span></button>)}</div></section> : null}
  <Card t="Cartão de crédito" side={v.card ? <Add t="Dias" tap={v.openCard} /> : null} note={v.cardT} g={v.card ? 4 : 12}>{v.card ? v.fats.length ? v.fats.map((f) => <Line key={f.t} t={f.t} s={f.n} v={f.v} line={f.line} tap={f.tap} />) : <p class="m">Nenhuma compra no cartão ainda. No +, escreva “gastei 90 no mercado no cartão em 3x”.</p> : <><p>Diga quando a fatura fecha e quando vence, e eu ponho cada compra na fatura certa, com parcelas.</p><button class="b" onClick={v.openCard}>Adicionar cartão</button></>}</Card>
 </div>
</div>
</>;
