/**
 * Elétrico e metal (Tipos de Dano:99): a falha tira a Reação até o início do próximo turno, e quem usa armadura ou arma
 * de metal faz o teste de VIT com Desvantagem. Só o Elétrico tem essa Desvantagem; Fogo e os demais não mudam.
 * O sistema ainda não tem campo de metal: a entrada é a flag `night-assassins.metal` (lacuna registrada no relatório).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { damageTestPlan } from '../module/core/damage-tests.mjs';

test('Elétrico com metal: teste de VIT com Desvantagem e status sem Reação na falha', () => {
    const [passo] = damageTestPlan(['eletrico'], { amount: 6, cd: 12, metal: true });
    assert.equal(passo.kind, 'vit');
    assert.equal(passo.desvantagem, true);
    assert.equal(passo.status, 'sem_reacao');
    assert.equal(passo.cd, 12);
});

test('Elétrico sem metal: teste normal, sem Desvantagem', () => {
    const [passo] = damageTestPlan(['eletrico'], { amount: 6, cd: 12 });
    assert.equal(passo.desvantagem, undefined);
});

test('Fogo com metal não ganha Desvantagem: a regra é do Elétrico', () => {
    const [passo] = damageTestPlan(['fogo'], { amount: 6, cd: 12, metal: true });
    assert.equal('desvantagem' in passo, false);
    assert.equal(passo.status, 'em_chamas');
});

test('sem dano não há teste, com ou sem metal', () => {
    assert.deepEqual(damageTestPlan(['eletrico'], { amount: 0, cd: 12, metal: true }), []);
});
