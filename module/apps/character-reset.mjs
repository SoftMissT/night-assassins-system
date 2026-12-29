/**
 * Resetar ficha (Slayer e Oni): volta ao estado de pré-criação com duas confirmações. A primeira mostra o resumo do que
 * sai; a segunda pede o nome do personagem digitado. Regra pura em core/character-reset.mjs.
 */
import {
    effectIdsToReset,
    itemIdsToReset,
    resetSummary,
    resetSystemUpdate,
} from '../core/character-reset.mjs';
import { escapeHtml } from '../core/journal-data.mjs';
import { chatNotice, nasDialog, nasConfirm } from './rolls.mjs';
const { DialogV2 } = foundry.applications.api;
/** Chaves do `system` que ficam no reset: o texto livre do Oni (anotações). Diário e inventário ficam fora do ator. */
const KEEP_SLAYER = Object.freeze([]);
const KEEP_ONI = Object.freeze(['notes']);
/** Escolhas que o reset zera, para o resumo do primeiro diálogo (em linguagem de mesa). */
const RESET_LINES = Object.freeze({
    slayer: [
        'Nível (volta a 0: pré-criação) e Criação',
        'Origem, Dom, Metal, Classe, Respiração e Respiração secundária',
        'Atributos de criação, ganhos de nível e escolhas dos níveis 4, 11, 14 e 20',
        'Bônus fixos, bônus temporários e ajustes do Mestre',
        'PDV, PDR e Fôlego atuais; estados, turnos, lembretes e usos de habilidade',
        'Pacto, Marca, Alma, Mundo Transparente, Moeda de Honra e dinheiro da mesa',
    ],
    oni: [
        'Nível (volta a 1) e Origem, Especialização e reserva de atributos',
        'Atributos, PDV rolado por nível e bônus manuais',
        'Kekkijutsu, Metamorfose, Ferida, Exaustão, estados e habilidades usadas',
    ],
});
const KEEP_LINES = Object.freeze({
    slayer: 'Nome, retrato, armas e equipamento do inventário, e o Diário.',
    oni: 'Nome, retrato, anotações e o Diário.',
});
/** Estado inicial do esquema do `system` (o mesmo de um ator recém-criado). */
function initialSystem(actor) {
    return foundry.utils.deepClone(actor.system.schema.getInitialValue());
}
/** Campos do `system` que são ObjectField (sem campos internos): o reset precisa remover as chaves antigas. */
function objectFieldKeys(actor) {
    const fields = actor.system.schema.fields;
    return Object.keys(fields).filter(
        (key) => fields[key] instanceof foundry.data.fields.ObjectField
    );
}
/** Primeiro diálogo: resumo do que sai. Devolve true se o usuário confirmar. */
async function confirmSummary(actor, kind, items, effectCount) {
    const summary = resetSummary(items);
    const itemList = summary.itemLines.length
        ? `<ul class="nas-events">${summary.itemLines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`
        : '<p class="nas-muted">Nenhum Item de Forma ou de Respiração.</p>';
    const effectLine = `<p><strong>Estados ativos que serão apagados (${effectCount}).</strong></p>`;
    return nasConfirm(
        nasDialog({
            window: {
                title: `Resetar ficha: ${actor.name}`,
                icon: 'fa-solid fa-rotate-left',
            },
            classes: ['nas-sheet', 'nas-levelup'],
            content: `<div class="nas-levelup-body">
      <p><strong>Volta ao estado de pré-criação. Sai:</strong></p>
      <ul class="nas-events">${RESET_LINES[kind].map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
      <p><strong>Itens que serão apagados (${summary.total}):</strong></p>${itemList}
      ${effectLine}
      <p><strong>Fica:</strong> ${escapeHtml(KEEP_LINES[kind])}</p>
      <p class="nas-muted">Não tem volta pelo sistema: a ficha só é recuperada refazendo a criação.</p>
    </div>`,
            yes: {
                label: 'Continuar',
                icon: 'fa-solid fa-triangle-exclamation',
            },
            no: {
                label: 'Cancelar',
                icon: 'fa-solid fa-xmark',
            },
            rejectClose: false,
        })
    );
}
/** Segundo diálogo: o nome do personagem, digitado. Devolve true só se bater exatamente (sem espaços nas pontas). */
async function confirmName(actor) {
    const typed = await DialogV2.wait(
        nasDialog({
            window: {
                title: 'Confirmar reset',
                icon: 'fa-solid fa-keyboard',
            },
            classes: ['nas-sheet', 'nas-levelup'],
            content: `<div class="nas-levelup-body">
      <p>Para confirmar, digite o nome exato do personagem: <strong>${escapeHtml(actor.name)}</strong></p>
      <label class="nas-dialog-field">Nome<input type="text" name="confirmName" autocomplete="off"></label>
    </div>`,
            buttons: [
                {
                    action: 'reset',
                    label: 'Resetar ficha',
                    icon: 'fa-solid fa-rotate-left',
                    callback: (event, button) =>
                        String(button.form.elements.confirmName.value ?? ''),
                },
                {
                    action: 'cancel',
                    label: 'Cancelar',
                    icon: 'fa-solid fa-xmark',
                },
            ],
            rejectClose: false,
        })
    );
    return typeof typed === 'string' && typed.trim() === actor.name.trim();
}
/**
 * Reset da ficha. `kind` é 'slayer' ou 'oni'. Só dono ou GM (o chamador confere `isEditable`; aqui confere `isOwner`).
 * Apaga os Itens de Forma, passivas e Kekkijutsu, e grava o estado inicial do `system` menos as chaves que ficam.
 */
export async function resetCharacter(actor, kind) {
    if (!actor.isOwner)
        return ui.notifications.error('Só o dono da ficha ou o Mestre pode resetar a ficha.');
    const items = actor.items.contents;
    if (!(await confirmSummary(actor, kind, items, actor.effects.contents.length))) return;
    if (!(await confirmName(actor))) {
        return ui.notifications.warn('Nome não confere. Nada foi resetado.');
    }
    const ids = itemIdsToReset(items);
    if (ids.length) await actor.deleteEmbeddedDocuments('Item', ids);
    const effectIds = effectIdsToReset(actor.effects.contents);
    if (effectIds.length) await actor.deleteEmbeddedDocuments('ActiveEffect', effectIds);
    const keep = kind === 'oni' ? KEEP_ONI : KEEP_SLAYER;
    const current = actor.toObject().system;
    await actor.update(
        resetSystemUpdate(initialSystem(actor), keep, {
            current,
            objectKeys: objectFieldKeys(actor),
            // v14: remoção de chave de ObjectField pelo operador (o "-=chave" está obsoleto e sai na v16).
            apagar: () => new foundry.data.operators.ForcedDeletion(),
        })
    );
    await chatNotice(
        actor,
        `<div class="nas-chat-card nas-chat-card--creation"><h3>${escapeHtml(actor.name)} · ficha resetada</h3>
      <p>Estado de pré-criação. ${ids.length} Item(ns) de Forma, passiva ou Kekkijutsu e ${effectIds.length} estado(s) apagado(s). ${escapeHtml(KEEP_LINES[kind])}</p></div>`
    );
}
