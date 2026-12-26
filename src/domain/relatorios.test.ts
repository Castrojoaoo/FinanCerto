import { describe, expect, it } from 'vitest';
import { gerarRelatorio, intervaloPeriodo } from './relatorios';

describe('Relatórios financeiros', () => {
  it('calcula semanas e meses nas viradas de ano e em fevereiro', () => {
    expect(intervaloPeriodo('semanal', '2026-01-01')).toEqual({ inicio: '2025-12-29', fim: '2026-01-04' });
    expect(intervaloPeriodo('mensal', '2024-02-12')).toEqual({ inicio: '2024-02-01', fim: '2024-02-29' });
  });
  it('inclui as duas pontas do período e exclui registros sem data', () => {
    const resultado = gerarRelatorio([
      { data: '2026-01-01', tipo: 'receita', valor: 1000 },
      { data: '2026-01-31', tipo: 'despesa', valor: 350, categoria: 'Moradia' },
      { tipo: 'despesa', valor: 100 },
    ], { inicio: '2026-01-01', fim: '2026-01-31' });
    expect(resultado.saldo).toBe(650);
    expect(resultado.categorias).toEqual([['Moradia', 350]]);
    expect(resultado.semData).toBe(1);
    expect(resultado.registros).toHaveLength(2);
  });
  it('rejeita intervalo invertido', () => {
    expect(gerarRelatorio([], { inicio: '2026-02-01', fim: '2026-01-01' }).valido).toBe(false);
  });
});
