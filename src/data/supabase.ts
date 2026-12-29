import type { SupabaseClient } from '@supabase/supabase-js';
import type { Remoto, RegistroRemoto } from './sincronizar';

const url = import.meta.env.VITE_SUPABASE_URL;
const chavePublica = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** Sem as duas variáveis, o app funciona só no aparelho. */
export const temNuvem = Boolean(url && chavePublica);

let cliente: Promise<SupabaseClient> | null = null;

export function obterSupabase(): Promise<SupabaseClient> {
  cliente ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, chavePublica!));
  return cliente;
}

/** O botão do Google só aparece depois de o provedor ser ligado no Supabase. */
export async function googleDisponivel(): Promise<boolean> {
  try {
    const resposta = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: chavePublica! } });
    return Boolean((await resposta.json()).external?.google);
  } catch {
    return false;
  }
}

export async function entrarComGoogle(): Promise<string | null> {
  const supabase = await obterSupabase();
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/` } });
  return error ? error.message : null;
}

export function remotoSupabase(supabase: SupabaseClient, usuario: string): Remoto {
  return {
    async enviar(registros) {
      const { error } = await supabase
        .from('registros')
        .upsert(registros.map((r) => ({ ...r, user_id: usuario })), { onConflict: 'user_id,colecao,id' });
      if (error) throw new Error(error.message);
    },
    async baixar(desde, inicio, quantidade) {
      let consulta = supabase
        .from('registros')
        .select('colecao,id,dados,atualizado_em,apagado,sincronizado_em')
        .eq('user_id', usuario)
        .order('sincronizado_em')
        .order('colecao')
        .order('id')
        .range(inicio, inicio + quantidade - 1);
      if (desde) consulta = consulta.gte('sincronizado_em', desde);
      const { data, error } = await consulta;
      if (error) throw new Error(error.message);
      return data as RegistroRemoto[];
    },
  };
}
