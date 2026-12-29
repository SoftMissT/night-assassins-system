/**
 * Usuário de Duas Respirações on the Slayer sheet: view model, Variação drafts and validation.
 * No Foundry globals here, so tests/dual-breathing-sheet.test.mjs runs it in Node.
 * Rules live in core/dual-breathing.mjs; texts are lang keys (NA.Dual.*).
 */
import { formsFor, isOutOfPatch, patchBreathingsFor } from '../core/breathing.mjs';
import { CLASS_IDS } from '../core/classes.mjs';
import {
    COMPATIBLE,
    INCOMPATIBLE,
    SECONDARY_MILESTONES,
    UNDEFINED_COMPAT,
    breathingId,
    extraCost,
    pairCompatibility,
    validateSecondary,
} from '../core/dual-breathing.mjs';
export const VARIATION_TYPES = Object.freeze(['menor', 'derivada', 'composta']);
export const VARIATION_TRAITS = Object.freeze([
    'elemento',
    'forma',
    'movimento',
    'condicao',
    'defesa',
    'ritmo',
]);
/** Traits each type may combine. A Composta by "Execução condicional" records none of these. */
const TRAIT_LIMIT = Object.freeze({
    menor: 1,
    derivada: 2,
    composta: 1,
});
/** Traits the rule leaves out of a type (Classes.md §5). */
const TRAIT_EXCLUDED = Object.freeze({
    menor: ['defesa'],
    derivada: [],
    composta: ['elemento', 'ritmo'],
});
const SIDES = Object.freeze(['primaria', 'secundaria']);
const TEXT_FIELDS = Object.freeze([
    'name',
    'action',
    'targetArea',
    'effect',
    'limitation',
    'description',
]);
const COMPAT_KEYS = Object.freeze({
    [COMPATIBLE]: 'NA.Dual.Compat.compativel',
    [INCOMPATIBLE]: 'NA.Dual.Compat.incompativel',
    [UNDEFINED_COMPAT]: 'NA.Dual.Compat.pendente',
});
const compatKey = (compat) => COMPAT_KEYS[compat] ?? COMPAT_KEYS[UNDEFINED_COMPAT];
const typeKey = (type) => `NA.Dual.Type.${type}`;
const traitKey = (trait) => `NA.Dual.Trait.${trait}`;
const sideKey = (side) => `NA.Dual.Side.${side}`;
const errorKey = (code) => `NA.Dual.Error.${code}`;
const escapeHtml = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Primária and Secundária of an actor's system data: the resolved Breathing, or the stored text. */
const primaryRef = (system) => system.derived.breathing ?? system.breathing ?? '';
const secondaryRef = (system) =>
    system.derived.secondaryBreathing ?? system.secondaryBreathing ?? '';
const refName = (ref) => (typeof ref === 'string' ? ref : (ref?.name ?? ''));
/**
 * Options of a Breathing select: catalog, the character's own one and whatever is stored.
 * The stored value is always listed, so saving another field of the form never erases it.
 */
export function breathingOptions({ stored = '', custom = null, exclude = '' } = {}) {
    const ownName = custom?.forms?.length ? String(custom.name ?? '').trim() : '';
    // Escolha nova: só o patch atual. A Respiração já guardada entra pela regra abaixo, mesmo fora do patch.
    const list = patchBreathingsFor(refName(stored)).map((b) => ({
        name: b.name,
        own: false,
    }));
    for (const name of [ownName, refName(stored)]) {
        if (!name) continue;
        const known = list.find((o) => breathingId(o.name) === breathingId(name));
        if (!known)
            list.push({
                name,
                own: name === ownName,
            });
        else if (name === ownName)
            Object.assign(known, {
                name,
                own: true,
            });
    }
    const current = breathingId(stored);
    const excluded = breathingId(exclude);
    return list.map((o) => ({
        ...o,
        selected: !!current && breathingId(o.name) === current,
        disabled: !!excluded && breathingId(o.name) === excluded && breathingId(o.name) !== current,
    }));
}
/**
 * Update that drops the approvals of a pair once one of its Breathings changes: what the Mestre
 * approved was that pair. Empty when nothing changed.
 */
