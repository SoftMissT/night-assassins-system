/**
 * Importação e atualização automática dos compêndios de Macros (`macros-sistema`) e Armas (`armas-cacador`)
 * para as abas do mundo na primeira abertura ou ao atualizar a versão do sistema.
 *
 * - Roda apenas para o GM ativo (`game.users.activeGM?.id === game.user.id`).
 * - Idempotente: identifica documentos gerenciados por `flags['night-assassins'].compendiumSourceId`.
 * - Preserva pastas/subpastas do compêndio de Armas na aba Itens e agrupa Macros na pasta do sistema.
 */
import { SYSTEM_ID } from './rolls.mjs';

const MACRO_FOLDER_NAME = 'Night Assassins — Macros';
const WEAPON_ROOT_FOLDER_NAME = 'Night Assassins — Armas';
export const BOOTSTRAP_SETTING = 'worldBootstrapVersion';

async function ensureFolder({ name, type, parentId = null, color = null, sorting = 'a' }) {
    const existing = game.folders.find(
        (f) => f.type === type && f.name === name && (f.folder?.id ?? f.folder ?? null) === parentId
    );
    if (existing) return existing;
    return Folder.create({
        name,
        type,
        folder: parentId,
        color,
        sorting,
    });
}

async function syncMacrosFromPack() {
    const pack = game.packs.get(`${SYSTEM_ID}.macros-sistema`);
    if (!pack) return { created: 0, updated: 0 };
    const docs = await pack.getDocuments();
    if (!docs.length) return { created: 0, updated: 0 };

    const folder = await ensureFolder({
        name: MACRO_FOLDER_NAME,
        type: 'Macro',
        color: '#6b141a',
    });

    const bySource = new Map();
    const byNameInFolder = new Map();
    for (const macro of game.macros.contents) {
        const src = macro.getFlag?.(SYSTEM_ID, 'compendiumSourceId');
        if (src) bySource.set(src, macro);
        if ((macro.folder?.id ?? macro.folder ?? null) === folder.id) {
            byNameInFolder.set(macro.name, macro);
        }
    }

    const toCreate = [];
    const toUpdate = [];
    for (const doc of docs) {
        const sourceId = doc.uuid ?? `${pack.collection}.${doc.id}`;
        const raw = doc.toObject();
        const existing = bySource.get(sourceId) ?? byNameInFolder.get(raw.name);
        if (!existing) {
            const { _id, ...data } = raw;
            toCreate.push({
                ...data,
                folder: folder.id,
                flags: {
                    ...(data.flags ?? {}),
                    [SYSTEM_ID]: {
                        ...(data.flags?.[SYSTEM_ID] ?? {}),
                        compendiumSourceId: sourceId,
                    },
                },
            });
        } else {
            toUpdate.push({
                _id: existing.id,
                name: raw.name,
                img: raw.img,
                command: raw.command,
                scope: raw.scope,
                folder: folder.id,
                [`flags.${SYSTEM_ID}.compendiumSourceId`]: sourceId,
            });
        }
    }

    if (toCreate.length) await Macro.createDocuments(toCreate);
    if (toUpdate.length) await Macro.updateDocuments(toUpdate);
    return { created: toCreate.length, updated: toUpdate.length };
}

async function syncWeaponsFromPack() {
    const pack = game.packs.get(`${SYSTEM_ID}.armas-cacador`);
    if (!pack) return { created: 0, updated: 0 };
    const docs = await pack.getDocuments();
    if (!docs.length) return { created: 0, updated: 0 };

    const rootFolder = await ensureFolder({
        name: WEAPON_ROOT_FOLDER_NAME,
        type: 'Item',
        color: '#6b141a',
    });

    const folderMap = new Map();
    for (const packFolder of pack.folders?.contents ?? pack.folders ?? []) {
        const created = await ensureFolder({
            name: packFolder.name,
            type: 'Item',
            parentId: rootFolder.id,
            color: packFolder.color ?? null,
            sorting: packFolder.sorting ?? 'a',
        });
        folderMap.set(packFolder.id, created.id);
    }

    const bySource = new Map();
    for (const item of game.items.contents) {
        const src = item.getFlag?.(SYSTEM_ID, 'compendiumSourceId');
        if (src) bySource.set(src, item);
    }

    const toCreate = [];
    const toUpdate = [];
    for (const doc of docs) {
        if (doc.type !== 'weapon') continue;
        const sourceId = doc.uuid ?? `${pack.collection}.${doc.id}`;
        const raw = doc.toObject();
        const packFolderId = doc.folder?.id ?? raw.folder ?? null;
        const targetFolderId = (packFolderId && folderMap.get(packFolderId)) || rootFolder.id;
        const existing = bySource.get(sourceId);
        if (!existing) {
            const { _id, ...data } = raw;
            toCreate.push({
                ...data,
                folder: targetFolderId,
                flags: {
                    ...(data.flags ?? {}),
                    [SYSTEM_ID]: {
                        ...(data.flags?.[SYSTEM_ID] ?? {}),
                        compendiumSourceId: sourceId,
                    },
                },
            });
        } else {
            toUpdate.push({
                _id: existing.id,
                name: raw.name,
                img: raw.img,
                system: raw.system,
                folder: targetFolderId,
                [`flags.${SYSTEM_ID}.compendiumSourceId`]: sourceId,
            });
        }
    }

    if (toCreate.length) await Item.createDocuments(toCreate);
    if (toUpdate.length) await Item.updateDocuments(toUpdate);
    return { created: toCreate.length, updated: toUpdate.length };
}

/**
 * Sincroniza Macros e Armas dos compêndios para o mundo quando a versão do sistema muda
 * (ou na primeira vez que o mundo é aberto). Só o GM ativo executa.
 */
export async function syncWorldCompendia({ force = false } = {}) {
    if (game.users.activeGM?.id !== game.user.id) return null;
    const version = String(game.system?.version ?? '');
    const previous = String(game.settings.get(SYSTEM_ID, BOOTSTRAP_SETTING) ?? '');
    if (!force && version && previous === version) return null;

    const macros = await syncMacrosFromPack();
    const weapons = await syncWeaponsFromPack();
    if (version) await game.settings.set(SYSTEM_ID, BOOTSTRAP_SETTING, version);

    const total = macros.created + macros.updated + weapons.created + weapons.updated;
    if (total > 0) {
        ui.notifications?.info(
            `Night Assassins: ${macros.created + macros.updated} macros e ${weapons.created + weapons.updated} armas sincronizadas no mundo.`
        );
    }
    return { macros, weapons, version };
}
