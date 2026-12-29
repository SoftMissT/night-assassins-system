#!/usr/bin/env node
/**
 * Sincroniza só o custo de PDR do catálogo (module/catalogs/breathings.json, campo `levels[i].cost`) com os Itens
 * gerados das fichas. Decisão do operador: "o custo de PDR é o que está no markdown".
 *
 * Regras (não inventam valor):
 * - Nível com Item de Forma (par por `catalogId`) e `pdr` numérico no Item: grava esse `pdr` no catálogo.
 * - `pdr` nulo no Item (custo variável, "não especificado", sem custo por nível): mantém o catálogo e lista.
 * - Custo composto (Cristais, Raízes, Pétalas, PDV, manutenção, "por turno"): mantém o número e lista.
 * - Lacuna na ficha: mantém o catálogo e lista.
 * - Nada além de `cost` muda: nome, dano, desbloqueio e demais campos ficam como estão.
 *
 * A escrita troca só o número do `"cost"` no texto do arquivo (o arquivo tem escapes e formatação própria,
 * que JSON.stringify não reproduz). Depois da escrita, confere-se que só os custos mudaram.
 *
 * Uso: node tools/sync-catalogo-pdr.mjs              (grava o catálogo, tools/relatorio-pdr-sync.md e imprime)
 *      node tools/sync-catalogo-pdr.mjs --dry-run    (planeja, imprime e grava só o relatório)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { catalogIdOfFormItem } from '../module/core/breathing.mjs';
import { buildAll, sheetsAvailable, SHEETS_DIR } from './build-formas-sources.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CATALOG = join(ROOT, 'module', 'catalogs', 'breathings.json');
export const REPORT = join(ROOT, 'tools', 'relatorio-pdr-sync.md');

/**
 * Custo composto: o número da ficha não é um PDR único por nível. Só estes padrões contam como composto:
 * - "N PDR para ativar + M PDR por turno" (ativação mais custo por uso);
 * - custo em recurso próprio (Cristais, Raízes, Pétalas) ou "custo de manutenção";
 * - custo em PDV por turno ("gastar N PDV por turno").
 * "Causa 6d10 de dano por turno. 6 PDR." é custo fixo de 6 PDR, não composto.
 */
const COMPOSITE_PATTERNS = [
    /\bPDR\s+(?:para\s+ativar|na\s+ativa[cç][aã]o)\s*\+\s*\d+\s*PDR/i,
    /\+\s*\d+\s*PDR\s+(?:por|a\s+cada)\s+(?:turno|rodada|uso|ativa[cç][aã]o)/i,
    /\b\d+\s*(?:cristais?|ra[ií]zes?|p[ée]talas?)\b/i,
    /custo\s+de\s+manuten[cç][aã]o/i,
    /\b(?:gastar|pagar|pagando|custa)\s+\d+\s*PDV\s+por\s+turno/i,
];

/** `true` quando a nota do nível descreve um custo composto (não mexe no número). */
export const isComposite = (note) => COMPOSITE_PATTERNS.some((re) => re.test(String(note ?? '')));

/**
 * Exceções de custo variável ou condicional: o Item grava um número que a fonte não dá como custo do nível.
 * Ficam como estão no catálogo (decisão do coordenador, 2026-12-28), com a linha da fonte:
 * - flores_01 N2–N4 (Respiração das Flores.md:L62-L86): "pagando 1 PDR por semente ativada"; N2–N4 são o número de sementes.
 * - tempo_08 N3–N4 (Respiração do Tempo.md:L192-L220): "Pode gastar 2 PDR para receber +3", custo por uso; o nível não tem custo fixo.
 */
export const CUSTO_VARIAVEL_FONTE = Object.freeze([
    'flores_01 N2',
    'flores_01 N3',
    'flores_01 N4',
    'tempo_08 N3',
    'tempo_08 N4',
]);

