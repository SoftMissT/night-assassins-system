/**
 * Hemodiálise nos Itens de Forma (2º Pacto): a partir do nível 3, Reação entra como alternativa a Ataque e Única
 * ("à escolha no momento de usar", Respiração do Sangue.md:171 e :185). Nos níveis 1 e 2 segue Ataque ou Única.
 * As opções saem de actionOptions, o mesmo cálculo da ficha; quem usa escolhe quando há mais de uma.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionOptions } from '../module/core/breathing.mjs';
import { itemActionSpec } from '../module/core/forms-items-sync.mjs';

const NIVEL3 = { label: 'Ataque, Única ou Reação', mode: 'or', keys: ['ataque', 'única', 'reação'] };
const NIVEL1 = { label: 'Ataque ou Única', mode: 'or', keys: ['ataque', 'única'] };

test('nível 3: com tudo livre, as três alternativas (Ataque, Única, Reação)', () => {
    assert.deepEqual(actionOptions(itemActionSpec(NIVEL3), {}), [['ataque'], ['unica'], ['reacao']]);
});

test('nível 3: com Ataque gasto, sobram Única e Reação (não some a opção)', () => {
    assert.deepEqual(actionOptions(itemActionSpec(NIVEL3), { ataque: true }), [['unica'], ['reacao']]);
});

test('nível 3: sem nenhuma ação livre, não há opção (a ação não é gasta)', () => {
    assert.deepEqual(actionOptions(itemActionSpec(NIVEL3), { ataque: true, unica: true, reacao: true }), []);
});

test('nível 1 e 2: só Ataque ou Única; Reação não aparece', () => {
    assert.deepEqual(actionOptions(itemActionSpec(NIVEL1), {}), [['ataque'], ['unica']]);
});
