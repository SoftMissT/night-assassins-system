import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    addTick,
    EXHAUSTION_LEVELS,
    exhaustionEffects,
    flameHeatEffects,
    flameStunCd,
    isTickStatus,
    solarLockHit,
    solarLockTurn,
    tickFormulas,
    ticksNext,
} from '../module/core/status-ticks.mjs';

test('ticksNext drops finished ticks and keeps the rest', () => {
    const state = [
        { id: 'sangramento', formula: '1d4', turns: 2 },
        { id: 'em_chamas', formula: '1d4', turns: 1 },
    ];
    assert.deepEqual(ticksNext(state), [{ id: 'sangramento', formula: '1d4', turns: 1 }]);
});

test('addTick: same status resets duration unless it stacks', () => {
    assert.deepEqual(
        addTick([{ id: 'em_chamas', formula: '1d4', turns: 2 }], 'em_chamas', {
            formula: '1d4',
            turns: 4,
        }),
        [{ id: 'em_chamas', formula: '1d4', turns: 4, source: '' }]
    );
    const poison = addTick([{ id: 'envenenado', formula: '2', turns: 2 }], 'envenenado', {
        formula: '3',
        turns: 2,
        stack: true,
    });
    assert.deepEqual(poison, [{ id: 'envenenado', formula: '2 + 3', turns: 2, source: '' }]);
});

test('corroido stacks dice; unknown id is refused', () => {
    const acid = addTick([{ id: 'corroido', formula: '1d4', turns: 3 }], 'corroido', {
        formula: '1d4',
        turns: 3,
    });
    assert.deepEqual(acid, [{ id: 'corroido', formula: '1d4 + 1d4', turns: 3, source: '' }]);
    assert.deepEqual(addTick([], 'desconhecido'), []);
    assert.equal(isTickStatus('envenenado'), true);
    assert.equal(
        tickFormulas([
            { id: 'a', formula: '1d4' },
            { id: 'b', formula: '2' },
        ]).join('|'),
        '1d4|2'
    );
});

test('exhaustion numeric effects by level', () => {
    assert.deepEqual(exhaustionEffects(0), {
        level: 0,
        acerto: 0,
        danoFixo: 0,
        dex: 0,
        disadvantageOnAttack: false,
    });
    assert.deepEqual(exhaustionEffects(1).acerto, -1);
    assert.deepEqual(exhaustionEffects(2).dex, -2);
    assert.equal(exhaustionEffects(4).disadvantageOnAttack, true);
    assert.deepEqual(exhaustionEffects(9).level, 8);
    assert.equal(EXHAUSTION_LEVELS.length, 8);
    assert.match(EXHAUSTION_LEVELS[0].effect, /-1/);
    assert.match(EXHAUSTION_LEVELS[1].effect, /DEX -2/);
    assert.match(EXHAUSTION_LEVELS[2].effect, /Enraizamento/);
    assert.match(EXHAUSTION_LEVELS[3].effect, /Desvantagem/);
    assert.match(EXHAUSTION_LEVELS[4].effect, /metade do PDV/);
    assert.match(EXHAUSTION_LEVELS[5].effect, /Vulnerável/);
    assert.match(EXHAUSTION_LEVELS[6].effect, /Atordoamento/);
    assert.match(EXHAUSTION_LEVELS[7].effect, /Morte/);
});

test('Brasas (revisão de 27/10/2026): só a maior faixa queima; Exaustão em 20 e 40; teste de VIT em 50', () => {
    const dice = [4, 5, 9, 10, 20, 30, 40, 50, 59, 60].map((p) => flameHeatEffects(p).formula);
    assert.deepEqual(dice, ['', '1d8', '1d8', '2d8', '3d8', '4d8', '5d8', '6d8', '6d8', '8d8']);
    assert.deepEqual(
        [5, 19, 20, 39, 40, 60].map((p) => flameHeatEffects(p).exhaustion),
        [0, 0, 1, 1, 2, 2]
    );
    assert.deepEqual(
        [49, 50].map((p) => flameHeatEffects(p).stunTest),
        [false, true]
    );
    assert.equal(flameStunCd(3, 7), 14); // 8 + FOR 3 + floor(7/2)
});

test('Solar em Oni: suprime dois turnos, não renova, um turno livre antes de voltar', () => {
    let lock = solarLockHit(0);
    const seen = [];
    for (let turn = 1; turn <= 4; turn++) {
        lock = solarLockHit(lock); // novo dano Solar antes de cada turno não renova
        const t = solarLockTurn(lock);
        seen.push(t.suppressed);
        lock = t.lock;
    }
    assert.deepEqual(seen, [true, true, false, false]);
    assert.equal(lock, 0);
    assert.equal(solarLockHit(lock), 4);
});
