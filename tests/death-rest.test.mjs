import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    DOWNED_LOCKS,
    canStabilize,
    deathTestResult,
    downedBlock,
    exhaustionStep,
    finalStandResult,
    stabilizeResult,
    woundDamage,
} from '../module/core/combat.mjs';
import { isWoundOnly } from '../module/core/damage.mjs';
import {
    REST_STATUSES,
    REST_TICK_IDS,
    fieldRestCeiling,
    fieldRestPdr,
    fieldRestPdv,
    fractureResult,
    restEffects,
} from '../module/core/rest.mjs';
/* ---------------------------------------------------------------- Teste de Morte ---------------------------------------------------------------- */
test('death test: 1 natural wakes (1d4 + VIT, +1 Exaustão, marks zeroed)', () => {
    const r = deathTestResult(1, {
        marks: 2,
        vit: 3,
    });
    assert.equal(r.result, 'wake');
    assert.equal(r.pdvFormula, '1d4 + 3');
    assert.equal(r.exhaustion, 1);
    assert.equal(r.marks, 0);
});
test('death test: 2–10 hold, nothing changes', () => {
    for (const n of [2, 5, 10]) {
        const r = deathTestResult(n, {
            marks: 1,
        });
        assert.equal(r.result, 'hold', `natural ${n}`);
    }
});
test('death test: 11–19 add one Death Mark, 3rd = death', () => {
    assert.deepEqual(
        deathTestResult(11, {
            marks: 0,
        }),
        {
            result: 'mark',
            marks: 1,
            death: false,
        }
    );
    assert.deepEqual(
        deathTestResult(19, {
            marks: 2,
        }),
        {
            result: 'mark',
            marks: 3,
            death: true,
        }
    );
});
test('death test: 20 natural kills; marks never exceed 3', () => {
    assert.equal(
        deathTestResult(20, {
            marks: 0,
        }).result,
        'death'
    );
    assert.equal(
        deathTestResult(11, {
            marks: 3,
        }).marks,
        3
    );
});
test('death test: stabilized pauses the test entirely', () => {
    assert.deepEqual(
        deathTestResult(20, {
            marks: 0,
            stabilized: true,
        }),
        {
            result: 'stabilized',
        }
    );
});
/* ------------------------------------------------------------ Determinação Final ------------------------------------------------------------ */
test('final stand: 1 natural dies regardless of the total', () => {
    assert.deepEqual(finalStandResult(1, 30, 15), {
        result: 'death',
    });
});
test('final stand: 20 natural = 1d4 + VIT and +1 Exaustão', () => {
    const r = finalStandResult(20, 25, 99, {
        vit: 2,
    });
    assert.equal(r.result, 'critical');
    assert.equal(r.pdvFormula, '1d4 + 2');
    assert.equal(r.exhaustion, 1);
});
test('final stand: total ≥ CD = success (1 PDV, +2 Exaustão, Desorientado); below = death', () => {
    assert.deepEqual(finalStandResult(12, 15, 15), {
        result: 'success',
        pdv: 1,
        exhaustion: 2,
        desorientado: true,
    });
    assert.equal(finalStandResult(11, 14, 15).result, 'death');
});
/* ---------------------------------------------------------------- Descansos ---------------------------------------------------------------- */
test('field rest: 1d4 × VIT, bare 1d4 when VIT ≤ 0; PDR = floor(max/2)', () => {
    assert.equal(fieldRestPdv(4, 3), 12);
    assert.equal(fieldRestPdv(3, 0), 3);
    assert.equal(fieldRestPdv(3, -2), 3);
    assert.equal(fieldRestPdr(19), 9);
    assert.equal(fieldRestPdr(20), 10);
    assert.equal(fieldRestPdr(0), 0);
});
test('campo: heals 1d4×VIT, half PDR, full Fôlego, keeps Exaustão and Necrótico', () => {
    const e = restEffects('campo', {
        pdv: 4,
        pdvMax: 20,
        pdr: 3,
        pdrMax: 19,
        folego: 1,
        folegoMax: 5,
        vit: 3,
        exhaustion: 4,
        necrotic: 7,
        fieldRoll: 4,
        ticks: [
            {
                id: 'sangramento',
                formula: '1d4',
                turns: 2,
            },
        ],
    });
    assert.equal(e.pdv, 13, '4 + 12 pararia em 16, mas o teto do Campo é 20 − 7 de Necrótico');
    assert.equal(e.necroticHeld, 3);
    assert.equal(e.pdr, 12);
    assert.equal(e.folego, 5);
    assert.equal(e.exhaustion, 4);
    assert.equal(e.necrotic, 7);
    assert.equal(e.ticks.length, 1, 'campo não limpa ticks');
    assert.ok(e.statuses.includes('amedrontado'));
    assert.ok(!e.statuses.includes('sangramento'));
});
test('campo × Necrótico: nunca devolve o PDV perdido por Necrótico e nunca reduz o PDV atual', () => {
    assert.equal(fieldRestCeiling(5, 20, 7), 13);
    assert.equal(fieldRestCeiling(15, 20, 7), 15, 'acima do teto: fica onde está');
    assert.equal(fieldRestCeiling(0, 20, 25), 0, 'Necrótico maior que o máximo: teto no PDV atual');
    assert.equal(fieldRestCeiling(5, null, 7), null, 'sem máximo, sem teto');
    const above = restEffects('campo', {
        pdv: 15,
        pdvMax: 20,
        necrotic: 7,
        vit: 3,
        fieldRoll: 4,
    });
    assert.equal(above.pdv, 15, 'já acima do teto: não cura e não perde');
    assert.equal(above.necroticHeld, 5);
    const noNecrotic = restEffects('campo', {
        pdv: 4,
        pdvMax: 20,
        necrotic: 0,
        vit: 3,
        fieldRoll: 4,
    });
    assert.equal(noNecrotic.pdv, 16);
    assert.equal(noNecrotic.necroticHeld, 0);
    const wake = restEffects('campo', {
        pdv: 0,
        pdvMax: 20,
        necrotic: 18,
        vit: 3,
        fieldRoll: 4,
    });
    assert.equal(wake.pdv, 2, 'de 0 PDV recupera só até o teto');
    const full = restEffects('completo', {
        pdv: 4,
        pdvMax: 20,
        necrotic: 7,
    });
    assert.equal(full.pdv, 20, 'Completo segue curando tudo');
    assert.equal(full.necrotic, 0);
});
test('campo: clamps PDV at the maximum and handles a null maximum (não criado)', () => {
    const e = restEffects('campo', {
        pdv: 18,
        pdvMax: 20,
        pdr: 0,
        pdrMax: null,
        folego: 0,
        folegoMax: null,
        vit: 2,
        fieldRoll: 4,
    });
    assert.equal(e.pdv, 20);
    assert.equal(e.pdr, 0);
    assert.equal(e.folego, 0, 'sem máximo de Fôlego, não muda');
});
test('completo: full PDV/PDR/Fôlego, Exaustão −2, Necrótico zera, ticks de status leves somem', () => {
    const e = restEffects('completo', {
        pdv: 2,
        pdvMax: 20,
        pdr: 1,
        pdrMax: 19,
        folego: 2,
        folegoMax: 5,
        exhaustion: 6,
        necrotic: 9,
        ticks: [
            {
                id: 'sangramento',
                formula: '1d4',
                turns: 2,
            },
            {
                id: 'em_chamas',
                formula: '1d4',
                turns: 1,
            },
            {
                id: 'corroido',
                formula: '1d4',
                turns: 3,
            },
        ],
    });
    assert.equal(e.pdv, 20);
    assert.equal(e.pdr, 19);
    assert.equal(e.folego, 5);
    assert.equal(e.exhaustion, 4);
    assert.equal(e.necrotic, 0);
    assert.deepEqual(
        e.ticks,
        [
            {
                id: 'corroido',
                formula: '1d4',
                turns: 3,
            },
        ],
        'Corroído não está na lista do B.1'
    );
    assert.ok(
        e.statuses.includes('envenenado') &&
            e.statuses.includes('hipotermia') &&
            e.statuses.includes('confuso')
    );
});
test('profunda: Exaustão zera (ou −4 no desgaste de arco) e nunca fica negativa', () => {
    const full = restEffects('profunda', {
        exhaustion: 6,
        pdv: 0,
        pdvMax: 20,
        pdr: 0,
        pdrMax: 10,
        folego: 0,
        folegoMax: 5,
    });
    assert.equal(full.exhaustion, 0);
    const arc = restEffects('profunda', {
        exhaustion: 6,
        arcFatigue: true,
    });
    assert.equal(arc.exhaustion, 2);
    const floor = restEffects('profunda', {
        exhaustion: 1,
        arcFatigue: true,
    });
    assert.equal(floor.exhaustion, 0);
});
test('restEffects: unknown type returns null; tick cleanup keeps the REST_TICK_IDS contract', () => {
    assert.equal(restEffects('maratona', {}), null);
    assert.deepEqual(REST_TICK_IDS, ['sangramento', 'hemorragia', 'envenenado', 'em_chamas']);
    assert.ok(
        REST_STATUSES.campo.every((id) => REST_STATUSES.completo.includes(id)),
        'Completo estende o Campo'
    );
});
/* ------------------------------------------------------------- Fratura (B.2) ------------------------------------------------------------- */
test('fracture treatment: 20 removes, success removes, failure keeps, 1 worsens', () => {
    assert.deepEqual(fractureResult(20, 35), {
        remove: true,
        text: 'remove completamente',
    });
    assert.equal(fractureResult(14, 14).remove, true);
    assert.equal(fractureResult(13, 13).remove, false);
    assert.equal(fractureResult(1, 20).worsen, true);
});
/* ------------------------------------------------------------ Exaustão × PDV ------------------------------------------------------------ */
test('exhaustion step: level 5 halves the current PDV once; bands 6/7/8 only when crossed', () => {
    assert.deepEqual(exhaustionStep(4, 2, 10), {
        exhaustion: 6,
        pdv: 5,
        halved: true,
        vulneravel: true,
        atordoado: false,
        dead: false,
    });
    assert.equal(exhaustionStep(5, 1, 10).pdv, 10, 'já estava no 5: não corta de novo');
    assert.equal(exhaustionStep(6, 2, 10).dead, true);
    assert.equal(exhaustionStep(8, 1, 10).exhaustion, 8, 'teto 8');
    assert.equal(exhaustionStep(8, 1, 10).dead, false, 'não morre duas vezes');
});
test('exhaustion step: return from 0 PDV is never cut by the Exhaustion it charges', () => {
    // Determinação Final com Exaustão 3/4: +2 cruza o nível 5, mas o 1 PDV do retorno fica.
    assert.equal(
        exhaustionStep(3, 2, 1, {
            keepPdv: true,
        }).pdv,
        1
    );
    assert.equal(
        exhaustionStep(4, 2, 1, {
            keepPdv: true,
        }).halved,
        false
    );
    assert.equal(
        exhaustionStep(4, 2, 1).pdv,
        0,
        'sem keepPdv o corte zeraria o retorno (bug antigo)'
    );
    assert.equal(exhaustionStep(4, 1, 0).pdv, 0, 'em 0 PDV o corte lê 0');
    assert.equal(
        exhaustionStep(4, 1, 12, {
            keepPdv: true,
        }).pdv,
        12,
        'despertar pelo descanso mantém o PDV recuperado'
    );
});
/* ------------------------------------------------------------ Vida e Morte §1 ------------------------------------------------------------ */
test('§1: À Beira da Morte bloqueia agir, ataque, técnica, manobra, Esquiva, Bloqueio, movimento, item e PDR', () => {
    const down = new Set(['beira_da_morte']);
    for (const kind of Object.keys(DOWNED_LOCKS)) {
        const msg = downedBlock(down, kind);
        assert.ok(msg?.startsWith('À Beira da Morte: não pode'), kind);
    }
    assert.match(downedBlock(down, 'esquiva'), /rolar Esquiva/);
    assert.match(
        downedBlock(['beira_da_morte', 'estabilizado'], 'bloqueio'),
        /rolar Bloqueio/,
        'Estabilizado continua caído'
    );
});
test('§1: sem À Beira da Morte nada bloqueia; tipos fora da regra (teste de resistência, perícia) seguem livres', () => {
    assert.equal(downedBlock(new Set(['desorientado']), 'ataque'), null);
    assert.equal(downedBlock([], 'esquiva'), null);
    assert.equal(downedBlock(undefined, 'agir'), null);
    assert.equal(downedBlock(['beira_da_morte'], 'resistencia'), null);
    assert.equal(downedBlock(['beira_da_morte'], 'pericia'), null);
    assert.equal(downedBlock(['beira_da_morte'], 'toString'), null, 'só chaves próprias da tabela');
});
/* ------------------------------------------------------------ Estabilizar (§7) ------------------------------------------------------------ */
test('estabilizar: só outro Caçador À Beira da Morte e vivo é alvo válido', () => {
    assert.equal(
        canStabilize({
            self: false,
            type: 'slayer',
            statuses: new Set(['beira_da_morte']),
        }),
        true
    );
    assert.equal(
        canStabilize({
            self: true,
            type: 'slayer',
            statuses: ['beira_da_morte'],
        }),
        false,
        'não estabiliza a si mesmo'
    );
    assert.equal(
        canStabilize({
            self: false,
            type: 'slayer',
            statuses: [],
        }),
        false,
        'de pé não precisa'
    );
    assert.equal(
        canStabilize({
            self: false,
            type: 'slayer',
            statuses: ['beira_da_morte', 'morto'],
        }),
        false,
        'morto não'
    );
    assert.equal(
        canStabilize({
            self: false,
            type: 'oni',
            statuses: ['beira_da_morte'],
        }),
        false,
        'só Caçador'
    );
    assert.equal(
        canStabilize({
            self: false,
            type: 'slayer',
            statuses: ['beira_da_morte', 'estabilizado'],
        }),
        true
    );
});
test('estabilizar: CD 12; 20 natural −1 Marca; 1 natural +1 Marca e a 3ª é morte iminente', () => {
    assert.deepEqual(stabilizeResult(10, 12, 1), {
        success: true,
        marks: 1,
        imminent: false,
    });
    assert.deepEqual(stabilizeResult(10, 11, 1), {
        success: false,
        marks: 1,
        imminent: false,
    });
    assert.deepEqual(stabilizeResult(20, 21, 2), {
        success: true,
        marks: 1,
        imminent: false,
    });
    assert.deepEqual(
        stabilizeResult(20, 5, 0),
        {
            success: true,
            marks: 0,
            imminent: false,
        },
        '20 natural estabiliza mesmo abaixo da CD'
    );
    assert.deepEqual(
        stabilizeResult(1, 15, 1),
        {
            success: false,
            marks: 2,
            imminent: false,
        },
        '1 natural falha mesmo acima da CD'
    );
    assert.deepEqual(stabilizeResult(1, 6, 2), {
        success: false,
        marks: 3,
        imminent: true,
    });
});
/* ------------------------------------------------------------ Dano de Ferida ------------------------------------------------------------ */
test('ferida pura: só o máximo cai; o PDV atual só é limitado ao novo teto', () => {
    assert.deepEqual(
        woundDamage(
            {
                pdv: 10,
                max: 20,
                wounds: 0,
            },
            5
        ),
        {
            pdv: 10,
            max: 15,
            wounds: 5,
            dead: false,
        }
    );
    assert.deepEqual(
        woundDamage(
            {
                pdv: 18,
                max: 20,
                wounds: 2,
            },
            5
        ),
        {
            pdv: 15,
            max: 15,
            wounds: 7,
            dead: false,
        }
    );
    assert.deepEqual(
        woundDamage(
            {
                pdv: 0,
                max: 20,
            },
            4
        ),
        {
            pdv: 0,
            max: 16,
            wounds: 4,
            dead: false,
        },
        'À Beira: o máximo cai, sem morte direta'
    );
});
test('ferida: máximo 0 mata (Vida e Morte §11/§13); sem máximo ou sem dano, não', () => {
    assert.equal(
        woundDamage(
            {
                pdv: 3,
                max: 5,
            },
            5
        ).dead,
        true
    );
    assert.equal(
        woundDamage(
            {
                pdv: 3,
                max: 5,
            },
            9
        ).max,
        0
    );
    assert.equal(
        woundDamage(
            {
                pdv: 3,
                max: 5,
            },
            9
        ).pdv,
        0
    );
    assert.equal(
        woundDamage(
            {
                pdv: 3,
                max: 5,
            },
            4
        ).dead,
        false
    );
    assert.equal(
        woundDamage(
            {
                pdv: 3,
                max: null,
            },
            50
        ).dead,
        false
    );
    assert.equal(
        woundDamage(
            {
                pdv: 3,
                max: 5,
            },
            0
        ).dead,
        false
    );
});
test('isWoundOnly: só quando todos os tipos são Ferida', () => {
    assert.equal(isWoundOnly(['ferida']), true);
    assert.equal(isWoundOnly(['Ferida', 'ferida']), true);
    assert.equal(isWoundOnly(['ferida', 'cortante']), false, 'dano misto segue o caminho comum');
    assert.equal(isWoundOnly([]), false);
    assert.equal(isWoundOnly(undefined), false);
});
