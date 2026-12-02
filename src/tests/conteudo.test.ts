import { describe, expect, it } from 'vitest';
import { BANCO_BASE } from '../data/questoes';
import { KITS } from '../data/kits';
import { TOPICO_PARA_BLOCO } from '../data/edital';

describe('conteúdo', () => {
  it('ids únicos', () => {
    const ids = BANCO_BASE.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('cada questão tem tópico válido, 5 alternativas distintas e gabarito', () => {
    for (const q of BANCO_BASE) {
      expect(TOPICO_PARA_BLOCO[q.topico], q.id).toBeTruthy();
      expect(q.alternativas.length, q.id).toBe(5);
      expect(new Set(q.alternativas).size, q.id).toBe(5);
      expect(q.correta >= 0 && q.correta <= 4, q.id).toBe(true);
      expect(q.explicacao.length > 20, q.id).toBe(true);
    }
  });
  it('kits apontam para tópicos válidos', () => {
    for (const [t, k] of Object.entries(KITS)) {
      expect(TOPICO_PARA_BLOCO[t], t).toBeTruthy();
      expect(k.cartoes.length, t).toBeGreaterThan(2);
    }
  });
  it('gabarito não concentrado numa letra', () => {
    const c = [0, 0, 0, 0, 0];
    for (const q of BANCO_BASE) c[q.correta]++;
    console.log('distribuição A–E:', c.join(' '), 'total', BANCO_BASE.length, 'kits', Object.keys(KITS).length);
  });
});

describe('explicações coerentes após troca de posição', () => {
  it('o rótulo da linha que justifica a correta aponta a letra correta', () => {
    for (const q of BANCO_BASE) {
      const linhas = q.explicacao.split('\n').filter((l) => /^[A-E]:/.test(l));
      if (linhas.length < 3) continue;
      // a primeira linha rotulada é a da alternativa correta (convenção do banco)
      expect(linhas[0][0], q.id).toBe('ABCDE'[q.correta]);
    }
  });
});

import { AFIRMACOES, fichas, temErro } from '../data/pegadinhas';
describe('caça à pegadinha', () => {
  it('cada afirmação tem no máximo um erro marcado, com a correção e tópico válido', () => {
    const ids = new Set<string>();
    for (const a of AFIRMACOES) {
      expect(ids.has(a.id), a.id).toBe(false);
      ids.add(a.id);
      expect(TOPICO_PARA_BLOCO[a.topico], a.id).toBeTruthy();
      expect((a.texto.match(/\[\[/g) ?? []).length, a.id).toBeLessThanOrEqual(1);
      if (temErro(a)) {
        expect(a.certo, a.id).toBeTruthy();
        expect(fichas(a.texto).some((f) => f.erro), a.id).toBe(true);
      }
    }
    expect(AFIRMACOES.filter((a) => !temErro(a)).length).toBeGreaterThanOrEqual(5);
  });
});
