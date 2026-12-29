/**
 * Relay de dano do card (adaptador do core/damage-relay.mjs). Canal system.night-assassins. O Foundry entrega
 * (payload, idDoRemetente): o remetente é o do servidor, e o `userId` que vier no payload não conta.
 *   damage-request  jogador -> Mestre ativo    { type, id, kind, messageId, targetUuid }
 *   damage-result   Mestre ativo -> remetente  { type, id, userId, ok, message }   (sem PDV)
 *
 * Cliente: quem não é dono do alvo manda o pedido. Sem Mestre ativo, avisa e não aplica. A trava de clique não deixa um
 * segundo pedido igual sair enquanto o Mestre não respondeu (ou passou o prazo).
 * Mestre ativo: uma fila por vez. Resolve o alvo só como token da cena (uuid canônico), valida (core), grava o livro de
 * uso ANTES de aplicar e, se a aplicação recusar, desfaz a marca (se ela lançar, a marca fica). Assim o mesmo card não
 * aplica duas vezes.
 */
import { SYSTEM_ID } from './rolls.mjs';
import { guard, reportError } from './error-log.mjs';
import { damageRelayEnabled, readDamageLedger, readDamageRegistry } from '../settings.mjs';
import {
    RELAY_CURA_KIND,
    RELAY_REQUEST,
    RELAY_RESULT,
    applyOnceWithLedger,
    createPendingGate,
    readCuraCard,
    relayApplyKey,
    relayErrorMessage,
    relayLedgerGroup,
    relayLedgerKey,
    relayTargetKey,
    reservarAplicacao,
    validateCuraRequest,
    validateDamageRequest,
} from '../core/damage-relay.mjs';
import {
    adicionarRegistro,
    entradaDaMensagem,
    esperarEntrada,
    flagsConferem,
    registroDe,
} from '../core/damage-registry.mjs';
const CHANNEL = `system.${SYSTEM_ID}`;
/** Prazo para a resposta do Mestre antes de liberar o botão com aviso. */
const RESPONSE_MS = 20000;
const gate = createPendingGate();
/** Pedidos deste cliente aguardando resposta: id → chave da trava. */
const inflight = new Map();
let applier = null;
let queue = Promise.resolve();
/** Fila das aplicações do Mestre (dano, cura e Estabilizar): uma por vez neste cliente. */
export const serial = (task) => {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
};
const activeGmId = () => game.users?.activeGM?.id ?? '';
const isActiveGmClient = () => Boolean(game.user?.isGM) && activeGmId() === game.user.id;
const notify = (level, text) => ui.notifications?.[level]?.(text);
/** Livro de uso (setting de mundo). Só o Mestre escreve; o clique local do Mestre usa o mesmo livro que o relay (H2). */
export const saveLedger = (ledger) => game.settings.set(SYSTEM_ID, 'damageLedger', ledger);
/* -------------------------------------------- registro do Mestre (criação do card, core/damage-registry.mjs) -------------------------------------------- */
let registroFila = Promise.resolve();
/** Grava o pedido de uma mensagem recém-criada. Só o Mestre ativo grava, para dois Mestres não gravarem a mesma criação. */
export function registrarCriacaoDeCard(message) {
    return isActiveGmClient() ? gravarRegistro(message) : Promise.resolve();
}
/** Gravação no registro, em fila: uma criação seguida de outra não se perde. O chamador garante que este cliente é GM. */
function gravarRegistro(message) {
    const entrada = entradaDaMensagem({
        flags: message?.flags?.[SYSTEM_ID],
        autorId: message?.author?.id ?? message?.user?.id ?? '',
        rolls: message?.rolls,
        // Atacante do card (quem escolhe Impacto ou Mental): o ator do speaker, gravado na criação.
        atacanteUuid: message?.speaker?.actor ? `Actor.${message.speaker.actor}` : '',
    });
    if (!entrada || !message?.id) return Promise.resolve();
    const run = registroFila.then(() =>
        game.settings.set(
            SYSTEM_ID,
            'damageRegistry',
            adicionarRegistro(readDamageRegistry(), message.id, entrada)
        )
    );
    registroFila = run.catch(() => {});
    return run;
}
/**
 * Espera a entrada do registro de uma mensagem (tipo 'dano', 'cura', 'estabilizar' ou 'rolagem'). Antes, espera a fila
 * de gravação deste cliente, porque o Mestre pode estar gravando o próprio card. Sem a entrada no prazo, devolve null.
 */
