/**
 * Surdez Parcial (Tipos de Status.md, "Surdez Parcial"): a opção "Som" só aparece em Reações de defesa (Esquiva e Bloqueio,
 * com Desvantagem). A Percepção auditiva recebe −2 em SAB automaticamente pelo status (status-rules.mjs), sem opção:
 * o teste de rollCheck confere um único −2 na fórmula, sem somar um segundo pelo termo manual.
 * Stubs de Foundry: o diálogo (DialogV2) não é exercitado; a condição de exibição usa aplicaOpcaoSom.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import {
    aplicaOpcaoSom,
    ajusteSurdez,
    CANAIS_COM_OPCAO_SOM,
    modoComSomDesvantagem,
} from '../module/core/checks.mjs';

const actions = await import('../module/apps/combat-actions.mjs');

test('a opção Som aparece só em Esquiva e Bloqueio (Reações de defesa)', () => {
    assert.deepEqual([...CANAIS_COM_OPCAO_SOM].sort(), ['bloqueio', 'esquiva']);
    assert.equal(aplicaOpcaoSom('esquiva'), true);
    assert.equal(aplicaOpcaoSom('bloqueio'), true);
    for (const canal of ['percepcaoAuditiva', 'percepcaoVisual', 'acerto', 'teste', 'iniciativa', '']) {
        assert.equal(aplicaOpcaoSom(canal), false, `sem opção de som em "${canal}"`);
    }
});

test('Reação de defesa com Som: Desvantagem (Vantagem vira normal, como antes)', () => {
    assert.deepEqual(ajusteSurdez('esquiva', { modo: 'normal', manual: '', som: true }), {
        modo: 'desvantagem',
        manual: '',
    });
    assert.equal(ajusteSurdez('bloqueio', { modo: 'vantagem', manual: '', som: true }).modo, 'normal');
    assert.equal(modoComSomDesvantagem('normal', true), 'desvantagem');
});

test('sem Som marcado, ou canal sem opção de som: o modo e o termo ficam como vieram', () => {
    assert.deepEqual(ajusteSurdez('esquiva', { modo: 'normal', manual: '+2', som: false }), {
        modo: 'normal',
        manual: '+2',
    });
    assert.deepEqual(ajusteSurdez('percepcaoAuditiva', { modo: 'normal', manual: '', som: true }), {
        modo: 'normal',
        manual: '',
    }, 'Percepção auditiva não recebe Desvantagem nem termo extra pela opção');
});

test('Percepção auditiva com Surdez Parcial: um único −2 na fórmula (automático pelo status)', async () => {
    reset();
    const ator = makeActor({ statuses: ['surdez_parcial'] });
    await actions.rollCheck(ator, {
        label: 'Percepção auditiva',
        attrId: 'sab',
        channel: 'percepcaoAuditiva',
        mode: 'normal',
        manual: '',
        reminders: [],
        cd: 0,
    });
    const formula = log.rolls.at(-1);
    assert.equal((formula.match(/-\s*2\b/g) ?? []).length, 1, `um só −2 (fórmula: ${formula})`);
    assert.equal(/-\s*4\b/.test(formula), false, 'sem −4 (duplicado)');
});
