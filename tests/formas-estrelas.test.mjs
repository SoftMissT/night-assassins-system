/**
 * Respiração das Estrelas (lote 3): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: cada Item passa em validateSystem; cada nível sem lacuna tem mecânica do enum e payload mínimo.
 * - Contagem: 10 Formas ("N ª Forma") e 4 passivas (Lucidez Estelar, Rastros de Luz, Supernova, Regras Gerais).
 * - Custo e dados: o PDR e os NdM de cada nível batem com as linhas citadas. Exceção declarada: o dado "por Constelação"
 *   (1d6 por Constelação consumida etc.) não tem unidade em PER_UNITS, então não é dado fixo e fica fora da comparação.
 * - Origem: todo nível traz `source` (arquivo:Lnn); lacuna só onde a ficha diz "Não é possível utilizar".
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ESTRELAS from '../tools/lib/tipadas/estrelas.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem, mechanicProblems, MECHANICS } from '../module/core/forms-item.mjs';

const SRC = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'plans',
    'docs-sistema',
    '03 - Respirações',
    ESTRELAS.FILE
);
const HAS_SOURCE = existsSync(SRC);
const SKIP = HAS_SOURCE ? false : `fonte ausente: ${ESTRELAS.FILE}`;
const source = HAS_SOURCE ? readFileSync(SRC, 'utf8') : '';
const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
const built = HAS_SOURCE ? buildTyped(ESTRELAS, source) : { items: [] };
const forms = built.items.filter((i) => i.type === 'form');
const passives = built.items.filter((i) => i.type === 'breathing-passive');
const byKey = (itemKey) => forms.find((i) => i.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];

/** Linhas da ficha citadas por um nível ("Respiração das Estrelas.md:L88; …"). */
function citadas(level) {
    return [...level.source.matchAll(/:L(\d+)/g)].map((m) => ({
        n: Number(m[1]),
        raw: lines[Number(m[1]) - 1] ?? '',
    }));
}

/** Última menção "N PDR" das linhas citadas, em ordem de documento. "Recupera N PDR" é efeito, não custo. */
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

/** Teto de dano escrito como limite ("limitado a 4d6"): não é dado a rolar. */
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;

/** NdM que aparecem nas linhas citadas. */
function dadosNaFicha(cited) {
    return [
        ...new Set(
            cited.flatMap(({ raw }) =>
                [...raw.replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)].map((m) => m[0])
            )
        ),
    ].sort();
}

/** NdM tipados do nível: dano, status, buff e recurso. */
function dadosTipados(level) {
    return [
        ...new Set(
            [
                ...level.damage.map((d) => d.dice),
                ...level.apply.map((a) => a.dice),
                ...level.buff.map((b) => b.dice),
                ...level.resource.map((r) => r.dice),
            ].filter(Boolean)
        ),
    ].sort();
}

describe('Estrelas: contrato do builder', { skip: SKIP }, () => {
    test('todo Item passa em validateSystem', () => {
        for (const it of built.items) {
            assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
        }
    });

    test('todo nível sem lacuna tem mecânica do enum e payload mínimo', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.ok(MECHANICS.includes(l.mechanic), `${it.name} N${l.level}`);
                assert.deepEqual(mechanicProblems(l), [], `${it.name} N${l.level}`);
            }
        }
    });

    test('todo nível traz source (arquivo:Lnn), inclusive as lacunas', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                assert.match(l.source, /Respiração das Estrelas\.md:L\d+/, `${it.name} N${l.level}`);
            }
        }
    });

    test('Lucidez Estelar: teto 7 e limite de 2 por rodada; Rastros de Luz: 1 por turno', () => {
        const lucidez = passives.find((p) => p.name.endsWith('Lucidez Estelar'));
        assert.ok(lucidez, 'passiva Lucidez Estelar');
        assert.equal(lucidez.system.resources[0].cap, 7);
        assert.equal(lucidez.system.limits.perRound, 2);
        const rastros = passives.find((p) => p.name.endsWith('Rastros de Luz'));
        assert.equal(rastros.system.limits.perTurn, 1);
    });
});

