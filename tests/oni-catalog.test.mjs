import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    clampLevel,
    milestoneRows,
    originAbilityCost,
    originEntry,
    ONI_CATALOG,
    regenerationDice,
    specializationGrades,
    unarmedAt,
} from '../module/core/oni-catalog.mjs';
import {
    ONI_ORIGINS,
    ONI_SPECIALIZATIONS,
    oniLevelTitle,
    oniSpecializationRank,
} from '../module/core/oni.mjs';
import {
    buildOniCatalog,
    DOCS_DIR,
    ORIGIN_IDS as FILE_TO_ORIGIN,
    OUTPUT_FILE,
} from '../tools/build-oni-catalog.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';
const ORIGIN_IDS = Object.keys(ONI_ORIGINS);
test('catálogo: as 20 Origens têm passiva, Habilidade 1 com custo em PDK e texto', () => {
    assert.deepEqual(Object.keys(ONI_CATALOG.origins).sort(), [...ORIGIN_IDS].sort());
    for (const id of ORIGIN_IDS) {
        const o = originEntry(id);
        assert.ok(o.passive.name && o.passive.text, `${id}: passiva sem nome ou texto`);
        assert.ok(o.ability.name && o.ability.text, `${id}: Habilidade 1 sem nome ou texto`);
        assert.ok(o.ability.action, `${id}: Habilidade 1 sem ação`);
        assert.equal(typeof originAbilityCost(o), 'number', `${id}: custo em PDK não inteiro`);
    }
});
test('catálogo: custo da Habilidade 1 e nomes conferem com os textos da fonte', () => {
    assert.equal(originEntry('passado_triste').ability.name, 'Lamento Vivo');
    assert.equal(originAbilityCost(originEntry('passado_triste')), 3);
    assert.equal(originAbilityCost(originEntry('oni_comum')), 2);
    assert.equal(
        originAbilityCost({
            ability: {
                costPdk: null,
            },
        }),
        null
    );
    assert.equal(originEntry('nao_existe'), null);
});
test('catálogo: texto de Origem sem marcação crua (crases, cercas, navegação)', () => {
    const raw = JSON.stringify(ONI_CATALOG);
    assert.doesNotMatch(raw, /`/, 'sobrou crase');
    assert.doesNotMatch(raw, /📂/, 'sobrou link de navegação');
    assert.doesNotMatch(raw, /```/, 'sobrou cerca de bloco');
});
test('catálogo: 20 níveis, títulos iguais aos de oniLevelTitle', () => {
    assert.deepEqual(
        ONI_CATALOG.milestones.map((m) => m.level),
        Array.from(
            {
                length: 20,
            },
            (_, i) => i + 1
        )
    );
    for (const m of ONI_CATALOG.milestones) {
        assert.equal(m.title, oniLevelTitle(m.level), `título do nível ${m.level}`);
    }
});
test('catálogo: marcos das Regeneração e Ação Lendária aparecem nos níveis da fonte', () => {
    const feature = (level, name) =>
        ONI_CATALOG.milestones
            .find((m) => m.level === level)
            ?.features.find((f) => f.name === name);
    assert.ok(feature(2, 'Regeneração Oni'));
    assert.ok(feature(5, 'Regeneração Aprimorada'));
    assert.ok(feature(6, 'Pressão Demoníaca'));
    assert.ok(feature(9, 'Regeneração Superior'));
    assert.ok(feature(10, 'Aura Predatória'));
    assert.ok(feature(11, 'Recusar a Queda'));
    assert.ok(feature(13, 'Ação Lendária I'));
    assert.ok(feature(13, 'Regeneração Monstruosa'));
    assert.ok(feature(17, 'Ação Lendária II'));
    assert.ok(feature(19, 'Ação Lendária III'));
    assert.ok(feature(20, 'Ação Mítica'));
});
test('dano desarmado por nível: 2+FOR no nível 1, evolui nos níveis 4, 7, 10, 13, 16 e 20', () => {
    assert.deepEqual(
        ONI_CATALOG.unarmed.map((r) => r.level),
        [1, 4, 7, 10, 13, 16, 20]
    );
    assert.equal(unarmedAt(1).luta, '2 + FOR');
    assert.equal(unarmedAt(1).garras, '2 + DEX');
    assert.equal(unarmedAt(3).luta, '2 + FOR');
    assert.equal(unarmedAt(4).luta, '1d6 + FOR');
    assert.equal(unarmedAt(6).luta, '1d6 + FOR');
    assert.equal(unarmedAt(7).garras, '2d6 + DEX');
    assert.equal(unarmedAt(12).luta, '2d8 + FOR', 'nível 12 ainda usa a linha do 10');
    assert.equal(unarmedAt(20).luta, '6d10 + FOR');
    assert.equal(unarmedAt(0).luta, '2 + FOR', 'nível abaixo de 1 é limitado a 1');
});
test('Regeneração Oni: dado por nível igual ao texto da fonte', () => {
    assert.equal(regenerationDice(1), null);
    assert.equal(regenerationDice(2), '1d4');
    assert.equal(regenerationDice(4), '1d4');
    assert.equal(regenerationDice(5), '1d6');
    assert.equal(regenerationDice(9), '2d4');
    assert.equal(regenerationDice(20), '2d4');
    const reg = (lv, name) =>
        ONI_CATALOG.milestones.find((m) => m.level === lv).features.find((f) => f.name === name)
            .text;
    assert.match(reg(2, 'Regeneração Oni'), /VIT \+ 1d4 PDV/);
    assert.match(reg(5, 'Regeneração Aprimorada'), /VIT \+ 1d6 PDV/);
    assert.match(reg(9, 'Regeneração Superior'), /2d4 \+ VIT PDV/);
});
test('graus das Especializações: 10 × 20, rank de cada grau igual ao da tabela do Oni', () => {
    assert.deepEqual(
        ONI_CATALOG.specializations.map((s) => s.id).sort(),
        ONI_SPECIALIZATIONS.map((s) => s.id).sort()
    );
    for (const spec of ONI_CATALOG.specializations) {
        assert.equal(spec.grades.length, 20, `${spec.name}: graus`);
        for (const g of spec.grades) {
            assert.equal(g.rank, oniSpecializationRank(g.level), `${spec.name} grau ${g.level}`);
            assert.ok(g.name && g.text, `${spec.name} grau ${g.level} sem nome ou texto`);
        }
    }
});
test('graus: desbloqueio pelo nível do Oni e grau atual', () => {
    const view = specializationGrades('tita', 3);
    assert.equal(view.name, 'Titan');
    assert.equal(view.grades.filter((g) => g.unlocked).length, 3);
    assert.equal(view.grades.find((g) => g.current).level, 3);
    assert.equal(specializationGrades('', 3), null);
});
test('marcos: níveis alcançados e atual conforme o nível do Oni', () => {
    const rows = milestoneRows(6);
    assert.equal(rows.filter((r) => r.reached).length, 6);
    assert.equal(rows.find((r) => r.current).level, 6);
    assert.equal(clampLevel(99), 20);
    assert.equal(clampLevel(-3), 1);
});
test('catálogo: o JSON commitado é o que o gerador produz a partir da fonte', sourceOpts(), () => {
    const committed = JSON.parse(readFileSync(OUTPUT_FILE, 'utf8'));
    assert.deepEqual(buildOniCatalog(DOCS_DIR), committed, 'rode node tools/build-oni-catalog.mjs');
});
test(
    'origens: PDV e PDK base da fonte batem com ONI_ORIGINS (quando a fonte existe)',
    sourceOpts(),
    () => {
        for (const [file, id] of Object.entries(FILE_TO_ORIGIN)) {
            const md = readFileSync(`${DOCS_DIR}/Origens/${file}.md`, 'utf8');
            const pdv = md.match(/PDV:?\s*`?(\d+)\s*\+\s*VIT/);
            const pdk = md.match(/PDK:?\s*`?(\d+)\s*\+/);
            if (!pdv || !pdk) continue; // Exterminador Corrompido usa fórmula própria (30 + VIT × 3)
            assert.equal(
                ONI_ORIGINS[id].pdv({
                    vit: 0,
                }),
                Number(pdv[1]),
                `${file}: PDV base`
            );
            assert.equal(
                ONI_ORIGINS[id].pdk({
                    fdv: 0,
                }),
                Number(pdk[1]),
                `${file}: PDK base`
            );
        }
    }
);
