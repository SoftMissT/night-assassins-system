/**
 * Estabilizar pelo jogador (E5). O jogador rola no próprio cliente e pede ao Mestre ativo por socket
 * (`STABILIZE_REQUEST`, canal system.night-assassins). O Mestre NÃO aceita o sucesso que veio do pedido: recalcula o
 * resultado a partir do roll registrado na criação da rolagem, confere que o autor é o remetente do socket e que o alvo
 * é o mesmo do card, e aplica pelo estado absoluto de applyStabilizeResult (as Marcas precisam estar como no card).
 * O mesmo card aplica uma vez por alvo. Dois pedidos ao mesmo tempo: a reserva síncrona deixa passar um só. Pedido depois
 * de aplicado: a checagem do livro de uso (grupo 'estabilizar'), feita dentro da fila do relay de dano, o recusa.
 * Corrida: o pedido pode chegar antes de o card e a rolagem estarem no registro do Mestre; o Mestre espera os dois
 * registros antes de recusar. Recusa que não gastou nada volta ao remetente com `repetir`, e o card oferece "Tentar de
 * novo" (sem nova rolagem e sem nova Ação Única). `imminent` e alvo fora do estado não são recusas repetíveis.
 * Residual: o autor do card pode editar o conteúdo da própria mensagem; o Mestre confere as flags com o registro.
 */
import { SYSTEM_ID } from './rolls.mjs';
import { applyStabilizeResult } from './combat-actions.mjs';
import { readDamageLedger } from '../settings.mjs';
import { flagsConferem } from '../core/damage-registry.mjs';
import {
    RELAY_ESTABILIZAR_KIND,
    applyOnceWithLedger,
    jaAplicadoNoLivro,
    relayLedgerKey,
    reservarAplicacao,
} from '../core/damage-relay.mjs';
import { STABILIZE_REQUEST, STABILIZE_RESULT, stabilizeResult } from '../core/combat.mjs';
import { guard, reportError } from './error-log.mjs';
import { aguardarRegistro, saveLedger, serial } from './damage-relay.mjs';
const CHANNEL = `system.${SYSTEM_ID}`;
const warn = (text) => ui.notifications?.warn(text);
const activeGmId = () => game.users?.activeGM?.id ?? '';
/** Cards cujo pedido este cliente reenviou e ainda espera resposta (um clique, um pedido). */
const reenviados = new Set();
/** Aplicações de Estabilizar em curso no cliente do Mestre (reserva síncrona). */
const aplicacoesEmCurso = new Set();
const PRAZO_REENVIO_MS = 20000;
/** Bloco do "Tentar de novo" dentro do conteúdo do card (o conteúdo não é comparado com o registro; as flags são). */
const RE_BLOCO = /<div class="nas-chat-buttons nas-stabilize-retry">[\s\S]*?<\/div>/g;
const BLOCO_TENTAR =
    '<div class="nas-chat-buttons nas-stabilize-retry"><button type="button" data-nas-stabilize-retry="1"><i class="fa-solid fa-rotate"></i> Tentar de novo</button></div>';
