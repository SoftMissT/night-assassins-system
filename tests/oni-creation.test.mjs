/**
 * Criação do Oni (module/core/oni-creation.mjs): reserva, validação, update do ator e pontos de atributo por nível.
 * Os números de pontos e a reserva são conferidos no catálogo e no plano de criação.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    MINION_MAX_LEVEL,
    MINION_PACKAGES,
    ONI_ATTRIBUTE_IDS,
    ONI_CREATION_POOL,
    attributePointsUpTo,
    defaultAssignment,
    minionMaxResources,
    oniCreationUpdate,
    oniFinalAttributes,
    startingDraft,
    validateOniCreation,
} from '../module/core/oni-creation.mjs';
import { oniLevelUpPlan } from '../module/core/oni-levels.mjs';
import { ONI_ATTRIBUTE_CAP, ONI_ORIGINS, ONI_SPECIALIZATIONS, oniMaxResources } from '../module/core/oni.mjs';
import { ONI_CATALOG } from '../module/core/oni-catalog.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = {
    originId: Object.keys(ONI_ORIGINS)[0],
    level: 1,
    specializationId: '',
    assigned: defaultAssignment(),
    bonus: ['car', 'fdv', 'sab'],
};
test('Criação: reserva é 4/3/2/2/1/1/1 (soma 14) e a sugestão inicial é válida', () => {
    assert.deepEqual([...ONI_CREATION_POOL], [4, 3, 2, 2, 1, 1, 1]);
    assert.equal(
        ONI_CREATION_POOL.reduce((a, b) => a + b, 0),
        14
    );
    assert.equal(validateOniCreation(base).ok, true);
    assert.equal(ONI_ATTRIBUTE_CAP, 12, 'teto por atributo');
});
test('Criação: a reserva também aparece no plano de criação (§1.3)', () => {
    const plan = join(ROOT, 'plans', 'night-assassins-criacao-atributos-progressao.md');
    let text;
    try {
        text = readFileSync(plan, 'utf8');
    } catch {
        return; // plano fora do checkout
    }
    assert.match(text, /4, 3, 2, 2, 1, 1, 1/);
});
test('Criação: valor fora da reserva ou repetido é erro', () => {
    const repeated = {
        ...base,
        assigned: {
            ...base.assigned,
            vit: 4,
            dex: 4,
        },
    };
    const r = validateOniCreation(repeated);
    assert.equal(r.ok, false);
    assert.match(r.errors.join(' '), /cada valor entra uma vez/);
});
test('Criação: origem inválida, nível fora de 1–20 e especialização desconhecida são erros', () => {
    assert.equal(
        validateOniCreation({
            ...base,
            originId: 'nao_existe',
        }).ok,
        false
    );
    assert.equal(
        validateOniCreation({
            ...base,
            level: 0,
        }).ok,
        false
    );
    assert.equal(
        validateOniCreation({
            ...base,
            level: 21,
        }).ok,
        false
    );
    assert.equal(
        validateOniCreation({
            ...base,
            specializationId: 'inventada',
        }).ok,
        false
    );
    assert.equal(
        validateOniCreation({
            ...base,
            specializationId: ONI_SPECIALIZATIONS[0].id,
        }).ok,
        true
    );
});
test('Criação: update grava origem, nível inteiro, especialização e os 7 atributos', () => {
    const r = oniCreationUpdate({
        ...base,
        level: '7',
        specializationId: '',
    });
    assert.equal(r.ok, true);
    assert.equal(r.update['system.originId'], base.originId);
    assert.equal(r.update['system.level'], 7);
    assert.equal(r.update['system.specializationId'], '');
    for (const id of ONI_ATTRIBUTE_IDS) {
        assert.ok(`system.attributes.${id}` in r.update, `atributo ${id} no update`);
    }
});
test('Criação: update recusado não traz caminhos de escrita', () => {
    const r = oniCreationUpdate({
        ...base,
        originId: '',
    });
    assert.equal(r.ok, false);
    assert.equal(r.update, null);
});
test('Criação: pontos de atributo por nível seguem a progressão (11 até o nível 20)', () => {
    assert.equal(attributePointsUpTo(1), 0);
    assert.equal(attributePointsUpTo(2), 0);
    assert.equal(attributePointsUpTo(3), 1);
    assert.equal(attributePointsUpTo(5), 2, '3 e 4');
    assert.equal(attributePointsUpTo(11), 5, '3, 4, 6, 8 e 11');
    assert.equal(attributePointsUpTo(12), 7, '+2 no 12');
    assert.equal(attributePointsUpTo(13), 9, '+2 no 13');
    assert.equal(attributePointsUpTo(16), 11, '+2 FDV no 16');
    assert.equal(attributePointsUpTo(20), 11);
});
test('Criação: os textos de ganho de atributo batem com a tabela de pontos (catálogo)', () => {
    const byLevel = Object.fromEntries(ONI_CATALOG.milestones.map((m) => [m.level, m]));
    for (const lv of [3, 4, 6, 8, 11]) {
        assert.ok(
            byLevel[lv].gains.some((g) => g.includes('+1 em um atributo')),
            `nível ${lv}: +1 em um atributo`
        );
    }
    const f12 = byLevel[12].features.find((f) => f.name === 'Aprimoramento Amplo');
    assert.ok(f12?.text.includes('+1 em dois atributos'), 'nível 12: +1 em dois atributos');
    const f13 = byLevel[13].features.find((f) => f.name === 'Aumento de Corpo Demoníaco');
    assert.ok(
        f13?.text.includes('+2 VIT') && f13.text.includes('+1 em dois'),
        'nível 13: +2 ou +1+1'
    );
    assert.ok(byLevel[16].gains.includes('+2 FDV'), 'nível 16: +2 FDV');
});
test('Criação: rascunho parte dos atributos gravados quando formam a reserva mais o +1; senão, da reserva sugerida sem bônus', () => {
    // Reserva 4/3/2/2/1/1/1 com +1 em car, fdv e sab: total final gravado.
    const gravados = {
        vit: 4,
        dex: 3,
        for: 2,
        car: 3,
        fdv: 2,
        int: 1,
        sab: 2,
    };
    const d = startingDraft(gravados);
    // Mais de um trio reproduz a mesma soma; o rascunho pega o primeiro na ordem dos atributos. A soma final é o que vale.
    assert.equal(d.bonus.filter(Boolean).length, 3, 'três atributos marcados');
    assert.deepEqual(
        [...ONI_CREATION_POOL].sort((a, b) => b - a),
        ONI_ATTRIBUTE_IDS.map((id) => d.assigned[id]).sort((a, b) => b - a),
        'a reserva do rascunho é a mesma distribuição'
    );
    assert.deepEqual(
        oniFinalAttributes(d.assigned, d.bonus),
        gravados,
        'reserva mais +1 reproduz o total gravado'
    );
    assert.deepEqual(
        startingDraft({}),
        {
            assigned: defaultAssignment(),
            bonus: ['', '', ''],
        },
        'Oni zerado: sugestão e +1 vazio'
    );
    // Oni gravado só com a reserva (soma 14, antes da regra do +1): a distribuição fica e o +1 é escolha do jogador.
    const legado = {
        vit: 2,
        dex: 1,
        for: 4,
        car: 1,
        fdv: 3,
        int: 2,
        sab: 1,
    };
    assert.deepEqual(
        startingDraft(legado),
        {
            assigned: legado,
            bonus: ['', '', ''],
        },
        'reserva pura preservada'
    );
    assert.deepEqual(
        startingDraft({
            vit: 9,
            dex: 9,
        }).bonus,
        ['', '', ''],
        'valores fora da reserva: +1 vazio'
    );
});
test('Criação: o +1 exige três atributos diferentes, escolhidos pelo jogador', () => {
    const sem = validateOniCreation({
        ...base,
        bonus: ['', '', ''],
    });
    assert.equal(sem.ok, false, 'nenhum atributo escolhido não grava');
    assert.match(sem.errors.join(' '), /Escolha 3 atributos/);
    assert.equal(
        validateOniCreation({
            ...base,
            bonus: ['vit', 'dex'],
        }).ok,
        false,
        'dois não bastam'
    );
    assert.equal(
        validateOniCreation({
            ...base,
            bonus: ['vit', 'dex', 'for', 'car'],
        }).ok,
        false,
        'quatro não cabem'
    );
    const repetido = validateOniCreation({
        ...base,
        bonus: ['vit', 'vit', 'dex'],
    });
    assert.equal(repetido.ok, false, 'dois pontos no mesmo atributo não pode');
    assert.match(repetido.errors.join(' '), /três atributos diferentes/);
    assert.equal(
        validateOniCreation({
            ...base,
            bonus: ['vit', 'xyz', 'dex'],
        }).ok,
        false,
        'atributo desconhecido'
    );
    assert.equal(
        validateOniCreation({
            ...base,
            bonus: ['vit', 'dex', 'for'],
        }).ok,
        true,
        'três diferentes'
    );
});
test('Criação: o teto 12 vale para o total final, com o +1', () => {
    // Reserva com 4 em VIT: +1 em VIT dá 5 (ok). Para estourar o teto precisa de um atributo já em 12.
    const alto = {
        ...base,
        assigned: {
            ...base.assigned,
            vit: 4,
        },
    };
    assert.equal(
        validateOniCreation({
            ...alto,
            bonus: ['vit', 'dex', 'for'],
        }).ok,
        true,
        'VIT 5 fica no teto'
    );
    const estouro = validateOniCreation({
        ...base,
        assigned: {
            ...base.assigned,
            vit: 12,
            dex: 3,
            for: 2,
        },
        bonus: ['vit', 'dex', 'car'],
    });
    assert.equal(estouro.ok, false);
    assert.match(estouro.errors.join(' '), /Teto de 12/);
});
test('Criação: update grava a reserva mais o +1 em cada atributo escolhido', () => {
    const r = oniCreationUpdate({
        ...base,
        bonus: ['vit', 'dex', 'sab'],
    });
    assert.equal(r.ok, true);
    assert.equal(r.update['system.attributes.vit'], 5, 'VIT 4 + 1');
    assert.equal(r.update['system.attributes.dex'], 4, 'DEX 3 + 1');
    assert.equal(r.update['system.attributes.for'], 2, 'FOR sem bônus');
    assert.equal(r.update['system.attributes.sab'], 2, 'SAB 1 + 1');
});
test('Criação: o +1 é a regra da criação e não a da progressão de nível', () => {
    const plan = join(ROOT, 'plans', 'night-assassins-criacao-atributos-progressao.md');
    let text;
    try {
        text = readFileSync(plan, 'utf8');
    } catch {
        return; // plano fora do checkout
    }
    assert.match(text, /\+1 em três atributos diferentes/);
});
test('Minion Oni: criação grava flag oniCreation e subida de nível segue a tabela do Guia de Minions (teto 6)', () => {
    const r = oniCreationUpdate({
        creationType: 'minion',
        originId: 'oni_comum',
        level: 1,
        minionTier: 'forte',
        minionPackage: 'bruto',
        minionAttack: 'pancada',
        minionWeakness: 'Obedece ordens sem pensar',
    });
    assert.equal(r.ok, true);
    assert.deepEqual(r.update['flags.night-assassins.oniCreation'], {
        creationType: 'minion',
        minionTier: 'forte',
        minionPackage: 'bruto',
    });

    const attrs = MINION_PACKAGES.bruto.attributes;
    let sys = {
        level: 1,
        originId: 'oni_comum',
        attributes: { ...attrs },
        pdvRolls: {},
        resources: {
            pdv: { value: 20, bonus: r.update['system.resources.pdv.bonus'] },
            pdk: { value: 8, bonus: r.update['system.resources.pdk.bonus'] },
        },
        notes: r.update['system.notes'],
    };

    for (let lv = 1; lv < MINION_MAX_LEVEL; lv++) {
        const plan = oniLevelUpPlan(sys, { flags: { 'night-assassins': { oniCreation: { creationType: 'minion' } } } });
        assert.equal(plan.ok, true, `nível ${lv} -> ${lv + 1}`);
        assert.equal(plan.dPdv, 1);
        assert.equal(plan.dPdk, 0);
        sys = {
            ...sys,
            level: plan.to,
            resources: {
                pdv: { value: plan.update['system.resources.pdv.value'], bonus: plan.update['system.resources.pdv.bonus'] },
                pdk: { value: sys.resources.pdk.value, bonus: plan.update['system.resources.pdk.bonus'] },
            },
        };
        const base = oniMaxResources({ level: sys.level, origin: sys.originId, attributes: sys.attributes, pdvRolls: sys.pdvRolls });
        const expected = minionMaxResources({ tier: 'forte', level: sys.level, attributes: attrs });
        assert.equal(base.pdv + sys.resources.pdv.bonus, expected.pdv, `PDV máximo no nível ${sys.level}`);
        assert.equal(base.pdk + sys.resources.pdk.bonus, expected.pdk, `PDK de Cena constante (8) no nível ${sys.level}`);
    }

    const capped = oniLevelUpPlan(sys, { flags: { 'night-assassins': { oniCreation: { creationType: 'minion' } } } });
    assert.equal(capped.ok, false);
    assert.match(capped.reason, /6/);
});
