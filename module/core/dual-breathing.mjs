/**
 * Usuário de Duas Respirações, pure rules. Source: `01 - Regras Base/Classes.md`, section 5.
 * Covers the Secondary Breathing, pair compatibility, extra costs and the per-turn limit.
 */
import { CLASS_IDS, unlockedRanks } from './classes.mjs';
import { LEVELS } from './levels.mjs';
export const COMPATIBLE = 'compativel';
export const INCOMPATIBLE = 'incompativel';
/** Pair the Mestre has not classified yet; also the "no override" value. */
export const UNDEFINED_COMPAT = '';
export const COMPAT_LABELS = Object.freeze({
    [COMPATIBLE]: 'Compatível',
    [INCOMPATIBLE]: 'Incompatível',
    [UNDEFINED_COMPAT]: 'A definir pelo Mestre',
});
const COMPAT_COSTS = Object.freeze({
    [COMPATIBLE]: Object.freeze({
        pdr: 1,
        pdv: 0,
    }),
    [INCOMPATIBLE]: Object.freeze({
        pdr: 2,
        pdv: 2,
    }),
    [UNDEFINED_COMPAT]: Object.freeze({
        pdr: 0,
        pdv: 0,
    }),
});
/** Pairs confirmed by the operator. Every other pair is classified by the Mestre. */
const KNOWN_PAIRS = Object.freeze([
    Object.freeze({
        pair: Object.freeze(['metal', 'sangue']),
        compat: COMPATIBLE,
    }),
    Object.freeze({
        pair: Object.freeze(['chamas', 'neve']),
        compat: INCOMPATIBLE,
    }),
]);
/** Extra PDR of a Técnica Derivada, on top of compatibility. */
export const DERIVED_EXTRA_PDR = 1;
/** Secondary techniques + Variations allowed per turn. */
export const BASE_TURN_LIMIT = 1;
/** Classes.md grants Secondary level 1 at character level 2; the catalog has no milestone for it. */
const SECONDARY_FIRST = Object.freeze({
    secondaryLevel: 1,
    level: 2,
});
const SECONDARY_PREFIX = 'breathing:secondary-';
/** [{ secondaryLevel, level }]: character level required by each Secondary level. */
export const SECONDARY_MILESTONES = Object.freeze(
    [
        SECONDARY_FIRST,
        ...Object.entries(LEVELS).flatMap(([level, data]) =>
            (data.events ?? [])
                .filter((event) => event.id.startsWith(SECONDARY_PREFIX))
                .map((event) =>
                    Object.freeze({
                        secondaryLevel: Number(event.id.slice(SECONDARY_PREFIX.length)),
                        level: Number(level),
                    })
                )
        ),
    ].sort((a, b) => a.level - b.level)
);
/**
 * Comparable id of a Breathing given as a key, a name or a resolved `{ key, name }`.
 * Every homebrew Breathing resolves to the key "custom", so those are identified by name.
 */
