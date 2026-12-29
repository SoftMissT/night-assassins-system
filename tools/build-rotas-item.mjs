#!/usr/bin/env node

/**
 * Gera module/catalogs/rotas-item.json: as Formas de catálogo que passam a executar pelo Item tipado (ver
 * tools/lib/rotas-item.mjs). Uso: node tools/build-rotas-item.mjs. O teste tests/rotas-item.test.mjs confere a sincronia.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rotasParaItem } from './lib/rotas-item.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const ARQUIVO_ROTAS = join(ROOT, 'module', 'catalogs', 'rotas-item.json');

export async function gerarRotas() {
    const B = await import(pathToFileURL(join(ROOT, 'module', 'core', 'breathing.mjs')).href);
    const FB = await import(pathToFileURL(join(ROOT, 'module', 'core', 'form-buffs.mjs')).href);
    const dir = join(ROOT, 'src-packs', 'formas');
    const itens = readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
        .filter((d) => ['form', 'form-combo'].includes(d.type));
    const formas = Object.values(B.FORMS).flat();
    const buffs = new Set([...Object.keys(FB.FORM_BUFFS ?? {}), ...Object.keys(FB.FORM_BUFF_TEXT_ONLY ?? {})]);
    return rotasParaItem({ formas, itens, buffs });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    const r = await gerarRotas();
    writeFileSync(ARQUIVO_ROTAS, JSON.stringify({ rotas: r.rotas, excluidas: r.excluidas }, null, 2) + '\n', 'utf8');
    console.log(`rotas-item.json: ${r.rotas.length} rotas, ${r.excluidas.length} excluídas`);
}
