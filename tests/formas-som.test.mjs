/**
 * Respiração do Som: contrato do builder tipado (tools/lib/tipadas/som.mjs) contra a ficha.
 *
 * - Contagem: 8 Estilos (títulos "Nº Estilo" da ficha) e 8 passivas (Partitura Musical e as técnicas de Partitura).
 *   Tomorrowland é combo com 4 níveis (a ficha não numera a técnica final).
 * - Todo Item passa em validateSystem, o mesmo conferido por tools/build-formas-sources.mjs.
 * - Custo e dados seguem a regra do integrador (tests/formas-tipadas.test.mjs).
 * - Tabelas literais de 4 níveis para três Estilos: Rugido (PDR e 1d4/1d6/2d4/2d6), Sinfonia das Cordas (Sonoro) e
 *   Sinfonia Imortal (Cortante). Tomorrowland gasta todos os 200 BPM e tem 2 níveis de Exaustão após a execução.
 *
 * Pula quando plans/docs-sistema (fora do Git) não tem a ficha completa, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SOM from '../tools/lib/tipadas/som.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const FICHA = join(DOCS_ROOT, '03 - Respirações', SOM.FILE);
const ficha = () => readFileSync(FICHA, 'utf8');
const linhas = () => ficha().split(/\r?\n/);
let cache = null;
const built = () => (cache ??= buildTyped(SOM, ficha()));
const forms = () => built().items.filter((i) => i.type === 'form');
const combos = () => built().items.filter((i) => i.type === 'form-combo');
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
const dadosTipados = (l) => [...new Set([...l.damage.map((d) => d.dice), ...l.apply.map((a) => a.dice), ...l.resource.map((r) => r.dice), ...l.buff.map((b) => b.dice)].filter(Boolean))].sort();

describe('Respiração do Som: contrato tipado', sourceOpts({}), () => {
    test('contagem de Estilos e passivas bate com a ficha', () => {
        const titulos = [...ficha().matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulos, [1, 2, 3, 4, 5, 6, 7, 8]);
        assert.equal(forms().length, titulos.length);
        assert.equal(combos().length, 1, 'Tomorrowland');
        assert.equal(passivas().length, 8);
    });

    test('todo Item passa em validateSystem', () => {
        for (const it of built().items) assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
    });

    test('todo nível tem source; custo e dados batem com as linhas citadas (regra do integrador)', () => {
        for (const it of [...forms(), ...combos()]) {
            for (const l of it.system.levels) {
                assert.ok(l.source, `${it.name} nível ${l.level} sem source`);
                if (l.gap === 'intencional') continue;
                const cited = citadas(l.source);
                assert.equal(l.cost.pdr, ultimoPdr(cited), `${it.name} N${l.level}: custo`);
                assert.deepEqual(dadosTipados(l), dadosDasLinhas(cited), `${it.name} N${l.level}: dados`);
            }
        }
    });

    test('Rugido: PDR 2/3/4/5 e dado Concussão 1d4/1d6/2d4/2d6 (ficha L131-L137)', () => {
        const r = forma('som.1');
        assert.deepEqual(r.levels.map((l) => l.cost.pdr), [2, 3, 4, 5]);
        assert.deepEqual(r.levels.map((l) => l.damage[0].dice), ['1d4', '1d6', '2d4', '2d6']);
        assert.ok(hasNorm(linhas()[130], '+1d4 Concussão'));
    });

    test('Sinfonia das Cordas Estridentes: PDR 3/4/5/6 e Sonoro 2d6/2d8/3d8/4d8 (ficha L234-L240)', () => {
        const c = forma('som.5');
        assert.deepEqual(c.levels.map((l) => l.cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual(c.levels.map((l) => l.damage[0].dice), ['2d6', '2d8', '3d8', '4d8']);
        assert.ok(c.levels.every((l) => l.damage[0].type === 'Sonoro'));
    });

    test('Sinfonia Imortal: PDR 4/5/6/8 e Cortante 2d6/2d8/3d8/4d8 (ficha L257-L263)', () => {
        const s = forma('som.6');
        assert.deepEqual(s.levels.map((l) => l.cost.pdr), [4, 5, 6, 8]);
        assert.deepEqual(s.levels.map((l) => l.damage[0].dice), ['2d6', '2d8', '3d8', '4d8']);
        assert.ok(s.levels.every((l) => l.damage[0].type === 'Cortante'));
    });

    test('Tomorrowland gasta todos os 200 BPM e 2 níveis de Exaustão após a execução', () => {
        const t = combos()[0];
        assert.equal(t.name, 'Técnica Final da Partitura - Tomorrowland');
        assert.deepEqual(t.system.levels.map((l) => l.level), [1, 2, 3, 4]);
        const extras = t.system.levels[0].cost.extras;
        assert.equal(extras.find((e) => e.resource === 'BPM').amount, 200);
        assert.equal(extras.find((e) => e.resource === 'BPM').all, true);
        assert.equal(extras.find((e) => e.kind === 'exaustao').amount, 2);
    });

    test('lacuna: a 8ª Forma só existe no Nível 4 (requisito, L313); N1 a N3 são exceção declarada, sem a palavra "Indisponível" na ficha', () => {
        const r = forma('som.8');
        assert.deepEqual(r.levels.map((l) => l.gap ?? ''), ['intencional', 'intencional', 'intencional', '']);
        assert.match(linhas()[312], /Nível 4 de Respiração/);
        assert.equal(r.requiredBreathingLevel, 4);
    });

    test('cada Estilo tem níveis 1 a 4 em ordem', () => {
        for (const it of forms()) assert.deepEqual(it.system.levels.map((l) => l.level), [1, 2, 3, 4], it.name);
    });
});
