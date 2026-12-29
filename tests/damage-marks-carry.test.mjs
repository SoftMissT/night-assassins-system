import test from 'node:test';
import assert from 'node:assert/strict';
import { carryMarkTypes, damageBuckets, damageFormulas } from '../module/core/damage.mjs';
import { oniHitMarks } from '../module/core/oni.mjs';
// Glicínia e Nichirin (marcas de Regeneração Oni) precisam chegar ao Oni mesmo quando o golpe é dividido em Ferida.
test('carryMarkTypes: a marca vai para toda parte com dano, e a parte zerada fica como está', () => {
    const parts = [
        {
            amount: 0,
            types: ['cortante'],
        },
        {
            amount: 5,
            types: ['ferida'],
        },
    ];
    const out = carryMarkTypes(parts, ['ferida', 'nichirin']);
    assert.deepEqual(out[0], {
        amount: 0,
        types: ['cortante'],
    });
    assert.deepEqual(out[1], {
        amount: 5,
        types: ['ferida', 'nichirin'],
    });
});
test('carryMarkTypes: sem marca, a lista volta igual', () => {
    const parts = [
        {
            amount: 3,
            types: ['cortante'],
        },
    ];
    assert.equal(carryMarkTypes(parts, ['cortante']), parts);
});
test('Ferida + Nichirin dividido em Ferida pura: o Oni recebe a marca (hitSinceTurn) e a Ferida continua Ferida', () => {
    const parts = carryMarkTypes(
        [
            {
                amount: 5,
                types: ['ferida'],
            },
        ],
        ['ferida', 'nichirin']
    );
    assert.equal(oniHitMarks(parts).marked, true);
    const b = damageBuckets(parts);
    assert.equal(b.wound, 5);
    assert.equal(b.common, 0);
    assert.equal(b.ambiguous, false);
});
test('Glicínia no golpe comum: a marca fica na parte comum e não vira tipo de Resistência', () => {
    const parts = carryMarkTypes(
        [
            {
                amount: 4,
                types: ['cortante'],
            },
        ],
        ['cortante', 'glicinia']
    );
    assert.equal(oniHitMarks(parts).marked, true);
    assert.deepEqual(damageBuckets(parts).types, ['cortante']);
});
test('damageFormulas: entrada Ferida + Nichirin mantém a marca no tipo do golpe', () => {
    const r = damageFormulas(
        [
            {
                formula: '1d8',
                fixed: 0,
                attrs: [],
                types: ['ferida', 'nichirin'],
                label: 'Teste',
            },
        ],
        {}
    );
    assert.ok(r.types.includes('nichirin'), JSON.stringify(r));
    assert.ok(r.types.includes('ferida'), JSON.stringify(r));
});
test('damageFormulas: entrada comum sem marca não muda', () => {
    const r = damageFormulas(
        [
            {
                formula: '2d6',
                fixed: 0,
                attrs: [],
                types: ['cortante'],
                label: 'Teste',
            },
        ],
        {}
    );
    assert.deepEqual(r.types, ['cortante']);
});
