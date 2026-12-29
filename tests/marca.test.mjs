import test from 'node:test';
import assert from 'node:assert/strict';
import {
    MARCA_GIFT_ID,
    MARCA_ORIGIN_ID,
    MARCA_RESISTANCES,
    canAwakenMarca,
    canRefuseDeath,
    isNascidoMarcado,
    marcaAttributeBonuses,
    marcaAwakenCd,
    marcaCorteSpec,
    marcaCritThreshold,
    marcaEndPrice,
    marcaOniSenseMeters,
    marcaResonanceMeters,
    resolveScarAttr,
} from '../module/core/marca.mjs';
test('Marca v8.1: CD de despertar (18 padrão, 16 Descendente, 14 Marca do Destino N12, auto Nascido Marcado, 20 Épica precoce)', () => {
    assert.equal(
        marcaAwakenCd({
            level: 12,
        }),
        18
    );
    assert.equal(
        marcaAwakenCd({
            originId: MARCA_ORIGIN_ID,
            level: 12,
        }),
        16
    );
    assert.equal(
        marcaAwakenCd({
            gift: MARCA_GIFT_ID,
            level: 12,
        }),
        14
    );
    assert.equal(
        marcaAwakenCd({
            originId: MARCA_ORIGIN_ID,
            gift: MARCA_GIFT_ID,
            level: 12,
        }),
        0
    );
    assert.equal(
        isNascidoMarcado({
            originId: MARCA_ORIGIN_ID,
            gift: MARCA_GIFT_ID,
        }),
        true
    );
    assert.equal(
        isNascidoMarcado({
            originId: MARCA_ORIGIN_ID,
        }),
        false
    );
    assert.equal(
        marcaAwakenCd({
            originId: MARCA_ORIGIN_ID,
            gift: MARCA_GIFT_ID,
            level: 9,
            epicEarly: true,
        }),
        20
    );
    assert.equal(
        canAwakenMarca({
            level: 11,
            gmAcknowledged: true,
        }),
        false
    );
    assert.equal(
        canAwakenMarca({
            level: 12,
            gmAcknowledged: true,
        }),
        true
    );
    assert.equal(
        canAwakenMarca({
            level: 8,
            gmAcknowledged: true,
            epicEarly: true,
        }),
        true
    );
});
test('Marca v8.1: Corpo Marcado (+2/+1/+1) e Corpo Perfeito (+3/+2/+1) sem empilhar', () => {
    const off = marcaAttributeBonuses({
        active: false,
        scarAttr: 'for',
    });
    assert.equal(off.for, 0);
    const normal = marcaAttributeBonuses({
        active: true,
        nascidoMarcado: false,
        scarAttr: 'for',
    });
    assert.deepEqual(normal, {
        for: 3,
        dex: 2,
        vit: 2,
        fdv: 2,
        sab: 1,
        int: 1,
        car: 1,
    });
    const perfect = marcaAttributeBonuses({
        active: true,
        nascidoMarcado: true,
        scarAttr: 'sab',
    });
    assert.deepEqual(perfect, {
        for: 3,
        dex: 3,
        vit: 3,
        fdv: 3,
        sab: 3,
        int: 2,
        car: 2,
    });
    // Marca do Destino fixa a Cicatriz no atributo do Dom (mesmo mental)
    assert.equal(
        resolveScarAttr({
            scarAttr: 'for',
            gift: MARCA_GIFT_ID,
            giftAttr: 'sab',
        }),
        'sab'
    );
    assert.equal(
        resolveScarAttr({
            scarAttr: 'sab',
        }),
        ''
    );
    assert.equal(
        resolveScarAttr({
            scarAttr: 'dex',
        }),
        'dex'
    );
});
test('Marca v8.1: Crítico Marcado (19-20 Normal / 18-20 Nascido Marcado vs Oni, melhor margem sem somar)', () => {
    assert.equal(
        marcaCritThreshold(20, {
            active: true,
            nascidoMarcado: false,
            vsOni: true,
        }),
        19
    );
    assert.equal(
        marcaCritThreshold(20, {
            active: true,
            nascidoMarcado: true,
            vsOni: true,
        }),
        18
    );
    assert.equal(
        marcaCritThreshold(17, {
            active: true,
            nascidoMarcado: true,
            vsOni: true,
        }),
        17
    );
    assert.equal(
        marcaCritThreshold(20, {
            active: true,
            nascidoMarcado: true,
            vsOni: false,
        }),
        20
    );
});
test('Marca v8.1: Corte de Ruptura (2d12) vs Corte Perfeito (3d12) e Corpo que Recusa a Morte', () => {
    const cNormal = marcaCorteSpec({
        active: true,
        nascidoMarcado: false,
        pdr: 4,
    });
    assert.equal(cNormal.name, 'Corte de Ruptura');
    assert.equal(cNormal.formula, '2d12');
    assert.equal(cNormal.usable, true);
    const cPerfect = marcaCorteSpec({
        active: true,
        nascidoMarcado: true,
        pdr: 3,
    });
    assert.equal(cPerfect.name, 'Corte Perfeito');
    assert.equal(cPerfect.formula, '3d12');
    assert.equal(cPerfect.usable, false);
    assert.equal(
        canRefuseDeath({
            active: true,
            pdr: 5,
            hasReaction: true,
            reducible: true,
        }),
        true
    );
    assert.equal(
        canRefuseDeath({
            active: true,
            pdr: 5,
            hasReaction: true,
            reducible: true,
            isMarkPrice: true,
        }),
        false
    );
    assert.equal(
        canRefuseDeath({
            active: true,
            pdr: 4,
            hasReaction: true,
            reducible: true,
        }),
        false
    );
    assert.deepEqual(MARCA_RESISTANCES, ['congelante', 'mental']);
});
test('Marca v8.1: Preço ao encerrar (+2 Exaustão + 2d6 Necrótico Irredutível vs +1 Exaustão Nascido Marcado) e Ressonância', () => {
    const pNorm = marcaEndPrice({
        nascidoMarcado: false,
    });
    assert.equal(pNorm.exhaustion, 2);
    assert.equal(pNorm.necroticFormula, '2d6');
    assert.equal(pNorm.irreducible, true);
    assert.equal(pNorm.curseOf25, true);
    const pNasc = marcaEndPrice({
        nascidoMarcado: true,
    });
    assert.equal(pNasc.exhaustion, 1);
    assert.equal(pNasc.necroticFormula, '');
    assert.equal(pNasc.curseOf25, false);
    assert.equal(marcaResonanceMeters({}), 18);
    assert.equal(
        marcaResonanceMeters({
            gift: MARCA_GIFT_ID,
        }),
        30
    );
    assert.equal(
        marcaResonanceMeters({
            originId: MARCA_ORIGIN_ID,
        }),
        45
    );
    assert.equal(
        marcaResonanceMeters({
            originId: MARCA_ORIGIN_ID,
            gift: MARCA_GIFT_ID,
        }),
        60
    );
    assert.equal(
        marcaOniSenseMeters({
            gift: MARCA_GIFT_ID,
            level: 12,
        }),
        30
    );
    assert.equal(
        marcaOniSenseMeters({
            originId: MARCA_ORIGIN_ID,
            gift: MARCA_GIFT_ID,
            level: 12,
            active: true,
        }),
        60
    );
});
