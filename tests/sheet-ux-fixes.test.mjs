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

test('Correções do Mestre possui bônus fixos de atributos no schema e no template', async () => {
    const slayerDataSrc = await fs.readFile(path.resolve('module/data/slayer.mjs'), 'utf8');
    assert.match(slayerDataSrc, /attributeFixedBonus:\s*new f\.SchemaField/);
    assert.match(slayerDataSrc, /attributes\[id\]\s*=\s*atLevel\[id\]\s*\+\s*fixed\s*\+\s*temp/);
    const hbs = await fs.readFile(path.resolve('templates/actor/slayer-sheet.hbs'), 'utf8');
    assert.match(hbs, /name="system\.attributeFixedBonus\.\{\{id\}\}"/);
});

test('Anotações do Diário J suportam pastas, subpastas e exportação em Markdown', async () => {
    const { buildNoteTree, exportNoteMarkdown, exportAllNotesMarkdown } = await import(
        '../module/core/journal-data.mjs'
    );
    const notes = [
        { id: '1', title: 'Solta', text: 'texto raiz', folder: '' },
        { id: '2', title: 'Pista A', text: 'detalhe A', folder: 'Campanha / Sessão 1' },
    ];
    const tree = buildNoteTree(notes, ['Campanha/Sessão 1/Sub']);
    assert.equal(tree.rootNotes.length, 1);
    assert.deepEqual(
        tree.folders.map((f) => [f.path, f.depth, f.count]),
        [
            ['Campanha', 0, 1],
            ['Campanha/Sessão 1', 1, 1],
            ['Campanha/Sessão 1/Sub', 2, 0],
        ]
    );
    const one = exportNoteMarkdown(notes[1]);
    assert.equal(one.filename, 'pista-a.md');
    assert.match(one.content, /# Pista A/);
    assert.match(one.content, /> Pasta: Campanha\/Sessão 1/);
    const all = exportAllNotesMarkdown(notes, ['Campanha/Sessão 1/Sub']);
    assert.equal(all.filename, 'minhas-anotacoes.md');
    assert.match(all.content, /## Sem pasta/);
    assert.match(all.content, /## Campanha\/Sessão 1/);
});

test('Dossiê do Diário J suporta Respiração, olhinho por campo com privacidade e foco no topo do retrato', async () => {
    const { buildContext, newRecord, toggleDossierField } = await import(
        '../module/core/journal-data.mjs'
    );
    const css = await fs.readFile(path.resolve('styles/journal-hud.css'), 'utf8');
    assert.match(css, /\.naj-dossier-portrait img\s*\{[^}]*object-position:\s*top center/s);

    const dossier = newRecord('bestiary', 'd1', {
        title: 'Kang Jinhyuk',
        breathing: 'Respiração do Trovão',
        rank: 'Kanoto',
        status: 'vivo',
        text: 'Segredo do personagem',
        visible: true,
    });
    let list = [dossier];
    list = toggleDossierField(list, 'd1', 'breathing');
    list = toggleDossierField(list, 'd1', 'title');
    list = toggleDossierField(list, 'd1', 'text');

    const playerCtx = buildContext({ bestiary: list }, { selected: { bestiary: 'd1' } }, { isGM: false });
    assert.equal(playerCtx.bestiary.selected.title, '???');
    assert.equal(playerCtx.bestiary.selected.breathing, '');
    assert.equal(playerCtx.bestiary.selected.text, '');
    assert.equal(playerCtx.bestiary.selected.rank, 'Kanoto');

    const gmCtx = buildContext({ bestiary: list }, { selected: { bestiary: 'd1' } }, { isGM: true });
    assert.equal(gmCtx.bestiary.selected.title, 'Kang Jinhyuk');
    assert.equal(gmCtx.bestiary.selected.breathing, 'Respiração do Trovão');
    assert.equal(gmCtx.bestiary.selected.fieldVis.breathing, false);
    assert.equal(gmCtx.bestiary.selected.fieldVis.rank, true);
});

test('SlayerSheet sincroniza Formas automaticamente no render e na troca de Respiração secundária', async () => {
    const slayerSrc = await fs.readFile(path.resolve('module/sheets/slayer-sheet.mjs'), 'utf8');
    assert.match(slayerSrc, /syncTypedForms\(this\.document\)/);
});

test('Exaustão 1–8: trilha na ficha Slayer, sync de ícone e exceção de Oni no nível 8', async () => {
    const tpl = await fs.readFile(path.resolve('templates/actor/slayer-sheet.hbs'), 'utf8');
    const sheetSrc = await fs.readFile(path.resolve('module/sheets/slayer-sheet.mjs'), 'utf8');
    assert.match(tpl, /data-action="exhaustion"/);
    assert.match(tpl, /exhaustionPips/);
    assert.match(sheetSrc, /exhaustion:\s*this\._onExhaustion/);

    const { makeActor, reset } = await import('./helpers/foundry-stubs.mjs');
    const { applyExhaustion } = await import('../module/apps/combat-actions.mjs');
    reset();
    const slayer = makeActor({ type: 'slayer', system: { resources: { pdv: { value: 20, max: 20 } } } });
    await applyExhaustion(slayer, 1);
    assert.equal(slayer.system.death.exhaustion, 1);
    assert.equal(slayer.statuses.has('exaustao'), true);
    await applyExhaustion(slayer, 4); // chega ao nível 5 -> metade do PDV atual (20 -> 10)
    assert.equal(slayer.system.death.exhaustion, 5);
    assert.equal(slayer.system.resources.pdv.value, 10);
    await applyExhaustion(slayer, 3); // chega ao nível 8 -> Vulnerável, Atordoado e Morto
    assert.equal(slayer.system.death.exhaustion, 8);
    assert.equal(slayer.statuses.has('vulneravel'), true);
    assert.equal(slayer.statuses.has('atordoado'), true);
    assert.equal(slayer.statuses.has('morto'), true);
    await applyExhaustion(slayer, -8); // zerar apaga o status exaustao
    assert.equal(slayer.system.death.exhaustion, 0);
    assert.equal(slayer.statuses.has('exaustao'), false);

    const oni = makeActor({ system: { resources: { pdv: { value: 40, max: 40 } } } });
    oni.type = 'oni';
    await applyExhaustion(oni, 8);
    assert.equal(oni.system.death.exhaustion, 8);
    assert.equal(oni.system.resources.pdv.value, 20);
    assert.equal(oni.statuses.has('exaustao'), true);
    assert.equal(oni.statuses.has('morto'), false, 'Oni não morre por Exaustão 8');
});
