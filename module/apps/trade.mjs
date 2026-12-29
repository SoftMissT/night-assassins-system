/**
 * Troca de Itens e dinheiro entre fichas (2026-12-27). Adaptador: lê os documentos, pede a validação ao núcleo puro
 * (core/trade.mjs), aplica o plano e fala pelo socket do sistema. Quem grava é sempre um cliente com permissão:
 * o Mestre ativo (relay) ou o próprio jogador quando é dono das duas fichas (direto).
 *
 * Socket (canal system.night-assassins). O Foundry entrega (payload, idDoRemetente) e o id é do servidor: o
 * `userId` que vier dentro do payload é ignorado.
 *   trade-request  jogador -> Mestre ativo    { tx }
 *   trade-result   Mestre ativo -> remetente  { id, userId, ok, message }
 *   trade-notify   Mestre ativo -> donos      { userIds, text }
 *   trade-log      jogador -> Mestre ativo    { entry } (troca direta com Mestre ativo; o jogador não grava setting de mundo)
 *
 * Sem Mestre ativo, a troca direta fica no flag do próprio User (`tradeLogPending`, até 50). O Mestre ativo descarrega
 * esses flags no registro oficial (`tradeLog`) ao entrar, quando um jogador conecta, ao abrir o Diário J e quando um
 * flag muda. A descarga é idempotente por id e só limpa o flag depois de gravar.
 *
 * Limite conhecido: o socket não tem assinatura; o id do remetente vem do servidor, mas um cliente modificado ainda
 * pode pedir trocas em nome da própria conta. O Mestre revalida tudo antes de gravar.
 */
import { SYSTEM_ID, chatNotice, nasConfirm, nasDialog } from './rolls.mjs';
import { guard, reportError } from './error-log.mjs';
import {
    readTradeLog,
    tradeNeedsGmApproval,
    tradeVisibility,
    worldCurrency,
} from '../settings.mjs';
import {
    TRADE_ITEM_TYPES,
    TRADE_PENDING_FLAG,
    TRADE_PENDING_MAX,
    appendTradeLog,
    cleanTradeEntry,
    displayTradeLog,
    dropPendingIds,
    escapeText,
    hasActiveGm,
    hasTradeId,
    isTradeId,
    itemAmountText,
    makeTradeEntry,
    moneyAmountText,
    needsApproval,
    needsRelay,
    planItemTransfer,
    planMoneyTransfer,
    planPendingFlush,
    tradeError,
    tradeErrorMessage,
    tradeMessageHtml,
    tradeMessageText,
    tradeRecipients,
    validateItemTrade,
    validateMoneyTrade,
} from '../core/trade.mjs';
const { DialogV2 } = foundry.applications.api;
const CHANNEL = `system.${SYSTEM_ID}`;
export const TRADE_MSG = Object.freeze({
    request: 'trade-request',
    result: 'trade-result',
    notify: 'trade-notify',
    log: 'trade-log',
});
/** Transações já executadas neste cliente (o log do Mestre é a fonte principal; este conjunto cobre a sessão). */
const executed = new Set();
/** Fila do Mestre: uma troca por vez, para saldo e quantidade não serem lidos ao mesmo tempo. */
let queue = Promise.resolve();
const serial = (task) => {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
};
const isOwner = (user, actor) => Boolean(actor?.testUserPermission(user, 'OWNER'));
const activeGmId = () => game.users?.activeGM?.id ?? '';
const isActiveGmClient = () => game.user.isGM && activeGmId() === game.user.id;
const notify = (level, text) => ui.notifications?.[level]?.(text);
/** Recorte da ficha que o núcleo usa (sem documento). */
const actorInfo = (actor) => ({
    id: actor.id,
    uuid: actor.uuid,
    name: actor.name,
    type: actor.type,
    hasPlayerOwner: Boolean(actor.hasPlayerOwner),
    tradeOpen: actor.getFlag(SYSTEM_ID, 'tradeOpen') === true,
});
/** Ator pelo uuid (token não vinculado também). Qualquer outro documento vira null. */
async function loadActor(uuid) {
    if (typeof uuid !== 'string' || !uuid) return null;
    const doc = await fromUuid(uuid);
    return doc?.documentName === 'Actor' ? doc : null;
}
/**
 * Carrega origem e destino e valida a troca contra o estado atual. Usado no cliente (aviso imediato) e no Mestre
 * (revalidação antes de gravar). `sender` é o usuário que pediu.
 */
