import { describe, expect, it } from 'vitest';
import { montarFaturas, type DadosCartoes } from './cartoes';

const dados: DadosCartoes = {
  cartoes: [{ id: 'c', nome: 'Principal', limite: 100000, fechamento: 20, vencimento: 10 }],
  compras: [{ id: 'p', cartaoId: 'c', descricao: 'Compra', categoria: 'Compras', valor: 10000, parcelas: 3, data: '2025-12-21' }],
};

describe('Faturas de cartão', () => {
  it('distribui centavos e atravessa a virada do ano', () => {
    const faturas = montarFaturas(dados);
    expect(faturas.map(f => f.vencimento)).toEqual(['2026-02-10', '2026-03-10', '2026-04-10']);
    expect(faturas.map(f => f.total)).toEqual([3334, 3333, 3333]);
  });
  it('agrupa compras no fechamento e limita o vencimento ao último dia do mês', () => {
    const faturas = montarFaturas({ cartoes: [{ ...dados.cartoes[0], vencimento: 31 }], compras: [
      { ...dados.compras[0], data: '2026-01-20', parcelas: 1 },
      { ...dados.compras[0], id: 'p2', data: '2026-01-02', parcelas: 1, valor: 500 },
    ] });
    expect(faturas).toHaveLength(1);
    expect(faturas[0].vencimento).toBe('2026-02-28');
    expect(faturas[0].total).toBe(10500);
  });
});
