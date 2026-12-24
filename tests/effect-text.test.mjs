import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effectHtml } from '../module/core/effect-text.mjs';

test('plain text becomes an escaped paragraph', () => {
    assert.equal(
        effectHtml('Um sacrifício <desesperado>.'),
        '<p>Um sacrifício &lt;desesperado&gt;.</p>'
    );
});

test('headings, rules and blockquotes', () => {
    const out = effectHtml('### Requisitos\n---\n> Ter no mínimo 5 PDV.');
    assert.equal(
        out,
        '<h4 class="nas-eff-h">Requisitos</h4><hr><blockquote class="nas-eff-quote">Ter no mínimo 5 PDV.</blockquote>'
    );
});

test('pipe table: first row header, separator dropped, cells trimmed', () => {
    const out = effectHtml(
        '| Nível | Dano | Custo |\n| ------- | ---- | ----- |\n| Nível 1 | 10d20 | 6 PDR |'
    );
    assert.equal(
        out,
        '<table class="nas-eff-table"><thead><tr><th>Nível</th><th>Dano</th><th>Custo</th></tr></thead>' +
            '<tbody><tr><td>Nível 1</td><td>10d20</td><td>6 PDR</td></tr></tbody></table>'
    );
});

test('paragraphs split on blank lines; bold/italic inline', () => {
    assert.equal(
        effectHtml('**Forte** e *itálico*.\n\nSegundo parágrafo.'),
        '<p><strong>Forte</strong> e <em>itálico</em>.</p><p>Segundo parágrafo.</p>'
    );
});

test('empty and null return empty', () => {
    assert.equal(effectHtml(''), '');
    assert.equal(effectHtml(null), '');
});