async function checkTrade(tx, sender) {
    const source = await loadActor(tx.from);
    const destination = await loadActor(tx.to);
    if (!source || !destination)
        return {
            source,
            destination,
            check: tradeError('item-nao-encontrado'),
        };
    const common = {
        sourceId: source.id,
        destinationId: destination.id,
        destinationType: destination.type,
        senderIsGM: sender.isGM,
        ownsSource: isOwner(sender, source),
        ownsDestination: isOwner(sender, destination),
        activeGmId: activeGmId(),
    };
    if (tx.kind === 'money') {
        const check = validateMoneyTrade({
            ...common,
            currency: tx.currency,
            amount: tx.amount,
            source: source.system,
        });
        return {
            source,
            destination,
            check,
        };
    }
    const item = source.items.get(tx.itemId) ?? null;
    const check = validateItemTrade({
        ...common,
        item: item
            ? {
                  type: item.type,
                  system: {
                      quantity: item.system.quantity,
                  },
              }
            : null,
        quantity: tx.quantity,
    });
    return {
        source,
        destination,
        item,
        check,
    };
}
/** Move o Item: cria no destino (ou soma a um igual) e só depois tira da origem; se a origem falhar, desfaz o destino. */
async function moveItem(source, destination, item, quantity) {
    const plan = planItemTransfer({
        item: item.toObject(),
        quantity,
        destinationItems: destination.items.contents.map((i) => ({
            id: i.id,
            ...i.toObject(),
        })),
    });
    let undoDestination;
    if (plan.destination.action === 'create') {
        const [created] = await destination.createEmbeddedDocuments('Item', [
            plan.destination.data,
        ]);
        if (!created) throw new Error('o destinatário não recebeu o item');
        undoDestination = () => created.delete();
    } else {
        const match = destination.items.get(plan.destination.id);
        if (!match) throw new Error('o item do destinatário sumiu durante a troca');
        const previous = match.system.quantity;
        await match.update({
            'system.quantity': plan.destination.quantity,
        });
        undoDestination = () =>
            match.update({
                'system.quantity': previous,
            });
    }
    try {
        if (plan.source.action === 'delete') await item.delete();
        else
            await item.update({
                'system.quantity': plan.source.quantity,
            });
    } catch (error) {
        await undoDestination().catch(() => {});
        throw error;
    }
}
/** Move o dinheiro: debita a origem e credita o destino; se o crédito falhar, devolve o débito. */
async function moveMoney(source, destination, check) {
    const plan = planMoneyTransfer({
        field: check.field,
        amount: check.amount,
        source: source.system,
        destination: destination.system,
    });
    const key = `system.${check.field}`;
    const previous = source.system[check.field];
    await source.update({
        [key]: plan.debit.value,
    });
    try {
        await destination.update({
            [key]: plan.credit.value,
        });
    } catch (error) {
        await source
            .update({
                [key]: previous,
            })
            .catch(() => {});
        throw error;
    }
}
/** Quem vê o aviso sussurrado: o Mestre e os donos das duas fichas. */
const whisperIds = (source, destination) =>
    game.users
        .filter((u) => u.isGM || isOwner(u, source) || isOwner(u, destination))
        .map((u) => u.id);
