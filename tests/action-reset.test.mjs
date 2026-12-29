/**
 * Reset automático das ações do turno (combatStart e combatTurnChange): cobre quem tem `system.actions`.
 * Hoje só o Caçador tem o campo; o Oni não tem e não recebe update. Se alguém der `actions` ao Oni,
 * o teste de schema quebra e lembra de estender o reset em combat-actions.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fireHook, makeActor, reset } from './helpers/foundry-stubs.mjs';
const actions = await import('../module/apps/combat-actions.mjs');
const { SlayerData } = await import('../module/data/slayer.mjs');
const { OniData } = await import('../module/data/oni.mjs');
actions.registerCombatAutomation();
const KEYS = ['movimento', 'ataque', 'especial', 'unica', 'completa', 'reacao'];
const allUsed = () => Object.fromEntries(KEYS.map((k) => [k, true]));
const allFree = () => Object.fromEntries(KEYS.map((k) => [k, false]));
const slayer = () =>
    makeActor({
        name: 'Caçador',
        system: {
            actions: allUsed(),
        },
    });
const oni = () => {
    const actor = makeActor({
        name: 'Oni',
    });
    actor.type = 'oni';
    delete actor.system.actions;
    return actor;
};
const combatOf = (...actors) => ({
    combatants: actors.map((actor) => ({
        actor,
    })),
});
test('schema: só o Caçador declara system.actions', () => {
    assert.ok('actions' in SlayerData.defineSchema());
    assert.equal('actions' in OniData.defineSchema(), false);
});
test('combatStart libera as seis ações do Caçador e não toca no Oni', async () => {
    reset();
    const s = slayer();
    const o = oni();
    await fireHook('combatStart', combatOf(s, o));
    assert.deepEqual(s.system.actions, allFree());
    assert.equal(o.updates.length, 0);
    assert.equal('actions' in o.system, false);
});
test('combatTurnChange (avançando) libera as ações do Caçador da vez; Oni da vez fica intacto', async () => {
    reset();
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
    const s = slayer();
    await turn(s);
    assert.deepEqual(s.system.actions, allFree());
    const o = oni();
    await turn(o);
    assert.equal(o.updates.length, 0);
});
test('combatTurnChange voltando o turno não reseta', async () => {
    reset();
    const s = slayer();
    await fireHook(
        'combatTurnChange',
        {
            combatant: {
                actor: s,
            },
        },
        {
            round: 2,
            turn: 1,
        },
        {
            round: 2,
            turn: 0,
        }
    );
    assert.deepEqual(s.system.actions, allUsed());
});