/** Responde ao remetente do pedido. Só o Mestre ativo responde; o remetente vem do socket. */
function responder(data, senderId, { ok, repetir = false, message }) {
    game.socket.emit(CHANNEL, {
        type: STABILIZE_RESULT,
        messageId: data.messageId,
        userId: senderId,
        ok,
        repetir,
        message,
    });
}
/** Só o Mestre ativo trata o pedido; o remetente vem do socket, nunca do payload. */
async function onRequest(data, senderId) {
    if (!game.user?.isGM || activeGmId() !== game.user.id) return;
    const messageId = typeof data.messageId === 'string' ? data.messageId : '';
    const recusar = (texto, { repetir = false } = {}) => {
        warn(texto);
        responder(data, senderId, {
            ok: false,
            repetir,
            message: texto,
        });
    };
    // O pedido e o roll vêm do registro do Mestre (gravado na criação), não das flags editáveis do card. Espera o registro:
    // o pedido pode chegar antes de a criação do card ser gravada aqui.
    const pedido = await aguardarRegistro(messageId, 'estabilizar');
    if (!pedido)
        return recusar(
            'Estabilizar: o card ainda não chegou ao registro do Mestre. Tente de novo.',
            {
                repetir: true,
            }
        );
    let rolagem = null;
    if (pedido.rollMessageId) {
        rolagem = await aguardarRegistro(pedido.rollMessageId, 'rolagem');
        if (!rolagem)
            return recusar(
                'Estabilizar: o roll do teste ainda não chegou ao registro. Tente de novo.',
                {
                    repetir: true,
                }
            );
    }
    const message = game.messages?.get(messageId);
    if (!message || !senderId || pedido.autorId !== senderId)
        return recusar('Estabilizar: o pedido não confere com o autor do card. Nada foi aplicado.');
    if (!flagsConferem(message.flags?.[SYSTEM_ID]?.stabilize, pedido.bruto))
        return recusar('Estabilizar: o card foi alterado depois de criado. Nada foi aplicado.');
    if (pedido.alvoUuid !== data.targetUuid)
        return recusar('Estabilizar: o card não traz o alvo do pedido. Nada foi aplicado.');
    const target = await fromUuid(data.targetUuid);
    if (!target || target.documentName !== 'Actor' || target.type !== 'slayer')
        return recusar('Estabilizar: alvo não encontrado ou não é um Caçador.');
    // Resultado recalculado pelo roll registrado na criação da rolagem, que tem de ser do mesmo autor do card.
    if (!rolagem || rolagem.autorId !== senderId)
        return recusar(
            'Estabilizar: o card não tem o roll do teste de quem pediu. Nada foi aplicado.'
        );
    const total = Number(rolagem.total);
    if (!Number.isFinite(total))
        return recusar('Estabilizar: o card não tem o roll do teste. Nada foi aplicado.');
    const prev = pedido.prev;
    const res = stabilizeResult(rolagem.natural, total, prev);
    if (res.imminent)
        return recusar(
            `${target.name}: 1 natural ao estabilizar leva a 3 Marcas de Morte. Aplique pela ficha (Morte iminente).`
        );
    // O card aplica uma vez por alvo. Recusa (alvo já fora da Beira da Morte, Marcas mudadas) não marca o livro.
    const key = relayLedgerKey(messageId, RELAY_ESTABILIZAR_KIND, target.uuid);
    const repetido = `${target.name}: essa estabilização já foi aplicada. Nada foi aplicado de novo.`;
    if (!reservarAplicacao(aplicacoesEmCurso, key))
        return recusar(`${target.name}: essa estabilização já está sendo aplicada.`);
    let outcome;
    try {
        outcome = await serial(async () => {
            if (
                jaAplicadoNoLivro(
                    readDamageLedger(),
                    messageId,
                    RELAY_ESTABILIZAR_KIND,
                    target.uuid
                )
            )
                return null;
            return applyOnceWithLedger({
                read: readDamageLedger,
                key,
                save: saveLedger,
                apply: () =>
                    applyStabilizeResult(target, {
                        success: res.success,
                        marks: res.marks,
                        prev,
                    }),
                isLive: (id) => Boolean(game.messages?.get(id)),
            });
        });
    } finally {
        aplicacoesEmCurso.delete(key);
    }
    if (!outcome) return recusar(repetido);
    if (!outcome.applied)
        return recusar(
            `Estabilizar: não aplicado (${outcome.reason ?? 'recusado'}). Nada foi aplicado.`
        );
    responder(data, senderId, {
        ok: true,
        message: outcome.message,
    });
}
/** Resposta do Mestre ativo a um pedido deste cliente: avisa, e se a recusa não gastou nada, oferece tentar de novo. */
async function onResult(data, senderId) {
    if (data.userId !== game.user.id || senderId !== activeGmId()) return;
    reenviados.delete(data.messageId);
    const card = game.messages?.get(data.messageId);
    const meu = card?.author?.id === game.user.id;
    if (data.ok) {
        ui.notifications?.info(data.message);
        if (meu) await marcarTentativa(card, false);
        return;
    }
    warn(data.message);
    if (data.repetir && meu) await marcarTentativa(card, true);
}
/** Acrescenta ou tira o "Tentar de novo" do conteúdo do card. Não mexe nas flags (o registro as compara). */
async function marcarTentativa(card, mostrar) {
    const base = String(card.content ?? '').replace(RE_BLOCO, '');
    const content = mostrar ? `${base}${BLOCO_TENTAR}` : base;
    if (content !== card.content)
        await card.update({
            content,
        });
}
/** Reenvia o pedido de um card já rolado. Sem nova rolagem e sem gastar Ação Única: o card guarda os mesmos dados. */
function reenviarPedido(card) {
    if (card.author?.id !== game.user.id) return warn('Só quem rolou o Estabilizar tenta de novo.');
    const alvo = card.flags?.[SYSTEM_ID]?.stabilize?.targetUuid;
    if (!alvo) return warn('Estabilizar: o card não traz o alvo. Role de novo.');
    if (!activeGmId()) return warn('Sem Mestre ativo: o pedido não foi reenviado.');
    if (reenviados.has(card.id)) return;
    reenviados.add(card.id);
    setTimeout(() => reenviados.delete(card.id), PRAZO_REENVIO_MS);
    game.socket.emit(CHANNEL, {
        type: STABILIZE_REQUEST,
        id: foundry.utils.randomID(16),
        messageId: card.id,
        targetUuid: alvo,
    });
    ui.notifications?.info('Pedido de estabilização reenviado ao Mestre.');
}
/** Registra o ouvinte do canal (no ready, como o relay de dano) e o botão "Tentar de novo" dos cards. */
export function registerStabilizeRelay() {
    Hooks.on(
        'renderChatMessageHTML',
        guard(
            (message, html) => {
                html.querySelectorAll?.('[data-nas-stabilize-retry]').forEach((btn) =>
                    btn.addEventListener('click', (ev) => {
                        ev.preventDefault();
                        reenviarPedido(message);
                    })
                );
            },
            {
                app: 'StabilizeRelay',
                action: 'render',
            }
        )
    );
    Hooks.once('ready', () => {
        // O listener devolve a promessa: quem chama (e o teste) espera o relay terminar, sem depender de ticks.
        game.socket.on(CHANNEL, (data, senderId) => {
            if (data?.type === STABILIZE_RESULT)
                return onResult(data, senderId).catch((error) =>
                    reportError(error, {
                        app: 'StabilizeRelay',
                        action: 'resultado',
                    })
                );
            if (data?.type !== STABILIZE_REQUEST) return undefined;
            return onRequest(data, senderId).catch((error) =>
                reportError(error, {
                    app: 'StabilizeRelay',
                    action: 'request',
                })
            );
        });
    });
}
