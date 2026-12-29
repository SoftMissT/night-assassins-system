/**
 * Botão "Mestre: aplicar cura" (card de cura criado sem Mestre ativo): o GM que clica registra o card na hora e aplica.
 * Percorre o ouvinte real do botão (renderChatMessageHTML). Stubs de Foundry: prova a ordem do sistema, não o Foundry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { clickCard, log, makeActor, makeCartao, reset } from './helpers/foundry-stubs.mjs';
import { buildCuraCard } from '../module/core/damage-relay.mjs';
import { entradaDaMensagem } from '../module/core/damage-registry.mjs';
import { registerDamageRelay } from '../module/apps/damage-relay.mjs';
const SYSTEM = 'night-assassins';
const SEL = '[data-nas-cura-apply]';
const TOKEN = 'Scene.c1.Token.t1';
let curas = [];
let resposta = {
    applied: true,
};
registerDamageRelay({
    apply: async (actor, plan) => {
        curas.push(plan);
        await new Promise((resolve) => setTimeout(resolve, 2));
        return resposta;
    },
});
foundry.utils.randomID = () => 'abcdefgh12345678';
const setting = (chave) => game.settings.get(SYSTEM, chave);
/** Mesa com o card no chat. O usuário começa como GM que não é o Mestre ativo. */
async function mesa({ amount = 7, registro = {} } = {}) {
    reset();
    curas = [];
    resposta = {
        applied: true,
    };
    game.user.isGM = true;
    game.user.id = 'gm2';
    await game.settings.set(SYSTEM, 'damageRegistry', registro);
    await game.settings.set(SYSTEM, 'damageLedger', {});
    game.users.activeGM = {
        id: 'gm1',
        isSelf: false,
    };
    game.scenes = {
        viewed: {
            id: 'c1',
        },
    };
    const actor = makeActor({});
    const token = {
        documentName: 'Token',
        uuid: TOKEN,
        actor,
        actorLink: true,
        parent: {
            id: 'c1',
        },
    };
    globalThis.fromUuid = async (uuid) => (uuid === TOKEN ? token : null);
    const card = makeCartao({
        id: 'cura1',
        flags: {
            [SYSTEM]: {
                curaCard: buildCuraCard({
                    amount,
                    targetUuid: TOKEN,
                }),
            },
        },
    });
    card.author = {
        id: 'jog1',
    };
    game.messages = {
        get: (id) => (id === card.id ? card : null),
    };
    return card;
}
test('GM que não é o Mestre ativo clica: registra o card na hora e aplica a cura uma vez', async () => {
    const card = await mesa();
    const btn = await clickCard(SEL, {}, card);
    assert.deepEqual(log.errors, []);
    assert.equal(curas.length, 1);
    assert.equal(curas[0].amount, 7);
    assert.equal(curas[0].healing, true);
    assert.equal(setting('damageRegistry').cura1.tipo, 'cura');
    assert.equal(setting('damageRegistry').cura1.autorId, 'jog1');
    assert.equal(Object.keys(setting('damageLedger')).length, 1);
    assert.equal(btn.disabled, true);
});
test('sem nenhum Mestre ativo no instante do clique, o GM ainda aplica', async () => {
    const card = await mesa();
    game.users.activeGM = null;
    await clickCard(SEL, {}, card);
    assert.equal(curas.length, 1);
});
test('dois cliques simultâneos aplicam uma vez; clique posterior é recusado pelo livro', async () => {
    const card = await mesa();
    await Promise.all([clickCard(SEL, {}, card), clickCard(SEL, {}, card)]);
    assert.equal(curas.length, 1);
    await clickCard(SEL, {}, card);
    assert.equal(curas.length, 1);
    assert.ok(log.errors.some((m) => m.includes('já foi aplicada')));
});
test('jogador clicando sem Mestre ativo: aviso, nada registrado, nada aplicado', async () => {
    const card = await mesa();
    game.user.isGM = false;
    game.user.id = 'jog1';
    game.users.activeGM = null;
    const btn = await clickCard(SEL, {}, card);
    assert.equal(curas.length, 0);
    assert.deepEqual(setting('damageRegistry'), {});
    assert.ok(log.warns.some((m) => m.includes('Só o Mestre')));
    assert.equal(btn.disabled, false);
});
test('flags inválidas no card: não registra nem aplica', async () => {
    const card = await mesa();
    card.flags[SYSTEM].curaCard.amount = -3;
    await clickCard(SEL, {}, card);
    assert.equal(curas.length, 0);
    assert.deepEqual(setting('damageRegistry'), {});
    assert.ok(log.errors.some((m) => m.includes('inválidos')));
});
test('card editado depois de registrado: o registro não é trocado e a cura é recusada', async () => {
    const original = {
        [SYSTEM]: {
            curaCard: buildCuraCard({
                amount: 7,
                targetUuid: TOKEN,
            }),
        },
    };
    const card = await mesa({
        amount: 99,
        registro: {
            cura1: entradaDaMensagem({
                flags: original[SYSTEM],
                autorId: 'jog1',
            }),
        },
    });
    await clickCard(SEL, {}, card);
    assert.equal(curas.length, 0);
    assert.equal(setting('damageRegistry').cura1.card.amount, 7);
    assert.equal(log.errors.length, 1);
});
test('aplicação recusada: a marca do livro sai e o botão volta', async () => {
    const card = await mesa();
    resposta = {
        applied: false,
        reason: 'morto',
    };
    const btn = await clickCard(SEL, {}, card);
    assert.deepEqual(setting('damageLedger'), {});
    assert.equal(btn.disabled, false);
});
