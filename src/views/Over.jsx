// O que abre por cima: tela cheia, folhas, senha
import { Component } from 'preact';
import { Px, Led, I, Check } from '../parts.jsx';
import { Form } from '../form.jsx';
import { dots } from '../lib/dots.js';

export const Full = ({ v }) => <div class="full" role="dialog" aria-label={v.name} data-flip="ex">
 <div class={`field ${v.tone}`} style={`height: ${v.h}`}></div>
 <div class="fb">
  <div class="r"><span style="font-size: 16px; font-weight: 500">{v.top}</span><button class="k soft" onClick={v.min}>{v.minT}</button></div>
  {v.set ? <><Led w={v.set.w} c="#FF7AD9" />
  <div><h2 style="font-size: 28px; font-weight: 600; line-height: 1.12; letter-spacing: -0.5px">{v.set.name}</h2><p style="font-size: 16px; color: #C9D1D5; margin-top: 6px">{v.set.tip} {v.set.rec}</p></div>
  <div class="two" style="margin: auto 0">{v.set.dials.map((q) => <div key={q.key} class="col" style="gap: 8px"><span style="font-size: 15px; color: #A9B3B8">{q.label}</span>
    <div class="dial" data-range={q.key} role="slider" tabindex="0" aria-label={q.label} aria-valuemin={q.min} aria-valuemax={q.max} aria-valuenow={q.v} aria-valuetext={q.text}><Px k={q.px} d={q.d} c="#F1F4F3" off="#20262A" hide /></div>
    <div class="two" style="gap: 8px"><button class="b" onClick={q.less} aria-label={q.lessAria} style="font-size: 26px">−</button><button class="b" onClick={q.more} aria-label={q.moreAria} style="font-size: 26px">+</button></div></div>)}</div>
  <div style="display: flex; gap: 6px">{v.set.pips.map((q, k) => <button key={k} onClick={q.tap} aria-label={q.aria} aria-pressed={q.on} class="mono" style={`flex: 1 1 0; min-height: 44px; border-radius: 8px; text-align: center; font-size: 15px; font-weight: 600; box-sizing: border-box; border: 2px solid ${q.bd}; background: ${q.bg}; color: ${q.fg}`}>{q.t}</button>)}</div>
  <button class="b" onClick={v.set.go} style="min-height: 72px; font-size: 20px; background: #FF7AD9; color: #0D1012">{v.set.goT}</button>
  <div class="two"><button class="b" onClick={v.set.prev} disabled={!v.set.prev} style={`background: #161A1D; color: ${v.set.prev ? '#F1F4F3' : '#6B757B'}`}>Anterior</button><button class="b" onClick={v.set.next} style="background: #161A1D">{v.set.nextT}</button></div></> : null}
  {v.big ? <><div class="col" style="margin: auto 0; gap: 22px"><h2 style="font-size: 28px; font-weight: 600; line-height: 1.12; letter-spacing: -0.5px">{v.big.t}</h2>
    <Px k="dBig" d={v.big.d} c="#F1F4F3" off="transparent" role="timer" /><p style="font-size: 18px">{v.big.sub}</p></div>
  <div class="two">{v.acts.map((q) => <button key={q.t} class="b" onClick={q.tap} style={`min-height: 64px; font-size: 18px; background: ${q.bg}; color: ${q.fg}`}>{q.t}</button>)}</div></> : null}
 </div>
</div>;

