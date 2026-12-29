#!/usr/bin/env node

/**
 * Relatório de diferenças entre o catálogo (module/catalogs/breathings.json, que a ficha ainda lê) e os Itens
 * gerados das fichas (fase 2). Guia a troca do catálogo pelos Itens (fase 6). Não altera o catálogo nem o pack.
 *
 * O pareamento é o mesmo da auditoria (matchForms do parser de fichas): nome e alias, nunca posição.
 *
 * Uso: node tools/diff-catalogo-itens.mjs            (grava tools/relatorio-catalogo-itens.md)
 *      node tools/diff-catalogo-itens.mjs --stdout   (imprime sem gravar)
 *
 * Fonte das Formas: plans/docs-sistema/03 - Respirações (local, fora do Git). Sem a pasta, sai com erro.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildAll, sheetsAvailable, SHEETS_DIR } from './build-formas-sources.mjs';
import { BATCH_ALL } from './lib/formas.mjs';
import { catalogExecIdOf } from '../module/core/breathing.mjs';
import { matchForms, norm, parseSheet } from '../tests/helpers/breathing-sheet-parser.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = join(ROOT, 'module', 'catalogs', 'breathings.json');
const OUT = join(ROOT, 'tools', 'relatorio-catalogo-itens.md');
const num = (v) =>
    typeof v === 'number' ? v : Number.parseInt(String(v ?? '').match(/\d+/)?.[0] ?? '', 10);
const keysOf = (action) => [...new Set((action?.keys ?? []).map((k) => norm(k)))].sort();
const sameKeys = (a, b) => a.length === b.length && a.every((k, i) => k === b[i]);
const ALL_GAP = /n.o é poss|indispon/i;
/** Seção numerada é passiva quando a primeira "Tipo de Manobra" do próprio bloco diz "Passiva" (mesma regra do gerador). */
export function isPassiveSection(source, section) {
    const lines = String(source ?? '').split(/\r?\n/);
    for (let i = section.line; i < lines.length; i++) {
        if (/^#{1,3}\s/.test(lines[i])) break;
        if (/^\W*tipo de manobra\b/i.test(lines[i])) return /passiva/i.test(lines[i]);
    }
    return false;
}
/**
 * Compara catálogo e Itens por Respiração. `sources` = Map(chave → texto da ficha). Devolve uma linha por
 * Respiração com as listas de diferença (texto pronto para o relatório).
 */
export function diffCatalogItems(catalog, items, sources) {
    const rows = [];
    for (const b of catalog.breathings) {
        const cat = catalog.forms?.[b.key] ?? [];
        const sections = sources.has(b.key) ? parseSheet(sources.get(b.key)) : [];
        const match = matchForms(cat, sections);
        const forms = items.filter((i) => i.type === 'form' && i.system.breathing === b.key);
        // Variação que executa pelo próprio Item (catalogExecIdOf vazio) usa o id só para o Pergaminho: não pareia.
        // Pareia pelo catalogId que o gerador liga ao Item de referência; sem ele, o PRIMEIRO Item da ordem.
        // (Antes o mapa guardava o último: a variação de Hachiren era comparada no lugar da Variação Padrão.)
        const byCatalog = new Map(
            forms
                .filter((f) => catalogExecIdOf(f.system))
                .map((f) => [f.system.catalogId, f])
        );
        const byOrder = new Map();
        for (const f of forms) if (!byOrder.has(f.system.order)) byOrder.set(f.system.order, f);
        const out = {
            key: b.key,
            name: b.name,
            cat: cat.length,
            items: forms.length,
            pairedForm: 0,
            paired: [],
            onlyCat: [],
            onlySheet: [],
            passiveNumbered: [],
            combo: [],
            renamed: [],
            unlock: [],
            pdr: [],
            maneuver: [],
            gapVsText: [],
        };
        for (const p of match.pairs) {
            if (p.section.kind !== 'forma') {
                out.paired.push(
                    `${p.form.id}: "${p.form.name}" pareia com "${p.section.name}" (ficha: linha ${p.section.line}), que é passiva ou técnica no Item`
                );
                continue;
            }
            const f = byCatalog.get(p.form.id) ?? byOrder.get(p.section.order);
            if (!f) {
                // Seção numerada com "Tipo de Manobra: Passiva": o gerador emite passiva, não Forma.
                const where = `${p.section.order}ª "${p.section.name}" (ficha: linha ${p.section.line})`;
                if (comboAt(items, b.key, p.section.line))
                    out.combo.push(
                        `${where}, pareada com ${p.form.id}: é combo no Item (não é Forma)`
                    );
                else if (isPassiveSection(sources.get(b.key), p.section))
                    out.passiveNumbered.push(
                        `${where}, pareada com ${p.form.id}: é passiva no Item`
                    );
                else out.onlySheet.push(`${where}: seção numerada sem Item de Forma`);
                continue;
            }
            out.pairedForm += 1;
            const c = p.form;
            if (norm(c.name) !== norm(p.section.name))
                out.renamed.push(
                    `${c.id}: "${c.name}" -> "${p.section.name}" (ficha: linha ${p.section.line})`
                );
            if (num(c.requiredBreathingLevel) !== f.system.requiredBreathingLevel)
                out.unlock.push(
                    `${c.id}: catálogo ${c.requiredBreathingLevel} x Item ${f.system.requiredBreathingLevel} (ficha: linha ${p.section.line})`
                );
            const ck = keysOf(c.action);
            if (ck.length && !sameKeys(ck, keysOf(f.system.maneuver)))
                out.maneuver.push(
                    `${c.id}: catálogo "${c.action?.label}" x Item "${f.system.maneuver.label}" (ficha: linha ${p.section.line})`
                );
            (c.levels ?? []).forEach((cl) => {
                // Nível pelo campo `level` do catálogo (a posição no array não é o nível: há catálogo que começa no 2).
                const n = Number(cl.level);
                const il = f.system.levels[n - 1];
                if (!il || il.level !== n) return;
                if (il.gap) {
                    if (cl.damage && !ALL_GAP.test(String(cl.damage)))
                        out.gapVsText.push(
                            `${c.id} N${n}: Item é lacuna, catálogo tem "${cl.damage}"`
                        );
                    return;
                }
                const cost = num(cl.cost);
                if (!Number.isFinite(cost)) return;
                // Custo do nível fica em cost.pdr (o campo antigo `pdr` não existe mais no Item tipado).
                const pdr = il.cost?.pdr ?? null;
                // Custo variável (pdrVariable, ex.: Vento 1 por PDR investido) não tem número fixo: não é diferença.
                if (pdr === null && il.cost?.pdrVariable) return;
                if (pdr === null)
                    out.pdr.push(
                        `${c.id} N${n}: catálogo ${cost} x Item sem PDR (incerto na ficha)`
                    );
                else if (pdr !== cost)
                    out.pdr.push(`${c.id} N${n}: catálogo ${cost} x Item ${pdr}`);
            });
        }
        out.onlyCat = match.extra.map((c) => `${c.id}: "${c.name}"`);
        for (const s of match.missing) {
            const where = `${s.order}ª "${s.name}" (ficha: linha ${s.line})`;
            if (comboAt(items, b.key, s.line))
                out.combo.push(`${where}: sem par no catálogo, é combo no Item (não é Forma)`);
            else if (isPassiveSection(sources.get(b.key), s))
                out.passiveNumbered.push(`${where}: sem par no catálogo, é passiva no Item`);
            else out.onlySheet.push(`${where}: sem par no catálogo`);
        }
        rows.push(out);
    }
    return rows;
}
/** Seção numerada que o Item registra como combo (a linha da seção aparece em `sheet`, depois do ":"). */
export const comboAt = (items, key, line) =>
    items.some(
        (i) =>
            i.type === 'form-combo' &&
            i.system.breathing === key &&
            i.system.sheet.split(':').pop().split(',').includes(String(line))
    );
const pairsNumPassiveOf = (r) => r.passiveNumbered.filter((x) => /pareada com/.test(x)).length;
const pairsComboOf = (r) => r.combo.filter((x) => /pareada com/.test(x)).length;
/** Markdown do relatório: resumo, reconciliação com a auditoria e um bloco por Respiração. */
export function renderReport(rows) {
    const sum = (f) => rows.reduce((n, r) => n + f(r), 0);
    const L = [];
    L.push('# Catálogo x Itens: diferenças para a troca (fase 2)');
    L.push('');
    L.push(
        'Gerado por `node tools/diff-catalogo-itens.mjs`. Não edite à mão: rode o script de novo.'
    );
    L.push('');
    L.push(
        'Catálogo: `module/catalogs/breathings.json` (a ficha ainda lê dele; não mudou nesta fase). Itens: fichas em `plans/docs-sistema/03 - Respirações/` via `tools/build-formas-sources.mjs`.'
    );
    L.push('');
    L.push('## Resumo');
    L.push('');
    L.push(`- Formas no catálogo: ${sum((r) => r.cat)}. Itens de Forma: ${sum((r) => r.items)}.`);
    L.push(
        `- Pareadas com Item de Forma: ${sum((r) => r.pairedForm)}. Pareadas com passiva ou técnica (sem número): ${sum((r) => r.paired.length)}. Pareadas com seção numerada de manobra Passiva (virou passiva no Item): ${sum((r) => r.passiveNumbered.filter((x) => /pareada com/.test(x)).length)}.`
    );
    L.push(
        `- Só no catálogo (sem par na ficha): ${sum((r) => r.onlyCat.length)}. Saem na fase 6, ou viram alias se o operador aprovar.`
    );
    L.push(
        `- Só na ficha (seção numerada de Forma sem par no catálogo): ${sum((r) => r.onlySheet.length)}. Entram no lugar do catálogo.`
    );
    L.push(
        `- Seção numerada de manobra Passiva sem par no catálogo (virou passiva no Item): ${sum((r) => r.passiveNumbered.filter((x) => !/pareada com/.test(x)).length)}.`
    );
    L.push(
        `- Seção numerada que virou combo no Item (não é Forma): ${sum((r) => r.combo.length)}, com par no catálogo: ${sum(pairsComboOf)}.`
    );
    L.push(`- Nome diferente (vale o nome da ficha): ${sum((r) => r.renamed.length)}.`);
    L.push(`- Desbloqueio diferente (Nível de Respiração): ${sum((r) => r.unlock.length)}.`);
    L.push(`- PDR por nível diferente, ou sem PDR no Item: ${sum((r) => r.pdr.length)}.`);
    L.push(`- Manobra diferente (pelas chaves): ${sum((r) => r.maneuver.length)}.`);
    L.push(`- Lacuna no Item com dano no catálogo: ${sum((r) => r.gapVsText.length)}.`);
    L.push('');
    const pairsNumPassive = sum(
        (r) => r.passiveNumbered.filter((x) => /pareada com/.test(x)).length
    );
    const unpairedNumPassive = sum(
        (r) => r.passiveNumbered.filter((x) => !/pareada com/.test(x)).length
    );
    L.push('## Reconciliação com a auditoria');
    L.push('');
    L.push(
        'Auditoria (`docs/superpowers/specs/2026-12-25-formas-fase0-auditoria.md`): 301 Formas no catálogo; 277 pares; 102 Formas só na ficha; 24 entradas só no catálogo; 7 nomes divergentes.'
    );
    L.push('');
    L.push(
        `- Catálogo: ${sum((r) => r.cat)} = ${sum((r) => r.pairedForm + pairsNumPassiveOf(r) + pairsComboOf(r))} pares com seção numerada + ${sum((r) => r.paired.length)} pares com passiva ou técnica + ${sum((r) => r.onlyCat.length)} só no catálogo. Pares: ${sum((r) => r.pairedForm + pairsNumPassiveOf(r) + pairsComboOf(r) + r.paired.length)} (auditoria: 277).`
    );
    L.push(
        `- Seções numeradas de Forma sem par: ${sum((r) => r.onlySheet.length)} (auditoria: 102). Seções numeradas com manobra Passiva sem par: ${unpairedNumPassive}, que o gerador emite como passiva.`
    );
    L.push(
        `- Nomes divergentes: ${sum((r) => r.renamed.length)} (auditoria: 7). O delta é Névoa 7 ("Neblina (Oboro)" na ficha x "Neblina" no catálogo): o gerador marca como nome divergente; a lista da auditoria não tem este par.`
    );
    L.push(
        `- Seções numeradas com manobra Passiva pareadas com o catálogo: ${pairsNumPassive}. Elas entram nos 277 pares da auditoria e não são Formas no Item.`
    );
    L.push('');
    L.push('## Resumo por Respiração');
    L.push('');
    L.push(
        '| Respiração | Cat. | Itens | Pareadas (passiva) | Só cat. | Só ficha | Nome | Desbloq. | PDR | Manobra | Lacuna x texto |'
    );
    L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
    for (const r of rows) {
        L.push(
            `| ${r.name} | ${r.cat} | ${r.items} | ${r.paired.length} | ${r.onlyCat.length} | ${r.onlySheet.length} | ${r.renamed.length} | ${r.unlock.length} | ${r.pdr.length} | ${r.maneuver.length} | ${r.gapVsText.length} |`
        );
    }
    L.push('');
    L.push('## Detalhe por Respiração');
    for (const r of rows) {
        const any =
            r.combo.length +
            r.paired.length +
            r.onlyCat.length +
            r.onlySheet.length +
            r.renamed.length +
            r.unlock.length +
            r.pdr.length +
            r.maneuver.length +
            r.gapVsText.length;
        L.push('');
        L.push(`### ${r.name} (\`${r.key}\`)`);
        if (!any) {
            L.push('');
            L.push('Sem diferença com o catálogo.');
            continue;
        }
        const block = (title, list) => {
            if (!list.length) return;
            L.push('');
            L.push(`**${title}**`);
            for (const x of list) L.push(`- ${x}`);
        };
        block('Só no catálogo', r.onlyCat);
        block('Só na ficha', r.onlySheet);
        block('Pareada com passiva ou técnica (não é Forma no Item)', r.paired);
        block('Combo no Item (seção numerada que não é Forma)', r.combo);
        block('Nome diferente', r.renamed);
        block('Desbloqueio diferente', r.unlock);
        block('PDR por nível', r.pdr);
        block('Manobra diferente', r.maneuver);
        block('Lacuna x texto do catálogo', r.gapVsText);
    }
    L.push('');
    return L.join('\n');
}
/* Só o `main` lê a ficha e grava. Importar o módulo (testes) não toca em arquivo. */
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
    if (!sheetsAvailable()) {
        console.error(`Pasta de fichas ausente (fonte canônica, fora do Git): ${SHEETS_DIR}`);
        process.exit(1);
    }
    const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
    const sources = new Map(
        BATCH_ALL.map((b) => [b.key, readFileSync(join(SHEETS_DIR, b.file), 'utf8')])
    );
    const { items } = buildAll();
    const rows = diffCatalogItems(catalog, items, sources);
    const text = renderReport(rows);
    if (process.argv.includes('--stdout')) console.log(text);
    else {
        writeFileSync(OUT, text, 'utf8');
        console.log(`Relatório gravado em ${OUT}`);
    }
}
