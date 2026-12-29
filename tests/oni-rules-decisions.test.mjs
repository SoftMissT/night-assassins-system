/**
 * Regras da segunda tentativa do Oni (goat-deep): rank da Especialização pela tabela vigente (decisão do Nelson,
 * 2026-12-24), bloqueios da Regeneração Oni, marcas de dano Solar, CD da Metamorfose pelo nível da queda, testes do
 * ritual derivados e a janela Solar na Nova rodada. Os handlers rodam com os stubs de Foundry: prova os ramos, não o
 * runtime do Foundry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import {
    ONI_ORIGINS,
    oniHitMarks,
    oniRegenerationBlock,
    oniRollDerived,
    oniSpecializationRank,
    specializationGain,
    specializationMilestone,
} from '../module/core/oni.mjs';
import { ONI_CATALOG } from '../module/core/oni-catalog.mjs';
import {
    metamorphosisCd,
    ritualCharacterLevel,
    ritualTestsDone,
} from '../module/core/metamorphosis.mjs';
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');
const { applyToActor } = await import('../module/apps/combat-actions.mjs');
const actions = OniSheet.DEFAULT_OPTIONS.actions;
const ATTRS = {
    vit: 4,
    dex: 3,
    for: 3,
    car: 2,
    fdv: 2,
    int: 1,
    sab: 1,
};

function oniActor({
    level = 10,
    statuses = [],
    solarLock = 0,
    hitSinceTurn = 0,
    metamorphosis = {},
    fallLevel = 0,
} = {}) {
    const actor = makeActor({
        name: 'Oni Regras',
        statuses,
    });
    actor.type = 'oni';
    actor.isOwner = true;
    actor.system = {
        level,
        fallLevel,
        originId: Object.keys(ONI_ORIGINS)[0],
        attributes: {
            ...ATTRS,
        },
        derived: oniRollDerived(ATTRS, 0),
        resources: {
            pdv: {
                value: 10,
                max: 30,
                bonus: 0,
            },
            pdk: {
                value: 5,
                max: 20,
                bonus: 0,
            },
        },
        death: {
            wounds: 0,
            necrotic: 0,
            exhaustion: 0,
            solarLock,
            hitSinceTurn,
        },
        passives: {
            flameHeat: 0,
        },
        kekkijutsu: [],
        ticks: [],
        resistances: [],
        vulnerabilities: [],
        pdvRolls: {},
        abilityUses: [],
        legendarySpent: 0,
        metamorphosis: {
            active: false,
            form: '',
            bloodSource: 'comum',
            tests: 0,
            successes: 0,
            failures: 0,
            note: '',
            ...metamorphosis,
        },
    };
    return actor;
}

function sheetFor(actor) {
    return Object.assign(Object.create(OniSheet.prototype), {
        document: actor,
        isEditable: true,
        _unlocked: false,
    });
}
const lastUpdate = (actor) => actor.updates.at(-1);
test('Especialização: o rank exibido segue a tabela (D 1–4, C 5–8, B 9–12, A 13–16, S 17–19, SS 20)', () => {
    assert.equal(oniSpecializationRank(3), 'D');
    assert.equal(oniSpecializationRank(7), 'C');
    assert.equal(oniSpecializationRank(12), 'B');
    assert.equal(oniSpecializationRank(16), 'A');
    assert.equal(oniSpecializationRank(19), 'S');
    assert.equal(oniSpecializationRank(20), 'SS');
});
test('Especialização: marcos do catálogo mostram o rank da tabela no nível do marco; o catálogo não muda', () => {
    const expected = {
        3: 'D',
        7: 'C',
        12: 'B',
        16: 'A',
        19: 'S',
    };
    for (const [level, rank] of Object.entries(expected)) {
        const m = ONI_CATALOG.milestones.find((x) => x.level === Number(level));
        const f = m.features.find((x) => x.name.startsWith('Especialização Rank '));
        assert.ok(f, `nível ${level}: marco de Especialização no catálogo`);
        const shown = specializationMilestone(f, Number(level));
        assert.equal(shown.name, `Especialização Rank ${rank}`, `nível ${level}: nome`);
        const bolds = [...shown.text.matchAll(/\*\*Rank ([A-Z]+)\*\*/g)].map((x) => x[1]);
        assert.ok(bolds.length > 0, `nível ${level}: rank em negrito no texto`);
        assert.ok(
            bolds.every((r) => r === rank),
            `nível ${level}: só ${rank} no texto, achou ${bolds}`
        );
        assert.notEqual(f.name, shown.name, 'o objeto do catálogo não foi reescrito');
        const gain = m.gains.find((g) => g.includes('Especialização Rank '));
        assert.equal(
            specializationGain(gain, Number(level)),
            `Especialização Rank ${rank}.`,
            `nível ${level}: ganho`
        );
    }
});
test('Especialização: marcos de Kekkijutsu e linhas sem rank ficam como estão', () => {
    const m = ONI_CATALOG.milestones.find((x) =>
        x.features.some((f) => f.name.startsWith('Kekkijutsu Rank'))
    );
    const k = m.features.find((f) => f.name.startsWith('Kekkijutsu Rank'));
    assert.equal(specializationMilestone(k, m.level), k);
    assert.equal(specializationGain('Aumento de PDV', 3), 'Aumento de PDV');
});
test('Regeneração Oni: bloqueios da fonte, na ordem: morto, regeneração suprimida, lock 2, dano desde o último turno, cura zerada', () => {
    assert.equal(
        oniRegenerationBlock({
            statuses: [],
        }),
        null,
        'sem bloqueio'
    );
    assert.match(
        oniRegenerationBlock({
            statuses: ['morto'],
        }),
        /Morto/
    );
    assert.match(
        oniRegenerationBlock({
            statuses: ['regeneracao_suprimida'],
        }),
        /Regeneração Suprimida/
    );
    assert.match(
        oniRegenerationBlock({
            solarLock: 2,
        }),
        /Regeneração Suprimida/
    );
    assert.equal(
        oniRegenerationBlock({
            solarLock: 1,
        }),
        null,
        'lock 1 é o turno livre'
    );
    assert.match(
        oniRegenerationBlock({
            hitSinceTurn: 1,
        }),
        /último turno/
    );
    assert.match(
        oniRegenerationBlock({
            statuses: ['supressao_cura'],
        }),
        /Supressão de Cura/
    );
    assert.match(
        oniRegenerationBlock({
            exhaustion: 8,
        }),
        /Exaustão 8/
    );
    assert.equal(
        oniRegenerationBlock({
            statuses: ['corrupcao'],
        }),
        null,
        'Corrupção só reduz a cura'
    );
});
test('Marcas do golpe: Solar grava as duas marcas; Glicínia e Nichirin só a marca; dano comum e valor zero não marcam', () => {
    assert.deepEqual(
        oniHitMarks([
            {
                amount: 4,
                types: ['solar'],
            },
        ]),
        {
            solar: true,
            marked: true,
        }
    );
    assert.deepEqual(
        oniHitMarks([
            {
                amount: 2,
                types: ['Glicínia'],
            },
        ]),
        {
            solar: false,
            marked: true,
        }
    );
    assert.deepEqual(
        oniHitMarks([
            {
                amount: 2,
                types: ['nichirin'],
            },
        ]),
        {
            solar: false,
            marked: true,
        }
    );
    assert.deepEqual(
        oniHitMarks([
            {
                amount: 5,
                types: ['cortante'],
            },
        ]),
        {
            solar: false,
            marked: false,
        }
    );
    assert.deepEqual(
        oniHitMarks([
            {
                amount: 0,
                types: ['solar'],
            },
        ]),
        {
            solar: false,
            marked: false,
        }
    );
});
test('CD da Metamorfose: usa o nível da queda quando existe (Exterminador nv 10 com Lua Superior = 22)', () => {
    assert.deepEqual(
        ritualCharacterLevel({
            level: 3,
            fallLevel: 10,
        }),
        {
            level: 10,
            source: 'queda',
        }
    );
    assert.deepEqual(
        ritualCharacterLevel({
            level: 6,
            fallLevel: 0,
        }),
        {
            level: 6,
            source: 'oni',
        }
    );
    assert.equal(
        metamorphosisCd(
            ritualCharacterLevel({
                level: 3,
                fallLevel: 10,
            }).level,
            'lua_superior'
        ),
        22
    );
    assert.equal(
        metamorphosisCd(
            ritualCharacterLevel({
                level: 6,
                fallLevel: 0,
            }).level,
            'comum'
        ),
        15
    );
});
test('Testes do ritual: o contador gravado vale; sem ele, deriva de sucessos e falhas (teto 3)', () => {
    assert.equal(
        ritualTestsDone({
            tests: 2,
            successes: 0,
            failures: 0,
        }),
        2
    );
    assert.equal(
        ritualTestsDone({
            tests: 0,
            successes: 2,
            failures: 1,
        }),
        3
    );
    assert.equal(
        ritualTestsDone({
            tests: 0,
            successes: 1,
            failures: 0,
        }),
        1
    );
    assert.equal(
        ritualTestsDone({
            tests: 0,
            successes: 0,
            failures: 0,
        }),
        0
    );
    assert.equal(ritualTestsDone({}), 0);
});
test('Julgamento do Sangue: ficha antiga com sucessos e falhas gravados não recomeça do zero', async () => {
    reset();
    const actor = oniActor({
        metamorphosis: {
            tests: 0,
            successes: 2,
            failures: 1,
            bloodSource: 'lua_superior',
        },
    });
    await actions.metamorphosisTest.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                path: 'int',
            },
        }
    );
    assert.equal(log.rolls.length, 0, 'não rola o 4º teste');
    assert.equal(log.warns.length, 1);
});
test('Julgamento do Sangue: a CD usa o nível da queda gravado (fallLevel 10 + Lua Superior = 22)', async () => {
    reset();
    nextRolls({
        total: 12,
    });
    const actor = oniActor({
        level: 3,
        fallLevel: 10,
        metamorphosis: {
            bloodSource: 'lua_superior',
        },
    });
    await actions.metamorphosisTest.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                path: 'int',
            },
        }
    );
    assert.match(log.cards.at(-1), /contra CD 22/);
    assert.equal(lastUpdate(actor)['system.metamorphosis.tests'], 1);
});
test('Nova rodada: a janela Solar anda um turno (4 → 3, ainda suprimida) e remove o status ao sair da janela (2 → 1)', async () => {
    reset();
    const actor = oniActor({
        solarLock: 4,
        statuses: ['regeneracao_suprimida'],
    });
    await actions.newRound.call(sheetFor(actor), {});
    assert.equal(lastUpdate(actor)['system.death.solarLock'], 3);
    assert.ok(actor.statuses.has('regeneracao_suprimida'), 'ainda suprimida');
    const second = oniActor({
        solarLock: 2,
        statuses: ['regeneracao_suprimida'],
    });
    await actions.newRound.call(sheetFor(second), {});
    assert.equal(lastUpdate(second)['system.death.solarLock'], 1);
    assert.equal(
        second.statuses.has('regeneracao_suprimida'),
        false,
        'turno livre: status removido'
    );
});
test('Nova rodada: sem janela Solar, a atualização não toca em solarLock nem na marca', async () => {
    reset();
    const actor = oniActor({
        hitSinceTurn: 1,
    });
    await actions.newRound.call(sheetFor(actor), {});
    assert.equal('system.death.solarLock' in lastUpdate(actor), false);
    assert.equal('system.death.hitSinceTurn' in lastUpdate(actor), false, 'a marca é limpa à mão');
});
test('applyToActor no Oni: Solar grava solarLock, o status e a marca, e também tira PDV (10 → 6)', async () => {
    reset();
    const actor = oniActor({
        solarLock: 0,
    });
    await applyToActor(actor, 4, false, [], {
        components: [
            {
                amount: 4,
                types: ['solar'],
            },
        ],
    });
    assert.equal(lastUpdate(actor)['system.death.solarLock'], 4);
    assert.equal(lastUpdate(actor)['system.death.hitSinceTurn'], 1);
    assert.ok(actor.statuses.has('regeneracao_suprimida'));
    assert.equal(lastUpdate(actor)['system.resources.pdv.value'], 6, 'PDV entra no golpe Solar');
    assert.equal(log.infos.length, 1);
});
test('applyToActor no Oni: Solar no turno livre (lock 1) não renova a janela nem religa o status', async () => {
    reset();
    const actor = oniActor({
        solarLock: 1,
    });
    await applyToActor(actor, 4, false, [], {
        components: [
            {
                amount: 4,
                types: ['solar'],
            },
        ],
    });
    assert.equal(lastUpdate(actor)['system.death.solarLock'], 1, 'lock segue 1');
    assert.equal(actor.statuses.has('regeneracao_suprimida'), false, 'sem status no turno livre');
    assert.equal(lastUpdate(actor)['system.death.hitSinceTurn'], 1, 'a marca do golpe entra');
});
test('applyToActor no Oni: components vazio com types Solar ainda marca (caminho applyTicks)', async () => {
    reset();
    const actor = oniActor({
        solarLock: 0,
    });
    await applyToActor(actor, 4, false, ['solar'], {
        components: [],
    });
    assert.equal(lastUpdate(actor)['system.death.solarLock'], 4);
    assert.equal(lastUpdate(actor)['system.death.hitSinceTurn'], 1);
});
test('Sequência: golpe Solar, depois três Novas rodadas: suprimida, suprimida, turno livre sem marca e sem bloqueio', async () => {
    reset();
    const actor = oniActor({
        solarLock: 0,
    });
    await applyToActor(actor, 4, false, [], {
        components: [
            {
                amount: 4,
                types: ['solar'],
            },
        ],
    });
    const d = () => actor.system.death;
    const block = () =>
        oniRegenerationBlock({
            statuses: [...actor.statuses],
            exhaustion: 0,
            solarLock: d().solarLock,
            hitSinceTurn: d().hitSinceTurn,
        });
    await actions.newRound.call(sheetFor(actor), {});
    assert.equal(d().solarLock, 3);
    assert.match(block(), /Regeneração Suprimida/, 'rodada 1: suprimida');
    await actions.newRound.call(sheetFor(actor), {});
    assert.equal(d().solarLock, 2);
    assert.ok(actor.statuses.has('regeneracao_suprimida'), 'rodada 2: ainda suprimida');
    assert.match(block(), /Regeneração Suprimida/, 'rodada 2: bloqueio segue');
    await actions.newRound.call(sheetFor(actor), {});
    assert.equal(d().solarLock, 1, 'rodada 3: turno livre');
    assert.equal(actor.statuses.has('regeneracao_suprimida'), false, 'status sai');
    assert.equal(d().hitSinceTurn, 0, 'marca Solar sai com a janela');
    assert.equal(block(), null, 'sem bloqueio no turno livre');
});
test('Sequência: golpe Glicínia (fora da janela) segue manual nas rodadas, sem janela', async () => {
    reset();
    const actor = oniActor({
        solarLock: 0,
    });
    await applyToActor(actor, 2, false, [], {
        components: [
            {
                amount: 2,
                types: ['Glicínia'],
            },
        ],
    });
    await actions.newRound.call(sheetFor(actor), {});
    assert.equal(actor.system.death.hitSinceTurn, 1, 'não sai sozinha: é manual');
    assert.match(
        oniRegenerationBlock({
            hitSinceTurn: actor.system.death.hitSinceTurn,
        }),
        /último turno/
    );
});
test('applyToActor no Oni: dano comum e cura mexem só no PDV, sem marca de Regeneração', async () => {
    reset();
    const oni = oniActor();
    await applyToActor(oni, 5, false, ['cortante'], {
        components: [
            {
                amount: 5,
                types: ['cortante'],
            },
        ],
    });
    assert.equal(lastUpdate(oni)['system.resources.pdv.value'], 5, 'dano comum: 10 → 5');
    await applyToActor(oni, 5, true, [], {
        components: [
            {
                amount: 5,
                types: [],
            },
        ],
    });
    assert.equal(lastUpdate(oni)['system.resources.pdv.value'], 10, 'cura: 5 → 10');
    assert.equal(
        oni.updates.every((u) => !('system.death.hitSinceTurn' in u)),
        true,
        'sem marca'
    );
});
test('applyToActor no Oni: sem permissão, não grava a marca', async () => {
    reset();
    const actor = oniActor();
    actor.isOwner = false;
    await applyToActor(actor, 4, false, [], {
        components: [
            {
                amount: 4,
                types: ['solar'],
            },
        ],
    });
    assert.equal(actor.updates.length, 0);
    assert.equal(log.errors.length, 1);
});