const Opt = ({ t, s, b, tap, on }) => <div class="r" style="min-height: 52px"><span class="col"><span>{t}</span>{s ? <span class="m">{s}</span> : null}</span><button class="k" onClick={tap} aria-pressed={on} aria-label={t + ': ' + b} style={`flex: none; background: ${on ? '#F1F4F3' : '#2B3136'}; color: ${on ? '#0D1012' : '#F1F4F3'}`}>{b}</button></div>;
export const Sheet = ({ v, close }) => <div class="sheet">
  <button onClick={close} aria-label="Fechar" class="veil"></button>
  <div class="box" role="dialog" aria-modal="true" aria-label={v.name} tabindex="-1" key={v.k + (v.n || '')}>
  <button class="bin x" onClick={close} aria-label="Fechar"><I d="M6 6l12 12M18 6L6 18" s={18} c="#A9B3B8" w={2.2} /></button>
  {v.k === 'form' ? <Form f={v.f} close={close} /> : null}
  {v.k === 'add' ? <form class="col" style="gap: 14px" onSubmit={(e) => { e.preventDefault(); v.save(); }}>
    <label for="frase" class="h">Escreva do seu jeito</label>
    <input id="frase" class="in" type="text" autocomplete="off" enterkeyhint="done" placeholder={v.samples[0].t} value={v.text} onInput={(e) => v.set(e.target.value)} ref={(e) => { if (e && !e.did) { e.did = true; e.focus({ preventScroll: true }); } }} />
    {!v.pv ? <><div class="col" style="gap: 6px"><p class="m" style="font-size: 15px">Ou toque em um exemplo:</p>{v.samples.map((x) => <button type="button" key={x.t} onClick={x.use} style="min-height: 46px; padding: 0 14px; border-radius: 10px; background: #2B3136">{x.t}</button>)}</div><p class="m" style="font-size: 15px">Ou preencha campo por campo:</p><div class="ks">{v.kinds.map((x) => <button type="button" key={x.t} class="k" onClick={x.tap} style="background: #2B3136">{x.t}</button>)}</div></> : <>
      <div class="col" style={`border-radius: 12px; padding: 14px 16px; background: ${v.pv.bg}; color: ${v.pv.fg}; gap: 2px`}><span style="font-size: 15px">{v.pv.kind}</span><span style="font-size: 21px; font-weight: 600; line-height: 1.2; overflow-wrap: anywhere">{v.pv.title}</span><span class="mono" style="font-size: 15px">{v.pv.meta}</span></div>
      <p aria-live="polite" style="min-height: 22px; font-size: 15px; color: #A9B3B8">{v.pv.eff}</p><button type="submit" class="b go" disabled={!v.ok} style={`background: ${v.ok ? '#F1F4F3' : '#6B757B'}`}>Salvar</button></>}
  </form> : null}
  {v.k === 'how' ? <><h2 class="h">De onde vem esse valor</h2><div class="col">{v.lines.map((l) => <div key={l.a} class="r" style={`gap: 16px; padding: 11px 0; border-bottom: 1px solid #3A4248; color: ${l.fg}; font-weight: ${l.wt}`}><span>{l.a}</span><span class="mono" style="white-space: nowrap">{l.b}</span></div>)}</div><p class="m">{v.note}</p><button class="b go" onClick={close} style="background: #F1F4F3">Entendi</button>{v.addInc ? <button class="b" onClick={v.addInc}>Cadastrar próxima entrada</button> : null}{v.fix ? <button class="b" onClick={v.fix}>Acertar saldo</button> : null}</> : null}
  {v.k === 'item' ? <><div class="col" style="gap: 4px; padding-right: 36px"><h2 class="h">{v.title}</h2><p>{v.when}</p>{v.note ? <p style="color: #A9B3B8">{v.note}</p> : null}{v.extra ? <p style="color: #A9B3B8">{v.extra}</p> : null}{v.topics ? <p style="color: #A9B3B8">{v.topics}</p> : null}</div>
    {v.list ? <div>{v.list.map((x, k) => <button key={k} class="ln" onClick={x.tap} style="border-color: #3A4248; min-height: 52px"><span class="gw col"><span>{x.t}</span><span class="m">{x.s}</span></span><span class="mono v">{x.v}</span></button>)}</div> : null}
    {v.acts.map((k) => <button key={k.t} class="b" onClick={k.tap} style={`min-height: 52px; background: ${k.bg}; color: ${k.fg}`}>{k.t}</button>)}</> : null}
  {v.k === 'safe' ? <><h2 class="h">Ajustes</h2>
    <Opt t="Senha ao abrir" b={v.pinT} tap={v.pinTap} on={v.pin} />{v.lock ? <button class="b" onClick={v.lock}>Bloquear agora</button> : null}
    <Opt t="Cópia dos dados" s={v.bk} b="Guardar cópia" tap={v.doBk} /><Opt t="Voltar uma cópia" s="Troca tudo que está aqui" b="Escolher arquivo" tap={v.restore} />
    <Opt t="Banco" s={v.linkT} b={v.linkB} tap={v.link} /><Opt t="Semestre e média" b="Mudar" tap={v.term} /><Opt t="Meta de estudo" s={v.dayT} b="Mudar" tap={v.day} /><Opt t="Cartão de crédito" s={v.cardT} b="Mudar" tap={v.card} /><Opt t="Passo a passo" b="Abrir" tap={v.guide} />
    <p class="m">{v.linked ? 'O que você anota fica só neste aparelho. O extrato vem do banco pelo Pluggy e pelo seu servidor, que não guarda nada.' : 'Seus dados ficam só neste aparelho.'} A senha tranca a tela, mas não embaralha os dados. Guarde uma cópia de vez em quando: se o app for apagado, é ela que traz tudo de volta.</p>
    <button class="b" onClick={v.wipe} style={`background: ${v.sure ? '#FF9B8A' : 'transparent'}; color: ${v.sure ? '#0D1012' : '#FF9B8A'}`}>{v.wipeT}</button><p class="m" style="text-align: center">Suíça {typeof VERSAO === 'undefined' ? '' : VERSAO}</p></> : null}
  {v.k === 'bank' ? <><h2 class="h">Conferir extrato</h2><p class="m" style="font-size: 15px">{v.n} lançamentos{v.dup ? ', ' + v.dup + ' que você já tinha' : ''}.{v.sum ? ' Vai entrar: ' + v.sum + '.' : ''}</p>{v.card ? <Opt t="É fatura do cartão" b={v.card.on ? 'Sim' : 'Não'} on={v.card.on} tap={v.card.tap} /> : null}
    <div>{v.rows.map((x, k) => <button key={k} class="ln" onClick={x.tap} aria-pressed={x.on} style="border-color: #3A4248"><Check q={x} /><span class="gw col"><span style="overflow-wrap: anywhere">{x.t}</span><span class="m">{x.s}</span></span><span class="mono v" style={`color: ${x.fg}`}>{x.v}</span></button>)}</div>{v.old ? <p class="m">{v.old}</p> : null}
    <button class="b go stick" onClick={v.ok} disabled={!v.ok} style={`background: ${v.ok ? '#FFD23F' : '#6B757B'}`}>{v.okT}</button></> : null}
  {v.k === 'link' ? <><h2 class="h">{v.ready ? 'Banco' : 'Ligar meu banco'}</h2>{v.ready ? <>
    <div class="r"><span class="m" style="font-size: 15px">{v.text}</span><button class="lk" onClick={v.sync} disabled={v.busy}>Atualizar agora</button></div>{v.warn ? <p style="color: #FF9B8A">{v.warn}</p> : null}
    <div>{v.accs.map((c, k) => <Opt key={k} t={c.t} s={c.s} b={c.on ? 'Usando' : 'Fora'} on={c.on} tap={c.tap} />)}</div>
    <p class="m">O app só lê. Ele não consegue pagar, transferir nem fazer Pix. O saldo é de quando você abre o app, e cada gasto pode levar até 1 dia para chegar com o nome.</p>
    <button class="b" onClick={v.other}>Copiar para outro aparelho</button>
    <button class="b" onClick={v.off} style={`background: ${v.sure ? '#FF9B8A' : 'transparent'}; color: ${v.sure ? '#0D1012' : '#FF9B8A'}`}>{v.offT}</button></> : <>
    <p class="m" style="font-size: 15px">São três passos, uma vez só. O app só lê: não consegue pagar nem fazer Pix.</p>
    <div class="stp3"><b class="mono">1</b><div class="col" style="gap: 8px"><p>Conecte seu banco no Pluggy Passport. Depois, em Acesso via API, toque em Criar acesso. Guarde o Client ID, o Client Secret e o itemId.</p><a class="b" href="https://passport.pluggy.ai/acesso-api" target="_blank" rel="noopener noreferrer">Abrir o Pluggy</a></div></div>
    <div class="stp3"><b class="mono">2</b><div class="col" style="gap: 8px"><p>Crie seu servidor no Cloudflare. Ele pede o que você guardou do Pluggy e este código:</p><code class="mono key">{v.key}</code><div class="g2"><button type="button" class="b" onClick={v.copy}>Copiar código</button><a class="b" href="https://deploy.workers.cloudflare.com/?url=https://github.com/arruas-hub/suica/tree/main/banco" target="_blank" rel="noopener noreferrer">Criar servidor</a></div></div></div>
    <form class="stp3" onSubmit={(e) => { e.preventDefault(); v.go(); }}><b class="mono">3</b><div class="col" style="gap: 8px"><label for="ponte">Cole o endereço que ele mostrar no final:</label><input id="ponte" class="in" type="text" inputmode="url" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck={false} placeholder="suica-banco.nome.workers.dev" value={v.url} onInput={(e) => v.set(e.target.value)} />{v.err ? <p style="color: #FF9B8A">{v.err}</p> : null}<button type="submit" class="b go" disabled={v.busy || !v.url} style={`background: ${v.busy || !v.url ? '#6B757B' : '#FFD23F'}`}>{v.busy ? 'Conectando...' : 'Conectar'}</button></div></form></>}</> : null}
  {v.k === 'photo' ? <><img src={v.src} alt="Foto do mês" style="width: 100%; max-height: 66vh; object-fit: contain; border-radius: 10px" /><button class="b" onClick={v.del} style="background: transparent; color: #FF9B8A">Apagar foto</button></> : null}
  </div>
