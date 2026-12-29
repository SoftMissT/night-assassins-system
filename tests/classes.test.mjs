import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    CLASSES,
    CLASS_IDS,
    EARLY_CREATION_CLASS_IDS,
    RANK_MILESTONES,
    RESERVED_CLASS_LEVELS,
    activeBenefits,
    classMilestones,
    earlyCreationClassOptions,
    resolveEarlyCreationClass,
    findClass,
    hasBenefit,
    unlockedBenefits,
    unlockedRanks,
} from '../module/core/classes.mjs';
import { LEVELS } from '../module/core/levels.mjs';
import { classRank } from '../module/core/progression.mjs';
import { POISON_CLASS_ID } from '../module/core/veneno.mjs';
const RANKS = ['C', 'B', 'A', 'S', 'SS'];
test('classes: the 5 specializations use the ids already stored on actors', () => {
    assert.deepEqual(
        CLASSES.map((c) => [c.id, c.name]),
        [
            ['classe_mb', 'Mestre de Batalha'],
            ['classe_usuario_de_veneno', 'Usuário de Veneno'],
            ['classe_kakushi', 'Kakushi'],
            ['classe_companheiro_oni', 'Companheiro de Oni'],
            ['classe_usuario_de_duas_resp', 'Usuário de Duas Respirações'],
        ]
    );
    assert.equal(CLASS_IDS.veneno, POISON_CLASS_ID);
});
test('classes: rank milestones are 4/6/8/11/12', () => {
    assert.deepEqual(
        RANK_MILESTONES.map((m) => [m.rank, m.level]),
        [
            ['C', 4],
            ['B', 6],
            ['A', 8],
            ['S', 11],
            ['SS', 12],
        ]
    );
});
test('classes: unlocked ranks agree with classRank and with the catalog on levels 1-20', () => {
    for (let level = 1; level <= 20; level++) {
        const top = unlockedRanks(level).at(-1) ?? null;
        assert.equal(top, classRank(level), `level ${level}`);
        assert.equal(top, LEVELS[level].classRank, `level ${level}`);
    }
});
test('classes: each class has one benefit per rank, with unique ids and valid replacements', () => {
    const ids = CLASSES.flatMap((c) => c.benefits.map((b) => b.id));
    assert.equal(ids.length, 25);
    assert.equal(new Set(ids).size, 25);
    for (const { id, benefits } of CLASSES) {
        assert.deepEqual(
            benefits.map((b) => b.rank),
            RANKS,
            id
        );
        for (const b of benefits) {
            assert.ok(b.name && b.summary, b.id);
            for (const old of b.replaces)
                assert.ok(
                    benefits.findIndex((x) => x.id === old) < benefits.indexOf(b) &&
                        benefits.some((x) => x.id === old),
                    b.id
                );
        }
    }
});
test('classes: benefits unlock one by one', () => {
    for (const { id } of CLASSES) {
        assert.deepEqual(
            [1, 3, 4, 5, 6, 8, 10, 11, 12].map((l) => unlockedBenefits(id, l).length),
            [0, 0, 1, 1, 2, 3, 3, 4, 5],
            id
        );
    }
    assert.equal(hasBenefit(CLASS_IDS.kakushi, 10, 'injecao-de-adrenalina'), false);
    assert.equal(hasBenefit(CLASS_IDS.kakushi, 11, 'injecao-de-adrenalina'), true);
    assert.equal(hasBenefit(CLASS_IDS.mestreBatalha, 12, 'amparar'), false);
});
test('classes: reserved levels 16 and 20 add nothing to level 12', () => {
    assert.deepEqual(RESERVED_CLASS_LEVELS, [16, 20]);
    for (const { id } of CLASSES) {
        for (const level of RESERVED_CLASS_LEVELS)
            assert.deepEqual(unlockedBenefits(id, level), unlockedBenefits(id, 12));
    }
});
test('classes: a replaced benefit leaves the active list (+4 never adds to +2)', () => {
    const active = (id, level) => activeBenefits(id, level).map((b) => b.id);
    assert.deepEqual(active(CLASS_IDS.mestreBatalha, 4), ['ataque-dilacerador']);
    assert.deepEqual(active(CLASS_IDS.mestreBatalha, 6), ['ataque-dilacerador-aprimorado']);
    assert.deepEqual(active(CLASS_IDS.kakushi, 6), ['amparar-aprimorado']);
    assert.deepEqual(active(CLASS_IDS.veneno, 6), ['veneno-agravado']);
    assert.deepEqual(active(CLASS_IDS.duasRespiracoes, 6), [
        'segunda-respiracao',
        'forja-de-variacoes',
    ]);
});
test('classes: milestones expose level and state; unknown class is empty', () => {
    assert.deepEqual(
        classMilestones(CLASS_IDS.companheiroOni, 8).map((m) => [m.level, m.unlocked]),
        [
            [4, true],
            [6, true],
            [8, true],
            [11, false],
            [12, false],
        ]
    );
    for (const id of ['', undefined, 'inexistente']) {
        assert.equal(findClass(id), null);
        assert.deepEqual(unlockedBenefits(id, 20), []);
    }
});
test('creation exception: only Companheiro de Oni and Usuário de Duas Respirações may be taken at level 1', () => {
    assert.deepEqual(
        [...EARLY_CREATION_CLASS_IDS].sort(),
        [CLASS_IDS.companheiroOni, CLASS_IDS.duasRespiracoes].sort()
    );
    for (const id of [CLASS_IDS.mestreBatalha, CLASS_IDS.veneno, CLASS_IDS.kakushi]) {
        assert.equal(EARLY_CREATION_CLASS_IDS.includes(id), false);
    }
});
test('creation select lists only the two exception classes, never the other three', () => {
    const options = earlyCreationClassOptions(CLASS_IDS.duasRespiracoes);
    assert.deepEqual(
        options.map((o) => o.id).sort(),
        [CLASS_IDS.companheiroOni, CLASS_IDS.duasRespiracoes].sort()
    );
    assert.deepEqual(
        options.map((o) => o.name).sort(),
        ['Companheiro de Oni', 'Usuário de Duas Respirações'].sort()
    );
    assert.deepEqual(
        options.filter((o) => o.selected).map((o) => o.id),
        [CLASS_IDS.duasRespiracoes]
    );
    assert.equal(
        earlyCreationClassOptions().some((o) => o.selected),
        false
    );
});
test('creation saves a level-1 class only for the two exceptions and only when the GM allows it', () => {
    for (const id of EARLY_CREATION_CLASS_IDS) {
        assert.equal(resolveEarlyCreationClass(id, true), id);
        assert.equal(resolveEarlyCreationClass(id, false), null);
    }
    for (const id of [
        CLASS_IDS.mestreBatalha,
        CLASS_IDS.veneno,
        CLASS_IDS.kakushi,
        '',
        undefined,
        'inexistente',
    ]) {
        assert.equal(resolveEarlyCreationClass(id, true), null);
    }
});
