/**
 * Cobertura da ficha do Oni contra plans/matriz-oni-ficha.md §1.1 (linhas 1 a 32), Origens (20), Especializações
 * (10 x 20 graus) e Metamorfose. Cada linha tem um status e aponta para a feature do catálogo (com nível) e para
 * os trechos de código ou template que a executam ou exibem. O teste confere se esses trechos existem.
 *
 * Status: C = executada na ficha; P = parcial (tem automação, falta parte da regra); S = só texto (o marco aparece
 * na lista de progressão, sem automação). Não há status A nesta lista: as linhas que faltavam ou viraram S/C/P.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ONI_CATALOG, oniFeature } from '../module/core/oni-catalog.mjs';
import { ONI_ORIGINS, ONI_SPECIALIZATIONS, oniSpecializationRank } from '../module/core/oni.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const FILES = {
    sheet: 'module/sheets/oni-sheet.mjs',
    tpl: 'templates/actor/oni-sheet.hbs',
    // Textos completos saíram da ficha do Oni: marcos, Origem, Especialização e Metamorfose ficam no Diário J.
    jornal: 'templates/apps/journal-hud/journal-hud.hbs',
    jornalJs: 'module/apps/journal-hud.mjs',
    core: 'module/core/oni.mjs',
    abil: 'module/core/oni-abilities.mjs',
    meta: 'module/core/metamorphosis.mjs',
    data: 'module/data/oni.mjs',
    creation: 'module/core/oni-creation.mjs',
};
const SOURCE = Object.fromEntries(Object.entries(FILES).map(([k, rel]) => [k, read(rel)]));
/** Linhas da matriz §1.1: `where` lista pares [arquivo, trecho] que precisam existir. */
const ROWS = [
    {
        row: 1,
        status: 'C',
        feature: null,
        where: [
            ['core', 'oniMaxResources'],
            ['sheet', 'pdvPending'],
        ],
    },
    {
        row: 2,
        status: 'C',
        feature: null,
        where: [
            ['sheet', 'async _onRollPendingPdv'],
            ['tpl', 'data-action="rollPendingPdv"'],
        ],
    },
    {
        row: 3,
        status: 'C',
        feature: 'Pulso de Sangue Superior',
        level: 9,
        where: [['core', 'ONI_LEVEL_GAINS']],
    },
    {
        row: 4,
        status: 'C',
        feature: null,
        where: [
            ['core', 'ONI_ORIGINS'],
            ['jornal', 'origin.passiveHtml'],
        ],
    },
    {
        row: 5,
        status: 'C',
        feature: null,
        where: [
            ['data', 'fallLevel'],
            ['data', 'formerPdrMax'],
        ],
    },
    {
        row: 6,
        status: 'C',
        feature: null,
        where: [['core', 'oniLevelTitle']],
    },
    // Decisão do Nelson (2026-12-24): o marco mostra o rank da tabela vigente (D no nível 3), não o rótulo da fonte (C).
    // O nome de catálogo continua o da fonte, para o lookup; `shown` é o rank exibido na ficha.
    {
        row: 7,
        status: 'C',
        feature: 'Especialização Rank C',
        level: 3,
        shown: 'D',
        where: [
            ['core', 'oniSpecializationRank'],
            ['jornalJs', 'specializationMilestone('],
        ],
    },
    {
        row: 8,
        status: 'C',
        feature: 'Kekkijutsu Rank C',
        level: 5,
        where: [['core', 'oniKekkijutsuRank']],
    },
    {
        row: 9,
        status: 'P',
        feature: 'Aprimoramento Amplo',
        level: 12,
        where: [['creation', 'attributePointsUpTo']],
    },
    {
        row: 10,
        status: 'S',
        feature: 'Escolha Inicial',
        level: 1,
        where: [],
    },
    {
        row: 11,
        status: 'C',
        feature: 'Ataques Desarmados',
        level: 1,
        where: [
            ['sheet', 'async _onUnarmedDamage'],
            ['tpl', 'data-action="unarmedDamage"'],
        ],
    },
    {
        row: 12,
        status: 'S',
        feature: 'Corpo Demoníaco Inicial',
        level: 1,
        where: [],
    },
    {
        row: 13,
        status: 'P',
        feature: 'Regeneração Oni',
        level: 2,
        where: [
            ['sheet', 'async _onRegeneration'],
            ['tpl', 'data-action="regeneration"'],
        ],
    },
    {
        row: 14,
        status: 'S',
        feature: 'Regeneração Monstruosa',
        level: 13,
        where: [],
    },
    {
        row: 15,
        status: 'S',
        feature: 'Reanexação de Membros',
        level: 9,
        where: [],
    },
    {
        row: 16,
        status: 'S',
        feature: 'Inimigo Jurado',
        level: 5,
        where: [],
    },
    {
        row: 17,
        status: 'C',
        feature: 'Pressão Demoníaca',
        level: 6,
        where: [
            ['abil', 'pressao_demoniaca'],
            ['sheet', 'async _onUseAbility'],
        ],
    },
    {
        row: 18,
        status: 'S',
        feature: 'Corpo de Elite',
        level: 8,
        where: [],
    },
    {
        row: 19,
        status: 'C',
        feature: 'Aura Predatória',
        level: 10,
        where: [
            ['abil', 'aura_predatoria'],
            ['sheet', 'async _onUseAbility'],
        ],
    },
    {
        row: 20,
        status: 'C',
        feature: 'Semente Demoníaca',
        level: 10,
        where: [
            ['abil', 'semente_demoniaca'],
            ['abil', "who: 'oni'"],
        ],
    },
    {
        row: 21,
        status: 'S',
        feature: 'Kekkijutsu Supremo Incompleto',
        level: 11,
        where: [],
    },
    {
        row: 22,
        status: 'P',
        feature: 'Recusar a Queda',
        level: 11,
        where: [
            ['abil', 'recusar_a_queda'],
            ['sheet', 'async _onUseAbility'],
        ],
    },
    {
        row: 23,
        status: 'P',
        feature: 'Ação Lendária I',
        level: 13,
        where: [
            ['sheet', 'async _onUseLegendary'],
            ['tpl', 'data-action="useLegendary"'],
        ],
    },
    {
        row: 24,
        status: 'S',
        feature: 'Imunidade Parcial a Críticos',
        level: 14,
        where: [],
    },
    {
        row: 25,
        status: 'S',
        feature: 'Transformar Humanos em Onis',
        level: 14,
        where: [],
    },
    {
        row: 26,
        status: 'S',
        feature: 'Velocidade Divina',
        level: 15,
        where: [],
    },
    {
        row: 27,
        status: 'P',
        feature: 'Domínio Demoníaco',
        level: 16,
        where: [
            ['abil', 'dominio_demoniaco'],
            ['sheet', 'async _onUseAbility'],
        ],
    },
    {
        row: 28,
        status: 'S',
        feature: 'Mundo Transparente Invertido',
        level: 17,
        where: [],
    },
    {
        row: 29,
        status: 'P',
        feature: 'Superar Decapitação',
        level: 18,
        where: [
            ['abil', 'superar_decapitacao'],
            ['abil', 'presenca_lua_superior'],
        ],
    },
    {
        row: 30,
        status: 'S',
        feature: 'Arte de Sangue Perfeita',
        level: 19,
        where: [],
    },
    {
        row: 31,
        status: 'S',
        feature: 'Ação Mítica',
        level: 20,
        where: [],
    },
    {
        row: 32,
        status: 'P',
        feature: 'Especialização Rank C',
        level: 3,
        shown: 'D',
        where: [['tpl', 'name="system.specializationId"']],
    },
];
test('Cobertura: a matriz §1.1 tem as linhas 1 a 32, e a lista de cobertura tem o mesmo conjunto', () => {
    const plan = join(ROOT, 'plans', 'matriz-oni-ficha.md');
    if (existsSync(plan)) {
        const md = readFileSync(plan, 'utf8');
        const start = md.indexOf('### 1.1');
        const end = md.indexOf('### 1.2');
        const nums = [...md.slice(start, end).matchAll(/^\| (\d+) \|/gm)].map((m) => Number(m[1]));
        assert.deepEqual(
            nums,
            Array.from(
                {
                    length: 32,
                },
                (_, i) => i + 1
            )
        );
    }
    assert.deepEqual(
        ROWS.map((r) => r.row),
        Array.from(
            {
                length: 32,
            },
            (_, i) => i + 1
        )
    );
});
test('Cobertura: cada linha tem status válido e, se tem feature, ela existe no catálogo no nível certo', () => {
    for (const r of ROWS) {
        assert.ok(['C', 'P', 'S'].includes(r.status), `linha ${r.row}: status ${r.status}`);
        if (!r.feature) continue;
        const f = oniFeature(r.feature);
        assert.ok(f, `linha ${r.row}: feature "${r.feature}" no catálogo`);
        if (r.level !== undefined)
            assert.equal(f.level, r.level, `linha ${r.row}: "${r.feature}" no nível ${r.level}`);
    }
});
test('Cobertura: os trechos que executam ou exibem cada linha existem nos arquivos', () => {
    for (const r of ROWS) {
        if (r.status === 'S') continue; // só texto: coberto pelo teste de exibição abaixo
        for (const [file, token] of r.where) {
            assert.ok(
                SOURCE[file].includes(token),
                `linha ${r.row} (${r.status}): "${token}" em ${FILES[file]}`
            );
        }
    }
});
test('Cobertura: linhas S (só texto) aparecem na lista de marcos do template', () => {
    const milestonesView = ['{{#each milestones}}', '{{#each features}}', '{{{html}}}'];
    for (const token of milestonesView) {
        assert.ok(SOURCE.jornal.includes(token), `Diário J exibe marcos com "${token}"`);
    }
    for (const r of ROWS.filter((x) => x.status === 'S')) {
        assert.ok(r.feature, `linha ${r.row} (S) precisa de feature no catálogo`);
        assert.ok(oniFeature(r.feature), `linha ${r.row}: "${r.feature}" está no catálogo`);
    }
});
test('Cobertura: as 20 Origens estão no catálogo e na ficha (passiva e Habilidade 1 da Origem escolhida)', () => {
    const ids = Object.keys(ONI_CATALOG.origins);
    assert.equal(ids.length, 20);
    assert.deepEqual(
        ids.filter((id) => !Object.hasOwn(ONI_ORIGINS, id)),
        [],
        'toda origem do catálogo existe em ONI_ORIGINS'
    );
    for (const id of ids) {
        const o = ONI_CATALOG.origins[id];
        assert.ok(o.passive?.name && o.passive.text, `${id}: passiva com nome e texto`);
        assert.ok(o.ability?.name && o.ability.text, `${id}: Habilidade 1 com nome e texto`);
    }
    assert.ok(SOURCE.jornal.includes('origin.abilityHtml'));
    assert.ok(SOURCE.sheet.includes('useOriginAbility'));
});
test('Cobertura: 10 Especializações x 20 graus estão no catálogo e a ficha mostra a escolhida', () => {
    assert.equal(ONI_CATALOG.specializations.length, 10);
    assert.equal(ONI_SPECIALIZATIONS.length, 10);
    for (const s of ONI_CATALOG.specializations) {
        assert.equal(s.grades.length, 20, `${s.name}: 20 graus`);
    }
    assert.ok(SOURCE.jornal.includes('{{#each specialization.grades}}'), 'Diário J lista os graus');
});
test('Cobertura: Metamorfose (Julgamento do Sangue) tem ritual, CD, Estabilidade, Compulsões e texto da fonte', () => {
    const checks = [
        ['sheet', 'async _onMetamorphosisTest'],
        ['sheet', 'metamorphosisCd('],
        ['sheet', 'ritualOutcome('],
        ['sheet', 'async _onMetamorphosisStability'],
        ['tpl', 'data-action="metamorphosisTest"'],
        ['tpl', 'data-action="metamorphosisStability"'],
        ['tpl', 'metamorphosis.compulsions'],
        ['jornal', 'metamorphosis.sections'],
        ['meta', 'ritualTestResult'],
    ];
    for (const [file, token] of checks) {
        assert.ok(SOURCE[file].includes(token), `"${token}" em ${FILES[file]}`);
    }
    assert.equal(ONI_CATALOG.metamorphosis.length, 12, 'seções 1 a 12 no catálogo');
});
test('Cobertura: marcos de Especialização mostram o rank da tabela vigente (decisão do Nelson, 2026-12-24)', () => {
    for (const r of ROWS.filter((x) => x.shown)) {
        assert.equal(
            oniSpecializationRank(r.level),
            r.shown,
            `linha ${r.row}: rank exibido no nível ${r.level}`
        );
    }
});
