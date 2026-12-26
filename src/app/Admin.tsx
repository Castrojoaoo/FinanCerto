import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import {
  definirBloqueio,
  listarUsuarios,
  removerUsuario,
  type PerfilUsuario,
} from '../lib/usuarios';

function formatarData(iso: string): string {
  if (!iso) return '—';
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR');
}

export function Admin() {
  const { user, isAdmin } = useAuth();
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [acaoEmCurso, setAcaoEmCurso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      setUsuarios(await listarUsuarios());
    } catch {
      setErro(
        'Não foi possível listar os usuários. Confira se as regras do Firestore (arquivo firestore.rules do projeto) foram publicadas no console do Firebase.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void carregar();
  }, [isAdmin, carregar]);

  if (!isAdmin) {
    return (
      <section className="superficie conta-formulario">
        <h2>Área do administrador</h2>
        <p>Esta área é restrita ao administrador do FinanCerto.</p>
      </section>
    );
  }

  async function alternarBloqueio(perfil: PerfilUsuario) {
    setAcaoEmCurso(perfil.uid);
    setErro('');
    try {
      await definirBloqueio(perfil.uid, !perfil.bloqueado);
      await carregar();
    } catch {
      setErro('Não foi possível alterar o bloqueio deste usuário.');
    } finally {
      setAcaoEmCurso(null);
    }
  }

  async function remover(perfil: PerfilUsuario) {
    const confirmado = window.confirm(
      `Remover ${perfil.email}?\n\nOs dados financeiros serão apagados e o e-mail ficará bloqueado: a pessoa não conseguirá entrar nem criar outra conta com esse e-mail.`
    );
    if (!confirmado) return;
    setAcaoEmCurso(perfil.uid);
    setErro('');
    try {
      await removerUsuario(perfil);
      await carregar();
    } catch {
      setErro('Não foi possível remover este usuário.');
    } finally {
      setAcaoEmCurso(null);
    }
  }

  return (
    <div>
      <div className="titulo-pagina">
        <span className="sobretitulo"><span className="ponto" /> ADMINISTRAÇÃO</span>
        <h1>Usuários</h1>
        <p>Controle quem utiliza o FinanCerto: bloqueie o acesso ou remova quem você não quer no sistema.</p>
      </div>
      <section className="superficie admin-painel">
        <div className="admin-cabecalho">
          <strong>{usuarios.length} usuário(s) cadastrado(s)</strong>
          <button type="button" className="botao-discreto" onClick={() => void carregar()} disabled={carregando}>
            Atualizar lista
          </button>
        </div>
        {erro && <p className="erro" role="alert">{erro}</p>}
        {carregando ? (
          <p>Carregando usuários...</p>
        ) : usuarios.length === 0 ? (
          <p>Nenhum usuário registrado ainda. Cada pessoa aparece aqui depois do primeiro acesso.</p>
        ) : (
          <ul className="admin-lista">
            {usuarios.map((perfil) => {
              const ehVoce = perfil.uid === user?.uid;
              return (
                <li key={perfil.uid} className="admin-usuario">
                  <div className="admin-info">
                    <strong>{perfil.email}{ehVoce ? ' (você)' : ''}</strong>
                    <span>
                      {perfil.bloqueado ? 'Bloqueado' : 'Ativo'} · Cadastro: {formatarData(perfil.criadoEm)} · Último acesso: {formatarData(perfil.ultimoAcesso)}
                    </span>
                  </div>
                  {!ehVoce && (
                    <div className="admin-acoes">
                      <button
                        type="button"
                        className="botao-discreto"
                        disabled={acaoEmCurso === perfil.uid}
                        onClick={() => void alternarBloqueio(perfil)}
                      >
                        {perfil.bloqueado ? 'Desbloquear' : 'Bloquear'}
                      </button>
                      <button
                        type="button"
                        className="botao-discreto admin-remover"
                        disabled={acaoEmCurso === perfil.uid}
                        onClick={() => void remover(perfil)}
                      >
                        Remover
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="texto-suave">
          Remover apaga os dados da pessoa e bloqueia o e-mail dela no sistema. Para apagar também a conta de login, use o console do Firebase em Authentication.
        </p>
      </section>
    </div>
  );
}
