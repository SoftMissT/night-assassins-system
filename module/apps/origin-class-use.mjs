/**
 * Botão Usar das habilidades de Origem, Classe e Dom do Caçador. A regra (custo, rolagem, texto do card) vem de
 * core/origin-class-abilities.mjs; aqui se confere a guarda de morte, debita o PDR, rola o dado e posta o card.
 * Nenhum contador de uso é gravado (os limites ficam no card como lembrete).
 */
import { abilityUsePlan } from '../core/origin-class-abilities.mjs';
import { chatNotice, rollToChat } from './rolls.mjs';
const esc = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
/** Estado do Caçador que as regras usam: PDR gastável e atributos com número (FOR, INT, SAB, FDV). */
export function abilityStats(actor) {
    const d = actor.system.derived ?? {};
    return {
        pdr: Number(actor.system.resources?.pdr?.value) || 0,
        fdv: Number(d.attributes?.fdv) || 0,
        int: Number(d.attributes?.int) || 0,
        sab: Number(d.attributes?.sab) || 0,
        for: Number(d.attributes?.for) || 0,
    };
}
/**
 * Morto e À Beira da Morte não usam habilidade (mesma regra da Intenção Marcial). Retorna o aviso, ou '' se pode usar.
 */
export function deathBlock(actor) {
    const statuses = actor.statuses;
    if (statuses?.has?.('morto')) return 'Morto: habilidade indisponível.';
    if (statuses?.has?.('beira_da_morte')) return 'À Beira da Morte: habilidade indisponível.';
    return '';
}
/**
 * Executa o uso. `key` é "classe:<id>", "<origem>:<nível>" ou "<dom>:<nível>"; `optionId` escolhe a opção (vazio em
 * Classe). Falta de PDR ou guarda de morte só avisam: nada é debitado nem postado.
 */
export async function useOriginClassAbility(actor, key, optionId = '') {
    const blocked = deathBlock(actor);
    if (blocked) {
        ui.notifications.warn(blocked);
        return null;
    }
    const plan = abilityUsePlan(key, optionId, abilityStats(actor));
    if (!plan.ok) {
        ui.notifications.warn(plan.reason);
        return null;
    }
    if (plan.cost) {
        const pdr = actor.system.resources.pdr.value;
        await actor.update({
            'system.resources.pdr.value': pdr - plan.cost,
        });
    }
    const meta = [
        plan.limit ? `Limite: ${plan.limit}` : '',
        plan.cost ? `Custo: ${plan.cost} PDR` : '',
        plan.testCd ? `CD ${plan.testCd}` : '',
    ]
        .filter(Boolean)
        .join(' · ');
    const card =
        `<div class="nas-chat-card"><h3>${esc(plan.title)}</h3><p>${esc(plan.card)}</p>` +
        `<p class="nas-chat-mark">${esc(meta)}</p></div>`;
    if (plan.roll) return rollToChat(plan.roll, actor, card);
    return chatNotice(actor, card);
}
