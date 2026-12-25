import { SlayerData } from './data/slayer.mjs';
import { OniData } from './data/oni.mjs';
import { SlayerSheet } from './sheets/slayer-sheet.mjs';
import { OniSheet } from './sheets/oni-sheet.mjs';
import { GearData, WeaponData } from './data/items.mjs';
import { formsDataModels } from './data/forms.mjs';
import { NasItemSheet } from './sheets/item-sheet.mjs';
import { SYSTEM_ID } from './apps/rolls.mjs';
import { installErrorLog } from './apps/error-log.mjs';
import { guard } from './apps/error-log.mjs';
import { registerCombatAutomation } from './apps/combat-actions.mjs';
import { registerJournalHud } from './apps/journal-hud.mjs';
import { STATUSES } from './core/statuses.mjs';
import { INITIATIVE_FORMULA } from './core/combat.mjs';
import { weaponCreateSource } from './core/weapons.mjs';
/** World settings (GM-only): which creation steps players may choose instead of rolling. */
const GM_PERMISSIONS = Object.freeze({
    allowChooseOrigin: {
        name: 'Jogadores podem escolher a Origem',
        hint: 'Desligado: o jogador rola 1d12 (2 chances) ou pergunta ao Mestre dentro da criação. O Mestre sempre pode escolher.',
    },
    allowChooseGift: {
        name: 'Jogadores podem escolher o Dom do Sangue',
        hint: 'Desligado: o Dom é rolado (2d100 ou 3d100, fica o maior) ou o jogador pergunta ao Mestre dentro da criação.',
    },
    allowEarlyClass: {
        name: 'Exceção de mesa: Classe no nível 1',
        hint: 'Libera Usuário de Duas Respirações e Companheiro de Oni na criação. Regra base: Classe no nível 4.',
    },
});
Hooks.once('init', () => {
    installErrorLog();
    CONFIG.Actor.dataModels.slayer = SlayerData;
    CONFIG.Actor.dataModels.oni = OniData;
    CONFIG.Item.dataModels.weapon = WeaponData;
    CONFIG.Item.dataModels.gear = GearData;
    Object.assign(CONFIG.Item.dataModels, formsDataModels(foundry.data.fields, foundry.abstract.TypeDataModel));
    // Night Assassins conditions (Tipos de Status) replace the core list; they appear on the token HUD too.
    CONFIG.statusEffects = STATUSES.map(({ id, name, img }) => ({
        id,
        name,
        img,
    }));
    // Initiative: 1d20 + total DEX + initiative channel. Table proposal (the rules do not define the formula).
    CONFIG.Combat.initiative = {
        formula: INITIATIVE_FORMULA,
        decimals: 2,
    };
    for (const [key, data] of Object.entries(GM_PERMISSIONS)) {
        game.settings.register(SYSTEM_ID, key, {
            ...data,
            scope: 'world',
            config: true,
            type: Boolean,
            default: false,
        });
    }
    foundry.applications.apps.DocumentSheetConfig.registerSheet(
        foundry.documents.Actor,
        game.system.id,
        SlayerSheet,
        {
            types: ['slayer'],
            makeDefault: true,
            label: 'Night Assassins | Slayer',
        }
    );
    foundry.applications.apps.DocumentSheetConfig.registerSheet(
        foundry.documents.Actor,
        game.system.id,
        OniSheet,
        {
            types: ['oni'],
            makeDefault: true,
            label: 'Night Assassins | Oni',
        }
    );
    foundry.applications.apps.DocumentSheetConfig.registerSheet(
        foundry.documents.Item,
        game.system.id,
        NasItemSheet,
        {
            types: ['weapon', 'gear', 'form', 'breathing-passive', 'form-combo'],
            makeDefault: true,
            label: 'Night Assassins | Item',
        }
    );
    // Shared by the Slayer and Oni sheets: {{> nas-attribute-strip}}
    foundry.applications.handlebars.loadTemplates({
        'nas-attribute-strip': `systems/${game.system.id}/templates/actor/parts/attribute-strip.hbs`,
        'nas-dual-breathing': `systems/${game.system.id}/templates/actor/parts/dual-breathing.hbs`,
    });
    registerCombatAutomation();
    registerJournalHud();
});
// A Slayer is a player character: its token is linked to the actor, so damage, Fôlego and actions land on the sheet.
Hooks.on('preCreateActor', guard((actor, data) => {
    if (actor.type === 'slayer' && data.prototypeToken?.actorLink === undefined) {
        actor.updateSource({
            'prototypeToken.actorLink': true,
        });
    }
}, { app: 'hook:preCreateActor' }));
// Weapon created on a Slayer with no explicit proficiency (catalog add, compendium drop) starts not proficient.
Hooks.on('preCreateItem', guard((item) => {
    const patch = weaponCreateSource(item.type, item.parent?.type, item.system);
    if (patch) item.updateSource(patch);
}, { app: 'hook:preCreateItem' }));
