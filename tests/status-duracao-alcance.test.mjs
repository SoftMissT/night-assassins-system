import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    STATUS_TURNS,
    autoCritFrom,
    movementAfterStatuses,
    timersAtTurnEnd,
} from '../module/core/status-rules.mjs';
import { weaponIsMelee } from '../module/core/weapons.mjs';

// E2 (Tipos de Status:363-369 e 445-447): contadores de duração; E3 (Deslocamento da ficha); E4 (crítico só corpo a corpo).

test('E2: Diminuição de Defesas dura 2 turnos; Supressão de Kekkijutsu, até o fim do turno em que foi aplicada', () => {
    assert.equal(STATUS_TURNS.diminuicao_defesas, 2);
    // Decisão 2 (2026-12-28): a Supressão padrão não tem mais contador 1 em STATUS_TURNS; o padrão é 0
    // (duracaoSupressaoKekkijutsu) e sai no fim de turno de combate. Ver tests/supressao-kekkijutsu.test.mjs.
    assert.equal(STATUS_TURNS.supressao_kekkijutsu, undefined);
});

test('E2: cada fim de turno tira 1; o contador que zera sai (Diminuição: 2 → 1 → sai)', () => {
    const st = new Set(['diminuicao_defesas']);
    const primeiro = timersAtTurnEnd({ diminuicao_defesas: 2 }, st);
    assert.deepEqual(primeiro, { next: { diminuicao_defesas: 1 }, expired: [] });
    const segundo = timersAtTurnEnd(primeiro.next, st);
    assert.deepEqual(segundo, { next: {}, expired: ['diminuicao_defesas'] });
});

test('E2: Supressão de Kekkijutsu com 1 sai no fim do turno', () => {
    const r = timersAtTurnEnd({ supressao_kekkijutsu: 1 }, new Set(['supressao_kekkijutsu']));
    assert.deepEqual(r, { next: {}, expired: ['supressao_kekkijutsu'] });
});

test('E2: contador de status que já foi removido à mão some sem sair de novo', () => {
    const r = timersAtTurnEnd({ diminuicao_defesas: 2 }, new Set());
    assert.deepEqual(r, { next: {}, expired: [] });
});

test('E3: Deslocamento com Hipotermia (−3 m, mínimo 1,5 m), Fratura (metade), Restrição e Exaustão 3+ (zero)', () => {
    assert.equal(movementAfterStatuses(12, new Set()), 12);
    assert.equal(movementAfterStatuses(12, new Set(['hipotermia'])), 9);
    assert.equal(movementAfterStatuses(3, new Set(['hipotermia'])), 1.5);
    assert.equal(movementAfterStatuses(12, new Set(['fratura'])), 6);
    assert.equal(movementAfterStatuses(12, new Set(['restricao'])), 0);
    assert.equal(movementAfterStatuses(12, new Set(), { exhaustion: 3 }), 0);
    assert.equal(movementAfterStatuses(12, new Set(), { exhaustion: 2 }), 12, 'Exaustão 2 só tira DEX, não o Movimento');
});

test('E4: "Corpo a corpo" é corpo a corpo; arremesso, arco, besta e arma de fogo não são', () => {
    assert.equal(weaponIsMelee({ type: 'Corpo a corpo' }), true);
    assert.equal(weaponIsMelee({ type: 'Arremesso' }), false);
    assert.equal(weaponIsMelee({ type: 'Arco' }), false);
    assert.equal(weaponIsMelee({ type: 'Arma de fogo' }), false);
});

test('E4: o campo reach do Item vence o tipo; sem tipo nem alcance, a regra não se aplica sozinha', () => {
    assert.equal(weaponIsMelee({ type: 'Arco', reach: 'corpo' }), true);
    assert.equal(weaponIsMelee({ type: 'Corpo a corpo', reach: 'alcance' }), false);
    assert.equal(weaponIsMelee({ type: '' }), null);
    assert.equal(weaponIsMelee({}), null);
});

test('E4: acerto corpo a corpo contra Paralisado ou Sonhando é crítico; à distância não', () => {
    assert.equal(autoCritFrom(new Set(['paralisado']), { melee: true }), 'Paralisado');
    assert.equal(autoCritFrom(new Set(['sonhando']), { melee: true }), 'Sonhando');
    assert.equal(autoCritFrom(new Set(['paralisado']), { melee: false }), null);
    assert.equal(autoCritFrom(new Set(['paralisado']), { melee: null }), null, 'alcance desconhecido: não aplica');
});
