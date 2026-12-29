/**
 * Troca direta sem Mestre ativo (flag `tradeLogPending` do próprio User). Lógica pura de module/core/trade.mjs:
 * validação da entrada, planejamento da descarga (dedup por id, idempotência, limite, limpeza só do gravado) e a
 * visão do jogador (pendentes marcadas, sem trocas alheias). Sem Foundry; a gravação no flag e no setting fica no
 * adaptador (apps/trade.mjs) e na verificação ao vivo.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    TRADE_LOG_MAX,
    TRADE_PENDING_FLAG,
    TRADE_PENDING_MAX,
    appendTradeLog,
    cleanTradeEntry,
    displayTradeLog,
    dropPendingIds,
    makeTradeEntry,
    planPendingFlush,
} from '../module/core/trade.mjs';

const ACTORS = {
    A: { id: 'A', name: 'QA Pacto' },
    B: { id: 'B', name: 'QA Chamas' },
    X: { id: 'X', name: 'Ficha alheia' },
};
const actorOf = (id) => ACTORS[id] ?? null;
/** Donos por usuário: U1 é dono de A e B; U2 só de X. */
const OWNERS = { U1: new Set(['A', 'B']), U2: new Set(['X']) };
const validateFor = (raw, userId) =>
    cleanTradeEntry(raw, { senderId: userId, actorOf, ownsActor: (actor) => OWNERS[userId]?.has(actor.id) ?? false, now: 1000 });
const validate = validateFor;

/** Entrada válida de Item de U1 (A → B). `n` é o ts e o sufixo do id. */
const item = (n, extra = {}) => ({
    id: `tx${String(n).padStart(6, '0')}AB`,
    ts: n,
    kind: 'item',
    from: { id: 'A', name: 'QA Pacto' },
    to: { id: 'B', name: 'QA Chamas' },
    label: 'Bandagem',
    quantity: 1,
    amount: 0,
    currency: '',
    userId: 'U1',
    ...extra,
});
/** Registro já aceito (o que o log guarda). */
const logged = (n, extra = {}) => cleanTradeEntry(item(n, extra), { senderId: 'U1', actorOf, ownsActor: (a) => OWNERS.U1.has(a.id), now: 1000 }).entry;

describe('constantes do flag', () => {
    test('flag e teto: o flag é do sistema, com o mesmo teto do registro', () => {
        assert.equal(TRADE_PENDING_FLAG, 'tradeLogPending');
        assert.equal(TRADE_PENDING_MAX, 50);
        assert.equal(TRADE_PENDING_MAX, TRADE_LOG_MAX);
    });
});

