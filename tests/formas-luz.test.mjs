/**
 * Respiração da Luz: contrato do builder tipado (tools/lib/tipadas/luz.mjs) contra a ficha.
 *
 * - Contagem: 7 Formas (títulos "Nª Forma" da ficha) e 2 passivas (Reflexo Inalcançável e Vertigem).
 * - Todo Item passa em validateSystem, o mesmo conferido por tools/build-formas-sources.mjs.
 * - Custo e dados seguem a regra do integrador (tests/formas-tipadas.test.mjs): cost.pdr é a última menção "N PDR"
 *   das linhas citadas, em ordem de documento; os NdM das linhas citadas são os dados tipados do nível.
 * - Tabelas literais de 4 níveis para três Formas: Corta-Luz (PDR e sem dano, L54), Clarificação (PDR e dano da arma
 *   −2, L130) e Lampejo (PDR, sem dano).
 *
 * Pula quando plans/docs-sistema (fora do Git) não tem a ficha completa, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as LUZ from '../tools/lib/tipadas/luz.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const FICHA = join(DOCS_ROOT, '03 - Respirações', LUZ.FILE);
const ficha = () => readFileSync(FICHA, 'utf8');
const linhas = () => ficha().split(/\r?\n/);
let cache = null;
const built = () => (cache ??= buildTyped(LUZ, ficha()));
const forms = () => built().items.filter((i) => i.type === 'form');
const passivas = () => built().items.filter((i) => i.type === 'breathing-passive');
const forma = (itemKey) => forms().find((i) => i.system.itemKey === itemKey).system;
/** Linhas citadas por um nível, com o número (1-based). */
const citadas = (source) => [...source.matchAll(/:L(\d+)/g)].map((m) => ({ n: Number(m[1]), raw: linhas()[Number(m[1]) - 1] ?? '' }));
/** Regra do integrador: última menção "N PDR" em ordem de documento, sem "recupera", "custo de manutenção" e "por contra-impacto". */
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
/** Exceção declarada (o integrador precisa da mesma): luz.5 N2 a N4 citam o dado do teste do inimigo (1d12, 1d10 ou 1d8 no lugar do 1d20, L166-L170). Não é dano; fica em unresolved, sem campo no contrato. */
const EXCECAO_DADOS = new Map([['luz.5', [2, 3, 4]]]);
const dadosTipados = (l) => [...new Set([...l.damage.map((d) => d.dice), ...l.apply.map((a) => a.dice), ...l.resource.map((r) => r.dice), ...l.buff.map((b) => b.dice)].filter(Boolean))].sort();

describe('Respiração da Luz: contrato tipado', sourceOpts({}), () => {
    test('contagem de Formas e passivas bate com a ficha', () => {
        const titulos = [...ficha().matchAll(/^## (\d+)ª Forma/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulos, [1, 2, 3, 4, 5, 6, 7]);
        assert.equal(forms().length, titulos.length);
        assert.equal(passivas().length, 2);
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

    test('Corta-Luz: PDR 2/2/3/3 e nenhum dano nos quatro níveis (ficha L54)', () => {
        const c = forma('luz.1');
        assert.deepEqual(c.levels.map((l) => l.cost.pdr), [2, 2, 3, 3]);
        assert.deepEqual(c.levels.map((l) => l.damage.length), [0, 0, 0, 0]);
        assert.ok(hasNorm(linhas()[53], 'não causa dano'));
    });

    test('Clarificação: PDR 4/5/6/7 e dano da arma reduzido em 2 em todos os níveis (ficha L130)', () => {
        const c = forma('luz.4');
        assert.deepEqual(c.levels.map((l) => l.cost.pdr), [4, 5, 6, 7]);
        for (const l of c.levels) {
            assert.equal(l.damage[0].type, 'da-arma');
            assert.equal(l.damage[0].flat, -2, `N${l.level}`);
        }
        assert.ok(hasNorm(linhas()[129], 'reduzido em 2'));
    });

    test('Lampejo: PDR 3/4/5/6 e nenhum dano (ficha L228-L234)', () => {
        const c = forma('luz.7');
        assert.deepEqual(c.levels.map((l) => l.cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual(c.levels.map((l) => l.damage.length), [0, 0, 0, 0]);
    });

    test('cada Item tem níveis 1 a 4 em ordem', () => {
        for (const it of forms()) assert.deepEqual(it.system.levels.map((l) => l.level), [1, 2, 3, 4], it.name);
    });
});
