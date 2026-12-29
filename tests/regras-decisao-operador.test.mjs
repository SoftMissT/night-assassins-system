/**
 * Regras mínimas aprovadas pelo operador em 2026-12-28 (decisões 1 e 6 da rodada 3):
 * - Metal: o alvo com Item equipado de metal faz o teste de VIT do Elétrico com Desvantagem; sem metal, não.
 * - Surdez Parcial: a opção "Som (Desvantagem)" do diálogo de rolagem põe Desvantagem; Vantagem e Desvantagem se anulam.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { temMetalEquipado, damageTestPlan } from '../module/core/damage-tests.mjs';
import { modoComSomDesvantagem } from '../module/core/checks.mjs';

test('metal: um Item equipado com metal=true torna o alvo "de metal"', () => {
    assert.equal(temMetalEquipado([{ system: { equipped: true, metal: true } }]), true);
});

test('metal: Item de metal que não está equipado não conta; Item equipado sem metal também não', () => {
    assert.equal(temMetalEquipado([{ system: { equipped: false, metal: true } }]), false);
    assert.equal(temMetalEquipado([{ system: { equipped: true, metal: false } }]), false);
    assert.equal(temMetalEquipado([]), false);
    assert.equal(temMetalEquipado(undefined), false);
});

test('metal + Elétrico: o plano sai com Desvantagem só quando o alvo tem metal', () => {
    const comMetal = temMetalEquipado([{ system: { equipped: true, metal: true } }]);
    const [semMetalPasso] = damageTestPlan(['eletrico'], { amount: 5, cd: 12, metal: false });
    const [comMetalPasso] = damageTestPlan(['eletrico'], { amount: 5, cd: 12, metal: comMetal });
    assert.equal(semMetalPasso.desvantagem, undefined);
    assert.equal(comMetalPasso.desvantagem, true);
});

test('Surdez Parcial: com "Som" marcado, o normal vira Desvantagem', () => {
    assert.equal(modoComSomDesvantagem('normal', true), 'desvantagem');
});

test('Surdez Parcial: Vantagem com "Som" anula: vira normal (não soma)', () => {
    assert.equal(modoComSomDesvantagem('vantagem', true), 'normal');
});

test('Surdez Parcial: sem "Som" marcado, o modo fica como estava', () => {
    assert.equal(modoComSomDesvantagem('normal', false), 'normal');
    assert.equal(modoComSomDesvantagem('vantagem', false), 'vantagem');
    assert.equal(modoComSomDesvantagem('desvantagem', true), 'desvantagem');
});
