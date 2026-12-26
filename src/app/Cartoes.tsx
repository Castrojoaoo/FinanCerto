import { useState, type FormEvent } from 'react';
import { montarFaturas, type DadosCartoes, type Fatura } from '../domain/cartoes';
import { categoriasDespesas } from '../domain/categorias';
import { dataLocal, dataValida, exibirData } from '../domain/datas';
import { reaisParaCentavos } from '../domain/dinheiro';
import { moeda, type Lancamento } from './Visoes';

const vazio: DadosCartoes = { cartoes: [], compras: [] };
export function lerCartoes(): DadosCartoes {
  try {
    const d = JSON.parse(localStorage.getItem('financerto-cartoes') ?? 'null');
    if (!d || !Array.isArray(d.cartoes) || !Array.isArray(d.compras)) return vazio;
    if (!d.cartoes.every((c: DadosCartoes['cartoes'][number]) => c && typeof c.id === 'string' && typeof c.nome === 'string' && Number.isSafeInteger(c.limite) && c.limite > 0 && Number.isInteger(c.fechamento) && c.fechamento >= 1 && c.fechamento <= 31 && Number.isInteger(c.vencimento) && c.vencimento >= 1 && c.vencimento <= 31)) return vazio;
    if (!d.compras.every((c: DadosCartoes['compras'][number]) => c && typeof c.id === 'string' && typeof c.cartaoId === 'string' && typeof c.descricao === 'string' && typeof c.categoria === 'string' && Number.isSafeInteger(c.valor) && c.valor > 0 && Number.isInteger(c.parcelas) && c.parcelas >= 1 && c.parcelas <= 48 && c.valor >= c.parcelas && dataValida(c.data))) return vazio;
    return d;
  } catch { return vazio; }
}

const novoId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
type Modal = 'cartao' | 'compra' | 'pagamento';

