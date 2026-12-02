import { db } from '../db';
import { hojeISO } from './scoring';
import { contarCartoesHoje } from '../store';

/** Regras do Desafio relâmpago. */
export const RELAMPAGO = { questoes: 10, segundos: 60, acertoMissao: 7 };

/** XP de uma resposta: 10 pelo acerto + até 5 pela rapidez, multiplicado pelo combo. */
export function xpDaResposta(correta: boolean, ms: number, combo: number): number {
  if (!correta) return 0;
  const rapidez = Math.round(5 * Math.max(0, 1 - ms / (RELAMPAGO.segundos * 1000)));
  return Math.round((10 + rapidez) * multiplicador(combo));
}
export function multiplicador(combo: number) {
  return combo >= 5 ? 2 : combo >= 3 ? 1.5 : 1;
}

async function kvNum(k: string) {
  return ((await db.kv.get(k))?.v as number) ?? 0;
}

export async function registrarPartida(acertos: number, xp: number) {
  const hoje = hojeISO();
  await db.kv.put({ k: 'xp', v: (await kvNum('xp')) + xp });
  if (xp > (await kvNum('recorde-relampago'))) await db.kv.put({ k: 'recorde-relampago', v: xp });
  if (acertos > (await kvNum('relampago-' + hoje))) await db.kv.put({ k: 'relampago-' + hoje, v: acertos });
  await db.kv.put({ k: 'partidas', v: (await kvNum('partidas')) + 1 });
}

export interface MissaoCurta { id: string; titulo: string; feita: boolean; xp: number }

/** Três missões curtas do dia; cada uma vale 20 XP, creditados uma única vez. */
export async function missoesCurtas(): Promise<{ missoes: MissaoCurta[]; xp: number; recorde: number }> {
  const hoje = hojeISO();
  const ini = new Date(hoje + 'T00:00:00').getTime();
  const [sessoesHoje, revHoje, cartoes, melhor] = await Promise.all([
    db.sessoes.filter((s) => s.concluida && s.inicio >= ini).count(),
    db.revisoes.where('ts').aboveOrEqual(ini).count(),
    contarCartoesHoje(),
    kvNum('relampago-' + hoje)
  ]);
  const missoes: MissaoCurta[] = [
    { id: 'comecar', titulo: 'Começar: qualquer sessão, nem que seja de 5 min', feita: sessoesHoje > 0, xp: 20 },
    { id: 'relampago', titulo: `Desafio relâmpago com ${RELAMPAGO.acertoMissao}+ acertos`, feita: melhor >= RELAMPAGO.acertoMissao, xp: 20 },
    { id: 'cartoes', titulo: 'Revisar 10 cartões (ou zerar os de hoje)', feita: revHoje >= 10 || (revHoje > 0 && cartoes.vencidos === 0), xp: 20 }
  ];
  const k = 'missoes-' + hoje;
  const pagas = ((await db.kv.get(k))?.v as string[]) ?? [];
  const novas = missoes.filter((m) => m.feita && !pagas.includes(m.id));
  if (novas.length) {
    await db.kv.put({ k, v: [...pagas, ...novas.map((m) => m.id)] });
    await db.kv.put({ k: 'xp', v: (await kvNum('xp')) + novas.reduce((a, m) => a + m.xp, 0) });
  }
  return { missoes, xp: await kvNum('xp'), recorde: await kvNum('recorde-relampago') };
}
