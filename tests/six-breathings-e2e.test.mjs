import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
    applyResourceDeltas,
    buildExecContext,
    clampBreathingResource,
    formSideInfo,
    gotasFromDamage,
    hasBreathingKey,
    instintoNebulosoBonus,
    mergedBreathingResourceDefs,
    metalTemperaturaBlockBonus,
    planDamageSummary,
} from '../module/core/breathing-resources.mjs';
import { compatCost, pairCompatibility } from '../module/core/dual-breathing.mjs';
import { levelAvailability, resolveLevel } from '../module/core/forms-exec.mjs';

const TARGET_BREATHINGS = ['metal', 'sangue', 'chamas', 'neve', 'nevoa', 'pedra'];
const FORMAS_DIR = path.resolve('src-packs/formas');

function loadTargetForms() {
    const items = [];
    for (const file of fs.readdirSync(FORMAS_DIR)) {
        if (!file.endsWith('.json')) continue;
        const doc = JSON.parse(fs.readFileSync(path.join(FORMAS_DIR, file), 'utf8'));
        if (TARGET_BREATHINGS.includes(doc.system?.breathing) && (doc.type === 'form' || doc.type === 'form-combo')) {
            items.push(doc);
        }
    }
    return items;
}

test('6 Respirações (Metal, Sangue, Chamas, Neve, Névoa, Pedra): todos os níveis tipados executam sem erro', () => {
    const items = loadTargetForms();
    assert.ok(items.length >= 50, `esperava >=50 formas/combos, veio ${items.length}`);
    let executedLevels = 0;

    for (const item of items) {
        const bKey = item.system.breathing;
        const levels = (item.system.levels ?? []).filter((l) => l.gap !== 'intencional' && l.mechanic);
        for (const lvl of levels) {
            const ctx = buildExecContext({
                attributes: { for: 6, dex: 6, vit: 5, fdv: 5, car: 4, sab: 4, int: 4 },
                level: 14,
                breathingLevel: 4,
                resources: { temperatura: 6, 'acertos-forjados': 3, 'gotas-de-vida': 5, cristais: 6 },
                states: bKey === 'metal' ? ['metal-branco'] : bKey === 'nevoa' ? ['veu-nebuloso'] : [],
                weaponHeat: 30,
                weaponStoneBreak: 4,
                freeze: 5,
                invest: lvl.cost?.pdrVariable?.min ?? 2,
                danoInicial: 15,
            });
            const av = levelAvailability(item.system, lvl, { playerLevel: 14, breathingLevel: 4 });
            assert.equal(typeof av.usable, 'boolean');
            const res = resolveLevel(lvl, ctx);
            assert.ok(res.plan, `${item.name} N${lvl.level} (${bKey}) não gerou plano: ${res.problems.join('; ')}`);
            const nextRes = applyResourceDeltas(ctx.resources, res.plan.resource, res.plan.cost?.extras, bKey);
            assert.equal(typeof nextRes, 'object');
            const dmg = planDamageSummary(res.plan.damage);
            assert.equal(typeof dmg.formula, 'string');
            executedLevels++;
        }
    }
    assert.ok(executedLevels >= 180, `esperava >=180 níveis tipados executados, veio ${executedLevels}`);
});

test('Duas Respirações: Metal + Sangue (Compatível) e Chamas + Neve (Incompatível) com recursos, passivas e limites', () => {
    // Par 1: Metal (Primária) + Sangue (Secundária)
    const pairMS = pairCompatibility('metal', 'sangue');
    assert.equal(pairMS.compat, 'compativel');
    const costMS = compatCost(pairMS.compat);
    const defsMS = mergedBreathingResourceDefs(['metal', 'sangue']);
    assert.deepEqual(
        defsMS.resources.map((r) => [r.key, r.breathing, r.max]),
        [
            ['temperatura', 'metal', 6],
            ['acertos-forjados', 'metal', 4],
            ['gotas-de-vida', 'sangue', 7],
        ]
    );
    // Clamp usando a respiração secundária respeita cap 7 de Sangue (não 99!)
    assert.equal(clampBreathingResource('gotas-de-vida', 12, 'sangue'), 7);
    assert.equal(gotasFromDamage(25), 3);
    assert.equal(metalTemperaturaBlockBonus(6), 3);
    assert.equal(hasBreathingKey({ breathing: { key: 'metal' }, secondaryBreathing: { key: 'sangue' } }, 'sangue'), true);

    const sideSangue = formSideInfo('sangue', {
        primaryKey: 'metal',
        secondaryKey: 'sangue',
        primaryLevel: 4,
        secondaryLevel: 2,
        pairCost: costMS,
    });
    assert.equal(sideSangue.isSecondary, true);
    assert.equal(sideSangue.effectiveBreathingLevel, 2);

    // Par 2: Chamas (Primária) + Neve (Secundária)
    const pairCN = pairCompatibility('chamas', 'neve');
    assert.equal(pairCN.compat, 'incompativel');
    const costCN = compatCost(pairCN.compat);
    const sideNeve = formSideInfo('neve', {
        primaryKey: 'chamas',
        secondaryKey: 'neve',
        primaryLevel: 4,
        secondaryLevel: 2,
        pairCost: costCN,
    });
    assert.equal(sideNeve.isSecondary, true);
    assert.ok(sideNeve.extraPdr > 0 || sideNeve.extraPdv > 0, 'par incompatível deve aplicar custo extra');
    assert.equal(clampBreathingResource('congelar', 9, 'neve'), 5);
    assert.equal(clampBreathingResource('cristais', 30, 'neve'), 20);
    assert.equal(instintoNebulosoBonus(2), 2);
    assert.equal(instintoNebulosoBonus(3), 3);
});
