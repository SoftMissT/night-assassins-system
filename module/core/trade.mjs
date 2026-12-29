/**
 * Troca de itens e dinheiro entre fichas (2026-12-27), pura: sem Foundry. Validação, permissões, plano de
 * transferência, empilhamento, log e texto do aviso. O adaptador (apps/trade.mjs) lê os documentos, aplica o plano
 * e fala com o socket.
 *
 * Regras do operador:
 *  - só Arma e Item de gear (Equipamento, Consumível, Material, Missão) saem da ficha; Forma, Kekkijutsu e Passiva não;
 *  - quantidade é inteira, de 1 até o total do item (Arma também tem quantidade; o mínimo é 0, então zero recusa);
 *  - dinheiro (moeda do mundo ou Moedas de Honra) vai só para Caçador (Slayer): Oni não tem saldo;
 *  - jogador dono da origem envia; se também for dono do destino, executa direto; senão passa pelo Mestre ativo;
 *  - Arma recebida perde estado de combate (equipada, Quebra, Fogo Fátuo) e volta à regra de proficiência da Fase 1.
 */
/** Tipos de Item que podem sair da ficha. */
export const TRADE_ITEM_TYPES = Object.freeze(['weapon', 'gear']);
/**
 * Fichas que recebem Item. Só Caçador por enquanto: a ficha Oni não tem lista de itens, e um item recebido ali
 * ficaria invisível. Quando a ficha Oni ganhar a lista, este é o lugar de incluir 'oni'.
 */
