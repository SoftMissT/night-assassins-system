/**
 * Respiração da Água: contrato do builder tipado (tools/lib/tipadas/agua.mjs) contra a ficha.
 *
 * - Contagem: 11 Estilos (títulos "Nº Estilo" da ficha) e 1 passiva (Máscara de Porcelana, regra opcional).
 * - Todo Item passa em validateSystem, o mesmo conferido por tools/build-formas-sources.mjs.
 * - Custo e dados seguem a regra do integrador (tests/formas-tipadas.test.mjs).
 * - Tabelas literais de 4 níveis para três Estilos: Barra de Superfície (PDR e 1d6 a 4d6), Torção de Hidromassagem
 *   (PDR e 8d6 a 14d6 + DEX) e Força da Cascata (PDR e 4d6 + 2 × INT). Calmaria e Maré: gap e PDR de ficha.
 *
 * Pula quando plans/docs-sistema (fora do Git) não tem a ficha completa, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as AGUA from '../tools/lib/tipadas/agua.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const FICHA = join(DOCS_ROOT, '03 - Respirações', AGUA.FILE);
const ficha = () => readFileSync(FICHA, 'utf8');
const linhas = () => ficha().split(/\r?\n/);
let cache = null;
const built = () => (cache ??= buildTyped(AGUA, ficha()));
const forms = () => built().items.filter((i) => i.type === 'form');
const passivas = () => built().items.filter((i) => i.type === 'breathing-passive');
const forma = (itemKey) => forms().find((i) => i.system.itemKey === itemKey).system;
const citadas = (source) => [...source.matchAll(/:L(\d+)/g)].map((m) => ({ n: Number(m[1]), raw: linhas()[Number(m[1]) - 1] ?? '' }));
function ultimoPdr(cited) {
    let last = null;
    for (const { raw } of [...cited].sort((a, b) => a.n - b.n)) {
        const custo = raw
            .replace(/recupera\w*[\s*]*\d+[\s*]*PDR\b/gi, '')
            .replace(/Custo de Manuten[^:\n]*:[\s*]*\d+\s*PDR[^.\n]*/gi, '')
            .replace(/\+\s*\d+\s*PDR por Contra-Impacto[^.\n]*/gi, '');
        for (const m of custo.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    }
    return last;
}
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;
const dadosDasLinhas = (cited) => [...new Set(cited.flatMap(({ raw }) => [...raw.replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)].map((m) => m[0])))].sort();
/** Exceção declarada: agua.10 N2 a N4 citam a escalada e o teto por execução (+1d8, +2d8, +3d8; máx. 6d8, 11d8, 16d8; L234-L238). O contrato tipa só o primeiro golpe; a escalada fica em unresolved. */
const EXCECAO_DADOS = new Map([['agua.10', [2, 3, 4]]]);
const dadosTipados = (l) => [...new Set([...l.damage.map((d) => d.dice), ...l.apply.map((a) => a.dice), ...l.resource.map((r) => r.dice), ...l.buff.map((b) => b.dice)].filter(Boolean))].sort();

describe('Respiração da Água: contrato tipado', sourceOpts({}), () => {
    test('contagem de Estilos e passivas bate com a ficha', () => {
        const titulos = [...ficha().matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulos, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
        assert.equal(forms().length, titulos.length);
        assert.equal(passivas().length, 1);
    });

    test('todo Item passa em validateSystem', () => {
        for (const it of built().items) assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
    });

    test('todo nível tem source; custo e dados batem com as linhas citadas (regra do integrador)', () => {
        for (const it of forms()) {
            for (const l of it.system.levels) {
                assert.ok(l.source, `${it.name} nível ${l.level} sem source`);
                if (l.gap === 'intencional') continue;
                const cited = citadas(l.source);
                assert.equal(l.cost.pdr, ultimoPdr(cited), `${it.name} N${l.level}: custo`);
                if (!(EXCECAO_DADOS.get(it.system.itemKey) ?? []).includes(l.level))
                    assert.deepEqual(dadosTipados(l), dadosDasLinhas(cited), `${it.name} N${l.level}: dados`);
            }
        }
    });

    test('Barra de Superfície: PDR 1/2/3/3 e dano extra 1d6/2d6/3d6/4d6 (ficha L36-L42)', () => {
        const b = forma('agua.1');
        assert.deepEqual(b.levels.map((l) => l.cost.pdr), [1, 2, 3, 3]);
        assert.deepEqual(b.levels.map((l) => l.damage[0].dice), ['1d6', '2d6', '3d6', '4d6']);
        assert.ok(hasNorm(linhas()[35], 'Acrescenta 1d6 de dano'));
    });

    test('Torção de Hidromassagem: PDR 4/4/5/6 e 8d6/10d6/12d6/14d6 + DEX (ficha L140-L146)', () => {
        const t = forma('agua.6');
        assert.deepEqual(t.levels.map((l) => l.cost.pdr), [4, 4, 5, 6]);
        assert.deepEqual(t.levels.map((l) => l.damage[0].dice), ['8d6', '10d6', '12d6', '14d6']);
        assert.ok(t.levels.every((l) => l.damage[0].attrs.join() === 'DEX'));
    });

    test('Força da Cascata: PDR 5/5/6/6 e 4d6 + 2 × INT nos quatro níveis (ficha L184-L190)', () => {
        const f = forma('agua.8');
        assert.deepEqual(f.levels.map((l) => l.cost.pdr), [5, 5, 6, 6]);
        assert.deepEqual(f.levels.map((l) => l.damage[0].dice), ['4d6', '4d6', '4d6', '4d6']);
        assert.ok(f.levels.every((l) => l.damage[0].attrs.join() === 'INT,INT'));
        assert.ok(hasNorm(linhas()[183], 'Causa 4d6 + 2 × INT de dano'));
    });

    test('Níveis 1 indisponíveis no 5º, 10º e 11º Estilos (gap intencional)', () => {
        for (const k of ['agua.5', 'agua.10', 'agua.11']) assert.equal(forma(k).levels[0].gap, 'intencional', k);
    });

    test('Maré Impressionante custa 1 PDR em todos os níveis', () => {
        assert.deepEqual(forma('agua.4').levels.map((l) => l.cost.pdr), [1, 1, 1, 1]);
    });
});
