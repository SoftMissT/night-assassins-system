import test from 'node:test';
import assert from 'node:assert/strict';
import {
    applyResourceDeltas,
    breathingResourceDefs,
    buildExecContext,
    formSideInfo,
    gotasFromDamage,
    hasBreathingKey,
    instintoNebulosoBonus,
    mergedBreathingResourceDefs,
    metalTemperaturaBlockBonus,
    planDamageSummary,
} from '../module/core/breathing-resources.mjs';
import { compatCost, pairCompatibility } from '../module/core/dual-breathing.mjs';
import { resolveLevel } from '../module/core/forms-exec.mjs';
import * as METAL from '../tools/lib/tipadas/metal.mjs';
import * as SANGUE from '../tools/lib/tipadas/sangue.mjs';
import * as CHAMAS from '../tools/lib/tipadas/chamas.mjs';
import * as NEVE from '../tools/lib/tipadas/neve.mjs';
import * as NEVOA from '../tools/lib/tipadas/nevoa.mjs';
import * as PEDRA from '../tools/lib/tipadas/pedra.mjs';
test('breathing-resources: definições cobrem metal, sangue, chamas, neve, nevoa e pedra', () => {
    for (const key of ['metal', 'sangue', 'chamas', 'neve', 'nevoa', 'pedra']) {
        const d = breathingResourceDefs(key);
        assert.ok(d.resources.length + d.states.length > 0, key);
    }
});
test('Metal Forja Viva: Temperatura 0-6 concede +0/+1/+2/+3 em Bloqueio', () => {
    assert.equal(metalTemperaturaBlockBonus(0), 0);
    assert.equal(metalTemperaturaBlockBonus(1), 0);
    assert.equal(metalTemperaturaBlockBonus(2), 1);
    assert.equal(metalTemperaturaBlockBonus(3), 1);
    assert.equal(metalTemperaturaBlockBonus(4), 2);
    assert.equal(metalTemperaturaBlockBonus(5), 2);
    assert.equal(metalTemperaturaBlockBonus(6), 3);
    assert.equal(metalTemperaturaBlockBonus(9), 3);
});
test('applyResourceDeltas aplica ganhos, gastos e limites corretamente', () => {
    const next = applyResourceDeltas(
        {
            temperatura: 5,
            'acertos-forjados': 2,
        },
        [
            {
                name: 'Temperatura',
                op: 'ganhar',
                delta: 3,
            },
            {
                name: 'Acertos Forjados',
                op: 'gastar',
                delta: 1,
            },
        ],
        [],
        'metal'
    );
    assert.equal(next.temperatura, 6);
    assert.equal(next['acertos-forjados'], 1);
});
test('buildExecContext + resolveLevel executa formas tipadas de metal, sangue, chamas, neve, nevoa e pedra', () => {
    const ctx = buildExecContext({
        attributes: {
            for: 5,
            dex: 4,
            vit: 4,
            fdv: 4,
            car: 3,
            sab: 3,
            int: 3,
        },
        level: 10,
        breathingLevel: 3,
        resources: {
            temperatura: 4,
            'acertos-forjados': 2,
            'gotas-de-vida': 3,
            cristais: 2,
        },
        weaponHeat: 15,
        weaponStoneBreak: 2,
        freeze: 2,
        danoInicial: 10,
    });
    for (const [name, mod] of [
        ['metal', METAL],
        ['sangue', SANGUE],
        ['chamas', CHAMAS],
        ['neve', NEVE],
        ['nevoa', NEVOA],
        ['pedra', PEDRA],
    ]) {
        const form = mod.FORMAS[0];
        const lvl = form.levels.find((l) => l.level === 1 && l.mechanic !== null);
        assert.ok(lvl, `${name}: primeira forma tem nível 1 executável`);
        const res = resolveLevel(lvl, ctx);
        assert.equal(res.ok, true, `${name}: resolveLevel ok (${res.problems.join('; ')})`);
        assert.ok(res.plan, `${name}: devolveu plan`);
    }
    const dmg = planDamageSummary([
        {
            dice: {
                count: 2,
                sides: 8,
            },
            flat: 3,
            attrBonus: 5,
            types: ['cortante'],
        },
    ]);
    assert.equal(dmg.formula, '2d8 + 8');
    assert.deepEqual(dmg.types, ['cortante']);
});
test('Duas Respirações: Metal + Sangue (Compatível) e Chamas + Neve (Incompatível) fundem recursos e custos', () => {
    const msPair = pairCompatibility('metal', 'sangue');
    assert.equal(msPair.compat, 'compativel');
    const msCost = compatCost(msPair.compat);
    const msDefs = mergedBreathingResourceDefs(['metal', 'sangue']);
    assert.ok(msDefs.resources.some((r) => r.key === 'temperatura'));
    assert.ok(msDefs.resources.some((r) => r.key === 'gotas-de-vida'));
    assert.ok(msDefs.states.some((s) => s.key === 'metal-branco'));
    const msSide = formSideInfo('sangue', {
        primaryKey: 'metal',
        secondaryKey: 'sangue',
        primaryLevel: 3,
        secondaryLevel: 2,
        pairCost: msCost,
    });
    assert.equal(msSide.isSecondary, true);
    assert.equal(msSide.effectiveBreathingLevel, 2);
    assert.equal(msSide.extraPdr, 1);
    assert.equal(msSide.extraPdv, 0);
    const cnPair = pairCompatibility('chamas', 'neve');
    assert.equal(cnPair.compat, 'incompativel');
    const cnCost = compatCost(cnPair.compat);
    const cnDefs = mergedBreathingResourceDefs(['chamas', 'neve']);
    assert.ok(cnDefs.resources.some((r) => r.key === 'fogo-fatuo'));
    assert.ok(cnDefs.resources.some((r) => r.key === 'cristais'));
    assert.ok(cnDefs.resources.some((r) => r.key === 'congelar'));
    const cnSide = formSideInfo('neve', {
        primaryKey: 'chamas',
        secondaryKey: 'neve',
        primaryLevel: 3,
        secondaryLevel: 2,
        pairCost: cnCost,
    });
    assert.equal(cnSide.isSecondary, true);
    assert.equal(cnSide.extraPdr, 2);
    assert.equal(cnSide.extraPdv, 2);
});
test('Passivas automáticas: Sangue (Gotas 1/2/3), Névoa (Instinto +2/+3) e hasBreathingKey (Primária e Secundária)', () => {
    assert.equal(gotasFromDamage(0), 0);
    assert.equal(gotasFromDamage(5), 1);
    assert.equal(gotasFromDamage(14), 2);
    assert.equal(gotasFromDamage(25), 3);
    assert.equal(instintoNebulosoBonus(1), 2);
    assert.equal(instintoNebulosoBonus(2), 2);
    assert.equal(instintoNebulosoBonus(3), 3);
    assert.equal(instintoNebulosoBonus(4), 3);
    const derived = {
        breathing: {
            key: 'metal',
        },
        secondaryBreathing: {
            key: 'sangue',
        },
    };
    assert.equal(hasBreathingKey(derived, 'metal'), true);
    assert.equal(hasBreathingKey(derived, 'sangue'), true);
    assert.equal(hasBreathingKey(derived, 'neve'), false);
});
