import { useEffect, useState } from 'react';
import type { Questao } from '../types';
import { geminiDisponivel, perguntarGemini } from '../lib/gemini';
import { NOME_TOPICO } from '../data/edital';

const LETRAS = ['A', 'B', 'C', 'D', 'E'];

/** Depois de um erro: o Gemini explica por que a alternativa escolhida está errada, com um macete. */
export function ExplicarIA({ q, escolha }: { q: Questao; escolha: number | null }) {
  const [pode, setPode] = useState(false);
  const [estado, setEstado] = useState<'nada' | 'carregando' | 'ok' | 'erro'>('nada');
  const [texto, setTexto] = useState('');

  useEffect(() => {
    geminiDisponivel().then(setPode).catch(() => setPode(false));
  }, []);
  useEffect(() => {
    setEstado('nada');
    setTexto('');
  }, [q.id]);

  if (!pode) return null;

  async function pedir() {
    setEstado('carregando');
    try {
      const alts = q.alternativas.map((a, i) => `${LETRAS[i]}) ${a}`).join('\n');
      const prompt = `Você é um professor paciente que prepara um aluno iniciante para a prova FCC do Banestes (Analista de TI – Desenvolvimento de Sistemas).
Tópico: ${NOME_TOPICO[q.topico] ?? q.topico}.

Questão:
${q.enunciado}
${q.codigo ? '\nCódigo:\n' + q.codigo + '\n' : ''}
${alts}

Gabarito: ${LETRAS[q.correta]}. O aluno marcou: ${escolha === null ? '(não marcou)' : LETRAS[escolha]}.
Comentário oficial do app: ${q.explicacao}

Responda em português do Brasil, em no máximo 120 palavras, sem markdown pesado:
1. Por que a alternativa que o aluno marcou está errada (qual confusão provável ele fez).
2. A ideia central que resolve a questão, em uma frase.
3. Um macete curto para não cair nessa pegadinha de novo.
Não invente número de artigo, versão de norma ou dado que não esteja no comentário; se não tiver certeza, diga que é preciso conferir.`;
      setTexto(await perguntarGemini(prompt));
      setEstado('ok');
    } catch (e) {
      setTexto((e as Error).message);
      setEstado('erro');
    }
  }

  if (estado === 'nada') return <button className="btn" onClick={pedir}>🤖 Explicar meu erro com IA</button>;
  if (estado === 'carregando') return <p className="small muted">O Gemini está pensando…</p>;
  return (
    <div className="explic" style={{ whiteSpace: 'pre-wrap', borderLeft: '3px solid var(--primary)' }}>
      {estado === 'ok' ? (
        <>
          <div className="tiny" style={{ marginBottom: 4 }}>🤖 Explicação do Gemini · gerada por IA, confira na fonte em caso de dúvida</div>
          {texto}
        </>
      ) : (
        <>
          <span style={{ color: 'var(--bad)' }}>Não deu para explicar agora: {texto}</span>{' '}
          <button className="linkbtn tiny" style={{ display: 'inline', margin: 0 }} onClick={pedir}>tentar de novo</button>
        </>
      )}
    </div>
  );
}
