export function dataLocal(agora = new Date()): string {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function dataValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T12:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export function exibirData(valor?: string): string {
  if (!valor || !dataValida(valor)) return 'Sem data';
  const [ano, mes, dia] = valor.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function filtrarPeriodo<T extends { data?: string }>(itens: T[], mes: string): T[] {
  return itens.filter(item => !mes || item.data?.startsWith(`${mes}-`));
}
