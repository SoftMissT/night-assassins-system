import { hasBreathingKey } from '../core/breathing-resources.mjs';
import { ACERTOS_FORJADOS, acertosForjados, FORJADO_LIMITE, novaForja } from '../core/metal-forge.mjs';

// Serializa as confirmações abertas no mesmo cliente. O ator guarda os IDs para sobreviver à reabertura do cartão.
const confirmacoes = new WeakMap();

export function combateDaForja() {
    return game.combat?.started ? game.combat.id ?? '' : '';
}

export function ativacaoForja(combate) {
    return novaForja(combate, foundry.utils.randomID());
}

export function forjaDoGolpe(actor) {
    const forja = actor?.system?.passives?.forjaMetal;
    return forja?.turnos > 0 && forja.combate === combateDaForja() && hasBreathingKey(actor.system.derived, 'metal')
        ? forja.ativacao
        : '';
}

export async function confirmarAcertoForjado(actor, ativacao, id) {
    if (!actor?.isOwner || !ativacao || !id) return;
    const pendente = confirmacoes.get(actor) ?? Promise.resolve();
    const atual = pendente.catch(() => {}).then(async () => {
        if (ativacao !== forjaDoGolpe(actor)) return;
        const acertos = acertosForjados(actor.system.breathingResources);
        const confirmados = actor.system.passives.forjaMetal.confirmados ?? [];
        if (acertos >= FORJADO_LIMITE || confirmados.includes(id)) return;
        await actor.update({
            [`system.breathingResources.${ACERTOS_FORJADOS}`]: acertos + 1,
            'system.passives.forjaMetal.confirmados': [...confirmados, id],
        });
    });
    confirmacoes.set(actor, atual);
    try {
        await atual;
    } finally {
        if (confirmacoes.get(actor) === atual) confirmacoes.delete(actor);
    }
}
