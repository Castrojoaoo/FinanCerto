/** Converte reais com até duas casas decimais em centavos inteiros. */
export function reaisParaCentavos(valor: string): number {
  const partes = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(valor.trim());
  if (!partes) throw new Error('Informe um valor em reais válido.');
  const centavos = Number(partes[1]) * 100 + Number((partes[2] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(centavos)) throw new Error('Valor fora do intervalo permitido.');
  return centavos;
}
