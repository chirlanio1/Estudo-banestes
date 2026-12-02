import { useEffect, useRef, useState } from 'react';
import { useNav } from '../App';
import { db } from '../db';
import type { Questao } from '../types';
import { concluirSessao, contexto, criarCartaoDeErro, iniciarSessao, registrarResposta } from '../store';
import { escolherQuestoes, embaralhar } from '../engine/selector';
import { RELAMPAGO, multiplicador, registrarPartida, xpDaResposta } from '../engine/jogo';
import { NOME_TOPICO } from '../data/edital';

const LETRAS = ['A', 'B', 'C', 'D', 'E'];

interface Jogada { q: Questao; escolha: number | null; correta: boolean; xp: number; ms: number }

/** Desafio relâmpago: 10 questões curtas contra o relógio. Um toque responde; erro vira cartão de revisão. */
export function Relampago() {
  const nav = useNav();
  const [fila, setFila] = useState<Questao[] | null>(null);
  const [recorde, setRecorde] = useState(0);
  const [fase, setFase] = useState<'intro' | 'jogo' | 'fim'>('intro');
  const [i, setI] = useState(0);
  const [jogadas, setJogadas] = useState<Jogada[]>([]);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<{ escolha: number | null; correta: boolean; xp: number } | null>(null);
  const [restante, setRestante] = useState(RELAMPAGO.segundos);
  const sessao = useRef<{ id: string; inicio: number } | null>(null);
  const t0 = useRef(0);
  const travado = useRef(false);

  useEffect(() => {
    (async () => {
      const ctx = await contexto();
      // tópicos mais urgentes, questões de dificuldade baixa e média (cabem no relógio)
      const tops = ctx.prios.slice(0, 10).map((p) => p.topico);
      const curtas = ctx.banco.filter((q) => q.dif <= 2);
      const sel = { qstate: ctx.qstate, thetaDe: ctx.thetaDe, agora: Date.now() };
      let qs = escolherQuestoes(curtas, tops, RELAMPAGO.questoes, sel);
      if (qs.length < RELAMPAGO.questoes) {
        const ja = new Set(qs.map((q) => q.id));
        qs = [...qs, ...escolherQuestoes(curtas, ctx.prios.map((p) => p.topico), RELAMPAGO.questoes - qs.length, { ...sel, excluir: ja })];
      }
      setFila(embaralhar(qs));
      setRecorde(((await db.kv.get('recorde-relampago'))?.v as number) ?? 0);
    })();
  }, []);

  // relógio da questão
  useEffect(() => {
    if (fase !== 'jogo' || feedback) return;
    const tm = setInterval(() => {
      const r = RELAMPAGO.segundos - Math.floor((Date.now() - t0.current) / 1000);
      setRestante(Math.max(0, r));
      if (r <= 0) responder(null);
    }, 250);
    return () => clearInterval(tm);
  });

  async function comecar() {
    const s = await iniciarSessao('jogo');
    sessao.current = { id: s.id, inicio: s.inicio };
    t0.current = Date.now();
    setRestante(RELAMPAGO.segundos);
    setFase('jogo');
  }

  async function responder(escolha: number | null) {
    if (travado.current || !fila) return;
    travado.current = true;
    const q = fila[i];
    const ms = Date.now() - t0.current;
    const r = await registrarResposta({
      q, escolha: escolha ?? -1, chute: false, ms, sessao: sessao.current!.id, pos: i,
      minutoSessao: (Date.now() - sessao.current!.inicio) / 60000, modo: 'jogo'
    });
    const novoCombo = r.correta ? combo + 1 : 0;
    const xp = xpDaResposta(r.correta, ms, novoCombo);
    if (!r.correta) {
      await criarCartaoDeErro(q);
      if (escolha === null) await db.attempts.update(r.attemptId, { causa: 'tempo' });
    }
    setCombo(novoCombo);
    setJogadas((j) => [...j, { q, escolha, correta: r.correta, xp, ms }]);
    setFeedback({ escolha, correta: r.correta, xp });
    setTimeout(() => {
      setFeedback(null);
      travado.current = false;
      if (i + 1 >= fila.length) terminar();
      else {
        setI(i + 1);
        t0.current = Date.now();
        setRestante(RELAMPAGO.segundos);
      }
    }, r.correta ? 900 : 1800);
  }

  async function terminar() {
    setFase('fim');
  }

  // grava a partida uma vez, ao chegar ao fim
  useEffect(() => {
    if (fase !== 'fim' || !sessao.current) return;
    const acertos = jogadas.filter((j) => j.correta).length;
    const xp = jogadas.reduce((a, j) => a + j.xp, 0);
    registrarPartida(acertos, xp);
    concluirSessao(sessao.current.id, 'minima');
    sessao.current = null;
  }, [fase]);

  if (!fila) return <p className="muted">Separando as questões…</p>;
  if (!fila.length) return <div className="card">Ainda não há questões suficientes. Importe questões em Mais &gt; Importar.</div>;

  if (fase === 'intro') {
    return (
      <div className="card hero" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 26, margin: '4px 0' }}>⚡ Desafio relâmpago</h2>
        <p>{fila.length} questões, {RELAMPAGO.segundos} segundos cada. Um toque responde.</p>
        <ul className="small" style={{ textAlign: 'left', margin: '0 auto 14px', maxWidth: 380, paddingLeft: 18 }}>
          <li>Acerto: 10 XP + bônus por rapidez.</li>
          <li>3 acertos seguidos: XP ×1,5. Cinco seguidos: ×2.</li>
          <li>Errou? Vira cartão de revisão. Nada se perde.</li>
          <li>As questões vêm dos seus pontos fracos com mais peso no edital.</li>
        </ul>
        <p className="small" style={{ opacity: 0.85 }}>Seu recorde: <b>{recorde} XP</b></p>
        <button className="btn primary big" onClick={comecar}>Começar</button>
      </div>
    );
  }

  if (fase === 'fim') {
    const acertos = jogadas.filter((j) => j.correta).length;
    const xp = jogadas.reduce((a, j) => a + j.xp, 0);
    const bateu = xp > recorde;
    return (
      <div>
        <div className="card hero" style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: 24, margin: '4px 0' }}>{bateu ? 'Novo recorde!' : acertos >= RELAMPAGO.acertoMissao ? 'Mandou bem!' : 'Partida concluída'}</h2>
          <p style={{ fontSize: 36, fontWeight: 800, margin: '6px 0' }}>+{xp} XP</p>
          <p>{acertos} de {jogadas.length} acertos{acertos >= RELAMPAGO.acertoMissao ? ' · missão do dia cumprida' : ''}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn primary" onClick={() => nav.ir({ r: 'jogo' })}>Jogar de novo</button>
            <button className="btn" style={{ background: 'transparent', color: 'inherit', borderColor: 'rgba(255,255,255,.4)' }} onClick={() => nav.ir({ r: 'hoje' })}>Voltar ao início</button>
          </div>
        </div>
        {jogadas.some((j) => !j.correta) && (
          <div className="card">
            <h2>Revise os erros (viraram cartões)</h2>
            {jogadas.filter((j) => !j.correta).map((j) => (
              <details key={j.q.id} style={{ marginBottom: 10 }}>
                <summary className="small"><b>{NOME_TOPICO[j.q.topico]}</b> · {j.escolha === null ? 'tempo esgotado' : `marcou ${LETRAS[j.escolha]}`}, certa {LETRAS[j.q.correta]}</summary>
                <p className="small">{j.q.enunciado}</p>
                <p className="small"><b>✔ {LETRAS[j.q.correta]}) {j.q.alternativas[j.q.correta]}</b></p>
                <div className="explic">{j.q.explicacao}</div>
              </details>
            ))}
          </div>
        )}
      </div>
    );
  }

  const q = fila[i];
  const pctTempo = (restante / RELAMPAGO.segundos) * 100;
  const xpTotal = jogadas.reduce((a, j) => a + j.xp, 0);
  return (
    <div>
      <div className="spread small" style={{ marginBottom: 6 }}>
        <span><b>{i + 1}</b> de {fila.length}</span>
        <span>{combo >= 3 ? `🔥 combo ${combo} · ×${multiplicador(combo).toString().replace('.', ',')}` : combo > 0 ? `combo ${combo}` : ''}</span>
        <span><b>{xpTotal}</b> XP</span>
      </div>
      <div className="relogio" aria-label={`${restante} segundos`}><i style={{ width: pctTempo + '%', background: restante <= 10 ? 'var(--bad)' : 'var(--accent)' }} /></div>
      <div className="card">
        <div className="small muted" style={{ marginBottom: 6 }}>{NOME_TOPICO[q.topico]} · {restante}s</div>
        <div className="enun">{q.enunciado}</div>
        {q.codigo && <pre className="code">{q.codigo}</pre>}
        <div>
          {q.alternativas.map((a, k) => {
            let cls = 'alt';
            if (feedback) {
              if (k === q.correta) cls += ' certa';
              else if (k === feedback.escolha) cls += ' errada';
            }
            return (
              <button key={k} className={cls} disabled={!!feedback} onClick={() => responder(k)}>
                <span className="l">{LETRAS[k]}</span>
                <span>{a}</span>
              </button>
            );
          })}
        </div>
        {feedback && (
          <div className={'pill ' + (feedback.correta ? 'ok' : 'bad')} style={{ fontSize: 15, marginTop: 8 }}>
            {feedback.correta ? `+${feedback.xp} XP` : feedback.escolha === null ? `Tempo! Certa: ${LETRAS[q.correta]}` : `Certa: ${LETRAS[q.correta]} · virou cartão`}
          </div>
        )}
      </div>
    </div>
  );
}
