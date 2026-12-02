import { useEffect, useRef, useState } from 'react';
import { useNav } from '../App';
import { db } from '../db';
import type { Questao } from '../types';
import { concluirSessao, contexto, criarCartaoDeErro, iniciarSessao, registrarResposta } from '../store';
import { embaralhar } from '../engine/selector';
import { useAsync } from '../lib/hooks';
import { BLOCOS, BLOCO_POR_ID, NOME_TOPICO } from '../data/edital';
import { CHEFAO, estadoTerritorio, registrarChefao, type Territorio } from '../engine/jogo';

const LETRAS = ['A', 'B', 'C', 'D', 'E'];
const ICONE: Record<Territorio, string> = { novo: '·', explorando: '👣', conquistado: '★' };

/** Mapa do edital: cada subtópico é um território; cada disciplina termina num chefão. */
export function Mapa() {
  const nav = useNav();
  const [dados] = useAsync(async () => {
    const ctx = await contexto();
    const chefoes = ((await db.kv.get('chefoes'))?.v as Record<string, string>) ?? {};
    const porTopico = new Map(ctx.prios.map((p) => [p.topico, p]));
    return { porTopico, chefoes };
  });
  if (!dados) return <p className="muted">Desenhando o mapa…</p>;
  const { porTopico, chefoes } = dados;

  const regioes = [...BLOCOS].sort((a, b) => (a.prova === b.prova ? b.questoes - a.questoes : a.prova === 'E' ? -1 : 1)).map((b) => {
    const ts = b.subtopicos.map((s) => {
      const p = porTopico.get(s.id);
      return { s, est: estadoTerritorio(p?.n ?? 0, p?.dominio ?? 0), dom: p?.dominio ?? 0 };
    });
    const conquistados = ts.filter((t) => t.est === 'conquistado').length;
    const explorados = ts.filter((t) => t.est !== 'novo').length;
    const liberado = explorados / ts.length >= CHEFAO.liberaCom;
    return { b, ts, conquistados, explorados, liberado, derrotado: chefoes[b.id] };
  });
  const totalT = regioes.reduce((a, r) => a + r.ts.length, 0);
  const totalC = regioes.reduce((a, r) => a + r.conquistados, 0);
  const totalChef = regioes.filter((r) => r.derrotado).length;

  return (
    <div>
      <div className="card hero">
        <h2 style={{ margin: '0 0 6px' }}>🗺️ Mapa do edital</h2>
        <p className="small" style={{ margin: 0 }}>{totalC} de {totalT} territórios conquistados · {totalChef} de {regioes.length} chefões derrotados</p>
        <div className="relogio" style={{ marginTop: 10, background: 'rgba(255,255,255,.2)' }}><i style={{ width: (100 * totalC) / totalT + '%', background: 'var(--accent)' }} /></div>
        <p className="tiny" style={{ margin: '8px 0 0', opacity: 0.85 }}>· novo · 👣 explorando (já respondeu) · ★ conquistado (domínio ≥ 70% com 5+ respostas). O chefão libera quando metade dos territórios da disciplina foi explorada.</p>
      </div>
      {regioes.map((r) => (
        <div key={r.b.id} className="card regiao">
          <div className="spread">
            <h2 style={{ margin: 0 }}>{r.b.curto}</h2>
            <span className="tiny">{r.b.prova === 'E' ? 'peso 2' : 'peso 1'} · {r.conquistados}/{r.ts.length} ★</span>
          </div>
          <div className="territorios">
            {r.ts.map((t) => (
              <button key={t.s.id} className={'terr ' + t.est} onClick={() => nav.ir({ r: 'topico', id: t.s.id })} title={t.s.nome}>
                <b>{ICONE[t.est]}</b>
                <span>{t.s.nome}</span>
              </button>
            ))}
          </div>
          {r.derrotado ? (
            <p className="small" style={{ margin: '8px 0 0' }}>🏆 Chefão derrotado em {r.derrotado.split('-').reverse().join('/')}. <button className="linkbtn tiny" style={{ display: 'inline', margin: 0, color: 'var(--primary)' }} onClick={() => nav.ir({ r: 'chefao', bloco: r.b.id })}>revanche</button></p>
          ) : r.liberado ? (
            <button className="btn primary" style={{ marginTop: 8 }} onClick={() => nav.ir({ r: 'chefao', bloco: r.b.id })}>⚔️ Enfrentar o chefão de {r.b.curto}</button>
          ) : (
            <p className="tiny muted" style={{ margin: '8px 0 0' }}>🔒 Chefão: explore mais {Math.ceil(r.ts.length * CHEFAO.liberaCom) - r.explorados} território(s) para liberar.</p>
          )}
        </div>
      ))}
    </div>
  );
}

