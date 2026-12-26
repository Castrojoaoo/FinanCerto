import { useState, type FormEvent } from 'react';
import { reaisParaCentavos } from '../domain/dinheiro';

export type CofreDados = { meta: number; movimentos: { valor: number; data: string }[] };
export const saldoCofre = (cofre: CofreDados) => cofre.movimentos.reduce((total, item) => total + item.valor, 0);
const moeda = (valor: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor / 100);

export function lerCofre(): CofreDados {
  const vazio = { meta: 0, movimentos: [] };
  try {
    const dados = JSON.parse(localStorage.getItem('financerto-cofre') ?? 'null');
    if (!dados || !Number.isSafeInteger(dados.meta) || dados.meta < 0 || !Array.isArray(dados.movimentos)) return vazio;
    if (!dados.movimentos.every((m: { valor: number; data: string }) => m && Number.isSafeInteger(m.valor) && typeof m.data === 'string' && !Number.isNaN(Date.parse(m.data)))) return vazio;
    return saldoCofre(dados) >= 0 ? dados : vazio;
  } catch { return vazio; }
}

function PortaCofre() {
  return <svg className="porta-cofre" viewBox="0 0 220 220" fill="none" aria-hidden="true">
    <defs><linearGradient id="metal-cofre" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e4f6d8" /><stop offset=".4" stopColor="#8abc91" /><stop offset=".65" stopColor="#c7e8b7" /><stop offset="1" stopColor="#55936c" /></linearGradient></defs>
    <circle cx="110" cy="110" r="103" stroke="#a4d5ab" strokeOpacity=".3" strokeDasharray="3 6" />
    <circle cx="110" cy="110" r="92" fill="#174532" stroke="#75a781" strokeWidth="2" />
    <circle cx="110" cy="110" r="82" fill="url(#metal-cofre)" />
    <circle cx="110" cy="110" r="69" fill="#276244" stroke="#d4edc3" strokeWidth="2" />
    <circle cx="110" cy="110" r="59" stroke="#9bcba0" strokeOpacity=".65" />
    {Array.from({ length: 8 }, (_, i) => <circle key={i} cx="110" cy="35" r="3" fill="#38724d" transform={`rotate(${i * 45} 110 110)`} />)}
    {[0, 120, 240].map(a => <path key={a} d="M105 106 103 65Q110 59 117 65L115 106" fill="url(#metal-cofre)" transform={`rotate(${a} 110 110)`} />)}
    <circle cx="110" cy="110" r="15" fill="url(#metal-cofre)" stroke="#21573b" strokeWidth="3" />
    <circle cx="110" cy="110" r="5" fill="#306b46" />
  </svg>;
}

export function Cofre({ dados, atualizar, saldo }: { dados: CofreDados; atualizar: (dados: CofreDados) => void; saldo: number }) {
  const [acao, setAcao] = useState<'guardar' | 'retirar' | 'meta' | null>(null);
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');
  const guardado = saldoCofre(dados);
  const disponivel = Math.max(0, saldo - guardado);
  const progresso = dados.meta > 0 ? Math.min(100, guardado / dados.meta * 100) : 0;

  function abrir(novaAcao: 'guardar' | 'retirar' | 'meta') {
    setValor(''); setErro(''); setAcao(novaAcao);
  }

  function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    try {
      const quantia = reaisParaCentavos(valor);
      if (quantia <= 0) throw new Error('Informe um valor maior que zero.');
      if (acao === 'guardar' && quantia > disponivel) throw new Error('O valor supera o saldo disponível.');
      if (acao === 'retirar' && quantia > guardado) throw new Error('O valor supera o saldo do cofre.');
      if (acao === 'meta') atualizar({ ...dados, meta: quantia });
      else if (acao) atualizar({ ...dados, movimentos: [{ valor: acao === 'guardar' ? quantia : -quantia, data: new Date().toISOString() }, ...dados.movimentos] });
      setAcao(null);
    } catch (e) { setErro(e instanceof Error ? e.message : 'Confira o valor informado.'); }
  }

  return <>
    <div className="titulo-pagina"><span className="sobretitulo"><span className="ponto" /> RESERVA</span><h1>Seu cofre</h1><p>Um espaço para guardar dinheiro para seus planos.</p></div>
    <section className="cofre-destaque" aria-label="Saldo do cofre"><div>
      <span className="rotulo-saldo">Valor reservado</span><strong className="numero-destaque">{moeda(guardado)}</strong>
      <p className="nota-saldo">Disponível fora do cofre · {moeda(disponivel)}</p>
      <div className="acoes-cofre"><button className="acao" onClick={() => abrir('guardar')}>+ Guardar</button><button className="acao acao-secundaria" onClick={() => abrir('retirar')} disabled={!guardado}>Retirar</button></div>
    </div><PortaCofre /></section>
    <div className="grade-paineis cofre-grade">
    <section className="superficie painel-meta"><div className="cabecalho-categorias"><h2>Meta do cofre</h2><button className="botao-discreto" onClick={() => abrir('meta')}>{dados.meta ? 'Alterar meta' : 'Definir meta'}</button></div>
      {dados.meta ? <><p className="texto-suave">{moeda(guardado)} de {moeda(dados.meta)} · {Math.round(progresso)}%</p><div className="progresso-cofre" role="progressbar" aria-label="Progresso da meta" aria-valuenow={Math.round(progresso)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progresso}%` }} /></div></> : <p className="texto-suave">Defina um valor para acompanhar seu progresso.</p>}
    </section>
    <section className="superficie"><div className="titulo-painel"><h2>Movimentações</h2></div>
      {dados.movimentos.length ? <ul className="lista">{dados.movimentos.map((m, i) => <li key={`${m.data}-${i}`}><span><strong>{m.valor > 0 ? 'Valor guardado' : 'Retirada'}</strong><small>{new Date(m.data).toLocaleDateString('pt-BR')}</small></span><b className={m.valor > 0 ? 'receita' : ''}>{m.valor > 0 ? '+' : '−'} {moeda(Math.abs(m.valor))}</b></li>)}</ul> : <div className="vazio"><strong>Nenhuma movimentação ainda</strong><p>Os valores guardados aparecerão aqui.</p></div>}
    </section>
    </div>
    {acao && <div className="fundo-modal" onClick={() => setAcao(null)}><dialog open className="modal" aria-labelledby="titulo-cofre" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') setAcao(null); }}>
      <h2 id="titulo-cofre">{acao === 'meta' ? 'Definir meta' : acao === 'guardar' ? 'Guardar no cofre' : 'Retirar do cofre'}</h2>
      <form onSubmit={confirmar}><label>Valor em reais<input autoFocus required inputMode="decimal" placeholder="0,00" value={valor} onChange={e => setValor(e.target.value)} /></label>
        {erro && <p role="alert" className="erro">{erro}</p>}<div className="botoes-form"><button type="button" className="cancelar" onClick={() => setAcao(null)}>Cancelar</button><button className="salvar">Confirmar</button></div>
      </form>
    </dialog></div>}
  </>;
}
