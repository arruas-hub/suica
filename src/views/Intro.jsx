// Primeira abertura: um passo por área, tudo pulável
import { Line } from '../parts.jsx';
const More = ({ t, tap, main }) => <button class={'b' + (main ? ' wh' : '')} onClick={tap} style="min-height: 52px">{t}</button>;

export const Intro = ({ v }) => <div class="intro" role="dialog" aria-label={v.t}>
 <div class="ib2">
  {v.n ? <div class="r" style="min-height: 44px"><div style="display: flex; gap: 6px" role="img" aria-label={`Passo ${v.n} de 5`}>{[1, 2, 3, 4, 5].map((k) => <span key={k} style={`width: 22px; height: 8px; background: ${k <= v.n ? '#F1F4F3' : '#2B3136'}`}></span>)}</div><button class="lk" onClick={v.quit}>{v.quitT}</button></div> : null}
  {v.n === 0 ? <img src="abertura.svg" alt="" width="168" height="168" style="align-self: center; border-radius: 38px" /> : null}
  <div class="col" style="gap: 8px"><h1 style="font-size: 28px; line-height: 1.12; letter-spacing: -0.5px; font-weight: 600">{v.t}</h1><p style="color: #C9D1D5">{v.p}</p></div>
  {v.how ? <ol class="how">{v.how.map((x) => <li key={x}>{x}</li>)}</ol> : null}
  {v.rows ? <div class="c" style="gap: 0; padding: 4px 16px">{v.rows.map((x, k) => <Line key={k} t={x.t} s={x.s} sfg={x.ok ? '#4DE3C1' : null} tap={x.tap} line={k === v.rows.length - 1 ? 'transparent' : '#2B3136'} />)}</div> : null}
  {v.acts.map((x) => <More key={x.t} {...x} />)}
 </div>
 {v.next ? <div class="ft"><button class="b wh" onClick={v.next} style="min-height: 56px; font-size: 17px; width: 100%">{v.nextT}</button>{v.back ? <button class="lk mid" onClick={v.back}>Voltar</button> : null}</div> : null}
</div>;
