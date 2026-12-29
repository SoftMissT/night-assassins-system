import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    inlineHtml,
    markdownToHtml,
    plainText,
    stripFrontMatter,
} from '../tools/lib/markdown-html.mjs';
test('front matter e comentários HTML não aparecem; front matter só é removido com cara de metadado', () => {
    const html = markdownToHtml('---\ntitle: X\ntags: [a]\n---\n<!-- oculto -->\n# Título\n');
    assert.equal(html, '<h1>Título</h1>');
    assert.equal(stripFrontMatter('---\nsó texto\n---\nfim'), '---\nsó texto\n---\nfim');
});
test('títulos, parágrafos e linha horizontal', () => {
    const html = markdownToHtml('## Seção\n\nUm parágrafo\ncontinua aqui.\n\n---\n\n### Sub #\n');
    assert.equal(
        html,
        '<h2>Seção</h2>\n<p>Um parágrafo<br>\ncontinua aqui.</p>\n<hr>\n<h3>Sub</h3>'
    );
});
test('título setext: texto sublinhado por === ou --- vira H1 ou H2', () => {
    assert.equal(markdownToHtml('Título\n====\n'), '<h1>Título</h1>');
    assert.equal(markdownToHtml('Sub\n---\n'), '<h2>Sub</h2>');
});
test('ênfase, código inline e escapes; HTML da fonte é escapado', () => {
    const html = inlineHtml(
        '**forte** e *itálico* e `a*b*` e \\* literal e <script>x</script> & y'
    );
    assert.equal(
        html,
        '<strong>forte</strong> e <em>itálico</em> e <code>a*b*</code> e * literal e &lt;script&gt;x&lt;/script&gt; &amp; y'
    );
});
test('wikilinks viram texto: alias, pasta, cabeçalho e rolagem [[2d6]] nunca sobram', () => {
    assert.equal(inlineHtml('[[Classes]] e [[Pasta/Outro.md|o alias]]'), 'Classes e o alias');
    assert.equal(inlineHtml('[[Arquivo#Seção]]'), 'Arquivo › Seção');
    assert.equal(inlineHtml('[[#Origens]]'), 'Origens', 'link para cabeçalho da mesma página');
    const rolagem = inlineHtml('dano [[2d6]] fim');
    assert.equal(rolagem, 'dano 2d6 fim');
    assert.doesNotMatch(rolagem, /\[\[/);
});
test('links comuns: href escapado e rótulo escapado', () => {
    assert.equal(
        inlineHtml('[Wiki](https://ex.com/?a=1&b=2)'),
        '<a href="https://ex.com/?a=1&amp;b=2">Wiki</a>'
    );
});
test('listas aninhadas, ordenadas com início próprio e itens soltos', () => {
    const html = markdownToHtml('- um\n  - dois\n    - três\n- quatro\n\n3. c\n4. d');
    assert.equal(
        html,
        [
            '<ul>',
            '<li>um',
            '<ul>',
            '<li>dois',
            '<ul>',
            '<li>três</li>',
            '</ul></li>',
            '</ul></li>',
            '<li>quatro</li>',
            '</ul>',
            '<ol start="3">',
            '<li>c</li>',
            '<li>d</li>',
            '</ol>',
        ].join('\n')
    );
});
test('tabela com alinhamento e pipe escapado; linhas com mais células não se perdem', () => {
    const html = markdownToHtml('| Nome | Valor |\n|:--|--:|\n| a \\| b | 1 |\n| extra | 2 | 3 |');
    assert.match(html, /<th style="text-align:left">Nome<\/th>/);
    assert.match(html, /<th style="text-align:right">Valor<\/th>/);
    assert.match(html, /<td style="text-align:left">a \| b<\/td>/);
    assert.match(html, /<td style="text-align:right">1<\/td>/);
    assert.match(
        html,
        /<td style="text-align:left">extra<\/td><td style="text-align:right">2<\/td><td>3<\/td>/
    );
});
test('citação simples e callout do Obsidian com título padrão e título próprio', () => {
    assert.equal(
        markdownToHtml('> texto\n> segunda'),
        '<blockquote>\n<p>texto<br>\nsegunda</p>\n</blockquote>'
    );
    assert.equal(
        markdownToHtml('> [!abstract] Como ler\n> corpo'),
        '<blockquote class="callout callout-abstract">\n<p><strong>Como ler</strong></p>\n<p>corpo</p>\n</blockquote>'
    );
    assert.match(markdownToHtml('> [!info]\n> x'), /<strong>Info<\/strong>/);
});
test('cerca de código preserva o texto cru (inclusive **) e escapa; wikilink vira rótulo também ali', () => {
    const html = markdownToHtml('```md\n**não é negrito** [[X]] <b>\n```\ndepois');
    assert.equal(
        html,
        '<pre><code class="language-md">**não é negrito** X &lt;b&gt;</code></pre>\n<p>depois</p>'
    );
    assert.doesNotMatch(html, /\[\[/);
    assert.equal(
        markdownToHtml('use `[[Ameixeira]]` aqui'),
        '<p>use <code>Ameixeira</code> aqui</p>'
    );
});
test('quebra simples dentro do parágrafo vira <br>; linha em branco separa parágrafos', () => {
    assert.equal(
        markdownToHtml('Custo: 2\nAlcance: 3\n\nDepois'),
        '<p>Custo: 2<br>\nAlcance: 3</p>\n<p>Depois</p>'
    );
});
test('HTML final com [[ restante falha o build', () => {
    // Um wikilink que não casa o padrão (sem fechamento) não é convertido: a guarda deve pegar.
    assert.throws(() => markdownToHtml('texto [[sem fim'), /\[\[ restou/);
});
test('plainText remove marcação para nomes de página', () => {
    assert.equal(plainText('**Passiva** [[Ameixeira|Ameixeira]] `x`'), 'Passiva Ameixeira x');
});
