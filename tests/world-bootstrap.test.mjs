import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOTSTRAP_SETTING, syncWorldCompendia } from '../module/apps/world-bootstrap.mjs';

function makeEnv({ isActiveGM = true, version = '1.0.2', savedVersion = '' } = {}) {
    const folders = [];
    const macros = [];
    const items = [];
    const settings = new Map([[`night-assassins.${BOOTSTRAP_SETTING}`, savedVersion]]);
    const notices = [];
    let nextId = 1;
    const genId = (prefix) => `${prefix}-${nextId++}`;

    const wrapDoc = (data) => ({
        ...data,
        getFlag(scope, key) {
            return this.flags?.[scope]?.[key];
        },
    });

    const packs = new Map([
        [
            'night-assassins.macros-sistema',
            {
                collection: 'night-assassins.macros-sistema',
                getDocuments: async () => [
                    {
                        id: 'm1',
                        uuid: 'Compendium.night-assassins.macros-sistema.Macro.m1',
                        toObject: () => ({
                            _id: 'm1',
                            name: 'Descanso (Mestre)',
                            type: 'script',
                            scope: 'global',
                            img: 'systems/night-assassins/assets/icons/macros/na-gerenciar-descanso_icon.webp',
                            command: 'console.log(1);',
                            flags: {},
                        }),
                    },
                ],
            },
        ],
        [
            'night-assassins.armas-cacador',
            {
                collection: 'night-assassins.armas-cacador',
                folders: {
                    contents: [
                        { id: 'pf1', name: 'Corpo a Corpo (Nichirin)', color: '#7a1c1c', sorting: 'a' },
                    ],
                },
                getDocuments: async () => [
                    {
                        id: 'w1',
                        uuid: 'Compendium.night-assassins.armas-cacador.Item.w1',
                        type: 'weapon',
                        folder: { id: 'pf1' },
                        toObject: () => ({
                            _id: 'w1',
                            name: 'Katana',
                            type: 'weapon',
                            img: 'icons/svg/sword.svg',
                            folder: 'pf1',
                            system: { catalogId: 'katana', training: false },
                            flags: {},
                        }),
                    },
                ],
            },
        ],
    ]);

    globalThis.Folder = {
        create: async (data) => {
            const created = { id: genId('f'), ...data };
            folders.push(created);
            return created;
        },
    };
    globalThis.Macro = {
        createDocuments: async (list) => {
            for (const entry of list) macros.push(wrapDoc({ id: genId('mac'), ...entry }));
        },
        updateDocuments: async (list) => {
            for (const patch of list) {
                const target = macros.find((m) => m.id === patch._id);
                if (target) Object.assign(target, patch);
            }
        },
    };
    globalThis.Item = {
        createDocuments: async (list) => {
            for (const entry of list) items.push(wrapDoc({ id: genId('itm'), ...entry }));
        },
        updateDocuments: async (list) => {
            for (const patch of list) {
                const target = items.find((i) => i.id === patch._id);
                if (target) Object.assign(target, patch);
            }
        },
    };
    globalThis.ui = { notifications: { info: (msg) => notices.push(msg) } };
    globalThis.game = {
        user: { id: 'gm-1' },
        users: { activeGM: isActiveGM ? { id: 'gm-1' } : { id: 'gm-other' } },
        system: { version },
        packs,
        folders: {
            find: (fn) => folders.find(fn),
        },
        macros: { contents: macros },
        items: { contents: items },
        settings: {
            get: (ns, key) => settings.get(`${ns}.${key}`),
            set: async (ns, key, val) => settings.set(`${ns}.${key}`, val),
        },
    };
    return { folders, macros, items, settings, notices };
}

test('syncWorldCompendia importa macros e armas em pastas e é idempotente na mesma versão', async () => {
    const env = makeEnv({ version: '1.0.2', savedVersion: '' });
    const first = await syncWorldCompendia();
    assert.deepEqual(first, {
        macros: { created: 1, updated: 0 },
        weapons: { created: 1, updated: 0 },
        version: '1.0.2',
    });
    assert.equal(env.macros.length, 1);
    assert.equal(env.items.length, 1);
    assert.equal(env.folders.length, 3); // Macros root + Armas root + Corpo a Corpo subfolder
    assert.equal(env.settings.get(`night-assassins.${BOOTSTRAP_SETTING}`), '1.0.2');

    // Mesmo número de versão: pula sem duplicar nem regravar.
    const second = await syncWorldCompendia();
    assert.equal(second, null);

    // Nova versão: atualiza os documentos existentes sem duplicar.
    globalThis.game.system.version = '1.0.3';
    const third = await syncWorldCompendia();
    assert.deepEqual(third, {
        macros: { created: 0, updated: 1 },
        weapons: { created: 0, updated: 1 },
        version: '1.0.3',
    });
    assert.equal(env.macros.length, 1);
    assert.equal(env.items.length, 1);
});

test('syncWorldCompendia não roda fora do GM ativo', async () => {
    const env = makeEnv({ isActiveGM: false, version: '1.0.2', savedVersion: '' });
    const res = await syncWorldCompendia();
    assert.equal(res, null);
    assert.equal(env.macros.length, 0);
    assert.equal(env.items.length, 0);
});