/** Chefão: 5 questões difíceis da disciplina, 3 vidas. Cada erro custa uma vida e vira cartão. */
export function Chefao({ bloco }: { bloco: string }) {
  const nav = useNav();
  const b = BLOCO_POR_ID[bloco];
  const [fila, setFila] = useState<Questao[] | null>(null);
  const [fase, setFase] = useState<'intro' | 'luta' | 'vitoria' | 'derrota'>('intro');
  const [i, setI] = useState(0);
  const [vidas, setVidas] = useState(CHEFAO.vidas);
  const [hp, setHp] = useState(CHEFAO.questoes);
  const [sel, setSel] = useState<number | null>(null);
  const [resp, setResp] = useState<boolean | null>(null);
  const sessao = useRef<{ id: string; inicio: number } | null>(null);
  const t0 = useRef(Date.now());

  useEffect(() => {
    (async () => {
      const ctx = await contexto();
      const ids = new Set(b.subtopicos.map((s) => s.id));
      const doBloco = ctx.banco.filter((q) => ids.has(q.topico));
      const rank = (q: Questao) => q.dif * 10 + (ctx.qstate.get(q.id)?.vistas ? 0 : 5) + Math.random() * 4;
      const escolhidas = [...doBloco].sort((x, y) => rank(y) - rank(x)).slice(0, CHEFAO.questoes);
      setFila(embaralhar(escolhidas));
      setHp(escolhidas.length);
    })();
  }, [bloco]);

  async function comecar() {
    const s = await iniciarSessao('jogo', bloco);
    sessao.current = { id: s.id, inicio: s.inicio };
    t0.current = Date.now();
    setFase('luta');
  }

  async function confirmar() {
    if (sel === null || resp !== null || !fila) return;
    const q = fila[i];
    const r = await registrarResposta({
      q, escolha: sel, chute: false, ms: Date.now() - t0.current, sessao: sessao.current!.id, pos: i,
      minutoSessao: (Date.now() - sessao.current!.inicio) / 60000, modo: 'jogo'
    });
    setResp(r.correta);
    if (r.correta) setHp((h) => h - 1);
    else {
      setVidas((v) => v - 1);
      await criarCartaoDeErro(q);
    }
  }

  async function seguir() {
    const acabouVida = vidas <= 0;
    const acabouFila = i + 1 >= fila!.length;
    if (acabouVida || acabouFila) {
      const venceu = !acabouVida;
      await registrarChefao(bloco, venceu);
      await concluirSessao(sessao.current!.id, 'minima');
      setFase(venceu ? 'vitoria' : 'derrota');
      return;
    }
    setI(i + 1);
    setSel(null);
    setResp(null);
    t0.current = Date.now();
  }

  if (!fila) return <p className="muted">O chefão está chegando…</p>;
  if (fila.length < 3) return <div className="card">Ainda há poucas questões de {b.curto} para um chefão. Importe questões FCC desta disciplina em Mais &gt; Importar.</div>;

  if (fase === 'intro') {
    return (
      <div className="card hero" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 26, margin: '4px 0' }}>⚔️ Chefão de {b.curto}</h2>
        <p>{fila.length} questões entre as mais difíceis da disciplina. Você tem {'❤️'.repeat(CHEFAO.vidas)}.</p>
        <p className="small" style={{ opacity: 0.9 }}>Cada acerto tira um pedaço da vida do chefão. Cada erro custa uma vida sua e vira cartão de revisão. Vença e ganhe +{CHEFAO.xpVitoria} XP e o troféu da disciplina.</p>
        <button className="btn primary big" onClick={comecar}>Enfrentar</button>
      </div>
    );
  }

  if (fase === 'vitoria' || fase === 'derrota') {
    return (
      <div className="card hero" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 26, margin: '4px 0' }}>{fase === 'vitoria' ? '🏆 Chefão derrotado!' : 'O chefão venceu desta vez'}</h2>
        <p>{fase === 'vitoria' ? `+${CHEFAO.xpVitoria} XP e troféu de ${b.curto} no mapa.` : 'Os erros viraram cartões. Revise-os e volte: o chefão continua liberado.'}</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn primary" onClick={() => nav.ir({ r: 'mapa' })}>Voltar ao mapa</button>
          {fase === 'derrota' && <button className="btn" style={{ background: 'transparent', color: 'inherit', borderColor: 'rgba(255,255,255,.4)' }} onClick={() => nav.ir({ r: 'revisar' })}>Revisar agora</button>}
        </div>
      </div>
    );
  }

  const q = fila[i];
  return (
    <div>
      <div className="spread small" style={{ marginBottom: 6 }}>
        <span>Você: {'❤️'.repeat(Math.max(0, vidas))}{'🤍'.repeat(CHEFAO.vidas - Math.max(0, vidas))}</span>
        <span>Chefão de {b.curto}</span>
      </div>
      <div className="relogio" aria-label="vida do chefão"><i style={{ width: (100 * hp) / fila.length + '%', background: 'var(--bad)' }} /></div>
      <div className="card">
        <div className="small muted" style={{ marginBottom: 6 }}>{NOME_TOPICO[q.topico]} · golpe {i + 1} de {fila.length}</div>
        <div className="enun">{q.enunciado}</div>
        {q.codigo && <pre className="code">{q.codigo}</pre>}
        {q.alternativas.map((a, k) => {
          let cls = 'alt';
          if (resp !== null) {
            if (k === q.correta) cls += ' certa';
            else if (k === sel) cls += ' errada';
          } else if (k === sel) cls += ' sel';
          return (
            <button key={k} className={cls} disabled={resp !== null} onClick={() => setSel(k)}>
              <span className="l">{LETRAS[k]}</span><span>{a}</span>
            </button>
          );
        })}
        {resp === null ? (
          <button className="btn primary big" disabled={sel === null} onClick={confirmar}>Golpear</button>
        ) : (
          <div className="stack" style={{ marginTop: 10 }}>
            <div className={'pill ' + (resp ? 'ok' : 'bad')} style={{ fontSize: 15 }}>{resp ? 'Golpe certeiro!' : `Você perdeu uma vida · certa: ${LETRAS[q.correta]}`}</div>
            <div className="explic">{q.explicacao}</div>
            <button className="btn primary big" onClick={seguir}>{vidas <= 0 || i + 1 >= fila.length ? 'Ver resultado' : 'Próximo golpe'}</button>
          </div>
        )}
      </div>
    </div>
  );
}
