import { useEffect, useRef, useState, type FormEvent } from 'react';
import { reaisParaCentavos } from '../domain/dinheiro';
import { dataLocal, dataValida } from '../domain/datas';
import { categoriasDespesas } from '../domain/categorias';
import { VisaoGeral, TelaGastos, TelaReceitas, type Lancamento } from './Visoes';
import { FundoFinanceiro } from './FundoFinanceiro';
import { Cofre, saldoCofre, type CofreDados } from './Cofre';
import { Navegacao, paginaAtual, type Pagina } from './Navegacao';
import { Cartoes } from './Cartoes';
import { Relatorios } from './Relatorios';
import { Conta } from './Conta';
import { Admin } from './Admin';
import { useAuth } from '../auth/AuthContext';
import { carregarDadosNuvem, salvarDadosNuvem } from '../lib/firestoreSync';
import type { Fatura } from '../domain/cartoes';
import './estilo.css';
import './visoes.css';

type Tema = 'claro' | 'escuro';
type CartoesEstado = Parameters<typeof Cartoes>[0]['dados'];

const COFRE_VAZIO: CofreDados = {
  meta: 0,
  movimentos: [],
};

const CARTOES_VAZIO = {
  cartoes: [],
  compras: [],
  faturas: [],
} as unknown as CartoesEstado;

function normalizarCofre(dados: unknown): CofreDados {
  if (!dados || typeof dados !== 'object') return COFRE_VAZIO;
  const obj = dados as Record<string, unknown>;
  const metaNumero = typeof obj.meta === 'number' && Number.isFinite(obj.meta) ? obj.meta : 0;
  const movimentos = Array.isArray(obj.movimentos)
    ? obj.movimentos.filter(
        (m): m is { valor: number; data: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as { valor?: unknown }).valor === 'number' &&
          Number.isFinite((m as { valor: number }).valor) &&
          typeof (m as { data?: unknown }).data === 'string'
      )
    : [];
  return {
    meta: metaNumero,
    movimentos,
  };
}

function normalizarCartoes(dados: unknown): CartoesEstado {
  if (!dados || typeof dados !== 'object') return CARTOES_VAZIO;
  const obj = dados as Record<string, unknown>;
  return {
    ...obj,
    cartoes: Array.isArray(obj.cartoes) ? obj.cartoes : [],
    compras: Array.isArray(obj.compras) ? obj.compras : [],
    faturas: Array.isArray(obj.faturas) ? obj.faturas : [],
  } as CartoesEstado;
}

function saldoCofreSeguro(dados: CofreDados): number {
  try {
    const total = saldoCofre(dados);
    return Number.isFinite(total) ? total : 0;
  } catch {
    return 0;
  }
}

function lerTema(): Tema {
  try {
    return localStorage.getItem('financerto-tema') === 'escuro' ? 'escuro' : 'claro';
  } catch {
    return 'claro';
  }
}

function salvarTema(tema: Tema) {
  try {
    localStorage.setItem('financerto-tema', tema);
  } catch {
    /* Ignora se o navegador bloquear o tema. */
  }
}

function Icone({ nome, tamanho = 20 }: { nome: 'sol' | 'lua' | 'mais' | 'lista'; tamanho?: number }) {
  const caminhos = {
    sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" /></>,
    lua: <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />,
    mais: <path d="M12 5v14M5 12h14" />,
    lista: <><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 8h6m-6 4h6m-6 4h3" /></>,
  };
  return <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{caminhos[nome]}</svg>;
}

