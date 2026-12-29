/**
 * Respiração da Tormenta (lote 3): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: cada Item passa em validateSystem; cada nível sem lacuna tem mecânica do enum e payload mínimo.
 * - Contagem: 8 Formas (títulos "N º Estilo") e 3 passivas (Pétalas, Olho, Regras Gerais) da ficha.
 * - Custo e dados: o PDR e os NdM de cada nível batem com as linhas da ficha que o nível cita (regra própria, sem o gerador).
 * - Origem: todo nível traz `source` (arquivo:Lnn); lacuna só onde a ficha diz "Não é possível utilizar".
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as TORMENTA from '../tools/lib/tipadas/tormenta.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem, mechanicProblems, MECHANICS } from '../module/core/forms-item.mjs';
import { norm } from './helpers/norm.mjs';

const SRC = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'plans',
    'docs-sistema',
    '03 - Respirações',
    TORMENTA.FILE
);
const HAS_SOURCE = existsSync(SRC);
const SKIP = HAS_SOURCE ? false : `fonte ausente: ${TORMENTA.FILE}`;
const source = HAS_SOURCE ? readFileSync(SRC, 'utf8') : '';
const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
const built = HAS_SOURCE ? buildTyped(TORMENTA, source) : { items: [] };
const forms = built.items.filter((i) => i.type === 'form');
const passives = built.items.filter((i) => i.type === 'breathing-passive');
const byKey = (itemKey) => forms.find((i) => i.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];

/** Linhas da ficha citadas por um nível ("Respiração da Tormenta.md:L88; …"). */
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

describe('Tormenta: contrato do builder', { skip: SKIP }, () => {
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
                assert.match(l.source, /Respiração da Tormenta\.md:L\d+/, `${it.name} N${l.level}`);
            }
        }
    });

    test('Pétalas e Olho têm recurso/limite declarados; Pétalas: teto 5 e ganho limitado a 2 por rodada', () => {
        // O Item leva o prefixo "Passiva Especial - " (build.mjs passiveItem); a busca é pelo sufixo do nome.
        const petalas = passives.find((p) => p.name.endsWith('Pétalas da Tormenta'));
        assert.ok(petalas, 'passiva Pétalas');
        assert.equal(petalas.system.resources[0].cap, 5);
        assert.equal(petalas.system.limits.perRound, 2);
        const olho = passives.find((p) => p.name.endsWith('Olho da Tormenta'));
        assert.equal(olho.system.limits.perCombat, 1);
    });
});

describe('Tormenta: contagem frente à ficha', { skip: SKIP }, () => {
    test('8 Formas (títulos "N º Estilo") e 3 passivas (Pétalas, Olho, Regras Gerais)', () => {
        const titulos = lines.filter((l) => /^## \d+º Estilo/.test(l));
        assert.equal(titulos.length, 8);
        assert.equal(forms.length, titulos.length);
        const cabecalhos = lines.filter((l) => /^## (Passiva Especial|Estado Supremo|Regras Gerais)/.test(l));
        assert.equal(cabecalhos.length, 3);
        assert.equal(passives.length, cabecalhos.length);
    });

    test('itemKey e ordem: tormenta.1 a tormenta.8, sem repetição', () => {
        const keys = forms.map((i) => i.system.itemKey);
        assert.deepEqual(keys, ['tormenta.1', 'tormenta.2', 'tormenta.3', 'tormenta.4', 'tormenta.5', 'tormenta.6', 'tormenta.7', 'tormenta.8']);
    });

    test('lacunas só onde a ficha diz "Não é possível utilizar"', () => {
        const esperadas = ['tormenta.7 N1', 'tormenta.8 N1', 'tormenta.8 N2'];
        const reais = [];
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') reais.push(`${it.system.itemKey} N${l.level}`);
            }
        }
        assert.deepEqual(reais, esperadas);
        for (const key of ['tormenta.7 N1', 'tormenta.8 N1', 'tormenta.8 N2']) {
            const [itemKey, n] = key.split(' N');
            const cited = citadas(lvl(itemKey, Number(n)));
            assert.ok(norm(cited[0].raw).includes(norm('Não é possível utilizar')), key);
        }
    });
});

