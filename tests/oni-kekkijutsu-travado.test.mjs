/**
 * Oni com a estrutura travada (cadeado fechado). Antes, arrastar um Kekkijutsu era recusado em silêncio. Agora o aviso
 * diz o que fazer, e criar/remover aparecem desabilitados no template e no CSS.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { log, reset } from './helpers/foundry-stubs.mjs';
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');
const ler = (rel) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');
const travado = {
    _canEditStructure: () => false,
    document: {},
    _unlocked: false,
};
test('arrastar Kekkijutsu para o Oni travado avisa como destravar', async () => {
    reset();
    const item = {
        type: 'kekkijutsu',
        name: 'Teste',
        parent: null,
    };
    const resultado = await OniSheet.prototype._onDropItem.call(travado, {}, item);
    assert.equal(resultado, null);
    assert.ok(
        log.warns.includes('Destrave a estrutura (cadeado) para adicionar artes.'),
        JSON.stringify(log.warns)
    );
});
test('remover Kekkijutsu com o Oni travado avisa como destravar e não apaga nada', async () => {
    reset();
    let apagou = false;
    const sheet = {
        ...travado,
        _kekkijutsuItem: () => ({
            delete: async () => (apagou = true),
        }),
    };
    await OniSheet._onRemoveKekkijutsu.call(sheet, {}, {});
    assert.equal(apagou, false);
    assert.ok(
        log.warns.includes('Destrave a estrutura (cadeado) para remover artes.'),
        JSON.stringify(log.warns)
    );
});
test('template: remover e criar Kekkijutsu seguem desabilitados quando a estrutura está travada', () => {
    const tpl = ler('templates/actor/oni-sheet.hbs');
    assert.match(
        tpl,
        /data-action="removeKekkijutsu"[^>]*\{\{#unless \.\.\/structureEditable\}\}disabled\{\{\/unless\}\}/
    );
    assert.match(
        tpl,
        /data-action="createKekkijutsu"[^>]*\{\{#unless structureEditable\}\}disabled\{\{\/unless\}\}/
    );
});
test('CSS: controles desabilitados do Kekkijutsu aparecem apagados (não só sem clique)', () => {
    const css = ler('styles/oni-sheet.css');
    assert.match(css, /\.oni-sheet \.kek-head \.icon:disabled/);
    assert.match(css, /\.oni-sheet \.kek-actions \.add:disabled/);
});
