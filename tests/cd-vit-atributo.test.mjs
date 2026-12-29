/**
 * CD de VIT com atributo somado ("CD 12 + CAR", "C.D. do Teste de VIT: 10 + CAR"). Antes a CD saía truncada na base
 * (12 em vez de 12 + CAR). Valores calculados à mão a partir das frases da fonte (Respiração do Vento, Dose de
 * Hemorragia). Quando a fonte não fecha a conta (alternativa "ou", dono Oni, causador sem atributo), devolve null.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cdVitFromText, cdVitSpecFromText } from '../module/core/damage-tests.mjs';

const causer = (attrs) => ({ system: { derived: { attributes: attrs } } });

test('CD 12 + CAR soma o CAR do praticante (CAR 3 -> 15), sem truncar na base', () => {
    assert.equal(cdVitFromText('Teste de VIT CD 12 + CAR: falha = sangramento.', causer({ car: 3 })), 15);
});

test('"C.D. do Teste de VIT: 10 + CAR" lê o número depois de "VIT:" e soma o CAR (2 -> 12)', () => {
    assert.equal(cdVitFromText('CD do Teste de VIT: 10 + CAR', causer({ car: 2 })), 12);
});

test('CD 12 + FOR soma FOR (4 -> 16); a base sozinha não vale', () => {
    assert.equal(cdVitFromText('VIT CD 12 + FOR', causer({ for: 4 })), 16);
    assert.notEqual(cdVitFromText('VIT CD 12 + FOR', causer({ for: 4 })), 12);
});

test('sem atributo na fonte, a CD é o número (comportamento anterior preservado)', () => {
    assert.equal(cdVitFromText('Teste de VIT CD 14: falha = Em Chamas.'), 14);
    assert.equal(cdVitFromText('**VIT (CD 12)** para não sofrer Hipotermia'), 12);
});

test('"CD 10 + DEX ou INT": usa o MAIOR dos dois do causador (decisão do operador): 10 + max(2, 3) = 13', () => {
    assert.equal(cdVitFromText('VIT CD 10 + DEX ou INT do Oni', causer({ dex: 2, int: 3 })), 13);
    assert.equal(cdVitFromText('VIT CD 10 + DEX ou INT', causer({ dex: 4, int: 1 })), 14);
    assert.equal(cdVitSpecFromText('VIT CD 10 + DEX ou INT').alternativa, 'int');
});

test('"CD 8 + FOR + DEX ou INT": a FOR soma e só a escolha é o maior (8 + 2 + max(1, 3) = 13)', () => {
    assert.equal(cdVitFromText('VIT CD 8 + FOR + DEX ou INT', causer({ for: 2, dex: 1, int: 3 })), 13);
});

test('"ou" sem termo antes não fecha a conta: devolve null', () => {
    assert.equal(cdVitFromText('VIT CD 10 ou INT', causer({ int: 3 })), null);
});

test('"do Oni" é o causador quando o Oni ataca: soma o CAR do Oni (3 -> 13)', () => {
    // Fonte: "1d20 + VIT contra CD 10 + FOR do Oni" (Respiração/Forma do Oni). O causador é quem usa a Forma.
    assert.equal(cdVitFromText('VIT CD 10 + CAR do Oni', causer({ car: 3 })), 13);
    assert.equal(cdVitSpecFromText('VIT CD 10 + CAR do Oni').dono, 'oni');
});

test('causador sem o atributo calculado não fecha a CD: devolve null', () => {
    assert.equal(cdVitFromText('Teste de VIT CD 12 + CAR'), null);
    assert.equal(cdVitFromText('Teste de VIT CD 12 + CAR', causer({})), 12, 'atributo ausente vale 0, não é erro');
});
