import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { hasNorm } from './helpers/norm.mjs';
import {
    buildEntry,
    dayKey,
    drain,
    enqueue,
    fingerprint,
    isSystemError,
    mergeEntry,
} from '../module/core/error-log-core.mjs';
const stackAt = (version) =>
    `Error: boom\n    at roll (http://localhost:30000/systems/night-assassins/module/x.mjs?v=${version}:3:9)\n    at other (a.js:1:1)`;
const entry = (message, now = '2026-12-24T10:00:00.000Z') =>
    buildEntry({
        error: {
            message,
            stack: '',
        },
        context: 'c',
        user: 'u',
        versions: {},
        now,
    });
test('isSystemError detects system stacks and wrapper calls', () => {
    assert.equal(
        isSystemError('at x (http://h/systems/night-assassins/module/x.mjs:3:9)', false),
        true
    );
    assert.equal(isSystemError('at x (http://h/modules/outro/a.mjs:3:9)', false), false);
    assert.equal(isSystemError('', true), true);
});
test('fingerprint ignores cache busting and separates messages', () => {
    assert.equal(fingerprint('boom', stackAt(1)), fingerprint('boom', stackAt(2)));
    assert.notEqual(fingerprint('boom', stackAt(1)), fingerprint('bang', stackAt(1)));
});
test('buildEntry accepts Errors and plain values', () => {
    const now = new Date('2026-12-24T10:00:00.000Z');
    const built = buildEntry({
        error: 'plain',
        context: 'c',
        user: 'u',
        versions: {
            system: '1',
        },
        now,
    });
    assert.deepEqual(built, {
        fp: 'plain|',
        message: 'plain',
        stack: '',
        context: 'c',
        user: 'u',
        versions: {
            system: '1',
        },
        first: '2026-12-24T10:00:00.000Z',
        last: '2026-12-24T10:00:00.000Z',
        count: 1,
    });
    const error = new Error('real');
    assert.equal(
        buildEntry({
            error,
            now,
        }).message,
        'real'
    );
    assert.equal(
        buildEntry({
            error,
            now,
        }).stack,
        error.stack
    );
});
test('mergeEntry sums duplicates without mutating the input', () => {
    const first = entry('same', '2026-12-24T10:00:00.000Z');
    const second = entry('same', '2026-12-24T11:00:00.000Z');
    const list = mergeEntry([], first);
    const merged = mergeEntry(list, second);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].count, 2);
    assert.equal(merged[0].last, second.last);
    assert.equal(merged[0].first, first.first);
    assert.equal(list.length, 1);
    assert.equal(list[0].count, 1);
    assert.equal(list[0].last, first.last);
});
test('mergeEntry drops the oldest above max', () => {
    let list = [];
    for (let i = 0; i < 501; i++) list = mergeEntry(list, entry(`m${i}`));
    assert.equal(list.length, 500);
    assert.equal(list[0].message, 'm1');
});
test('dayKey uses the local date', () => {
    assert.equal(dayKey(new Date(2026, 11, 24, 23, 59)), '2026-12-24');
    assert.equal(dayKey(new Date(2026, 0, 5, 0, 0)), '2026-01-05');
});
test('enqueue caps the queue and drain empties it', () => {
    let queue = [];
    for (let i = 0; i < 101; i++) queue = enqueue(queue, entry(`m${i}`));
    assert.equal(queue.length, 100);
    assert.equal(queue[0].message, 'm1');
    const { batch, rest } = drain(queue);
    assert.deepEqual(batch, queue);
    assert.deepEqual(rest, []);
});
// --- Task 2: Foundry glue ---
const root = new URL('../', import.meta.url);
const source = (path) => readFileSync(new URL(path, root), 'utf8');
test('glue: manifest, init wiring and module contract', () => {
    assert.equal(JSON.parse(source('system.json')).socket, true);
    const main = source('module/night-assassins.mjs');
    assert.match(main, /import \{ installErrorLog \} from '\.\/apps\/error-log\.mjs';/);
    assert.match(main, /Hooks\.once\('init', \(\) => \{\s*installErrorLog\(\);/);
    const glue = source('module/apps/error-log.mjs');
    for (const needle of [
        "'system.night-assassins'",
        'activeGM',
        'unhandledrejection',
        'localStorage',
    ]) {
        assert.ok(glue.includes(needle), needle);
    }
    const lang = JSON.parse(source('lang/pt-BR.json'));
    assert.equal(lang['NA.ErrorLog.Enabled.Name'], 'Registro de Erros');
    assert.equal(
        lang['NA.ErrorLog.Enabled.Hint'],
        'Grava os erros do sistema num Diário visível só para o GM.'
    );
    const checked = spawnSync(
        process.execPath,
        ['--check', fileURLToPath(new URL('module/apps/error-log.mjs', root))],
        {
            encoding: 'utf8',
        }
    );
    assert.equal(checked.status, 0, checked.stderr);
});
// Local fakes: a fresh module instance per case (query string), mocked 2 s timer.
let instance = 0;
const settle = () => new Promise((resolve) => setImmediate(resolve));

function fakeJournal(world) {
    const pages = [];
    const journal = {
        pages,
        getFlag: (_scope, key) => world.journalData.flags['night-assassins'][key],
        async createEmbeddedDocuments(_type, [data]) {
            world.writes++;
            const page = {
                id: data.name,
                name: data.name,
                text: data.text,
                flags: data.flags,
                getFlag: (_scope, key) => page.flags['night-assassins'][key],
                async update(change) {
                    world.writes++;
                    page.text.content = change['text.content'];
                    page.flags['night-assassins'].entries = change['flags.night-assassins.entries'];
                },
            };
            pages.push(page);
        },
        async deleteEmbeddedDocuments() {
            pages.length = 0;
        },
    };
    return journal;
}
async function load(t, { gm = 'self', create } = {}) {
    t.mock.timers.enable({
        apis: ['setTimeout'],
    });
    const world = {
        writes: 0,
        emitted: [],
        errors: [],
        hooks: {},
        listeners: {},
        journals: [],
        storage: new Map(),
    };
    const me = {
        id: 'me',
        name: 'Nelson',
        isGM: gm === 'self',
    };
    const other = {
        id: 'gm2',
        name: 'GM',
        isGM: true,
    };
    world.me = me;
    world.other = other;
    world.activeGM = gm === 'self' ? me : gm === 'other' ? other : null;
    globalThis.window = {
        addEventListener: (type, fn) => {
            world.listeners[type] = fn;
        },
    };
    globalThis.localStorage = {
        getItem: (key) => world.storage.get(key) ?? null,
        setItem: (key, value) => world.storage.set(key, value),
        removeItem: (key) => world.storage.delete(key),
    };
    globalThis.Hooks = {
        once: (name, fn) => {
            world.hooks[name] = fn;
        },
        on: (name, fn) => {
            world.hooks[name] = fn;
        },
    };
    globalThis.CONST = {
        DOCUMENT_OWNERSHIP_LEVELS: {
            NONE: 0,
        },
        JOURNAL_ENTRY_PAGE_FORMATS: {
            HTML: 1,
        },
    };
    globalThis.JournalEntry = {
        create:
            create ??
            (async (data) => {
                world.journalData = data;
                const journal = fakeJournal(world);
                world.journals.push(journal);
                return journal;
            }),
    };
    globalThis.game = {
        user: me,
        users: {
            get activeGM() {
                return world.activeGM;
            },
        },
        version: '14.0',
        system: {
            version: '0.0.4',
        },
        journal: {
            find: (fn) => world.journals.find(fn),
        },
        settings: {
            register: () => {},
            get: () => true,
        },
        socket: {
            on: (channel, fn) => {
                world.channel = channel;
                world.receive = fn;
            },
            emit: (_channel, data) => world.emitted.push(data),
        },
    };
    t.mock.method(console, 'error', (...args) => world.errors.push(args));
    const log = await import(`../module/apps/error-log.mjs?case=${++instance}`);
    world.tick = async () => {
        t.mock.timers.tick(2000);
        await settle();
    };
    world.entries = () => world.journals[0]?.pages[0]?.getFlag('night-assassins', 'entries') ?? [];
    return {
        log,
        world,
    };
}
const systemError = (message = 'boom') =>
    Object.assign(new Error(message), {
        stack: stackAt(1),
    });
const sent = (world) => world.emitted.filter((data) => data.type === 'error-log');
test('glue: a burst of 200 is one GM-only write with count 200', async (t) => {
    const { log, world } = await load(t);
    log.installErrorLog();
    log.installErrorLog();
    world.hooks.ready();
    for (let i = 0; i < 200; i++) log.reportError(systemError());
    assert.equal(world.writes, 0);
    await world.tick();
    assert.equal(world.writes, 1);
    assert.equal(world.entries()[0].count, 200);
    assert.equal(world.journalData.ownership.default, 0);
    log.reportError(systemError());
    await world.tick();
    assert.equal(world.writes, 2);
    assert.equal(world.entries()[0].count, 201);
});
test('glue: filter, early buffering, window events without double count, API', async (t) => {
    const { log, world } = await load(t);
    log.installErrorLog();
    const early = systemError('<b>early</b>');
    log.reportError(early);
    world.listeners.error({
        type: 'error',
        error: early,
    });
    world.listeners.error({
        type: 'error',
        error: new Error('foreign'),
    });
    world.listeners.unhandledrejection({
        type: 'unhandledrejection',
        reason: systemError('async'),
    });
    await world.tick();
    assert.equal(world.writes, 0);
    world.hooks.ready();
    game.nightAssassins.errorLog.report(
        Object.assign(new Error('console'), {
            stack: 'at <anonymous>:1:1',
        }),
        {
            app: 'qa',
        }
    );
    await world.tick();
    assert.deepEqual(
        world.entries().map((e) => [e.message, e.count, e.user]),
        [
            ['<b>early</b>', 1, 'Nelson'],
            ['async', 1, 'Nelson'],
            ['console', 1, 'Nelson'],
        ]
    );
    assert.ok(world.journals[0].pages[0].text.content.includes('&lt;b&gt;early'));
    assert.ok(game.nightAssassins.errorLog.exportJson().includes('console'));
    await game.nightAssassins.errorLog.clear();
    assert.equal(world.journals[0].pages.length, 0);
});
test('glue: a failing write logs once and does not loop', async (t) => {
    let attempts = 0;
    const { log, world } = await load(t, {
        create: async () => {
            attempts++;
            throw new Error('denied');
        },
    });
    log.installErrorLog();
    world.hooks.ready();
    log.reportError(systemError());
    await world.tick();
    await world.tick();
    await world.tick();
    assert.equal(attempts, 1);
    assert.equal(world.errors.length, 1);
    assert.equal(world.errors[0][0], '[NA ErrorLog]');
});
test('glue: non-active GM never writes', async (t) => {
    const { log, world } = await load(t, {
        gm: 'other',
    });
    world.me.isGM = true;
    log.installErrorLog();
    world.hooks.ready();
    world.receive({
        type: 'error-log',
        entries: [entry('x')],
    });
    log.reportError(systemError());
    await world.tick();
    assert.equal(world.writes, 0);
});
test('glue: without a GM errors queue and go out only after the GM announces', async (t) => {
    const { log, world } = await load(t, {
        gm: 'none',
    });
    log.installErrorLog();
    world.hooks.ready();
    assert.equal(world.channel, 'system.night-assassins');
    for (let i = 0; i < 3; i++) log.reportError(systemError());
    await world.tick();
    assert.equal(JSON.parse(world.storage.get('na-error-queue'))[0].count, 3);
    world.activeGM = world.other;
    world.hooks.userConnected(world.other, true);
    await world.tick();
    assert.equal(sent(world).length, 0);
    assert.ok(world.storage.has('na-error-queue'));
    world.receive({
        type: 'error-log-ready',
        gm: 'gm2',
    });
    await world.tick();
    assert.equal(sent(world)[0].entries[0].count, 3);
    assert.equal(world.storage.has('na-error-queue'), false);
});
test('glue: GM sanitizes socket input', async (t) => {
    const { log, world } = await load(t);
    log.installErrorLog();
    world.hooks.ready();
    world.receive(null);
    world.receive({
        type: 'error-log',
        entries: 'nope',
    });
    world.receive({
        type: 'error-log',
        entries: [
            null,
            {
                fp: 'a',
                message: '<img>',
                count: 'x',
                last: 'bad',
            },
        ],
    });
    await world.tick();
    assert.equal(world.entries()[0].count, 1);
    assert.ok(!world.journals[0].pages[0].text.content.includes('<img>'));
    world.receive({
        type: 'error-log',
        entries: [
            {
                fp: 'b',
                message: '[[[/r 1d6]] @UUID[Actor.x]',
            },
        ],
    });
    await world.tick();
    const decoded = world.journals[0].pages[0].text.content.replace(/&#(\d+);/g, (_, code) =>
        String.fromCharCode(code)
    );
    assert.ok(decoded.includes('1d6') && !decoded.includes('[[') && !decoded.includes('@UUID['));
});
test('glue: reportError never throws, even without Foundry', async (t) => {
    const { log } = await load(t);
    delete globalThis.game;
    assert.doesNotThrow(() => log.installErrorLog());
    assert.doesNotThrow(() => log.reportError(systemError()));
    assert.doesNotThrow(() =>
        log.reportError(undefined, null, {
            fromWrapper: true,
        })
    );
});
// --- Task 3: wrappers on hooks and sheet actions ---
const wrapperLog = () => import('../module/apps/error-log.mjs');

function spy() {
    const calls = [];
    return {
        calls,
        report: (...args) => calls.push(args),
    };
}
test('guard: a sync throw is reported as fromWrapper and rethrown', async () => {
    const { guard } = await wrapperLog();
    const { calls, report } = spy();
    const boom = new Error('sync');
    const wrapped = guard(
        () => {
            throw boom;
        },
        {
            app: 'x',
        },
        report
    );
    assert.throws(wrapped, (error) => error === boom);
    assert.deepEqual(calls, [
        [
            boom,
            {
                app: 'x',
            },
            {
                fromWrapper: true,
            },
        ],
    ]);
});
test('guard: a rejected promise is reported as fromWrapper and rethrown', async () => {
    const { guard } = await wrapperLog();
    const { calls, report } = spy();
    const boom = new Error('async');
    const wrapped = guard(
        async () => {
            throw boom;
        },
        {
            app: 'x',
        },
        report
    );
    await assert.rejects(wrapped(), (error) => error === boom);
    assert.deepEqual(calls, [
        [
            boom,
            {
                app: 'x',
            },
            {
                fromWrapper: true,
            },
        ],
    ]);
});
test('guard: keeps this, arguments and return values without reporting', async () => {
    const { guard } = await wrapperLog();
    const { calls, report } = spy();

    function add(a, b) {
        return this.base + a + b;
    }
    assert.equal(
        guard(add, {}, report).call(
            {
                base: 1,
            },
            2,
            3
        ),
        6
    );
    assert.equal(
        await guard(
            async function () {
                return this.base;
            },
            {},
            report
        ).call({
            base: 7,
        }),
        7
    );
    assert.equal(guard(() => false, {}, report)(), false);
    assert.equal(calls.length, 0);
});
test('guardActions: keeps the keys', async () => {
    const { guardActions } = await wrapperLog();
    const wrapped = guardActions(
        {
            nav() {
                return this;
            },
            save: () => 1,
        },
        'App'
    );
    assert.deepEqual(Object.keys(wrapped), ['nav', 'save']);
    assert.equal(wrapped.nav.call('self').valueOf(), 'self');
});
test('glue: error hook logs system errors once, deduped against guard, ignoring other packages', async (t) => {
    const { log, world } = await load(t);
    log.installErrorLog();
    world.hooks.ready();
    const hooked = world.hooks.error;
    // Foundry wraps errors thrown in hook callbacks: new Error(msg, { cause }).
    const wrap = (cause) =>
        new Error(`Error thrown in hooked function. ${cause.message}`, {
            cause,
        });
    const guarded = systemError('guarded');
    assert.throws(
        log.guard(
            () => {
                throw guarded;
            },
            {
                app: 'hook:x',
            }
        ),
        (error) => error === guarded
    );
    hooked('Hooks.#call', wrap(guarded), {});
    hooked('Hooks.#call', wrap(systemError('unguarded')), {});
    hooked('Somewhere', systemError('plain'), {});
    hooked('Hooks.#call', wrap(new Error('foreign')), {});
    assert.doesNotThrow(() => hooked('x', undefined));
    await world.tick();
    assert.deepEqual(
        world.entries().map((e) => [e.message, e.count, e.context.app]),
        [
            ['guarded', 1, 'hook:x'],
            ['unguarded', 1, 'Hooks.#call'],
            ['plain', 1, 'Somewhere'],
        ]
    );
});
test('wiring: every system hook and sheet action map is guarded', () => {
    const combat = source('module/apps/combat-actions.mjs');
    for (const name of [
        'renderChatMessageHTML',
        'combatStart',
        'combatTurnChange',
        'deleteCombat',
    ]) {
        assert.ok(
            combat.includes(`guard(`) &&
                new RegExp(`Hooks\\.on\\(\\s*'${name}',\\s*guard\\(`).test(combat),
            name
        );
    }
    assert.match(source('module/night-assassins.mjs'), /Hooks\.on\(\s*'preCreateActor',\s*guard\(/);
    for (const [path, app] of [
        ['sheets/slayer-sheet', 'SlayerSheet'],
        ['sheets/oni-sheet', 'OniSheet'],
        ['apps/breathing-creator', 'BreathingCreator'],
        ['apps/kekkijutsu-creator', 'KekkijutsuCreator'],
        ['apps/oni-creation', 'OniCreationApp'],
        ['apps/slayer-creation', 'SlayerCreationApp'],
    ]) {
        const text = source(`module/${path}.mjs`);
        assert.match(text, /actions: guardActions\(/, app);
        assert.ok(hasNorm(text, `}, '${app}')`), app);
    }
});
