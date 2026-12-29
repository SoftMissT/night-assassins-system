import test from 'node:test';
import assert from 'node:assert/strict';
import {
    CORTE_ANTECIPADO_COST,
    MUNDO_TRANSPARENTE_EVOLVE_CD,
    canAwakenMundoTransparente,
    canEvolveMundoTransparente,
    canUseCorteAntecipado,
    canUsePontoVital,
    eligiblePhysicalTypes,
    isDefesaPerfeita,
    mundoTransparenteBonus,
    mundoTransparenteCritThreshold,
    mundoTransparenteMinLevel,
    mundoTransparenteSituational,
} from '../module/core/mundo-transparente.mjs';
import { resolveBonuses } from '../module/core/bonuses.mjs';
test('Mundo Transparente: despertar exige nível >= 7, atributo permanente >= 5 (INT/SAB/FDV) e reconhecimento do Mestre', () => {
    assert.equal(
        canAwakenMundoTransparente({
            level: 6,
            attributes: {
                int: 5,
            },
            gmAcknowledged: true,
        }),
        false
    );
    assert.equal(
        canAwakenMundoTransparente({
            level: 7,
            attributes: {
                int: 4,
                sab: 4,
                fdv: 4,
                for: 7,
            },
            gmAcknowledged: true,
        }),
        false
    );
    assert.equal(
        canAwakenMundoTransparente({
            level: 7,
            attributes: {
                sab: 5,
            },
            gmAcknowledged: false,
        }),
        false
    );
    assert.equal(
        canAwakenMundoTransparente({
            level: 7,
            attributes: {
                fdv: 5,
            },
            gmAcknowledged: true,
        }),
        true
    );
    assert.equal(
        canAwakenMundoTransparente({
            level: 7,
            attributes: {
                fdv: 5,
            },
            gmAcknowledged: true,
            awakened: true,
        }),
        false
    );
});
test('Mundo Transparente: evolução segue 7/12/17, grau anterior dominado e CD 20', () => {
    assert.equal(MUNDO_TRANSPARENTE_EVOLVE_CD, 20);
    assert.equal(mundoTransparenteMinLevel(1), 7);
    assert.equal(mundoTransparenteMinLevel(2), 12);
    assert.equal(mundoTransparenteMinLevel(3), 17);
    assert.equal(
        canEvolveMundoTransparente({
            awakened: true,
            currentGrade: 1,
            level: 11,
            gmAcknowledged: true,
        }),
        false
    );
    assert.equal(
        canEvolveMundoTransparente({
            awakened: true,
            currentGrade: 1,
            level: 12,
            gmAcknowledged: true,
        }),
        true
    );
    assert.equal(
        canEvolveMundoTransparente({
            awakened: true,
            currentGrade: 2,
            level: 16,
            gmAcknowledged: true,
        }),
        false
    );
    assert.equal(
        canEvolveMundoTransparente({
            awakened: true,
            currentGrade: 2,
            level: 17,
            gmAcknowledged: true,
        }),
        true
    );
    assert.equal(
        canEvolveMundoTransparente({
            awakened: true,
            currentGrade: 3,
            level: 20,
            gmAcknowledged: true,
        }),
        false
    );
});
test('Mundo Transparente: bônus +1/+2/+3 em Acerto, Esquiva e Bloqueio (nunca em testes comuns)', () => {
    assert.equal(
        mundoTransparenteBonus({
            awakened: false,
            grade: 2,
        }),
        0
    );
    assert.equal(
        mundoTransparenteBonus({
            awakened: true,
            grade: 1,
        }),
        1
    );
    assert.equal(
        mundoTransparenteBonus({
            awakened: true,
            grade: 2,
        }),
        2
    );
    assert.equal(
        mundoTransparenteBonus({
            awakened: true,
            grade: 3,
        }),
        3
    );
    assert.equal(
        mundoTransparenteBonus({
            awakened: true,
            grade: 3,
            perceptible: false,
        }),
        0
    );
    const b = resolveBonuses({
        mundoTransparente: {
            awakened: true,
            grade: 2,
            perceptible: true,
        },
    });
    assert.equal(b.acerto.total, 2);
    assert.equal(b.esquiva.total, 2);
    assert.equal(b.bloqueio.total, 2);
    assert.equal(b.teste.total, 0);
    assert.equal(b.iniciativa.total, 0);
});
test('Mundo Transparente: situacional +2 e Grau III Vantagem sem somar +2', () => {
    assert.deepEqual(
        mundoTransparenteSituational({
            awakened: false,
            grade: 1,
        }),
        {
            bonus: 0,
            advantage: false,
        }
    );
    assert.deepEqual(
        mundoTransparenteSituational({
            awakened: true,
            grade: 1,
        }),
        {
            bonus: 2,
            advantage: false,
        }
    );
    assert.deepEqual(
        mundoTransparenteSituational({
            awakened: true,
            grade: 3,
            advantageApplies: false,
        }),
        {
            bonus: 2,
            advantage: false,
        }
    );
    assert.deepEqual(
        mundoTransparenteSituational({
            awakened: true,
            grade: 3,
            advantageApplies: true,
        }),
        {
            bonus: 0,
            advantage: true,
        }
    );
});
test('Mundo Transparente: Crítico Anatômico 19-20 só em Grau II+, usa a menor margem e nunca em defesa', () => {
    assert.equal(
        mundoTransparenteCritThreshold(20, {
            awakened: true,
            grade: 1,
        }),
        20
    );
    assert.equal(
        mundoTransparenteCritThreshold(20, {
            awakened: true,
            grade: 2,
        }),
        19
    );
    assert.equal(
        mundoTransparenteCritThreshold(18, {
            awakened: true,
            grade: 3,
        }),
        18
    );
    assert.equal(
        mundoTransparenteCritThreshold(20, {
            awakened: true,
            grade: 3,
            isDefense: true,
        }),
        20
    );
    assert.equal(
        mundoTransparenteCritThreshold(20, {
            awakened: true,
            grade: 2,
            perceptible: false,
        }),
        20
    );
});
test('Mundo Transparente: Ponto Vital exige Grau II+, 1x/turno, Ação de Ataque e dano físico direto elegível', () => {
    assert.deepEqual(eligiblePhysicalTypes(['Fogo', 'Cortante', 'Concussivo']), [
        'cortante',
        'concussao',
    ]);
    assert.equal(
        canUsePontoVital({
            awakened: true,
            grade: 1,
            types: ['cortante'],
        }),
        false
    );
    assert.equal(
        canUsePontoVital({
            awakened: true,
            grade: 2,
            types: ['fogo'],
        }),
        false
    );
    assert.equal(
        canUsePontoVital({
            awakened: true,
            grade: 2,
            isAttackAction: false,
            types: ['cortante'],
        }),
        false
    );
    assert.equal(
        canUsePontoVital({
            awakened: true,
            grade: 2,
            used: true,
            types: ['cortante'],
        }),
        false
    );
    assert.equal(
        canUsePontoVital({
            awakened: true,
            grade: 2,
            types: ['perfurante'],
        }),
        true
    );
});
test('Mundo Transparente: Defesa Perfeita (>= +3) e Corte Antecipado (Grau III, 2 PDR, Reação, 1x/combate)', () => {
    assert.equal(CORTE_ANTECIPADO_COST, 2);
    assert.equal(
        isDefesaPerfeita({
            awakened: true,
            grade: 2,
            defenseTotal: 22,
            attackTotal: 18,
        }),
        false
    );
    assert.equal(
        isDefesaPerfeita({
            awakened: true,
            grade: 3,
            defenseTotal: 18,
            attackTotal: 16,
        }),
        false
    );
    assert.equal(
        isDefesaPerfeita({
            awakened: true,
            grade: 3,
            defenseTotal: 19,
            attackTotal: 16,
        }),
        true
    );
    assert.equal(
        canUseCorteAntecipado({
            awakened: true,
            grade: 3,
            pdr: 1,
        }),
        false
    );
    assert.equal(
        canUseCorteAntecipado({
            awakened: true,
            grade: 3,
            pdr: 2,
            hasReaction: false,
        }),
        false
    );
    assert.equal(
        canUseCorteAntecipado({
            awakened: true,
            grade: 3,
            pdr: 2,
            used: true,
        }),
        false
    );
    assert.equal(
        canUseCorteAntecipado({
            awakened: true,
            grade: 3,
            pdr: 2,
            proficient: false,
        }),
        false
    );
    assert.equal(
        canUseCorteAntecipado({
            awakened: true,
            grade: 3,
            pdr: 2,
            downed: true,
        }),
        false
    );
    assert.equal(
        canUseCorteAntecipado({
            awakened: true,
            grade: 3,
            pdr: 2,
        }),
        true
    );
});
