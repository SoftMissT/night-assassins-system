import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
    TABS,
    addActorToFaction,
    buildContext,
    clampPan,
    formHtml,
    zoomView,
    newRecord,
    normalizeList,
    paragraphs,
    removeFromFaction,
    removeRecord,
    upsertRecord,
    withNoteDraft,
    NEFILIM_ID,
    nefilimEntry,
    normalizeNefilim,
} from '../module/core/journal-data.mjs';
const mission = (id, extra = {}) => ({
    id,
    title: id,
    status: 'active',
    visible: true,
    ...extra,
});
test('abas na ordem do contrato', () => {
    assert.deepEqual(
        TABS.map((tab) => tab.id),
        ['missions', 'map', 'chronicle', 'lore', 'bestiary', 'personagem', 'notes', 'system']
    );
    assert.ok(TABS.every((tab) => tab.label && tab.icon));
});
test('normalização: entrada inválida, enums, limites e visibilidade', () => {
    assert.deepEqual(normalizeList('missions', 'lixo'), []);
    assert.deepEqual(
        normalizeList('pins', [
            null,
            3,
            'x',
            {
                title: 'sem id',
            },
        ]),
        []
    );
    const [m] = normalizeList('missions', [
        {
            id: 'm',
            status: 'zzz',
            progress: 250,
            visible: 'true',
        },
    ]);
    assert.equal(m.status, 'active');
    assert.equal(m.progress, 100);
    assert.equal(m.visible, false);
    assert.equal(m.title, '');
    const [p] = normalizeList('pins', [
        {
            id: 'p',
            x: -1,
            y: 'abc',
            kind: 'nave',
        },
    ]);
    assert.deepEqual([p.x, p.y, p.kind], [0, 0, 'pin']);
});
test('paragraphs separa linhas e descarta vazias', () => {
    assert.deepEqual(paragraphs(' a \r\n\r\n b\n'), ['a', 'b']);
    assert.deepEqual(paragraphs(undefined), []);
});
test('jogador não recebe registro invisível, nem pelo id lembrado', () => {
    const data = {
        missions: [
            mission('secreta', {
                visible: false,
            }),
            mission('aberta'),
        ],
        lore: [
            {
                id: 'oculto',
                title: 'o',
                visible: false,
            },
        ],
        pins: [
            {
                id: 'pin-oculto',
                x: 0.5,
                y: 0.5,
                visible: false,
            },
        ],
    };
    const state = {
        selected: {
            missions: 'secreta',
            lore: 'oculto',
            map: 'pin-oculto',
        },
    };
    const player = buildContext(data, state, {
        isGM: false,
    });
    assert.deepEqual(
        player.missions.active.map((m) => m.id),
        ['aberta']
    );
    assert.equal(player.missions.selected.id, 'aberta');
    assert.deepEqual(player.lore, {
        entries: [],
        selected: null,
    });
    assert.deepEqual(player.map.pins, []);
    assert.equal(player.map.selectedPin, null);
    const gm = buildContext(data, state, {
        isGM: true,
    });
    assert.equal(gm.missions.selected.id, 'secreta');
    assert.equal(gm.lore.selected.id, 'oculto');
    assert.equal(gm.map.selectedPin.id, 'pin-oculto');
});
test('missões separadas por status, com paragraphs vindo de notes', () => {
    const context = buildContext(
        {
            missions: [
                mission('a'),
                mission('b', {
                    status: 'done',
                }),
                mission('c', {
                    status: 'failed',
                    notes: '1\n2',
                }),
            ],
        },
        {
            selected: {
                missions: 'c',
            },
        },
        {
            isGM: false,
        }
    );
    assert.deepEqual(
        ['active', 'done', 'failed'].map((k) => context.missions[k].map((m) => m.id)),
        [['a'], ['b'], ['c']]
    );
    assert.deepEqual(context.missions.selected.paragraphs, ['1', '2']);
});
test('mapa: filtro por tipo, posição em % e pin selecionado só se listado', () => {
    const data = {
        mapImage: 'mapa.webp',
        pins: [
            {
                id: 'l',
                kind: 'local',
                x: 0.25,
                y: 1,
                note: 'n',
                visible: true,
            },
            {
                id: 'e',
                kind: 'exploration',
                x: 0,
                y: 0,
                visible: true,
            },
        ],
    };
    const all = buildContext(
        data,
        {},
        {
            isGM: false,
        }
    );
    assert.equal(all.map.image, 'mapa.webp');
    assert.equal(all.map.filter, 'all');
    assert.equal(all.map.selectedPin, null);
    assert.deepEqual([all.map.pins[0].left, all.map.pins[0].top], ['25%', '100%']);
    const filtered = buildContext(
        data,
        {
            filter: 'exploration',
            selected: {
                map: 'l',
            },
        },
        {
            isGM: false,
        }
    );
    assert.deepEqual(
        filtered.map.pins.map((p) => p.id),
        ['e']
    );
    assert.equal(filtered.map.selectedPin, null);
});
test('contexto: chaves do contrato, aba ativa, anotações recentes primeiro e sistema', () => {
    const notes = [
        {
            id: 'velha',
            title: 'v',
            updated: '2026-01-01T00:00:00.000Z',
        },
        {
            id: 'nova',
            title: 'n',
            text: 'x',
            updated: '2026-02-01T00:00:00.000Z',
        },
    ];
    const context = buildContext(
        {
            notes,
        },
        {
            tab: 'notes',
        },
        {
            isGM: false,
            userName: 'Ana',
        }
    );
    assert.deepEqual(Object.keys(context).sort(), [
        'activeTab',
        'bestiary',
        'chronicle',
        'isGM',
        'lore',
        'map',
        'missions',
        'notes',
        'personagem',
        'system',
        'tabs',
        'userName',
    ]);
    assert.equal(context.userName, 'Ana');
    assert.equal(context.activeTab, 'notes');
    assert.deepEqual(
        context.tabs.filter((t) => t.active).map((t) => t.id),
        ['notes']
    );
    assert.deepEqual(
        context.notes.entries.map((n) => n.id),
        ['nova', 'velha']
    );
    assert.equal(context.notes.selected.id, 'nova');
    assert.equal(context.system.showErrorLog, false);
    assert.ok(context.system.shortcuts.some((s) => s.key === 'J'));
    assert.equal(
        buildContext(
            {},
            {
                tab: 'nada',
            },
            {
                isGM: true,
            }
        ).activeTab,
        'missions'
    );
    assert.equal(
        buildContext(
            {},
            {},
            {
                isGM: true,
            }
        ).system.showErrorLog,
        true
    );
});
test('upsert e remove não mutam a lista; newRecord aplica o padrão', () => {
    const list = [mission('a')];
    const added = upsertRecord(list, mission('b'));
    const changed = upsertRecord(
        added,
        mission('a', {
            title: 'novo',
        })
    );
    assert.deepEqual(
        changed.map((m) => m.title),
        ['novo', 'b']
    );
    assert.deepEqual(
        removeRecord(changed, 'a').map((m) => m.id),
        ['b']
    );
    assert.equal(list.length, 1);
    assert.equal(list[0].title, 'a');
    assert.equal(newRecord('missions', 'z').visible, false);
    assert.equal(newRecord('missions', 'z').id, 'z');
});
test('formulário escapa os valores e marca seleção', () => {
    // status não vai mais no formulário da missão: sai pelo Fechamento (closeMission), não por edição
    const html = formHtml('missions', {
        title: '"><img src=x>',
        notes: '</textarea>',
        officialClass: 'B',
        visible: true,
    });
    assert.ok(!html.includes('<img'));
    assert.equal(html.split('</textarea>').length - 1, html.split('<textarea').length - 1);
    assert.match(html, /value="B" selected/);
    assert.ok(!html.includes('name="status"'));
    assert.match(html, /name="visible" checked/);
    assert.ok(!formHtml('notes', {}).includes('name="visible"'));
});
test('mapa: zoom mantém o ponto sob o cursor e o arraste não abre buraco', () => {
    const view = zoomView(
        {
            z: 1,
            x: 0,
            y: 0,
        },
        2,
        100,
        50
    );
    assert.deepEqual(view, {
        z: 2,
        x: -100,
        y: -50,
    });
    assert.equal(zoomView(view, 100, 0, 0).z, 4);
    assert.equal(zoomView(view, 0.01, 0, 0).z, 1);
    assert.ok(clampPan(50, 800, 400, 0) === 0);
    assert.equal(clampPan(-900, 800, 400, 0), -400);
    assert.equal(clampPan(-100, 800, 400, 0), -100);
    assert.equal(clampPan(30, 200, 400, 0), 100);
});
// --- Foundry glue (fakes: não prova o runtime do Foundry) ---
/** Estado compartilhado pelos fakes: avisos, cartões de chat, documentos por uuid e atores do mundo. */
const notices = [];
const posted = [];
const docs = new Map();
const actorsStore = (() => {
    const actors = new Map();
    return {
        put(actor) {
            actors.set(actor.id, actor);
            return actor;
        },
        get: (id) => actors.get(id),
        filter: (fn) => [...actors.values()].filter(fn),
        map: (fn) => [...actors.values()].map(fn),
        clear() {
            actors.clear();
        },
    };
})();
const fakeActor = (id, name, extra = {}) =>
    actorsStore.put({
        id,
        name,
        type: 'slayer',
        hasPlayerOwner: true,
        system: {
            honorCoins: 0,
        },
        created: [],
        async update(patch) {
            this.system.honorCoins = patch['system.honorCoins'];
        },
        async createEmbeddedDocuments(type, list) {
            this.created.push(...list);
        },
        ...extra,
    });
