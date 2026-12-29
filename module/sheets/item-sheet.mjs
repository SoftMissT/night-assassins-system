/** Item sheet for `weapon` and `gear` (ItemSheetV2). Rules stay in module/core; this only edits fields. */
import { GEAR_CATEGORIES, RARITIES } from '../data/items.mjs';
import { proficientByLegacyName, profileLabel, weaponProficient } from '../core/weapons.mjs';
import { guardActions } from '../apps/error-log.mjs';
import { FORM_ITEM_LABELS } from '../core/forms-item.mjs';
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;
const ATTR = {
    vit: 'VIT',
    dex: 'DEX',
    for: 'FOR',
    car: 'CAR',
    fdv: 'FDV',
    int: 'INT',
    sab: 'SAB',
};
export class NasItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
    static DEFAULT_OPTIONS = {
        classes: ['nas-sheet', 'nas-item-sheet'],
        actions: guardActions(
            {
                toggleProficient: this._onToggleProficient,
            },
            'NasItemSheet'
        ),
        position: {
            width: 560,
            height: 640,
        },
        window: {
            resizable: true,
        },
        form: {
            submitOnChange: true,
            closeOnSubmit: false,
        },
    };
    static PARTS = {
        body: {
            template: 'systems/night-assassins/templates/item/item-sheet.hbs',
            scrollable: ['.nas-item-body'],
        },
    };
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const item = this.document;
        const sys = item.system;
        const level = item.actor?.system?.level ?? 1;
        // Proficiency is asked only for weapons of a Slayer; the lock shows when the legacy name already grants it.
        const onSlayer = item.type === 'weapon' && item.actor?.type === 'slayer';
        return {
            ...context,
            item,
            system: sys,
            editable: this.isEditable,
            isWeapon: item.type === 'weapon',
            isForm: item.type === 'form',
            isFormData: FORM_ITEM_LABELS[item.type] !== undefined,
            isKekkijutsu: item.type === 'kekkijutsu',
            formTypeLabel: FORM_ITEM_LABELS[item.type] ?? '',
            isSpecial: item.type === 'weapon' && sys.category === 'especial',
            showProficiency: onSlayer,
            proficient: onSlayer && weaponProficient(item.actor.system, item),
            proficientLocked: onSlayer && proficientByLegacyName(item.actor.system, item),
            categories: Object.entries(GEAR_CATEGORIES).map(([id, c]) => ({
                id,
                label: c.label,
                selected: id === sys.category,
            })),
            // Alcance para a regra de Paralisia (Tipos de Status:209-221): '' segue o tipo da arma (weaponIsMelee).
            reachOptions: [
                {
                    id: '',
                    label: 'Automático (pelo tipo)',
                    selected: !sys.reach,
                },
                {
                    id: 'corpo',
                    label: 'Corpo a corpo',
                    selected: sys.reach === 'corpo',
                },
                {
                    id: 'alcance',
                    label: 'Alcance',
                    selected: sys.reach === 'alcance',
                },
            ],
            rarities: Object.entries(RARITIES).map(([id, label]) => ({
                id,
                label,
                selected: id === sys.rarity,
            })),
            profiles:
                item.type === 'weapon'
                    ? sys.profiles.map((p, i) => ({
                          index: i,
                          name: p.name,
                          damage: profileLabel(sys, p, level),
                          range: p.range,
                          crit: Math.min(20, p.crit ?? sys.crit),
                          attacks: p.attacks,
                          selected: i === sys.profileIndex,
                      }))
                    : [],
            hitAttrs:
                item.type === 'weapon' ? sys.hitAttrs.map((k) => ATTR[k] ?? k).join(' ou ') : '',
            descriptionHTML: await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                sys.description ?? '',
                {
                    relativeTo: item,
                }
            ),
        };
    }
    /** Button, not a form field: the sheet submits on change and would write the absent flag as false. */
    static async _onToggleProficient() {
        const item = this.document;
        const actor = item.actor;
        if (!this.isEditable || item.type !== 'weapon' || actor?.type !== 'slayer') return;
        if (proficientByLegacyName(actor.system, item)) return;
        await item.update({
            'system.proficient': !weaponProficient(actor.system, item),
        });
    }
}
