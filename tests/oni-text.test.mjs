/**
 * Texto da fonte no catálogo do Oni, do jeito que a ficha exibe (effectHtml). Nenhum markup cru pode sobrar:
 * títulos `#`, negrito `**` ou crases. Negrito e tabelas são tratados pelo effectHtml e podem existir.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ONI_CATALOG } from '../module/core/oni-catalog.mjs';
import { effectHtml } from '../module/core/effect-text.mjs';
/** Todos os textos do catálogo (origens, marcos, Metamorfose e graus), achatados. */
function allTexts(node = ONI_CATALOG, out = []) {
    if (typeof node === 'string') out.push(node);
    else if (node && typeof node === 'object')
        for (const v of Object.values(node)) allTexts(v, out);
    return out;
}
const TEXTS = allTexts().filter((s) => s.trim().length > 0);
test('Catálogo: nenhuma linha de texto começa com # fora de ### (cabeçalho que effectHtml não trata)', () => {
    const bad = TEXTS.flatMap((s) => s.split('\n')).filter(
        (line) => /^#/.test(line) && !/^### /.test(line)
    );
    assert.deepEqual(bad, []);
});
test('Catálogo: o HTML renderizado não mostra ** , crase nem # no início de linha', () => {
    for (const text of TEXTS) {
        const html = effectHtml(text);
        assert.equal(html.includes('**'), false, `negrito cru em: ${text.slice(0, 60)}`);
        assert.equal(html.includes('`'), false, `crase crua em: ${text.slice(0, 60)}`);
        assert.equal(/(^|>)\s*#/.test(html), false, `cabeçalho cru em: ${text.slice(0, 60)}`);
    }
});
test('Catálogo: títulos da Metamorfose viraram <h4 class="nas-eff-h"> no HTML (seções 5 a 8 têm subtítulos)', () => {
    const section5 = ONI_CATALOG.metamorphosis.find((s) => s.number === 5);
    const html = effectHtml(section5.text);
    assert.match(html, /<h4 class="nas-eff-h">20 Natural<\/h4>/);
    assert.match(html, /<h4 class="nas-eff-h">1 Natural<\/h4>/);
});
