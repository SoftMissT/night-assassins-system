/**
 * Respiração do Tigre (lote 3): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: cada Item passa em validateSystem; cada nível sem lacuna tem mecânica do enum e payload mínimo.
 * - Contagem: 10 Formas ("N ª Forma") e 3 passivas (Troféus de Caça, Rugido da Fera, Regras Gerais).
 * - Custo e dados: o PDR e os NdM fixos de cada nível batem com as linhas citadas. Exceção declarada, fora da comparação:
 *   o dado "para cada 2 pontos de Ferocidade consumidos" (1d6), por unidade, fica em pendência.
 * - Origem: todo nível traz `source` (arquivo:Lnn); lacuna só onde a ficha diz "Indisponível".
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as TIGRE from '../tools/lib/tipadas/tigre.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem, mechanicProblems, MECHANICS } from '../module/core/forms-item.mjs';
import { norm } from './helpers/norm.mjs';

const SRC = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'plans',
    'docs-sistema',
    '03 - Respirações',
    TIGRE.FILE
);
const HAS_SOURCE = existsSync(SRC);
const SKIP = HAS_SOURCE ? false : `fonte ausente: ${TIGRE.FILE}`;
const source = HAS_SOURCE ? readFileSync(SRC, 'utf8') : '';
const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
const built = HAS_SOURCE ? buildTyped(TIGRE, source) : { items: [] };
const forms = built.items.filter((i) => i.type === 'form');
const passives = built.items.filter((i) => i.type === 'breathing-passive');
const byKey = (itemKey) => forms.find((i) => i.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];

/** Linhas da ficha citadas por um nível ("Respiração do Tigre.md:L88; …"). */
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
/** NdM fixos que aparecem nas linhas citadas. O dado por Ferocidade consumida não é citado (fica em pendência, sem exclusão aqui). */
function dadosNaFicha(cited) {
    return [
        ...new Set(
            cited.flatMap(({ raw }) => [...raw.replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)].map((m) => m[0]))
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

describe('Tigre: contrato do builder', { skip: SKIP }, () => {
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
                assert.match(l.source, /Respiração do Tigre\.md:L\d+/, `${it.name} N${l.level}`);
            }
        }
    });

    test('Ferocidade: teto 22 e limpa no fim do combate; Troféus: permanente, 1 por combate', () => {
        const feroc = passives.find((p) => p.name.endsWith('Rugido da Fera'));
        assert.ok(feroc, 'passiva Rugido da Fera');
        assert.equal(feroc.system.resources[0].cap, 22);
        assert.equal(feroc.system.resources[0].clearsAt, 'combate');
        const trofeus = passives.find((p) => p.name.endsWith('Troféus de Caça'));
        assert.ok(trofeus, 'passiva Troféus de Caça');
        assert.equal(trofeus.system.resources[0].cap, null);
        assert.equal(trofeus.system.resources[0].clearsAt, '');
        assert.equal(trofeus.system.limits.perCombat, 1);
    });
});

