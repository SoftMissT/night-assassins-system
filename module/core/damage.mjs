/**
 * Damage dialog entries, pure (legacy damage-dialog: one line per source of damage).
 * Entry: { formula, fixed, attrs: ["for", ...], types: ["cortante", ...], label }
 * The whole damage is the sum of the entries; the critical doubles the final total (rollDamage).
 */
import { damageTerm } from './checks.mjs';
import { ticksNext } from './status-ticks.mjs';
/** Damage types of the legacy (constants.TIPOS_DANO). The weapon catalog also writes "concussivo". */
export const DAMAGE_TYPES = Object.freeze({
    cortante: 'Cortante',
    perfurante: 'Perfurante',
    concussao: 'Concussão',
    trovejante: 'Trovejante',
    sonoro: 'Sonoro',
    ferida: 'Ferida',
    sangramento: 'Sangramento',
    envenenamento: 'Envenenamento',
    necrotico: 'Necrótico',
    acido: 'Ácido',
    colapso: 'Colapso',
    congelante: 'Congelante',
    eletrico: 'Elétrico',
    fogo: 'Fogo',
    impacto: 'Impacto',
    mental: 'Mental',
    solar: 'Solar',
    venenoso: 'Venenoso',
});
/** Catalog spelling → dialog key ("concussivo" → "concussao"). */
export const normalizeDamageType = (t) =>
    /^concuss/i.test(String(t))
        ? 'concussao'
        : String(t ?? '')
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase(); // "Ácido" → "acido"
/**
 * Marcas da Regeneração Oni que o diálogo de dano também oferece (Glicínia e Nichirin). Não são tipos de dano: ficam
 * fora de DAMAGE_TYPES (resistências, parser dos testes) e não entram na divisão de Ferida nem nas Resistências.
 * A marca em si é lida por oniHitMarks (core/oni.mjs).
 */
export const MARK_DAMAGE_TYPES = Object.freeze({
    glicinia: 'Glicínia',
    nichirin: 'Nichirin',
});
export const isMarkType = (type) => Object.hasOwn(MARK_DAMAGE_TYPES, normalizeDamageType(type));
/** Tipos normalizados de uma lista, sem as marcas de Regeneração Oni. */
export const damageTypeKeys = (types) =>
    (types ?? [])
        .map(normalizeDamageType)
        .filter((t) => Boolean(t) && !Object.hasOwn(MARK_DAMAGE_TYPES, t));
/**
 * Ferida pura: every type of one damage instance is Ferida (only the PDV maximum drops). Mixed instances
 * (Ferida + another type in one value) keep the common path; an empty list is not Ferida.
 */
export const isWoundOnly = (types) => {
    const keys = damageTypeKeys(types);
    return keys.length > 0 && keys.every((t) => t === 'ferida');
};
/**
 * One hit as components [{ amount, types }] → its two parts (Tipos de Dano, "Dano de Ferida como parte de um golpe"):
 * `common` lowers the current PDV, `wound` lowers the maximum, and no point is in both. A component with Ferida AND
 * another type in one value does not say how much is Ferida: it stays common and `ambiguous` asks for the split.
 * `hasWound` = the hit carries Ferida at all, even with an unknown share (Vida e Morte §9). A part that halving left at
 * 0 carries none.
 */
export function damageBuckets(components) {
    const out = {
        common: 0,
        types: [],
        wound: 0,
        hasWound: false,
        ambiguous: false,
    };
    for (const c of components ?? []) {
        const amount = Math.max(0, Math.trunc(Number(c?.amount) || 0));
        const keys = damageTypeKeys(c?.types);
        if (amount > 0 && keys.includes('ferida')) out.hasWound = true;
        if (isWoundOnly(keys)) {
            out.wound += amount;
            continue;
        }
        if (keys.includes('ferida')) out.ambiguous = true;
        out.common += amount;
        for (const t of keys) if (t !== 'ferida' && !out.types.includes(t)) out.types.push(t);
    }
    return out;
}
/**
 * Formulas of the damage dialog entries. Entries typed only as Ferida are rolled apart (`woundFormula`), so the other
 * entries keep their own types. With Ferida entries alone there is one formula and its type is Ferida.
 */
