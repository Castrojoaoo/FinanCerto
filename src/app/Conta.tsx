import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";

export function Conta() {
  const { user, loading, isAdmin, acessoBloqueado, login, register, logout } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return <p>A verificar sessão...</p>;
  }

  if (user) {
    return (
      <section className="superficie conta-formulario conta-ativa">
        <h2>Conta ativa</h2>
        <p>E-mail: {user.email}</p>
        {isAdmin && <p>Perfil: Administrador</p>}
        <button className="botao-discreto" type="button" onClick={() => void logout()}>
          Sair
        </button>
      </section>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password);
      }
    } catch {
      setError("Não foi possível autenticar. Verifica o e-mail e a palavra-passe.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="conta-pagina">
      <div className="titulo-pagina"><span className="sobretitulo"><span className="ponto" /> ÁREA PESSOAL</span><h1>Conta</h1><p>Seu espaço no FinanCerto.</p></div>
      <div className="conta-grade">
      <section className="conta-apresentacao">
        <div className="conta-ilustracao" aria-hidden="true"><svg viewBox="0 0 120 120" fill="none"><rect x="12" y="12" width="96" height="96" rx="28" fill="#ffffff12" stroke="#c0e4b466" /><circle cx="60" cy="46" r="15" fill="#c4e6b4" /><path d="M31 92c0-17 12-28 29-28s29 11 29 28" fill="#8cbd91" /></svg></div>
        <span className="etiqueta">FINANCERTO</span><h2>Seu espaço financeiro</h2><p>Acompanhe suas receitas, gastos e metas em um só lugar.</p><div className="conta-decoracao" aria-hidden="true" />
      </section>
      <section className="superficie conta-formulario">
      <div className="conta-abas" aria-label="Opções de conta">
        <button type="button" aria-pressed={mode === "login"} onClick={() => setMode("login")}>
          Entrar
        </button>
        <button type="button" aria-pressed={mode === "register"} onClick={() => setMode("register")}>
          Criar conta
        </button>
      </div>
      <h2>{mode === "login" ? "Acessar conta" : "Nova conta"}</h2>
        {acessoBloqueado && <p className="erro" role="alert">Seu acesso ao FinanCerto foi bloqueado pelo administrador.</p>}
      <p className="estado-texto">{mode === "login" ? "Informe seus dados para continuar." : "Preencha os campos para criar sua conta."}</p>
      <form className="campos-conta" onSubmit={(e) => void handleSubmit(e)}>
        <label>
          E-mail
          <input
            type="email"
            placeholder="voce@exemplo.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            placeholder="••••••••"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="erro" role="alert">{error}</p>}
        <button className="botao-primario conta-enviar" type="submit" disabled={submitting}>
          {submitting ? "A aguardar..." : mode === "login" ? "Entrar" : "Criar conta"}
        </button>
      </form>
      </section>
      </div>
    </div>
  );
}
