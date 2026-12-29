import { MODULE_ID } from './constants.mjs';
/**
 * Instala/atualiza as macros canônicas no mundo a partir dos arquivos de
 * `macros/`. Substitui o compêndio legado (o sistema novo não empacota
 * macros): os arquivos são buscados no próprio servidor de Foundry.
 */
const FOLDER_NAME = 'Night Assassins';
const GM_MACRO_NAME = 'na-gm-control';
export const MACRO_SOURCES = Object.freeze([
    'na-acerto-roll.js',
    'na-attribute-level-snapshot.js',
    'na-cerimonia-vinculo.js',
    'na-corrigir-armas.js',
    'na-corrigir-respiracoes.js',
    'na-despertar-arma-dual-soul.js',
    'na-diagnosticar-armas-duplicadas.js',
    'na-diagnostico-erros.js',
    'na-gerenciar-acoes.js',
    'na-gerenciar-descanso.js',
    'na-gerenciar-estados-avancados.js',
    'na-gerenciar-interludio.js',
    'na-gerenciar-resistencias.js',
    'na-gerenciar-status.js',
    'na-gerenciar-vida-morte.js',
    'na-gm-control.js',
    'na-importar-armas-normais.js',
    'na-marca-cacador.js',
    'na-regeneracao-oni.js',
    'na-resistir-despertar.js',
    'na-resolver-consequencia-dual-soul.js',
    'na-resp-usar-forma.js',
    'na-respiracao-chamas.js',
    'na-respiracao-recuperacao.js',
    'na-roll-mode.js',
    'na_roll_damage.js',
]);

function macroOwnership(name) {
    const levels = CONST.DOCUMENT_OWNERSHIP_LEVELS;
    return {
        default: name === GM_MACRO_NAME ? levels.NONE : levels.OBSERVER,
    };
}
async function loadMacroSources() {
    const base = `/systems/${MODULE_ID}/macros`;
    const documents = [];
    for (const file of MACRO_SOURCES) {
        const response = await fetch(`${base}/${file}`);
        if (!response.ok) {
            console.warn(`[${MODULE_ID}] Macro fonte indisponível: ${file}`);
            continue;
        }
        documents.push({
            name: file.replace(/\.js$/, ''),
            type: 'macro',
            scope: 'global',
            img: 'icons/svg/dice-target.svg',
            command: await response.text(),
        });
    }
    return documents;
}

function worldMacroData(document, folderId) {
    return {
        name: document.name,
        type: document.type,
        scope: document.scope,
        command: document.command,
        img: document.img,
        folder: folderId,
        ownership: macroOwnership(document.name),
        flags: {
            core: {
                sourceId: `macros/${MODULE_ID}/${document.name}`,
            },
            [MODULE_ID]: {
                managed: true,
            },
        },
    };
}
export async function syncCanonicalMacros() {
    if (!game.user?.isGM)
        return {
            created: 0,
            updated: 0,
            skipped: 0,
        };
    const documents = await loadMacroSources();
    if (documents.length === 0)
        return {
            created: 0,
            updated: 0,
            skipped: 0,
        };
    let folder = game.folders.find((entry) => entry.type === 'Macro' && entry.name === FOLDER_NAME);
    if (!folder)
        folder = await Folder.create({
            name: FOLDER_NAME,
            type: 'Macro',
            sorting: 'a',
        });
    const existingByName = new Map(game.macros.contents.map((macro) => [macro.name, macro]));
    const updates = [];
    const missing = [];
    for (const document of documents) {
        const existing = existingByName.get(document.name);
        if (!existing) {
            missing.push(document);
            continue;
        }
        const source = worldMacroData(
            document,
            existing.folder?.id ?? existing.folder ?? folder.id
        );
        updates.push({
            _id: existing.id,
            name: source.name,
            type: source.type,
            scope: source.scope,
            command: source.command,
            img: source.img,
            flags: source.flags,
        });
    }
    if (updates.length > 0) await Macro.updateDocuments(updates);
    if (missing.length > 0) {
        await Macro.createDocuments(missing.map((document) => worldMacroData(document, folder.id)));
    }
    return {
        created: missing.length,
        updated: updates.length,
        skipped: documents.length - missing.length - updates.length,
        folderId: folder.id,
    };
}
export const CANONICAL_MACRO_PACK_ID = `${MODULE_ID}.night-assassins-macros`;
