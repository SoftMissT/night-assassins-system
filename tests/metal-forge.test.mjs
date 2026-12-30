import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogExecIdOf, formsFor } from '../module/core/breathing.mjs';
import { ACERTOS_FORJADOS, bonusForjado } from '../module/core/metal-forge.mjs';
import { item43 } from './helpers/formas-43.mjs';
import { answerDialogs, clickCard, fireHook, lastChatButtonDataset, log, makeActor, makeCartao, reset } from './helpers/foundry-stubs.mjs';

const { attackWithWeapon, registerCombatAutomation, useForm } = await import('../module/apps/combat-actions.mjs');
const { useFormItem } = await import('../module/apps/form-item-use.mjs');
registerCombatAutomation();

const forma = (id) => formsFor('metal', 4).find((row) => row.id === id);
const forjado = item43('cf98ad6a5a37f932');
const forjaFinal = item43('bbc5c9c2fac8ee4e');
const katana = {
    id: 'w1',
    type: 'weapon',
    name: 'Katana',
    system: {
        equipped: true,
        breakRating: 20,
        profile: { name: 'Principal', fixed: 0, dice: '1d8', attrs: [], hitAttrs: ['for'], damageTypes: ['cortante'] },
        hitAttrs: ['for'],
        damage: '1d8',
        damageTypes: ['cortante'],
    },
};
const acertos = (actor) => actor.system.breathingResources[ACERTOS_FORJADOS];
const forja = (actor) => actor.system.passives.forjaMetal;
function setup() {
    reset();
    game.combat = { started: true, id: 'metal-combate', round: 1 };
    const actor = makeActor({
        items: [katana],
        system: {
            breathingResources: {},
            derived: { breathingLevel: 4, breathing: { key: 'metal' }, attributes: { for: 5, fdv: 4 } },
        },
    });
    game.combat.combatants = [{ actor }];
    game.combat.combatant = { actor };
    return actor;
}
const card = (id) => makeCartao({ id, flags: log.cardFlags.at(-1) });
function confirmar(cartao, dados) {
    // Acertou; fechar a janela posterior de dano não desfaz o acerto.
    answerDialogs(null);
    return clickCard('[data-nas-weapon]', dados, cartao);
}

test('Ficha: 5ª via catálogo gasta só Especial e 4 PDR, confirma o golpe e ignora o mesmo cartão reaberto', async () => {
    const actor = setup();
    assert.equal(catalogExecIdOf(forjado.system), 'metal_06');
    await useForm(actor, forma('metal_06'), 1);
    assert.equal(actor.system.resources.pdr.value, 16);
    assert.equal(actor.system.actions.especial, true);
    assert.equal(actor.system.actions.ataque, false);
    assert.equal(forja(actor).turnos, 8);
    assert.equal(acertos(actor), 0);
    assert.equal(log.rolls.length, 0);

    await attackWithWeapon(actor, katana, { attrId: 'for' });
    const primeiro = card('golpe-1');
    const dados = lastChatButtonDataset('data-nas-weapon');
    assert.equal(acertos(actor), 0, 'rolar Acerto ainda não prova que acertou');
    await confirmar(primeiro, dados);
    await confirmar(primeiro, dados);
    assert.equal(acertos(actor), 1);
    assert.deepEqual(bonusForjado(forja(actor), actor.system.breathingResources), { for: 1, fdv: 0 });

});

test('Sequência de ataques do mesmo turno conta somente acertos confirmados, até quatro', async () => {
    const actor = setup();
    await useForm(actor, forma('metal_06'), 1);
    const observado = [];
    const create = ChatMessage.implementation.create;
    let cardId = 0;
    ChatMessage.implementation.create = async (p) => ({ ...await create(p), id: `golpe-${++cardId}` });
    const sim = () => ({ hit: true, continue: true });
    const dano = () => {
        observado.push(acertos(actor));
        return null;
    };
    try {
        answerDialogs(sim, dano, { hit: false, continue: true }, sim, dano, sim, dano, sim, dano, { hit: true, continue: false }, dano);
        await attackWithWeapon(actor, katana, { attrId: 'for', attempts: 6 });
        assert.deepEqual(observado, [1, 2, 3, 4, 4]);
        assert.equal(actor.system.actions.ataque, true);
    } finally {
        ChatMessage.implementation.create = create;
    }
});

test('Item tipado: ativa sem crédito antecipado, dura oito turnos e deixa o saldo da 8ª até o fim do combate', async () => {
    const actor = setup();
    await useFormItem(actor, forjado, { level: 1 });
    assert.equal(forja(actor).turnos, 8);
    assert.equal(acertos(actor), 0);
    await attackWithWeapon(actor, katana);
    const confirmado = card('golpe-forjado');
    await confirmar(confirmado, lastChatButtonDataset('data-nas-weapon'));
    const outro = makeActor();
    game.combat.combatant = { actor: outro };
    await fireHook('combatTurnChange', game.combat, { round: 1, turn: 0 }, { round: 1, turn: 1 });
    assert.equal(forja(actor).turnos, 8, 'turno alheio não avança a duração');
    game.combat.combatant = { actor };
    for (let round = 2; round <= 9; round++) {
        game.combat.round = round;
        await fireHook('combatTurnChange', game.combat, { round: round - 1, turn: 1 }, { round, turn: 0 });
        assert.equal(forja(actor).turnos, 9 - round);
    }
    assert.equal(acertos(actor), 1);
    assert.deepEqual(bonusForjado(forja(actor), actor.system.breathingResources), { for: 0, fdv: 0 });
    await fireHook('deleteCombat', game.combat);
    assert.equal(acertos(actor) ?? 0, 0);
    assert.equal(forja(actor).ativacao, '');
});

test('8ª pelo Item usa FOR e Acertos Forjados anteriores ao consumo, mesmo quando o ataque erra', async () => {
    const actor = setup();
    assert.equal(catalogExecIdOf(forjaFinal.system), '');
    await actor.update({
        [`system.breathingResources.${ACERTOS_FORJADOS}`]: 3,
        'system.passives.forjaMetal': { combate: game.combat.id, ativacao: 'forja-atual', turnos: 5, confirmados: [] },
        'system.derived.attributes.for': 7,
    });
    const atualizar = actor.update.bind(actor);
    actor.update = async (update) => {
        await atualizar(update);
        if (acertos(actor) === 0) actor.system.derived.attributes.for = 5;
    };
    assert.ok(await useFormItem(actor, forjaFinal, { level: 3 }));
    assert.equal(acertos(actor), 0);
    assert.equal(forja(actor).turnos, 0);
    assert.equal(log.rolls[0], '1d20 + 7', 'o próprio ataque usa o bônus de FOR anterior ao consumo');
    assert.match(lastChatButtonDataset('data-nas-form-damage').formula, /6d10.*7.*3d8/);
    assert.ok(!log.cardFlags.at(-1)['night-assassins'].forjaMetal, 'a 8ª não repõe um acerto ao confirmá-la');
});
