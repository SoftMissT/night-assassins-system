#!/usr/bin/env node
/**
 * Gera src-packs/formas/ (pack Item "formas") a partir das fichas de Respiração.
 *
 * Fonte canônica: plans/docs-sistema/03 - Respirações/ (local, fora do Git). O catálogo
 * module/catalogs/breathings.json só casa catalogId por ordem e lista divergências de nome.
 * Sem a pasta de planos, o script avisa e sai com erro (não gera pack vazio).
 *
 * Uso: node tools/build-formas-sources.mjs            (grava src-packs/formas)
 *      buildAll() é reaproveitado pelos testes sem gravar nada.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { compendioId } from './lib/compendio.mjs';
import { BATCH_ALL, buildBreathing } from './lib/formas.mjs';
import { CURATION } from './lib/formas-curation.mjs';
import { TYPED } from './lib/tipadas/index.mjs';
import { buildTyped, legacyItems } from './lib/tipadas/build.mjs';
import { checkComboSteps, validateSystem } from '../module/core/forms-item.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SHEETS_DIR = join(ROOT, 'plans', 'docs-sistema', '03 - Respirações');
export const OUT_DIR = join(ROOT, 'src-packs', 'formas');
const CATALOG = join(ROOT, 'module', 'catalogs', 'breathings.json');

export const sheetsAvailable = () => existsSync(SHEETS_DIR);

/**
 * Monta todos os documentos do pack. Não grava nada: devolve folders, items e o relatório.
 * Lança erro se algum Item não passa no schema ou se um combo aponta para Forma inexistente.
 */
/**
 * Liga cada Forma tipada ao ID do catálogo que a fase 2 casou pela ficha (mesma Forma, mesma ordem). Só o primeiro
 * Item de um grupo recebe o ID: o catálogo tem um custo por nível, então a comparação fica com a variação de referência.
 */
function withCatalogIds(built, legacy) {
    const ids = new Map(legacy.items.filter((i) => i.type === 'form' && i.system.catalogId).map((i) => [i.system.order, i.system.catalogId]));
    const claimed = new Set();
    for (const it of built.items.filter((i) => i.type === 'form')) {
        const order = it.system.order;
        if (!ids.has(order) || claimed.has(order)) continue;
        it.system.catalogId = ids.get(order);
        claimed.add(order);
    }
    return built;
}