export function damageFormulas(entries, attributes = {}) {
    const list = entries ?? [];
    const { invalid } = entriesFormula(list, attributes);
    const common = list.filter((e) => !isWoundOnly(e.types));
    const { formula } = entriesFormula(common, attributes);
    const wound = entriesFormula(
        list.filter((e) => isWoundOnly(e.types)),
        attributes
    ).formula;
    // Marcas de Regeneração Oni (Glicínia, Nichirin) valem para o golpe inteiro, também quando a entrada era Ferida + marca.
    const marks = list
        .flatMap((e) => (e.types ?? []).map(normalizeDamageType))
        .filter((t) => Object.hasOwn(MARK_DAMAGE_TYPES, t));
    if (wound && !formula)
        return {
            formula: wound,
            types: [...new Set(['ferida', ...marks])],
            woundFormula: '',
            invalid,
        };
    return {
        formula,
        types: [...new Set([...entriesTypes(common), ...marks])],
        woundFormula: wound,
        invalid,
    };
}
/**
 * Marcas do golpe inteiro: entram em toda parte com dano. A divisão de Ferida pode deixar a marca de fora da parte que
 * sobrou (uma parte comum zerada sai da lista), e a marca tem de continuar valendo para o Oni.
 */
export function carryMarkTypes(parts, types) {
    const marks = [
        ...new Set(
            (types ?? [])
                .map(normalizeDamageType)
                .filter((t) => Object.hasOwn(MARK_DAMAGE_TYPES, t))
        ),
    ];
    if (!marks.length) return parts;
    return parts.map((p) =>
        p.amount > 0
            ? {
                  ...p,
                  types: [...new Set([...(p.types ?? []), ...marks])],
              }
            : p
    );
}
/**
 * Splits a rolled total that already includes its Ferida share: "half" = metade arredondada para cima (Sol), a number =
 * that many points, never above the total (Magma: FOR/FDV). Zero-point parts are left out.
 */
export function splitWound(total, share, types = []) {
    const all = Math.max(0, Math.trunc(Number(total) || 0));
    const asked = share === 'half' ? Math.ceil(all / 2) : Math.trunc(Number(share) || 0);
    const wound = Math.min(all, Math.max(0, asked));
    const common = types.map(normalizeDamageType).filter((t) => t && t !== 'ferida');
    const parts = [
        {
            amount: all - wound,
            types: common,
        },
        {
            amount: wound,
            types: ['ferida'],
        },
    ];
    const kept = parts.filter((p) => p.amount > 0);
    return kept.length ? kept : [parts[0]];
}
/** "Metade" of a hit: the parts add up to floor(total / 2) and the odd point stays out of the permanent Ferida. */
export function halveComponents(components) {
    const list = (components ?? []).map((c) => ({
        amount: Math.max(0, Math.trunc(Number(c.amount) || 0)),
        types: c.types ?? [],
    }));
    const half = new Map();
    let seen = 0;
    for (const c of [...list].sort((x, y) => isWoundOnly(y.types) - isWoundOnly(x.types))) {
        const before = Math.floor(seen / 2);
        seen += c.amount;
        half.set(c, Math.floor(seen / 2) - before);
    }
    return list.map((c) => ({
        amount: half.get(c),
        types: c.types,
    }));
}
/**
 * Components of a chat card button. Cards posted before `data-components` existed (or with a broken value) fall back to
 * the flat amount/types pair, read as one component.
 */
