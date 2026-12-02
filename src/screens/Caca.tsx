import { useEffect, useRef, useState } from 'react';
import { useNav } from '../App';
import { db } from '../db';
import { contexto, concluirSessao, iniciarSessao } from '../store';
import { novoCartao } from '../engine/srs';
import { embaralhar } from '../engine/selector';
import { CACA, multiplicador, registrarCaca } from '../engine/jogo';
import { AFIRMACOES, fichas, temErro, type Afirmacao } from '../data/pegadinhas';
import { NOME_TOPICO } from '../data/edital';

interface Jogada { a: Afirmacao; acertou: boolean; xp: number }

/** Caça à pegadinha: toque na palavra que torna a afirmação errada (ou diga que está correta). */
export function Caca() {
  const nav = useNav();
  const [rodada, setRodada] = useState<Afirmacao[] | null>(null);
  const [recorde, setRecorde] = useState(0);
  const [fase, setFase] = useState<'intro' | 'jogo' | 'fim'>('intro');
  const [i, setI] = useState(0);
  const [jogadas, setJogadas] = useState<Jogada[]>([]);
  const [combo, setCombo] = useState(0);
  const [toque, setToque] = useState<number | 'correta' | null>(null);
  const sessao = useRef<string | null>(null);

  useEffect(() => {
    (async () => {
      const ctx = await contexto();
      // peso de cada afirmação = prioridade do tópico (pontos fracos com mais peso no edital) + sorteio
      const prio = new Map(ctx.prios.map((p, k) => [p.topico, ctx.prios.length - k]));
      const vistas = (((await db.kv.get('caca-vistas'))?.v as string[]) ?? []);
      const nota = (a: Afirmacao) => (prio.get(a.topico) ?? 0) * (0.5 + Math.random()) * (vistas.includes(a.id) ? 0.5 : 1);
      const ordenadas = [...AFIRMACOES].sort((x, y) => nota(y) - nota(x));
      const comErro = ordenadas.filter(temErro).slice(0, CACA.rodada - 2);
      const corretas = ordenadas.filter((a) => !temErro(a)).slice(0, 2);
      setRodada(embaralhar([...comErro, ...corretas]));
      setRecorde(((await db.kv.get('recorde-caca'))?.v as number) ?? 0);
    })();
  }, []);

  async function comecar() {
    sessao.current = (await iniciarSessao('jogo')).id;
    setFase('jogo');
  }

  async function tocar(alvo: number | 'correta') {
    if (toque !== null || !rodada) return;
    const a = rodada[i];
    const fs = fichas(a.texto);
    const acertou = alvo === 'correta' ? !temErro(a) : fs[alvo]?.erro === true;
    const novoCombo = acertou ? combo + 1 : 0;
    const xp = acertou ? Math.round(CACA.xpAcerto * multiplicador(novoCombo)) : 0;
    setToque(alvo);
    setCombo(novoCombo);
    setJogadas((j) => [...j, { a, acertou, xp }]);
    if (!acertou) {
      // erro vira cartão de revisão espaçada
      const certa = temErro(a) ? a.texto.replace(/\[\[(.*?)\]\]/, `«${a.certo}»`) : a.texto;
      await db.cards.add({
        frente: 'Ache o erro: ' + a.texto.replace(/\[\[(.*?)\]\]/, '$1'),
        verso: (temErro(a) ? 'Correto: ' + certa : 'A afirmação está correta.') + '\n\n' + a.explic,
        topico: a.topico, fonte: 'erro', criado: Date.now(), introduzido: true, card: novoCartao()
      });
    }
  }

  function proxima() {
    setToque(null);
    if (i + 1 >= rodada!.length) setFase('fim');
    else setI(i + 1);
  }

  useEffect(() => {
    if (fase !== 'fim' || !sessao.current) return;
    const acertos = jogadas.filter((j) => j.acertou).length;
    registrarCaca(acertos, jogadas.reduce((s, j) => s + j.xp, 0), jogadas.map((j) => j.a.id));
    concluirSessao(sessao.current, 'minima');
    sessao.current = null;
  }, [fase]);

  if (!rodada) return <p className="muted">Escondendo as pegadinhas…</p>;

  if (fase === 'intro') {
    return (
      <div className="card hero" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 26, margin: '4px 0' }}>🔎 Caça à pegadinha</h2>
        <p>{rodada.length} afirmações no estilo FCC. Em quase todas há <b>uma</b> palavra ou trecho que a deixa errada.</p>
        <ul className="small" style={{ textAlign: 'left', margin: '0 auto 14px', maxWidth: 400, paddingLeft: 18 }}>
          <li>Toque no trecho errado. Se achar que está tudo certo, toque em “Está correta”.</li>
          <li>Acerto: {CACA.xpAcerto} XP. Três seguidos: ×1,5. Cinco seguidos: ×2.</li>
          <li>Errou? A afirmação corrigida vira cartão de revisão.</li>
          <li>As afirmações vêm dos seus tópicos mais fracos e de maior peso.</li>
        </ul>
        <p className="small" style={{ opacity: 0.85 }}>Seu recorde: <b>{recorde} XP</b></p>
        <button className="btn primary big" onClick={comecar}>Começar a caça</button>
      </div>
    );
  }

  if (fase === 'fim') {
    const acertos = jogadas.filter((j) => j.acertou).length;
    const xp = jogadas.reduce((s, j) => s + j.xp, 0);
    return (
      <div className="card hero" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 24, margin: '4px 0' }}>{xp > recorde ? 'Novo recorde!' : acertos >= CACA.acertoMissao ? 'Faro de fiscal!' : 'Caça concluída'}</h2>
        <p style={{ fontSize: 36, fontWeight: 800, margin: '6px 0' }}>+{xp} XP</p>
        <p>{acertos} de {jogadas.length} pegadinhas desarmadas{acertos >= CACA.acertoMissao ? ' · missão do dia cumprida' : ''}</p>
        {acertos < jogadas.length && <p className="small" style={{ opacity: 0.85 }}>{jogadas.length - acertos} viraram cartões na sua revisão.</p>}
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn primary" onClick={() => nav.ir({ r: 'jogo' })}>Caçar de novo</button>
          <button className="btn" style={{ background: 'transparent', color: 'inherit', borderColor: 'rgba(255,255,255,.4)' }} onClick={() => nav.ir({ r: 'hoje' })}>Voltar ao início</button>
        </div>
      </div>
    );
  }

  const a = rodada[i];
  const fs = fichas(a.texto);
  const ultima = jogadas[jogadas.length - 1];
  const xpTotal = jogadas.reduce((s, j) => s + j.xp, 0);
  return (
    <div>
      <div className="spread small" style={{ marginBottom: 6 }}>
        <span><b>{i + 1}</b> de {rodada.length}</span>
        <span>{combo >= 3 ? `🔥 ${combo} seguidas` : ''}</span>
        <span><b>{xpTotal}</b> XP</span>
      </div>
      <div className="card">
        <div className="small muted" style={{ marginBottom: 10 }}>{NOME_TOPICO[a.topico]} · toque no trecho errado</div>
        <p className="fichas">
          {fs.map((f, k) => {
            let cls = 'ficha';
            if (toque !== null) {
              if (f.erro) cls += ' erro';
              else if (toque === k) cls += ' tocada';
            }
            return <button key={k} className={cls} disabled={toque !== null} onClick={() => tocar(k)}>{f.t}</button>;
          })}
        </p>
        <button className={'btn big ' + (toque === 'correta' ? (temErro(a) ? 'danger' : 'primary') : '')} disabled={toque !== null} onClick={() => tocar('correta')} style={{ width: '100%' }}>
          ✓ Está correta
        </button>
        {toque !== null && ultima && (
          <div className="stack" style={{ marginTop: 12 }}>
            <div className={'pill ' + (ultima.acertou ? 'ok' : 'bad')} style={{ fontSize: 15 }}>
              {ultima.acertou ? `Pegadinha desarmada · +${ultima.xp} XP` : 'Essa passou: virou cartão'}
            </div>
            {temErro(a) && <p className="small" style={{ margin: 0 }}>O certo seria: <b>{a.certo}</b></p>}
            <div className="explic">{a.explic}</div>
            <button className="btn primary big" onClick={proxima}>{i + 1 >= rodada.length ? 'Ver resultado' : 'Próxima'}</button>
          </div>
        )}
      </div>
    </div>
  );
}
