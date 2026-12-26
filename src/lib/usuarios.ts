import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';

export type PerfilUsuario = {
  uid: string;
  email: string;
  criadoEm: string;
  ultimoAcesso: string;
  bloqueado: boolean;
};

function idEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function registrarPerfil(uid: string, email: string): Promise<boolean> {
  const emailNormalizado = idEmail(email);
  const bloqueioRef = doc(db, 'bloqueados', emailNormalizado);
  const bloqueio = await getDoc(bloqueioRef);
  if (bloqueio.exists()) return true;

  const ref = doc(db, 'usuarios', uid);
  const snap = await getDoc(ref);
  const agora = new Date().toISOString();
  if (!snap.exists()) {
    await setDoc(ref, {
      email: emailNormalizado,
      criadoEm: agora,
      ultimoAcesso: agora,
      bloqueado: false,
    });
    return false;
  }
  const dados = snap.data() as Partial<PerfilUsuario>;
  await updateDoc(ref, { email: emailNormalizado, ultimoAcesso: agora });
  return dados.bloqueado === true;
}

export async function listarUsuarios(): Promise<PerfilUsuario[]> {
  const snap = await getDocs(collection(db, 'usuarios'));
  return snap.docs
    .map((d) => {
      const dados = d.data() as Partial<PerfilUsuario>;
      return {
        uid: d.id,
        email: typeof dados.email === 'string' ? dados.email : '(sem e-mail)',
        criadoEm: typeof dados.criadoEm === 'string' ? dados.criadoEm : '',
        ultimoAcesso: typeof dados.ultimoAcesso === 'string' ? dados.ultimoAcesso : '',
        bloqueado: dados.bloqueado === true,
      };
    })
    .sort((a, b) => a.email.localeCompare(b.email));
}

export async function definirBloqueio(uid: string, bloqueado: boolean): Promise<void> {
  await updateDoc(doc(db, 'usuarios', uid), { bloqueado });
}

export async function removerUsuario(perfil: PerfilUsuario): Promise<void> {
  await setDoc(doc(db, 'bloqueados', idEmail(perfil.email)), {
    email: idEmail(perfil.email),
    removidoEm: new Date().toISOString(),
  });
  await deleteDoc(doc(db, 'usuarios', perfil.uid, 'dados', 'principal')).catch(() => undefined);
  await deleteDoc(doc(db, 'usuarios', perfil.uid));
}

export async function desbloquearEmail(email: string): Promise<void> {
  await deleteDoc(doc(db, 'bloqueados', idEmail(email)));
}