export async function aguardarRegistro(messageId, tipo, opcoes = {}) {
    if (!messageId) return null;
    await registroFila.catch(() => {});
    return esperarEntrada(() => registroDe(readDamageRegistry(), messageId, tipo), opcoes);
}

/* ------------------------------------------------------------ cliente ------------------------------------------------------------ */
/**
 * Manda o pedido de aplicar a ação de um card a um token que não é do jogador. Devolve true se saiu, false se não
 * (sem Mestre ativo, ou a mesma ação já pendente para o mesmo token).
 */
export function requestDamageFromCard({ message, kind, targetUuid, targetName = '' }) {
    if (!activeGmId()) {
        notify('warn', 'Sem Mestre ativo: o dano não foi aplicado. Peça ao Mestre para aplicar.');
        return false;
    }
    // Aplicar e Metade dividem a trava (H1): só um dos dois sai por vez para o mesmo alvo.
    const key = `${message.id}|${relayApplyKey(relayLedgerGroup(kind), targetUuid)}`;
    if (!gate.begin(key)) return false;
    const id = foundry.utils.randomID(16);
    inflight.set(id, key);
    setTimeout(() => {
        if (!inflight.has(id)) return;
        release(id);
        notify(
            'warn',
            'Sem resposta do Mestre: confira o chat antes de tentar de novo, o dano pode já ter saído.'
        );
    }, RESPONSE_MS);
    game.socket.emit(CHANNEL, {
        type: RELAY_REQUEST,
        id,
        kind,
        messageId: message.id,
        targetUuid,
    });
    notify('info', `Pedido enviado ao Mestre${targetName ? `: ${targetName}` : ''}.`);
    return true;
}

function release(id) {
    const key = inflight.get(id);
    if (!key) return;
    inflight.delete(id);
    gate.end(key);
}
/** Resposta do Mestre ativo: só vale se for dele e para este cliente. */
function onResult(data, senderId) {
    if (data.userId !== game.user.id || senderId !== activeGmId()) return;
    release(data.id);
    if (data.ok) notify('info', data.message);
    else notify('error', data.message);
}
/* -------------------------------------------------------------- Mestre ------------------------------------------------------------- */
/** Cenas que valem para o relay: a visualizada pelo Mestre e a do combate, se houver. */
const currentSceneIds = () => [game.scenes?.viewed?.id, game.combat?.scene?.id].filter(Boolean);
/**
 * Resolve o alvo só como TOKEN da cena. Ficha (Actor) não serve: a mesma ficha tem outros endereços (uuid do ator, token
 * de outra cena), e a chave de uso precisa de um só. A chave é o uuid canônico do documento resolvido.
 */
async function resolveTarget(uuid) {
    if (typeof uuid !== 'string' || !uuid) return null;
    let doc = null;
    try {
        doc = await fromUuid(uuid);
    } catch {
        return null;
    }
    if (doc?.documentName !== 'Token') return null;
    const actor = doc.actor;
    const scene = doc.parent;
    if (!actor || !scene) return null;
    return {
        actor,
        type: actor.type,
        onScene: currentSceneIds().includes(scene.id),
        key: relayTargetKey({
            actorLink: doc.actorLink,
            actorUuid: actor.uuid,
            tokenUuid: doc.uuid,
        }),
    };
}
/** Decide um pedido: valida (core), marca o livro, aplica pelo aplicador do card e desfaz a marca se não aplicou. */
async function decide(data, senderId) {
    try {
        const message =
            typeof data.messageId === 'string' ? game.messages?.get(data.messageId) : null;
        const flags = message?.flags?.[SYSTEM_ID] ?? {};
        // O card aceito é o do registro do Mestre (criação), não as flags: flags editadas depois são recusadas.
        const registrado = registroDe(readDamageRegistry(), data.messageId, 'dano');
        if (message && registrado && !flagsConferem(flags.damageCard ?? null, registrado.card))
            return { ok: false, message: relayErrorMessage('valor-nao-confere') };
        const target = await resolveTarget(data.targetUuid);
        const ledger = readDamageLedger();
        const verdict = validateDamageRequest({
            request: data,
            senderId,
            relayEnabled: damageRelayEnabled(),
            message: message
                ? {
                      id: message.id,
                      authorId: registrado?.autorId ?? message.author?.id ?? message.user?.id ?? '',
                      card: registrado?.card ?? null,
                  }
                : null,
            target: target
                ? {
                      type: target.type,
                      onScene: target.onScene,
                      key: target.key,
                  }
                : null,
            ledger,
        });
        if (!verdict.ok)
            return {
                ok: false,
                message: relayErrorMessage(verdict.error, data.kind),
            };
        const { plan } = verdict;
        const key = relayLedgerKey(data.messageId, relayLedgerGroup(plan.kind), target.key);
        const outcome = await applyOnceWithLedger({
            read: readDamageLedger,
            key,
            save: saveLedger,
            // O atacante vem do registro (criação do card): quem escolhe o efeito de Impacto e Mental.
            apply: () =>
                applier(target.actor, { ...plan, atacanteUuid: registrado?.atacanteUuid ?? '' }),
            isLive: (id) => Boolean(game.messages?.get(id)),
        });
        if (!outcome?.applied)
            return {
                ok: false,
                message: `Não aplicado: ${outcome?.reason ?? 'recusado pelo sistema'}.`,
            };
        const name = target.actor.name;
        return {
            ok: true,
            message: plan.healing
                ? `O Mestre aplicou a cura em ${name}.`
                : `O Mestre aplicou o dano em ${name}.`,
        };
    } catch (error) {
        // A marca ficou: a aplicação pode ter escrito parte do efeito. Repetir o card não é seguro.
        reportError(error, {
            app: 'DamageRelay',
            action: 'decide',
        });
        return {
            ok: false,
            message:
                'O Mestre não conseguiu concluir: o dano pode ter sido aplicado em parte. Confira a ficha antes de repetir.',
        };
    }
}