/** Chat e notificação. Falha aqui não desfaz a troca (ela já foi gravada). */
async function announce(entry, source, destination) {
    try {
        const currency = worldCurrency();
        const amountText =
            entry.kind === 'money'
                ? moneyAmountText({
                      currency: entry.currency,
                      amount: entry.amount,
                      symbol: currency.symbol,
                      currencyName: currency.name,
                  })
                : itemAmountText(entry.quantity, entry.label);
        const parts = {
            fromName: source.name,
            toName: destination.name,
            amountText,
        };
        const whisper =
            tradeVisibility() === 'whisper' ? whisperIds(source, destination) : undefined;
        await chatNotice(
            source,
            tradeMessageHtml(parts),
            whisper?.length
                ? {
                      whisper,
                  }
                : {}
        );
        const owners = game.users
            .filter((u) => !u.isGM && isOwner(u, destination))
            .map((u) => u.id);
        const text = `${tradeMessageText(parts)}.`;
        if (owners.length && !(owners.length === 1 && owners[0] === game.user.id)) {
            game.socket.emit(CHANNEL, {
                type: TRADE_MSG.notify,
                userIds: owners,
                text,
            });
            if (owners.includes(game.user.id)) notify('info', text);
        }
    } catch (error) {
        reportError(error, {
            app: 'Trade',
            action: 'announce',
        });
    }
}
/**
 * Executa uma troca já validada no cliente que tem a permissão. `writeLog` só para o Mestre (setting de mundo).
 * Devolve `{ ok: true, entry }` ou um erro de `tradeError`. Nunca lança: falha inesperada vira `{ ok: false, message }`.
 */
async function applyTrade(tx, sender, { writeLog }) {
    if (hasTradeId(readTradeLog(), tx.id) || executed.has(tx.id)) return tradeError('ja-executada');
    const { source, destination, item, check } = await checkTrade(tx, sender);
    if (!check?.ok) return check ?? tradeError('item-nao-encontrado');
    try {
        if (tx.kind === 'money') await moveMoney(source, destination, check);
        else await moveItem(source, destination, item, check.quantity);
    } catch (error) {
        reportError(error, {
            app: 'Trade',
            action: 'apply',
        });
        return {
            ok: false,
            error: 'falha',
            message: `A troca falhou: ${error.message}`,
        };
    }
    executed.add(tx.id);
    const entry = makeTradeEntry({
        id: tx.id,
        ts: Date.now(),
        kind: tx.kind === 'money' ? 'money' : 'item',
        from: {
            id: source.id,
            name: source.name,
        },
        to: {
            id: destination.id,
            name: destination.name,
        },
        label: tx.kind === 'money' ? '' : item.name,
        quantity: check.quantity ?? 0,
        amount: check.amount ?? 0,
        currency: tx.kind === 'money' ? tx.currency : '',
        userId: sender.id,
    });
    if (writeLog) {
        try {
            await game.settings.set(SYSTEM_ID, 'tradeLog', appendTradeLog(readTradeLog(), entry));
        } catch (error) {
            reportError(error, {
                app: 'Trade',
                action: 'log',
            });
        }
    }
    await announce(entry, source, destination);
    return {
        ok: true,
        entry,
    };
}
/** Resultado para o remetente: local se for este cliente, senão pelo socket (o emit não volta para quem enviou). */
function replyResult(senderId, id, result) {
    const payload = {
        type: TRADE_MSG.result,
        id,
        userId: senderId,
        ok: Boolean(result.ok),
        message:
            result.message ?? (result.ok ? 'Troca concluída.' : tradeErrorMessage(result.error)),
    };
    if (senderId === game.user.id) showResult(payload);
    else game.socket.emit(CHANNEL, payload);
}

