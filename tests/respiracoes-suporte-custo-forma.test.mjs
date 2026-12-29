/**
 * Custo real gasto por useForm (ficha) com a Concentração Total: Estágio 3 por nível (L308-L311) e primeira Forma da
 * rodada no Estágio 2 (L110). A Forma é de teste (nível 4 custando 13, como a linha de referência L311); o caminho
 * de gasto é o de produção.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const FORMA = {
    id: 'teste_custo',
    name: 'Forma de teste',
    nameJp: 'Teste',
    requiredBreathingLevel: 1,
    unlocked: true,
    action: { label: 'Ataque', mode: 'and', keys: ['ataque'] },
    levels: [{ level: 4, cost: 13, damage: '', effect: 'Efeito de teste.', action: { label: 'Ataque', mode: 'and', keys: ['ataque'] } }],
};

function caçadorNv4({ pdr = 20, derived = {}, suporte = {} } = {}) {
    const actor = makeActor({
        name: 'Caçador',
        system: {
            level: 14,
            resources: { pdv: { value: 50, max: 50 }, pdr: { value: pdr, max: 40 }, folego: { value: 5, max: 5 } },
            derived: {
                breathingLevel: 4,
                attributes: { vit: 3, fdv: 4, dex: 2, for: 3, int: 1, sab: 1, car: 1 },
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

test('custo com Estágio 3: Forma de nível 4 custa 13 − 3 = 10 PDR (L311)', async () => {
    reset();
    game.combat = { started: true, round: 1, combatant: null };
    const actor = caçadorNv4({ pdr: 20, derived: { suporte: { estagio3: true, concentracaoAtiva: false } } });
    await actions.useForm(actor, FORMA, 4, '', { reminders: [] });
    assert.equal(actor.system.resources.pdr.value, 10, 'gastou 10 e não 13');
    assert.ok(log.cards.length >= 1, 'o cartão mostra o custo com o desconto');
});

test('Estágio 2: a primeira Forma da rodada custa 1 PDR a menos; a segunda da mesma rodada paga cheio (L110)', async () => {
    reset();
    game.combat = { started: true, round: 2, combatant: null };
    const actor = caçadorNv4({ pdr: 30, derived: { suporte: { estagio3: false, concentracaoAtiva: true } } });
    await actions.useForm(actor, FORMA, 4, '', { reminders: [] });
    assert.equal(actor.system.resources.pdr.value, 30 - 12, 'primeira da rodada: 13 − 1 = 12 (L110)');
    assert.equal(actor.system.suporte.concentracao.descontoRodada, 2, 'guarda a rodada do desconto');
    // A primeira Forma gastou a ação Ataque: a segunda usa outra ação livre no mesmo turno (a economia de ações é outra regra).
    actor.system.actions.ataque = false;
    await actions.useForm(actor, FORMA, 4, '', { reminders: [] });
    assert.equal(actor.system.resources.pdr.value, 18 - 13, 'segunda da mesma rodada paga 13 (L110)');
});

test('Estágio 2 e Estágio 3 juntos: 13 − 3 − 1 = 9 PDR na primeira Forma da rodada', async () => {
    reset();
    game.combat = { started: true, round: 3, combatant: null };
    const actor = caçadorNv4({ pdr: 20, derived: { suporte: { estagio3: true, concentracaoAtiva: true } } });
    // A primeira Forma gastou a ação Ataque: a segunda usa outra ação livre no mesmo turno (a economia de ações é outra regra).
    actor.system.actions.ataque = false;
    await actions.useForm(actor, FORMA, 4, '', { reminders: [] });
    assert.equal(actor.system.resources.pdr.value, 11);
});
