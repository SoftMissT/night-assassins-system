import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { slayerLevelDownPlan, slayerMaxAt } from '../module/core/slayer-levels.mjs';
import { oniLevelDownPlan } from '../module/core/oni-levels.mjs';
import { ONI_ATTRIBUTE_LEVELS, oniMaxResources } from '../module/core/oni.mjs';
// Descer de nível (Slayer e Oni), funções puras. Os máximos vêm das mesmas contas da ficha (slayerMaxAt, oniMaxResources).
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ATTRS = {
    vit: 3,
    dex: 3,
    for: 3,
    car: 3,
    fdv: 3,
    int: 3,
    sab: 3,
};

function slayerSys({
    level = 1,
    progression = {},
    pdv = 0,
    pdr = 0,
    classId = '',
    originId = 'origem_samurai',
} = {}) {
    return {
        level,
        originId,
        classId,
        gift: '',
        giftAttr: '',
        metal: '',
        attributes: {
            ...ATTRS,
        },
        attributeBonus: {
            vit: 0,
            dex: 0,
            for: 0,
            car: 0,
            fdv: 0,
            int: 0,
            sab: 0,
        },
        progression: {
            gain3: '',
            gain7: '',
            gain13: '',
            gain15: '',
            gain19: '',
            level14: '',
            level20: '',
            mb2d6: 0,
            ...progression,
        },
        resources: {
            pdv: {
                value: pdv,
            },
            pdr: {
                value: pdr,
            },
        },
    };
}
/** Sistema no nível `level` com os valores atuais cheios, para o Descer comparar o máximo com o valor atual. */
function fullAt(level, progression = {}, extra = {}) {
    const base = slayerSys({
        level,
        progression,
        ...extra,
    });
    const max = slayerMaxAt(base, level, base.progression);
    base.resources = {
        pdv: {
            value: max.pdv,
        },
        pdr: {
            value: max.pdr,
        },
    };
    return base;
}
test('Slayer: nível 1 não desce e origem fora do catálogo bloqueia', () => {
    const low = slayerLevelDownPlan(
        slayerSys({
            level: 1,
        })
    );
    assert.equal(low.ok, false);
    assert.match(low.reason, /mínimo/);
    const noOrigin = slayerLevelDownPlan(
        slayerSys({
            level: 5,
            originId: 'origem_que_nao_existe',
        })
    );
    assert.equal(noOrigin.ok, false);
    assert.match(noOrigin.reason, /Origem/);
});
test('Slayer: desfaz o ganho de atributo do nível 7 e o máximo volta ao do nível 6', () => {
    const sys = fullAt(7, {
        gain7: 'vit',
    });
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.ok, true);
    assert.equal(plan.to, 6);
    assert.equal(plan.update['system.level'], 6);
    assert.equal(plan.update['system.progression'].gain7, '');
    const at6 = slayerMaxAt(
        slayerSys({
            level: 6,
            progression: {
                gain7: '',
            },
        }),
        6,
        {
            ...sys.progression,
            gain7: '',
        }
    );
    assert.equal(plan.update['system.resources.pdv.value'], at6.pdv);
    assert.equal(plan.update['system.resources.pdr.value'], at6.pdr);
    assert.ok(
        plan.undone.some((line) => line.includes('VIT')),
        plan.undone.join(' | ')
    );
    assert.deepEqual(plan.warnings, []);
});
test('Slayer: o Mestre de Batalha 2d6 sai do nível 11 e o PDV máximo cai exatamente o rolado', () => {
    const sys = fullAt(
        11,
        {
            mb2d6: 7,
        },
        {
            classId: 'classe_mb',
        }
    );
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.ok, true);
    assert.equal(plan.update['system.progression'].mb2d6, 0);
    // Mesmo nível 11, com e sem o 2d6: a diferença é exatamente o rolado.
    const withRoll = slayerMaxAt(sys, 11, sys.progression).pdv;
    const noRoll = slayerMaxAt(sys, 11, {
        ...sys.progression,
        mb2d6: 0,
    }).pdv;
    assert.equal(withRoll - noRoll, 7);
    assert.equal(plan.update['system.resources.pdv.value'], plan.max.after.pdv);
    assert.ok(plan.undone.some((line) => line.includes('2d6')));
});
test('Slayer: a classe escolhida no nível 4 sai, com aviso no diálogo', () => {
    const sys = fullAt(
        4,
        {},
        {
            classId: 'classe_mb',
        }
    );
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.ok, true);
    assert.equal(plan.update['system.classId'], '');
    assert.ok(plan.undone.some((line) => line.includes('nível 4')));
});
test('Slayer: capstone do nível 14 sai e o ganho do nível 14 é devolvido', () => {
    const sys = fullAt(14, {
        level14: 'pdv',
    });
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.ok, true);
    assert.equal(plan.update['system.progression'].level14, '');
    assert.ok(plan.max.before.pdv > plan.max.after.pdv);
});
test('Slayer: PDV atual acima do novo máximo é cortado no máximo do nível de baixo', () => {
    const sys = fullAt(7, {
        gain7: 'vit',
    });
    sys.resources.pdv.value += 50;
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.update['system.resources.pdv.value'], plan.max.after.pdv);
});
test('Slayer: ganho não gravado não bloqueia; avisa que o máximo foi recalculado sem ele', () => {
    const plan = slayerLevelDownPlan(
        fullAt(7, {
            gain7: '',
        })
    );
    assert.equal(plan.ok, true);
    assert.equal(plan.warnings.length, 1);
    assert.match(plan.warnings[0], /nível 7/);
});
test('Slayer: subir e descer voltam ao mesmo máximo (round trip)', () => {
    const before = fullAt(6);
    const maxBefore = slayerMaxAt(before, 6, before.progression);
    const withGain = fullAt(7, {
        gain7: 'dex',
    });
    const plan = slayerLevelDownPlan(withGain);
    assert.equal(plan.max.after.pdv, maxBefore.pdv);
    assert.equal(plan.max.after.pdr, maxBefore.pdr);
});
const oniSys = ({
    level = 4,
    pdvRolls = {
        2: 3,
        3: 4,
        4: 6,
    },
    pdv = 0,
    pdk = 0,
    wounds = 0,
    bonus = {},
} = {}) => ({
    level,
    originId: 'oni_comum',
    attributes: {
        ...ATTRS,
    },
    pdvRolls,
    fallLevel: 0,
    formerPdrMax: 0,
    death: {
        wounds,
    },
    resources: {
        pdv: {
            value: pdv,
            bonus: bonus.pdv ?? 0,
        },
        pdk: {
            value: pdk,
            bonus: bonus.pdk ?? 0,
        },
    },
});
test('Oni: nível 1 não desce; origem inválida não bloqueia a redução do nível', () => {
    assert.equal(
        oniLevelDownPlan(
            oniSys({
                level: 1,
            })
        ).ok,
        false
    );
    const plan = oniLevelDownPlan({
        ...oniSys({
            level: 4,
        }),
        originId: 'origem_que_nao_existe',
    });
    assert.equal(plan.ok, true);
    assert.equal(plan.update['system.level'], 3);
    assert.equal(plan.max.pdv, null);
    assert.equal(plan.update['system.resources.pdv.value'], undefined);
});
test('Oni: nível 4 desce para 3 e apaga pdvRolls[4]; o máximo recalcula e o atual é cortado', () => {
    const full = oniMaxResources({
        level: 4,
        origin: 'oni_comum',
        attributes: ATTRS,
        pdvRolls: {
            2: 3,
            3: 4,
            4: 6,
        },
    });
    const plan = oniLevelDownPlan(
        oniSys({
            level: 4,
            pdv: full.pdv,
            pdk: full.pdk,
        })
    );
    assert.equal(plan.ok, true);
    assert.equal(plan.update['system.level'], 3);
    assert.equal(plan.update['system.pdvRolls.4'], 0);
    const at3 = oniMaxResources({
        level: 3,
        origin: 'oni_comum',
        attributes: ATTRS,
        pdvRolls: {
            2: 3,
            3: 4,
            4: 0,
        },
    });
    assert.equal(plan.max.pdv, at3.pdv);
    assert.equal(plan.update['system.resources.pdv.value'], at3.pdv);
    assert.equal(plan.update['system.resources.pdk.value'], at3.pdk);
    assert.ok(plan.undone.some((line) => line.includes('6')));
});
test('Oni: o nível em ONI_ATTRIBUTE_LEVELS avisa que os atributos têm de ser revertidos à mão', () => {
    assert.ok(ONI_ATTRIBUTE_LEVELS.includes(4));
    const plan = oniLevelDownPlan(
        oniSys({
            level: 4,
        })
    );
    assert.ok(plan.warnings.some((w) => w.includes('nível 4') && w.includes('à mão')));
    const none = oniLevelDownPlan(
        oniSys({
            level: 5,
            pdvRolls: {
                2: 3,
                3: 4,
                4: 6,
                5: 5,
            },
        })
    );
    assert.deepEqual(none.warnings, []);
});
test('Oni: nível de PDV fixo (13 ou mais) não mexe em pdvRolls', () => {
    const plan = oniLevelDownPlan(
        oniSys({
            level: 14,
            pdvRolls: {},
        })
    );
    assert.equal(plan.ok, true);
    assert.equal(
        Object.keys(plan.update).some((k) => k.startsWith('system.pdvRolls.')),
        false
    );
});
test('Oni: PDV rolado do nível 12 é apagado mesmo quando ainda não tinha valor (fica 0)', () => {
    const plan = oniLevelDownPlan(
        oniSys({
            level: 12,
            pdvRolls: {
                12: 0,
            },
        })
    );
    assert.equal(plan.update['system.pdvRolls.12'], 0);
    assert.ok(plan.undone.some((line) => line.includes('ainda não rolado')));
});
test('Oni: Ferida e bônus entram no máximo recalculado, como no modelo', () => {
    const plan = oniLevelDownPlan(
        oniSys({
            level: 5,
            pdv: 999,
            wounds: 2,
            bonus: {
                pdv: 1,
            },
        })
    );
    const base = oniMaxResources({
        level: 4,
        origin: 'oni_comum',
        attributes: ATTRS,
        pdvRolls: {
            2: 3,
            3: 4,
            4: 6,
        },
    });
    assert.equal(plan.max.pdv, Math.max(0, base.pdv + 1 - 2));
    assert.equal(plan.update['system.resources.pdv.value'], plan.max.pdv);
});
test('Slayer: o teto parte do máximo mostrado (bônus de ajuste) e volta com a mesma soma', () => {
    const sys = fullAt(7, {
        gain7: 'vit',
    });
    const m7 = slayerMaxAt(sys, 7, sys.progression).pdv;
    const m6 = slayerMaxAt(sys, 6, {
        ...sys.progression,
        gain7: '',
    }).pdv;
    assert.ok(m7 > m6, 'o ganho de VIT no nível 7 precisa mudar o PDV para o teste valer');
    sys.resources.pdv = {
        value: m7 + 20,
        max: m7 + 20,
    };
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.shown.pdv.max[1], m6 + 20);
    assert.equal(plan.update['system.resources.pdv.value'], m6 + 20);
});
test('Slayer: PDV atual acima de 0 não cai a 0 pelo Descer; fica em 1 com aviso', () => {
    const sys = fullAt(7, {
        gain7: 'vit',
    });
    sys.resources.pdv = {
        value: 1,
    };
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.update['system.resources.pdv.value'], 1);
    assert.ok(
        plan.warnings.some((w) => w.includes('ficou em 1')),
        plan.warnings.join(' | ')
    );
});
test('Slayer: PDV já em 0 continua em 0, sem aviso de piso', () => {
    const sys = fullAt(7, {
        gain7: 'vit',
    });
    sys.resources.pdv = {
        value: 0,
    };
    const plan = slayerLevelDownPlan(sys);
    assert.equal(plan.update['system.resources.pdv.value'], 0);
    assert.equal(
        plan.warnings.some((w) => w.includes('ficou em 1')),
        false
    );
});
test('Slayer: o Fôlego atual nunca passa do máximo novo, e o resumo traz os três recursos', () => {
    const sys = fullAt(7, {
        gain7: 'vit',
    });
    sys.resources.folego = {
        value: 50,
        max: 50,
    };
    const plan = slayerLevelDownPlan(sys);
    assert.ok(plan.update['system.resources.folego.value'] <= plan.shown.folego.max[1]);
    assert.ok(['pdv', 'pdr', 'folego'].every((k) => Array.isArray(plan.shown[k].value)));
});
test('Slayer: a classe do nível 4 aparece pelo nome, não pelo id', () => {
    const plan = slayerLevelDownPlan(
        fullAt(
            4,
            {},
            {
                classId: 'classe_mb',
            }
        )
    );
    assert.equal(
        plan.undone.some((line) => line.includes('classe_mb')),
        false
    );
    assert.ok(
        plan.undone.some((line) => line.includes('Mestre')),
        plan.undone.join(' | ')
    );
});
test('Oni: o aviso de atributos não cita um número de ganho', () => {
    const plan = oniLevelDownPlan(
        oniSys({
            level: 12,
            pdvRolls: {
                12: 0,
            },
        })
    );
    const warn = plan.warnings.find((w) => w.includes('nível 12'));
    assert.ok(warn, plan.warnings.join(' | '));
    assert.equal(/\+\s?\d/.test(warn), false);
});
test('Templates: o nível vira selo (sem input) e os botões de Subir, Descer e Resetar existem nas duas fichas', () => {
    const slayer = readFileSync(join(ROOT, 'templates/actor/slayer-sheet.hbs'), 'utf8');
    const oni = readFileSync(join(ROOT, 'templates/actor/oni-sheet.hbs'), 'utf8');
    for (const [name, text] of [
        ['slayer', slayer],
        ['oni', oni],
    ]) {
        assert.equal(
            /<input[^>]*name="system\.level"/.test(text),
            false,
            `${name}: nível ainda é input`
        );
        assert.ok(text.includes('data-action="levelDown"'), `${name}: falta o botão Descer`);
        assert.ok(
            text.includes('data-action="resetCharacter"'),
            `${name}: falta o botão Resetar ficha`
        );
    }
    assert.ok(oni.includes('data-action="levelUp"'), 'oni: falta o botão Subir de nível');
    assert.ok(slayer.includes('data-action="levelUp"'), 'slayer: falta o botão Subir de nível');
});
test('level-up.mjs: sem tags HTML ou interpolações quebradas nos selects do modal', () => {
    const src = readFileSync(join(ROOT, 'module/apps/level-up.mjs'), 'utf8');
    assert.equal(/<\s+\/|\$\s+\{|<\s+option\b/.test(src), false);
    assert.ok(src.includes('<option value="${id}">${name}</option>'));
});
