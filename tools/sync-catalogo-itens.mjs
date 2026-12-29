#!/usr/bin/env node
/**
 * Preenche module/catalogs/breathings.json com a ação (`action`), o dano por nível (`damage`) e o tipo do nível sem
 * dano (`kind`), a partir dos Itens tipados de src-packs/formas. Regras e limites em tools/lib/catalogo-itens.mjs.
 *
 * Uso: node tools/sync-catalogo-itens.mjs            (dry-run: planeja e imprime; não grava)
 *      node tools/sync-catalogo-itens.mjs --write    (grava o catálogo se a conferência passar)
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
    ARQUIVO_CATALOGO,
    carregarFontes,
    compararRespiracao,
    serializarCatalogo,
} from './lib/form-sources.mjs';
import { aplicarPlano, planejarCatalogo } from './lib/catalogo-itens.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DIR_ITENS = join(ROOT, 'src-packs', 'formas');

/**
 * Manobra do markdown de cada Forma do catálogo (id → {keys, mode}, null ou ausente). Ausente = sem seção no markdown;
 * null = seção sem manobra reconhecida. Mesma leitura de check-form-actions (compararRespiracao).
 */
export function fontesDeManobra(catalog) {
    const chaves = Object.keys(catalog.forms);
    const secoes = carregarFontes(chaves);
    const fontes = new Map();
    for (const chave of chaves) {
        const lista = secoes.get(chave);
        if (!lista) continue;
        for (const linha of compararRespiracao(chave, catalog.forms[chave], lista)) {
            if (linha.estado === 'SEM_FONTE') continue;
            const m = linha.fonte?.manobra;
            fontes.set(linha.id, m?.keys ? { label: m.label, keys: m.keys, mode: m.mode } : null);
        }
    }
    return fontes;
}

/** Sistemas (system) dos Itens de Forma de src-packs/formas. Lê só os arquivos JSON do pack. */
export function carregarSistemasDeForma(dir = DIR_ITENS) {
    return readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
        .filter((doc) => doc.type === 'form')
        .map((doc) => doc.system);
}

/** Texto do catálogo gravado a partir do objeto (mesmo formato do arquivo: CRLF, 4 espaços). */
export function textoDoCatalogo(objeto, original) {
    return serializarCatalogo(objeto) + (original.endsWith('\r\n') ? '\r\n' : '');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
    const gravar = process.argv.includes('--write');
    const original = readFileSync(ARQUIVO_CATALOGO, 'utf8');
    const catalogo = JSON.parse(original);
    if (textoDoCatalogo(catalogo, original) !== original) {
        console.error('Reformatar o catálogo não reproduz o arquivo: gravação recusada.');
        process.exit(2);
    }
    const sistemas = carregarSistemasDeForma();
    const { mudancas, pendencias } = planejarCatalogo(catalogo, sistemas, fontesDeManobra(catalogo));
    const porCampo = mudancas.reduce((acc, m) => ((acc[m.campo] = (acc[m.campo] ?? 0) + 1), acc), {});
    console.log(`Mudanças planejadas: ${mudancas.length} ${JSON.stringify(porCampo)}`);
    const porTipo = pendencias.reduce((acc, p) => ((acc[p.tipo] = (acc[p.tipo] ?? 0) + 1), acc), {});
    console.log(`Pendências (não gravadas): ${pendencias.length} ${JSON.stringify(porTipo)}`);
    for (const p of pendencias.filter((x) => x.tipo !== 'nao-tipado'))
        console.log(`  [${p.tipo}] ${p.id}${p.nivel ? ` N${p.nivel}` : ''}: ${p.motivo}`);
    if (!gravar) {
        console.log('Dry-run: catálogo não gravado (use --write).');
        process.exit(0);
    }
    const novo = aplicarPlano(JSON.parse(original), mudancas);
    const texto = textoDoCatalogo(novo, original);
    // Conferência: o texto gravado reconta exatamente o objeto aplicado.
    if (JSON.stringify(JSON.parse(texto)) !== JSON.stringify(novo)) {
        console.error('Verificação falhou: o texto gravado não reproduz o objeto aplicado.');
        process.exit(3);
    }
    writeFileSync(ARQUIVO_CATALOGO, texto, 'utf8');
    console.log(`Catálogo gravado: ${ARQUIVO_CATALOGO}`);
}
