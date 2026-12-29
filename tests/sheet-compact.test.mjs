import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Globais mínimos do Foundry antes de importar as fichas (mesmo padrão de death-guards.test.mjs).
import './helpers/foundry-stubs.mjs';

const base = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, base), 'utf8').replace(/\r\n?/g, '\n');

test('Caçador e Oni abrem na janela padrão 798×928', async () => {
    const { SlayerSheet } = await import('../module/sheets/slayer-sheet.mjs');
    const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');
    assert.deepEqual(SlayerSheet.DEFAULT_OPTIONS.position, { width: 798, height: 928 });
    assert.deepEqual(OniSheet.DEFAULT_OPTIONS.position, { width: 798, height: 928 });
});

test('nível 1 do Caçador não tem o marco de arma proficiente (armas são Itens depois da criação)', () => {
    const progression = JSON.parse(file('module/catalogs/slayer-progression.json'));
    const ids = progression.levels['1'].events.map((e) => e.id);
    assert.equal(ids.includes('weapon:choose-proficiency'), false);
    assert.ok(ids.includes('breathing:choose-primary'));
});

test('tabela de Formas: efeito em uma linha, texto completo recolhido e sem coluna extra de efeito', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    assert.match(hbs, /<tr class="nas-form-effect-row[^"]*">\s*<td colspan="6">\s*<div class="nas-form-effect">\{\{\{effect\}\}\}<\/div>/);
    assert.match(hbs, /<details class="nas-milestone-text nas-form-detail"><summary>Texto completo<\/summary>/);
    assert.doesNotMatch(hbs, /<details[^>]*open/);
    const css = file('styles/night-assassins.css');
    assert.match(css, /\.nas-sheet \.nas-form-effect \{[^}]*white-space: nowrap;[^}]*text-overflow: ellipsis;/);
    assert.match(css, /\.nas-sheet \.nas-forms-table \{\s*table-layout: fixed;/);
});

test('ficha Slayer: Origem e Dom sem texto completo; Formas mantêm o Texto completo recolhido', () => {
    const hbs = file('templates/actor/slayer-sheet.hbs');
    assert.doesNotMatch(hbs, /<summary>Texto<\/summary>/);
    assert.doesNotMatch(hbs, /Descrição da Respiração/);
    assert.match(hbs, /<details class="nas-milestone-text nas-form-detail"><summary>Texto completo<\/summary>/);
});

test('casca 798×928 (Caçador e Oni): nav em uma linha, retrato 244px com Nível em selo, selos e barras à esquerda', () => {
    const css = file('styles/night-assassins.css');
    const oniCss = file('styles/oni-sheet.css');
    const slayer = file('templates/actor/slayer-sheet.hbs');
    const oniHbs = file('templates/actor/oni-sheet.hbs');
    // Uma grade para as duas fichas: coluna de identidade de 244 a 320px; navegação na primeira linha.
    assert.match(css, /:is\(\.nas-sheet, \.oni-sheet\) :is\(\.nas-app, \.oni-app\) \{\s*display: grid;\s*grid-template-columns: 244px minmax\(0, 1fr\);/);
    assert.match(css, /\.nas-navigation \{\s*grid-column: 1 \/ -1;\s*grid-row: 1;/);
    assert.doesNotMatch(css, /nas-slayer-sheet \.nas-app/, 'a casca antiga de 200px não pode voltar');
    assert.doesNotMatch(oniCss, /\.oni-app \{[^}]*grid-template-columns/, 'o Oni herda a grade compartilhada');
    // Retrato quadrado de 244px (≥220) e Nível em selo sobreposto ao retrato, nas duas fichas.
    assert.match(css, /\.nas-portrait \{[^}]*aspect-ratio: 1 \/ 1;/);
    assert.match(slayer, /<div class="nas-portrait-wrap">\s*<figure class="nas-portrait">[\s\S]*?<\/figure>\s*<label class="nas-level">/);
    assert.match(oniHbs, /<div class="nas-portrait-wrap">\s*<figure class="nas-portrait">[\s\S]*?<\/figure>\s*<label class="nas-level">/);
    // Trilho de barra com 28px de altura; valores atuais e máximo em 16px ou mais.
    assert.match(css, /\.nas-bar-track \{\s*grid-area: track;\s*height: 28px;/);
    assert.match(css, /\.nas-bar-values \{\s*grid-area: values;[\s\S]*?font-size: 16px;/);
    // Sete atributos em caixas iguais no topo da área direita, valor de 24px.
    assert.match(css, /\.nas-attrs \{\s*display: grid;\s*grid-template-columns: repeat\(7, minmax\(0, 1fr\)\);/);
    assert.match(css, /\.nas-attrs \.nas-attr-value \{[^}]*font-size: 24px;/);
    // Navegação com rótulo completo: nada de reticências na nav.
    assert.doesNotMatch(css, /\.nas-nav-label \{[^}]*text-overflow: ellipsis/);
    // Selos de combate perto do retrato: Acerto, Bloqueio e Esquiva (combatStats), Iniciativa e Deslocamento.
    assert.match(slayer, /<div class="nas-seals" role="group"[\s\S]*?data-action="initiative"[\s\S]*?Deslocamento<\/span>/);
    assert.match(oniHbs, /<div class="nas-seals is-two-by-two"[\s\S]*?data-action="\{\{action\}\}"/);
    // Texto mínimo de 12px nas fichas (o <small> do navegador reduz para ~10,8px).
    assert.match(css, /:is\(\.nas-sheet, \.oni-sheet\) small \{\s*font-size: 12px;/);
    // Campos do sistema continuam únicos (submitOnChange envia cada name uma vez). O nível é selo: não é campo de formulário.
    for (const hbs of [slayer, oniHbs]) {
        assert.equal(hbs.match(/name="system\.level"/g)?.length ?? 0, 0);
        assert.equal(hbs.match(/name="name"/g)?.length, 1);
    }
    // Aba Personagem: Persona e Marcos lado a lado.
    assert.match(slayer, /class="nas-grid nas-grid-2 nas-personagem-cols"/);
    assert.match(css, /\.nas-sheet \.nas-grid\.nas-personagem-cols \{\s*grid-template-columns: minmax\(0, 1\.2fr\) minmax\(0, 1fr\);/);
    // Coluna esquerda: Persona (Patente e Deslocamento) e Origem e Dom; direita: Respiração.
    assert.match(slayer, /nas-pcol[\s\S]*?Persona[\s\S]*?Origem e Dom[\s\S]*?nas-pcol[\s\S]*?Respiração/);
    assert.match(css, /\.nas-personagem-cols > \.nas-pcol \{/);
});

test('card de nível: vitais e patente em linhas próprias, um parágrafo por marco', () => {
    const js = file('module/apps/level-up.mjs');
    assert.match(js, /levelUpChatLines\(\{/);
    assert.match(js, /<p>\$\{escapeHtml\(vitals\)\}<\/p><p>\$\{escapeHtml\(stage\)\}<\/p>/);
    assert.match(js, /<p class="nas-chat-mark">\$\{escapeHtml\(line\)\}<\/p>/);
});
