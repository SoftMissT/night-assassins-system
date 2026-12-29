import test from 'node:test';
import assert from 'node:assert/strict';
import {
    AETHERION_HIT_BONUS,
    ALLY_WILL_CLASH_BONUS,
    BLADE_COLORS,
    LIBERATION_REQUIREMENTS,
    MAX_ALMA_PDR_BONUS,
    PACTO_ALLY_CAP_DEFAULT,
    PACTO_STAGES,
    PACTO_USES_PDR,
    POSSESSION_PHASES,
    URNA_WEAPONS,
    advancePossession,
    almaColorBonuses,
    almaFormPdrReduction,
    almaPdrMaxBonus,
    baptismFromD6,
    bloodRitualPdv,
    canAdvanceStage,
    clampAllies,
    colorFromD12,
    intensityFrom3d20,
    naturalD20,
    possessionReachedTotal,
    postureFromD20,
    recoverPossession,
    rupturaResult,
    triggerFrom3d20,
    willClashResult,
} from '../module/core/pacto.mjs';
test('Pacto v3.0: PDR exclusivo das Respirações e exatamente 3 estágios funcionais', () => {
    assert.equal(PACTO_USES_PDR, false);
    assert.equal(AETHERION_HIT_BONUS, 1);
    assert.deepEqual(Object.keys(PACTO_STAGES), ['0', '1', '2', '3']);
    assert.equal(PACTO_STAGES[1].name, 'Pacto Inicial');
    assert.equal(PACTO_STAGES[2].name, 'Primeira Liberação');
    assert.equal(PACTO_STAGES[3].name, 'Liberação Verdadeira');
    assert.equal(URNA_WEAPONS.length, 14);
});
test('Alma da Lâmina v3.1: Batismo d6, 12 Cores d12, Integração e teto +51 PDR', () => {
    assert.equal(Object.keys(BLADE_COLORS).length, 12);
    assert.equal(baptismFromD6(1)?.id, 'perturbado');
    assert.equal(baptismFromD6(4)?.id, 'comum');
    assert.equal(baptismFromD6(5)?.id, 'purificado');
    assert.equal(baptismFromD6(6)?.pdrBonus, 5);
    assert.equal(colorFromD12(1)?.id, 'cinza');
    assert.equal(colorFromD12(7)?.id, 'dourada');
    assert.equal(colorFromD12(12)?.id, 'ambar');
    assert.equal(
        almaPdrMaxBonus({
            integration: 1,
            baptism: 'comum',
            color: 'cinza',
            breathingLevel: 1,
        }),
        0
    );
    assert.equal(
        almaPdrMaxBonus({
            integration: 2,
            baptism: 'mestre',
            color: 'azul',
            breathingLevel: 2,
        }),
        15
    );
    assert.equal(
        almaPdrMaxBonus({
            integration: 4,
            baptism: 'mestre',
            color: 'rosa',
            breathingLevel: 4,
        }),
        51
    );
    assert.equal(
        almaPdrMaxBonus({
            integration: 4,
            baptism: 'mestre',
            color: 'rosa',
            breathingLevel: 10,
        }),
        MAX_ALMA_PDR_BONUS
    );
    assert.equal(
        almaFormPdrReduction({
            color: 'cinza',
            integration: 1,
        }),
        1
    );
    assert.equal(
        almaFormPdrReduction({
            color: 'cinza',
            integration: 4,
        }),
        2
    );
    assert.equal(
        almaFormPdrReduction({
            color: 'azul',
            integration: 4,
        }),
        1
    );
    assert.deepEqual(
        almaColorBonuses('azul').map((b) => [b.channel, b.value]),
        [
            ['esquiva', 3],
            ['bloqueio', 3],
        ]
    );
    assert.deepEqual(
        almaColorBonuses('preta').map((b) => [b.channel, b.value]),
        [['bloqueio', 4]]
    );
    assert.deepEqual(
        almaColorBonuses('dourada').map((b) => [b.channel, b.value]),
        [['acerto', 4]]
    );
    assert.deepEqual(
        almaColorBonuses('coral').map((b) => [b.channel, b.value]),
        [['iniciativa', 4]]
    );
    assert.deepEqual(
        almaColorBonuses('vermelha').map((b) => [b.channel, b.value]),
        [['danoFixo', 2]]
    );
});
test('Cerimônia de Vínculo: Postura 1d20, Intensidade 3d20 e Gatilho 3d20', () => {
    assert.equal(postureFromD20(1).id, 'hostil');
    assert.equal(postureFromD20(10).id, 'reticente');
    assert.equal(postureFromD20(20).id, 'receptivo');
    assert.equal(intensityFrom3d20(10).id, 'fragil');
    assert.equal(intensityFrom3d20(31).id, 'comum');
    assert.equal(intensityFrom3d20(58).id, 'absoluto');
    assert.equal(triggerFrom3d20(12).id, 'comum');
    assert.equal(triggerFrom3d20(25).id, 'tensao');
    assert.equal(triggerFrom3d20(45).id, 'raro');
    assert.equal(triggerFrom3d20(59).id, 'oculto');
});
test('Ruptura Temporária, Disputa de Vontades (+2 por aliado) e Possessão Progressiva', () => {
    assert.deepEqual(
        rupturaResult({
            total: 17,
            cd: 16,
        }),
        {
            success: true,
            total: 17,
            cd: 16,
            demonMayReact: false,
        }
    );
    assert.deepEqual(
        rupturaResult({
            total: 14,
            cd: 16,
        }),
        {
            success: false,
            total: 14,
            cd: 16,
            demonMayReact: true,
        }
    );
    assert.equal(ALLY_WILL_CLASH_BONUS, 2);
    const win = willClashResult({
        bearerTotal: 21,
        demonTotal: 18,
        allies: 2,
    });
    assert.equal(win.winner, 'portador');
    assert.equal(win.allyBonus, 4);
    assert.equal(win.possessionAdvances, false);
    const lose = willClashResult({
        bearerTotal: 12,
        demonTotal: 19,
        allies: 1,
    });
    assert.equal(lose.winner, 'demonio');
    assert.equal(lose.possessionAdvances, true);
    // Guia de Criação §5 (Opção A, adotada pelo operador): empate vai ao portador.
    const tie = willClashResult({
        bearerTotal: 15,
        demonTotal: 15,
    });
    assert.equal(tie.winner, 'portador');
    assert.equal(tie.tied, true);
    assert.equal(tie.possessionAdvances, false);
    assert.equal(POSSESSION_PHASES[1].name, 'Influência');
    assert.equal(POSSESSION_PHASES[2].name, 'Interferência no Controle');
    assert.equal(POSSESSION_PHASES[3].name, 'Possessão Total');
    assert.equal(advancePossession(0), 1);
    assert.equal(advancePossession(3), 3);
    assert.equal(recoverPossession(2), 1);
    assert.equal(recoverPossession(0), 0);
});
test('Ritual de Sangue (regra do operador): 10% do PDV atual, mínimo 1, nunca sobe', () => {
    assert.equal(bloodRitualPdv(100), 10);
    assert.equal(bloodRitualPdv(37), 3);
    assert.equal(bloodRitualPdv(5), 1);
    assert.equal(bloodRitualPdv(1), 1);
    assert.equal(bloodRitualPdv(0), 0);
    assert.equal(bloodRitualPdv(-2), -2);
    for (const v of [1, 2, 9, 10, 11, 99, 250]) {
        const after = bloodRitualPdv(v);
        assert.ok(after >= 1 && after <= v, `PDV ${v} -> ${after} fora de [1, ${v}]`);
    }
});
test('Disputa de Vontades (Guia §5, Opção A): empate vai ao portador; 20 natural abre Marco; 1 natural perde', () => {
    assert.equal(
        willClashResult({
            bearerTotal: 15,
            demonTotal: 15,
            tieGoesTo: 'demonio',
        }).winner,
        'demonio'
    );
    const nat20 = willClashResult({
        bearerTotal: 9,
        demonTotal: 18,
        naturalBearer: 20,
    });
    assert.equal(nat20.winner, 'portador');
    assert.equal(nat20.reason, 'natural20');
    assert.equal(nat20.relationMark, true);
    assert.equal(nat20.possessionAdvances, false);
    const nat1 = willClashResult({
        bearerTotal: 25,
        demonTotal: 10,
        naturalBearer: 1,
    });
    assert.equal(nat1.winner, 'demonio');
    assert.equal(nat1.reason, 'natural1');
    assert.equal(nat1.possessionAdvances, true);
    assert.equal(nat1.relationMark, false);
    const plain = willClashResult({
        bearerTotal: 12,
        demonTotal: 15,
        naturalBearer: 13,
    });
    assert.equal(plain.winner, 'demonio');
    assert.equal(plain.reason, 'total');
    assert.equal(plain.relationMark, false);
});
test('Teto de aliados (setting pactoAllyCap): clampAllies e willClashResult; cap 0 vale', () => {
    assert.equal(PACTO_ALLY_CAP_DEFAULT, 3);
    assert.equal(clampAllies(5, 3), 3);
    assert.equal(clampAllies(2, 3), 2);
    assert.equal(clampAllies(4, 0), 0);
    assert.equal(clampAllies(-1, 3), 0);
    assert.equal(clampAllies(7), 7);
    const capped = willClashResult({
        bearerTotal: 20,
        demonTotal: 15,
        allies: 9,
        allyCap: 3,
    });
    assert.equal(capped.allyCount, 3);
    assert.equal(capped.allyBonus, 3 * ALLY_WILL_CLASH_BONUS);
    const none = willClashResult({
        bearerTotal: 20,
        demonTotal: 15,
        allies: 9,
        allyCap: 0,
    });
    assert.equal(none.allyCount, 0);
    assert.equal(none.allyBonus, 0);
});
test('naturalD20 lê o primeiro d20 de um Roll e ignora outros dados', () => {
    assert.equal(
        naturalD20({
            dice: [
                {
                    faces: 20,
                    results: [
                        {
                            result: 20,
                        },
                    ],
                },
            ],
        }),
        20
    );
    assert.equal(
        naturalD20({
            dice: [
                {
                    faces: 6,
                    results: [
                        {
                            result: 6,
                        },
                    ],
                },
            ],
        }),
        null
    );
    assert.equal(naturalD20({}), null);
});
test('Liberação: canAdvanceStage só avança com os 4 requisitos; estágio 0 e 3 nunca avançam', () => {
    const full = Object.fromEntries(LIBERATION_REQUIREMENTS.map((r) => [r.key, true]));
    for (let n = 0; n <= 4; n++) {
        const liberation = Object.fromEntries(
            LIBERATION_REQUIREMENTS.slice(0, n).map((r) => [r.key, true])
        );
        const gate = canAdvanceStage({
            stage: 1,
            liberation,
        });
        assert.equal(gate.met, n, `com ${n} requisitos marcados`);
        assert.equal(gate.ok, n === 4, `com ${n} requisitos marcados`);
    }
    const none = canAdvanceStage({
        stage: 1,
        liberation: {},
    });
    assert.match(none.reason, /Faltam 4 requisito/);
    assert.equal(
        canAdvanceStage({
            stage: 0,
            liberation: full,
        }).ok,
        false
    );
    assert.equal(
        canAdvanceStage({
            stage: 3,
            liberation: full,
        }).ok,
        false
    );
    assert.equal(
        canAdvanceStage({
            stage: 1,
            liberation: full,
        }).next,
        2
    );
    assert.equal(
        canAdvanceStage({
            stage: 1,
            liberation: full,
        }).nextLabel,
        'Primeira Liberação'
    );
    assert.equal(
        canAdvanceStage({
            stage: 2,
            liberation: full,
        }).next,
        3
    );
    assert.equal(
        canAdvanceStage({
            stage: 2,
            liberation: full,
        }).nextLabel,
        'Liberação Verdadeira'
    );
});
test('Possessão Total: aviso e vídeo só na transição de <3 para 3', () => {
    assert.equal(possessionReachedTotal(2, 3), true);
    assert.equal(possessionReachedTotal(3, 3), false);
    assert.equal(possessionReachedTotal(1, 2), false);
});
