/**
 * Balanceamento dos templates do Oni: cada bloco Handlebars `{{#x}}` fecha com `{{/x}}` e cada tag HTML que abre
 * fecha, na ordem certa. Um erro aqui derruba a ficha inteira na renderização, e os outros testes não veem isso.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = ['templates/actor/oni-sheet.hbs', 'templates/apps/oni-creation.hbs'];
const VOID = new Set(['input', 'br', 'img', 'hr', 'meta', 'link']);
/** Remove comentários Handlebars `{{!-- ... --}}` antes de contar. */
const stripComments = (src) => src.replace(/\{\{!--[\s\S]*?--\}\}/g, '');
/** Pilha de blocos Handlebars: devolve o primeiro erro ou null. */
function checkHandlebars(src) {
    const stack = [];
    const re = /\{\{(#|\/)(\w+)[^}]*\}\}/g;
    let m;
    while ((m = re.exec(src))) {
        if (m[1] === '#')
            stack.push({
                name: m[2],
                at: m.index,
            });
        else {
            const open = stack.pop();
            if (!open || open.name !== m[2])
                return `{{/${m[2]}}} sem abertura correspondente (perto de ${m.index})`;
        }
    }
    return stack.length ? `{{#${stack.at(-1).name}}} sem fechamento` : null;
}
/** Pilha de tags HTML: devolve o primeiro erro ou null. Ignora o conteúdo dos blocos Handlebars. */
function checkHtml(src) {
    const stack = [];
    const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(\/?)>/g;
    let m;
    while ((m = re.exec(src))) {
        const [, close, name, selfClose] = m;
        const tag = name.toLowerCase();
        if (VOID.has(tag) || selfClose) continue;
        if (!close)
            stack.push({
                tag,
                at: m.index,
            });
        else {
            const open = stack.pop();
            if (!open || open.tag !== tag) {
                return `</${tag}> sem abertura correspondente (perto de ${m.index})`;
            }
        }
    }
    return stack.length ? `<${stack.at(-1).tag}> sem fechamento` : null;
}
for (const rel of TEMPLATES) {
    test(`Template ${rel}: blocos Handlebars balanceados`, () => {
        const src = stripComments(readFileSync(join(ROOT, rel), 'utf8'));
        assert.equal(checkHandlebars(src), null);
    });
    test(`Template ${rel}: tags HTML balanceadas`, () => {
        const src = stripComments(readFileSync(join(ROOT, rel), 'utf8'));
        assert.equal(checkHtml(src), null);
    });
}
test('Balanceamento: o checador acusa tag e bloco quebrados (teste do próprio teste)', () => {
    assert.notEqual(checkHtml('<section><div></section>'), null);
    assert.notEqual(checkHandlebars('{{#if a}}x{{/each}}'), null);
    assert.equal(checkHtml('<p><input type="number"></p>'), null);
    assert.equal(checkHandlebars('{{#each a}}{{#if b}}x{{/if}}{{/each}}'), null);
});
