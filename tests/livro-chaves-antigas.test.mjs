/**
 * Livro de dano (g ii e v): Aplicar e Metade são a mesma aplicação do card, e chaves de antes do H1 ('damage' e 'half')
 * contam como já aplicadas. Cura tem grupo próprio e não herda chave antiga. Valores das chaves saem de relayLedgerKey.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jaAplicadoNoLivro, relayLedgerKey } from '../module/core/damage-relay.mjs';

test('chave atual (grupo dano): Aplicar e Metade batem na mesma chave', () => {
    const ledger = { [relayLedgerKey('m1', 'dano', 'tok')]: true };
    assert.equal(jaAplicadoNoLivro(ledger, 'm1', 'damage', 'tok'), true);
    assert.equal(jaAplicadoNoLivro(ledger, 'm1', 'half', 'tok'), true);
});

test('chave antiga "damage" conta como aplicada (livro de antes do H1)', () => {
    const ledger = { 'm1|damage|tok': true };
    assert.equal(jaAplicadoNoLivro(ledger, 'm1', 'damage', 'tok'), true);
});

test('chave antiga "half" conta como aplicada', () => {
    const ledger = { 'm1|half|tok': true };
    assert.equal(jaAplicadoNoLivro(ledger, 'm1', 'damage', 'tok'), true);
});

test('cura não herda chave antiga de dano', () => {
    const ledger = { 'm1|damage|tok': true, 'm1|half|tok': true };
    assert.equal(jaAplicadoNoLivro(ledger, 'm1', 'heal', 'tok'), false);
});

test('outro card ou outro alvo não contam', () => {
    const ledger = { 'm1|damage|tok': true };
    assert.equal(jaAplicadoNoLivro(ledger, 'm2', 'damage', 'tok'), false);
    assert.equal(jaAplicadoNoLivro(ledger, 'm1', 'damage', 'outro'), false);
    assert.equal(jaAplicadoNoLivro({}, 'm1', 'damage', 'tok'), false);
});