export function pairResetUpdate(system, previous, next) {
    if (breathingId(previous) === breathingId(next)) return {};
    return {
        'system.breathingPair': {
            compat: UNDEFINED_COMPAT,
            compatNote: '',
            approved: false,
        },
        'system.variations': (system.variations ?? []).map((v) => ({
            ...v,
            traits: [...(v.traits ?? [])],
            approved: false,
        })),
    };
}
/** Update for a new Secundária (`name` may be empty), or the lang keys of why it was refused. */
export function secondaryUpdate(system, name) {
    const next = String(name ?? '').trim();
    if (next) {
        const { errors } = validateSecondary({
            primary: primaryRef(system),
            secondary: next,
            classId: system.classId,
        });
        if (errors.length)
            return {
                ok: false,
                errors: errors.map(errorKey),
                update: null,
            };
    }
    return {
        ok: true,
        errors: [],
        update: {
            'system.secondaryBreathing': next,
            ...pairResetUpdate(system, secondaryRef(system), next),
        },
    };
}
/** Per type: registered, allowed and free. Entries over the limit are kept and flagged. */
export function slotUsage(variations = [], slots = {}) {
    return VARIATION_TYPES.map((type) => {
        const used = variations.filter((v) => v.type === type).length;
        const total = slots[type] ?? 0;
        return {
            type,
            label: typeKey(type),
            used,
            total,
            free: Math.max(0, total - used),
            over: used > total,
        };
    });
}
/** Types offered by the dialog: those with a free slot, plus the current type of the entry in edition. */
export function allowedTypes(variations, slots, currentType = null) {
    return slotUsage(variations, slots)
        .filter((s) => s.free > 0 || s.type === currentType)
        .map((s) => s.type);
}
/** Techniques a Variação can start from: unlocked active Forms of each Breathing, by its own level. */
export function baseFormGroups(system) {
    const d = system.derived;
    return [
        {
            side: 'primaria',
            source: d.breathing,
            level: d.breathingLevel,
        },
        {
            side: 'secundaria',
            source: d.secondaryBreathing,
            level: d.secondaryLevel,
        },
    ].map(({ side, source, level }) => ({
        side,
        label: sideKey(side),
        name: refName(source),
        forms: source
            ? formsFor(source, level)
                  .filter((f) => f.unlocked && !f.passive)
                  .map((f) => ({
                      id: f.id,
                      name: f.name,
                  }))
            : [],
    }));
}
/** Extra cost of a Variação over its base technique. A Composta depends on two techniques: `formula`. */
export function variationCost(variation, compat) {
    if (variation.type === 'composta')
        return {
            formula: true,
            pdr: 0,
            pdv: 0,
            pending: compat === UNDEFINED_COMPAT,
        };
    const cost = extraCost(
        {
            kind: 'variacao',
            type: variation.type,
        },
        compat
    );
    return {
        ...cost,
        pdr: cost.pdr + (Number(variation.extraCost) || 0),
        formula: false,
    };
}
/** Id not used by any registered Variação. */
export function newVariationId(
    variations = [],
    random = () => Math.random().toString(36).slice(2, 10)
) {
    const taken = new Set(variations.map((v) => v.id));
    for (let i = 0; ; i++) {
        const id = `var-${random()}${i ? `-${i}` : ''}`;
        if (!taken.has(id)) return id;
    }
}
/** Draft of a new Variação, or a copy of a stored one, in the shape the dialog reads. */
export function toDraft(variation = {}, type = 'menor') {
    return {
        ...Object.fromEntries(TEXT_FIELDS.map((key) => [key, String(variation[key] ?? '')])),
        type: variation.type ?? type,
        base: variation.baseFormId ? `${variation.baseBreathing}:${variation.baseFormId}` : '',
        traits: [...(variation.traits ?? [])],
        extraCost: Number(variation.extraCost) || 0,
        approved: variation.approved === true,
    };
}
/** `primaria:<formId>` → side and Form. Form ids may contain ":". */
function parseBase(base) {
    const [side, ...rest] = String(base ?? '').split(':');
    const formId = rest.join(':');
    return SIDES.includes(side) && formId
        ? {
              side,
              formId,
          }
        : null;
}
/**
 * Validates a draft and returns the WHOLE new `system.variations` array (Foundry replaces arrays;
 * updating by index would corrupt it). `id` null creates. Only the Mestre approves: an edit by the
 * player sends the Variação back to approval.
 */