const resetFakes = () => {
    actorsStore.clear();
    notices.length = 0;
    posted.length = 0;
    docs.clear();
};
const pergaminho = () => ({
    documentName: 'Item',
    uuid: 'Item.pergaminho',
    name: 'Pergaminho',
    img: '',
    toObject: () => ({
        _id: 'x',
        name: 'Pergaminho',
        type: 'gear',
        system: {
            quantity: 1,
        },
    }),
});
const assaltoB = () => ({
    id: 'm1',
    title: 'Assalto',
    status: 'active',
    visible: true,
    officialClass: 'B',
    reward: {
        items: [
            {
                uuid: 'Item.pergaminho',
                name: 'Pergaminho',
                img: '',
                qty: 1,
            },
        ],
    },
});
let glueCount = 0;
/** Cada chamada importa uma cópia nova do módulo: a DialogV2, o ApplicationV2 e o hud ficam ligados às fakes desta chamada. */
async function glue() {
    const world = new Map();
    const registered = {
        settings: {},
        keys: {},
        hooks: {},
        listeners: [],
        emitted: [],
    };
    const answers = [];
    const confirms = [];
    const confirmAnswers = []; // respostas dos avisos (sim por padrão)
    class FakeApp {
        rendered = false;
        async _onFirstRender() {}
        async _onRender() {}
        renders = 0;
        async render() {
            this.rendered = true;
            this.renders += 1;
            return this;
        }
        async close() {
            this.rendered = false;
            return this;
        }
    }
    globalThis.foundry = {
        applications: {
            api: {
                ApplicationV2: FakeApp,
                HandlebarsApplicationMixin: (Base) => Base,
                DialogV2: {
                    input: async () => answers.shift()(),
                    wait: async () => answers.shift()(),
                    confirm: async (opts) => {
                        confirms.push(opts.content);
                        return confirmAnswers.length ? confirmAnswers.shift() : true;
                    },
                },
            },
            ux: {
                TextEditor: {
                    getDragEventData: (event) => event.dragData ?? null,
                },
            },
        },
        utils: {
            randomID: () => 'novo-id',
        },
    };
    globalThis.CONST = {
        KEYBINDING_PRECEDENCE: {
            PRIORITY: 0,
        },
    };
    globalThis.Hooks = {
        once: (name, fn) => {
            registered.hooks[name] = fn;
        },
        on: () => {},
    };
    globalThis.game = {
        user: {
            isGM: true,
            name: 'Mestre',
            getFlag: () => undefined,
            setFlag: async (...args) => {
                registered.flag = args;
            },
        },
        keybindings: {
            register: (ns, key, config) => {
                registered.keys[key] = config;
            },
        },
        settings: {
            register: (ns, key, config) => {
                registered.settings[key] = config;
                world.set(key, config.default);
            },
            get: (ns, key) => world.get(key),
            set: async (ns, key, value) => {
                world.set(key, value);
            },
        },
        socket: {
            on: (channel, fn) => registered.listeners.push([channel, fn]),
            emit: (channel, payload) => registered.emitted.push([channel, payload]),
        },
        actors: actorsStore,
    };
    globalThis.ui = {
        notifications: {
            warn: (m) => notices.push(['warn', m]),
            error: (m) => notices.push(['error', m]),
        },
    };
    globalThis.ChatMessage = {
        create: async (data) => {
            posted.push(data);
        },
    };
    globalThis.fromUuid = async (uuid) => docs.get(uuid) ?? null;
    const module = await import(`../module/apps/journal-hud.mjs?glue=${++glueCount}`);
    module.registerJournalHud();
    registered.hooks.ready();
    return {
        module,
        registered,
        world,
        answers,
        confirms,
        confirmAnswers,
    };
}
test('glue: settings de mundo, teclas, socket, permissões e releitura após o diálogo', async () => {
    resetFakes();
    const { module, registered, world, answers } = await glue();
    assert.deepEqual(Object.keys(registered.settings).sort(), [
        'journal.bestiary',
        'journal.chronicle',
        'journal.connections',
        'journal.factions',
        'journal.lore',
        'journal.mapImage',
        'journal.missions',
        'journal.nefilim.released',
        'journal.pins',
    ]);
    assert.ok(
        Object.values(registered.settings).every((s) => s.scope === 'world' && s.config === false)
    );
    assert.equal(registered.keys.openJournal.editable[0].key, 'KeyJ');
    assert.equal(registered.keys.closeJournal.uneditable[0].key, 'Escape');
    assert.equal(registered.listeners[0][0], 'system.night-assassins');
    // Esc só consome com o diário aberto
    assert.equal(registered.keys.closeJournal.onDown(), false);
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    assert.equal(hud.rendered, true);
    // socket: ignora tipos de outros, re-renderiza no journal-refresh
    const [, listener] = registered.listeners[0];
    const before = hud.renders;
    listener({
        type: 'error-log',
    });
    assert.equal(hud.renders, before);
    listener({
        type: 'journal-refresh',
    });
    assert.equal(hud.renders, before + 1);
    // outro Mestre grava enquanto o diálogo está aberto: nada se perde
    const { actions } = module.JournalHud.DEFAULT_OPTIONS;
    answers.push(() => {
        world.set('journal.lore', [
            {
                id: 'alheio',
                title: 'alheio',
            },
        ]);
        assert.equal(registered.keys.closeJournal.onDown(), false, 'Esc pertence ao diálogo');
        return {
            title: 'meu',
            visible: true,
        };
    });
    await actions.create.call(
        hud,
        {},
        {
            dataset: {
                kind: 'lore',
            },
        }
    );
    assert.deepEqual(
        world.get('journal.lore').map((e) => e.id),
        ['alheio', 'novo-id']
    );
    assert.deepEqual(registered.emitted.at(-1), [
        'system.night-assassins',
        {
            type: 'journal-refresh',
        },
    ]);
    // Alt+clique cria o pin na posição relativa; sem Alt não abre diálogo
    const box = {
        dataset: {},
        getBoundingClientRect: () => ({
            left: 10,
            top: 20,
            width: 200,
            height: 100,
        }),
    };
    await actions.addPin.call(
        hud,
        {
            altKey: false,
        },
        box
    );
    answers.push(() => ({
        label: 'vila',
        kind: 'local',
        visible: true,
    }));
    await actions.addPin.call(
        hud,
        {
            altKey: true,
            clientX: 60,
            clientY: 45,
        },
        box
    );
    assert.deepEqual(
        [world.get('journal.pins')[0].x, world.get('journal.pins')[0].y],
        [0.25, 0.25]
    );
    // jogador não escreve setting, mas escreve a própria anotação
    game.user.isGM = false;
    await actions.delete.call(
        hud,
        {},
        {
            dataset: {
                kind: 'lore',
                id: 'alheio',
            },
        }
    );
    assert.equal(world.get('journal.lore').length, 2);
    const emitted = registered.emitted.length;
    const pending = answers.length;
    await actions.noteCreate.call(
        hud,
        {},
        {
            dataset: {},
        }
    );
    assert.equal(answers.length, pending, 'nova anotação não abre diálogo');
    assert.equal(registered.flag[0], 'night-assassins');
    assert.equal(registered.flag[1], 'journalNotes');
    assert.equal(registered.flag[2][0].title, '');
    assert.equal(hud.selected.notes, registered.flag[2][0].id);
    assert.equal(hud.focusNote, 'noteTitle');
    assert.ok(registered.flag[2][0].updated);
    assert.equal(registered.emitted.length, emitted);
    assert.equal(registered.keys.closeJournal.onDown(), true);
    assert.equal(hud.rendered, false);
});
test('glue: overlay de tela cheia abaixo dos diálogos; arraste não vira clique', async () => {
    resetFakes();
    const { module } = await glue();
    const { window: frame, position } = module.JournalHud.DEFAULT_OPTIONS;
    assert.deepEqual(frame, {
        frame: false,
        positioned: false,
    });
    assert.equal(position, undefined);
    Object.getPrototypeOf(module.JournalHud)._maxZ = 137;
    const listeners = {};
    const surface = {
        style: {},
        querySelector: (selector) =>
            selector === '.naj-map-img'
                ? {
                      complete: true,
                      getAttribute: () => 'mapa.webp',
                  }
                : null,
        getBoundingClientRect: () => {
            const [, x = 0, y = 0, z = 1] =
                /translate\((.+)px, (.+)px\) scale\((.+)\)/.exec(surface.style.transform) ?? [];
            return {
                left: Number(x),
                top: Number(y),
                width: 400 * z,
                height: 300 * z,
            };
        },
    };
    const viewport = {
        style: {},
        getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 400,
            height: 300,
        }),
        addEventListener: (type, fn) => {
            listeners[type] = fn;
        },
        setPointerCapture: () => {},
    };
    const hud = new module.JournalHud();
    surface.parentElement = viewport;
    hud.element = {
        style: {},
        addEventListener: () => {},
        querySelector: (selector) => (selector === '.naj-map-surface' ? surface : null),
    };
    await hud._onFirstRender({}, {});
    assert.deepEqual(
        [hud.element.style.width, hud.element.style.height, hud.element.style.zIndex],
        ['100vw', '100vh', '137']
    );
    await hud._onRender({}, {});
    listeners.wheel({
        preventDefault() {},
        deltaY: -1,
        clientX: 200,
        clientY: 150,
    });
    assert.equal(hud.mapView.z, 1.15);
    let stopped = 0;
    const click = () =>
        listeners.click({
            stopPropagation: () => {
                stopped += 1;
            },
            preventDefault() {},
        });
    listeners.pointerdown({
        button: 0,
        pointerId: 1,
        clientX: 0,
        clientY: 0,
    });
    listeners.pointerup({});
    click();
    assert.equal(stopped, 0);
    listeners.pointerdown({
        button: 0,
        pointerId: 1,
        clientX: 100,
        clientY: 100,
    });
    listeners.pointermove({
        pointerId: 1,
        buttons: 1,
        clientX: 110,
        clientY: 100,
    });
    listeners.pointerup({});
    click();
    assert.equal(stopped, 1);
    assert.equal(Math.round(hud.mapView.x), -20);
});
test('Fechamento: paga uma vez, grava o payout antes de creditar e não repete no segundo clique', async () => {
    resetFakes();
    const { module, registered, world, answers } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const ana = fakeActor('a1', 'Ana', {
        system: {
            honorCoins: 5,
        },
    });
    const bia = fakeActor('a2', 'Bia', {
        system: {
            honorCoins: 0,
        },
    });
    docs.set('Item.pergaminho', pergaminho());
    world.set('journal.missions', [assaltoB()]);
    const { closeMission } = module.JournalHud.DEFAULT_OPTIONS.actions;
    const target = {
        dataset: {
            id: 'm1',
            status: 'done',
            kind: 'missions',
        },
    };
    // Classe B sem prova, sem civis e sem penalidade: 50 por Caçador (Guia §5, base B)
    answers.push(() => ({
        officialClass: 'B',
        survivor_a1: 'on',
        survivor_a2: 'on',
    }));
    await closeMission.call(hud, {}, target);
    const [m] = world.get('journal.missions');
    assert.equal(m.status, 'done');
    assert.equal(m.payout.perSurvivor, 50);
    assert.equal(ana.system.honorCoins, 55);
    assert.equal(bia.system.honorCoins, 50);
    assert.deepEqual(
        ana.created.map((i) => i.name),
        ['Pergaminho']
    );
    assert.equal(posted.length, 1);
    assert.match(posted[0].content, /Fechamento de Missão/);
    assert.equal(hud.stampId, 'm1');
    // segundo clique: o Fechamento só mostra o que já foi pago
    answers.push(() => undefined);
    await closeMission.call(hud, {}, target);
    assert.equal(ana.system.honorCoins, 55);
    assert.equal(bia.system.honorCoins, 50);
    assert.equal(posted.length, 1);
});
test('Fechamento: se outro Mestre pagou enquanto o diálogo estava aberto, não paga de novo', async () => {
    resetFakes();
    const { module, registered, world, answers } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const ana = fakeActor('a1', 'Ana');
    docs.set('Item.pergaminho', pergaminho());
    world.set('journal.missions', [assaltoB()]);
    answers.push(() => {
        world.set('journal.missions', [
            {
                ...assaltoB(),
                status: 'done',
                payout: {
                    paidAt: '2026-12-24T10:00:00.000Z',
                    status: 'done',
                    perSurvivor: 50,
                    breakdown: [],
                    survivors: [
                        {
                            actorId: 'a1',
                            name: 'Ana',
                            coins: 50,
                            items: [],
                        },
                    ],
                    dead: [],
                    deadNames: [],
                },
            },
        ]);
        return {
            officialClass: 'B',
            survivor_a1: 'on',
        };
    });
    await module.JournalHud.DEFAULT_OPTIONS.actions.closeMission.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
                status: 'done',
                kind: 'missions',
            },
        }
    );
    assert.equal(ana.system.honorCoins, 0);
    assert.equal(posted.length, 0);
    assert.ok(notices.some(([kind, msg]) => kind === 'warn' && /já foi paga/.test(msg)));
});
test('Fechamento: sem sobrevivente pede confirmação; sim registra a situação com zero e sem crédito', async () => {
    resetFakes();
    const { module, registered, world, answers, confirms, confirmAnswers } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const ana = fakeActor('a1', 'Ana');
    world.set('journal.missions', [assaltoB()]);
    answers.push(() => ({
        officialClass: 'B',
    }));
    confirmAnswers.push(true);
    await module.JournalHud.DEFAULT_OPTIONS.actions.closeMission.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
                status: 'failed',
                kind: 'missions',
            },
        }
    );
    assert.match(confirms.at(-1), /sem pagar/);
    const [m] = world.get('journal.missions');
    assert.equal(m.status, 'failed');
    assert.equal(m.payout.perSurvivor, 0);
    assert.equal(ana.system.honorCoins, 0);
    assert.equal(posted.length, 1);
});
test('Fechamento: sem sobrevivente e cancelado no aviso não grava nada', async () => {
    resetFakes();
    const { module, registered, world, answers, confirmAnswers } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    fakeActor('a1', 'Ana');
    world.set('journal.missions', [assaltoB()]);
    answers.push(() => ({
        officialClass: 'B',
    }));
    confirmAnswers.push(false);
    await module.JournalHud.DEFAULT_OPTIONS.actions.closeMission.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
                status: 'done',
                kind: 'missions',
            },
        }
    );
    assert.equal(world.get('journal.missions')[0].payout, undefined);
    assert.equal(world.get('journal.missions')[0].status, 'active');
    assert.equal(posted.length, 0);
});
test('missão já paga: concluir de novo corrige a situação, avisa o socket e não credita', async () => {
    resetFakes();
    const { module, registered, world, answers } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const ana = fakeActor('a1', 'Ana', {
        system: {
            honorCoins: 50,
        },
    });
    const payout = {
        paidAt: '2026-12-24T10:00:00.000Z',
        status: 'done',
        perSurvivor: 50,
        breakdown: [],
        survivors: [
            {
                actorId: 'a1',
                name: 'Ana',
                coins: 50,
                items: [],
            },
        ],
        dead: [],
        deadNames: [],
    };
    world.set('journal.missions', [
        {
            ...assaltoB(),
            status: 'active',
            payout,
        },
    ]);
    answers.push(() => undefined);
    await module.JournalHud.DEFAULT_OPTIONS.actions.closeMission.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
                status: 'done',
                kind: 'missions',
            },
        }
    );
    assert.equal(world.get('journal.missions')[0].status, 'done');
    assert.equal(ana.system.honorCoins, 50);
    assert.equal(posted.length, 0);
    assert.equal(hud.stampId, 'm1');
    assert.deepEqual(registered.emitted.at(-1), [
        'system.night-assassins',
        {
            type: 'journal-refresh',
            stamp: 'm1',
        },
    ]);
});
test('pagamento: item que sumiu do mundo não credita o Caçador e o aviso diz o que faltou', async () => {
    resetFakes();
    const { module, registered, world, answers } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const ana = fakeActor('a1', 'Ana');
    world.set('journal.missions', [
        {
            ...assaltoB(),
            reward: {
                items: [
                    {
                        uuid: 'Item.sumiu',
                        name: 'Pergaminho',
                        img: '',
                        qty: 1,
                    },
                ],
            },
        },
    ]);
    answers.push(() => ({
        officialClass: 'B',
        survivor_a1: 'on',
    }));
    await module.JournalHud.DEFAULT_OPTIONS.actions.closeMission.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
                status: 'done',
                kind: 'missions',
            },
        }
    );
    assert.equal(ana.system.honorCoins, 0);
    assert.deepEqual(ana.created, []);
    assert.ok(
        notices.some(
            ([kind, msg]) => kind === 'error' && /Ana/.test(msg) && /não existe mais/.test(msg)
        )
    );
});
test('arraste: Item vira recompensa da missão, Actor liga o dossiê; jogador e missão paga não gravam', async () => {
    resetFakes();
    const { module, registered, world } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    docs.set('Item.pergaminho', pergaminho());
    docs.set('Actor.oni', {
        documentName: 'Actor',
        uuid: 'Actor.oni',
        name: 'Oni',
    });
    world.set('journal.missions', [
        mission('m1', {
            reward: {
                items: [],
            },
        }),
    ]);
    world.set('journal.bestiary', [
        {
            id: 'd1',
            title: 'Oni',
            visible: true,
        },
    ]);
    const listeners = {};
    hud.element = {
        style: {},
        addEventListener: (type, fn) => {
            listeners[type] = fn;
        },
        querySelector: () => null,
    };
    await hud._onFirstRender({}, {});
    const drop = (dataset, dragData) =>
        listeners.drop({
            target: {
                closest: (sel) =>
                    sel === '[data-drop-zone]'
                        ? {
                              dataset: {
                                  ...dataset,
                              },
                          }
                        : null,
            },
            dragData,
            preventDefault() {},
        });
    await drop(
        {
            dropZone: 'items',
            id: 'm1',
        },
        {
            type: 'Item',
            uuid: 'Item.pergaminho',
        }
    );
    assert.deepEqual(
        world.get('journal.missions')[0].reward.items.map((i) => i.uuid),
        ['Item.pergaminho']
    );
    await drop(
        {
            dropZone: 'actor',
            id: 'd1',
        },
        {
            type: 'Actor',
            uuid: 'Actor.oni',
        }
    );
    assert.equal(world.get('journal.bestiary')[0].actorUuid, 'Actor.oni');
    // missão já paga: o item não entra, e o aviso diz por quê
    world.set('journal.missions', [
        {
            ...assaltoB(),
            reward: {
                items: [],
            },
            payout: {
                paidAt: 'x',
                status: 'done',
                perSurvivor: 0,
                breakdown: [],
                survivors: [],
                dead: [],
                deadNames: [],
            },
        },
    ]);
    await drop(
        {
            dropZone: 'items',
            id: 'm1',
        },
        {
            type: 'Item',
            uuid: 'Item.pergaminho',
        }
    );
    assert.deepEqual(world.get('journal.missions')[0].reward.items, []);
    assert.ok(notices.some(([kind, msg]) => kind === 'warn' && /já foi paga/.test(msg)));
    // jogador não grava nada, mesmo que solte
    game.user.isGM = false;
    world.set('journal.bestiary', [
        {
            id: 'd1',
            title: 'Oni',
            visible: true,
            actorUuid: '',
        },
    ]);
    await drop(
        {
            dropZone: 'actor',
            id: 'd1',
        },
        {
            type: 'Actor',
            uuid: 'Actor.oni',
        }
    );
    game.user.isGM = true;
    assert.equal(world.get('journal.bestiary')[0].actorUuid, '');
});
test('escolher item e ficha: o seletor grava o mesmo que o arraste', async () => {
    resetFakes();
    const { module, registered, world, answers } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const { actions } = module.JournalHud.DEFAULT_OPTIONS;
    docs.set('Item.pergaminho', pergaminho());
    docs.set('Actor.oni', {
        documentName: 'Actor',
        uuid: 'Actor.oni',
        name: 'Oni',
    });
    fakeActor('oni', 'Oni', {
        uuid: 'Actor.oni',
        type: 'npc',
    });
    game.items = [
        {
            uuid: 'Item.pergaminho',
            name: 'Pergaminho',
            img: '',
        },
    ];
    world.set('journal.missions', [
        mission('m1', {
            reward: {
                items: [],
            },
        }),
    ]);
    world.set('journal.bestiary', [
        {
            id: 'd1',
            title: 'Oni',
            visible: true,
        },
    ]);
    answers.push(() => ({
        uuid: 'Item.pergaminho',
    }));
    await actions.addRewardItem.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
            },
        }
    );
    assert.deepEqual(
        world.get('journal.missions')[0].reward.items.map((i) => i.uuid),
        ['Item.pergaminho']
    );
    answers.push(() => ({
        uuid: 'Actor.oni',
    }));
    await actions.linkActor.call(
        hud,
        {},
        {
            dataset: {
                id: 'd1',
            },
        }
    );
    assert.equal(world.get('journal.bestiary')[0].actorUuid, 'Actor.oni');
    game.items = undefined;
});
test('carimbo no socket: o aviso leva o id da missão e a tela marca antes de redesenhar', async () => {
    resetFakes();
    const { module, registered } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const [, listener] = registered.listeners[0];
    listener({
        type: 'journal-refresh',
        stamp: 'm9',
    });
    assert.equal(hud.stampId, 'm9');
    listener({
        type: 'journal-refresh',
    });
    assert.equal(hud.stampId, 'm9', 'um aviso sem carimbo não limpa o que já foi marcado');
});
test('sem Caçador cadastrado: só a situação muda, sem payout, com a recompensa intacta', async () => {
    resetFakes();
    const { module, registered, world, confirmAnswers, confirms } = await glue();
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    world.set('journal.missions', [
        {
            ...assaltoB(),
            reward: {
                items: [],
                text: 'Pagamento combinado',
                proof: 'clear',
            },
        },
    ]);
    confirmAnswers.push(true);
    await module.JournalHud.DEFAULT_OPTIONS.actions.closeMission.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
                status: 'failed',
                kind: 'missions',
            },
        }
    );
    assert.match(confirms.at(-1), /sem pagar/);
    const [m] = world.get('journal.missions');
    assert.equal(m.status, 'failed');
    assert.ok(!m.payout, 'sem payout: a missão continua pagável quando houver Caçadores');
    assert.equal(m.officialClass, 'B');
    assert.equal(m.reward.text, 'Pagamento combinado');
    assert.equal(m.reward.proof, 'clear');
    assert.equal(posted.length, 0);
    assert.equal(hud.stampId, 'm1');
});
test('links da missão: só http e https entram; javascript: é recusado com aviso', async () => {
    resetFakes();
    const { module, registered, world, answers } = await glue();
    world.set('journal.missions', [mission('m1')]);
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const { addLink } = module.JournalHud.DEFAULT_OPTIONS.actions;
    answers.push(() => ({
        label: 'Mal',
        url: 'javascript:alert(1)',
    }));
    await addLink.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
            },
        }
    );
    assert.equal(world.get('journal.missions')[0].links?.length ?? 0, 0);
    assert.ok(notices.some(([kind]) => kind === 'warn'));
    answers.push(() => ({
        label: 'Wiki',
        url: 'https://example.com/ficha',
    }));
    await addLink.call(
        hud,
        {},
        {
            dataset: {
                id: 'm1',
            },
        }
    );
    assert.deepEqual(
        world.get('journal.missions')[0].links.map((l) => ({
            label: l.label,
            url: l.url,
        })),
        [
            {
                label: 'Wiki',
                url: 'https://example.com/ficha',
            },
        ]
    );
});
test('facções: semeadas só com lista vazia, e reabrir não muda nada', async () => {
    resetFakes();
    const { registered, world } = await glue();
    registered.keys.openJournal.onDown(); // abre e semeia
    assert.deepEqual(
        world.get('journal.factions').map((f) => f.id),
        ['corpo-exterminadores', 'onis', 'luas-inferiores', 'luas-superiores', 'civis']
    );
    const before = JSON.stringify(world.get('journal.factions'));
    registered.keys.openJournal.onDown(); // fecha
    registered.keys.openJournal.onDown(); // reabre
    assert.equal(JSON.stringify(world.get('journal.factions')), before);
});
test('facções: apagar reatribui os dossiês para Sem facção, não apaga nenhum e informa a contagem', async () => {
    resetFakes();
    const { module, world, confirms } = await glue();
    world.set('journal.factions', [
        {
            id: 'f1',
            name: 'Clã',
            visible: true,
            order: 0,
        },
    ]);
    world.set('journal.bestiary', [
        {
            id: 'd1',
            title: 'Um',
            factionId: 'f1',
            visible: true,
        },
        {
            id: 'd2',
            title: 'Dois',
            factionId: 'f1',
            visible: true,
        },
    ]);
    const hud = new module.JournalHud();
    await module.JournalHud.DEFAULT_OPTIONS.actions.factionDelete.call(
        hud,
        {},
        {
            dataset: {
                id: 'f1',
            },
        }
    );
    assert.match(confirms.at(-1), /2 dossiês vão/);
    assert.deepEqual(world.get('journal.factions'), []);
    assert.deepEqual(
        world.get('journal.bestiary').map((d) => [d.id, d.factionId]),
        [
            ['d1', ''],
            ['d2', ''],
        ]
    );
});
test('facção oculta: o jogador não vê o grupo, os dossiês dele nem a contagem', async () => {
    resetFakes();
    const { module, world } = await glue();
    world.set('journal.factions', [
        {
            id: 'aberta',
            name: 'Civis',
            visible: true,
            order: 0,
        },
        {
            id: 'oculta',
            name: 'Segredo',
            visible: false,
            order: 1,
        },
    ]);
    world.set('journal.bestiary', [
        {
            id: 'd1',
            title: 'Visível',
            factionId: 'aberta',
            visible: true,
        },
        {
            id: 'd2',
            title: 'Secreto',
            factionId: 'oculta',
            visible: true,
        },
    ]);
    const hud = new module.JournalHud();
    game.user.isGM = false;
    const player = hud.contextFor();
    assert.deepEqual(
        player.bestiary.groups.map((g) => g.name),
        ['Civis']
    );
    assert.deepEqual(
        player.bestiary.groups[0].entries.map((e) => e.id),
        ['d1']
    );
    assert.deepEqual(
        player.bestiary.entries.map((e) => e.id),
        ['d1']
    );
    game.user.isGM = true;
    const gm = hud.contextFor();
    // o Mestre vê também o grupo virtual Sem facção (vazio aqui); o jogador não vê grupo vazio
    assert.deepEqual(
        gm.bestiary.groups.map((g) => [g.name, g.count]),
        [
            ['Civis', 1],
            ['Segredo', 1],
            ['Sem facção', 0],
        ]
    );
    assert.deepEqual(
        player.bestiary.groups.map((g) => g.name),
        ['Civis']
    );
});
test('facções: pôr Actor cria dossiê oculto ligado; repetir só muda a facção; tirar preserva o dossiê', () => {
    const actor = {
        uuid: 'Actor.tanjiro',
        name: 'Tanjiro',
        img: 'tanjiro.webp',
    };
    const first = addActorToFaction([], 'corpo', actor, 'd1');
    assert.equal(first.created, true);
    assert.deepEqual(
        first.bestiary.map((d) => [d.id, d.title, d.factionId, d.actorUuid, d.image, d.visible]),
        [['d1', 'Tanjiro', 'corpo', 'Actor.tanjiro', 'tanjiro.webp', false]]
    );
    const again = addActorToFaction(first.bestiary, 'civis', actor, 'd2');
    assert.equal(again.created, false);
    assert.equal(again.id, 'd1');
    assert.deepEqual(
        again.bestiary.map((d) => [d.id, d.factionId]),
        [['d1', 'civis']]
    );
    const out = removeFromFaction(again.bestiary, 'd1');
    assert.deepEqual(
        out.map((d) => [d.id, d.factionId, d.actorUuid]),
        [['d1', '', 'Actor.tanjiro']]
    );
    assert.equal(
        addActorToFaction(
            [],
            'corpo',
            {
                uuid: 'javascript:x',
            },
            'd3'
        ).id,
        null
    );
});
test('anotação: o rascunho cobre o gravado só na anotação aberta', () => {
    const notes = [
        {
            id: 'a',
            title: 'velho',
            text: 'v',
        },
        {
            id: 'b',
            title: 'outro',
            text: 'o',
        },
    ];
    assert.equal(withNoteDraft(notes, null), notes);
    assert.deepEqual(
        withNoteDraft(notes, {
            id: 'a',
            title: 'novo',
            text: 'digitando',
        }).map((n) => [n.title, n.text]),
        [
            ['novo', 'digitando'],
            ['outro', 'o'],
        ]
    );
});
/** Editor de anotação falso: o mínimo de DOM que o diário lê (data-note-id e os dois campos). */
function noteEditor(id, title, text) {
    const fields = {
        noteTitle: {
            name: 'noteTitle',
            value: title,
        },
        noteText: {
            name: 'noteText',
            value: text,
        },
    };
    const editor = {
        dataset: {
            noteId: id,
        },
        querySelector: (sel) => fields[/name="(\w+)"/.exec(sel)?.[1]] ?? null,
    };
    return {
        fields,
        editor,
    };
}
test('anotação: jogador digita na página, o refresh do socket não apaga e sair do campo grava sem socket', async () => {
    resetFakes();
    const { module, registered } = await glue();
    let stored = [
        {
            id: 'n1',
            title: 'Pista',
            text: 'antes',
            updated: '2026-01-01',
        },
    ];
    game.user.isGM = false;
    game.user.getFlag = () => stored;
    game.user.setFlag = async (scope, key, value) => {
        registered.flag = [scope, key, value];
        stored = value;
    };
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    const { fields, editor } = noteEditor('n1', 'Pista', 'antes');
    const listeners = {};
    hud.element = {
        style: {},
        addEventListener: (type, fn) => {
            listeners[type] = fn;
        },
        querySelector: (sel) => (sel === '[data-note-id]' ? editor : null),
        querySelectorAll: () => [],
    };
    await hud._onFirstRender({}, {});
    fields.noteText.value = 'antes e depois';
    listeners.input({
        target: fields.noteText,
    });
    assert.deepEqual(hud.noteDraft, {
        id: 'n1',
        title: 'Pista',
        text: 'antes e depois',
        folder: '',
    });
    // GM grava algo no mundo: o socket redesenha, e o contexto mostra o rascunho, não o gravado
    const [, socket] = registered.listeners[0];
    socket({
        type: 'journal-refresh',
    });
    assert.equal(hud.contextFor().notes.selected.text, 'antes e depois');
    const emitted = registered.emitted.length;
    const renders = hud.renders;
    await listeners.change({
        target: fields.noteText,
    });
    assert.equal(stored[0].text, 'antes e depois');
    assert.equal(hud.noteDraft, null);
    assert.equal(registered.emitted.length, emitted, 'anotação não avisa o socket');
    assert.equal(hud.renders, renders, 'sair do campo não redesenha');
    // fechar com rascunho pendente grava antes de fechar
    fields.noteTitle.value = 'Pista nova';
    listeners.input({
        target: fields.noteTitle,
    });
    await hud.close();
    assert.equal(stored[0].title, 'Pista nova');
    game.user.isGM = true;
    game.user.getFlag = () => undefined;
});
test('facções: o Mestre põe Actor por seletor e por arraste (também em Sem facção); jogador não grava', async () => {
    resetFakes();
    const { module, world, answers } = await glue();
    const { actions } = module.JournalHud.DEFAULT_OPTIONS;
    world.set('journal.factions', [
        {
            id: 'f1',
            name: 'Clã',
            visible: true,
            order: 0,
        },
    ]);
    world.set('journal.bestiary', []);
    const hud = new module.JournalHud();
    const listeners = {};
    hud.element = {
        style: {},
        addEventListener: (type, fn) => {
            listeners[type] = fn;
        },
        querySelector: () => null,
    };
    await hud._onFirstRender({}, {});
    docs.set('Actor.a', {
        documentName: 'Actor',
        uuid: 'Actor.a',
        name: 'Aoi',
        img: '',
    });
    docs.set('Actor.b', {
        documentName: 'Actor',
        uuid: 'Actor.b',
        name: 'Bento',
        img: '',
    });
    fakeActor('a', 'Aoi', {
        uuid: 'Actor.a',
    });
    answers.push(() => ({
        uuid: 'Actor.a',
    }));
    await actions.factionAddActor.call(
        hud,
        {},
        {
            dataset: {
                id: 'f1',
            },
        }
    );
    assert.deepEqual(
        world.get('journal.bestiary').map((d) => [d.title, d.factionId, d.actorUuid]),
        [['Aoi', 'f1', 'Actor.a']]
    );
    assert.equal(hud.selected.bestiary, world.get('journal.bestiary')[0].id);
    const drop = (id, uuid) =>
        listeners.drop({
            target: {
                closest: (sel) =>
                    sel === '[data-drop-zone]'
                        ? {
                              dataset: {
                                  dropZone: 'faction',
                                  id,
                              },
                          }
                        : null,
            },
            dragData: {
                type: 'Actor',
                uuid,
            },
            preventDefault() {},
        });
    await drop('', 'Actor.a'); // o mesmo Actor solto em Sem facção: muda de grupo, não duplica
    assert.deepEqual(
        world.get('journal.bestiary').map((d) => [d.title, d.factionId]),
        [['Aoi', '']]
    );
    await drop('sumida', 'Actor.b'); // facção que não existe: não grava, avisa
    assert.equal(world.get('journal.bestiary').length, 1);
    assert.ok(notices.some(([kind, msg]) => kind === 'warn' && /Facção não encontrada/.test(msg)));
    world.set('journal.bestiary', [
        {
            id: 'd9',
            title: 'Aoi',
            factionId: 'f1',
            actorUuid: 'Actor.a',
            visible: true,
        },
    ]);
    game.user.isGM = false;
    await drop('f1', 'Actor.b');
    await actions.factionRemoveActor.call(
        hud,
        {},
        {
            dataset: {
                id: 'd9',
            },
        }
    );
    assert.deepEqual(
        world.get('journal.bestiary').map((d) => [d.id, d.factionId]),
        [['d9', 'f1']]
    );
    game.user.isGM = true;
    await actions.factionRemoveActor.call(
        hud,
        {},
        {
            dataset: {
                id: 'd9',
            },
        }
    );
    assert.deepEqual(
        world.get('journal.bestiary').map((d) => [d.id, d.factionId, d.actorUuid]),
        [['d9', '', 'Actor.a']]
    );
});
test('anotação: trocar de anotação grava o rascunho da anterior mesmo sem sair do campo', async () => {
    resetFakes();
    const { module, registered } = await glue();
    let stored = [
        {
            id: 'a',
            title: 'A',
            text: '',
            updated: '2026-01-02',
        },
        {
            id: 'b',
            title: 'B',
            text: '',
            updated: '2026-01-01',
        },
    ];
    game.user.getFlag = () => stored;
    game.user.setFlag = async (scope, key, value) => {
        stored = value;
    };
    registered.keys.openJournal.onDown();
    const hud = module.getJournalHud();
    hud.noteDraft = {
        id: 'a',
        title: 'A',
        text: 'pista importante',
    }; // digitado, refresh no meio, sem change
    await module.JournalHud.DEFAULT_OPTIONS.actions.select.call(
        hud,
        {},
        {
            dataset: {
                kind: 'notes',
                id: 'b',
            },
        }
    );
    assert.equal(stored.find((n) => n.id === 'a').text, 'pista importante');
    assert.equal(hud.noteDraft, null);
    assert.equal(hud.selected.notes, 'b');
    game.user.getFlag = () => undefined;
});
test('formulário: o primeiro campo recebe o foco, não o botão Salvar', () => {
    assert.match(
        formHtml('notes', {}),
        /^<div class="form-group"><label>Título<\/label><div class="form-fields"><input autofocus type="text" name="title"/
    );
    assert.equal(formHtml('bestiary', {}).split('autofocus').length - 1, 1);
});
// Stub no formato do catálogo real (module/catalogs/ascensao-nefilim.json: { id, title, html }).
const NEFILIM_STUB = {
    id: 'ascensao-nefilim',
    title: 'Ascensão Nefilim',
    html: '<h2>Regra</h2><p>Texto secreto</p>',
};
test('Ascensão Nefilim: formato do catálogo e quem vê com a trava fechada ou aberta', () => {
    assert.deepEqual(normalizeNefilim(NEFILIM_STUB), NEFILIM_STUB);
    assert.equal(
        normalizeNefilim({
            id: 'x',
            title: 'y',
        }),
        null
    );
    assert.equal(
        normalizeNefilim({
            id: 'x',
            title: '',
            html: '<p>a</p>',
        }),
        null
    );
    assert.equal(normalizeNefilim('lixo'), null);
    assert.equal(
        nefilimEntry(NEFILIM_STUB, false, false),
        null,
        'jogador com trava fechada não recebe nada'
    );
    assert.equal(nefilimEntry(NEFILIM_STUB, 'true', false), null, 'só true libera');
    assert.equal(nefilimEntry(null, true, true), null, 'sem catálogo ninguém vê');
    const gmLocked = nefilimEntry(NEFILIM_STUB, false, true);
    assert.deepEqual([gmLocked.id, gmLocked.locked, gmLocked.reference], [NEFILIM_ID, true, true]);
    assert.equal(nefilimEntry(NEFILIM_STUB, true, false).locked, false);
    // contexto: o título nem chega ao jogador; o Mestre vê a entrada no topo do Lore
    const data = {
        lore: [
            {
                id: 'l1',
                title: 'Lenda',
                visible: true,
            },
        ],
    };
    const player = buildContext(
        data,
        {
            tab: 'lore',
            selected: {
                lore: NEFILIM_ID,
            },
        },
        {
            isGM: false,
            nefilim: {
                catalog: NEFILIM_STUB,
                released: false,
            },
        }
    );
    assert.ok(!JSON.stringify(player).includes('Ascensão Nefilim'));
    assert.ok(!JSON.stringify(player).includes('Texto secreto'));
    assert.equal(player.lore.selected.id, 'l1');
    const gm = buildContext(
        data,
        {},
        {
            isGM: true,
            nefilim: {
                catalog: NEFILIM_STUB,
                released: false,
            },
        }
    );
    assert.deepEqual(
        gm.lore.entries.map((e) => e.id),
        [NEFILIM_ID, 'l1']
    );
    const freed = buildContext(
        data,
        {
            selected: {
                lore: NEFILIM_ID,
            },
        },
        {
            isGM: false,
            nefilim: {
                catalog: NEFILIM_STUB,
                released: true,
            },
        }
    );
    assert.equal(freed.lore.selected.html, NEFILIM_STUB.html);
});
test('Ascensão Nefilim: só o Mestre libera ou tranca, e o aviso vai pelo journal-refresh', async () => {
    resetFakes();
    const { module, registered, world } = await glue();
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
        ok: true,
        json: async () => NEFILIM_STUB,
    });
    try {
        assert.equal(world.get('journal.nefilim.released'), false);
        const hud = new module.JournalHud();
        const { actions } = module.JournalHud.DEFAULT_OPTIONS;
        game.user.isGM = false;
        await actions.nefilimToggle.call(
            hud,
            {},
            {
                dataset: {},
            }
        );
        assert.equal(world.get('journal.nefilim.released'), false, 'jogador não muda a trava');
        assert.ok(!(await hud._prepareContext()).lore.entries.some((e) => e.id === NEFILIM_ID));
        game.user.isGM = true;
        const emitted = registered.emitted.length;
        await actions.nefilimToggle.call(
            hud,
            {},
            {
                dataset: {},
            }
        );
        assert.equal(world.get('journal.nefilim.released'), true);
        assert.deepEqual(registered.emitted.at(-1), [
            'system.night-assassins',
            {
                type: 'journal-refresh',
            },
        ]);
        assert.equal(registered.emitted.length, emitted + 1);
        game.user.isGM = false;
        const freed = await hud._prepareContext();
        assert.equal(freed.lore.entries[0].title, 'Ascensão Nefilim');
        game.user.isGM = true;
        await actions.nefilimToggle.call(
            hud,
            {},
            {
                dataset: {},
            }
        );
        assert.equal(world.get('journal.nefilim.released'), false);
    } finally {
        globalThis.fetch = realFetch;
    }
});
test('anotação: o estado vazio tem botão de criar para qualquer usuário, sem bloco de parcial', async () => {
    // Regressão: o parcial najEmpty não renderiza bloco; o botão "Nova anotação" sumia quando não havia anotação.
    const template = readFileSync(
        new URL('../templates/apps/journal-hud/journal-hud.hbs', import.meta.url),
        'utf8'
    );
    assert.equal(
        template.includes('{{#>'),
        false,
        'nenhum parcial com bloco: o conteúdo não é renderizado'
    );
    const notesEmpty = template.match(/\{\{>\s*najEmpty[^}]*addAction="noteCreate"[^}]*\}\}/);
    assert.ok(notesEmpty, 'estado vazio de anotações usa addAction="noteCreate"');
    const partial = template.slice(
        template.indexOf('{{#*inline "najEmpty"}}'),
        template.indexOf('{{/inline}}', template.indexOf('{{#*inline "najEmpty"}}'))
    );
    assert.match(
        partial,
        /\{\{#if addAction\}\}[^]*data-action="\{\{addAction\}\}"/,
        'parcial aceita addAction'
    );
    // a linha que renderiza o botão (não o comentário) não pode depender de ser Mestre
    const actionLine = partial.split('\n').find((line) => line.includes('{{#if addAction}}'));
    assert.ok(actionLine, 'linha do botão addAction existe');
    assert.equal(
        actionLine.includes('@root.isGM'),
        false,
        'botão de anotação não depende de ser Mestre'
    );
});
test('trava: com outro diálogo aberto, a ação avisa em vez de falhar em silêncio', async () => {
    resetFakes();
    const { module, answers } = await glue();
    const hud = new module.JournalHud();
    const { actions } = module.JournalHud.DEFAULT_OPTIONS;
    actorsStore.put({
        id: 'a1',
        uuid: 'Actor.a1',
        name: 'QA Oni',
        type: 'oni',
        img: '',
    });
    // o diálogo "Novo registro" segue aberto (editing ligado); a facção tenta pôr um Ator por cima dele
    answers.push(async () => {
        await actions.factionAddActor.call(
            hud,
            {},
            {
                dataset: {
                    id: 'onis',
                },
            }
        );
        return {
            title: 'Crônica',
            visible: true,
        };
    });
    await actions.create.call(
        hud,
        {},
        {
            dataset: {
                kind: 'chronicle',
            },
        }
    );
    assert.ok(
        notices.some(([kind, msg]) => kind === 'warn' && /Feche a janela aberta/.test(msg)),
        'avisa o bloqueio'
    );
    assert.equal(hud.editing, false, 'a trava solta quando o diálogo fecha');
    assert.deepEqual(notices.filter(([, msg]) => /Feche a janela/.test(msg)).length, 1);
});
