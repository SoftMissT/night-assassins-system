import assert from 'node:assert/strict';
import { test } from 'node:test';
import CATALOG from '../module/catalogs/breathings.json' with { type: 'json' };
import { CLASS_IDS } from '../module/core/classes.mjs';
import {
    COMPATIBLE,
    INCOMPATIBLE,
    UNDEFINED_COMPAT,
    breathingId,
    canUseThisTurn,
    checkPayment,
    compatCost,
    extraCost,
    newTurnState,
    pairCompatibility,
    registerUse,
    secondaryBreathingLevel,
    totalCost,
    validateSecondary,
    variationSlots,
} from '../module/core/dual-breathing.mjs';
const DUAL = CLASS_IDS.duasRespiracoes;
const PRIMARY = {
    kind: 'tecnica',
    breathing: 'primaria',
};
const SECONDARY = {
    kind: 'tecnica',
    breathing: 'secundaria',
};
const MINOR = {
    kind: 'variacao',
    type: 'menor',
};
const DERIVED = {
    kind: 'variacao',
    type: 'derivada',
};
const BASE = {
    pdr: 3,
};
const pay = (use, compat) => {
    const { pdr, pdv } = totalCost(BASE, use, compat);
    return [pdr, pdv];
};
test('Kim (Metal + Sangue): compatible, +1 PDR per Secondary technique or Variation', () => {
    const { compat, source, pending } = pairCompatibility('metal', 'sangue');
    assert.deepEqual([compat, source, pending], [COMPATIBLE, 'tabela', false]);
    assert.deepEqual(pay(PRIMARY, compat), [3, 0]);
    assert.deepEqual(pay(SECONDARY, compat), [4, 0]);
    assert.deepEqual(pay(MINOR, compat), [4, 0]);
    assert.deepEqual(pay(DERIVED, compat), [5, 0]);
    assert.equal(
        checkPayment(
            {
                pdr: 4,
                pdv: 1,
            },
            totalCost(BASE, SECONDARY, compat)
        ).ok,
        true
    );
    assert.deepEqual(
        checkPayment(
            {
                pdr: 3,
                pdv: 30,
            },
            totalCost(BASE, SECONDARY, compat)
        ).errors,
        ['pdr-insuficiente']
    );
});
test('Hwan (Chamas + Neve): incompatible, +2 PDR and +2 PDV', () => {
    const { compat, source } = pairCompatibility('chamas', 'neve');
    assert.deepEqual([compat, source], [INCOMPATIBLE, 'tabela']);
    assert.deepEqual(pay(PRIMARY, compat), [3, 0]);
    assert.deepEqual(pay(SECONDARY, compat), [5, 2]);
    assert.deepEqual(pay(MINOR, compat), [5, 2]);
    assert.deepEqual(pay(DERIVED, compat), [6, 2]);
    const cost = totalCost(BASE, SECONDARY, compat);
    assert.deepEqual(
        checkPayment(
            {
                pdr: 5,
                pdv: 2,
            },
            cost
        ),
        {
            ok: false,
            errors: ['pdv-insuficiente'],
        }
    );
    assert.equal(
        checkPayment(
            {
                pdr: 5,
                pdv: 3,
            },
            cost
        ).ok,
        true
    );
});
test('compatibility: order does not matter and full names work', () => {
    assert.equal(pairCompatibility('sangue', 'metal').compat, COMPATIBLE);
    assert.equal(
        pairCompatibility('Respiração da Neve', {
            key: 'chamas',
            name: 'Respiração da Chamas',
        }).compat,
        INCOMPATIBLE
    );
});
test('compatibility: any other catalog pair is left to the Mestre', () => {
    const keys = CATALOG.breathings.map((b) => b.key);
    const classified = [];
    for (const [i, a] of keys.entries())
        for (const b of keys.slice(i)) {
            if (!pairCompatibility(a, b).pending) classified.push([a, b].sort().join('+'));
        }
    assert.deepEqual(classified.sort(), ['chamas+neve', 'metal+sangue']);
    assert.deepEqual(pairCompatibility('pedra', 'magma'), {
        compat: UNDEFINED_COMPAT,
        source: 'indefinida',
        pending: true,
    });
    assert.deepEqual(extraCost(SECONDARY, UNDEFINED_COMPAT), {
        pdr: 0,
        pdv: 0,
        pending: true,
    });
    assert.equal(totalCost(BASE, SECONDARY, UNDEFINED_COMPAT).pending, true);
    assert.equal(totalCost(BASE, PRIMARY, UNDEFINED_COMPAT).pending, false);
});
test('Mestre override beats the table and can be cleared', () => {
    const hwan = pairCompatibility('chamas', 'neve', COMPATIBLE);
    assert.equal(hwan.source, 'mestre');
    assert.deepEqual(pay(SECONDARY, hwan.compat), [4, 0]);
    assert.equal(pairCompatibility('pedra', 'magma', INCOMPATIBLE).compat, INCOMPATIBLE);
    assert.equal(pairCompatibility('chamas', 'neve', UNDEFINED_COMPAT).compat, INCOMPATIBLE);
    assert.equal(pairCompatibility('chamas', 'neve', 'lixo').source, 'tabela');
});
test('costs are fresh objects and unknown uses throw', () => {
    compatCost(COMPATIBLE).pdr = 99;
    assert.equal(compatCost(COMPATIBLE).pdr, 1);
    for (const use of [
        undefined,
        {},
        {
            kind: 'variacao',
        },
        {
            kind: 'variacao',
            type: 'composta',
        },
        {
            kind: 'tecnica',
        },
    ]) {
        assert.throws(() => extraCost(use, COMPATIBLE), TypeError);
    }
});
test('Secondary: must differ from the Primary and needs the class', () => {
    const errors = (primary, secondary, classId = DUAL) =>
        validateSecondary({
            primary,
            secondary,
            classId,
        }).errors;
    assert.deepEqual(errors('metal', 'sangue'), []);
    assert.deepEqual(errors('metal', 'Respiração do Metal'), ['mesma-respiracao']);
    assert.deepEqual(errors('metal', ''), ['secundaria-ausente']);
    assert.deepEqual(errors('', ''), ['primaria-ausente', 'secundaria-ausente']);
    assert.deepEqual(errors('metal', 'sangue', CLASS_IDS.kakushi), ['classe']);
});
test("Secondary: homebrew Breathings share the key 'custom' and are compared by name", () => {
    const custom = (name) => ({
        key: 'custom',
        name,
    });
    assert.equal(
        validateSecondary({
            primary: custom('Cinzas'),
            secondary: custom('Poeira'),
            classId: DUAL,
        }).ok,
        true
    );
    assert.equal(
        validateSecondary({
            primary: custom('Cinzas'),
            secondary: custom('cinzas '),
            classId: DUAL,
        }).ok,
        false
    );
});
test('Secondary: Mestre decisions still pending are warnings', () => {
    const warnings = (extra) =>
        validateSecondary({
            primary: 'pedra',
            secondary: 'magma',
            classId: DUAL,
            ...extra,
        }).warnings;
    assert.deepEqual(warnings({}), ['aprovacao-mestre', 'compatibilidade']);
    assert.deepEqual(
        warnings({
            approved: true,
            override: COMPATIBLE,
        }),
        []
    );
});
test('breathingId: every catalog name resolves to its key', () => {
    for (const { key, name } of CATALOG.breathings) assert.equal(breathingId(name), key);
});
test('Secondary level follows 2/6/10/14 and requires the class', () => {
    const expected = {
        1: 0,
        2: 1,
        5: 1,
        6: 2,
        9: 2,
        10: 3,
        13: 3,
        14: 4,
        20: 4,
    };
    for (const [level, value] of Object.entries(expected))
        assert.equal(secondaryBreathingLevel(Number(level), DUAL), value, `level ${level}`);
    assert.equal(secondaryBreathingLevel(14, CLASS_IDS.mestreBatalha), 0);
    assert.equal(secondaryBreathingLevel(14, ''), 0);
});
test('variationSlots per rank', () => {
    const slots = (level, id = DUAL) => Object.values(variationSlots(level, id));
    assert.deepEqual(
        [3, 4, 6, 8, 11, 12, 20].map((l) => slots(l)),
        [
            [0, 0, 0],
            [1, 0, 0],
            [2, 0, 0],
            [2, 1, 0],
            [2, 1, 0],
            [2, 1, 1],
            [2, 1, 1],
        ]
    );
    assert.deepEqual(slots(12, CLASS_IDS.kakushi), [0, 0, 0]);
});
test('turn: one Secondary technique OR one Variation; the Primary does not count', () => {
    const start = newTurnState();
    const afterPrimary = registerUse(start, PRIMARY);
    assert.equal(canUseThisTurn(afterPrimary, SECONDARY), true);
    const used = registerUse(afterPrimary, SECONDARY);
    assert.deepEqual(start, {
        uses: 0,
    });
    assert.equal(canUseThisTurn(used, SECONDARY), false);
    assert.equal(canUseThisTurn(used, MINOR), false);
    assert.equal(canUseThisTurn(used, PRIMARY), true);
    assert.throws(() => registerUse(used, DERIVED), RangeError);
    assert.equal(canUseThisTurn(newTurnState(), MINOR), true);
    assert.equal(canUseThisTurn(registerUse(newTurnState(), MINOR), MINOR, 2), true);
});
