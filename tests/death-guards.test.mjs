import test from 'node:test';
import assert from 'node:assert/strict';
import {
    answerDialogs,
    clickCard,
    fireHook,
    log,
    makeActor,
    nextRolls,
    reset,
    setTargets,
} from './helpers/foundry-stubs.mjs';
const actions = await import('../module/apps/combat-actions.mjs');
const { SlayerSheet } = await import('../module/sheets/slayer-sheet.mjs');
const { DEFAULT_OPTIONS } = SlayerSheet;
actions.registerCombatAutomation();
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
const sheetCall = (action, actor, dataset = {}) =>
    DEFAULT_OPTIONS.actions[action].call(
        {
            document: actor,
            isEditable: true,
        },
        {
            preventDefault() {},
        },
        {
            dataset,
        }
    );
const pdr = (actor) => actor.system.resources.pdr.value;
/**
 * Every handler that spends an Action, PDR or Fôlego: `run` drives it, `spent` proves the positive control really spent.
 * The same fixture runs awake (must spend), À Beira da Morte (must not) and Morto (must not).
 */
const HANDLERS = {
    'Campo Marcial': {
        run: (a) => {
            answerDialogs('pressao');
            return actions.activateField(a);
        },
        spent: (a) => pdr(a) === 14,
    },
    'Forma Absoluta': {
        run: (a) => {
            answerDialogs('ruptura');
            return actions.activateAbsoluteForm(a);
        },
        spent: (a) => pdr(a) === 12,
    },
    'Forma Absoluta · rolar Bastião': {
        run: (a) =>
            clickCard('[data-nas-ability]', {
                nasAbility: 'absolute-roll',
                actor: a.uuid,
                profile: 'bastiao',
            }),
        spent: () => log.rolls.includes('4d12'),
    },
    'Intenção Marcial': {
        run: (a) =>
            clickCard('[data-nas-ability]', {
                nasAbility: 'intencao',
                actor: a.uuid,
                formula: '1d20 + 4',
                label: 'Vontade',
                total: '8',
                cd: '12',
                natural: '4',
            }),
        spent: (a) => a.system.abilities.intencaoUsed && pdr(a) < 20,
    },
    'Unidade de Corpo e Alma': {
        run: (a) =>
            clickCard('[data-nas-ability]', {
                nasAbility: 'unidade',
                actor: a.uuid,
                formula: '1d20 + 4',
                label: 'Vontade',
                total: '10',
                cd: '12',
                natural: '6',
            }),
        spent: (a) => a.system.abilities.unidadeUsed && pdr(a) < 20,
    },
    'Corte Antecipado': {
        system: {
            proficientWeapon: 'Katana',
        },
        items: () => [katana()],
        run: (a) => {
            answerDialogs(null);
            return clickCard('[data-nas-ability]', {
                nasAbility: 'corte-antecipado',
                actor: a.uuid,
                mode: '',
            });
        },
        spent: (a) => pdr(a) === 18 && a.system.actions.reacao,
    },
    Congelar: {
        system: {
            passives: {
                freeze: 5,
            },
        },
        run: (a) => {
            setTargets(
                makeActor({
                    name: 'Oni',
                })
            );
            answerDialogs(true, true);
            return actions.useFreeze(a);
        },
        spent: (a) => a.system.actions.unica === true,
    },
    'PDR no dano da arma': {
        run: (a) =>
            actions.rollDamageEntries(a, {
                name: 'Katana',
                entries: [
                    {
                        label: 'Katana',
                        formula: '1d8',
                        fixed: 0,
                        attrs: [],
                        types: ['cortante'],
                    },
                ],
                pdr: 3,
                reminders: [],
            }),
        spent: (a) => pdr(a) === 17,
    },
    'Veneno · Estocada': {
        run: (a) =>
            clickCard('[data-nas-veneno]', {
                nasVeneno: 'lunge',
                actor: a.uuid,
            }),
        spent: () => log.rolls.length === 1 && log.cards.length === 1,
    },
    'Veneno · Espinhos': {
        run: (a) =>
            clickCard('[data-nas-veneno]', {
                nasVeneno: 'spikes',
                actor: a.uuid,
            }),
        spent: () => log.rolls.length === 1,
    },
    'Veneno · subida da Bomba de Gás': {
        run: (a) => {
            nextRolls({
                total: 15,
            });
            return clickCard('[data-nas-veneno]', {
                nasVeneno: 'gas-climb',
                actor: a.uuid,
            });
        },
        spent: (a) => a.system.actions.especial === true,
    },
    'Veneno · Bomba de Gás': {
        run: (a) =>
            clickCard('[data-nas-veneno]', {
                nasVeneno: 'gas',
                actor: a.uuid,
                level: '1',
            }),
        spent: () => log.rolls.length === 1,
    },
    'Ação de Movimento (ficha)': {
        run: (a) =>
            sheetCall('toggleAction', a, {
                key: 'movimento',
            }),
        spent: (a) => a.system.actions.movimento === true,
    },
    'Ação Épica (ficha)': {
        system: {
            resources: {
                pdr: {
                    value: 3,
                },
            },
        },
        run: (a) => {
            answerDialogs(true);
            return sheetCall('toggleEpic', a);
        },
        spent: (a) => a.system.resources.folego.value === 0 && pdr(a) === 20,
    },
    'Usar item': {
        items: () => [
            {
                id: 'g1',
                type: 'gear',
                name: 'Bandagens',
                system: {
                    quantity: 2,
                    heal: '1d4',
                    category: 'consumivel',
                },
                updates: [],
                async update(d) {
                    this.updates.push(d);
                },
            },
        ],
        run: (a) => actions.useGear(a, a.items.get('g1')),
        spent: (a) => a.items.get('g1').updates.length > 0,
    },
};
for (const [name, spec] of Object.entries(HANDLERS)) {
    const fixture = (statuses) =>
        makeActor({
            system: structuredClone(spec.system ?? {}),
            items: spec.items?.() ?? [],
            statuses,
        });
    test(`§1 ${name}: acordado gasta (controle positivo)`, async () => {
        reset();
        const actor = fixture([]);
        await spec.run(actor);
        assert.ok(
            spec.spent(actor),
            `não gastou: ${JSON.stringify({ updates: actor.updates, log })}`
        );
    });
    for (const status of ['beira_da_morte', 'morto']) {
        test(`§1 ${name}: bloqueado com ${status}`, async () => {
            reset();
            const actor = fixture([status]);
            const before = structuredClone(actor.system);
            await spec.run(actor);
            assert.deepEqual(actor.updates, []);
            assert.deepEqual(actor.system, before);
            assert.deepEqual(log.rolls, []);
            assert.equal(log.dialogs, 0, 'não deve abrir diálogo');
            for (const item of actor.items) assert.deepEqual(item.updates ?? [], []);
            assert.equal(log.warns.length, 1);
            assert.match(log.warns[0], status === 'morto' ? /Morto/ : /À Beira da Morte/);
        });
    }
}
// ---------------------------------------------------------------- Morto (4ª queda deixa beira_da_morte E morto)
const DEAD = ['beira_da_morte', 'morto'];
const deadActor = (extra = {}) =>
    makeActor({
        statuses: DEAD,
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
            death: {
                marks: 3,
                falls: 4,
            },
        },
        ...extra,
    });
