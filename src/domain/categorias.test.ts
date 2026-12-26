import { describe, expect, it } from 'vitest';
import { resumirDespesas } from './categorias';

describe('Resumo de despesas', () => {
  it('agrupa gastos, ignora receitas e inclui registros antigos', () => {
    const resumo = resumirDespesas([
      { tipo: 'despesa', valor: 300, categoria: 'Moradia' },
      { tipo: 'despesa', valor: 200, categoria: 'Moradia' },
      { tipo: 'despesa', valor: 500 },
      { tipo: 'receita', valor: 900 },
    ]);
    expect(resumo.total).toBe(1000);
    expect(resumo.categorias).toEqual([
      { categoria: 'Moradia', valor: 500, proporcao: .5 },
      { categoria: 'Sem categoria', valor: 500, proporcao: .5 },
    ]);
  });
  it('retorna resumo vazio quando não há despesas', () => {
    expect(resumirDespesas([])).toEqual({ total: 0, categorias: [] });
  });
});
