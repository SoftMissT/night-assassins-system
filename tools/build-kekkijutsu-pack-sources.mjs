/**
 * Fontes JSON do compêndio `kekkijutsus` (src-packs/kekkijutsus): 4 da fonte e 40 criados pelo Guia do Mestre.
 * Usa só os dados de tools/lib, então roda sem plans/ (fora do Git). Não empacota LevelDB.
 *
 * Uso: npm run build:kekkijutsu-src
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { KEKKIJUTSU_IMG } from '../module/core/forms-items-sync.mjs';
import { compendioId } from './lib/compendio.mjs';
import { KEKKIJUTSUS_FONTE, fonteSystem } from './lib/kekkijutsus-fonte.mjs';
import { KEKKIJUTSUS_SISTEMA, sistemaSystem } from './lib/kekkijutsus-sistema.mjs';
import { KEKKIJUTSUS_EXTRA } from './lib/kekkijutsus-extra.mjs';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const OUT_DIR = join(ROOT, 'src-packs', 'kekkijutsus');
const GRUPOS = [
    {
        key: 'fonte',
        name: 'Da fonte',
        color: '#7a1f2b',
        lista: KEKKIJUTSUS_FONTE,
        system: fonteSystem,
    },
    {
        key: 'sistema',
        name: 'Criados pelo sistema',
        color: '#3b2a4a',
        lista: [...KEKKIJUTSUS_SISTEMA, ...KEKKIJUTSUS_EXTRA],
        system: sistemaSystem,
    },
];
/** Monta pastas e Itens na memória, sem gravar. */
export function buildAll() {
    const folders = [];
    const items = [];
    GRUPOS.forEach((grupo, g) => {
        const folder = compendioId('kekkijutsus.folder', grupo.key);
        folders.push({
            _id: folder,
            _key: `!folders!${folder}`,
            name: grupo.name,
            type: 'Item',
            description: '',
            sorting: 'm',
            color: grupo.color,
            folder: null,
            sort: (g + 1) * 1000,
            flags: {},
            _stats: {},
        });
        grupo.lista.forEach((k, i) => {
            const id = compendioId('kekkijutsus.item', `${grupo.key}:${k.key}`);
            items.push({
                _id: id,
                _key: `!items!${id}`,
                name: k.name,
                type: 'kekkijutsu',
                img: KEKKIJUTSU_IMG,
                system: grupo.system(k),
                folder,
                sort: (i + 1) * 1000,
                flags: {},
                effects: [],
                _stats: {},
            });
        });
    });
    return {
        folders,
        items,
    };
}
/** Grava os JSON do pack. Recusa diretório que não seja src-packs/kekkijutsus (mesma guarda do pack de Formas). */
export function writeKekkijutsuSources(dir, { folders, items }) {
    if (!/[\\/]kekkijutsus$/.test(dir))
        throw new Error(`diretório de Kekkijutsus inesperado: ${dir}`);
    mkdirSync(dir, {
        recursive: true,
    });
    for (const f of readdirSync(dir)) if (f.endsWith('.json')) rmSync(join(dir, f));
    for (const doc of [...folders, ...items]) {
        writeFileSync(join(dir, `${doc._id}.json`), `${JSON.stringify(doc, null, 2)}\n`, 'utf8');
    }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const built = buildAll();
    writeKekkijutsuSources(OUT_DIR, built);
    console.log(
        `Kekkijutsus gravados: ${built.items.length} (pastas: ${built.folders.length}) em ${OUT_DIR}`
    );
}
