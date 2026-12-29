import test from 'node:test';
import assert from 'node:assert/strict';
import { damageBuckets, isWoundOnly, MARK_DAMAGE_TYPES } from '../module/core/damage.mjs';
import { ONI_TURN_REGEN, oniHitMarks, oniTurnRegen } from '../module/core/oni.mjs';
// Regeneração Sombria (Origem Comum, início do turno do Oni) e marcas de Glicínia/Nichirin no núcleo puro.
const comum = (over = {}) => ({
    originId: 'oni_comum',
    pdv: 30,
    max: 50,
    necrotic: 0,
    statuses: [],
    ...over,
});
test('Origem Comum: recupera 2 PDV no início do turno (Origens/Comum.md)', () => {
    assert.equal(ONI_TURN_REGEN.oni_comum, 2);
    const r = oniTurnRegen(comum());
    assert.deepEqual(r, {
        applies: true,
        blocked: null,
        amount: 2,
        pdv: 32,
    });
});
test('Regeneração Sombria: teto no PDV máximo e nunca abaixo do PDV atual', () => {
    assert.equal(
        oniTurnRegen(
            comum({
                pdv: 49,
            })
        ).pdv,
        50
    );
    assert.equal(
        oniTurnRegen(
            comum({
                pdv: 49,
            })
        ).amount,
        1
    );
    assert.equal(
        oniTurnRegen(
            comum({
                pdv: 50,
            })
        ).amount,
        0
    );
});
test('Regeneração Sombria: o teto é máximo − Necrótico (como a ação Regeneração Oni)', () => {
    const r = oniTurnRegen(
        comum({
            pdv: 45,
            max: 50,
            necrotic: 4,
        })
    );
    assert.equal(r.pdv, 46);
    assert.equal(r.amount, 1);
    // PDV já acima do teto com Necrótico não baixa.
    assert.equal(
        oniTurnRegen(
            comum({
                pdv: 48,
                max: 50,
                necrotic: 4,
            })
        ).pdv,
        48
    );
});
test('Regeneração Sombria: sem máximo definido soma sem teto', () => {
    assert.equal(
        oniTurnRegen(
            comum({
                max: null,
                pdv: 90,
            })
        ).pdv,
        92
    );
});
test('Regeneração Sombria: dano Solar, Glicínia ou Nichirin desde o último turno bloqueia (com motivo)', () => {
    const r = oniTurnRegen(
        comum({
            hitSinceTurn: 1,
        })
    );
    assert.equal(r.applies, true);
    assert.equal(r.amount, 0);
    assert.equal(r.pdv, 30);
    assert.match(r.blocked, /desde o último turno/);
});
test('Regeneração Sombria: Regeneração Suprimida e janela Solar (solarLock ≥ 2) bloqueiam', () => {
    assert.match(
        oniTurnRegen(
            comum({
                statuses: ['regeneracao_suprimida'],
            })
        ).blocked,
        /Regeneração Suprimida/
    );
    assert.match(
        oniTurnRegen(
            comum({
                solarLock: 2,
            })
        ).blocked,
        /Regeneração Suprimida/
    );
    assert.equal(
        oniTurnRegen(
            comum({
                solarLock: 1,
            })
        ).amount,
        2
    );
});
test('Regeneração Sombria: morto, Supressão de Cura e Exaustão 8 bloqueiam', () => {
    assert.match(
        oniTurnRegen(
            comum({
                statuses: ['morto'],
            })
        ).blocked,
        /Morto/
    );
    assert.equal(
        oniTurnRegen(
            comum({
                statuses: ['supressao_cura'],
            })
        ).amount,
        0
    );
    assert.equal(
        oniTurnRegen(
            comum({
                exhaustion: 8,
            })
        ).amount,
        0
    );
});
test('Regeneração Sombria: Corrupção cura pela metade (2 vira 1)', () => {
    const r = oniTurnRegen(
        comum({
            statuses: ['corrupcao'],
        })
    );
    assert.equal(r.amount, 1);
    assert.equal(r.pdv, 31);
});
test('Regeneração Sombria: outras Origens não têm recuperação de PDV no início do turno', () => {
    for (const originId of [
        'passado_triste',
        'corte_palida',
        'transfigurado',
        'tela_do_submundo',
        'exterminador_corrompido',
    ]) {
        const r = oniTurnRegen(
            comum({
                originId,
            })
        );
        assert.equal(r.applies, false, originId);
        assert.equal(r.amount, 0);
    }
});
test('Marcas: Glicínia e Nichirin marcam o Oni (hitSinceTurn) como Solar, sem virar Solar', () => {
    assert.deepEqual(
        oniHitMarks([
            {
                amount: 3,
                types: ['glicinia'],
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
                amount: 3,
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
                amount: 3,
                types: ['cortante'],
            },
        ]),
        {
            solar: false,
            marked: false,
        }
    );
    // Valor zero não marca.
    assert.equal(
        oniHitMarks([
            {
                amount: 0,
                types: ['nichirin'],
            },
        ]).marked,
        false
    );
});
test('Marcas fora de DAMAGE_TYPES: Ferida com Nichirin continua Ferida pura (não vira dano comum)', () => {
    assert.ok(Object.hasOwn(MARK_DAMAGE_TYPES, 'nichirin'));
    assert.equal(isWoundOnly(['ferida', 'nichirin']), true);
    const b = damageBuckets([
        {
            amount: 5,
            types: ['ferida', 'nichirin'],
        },
    ]);
    assert.equal(b.wound, 5);
    assert.equal(b.common, 0);
    assert.equal(b.ambiguous, false);
    assert.deepEqual(b.types, []);
});
test('Marcas fora de DAMAGE_TYPES: Glicínia com Cortante não aparece como tipo de Resistência', () => {
    const b = damageBuckets([
        {
            amount: 4,
            types: ['cortante', 'glicinia'],
        },
    ]);
    assert.equal(b.common, 4);
    assert.deepEqual(b.types, ['cortante']);
});
