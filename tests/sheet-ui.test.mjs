import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    animateBars,
    makeTabs,
    maximizeSheet,
    minimizeSheet,
    restoredSheetSize,
} from '../module/sheets/sheet-ui.mjs';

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

test('restore: the pre-minimize size is kept; auto, missing or header-only sizes fall back', () => {
    const fallback = { width: 1440, height: 860 };
    assert.deepEqual(restoredSheetSize({ width: 1000, height: 820 }, fallback), { width: 1000, height: 820 });
    assert.deepEqual(restoredSheetSize({ width: 1000, height: 36 }, fallback), { width: 1000, height: 860 });
    assert.deepEqual(restoredSheetSize({ width: 'auto', height: 'auto' }, fallback), fallback);
    assert.deepEqual(restoredSheetSize(undefined, fallback), fallback);
});

/** Fake AppV2 window: tracks minimized state, inline styles, finished transitions and setPosition calls. */
function fakeWindow({ minimizable = true } = {}) {
    const calls = [];
    const transition = { transitionProperty: 'max-height', finish: () => calls.push('finish') };
    const app = {
        rendered: true,
        minimized: false,
        options: { window: { minimizable } },
        position: { width: 1000, height: 820 },
        element: { style: { minWidth: '', minHeight: '' }, getAnimations: () => [transition] },
        setPosition(pos) {
            calls.push(['setPosition', pos]);
            Object.assign(this.position, pos);
        },
    };
    const minimize = async () => {
        calls.push(['minimize', app.element.style.minWidth, app.element.style.minHeight]);
        app.minimized = true;
        app.position.height = 36; // core may leave the collapsed height behind
    };
    const maximize = async () => {
        calls.push('maximize');
        app.minimized = false;
    };
    return { app, calls, minimize, maximize };
}

test('minimize zeroes the sheet minimums before core collapses it; maximize clears them and restores the size', async () => {
    const { app, calls, minimize, maximize } = fakeWindow();
    const fallback = { width: 1440, height: 860 };
    await minimizeSheet(app, minimize);
    assert.deepEqual(calls[0], ['minimize', '0px', '0px'], 'minimums are off while core collapses the window');
    assert.equal(app.element.style.minHeight, '0px', 'and stay off while minimized');
    await maximizeSheet(app, maximize, fallback);
    assert.equal(app.element.style.minWidth, '');
    assert.equal(app.element.style.minHeight, '');
    assert.deepEqual(calls.at(-1), ['setPosition', { width: 1000, height: 820 }], 'size from before minimizing');
    assert.ok(calls.includes('finish'), 'leftover window transitions are finished');
});

test('minimize/maximize leave the window alone when core would do nothing', async () => {
    const off = fakeWindow({ minimizable: false });
    await minimizeSheet(off.app, off.minimize);
    assert.equal(off.app.element.style.minWidth, '', 'not minimizable: no inline minimum');
    const open = fakeWindow();
    await maximizeSheet(open.app, open.maximize, { width: 1440, height: 860 });
    assert.deepEqual(open.calls, ['maximize'], 'not minimized: no setPosition');
});

test('re-minimized while restoring: the minimums stay off', async () => {
    const { app, minimize } = fakeWindow();
    await minimizeSheet(app, minimize);
    await maximizeSheet(app, async () => {}, { width: 1440, height: 860 }); // core returned with the app still minimized
    assert.equal(app.element.style.minHeight, '0px');
});

test('restore requested while minimize is still animating waits for it, then restores', async () => {
    const { app, calls, maximize } = fakeWindow();
    let finishMinimize;
    const slowMinimize = () => {
        calls.push('minimize');
        app.minimized = true; // core flags it at once, adds .minimized only after the transition
        return new Promise((resolve) => (finishMinimize = resolve));
    };
    const minimizing = minimizeSheet(app, slowMinimize);
    const restoring = maximizeSheet(app, maximize, { width: 1440, height: 860 });
    await Promise.resolve();
    assert.ok(!calls.includes('maximize'), 'core maximize does not run in the middle of minimize');
    finishMinimize();
    await Promise.all([minimizing, restoring]);
    assert.ok(calls.indexOf('maximize') > calls.indexOf('minimize'));
    assert.equal(app.minimized, false);
    assert.equal(app.element.style.minHeight, '');
});
