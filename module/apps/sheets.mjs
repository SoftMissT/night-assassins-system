const SYSTEM_ID = 'night-assassins';
const actorTabs = [
    {
        id: 'pericias',
        label: 'NAS.ActorSheet.Pericias',
    },
    {
        id: 'combate',
        label: 'NAS.ActorSheet.Combate',
    },
    {
        id: 'skills',
        label: 'NAS.ActorSheet.Skills',
    },
    {
        id: 'config',
        label: 'NAS.ActorSheet.Config',
    },
];
const actorTypeLabel = (type) => `NAS.Type.${type}`;
export class NightAssassinsActorSheet extends foundry.applications.api.HandlebarsApplicationMixin(
    foundry.applications.sheets.ActorSheetV2
) {
    static DEFAULT_OPTIONS = {
        classes: ['night-assassins', 'actor-sheet'],
        position: {
            width: 760,
            height: 700,
        },
        window: {
            resizable: true,
        },
    };
    static PARTS = {
        form: {
            template: 'systems/night-assassins/templates/actor-sheet.hbs',
        },
    };
    async _prepareContext() {
        const actor = this.document;
        return {
            actor,
            system: actor.system,
            actorType: actor.type,
            actorTypeLabel: actorTypeLabel(actor.type),
            tabs: actorTabs,
            attributes: actor.system.attributes,
            resources: actor.system.resources,
        };
    }
}
export class NightAssassinsItemSheet extends foundry.applications.api.HandlebarsApplicationMixin(
    foundry.applications.sheets.ItemSheetV2
) {
    static DEFAULT_OPTIONS = {
        classes: ['night-assassins', 'item-sheet'],
        position: {
            width: 560,
            height: 560,
        },
        window: {
            resizable: true,
        },
    };
    static PARTS = {
        form: {
            template: 'systems/night-assassins/templates/item-sheet.hbs',
        },
    };
    async _prepareContext() {
        return {
            item: this.document,
            system: this.document.system,
        };
    }
}
export function registerSheets() {
    const { DocumentSheetConfig } = foundry.applications.apps;
    DocumentSheetConfig.registerSheet(
        foundry.documents.Actor,
        SYSTEM_ID,
        NightAssassinsActorSheet,
        {
            types: ['slayer', 'oni', 'oniMinion', 'npc'],
            makeDefault: true,
        }
    );
    DocumentSheetConfig.registerSheet(foundry.documents.Item, SYSTEM_ID, NightAssassinsItemSheet, {
        types: ['weapon', 'specialWeapon', 'breathingForm', 'kekkijutsu'],
        makeDefault: true,
    });
}