export function breathingId(ref) {
    const text =
        typeof ref === 'object' && ref !== null
            ? ref.key && ref.key !== 'custom'
                ? ref.key
                : ref.name
            : ref;
    return String(text ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()
        .replace(/^respiracao\s+d[aeo]s?\s+/, '');
}
/**
 * Validates the choice of the Secondary.
 * `errors` make the pair invalid; `warnings` are decisions still pending with the Mestre.
 */
export function validateSecondary({
    primary,
    secondary,
    classId,
    approved = false,
    override,
} = {}) {
    const first = breathingId(primary);
    const second = breathingId(secondary);
    const errors = [];
    if (classId !== CLASS_IDS.duasRespiracoes) errors.push('classe');
    if (!first) errors.push('primaria-ausente');
    if (!second) errors.push('secundaria-ausente');
    if (first && first === second) errors.push('mesma-respiracao');
    const warnings = [];
    if (!approved) warnings.push('aprovacao-mestre');
    if (!errors.length && pairCompatibility(primary, secondary, override).pending)
        warnings.push('compatibilidade');
    return {
        ok: errors.length === 0,
        errors,
        warnings,
    };
}
/**
 * Compatibility of a pair, in any order: Mestre override, then known pairs, then undefined.
 * `source` is "mestre", "tabela" or "indefinida".
 */
export function pairCompatibility(primary, secondary, override = UNDEFINED_COMPAT) {
    if (override === COMPATIBLE || override === INCOMPATIBLE) {
        return {
            compat: override,
            source: 'mestre',
            pending: false,
        };
    }
    const ids = [breathingId(primary), breathingId(secondary)];
    const known = KNOWN_PAIRS.find(
        ({ pair }) => ids[0] !== ids[1] && ids.every((id) => pair.includes(id))
    );
    if (known)
        return {
            compat: known.compat,
            source: 'tabela',
            pending: false,
        };
    return {
        compat: UNDEFINED_COMPAT,
        source: 'indefinida',
        pending: true,
    };
}
/** Compatibility cost. An unclassified pair costs 0 and is flagged as `pending`. */
export function compatCost(compat) {
    const known = compat === COMPATIBLE || compat === INCOMPATIBLE;
    return {
        ...COMPAT_COSTS[known ? compat : UNDEFINED_COMPAT],
        pending: !known,
    };
}
/**
 * What is being used: `{ kind: "tecnica", breathing: "primaria" | "secundaria" }` or
 * `{ kind: "variacao", type: "menor" | "derivada" }`. Unknown shapes throw, so they are never free.
 */
function usesSecondary(use) {
    if (use?.kind === 'tecnica' && ['primaria', 'secundaria'].includes(use.breathing)) {
        return use.breathing === 'secundaria';
    }
    if (use?.kind === 'variacao' && ['menor', 'derivada'].includes(use.type)) return true;
    throw new TypeError(`Uso de Duas Respirações inválido: ${JSON.stringify(use)}`);
}
/** Cost added to the base technique. Any Variation pays compatibility once, whatever its base technique. */
export function extraCost(use, compat) {
    if (!usesSecondary(use))
        return {
            pdr: 0,
            pdv: 0,
            pending: false,
        };
    const cost = compatCost(compat);
    if (use.type === 'derivada' && use.kind === 'variacao') cost.pdr += DERIVED_EXTRA_PDR;
    return cost;
}
/** Base cost plus the extra cost. */
export function totalCost(base, use, compat) {
    const extra = extraCost(use, compat);
    return {
        pdr: (base?.pdr ?? 0) + extra.pdr,
        pdv: (base?.pdv ?? 0) + extra.pdv,
        pending: extra.pending,
    };
}
/** Whether the resources pay the cost. The PDV cost can never bring the character to 0. */
export function checkPayment(resources, cost) {
    const errors = [];
    if ((resources?.pdr ?? 0) < cost.pdr) errors.push('pdr-insuficiente');
    if (cost.pdv > 0 && (resources?.pdv ?? 0) <= cost.pdv) errors.push('pdv-insuficiente');
    return {
        ok: errors.length === 0,
        errors,
    };
}
/** Secondary Breathing level 0–4; 0 without the class or below the first milestone. */
export function secondaryBreathingLevel(level, classId) {
    if (classId !== CLASS_IDS.duasRespiracoes) return 0;
    return (
        SECONDARY_MILESTONES.filter((milestone) => level >= milestone.level).at(-1)
            ?.secondaryLevel ?? 0
    );
}
/** How many Variations of each type can be registered (totals, not gains). */
export function variationSlots(level, classId) {
    const ranks = classId === CLASS_IDS.duasRespiracoes ? unlockedRanks(level) : [];
    return {
        menor: ['C', 'B'].filter((rank) => ranks.includes(rank)).length,
        derivada: ranks.includes('A') ? 1 : 0,
        composta: ranks.includes('SS') ? 1 : 0,
    };
}
/** Clean state for the start of a turn. */
export function newTurnState() {
    return {
        uses: 0,
    };
}
/** Whether `use` still fits in this turn. Primary techniques are never limited here. */
export function canUseThisTurn(state, use, limit = BASE_TURN_LIMIT) {
    return !usesSecondary(use) || (state?.uses ?? 0) < limit;
}
/** New state after `use`; the state received is not changed. Throws when the limit is exceeded. */
export function registerUse(state, use, limit = BASE_TURN_LIMIT) {
    if (!canUseThisTurn(state, use, limit))
        throw new RangeError('Limite de Secundária/Variação por turno atingido');
    return {
        uses: (state?.uses ?? 0) + (usesSecondary(use) ? 1 : 0),
    };
}
