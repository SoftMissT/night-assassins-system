/**
 * Troca entre fichas (2026-12-27): lógica pura de module/core/trade.mjs. Sem Foundry: as regras de validação,
 * permissão, plano de transferência, empilhamento, log e destinatários são conferidas aqui; a aplicação no
 * documento e o socket ficam no adaptador (apps/trade.mjs) e na verificação ao vivo.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    TRADE_LOG_MAX,
    appendTradeLog,
    escapeText,
    hasActiveGm,
    hasTradeId,
    isTradeId,
    isTradeableItem,
    makeTradeEntry,
    moneyAmountText,
    needsApproval,
    needsRelay,
    planItemTransfer,
    planMoneyTransfer,
    sameStack,
    tradeMessageHtml,
    tradeRecipients,
    tradeError,
    transferredItemData,
    validateItemTrade,
    validateMoneyTrade,
    visibleTradeLog,
} from '../module/core/trade.mjs';

const bandagem = (quantity = 5, extra = {}) => ({
    type: 'gear',
    name: 'Bandagem',
    img: 'icons/bandagem.webp',
    system: { category: 'consumivel', quantity, equipped: true, heal: '1d6', description: '<p>x</p>', ...extra },
});
const arma = (quantity = 1, extra = {}) => ({
    type: 'weapon',
    name: 'Nichirin Teste',
    img: 'icons/arma.webp',
    system: { catalogId: 'nichirin-teste', reforja: 0, quantity, equipped: true, proficient: true, stoneBreak: 2, heat: 9, ...extra },
});
const baseItem = { sourceId: 'A', destinationId: 'B', destinationType: 'slayer', activeGmId: 'GM1' };

describe('itens: tipo e quantidade', () => {
    test('só arma e gear saem da ficha; Forma, Kekkijutsu e Passiva não', () => {
        assert.equal(isTradeableItem('weapon'), true);
        assert.equal(isTradeableItem('gear'), true);
        for (const type of ['form', 'form-combo', 'breathing-passive', 'kekkijutsu']) {
            assert.equal(isTradeableItem(type), false, type);
            const result = validateItemTrade({ ...baseItem, item: { type, system: { quantity: 1 } }, quantity: 1, ownsSource: true });
            assert.equal(result.ok, false);
            assert.equal(result.error, 'item-invalido');
        }
    });

    test('quantidade parcial: 3 de 5 é válida; 0, 1.5, negativo, texto e acima do total recusam', () => {
        const item = bandagem(5);
        const ok = validateItemTrade({ ...baseItem, item, quantity: 3, ownsSource: true });
        assert.equal(ok.ok, true);
        assert.equal(ok.quantity, 3);
        for (const quantity of [0, 1.5, -1, 'abc', '', 6, undefined, NaN]) {
            const result = validateItemTrade({ ...baseItem, item, quantity, ownsSource: true });
            assert.equal(result.error, 'quantidade-invalida', String(quantity));
        }
    });

    test('quantidade vinda de campo de formulário (texto) vira inteiro', () => {
        const result = validateItemTrade({ ...baseItem, item: bandagem(5), quantity: ' 2 ', ownsSource: true });
        assert.equal(result.quantity, 2);
    });

    test('arma com quantidade zero não envia (mínimo 0)', () => {
        const result = validateItemTrade({ ...baseItem, item: arma(0), quantity: 1, ownsSource: true });
        assert.equal(result.error, 'quantidade-invalida');
    });

    test('item que não existe mais recusa com a mensagem certa', () => {
        const result = validateItemTrade({ ...baseItem, item: null, quantity: 1, ownsSource: true });
        assert.equal(result.error, 'item-nao-encontrado');
        assert.match(result.message, /não existe mais/);
    });
});

describe('permissões e destino', () => {
    test('jogador que não é dono da origem não envia', () => {
        const result = validateItemTrade({ ...baseItem, item: bandagem(), quantity: 1, ownsSource: false });
        assert.equal(result.error, 'sem-permissao');
    });

    test('GM envia de qualquer ficha, sem ser dono', () => {
        const result = validateItemTrade({ ...baseItem, item: bandagem(), quantity: 1, senderIsGM: true });
        assert.equal(result.ok, true);
        assert.equal(result.relay, false);
    });

    test('mesmo ator de origem e destino recusa', () => {
        const result = validateItemTrade({ ...baseItem, destinationId: 'A', item: bandagem(), quantity: 1, ownsSource: true });
        assert.equal(result.error, 'mesmo-ator');
    });

    test('dinheiro só vai para Caçador; Oni não recebe dinheiro', () => {
        const source = { money: 500, honorCoins: 0 };
        const result = validateMoneyTrade({ currency: 'world', amount: 100, source, sourceId: 'A', destinationId: 'B', destinationType: 'oni', ownsSource: true, activeGmId: 'GM1' });
        assert.equal(result.error, 'destino-invalido');
    });

    test('moeda fora da whitelist não é aceita (path enviado pelo cliente)', () => {
        const result = validateMoneyTrade({ currency: 'system.money', amount: 1, source: { money: 9 }, sourceId: 'A', destinationId: 'B', destinationType: 'slayer', ownsSource: true, activeGmId: 'GM1' });
        assert.equal(result.error, 'moeda-invalida');
    });
});

describe('relay pelo Mestre e aprovação', () => {
    test('dono dos dois atores executa direto, sem relay', () => {
        assert.equal(needsRelay({ ownsSource: true, ownsDestination: true }), false);
        const result = validateItemTrade({ ...baseItem, item: bandagem(), quantity: 1, ownsSource: true, ownsDestination: true, activeGmId: '' });
        assert.equal(result.ok, true);
        assert.equal(result.relay, false);
    });

    test('jogador para ficha de outro passa pelo Mestre', () => {
        assert.equal(needsRelay({ ownsSource: true, ownsDestination: false }), true);
    });

    test('sem GM ativo, a troca que precisa de relay é recusada com aviso', () => {
        const result = validateItemTrade({ ...baseItem, activeGmId: '', item: bandagem(), quantity: 1, ownsSource: true });
        assert.equal(result.error, 'sem-gm');
        assert.match(result.message, /Nenhum Mestre ativo/);
        assert.equal(hasActiveGm(''), false);
        assert.equal(hasActiveGm('GM1'), true);
    });

    test('dinheiro sem GM ativo também recusa quando precisa de relay', () => {
        const result = validateMoneyTrade({ currency: 'world', amount: 10, source: { money: 50 }, sourceId: 'A', destinationId: 'B', destinationType: 'slayer', ownsSource: true, activeGmId: '' });
        assert.equal(result.error, 'sem-gm');
    });

    test('aprovação só quando a opção está ligada, o remetente é jogador e a troca passa pelo Mestre', () => {
        assert.equal(needsApproval({ approvalSetting: true, senderIsGM: false, relay: true }), true);
        assert.equal(needsApproval({ approvalSetting: false, senderIsGM: false, relay: true }), false);
        assert.equal(needsApproval({ approvalSetting: true, senderIsGM: true, relay: true }), false);
        assert.equal(needsApproval({ approvalSetting: true, senderIsGM: false, relay: false }), false);
    });
});

describe('dinheiro: saldo e plano', () => {
    test('valor maior que o saldo é recusado', () => {
        const result = validateMoneyTrade({ currency: 'world', amount: 101, source: { money: 100 }, sourceId: 'A', destinationId: 'B', destinationType: 'slayer', ownsSource: true, activeGmId: 'GM1' });
        assert.equal(result.error, 'saldo-insuficiente');
    });

    test('saldo zero recusa qualquer valor', () => {
        const result = validateMoneyTrade({ currency: 'honor', amount: 1, source: { honorCoins: 0 }, sourceId: 'A', destinationId: 'B', destinationType: 'slayer', ownsSource: true, activeGmId: 'GM1' });
        assert.equal(result.error, 'saldo-insuficiente');
    });

    test('valor zero, negativo ou fracionado recusa', () => {
        for (const amount of [0, -5, 2.5, 'x']) {
            const result = validateMoneyTrade({ currency: 'world', amount, source: { money: 100 }, sourceId: 'A', destinationId: 'B', destinationType: 'slayer', ownsSource: true, activeGmId: 'GM1' });
            assert.equal(result.error, 'valor-invalido', String(amount));
        }
    });

    test('moeda do mundo usa money; Moedas de Honra usa honorCoins', () => {
        const world = validateMoneyTrade({ currency: 'world', amount: 100, source: { money: 500, honorCoins: 7 }, sourceId: 'A', destinationId: 'B', destinationType: 'slayer', ownsSource: true, activeGmId: 'GM1' });
        const honor = validateMoneyTrade({ currency: 'honor', amount: 7, source: { money: 500, honorCoins: 7 }, sourceId: 'A', destinationId: 'B', destinationType: 'slayer', ownsSource: true, activeGmId: 'GM1' });
        assert.equal(world.field, 'money');
        assert.equal(honor.field, 'honorCoins');
    });

    test('plano de dinheiro: origem debitada e destino creditado no mesmo campo', () => {
        const plan = planMoneyTransfer({ field: 'money', amount: 100, source: { money: 300 }, destination: { money: 40 } });
        assert.deepEqual(plan.debit, { field: 'money', value: 200 });
        assert.deepEqual(plan.credit, { field: 'money', value: 140 });
    });
});

describe('plano de Item: apagar, ajustar, criar ou somar', () => {
    test('enviar a quantidade toda apaga da origem', () => {
        const plan = planItemTransfer({ item: bandagem(5), quantity: 5, destinationItems: [] });
        assert.deepEqual(plan.source, { action: 'delete' });
        assert.equal(plan.destination.action, 'create');
        assert.equal(plan.destination.data.system.quantity, 5);
    });

    test('enviar parte ajusta a quantidade da origem (3 de 5 sobram 2)', () => {
        const plan = planItemTransfer({ item: bandagem(5), quantity: 3, destinationItems: [] });
        assert.deepEqual(plan.source, { action: 'set', quantity: 2 });
        assert.equal(plan.destination.data.system.quantity, 3);
    });

    test('empilhamento: destino que já tem o mesmo gear soma a quantidade', () => {
        const dest = [{ id: 'd1', ...bandagem(4) }];
        const plan = planItemTransfer({ item: bandagem(5), quantity: 3, destinationItems: dest });
        assert.deepEqual(plan.destination, { action: 'merge', id: 'd1', quantity: 7 });
    });

    test('gear com nome diferente não empilha', () => {
        const dest = [{ id: 'd1', ...bandagem(4), name: 'Pomada' }];
        const plan = planItemTransfer({ item: bandagem(5), quantity: 1, destinationItems: dest });
        assert.equal(plan.destination.action, 'create');
    });

    test('arma só empilha com o mesmo catálogo e a mesma reforja', () => {
        assert.equal(sameStack(arma(1), arma(1)), true);
        assert.equal(sameStack(arma(1), arma(1, { catalogId: 'outra' })), false);
        assert.equal(sameStack(arma(1), arma(1, { reforja: 16 })), false);
        assert.equal(sameStack(bandagem(), arma()), false);
    });

    test('arma recebida perde equipada, Quebra e Fogo Fátuo e volta a proficiência null (regra da Fase 1)', () => {
        const data = transferredItemData(arma(1), 1);
        assert.equal(data.system.equipped, false);
        assert.equal(data.system.stoneBreak, 0);
        assert.equal(data.system.heat, 0);
        assert.equal(data.system.proficient, null);
        assert.equal(data.system.catalogId, 'nichirin-teste');
    });

    test('gear recebido não ganha campos de arma', () => {
        const data = transferredItemData(bandagem(2), 2);
        assert.equal('stoneBreak' in data.system, false);
        assert.equal('proficient' in data.system, false);
        assert.equal(data.system.heat, undefined);
        assert.equal(data.system.quantity, 2);
        assert.equal(data.system.equipped, false);
    });

    test('quantidade fora do item lança erro (plano nunca cria dinheiro do nada)', () => {
        assert.throws(() => planItemTransfer({ item: bandagem(2), quantity: 3, destinationItems: [] }), /quantidade fora do item/);
    });
});

describe('log de trocas', () => {
    const entry = (n, extra = {}) =>
        makeTradeEntry({ id: `tx${String(n).padStart(6, '0')}`, ts: n, kind: 'item', from: { id: 'A', name: 'QA Pacto' }, to: { id: 'B', name: 'QA Chamas' }, label: 'Bandagem', quantity: 1, userId: 'U1', ...extra });

    test('guarda no máximo as últimas 50 trocas', () => {
        let log = [];
        for (let n = 1; n <= TRADE_LOG_MAX + 5; n++) log = appendTradeLog(log, entry(n));
        assert.equal(log.length, TRADE_LOG_MAX);
        assert.equal(log[0].ts, 6);
        assert.equal(log.at(-1).ts, TRADE_LOG_MAX + 5);
    });

    test('lista inválida vira lista nova com a troca', () => {
        assert.deepEqual(appendTradeLog(undefined, entry(1)).map((e) => e.ts), [1]);
    });

    test('idempotência: a mesma transação já no log é reconhecida', () => {
        const log = appendTradeLog([], entry(1));
        assert.equal(hasTradeId(log, 'tx000001'), true);
        assert.equal(hasTradeId(log, 'tx000002'), false);
    });

    test('Mestre vê tudo, mais recente primeiro', () => {
        const log = [entry(1), entry(2, { userId: 'U2', from: { id: 'C', name: 'X' }, to: { id: 'D', name: 'Y' } })];
        const seen = visibleTradeLog(log, { isGM: true });
        assert.deepEqual(seen.map((e) => e.ts), [2, 1]);
    });

    test('jogador vê só as trocas em que enviou ou em que uma ficha é dele', () => {
        const log = [
            entry(1, { userId: 'U1' }),
            entry(2, { userId: 'U2', from: { id: 'X', name: 'a' }, to: { id: 'Y', name: 'b' } }),
            entry(3, { userId: 'U2', from: { id: 'Z', name: 'c' }, to: { id: 'A', name: 'QA Pacto' } }),
        ];
        const mine = visibleTradeLog(log, { isGM: false, userId: 'U1', ownedActorIds: ['A'] });
        assert.deepEqual(mine.map((e) => e.ts), [3, 1]);
        const none = visibleTradeLog(log, { isGM: false, userId: 'U9', ownedActorIds: [] });
        assert.deepEqual(none, []);
    });
});

describe('destinatários do diálogo', () => {
    const actors = [
        { id: 'P1', uuid: 'Actor.P1', name: 'QA Pacto', type: 'slayer', hasPlayerOwner: true, tradeOpen: false },
        { id: 'P2', uuid: 'Actor.P2', name: 'QA Chamas', type: 'slayer', hasPlayerOwner: true, tradeOpen: false },
        { id: 'N1', uuid: 'Actor.N1', name: 'Mercador', type: 'slayer', hasPlayerOwner: false, tradeOpen: true },
        { id: 'N2', uuid: 'Actor.N2', name: 'Guarda', type: 'slayer', hasPlayerOwner: false, tradeOpen: false },
        { id: 'O1', uuid: 'Actor.O1', name: 'QA Oni', type: 'oni', hasPlayerOwner: false, tradeOpen: true },
    ];

    test('Mestre vê todas as fichas Slayer, menos a origem; personagens de jogadores primeiro', () => {
        const list = tradeRecipients(actors, { viewerIsGM: true, excludeId: 'P1' });
        // Personagens de jogadores primeiro; depois NPCs por nome (Guarda, Mercador). Oni não recebe Item ainda.
        assert.deepEqual(list.map((a) => a.id), ['P2', 'N2', 'N1']);
        assert.equal(list.some((a) => a.type === 'oni'), false);
        assert.equal(list.some((a) => a.id === 'P1'), false);
        assert.equal(list[0].npc, false);
        assert.equal(list.at(-1).npc, true);
    });

    test('jogador vê personagens de jogadores e só NPCs liberados pelo Mestre', () => {
        const list = tradeRecipients(actors, { viewerIsGM: false, excludeId: 'P1', kind: 'item' });
        const ids = list.map((a) => a.id);
        assert.ok(ids.includes('P2'));
        assert.ok(ids.includes('N1'), 'NPC liberado aparece');
        assert.equal(ids.includes('N2'), false, 'NPC fechado fica de fora');
    });

    test('dinheiro não lista Oni: só Caçador', () => {
        const list = tradeRecipients(actors, { viewerIsGM: true, excludeId: 'P1', kind: 'money' });
        assert.equal(list.some((a) => a.type === 'oni'), false);
    });
});

describe('texto do aviso e escape', () => {
    test('nomes com HTML são escapados no aviso do chat', () => {
        const html = tradeMessageHtml({ fromName: '<img src=x onerror=alert(1)>', toName: 'QA Chamas', amountText: '2× Bandagem' });
        assert.doesNotMatch(html, /<img/);
        assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt; enviou 2× Bandagem para QA Chamas\./);
    });

    test('escapeText cobre aspas e comercial', () => {
        assert.equal(escapeText(`a&b "c" 'd' <e>`), 'a&amp;b &quot;c&quot; &#39;d&#39; &lt;e&gt;');
    });

    test('valor em dinheiro: moeda do mundo com símbolo e Moedas de Honra por extenso', () => {
        assert.equal(moneyAmountText({ currency: 'world', amount: 100, symbol: '¥', currencyName: 'Iene' }), '¥ 100 (Iene)');
        assert.equal(moneyAmountText({ currency: 'honor', amount: 7, symbol: '¥', currencyName: 'Iene' }), '7 Moedas de Honra');
    });
});

describe('ids e erros', () => {
    test('id de transação aceita só letras e números, de 8 a 64', () => {
        assert.equal(isTradeId('abcdefgh12'), true);
        assert.equal(isTradeId('short'), false);
        assert.equal(isTradeId('a'.repeat(65)), false);
        assert.equal(isTradeId('abc def ghi'), false);
        assert.equal(isTradeId(undefined), false);
    });

    test('erro devolve código, ok false e mensagem em português', () => {
        const err = tradeError('recusada');
        assert.deepEqual(Object.keys(err).sort(), ['error', 'message', 'ok']);
        assert.equal(err.ok, false);
        assert.match(err.message, /recusada pelo Mestre/);
    });
});
