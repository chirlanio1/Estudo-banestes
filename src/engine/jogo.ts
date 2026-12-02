import { db } from '../db';
import { hojeISO } from './scoring';
import { contarCartoesHoje } from '../store';

/** Regras da Caça à pegadinha. */
export const CACA = { rodada: 8, xpAcerto: 15, acertoMissao: 6 };

export function multiplicador(combo: number) {
  return combo >= 5 ? 2 : combo >= 3 ? 1.5 : 1;
}

/** XP total: soma de eventos (somam certo entre aparelhos na sincronização). */
export async function xpTotal(): Promise<number> {
  const evs = await db.eventos.where('tipo').equals('xp').toArray();
  return evs.reduce((a, e) => a + e.pontos, 0);
}

async function kvNum(k: string) {
  return ((await db.kv.get(k))?.v as number) ?? 0;
}

export async function registrarCaca(acertos: number, xp: number, ids: string[]) {
  const hoje = hojeISO();
  if (xp) await db.eventos.add({ ts: Date.now(), tipo: 'xp', pontos: xp, detalhe: 'caca' });
  if (xp > (await kvNum('recorde-caca'))) await db.kv.put({ k: 'recorde-caca', v: xp });
  if (acertos > (await kvNum('caca-' + hoje))) await db.kv.put({ k: 'caca-' + hoje, v: acertos });
  const vistas = ((await db.kv.get('caca-vistas'))?.v as string[]) ?? [];
  await db.kv.put({ k: 'caca-vistas', v: [...new Set([...vistas, ...ids])].slice(-200) });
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
    kvNum('caca-' + hoje)
  ]);
  const missoes: MissaoCurta[] = [
    { id: 'comecar', titulo: 'Começar: qualquer sessão, nem que seja de 5 min', feita: sessoesHoje > 0, xp: 20 },
    { id: 'caca', titulo: `Caça à pegadinha com ${CACA.acertoMissao}+ acertos`, feita: melhor >= CACA.acertoMissao, xp: 20 },
    { id: 'cartoes', titulo: 'Revisar 10 cartões (ou zerar os de hoje)', feita: revHoje >= 10 || (revHoje > 0 && cartoes.vencidos === 0), xp: 20 }
  ];
  const k = 'missoes-' + hoje;
  const pagas = ((await db.kv.get(k))?.v as string[]) ?? [];
  const novas = missoes.filter((m) => m.feita && !pagas.includes(m.id));
  if (novas.length) {
    await db.kv.put({ k, v: [...pagas, ...novas.map((m) => m.id)] });
    for (const m of novas) await db.eventos.add({ ts: Date.now(), tipo: 'xp', pontos: m.xp, detalhe: 'missao-' + m.id });
  }
  return { missoes, xp: await xpTotal(), recorde: await kvNum('recorde-caca') };
}

/** Regras do Mapa do edital e dos chefões. */
export const CHEFAO = { questoes: 5, vidas: 3, xpVitoria: 50, liberaCom: 0.5, conquistaDominio: 0.7, conquistaN: 5 };

export type Territorio = 'novo' | 'explorando' | 'conquistado';

export function estadoTerritorio(n: number, dominio: number): Territorio {
  if (n >= CHEFAO.conquistaN && dominio >= CHEFAO.conquistaDominio) return 'conquistado';
  return n > 0 ? 'explorando' : 'novo';
}

/** Vitória: troféu da disciplina (data da 1ª vitória) e XP. Revanche vencida rende metade. */
export async function registrarChefao(bloco: string, venceu: boolean) {
  if (!venceu) return;
  const chefoes = ((await db.kv.get('chefoes'))?.v as Record<string, string>) ?? {};
  const revanche = !!chefoes[bloco];
  if (!revanche) await db.kv.put({ k: 'chefoes', v: { ...chefoes, [bloco]: hojeISO() } });
  const xp = revanche ? CHEFAO.xpVitoria / 2 : CHEFAO.xpVitoria;
  await db.eventos.add({ ts: Date.now(), tipo: 'xp', pontos: xp, detalhe: 'chefao-' + bloco });
}