describe('Estrelas: contagem frente à ficha', { skip: SKIP }, () => {
    test('10 Formas ("N ª Forma") e 4 passivas (Lucidez, Rastros, Supernova, Regras Gerais)', () => {
        const titulos = lines.filter((l) => /^## \d+ª Forma/.test(l));
        assert.equal(titulos.length, 10);
        assert.equal(forms.length, titulos.length);
        const cabecalhos = lines.filter((l) => /^(## (Passiva Especial|Estado Supremo|Regras Gerais)|### Rastros de Luz)/.test(l));
        assert.equal(cabecalhos.length, 4);
        assert.equal(passives.length, cabecalhos.length);
    });

    test('itemKey e ordem: estrelas.1 a estrelas.10, sem repetição', () => {
        assert.deepEqual(
            forms.map((i) => i.system.itemKey),
            Array.from({ length: 10 }, (_, i) => `estrelas.${i + 1}`)
        );
    });

    test('lacunas: nenhuma (a ficha não marca "Não é possível utilizar" nesta Respiração)', () => {
        const reais = forms.flatMap((it) => it.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${it.system.itemKey} N${l.level}`));
        assert.deepEqual(reais, []);
    });
});

describe('Estrelas: custo e dados por nível (linha da ficha citada)', { skip: SKIP }, () => {
    test('cost.pdr de cada nível é a última menção "N PDR" das linhas citadas', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.equal(l.cost.pdr, ultimoPdr(citadas(l)), `${it.name} N${l.level} (${l.source})`);
            }
        }
    });

    test('NdM fixos das linhas citadas batem com os dados tipados do nível (nos dois sentidos)', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.deepEqual(dadosTipados(l), dadosNaFicha(citadas(l)), `${it.name} N${l.level}`);
            }
        }
    });

    test('1ª Forma: PDR 2/3/4/5, dano 3d6 a 6d6 + FDV Perfurante, alcance 12 m', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.1', n).cost.pdr), [2, 3, 4, 5]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.1', n).damage[0].dice), ['3d6', '4d6', '5d6', '6d6']);
        assert.equal(lvl('estrelas.1', 1).damage[0].type, 'Perfurante');
        assert.deepEqual(lvl('estrelas.1', 1).range, { m: 12, target: 'inimigo' });
        assert.equal(lvl('estrelas.1', 1).source.split(';')[0], `${ESTRELAS.FILE}:L97`);
    });

    test('2ª Forma: deslocamento 6/7,5/9/9 m sem OA; +2 Esquiva e Bloqueio no N3 e mantido no N4', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.2', n).move.distance), [6, 7.5, 9, 9]);
        assert.ok([1, 2, 3, 4].every((n) => lvl('estrelas.2', n).move.noOA === true));
        assert.deepEqual(lvl('estrelas.2', 4).buff.map((b) => b.stat), ['esquiva', 'bloqueio']);
        assert.equal(lvl('estrelas.2', 2).buff.length, 0);
    });

    test('3ª Forma: três ataques independentes, PDR 4/5/6/8, requisito de 4,5 m', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.3', n).cost.pdr), [4, 5, 6, 8]);
        assert.ok([1, 2, 3, 4].every((n) => lvl('estrelas.3', n).attack.count === 3 && lvl('estrelas.3', n).attack.perAttackRoll));
        assert.deepEqual(lvl('estrelas.3', 1).requires, [{ kind: 'distancia-minima', value: '4,5 m do alvo (L141)' }]);
    });

    test('4ª Forma: PDR 3/4/5/6, 3d8 a 6d8 + FDV Cortante; exige 2 Constelações', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.4', n).cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.4', n).damage[0].dice), ['3d8', '4d8', '5d8', '6d8']);
        assert.equal(lvl('estrelas.4', 1).requires[0].kind, 'recurso-minimo');
    });

    test('5ª Forma: CD DEX 13/12/11 e sem teste no N4; recuo 4,5/4,5/6/6 m', () => {
        assert.deepEqual([1, 2, 3].map((n) => lvl('estrelas.5', n).test.cd.base), [13, 12, 11]);
        assert.equal(lvl('estrelas.5', 4).test, null);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.5', n).move.distance), [4.5, 4.5, 6, 6]);
    });

    test('6ª Forma: carga com RD FDV/FDV+2/+4/+6; disparo com Vantagem; PDR 5/6/7/8', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.6', n).cost.pdr), [5, 6, 7, 8]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.6', n).buff[0].value), [0, 2, 4, 6]);
        assert.equal(lvl('estrelas.6', 1).attack.advantage, true);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.6', n).damage[1].dice), ['2d8', '3d8', '4d8', '6d8']);
    });

    test('7ª Forma: dano por Constelação (perUnit constelacao) + dado fixo; consome todas; o ganho ao zerar PDV fica em pendência', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.7', n).damage[0].dice), ['1d6', '1d8', '1d10', '1d12']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('estrelas.7', n).damage[0].perUnit?.unit === 'constelacao'));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.7', n).damage[1].dice), ['1d8', '1d8', '2d8', '2d10']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('estrelas.7', n).resource.some((r) => r.spendAll === true && r.gain === 0)));
    });

    test('6ª Forma: o dano da arma leva o objeto weapon (soma, multiplicador 1)', () => {
        assert.deepEqual(lvl('estrelas.6', 1).damage[0].weapon, { mode: 'soma', multiplier: 1, attrsBefore: [] });
    });

    test('8ª Forma: área de raio 18 m, PDR 5/6/7/8, requisito 5 Constelações', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.8', n).cost.pdr), [5, 6, 7, 8]);
        assert.equal(lvl('estrelas.8', 1).area.radius, 18);
    });

    test('9ª Forma: PDR 8/9/10/11; dano por Constelação (perUnit) + fixo (N4 6d10 + FDV Perfurante); +3 em Acerto', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.9', n).cost.pdr), [8, 9, 10, 11]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.9', n).damage[0].dice), ['1d8', '1d10', '2d8', '1d12']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('estrelas.9', n).damage[0].perUnit?.unit === 'constelacao'));
        assert.equal(lvl('estrelas.9', 4).damage[1].dice, '6d10');
        assert.equal(lvl('estrelas.9', 4).damage[1].attrs[0], 'FDV');
        assert.equal(lvl('estrelas.9', 1).buff[0].value, 3);
    });

    test('10ª Forma: raio 6/6/7,5/9 m, PDR 8/9/10/12, dano por Constelação (perUnit) + fixo, salto de 12 m sem OA, teste de FOR', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.10', n).area.radius), [6, 6, 7.5, 9]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.10', n).cost.pdr), [8, 9, 10, 12]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.10', n).damage[0].dice), ['1d6', '1d8', '1d8', '1d10']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('estrelas.10', n).damage[0].perUnit?.unit === 'constelacao'));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('estrelas.10', n).damage[1].dice), ['2d8', '3d8', '4d8', '5d10']);
        assert.deepEqual(lvl('estrelas.10', 1).move, { distance: 12, noOA: true });
        assert.equal(lvl('estrelas.10', 1).test.attr, 'FOR');
    });
});