function showResult(data) {
    if (data.ok) notify('info', data.message);
    else notify('error', data.message);
}
/** Pergunta ao Mestre se aprova a troca (opção ligada). Fica fora da fila: a revalidação vem depois do Sim. */
async function askApproval(tx, sender) {
    const { source, destination } = await checkTrade(tx, sender);
    const what =
        tx.kind === 'money'
            ? moneyAmountText({
                  currency: tx.currency,
                  amount: tx.amount,
                  symbol: worldCurrency().symbol,
                  currencyName: worldCurrency().name,
              })
            : `${tx.quantity ?? 1}× ${escapeText(source?.items.get(tx.itemId)?.name ?? 'item')}`;
    return nasConfirm({
        window: {
            title: 'Aprovar troca',
        },
        content: `<p>${escapeText(sender.name)} quer enviar <strong>${escapeText(what)}</strong> de <strong>${escapeText(source?.name ?? '?')}</strong> para <strong>${escapeText(destination?.name ?? '?')}</strong>.</p>`,
        rejectClose: false,
        yes: {
            label: 'Aprovar',
        },
        no: {
            label: 'Recusar',
        },
    });
}
/** Mestre ativo: recebe o pedido de um jogador, aprova se a opção pedir, executa e responde. */
async function handleRequest(tx, senderId) {
    const sender = game.users.get(senderId);
    if (!sender || !tx || typeof tx !== 'object') return;
    if (!isTradeId(tx.id)) return replyResult(senderId, '', tradeError('id-invalido'));
    const { source, destination } = await checkTrade(tx, sender);
    if (!source || !destination)
        return replyResult(senderId, tx.id, tradeError('item-nao-encontrado'));
    const relay = needsRelay({
        senderIsGM: sender.isGM,
        ownsSource: isOwner(sender, source),
        ownsDestination: isOwner(sender, destination),
    });
    if (
        needsApproval({
            approvalSetting: tradeNeedsGmApproval(),
            senderIsGM: sender.isGM,
            relay,
        })
    ) {
        const approved = await askApproval(tx, sender);
        if (!approved) return replyResult(senderId, tx.id, tradeError('recusada'));
    }
    return serial(async () => {
        const result = await applyTrade(tx, sender, {
            writeLog: true,
        });
        replyResult(senderId, tx.id, result);
    });
}
/** Ficha pelo id (a troca registrada guarda ids de ficha, não uuid). */
const actorById = (id) => game.actors.get(id) ?? null;
/** Mestre ativo: registra no log a troca que um jogador fez direto. A validação é a mesma da descarga (core). */
function handleLog(entry, senderId) {
    const sender = game.users.get(senderId);
    if (!sender || sender.isGM) return;
    serial(async () => {
        const result = cleanTradeEntry(entry, {
            senderId,
            actorOf: actorById,
            ownsActor: (actor) => isOwner(sender, actor),
        });
        if (!result.ok) return;
        if (hasTradeId(readTradeLog(), result.entry.id)) return;
        await game.settings.set(
            SYSTEM_ID,
            'tradeLog',
            appendTradeLog(readTradeLog(), result.entry)
        );
    }).catch((error) =>
        reportError(error, {
            app: 'Trade',
            action: 'handleLog',
        })
    );
}
/** Pendências guardadas no flag de um usuário (o próprio, por padrão). Lista vazia quando não há. */
export function ownPendingTrades(user = game.user) {
    const value = user?.getFlag?.(SYSTEM_ID, TRADE_PENDING_FLAG);
    return Array.isArray(value) ? value : [];
}
/** Guarda a troca direta no flag do próprio jogador. Chamar dentro de `serial`. */
async function queuePendingTrade(entry) {
    await game.user.setFlag(
        SYSTEM_ID,
        TRADE_PENDING_FLAG,
        appendTradeLog(ownPendingTrades(), entry, TRADE_PENDING_MAX)
    );
    Hooks.callAll('nasTradeChanged');
}
/**
 * Troca direta de jogador (dono das duas fichas). Com Mestre ativo, vai pelo socket para o registro do Mestre; sem
 * Mestre, fica no flag do jogador até o Mestre entrar. Se o flag não puder ser gravado, avisa e não perde a troca
 * (ela já saiu das fichas; o aviso pede ao Mestre que registre).
 */
