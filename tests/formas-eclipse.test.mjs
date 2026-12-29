/**
 * Respiração do Eclipse: contrato do builder tipado (tools/lib/tipadas/eclipse.mjs) contra a ficha.
 *
 * - Contagem: 5 Formas (títulos "Nª Forma" da ficha); o Eclipse Verdadeiro (5ª) tem duas Variações (Lunar e Solar),
 *   cada uma um Item com o mesmo groupKey, então são 6 Itens de Forma. Passivas: Conceptáculo Penumbral, Transformação
 *   Demoníaca (evento excepcional) e Regras Gerais.
 * - Todo Item passa em validateSystem, o mesmo conferido por tools/build-formas-sources.mjs.
 * - Custo e dados seguem a regra do integrador (tests/formas-tipadas.test.mjs).
 * - Tabelas literais de 4 níveis: Luz e Sombra (PDR e 2d6/2d8/3d6/3d8), Eclipse Escaldante (PDR e 1d4/1d6/1d6/1d8) e
 *   Pseudo-Anoitecer (PDR e dano só nos níveis 2 e 4).
 * - Supressão de Kekkijutsu é tipada só nos Níveis 1 e 2 (dois golpes); os Níveis 3 e 4 pedem três (L253-L255).
 *
 * Pula quando plans/docs-sistema (fora do Git) não tem a ficha completa, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as ECLIPSE from '../tools/lib/tipadas/eclipse.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const FICHA = join(DOCS_ROOT, '03 - Respirações', ECLIPSE.FILE);
const ficha = () => readFileSync(FICHA, 'utf8');
const linhas = () => ficha().split(/\r?\n/);
let cache = null;
const built = () => (cache ??= buildTyped(ECLIPSE, ficha()));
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
/** Exceção declarada: eclipse.1 (União Solar-Lunar) cita os dados das quatro opções de amplificação (dano ou cura, L62-L68). A escolha fica em choice; o dano tipado não é a opção do jogador. */
const EXCECAO_DADOS = new Map([['eclipse.1', [1, 2, 3, 4]]]);
const dadosTipados = (l) => [...new Set([...l.damage.map((d) => d.dice), ...l.apply.map((a) => a.dice), ...l.resource.map((r) => r.dice), ...l.buff.map((b) => b.dice)].filter(Boolean))].sort();

describe('Respiração do Eclipse: contrato tipado', sourceOpts({}), () => {
    test('contagem de Formas (com Variações) e passivas bate com a ficha', () => {
        const titulos = [...ficha().matchAll(/^## (\d+)ª Forma/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulos, [1, 2, 3, 4, 5]);
        assert.equal(forms().length, titulos.length + 1);
        assert.equal(passivas().length, 3);
    });

    test('Variações do Eclipse Verdadeiro compartilham o groupKey', () => {
        assert.equal(forma('eclipse.5.1').groupKey, 'eclipse.5');
        assert.equal(forma('eclipse.5.2').groupKey, 'eclipse.5');
        assert.equal(forma('eclipse.5.1').variantLabel, 'Eclipse Lunar');
        assert.equal(forma('eclipse.5.2').variantLabel, 'Eclipse Solar');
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

    test('Luz e Sombra: PDR 3/4/5/6 e dois cortes 2d6/2d8/3d6/3d8 Cortante (ficha L113-L119)', () => {
        const l = forma('eclipse.2');
        assert.deepEqual(l.levels.map((x) => x.cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual(l.levels.map((x) => x.damage[0].dice), ['2d6', '2d8', '3d6', '3d8']);
        assert.ok(hasNorm(linhas()[112], 'causam 2d6 de Dano Cortante cada'));
    });

    test('Eclipse Escaldante: PDR 3/4/5/6 e golpes 1d4/1d6/1d6/1d8 Cortante (ficha L249-L255)', () => {
        const e = forma('eclipse.4');
        assert.deepEqual(e.levels.map((x) => x.cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual(e.levels.map((x) => x.damage[0].dice), ['1d4', '1d6', '1d6', '1d8']);
        assert.ok(hasNorm(linhas()[248], 'causando 1d4 de Dano Cortante por golpe'));
    });

    test('Eclipse Escaldante: Supressão tipada só nos Níveis 1 e 2 (dois golpes); 3 e 4 pedem três (L253-L255)', () => {
        const e = forma('eclipse.4');
        assert.equal(e.levels[0].apply[0].status, 'supressao_kekkijutsu');
        assert.equal(e.levels[1].apply[0].status, 'supressao_kekkijutsu');
        assert.equal(e.levels[2].apply.length, 0);
        assert.equal(e.levels[3].apply.length, 0);
    });

    test('Pseudo-Anoitecer: PDR 3/4/5/6 e Contracorte nos Níveis 2 (1d4), 3 (1d4 herdado) e 4 (1d6) (ficha L210-L214)', () => {
        const p = forma('eclipse.3');
        assert.deepEqual(p.levels.map((x) => x.cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual(p.levels.map((x) => x.damage[0]?.dice ?? null), [null, '1d4', '1d4', '1d6']);
        assert.equal(p.levels[2].mechanic, 'reacao-contra-ataque');
        assert.equal(p.levels[2].damage[0].type, 'Cortante');
        assert.equal(p.levels[2].damage[0].scope, 'contra-ataque');
        assert.ok(hasNorm(linhas()[209], 'causa 1d4 de Dano Cortante ao atacante'));
    });
});
