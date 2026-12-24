/**
 * Stage abilities (levels 15-20) — pure rules only. The Foundry layer (apps/combat-actions.mjs)
 * reads/writes documents and chat; this module decides eligibility, costs and labels.
 * Source: CÂNONE EVOLUTIVO v0.4, "Grande Mestre", "Santo Marcial" and "Transcendente".
 */

export const STAGE_ABILITY_LEVELS = Object.freeze({
    corpoTemperado: 15,
    intencaoMarcial: 16,
    iluminacaoMarcial: 17,
    campoMarcial: 18,
    unidadeCorpoAlma: 19,
    formaAbsoluta: 20,
});

export const ABILITY_COSTS = Object.freeze({
    intencaoMarcial: 3,
    campoMarcial: 6,
    unidadeCorpoAlma: 4,
    formaAbsoluta: 8,
});

export const ILLUMINATION_MASTERIES = Object.freeze({
    precisao: {
        label: 'Precisão',
        effect: '+2 em uma única rolagem própria de Acerto, Defesa ou resistência expressamente exigida pela técnica/manobra.',
    },
    economia: {
        label: 'Economia',
        effect: 'Reduz em até 2 o custo de PDR da técnica/manobra; se o custo original for positivo, não fica abaixo de 1.',
    },
    fluidez: {
        label: 'Fluidez',
        effect: '+3 m em um movimento que já faça parte da técnica/manobra, sem ignorar terreno ou restrições.',
    },
});

export const FIELD_ASPECTS = Object.freeze({
    pressao: {
        label: 'Pressão',
        effect: '+2 em uma rolagem de Acerto do usuário ou de um aliado dentro do Campo.',
    },
    protecao: {
        label: 'Proteção',
        effect: '+2 em uma rolagem de Esquiva ou Bloqueio do usuário ou de um aliado dentro do Campo.',
    },
    estabilidade: {
        label: 'Estabilidade',
        effect: '+2 em um teste de resistência a deslocamento forçado, medo ou controle mental do usuário ou de um aliado dentro do Campo.',
    },
});

export const ABSOLUTE_FORMS = Object.freeze({
    ruptura: {
        label: 'Ruptura',
        effect: 'Ataque básico com arma proficiente ou Técnica de Respiração ofensiva: +4d12 de dano do tipo original, após os multiplicadores de crítico.',
    },
    bastiao: {
        label: 'Bastião',
        effect: 'Reação: reduz em 4d12 uma instância de dano redutível no usuário ou em um aliado visível a até 3 m (mínimo 0).',
    },
    convergencia: {
        label: 'Convergência',
        effect: 'Ação Especial: até dois aliados conscientes a até 6 m recebem +3 em uma única rolagem própria de Ataque, Defesa ou resistência.',
    },
});

const FORBIDDEN_REROLL = /\b(morte|maldi|exaust|possess|pacto)\b/i;

/** Tests that cannot be rerolled by Intenção/Unidade (death, curse, exhaustion, possession, Pacto). */
export function isForbiddenReroll(label = '') {
    return FORBIDDEN_REROLL.test(String(label ?? ''));
}

/** Intenção Marcial: FDV test, 3 PDR, 1/combat, not natural 1, not a forbidden test. */
export function canUseIntencao({ level, used, pdr, attrId, natural, label } = {}) {
    return (
        Number(level) >= STAGE_ABILITY_LEVELS.intencaoMarcial &&
        !used &&
        Number(pdr) >= ABILITY_COSTS.intencaoMarcial &&
        attrId === 'fdv' &&
        natural !== 1 &&
        !isForbiddenReroll(label)
    );
}

/** Unidade de Corpo e Alma: failed by 1-3, 4 PDR, 1/combat, not natural 1, not a forbidden test. */
export function canUseUnidade({ level, used, pdr, cd, total, natural, label } = {}) {
    const diff = Number(cd) - Number(total);
    return (
        Number(level) >= STAGE_ABILITY_LEVELS.unidadeCorpoAlma &&
        !used &&
        Number(pdr) >= ABILITY_COSTS.unidadeCorpoAlma &&
        Number(cd) > 0 &&
        diff >= 1 &&
        diff <= 3 &&
        natural !== 1 &&
        !isForbiddenReroll(label)
    );
}

export function canUseCampo({ level, used, pdr } = {}) {
    return (
        Number(level) >= STAGE_ABILITY_LEVELS.campoMarcial &&
        !used &&
        Number(pdr) >= ABILITY_COSTS.campoMarcial
    );
}

export function canUseFormaAbsoluta({ level, used, pdr } = {}) {
    return (
        Number(level) >= STAGE_ABILITY_LEVELS.formaAbsoluta &&
        !used &&
        Number(pdr) >= ABILITY_COSTS.formaAbsoluta
    );
}

/** Economia reduces the PDR cost by 2, never below 1 when the original cost was positive. */
export function illuminationCost(base, mastery) {
    const cost = Math.max(0, Math.trunc(Number(base) || 0));
    if (mastery !== 'economia' || cost <= 0) return cost;
    return Math.max(1, cost - 2);
}

/** Which stage abilities are available at a level (for the sheet). */
export function stageAbilities(level) {
    const n = Number(level) || 0;
    return {
        corpoTemperado: n >= STAGE_ABILITY_LEVELS.corpoTemperado,
        intencaoMarcial: n >= STAGE_ABILITY_LEVELS.intencaoMarcial,
        iluminacaoMarcial: n >= STAGE_ABILITY_LEVELS.iluminacaoMarcial,
        campoMarcial: n >= STAGE_ABILITY_LEVELS.campoMarcial,
        unidadeCorpoAlma: n >= STAGE_ABILITY_LEVELS.unidadeCorpoAlma,
        formaAbsoluta: n >= STAGE_ABILITY_LEVELS.formaAbsoluta,
    };
}
