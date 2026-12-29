import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { fireHook, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import { ONI_LEVEL_GAINS, oniPendingPdvLevels } from '../module/core/oni.mjs';
import { hasNorm } from './helpers/norm.mjs';
// PDV automático ao subir de nível (apps/oni-pdv-auto.mjs). Roda com os stubs de Foundry: prova os ramos do sistema
// (quem rola, fila, loop, override), não o comportamento real do Foundry (options no updateActor, Dice So Nice).
const { ONI_PDV_AUTO, ONI_PDV_AUTO_SKIP, registerOniPdvAuto, rollPendingOniPdv } =
    await import('../module/apps/oni-pdv-auto.mjs');
game.user.id = 'u1';
registerOniPdvAuto();
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function oniActor({ level = 1, pdvRolls = {}, name = 'Oni Teste' } = {}) {
    const actor = makeActor({
        name,
    });
    actor.type = 'oni';
    actor.system.level = level;
    actor.system.pdvRolls = {
        ...pdvRolls,
    };
    return actor;
}
const change = (level) => ({
    system: {
        level,
    },
});
/** Sobe (ou desce) o nível como o Foundry faz: preUpdate no cliente de origem, aplica, updateActor. */
async function levelUp(actor, level, { options = {}, userId = 'u1' } = {}) {
    await fireHook('preUpdateActor', actor, change(level), options, userId);
    await actor.update({
        'system.level': level,
    });
    await fireHook('updateActor', actor, change(level), options, userId);
    return options;
}
const pdvWrites = (actor) =>
    actor.updates.filter((u) => Object.keys(u).some((k) => k.startsWith('system.pdvRolls.')));
test('função pura: níveis devidos entre o antigo e o novo, só com dado (2 a 12)', () => {
    assert.deepEqual(oniPendingPdvLevels(1, 4, {}), [2, 3, 4]);
    assert.deepEqual(
        oniPendingPdvLevels(1, 5, {
            2: 4,
        }),
        [3, 4, 5],
        'nível já gravado não entra'
    );
    assert.deepEqual(
        oniPendingPdvLevels(1, 3, {
            2: 0,
            3: 0,
        }),
        [2, 3],
        '0 é "não rolado"'
    );
    assert.deepEqual(oniPendingPdvLevels(1, 3), [2, 3], 'pdvRolls ausente conta como vazio');
    assert.deepEqual(oniPendingPdvLevels(11, 14, {}), [12], 'níveis 13+ usam ganho fixo');
    assert.deepEqual(oniPendingPdvLevels(12, 13, {}), []);
    assert.deepEqual(oniPendingPdvLevels(1, 20, {}), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});
test('função pura: descida, nível igual e entradas inválidas não devolvem nada', () => {
    assert.deepEqual(oniPendingPdvLevels(5, 3, {}), []);
    assert.deepEqual(oniPendingPdvLevels(4, 4, {}), []);
    assert.deepEqual(oniPendingPdvLevels(NaN, NaN, {}), []);
});
test('subir de 1 para 3 rola os dados de 2 e 3 e grava cada total em pdvRolls', async () => {
    reset();
    nextRolls(
        {
            total: 3,
        },
        {
            total: 2,
        }
    );
    const actor = oniActor({
        level: 1,
    });
    await levelUp(actor, 3);
    assert.deepEqual(log.rolls, [ONI_LEVEL_GAINS[2].pdvDice, ONI_LEVEL_GAINS[3].pdvDice]);
    assert.equal(actor.system.pdvRolls[2], 3);
    assert.equal(actor.system.pdvRolls[3], 2);
    assert.deepEqual(pdvWrites(actor), [
        {
            'system.pdvRolls.2': 3,
            'system.resources.pdv.value': 53,
        },
        {
            'system.pdvRolls.3': 2,
            'system.resources.pdv.value': 55,
        },
    ]);
});
test('subida de vários níveis: pula o que já tem valor e usa o dado de cada nível', async () => {
    reset();
    nextRolls(
        {
            total: 2,
        },
        {
            total: 5,
        },
        {
            total: 4,
        }
    );
    const actor = oniActor({
        level: 1,
        pdvRolls: {
            3: 2,
        },
    });
    await levelUp(actor, 5);
    assert.deepEqual(log.rolls, ['1d4', '1d6', '1d6']);
    assert.deepEqual(
        pdvWrites(actor).map((u) => Object.keys(u)[0]),
        ['system.pdvRolls.2', 'system.pdvRolls.4', 'system.pdvRolls.5']
    );
});
test('descida de nível não rola nada', async () => {
    reset();
    const actor = oniActor({
        level: 5,
    });
    await levelUp(actor, 3);
    assert.deepEqual(log.rolls, []);
    assert.deepEqual(pdvWrites(actor), []);
});
test('outro usuário (mesmo update, userId diferente) não rola', async () => {
    reset();
    const actor = oniActor({
        level: 1,
    });
    const options = {};
    await fireHook('preUpdateActor', actor, change(2), options, 'u1');
    await actor.update({
        'system.level': 2,
    });
    await fireHook('updateActor', actor, change(2), options, 'u2');
    assert.deepEqual(log.rolls, []);
});
test('outra aba ou sessão do mesmo usuário não rola (token de sessão diferente)', async () => {
    reset();
    const actor = oniActor({
        level: 1,
    });
    const options = {};
    await fireHook('preUpdateActor', actor, change(2), options, 'u1');
    await actor.update({
        'system.level': 2,
    });
    // A marca foi feita por outra sessão: este cliente não é o de origem.
    options[ONI_PDV_AUTO][actor.uuid].client = 'outra-aba';
    await fireHook('updateActor', actor, change(2), options, 'u1');
    assert.deepEqual(log.rolls, []);
});
test('ator que não é Oni nunca rola', async () => {
    reset();
    const slayer = makeActor({
        name: 'Slayer',
    });
    slayer.system.level = 1;
    await levelUp(slayer, 3);
    assert.deepEqual(log.rolls, []);
});
test('update só de pdvRolls (o da gravação) não rola de novo: sem loop', async () => {
    reset();
    nextRolls({
        total: 3,
    });
    const actor = oniActor({
        level: 1,
    });
    const options = await levelUp(actor, 2);
    assert.equal(log.rolls.length, 1);
    await fireHook(
        'updateActor',
        actor,
        {
            system: {
                pdvRolls: {
                    2: 3,
                },
            },
        },
        options,
        'u1'
    );
    assert.equal(log.rolls.length, 1, 'nenhuma rolagem a mais');
});
test('nível já gravado não rola de novo quando o nível sobe outra vez', async () => {
    reset();
    nextRolls({
        total: 3,
    });
    const actor = oniActor({
        level: 1,
    });
    await levelUp(actor, 2);
    await levelUp(actor, 1);
    await levelUp(actor, 2);
    assert.equal(log.rolls.length, 1, 'o nível 2 já tem valor: só a primeira subida rola');
});
test('duas subidas seguidas, ambas saindo do nível 1, rolam cada nível uma vez (fila por ator)', async () => {
    reset();
    nextRolls(
        {
            total: 3,
        },
        {
            total: 2,
        }
    );
    const actor = oniActor({
        level: 1,
    });
    // As duas preUpdate veem o nível 1: a primeira ainda não foi aplicada quando a segunda sai.
    const optsA = {};
    const optsB = {};
    await fireHook('preUpdateActor', actor, change(2), optsA, 'u1');
    await fireHook('preUpdateActor', actor, change(3), optsB, 'u1');
    await actor.update({
        'system.level': 2,
    });
    const jobA = fireHook('updateActor', actor, change(2), optsA, 'u1');
    await actor.update({
        'system.level': 3,
    });
    const jobB = fireHook('updateActor', actor, change(3), optsB, 'u1');
    await Promise.all([jobA, jobB]);
    assert.deepEqual(log.rolls, ['1d4', '1d4'], 'o nível 2 e o 3 rolam uma vez cada');
    assert.equal(pdvWrites(actor).length, 2);
});
test('valor digitado à mão durante a animação vence: o auto não sobrescreve', async () => {
    reset();
    nextRolls(
        {
            total: 3,
        },
        {
            total: 2,
        }
    );
    const actor = oniActor({
        level: 1,
    });
    let waits = 0;
    game.dice3d = {
        waitFor3DAnimationByMessageID: async () => {
            waits += 1;
            if (waits === 1) actor.system.pdvRolls[2] = 9;
        },
    };
    try {
        await levelUp(actor, 3);
    } finally {
        delete game.dice3d;
    }
    assert.equal(actor.system.pdvRolls[2], 9, 'o valor manual fica');
    assert.deepEqual(
        pdvWrites(actor).map((u) => Object.keys(u)[0]),
        ['system.pdvRolls.3'],
        'o nível 2 não é gravado pelo automático'
    );
});
test('dois atores no mesmo update (updateDocuments) rolam cada um com o próprio nível antigo', async () => {
    reset();
    nextRolls(
        {
            total: 1,
        },
        {
            total: 2,
        },
        {
            total: 3,
        }
    );
    const a = oniActor({
        level: 1,
        name: 'A',
    });
    const b = oniActor({
        level: 1,
        name: 'B',
    });
    const shared = {};
    await fireHook('preUpdateActor', a, change(2), shared, 'u1');
    await fireHook('preUpdateActor', b, change(3), shared, 'u1');
    await a.update({
        'system.level': 2,
    });
    await b.update({
        'system.level': 3,
    });
    await fireHook('updateActor', a, change(2), shared, 'u1');
    await fireHook('updateActor', b, change(3), shared, 'u1');
    assert.equal(log.rolls.length, 3, 'A rola o 2; B rola o 2 e o 3');
    assert.equal(a.system.pdvRolls[2], 1);
    assert.equal(b.system.pdvRolls[2], 2);
    assert.equal(b.system.pdvRolls[3], 3);
});
test('erro na gravação do PDV chega ao chamador e a fila segue na subida seguinte', async () => {
    reset();
    nextRolls(
        {
            total: 3,
        },
        {
            total: 4,
        }
    );
    const actor = oniActor({
        level: 1,
    });
    const original = actor.update;
    actor.update = async (data) => {
        if (Object.keys(data).some((k) => k.startsWith('system.pdvRolls.')))
            throw new Error('gravação recusada');
        return original.call(actor, data);
    };
    await assert.rejects(levelUp(actor, 2), /gravação recusada/);
    actor.update = original;
    // O nível 2 não foi gravado (o dado saiu no chat). A subida seguinte não pode ficar presa na fila.
    await levelUp(actor, 3);
    assert.equal(actor.system.pdvRolls[3], 4);
    assert.equal(log.rolls.length, 2, 'o nível 3 rola depois da falha');
});
test('criação (ONI_PDV_AUTO_SKIP no update) grava o nível sem rolar', async () => {
    reset();
    const actor = oniActor({
        level: 1,
    });
    const options = {
        [ONI_PDV_AUTO_SKIP]: true,
    };
    await fireHook('preUpdateActor', actor, change(5), options, 'u1');
    await actor.update({
        'system.level': 5,
    });
    await fireHook('updateActor', actor, change(5), options, 'u1');
    assert.deepEqual(log.rolls, []);
    assert.equal(options[ONI_PDV_AUTO], undefined, 'a criação não deixa marca nas options');
});
test('botão "Rolar PDV pendente": rola só os níveis sem valor gravado, pela mesma fila', async () => {
    reset();
    nextRolls(
        {
            total: 3,
        },
        {
            total: 4,
        }
    );
    const actor = oniActor({
        level: 4,
        pdvRolls: {
            2: 2,
        },
    });
    await rollPendingOniPdv(actor);
    assert.deepEqual(log.rolls, [ONI_LEVEL_GAINS[3].pdvDice, ONI_LEVEL_GAINS[4].pdvDice]);
    assert.deepEqual(pdvWrites(actor), [
        {
            'system.pdvRolls.3': 3,
            'system.resources.pdv.value': 53,
        },
        {
            'system.pdvRolls.4': 4,
            'system.resources.pdv.value': 57,
        },
    ]);
    assert.equal(actor.system.pdvRolls[2], 2, 'valor já gravado não é rolado de novo');
});
test('subir de nível soma o ganho rolado no PDV atual (24/24 -> 29/29 e dano recebido é mantido)', async () => {
    reset();
    nextRolls({
        total: 5,
    });
    const full = oniActor({
        level: 3,
        pdvRolls: {
            2: 3,
            3: 3,
        },
    });
    full.system.resources.pdv = {
        value: 24,
        max: 24,
    };
    await levelUp(full, 4);
    assert.equal(full.system.pdvRolls[4], 5);
    assert.equal(full.system.resources.pdv.value, 29);

    nextRolls({
        total: 5,
    });
    const hurt = oniActor({
        level: 3,
        pdvRolls: {
            2: 3,
            3: 3,
        },
    });
    hurt.system.resources.pdv = {
        value: 14,
        max: 24,
    };
    await levelUp(hurt, 4);
    assert.equal(hurt.system.resources.pdv.value, 19);
});
test('Minion Oni não rola PDV automático ao subir de nível nem pelo botão pendente', async () => {
    reset();
    const minion = oniActor({
        level: 1,
    });
    minion.flags = {
        'night-assassins': {
            oniCreation: {
                creationType: 'minion',
                minionTier: 'comum',
            },
        },
    };
    await levelUp(minion, 2);
    await rollPendingOniPdv(minion);
    assert.deepEqual(log.rolls, []);
    assert.deepEqual(pdvWrites(minion), []);
});
test('botão "Rolar PDV pendente" sem nível pendente não rola nem grava', async () => {
    reset();
    const actor = oniActor({
        level: 2,
        pdvRolls: {
            2: 4,
        },
    });
    await rollPendingOniPdv(actor);
    assert.deepEqual(log.rolls, []);
    assert.equal(pdvWrites(actor).length, 0);
});
test('o app de criação passa a option de supressão no update do nível', () => {
    const src = readFileSync(join(ROOT, 'module/apps/oni-creation.mjs'), 'utf8');
    assert.ok(hasNorm(src, 'this.actor.update(result.update, { [ONI_PDV_AUTO_SKIP]: true })'));
});
