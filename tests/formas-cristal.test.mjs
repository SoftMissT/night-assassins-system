/**
 * Respiração do Cristal (lote 3): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: cada Item passa em validateSystem; cada nível sem lacuna tem mecânica do enum e payload mínimo.
 * - Contagem: 8 Formas ("N ª Forma") e 2 passivas (Lótus Prismática, Regras Gerais) da ficha.
 * - Custo e dados: o PDR e os NdM de cada nível batem com as linhas citadas (regra própria, sem o gerador).
 * - Origem: todo nível traz `source` (arquivo:Lnn); lacuna só onde a ficha diz "Não é possível utilizar".
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as CRISTAL from '../tools/lib/tipadas/cristal.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem, mechanicProblems, MECHANICS } from '../module/core/forms-item.mjs';
import { norm } from './helpers/norm.mjs';

const SRC = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'plans',
    'docs-sistema',
    '03 - Respirações',
    CRISTAL.FILE
);
const HAS_SOURCE = existsSync(SRC);
const SKIP = HAS_SOURCE ? false : `fonte ausente: ${CRISTAL.FILE}`;
const source = HAS_SOURCE ? readFileSync(SRC, 'utf8') : '';
const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
const built = HAS_SOURCE ? buildTyped(CRISTAL, source) : { items: [] };
const forms = built.items.filter((i) => i.type === 'form');
const passives = built.items.filter((i) => i.type === 'breathing-passive');
const byKey = (itemKey) => forms.find((i) => i.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];

/** Linhas da ficha citadas por um nível ("Respiração do Cristal.md:L88; …"). */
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

describe('Cristal: contrato do builder', { skip: SKIP }, () => {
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
                assert.match(l.source, /Respiração do Cristal\.md:L\d+/, `${it.name} N${l.level}`);
            }
        }
    });

    test('Lótus Prismática: teto de 4 aliados e escolha uma vez por combate', () => {
        const lotus = passives.find((p) => p.name.endsWith('Lótus Prismática'));
        assert.ok(lotus, 'passiva Lótus Prismática');
        assert.equal(lotus.system.resources[0].cap, 4);
        assert.equal(lotus.system.limits.perCombat, 1);
    });
});

