/**
 * Regras das Respirações de Suporte que chegam à ficha por funções puras: descanso (Sono Militar), custo das Formas
 * (ficha e Item) e Ofegante (catálogo, bloqueio e Deslocamento). Fonte: plans/docs-sistema/02 - Combate/Respirações de
 * Suporte/Respiração de Concentração Total.md (linhas citadas) e Respiração da Recuperação.md.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restEffects } from '../module/core/rest.mjs';
import { custoComConcentracao } from '../module/core/respiracoes-suporte.mjs';
import { movementAfterStatuses, statusBlock } from '../module/core/status-rules.mjs';
import { STATUSES } from '../module/core/statuses.mjs';

test('Sono Militar (descanso de campo) soma o +2 da Cabaça Média ao PDR, sem passar do máximo (L202)', () => {
    const base = { pdv: 10, pdvMax: 50, pdr: 5, pdrMax: 20, vit: 2, fieldRoll: 3 };
    // metade do máximo = 10; 5 + 10 = 15 sem bônus
    assert.equal(restEffects('campo', base).pdr, 15);
    assert.equal(restEffects('campo', { ...base, sonoPdr: 2 }).pdr, 17, '+2 da Cabaça Média (L202)');
    assert.equal(restEffects('campo', { ...base, pdr: 19, sonoPdr: 5 }).pdr, 20, 'não passa do máximo (L202)');
});

test('Sono Completo já volta o PDR ao máximo: o bônus de sono não muda o resultado (L202, Mecânica de Descanso)', () => {
    const r = restEffects('completo', { pdv: 10, pdvMax: 50, pdr: 2, pdrMax: 20, sonoPdr: 2 });
    assert.equal(r.pdr, 20);
});

test('custo com Concentração na ficha e no Item: Estágio 3 por nível, e a primeira Forma da rodada tira 1 (L110, L308-L311)', () => {
    const sys = {
        derived: { suporte: { estagio3: true, concentracaoAtiva: true } },
        suporte: { concentracao: { descontoRodada: 0 } },
    };
    // Forma de nível 4 custa 13 → 10 (Estágio 3, L311) → 9 (primeira da rodada, L110)
    const primeira = custoComConcentracao(sys, { custoBase: 13, nivelForma: 4, rodada: 3 });
    assert.equal(primeira.custo, 9);
    assert.equal(primeira.descontoRodada, true);
    assert.equal(primeira.rodadaUso, 3);
    // Segunda Forma da mesma rodada: só o Estágio 3
    const usada = { derived: sys.derived, suporte: { concentracao: { descontoRodada: 3 } } };
    assert.equal(custoComConcentracao(usada, { custoBase: 13, nivelForma: 4, rodada: 3 }).custo, 10);
});

test('custo sem Concentração e fora de combate não muda a Forma (regra de não afetar o resto)', () => {
    const sys = { derived: {}, suporte: {} };
    assert.equal(custoComConcentracao(sys, { custoBase: 7, nivelForma: 3, rodada: 0 }).custo, 7);
});

test('Ofegante está no catálogo de status e impede Respirações (L58), mas não impede outras ações (L60, L62)', () => {
    assert.ok(STATUSES.some((s) => s.id === 'ofegante' && s.name === 'Ofegante'));
    assert.ok(statusBlock(new Set(['ofegante']), 'tecnica'), 'Respirações bloqueadas (L58)');
    assert.equal(statusBlock(new Set(['ofegante']), 'ataque'), null, 'ataque não é bloqueado pelo Ofegante');
});

test('Ofegante zera o Deslocamento (L60)', () => {
    assert.equal(movementAfterStatuses(7, new Set(['ofegante'])), 0);
    assert.equal(movementAfterStatuses(7, new Set()), 7);
});
