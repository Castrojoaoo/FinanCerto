export const categoriasDespesas = ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Lazer', 'Educação', 'Compras', 'Outros'] as const;

type DespesaCategoriza = { tipo: 'receita' | 'despesa'; valor: number; categoria?: string };

/** Soma despesas por categoria, incluindo registros antigos sem categoria. */
export function resumirDespesas(lancamentos: DespesaCategoriza[]) {
  const totais = new Map<string, number>();
  for (const item of lancamentos) {
    if (item.tipo !== 'despesa') continue;
    const categoria = item.categoria?.trim() || 'Sem categoria';
    totais.set(categoria, (totais.get(categoria) ?? 0) + item.valor);
  }
  const total = [...totais.values()].reduce((soma, valor) => soma + valor, 0);
  return {
    total,
    categorias: [...totais.entries()].map(([categoria, valor]) => ({ categoria, valor, proporcao: valor / total }))
      .sort((a, b) => b.valor - a.valor),
  };
}
