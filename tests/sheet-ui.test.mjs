import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { animateBars, makeTabs, restoredSheetHeight } from '../module/sheets/sheet-ui.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('makeTabs marca a aba ativa e devolve o formato que a Slayer montava inline', () => {
    const nav = [
        { id: 'a', name: 'A', icon: 'fa-a', subtitle: 'primeira' },
        { id: 'b', name: 'B', icon: 'fa-b', subtitle: 'segunda' },
    ];
    const { nav: items, tabs } = makeTabs(nav, 'b');
    assert.deepEqual(items, [
        { id: 'a', name: 'A', icon: 'fa-a', subtitle: 'primeira', active: false },
        { id: 'b', name: 'B', icon: 'fa-b', subtitle: 'segunda', active: true },
    ]);
    assert.deepEqual(tabs, {
        a: { active: false, cssClass: '' },
        b: { active: true, cssClass: 'active' },
    });
    assert.equal(nav[0].active, undefined, 'não muta a lista de entrada');
});

/** Fake sheet with one bar; records every style write in order. */
function fakeSheet(percent) {
    const log = [];
    const style = {
        value: percent,
        getPropertyValue: () => style.value,
        setProperty: (_name, value) => {
            style.value = value;
            log.push(value);
        },
        set transition(value) {
            log.push(`transition:${value}`);
        },
    };
    const element = {
        querySelectorAll: () => [{ dataset: { bar: 'pdv' }, style }],
        get offsetWidth() {
            log.push('reflow');
            return 0;
        },
    };
    return { app: { element }, style, log };
}

test('barra parte do valor antigo sem transição e só depois anima até o novo', () => {
    const { app, style, log } = fakeSheet('100%');
    animateBars(app);
    assert.deepEqual(log, [], 'primeiro desenho não anima');
    style.value = '50%';
    animateBars(app);
    assert.deepEqual(log, ['transition:none', '100%', 'reflow', 'transition:', '50%']);
    log.length = 0;
    animateBars(app);
    assert.deepEqual(log, [], 'valor igual não anima');
});

test('as duas fichas usam a mesma faixa de atributos, uma vez só', () => {
    assert.match(read('module/night-assassins.mjs'), /'nas-attribute-strip'/);
    for (const sheet of ['slayer-sheet', 'oni-sheet']) {
        const html = read(`templates/actor/${sheet}.hbs`);
        assert.equal(html.match(/\{\{> nas-attribute-strip/g)?.length, 1, sheet);
    }
});

test('restore: a usable stored height is kept; auto, header-only or unmeasured-small heights fall back', () => {
    assert.equal(restoredSheetHeight(860, 860, 860), null);
    assert.equal(restoredSheetHeight(700, 0, 860), null, 'not measured: trust the stored height');
    assert.equal(restoredSheetHeight('auto', 40, 860), 860);
    assert.equal(restoredSheetHeight(undefined, 0, 860), 860);
    assert.equal(restoredSheetHeight(860, 40, 860), 860, 'stored height but collapsed frame');
});
