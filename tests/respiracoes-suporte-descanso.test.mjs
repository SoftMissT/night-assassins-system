/**
 * Descanso de Campo (Sono Militar, decisão registrada) soma o +2 da Cabaça Média (L202) ao PDR, sem passar do máximo.
 * Descanso fora de combate, com o d4 do campo rolado pelo stub. Fonte: plans/docs-sistema/02 e Mecanica de Descanso.md.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

function caçador(suporte = {}) {
    const actor = makeActor({
        name: 'Caçador',
        system: {
            level: 12,
            resources: { pdv: { value: 10, max: 50 }, pdr: { value: 5, max: 20 }, folego: { value: 1, max: 5 } },
            derived: {
                breathingLevel: 4,
                attributes: { vit: 2, fdv: 4, dex: 2 },
                suporte: { estagio3: false, concentracaoAtiva: false },
            },
            suporte: { treino: {}, recuperacao: {}, concentracao: {}, ofeganteProximoTurno: false, ...suporte },
            rest: { done: false },
            death: { necrotic: 0, exhaustion: 0 },
            ticks: [],
        },
    });
    actor.testUserPermission = () => true;
    return actor;
}

test('Descanso de Campo: +2 PDR da Cabaça Média entra no PDR (metade do máximo + 2), sem passar do máximo (L202)', async () => {
    reset();
    game.combat = { started: false, round: 0 };
    const actor = caçador({ treino: { cabacaMedia: true } });
    answerDialogs(true);
    nextRolls({ total: 3 });
    await actions.takeRest(actor, 'campo');
    // 5 + metade de 20 (10) + 2 (Cabaça Média) = 17
    assert.equal(actor.system.resources.pdr.value, 17);
    assert.match(log.cards.at(-1), /<strong>12<\/strong> PDR \(metade do máximo \+ 2 de bônus do treino/);
});

test('Descanso de Campo sem a Cabaça Média: só a metade do máximo (controle)', async () => {
    reset();
    game.combat = { started: false, round: 0 };
    const actor = caçador();
    answerDialogs(true);
    nextRolls({ total: 3 });
    await actions.takeRest(actor, 'campo');
    assert.equal(actor.system.resources.pdr.value, 15);
    assert.match(log.cards.at(-1), /<strong>10<\/strong> PDR \(metade do máximo\) e/);
});
