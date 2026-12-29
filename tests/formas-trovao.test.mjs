/**
 * Respiração do Trovão: auditoria do builder tipado existente (tools/lib/tipadas/trovao.mjs) contra a ficha.
 *
 * O builder já estava no repositório; este arquivo só confere, sem editá-lo. As asserções seguem a ficha
 * (plans/docs-sistema), lida por inteiro nesta auditoria: uma divergência aparece como falha com a linha da fonte.
 *
 * - Contagem: 7 Estilos (títulos "Nº Estilo"); 11 Itens de Forma (1º Estilo tem 3 Variações; 4º e 6º têm 2 Usos);
 *   6 passivas (God Speed, Acúmulo de Energia, Reação em Cadeia, Cor dos Raios, Overpower e Eletrocutado).
 * - Todo Item passa em validateSystem; custo e dados seguem a regra do integrador (tests/formas-tipadas.test.mjs).
 * - Tabelas literais de 4 níveis (PDR e dados) para o 1º Estilo Padrão, a Esfera de Raios, o Enxame de Relâmpagos e o
 *   Relâmpago Caloroso; o Hachiren e o Deus do Trovão têm lacunas nos níveis 1 e 2 (ficha L104-L106, L482-L484).
 * - Divergência conhecida (todo): a citação do nível começa pela linha geral do Estilo (ex.: L132 "Requisito"), não
 *   pela linha do próprio nível; o valor está certo, a `note` mostra a linha errada.
 *
 * Pula quando plans/docs-sistema (fora do Git) não tem a ficha completa, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as TROVAO from '../tools/lib/tipadas/trovao.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const FICHA = join(DOCS_ROOT, '03 - Respirações', TROVAO.FILE);
const ficha = () => readFileSync(FICHA, 'utf8');
const linhas = () => ficha().split(/\r?\n/);
let cache = null;
const built = () => (cache ??= buildTyped(TROVAO, ficha()));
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
const dadosTipados = (l) => [...new Set([...l.damage.map((d) => d.dice), ...l.apply.map((a) => a.dice), ...l.resource.map((r) => r.dice), ...l.buff.map((b) => b.dice)].filter(Boolean))].sort();

describe('Respiração do Trovão: auditoria do builder tipado', sourceOpts({}), () => {
    test('contagem de Estilos, Itens de Forma e passivas bate com a ficha', () => {
        const titulos = [...ficha().matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulos, [1, 2, 3, 4, 5, 6, 7]);
        // 1º: 3 Variações; 4º: 2 Usos; 6º: 2 Usos; demais: 1 Item cada.
        assert.equal(forms().length, 11);
        assert.equal(passivas().length, 6);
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
                assert.deepEqual(dadosTipados(l), dadosDasLinhas(cited), `${it.name} N${l.level}: dados`);
            }
        }
    });

    test('1º Estilo Padrão: PDR 3/3/4/4 e dano 1d6/2d6/3d6/4d6 Cortante (ficha L54-L60)', () => {
        const p = forma('trovao.1.1');
        assert.deepEqual(p.levels.map((l) => l.cost.pdr), [3, 3, 4, 4]);
        assert.deepEqual(p.levels.map((l) => l.damage[0].dice), ['1d6', '2d6', '3d6', '4d6']);
        assert.ok(p.levels.every((l) => l.damage[0].type === 'Cortante'));
        assert.ok(hasNorm(linhas()[53], 'causa 1d6 de Dano Cortante'));
    });

    test('1º Estilo Hachiren: lacunas nos Níveis 1 e 2; PDR 8 e 1d4/1d6 Cortante nos Níveis 3 e 4 (ficha L104-L110)', () => {
        const h = forma('trovao.1.3');
        assert.deepEqual(h.levels.map((l) => l.gap ?? ''), ['intencional', 'intencional', '', '']);
        assert.deepEqual(h.levels.slice(2).map((l) => l.cost.pdr), [8, 8]);
        // O primeiro dano do Nível é o da arma (sem dado); o dado de cada golpe adicional vem depois.
        assert.deepEqual(h.levels.slice(2).map((l) => l.damage.find((d) => d.dice).dice), ['1d4', '1d6']);
    });

    test('2º Estilo Esfera de Raios: PDR 5 nos quatro níveis e dano 1d4/1d6/1d6/1d8 Cortante (ficha L140-L146)', () => {
        const e = forma('trovao.2');
        assert.deepEqual(e.levels.map((l) => l.cost.pdr), [5, 5, 5, 5]);
        assert.deepEqual(e.levels.map((l) => l.damage[0].dice), ['1d4', '1d6', '1d6', '1d8']);
        assert.ok(hasNorm(linhas()[139], 'causando 1d4 de Dano Cortante'));
    });

    test('3º Estilo Enxame de Relâmpagos: lacuna no Nível 1; PDR 5 e dano 4d6/5d6/7d6 Cortante (ficha L274-L278)', () => {
        const e = forma('trovao.3');
        assert.equal(e.levels[0].gap, 'intencional');
        assert.deepEqual(e.levels.slice(1).map((l) => l.cost.pdr), [5, 5, 5]);
        assert.deepEqual(e.levels.slice(1).map((l) => l.damage[0].dice), ['4d6', '5d6', '7d6']);
        assert.ok(hasNorm(linhas()[273], 'causando 4d6 de Dano Cortante'));
    });

    test('5º Estilo Relâmpago Caloroso: PDR 2/3/4/4 e 1d6 Trovejante em todos os níveis (ficha L340-L346)', () => {
        const r = forma('trovao.5');
        assert.deepEqual(r.levels.map((l) => l.cost.pdr), [2, 3, 4, 4]);
        assert.deepEqual(r.levels.map((l) => l.damage[0].dice), ['1d6', '1d6', '1d6', '1d6']);
        assert.ok(r.levels.every((l) => l.damage[0].type === 'Trovejante'));
    });

    test('7º Estilo Deus do Trovão: lacunas nos Níveis 1 e 2; PDR 7; perda de PDV do praticante (1d6/1d4) é self (ficha L486-L488)', () => {
        const d = forma('trovao.7');
        assert.deepEqual(d.levels.slice(0, 2).map((l) => l.gap), ['intencional', 'intencional']);
        assert.deepEqual(d.levels.slice(2).map((l) => l.cost.pdr), [7, 7]);
        const perda = d.levels.slice(2).map((l) => l.damage.find((x) => x.scope === 'self'));
        assert.deepEqual(perda.map((p) => p.dice), ['1d6', '1d4']);
        assert.ok(perda.every((p) => p.ignoresResistance === true), 'não pode ser reduzido por Resistência a Dano (L490)');
    });

    test('6º Estilo 1º Uso (Turbilhão de Trovões): PDR 4 para ativar e 1d6 Trovejante + 1d6/2d6/3d6/4d6 Cortante (ficha L386-L392)', () => {
        const t = forma('trovao.6.1');
        assert.deepEqual(t.levels.map((l) => l.cost.pdr), [4, 4, 4, 4]);
        assert.deepEqual(t.levels.map((l) => l.damage[1].dice), ['1d6', '2d6', '3d6', '4d6']);
        assert.ok(t.levels.every((l) => l.damage[0].dice === '1d6' && l.damage[0].type === 'Trovejante'));
    });

    test('2º Estilo: a citação de cada nível começa pela linha do próprio nível (L140/L142/L144/L146), não pelo Requisito (L132)', () => {
        const niveis = forma('trovao.2').levels;
        assert.match(citadas(niveis[0].source)[0].raw, /causando 1d4 de Dano Cortante/);
        assert.deepEqual(
            niveis.map((l) => citadas(l.source)[0].n),
            [140, 142, 144, 146]
        );
    });
});