describe('Cristal: contagem frente à ficha', { skip: SKIP }, () => {
    test('8 Formas ("N ª Forma") e 2 passivas (Passiva Especial, Regras Gerais)', () => {
        const titulos = lines.filter((l) => /^## \d+ª Forma/.test(l));
        assert.equal(titulos.length, 8);
        assert.equal(forms.length, titulos.length);
        const cabecalhos = lines.filter((l) => /^## (Passiva Especial|Regras Gerais)/.test(l));
        assert.equal(cabecalhos.length, 2);
        assert.equal(passives.length, cabecalhos.length);
    });

    test('itemKey e ordem: cristal.1 a cristal.8, sem repetição', () => {
        assert.deepEqual(
            forms.map((i) => i.system.itemKey),
            Array.from({ length: 8 }, (_, i) => `cristal.${i + 1}`)
        );
    });

    test('lacunas só onde a ficha diz "Não é possível utilizar"', () => {
        const reais = forms.flatMap((it) => it.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${it.system.itemKey} N${l.level}`));
        assert.deepEqual(reais, ['cristal.7 N1', 'cristal.8 N1', 'cristal.8 N2']);
        for (const key of ['cristal.7 N1', 'cristal.8 N1', 'cristal.8 N2']) {
            const [itemKey, n] = key.split(' N');
            const cited = citadas(lvl(itemKey, Number(n)));
            assert.ok(norm(cited[0].raw).includes(norm('Não é possível utilizar')), key);
        }
    });
});

describe('Cristal: custo e dados por nível (linha da ficha citada)', { skip: SKIP }, () => {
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

    test('1ª Forma: 2 PDR por espelho em cada nível; alcance de 9 m; +1 em Acerto no N4', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.1', n).cost.pdr), [2, 2, 2, 2]);
        assert.deepEqual(lvl('cristal.1', 1).range, { m: 9, target: 'inimigo' });
        assert.equal(lvl('cristal.1', 4).buff[0].value, 1);
        assert.equal(lvl('cristal.1', 1).source.split(';')[0], `${CRISTAL.FILE}:L79`);
    });

    test('2ª Forma: PDR 2/3/3/4, recuperação 1d4/1d4/1d6/1d6 com +PDV, alcance da arma 3/6/6/9 m', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.2', n).cost.pdr), [2, 3, 3, 4]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.2', n).resource[0].dice), ['1d4', '1d4', '1d6', '1d6']);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.2', n).range.m), [3, 6, 6, 9]);
        assert.equal(lvl('cristal.2', 1).mechanic, 'recurso');
        assert.equal(lvl('cristal.2', 1).attack.roll, 'nenhum');
        assert.equal(lvl('cristal.2', 1).limits.perCombat, null);
    });

    test('3ª Forma: Acerto +1 e depois +2 (substitui); crítico no 19 só no N4', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.3', n).buff[0].value), [1, 1, 2, 2]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.3', n).attack.critMin), [null, null, null, 19]);
    });

    test('4ª Forma: Bloqueio +1 e depois +2; Sangramento 1d4 (N2 e N3 herdado) e 1d6 (N4); retaliação 1d4 e 1d6', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.4', n).buff[0].value), [1, 1, 2, 2]);
        assert.deepEqual([2, 3, 4].map((n) => lvl('cristal.4', n).apply[0].dice), ['1d4', '1d4', '1d6']);
        assert.deepEqual(lvl('cristal.4', 4).damage[0].dice, '1d6');
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.4', n).cost.pdr), [3, 3, 4, 5]);
    });

    test('5ª Forma: VIT CD 10 + CAR; Desequilibrado nos N1 e N2 e Desorientado nos N3 e N4; dano 1d4/1d6/2d4', () => {
        assert.deepEqual(lvl('cristal.5', 1).test.cd.attrs, ['CAR']);
        assert.equal(lvl('cristal.5', 1).test.cd.base, 10);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.5', n).apply[0].status), ['desequilibrado', 'desequilibrado', 'desorientado', 'desorientado']);
        assert.deepEqual([2, 3, 4].map((n) => lvl('cristal.5', n).damage[0].dice), ['1d4', '1d6', '2d4']);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.5', n).cost.pdr), [3, 4, 5, 5]);
    });

    test('6ª Forma: PDR 5/6/7/8; Esquiva e Bloqueio +1 e depois +2; 1 por combate', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.6', n).cost.pdr), [5, 6, 7, 8]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('cristal.6', n).buff[0].value), [1, 2, 2, 2]);
        assert.equal(lvl('cristal.6', 1).limits.perCombat, 1);
    });

    test('7ª Forma: até 3 alvos, raio 3/4,5/4,5 m; FOR CD 10 + FDV; Desequilibrado no N2 e Derrubado nos N3 e N4', () => {
        assert.deepEqual([2, 3, 4].map((n) => lvl('cristal.7', n).area.radius), [3, 4.5, 4.5]);
        assert.equal(lvl('cristal.7', 2).area.maxTargets, 3);
        assert.deepEqual(lvl('cristal.7', 2).test.cd.attrs, ['FDV']);
        assert.deepEqual([2, 3, 4].map((n) => lvl('cristal.7', n).apply[0].status), ['desequilibrado', 'derrubado', 'derrubado']);
        assert.deepEqual([2, 3, 4].map((n) => lvl('cristal.7', n).cost.pdr), [6, 7, 8]);
    });

    test('8ª Forma: só N3 e N4 existem; PDR 9/10; Sangramento 1d4 por 1/2 turnos; −1 em Esquiva e Bloqueio após', () => {
        assert.deepEqual([3, 4].map((n) => lvl('cristal.8', n).cost.pdr), [9, 10]);
        assert.deepEqual(lvl('cristal.8', 4).damage.map((d) => d.dice), ['5d10', '2d8', '1d8']);
        assert.deepEqual([3, 4].map((n) => lvl('cristal.8', n).apply[0].duration.turns), [1, 2]);
        assert.ok(lvl('cristal.8', 3).buff.every((b) => b.value === -1));
    });
});