export const TRADE_ITEM_RECEIVERS = Object.freeze(['slayer']);
/** Fichas que recebem dinheiro: só Caçador. */
export const TRADE_MONEY_RECEIVERS = Object.freeze(['slayer']);
/** Moeda escolhida pelo cliente → campo do Slayer. Whitelist: o cliente nunca manda um path. */
export const TRADE_CURRENCY_FIELDS = Object.freeze({
    world: 'money',
    honor: 'honorCoins',
});
/** Últimas trocas guardadas na setting de mundo `tradeLog`. */
export const TRADE_LOG_MAX = 50;
/** Visibilidade do aviso no chat: público (padrão) ou sussurrado ao Mestre e aos donos das duas fichas. */
export const TRADE_VISIBILITY = Object.freeze(['public', 'whisper']);
const ERRORS = Object.freeze({
    'item-nao-encontrado': 'O item não existe mais na ficha de origem.',
    'item-invalido':
        'Só Arma e Equipamento, Consumível, Material ou Missão podem ser enviados. Formas, Kekkijutsu e Passivas ficam na ficha.',
    'mesmo-ator': 'Escolha outra ficha: esta já é a dona do item ou do dinheiro.',
    'destino-invalido': 'Esta ficha não recebe este tipo de envio.',
    'sem-permissao': 'Você não é dono da ficha de origem.',
    'quantidade-invalida':
        'Quantidade inválida: informe um número inteiro de 1 até o total do item.',
    'moeda-invalida': 'Moeda desconhecida.',
    'valor-invalido': 'Valor inválido: informe um número inteiro maior que zero.',
    'saldo-insuficiente': 'Saldo insuficiente para este valor.',
    'sem-gm': 'Nenhum Mestre ativo: a troca não foi enviada. Peça ao Mestre que entre na mesa.',
    'ja-executada': 'Esta troca já foi executada.',
    'id-invalido': 'Pedido de troca malformado.',
    'remetente-invalido': 'Remetente desconhecido.',
    recusada: 'A troca foi recusada pelo Mestre.',
    'entrada-invalida': 'Registro de troca inválido: não foi gravado.',
    'ficha-nao-encontrada': 'Uma das fichas dessa troca não existe mais.',
});
/** Resposta de erro com a mensagem em português. */
export const tradeError = (code) => ({
    ok: false,
    error: code,
    message: ERRORS[code] ?? 'Troca recusada.',
});
/** Mensagem para o cliente a partir do código de erro. */
export const tradeErrorMessage = (code) => ERRORS[code] ?? 'Troca recusada.';
/** Escapa texto para HTML (nomes de ator e de item vêm do usuário). */
export const escapeText = (text) =>
    String(text ?? '').replace(
        /[&<>"']/g,
        (c) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[c]
    );
/** Id de transação: 8 a 64 letras e números (randomID do Foundry). Recusa lixo antes de qualquer leitura. */
export const isTradeId = (id) => typeof id === 'string' && /^[A-Za-z0-9]{8,64}$/.test(id);
/** Inteiro positivo ou null. Aceita número ou texto de campo de formulário. */
export function parsePositiveInt(raw) {
    const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
    return Number.isInteger(n) && n >= 1 ? n : null;
}
/** Quantidade entre 1 e o máximo, inteira; null quando inválida. */
export function parseQuantity(raw, max) {
    const n = parsePositiveInt(raw);
    return n !== null && n <= max ? n : null;
}
/** Só Arma e gear podem sair da ficha. */
export const isTradeableItem = (type) => TRADE_ITEM_TYPES.includes(type);
/** Relay pelo Mestre: quem envia não é o Mestre e não é dono dos dois atores. */
export const needsRelay = ({
    senderIsGM = false,
    ownsSource = false,
    ownsDestination = false,
} = {}) => !senderIsGM && !(ownsSource && ownsDestination);
/** Aprovação do Mestre: opção ligada, remetente jogador e troca que passa pelo Mestre. */
export const needsApproval = ({
    approvalSetting = false,
    senderIsGM = false,
    relay = false,
} = {}) => Boolean(approvalSetting) && !senderIsGM && Boolean(relay);
/** Há um Mestre ativo para receber o relay. */
export const hasActiveGm = (activeGmId) => typeof activeGmId === 'string' && activeGmId !== '';
/** Quantidade de um item (campo `system.quantity`), mínimo 0. */
const quantityOf = (item) => Math.max(0, Number(item?.system?.quantity) || 0);
/**
 * Valida uma troca de Item. `item` é `{ type, system: { quantity } }` ou null quando o item não existe mais.
 * Devolve `{ ok: true, quantity, relay }` ou o erro de `tradeError`.
 */
export function validateItemTrade({
    item = null,
    sourceId = '',
    destinationId = '',
    destinationType = '',
    quantity,
    senderIsGM = false,
    ownsSource = false,
    ownsDestination = false,
    activeGmId = '',
} = {}) {
    if (!item) return tradeError('item-nao-encontrado');
    if (!isTradeableItem(item.type)) return tradeError('item-invalido');
    if (!sourceId || sourceId === destinationId) return tradeError('mesmo-ator');
    if (!TRADE_ITEM_RECEIVERS.includes(destinationType)) return tradeError('destino-invalido');
    if (!senderIsGM && !ownsSource) return tradeError('sem-permissao');
    const max = quantityOf(item);
    const qty = max >= 1 ? parseQuantity(quantity, max) : null;
    if (qty === null) return tradeError('quantidade-invalida');
    const relay = needsRelay({
        senderIsGM,
        ownsSource,
        ownsDestination,
    });
    if (relay && !hasActiveGm(activeGmId)) return tradeError('sem-gm');
    return {
        ok: true,
        quantity: qty,
        relay,
    };
}
/**
 * Valida uma troca de dinheiro. `source` e `destination` são os campos do Slayer (`money`, `honorCoins`).
 * Devolve `{ ok: true, amount, field, relay }` ou o erro.
 */
export function validateMoneyTrade({
    currency = '',
    amount,
    source = null,
    sourceId = '',
    destinationId = '',
    destinationType = '',
    senderIsGM = false,
    ownsSource = false,
    ownsDestination = false,
    activeGmId = '',
} = {}) {
    if (!source) return tradeError('item-nao-encontrado');
    if (!sourceId || sourceId === destinationId) return tradeError('mesmo-ator');
    if (!TRADE_MONEY_RECEIVERS.includes(destinationType)) return tradeError('destino-invalido');
    if (!senderIsGM && !ownsSource) return tradeError('sem-permissao');
    const field = Object.hasOwn(TRADE_CURRENCY_FIELDS, currency)
        ? TRADE_CURRENCY_FIELDS[currency]
        : null;
    if (!field) return tradeError('moeda-invalida');
    const value = parsePositiveInt(amount);
    if (value === null) return tradeError('valor-invalido');
    const balance = Math.max(0, Number(source[field]) || 0);
    if (value > balance) return tradeError('saldo-insuficiente');
    const relay = needsRelay({
        senderIsGM,
        ownsSource,
        ownsDestination,
    });
    if (relay && !hasActiveGm(activeGmId)) return tradeError('sem-gm');
    return {
        ok: true,
        amount: value,
        field,
        relay,
    };
}
/** Mesmo empilhamento: mesmo tipo e nome; arma também precisa do mesmo catálogo e da mesma reforja. */
export function sameStack(a, b) {
    if (!a || !b || a.type !== b.type || a.name !== b.name) return false;
    if ((a.system?.catalogId ?? '') !== (b.system?.catalogId ?? '')) return false;
    if (a.type === 'weapon')
        return (Number(a.system?.reforja) || 0) === (Number(b.system?.reforja) || 0);
    return true;
}
/** Dados do Item que chega ao destinatário. Campos de origem que não viajam voltam ao padrão. */
export function transferredItemData(item, quantity) {
    const system = {
        ...item.system,
        quantity,
        equipped: false,
    };
    if (item.type === 'weapon') {
        // proficient null: o preCreateItem (Fase 1) decide pela regra "primeira arma proficiente" do destinatário.
        Object.assign(system, {
            stoneBreak: 0,
            heat: 0,
            proficient: null,
        });
    }
    return {
        name: item.name,
        type: item.type,
        img: item.img,
        system,
    };
}
/**
 * Plano de um Item: o que muda na origem (apagar ou ajustar a quantidade) e no destino (criar ou somar a um
 * Item igual). `destinationItems` é a lista `{ id, type, name, system }` do destinatário.
 */
export function planItemTransfer({ item, quantity, destinationItems = [] }) {
    const qty = parsePositiveInt(quantity);
    const total = quantityOf(item);
    if (qty === null || qty > total) throw new Error('planItemTransfer: quantidade fora do item');
    const source =
        qty === total
            ? {
                  action: 'delete',
              }
            : {
                  action: 'set',
                  quantity: total - qty,
              };
    const match = destinationItems.find((other) => sameStack(item, other));
    const destination = match
        ? {
              action: 'merge',
              id: match.id,
              quantity: quantityOf(match) + qty,
          }
        : {
              action: 'create',
              data: transferredItemData(item, qty),
          };
    return {
        source,
        destination,
    };
}
/** Plano de dinheiro: novo saldo da origem e do destino no campo da moeda escolhida. */
export function planMoneyTransfer({ field, amount, source, destination }) {
    const value = parsePositiveInt(amount);
    return {
        debit: {
            field,
            value: Math.max(0, (Number(source[field]) || 0) - value),
        },
        credit: {
            field,
            value: (Number(destination[field]) || 0) + value,
        },
    };
}
/** Entrada do log (sem dados sensíveis: nomes, ids, quantidade, valor e o usuário que enviou). */
export function makeTradeEntry({
    id,
    ts,
    kind,
    from,
    to,
    label = '',
    quantity = 0,
    amount = 0,
    currency = '',
    userId = '',
}) {
    return {
        id,
        ts,
        kind,
        from: {
            id: from.id,
            name: String(from.name ?? ''),
        },
        to: {
            id: to.id,
            name: String(to.name ?? ''),
        },
        label: String(label),
        quantity: Number(quantity) || 0,
        amount: Number(amount) || 0,
        currency,
        userId,
    };
}
/** Acrescenta uma troca e mantém só as últimas `max`. Devolve lista nova. */
export function appendTradeLog(log, entry, max = TRADE_LOG_MAX) {
    const list = Array.isArray(log) ? log : [];
    return [...list, entry].slice(-max);
}
/** Idempotência: a mesma transação não entra duas vezes no log nem é executada de novo. */
export const hasTradeId = (log, id) => Array.isArray(log) && log.some((entry) => entry?.id === id);
/** Flag do User com as trocas diretas de jogador que ainda não entraram no registro (setting de mundo). */
export const TRADE_PENDING_FLAG = 'tradeLogPending';
/** Pendências por jogador: o mesmo teto do registro. */
export const TRADE_PENDING_MAX = TRADE_LOG_MAX;
/**
 * Valida uma troca registrada por um jogador (flag do User ou socket `trade-log`). Não confia em nome nem em posse
 * que venham na entrada: o nome vem do documento da ficha e a posse é checada pelo chamador (`ownsActor`).
 * `actorOf(id)` devolve a ficha (`{ id, name }`) ou null. Devolve `{ ok: true, entry }`, a entrada limpa, ou o erro.
 */
export function cleanTradeEntry(
    raw,
    { senderId = '', actorOf = () => null, ownsActor = () => false, now = Date.now() } = {}
) {
    if (!raw || typeof raw !== 'object') return tradeError('entrada-invalida');
    if (!isTradeId(raw.id)) return tradeError('id-invalido');
    if (!senderId || raw.userId !== senderId) return tradeError('remetente-invalido');
    if (raw.kind !== 'item' && raw.kind !== 'money') return tradeError('entrada-invalida');
    const fromId = raw.from?.id;
    const toId = raw.to?.id;
    if (typeof fromId !== 'string' || typeof toId !== 'string' || !fromId || fromId === toId)
        return tradeError('mesmo-ator');
    const from = actorOf(fromId);
    const to = actorOf(toId);
    if (!from || !to) return tradeError('ficha-nao-encontrada');
    if (!ownsActor(from) || !ownsActor(to)) return tradeError('sem-permissao');
    let quantity = 0;
    let amount = 0;
    let currency = '';
    if (raw.kind === 'item') {
        quantity = parsePositiveInt(raw.quantity);
        if (quantity === null) return tradeError('quantidade-invalida');
    } else {
        if (!Object.hasOwn(TRADE_CURRENCY_FIELDS, raw.currency))
            return tradeError('moeda-invalida');
        amount = parsePositiveInt(raw.amount);
        if (amount === null) return tradeError('valor-invalido');
        currency = raw.currency;
    }
    const ts = Number(raw.ts);
    return {
        ok: true,
        entry: makeTradeEntry({
            id: raw.id,
            ts: Number.isFinite(ts) && ts > 0 ? Math.min(ts, now) : now,
            kind: raw.kind,
            from: {
                id: from.id,
                name: String(from.name ?? ''),
            },
            to: {
                id: to.id,
                name: String(to.name ?? ''),
            },
            label: raw.kind === 'item' ? String(raw.label ?? '').slice(0, 120) : '',
            quantity,
            amount,
            currency,
            userId: senderId,
        }),
    };
}
/**
 * Plano da descarga das pendências. `pendingByUser` é `[{ userId, entries }]`; `validate(raw, userId)` devolve o
 * resultado de `cleanTradeEntry`. Id já no registro conta como tratado (idempotente, não entra de novo). Rejeitada
 * fica no flag. Devolve o registro novo (em ordem de `ts`, com o teto), quantas entradas entraram agora e, por
 * jogador, os ids tratados: só esses saem do flag, e só depois da gravação.
 */
export function planPendingFlush({
    log = [],
    pendingByUser = [],
    validate,
    max = TRADE_LOG_MAX,
} = {}) {
    const base = Array.isArray(log) ? log : [];
    const known = new Set(base.map((entry) => entry?.id));
    const added = [];
    const clearIds = {};
    for (const { userId, entries } of pendingByUser) {
        const handled = (clearIds[userId] ??= []);
        for (const raw of Array.isArray(entries) ? entries : []) {
            const id = raw?.id;
            if (typeof id === 'string' && known.has(id)) {
                handled.push(id);
                continue;
            }
            const result = validate(raw, userId);
            if (!result?.ok) continue;
            known.add(result.entry.id);
            added.push(result.entry);
            handled.push(result.entry.id);
        }
    }
    const next = [...base, ...added]
        .sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0))
        .slice(-max);
    return {
        log: next,
        added: added.length,
        clearIds,
    };
}
/** Tira do flag só os ids já tratados. Devolve lista nova. */
export function dropPendingIds(list, ids = []) {
    const drop = new Set(ids);
    return (Array.isArray(list) ? list : []).filter((entry) => !drop.has(entry?.id));
}
/**
 * Registro para exibir ao jogador: o registro do Mestre mais as pendências dele, sem repetir o que já entrou no
 * registro. As pendentes saem com `pending: true`. Mesma visibilidade de `visibleTradeLog`.
 */