async function recordDirectTrade(entry) {
    if (hasActiveGm(activeGmId())) {
        game.socket.emit(CHANNEL, {
            type: TRADE_MSG.log,
            entry,
        });
        return;
    }
    try {
        await serial(() => queuePendingTrade(entry));
    } catch (error) {
        reportError(error, {
            app: 'Trade',
            action: 'queuePending',
        });
        notify(
            'warn',
            'A troca saiu das fichas, mas não pôde ser guardada para o registro. Avise o Mestre.'
        );
    }
}
/**
 * Mestre ativo: grava no registro as trocas pendentes de todos os usuários e só então tira do flag o que tratou.
 * Idempotente (id já no registro não entra de novo) e serializada com as outras gravações do Mestre. Outro cliente
 * não faz nada. Devolve quantas entradas entraram agora.
 */
export function flushPendingTrades() {
    if (!isActiveGmClient()) return Promise.resolve(0);
    return serial(async () => {
        const pendingByUser = game.users.contents
            .map((user) => ({
                userId: user.id,
                entries: ownPendingTrades(user),
            }))
            .filter(({ entries }) => entries.length > 0);
        if (!pendingByUser.length) return 0;
        const validate = (raw, userId) => {
            const sender = game.users.get(userId);
            return cleanTradeEntry(raw, {
                senderId: userId,
                actorOf: actorById,
                ownsActor: (actor) => Boolean(sender) && isOwner(sender, actor),
            });
        };
        const plan = planPendingFlush({
            log: readTradeLog(),
            pendingByUser,
            validate,
        });
        if (plan.added) await game.settings.set(SYSTEM_ID, 'tradeLog', plan.log);
        for (const [userId, ids] of Object.entries(plan.clearIds)) {
            const user = game.users.get(userId);
            if (!user || !ids.length) continue;
            const current = ownPendingTrades(user);
            const rest = dropPendingIds(current, ids);
            if (rest.length !== current.length)
                await user.setFlag(SYSTEM_ID, TRADE_PENDING_FLAG, rest);
        }
        return plan.added;
    }).catch((error) => {
        reportError(error, {
            app: 'Trade',
            action: 'flushPending',
        });
        return 0;
    });
}
/** Ouvinte do canal: o Mestre ativo trata pedidos e registros; todos recebem resultado e aviso dirigidos a eles. */
function onSocket(data, senderId) {
    if (!data || typeof data !== 'object') return;
    switch (data.type) {
        case TRADE_MSG.request:
            if (isActiveGmClient()) return handleRequest(data.tx, senderId);
            return undefined;
        case TRADE_MSG.log:
            if (isActiveGmClient()) handleLog(data.entry, senderId);
            return undefined;
        case TRADE_MSG.result:
            if (data.userId === game.user.id) showResult(data);
            return undefined;
        case TRADE_MSG.notify:
            if (Array.isArray(data.userIds) && data.userIds.includes(game.user.id))
                notify('info', data.text);
            return undefined;
        default:
            return undefined;
    }
}
/**
 * Envia uma troca. Direto quando não precisa do Mestre (Mestre ou dono das duas fichas); senão pelo socket ao
 * Mestre ativo. Sem Mestre ativo, avisa o remetente e cancela.
 */
