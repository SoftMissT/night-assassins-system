import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    buildDamageCard,
    relayLedgerGroup,
    relayLedgerKey,
    validateDamageRequest,
} from '../module/core/damage-relay.mjs';

// H1: Aplicar (damage) e Metade (half) são a mesma aplicação do mesmo card: só um sai por alvo. Cura (heal) é à parte.

const MSG = 'msg12345';
const ALVO = 'Actor.abcdefghij';
const card = buildDamageCard({ total: 10, parts: [{ amount: 10, types: ['cortante'] }] });

const pedido = (kind) => ({ type: 'damage-request', id: 'abcdefgh12', kind, messageId: MSG, targetUuid: ALVO });
const alvo = { type: 'slayer', onScene: true, key: ALVO };
const message = { id: MSG, authorId: 'jogador1', card };

test('Aplicar e Metade dividem o grupo "dano"; Cura tem o seu', () => {
    assert.equal(relayLedgerGroup('damage'), 'dano');
    assert.equal(relayLedgerGroup('half'), 'dano');
    assert.equal(relayLedgerGroup('heal'), 'heal');
});

test('depois de Aplicar, Metade é recusada para o mesmo alvo (não soma)', () => {
    const ledger = { [relayLedgerKey(MSG, relayLedgerGroup('damage'), ALVO)]: true };
    const v = validateDamageRequest({ request: pedido('half'), senderId: 'jogador1', relayEnabled: true, message, target: alvo, ledger });
    assert.deepEqual(v, { ok: false, error: 'ja-aplicado' });
});

test('depois de Metade, Aplicar também é recusada', () => {
    const ledger = { [relayLedgerKey(MSG, relayLedgerGroup('half'), ALVO)]: true };
    const v = validateDamageRequest({ request: pedido('damage'), senderId: 'jogador1', relayEnabled: true, message, target: alvo, ledger });
    assert.deepEqual(v, { ok: false, error: 'ja-aplicado' });
});

test('Cura continua aplicável depois de um dano do mesmo card', () => {
    const ledger = { [relayLedgerKey(MSG, relayLedgerGroup('damage'), ALVO)]: true };
    const v = validateDamageRequest({ request: pedido('heal'), senderId: 'jogador1', relayEnabled: true, message, target: alvo, ledger });
    assert.equal(v.ok, true);
    assert.equal(v.plan.healing, true);
});

test('o mesmo grupo em outro alvo ainda é aplicável', () => {
    const ledger = { [relayLedgerKey(MSG, relayLedgerGroup('damage'), 'Actor.outroalvo0')]: true };
    const v = validateDamageRequest({ request: pedido('half'), senderId: 'jogador1', relayEnabled: true, message, target: alvo, ledger });
    assert.equal(v.ok, true);
});
