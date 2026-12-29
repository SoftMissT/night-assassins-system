/**
 * Congelar (Neve): gastar o acúmulo zera também o espelho em breathingResources.congelar. buildExecContext pega o máximo
 * entre o espelho e passives.freeze; um espelho antigo ressuscitaria o acúmulo já gasto. Fim do combate: deleteCombat
 * zera os dois (teste em respiracoes-suporte-correcoes.test.mjs).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, makeActor, nextRolls, reset, setTargets } from './helpers/foundry-stubs.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

test('useFreeze gasta o acúmulo e zera o espelho em breathingResources', async () => {
    reset();
    const neve = makeActor({
        name: 'Caçador Neve',
        system: {
            passives: { freeze: 5 },
            breathingResources: { congelar: 5 },
            actions: { unica: false },
        },
    });
    setTargets(makeActor({ name: 'Alvo' }));
    answerDialogs(true, true);
    nextRolls(10, 10, 10, 10);
    await actions.useFreeze(neve);
    assert.equal(neve.system.passives.freeze, 0, 'passives.freeze zerado');
    assert.equal(neve.system.breathingResources.congelar, 0, 'espelho zerado');
    assert.equal(neve.system.actions.unica, true, 'gasta a Ação Única');
});
