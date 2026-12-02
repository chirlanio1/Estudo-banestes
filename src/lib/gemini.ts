import { supabase } from '../sync/supabase';

/** O Gemini só é usado pela função segura no Supabase: a chave nunca fica no app. */
export async function geminiDisponivel(): Promise<boolean> {
  if (!navigator.onLine) return false;
  const sb = await supabase();
  if (!sb) return false;
  const { data } = await sb.auth.getSession();
  return !!data.session;
}

export async function perguntarGemini(prompt: string, json = false): Promise<string> {
  const sb = await supabase();
  if (!sb) throw new Error('A nuvem não está configurada.');
  const { data, error } = await sb.functions.invoke('gemini', { body: { prompt, json } });
  if (error) {
    // a função devolve { erro } com a explicação em português
    const ctx = (error as { context?: Response }).context;
    let msg = '';
    try {
      msg = ctx ? ((await ctx.json()) as { erro?: string }).erro ?? '' : '';
    } catch {
      /* corpo não era JSON */
    }
    if (!msg && /not found|404/i.test(error.message)) msg = 'A função "gemini" ainda não foi criada no Supabase (Edge Functions).';
    throw new Error(msg || error.message);
  }
  const texto = (data as { texto?: string; erro?: string })?.texto;
  if (!texto) throw new Error((data as { erro?: string })?.erro ?? 'Resposta vazia do Gemini.');
  return texto;
}

/** Tira cercas de código (```json ... ```) caso o modelo as inclua. */
export function jsonDe<T>(texto: string): T {
  const limpo = texto.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  return JSON.parse(limpo) as T;
}