export function displayTradeLog(log, pending = [], opts = {}) {
    const base = Array.isArray(log) ? log : [];
    const known = new Set(base.map((entry) => entry?.id));
    const extra = (Array.isArray(pending) ? pending : [])
        .filter((entry) => entry && typeof entry.id === 'string' && !known.has(entry.id))
        .map((entry) => ({
            ...entry,
            pending: true,
        }));
    const merged = [...base, ...extra].sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0));
    return visibleTradeLog(merged, opts);
}
/**
 * Log para exibir, mais recente primeiro. O Mestre vê tudo; o jogador vê as trocas em que ele enviou ou em que
 * uma das fichas é dele (`ownedActorIds`).
 */
export function visibleTradeLog(log, { isGM = false, userId = '', ownedActorIds = [] } = {}) {
    const list = Array.isArray(log) ? log : [];
    if (isGM) return [...list].reverse();
    const owned = new Set(ownedActorIds);
    return list
        .filter((e) => e.userId === userId || owned.has(e.from?.id) || owned.has(e.to?.id))
        .reverse();
}
/**
 * Destinatários para o diálogo. O Mestre vê todas; o jogador vê personagens de jogadores e os NPCs que o Mestre
 * liberou (`tradeOpen`). A própria origem fica de fora. Ordem: personagens de jogadores primeiro, depois NPCs.
 */
