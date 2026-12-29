import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogIdOfFormItem } from '../module/core/breathing.mjs';

// Último Sacrifício (Respiração do Sangue.md:348-396): dois Itens com o mesmo groupKey. O gerador casou o catálogo
// por ordem e errou (Modo I ficou com sangue_09, Modo II sem catálogo). O mapeamento lê o nome da variante.

test('Modo II (Sacrifício Escarlate) vai para sangue_09, com a regra de sacrifício', () => {
    const system = { breathing: 'sangue', variantLabel: 'Modo II Sacrifício Escarlate', catalogId: '' };
    assert.equal(catalogIdOfFormItem(system), 'sangue_09');
});

test('Modo I (Última Transfusão) vai para sangue_10, mesmo com catalogId errado (sangue_09)', () => {
    const system = { breathing: 'sangue', variantLabel: 'Modo I Última Transfusão', catalogId: 'sangue_09' };
    assert.equal(catalogIdOfFormItem(system), 'sangue_10');
});

test('Forma sem variante de Sangue usa o catalogId gravado', () => {
    assert.equal(catalogIdOfFormItem({ breathing: 'sangue', variantLabel: '', catalogId: 'sangue_02' }), 'sangue_02');
    assert.equal(catalogIdOfFormItem({ breathing: 'nevoa', variantLabel: 'Modo I', catalogId: 'nevoa_06' }), 'nevoa_06');
    assert.equal(catalogIdOfFormItem({}), '');
});
