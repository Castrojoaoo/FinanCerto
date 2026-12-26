import { dataValida } from './datas';

export type Cartao = { id: string; nome: string; limite: number; fechamento: number; vencimento: number };
export type CompraCartao = { id: string; cartaoId: string; descricao: string; categoria: string; valor: number; parcelas: number; data: string };
export type DadosCartoes = { cartoes: Cartao[]; compras: CompraCartao[] };
export type Parcela = { compraId: string; descricao: string; categoria: string; numero: number; quantidade: number; valor: number };
export type Fatura = { id: string; cartaoId: string; mes: string; vencimento: string; parcelas: Parcela[]; total: number };

function deslocarMes(ano: number, mes: number, deslocamento: number) {
  const data = new Date(Date.UTC(ano, mes - 1 + deslocamento, 1));
  return { ano: data.getUTCFullYear(), mes: data.getUTCMonth() + 1 };
}

export function montarFaturas(dados: DadosCartoes): Fatura[] {
  const faturas = new Map<string, Fatura>();
  for (const compra of dados.compras) {
    const cartao = dados.cartoes.find(c => c.id === compra.cartaoId);
    if (!cartao || !dataValida(compra.data) || !Number.isSafeInteger(compra.parcelas) || compra.parcelas < 1 || compra.parcelas > 48 || compra.valor < compra.parcelas) continue;
    const [ano, mes, dia] = compra.data.split('-').map(Number);
    const ciclo = dia <= cartao.fechamento ? 0 : 1;
    const base = Math.floor(compra.valor / compra.parcelas);
    const resto = compra.valor % compra.parcelas;
    for (let i = 0; i < compra.parcelas; i++) {
      const referencia = deslocarMes(ano, mes, ciclo + 1 + i);
      const mesFatura = `${referencia.ano}-${String(referencia.mes).padStart(2, '0')}`;
      const ultimoDia = new Date(Date.UTC(referencia.ano, referencia.mes, 0)).getUTCDate();
      const vencimento = `${mesFatura}-${String(Math.min(cartao.vencimento, ultimoDia)).padStart(2, '0')}`;
      const id = `${cartao.id}:${mesFatura}`;
      const fatura = faturas.get(id) ?? { id, cartaoId: cartao.id, mes: mesFatura, vencimento, parcelas: [], total: 0 };
      const valor = base + (i < resto ? 1 : 0);
      fatura.parcelas.push({ compraId: compra.id, descricao: compra.descricao, categoria: compra.categoria, numero: i + 1, quantidade: compra.parcelas, valor });
      fatura.total += valor;
      faturas.set(id, fatura);
    }
  }
  return [...faturas.values()].sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.id.localeCompare(b.id));
}
