import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import { ONI_ORIGINS } from '../module/core/oni.mjs';
import { defaultAssignment } from '../module/core/oni-creation.mjs';
// Caminho de gravar da Criação do Oni (apply) com os stubs. Prova ramos e updates, não o Foundry.
const { OniCreationApp } = await import('../module/apps/oni-creation.mjs');
const apply = OniCreationApp.DEFAULT_OPTIONS.actions.apply;
const ZERO = {
    vit: 0,
    dex: 0,
    for: 0,
    car: 0,
    fdv: 0,
    int: 0,
    sab: 0,
};

function actorWith(attributes = ZERO) {
    const actor = makeActor({
        name: 'Oni Criação',
    });
    actor.type = 'oni';
    actor.isOwner = true;
    actor.system = {
        originId: '',
        level: 1,
        specializationId: '',
        attributes: {
            ...attributes,
        },
        resources: {
            pdv: {
                value: 0,
                max: 30,
                bonus: 0,
            },
            pdk: {
                value: 0,
                max: 50,
                bonus: 0,
            },
        },
    };
    return actor;
}

function appFor(actor, draft = {}) {
    const app = new OniCreationApp(actor);
    app.close = async () => {};
    app.draft = {
        originId: Object.keys(ONI_ORIGINS)[0],
        level: 3,
        specializationId: '',
        assigned: defaultAssignment(),
        bonus: ['car', 'fdv', 'sab'],
        ...draft,
    };
    return app;
}
test('Criação: rascunho inválido avisa e não grava', async () => {
    reset();
    const actor = actorWith();
    await apply.call(
        appFor(actor, {
            originId: '',
        })
    );
    assert.equal(actor.updates.length, 0);
    assert.equal(log.warns.length, 1);
});
test('Criação: Oni zerado grava origem, nível e atributos e deixa PDV e PDK no máximo, sem perguntar', async () => {
    reset();
    const actor = actorWith();
    await apply.call(appFor(actor));
    assert.equal(log.dialogs, 0, 'sem atributos gravados não há o que sobrescrever');
    assert.equal(actor.updates[0]['system.level'], 3);
    assert.equal(actor.updates[0]['system.attributes.vit'], 4);
    assert.deepEqual(actor.updates.at(-1), {
        'system.resources.pdv.value': 30,
        'system.resources.pdk.value': 50,
    });
});
test('Criação: atributos já gravados e diferentes pedem confirmação; recusar não grava', async () => {
    reset();
    answerDialogs(false);
    const actor = actorWith({
        vit: 9,
        dex: 0,
        for: 0,
        car: 0,
        fdv: 0,
        int: 0,
        sab: 0,
    });
    await apply.call(appFor(actor));
    assert.equal(log.dialogs, 1);
    assert.equal(actor.updates.length, 0);
});
test('Criação: atributos já gravados, confirmados, são substituídos', async () => {
    reset();
    answerDialogs(true);
    const actor = actorWith({
        vit: 9,
        dex: 0,
        for: 0,
        car: 0,
        fdv: 0,
        int: 0,
        sab: 0,
    });
    await apply.call(appFor(actor));
    assert.equal(log.dialogs, 1);
    assert.equal(actor.updates[0]['system.attributes.vit'], 4);
});
test('Criação: o +1 escolhido entra no total gravado (VIT 4 vira 5, DEX 3 vira 4)', async () => {
    reset();
    const actor = actorWith();
    await apply.call(
        appFor(actor, {
            bonus: ['vit', 'dex', 'for'],
        })
    );
    assert.equal(actor.updates[0]['system.attributes.vit'], 5);
    assert.equal(actor.updates[0]['system.attributes.dex'], 4);
    assert.equal(actor.updates[0]['system.attributes.for'], 3);
    assert.equal(actor.updates[0]['system.attributes.car'], 2, 'sem bônus fica na reserva');
});
test('Criação: sem três atributos escolhidos para o +1, avisa e não grava', async () => {
    reset();
    const actor = actorWith();
    await apply.call(
        appFor(actor, {
            bonus: ['', '', ''],
        })
    );
    assert.equal(actor.updates.length, 0);
    assert.equal(log.warns.length, 1);
    assert.match(log.warns[0], /Escolha 3 atributos/);
});
test('Criação: o mesmo atributo em dois campos do +1 é recusado', async () => {
    reset();
    const actor = actorWith();
    await apply.call(
        appFor(actor, {
            bonus: ['vit', 'vit', 'dex'],
        })
    );
    assert.equal(actor.updates.length, 0);
    assert.equal(log.warns.length, 1);
});
test('Criação: total final igual ao gravado não pergunta nada e grava de novo', async () => {
    reset();
    const actor = actorWith({
        vit: 5,
        dex: 4,
        for: 2,
        car: 2,
        fdv: 1,
        int: 1,
        sab: 2,
    });
    await apply.call(
        appFor(actor, {
            bonus: ['vit', 'dex', 'sab'],
        })
    );
    assert.equal(log.dialogs, 0);
    assert.equal(actor.updates[0]['system.attributes.vit'], 5);
});
