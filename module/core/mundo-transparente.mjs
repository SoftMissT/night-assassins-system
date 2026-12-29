/**
 * Mundo Transparente v3.1 — pure rules (no Foundry globals).
 * Source: plans/docs-sistema/08 - Progressão/Mundo Transparente v3.1.md
 */
import { normalizeDamageType } from './damage.mjs';
export const MUNDO_TRANSPARENTE_EVOLVE_CD = 20;
export const CORTE_ANTECIPADO_COST = 2;
export const DEFESA_PERFEITA_MARGIN = 3;
export const ELIGIBLE_PHYSICAL_TYPES = Object.freeze(['cortante', 'perfurante', 'concussao']);
export const MUNDO_TRANSPARENTE_GRADES = Object.freeze({
    1: Object.freeze({
        grade: 1,
        roman: 'I',
        name: 'Despertar',
        minLevel: 7,
        combatBonus: 1,
        situationalBonus: 2,
        critThreshold: null,
        pontoVital: false,
        advantage: false,
        defesaPerfeita: false,
        corteAntecipado: false,
    }),
    2: Object.freeze({
        grade: 2,
        roman: 'II',
        name: 'Transparência Clara',
        minLevel: 12,
        combatBonus: 2,
        situationalBonus: 2,
        critThreshold: 19,
        pontoVital: true,
        advantage: false,
        defesaPerfeita: false,
        corteAntecipado: false,
    }),
    3: Object.freeze({
        grade: 3,
        roman: 'III',
        name: 'Transparência Absoluta',
        minLevel: 17,
        combatBonus: 3,
        situationalBonus: 2,
        critThreshold: 19,
        pontoVital: true,
        advantage: true,
        defesaPerfeita: true,
        corteAntecipado: true,
    }),
});
/** Minimum Slayer level to awaken/evolve to `grade` (0 for 0). */
export function mundoTransparenteMinLevel(grade) {
    return MUNDO_TRANSPARENTE_GRADES[Number(grade)]?.minLevel ?? 0;
}
/**
 * Despertar (Grau I): level >= 7, at least 5 permanent points in INT, SAB or FDV,
 * and GM acknowledgement of a decisive moment.
 */
export function canAwakenMundoTransparente({
    level = 0,
    attributes = {},
    gmAcknowledged = false,
    awakened = false,
} = {}) {
    if (awakened) return false;
    if (Number(level) < 7) return false;
    if (!gmAcknowledged) return false;
    const best = Math.max(
        Number(attributes?.int) || 0,
        Number(attributes?.sab) || 0,
        Number(attributes?.fdv) || 0
    );
    return best >= 5;
}
/**
 * Evolve from Grau I -> II (level 12) or II -> III (level 17).
 * Requires prior grade mastered, level requirement, and GM acknowledgement (followed by FDV CD 20 check).
 */
export function canEvolveMundoTransparente({
    awakened = false,
    currentGrade = 0,
    level = 0,
    gmAcknowledged = false,
} = {}) {
    const cur = Math.trunc(Number(currentGrade) || 0);
    if (!awakened || cur < 1 || cur >= 3) return false;
    const next = cur + 1;
    return Boolean(gmAcknowledged) && Number(level) >= mundoTransparenteMinLevel(next);
}
/**
 * Passive bonus to Acerto, Esquiva and Bloqueio against perceptible creatures (+1 / +2 / +3).
 * Never added to generic attribute tests. Drops to 0 when unconscious or unable to perceive.
 */
export function mundoTransparenteBonus({ awakened = false, grade = 0, perceptible = true } = {}) {
    if (!awakened || !perceptible) return 0;
    const g = Math.trunc(Number(grade) || 0);
    return MUNDO_TRANSPARENTE_GRADES[g]?.combatBonus ?? 0;
}
/**
 * Situational +2 (Grau I+) or Vantagem (Grau III: Antecipação Instintiva / Domínio Corporal).
 * Rule: if the +2 situational bonus would also apply to the same test, use ONLY Vantagem (never stack +2).
 */
export function mundoTransparenteSituational({
    awakened = false,
    grade = 0,
    perceptible = true,
    advantageApplies = false,
} = {}) {
    const g = Math.trunc(Number(grade) || 0);
    if (!awakened || !perceptible || g < 1)
        return {
            bonus: 0,
            advantage: false,
        };
    if (g >= 3 && advantageApplies)
        return {
            bonus: 0,
            advantage: true,
        };
    return {
        bonus: 2,
        advantage: false,
    };
}
/**
 * Crítico Anatômico (Grau II+): direct physical attacks crit on 19-20 natural.
 * Uses the best margin between sources (never stacks reductions) and never applies to defenses.
 */
export function mundoTransparenteCritThreshold(
    baseThreshold = 20,
    { awakened = false, grade = 0, perceptible = true, isDefense = false } = {}
) {
    const base = Math.min(20, Math.max(1, Math.trunc(Number(baseThreshold) || 20)));
    if (!awakened || !perceptible || isDefense) return base;
    const g = Math.trunc(Number(grade) || 0);
    const mt = MUNDO_TRANSPARENTE_GRADES[g]?.critThreshold;
    return mt ? Math.min(base, mt) : base;
}
/** Filter damage types to eligible direct physical types (cortante, perfurante, concussao). */
export function eligiblePhysicalTypes(types = []) {
    const out = [];
    for (const t of types ?? []) {
        const norm = normalizeDamageType(t);
        if (ELIGIBLE_PHYSICAL_TYPES.includes(norm) && !out.includes(norm)) out.push(norm);
    }
    return out;
}
/**
 * Ponto Vital (Grau II+): once per own turn, on a hit from an Attack Action with an eligible
 * direct physical damage type, adds +1d6 of that type (before crit multiplier).
 */
export function canUsePontoVital({
    awakened = false,
    grade = 0,
    used = false,
    isAttackAction = true,
    perceptible = true,
    types = [],
} = {}) {
    if (!awakened || !perceptible || used || !isAttackAction) return false;
    if (Math.trunc(Number(grade) || 0) < 2) return false;
    return eligiblePhysicalTypes(types).length > 0;
}
/**
 * Defesa Perfeita (Grau III): Esquiva or Bloqueio beats the attacker's total by at least 3 points.
 */
export function isDefesaPerfeita({
    awakened = false,
    grade = 0,
    defenseTotal = 0,
    attackTotal = 0,
    perceptible = true,
} = {}) {
    if (!awakened || !perceptible || Math.trunc(Number(grade) || 0) < 3) return false;
    return Number(defenseTotal) - Number(attackTotal) >= DEFESA_PERFEITA_MARGIN;
}
/**
 * Corte Antecipado (Grau III): after a Defesa Perfeita, once per combat, spend 2 PDR + Reaction
 * for a Standard Attack (+1d6 eligible physical on hit).
 */
export function canUseCorteAntecipado({
    awakened = false,
    grade = 0,
    used = false,
    pdr = 0,
    hasReaction = true,
    proficient = true,
    downed = false,
    perceptible = true,
} = {}) {
    if (!awakened || !perceptible || used || downed || !hasReaction || !proficient) return false;
    if (Math.trunc(Number(grade) || 0) < 3) return false;
    return Number(pdr) >= CORTE_ANTECIPADO_COST;
}