export function buildAll({ sheetsDir = SHEETS_DIR, catalogPath = CATALOG, batch = BATCH_ALL, curation = CURATION } = {}) {
    const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
    const folders = [];
    const items = [];
    const report = { breathings: [], uncertain: [], divergences: [], skipped: [] };
    for (const b of batch) {
        const source = readFileSync(join(sheetsDir, b.file), 'utf8');
        const cur = curation[b.key] ?? {};
        // Respiração com transcrição tipada (fase 3) sai do spec; as demais seguem a fase 2 convertida ao contrato.
        // A leitura da fase 2 sempre roda: divergências com o catálogo valem para toda Respiração.
        const legacy = buildBreathing({
            key: b.key,
            name: b.name,
            file: b.file,
            source,
            curation: cur,
            catalogForms: catalog.forms?.[b.key] ?? [],
        });
        const built = TYPED[b.key]
            ? {
                  ...withCatalogIds(buildTyped(TYPED[b.key], source), legacy),
                  divergences: legacy.divergences,
                  unlockDiffers: legacy.unlockDiffers,
                  pdrMissing: legacy.pdrMissing,
              }
            : { ...legacy, items: legacyItems(legacy.items, { key: b.key, file: b.file }) };
        const folderId = compendioId('formas.folder', b.key);
        folders.push({
            _id: folderId,
            _key: `!folders!${folderId}`,
            name: `Respiração ${b.name}`,
            type: 'Item',
            description: '',
            sorting: 'm',
            color: '#000000',
            folder: null,
            sort: batch.indexOf(b) * 100,
            flags: {},
            _stats: {},
        });
        built.items.forEach((item, idx) => {
            const problems = validateSystem(item.type, item.system);
            if (problems.length) throw new Error(`${b.key} "${item.name}": ${problems.join('; ')}`);
            items.push({
                _id: item.id,
                _key: `!items!${item.id}`,
                name: item.name,
                type: item.type,
                // Ícones padrão do núcleo do Foundry (não verificados no runtime nesta fase).
                img: item.type === 'form' ? 'icons/svg/item-bag.svg' : 'icons/svg/book.svg',
                system: item.system,
                folder: folderId,
                sort: idx * 10,
                flags: {},
                effects: [],
                _stats: {},
            });
        });
        report.breathings.push({
            key: b.key,
            name: b.name,
            forms: built.items.filter((i) => i.type === 'form').length,
            passives: built.items.filter((i) => i.type === 'breathing-passive').length,
            combos: built.items.filter((i) => i.type === 'form-combo').length,
            gaps: built.items
                .filter((i) => i.type === 'form')
                .reduce((n, f) => n + f.system.levels.filter((l) => l.gap === 'intencional').length, 0),
            skipped: built.skipped.length,
            unlockDiffers: built.unlockDiffers,
            pdrMissing: built.pdrMissing,
        });
        report.uncertain.push(...built.uncertain.map((u) => `${b.key}: ${u.item} (${u.sheet}): ${u.text}`));
        report.divergences.push(...built.divergences);
        report.skipped.push(...built.skipped.map((s) => ({ key: b.key, ...s })));
    }
    // Passos de combo apontam para a chave estável do Item (system.itemKey), não para o _id.
    const keys = new Set(items.filter((i) => i.type === 'form').map((i) => i.system.itemKey));
    for (const it of items.filter((i) => i.type === 'form-combo')) {
        const bad = checkComboSteps(it.system, keys);
        if (bad.length) throw new Error(bad.join('; '));
    }
    return { folders, items, report };
}

/** Grava os JSON do pack. Recusa diretório que não seja src-packs/formas (mesma guarda do pack de livros). */
export function writeFormasSources(dir, { folders, items }) {
    if (!/[\\/]formas$/.test(dir)) throw new Error(`diretório de formas inesperado: ${dir}`);
    mkdirSync(dir, { recursive: true });
    for (const f of readdirSync(dir)) if (f.endsWith('.json')) rmSync(join(dir, f));
    for (const doc of [...folders, ...items]) {
        writeFileSync(join(dir, `${doc._id}.json`), `${JSON.stringify(doc, null, 2)}\n`, 'utf8');
    }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
    if (!sheetsAvailable()) {
        console.error(`Pasta de fichas ausente (fonte canônica, fora do Git): ${SHEETS_DIR}`);
        process.exit(1);
    }
    const { folders, items, report } = buildAll();
    writeFormasSources(OUT_DIR, { folders, items });
    for (const b of report.breathings) {
        console.log(`${b.key}: ${b.forms} Formas, ${b.passives} passivas, ${b.combos} combos, ${b.gaps} lacunas intencionais, ${b.skipped} seções puladas`);
        for (const u of b.unlockDiffers) console.log(`  desbloqueio: ${u.ordinal}ª exige Nível ${u.required} (primeiro nível disponível: ${u.firstAvailable}) ${u.sheet}`);
        if (b.pdrMissing.length) console.log(`  PDR ausente sem justificativa: ${b.pdrMissing.join('; ')}`);
    }
    console.log(`Itens gravados: ${items.length} (pastas: ${folders.length}) em ${OUT_DIR}`);
    console.log(`Incertos: ${report.uncertain.length}`);
    for (const u of report.uncertain) console.log(`  ${u}`);
    for (const s of report.skipped) console.log(`Pulado (${s.kind}): ${s.key} "${s.title}" linhas ${s.from}-${s.to}`);
    for (const d of report.divergences) console.log(`Catálogo, ${d.kind}: ${d.key} ${d.ordinal ?? '-'}ª "${d.sheet ?? ''}"${d.catalog ? ` x "${d.catalog}" (${d.catalogId})` : ''}`);
}