describe('validação da entrada (cleanTradeEntry)', () => {
    test('entrada legítima é aceita e o nome vem do documento, não do payload', () => {
        const result = validate({ ...item(1), from: { id: 'A', name: 'Nome forjado' } }, 'U1');
        assert.equal(result.ok, true);
        assert.equal(result.entry.from.name, 'QA Pacto');
        assert.equal(result.entry.userId, 'U1');
        assert.equal(result.entry.kind, 'item');
        assert.equal(result.entry.quantity, 1);
    });

    test('remetente diferente do dono do flag é recusado (entrada forjada em outro flag)', () => {
        const result = validate(item(1), 'U2');
        assert.equal(result.ok, false);
        assert.equal(result.error, 'remetente-invalido');
    });

    test('userId dentro da entrada que não bate com o flag é recusado', () => {
        const result = validate(item(1, { userId: 'U2' }), 'U1');
        assert.equal(result.error, 'remetente-invalido');
    });

    test('ficha de origem ou destino que o remetente não é dono é recusada', () => {
        assert.equal(validate(item(1, { to: { id: 'X' } }), 'U1').error, 'sem-permissao');
        assert.equal(validate(item(1, { from: { id: 'X' } }), 'U1').error, 'sem-permissao');
    });

    test('ficha que não existe mais é recusada', () => {
        assert.equal(validate(item(1, { to: { id: 'NAO-EXISTE' } }), 'U1').error, 'ficha-nao-encontrada');
    });

    test('mesma ficha de origem e destino é recusada', () => {
        assert.equal(validate(item(1, { to: { id: 'A' } }), 'U1').error, 'mesmo-ator');
    });

    test('quantidade só inteira e ≥ 1: zero, fração, negativo, texto e ausente recusam', () => {
        for (const quantity of [0, 1.5, -1, 'abc', '', undefined, NaN]) {
            assert.equal(validate(item(1, { quantity }), 'U1').error, 'quantidade-invalida', String(quantity));
        }
        assert.equal(validate(item(1, { quantity: ' 3 ' }), 'U1').entry.quantity, 3);
    });

    test('dinheiro: moeda fora de world/honor e valor não inteiro ou zero recusam', () => {
        const money = (extra) => ({ ...item(2), kind: 'money', from: { id: 'A' }, to: { id: 'B' }, label: undefined, quantity: undefined, currency: 'world', amount: 5, ...extra });
        assert.equal(validate(money({ currency: 'bitcoin' }), 'U1').error, 'moeda-invalida');
        assert.equal(validate(money({ amount: 0 }), 'U1').error, 'valor-invalido');
        assert.equal(validate(money({ amount: 2.5 }), 'U1').error, 'valor-invalido');
        const ok = validate(money({ currency: 'honor', amount: 7 }), 'U1');
        assert.equal(ok.ok, true);
        assert.equal(ok.entry.amount, 7);
        assert.equal(ok.entry.currency, 'honor');
    });

    test('tipo desconhecido, id malformado e entrada nula são recusados', () => {
        assert.equal(validate(item(1, { kind: 'forma' }), 'U1').error, 'entrada-invalida');
        assert.equal(validate(item(1, { id: 'curto' }), 'U1').error, 'id-invalido');
        assert.equal(validate(null, 'U1').error, 'entrada-invalida');
        assert.equal(validate('texto', 'U1').error, 'entrada-invalida');
    });

    test('ts no futuro é trazido para agora; ts inválido vira agora; rótulo corta em 120', () => {
        assert.equal(validate(item(99999), 'U1').entry.ts, 1000);
        assert.equal(validate(item(1, { ts: 'x' }), 'U1').entry.ts, 1000);
        assert.equal(validate(item(1, { label: 'x'.repeat(300) }), 'U1').entry.label.length, 120);
    });
});

describe('descarga (planPendingFlush): dedup, idempotência e limpeza só do gravado', () => {
    test('dedup por id: a mesma troca em duas pendências ou já no registro entra uma vez', () => {
        const log = [logged(1)];
        const pendingByUser = [{ userId: 'U1', entries: [item(1), item(2), item(2)] }];
        const plan = planPendingFlush({ log, pendingByUser, validate });
        assert.equal(plan.added, 1);
        assert.deepEqual(plan.log.map((e) => e.id), ['tx000001AB', 'tx000002AB']);
    });

    test('idempotência: rodar a descarga de novo com o mesmo flag não duplica no registro', () => {
        const pendingByUser = [{ userId: 'U1', entries: [item(1), item(2)] }];
        const first = planPendingFlush({ log: [], pendingByUser, validate });
        assert.equal(first.added, 2);
        const second = planPendingFlush({ log: first.log, pendingByUser, validate });
        assert.equal(second.added, 0);
        assert.equal(second.log.length, 2);
        assert.deepEqual(second.clearIds.U1, ['tx000001AB', 'tx000002AB'], 'ainda marca como tratadas para limpar o flag');
    });

    test('descarga limpa só o gravado: a rejeitada fica no flag', () => {
        const forged = item(3, { to: { id: 'X' } });
        const entries = [item(1), forged, item(2)];
        const plan = planPendingFlush({ log: [], pendingByUser: [{ userId: 'U1', entries }], validate });
        assert.equal(plan.added, 2);
        assert.deepEqual(plan.clearIds.U1, ['tx000001AB', 'tx000002AB']);
        assert.deepEqual(dropPendingIds(entries, plan.clearIds.U1), [forged], 'só a rejeitada sobra no flag');
    });

    test('troca já no registro sai do flag sem entrar de novo (processada)', () => {
        const plan = planPendingFlush({ log: [logged(5)], pendingByUser: [{ userId: 'U1', entries: [item(5)] }], validate });
        assert.equal(plan.added, 0);
        assert.deepEqual(plan.clearIds.U1, ['tx000005AB']);
    });

    test('ordem do registro é por ts, mesmo quando a pendência é mais antiga que o último registro', () => {
        const log = [logged(10), logged(20)];
        const plan = planPendingFlush({ log, pendingByUser: [{ userId: 'U1', entries: [item(15)] }], validate });
        assert.deepEqual(plan.log.map((e) => e.ts), [10, 15, 20]);
    });

    test('limite: o registro fica com as últimas 50 mesmo com pendências novas', () => {
        const log = Array.from({ length: TRADE_LOG_MAX }, (_, i) => logged(i + 1));
        const pendingByUser = [{ userId: 'U1', entries: [item(51), item(52), item(53)] }];
        const plan = planPendingFlush({ log, pendingByUser, validate });
        assert.equal(plan.log.length, TRADE_LOG_MAX);
        assert.equal(plan.log[0].ts, 4);
        assert.equal(plan.log.at(-1).ts, 53);
    });

    test('limite do flag: o jogador guarda no máximo 50 pendências, as mais recentes', () => {
        let pending = [];
        for (let n = 1; n <= TRADE_PENDING_MAX + 10; n++) pending = appendTradeLog(pending, item(n), TRADE_PENDING_MAX);
        assert.equal(pending.length, TRADE_PENDING_MAX);
        assert.equal(pending[0].ts, 11);
    });

    test('duas pendências de usuários diferentes são validadas cada uma pelo próprio dono', () => {
        // U2 só é dono de X: tentar mover A (de U1) para X é recusado por posse, não por mesmo-ator.
        const u2Item = { ...item(7), id: 'tx000007XX', userId: 'U2', from: { id: 'A', name: 'QA Pacto' }, to: { id: 'X', name: 'Ficha alheia' } };
        const plan = planPendingFlush({
            log: [],
            pendingByUser: [{ userId: 'U1', entries: [item(1)] }, { userId: 'U2', entries: [u2Item] }],
            validate,
        });
        assert.equal(plan.added, 1, 'U2 não pode mover ficha que não é dele; a de U1 entra');
        assert.deepEqual(plan.clearIds.U2, []);
    });
});

