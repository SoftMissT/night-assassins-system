/**
 * Julgamento do Sangue (Metamorfose): regras puras em module/core/metamorphosis.mjs. Cada constante é conferida
 * contra o texto da fonte, lido pelo catálogo (catalogs/oni-progression.json, seção `metamorphosis`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceOpts } from './helpers/source-docs.mjs';
import {
    BLOOD_SOURCES,
    COMPULSIONS,
    METAMORPHOSIS_PATHS,
    RITUAL_TESTS,
    STABILITY,
    applyRitualTest,
    bloodModifier,
    metamorphosisCd,
    ritualOutcome,
    ritualTestResult,
} from '../module/core/metamorphosis.mjs';
import { ONI_CATALOG } from '../module/core/oni-catalog.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_TEXT = ONI_CATALOG.metamorphosis.map((s) => s.text).join('\n');
test('Metamorfose: CD segue 12 + metade do nível (para cima) + Sangue, com o exemplo da fonte', () => {
    // Exemplo da fonte: nível 10 com sangue de Lua Superior = 12 + 5 + 5 = 22.
    assert.equal(metamorphosisCd(10, 'lua_superior'), 22);
    assert.equal(metamorphosisCd(1, 'comum'), 13);
    assert.equal(metamorphosisCd(5, 'oni_5_8'), 16);
    assert.equal(metamorphosisCd(20, 'progenitor'), 30);
    assert.match(SOURCE_TEXT, /12 \+ metade do nível/);
});
test('Metamorfose: Modificador do Sangue de cada fonte confere com a tabela da seção 4', () => {
    for (const s of BLOOD_SOURCES) {
        assert.ok(
            SOURCE_TEXT.includes(`${s.label} | +${s.modifier}`),
            `fonte "${s.label}" com +${s.modifier} na seção 4`
        );
        assert.equal(bloodModifier(s.id), s.modifier);
    }
    assert.equal(bloodModifier('desconhecido'), 0, 'id desconhecido vale +0');
});
test('Metamorfose: caminhos são VIT, INT, SAB, CAR e FDV (sem FOR nem DEX)', () => {
    assert.deepEqual(
        METAMORPHOSIS_PATHS.map((p) => p.attr),
        ['vit', 'int', 'sab', 'car', 'fdv']
    );
    assert.equal(
        METAMORPHOSIS_PATHS.some((p) => p.attr === 'for' || p.attr === 'dex'),
        false
    );
});
test('Metamorfose: teste de 20 natural conta 2 sucessos mesmo abaixo da CD', () => {
    assert.deepEqual(
        ritualTestResult({
            total: 4,
            natural: 20,
            cd: 22,
        }),
        {
            successes: 2,
            failures: 0,
        }
    );
});
test('Metamorfose: teste de 1 natural conta 2 falhas mesmo acima da CD', () => {
    assert.deepEqual(
        ritualTestResult({
            total: 30,
            natural: 1,
            cd: 12,
        }),
        {
            successes: 0,
            failures: 2,
        }
    );
});
test('Metamorfose: sem natural extremo, total igual à CD vence e abaixo falha', () => {
    assert.deepEqual(
        ritualTestResult({
            total: 15,
            natural: 9,
            cd: 15,
        }),
        {
            successes: 1,
            failures: 0,
        }
    );
    assert.deepEqual(
        ritualTestResult({
            total: 14,
            natural: 9,
            cd: 15,
        }),
        {
            successes: 0,
            failures: 1,
        }
    );
});
test('Metamorfose: contadores somam por teste, param em 3 testes e em 3 sucessos', () => {
    let c = {
        tests: 0,
        successes: 0,
        failures: 0,
    };
    c = applyRitualTest(c, {
        successes: 2,
        failures: 0,
    });
    c = applyRitualTest(c, {
        successes: 2,
        failures: 0,
    });
    assert.deepEqual(
        c,
        {
            tests: 2,
            successes: 3,
            failures: 0,
        },
        'sucessos param em 3, o máximo do schema'
    );
    c = applyRitualTest(c, {
        successes: 0,
        failures: 2,
    });
    c = applyRitualTest(c, {
        successes: 1,
        failures: 0,
    });
    assert.equal(c.tests, RITUAL_TESTS, 'o ritual para em 3 testes');
    assert.equal(c.failures, 2);
    assert.equal(RITUAL_TESTS, 3, 'a fonte diz 3 testes consecutivos');
});
test('Metamorfose: resultado final pelos sucessos somados (seção 7)', () => {
    assert.equal(ritualOutcome(3).id, 'dominio_perfeito');
    assert.equal(
        ritualOutcome(4).id,
        'dominio_perfeito',
        'Natural 20 não sobe acima de Domínio Perfeito'
    );
    assert.equal(ritualOutcome(2).id, 'cicatriz');
    assert.equal(ritualOutcome(1).id, 'besta_acorrentada');
    assert.equal(ritualOutcome(0).id, 'colapso_do_ego');
    assert.match(SOURCE_TEXT, /Domínio Perfeito/);
    assert.match(SOURCE_TEXT, /A Besta Acorrentada/);
});
test('Metamorfose: Teste de Estabilidade é 1d20 + FDV contra CD 15 (seção 7.3)', () => {
    assert.deepEqual(STABILITY, {
        attr: 'fdv',
        cd: 15,
    });
    assert.ok(SOURCE_TEXT.includes('1d20 + FDV'), 'fórmula na fonte');
    assert.ok(SOURCE_TEXT.includes('CD 15'), 'CD 15 na fonte');
});
test('Metamorfose: as 7 Compulsões batem com a tabela da seção 7.2 (nome e CD)', () => {
    assert.equal(COMPULSIONS.length, 7);
    for (const c of COMPULSIONS) {
        assert.ok(SOURCE_TEXT.includes(c.name), `Compulsão "${c.name}" está na fonte`);
        assert.ok(
            SOURCE_TEXT.includes(`FDV CD ${c.cd}`),
            `Compulsão "${c.name}" usa FDV CD ${c.cd} na fonte`
        );
    }
});
test('Metamorfose: seções 1 a 12 existem no catálogo com texto', () => {
    const numbers = ONI_CATALOG.metamorphosis.map((s) => s.number);
    assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const s of ONI_CATALOG.metamorphosis) {
        assert.ok(s.text.length > 0, `seção ${s.number} tem texto`);
    }
});
test(
    'Metamorfose: a fonte de regras contém o ritual de 3 testes (lido direto, não só pelo catálogo)',
    sourceOpts(),
    () => {
        const dir = join(ROOT, 'plans', 'docs-sistema', '11 - Onis e Kekkijutsu');
        const file = readdirSync(dir).find((f) => f.startsWith('Metamorfose_Julgamento'));
        assert.ok(file, 'Metamorfose_Julgamento* ausente na fonte');
        const md = readFileSync(join(dir, file), 'utf8');
        assert.match(md, /3 Testes de Resistência/);
    }
);