export function App() {
  const { user, loading, isAdmin } = useAuth();
  const [tema, setTema] = useState<Tema>(lerTema);
  const [pagina, setPagina] = useState<Pagina>(paginaAtual);

  const [cofre, setCofre] = useState<CofreDados>(COFRE_VAZIO);
  const [cartoes, setCartoes] = useState<CartoesEstado>(CARTOES_VAZIO);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);

  const [carregandoDados, setCarregandoDados] = useState(false);
  const [erroSync, setErroSync] = useState('');

  const [formulario, setFormulario] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [data, setData] = useState(dataLocal);
  const [tipo, setTipo] = useState<Lancamento['tipo']>('despesa');
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [categoria, setCategoria] = useState<string>('Alimentação');
  const [categoriaPersonalizada, setCategoriaPersonalizada] = useState('');
  const [erro, setErro] = useState('');

  const uidProntoRef = useRef<string | null>(null);
  const ignorarProximoSaveRef = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    salvarTema(tema);
  }, [tema]);

  useEffect(() => {
    const mudarPagina = () => {
      setPagina(paginaAtual());
      setFormulario(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', mudarPagina);
    return () => window.removeEventListener('hashchange', mudarPagina);
  }, []);

  // Carrega somente da nuvem ao logar; ao sair, limpa os dados da memória.
  useEffect(() => {
    if (!user) {
      uidProntoRef.current = null;
      ignorarProximoSaveRef.current = false;
      setLancamentos([]);
      setCofre(COFRE_VAZIO);
      setCartoes(CARTOES_VAZIO);
      setFormulario(false);
      setErroSync('');
      setCarregandoDados(false);
      return;
    }

    let ativo = true;
    uidProntoRef.current = null;
    setCarregandoDados(true);
    setErroSync('');

    carregarDadosNuvem(user.uid)
      .then((nuvem) => {
        if (!ativo) return;
        ignorarProximoSaveRef.current = true;
        if (nuvem) {
          setLancamentos(Array.isArray(nuvem.lancamentos) ? nuvem.lancamentos : []);
          setCofre(normalizarCofre(nuvem.cofre));
          setCartoes(normalizarCartoes(nuvem.cartoes));
        } else {
          setLancamentos([]);
          setCofre(COFRE_VAZIO);
          setCartoes(CARTOES_VAZIO);
        }
        uidProntoRef.current = user.uid;
      })
      .catch(() => {
        if (!ativo) return;
        setErroSync('Não foi possível carregar seus dados da nuvem. Verifique sua conexão.');
      })
      .finally(() => {
        if (ativo) setCarregandoDados(false);
      });

    return () => {
      ativo = false;
    };
  }, [user]);

  // Salva alterações somente no Firestore.
  useEffect(() => {
    if (!user || uidProntoRef.current !== user.uid) return;
    if (ignorarProximoSaveRef.current) {
      ignorarProximoSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      salvarDadosNuvem(user.uid, {
        lancamentos,
        cofre: cofre as unknown as Record<string, unknown>,
        cartoes: cartoes as unknown as Record<string, unknown>,
      })
        .then(() => setErroSync(''))
        .catch(() => setErroSync('Falha ao salvar na nuvem. Tente novamente.'));
    }, 500);

    return () => window.clearTimeout(timer);
  }, [user, lancamentos, cofre, cartoes]);

  const saldo = lancamentos.reduce(
    (total, item) => total + (item.tipo === 'receita' ? item.valor : -item.valor),
    0
  );
  const reservaCofre = saldoCofreSeguro(cofre);

  function pagarFatura(fatura: Fatura): string | null {
    if (lancamentos.some(l => l.faturaId === fatura.id)) return 'Esta fatura já foi paga.';
    if (reservaCofre > 0 && saldo - fatura.total < reservaCofre) {
      return 'Retire uma quantia do cofre antes de registrar este pagamento.';
    }
    const listaCartoes = Array.isArray((cartoes as { cartoes?: Array<{ id: string; nome: string }> }).cartoes)
      ? (cartoes as { cartoes: Array<{ id: string; nome: string }> }).cartoes
      : [];
    const nome = listaCartoes.find(c => c.id === fatura.cartaoId)?.nome ?? 'Cartão';
    const registro: Lancamento = {
      id: `pagamento-${fatura.id}`,
      descricao: `Fatura ${nome} · ${fatura.mes}`,
      valor: fatura.total,
      tipo: 'despesa',
      categoria: 'Cartão de crédito',
      data: dataLocal(),
      faturaId: fatura.id,
    };
    setLancamentos(atuais => [registro, ...atuais]);
    return null;
  }

  function abrirLancamento(novoTipo: Lancamento['tipo'] = 'despesa') {
    if (!user) return;
    setEditando(null); setData(dataLocal()); setCategoria('Alimentação'); setCategoriaPersonalizada('');
    setTipo(novoTipo); setDescricao(''); setValor(''); setErro(''); setFormulario(true);
  }

  function editarLancamento(item: Lancamento) {
    if (!user) return;
    setEditando(item.id); setTipo(item.tipo); setDescricao(item.descricao);
    setValor((item.valor / 100).toFixed(2).replace('.', ',')); setData(item.data ?? '');
    const conhecida = categoriasDespesas.some(c => c === item.categoria);
    setCategoria(conhecida ? item.categoria! : item.categoria ? 'Personalizada' : 'Outros');
    setCategoriaPersonalizada(conhecida ? '' : item.categoria ?? '');
    setErro(''); setFormulario(true);
  }

  function adicionar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    try {
      const centavos = reaisParaCentavos(valor);
      if (!descricao.trim() || centavos <= 0) throw new Error('Preencha a descrição e informe um valor maior que zero.');
      if (!dataValida(data)) throw new Error('Informe uma data válida.');
      const anterior = lancamentos.find(l => l.id === editando);
      const efeitoAnterior = anterior ? (anterior.tipo === 'receita' ? anterior.valor : -anterior.valor) : 0;
      const novoSaldo = saldo - efeitoAnterior + (tipo === 'receita' ? centavos : -centavos);
      if (reservaCofre > 0 && novoSaldo < reservaCofre) {
        throw new Error('Parte do saldo está no cofre. Retire uma quantia do cofre antes de usar esse valor.');
      }
      const categoriaFinal = categoria === 'Personalizada' ? categoriaPersonalizada.trim() : categoria;
      if (tipo === 'despesa' && !categoriaFinal) throw new Error('Informe o nome da categoria.');
      const id = editando ?? globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const registro: Lancamento = {
        id,
        descricao: descricao.trim(),
        valor: centavos,
        tipo,
        data,
        ...(tipo === 'despesa' ? { categoria: categoriaFinal } : {}),
      };
      setLancamentos(atuais => editando ? atuais.map(l => l.id === editando ? registro : l) : [registro, ...atuais]);
      setDescricao(''); setValor(''); setErro(''); setFormulario(false); setEditando(null);
      setCategoria('Alimentação'); setCategoriaPersonalizada('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Confira os dados informados.');
    }
  }

  return (
    <div className="pagina">
      <FundoFinanceiro />
      <header className="cabecalho">
        <div className="barra">
          <div className="marca" aria-label="FinanCerto">
            <span className="simbolo" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M8 22V16M16 22V11M24 22V6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg></span>
            <span>Finan<span className="marca-destaque">Certo</span></span>
          </div>
          {user && <Navegacao atual={pagina} isAdmin={isAdmin} />}
          <button
            className="alternar"
            type="button"
            onClick={() => setTema(tema === 'claro' ? 'escuro' : 'claro')}
            aria-label={tema === 'claro' ? 'Ativar tema escuro' : 'Ativar tema claro'}
            title={tema === 'claro' ? 'Tema escuro' : 'Tema claro'}
          >
            <Icone nome={tema === 'claro' ? 'lua' : 'sol'} />
          </button>
        </div>
      </header>
      <main className="conteudo">
        {loading || (user && carregandoDados) ? (
          <p>Carregando dados da nuvem...</p>
        ) : !user ? (
          <Conta />
        ) : (
          <>
            {erroSync && <p role="alert" className="erro">{erroSync}</p>}
            {pagina === 'inicio' && <VisaoGeral lancamentos={lancamentos} abrir={abrirLancamento} reservado={reservaCofre} />}
            {pagina === 'gastos' && <TelaGastos lancamentos={lancamentos} abrir={abrirLancamento} editar={editarLancamento} />}
            {pagina === 'receitas' && <TelaReceitas lancamentos={lancamentos} abrir={abrirLancamento} editar={editarLancamento} />}
            {pagina === 'cofre' && <Cofre dados={normalizarCofre(cofre)} atualizar={setCofre} saldo={saldo} />}
            {pagina === 'cartoes' && <Cartoes dados={normalizarCartoes(cartoes)} atualizar={setCartoes} lancamentos={lancamentos} pagar={pagarFatura} />}
            {pagina === 'relatorios' && <Relatorios lancamentos={lancamentos} />}
            {pagina === 'conta' && <Conta />}
                      {pagina === 'admin' && <Admin />}
          </>
        )}
      </main>
      {user && formulario && (
        <div className="fundo-modal" onClick={() => setFormulario(false)}>
          <dialog open className="modal" aria-labelledby="titulo-form" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') setFormulario(false); }}>
            <h2 id="titulo-form">{editando ? 'Editar lançamento' : 'Novo lançamento'}</h2>
            <form onSubmit={adicionar}>
              <label>Tipo<select value={tipo} onChange={e => setTipo(e.target.value as Lancamento['tipo'])}><option value="despesa">Despesa</option><option value="receita">Receita</option></select></label>
              <label>Descrição<input autoFocus required maxLength={100} value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Ex.: Mercado" /></label>
              {tipo === 'despesa' && (
                <label>Categoria<select value={categoria} onChange={e => setCategoria(e.target.value)}>
                  {categoriasDespesas.map(nome => <option key={nome} value={nome}>{nome}</option>)}
                  <option value="Personalizada">Criar categoria personalizada</option>
                </select></label>
              )}
              {tipo === 'despesa' && categoria === 'Personalizada' && (
                <label>Nome da categoria<input required maxLength={40} value={categoriaPersonalizada} onChange={e => setCategoriaPersonalizada(e.target.value)} placeholder="Ex.: Pets" /></label>
              )}
              <label>Valor em reais<input required inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} placeholder="0,00" /></label>
              <label>Data<input type="date" required value={data} onChange={e => setData(e.target.value)} /></label>
              {erro && <p role="alert" className="erro">{erro}</p>}
              <div className="botoes-form">
                <button type="button" className="cancelar" onClick={() => setFormulario(false)}>Cancelar</button>
                <button type="submit" className="salvar">Salvar</button>
              </div>
            </form>
          </dialog>
        </div>
      )}
    </div>
  );
}
