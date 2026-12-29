import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    CREATION_CATALOG_VERSION,
    D22_CATALOG_VERSION,
    STANDARD_POOL,
    assignPool,
    giftFromD100,
    giftLabel,
    giftRollCount,
    originDie,
    originFromD12,
    parseDiscordPool,
    poolAttemptOptions,
    poolMatches,
} from '../module/core/creation.mjs';
import {
    ATTRIBUTE_IDS,
    GIFTS,
    ORIGINS,
    attributeSnapshots,
    catalogChoices,
    catalogLabel,
    giftBonusPerLevel,
    originMilestones,
    slayerMaxResources,
} from '../module/core/progression.mjs';
import { giftAttributeBonuses, resolveBonuses } from '../module/core/bonuses.mjs';
import {
    ONI_LEVEL_GAINS,
    oniKekkijutsuRank,
    oniLevelTitle,
    oniMaxResources,
    oniSpecializationRank,
} from '../module/core/oni.mjs';
test('all d100 faces follow the homebrew Habilidades Especiais table', () => {
    // Habilidades Especiais.md: 01-25, 26-36, 37-47, 48-58, 59-69, 70-80, 81-91, 92-98, 99, 100.
    const ranges = [
        [25, 'sem_habilidade'],
        [36, 'tato_sensitivo'],
        [47, 'audicao_sobrenatural'],
        [58, 'visao_agucada'],
        [69, 'olfato_sobrenatural'],
        [80, 'metamorfose_carnivora'],
        [91, 'tsuyoi'],
        [98, 'marechi'],
        [99, 'oketsu'],
        [100, 'marca_do_destino'],
    ];
    let face = 1;
    for (const [end, id] of ranges) {
        for (; face <= end; face++) assert.equal(giftFromD100(face), id, `d100=${face}`);
    }
    assert.equal(face, 101, 'the table covers 1-100');
    assert.deepEqual(
        Object.keys(GIFTS),
        ranges.map(([, id]) => id),
        'no Gift outside the table'
    );
    for (const invalid of [0, -1, 101, 1.5, NaN, undefined, 'abc'])
        assert.equal(giftFromD100(invalid), null, `d100=${invalid}`);
    assert.equal(giftLabel(98), '98 → Marechi');
    assert.equal(giftLabel(0), '0');
});
test('Gift rolls: 2, or 3 for Descendente Perdido / sangue antigo (§4.1)', () => {
    assert.equal(giftRollCount('origem_ninja'), 2);
    assert.equal(giftRollCount('origem_descendente_perdido'), 3);
    assert.equal(giftRollCount('origem_samurai', true), 3);
});
test('all d12 faces map to the twelve homebrew Origins; there is no other Origin', () => {
    const expected = [
        'origem_artista_marcial',
        'origem_civilizado',
        'origem_corsario',
        'origem_criado_ex_hashira',
        'origem_descendente_perdido',
        'origem_estrangeiro',
        'origem_isolado',
        'origem_militar',
        'origem_monge',
        'origem_ninja',
        'origem_samurai',
        'origem_tsuguko',
    ];
    assert.deepEqual(
        expected.map((_, i) => originFromD12(i + 1)),
        expected
    );
    assert.deepEqual(Object.keys(ORIGINS), expected);
    for (const invalid of [0, -1, 13, 22, 1.5, NaN, undefined, 'abc'])
        assert.equal(originFromD12(invalid), null, `d12=${invalid}`);
    for (const id of [...Object.keys(ORIGINS), ...Object.keys(GIFTS)])
        assert.ok(!id.startsWith('vanilla_'), id);
});
test('catalog version 3; only sheets created on version 2 rolled the Origin on a d22', () => {
    assert.equal(CREATION_CATALOG_VERSION, 3);
    assert.equal(D22_CATALOG_VERSION, 2);
    assert.equal(originDie(1), 'd12', 'v0.0.3 sheets (schema default)');
    assert.equal(originDie(2), 'd22', 'v0.0.4 sheets');
    assert.equal(originDie(CREATION_CATALOG_VERSION), 'd12');
    assert.equal(originDie(undefined), 'd12');
});
test('homebrew Origin milestones: level 1 and level 6 abilities', () => {
    const marks = originMilestones(ORIGINS.origem_ninja, 5);
    assert.deepEqual(
        marks.map(({ level, name, unlocked }) => [level, name, unlocked]),
        [
            [1, 'Passo Fantasma', true],
            [6, 'Ponto Cego', false],
        ]
    );
    assert.deepEqual(originMilestones(null, 5), []);
});
test('Tsuguko with Marechi keeps its values', () => {
    const snapshots = attributeSnapshots({
        vit: 3,
        fdv: 2,
    });
    assert.deepEqual(
        slayerMaxResources({
            level: 1,
            origin: 'origem_tsuguko',
            snapshots,
            gift: 'marechi',
        }),
        {
            pdv: 15,
            pdr: 19,
        }
    );
});
test('sheets saved with removed vanilla ids degrade without throwing', () => {
    const snapshots = attributeSnapshots({
        vit: 3,
        fdv: 2,
    });
    const legacyOrigins = ['vanilla_aldeao', 'vanilla_tsuguko', 'vanilla_mestre_uma_coisa'];
    const legacyGifts = [
        'vanilla_marechi',
        'vanilla_transformacao_demoniaca',
        'vanilla_tato_agucado',
        'vanilla_visao_agucada',
    ];
    const noGift = Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, 0]));
    for (const origin of legacyOrigins) {
        // Unknown Origin: PDV/PDR stay uncalculated until the GM re-chooses in Correções do Mestre.
        assert.deepEqual(
            slayerMaxResources({
                level: 5,
                origin,
                snapshots,
                gift: 'vanilla_marechi',
            }),
            {
                pdv: null,
                pdr: null,
            }
        );
        assert.deepEqual(originMilestones(ORIGINS[origin], 6), []);
        assert.equal(catalogLabel(ORIGINS, origin), `${origin} (fora do catálogo)`);
        const options = catalogChoices(ORIGINS, origin);
        assert.equal(options.length, 13);
        assert.deepEqual(options[0], {
            id: origin,
            name: `${origin} (fora do catálogo)`,
            selected: true,
            legacy: true,
        });
        assert.equal(
            options.filter((o) => o.selected).length,
            1,
            'the stored id stays the only selected option'
        );
    }
    for (const gift of legacyGifts) {
        // Unknown Gift: grants nothing; a homebrew Origin still computes its maxima.
        assert.deepEqual(giftBonusPerLevel(gift, 5), {
            pdv: 0,
            pdr: 0,
        });
        assert.deepEqual(giftAttributeBonuses(gift, 6, 'vit'), noGift);
        assert.deepEqual(
            resolveBonuses({
                gift,
                level: 6,
            }),
            resolveBonuses({
                level: 6,
            })
        );
        assert.deepEqual(
            slayerMaxResources({
                level: 3,
                origin: 'origem_ninja',
                snapshots,
                gift,
            }),
            slayerMaxResources({
                level: 3,
                origin: 'origem_ninja',
                snapshots,
            })
        );
        assert.equal(catalogLabel(GIFTS, gift), `${gift} (fora do catálogo)`);
        assert.equal(catalogChoices(GIFTS, gift)[0].legacy, true);
    }
    // A level-13 gain already stored (by a removed vanilla Origin) is still honoured; nothing writes a new one.
    assert.equal(
        attributeSnapshots(
            {
                vit: 3,
            },
            '',
            '',
            'vit'
        )[13].vit,
        4
    );
});
test('catalog labels and choices for current ids', () => {
    assert.equal(catalogLabel(ORIGINS, 'origem_tsuguko'), 'Tsuguko');
    assert.equal(catalogLabel(GIFTS, 'sem_habilidade'), 'Sem Habilidade');
    assert.equal(catalogLabel(ORIGINS, ''), '');
    const origins = catalogChoices(ORIGINS, 'origem_ninja');
    assert.equal(origins.length, 12);
    assert.deepEqual(
        origins.filter((o) => o.selected).map((o) => o.id),
        ['origem_ninja']
    );
    assert.ok(origins.every((o) => !o.legacy && !/\((autoral|vanilla)\)/.test(o.name)));
    assert.deepEqual(
        catalogChoices(GIFTS, '').filter((o) => o.selected),
        []
    );
    assert.equal(catalogChoices(GIFTS, '').length, 10);
});
test('7d4 attempts: 1st use/reroll, 2nd use 1st or 2nd/reroll, 3rd mandatory (§1.2)', () => {
    assert.deepEqual(poolAttemptOptions(1), {
        canReroll: true,
        usable: [1],
    });
    assert.deepEqual(poolAttemptOptions(2), {
        canReroll: true,
        usable: [1, 2],
    });
    assert.deepEqual(poolAttemptOptions(3), {
        canReroll: false,
        usable: [3],
    });
});
test('Discord pool: exactly seven integers ≥ 1, legacy counter text', () => {
    assert.deepEqual(parseDiscordPool('4, 3, 2; 2 1 1 1'), {
        values: [4, 3, 2, 2, 1, 1, 1],
        count: 7,
        ok: true,
        text: '7 de 7 pronto',
    });
    assert.equal(parseDiscordPool('4 3').text, '5 valores restantes');
    assert.equal(parseDiscordPool('1 1 1 1 1 1 1 1').text, '1 valor excedente');
    assert.equal(parseDiscordPool('4 3 2 2 1 1 0').ok, false);
});
test('pool distribution uses each value exactly once', () => {
    const ok = assignPool(STANDARD_POOL, {
        vit: 0,
        dex: 1,
        for: 2,
        car: 3,
        fdv: 4,
        int: 5,
        sab: 6,
    });
    assert.equal(ok.ok, true);
    assert.deepEqual(ok.values, {
        vit: 4,
        dex: 3,
        for: 2,
        car: 2,
        fdv: 1,
        int: 1,
        sab: 1,
    });
    assert.equal(poolMatches(STANDARD_POOL, ok.values), true);
    const dup = assignPool(STANDARD_POOL, {
        vit: 0,
        dex: 0,
        for: 2,
        car: 3,
        fdv: 4,
        int: 5,
        sab: 6,
    });
    assert.equal(dup.ok, false);
    assert.deepEqual(dup.duplicated, ['dex']);
    assert.deepEqual(
        assignPool(STANDARD_POOL, {
            vit: 0,
        }).missing.length,
        6
    );
});
test('Oni: level 1 is Origin only; accumulated PDK matches §7.2 (+72 at 10, +254 at 20)', () => {
    const attrs = {
        vit: 3,
        fdv: 2,
    };
    const l1 = oniMaxResources({
        level: 1,
        origin: 'oni_comum',
        attributes: attrs,
    });
    assert.deepEqual(l1, {
        pdv: 21,
        pdk: 14,
        missingRolls: [],
    });
    const rolls = Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((l) => [l, 3]));
    assert.equal(
        oniMaxResources({
            level: 10,
            origin: 'oni_comum',
            attributes: attrs,
            pdvRolls: rolls,
        }).pdk,
        14 + 72
    );
    const l20 = oniMaxResources({
        level: 20,
        origin: 'oni_comum',
        attributes: attrs,
        pdvRolls: rolls,
    });
    assert.equal(l20.pdk, 14 + 254);
    assert.equal(l20.pdv, 21 + 11 * 3 + 300 + 3 * 12, '11 níveis de dado (2–12) + fixos 13–20');
    assert.equal(ONI_LEVEL_GAINS[9].pdk, 20, 'nível 9 inclui o Pulso de Sangue Superior');
});
test('Oni: missing PDV rolls are reported, never guessed', () => {
    const r = oniMaxResources({
        level: 4,
        origin: 'oni_comum',
        attributes: {
            vit: 2,
            fdv: 1,
        },
        pdvRolls: {
            2: 4,
        },
    });
    assert.deepEqual(r.missingRolls, [3, 4]);
    const zero = oniMaxResources({
        level: 4,
        origin: 'oni_comum',
        attributes: {
            vit: 2,
            fdv: 1,
        },
        pdvRolls: {
            2: 4,
            3: 0,
        },
    });
    assert.deepEqual(zero.missingRolls, [3, 4], '0 is not a possible roll and must stay pending');
});
test('Oni: rank da Especialização segue a tabela de graus (D 1–4 … SS 20)', () => {
    assert.equal(oniSpecializationRank(0), null);
    assert.equal(oniSpecializationRank(1), 'D');
    assert.equal(oniSpecializationRank(4), 'D');
    assert.equal(oniSpecializationRank(5), 'C');
    assert.equal(oniSpecializationRank(8), 'C');
    assert.equal(oniSpecializationRank(9), 'B');
    assert.equal(oniSpecializationRank(13), 'A');
    assert.equal(oniSpecializationRank(16), 'A');
    assert.equal(oniSpecializationRank(17), 'S');
    assert.equal(oniSpecializationRank(19), 'S');
    assert.equal(oniSpecializationRank(20), 'SS');
});
test('Oni: títulos de nível e Rank do Kekkijutsu seguem a progressão', () => {
    assert.equal(oniKekkijutsuRank(4), null);
    assert.equal(oniKekkijutsuRank(5), 'C');
    assert.equal(oniKekkijutsuRank(9), 'B');
    assert.equal(oniKekkijutsuRank(12), 'A');
    assert.equal(oniKekkijutsuRank(15), 'S');
    assert.equal(oniKekkijutsuRank(18), 'SS');
    assert.equal(oniLevelTitle(1), 'Oni Recém-Transformado');
    assert.equal(oniLevelTitle(20), 'Rei dos Onis');
    assert.equal(oniLevelTitle(99), 'Rei dos Onis');
});
