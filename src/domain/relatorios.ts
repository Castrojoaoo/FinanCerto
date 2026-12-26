import { dataValida } from './datas';

export type Periodo = 'diario' | 'semanal' | 'mensal' | 'personalizado';
export type Intervalo = { inicio: string; fim: string };
type Registro = { data?: string; valor: number; tipo: 'receita' | 'despesa'; categoria?: string };

function deslocarDia(data: string, dias: number) {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function intervaloPeriodo(periodo: Exclude<Periodo, 'personalizado'>, referencia: string): Intervalo {
  if (!dataValida(referencia)) throw new Error('Data inválida.');
  if (periodo === 'diario') return { inicio: referencia, fim: referencia };
  if (periodo === 'semanal') {
    const dia = new Date(`${referencia}T12:00:00Z`).getUTCDay();
    const inicio = deslocarDia(referencia, -((dia + 6) % 7));
    return { inicio, fim: deslocarDia(inicio, 6) };
  }
  const [ano, mes] = referencia.split('-').map(Number);
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const prefixo = `${ano}-${String(mes).padStart(2, '0')}`;
  return { inicio: `${prefixo}-01`, fim: `${prefixo}-${ultimo}` };
}

export function gerarRelatorio<T extends Registro>(itens: T[], intervalo: Intervalo) {
  const valido = dataValida(intervalo.inicio) && dataValida(intervalo.fim) && intervalo.inicio <= intervalo.fim;
  const registros = valido ? itens.filter(i => i.data && dataValida(i.data) && i.data >= intervalo.inicio && i.data <= intervalo.fim) : [];
  let receitas = 0, despesas = 0;
  const categorias = new Map<string, number>();
  const grupos = new Map<string, { receitas: number; despesas: number }>();
  const dias = valido ? Math.round((Date.parse(intervalo.fim) - Date.parse(intervalo.inicio)) / 86400000) + 1 : 0;
  const porMes = dias > 62;
  for (const item of registros) {
    if (item.tipo === 'receita') receitas += item.valor;
    else { despesas += item.valor; const nome = item.categoria || 'Sem categoria'; categorias.set(nome, (categorias.get(nome) ?? 0) + item.valor); }
    const chave = porMes ? item.data!.slice(0, 7) : item.data!;
    const grupo = grupos.get(chave) ?? { receitas: 0, despesas: 0 };
    if (item.tipo === 'receita') grupo.receitas += item.valor; else grupo.despesas += item.valor;
    grupos.set(chave, grupo);
  }
  return { valido, registros: [...registros].sort((a, b) => b.data!.localeCompare(a.data!)), receitas, despesas, saldo: receitas - despesas,
    porMes, grupos: [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([data, valores]) => ({ data, ...valores })),
    categorias: [...categorias.entries()].sort((a, b) => b[1] - a[1]), semData: itens.filter(i => !i.data || !dataValida(i.data)).length };
}

