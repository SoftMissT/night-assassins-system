/**
 * Faixa de atributos (Slayer e Oni): uma caixa por atributo, com nome e número centralizados, sem ícone de dado.
 * A caixa inteira é o botão de teste (Caçador e Oni travado). No Oni destravado, o nome é o botão e o número é o
 * campo da base. Lê o template e o CSS; a aparência real só se confere ao vivo.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasNorm } from './helpers/norm.mjs';
const base = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, base), 'utf8').replace(/\r\n?/g, '\n');
const hbs = file('templates/actor/parts/attribute-strip.hbs');
const css = file('styles/night-assassins.css');
const oniCss = file('styles/oni-sheet.css');
/** Bloco de regra CSS pelo seletor exato (primeira ocorrência). */
const ruleOf = (source, selector) => {
    const start = source.indexOf(`${selector} {`);
    assert.ok(start >= 0, `regra não encontrada: ${selector}`);
    return source.slice(start, source.indexOf('}', start) + 1);
};
describe('markup da faixa', () => {
    test('nenhum ícone de dado e nenhum botão separado de rolagem', () => {
        assert.doesNotMatch(hbs, /fa-dice-d20/);
        assert.doesNotMatch(hbs, /nas-attr-die/);
        assert.doesNotMatch(hbs, /nas-attr-roll/);
        assert.doesNotMatch(hbs, /nas-attr-cell">\s*<label/);
    });
    test('a caixa inteira é o botão de teste no Caçador e no Oni travado', () => {
        const boxes =
            hbs.match(/<button type="button" class="nas-attr" [^>]*data-action="attribute"/g) ?? [];
        assert.equal(boxes.length, 2, 'Caçador (sem asInput) e Oni travado');
    });
    test('no Oni destravado o nome é o botão de teste e o número é o campo da base, dentro de uma div', () => {
        assert.match(
            hbs,
            /<div class="nas-attr nas-attr-field"[^>]*>\s*<button type="button" class="nas-attr-name" data-action="attribute"/
        );
        assert.match(
            hbs,
            /<input class="nas-attr-value" type="number" min="0" max="12" name="system\.attributes\.\{\{id\}\}"/
        );
        assert.doesNotMatch(
            hbs,
            /<label class="nas-attr"/,
            'o contêiner não pode ser label: o botão viraria o controle rotulado'
        );
    });
    test('o rótulo do botão de teste traz o nome e o total, com aria-label e tooltip', () => {
        assert.equal(
            (hbs.match(/aria-label="Testar \{\{full\}\}: \{\{total\}\}"/g) ?? []).length,
            3
        );
        assert.match(hbs, /data-tooltip="Testar \{\{full\}\} \(\{\{total\}\}\)"/);
    });
    test('o Oni destravado mostra o nome-botão e o campo sem ficar fora da caixa', () => {
        const field = hbs.slice(
            hbs.indexOf('nas-attr-field'),
            hbs.indexOf('</div>', hbs.indexOf('nas-attr-field'))
        );
        assert.match(field, /class="nas-attr-name"/);
        assert.match(field, /class="nas-attr-value"/);
    });
});
describe('CSS da faixa', () => {
    test('sem regras do ícone nem do botão absoluto antigo, nos dois arquivos', () => {
        assert.doesNotMatch(css, /nas-attr-die|nas-attr-roll|label\.nas-attr/);
        assert.doesNotMatch(oniCss, /nas-attr-roll|nas-attr-cell > \.nas-attr|padding-right: 32px/);
    });
    test('a caixa é coluna centralizada, horizontal e vertical, com o texto ao centro', () => {
        const box = ruleOf(css, ':is(.nas-sheet, .oni-sheet) .nas-attrs .nas-attr');
        assert.match(box, /display: flex;/);
        assert.match(box, /flex-direction: column;/);
        assert.match(box, /align-items: center;/);
        assert.match(box, /justify-content: center;/);
        assert.match(box, /text-align: center;/);
    });
    test('o número fica em destaque (24 px) e o nome em 12 px, centralizados', () => {
        assert.match(
            ruleOf(css, ':is(.nas-sheet, .oni-sheet) .nas-attrs .nas-attr-value'),
            /font-size: 24px;[\s\S]*text-align: center;/
        );
        assert.match(
            ruleOf(css, ':is(.nas-sheet, .oni-sheet) .nas-attrs .nas-attr-name'),
            /font-size: 12px;/
        );
    });
    test('hover e foco por teclado realçam a caixa inteira na cor do atributo', () => {
        const hover = ruleOf(
            css,
            ':is(.nas-sheet, .oni-sheet) .nas-attrs button.nas-attr:is(:hover, :focus-visible)'
        );
        assert.match(hover, /var\(--nas-accent\)/);
        assert.ok(
            hasNorm(
                css,
                ':is(.nas-sheet, .oni-sheet) :is(button.nas-attr, button.nas-attr-name, .nas-bar-values input, input.nas-attr-value):focus-visible { outline: 2px solid var(--na-focus, var(--na-gold));'
            )
        );
    });
    test('o campo editável tem o mesmo tamanho de caixa e realça com a cor do atributo', () => {
        const field = ruleOf(
            css,
            ':is(.nas-sheet, .oni-sheet) .nas-attrs .nas-attr-field:is(:hover, :focus-within)'
        );
        assert.match(field, /var\(--nas-accent\)/);
        assert.match(
            css,
            /:is\(\.nas-sheet, \.oni-sheet\) \.nas-attrs input\.nas-attr-value \{[\s\S]*?text-align: center;/
        );
    });
    test('grade de 7 colunas e número de 24 px continuam fixados (compacto)', () => {
        assert.match(
            css,
            /\.nas-attrs \{\s*display: grid;\s*grid-template-columns: repeat\(7, minmax\(0, 1fr\)\);/
        );
    });
});
