/**
 * Cartão de Iniciativa do Combat Tracker: o core grava "X rolls for Initiative!" em inglês. O sistema troca o flavor por
 * "Iniciativa · DEX +x" e marca a mensagem com o estilo do sistema (carmesim/dourado). Só a mensagem de iniciativa do core
 * é tocada; as outras passam sem mudança.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeActor, reset } from './helpers/foundry-stubs.mjs';
const ouvintes = new Map();
const hooksOriginal = globalThis.Hooks.on;
globalThis.Hooks.on = (nome, fn) => {
    ouvintes.set(nome, [...(ouvintes.get(nome) ?? []), fn]);
};
const { registerCombatAutomation } = await import('../module/apps/combat-actions.mjs');
registerCombatAutomation();
globalThis.Hooks.on = hooksOriginal;
const preCriar = () => ouvintes.get('preCreateChatMessage')?.[0];
/** Mensagem falsa com updateSource que grava no próprio objeto (como o Document faz). */
function mensagem({ flags = {}, actorId = null, flavor = 'X rolls for Initiative!' } = {}) {
    const doc = {
        flags,
        flavor,
        speaker: {
            actor: actorId,
            alias: 'QA Pacto',
        },
    };
    doc.updateSource = (dados) => {
        for (const [chave, valor] of Object.entries(dados)) {
            if (chave.startsWith('flags.')) {
                const [, modulo, nome] = chave.split('.');
                doc.flags[modulo] = {
                    ...(doc.flags[modulo] ?? {}),
                    [nome]: valor,
                };
            } else doc[chave] = valor;
        }
    };
    return doc;
}
test('iniciativa do core: flavor em português com o DEX e estilo do sistema', () => {
    reset();
    const ator = makeActor({
        name: 'QA Pacto',
    });
    ator.id = 'ator-qa';
    ator.system.derived.attributes = {
        dex: 3,
    };
    globalThis.game.actors = new Map([['ator-qa', ator]]);
    const msg = mensagem({
        flags: {
            core: {
                initiativeRoll: true,
            },
        },
        actorId: 'ator-qa',
    });
    preCriar()(msg);
    assert.equal(msg.flavor, 'Iniciativa · DEX +3');
    assert.equal(msg.flags['night-assassins'].styled, true);
});
test('DEX negativo sai com o sinal certo (DEX -1)', () => {
    reset();
    const ator = makeActor({
        name: 'Negativo',
    });
    ator.id = 'ator-neg';
    ator.system.derived.attributes = {
        dex: -1,
    };
    globalThis.game.actors = new Map([['ator-neg', ator]]);
    const msg = mensagem({
        flags: {
            core: {
                initiativeRoll: true,
            },
        },
        actorId: 'ator-neg',
    });
    preCriar()(msg);
    assert.equal(msg.flavor, 'Iniciativa · DEX -1');
});
test('chave pontilhada da flag do core também conta', () => {
    reset();
    globalThis.game.actors = new Map();
    const msg = mensagem({
        flags: {
            'core.initiativeRoll': true,
        },
    });
    preCriar()(msg);
    assert.equal(msg.flavor, 'Iniciativa · DEX');
});
test('outra mensagem (rolagem comum) passa sem mudança', () => {
    reset();
    const msg = mensagem({
        flags: {},
        flavor: 'Ataque',
    });
    preCriar()(msg);
    assert.equal(msg.flavor, 'Ataque');
    assert.equal(msg.flags['night-assassins'], undefined);
});
