import { useState } from 'react';
import { resumirDespesas } from '../domain/categorias';
import { exibirData, filtrarPeriodo } from '../domain/datas';

export type Lancamento = { id: string; descricao: string; valor: number; tipo: 'receita' | 'despesa'; categoria?: string; data?: string; faturaId?: string };
export const moeda = (valor: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor / 100);
const cores = ['#33835f', '#79a980', '#b5c98b', '#d5ae69', '#7a9fa9', '#9d91b7', '#c58d79', '#83948b'];
const cor = (i: number) => cores[i % cores.length];

export function Sinal({ tipo }: { tipo: 'entrada' | 'saida' | 'saldo' | 'lista' }) {
  const caminhos = {
    entrada: 'M18 6 6 18M6 8v10h10',
    saida: 'M6 18 18 6M8 6h10v10',
    saldo: 'M4 7h15a2 2 0 0 1 2 2v10H5a2 2 0 0 1-2-2V7a3 3 0 0 1 3-3h12 M21 12h-5a2 2 0 0 0 0 4h5',
    lista: 'M5 6h14M5 12h14M5 18h10',
  };
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={caminhos[tipo]} /></svg>;
}

function Distribuicao({ lancamentos }: { lancamentos: Lancamento[] }) {
  const resumo = resumirDespesas(lancamentos);
  let acumulado = 0;
  const segmentos = resumo.categorias.map((item, i) => {
    const inicio = acumulado;
    acumulado += item.proporcao * 100;
    return `${cor(i)} ${inicio}% ${acumulado}%`;
  });
  return <div className="distribuicao">
    <div className="rosca" style={{ background: segmentos.length ? `conic-gradient(${segmentos.join(',')})` : 'var(--linha)' }} aria-hidden="true">
      <div><small>Despesas</small><strong>{moeda(resumo.total)}</strong></div>
    </div>
    {resumo.categorias.length ? <ul className="legenda-nova">{resumo.categorias.map((item, i) => <li key={item.categoria}>
      <span><i style={{ background: cor(i) }} />{item.categoria}</span><span className="medidas-categoria"><small>{moeda(item.valor)}</small><b>{Math.round(item.proporcao * 100)}%</b></span>
    </li>)}</ul> : <p className="estado-texto">As categorias aparecem quando você registra uma despesa.</p>}
  </div>;
}

function Linhas({ itens, editar }: { itens: Lancamento[]; editar?: (item: Lancamento) => void }) {
  return <ul className="linhas-registros">{itens.map(item => <li key={item.id}>
    <span className={`sinal-registro ${item.tipo}`}><Sinal tipo={item.tipo === 'receita' ? 'entrada' : 'saida'} /></span>
    <span className="descricao-registro"><strong>{item.descricao}</strong><small>{item.tipo === 'receita' ? 'Receita' : item.categoria || 'Sem categoria'} · {exibirData(item.data)}</small></span>
    <b className={item.tipo}>{item.tipo === 'receita' ? '+' : '−'} {moeda(item.valor)}</b>
    {editar && !item.faturaId && <button className="editar-registro" onClick={() => editar(item)} aria-label={`Editar ${item.descricao}`}>Editar</button>}
  </li>)}</ul>;
}

function Vazio({ titulo, texto, acao, aoClicar }: { titulo: string; texto: string; acao?: string; aoClicar?: () => void }) {
  return <div className="estado-vazio"><span className="sinal-registro"><Sinal tipo="lista" /></span><strong>{titulo}</strong><p>{texto}</p>
    {acao && <button className="botao-discreto" onClick={aoClicar}>{acao}</button>}
  </div>;
}

type Acoes = { lancamentos: Lancamento[]; abrir: (tipo?: Lancamento['tipo']) => void; editar: (item: Lancamento) => void };
const total = (itens: Lancamento[], tipo: Lancamento['tipo']) => itens.filter(i => i.tipo === tipo).reduce((s, i) => s + i.valor, 0);

export function VisaoGeral({ lancamentos, abrir, reservado }: Omit<Acoes, 'editar'> & { reservado: number }) {
  const entradas = total(lancamentos, 'receita');
  const saidas = total(lancamentos, 'despesa');
  return <>
    <div className="titulo-pagina"><span className="sobretitulo"><span className="ponto" /> VISÃO GERAL</span><h1>Seu financeiro</h1><p>Um olhar sobre a sua vida financeira.</p></div>
    <div className="grade-resumo">
      <section className="saldo-destaque"><div className="arcos-saldo" aria-hidden="true" />
        <span className="icone-saldo"><Sinal tipo="saldo" /></span><span className="rotulo-saldo">Saldo registrado</span>
        <strong className="numero-destaque">{moeda(entradas - saidas)}</strong>
        <span className="nota-saldo">{moeda(reservado)} reservado no cofre</span>
        <button className="acao" onClick={() => abrir()}>+ Novo lançamento</button>
      </section>
      <div className="indicadores">
        <a href="#receitas" className="indicador"><span className="sinal-registro receita"><Sinal tipo="entrada" /></span><span><small>Receitas</small><strong>{moeda(entradas)}</strong></span><span className="seta-card">↗</span></a>
        <a href="#gastos" className="indicador"><span className="sinal-registro despesa"><Sinal tipo="saida" /></span><span><small>Gastos</small><strong>{moeda(saidas)}</strong></span><span className="seta-card">↗</span></a>
      </div>
    </div>
    <div className="grade-paineis">
      <section className="superficie"><div className="titulo-painel"><h2>Distribuição dos gastos</h2><a href="#gastos">Ver gastos ↗</a></div><Distribuicao lancamentos={lancamentos} /></section>
      <section className="superficie"><div className="titulo-painel"><h2>Últimos lançamentos</h2></div>
        {lancamentos.length ? <Linhas itens={lancamentos.slice(0, 5)} /> : <Vazio titulo="Seu histórico começa aqui" texto="Adicione uma receita ou despesa para acompanhar seus movimentos." acao="Adicionar lançamento" aoClicar={() => abrir()} />}
      </section>
    </div>
  </>;
}

