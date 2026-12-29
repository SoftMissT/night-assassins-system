/**
 * Artigo do nome da Respiração. Regra do operador (2026-12-27): nome no plural leva "das"/"dos" ("Respiração das
 * Chamas", "Respiração dos Sonhos"); singular feminino "da", singular masculino "do". O título oficial de cada ficha em
 * plans/docs-sistema/03 - Respirações é a fonte. Fichas que já guardam o nome antigo continuam resolvendo a Respiração.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BREATHINGS, findBreathing } from '../module/core/breathing.mjs';
const byKey = (key) => BREATHINGS.find((b) => b.key === key);
test('Chamas: nome oficial é "Respiração das Chamas"', () => {
    assert.equal(byKey('chamas').name, 'Respiração das Chamas');
});
test('Sonhos: nome oficial é "Respiração dos Sonhos" (plural masculino)', () => {
    assert.equal(byKey('sonhos').name, 'Respiração dos Sonhos');
});
test('plurais do catálogo usam das/dos; singulares não', () => {
    const plurais = ['chamas', 'estrelas', 'flores', 'sombras', 'insetos', 'sonhos'];
    for (const b of BREATHINGS) {
        const artigo = plurais.includes(b.key) ? /^Respiração (das|dos) / : /^Respiração (da|do) /;
        assert.match(b.name, artigo, `${b.key}: "${b.name}"`);
    }
});
test('nome antigo guardado na ficha ("Respiração da Chamas") ainda resolve para Chamas', () => {
    assert.equal(findBreathing('Respiração da Chamas')?.key, 'chamas');
    assert.equal(findBreathing('Respiração das Chamas')?.key, 'chamas');
    assert.equal(findBreathing('chamas')?.key, 'chamas');
});
test('ficha que já guarda "Respiração da Chamas" mostra Chamas selecionada na lista', async () => {
    await import('./helpers/foundry-stubs.mjs');
    const { breathingOptions } = await import('../module/sheets/dual-breathing-ui.mjs');
    const opcoes = breathingOptions({
        stored: 'Respiração da Chamas',
    });
    const chamas = opcoes.find((o) => o.name === 'Respiração das Chamas');
    assert.ok(chamas, 'Chamas aparece na lista');
    assert.equal(chamas.selected, true, 'e vem marcada');
    assert.equal(opcoes.filter((o) => o.selected).length, 1, 'uma só marcada');
});
