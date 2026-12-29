/**
 * Custo real gasto por useFormItem (Item de Forma) com a Concentração Total: Estágio 3 por nível (L308-L311) e primeira
 * Forma da rodada no Estágio 2 (L110). Item real do snapshot das 43 Respirações: "Universo Flamejante", nível 4 custa 7.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { item43 } from './helpers/formas-43.mjs';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';

const { useFormItem } = await import('../module/apps/form-item-use.mjs');
const { registerCombatAutomation } = await import('../module/apps/combat-actions.mjs');
registerCombatAutomation();

const ID_UNIVERSO_FLAMEJANTE = 'b53407033c7e1358';

function itemDe(id) {
    const j = item43(id);
    assert.ok(j, `sem Item ${id} no snapshot`);
    return { id: j._id, name: j.name, type: j.type, system: j.system };
}

function caçadorChamas({ pdr = 50, derived = {}, suporte = {} } = {}) {
    const actor = makeActor({
        name: 'Caçador',
        system: {
            level: 20,
            resources: { pdr: { value: pdr, max: 50 }, pdv: { value: 50, max: 50 }, folego: { value: 5, max: 5 } },
            derived: {
                breathingLevel: 4,
                breathing: { key: 'chamas' },
                attributes: { vit: 2, dex: 2, for: 3, car: 1, fdv: 4, int: 1, sab: 1 },
                bonuses: {},
                ...derived,
            },
            suporte: {
                treino: {},
                recuperacao: {},
                concentracao: { descontoRodada: 0, ...(suporte.concentracao ?? {}) },
                ofeganteProximoTurno: false,
                ...suporte,
            },
        },
    });
    actor.testUserPermission = () => true;
    return actor;
}

test('Item de Forma, nível 4 (7 PDR), Estágio 3: gasta 7 − 3 = 4 PDR (L311)', async () => {
    reset();
    game.combat = { started: true, round: 1, combatant: null };
    const actor = caçadorChamas({ derived: { suporte: { estagio3: true, concentracaoAtiva: false } } });
    await useFormItem(actor, itemDe(ID_UNIVERSO_FLAMEJANTE), { level: 4 });
    assert.equal(actor.system.resources.pdr.value, 46, '50 − 4');
    assert.ok(log.cards.length >= 1, 'o cartão do Item sai');
});

test('Item de Forma, Estágio 2: a primeira Forma da rodada gasta 7 − 1 = 6 PDR e guarda a rodada (L110)', async () => {
    reset();
    game.combat = { started: true, round: 5, combatant: null };
    const actor = caçadorChamas({ derived: { suporte: { estagio3: false, concentracaoAtiva: true } } });
    await useFormItem(actor, itemDe(ID_UNIVERSO_FLAMEJANTE), { level: 4 });
    assert.equal(actor.system.resources.pdr.value, 44, '50 − 6');
    assert.equal(actor.system.suporte.concentracao.descontoRodada, 5);
});

test('Item de Forma, sem Concentração nem Estágio 3, custa 7 cheio (nada muda para quem não treinou)', async () => {
    reset();
    game.combat = { started: true, round: 2, combatant: null };
    const actor = caçadorChamas();
    await useFormItem(actor, itemDe(ID_UNIVERSO_FLAMEJANTE), { level: 4 });
    assert.equal(actor.system.resources.pdr.value, 43, '50 − 7');
});
