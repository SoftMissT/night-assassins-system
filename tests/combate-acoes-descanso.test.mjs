/**
 * Z2: ataque com arma barrado quando a Ação de Ataque já foi gasta (aviso e sem rolagem).
 * Z3: descanso barrado com combate em andamento em que o ator participa; o Mestre libera (releaseRest) e a
 *     liberação vale para um único descanso.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, reset } from './helpers/foundry-stubs.mjs';
const actions = await import('../module/apps/combat-actions.mjs');
const katana = () => ({
    id: 'w1',
    type: 'weapon',
    name: 'Katana',
    system: {
        equipped: true,
        key: '',
        heat: 0,
        breakRating: 20,
        profile: {
            name: 'Principal',
            hitAttrs: ['for'],
            damageTypes: ['cortante'],
        },
        hitAttrs: ['for'],
        damage: '1d8',
        damageTypes: ['cortante'],
    },
});
const emCombate = (actor, extra = {}) => {
    game.combat = {
        started: true,
        combatants: [
            {
                actorId: actor.id,
            },
        ],
        ...extra,
    };
};
test('Z2: Ataque já gasto barra o golpe com arma: aviso, sem rolagem e sem novo gasto', async () => {
    reset();
    const actor = makeActor();
    actor.id = 'a-atq';
    actor.system.actions.ataque = true;
    const r = await actions.attackWithWeapon(actor, katana(), {
        attrId: 'for',
    });
    assert.equal(r, null);
    assert.equal(log.rolls.length, 0, 'não rola');
    assert.ok(
        log.warns.some((m) => /Ação de Ataque já usada/.test(m)),
        log.warns.join(' | ')
    );
    assert.equal(actor.updates.length, 0, 'não grava nada');
});
test('Z2: a ficha barra o botão Atacar com Ataque gasto antes do diálogo de ataque', async () => {
    const { SlayerSheet } = await import('../module/sheets/slayer-sheet.mjs');
    reset();
    const actor = makeActor();
    actor.id = 'a-ficha';
    actor.system.actions.ataque = true;
    await SlayerSheet.DEFAULT_OPTIONS.actions.attackWeapon.call(
        {
            document: actor,
            isEditable: true,
        },
        {
            shiftKey: false,
            preventDefault() {},
        },
        {
            dataset: {},
        }
    );
    assert.equal(log.dialogs, 0, 'não abre o diálogo de ataque');
    assert.equal(log.rolls.length, 0, 'não rola');
    assert.ok(
        log.warns.some((m) => /Ação de Ataque já usada/.test(m)),
        log.warns.join(' | ')
    );
});
test('Z2: com Ataque livre o golpe rola e grava o gasto do Ataque', async () => {
    reset();
    const actor = makeActor();
    actor.id = 'a-livre';
    const r = await actions.attackWithWeapon(actor, katana(), {
        attrId: 'for',
    });
    assert.ok(r, 'rolou');
    assert.ok(log.rolls.length >= 1);
    assert.equal(actor.system.actions.ataque, true);
});
test('Z2: segundo golpe (secondary) não gasta Ataque e segue mesmo com Ataque gasto', async () => {
    reset();
    const actor = makeActor();
    actor.id = 'a-sec';
    actor.system.actions.ataque = true;
    const r = await actions.attackWithWeapon(actor, katana(), {
        attrId: 'for',
        secondary: true,
    });
    assert.ok(r, 'rolou o segundo golpe');
    assert.ok(log.rolls.length >= 1);
});
test('Z3: descanso de Campo barrado com combate iniciado em que o ator participa; sem diálogo e sem gravar', async () => {
    reset();
    const actor = makeActor();
    actor.id = 'a-rest';
    emCombate(actor);
    await actions.takeRest(actor, 'campo');
    assert.equal(log.dialogs, 0, 'não abre o diálogo do descanso');
    assert.ok(
        log.warns.some((m) => /combate em andamento/.test(m)),
        log.warns.join(' | ')
    );
    assert.equal(actor.system.rest.done, false);
    assert.ok(!actor.updates.some((u) => 'system.rest.done' in u), 'não grava o descanso');
    assert.ok(
        log.cards.some((c) => /combate em andamento/.test(c.content ?? c)),
        'card explica o bloqueio'
    );
});
test('Z3: descanso Completo e Profundo também barrados com combate em andamento', async () => {
    for (const type of ['completo', 'profunda']) {
        reset();
        const actor = makeActor();
        actor.id = `a-${type}`;
        emCombate(actor);
        await actions.takeRest(actor, type);
        assert.equal(log.dialogs, 0, type);
        assert.equal(actor.system.rest.done, false, type);
    }
});
test('Z3: sem participação do ator no combate, o descanso segue normalmente', async () => {
    reset();
    const actor = makeActor();
    actor.id = 'a-fora';
    game.combat = {
        started: true,
        combatants: [
            {
                actorId: 'outro',
            },
        ],
    };
    answerDialogs({
        type: 'completo',
    });
    await actions.takeRest(actor, 'completo');
    assert.equal(actor.system.rest.done, true);
});
test('Z3: combate não iniciado (round 0) não bloqueia o descanso', async () => {
    reset();
    const actor = makeActor();
    actor.id = 'a-prep';
    game.combat = {
        started: false,
        combatants: [
            {
                actorId: actor.id,
            },
        ],
    };
    answerDialogs({
        type: 'completo',
    });
    await actions.takeRest(actor, 'completo');
    assert.equal(actor.system.rest.done, true);
});
test('Z3: Mestre libera (Liberar Descanso da Cena) e o descanso passa; a liberação some depois do descanso', async () => {
    reset();
    const actor = makeActor();
    actor.id = 'a-lib';
    emCombate(actor);
    game.user.isGM = false;
    await actions.releaseRest(actor); // jogador não libera
    assert.equal(actor.updates.length, 0);
    game.user.isGM = true;
    await actions.releaseRest(actor);
    assert.equal(
        actor.flags['night-assassins'].descansoCombateLiberado,
        true,
        'liberação gravada na flag'
    );
    answerDialogs({
        type: 'completo',
    });
    await actions.takeRest(actor, 'completo');
    assert.equal(actor.system.rest.done, true, 'descanso feito com a liberação');
    assert.equal(
        actor.flags['night-assassins'].descansoCombateLiberado,
        false,
        'liberação consumida'
    );
    // O próximo descanso no mesmo combate volta a ser barrado (a liberação valia para um só).
    actor.system.rest.done = false;
    answerDialogs({
        type: 'completo',
    });
    await actions.takeRest(actor, 'completo');
    assert.equal(actor.system.rest.done, false, 'barrado de novo');
});
