import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { registrarPerfil } from "../lib/usuarios";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  acessoBloqueado: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const ADMIN_EMAIL = "joao.almeidacas@gmail.com";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [acessoBloqueado, setAcessoBloqueado] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser?.email) {
        setUser(null);
        setLoading(false);
        return;
      }
      const ehAdmin = currentUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      registrarPerfil(currentUser.uid, currentUser.email)
        .then((bloqueado) => {
          if (bloqueado && !ehAdmin) {
            setAcessoBloqueado(true);
            setUser(null);
            void signOut(auth);
          } else {
            setAcessoBloqueado(false);
            setUser(currentUser);
          }
        })
        .catch(() => setUser(currentUser))
        .finally(() => setLoading(false));
    });
    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, acessoBloqueado, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return ctx;
}