export async function sendTrade(draft) {
    const tx = {
        ...draft,
        id: foundry.utils.randomID(16),
    };
    const sender = game.user;
    const { check } = await checkTrade(tx, sender);
    if (!check?.ok) {
        notify('error', tradeErrorMessage(check?.error));
        return null;
    }
    if (!check.relay) {
        // Serial com a descarga do Mestre: o registro é lido e gravado uma vez por vez neste cliente.
        const result = await serial(() =>
            applyTrade(tx, sender, {
                writeLog: sender.isGM,
            })
        );
        if (result.ok && !sender.isGM) await recordDirectTrade(result.entry);
        if (!result.ok) notify('error', result.message ?? tradeErrorMessage(result.error));
        else notify('info', 'Troca concluída.');
        return result;
    }
    if (!hasActiveGm(activeGmId())) {
        notify('error', tradeErrorMessage('sem-gm'));
        return null;
    }
    game.socket.emit(CHANNEL, {
        type: TRADE_MSG.request,
        tx,
    });
    const approval = needsApproval({
        approvalSetting: tradeNeedsGmApproval(),
        senderIsGM: sender.isGM,
        relay: check.relay,
    });
    notify(
        'info',
        approval ? 'Pedido enviado: aguardando a aprovação do Mestre.' : 'Pedido enviado ao Mestre.'
    );
    return {
        ok: true,
        pending: true,
        id: tx.id,
    };
}
const optionsOf = (list) => {
    const group = (label, items) =>
        items.length
            ? `<optgroup label="${escapeText(label)}">${items.map((r) => `<option value="${escapeText(r.uuid)}">${escapeText(r.name)}</option>`).join('')}</optgroup>`
            : '';
    return (
        group(
            'Personagens de jogadores',
            list.filter((r) => !r.npc)
        ) +
        group(
            'NPCs',
            list.filter((r) => r.npc)
        )
    );
};
const recipientsFor = (source, kind) =>
    tradeRecipients(game.actors.contents.map(actorInfo), {
        viewerIsGM: game.user.isGM,
        excludeId: source.id,
        kind,
    });
