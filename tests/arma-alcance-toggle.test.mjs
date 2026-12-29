/**
 * Alcance da arma (Paralisia, Tipos de Status:209-221): o seletor da ficha grava `system.reach` ('' automático pelo tipo,
 * 'corpo', 'alcance'). O padrão vem do tipo do catálogo ("Corpo a corpo" é corpo a corpo). Crítico automático contra
 * Paralisado e Sonhando só vale no corpo a corpo.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { weaponIsMelee } from '../module/core/weapons.mjs';
import { autoCritFrom } from '../module/core/status-rules.mjs';

const ler = (rel) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

test('seletor de alcance está na ficha da arma e no contexto (reachOptions)', () => {
    assert.ok(ler('templates/item/item-sheet.hbs').includes('name="system.reach"'));
    assert.ok(ler('module/sheets/item-sheet.mjs').includes('reachOptions'));
});

test('automático: o tipo decide (Corpo a corpo é corpo a corpo; arco é alcance; sem tipo não se aplica)', () => {
    assert.equal(weaponIsMelee({ type: 'Corpo a corpo', reach: '' }), true);
    assert.equal(weaponIsMelee({ type: 'Arco', reach: '' }), false);
    assert.equal(weaponIsMelee({ reach: '' }), null);
});

test('o campo gravado vence o tipo: alcance com tipo corpo a corpo vira alcance', () => {
    assert.equal(weaponIsMelee({ type: 'Corpo a corpo', reach: 'alcance' }), false);
    assert.equal(weaponIsMelee({ type: 'Arco', reach: 'corpo' }), true);
});

test('crítico automático contra Paralisado e Sonhando só no corpo a corpo', () => {
    assert.equal(autoCritFrom(['paralisado'], { melee: true }), 'Paralisado');
    assert.equal(autoCritFrom(['sonhando'], { melee: true }), 'Sonhando');
    assert.equal(autoCritFrom(['paralisado'], { melee: false }), null, 'à distância não é crítico');
    assert.equal(autoCritFrom(['paralisado'], { melee: null }), null, 'sem tipo, a regra não se aplica sozinha');
});