export function saveVariation(system, draft, { id = null, isGM = false, random } = {}) {
    const variations = system.variations ?? [];
    const previous = id ? variations.find((v) => v.id === id) : null;
    const errors = [];
    if (id && !previous)
        return {
            ok: false,
            errors: [errorKey('removida')],
            variations: null,
        };
    const text = Object.fromEntries(
        TEXT_FIELDS.map((key) => [key, String(draft[key] ?? '').trim()])
    );
    const type = VARIATION_TYPES.includes(draft.type) ? draft.type : null;
    if (!text.name) errors.push('nome');
    if (!type) errors.push('tipo');
    else if (
        !allowedTypes(variations, system.derived.variationSlots, previous?.type).includes(type)
    )
        errors.push('vaga');
    const base = parseBase(draft.base);
    const unlocked =
        !!base &&
        baseFormGroups(system).some(
            (g) => g.side === base.side && g.forms.some((f) => f.id === base.formId)
        );
    const kept =
        !!base && previous?.baseBreathing === base.side && previous?.baseFormId === base.formId;
    if (!unlocked && !kept) errors.push('base');
    if (!refName(secondaryRef(system))) errors.push('secundaria-ausente');
    const traits = [...new Set(draft.traits ?? [])].filter((t) => VARIATION_TRAITS.includes(t));
    if (type) {
        if (type !== 'composta' && !traits.length) errors.push('traco');
        if (traits.length > TRAIT_LIMIT[type]) errors.push(`limite-${type}`);
        if (traits.some((t) => TRAIT_EXCLUDED[type].includes(t))) errors.push(`traco-${type}`);
    }
    if (!text.limitation) errors.push(type === 'composta' ? 'preco' : 'limitacao');
    if (errors.length)
        return {
            ok: false,
            errors: errors.map(errorKey),
            variations: null,
        };
    const entry = {
        ...text,
        id: previous?.id ?? newVariationId(variations, random),
        type,
        baseBreathing: base.side,
        baseFormId: base.formId,
        influenceBreathing: base.side === 'primaria' ? 'secundaria' : 'primaria',
        traits,
        extraCost: Math.max(0, Math.trunc(Number(draft.extraCost) || 0)),
        approved: isGM && draft.approved === true,
        learnedAtRank: previous?.learnedAtRank || system.derived.classRank || '',
    };
    return {
        ok: true,
        errors: [],
        variations: previous
            ? variations.map((v) => (v === previous ? entry : v))
            : [...variations, entry],
    };
}
/** The whole array without `id`. */
export const removeVariation = (variations = [], id) => variations.filter((v) => v.id !== id);
/** View model of the panel, or null when the class is another one. */
export function dualBreathingContext(system, { editable = false, isGM = false } = {}) {
    if (system.classId !== CLASS_IDS.duasRespiracoes) return null;
    const d = system.derived;
    const primary = primaryRef(system);
    const secondary = secondaryRef(system);
    const pair = d.breathingPair;
    const unlocked = d.secondaryLevel > 0;
    const hasSecondary = !!refName(secondary);
    const variations = system.variations ?? [];
    const groups = baseFormGroups(system);
    const check = validateSecondary({
        primary,
        secondary,
        classId: system.classId,
        approved: system.breathingPair.approved,
        override: system.breathingPair.compat,
    });
    const table = pairCompatibility(primary, secondary);
    const next = SECONDARY_MILESTONES.find((m) => m.secondaryLevel > d.secondaryLevel) ?? null;
    const slots = slotUsage(variations, d.variationSlots);
    return {
        editable,
        gmEditable: editable && isGM,
        canChoose: editable && unlocked,
        unlocked,
        hasSecondary,
        name: refName(secondary),
        level: d.secondaryLevel,
        nextLevel: next,
        options: breathingOptions({
            stored: secondary,
            custom: system.customSecondaryBreathing,
            exclude: primary,
        }),
        // Secundária guardada fora do patch atual: segue valendo, só avisa.
        secondaryOutOfPatch: hasSecondary && isOutOfPatch(refName(secondary)),
        errors: hasSecondary ? check.errors.map(errorKey) : [],
        warnings: hasSecondary ? check.warnings.map((code) => `NA.Dual.Warning.${code}`) : [],
        compat: {
            label: compatKey(pair.compat),
            table: compatKey(table.compat),
            fromGM: pair.source === 'mestre',
            pending: pair.pending,
            note: system.breathingPair.compatNote,
            approved: system.breathingPair.approved,
            choices: [UNDEFINED_COMPAT, COMPATIBLE, INCOMPATIBLE].map((id) => ({
                id,
                label: id ? compatKey(id) : 'NA.Dual.Override.none',
                selected: id === system.breathingPair.compat,
            })),
        },
        cost: {
            pdr: pair.cost.pdr,
            pdv: pair.cost.pdv,
            pending: pair.pending,
        },
        slots,
        overLimit: slots.some((s) => s.over),
        canAdd: editable && unlocked && hasSecondary && check.ok && slots.some((s) => s.free > 0),
        noFreeSlot: !slots.some((s) => s.free > 0),
        variations: variations.map((v) => {
            const group = groups.find((g) => g.side === v.baseBreathing);
            const form = group?.forms.find((f) => f.id === v.baseFormId);
            return {
                ...v,
                typeLabel: typeKey(v.type),
                baseSide: sideKey(v.baseBreathing),
                influenceSide: sideKey(v.influenceBreathing),
                baseName: form?.name ?? v.baseFormId,
                baseMissing: !form,
                traitLabels: (v.traits ?? []).map(traitKey),
                cost: variationCost(v, pair.compat),
            };
        }),
    };
}
/** Body of the add/edit dialog. `t` translates lang keys; every stored text is escaped. */
export function variationFormHtml(draft, { types, groups, isGM = false, t }) {
    const text = (key) => escapeHtml(t(key));
    const option = (value, label, selected) =>
        `<option value="${escapeHtml(value)}"${selected ? ' selected' : ''}>${label}</option>`;
    const field = (name, label, max = 200) =>
        `<label>${text(label)}<input type="text" name="${name}" maxlength="${max}" value="${escapeHtml(draft[name])}"></label>`;
    const area = (name, label) =>
        `<label class="nas-dual-wide">${text(label)}<textarea name="${name}" rows="2">${escapeHtml(draft[name])}</textarea></label>`;
    const known = groups.some((g) => g.forms.some((f) => `${g.side}:${f.id}` === draft.base));
    // A stored technique that is locked or gone stays selected: opening the dialog must not swap it.
    const missing =
        draft.base && !known
            ? option(
                  draft.base,
                  `${escapeHtml(draft.base.split(':').slice(1).join(':'))} (${text('NA.Dual.BaseMissing')})`,
                  true
              )
            : '';
    const bases = groups
        .filter((g) => g.forms.length)
        .map(
            (g) =>
                `<optgroup label="${text(g.label)}: ${escapeHtml(g.name)}">${g.forms
                    .map((f) =>
                        option(
                            `${g.side}:${f.id}`,
                            escapeHtml(f.name),
                            `${g.side}:${f.id}` === draft.base
                        )
                    )
                    .join('')}</optgroup>`
        )
        .join('');
    return `<div class="nas-dual-form">
      <div class="nas-fields">
        ${field('name', 'NA.Dual.Field.name', 80)}
        <label>${text('NA.Dual.Field.type')}<select name="type">${types.map((x) => option(x, text(typeKey(x)), x === draft.type)).join('')}</select></label>
        <label class="nas-dual-wide">${text('NA.Dual.Field.base')}<select name="base"><option value="">—</option>${missing}${bases}</select></label>
      </div>
      <p class="nas-muted nas-note">${text('NA.Dual.InfluenceHint')}</p>
      <fieldset class="nas-dual-traits"><legend>${text('NA.Dual.Field.traits')}</legend>
        ${VARIATION_TRAITS.map((x) => `<label class="nas-check"><input type="checkbox" name="traits" value="${x}"${draft.traits.includes(x) ? ' checked' : ''}> ${text(traitKey(x))}</label>`).join('')}
      </fieldset>
      <p class="nas-muted nas-note">${text('NA.Dual.TraitHint')}</p>
      <div class="nas-fields">
        ${field('action', 'NA.Dual.Field.action')}
        ${field('targetArea', 'NA.Dual.Field.targetArea')}
        <label class="nas-dual-wide">${text('NA.Dual.Field.extraCost')}<input type="number" name="extraCost" min="0" step="1" value="${Number(draft.extraCost) || 0}"></label>
        ${area('effect', 'NA.Dual.Field.effect')}
        ${area('limitation', 'NA.Dual.Field.limitation')}
        ${area('description', 'NA.Dual.Field.description')}
      </div>
      ${isGM ? `<label class="nas-check"><input type="checkbox" name="approved"${draft.approved ? ' checked' : ''}> ${text('NA.Dual.Field.approved')}</label>` : `<p class="nas-muted nas-note">${text('NA.Dual.PlayerApproval')}</p>`}
    </div>`;
}