/** Quebra o catálogo em pares de Forma (catálogo x Item) e classifica cada nível. */
export function planPdrSync(catalog, items) {
    const plan = { changes: [], kept: [], composite: [], ambiguous: [], gap: [], noItem: [], noLevel: [], equal: 0, uncertainReadings: [] };
    for (const [key, list] of Object.entries(catalog.forms ?? {})) {
        for (const c of list) {
            const f = items.find((i) => i.type === 'form' && catalogIdOfFormItem(i.system) === c.id);
            if (!f) {
                plan.noItem.push(`${c.id}: "${c.name}" sem Item de Forma (passiva, combo ou só no catálogo)`);
                continue;
            }
            const sheet = f.system.sheet;
            if (f.system.uncertain.some((u) => /PDR/i.test(u)))
                plan.uncertainReadings.push(`${c.id} "${f.system.name}" (${sheet}): ${f.system.uncertain.filter((u) => /PDR/i.test(u)).join(' | ')}`);
            (c.levels ?? []).forEach((cl) => {
                // Nível pelo campo `level` do catálogo (não pela posição: a Água 10 do catálogo começa no nível 2).
                const n = Number(cl.level);
                const il = f.system.levels[n - 1];
                if (!il || il.level !== n) return void plan.noLevel.push(`${c.id}: nível ${cl.level} do catálogo sem nível correspondente no Item`);
                const where = { key, id: c.id, name: f.system.name, level: n, sheet, before: cl.cost };
                if (il.gap === 'intencional') return plan.gap.push({ ...where, reason: 'lacuna na ficha' });
                if (il.cost.pdr === null) return plan.kept.push({ ...where, reason: 'custo nulo no Item (ficha sem custo numérico)', note: il.note });
                if (isComposite(il.note)) return plan.composite.push({ ...where, reason: 'custo composto', note: il.note });
                if (CUSTO_VARIAVEL_FONTE.includes(`${c.id} N${n}`))
                    return plan.composite.push({ ...where, reason: 'custo variável ou condicional (exceção registrada, fonte)', note: il.note });
                if (cl.cost === il.cost.pdr) return void (plan.equal += 1);
                // Variações ou modos com custo diferente para o mesmo nível: o catálogo tem um custo só por nível, então não escolhe.
                const siblings = f.system.groupKey
                    ? items.filter((i) => i.type === 'form' && i.system.groupKey === f.system.groupKey && i._id !== f._id)
                    : [];
                const rival = [
                    ...new Set([
                        il.cost.pdr,
                        ...f.system.variants
                            .map((v) => v.levels[n - 1])
                            .filter((l) => l && l.gap === '' && l.cost.pdr !== null)
                            .map((l) => l.cost.pdr),
                        ...siblings
                            .map((s) => s.system.levels[n - 1])
                            .filter((l) => l && l.gap === '' && l.cost.pdr !== null)
                            .map((l) => l.cost.pdr),
                    ]),
                ];
                const modes = f.system.uncertain.some((u) => /dois conjuntos|custos próprios|duas variações/i.test(u));
                if (rival.length > 1 || modes)
                    return plan.ambiguous.push({ ...where, item: il.cost.pdr, reason: `custos concorrentes na ficha (${rival.join(' / ') || 'modos'})`, note: il.note });
                plan.changes.push({ ...where, after: il.cost.pdr, note: il.note });
            });
        }
    }
    return plan;
}

/** Divergências que o teste cobra: nível com Item numérico (não composto) cujo custo do catálogo é outro. */
export function pdrDivergences(catalog, items) {
    const plan = planPdrSync(catalog, items);
    return plan.changes.map((c) => `${c.id} N${c.level}: catálogo ${c.before} x Item ${c.after}`);
}

/**
 * Troca só o número de `"cost"` de cada nível no texto do catálogo. Localiza o bloco do Id e o `"level": N` dentro
 * dele (até o próximo Id). Lança erro se o Id não existe uma vez só ou o nível não é achado.
 */