/**
 * Cura de card (`kind: 'cura'`): o valor e o alvo vêm do `curaCard` registrado na criação. Mesmo livro de uso (grupo
 * heal) e mesma aplicação da cura do relay; `senderId` é o autor do card, nunca o payload. `message` só vem do botão do
 * Mestre: nele a opção "Jogadores aplicam dano pelo Mestre" não conta, porque desligada ela ainda deixa o Mestre aplicar.
 */
async function decideCura(data, senderId, message = null) {
    try {
        const msg =
            message ??
            (typeof data.messageId === 'string' ? game.messages?.get(data.messageId) : null);
        const registrado = registroDe(readDamageRegistry(), data.messageId, 'cura');
        if (
            msg &&
            registrado &&
            !flagsConferem(msg.flags?.[SYSTEM_ID]?.curaCard ?? null, registrado.card)
        )
            return { ok: false, message: relayErrorMessage('valor-nao-confere') };
        const target = await resolveTarget(data.targetUuid);
        const ledger = readDamageLedger();
        const verdict = validateCuraRequest({
            request: data,
            senderId,
            relayEnabled: Boolean(message) || damageRelayEnabled(),
            message: msg
                ? {
                      id: msg.id,
                      authorId: registrado?.autorId ?? msg.author?.id ?? msg.user?.id ?? '',
                      card: registrado?.card ?? null,
                  }
                : null,
            target: target
                ? {
                      type: target.type,
                      onScene: target.onScene,
                      key: target.key,
                  }
                : null,
            ledger,
        });
        if (!verdict.ok) return { ok: false, message: relayErrorMessage(verdict.error, 'heal') };
        const key = relayLedgerKey(data.messageId, 'heal', target.key);
        const outcome = await applyOnceWithLedger({
            read: readDamageLedger,
            key,
            save: saveLedger,
            apply: () => applier(target.actor, verdict.plan),
            isLive: (id) => Boolean(game.messages?.get(id)),
        });
        if (!outcome?.applied)
            return {
                ok: false,
                message: `Não aplicado: ${outcome?.reason ?? 'recusado pelo sistema'}.`,
            };
        return { ok: true, message: `O Mestre aplicou a cura em ${target.actor.name}.` };
    } catch (error) {
        reportError(error, { app: 'DamageRelay', action: 'cura' });
        return {
            ok: false,
            message:
                'O Mestre não conseguiu concluir a cura: ela pode ter sido aplicada em parte. Confira a ficha antes de repetir.',
        };
    }
}

/** Cards de cura com o botão do Mestre em curso neste cliente (reserva síncrona, antes de qualquer await). */
const curasEmCurso = new Set();
/**
 * Botão "Mestre: aplicar cura" do card de cura, criado quando não havia Mestre ativo. Sem Mestre ativo ninguém registrou
 * o card, então o GM que clica o registra agora, a partir da mensagem atual e só se as flags de cura forem válidas.
 * Entrada que já existe não é trocada: card editado depois dela continua recusado. Basta ser GM (não precisa ser o Mestre
 * ativo do instante). Daí em diante vale a validação e o livro do pedido; o autor do card entra como remetente porque
 * quem age é o GM. Devolve true se aplicou.
 */