const assertStillDead = (actor) => {
    assert.equal(actor.system.resources.pdv.value, 0);
    assert.ok(actor.statuses.has('morto'));
    assert.deepEqual(actor.updates, []);
};
test('Morto: cura do cartão não revive (controle: À Beira da Morte acorda)', async () => {
    reset();
    const dead = deadActor();
    await actions.applyToActor(dead, 12, true);
    assertStillDead(dead);
    assert.match(log.warns[0], /Morto/);
    const downed = makeActor({
        statuses: ['beira_da_morte'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
            death: {
                marks: 2,
                falls: 1,
            },
        },
    });
    await actions.applyToActor(downed, 12, true);
    assert.equal(downed.system.resources.pdv.value, 12);
    assert.equal(downed.system.death.marks, 0);
    assert.ok(!downed.statuses.has('beira_da_morte'));
});
test('Morto: item de cura não é gasto num alvo morto (controle: alvo vivo gasta)', async () => {
    const kit = () => ({
        id: 'g1',
        type: 'gear',
        name: 'Bandagens',
        system: {
            quantity: 2,
            heal: '1d4',
            category: 'consumivel',
        },
        updates: [],
        async update(d) {
            this.updates.push(d);
        },
    });
    reset();
    const item = kit();
    setTargets(deadActor());
    await actions.useGear(
        makeActor({
            items: [item],
        }),
        item
    );
    assert.deepEqual(item.updates, []);
    assert.deepEqual(log.rolls, []);
    const used = kit();
    setTargets(makeActor());
    await actions.useGear(
        makeActor({
            items: [used],
        }),
        used
    );
    assert.deepEqual(used.updates, [
        {
            'system.quantity': 1,
        },
    ]);
});
test('Morto: Determinação Final é recusada antes e durante o diálogo (controle: caído acorda com 1 PDV)', async () => {
    reset();
    const dead = deadActor();
    assert.equal(await actions.finalStand(dead), false);
    assertStillDead(dead);
    assert.equal(log.dialogs, 0);
    const falling = makeActor({
        statuses: ['beira_da_morte'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
        },
    });
    answerDialogs(() => {
        falling.statuses.add('morto');
        return {
            cd: 15,
            bond: false,
            motive: '',
        };
    });
    assert.equal(await actions.finalStand(falling), false);
    assertStillDead(falling);
    const saved = makeActor({
        statuses: ['beira_da_morte'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
        },
    });
    answerDialogs({
        cd: 15,
        bond: false,
        motive: '',
    });
    nextRolls({
        total: 19,
        natural: 15,
    });
    await actions.finalStand(saved);
    assert.equal(saved.system.resources.pdv.value, 1);
    assert.equal(saved.system.death.exhaustion, 2);
    assert.ok(!saved.statuses.has('beira_da_morte'));
});
test('Morto: o botão da Determinação Final continua ativo quando a rolagem é recusada', async () => {
    reset();
    const btn = await clickCard('[data-nas-final-stand]', {
        nasFinalStand: deadActor().uuid,
        actor: deadActor().uuid,
    });
    assert.equal(btn.disabled, false);
});
test('Morto: virar o turno não rola Teste de Morte (controle: caído rola)', async () => {
    const turn = (actor) =>
        fireHook(
            'combatTurnChange',
            {
                combatant: {
                    actor,
                },
            },
            {
                round: 1,
                turn: 0,
            },
            {
                round: 1,
                turn: 1,
            }
        );
    reset();
    const dead = deadActor();
    await turn(dead);
    assert.deepEqual(log.rolls, []);
    assert.equal(dead.system.death.marks, 3);
    reset();
    const downed = makeActor({
        statuses: ['beira_da_morte'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
        },
    });
    nextRolls({
        total: 15,
    });
    await turn(downed);
    assert.equal(log.rolls.length, 1);
    assert.equal(downed.system.death.marks, 1);
    reset();
    const stable = makeActor({
        statuses: ['beira_da_morte', 'estabilizado'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
        },
    });
    await turn(stable);
    assert.deepEqual(log.rolls, []);
});
test('Morto: Estabilizar não age sobre um morto, nem gasta a Ação Única (controle: caído estabiliza)', async () => {
    reset();
    const healer = makeActor({
        name: 'Aliado',
    });
    setTargets(deadActor());
    await actions.stabilize(healer);
    assert.equal(healer.system.actions.unica, false);
    assert.equal(log.dialogs, 0);
    const dying = makeActor({
        statuses: ['beira_da_morte'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
        },
    });
    setTargets(dying);
    answerDialogs(() => {
        dying.statuses.add('morto');
        return 'int';
    });
    await actions.stabilize(healer);
    assert.equal(healer.system.actions.unica, false, 'morreu com o diálogo aberto');
    assert.ok(!dying.statuses.has('estabilizado'));
    const downed = makeActor({
        statuses: ['beira_da_morte'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
        },
    });
    setTargets(downed);
    answerDialogs('int');
    nextRolls({
        total: 15,
        natural: 14,
    });
    await actions.stabilize(healer);
    assert.equal(healer.system.actions.unica, true);
    assert.ok(downed.statuses.has('estabilizado'));
});
test('Morto: descanso é recusado antes e durante o diálogo', async () => {
    for (const type of ['campo', 'completo', 'profunda']) {
        reset();
        const dead = deadActor();
        await actions.takeRest(dead, type);
        assertStillDead(dead);
        assert.equal(log.dialogs, 0, type);
    }
    reset();
    const dying = makeActor({
        statuses: ['beira_da_morte'],
        system: {
            resources: {
                pdv: {
                    value: 0,
                },
            },
        },
    });
    answerDialogs(() => {
        dying.statuses.add('morto');
        return {
            type: 'completo',
        };
    });
    await actions.takeRest(dying, 'completo');
    assertStillDead(dying);
});
// ---------------------------------------------------------------- Estabilizado sai ao acordar
test('Acordar tira Estabilizado: por cura e por descanso; a próxima queda volta a rolar Teste de Morte', async () => {
    const stable = () =>
        makeActor({
            statuses: ['beira_da_morte', 'estabilizado'],
            system: {
                resources: {
                    pdv: {
                        value: 0,
                    },
                },
                death: {
                    marks: 2,
                    falls: 1,
                },
            },
        });
    reset();
    const healed = stable();
    await actions.applyToActor(healed, 5, true);
    assert.deepEqual(
        [healed.statuses.has('estabilizado'), healed.statuses.has('beira_da_morte')],
        [false, false]
    );
    await actions.applyToActor(healed, 99, false, ['cortante']);
    assert.ok(healed.statuses.has('beira_da_morte'));
    assert.ok(!healed.statuses.has('estabilizado'));
    reset();
    const rested = stable();
    answerDialogs({
        type: 'completo',
    });
    await actions.takeRest(rested, 'completo');
    assert.ok(rested.system.resources.pdv.value > 0);
    assert.equal(rested.system.death.marks, 0);
    assert.deepEqual(
        [rested.statuses.has('estabilizado'), rested.statuses.has('beira_da_morte')],
        [false, false]
    );
});