</div>;

// teclado da senha: abrir o app ou criar uma nova
export class Pin extends Component {
  state = { n: '', first: null, msg: '' };
  key = (d) => { if (this.busy || this.props.wait) return; const n = (this.state.n + d).slice(0, 4); this.setState({ n, msg: '' }); if (n.length === 4) { this.busy = true; setTimeout(() => this.done(n), 130); } };
  done = async (n) => { const { make, ok } = this.props; if (make) { if (!this.state.first) this.setState({ n: '', first: n }); else if (this.state.first === n) await ok(n); else this.setState({ n: '', first: null, msg: 'Não bateu. Escolha de novo.' }); } else if (!(await ok(n))) this.setState({ n: '', msg: 'Senha errada' }); this.busy = false; };
  componentDidMount() { this.on = (e) => { if (/^\d$/.test(e.key)) this.key(e.key); if (e.key === 'Backspace') this.setState({ n: this.state.n.slice(0, -1) }); }; addEventListener('keydown', this.on); }
  componentWillUnmount() { removeEventListener('keydown', this.on); }
  render({ make, cancel, wait, time, forgot }, { n, first, msg, lost }) {
    return <div class="lock" role="dialog" aria-label={make ? 'Criar senha' : 'App bloqueado'}>
      <div class="pin">{make ? <h2 class="h" style="text-align: center">{first ? 'Digite de novo' : 'Escolha 4 números'}</h2> : <Px k="dLock" d={dots(time, 33, true)} c="#F1F4F3" off="#1B2023" />}
      <div class="dt" aria-live="polite" aria-label={n.length + ' de 4 números'}>{[0, 1, 2, 3].map((k) => <span key={k} class={k < n.length ? 'on' : ''}></span>)}</div><p style="min-height: 24px; text-align: center; color: #FF9B8A">{wait ? 'Muitas tentativas. Espere ' + wait + ' s.' : msg}</p>
      <div class="kp">{['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} class="mono" onClick={() => this.key(d)}>{d}</button>)}{cancel ? <button class="tx" onClick={cancel}>Cancelar</button> : <button class="tx" onClick={() => this.setState({ lost: !lost })}>Esqueci</button>}<button class="mono" onClick={() => this.key('0')}>0</button><button class="tx" onClick={() => this.setState({ n: n.slice(0, -1) })} aria-label="Apagar um número">Apagar</button></div>
      {lost ? <div class="col" style="gap: 10px"><p class="m" style="text-align: center">Sem a senha, só apagando tudo e voltando sua última cópia.</p><button class="b" onClick={() => (this.state.sure ? forgot() : this.setState({ sure: true }))} style="color: #FF9B8A">{this.state.sure ? 'Apagar tudo de vez' : 'Apagar e recomeçar'}</button></div> : null}</div>
    </div>;
  }
}