export async function aplicarCuraComoMestre(message) {
    if (!game.user?.isGM) {
        notify('warn', 'Só o Mestre aplica esta cura.');
        return false;
    }
    if (!reservarAplicacao(curasEmCurso, message.id)) return false;
    try {
        const reply = await serial(async () => {
            const atual = game.messages?.get(message.id);
            if (!atual) return { ok: false, message: relayErrorMessage('card-nao-encontrado') };
            const card = readCuraCard(atual.flags?.[SYSTEM_ID]?.curaCard);
            if (!card) return { ok: false, message: relayErrorMessage('cura-invalida') };
            await registroFila;
            if (!registroDe(readDamageRegistry(), atual.id, 'cura')) await gravarRegistro(atual);
            return decideCura(
                {
                    type: RELAY_REQUEST,
                    id: foundry.utils.randomID(16),
                    kind: RELAY_CURA_KIND,
                    messageId: atual.id,
                    targetUuid: card.targetUuid,
                },
                atual.author?.id ?? atual.user?.id ?? '',
                atual
            );
        });
        notify(reply.ok ? 'info' : 'error', reply.message);
        return reply.ok;
    } finally {
        curasEmCurso.delete(message.id);
    }
}

function onRequest(data, senderId) {
    const tipo = data.kind === RELAY_CURA_KIND ? 'cura' : 'dano';
    // O pedido pode chegar antes de a criação do card ser gravada no registro: espera a entrada antes de recusar.
    aguardarRegistro(data.messageId, tipo)
        .then(() =>
            serial(async () => {
                const reply =
                    data.kind === RELAY_CURA_KIND
                        ? await decideCura(data, senderId)
                        : await decide(data, senderId);
                game.socket.emit(CHANNEL, {
                    type: RELAY_RESULT,
                    id: typeof data.id === 'string' ? data.id : '',
                    userId: senderId,
                    ok: reply.ok,
                    message: reply.message,
                });
            })
        )
        .catch((error) =>
            reportError(error, {
                app: 'DamageRelay',
                action: 'request',
            })
        );
}
/* ----------------------------------------------------------- registro -------------------------------------------------------------- */
function onSocket(data, senderId) {
    if (!data || typeof data !== 'object') return;
    if (data.type === RELAY_REQUEST) {
        if (isActiveGmClient()) onRequest(data, senderId);
        return;
    }
    if (data.type === RELAY_RESULT) onResult(data, senderId);
}
/**
 * Registra o ouvinte do canal no ready (mesmo padrão do trade). `apply(actor, plan)` é o aplicador do card, injetado
 * pelo ponto de entrada para não criar ciclo de importação com combat-actions.
 */
export function registerDamageRelay({ apply }) {
    applier = apply;
    // Todo cliente recebe a criação; só o Mestre ativo grava no registro (registrarCriacaoDeCard).
    Hooks.on(
        'createChatMessage',
        guard(
            (message) => {
                registrarCriacaoDeCard(message).catch((error) =>
                    reportError(error, { app: 'DamageRelay', action: 'registro' })
                );
            },
            { app: 'hook:createChatMessage' }
        )
    );
    // Card de cura sem Mestre ativo na criação: o botão do Mestre aplica pela mesma validação. Recusou: o botão volta.
    Hooks.on(
        'renderChatMessageHTML',
        guard(
            (message, html) => {
                html.querySelectorAll?.('[data-nas-cura-apply]').forEach((btn) =>
                    btn.addEventListener('click', async (ev) => {
                        ev.preventDefault();
                        btn.disabled = true;
                        try {
                            btn.disabled = await aplicarCuraComoMestre(message);
                        } catch (error) {
                            btn.disabled = false;
                            reportError(error, { app: 'DamageRelay', action: 'cura-botao' });
                        }
                    })
                );
            },
            { app: 'hook:renderChatMessageHTML' }
        )
    );
    Hooks.once(
        'ready',
        guard(
            () => {
                game.socket.on(
                    CHANNEL,
                    guard(onSocket, {
                        app: 'DamageRelay',
                        action: 'socket',
                    })
                );
            },
            {
                app: 'hook:ready',
            }
        )
    );
}
