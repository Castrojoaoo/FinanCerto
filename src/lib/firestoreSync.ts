import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { Lancamento } from '../app/Visoes';

export type DadosNuvem = {
  lancamentos: Lancamento[];
  cofre: Record<string, unknown>;
  cartoes: Record<string, unknown>;
  atualizadoEm: string;
};

export async function carregarDadosNuvem(uid: string): Promise<DadosNuvem | null> {
  const ref = doc(db, 'usuarios', uid, 'dados', 'principal');
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data() as Partial<DadosNuvem>;
  return {
    lancamentos: Array.isArray(data.lancamentos) ? data.lancamentos : [],
    cofre: data.cofre && typeof data.cofre === 'object' ? data.cofre : {},
    cartoes: data.cartoes && typeof data.cartoes === 'object' ? data.cartoes : {},
    atualizadoEm: typeof data.atualizadoEm === 'string' ? data.atualizadoEm : '',
  };
}

export async function salvarDadosNuvem(
  uid: string,
  dados: Omit<DadosNuvem, 'atualizadoEm'>
): Promise<void> {
  const ref = doc(db, 'usuarios', uid, 'dados', 'principal');
  await setDoc(
    ref,
    {
      ...dados,
      atualizadoEm: new Date().toISOString(),
    },
    { merge: true }
  );
}