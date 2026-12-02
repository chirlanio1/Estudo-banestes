// Painel PROVA: ponte segura entre o app e o Gemini.
// A chave fica só no Supabase (Edge Functions > Secrets > GEMINI_API_KEY). O app nunca a vê.
// Opcional: secret GEMINI_MODEL para trocar o modelo (padrão abaixo).
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODELO_PADRAO = 'gemini-2.5-flash';
const LIMITE_PROMPT = 20000; // caracteres

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return resposta({ erro: 'Use POST.' }, 405);

  // só quem está logado no app usa a sua cota do Gemini
  const auth = req.headers.get('Authorization') ?? '';
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, anon ?? '', { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
  if (!u?.user) return resposta({ erro: 'Entre na sua conta no app (Configurações > Sincronização) para usar a IA.' }, 401);

  const chave = Deno.env.get('GEMINI_API_KEY');
  if (!chave) return resposta({ erro: 'Falta o secret GEMINI_API_KEY no Supabase (Edge Functions > Secrets).' }, 500);

  let corpo: { prompt?: string; json?: boolean };
  try {
    corpo = await req.json();
  } catch {
    return resposta({ erro: 'Pedido inválido.' }, 400);
  }
  const prompt = String(corpo.prompt ?? '').slice(0, LIMITE_PROMPT);
  if (!prompt) return resposta({ erro: 'Pedido vazio.' }, 400);

  const modelo = Deno.env.get('GEMINI_MODEL') || MODELO_PADRAO;
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: corpo.json ? 0.6 : 0.3, ...(corpo.json ? { responseMimeType: 'application/json' } : {}) }
    })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j?.error?.message ?? `HTTP ${r.status}`;
    return resposta({ erro: `Gemini recusou (${r.status}): ${msg}` }, 502);
  }
  const texto = (j?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
  if (!texto) return resposta({ erro: 'O Gemini não devolveu texto (pode ter bloqueado o pedido). Tente de novo.' }, 502);
  return resposta({ texto, modelo });
});