export function cardComponents({ components, amount, types } = {}) {
    try {
        const list = JSON.parse(components);
        if (
            Array.isArray(list) &&
            list.length &&
            list.every((c) => Number.isFinite(c?.amount) && Array.isArray(c.types))
        )
            return list.map((c) => ({
                amount: c.amount,
                types: c.types,
            }));
    } catch {
        // old card: no components attribute
    }
    return [
        {
            amount: Number(amount) || 0,
            types: String(types ?? '')
                .split(',')
                .filter(Boolean),
        },
    ];
}
/** Formula of one entry, or "" when it has nothing (or an unsafe formula). */
export function entryFormula(entry, attributes = {}) {
    const parts = [];
    const raw = String(entry?.formula ?? '').trim();
    if (raw) {
        const term = damageTerm(raw, attributes);
        if (!term) return '';
        parts.push(term);
    }
    const fixed = Math.trunc(Number(entry?.fixed) || 0);
    if (fixed) parts.push(String(fixed));
    for (const a of entry?.attrs ?? []) {
        const v = Math.trunc(Number(attributes[a]) || 0);
        if (v) parts.push(String(v));
    }
    return parts.join(' + ').replace(/\+ -/g, '- ');
}
/** Sum of all entries; `invalid` lists the 1-based entries whose free formula was refused. */
export function entriesFormula(entries, attributes = {}) {
    const invalid = [];
    const parts = [];
    (entries ?? []).forEach((e, i) => {
        const f = entryFormula(e, attributes);
        if (String(e?.formula ?? '').trim() && !damageTerm(e.formula, attributes))
            invalid.push(i + 1);
        else if (f) parts.push(f);
    });
    return {
        formula: parts.join(' + ').replace(/\+ -/g, '- '),
        invalid,
    };
}
/** Union of the damage types of the entries, in order, without repeats. */
export const entriesTypes = (entries) => [
    ...new Set((entries ?? []).flatMap((e) => (e.types ?? []).map(normalizeDamageType))),
];
/**
 * Resistance/Vulnerability by damage type (Tipos de Dano / Tipos de Status): a matched resistance halves the total
 * once (floor, several matched resistances on one hit still divide once), then each matched vulnerability doubles.
 * Trovejante is never reduced (its resistance is ignored; "irredutível") but is still doubled when vulnerable.
 * Sonoro keeps normal resistance: its VIT test is manual, the damage card exposes the CD.
 * Returns { total, note } with a human note for the notifications.
 */
export function applyResistances(
    amount,
    types = [],
    { resistances = [], vulnerabilities = [] } = {}
) {
    const keys = [...new Set((types ?? []).map(normalizeDamageType))];
    const resList = [...new Set((resistances ?? []).map(normalizeDamageType))];
    const vulnList = [...new Set((vulnerabilities ?? []).map(normalizeDamageType))];
    let total = Math.trunc(Number(amount) || 0);
    const notes = [];
    const matchedRes = keys.filter((t) => resList.includes(t));
    if (keys.includes('trovejante')) {
        if (matchedRes.length) notes.push('Trovejante é irredutível');
        // Trovejante: resistências nunca reduzem.
    } else if (matchedRes.length) {
        total = Math.floor(total / 2);
        notes.push(`Resistência: ${matchedRes.map((t) => DAMAGE_TYPES[t] ?? t).join(', ')}`);
    }
    const matchedVuln = keys.filter((t) => vulnList.includes(t));
    if (matchedVuln.length) {
        for (const _ of matchedVuln) total *= 2; // each vulnerability doubles
        notes.push(`Vulnerável: ${matchedVuln.map((t) => DAMAGE_TYPES[t] ?? t).join(', ')}`);
    }
    return {
        total,
        note: notes.join(' · '),
    };
}
/** Empty Redução de Dano fixa (no Forma giving it). */
export const NO_FORM_RD = Object.freeze({
    amount: 0,
    turns: 0,
    types: Object.freeze([]),
    source: '',
});
/**
 * Redução de Dano fixa de uma Forma (Respiração do Magma, Armadura do Rei): takes `amount` off the PHYSICAL common
 * damage of each hit (types in `rd.types`); Ferida is not reduced. It is NOT the Resistência de metade: it runs before
 * `applyResistances`, which is left as it is. Returns the points taken off, never more than the physical damage.
 * `components` = [{ amount, types }] as the damage card gives them.
 */
export function flatReductionCut(components, rd) {
    const amount = Math.max(0, Math.trunc(Number(rd?.amount) || 0));
    if (!amount || !(rd?.turns > 0)) return 0;
    const against = (rd.types ?? []).map(normalizeDamageType);
    const physical = (components ?? []).filter((c) => {
        const keys = (c?.types ?? []).map(normalizeDamageType);
        return !isWoundOnly(keys) && keys.some((t) => against.includes(t));
    });
    const sum = physical.reduce(
        (total, c) => total + Math.max(0, Math.trunc(Number(c.amount) || 0)),
        0
    );
    return Math.min(amount, sum);
}
/** A Forma's Redução de Dano lasts `turns` starts of its owner's turn (the status-ticks rule); at 0 it is gone. */
export function tickFormRd(rd) {
    if (!(rd?.turns > 0))
        return (
            rd ?? {
                ...NO_FORM_RD,
                types: [],
            }
        );
    const [next] = ticksNext([rd]);
    return (
        next ?? {
            ...NO_FORM_RD,
            types: [],
        }
    );
}
