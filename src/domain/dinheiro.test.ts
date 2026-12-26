import { describe, expect, it } from 'vitest';
import { reaisParaCentavos } from './dinheiro';

describe('Conversão de reais para centavos', () => {
  it('aceita vírgula ou ponto decimal', () => {
    expect(reaisParaCentavos('12,50')).toBe(1250);
    expect(reaisParaCentavos('0.05')).toBe(5);
    expect(reaisParaCentavos('10')).toBe(1000);
  });
  it('recusa valores inválidos', () => {
    expect(() => reaisParaCentavos('12,345')).toThrow();
    expect(() => reaisParaCentavos('-1')).toThrow();
    expect(() => reaisParaCentavos('abc')).toThrow();
  });
});
