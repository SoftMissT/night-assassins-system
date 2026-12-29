/** Add/edit/remove dialogs for the Variações. Validation lives in sheets/dual-breathing-ui.mjs. */
import {
    allowedTypes,
    baseFormGroups,
    removeVariation,
    saveVariation,
    toDraft,
    variationFormHtml,
} from '../sheets/dual-breathing-ui.mjs';
import { nasDialog, nasConfirm } from './rolls.mjs';
const { DialogV2 } = foundry.applications.api;
const t = (key) => game.i18n.localize(key);
/** Plain source data with the derived values the validation reads. Re-read after every dialog. */
const snapshot = (actor) => ({
    ...actor.system.toObject(),
    derived: actor.system.derived,
});

function readForm(form) {
    const f = form.elements;
    const text = (name) => f.namedItem(name)?.value ?? '';
    return {
        name: text('name'),
        type: text('type'),
        base: text('base'),
        traits: [...form.querySelectorAll('[name="traits"]:checked')].map((x) => x.value),
        action: text('action'),
        targetArea: text('targetArea'),
        extraCost: text('extraCost'),
        effect: text('effect'),
        limitation: text('limitation'),
        description: text('description'),
        approved: f.namedItem('approved')?.checked === true,
    };
}
/** Creates (`id` null) or edits a Variação. A refused draft reopens with what was typed. */
export async function editVariation(actor, id = null) {
    let system = snapshot(actor);
    const stored = id ? system.variations.find((v) => v.id === id) : null;
    if (id && !stored) return;
    const types = allowedTypes(system.variations, system.derived.variationSlots, stored?.type);
    if (!types.length) return ui.notifications.warn(t('NA.Dual.Error.vaga'));
    let draft = toDraft(stored ?? {}, types[0]);
    for (;;) {
        const result = await DialogV2.wait(
            nasDialog({
                window: {
                    title: t(id ? 'NA.Dual.EditTitle' : 'NA.Dual.AddTitle'),
                    icon: 'fa-solid fa-code-branch',
                },
                classes: ['nas-sheet', 'nas-levelup'],
                position: {
                    width: 620,
                },
                content: variationFormHtml(draft, {
                    types,
                    groups: baseFormGroups(system),
                    isGM: game.user.isGM,
                    t,
                }),
                buttons: [
                    {
                        action: 'save',
                        label: t('NA.Dual.Save'),
                        icon: 'fa-solid fa-check',
                        default: true,
                        callback: (event, button) => readForm(button.form),
                    },
                    {
                        action: 'cancel',
                        label: t('NA.Dual.Cancel'),
                        icon: 'fa-solid fa-xmark',
                        callback: () => false,
                    },
                ],
                rejectClose: false,
            })
        );
        if (!result || typeof result !== 'object') return;
        draft = result;
        system = snapshot(actor);
        const saved = saveVariation(system, draft, {
            id,
            isGM: game.user.isGM,
            random: () => foundry.utils.randomID(8),
        });
        if (saved.ok)
            return actor.update({
                'system.variations': saved.variations,
            });
        ui.notifications.warn(saved.errors.map(t).join(' '));
    }
}
export async function deleteVariation(actor, id) {
    const name = actor.system.variations.find((v) => v.id === id)?.name;
    if (name === undefined) return;
    const safe = name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const ok = await nasConfirm({
        window: {
            title: t('NA.Dual.RemoveTitle'),
        },
        content: `<p>${t('NA.Dual.RemoveText')} <strong>${safe}</strong></p>`,
        rejectClose: false,
    });
    if (!ok) return;
    await actor.update({
        'system.variations': removeVariation(actor.system.toObject().variations, id),
    });
}
