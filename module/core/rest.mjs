/**
 * Rest rules, pure (Mecanica de Descanso.md): Campo (2h), Completo (8h) and Recuperação Profunda (24h+).
 * Deltas only; rolls, status toggles and chat cards live in module/apps/combat-actions.mjs.
 */
export const REST_TYPES = Object.freeze(['campo', 'completo', 'profunda']);
/** Statuses removed by each rest (B.1). Fratura is NOT in the list: it needs the Profunda treatment roll (B.2). */
export const REST_STATUSES = Object.freeze({
    campo: [
        'amedrontado',
        'desequilibrado',
        'desorientado',
        'distraido',
        'empurrado',
        'surdez_parcial',
        'cegueira_parcial',
    ],
    completo: [
        'amedrontado',
        'desequilibrado',
        'desorientado',
        'distraido',
        'empurrado',
        'surdez_parcial',
        'cegueira_parcial',
        'sangramento',
        'hemorragia',
        'envenenado',
        'em_chamas',
        'hipotermia',
        'confuso',
        'fadiga_corporal',
        'fadiga_espiritual',
        'fadiga_mental', // Tipos de Status: saem no Sono Completo
    ],
    profunda: [
        'amedrontado',
        'desequilibrado',
        'desorientado',
        'distraido',
        'empurrado',
        'surdez_parcial',
        'cegueira_parcial',
        'sangramento',
        'hemorragia',
        'envenenado',
        'em_chamas',
        'hipotermia',
        'confuso',
        'fadiga_corporal',
        'fadiga_espiritual',
        'fadiga_mental', // Tipos de Status: saem no Sono Completo
    ],
});
/** Tick effects dropped when the full rests remove their status (Corroído is not on the B.1 list). */
export const REST_TICK_IDS = Object.freeze([
    'sangramento',
    'hemorragia',
    'envenenado',
    'em_chamas',
]);
/** PDV recovered by the Field rest: 1d4 × VIT; VIT ≤ 0 recovers the bare 1d4. */
export function fieldRestPdv(roll, vit) {
    const r = Math.max(0, Math.trunc(Number(roll) || 0));
    const v = Math.max(0, Math.trunc(Number(vit) || 0));
    return v > 0 ? r * v : r;
}
/** PDR recovered by the Field rest: half the maximum, rounded down. */
export function fieldRestPdr(max) {
    return Math.floor(Math.max(0, Number(max) || 0) / 2);
}
const clamp = (v, max) =>
    max === null || max === undefined
        ? Math.max(0, v)
        : Math.min(Math.max(0, v), Math.max(0, Number(max) || 0));
/**
 * Field rest ceiling (Descanso e Dano Necrótico: "Descanso de Campo: não cura Dano Necrótico"). `death.necrotic`
 * counts PDV lost to Necrótico and is not part of the maximum (max = base + bônus − Ferida), so the Field rest stops
 * at max − necrotic and never lowers the current PDV. Null maximum (ficha não criada) = no ceiling.
 */
export function fieldRestCeiling(pdv, pdvMax, necrotic = 0) {
    if (pdvMax === null || pdvMax === undefined) return null;
    const max = Math.max(0, Number(pdvMax) || 0);
    const held = Math.max(0, Math.trunc(Number(necrotic) || 0));
    return Math.max(Math.min(Math.max(0, Number(pdv) || 0), max), max - held);
}
/**
 * Deltas of one rest. `fieldRoll` is the already-rolled 1d4 (only Campo reads it); `arcFatigue` keeps Profunda
 * exhaustion at −4 instead of zeroing (Mestre's arc-wear option, B.5).
 * Returns { pdv, pdr, folego, exhaustion, necrotic, ticks, statuses, type }; Campo adds `necroticHeld`, the PDV the
 * 1d4 × VIT would have recovered but Necrótico keeps out.
 */
export function restEffects(
    type,
    {
        pdv = 0,
        pdvMax = null,
        pdr = 0,
        pdrMax = null,
        folego = 0,
        folegoMax = null,
        vit = 0,
        exhaustion = 0,
        necrotic = 0,
        ticks = [],
        fieldRoll = 0,
        arcFatigue = false,
        // PDR extra do sono (Respiração de Concentração Total: Cabaça Média L202 e Estágio 3 L290). Só Sono Militar lê.
        sonoPdr = 0,
    } = {}
) {
    if (type === 'campo') {
        const healed = clamp(pdv + fieldRestPdv(fieldRoll, vit), pdvMax);
        const ceiling = fieldRestCeiling(pdv, pdvMax, necrotic);
        const next = ceiling === null ? healed : Math.min(healed, ceiling);
        return {
            type,
            pdv: next,
            necroticHeld: healed - next,
            pdr: clamp(
                pdr + fieldRestPdr(pdrMax) + Math.max(0, Math.trunc(Number(sonoPdr) || 0)),
                pdrMax
            ),
            folego: folegoMax === null ? folego : folegoMax,
            exhaustion,
            necrotic,
            ticks,
            statuses: REST_STATUSES.campo,
        };
    }
    if (type !== 'completo' && type !== 'profunda') return null;
    const ex =
        type === 'profunda'
            ? arcFatigue
                ? Math.max(0, exhaustion - 4)
                : 0
            : Math.max(0, exhaustion - 2);
    return {
        type,
        pdv: pdvMax === null ? pdv : pdvMax,
        pdr: pdrMax === null ? pdr : pdrMax,
        folego: folegoMax === null ? folego : folegoMax,
        exhaustion: ex,
        necrotic: 0, // Completo/Profunda tratam o Dano Necrótico (destrava a cura)
        ticks: (ticks ?? []).filter((t) => !REST_TICK_IDS.includes(t.id)),
        statuses: REST_STATUSES[type],
    };
}
/**
 * Fratura treatment (B.2, Profunda only): 1d20 + VIT/SAB vs CD 14. Natural 20 and success remove the status;
 * natural 1 worsens (the Mestre applies the consequence); failure keeps it.
 */
export function fractureResult(natural, total, cd = 14) {
    const n = Math.trunc(Number(natural) || 0);
    if (n === 20)
        return {
            remove: true,
            text: 'remove completamente',
        };
    if (n === 1)
        return {
            remove: false,
            worsen: true,
            text: 'piora: o Mestre aplica a consequência',
        };
    if (Number(total) >= Number(cd))
        return {
            remove: true,
            text: 'em recuperação: a Fratura sai',
        };
    return {
        remove: false,
        text: 'falhou: a Fratura continua',
    };
}