/** Diálogo do Item: destinatário (ou fixo, ao arrastar) e quantidade quando há mais de uma unidade. */
async function askItemTrade(source, item, destination) {
    const max = Math.max(0, Number(item.system?.quantity) || 0);
    if (max < 1) {
        notify('warn', tradeErrorMessage('quantidade-invalida'));
        return null;
    }
    const list = destination ? [] : recipientsFor(source, 'item');
    if (!destination && !list.length) {
        notify('warn', 'Nenhuma ficha disponível para receber este item.');
        return null;
    }
    const to = destination
        ? `<p>Para <strong>${escapeText(destination.name)}</strong></p>`
        : `<label class="nas-dialog-field">Para<select name="to">${optionsOf(list)}</select></label>`;
    const qty =
        max > 1
            ? `<label class="nas-dialog-field">Quantidade (de ${max})<input type="number" name="quantity" min="1" max="${max}" step="1" value="1"></label>`
            : '';
    const result = await DialogV2.wait(
        nasDialog({
            window: {
                title: 'Enviar item',
            },
            content: `<p>Enviar <strong>${escapeText(item.name)}</strong> de <strong>${escapeText(source.name)}</strong>.</p>${to}${qty}`,
            rejectClose: false,
            buttons: [
                {
                    action: 'send',
                    label: 'Enviar',
                    default: true,
                    callback: (event, button) => ({
                        to: destination?.uuid ?? button.form.elements.to?.value ?? '',
                        quantity: button.form.elements.quantity?.value ?? 1,
                    }),
                },
                {
                    action: 'cancel',
                    label: 'Cancelar',
                },
            ],
        })
    );
    return result && typeof result === 'object' ? result : null;
}
/** Envia um Item (arma ou gear) da ficha de origem para outra ficha. `destination` fixa o destinatário (arrastar). */
export async function startItemTrade({ source, item, destination = null }) {
    if (!source || !item || !TRADE_ITEM_TYPES.includes(item.type)) return null;
    if (!isOwner(game.user, source) && !game.user.isGM) {
        notify('warn', 'Você não é dono da ficha de origem.');
        return null;
    }
    const picked = await askItemTrade(source, item, destination);
    if (!picked?.to) return null;
    return sendTrade({
        kind: 'item',
        from: source.uuid,
        to: picked.to,
        itemId: item.id,
        quantity: picked.quantity,
    });
}
/** Diálogo do dinheiro: destinatário (só Caçador), moeda (mundo ou Moedas de Honra) e valor. */
async function askMoneyTrade(source) {
    const list = recipientsFor(source, 'money');
    if (!list.length) {
        notify('warn', 'Nenhuma ficha de Caçador disponível para receber dinheiro.');
        return null;
    }
    const currency = worldCurrency();
    const balance = `Saldo: <strong>${escapeText(currency.symbol)} ${Number(source.system.money) || 0}</strong> (${escapeText(currency.name)}) · <strong>${Number(source.system.honorCoins) || 0}</strong> Moedas de Honra`;
    const result = await DialogV2.wait(
        nasDialog({
            window: {
                title: 'Enviar dinheiro',
            },
            content: `<p>De <strong>${escapeText(source.name)}</strong>. ${balance}</p>
            <label class="nas-dialog-field">Para<select name="to">${optionsOf(list)}</select></label>
            <label class="nas-dialog-field">Moeda<select name="currency"><option value="world">${escapeText(currency.symbol)} ${escapeText(currency.name)} (mundo)</option><option value="honor">Moedas de Honra</option></select></label>
            <label class="nas-dialog-field">Valor<input type="number" name="amount" min="1" step="1" value="1"></label>`,
            rejectClose: false,
            buttons: [
                {
                    action: 'send',
                    label: 'Enviar',
                    default: true,
                    callback: (event, button) => ({
                        to: button.form.elements.to?.value ?? '',
                        currency: button.form.elements.currency?.value ?? 'world',
                        amount: button.form.elements.amount?.value ?? '',
                    }),
                },
                {
                    action: 'cancel',
                    label: 'Cancelar',
                },
            ],
        })
    );
    return result && typeof result === 'object' ? result : null;
}
/** Envia dinheiro da ficha Slayer para outra ficha Slayer. */
export async function startMoneyTrade({ source }) {
    if (!source || source.type !== 'slayer') return null;
    if (!isOwner(game.user, source) && !game.user.isGM) {
        notify('warn', 'Você não é dono da ficha de origem.');
        return null;
    }
    const picked = await askMoneyTrade(source);
    if (!picked?.to) return null;
    return sendTrade({
        kind: 'money',
        from: source.uuid,
        to: picked.to,
        currency: picked.currency,
        amount: picked.amount,
    });
}
/** Mestre libera (ou fecha) a ficha de NPC para receber trocas de jogadores. */
export async function setTradeOpen(actor, open) {
    if (!game.user.isGM || !actor) return;
    await actor.setFlag(SYSTEM_ID, 'tradeOpen', Boolean(open));
}
/**
 * Registra o ouvinte do socket no ready (mesmo padrão do Pacto e do registro de erros) e os gatilhos da descarga das
 * trocas pendentes: o Mestre ativo descarrega ao entrar (ready), quando um usuário conecta (userConnected) e quando
 * o flag de pendências de algum usuário muda (updateUser, para o Mestre que já estiver na mesa). Em todo cliente,
 * a mudança do próprio flag redesenha o Diário J.
 */
export function registerTradeSocket() {
    Hooks.once(
        'ready',
        guard(
            () => {
                game.socket.on(
                    CHANNEL,
                    guard(onSocket, {
                        app: 'Trade',
                        action: 'socket',
                    })
                );
                flushPendingTrades();
            },
            {
                app: 'hook:ready',
            }
        )
    );
    Hooks.on(
        'userConnected',
        guard(
            (user, connected) => {
                if (connected) flushPendingTrades();
            },
            {
                app: 'hook:userConnected',
            }
        )
    );
    Hooks.on(
        'updateUser',
        guard(
            (user, changes) => {
                if (JSON.stringify(changes ?? {}).includes(TRADE_PENDING_FLAG)) {
                    if (game.user?.isGM) flushPendingTrades();
                    if (user?.id === game.user?.id) Hooks.callAll('nasTradeChanged');
                }
            },
            {
                app: 'hook:updateUser',
            }
        )
    );
}