export function Cartoes({ dados, atualizar, lancamentos, pagar }: {
  dados: DadosCartoes; atualizar: (d: DadosCartoes) => void; lancamentos: Lancamento[]; pagar: (f: Fatura) => string | null;
}) {
  const [modal, setModal] = useState<Modal | null>(null);
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  const [fechamento, setFechamento] = useState('20');
  const [vencimento, setVencimento] = useState('10');
  const [cartaoId, setCartaoId] = useState('');
  const [parcelas, setParcelas] = useState('1');
  const [categoria, setCategoria] = useState('Compras');
  const [data, setData] = useState(dataLocal);
  const [faturaEscolhida, setFaturaEscolhida] = useState<Fatura | null>(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const faturas = montarFaturas(dados);
  const pagas = new Set(lancamentos.map(l => l.faturaId).filter(Boolean));
  const abertas = faturas.filter(f => !pagas.has(f.id));

  function abrir(tipo: Modal, fatura?: Fatura) {
    setNome(''); setValor(''); setErro(''); setMensagem(''); setData(dataLocal()); setParcelas('1');
    setCartaoId(fatura?.cartaoId ?? (filtro !== 'todos' ? filtro : dados.cartoes[0]?.id ?? ''));
    setFaturaEscolhida(fatura ?? null); setModal(tipo);
  }

  function confirmar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      if (modal === 'pagamento' && faturaEscolhida) {
        const problema = pagar(faturaEscolhida);
        if (problema) throw new Error(problema);
        setModal(null); setMensagem('Pagamento registrado no extrato de gastos.'); return;
      }
      const quantia = reaisParaCentavos(valor);
      if (!nome.trim() || quantia <= 0) throw new Error('Informe um nome e um valor maior que zero.');
      if (modal === 'cartao') {
        const fecha = Number(fechamento), vence = Number(vencimento);
        if (![fecha, vence].every(n => Number.isInteger(n) && n >= 1 && n <= 31)) throw new Error('Informe dias entre 1 e 31.');
        atualizar({ ...dados, cartoes: [...dados.cartoes, { id: novoId(), nome: nome.trim(), limite: quantia, fechamento: fecha, vencimento: vence }] });
        setMensagem('Cartão cadastrado.');
      } else if (modal === 'compra') {
        const quantidade = Number(parcelas);
        const cartao = dados.cartoes.find(c => c.id === cartaoId);
        if (!cartao || !dataValida(data) || !Number.isInteger(quantidade) || quantidade < 1 || quantidade > 48 || quantia < quantidade) throw new Error('Confira o cartão, a data e a quantidade de parcelas.');
        const usado = abertas.filter(f => f.cartaoId === cartao.id).reduce((s, f) => s + f.total, 0);
        if (quantia > cartao.limite - usado) throw new Error('A compra supera o limite disponível.');
        const compra = { id: novoId(), cartaoId, descricao: nome.trim(), categoria, valor: quantia, parcelas: quantidade, data };
        const novas = montarFaturas({ ...dados, compras: [compra] });
        if (novas.some(f => pagas.has(f.id))) throw new Error('Esta data pertence a uma fatura já paga. Confira a data da compra.');
        atualizar({ ...dados, compras: [compra, ...dados.compras] }); setMensagem('Compra adicionada às faturas.');
      }
      setModal(null);
    } catch (e) { setErro(e instanceof Error ? e.message : 'Confira os dados.'); }
  }

  const visiveis = faturas.filter(f => filtro === 'todos' || f.cartaoId === filtro);
  return <>
    <div className="titulo-com-acao"><div className="titulo-pagina"><span className="sobretitulo"><span className="ponto" /> CRÉDITO</span><h1>Cartões</h1><p>Acompanhe limites, compras e faturas.</p></div>
      <div className="acoes-cartoes"><button className="botao-discreto" onClick={() => abrir('cartao')}>+ Cartão</button><button className="botao-primario" disabled={!dados.cartoes.length} onClick={() => abrir('compra')}>+ Compra</button></div>
    </div>
    {mensagem && <p className="aviso-sucesso" role="status">{mensagem}</p>}
    {dados.cartoes.length ? <div className="grade-cartoes">{dados.cartoes.map(c => {
      const usado = abertas.filter(f => f.cartaoId === c.id).reduce((s, f) => s + f.total, 0);
      return <section className="cartao-credito" key={c.id}><div className="topo-credito"><span>FinanCerto</span><span className="chip-cartao" /></div>
        <h2>{c.nome}</h2><small>Limite disponível</small><strong>{moeda(Math.max(0, c.limite - usado))}</strong>
        <div className="barra-limite"><span style={{ width: `${Math.min(100, usado / c.limite * 100)}%` }} /></div>
        <p>{moeda(usado)} utilizado de {moeda(c.limite)}</p><footer>Fecha dia {c.fechamento} · Vence dia {c.vencimento}</footer>
      </section>;
    })}</div> : <section className="superficie estado-cartoes"><h2>Cadastre seu primeiro cartão</h2><p>Informe um apelido, o limite e os dias de fechamento e vencimento.</p><button className="botao-primario" onClick={() => abrir('cartao')}>Cadastrar cartão</button></section>}
    <section className="superficie extrato"><div className="titulo-painel"><h2>Faturas</h2>{dados.cartoes.length > 1 && <select className="seletor-cartoes" value={filtro} onChange={e => setFiltro(e.target.value)}><option value="todos">Todos os cartões</option>{dados.cartoes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}</div>
      {visiveis.length ? <div className="lista-faturas">{visiveis.map(f => <details key={f.id}>
        <summary><span><strong>{dados.cartoes.find(c => c.id === f.cartaoId)?.nome}</strong><small>Vence em {exibirData(f.vencimento)}</small></span><span className="valor-fatura"><b>{moeda(f.total)}</b><em className={pagas.has(f.id) ? 'paga' : ''}>{pagas.has(f.id) ? 'Paga' : 'Em aberto'}</em></span></summary>
        <ul>{f.parcelas.map(p => <li key={p.compraId}><span>{p.descricao} · {p.numero}/{p.quantidade}</span><b>{moeda(p.valor)}</b></li>)}</ul>
        {!pagas.has(f.id) && <button className="botao-discreto" onClick={() => abrir('pagamento', f)}>Registrar pagamento</button>}
      </details>)}</div> : <p className="estado-texto">As faturas aparecerão após cadastrar uma compra.</p>}
    </section>
    {modal && <div className="fundo-modal" onClick={() => setModal(null)}><dialog open className="modal" aria-labelledby="titulo-cartao" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') setModal(null); }}>
      <h2 id="titulo-cartao">{modal === 'cartao' ? 'Cadastrar cartão' : modal === 'compra' ? 'Nova compra' : 'Registrar pagamento'}</h2>
      <form onSubmit={confirmar}>
        {modal === 'pagamento' && faturaEscolhida ? <p className="estado-texto">Registrar {moeda(faturaEscolhida.total)} como despesa paga? O saldo será atualizado.</p> : <>
          <label>{modal === 'cartao' ? 'Apelido do cartão' : 'Descrição da compra'}<input required autoFocus maxLength={80} value={nome} onChange={e => setNome(e.target.value)} /></label>
          <label>{modal === 'cartao' ? 'Limite em reais' : 'Valor total em reais'}<input required inputMode="decimal" placeholder="0,00" value={valor} onChange={e => setValor(e.target.value)} /></label>
          {modal === 'cartao' ? <><label>Dia de fechamento<input required type="number" min="1" max="31" value={fechamento} onChange={e => setFechamento(e.target.value)} /></label><label>Dia de vencimento<input required type="number" min="1" max="31" value={vencimento} onChange={e => setVencimento(e.target.value)} /></label></> : <>
            <label>Cartão<select value={cartaoId} required onChange={e => setCartaoId(e.target.value)}>{dados.cartoes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
            <label>Categoria<select value={categoria} onChange={e => setCategoria(e.target.value)}>{categoriasDespesas.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Parcelas<input type="number" required min="1" max="48" value={parcelas} onChange={e => setParcelas(e.target.value)} /></label>
            <label>Data da compra<input type="date" required value={data} onChange={e => setData(e.target.value)} /></label>
            <p className="estado-texto">A primeira parcela vence no mês seguinte ao fechamento do ciclo.</p>
          </>}
        </>}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="botoes-form"><button type="button" className="cancelar" onClick={() => setModal(null)}>Cancelar</button><button className="salvar">Confirmar</button></div>
      </form>
    </dialog></div>}
  </>;
}
