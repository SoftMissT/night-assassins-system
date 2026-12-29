import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    KEKKIJUTSU_LIMITATIONS,
    formatKekkijutsuTemplate,
    kekkijutsuCd,
    kekkijutsuCost,
    kekkijutsuDamageCost,
} from '../module/core/kekkijutsu.mjs';
test('Kekkijutsu: damage cost follows the guide table plus +1 per extra die', () => {
    assert.equal(kekkijutsuDamageCost('cortante', 'd8', 1), 3);
    assert.equal(kekkijutsuDamageCost('cortante', 'd8', 2), 4);
    assert.equal(kekkijutsuDamageCost('cortante', 'd8', 3), 5);
    assert.equal(kekkijutsuDamageCost('sonoro', 'd12', 1), 7);
    assert.equal(kekkijutsuDamageCost('ferida', 'd4', 1), 3);
    assert.equal(kekkijutsuDamageCost('cortante', 'd20', 1), 0, 'unknown die has no cost');
});
test('Kekkijutsu: limitations reduce the cost but never below 1 PDK', () => {
    assert.equal(
        kekkijutsuCost({
            damageType: 'cortante',
            die: 'd8',
            dice: 1,
        }),
        3
    );
    assert.equal(
        kekkijutsuCost({
            damageType: 'cortante',
            die: 'd8',
            dice: 1,
            extras: 2,
        }),
        5
    );
    assert.equal(
        kekkijutsuCost({
            damageType: 'cortante',
            die: 'd8',
            dice: 1,
            limitations: ['uma_vez_combate'],
        }),
        1
    );
    assert.equal(
        kekkijutsuCost({
            limitations: ['uma_vez_cena', 'dano_ao_oni'],
        }),
        1
    );
    assert.equal(KEKKIJUTSU_LIMITATIONS.find((l) => l.id === 'uma_vez_cena').reduction, 3);
});
test('Kekkijutsu: CD is 10 + attribute + scale bonus', () => {
    assert.equal(kekkijutsuCd(5, 'boss_campanha'), 18);
    assert.equal(kekkijutsuCd(5, 'rei_oni'), 20);
    assert.equal(kekkijutsuCd(3, 'oni_comum'), 13);
    assert.equal(kekkijutsuCd(3, 'desconhecida'), 13);
});
test('Kekkijutsu: template keeps every guide field and marks empty ones', () => {
    const text = formatKekkijutsuTemplate({
        scaleName: 'Lua Superior',
        type: 'Dano',
        wound: 'Ira',
        action: 'Ação Única',
        range: '9 metros',
        target: 'uma criatura',
        test: 'Resistência de FDV',
        cd: 18,
        damage: '2d8 cortante',
        effect: 'Corta o sangue no ar.',
        duration: 'instantânea',
        limit: '1 vez por combate',
        counterplay: 'Interromper a conjuração.',
        signal: 'O sangue ferve.',
        note: 'Não usar duas vezes na mesma cena.',
        cost: 4,
    });
    for (const label of [
        'Escala',
        'Tipo',
        'Ferida dominante',
        'Atributo de acerto',
        'Característica de conjuração',
        'Ação',
        'Alcance',
        'Teste',
        'CD',
        'Dano',
        'Efeito',
        'Duração',
        'Limite',
        'Contrajogo',
        'Sinal narrativo',
        'Nota do Mestre',
        'Custo',
    ]) {
        assert.match(text, new RegExp(`^${label}:`, 'm'));
    }
    assert.match(text, /^Efeito: Corta o sangue no ar\./m);
    assert.match(text, /^Custo: 4 PDK/m);
    assert.match(formatKekkijutsuTemplate({}), /^Alcance: —/m);
});
