import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    ABILITY_COSTS,
    ILLUMINATION_MASTERIES,
    canUseCampo,
    canUseFormaAbsoluta,
    canUseIntencao,
    canUseUnidade,
    illuminationCost,
    isForbiddenReroll,
    stageAbilities,
} from '../module/core/abilities.mjs';
test('stage abilities unlock at 15/16/17/18/19/20', () => {
    assert.deepEqual(stageAbilities(14), {
        corpoTemperado: false,
        intencaoMarcial: false,
        iluminacaoMarcial: false,
        campoMarcial: false,
        unidadeCorpoAlma: false,
        formaAbsoluta: false,
    });
    assert.equal(stageAbilities(15).corpoTemperado, true);
    assert.equal(stageAbilities(16).intencaoMarcial, true);
    assert.equal(stageAbilities(17).iluminacaoMarcial, true);
    assert.equal(stageAbilities(18).campoMarcial, true);
    assert.equal(stageAbilities(19).unidadeCorpoAlma, true);
    assert.equal(stageAbilities(20).formaAbsoluta, true);
    assert.equal(stageAbilities(19).formaAbsoluta, false);
});
test('Intenção Marcial: FDV, 3 PDR, once per combat, no natural 1 or forbidden test', () => {
    assert.equal(
        canUseIntencao({
            level: 16,
            used: false,
            pdr: 3,
            attrId: 'fdv',
            natural: 7,
            label: 'Vontade',
        }),
        true
    );
    assert.equal(
        canUseIntencao({
            level: 16,
            used: true,
            pdr: 9,
            attrId: 'fdv',
            natural: 7,
            label: 'Vontade',
        }),
        false
    );
    assert.equal(
        canUseIntencao({
            level: 16,
            used: false,
            pdr: 2,
            attrId: 'fdv',
            natural: 7,
            label: 'Vontade',
        }),
        false
    );
    assert.equal(
        canUseIntencao({
            level: 16,
            used: false,
            pdr: 9,
            attrId: 'for',
            natural: 7,
            label: 'Força',
        }),
        false
    );
    assert.equal(
        canUseIntencao({
            level: 16,
            used: false,
            pdr: 9,
            attrId: 'fdv',
            natural: 1,
            label: 'Vontade',
        }),
        false
    );
    assert.equal(
        canUseIntencao({
            level: 16,
            used: false,
            pdr: 9,
            attrId: 'fdv',
            natural: 7,
            label: 'Teste de Morte',
        }),
        false
    );
    assert.equal(
        canUseIntencao({
            level: 15,
            used: false,
            pdr: 9,
            attrId: 'fdv',
            natural: 7,
            label: 'Vontade',
        }),
        false
    );
});
test('Unidade de Corpo e Alma: failed by 1-3, 4 PDR, once per combat', () => {
    assert.equal(
        canUseUnidade({
            level: 19,
            used: false,
            pdr: 4,
            cd: 20,
            total: 18,
            natural: 12,
        }),
        true
    );
    assert.equal(
        canUseUnidade({
            level: 19,
            used: false,
            pdr: 4,
            cd: 20,
            total: 17,
            natural: 12,
        }),
        true
    );
    assert.equal(
        canUseUnidade({
            level: 19,
            used: false,
            pdr: 4,
            cd: 20,
            total: 16,
            natural: 12,
        }),
        false
    );
    assert.equal(
        canUseUnidade({
            level: 19,
            used: false,
            pdr: 4,
            cd: 20,
            total: 17,
            natural: 1,
        }),
        false
    );
    assert.equal(
        canUseUnidade({
            level: 19,
            used: false,
            pdr: 4,
            cd: 20,
            total: 17,
            natural: 12,
            label: 'Maldição',
        }),
        false
    );
    assert.equal(
        canUseUnidade({
            level: 18,
            used: false,
            pdr: 9,
            cd: 20,
            total: 18,
            natural: 12,
        }),
        false
    );
    assert.equal(
        canUseUnidade({
            level: 19,
            used: true,
            pdr: 9,
            cd: 20,
            total: 18,
            natural: 12,
        }),
        false
    );
});
test('Campo and Forma Absoluta costs and once-per-combat gates', () => {
    assert.equal(
        canUseCampo({
            level: 18,
            used: false,
            pdr: 6,
        }),
        true
    );
    assert.equal(
        canUseCampo({
            level: 18,
            used: false,
            pdr: 5,
        }),
        false
    );
    assert.equal(
        canUseCampo({
            level: 18,
            used: true,
            pdr: 9,
        }),
        false
    );
    assert.equal(
        canUseFormaAbsoluta({
            level: 20,
            used: false,
            pdr: 8,
        }),
        true
    );
    assert.equal(
        canUseFormaAbsoluta({
            level: 19,
            used: false,
            pdr: 9,
        }),
        false
    );
    assert.equal(ABILITY_COSTS.campoMarcial, 6);
    assert.equal(ABILITY_COSTS.formaAbsoluta, 8);
});
test('Economia reduces 2 PDR, floor 1; other masteries keep the cost; all three exist', () => {
    assert.equal(illuminationCost(1, 'economia'), 1);
    assert.equal(illuminationCost(3, 'economia'), 1);
    assert.equal(illuminationCost(6, 'economia'), 4);
    assert.equal(illuminationCost(0, 'economia'), 0);
    assert.equal(illuminationCost(6, 'precisao'), 6);
    assert.deepEqual(Object.keys(ILLUMINATION_MASTERIES), ['precisao', 'economia', 'fluidez']);
    assert.equal(isForbiddenReroll('Teste de Morte'), true);
    assert.equal(isForbiddenReroll('Acerto'), false);
    assert.equal(isForbiddenReroll('Impacto'), false, 'não confundir impacto com pacto');
});