export function tradeRecipients(
    actors = [],
    { viewerIsGM = false, excludeId = '', kind = 'item' } = {}
) {
    const receivers = kind === 'money' ? TRADE_MONEY_RECEIVERS : TRADE_ITEM_RECEIVERS;
    return actors
        .filter((a) => a && a.id !== excludeId && receivers.includes(a.type))
        .filter((a) => viewerIsGM || a.hasPlayerOwner || a.tradeOpen)
        .map((a) => ({
            id: a.id,
            uuid: a.uuid,
            name: String(a.name ?? ''),
            type: a.type,
            npc: !a.hasPlayerOwner,
        }))
        .sort((x, y) => Number(x.npc) - Number(y.npc) || x.name.localeCompare(y.name, 'pt-BR'));
}
/** Texto do aviso: "X enviou 2× Bandagem para Y". Os nomes ficam crus; o HTML é montado com escapeText. */
export function tradeMessageText({ fromName, toName, amountText }) {
    return `${fromName} enviou ${amountText} para ${toName}`;
}
/** Aviso em HTML, com nomes escapados. */
export function tradeMessageHtml(parts) {
    return `<p class="nas-trade-msg">${escapeText(tradeMessageText(parts))}.</p>`;
}
/** Texto da quantidade do Item no aviso: "2× Bandagem". */
export const itemAmountText = (quantity, label) => `${Number(quantity)}× ${label}`;
/** Texto do valor em dinheiro no aviso: "¥ 100" ou "100 Moedas de Honra". */
export function moneyAmountText({ currency, amount, symbol, currencyName }) {
    return currency === 'honor'
        ? `${amount} Moedas de Honra`
        : `${symbol} ${amount} (${currencyName})`;
}
