/** Shared Foundry-side roll helpers: every mechanical roll waits for Dice So Nice before the result is used. */
export const SYSTEM_ID = 'night-assassins';
/** Flag every system chat message so the CSS can theme it (dark/crimson/gold) without touching other messages. */
const nasFlags = () => ({
    [SYSTEM_ID]: {
        styled: true,
    },
});
/**
 * Opções de um DialogV2 do sistema. A classe `nas-dialog` põe a janela na paleta da ficha (vermelho e dourado, Cinzel);
 * as classes que o chamador já passa (ex.: `naj-dialog` do Diário) são mantidas. Uso: DialogV2.wait(nasDialog({...})).
 */
export function nasDialog(opts = {}) {
    return {
        ...opts,
        classes: [...new Set(['nas-dialog', ...(opts.classes ?? [])])],
    };
}
/**
 * Evaluate `formula`, post it to chat and wait for the 3D animation (blueprint invariant).
 * `messageMode` (v14: key of CONFIG.ChatMessage.modes; `rollMode` is deprecated) defaults to the core setting.
 */
export async function rollToChat(
    formula,
    actor,
    flavor,
    { messageMode, registroRolagem = false } = {}
) {
    const roll = await new foundry.dice.Roll(formula).evaluate();
    const message = await roll.toMessage(
        {
            speaker: ChatMessage.implementation.getSpeaker({
                actor,
            }),
            flavor,
            // registroRolagem: o Mestre grava o total desta rolagem na criação (core/damage-registry.mjs).
            flags: registroRolagem
                ? {
                      [SYSTEM_ID]: {
                          styled: true,
                          registroRolagem: true,
                      },
                  }
                : nasFlags(),
        },
        {
            messageMode: messageMode || undefined,
        }
    );
    await game.dice3d?.waitFor3DAnimationByMessageID?.(message?.id);
    // Id da mensagem da rolagem: quem valida um teste depois (Estabilizar pelo Mestre, E5) lê o roll por ela.
    roll.nasMessageId = message?.id ?? null;
    return roll;
}
/**
 * HTML card in chat with the same visibility as the roll it belongs to. `extraFlags` vai dentro do flag do sistema
 * (ex.: os dados do card de dano que o relay lê; ver core/damage-relay.mjs).
 */
export async function postCard(actor, content, messageMode, extraFlags = null) {
    const data = {
        speaker: ChatMessage.implementation.getSpeaker({
            actor,
        }),
        content,
        flags: extraFlags
            ? {
                  [SYSTEM_ID]: {
                      ...nasFlags()[SYSTEM_ID],
                      ...extraFlags,
                  },
              }
            : nasFlags(),
    };
    if (messageMode && messageMode in CONFIG.ChatMessage.modes)
        ChatMessage.implementation.applyMode(data, messageMode);
    return ChatMessage.implementation.create(data);
}
/** <select> with the chat visibility modes (v14 CONFIG.ChatMessage.modes); current = core setting. */
export function messageModeField(name = 'messageMode') {
    const current = game.settings.get('core', 'messageMode');
    const options = Object.entries(CONFIG.ChatMessage.modes)
        .filter(([id]) => id !== 'ic')
        .map(
            ([id, m]) =>
                `<option value="${id}" ${id === current ? 'selected' : ''}>${game.i18n.localize(m.label)}</option>`
        )
        .join('');
    return `<label class="nas-dialog-field">Visibilidade<select name="${name}">${options}</select></label>`;
}
/**
 * Plain chat notice (no roll) for decisions the GM should see.
 * `whisper` (array of user ids) limits the card to those users; omitted = public.
 */
export async function chatNotice(actor, html, { whisper } = {}) {
    const data = {
        speaker: ChatMessage.implementation.getSpeaker({
            actor,
        }),
        content: html,
        flags: nasFlags(),
    };
    if (whisper?.length) data.whisper = whisper;
    return ChatMessage.implementation.create(data);
}
/** True when the current user may pick instead of rolling: GM always; players only if the GM enabled the setting. */
export function canChoose(settingKey) {
    return game.user.isGM || Boolean(game.settings.get(SYSTEM_ID, settingKey));
}
/**
 * Confirmação do sistema com rótulos em português (o padrão do DialogV2 é "Yes"/"No"). Devolve true ou false.
 * O chamador pode passar `yes`/`no` para trocar o texto; sem eles, "Sim" e "Não". Use sempre este helper, não DialogV2.confirm.
 */
export function nasConfirm(opts = {}) {
    const { yes = {}, no = {}, ...rest } = opts;
    return foundry.applications.api.DialogV2.confirm(
        nasDialog({
            ...rest,
            yes: {
                label: 'Sim',
                ...yes,
            },
            no: {
                label: 'Não',
                ...no,
            },
        })
    );
}
