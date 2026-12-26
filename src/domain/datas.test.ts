import { describe, expect, it } from 'vitest';
import { dataLocal, dataValida, exibirData, filtrarPeriodo } from './datas';

describe('Datas dos lançamentos', () => {
  it('formata a data local e rejeita dias inexistentes', () => {
    expect(dataLocal(new Date(2026, 1, 3, 12))).toBe('2026-02-03');
    expect(dataValida('2024-02-29')).toBe(true);
    expect(dataValida('2025-02-29')).toBe(false);
    expect(dataValida('2026-13-01')).toBe(false);
  });
  it('preserva registros antigos sem data', () => {
    const itens = [{ data: '2026-02-03' }, {}];
    expect(filtrarPeriodo(itens, '')).toHaveLength(2);
    expect(filtrarPeriodo(itens, '2026-02')).toEqual([itens[0]]);
    expect(exibirData()).toBe('Sem data');
    expect(exibirData('2026-02-03')).toBe('03/02/2026');
  });
});