export function applyPdrChanges(raw, changes) {
    let text = raw;
    for (const ch of changes) {
        const idRe = new RegExp(`"id":\\s*"${ch.id}"`, 'g');
        const ids = [...text.matchAll(idRe)];
        if (ids.length !== 1) throw new Error(`Id ausente ou repetido: ${ch.id}`);
        const first = ids[0].index;
        const nextIdAt = text.slice(first + 1).search(/"id":\s*"/);
        const end = nextIdAt < 0 ? text.length : first + 1 + nextIdAt;
        const levelRe = new RegExp(`"level":\\s*${ch.level}\\s*,`, 'g');
        levelRe.lastIndex = first;
        const lv = levelRe.exec(text);
        if (!lv || lv.index > end) throw new Error(`nível ${ch.level} não achado em ${ch.id}`);
        const costRe = /("cost":\s*)(-?\d+)/g;
        costRe.lastIndex = lv.index;
        const m = costRe.exec(text);
        if (!m || m.index > end) throw new Error(`"cost" não achado em ${ch.id} N${ch.level}`);
        if (Number(m[2]) !== ch.before) throw new Error(`${ch.id} N${ch.level}: cost atual ${m[2]} diferente do planejado ${ch.before}`);
        // Só o número é trocado: o prefixo "cost": e o espaçamento original ficam como estão.
        text = text.slice(0, m.index + m[1].length) + String(ch.after) + text.slice(m.index + m[0].length);
    }
    return text;
}

/** Relatório em Markdown: antes e depois por Forma e nível, e os casos mantidos. */
export function renderPdrReport(plan) {
    const L = [];
    L.push('# Sincronização do custo de PDR: catálogo x fichas');
    L.push('');
    L.push('Gerado por `node tools/sync-catalogo-pdr.mjs`. Não edite à mão: rode o script de novo.');
    L.push('');
    L.push('Regra: o custo de PDR é o que está no markdown da ficha (decisão do operador). Só o campo `cost` de `levels` do catálogo muda; nome, dano, desbloqueio e demais campos ficam como estão.');
    L.push('');
    L.push('## Resumo');
    L.push('');
    L.push(`- Gravados (antes -> depois): ${plan.changes.length}.`);
    L.push(`- Já iguais ao Item: ${plan.equal}.`);
    L.push(`- Mantidos por custo nulo no Item (sem número na ficha): ${plan.kept.length}.`);
    L.push(`- Mantidos por custo composto (número não muda): ${plan.composite.length}.`);
    L.push(`- Mantidos por custos concorrentes (variações ou modos com custo diferente): ${plan.ambiguous.length}.`);
    L.push(`- Lacunas na ficha (catálogo mantido): ${plan.gap.length}.`);
    L.push(`- Formas do catálogo sem Item de Forma: ${plan.noItem.length}.`);
    L.push(`- Níveis do catálogo sem nível correspondente no Item: ${plan.noLevel.length}.`);
    L.push(`- Itens com leitura de PDR marcada como incerta: ${plan.uncertainReadings.length}.`);
    L.push('');
    L.push('## Gravados: antes -> depois');
    L.push('');
    L.push('| Forma (id) | Nome da ficha | Nível | Antes | Depois | Ficha |');
    L.push('|---|---|---:|---:|---:|---|');
    for (const c of plan.changes) L.push(`| ${c.id} | ${c.name} | ${c.level} | ${c.before} | ${c.after} | ${c.sheet} |`);
    L.push('');
    const block = (title, list, fmt) => {
        L.push(`## ${title}`);
        L.push('');
        if (!list.length) L.push('Nenhum.');
        for (const x of list) L.push(`- ${fmt(x)}`);
        L.push('');
    };
    block('Mantidos: custo nulo no Item', plan.kept, (x) => `${x.id} N${x.level} "${x.name}" (${x.sheet}): catálogo ${x.before}, ficha sem custo numérico`);
    block('Mantidos: custo composto', plan.composite, (x) => `${x.id} N${x.level} "${x.name}" (${x.sheet}): catálogo ${x.before}; ficha: "${String(x.note).slice(0, 160)}"`);
    block('Mantidos: custos concorrentes (variações ou modos)', plan.ambiguous, (x) => `${x.id} N${x.level} "${x.name}" (${x.sheet}): catálogo ${x.before}; Item principal ${x.item}; ${x.reason}`);
    block('Lacunas (catálogo mantido)', plan.gap, (x) => `${x.id} N${x.level} "${x.name}": catálogo ${x.before}, ficha: lacuna`);
    block('Formas do catálogo sem Item de Forma (fora da regra)', plan.noItem, (x) => x);
    block('Níveis do catálogo sem nível correspondente no Item', plan.noLevel, (x) => x);
    block('Leituras de PDR marcadas como incertas no Item (aplicadas, para revisão)', plan.uncertainReadings, (x) => x);
    return L.join('\n');
}

/* Só o `main` lê as fichas, escreve o catálogo e o relatório. Importar (testes) não toca em arquivo. */
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
    if (!sheetsAvailable()) {
        console.error(`Pasta de fichas ausente (fonte canônica, fora do Git): ${SHEETS_DIR}`);
        process.exit(1);
    }
    const dryRun = process.argv.includes('--dry-run');
    const raw = readFileSync(CATALOG, 'utf8');
    const catalog = JSON.parse(raw);
    const { items } = buildAll();
    const plan = planPdrSync(catalog, items);
    const report = renderPdrReport(plan);
    if (!dryRun && plan.changes.length) {
        const next = applyPdrChanges(raw, plan.changes);
        // Confere: o novo texto só difere do antigo nos números de "cost" trocados.
        const after = JSON.parse(next);
        for (const ch of plan.changes) {
            const c = after.forms[ch.key]?.find((x) => x.id === ch.id);
            if (c?.levels[ch.level - 1].cost !== ch.after) throw new Error(`verificação falhou: ${ch.id} N${ch.level}`);
        }
        const strip = (s) => s.replace(/"cost": -?\d+/g, '"cost": #');
        if (strip(next) !== strip(raw)) throw new Error('verificação falhou: algo além do custo mudou');
        writeFileSync(CATALOG, next, 'utf8');
    }
    writeFileSync(REPORT, report, 'utf8');
    console.log(report);
    const catalogNote = dryRun
        ? 'Dry-run: catálogo não gravado.'
        : plan.changes.length
          ? `Catálogo gravado (${plan.changes.length} custos): ${CATALOG}`
          : `Catálogo sem alteração (nenhum custo numérico divergente e não ambíguo): ${CATALOG}`;
    console.error(`\n${catalogNote}\nRelatório: ${REPORT}`);
}
