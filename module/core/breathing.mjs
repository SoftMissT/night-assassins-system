/**
 * Breathing Forms, pure. Data: module/catalogs/breathings.json, maintained by hand as system data (no generator;
 * names from the rule files). A Form is usable when its required Breathing level ≤ the character's.
 */
import CATALOG from '../catalogs/breathings.json' with { type: 'json' };
import { ATTRIBUTE_IDS } from './progression.mjs';
import { isPassiveForm } from './passives.mjs';

export const BREATHINGS = Object.freeze(CATALOG.breathings);
export const FORMS = Object.freeze(CATALOG.forms);

const norm = (t) =>
    String(t ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();

/** "Respiração da Água" / "Água" / "agua" → catalog entry or null. */
export function findBreathing(text) {
    const t = norm(text).replace(/^respiracao\s+(da|do|das|dos|de)\s+/, '');
    return (
        BREATHINGS.find(
            (b) => b.key === t.replace(/[^a-z0-9]+/g, '_') || norm(b.name) === norm(text)
        ) ?? null
    );
}

/** Catalog breathing or the actor's custom one when the stored name matches. */
export function resolveBreathing(text, custom) {
    const name = String(custom?.name ?? '').trim();
    if (name && norm(name) === norm(text) && Array.isArray(custom.forms) && custom.forms.length) {
        return {
            key: 'custom',
            name,
            description: String(custom.description ?? ''),
            forms: custom.forms,
            formsCatalogued: true,
            custom: true,
        };
    }
    return findBreathing(text);
}

/** Action packages offered to custom Forms; mirrors the options used by the catalog. */
export const BREATHING_ACTION_OPTIONS = Object.freeze([
    { id: 'unica', label: 'Ação Única', mode: 'one', keys: ['unica'] },
    { id: 'ataque', label: 'Ação de Ataque', mode: 'one', keys: ['ataque'] },
    { id: 'especial', label: 'Ação Especial', mode: 'one', keys: ['especial'] },
    { id: 'movimento', label: 'Ação de Movimento', mode: 'one', keys: ['movimento'] },
    { id: 'completa', label: 'Ação Completa', mode: 'one', keys: ['completa'] },
    { id: 'reacao', label: 'Reação', mode: 'one', keys: ['reacao'] },
    { id: 'livre', label: 'Ação Livre', mode: 'one', keys: ['livre'] },
    {
        id: 'ataque_ou_especial',
        label: 'Ataque ou Especial',
        mode: 'or',
        keys: ['ataque', 'especial'],
    },
    {
        id: 'ataque_especial',
        label: 'Ataque + Especial',
        mode: 'and',
        keys: ['ataque', 'especial'],
    },
    { id: 'unica_ataque', label: 'Única + Ataque', mode: 'and', keys: ['unica', 'ataque'] },
    {
        id: 'especial_completa',
        label: 'Especial + Completa',
        mode: 'and',
        keys: ['especial', 'completa'],
    },
    { id: 'ataque_reacao', label: 'Ataque / Reação', mode: 'or', keys: ['ataque', 'reacao'] },
    { id: 'passiva', label: 'Passiva', mode: 'one', keys: ['passiva'] },
]);

const slug = (text) =>
    String(text ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || 'forma';

/**
 * Validates and normalizes a homebrew Breathing from the creator. No balance
 * judgment: it only guarantees the shape the sheet and combat pipeline expect.
 */
export function normalizeCustomBreathing(data) {
    const errors = [];
    const name = String(data?.name ?? '').trim();
    if (!name) errors.push('Dê um nome à Respiração.');
    const rawForms = Array.isArray(data?.forms) ? data.forms : [];
    if (!rawForms.length) errors.push('Adicione pelo menos uma Forma.');
    const seen = new Set();
    const forms = rawForms.map((raw, index) => {
        const formName = String(raw?.name ?? '').trim();
        if (!formName) errors.push(`Forma ${index + 1}: dê um nome.`);
        if (formName && seen.has(formName.toLowerCase()))
            errors.push(`Forma ${index + 1}: nome repetido.`);
        if (formName) seen.add(formName.toLowerCase());
        const required = Math.max(1, Math.min(10, Number(raw?.requiredBreathingLevel) || 1));
        const action =
            BREATHING_ACTION_OPTIONS.find((a) => a.id === raw?.actionId) ??
            BREATHING_ACTION_OPTIONS[0];
        const baseDamageType = String(raw?.baseDamageType ?? '').trim();
        const levels = (Array.isArray(raw?.levels) ? raw.levels : [])
            .map((level) => ({
                level: Number(level?.level) || 0,
                cost: Math.max(0, Number(level?.cost) || 0),
                damage: String(level?.damage ?? '').trim(),
                effect: String(level?.effect ?? '').trim(),
                status: String(level?.status ?? '').trim(),
                buff: String(level?.buff ?? '').trim(),
            }))
            .filter(
                (level) =>
                    level.level >= 1 &&
                    level.level <= 10 &&
                    (level.cost > 0 || level.damage || level.effect || level.status || level.buff)
            )
            .sort((a, b) => a.level - b.level);
        if (!levels.length) errors.push(`Forma ${index + 1}: preencha pelo menos um nível.`);
        if (levels.some((level) => level.level < required)) {
            errors.push(`Forma ${index + 1}: há nível abaixo do mínimo ${required}.`);
        }
        const damageTypes = baseDamageType
            ? baseDamageType
                  .split(',')
                  .map((type) => type.trim())
                  .filter(Boolean)
            : [];
        return {
            id: `custom_${index + 1}_${slug(formName)}`,
            name: formName,
            nameJp: String(raw?.nameJp ?? '').trim(),
            requiredBreathingLevel: required,
            action: { label: action.label, mode: action.mode, keys: [...action.keys] },
            actionId: action.id,
            baseDamageType,
            description: String(raw?.description ?? '').trim(),
            requirement: String(raw?.requirement ?? '').trim(),
            levels: levels.map((level) => ({ ...level, damageTypes })),
        };
    });
    if (errors.length) return { ok: false, errors, value: null };
    return {
        ok: true,
        errors: [],
        value: {
            name,
            description: String(data?.description ?? '').trim(),
            forms,
        },
    };
}

/**
 * Forms of a breathing for the character's Breathing level. Breathing level N gives access to every level
 * 1..N the Form defines, and the player may use any of them (legacy pipeline only refuses level > breathLevel).
 * `available` lists those levels (Forms may skip levels, e.g. agua_05 starts at 2); `entry` is the highest one.
 */
export function formsFor(source, breathingLevel) {
    const list = Array.isArray(source?.forms)
        ? source.forms
        : (FORMS[typeof source === 'string' ? source : source?.key] ?? []);
    return list.map((f) => {
        const unlocked = f.requiredBreathingLevel <= breathingLevel;
        const available = unlocked
            ? f.levels.filter((l) => l.level <= breathingLevel).sort((a, b) => a.level - b.level)
            : [];
        // Passives are always on (module/core/passives.mjs): listed apart, never "Usar".
        return {
            ...f,
            passive: isPassiveForm(f),
            unlocked: available.length > 0,
            available,
            entry: available.at(-1) ?? null,
        };
    });
}

/** The entry of `level` if the character may use it (defined by the Form and ≤ Breathing level), else null. */
export function formLevel(form, level, breathingLevel) {
    const n = Number(level);
    if (
        !form ||
        !Number.isInteger(n) ||
        n > breathingLevel ||
        form.requiredBreathingLevel > breathingLevel
    )
        return null;
    return form.levels.find((l) => l.level === n) ?? null;
}

/**
 * Damage of a Form level, with its Ferida component apart (Tipos de Dano, "Dano de Ferida como parte de um golpe").
 * The catalog field `wound` names the component: "half" = metade do total, arredondada para cima (Sol); "@for"/"@fdv" =
 * those points inside the total (Magma); dice = the leading term of `damage`, rolled on its own (Pedra: "2d4" of
 * "2d4 + FOR"). `wound` goes to `splitWound`; `woundFormula` is a second roll. Pure-Ferida levels have no `wound` field.
 */
/** Catalog damage text with alternatives ("12d20 + 4 * @for | 12d20 + 4 * @dex"): the player picks one. */
export const damageChoices = (text) =>
    String(text ?? '')
        .split('|')
        .map((part) => part.trim())
        .filter(Boolean);

export function formDamage(level, attributes) {
    const formula = damageFormula(level?.damage, attributes);
    const share = level?.wound;
    if (!share || !formula) return { formula, wound: null, woundFormula: '' };
    if (share === 'half') return { formula, wound: 'half', woundFormula: '' };
    const part = damageFormula(share, attributes);
    if (!/d/i.test(part)) return { formula, wound: Number(part) || 0, woundFormula: '' };
    return {
        formula: damageFormula(level.damage.replace(share, ''), attributes),
        wound: null,
        woundFormula: part,
    };
}

/**
 * Turns a catalog damage text into a Roll formula with the attribute values in place.
 * "INT + 2d6" → "3 + 2d6"; "2 × INT + 4d6" → "2 * 3 + 4d6". Returns "" when there is no dice/number.
 */
export function damageFormula(text, attributes) {
    let f = String(text ?? '').replace(/×|x(?=\s*@?[A-Za-z])/g, '*');
    // The legacy catalog uses CSB refs ("2d6 + @int"); the rule files use "INT". Accept both.
    for (const id of ATTRIBUTE_IDS)
        f = f.replace(new RegExp(`@?\\b${id}\\b`, 'gi'), String(Number(attributes?.[id]) || 0));
    f = f
        .replace(/[^0-9d+\-*()\s]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^\+\s*/, ''); // "+2" = flat bonus damage
    return /\d/.test(f) && /^[0-9d+\-*()\s]+$/i.test(f) ? f : '';
}

/** Readable damage text for the sheet: "2d6 + @int" → "2d6 + INT". */
export function damageLabel(text) {
    return String(text ?? '').replace(
        new RegExp(`@(${ATTRIBUTE_IDS.join('|')})\\b`, 'gi'),
        (_, id) => id.toUpperCase()
    );
}

/** Pick the action(s) a Form consumes given which actions are still free. Returns keys to spend, or null if not possible. */
export function actionsToSpend(action, used) {
    const keys = action?.keys ?? [];
    if (!keys.length || keys.includes('passiva') || keys.includes('livre')) return [];
    if (action.mode === 'and') return keys.every((k) => !used[k]) ? keys : null;
    const free = keys.find((k) => !used[k]);
    return free ? [free] : null;
}
