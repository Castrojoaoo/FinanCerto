export const paginas = [
  { id: 'inicio', nome: 'Início', caminho: 'M3 10l9-7 9 7v10H3z M9 20v-7h6v7' },
  { id: 'gastos', nome: 'Gastos', caminho: 'M4 7h16v13H4z M4 7l3-4h10l3 4 M15 12h5' },
  { id: 'receitas', nome: 'Receitas', caminho: 'M12 3v13m-5-5 5 5 5-5 M4 18v3h16v-3' },
  { id: 'cofre', nome: 'Cofre', caminho: 'M4 4h16v16H4z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 10v4m-2-2h4' },
  { id: 'cartoes', nome: 'Cartões', caminho: 'M3 6h18v13H3z M3 10h18 M6 15h5' },
  { id: 'relatorios', nome: 'Relatórios', caminho: 'M4 20h16 M7 16v-5m5 5V5m5 11V8' },
  { id: 'conta', nome: 'Conta', caminho: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2' },
] as const;
export type Pagina = typeof paginas[number]['id'] | 'admin';

export function paginaAtual(): Pagina {
  const hash = window.location.hash.slice(1);
  if (hash === 'admin') return 'admin';
  return paginas.find(p => p.id === hash)?.id ?? 'inicio';
}

export function Navegacao({ atual, isAdmin = false }: { atual: Pagina; isAdmin?: boolean }) {
  return <nav className="navegacao" aria-label="Menu principal">
    {paginas.map(p => <a key={p.id} href={`#${p.id}`} aria-current={atual === p.id ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={p.caminho} /></svg>
      <span>{p.nome}</span>
    </a>)}
    {isAdmin && <a key="admin" href="#admin" aria-current={atual === 'admin' ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4" /></svg>
      <span>Admin</span>
    </a>}
  </nav>;
}
