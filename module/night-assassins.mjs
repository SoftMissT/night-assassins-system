import { SlayerData } from './data/slayer.mjs';
import { OniData } from './data/oni.mjs';
import { SlayerSheet } from './sheets/slayer-sheet.mjs';
import { OniSheet } from './sheets/oni-sheet.mjs';
import { GearData, WeaponData } from './data/items.mjs';
import { formsDataModels } from './data/forms.mjs';
import { kekkijutsuDataModel } from './data/kekkijutsu.mjs';
import { NasItemSheet } from './sheets/item-sheet.mjs';
import { SYSTEM_ID } from './apps/rolls.mjs';
import { installErrorLog } from './apps/error-log.mjs';
import { guard } from './apps/error-log.mjs';
import { applyToActor, registerCombatAutomation } from './apps/combat-actions.mjs';
import { registerDamageRelay } from './apps/damage-relay.mjs';
import { registerStabilizeRelay } from './apps/stabilize-relay.mjs';
import { registerJournalHud } from './apps/journal-hud.mjs';
import { registerPactoSocket } from './apps/pacto-ceremony.mjs';
import { registerTradeSocket } from './apps/trade.mjs';
import { registerOniPdvAuto } from './apps/oni-pdv-auto.mjs';
import { registerPactoSettings, registerSettings } from './settings.mjs';
import { STATUSES } from './core/statuses.mjs';
import { INITIATIVE_FORMULA } from './core/combat.mjs';
import { weaponCreateSource, weaponProficient } from './core/weapons.mjs';
import { backfillTypedForms, syncTypedForms } from './apps/forms-items-sync.mjs';
import { syncWorldCompendia } from './apps/world-bootstrap.mjs';
import { migrateAllOniKekkijutsu } from './apps/kekkijutsu-migration.mjs';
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
    Object.assign(
        CONFIG.Item.dataModels,
        formsDataModels(foundry.data.fields, foundry.abstract.TypeDataModel)
    );
    CONFIG.Item.dataModels.kekkijutsu = kekkijutsuDataModel(
        foundry.data.fields,
        foundry.abstract.TypeDataModel
    );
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
            types: ['weapon', 'gear', 'form', 'breathing-passive', 'form-combo', 'kekkijutsu'],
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
    registerPactoSocket();
    registerTradeSocket();
    registerStabilizeRelay();
    registerDamageRelay({
        apply: (actor, plan) =>
            applyToActor(actor, plan.amount, plan.healing, [], {
                force: true,
                crit: plan.crit,
                components: plan.components,
                cd: plan.cd ?? null,
                sonoroCd: plan.sonoroCd ?? null,
                // Atacante do card (registro do Mestre): quem escolhe o efeito de Impacto e Mental.
                atacante: plan.atacanteUuid ?? '',
            }),
    });
    registerSettings();
    registerPactoSettings();
    registerOniPdvAuto();
});
// A Slayer is a player character: its token is linked to the actor, so damage, Fôlego and actions land on the sheet.
Hooks.on(
    'preCreateActor',
    guard(
        (actor, data) => {
            if (actor.type === 'slayer' && data.prototypeToken?.actorLink === undefined) {
                actor.updateSource({
                    'prototypeToken.actorLink': true,
                });
            }
        },
        {
            app: 'hook:preCreateActor',
        }
    )
);
// Formas liberadas entram sozinhas ao mudar a Respiração, a secundária ou o nível. Só o usuário que fez a mudança
// sincroniza, para GM e jogador não criarem o mesmo Item em paralelo. A regra e a fila estão em apps/forms-items-sync.mjs.
Hooks.on(
    'updateActor',
    guard(
        (actor, changes, options, userId) => {
            if (userId !== game.user.id || actor.type !== 'slayer') return;
            const system = changes.system ?? {};
            if (!['breathing', 'secondaryBreathing', 'level'].some((key) => key in system)) return;
            syncTypedForms(actor).catch((error) =>
                console.error('[night-assassins] liberação de Formas falhou', error)
            );
        },
        {
            app: 'hook:updateActor',
        }
    )
);
// Ator criado, importado ou duplicado já com Respiração: a mesma sincronização da troca de Respiração (idempotente),
// feita só pelo usuário que criou o ator, como no updateActor.
Hooks.on(
    'createActor',
    guard(
        (actor, options, userId) => {
            if (userId !== game.user.id || actor.type !== 'slayer') return;
            syncTypedForms(actor).catch((error) =>
                console.error('[night-assassins] liberação de Formas falhou', error)
            );
        },
        {
            app: 'hook:createActor',
        }
    )
);
// Carregamento do mundo: só o GM ativo sincroniza Macros/Armas dos compêndios, faz backfill de Formas e migra Kekkijutsu.
Hooks.once(
    'ready',
    guard(
        async () => {
            if (game.users.activeGM?.id === game.user.id) {
                await syncWorldCompendia();
                await backfillTypedForms();
            }
            await migrateAllOniKekkijutsu();
        },
        {
            app: 'hook:ready',
        }
    )
);
// Weapon created on a Slayer with no explicit proficiency (catalog add, compendium drop): the first one that the
// Slayer has (no proficient weapon yet, no name on the sheet) is proficient; the others start not proficient.
Hooks.on(
    'preCreateItem',
    guard(
        (item) => {
            const owner = item.parent;
            const hasProficient =
                owner?.type === 'slayer' &&
                (String(owner.system?.proficientWeapon ?? '').trim() !== '' ||
                    owner.items.some(
                        (i) => i.type === 'weapon' && weaponProficient(owner.system, i)
                    ));
            const patch = weaponCreateSource(item.type, owner?.type, item.system, {
                hasProficient,
            });
            if (patch) item.updateSource(patch);
        },
        {
            app: 'hook:preCreateItem',
        }
    )
);
