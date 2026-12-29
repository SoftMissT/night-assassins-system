import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import './helpers/foundry-stubs.mjs';

const {
    SlayerSheet,
    restoreScrollPositions,
    saveScrollPositions,
    weaponTypeLabel,
} = await import('../module/sheets/slayer-sheet.mjs');
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');

function makeScrollRoot(children) {
    const root = {
        tagName: 'DIV',
        className: 'application nas-sheet',
        dataset: {},
        scrollTop: 0,
        scrollLeft: 0,
        querySelectorAll(selector) {
            if (selector === '*') return children;
            if (selector === '[data-tab="combate"]')
                return children.filter((c) => c.dataset?.tab === 'combate');
            if (selector === 'div.nas-body')
                return children.filter(
                    (c) => c.tagName === 'DIV' && c.className.includes('nas-body')
                );
            if (selector === 'div.nas-forms-wrap')
                return children.filter(
                    (c) => c.tagName === 'DIV' && c.className.includes('nas-forms-wrap')
                );
            return [];
        },
    };
    return root;
}

test('saveScrollPositions e restoreScrollPositions preservam a rolagem entre re-renders', () => {
    const body = {
        tagName: 'DIV',
        className: 'nas-body',
        dataset: {},
        scrollTop: 240,
        scrollLeft: 0,
    };
    const tab = {
        tagName: 'SECTION',
        className: 'nas-tab is-entering',
        dataset: { tab: 'combate' },
        scrollTop: 510,
        scrollLeft: 12,
    };
    const wrap = {
        tagName: 'DIV',
        className: 'nas-forms-wrap',
        dataset: {},
        scrollTop: 0,
        scrollLeft: 0,
    };
    const beforeRoot = makeScrollRoot([body, tab, wrap]);
    const saved = saveScrollPositions(beforeRoot);
    assert.equal(saved.length, 2);

    const freshBody = { ...body, scrollTop: 0, scrollLeft: 0 };
    const freshTab = { ...tab, className: 'nas-tab', scrollTop: 0, scrollLeft: 0 };
    const freshWrap = { ...wrap, scrollTop: 0, scrollLeft: 0 };
    const afterRoot = makeScrollRoot([freshBody, freshTab, freshWrap]);

    restoreScrollPositions(afterRoot, saved);
    assert.equal(freshBody.scrollTop, 240);
    assert.equal(freshTab.scrollTop, 510);
    assert.equal(freshTab.scrollLeft, 12);
    assert.equal(freshWrap.scrollTop, 0);
});

test('OniSheet possui _preRender e restaura scrollTop em _onRender', async () => {
    assert.equal(typeof OniSheet.prototype._preRender, 'function');
    assert.equal(typeof OniSheet.prototype._onRender, 'function');
    const oniSrc = await fs.readFile(path.resolve('module/sheets/oni-sheet.mjs'), 'utf8');
    assert.match(oniSrc, /saveScrollPositions\(this\.element\)/);
    assert.match(oniSrc, /restoreScrollPositions\(this\.element,\s*this\._savedScroll\)/);
});

test('weaponTypeLabel separa armas por tipo específico e indica treino', () => {
    assert.equal(weaponTypeLabel({ type: 'Espada', category: 'basica' }), 'Espada');
    assert.equal(weaponTypeLabel({ type: 'Pesada', category: 'basica' }), 'Pesada');
    assert.equal(weaponTypeLabel({ type: 'Arco', training: true }), 'Arco (Treino)');
    assert.equal(weaponTypeLabel({ type: '', category: 'especial' }), 'Arma especial');
    assert.equal(weaponTypeLabel({ type: '', category: 'basica' }), 'Arma');
});

test('SlayerSheet registra action deathTest e template possui botão Teste de Morte', async () => {
    assert.equal(typeof SlayerSheet.DEFAULT_OPTIONS.actions.deathTest, 'function');
    const hbs = await fs.readFile(path.resolve('templates/actor/slayer-sheet.hbs'), 'utf8');
    assert.match(hbs, /data-action="deathTest"/);
    assert.match(hbs, /system\.death\.dead/);
});

test('Inventário omite linhas vazias sem "—" repetido e ordena armas por tipo', async () => {
    const slayerSrc = await fs.readFile(path.resolve('module/sheets/slayer-sheet.mjs'), 'utf8');
    const invSection = slayerSrc.slice(
        slayerSrc.indexOf('async _inventoryContext()'),
        slayerSrc.indexOf('_applyInventoryFilter()')
    );
    assert.doesNotMatch(invSection, /value:\s*profile\?\.name\s*\|\|\s*'—'/);
    assert.doesNotMatch(invSection, /value:\s*s\.range\s*\|\|\s*'—'/);
    assert.doesNotMatch(invSection, /value:\s*s\.properties\s*\|\|\s*'—'/);
    assert.match(invSection, /weaponTypeLabel\(a\.system\)\.localeCompare/);

    const hbs = await fs.readFile(path.resolve('templates/actor/slayer-sheet.hbs'), 'utf8');
    assert.match(hbs, /\{\{#if weight\}\}<div><dt>Peso<\/dt><dd>\{\{weight\}\}<\/dd><\/div>\{\{\/if\}\}/);
});

test('CSS dos diálogos garante largura mínima para o select de Visibilidade', async () => {
    const css = await fs.readFile(path.resolve('styles/night-assassins.css'), 'utf8');
    assert.match(css, /\.application\.dialog:is\(\.nas-dialog,\s*:has\(\.nas-dialog\)\)\s*\{[^}]*min-width:/s);
    assert.match(css, /\.nas-dialog-field\s*:is\(select,\s*input[^}]*width:\s*100%/s);
    assert.match(css, /\.nas-dialog-row\s*\{[^}]*minmax\(190px,\s*1fr\)/s);
});

test('SlayerSheet sincroniza Formas automaticamente no render e na troca de Respiração secundária', async () => {
    const slayerSrc = await fs.readFile(path.resolve('module/sheets/slayer-sheet.mjs'), 'utf8');
    assert.match(slayerSrc, /syncTypedForms\(this\.document\)/);
});