describe('visão do jogador (displayTradeLog)', () => {
    test('pendentes aparecem marcadas e sem repetir o que já está no registro', () => {
        const log = [logged(1)];
        const pending = [item(1), item(2)];
        const seen = displayTradeLog(log, pending, { isGM: false, userId: 'U1', ownedActorIds: ['A', 'B'] });
        assert.deepEqual(seen.map((e) => [e.ts, Boolean(e.pending)]), [[2, true], [1, false]]);
    });

    test('jogador não vê troca alheia: registro de outro usuário e fichas que não são dele ficam de fora', () => {
        const log = [
            logged(1),
            { ...logged(2), id: 'tx000002ZZ', userId: 'U2', from: { id: 'X', name: 'Ficha alheia' }, to: { id: 'Y', name: 'Outra' } },
        ];
        const seen = displayTradeLog(log, [], { isGM: false, userId: 'U1', ownedActorIds: ['A', 'B'] });
        assert.deepEqual(seen.map((e) => e.ts), [1]);
    });

    test('o Mestre vê o registro inteiro, mais recente primeiro (o adaptador não passa pendências ao Mestre)', () => {
        const log = [logged(1), logged(2)];
        const seen = displayTradeLog(log, [], { isGM: true, userId: 'GM', ownedActorIds: [] });
        assert.deepEqual(seen.map((e) => e.ts), [2, 1]);
    });

    test('pendência de outra conta sem ficha do jogador fica fora da visão, mesmo se passada por engano', () => {
        const alheia = { ...item(4), userId: 'U2', from: { id: 'X', name: 'Ficha alheia' }, to: { id: 'Y', name: 'Outra' } };
        const seen = displayTradeLog([], [alheia], { isGM: false, userId: 'U1', ownedActorIds: ['A'] });
        assert.deepEqual(seen, []);
    });
});

describe('entrada que o flag grava', () => {
    test('makeTradeEntry monta o formato que o registro guarda', () => {
        const entry = makeTradeEntry({ id: 'tx000009AB', ts: 9, kind: 'item', from: { id: 'A', name: 'QA Pacto' }, to: { id: 'B', name: 'QA Chamas' }, label: 'x', quantity: 2, userId: 'U1' });
        assert.deepEqual(Object.keys(entry).sort(), ['amount', 'currency', 'from', 'id', 'kind', 'label', 'quantity', 'to', 'ts', 'userId']);
    });
});
