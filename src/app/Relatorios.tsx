import { useMemo, useState } from 'react';
import { dataLocal, exibirData } from '../domain/datas';
import { gerarRelatorio, intervaloPeriodo, type Periodo } from '../domain/relatorios';
import { moeda, type Lancamento } from './Visoes';

const periodos: { id: Periodo; nome: string }[] = [
  { id: 'diario', nome: 'Diário' }, { id: 'semanal', nome: 'Semanal' },
  { id: 'mensal', nome: 'Mensal' }, { id: 'personalizado', nome: 'Personalizado' },
];

function baixarCsv(registros: Lancamento[], inicio: string, fim: string) {
  const celula = (valor: string) => `"${valor.replace(/"/g, '""')}"`;
  const linhas = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Valor (R$)'], ...registros.map(r => [
    exibirData(r.data), r.tipo === 'receita' ? 'Receita' : 'Despesa', r.descricao, r.categoria ?? '',
    (r.valor / 100).toFixed(2).replace('.', ','),
  ])];
  const arquivo = new Blob(['\uFEFF' + linhas.map(l => l.map(celula).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url; link.download = `financerto-${inicio}-a-${fim}.csv`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Relatorios({ lancamentos }: { lancamentos: Lancamento[] }) {
  const [periodo, setPeriodo] = useState<Periodo>('mensal');
  const [referencia, setReferencia] = useState(dataLocal);
  const [personalizado, setPersonalizado] = useState(() => intervaloPeriodo('mensal', dataLocal()));
  const intervalo = periodo === 'personalizado' ? personalizado : intervaloPeriodo(periodo, referencia || dataLocal());
  const relatorio = useMemo(() => gerarRelatorio(lancamentos, intervalo), [lancamentos, intervalo.inicio, intervalo.fim]);
  const maximo = Math.max(1, ...relatorio.grupos.flatMap(g => [g.receitas, g.despesas]));
  return <>
    <div className="titulo-com-acao"><div className="titulo-pagina"><span className="sobretitulo"><span className="ponto" /> ANÁLISE FINANCEIRA</span><h1>Relatórios</h1><p>Explore seus resultados por período e categoria.</p></div>
      <div className="acoes-cartoes acoes-relatorio"><button className="botao-discreto" disabled={!relatorio.valido || !relatorio.registros.length} onClick={() => window.print()}>Imprimir</button>
        <button className="botao-primario" disabled={!relatorio.valido || !relatorio.registros.length} onClick={() => baixarCsv(relatorio.registros, intervalo.inicio, intervalo.fim)}>↓ Exportar CSV</button></div>
    </div>
    <p className="periodo-impressao">Período de {exibirData(intervalo.inicio)} a {exibirData(intervalo.fim)}</p>
    <section className="superficie seletor-relatorio"><h2>Período do relatório</h2>
      <div className="periodos" aria-label="Tipo de período">{periodos.map(p => <button key={p.id} aria-pressed={periodo === p.id} onClick={() => setPeriodo(p.id)}>{p.nome}</button>)}</div>
      <div className="datas-relatorio">{periodo === 'personalizado' ? <>
        <label>Data inicial<input type="date" value={personalizado.inicio} onChange={e => setPersonalizado({ ...personalizado, inicio: e.target.value })} /></label>
        <label>Data final<input type="date" value={personalizado.fim} onChange={e => setPersonalizado({ ...personalizado, fim: e.target.value })} /></label>
      </> : <label>Data de referência<input type="date" value={referencia} onChange={e => setReferencia(e.target.value)} /></label>}
        {relatorio.valido && <p>De <strong>{exibirData(intervalo.inicio)}</strong> até <strong>{exibirData(intervalo.fim)}</strong></p>}
      </div>
      {!relatorio.valido && <p role="alert" className="erro">Informe um intervalo válido, com a data inicial antes ou igual à final.</p>}
    </section>
    <div className="resumo-relatorio">{[
      { nome: 'Receitas', valor: relatorio.receitas, classe: 'receita' },
      { nome: 'Despesas', valor: relatorio.despesas, classe: 'despesa' },
      { nome: 'Resultado', valor: relatorio.saldo, classe: '' },
    ].map(item => <section className="superficie" key={item.nome}><span>{item.nome}</span><strong className={item.classe}>{moeda(item.valor)}</strong></section>)}</div>
    <div className="grade-paineis relatorio-grade">
      <section className="superficie"><div className="titulo-painel"><h2>Entradas e saídas</h2><span>Por {relatorio.porMes ? 'mês' : 'dia'}</span></div>
        <div className="legenda-grafico"><span><i className="marca-receita" />Receitas</span><span><i className="marca-despesa" />Despesas</span></div>
        {relatorio.grupos.length ? <div className="grafico-rolagem"><div className="grafico-barras" role="img" aria-label="Gráfico de receitas e despesas por período">
          {relatorio.grupos.map(g => <div className="grupo-barras" key={g.data} title={`${g.data} · Receitas ${moeda(g.receitas)} · Despesas ${moeda(g.despesas)}`}>
            <div className="par-barras"><span className="barra-receita" style={{ height: `${g.receitas / maximo * 100}%` }} /><span className="barra-despesa" style={{ height: `${g.despesas / maximo * 100}%` }} /></div>
            <small>{relatorio.porMes ? `${g.data.slice(5)}/${g.data.slice(2, 4)}` : `${g.data.slice(8)}/${g.data.slice(5, 7)}`}</small>
          </div>)}
        </div></div> : <div className="estado-vazio"><strong>Sem movimentos no período</strong><p>Escolha outra data ou registre uma receita ou despesa.</p></div>}
        <p className="nota-grafico">Exibe os dias ou meses com registros.</p>
      </section>
      <section className="superficie"><div className="titulo-painel"><h2>Despesas por categoria</h2></div>
        {relatorio.categorias.length ? <ul className="categorias-relatorio">{relatorio.categorias.map(([nome, valor]) => <li key={nome}>
          <div><strong>{nome}</strong><span>{moeda(valor)}</span></div><div className="trilho-categoria"><i style={{ width: `${valor / relatorio.despesas * 100}%` }} /></div>
          <small>{Math.round(valor / relatorio.despesas * 100)}% do total</small>
        </li>)}</ul> : <div className="estado-vazio"><strong>Sem despesas no período</strong><p>A divisão por categoria aparecerá aqui.</p></div>}
      </section>
    </div>
    <section className="superficie extrato"><div className="titulo-painel"><h2>Detalhes dos lançamentos</h2><span>{relatorio.registros.length} registros</span></div>
      {relatorio.registros.length ? <div className="tabela-rolagem"><table className="tabela-relatorio"><thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th>Categoria</th><th>Valor</th></tr></thead>
        <tbody>{relatorio.registros.map(r => <tr key={r.id}><td>{exibirData(r.data)}</td><td>{r.descricao}</td><td>{r.tipo === 'receita' ? 'Receita' : 'Despesa'}</td><td>{r.categoria || '—'}</td><td className={r.tipo}>{moeda(r.valor)}</td></tr>)}</tbody></table></div> : <p className="estado-texto">Nenhum lançamento para mostrar.</p>}
      {relatorio.semData > 0 && <p className="nota-grafico">{relatorio.semData} registro(s) antigo(s) sem data ficaram fora do relatório. Você pode editá-los em Gastos ou Receitas.</p>}
    </section>
  </>;
}