describe('Tigre: contagem frente à ficha', { skip: SKIP }, () => {
    test('10 Formas ("N ª Forma") e 3 passivas (2 "Passiva Especial" e Regras Gerais)', () => {
        const titulos = lines.filter((l) => /^## \d+ª Forma/.test(l));
        assert.equal(titulos.length, 10);
        assert.equal(forms.length, titulos.length);
        const cabecalhos = lines.filter((l) => /^(## (Passiva Especial|Regras Gerais))/.test(l));
        assert.equal(cabecalhos.length, 3);
        assert.equal(passives.length, cabecalhos.length);
    });

    test('itemKey e ordem: tigre.1 a tigre.10, sem repetição', () => {
        assert.deepEqual(
            forms.map((i) => i.system.itemKey),
            Array.from({ length: 10 }, (_, i) => `tigre.${i + 1}`)
        );
    });

    test('lacunas: só a 10ª Forma, Nível 1 ("Indisponível")', () => {
        const reais = forms.flatMap((it) => it.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${it.system.itemKey} N${l.level}`));
        assert.deepEqual(reais, ['tigre.10 N1']);
        const cited = citadas(lvl('tigre.10', 1));
        assert.ok(norm(cited[0].raw).includes(norm('Indisponível')));
    });
});

describe('Tigre: custo e dados por nível (linha da ficha citada)', { skip: SKIP }, () => {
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

    test('1ª Forma: avanço 4,5/6/7,5/9 m sem OA; dano 1d8/1d10/1d12/2d8 Cortante; PDR 2/3/4/6', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.1', n).move.distance), [4.5, 6, 7.5, 9]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.1', n).damage[0].dice), ['1d8', '1d10', '1d12', '2d8']);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.1', n).cost.pdr), [2, 3, 4, 6]);
        assert.equal(lvl('tigre.1', 1).source.split(';')[0], `${TIGRE.FILE}:L99`);
    });

    test('2ª Forma: duas estocadas com rolagem própria; Sangramento 1d4/1d4/1d6/1d8 por 1/2/2/2 turnos', () => {
        assert.ok([1, 2, 3, 4].every((n) => lvl('tigre.2', n).attack.count === 2 && lvl('tigre.2', n).attack.perAttackRoll));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.2', n).apply[0].dice), ['1d4', '1d4', '1d6', '1d8']);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.2', n).apply[0].duration.turns), [1, 2, 2, 2]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.2', n).cost.pdr), [3, 4, 5, 6]);
    });

    test('3ª Forma: Bloqueio +2/+3/+4/+5 (substitui); empurrão de 1,5 m no N3 com VIT CD 10 + FOR', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.3', n).buff[0].value), [2, 3, 4, 5]);
        assert.equal(lvl('tigre.3', 3).push, 1.5);
        assert.equal(lvl('tigre.3', 3).test.cd.base, 10);
        assert.deepEqual(lvl('tigre.3', 3).test.cd.attrs, ['FOR']);
    });

    test('4ª Forma: cone 4,5/6/9/12 m; Concussão 2d6/3d6/4d6/5d6; VIT CD 10 + FOR com Desequilibrado; PDR 3/4/5/6', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.4', n).area.length), [4.5, 6, 9, 12]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.4', n).damage[0].dice), ['2d6', '3d6', '4d6', '5d6']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('tigre.4', n).damage[0].type === 'Concussão'));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.4', n).cost.pdr), [3, 4, 5, 6]);
    });

    test('5ª Forma: uma modalidade por nível (PDR 2/3/4/5); só o N4 tem dano (2d6)', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.5', n).cost.pdr), [2, 3, 4, 5]);
        assert.deepEqual(lvl('tigre.5', 4).damage[0].dice, '2d6');
        assert.equal(lvl('tigre.5', 1).move.distance, 3);
        assert.equal(lvl('tigre.5', 3).apply[0].status, 'desequilibrado');
    });

    test('6ª Forma: 5d4/5d6/5d8/5d10 Cortante; teste de VIT a partir do N2; PDR 4/5/7/9', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.6', n).damage[0].dice), ['5d4', '5d6', '5d8', '5d10']);
        assert.equal(lvl('tigre.6', 1).test, null);
        assert.deepEqual([2, 3, 4].map((n) => lvl('tigre.6', n).test.cd.base), [10, 10, 10]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.6', n).cost.pdr), [4, 5, 7, 9]);
    });

    test('7ª Forma: 1d6/2d6/3d6/4d10 + FOR Concussivo; Derrubado a partir do N1 e Restrição do N2; PDR 3/4/5/6', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.7', n).damage[0].dice), ['1d6', '2d6', '3d6', '4d10']);
        assert.deepEqual(lvl('tigre.7', 1).apply.map((a) => a.status), ['derrubado']);
        assert.deepEqual(lvl('tigre.7', 2).apply.map((a) => a.status), ['derrubado', 'restricao']);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.7', n).cost.pdr), [3, 4, 5, 6]);
        // N4: a execução (chefes só levam dano, L254) e o limite por combate (L256) ficam em pendência; sem estados no nível.
        assert.deepEqual(lvl('tigre.7', 4).apply, []);
        assert.equal(lvl('tigre.7', 4).limits.perCombat, null);
    });

    test('8ª Forma: Movimento; redução de dano 2d6 do N2 ao N4 (herdado com fonte); PDR 2/3/4/5', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.8', n).cost.pdr), [2, 3, 4, 5]);
        assert.deepEqual([2, 3, 4].map((n) => lvl('tigre.8', n).buff[0].dice), ['2d6', '2d6', '2d6']);
        assert.deepEqual(lvl('tigre.8', 4).damage[0].dice, '1d6');
        assert.equal(lvl('tigre.8', 1).mechanic, 'texto');
    });

    test('9ª Forma: 4d10/5d10/6d12/8d12 Concussão + 1d6 por Ferocidade (teto 2/3/4/5); consome até 4/6/8/10; PDR 6/8/10/12; exige 4', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.9', n).damage[0].dice), ['4d10', '5d10', '6d12', '8d12']);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.9', n).damage[1].dice), ['1d6', '1d6', '1d6', '1d6']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('tigre.9', n).damage[1].perUnit?.unit === 'ferocidade'));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.9', n).damage[1].perUnit?.max), [2, 3, 4, 5]);
        // "Pode consumir até N": spendAll com cap N (gasta o disponível, até N, do próprio usuário).
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.9', n).resource[0].cap), [4, 6, 8, 10]);
        assert.ok([1, 2, 3, 4].every((n) => lvl('tigre.9', n).resource[0].spendAll === true));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('tigre.9', n).cost.pdr), [6, 8, 10, 12]);
        assert.equal(lvl('tigre.9', 1).requires[0].kind, 'recurso-minimo');
    });

    test('10ª Forma: PDR 10/12/15 com PDV por turno 4/5/6 (upkeep); +2 dano herdado em N3 e N4; Exaustão ao terminar; Nível 1 indisponível', () => {
        assert.deepEqual([2, 3, 4].map((n) => lvl('tigre.10', n).cost.pdr), [10, 12, 15]);
        assert.deepEqual([2, 3, 4].map((n) => lvl('tigre.10', n).cost.upkeep.amount), [4, 5, 6]);
        assert.ok([2, 3, 4].every((n) => lvl('tigre.10', n).cost.extras.some((e) => e.kind === 'exaustao')));
        assert.equal(lvl('tigre.10', 1).gap, 'intencional');
        assert.ok(lvl('tigre.10', 3).buff.some((b) => b.stat === 'dano-arma' && b.value === 2));
        assert.ok(lvl('tigre.10', 4).buff.some((b) => b.stat === 'dano-arma' && b.value === 2));
        assert.ok(lvl('tigre.10', 4).buff.some((b) => b.stat === 'acerto' && b.value === 1));
    });
});