export function TelaGastos({ lancamentos, abrir, editar }: Acoes) {
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('todas');
  const [mes, setMes] = useState('');
  const despesas = lancamentos.filter(i => i.tipo === 'despesa');
  const categorias = [...new Set(despesas.map(i => i.categoria || 'Sem categoria'))].sort();
  const filtradas = filtrarPeriodo(despesas, mes).filter(i => i.descricao.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR')) && (categoria === 'todas' || (i.categoria || 'Sem categoria') === categoria));
  return <>
    <div className="titulo-com-acao"><div className="titulo-pagina"><span className="sobretitulo"><span className="ponto" /> ANÁLISE</span><h1>Gastos</h1><p>Entenda para onde seu dinheiro está indo.</p></div><button className="botao-primario" onClick={() => abrir('despesa')}>+ Nova despesa</button></div>
    <section className="superficie analise-gastos"><div><span className="etiqueta">TOTAL GASTO</span><strong className="numero-analise">{moeda(total(lancamentos, 'despesa'))}</strong><p className="estado-texto">{despesas.length} {despesas.length === 1 ? 'despesa registrada' : 'despesas registradas'}</p><h2>Por categoria</h2><p className="estado-texto">Participação de cada categoria no total.</p></div><Distribuicao lancamentos={lancamentos} /></section>
    <section className="superficie extrato"><div className="titulo-painel"><h2>Extrato de despesas</h2><span>{filtradas.length} registros</span></div>
      <div className="filtros"><label>Buscar<input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Descrição da despesa" /></label><label>Categoria<select value={categoria} onChange={e => setCategoria(e.target.value)}><option value="todas">Todas</option>{categorias.map(c => <option key={c}>{c}</option>)}</select></label><label>Mês<input type="month" value={mes} onChange={e => setMes(e.target.value)} /></label>{mes && <button className="botao-discreto" onClick={() => setMes('')}>Todos os meses</button>}</div>
      {filtradas.length ? <Linhas itens={filtradas} editar={editar} /> : <Vazio titulo="Nenhuma despesa encontrada" texto={despesas.length ? 'Experimente outros filtros.' : 'Registre uma despesa para começar.'} />}
    </section>
  </>;
}

export function TelaReceitas({ lancamentos, abrir, editar }: Acoes) {
  const [mes, setMes] = useState('');
  const receitas = lancamentos.filter(i => i.tipo === 'receita');
  const filtradas = filtrarPeriodo(receitas, mes);
  const fontes = new Map<string, number>();
  receitas.forEach(i => fontes.set(i.descricao, (fontes.get(i.descricao) || 0) + i.valor));
  const valor = total(lancamentos, 'receita');
  return <>
    <div className="titulo-com-acao"><div className="titulo-pagina"><span className="sobretitulo"><span className="ponto" /> ENTRADAS</span><h1>Receitas</h1><p>Acompanhe suas fontes de renda.</p></div><button className="botao-primario" onClick={() => abrir('receita')}>+ Nova receita</button></div>
    <section className="receita-destaque"><span className="sinal-registro receita"><Sinal tipo="entrada" /></span><div><span className="etiqueta">TOTAL RECEBIDO</span><strong className="numero-analise">{moeda(valor)}</strong><p className="estado-texto">{receitas.length} {receitas.length === 1 ? 'entrada registrada' : 'entradas registradas'}</p></div></section>
    <div className="grade-paineis receitas-grade"><section className="superficie"><div className="titulo-painel"><h2>Fontes de renda</h2></div>
      {fontes.size ? <ul className="fontes">{[...fontes].sort((a, b) => b[1] - a[1]).map(([nome, soma]) => <li key={nome}><span><strong>{nome}</strong><b>{moeda(soma)}</b></span><div><i style={{ width: `${soma / valor * 100}%` }} /></div></li>)}</ul> : <Vazio titulo="Sem fontes ainda" texto="As descrições das receitas formarão sua lista de fontes." />}
    </section><section className="superficie"><div className="titulo-painel"><h2>Histórico de entradas</h2></div>
      <div className="filtros"><label>Mês<input type="month" value={mes} onChange={e => setMes(e.target.value)} /></label>{mes && <button className="botao-discreto" onClick={() => setMes('')}>Todos os meses</button>}</div>
      {filtradas.length ? <Linhas itens={filtradas} editar={editar} /> : <Vazio titulo={mes ? 'Nenhuma receita neste mês' : 'Nenhuma receita ainda'} texto={mes ? 'Escolha outro mês ou veja todos os meses.' : 'Adicione sua primeira entrada.'} acao={mes ? undefined : 'Nova receita'} aoClicar={() => abrir('receita')} />}
    </section></div>
  </>;
}