describe('Tormenta: custo e dados por nível (linha da ficha citada)', { skip: SKIP }, () => {
    test('cost.pdr de cada nível é a última menção "N PDR" das linhas citadas', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.equal(l.cost.pdr, ultimoPdr(citadas(l)), `${it.name} N${l.level} (${l.source})`);
            }
        }
    });

    test('NdM das linhas citadas batem com os dados tipados do nível (nos dois sentidos)', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.deepEqual(dadosTipados(l), dadosNaFicha(citadas(l)), `${it.name} N${l.level}`);
            }
        }
    });

    test('1º Estilo: PDR 2/3/3/4 e dano 1d6/1d8/1d10/1d12 + FOR de Impacto, com a linha citada', () => {
        const pdr = [1, 2, 3, 4].map((n) => lvl('tormenta.1', n).cost.pdr);
        assert.deepEqual(pdr, [2, 3, 3, 4]);
        const dados = [1, 2, 3, 4].map((n) => lvl('tormenta.1', n).damage[0].dice);
        assert.deepEqual(dados, ['1d6', '1d8', '1d10', '1d12']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('tormenta.1', n).damage[0].type === 'Impacto'));
        assert.equal(lvl('tormenta.1', 1).source.split(';')[0], `${TORMENTA.FILE}:L88`);
        assert.deepEqual(lvl('tormenta.1', 1).damage[0].attrs, ['FOR']);
    });

    test('3º Estilo: ataque-area em linha de 12 m; dano Impacto + Elétrico com escopo area (L134-L150)', () => {
        for (const n of [1, 2, 3, 4]) {
            const l = lvl('tormenta.3', n);
            assert.equal(l.mechanic, 'ataque-area');
            assert.deepEqual(l.area, { shape: 'linha', radius: null, length: 12, maxTargets: null, includesAllies: false, turns: null });
            assert.deepEqual(l.damage.map((d) => [d.type, d.scope]), [
                ['Impacto', 'area'],
                ['Elétrico', 'area'],
            ]);
        }
    });

    test('2º Estilo: área 3 m, 4,5 m herdado no N4; Empurrão 1,5 m no N2 e 3 m no N4', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tormenta.2', n).area.radius), [3, 3, 4.5, 4.5]);
        assert.equal(lvl('tormenta.2', 2).push, 1.5);
        assert.equal(lvl('tormenta.2', 4).push, 3);
        assert.equal(lvl('tormenta.2', 1).source.split(';')[0], `${TORMENTA.FILE}:L112`);
    });

    test('4º Estilo: PDR 3/4/5/6 e dados 1d10/1d12/2d6/2d8 + FOR de Impacto; avanço de 12 m sem Ataque de Oportunidade', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tormenta.4', n).cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tormenta.4', n).damage[0].dice), ['1d10', '1d12', '2d6', '2d8']);
        assert.deepEqual(lvl('tormenta.4', 1).move, { distance: 12, noOA: true });
        assert.equal(lvl('tormenta.4', 1).source.split(';')[0], `${TORMENTA.FILE}:L164`);
    });

    test('5º Estilo: Sonoro no N3 e no N4 com dado extra de 1d4; CD 10 + DEX + FDV nos Níveis 3 e 4', () => {
        assert.deepEqual(lvl('tormenta.5', 3).damage.map((d) => d.dice), ['1d12', '1d4']);
        assert.deepEqual(lvl('tormenta.5', 3).damage.map((d) => d.type), ['Sonoro', 'Sonoro']);
        assert.deepEqual(lvl('tormenta.5', 4).test.cd.attrs, ['DEX', 'FDV']);
        assert.equal(lvl('tormenta.5', 2).test.cd.base, 8);
    });

    test('6º Estilo: redução 4/6/8/10 + FOR como rd com FOR, PDR 2/3/4/5', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tormenta.6', n).buff[0].value), [4, 6, 8, 10]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tormenta.6', n).cost.pdr), [2, 3, 4, 5]);
        assert.equal(lvl('tormenta.6', 1).buff[0].attr, 'FOR');
        assert.equal(lvl('tormenta.6', 1).buff[0].stat, 'rd');
    });

    test('7º Estilo: 2 Pétalas de custo e exigência de 3 Pétalas nos níveis que a ficha permite', () => {
        for (const n of [2, 3, 4]) {
            const l = lvl('tormenta.7', n);
            assert.deepEqual(l.cost.extras.map((e) => [e.kind, e.amount, e.resource]), [['recurso', 2, 'Pétalas da Tormenta']]);
            assert.equal(l.requires[0].kind, 'recurso-minimo');
        }
        assert.deepEqual([2, 3, 4].map((n) => lvl('tormenta.7', n).cost.pdr), [6, 7, 8]);
    });

    test('8º Estilo: 10 e 12 PDR, Impacto + Trovejante, 1 Exaustão após execução, limite de 1 por combate, exige Nível 3', () => {
        for (const n of [3, 4]) {
            const l = lvl('tormenta.8', n);
            assert.equal(l.cost.pdr, n === 3 ? 10 : 12);
            assert.deepEqual(l.damage.map((d) => d.type), ['Impacto', 'Trovejante']);
            assert.deepEqual(l.cost.extras.map((e) => [e.kind, e.amount, e.when]), [['exaustao', 1, 'apos-execucao']]);
            assert.equal(l.limits.perCombat, 1);
            assert.deepEqual(l.requires.map((r) => [r.kind, r.value]), [['nivel-respiracao', '3']]);
        }
        assert.equal(byKey('tormenta.8').system.requiredBreathingLevel, 3);
    });
});
