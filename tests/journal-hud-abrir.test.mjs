import test from 'node:test';
import assert from 'node:assert/strict';

let seq = 0;

function setupJournalModule({ isGM, ownCharacter = null, actors = [] }) {
    const world = new Map();
    class FakeApp {
        rendered = false;
        renders = 0;
        async _onFirstRender() {}
        async _onRender() {}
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
    const actorMap = new Map(actors.map((a) => [a.id, a]));
    globalThis.foundry = {
        applications: {
            api: {
                ApplicationV2: FakeApp,
                HandlebarsApplicationMixin: (Base) => Base,
                DialogV2: {},
            },
            ux: {
                TextEditor: {},
            },
        },
        utils: {
            randomID: () => 'novo-id',
        },
    };
    globalThis.CONST = {
        KEYBINDING_PRECEDENCE: { PRIORITY: 0 },
    };
    globalThis.Hooks = {
        once: () => {},
        on: () => {},
    };
    globalThis.game = {
        user: {
            isGM,
            name: isGM ? 'Mestre' : 'Jogador',
            character: ownCharacter,
            getFlag: () => undefined,
            setFlag: async () => {},
        },
        system: { version: '0.2.5' },
        keybindings: { register: () => {} },
        settings: {
            register: (_ns, key, config) => world.set(key, config.default),
            get: (_ns, key) => world.get(key),
            set: async (_ns, key, value) => world.set(key, value),
        },
        socket: { on: () => {}, emit: () => {} },
        actors: {
            contents: actors,
            get: (id) => actorMap.get(id),
            filter: (fn) => actors.filter(fn),
        },
    };
    globalThis.ui = {
        notifications: {
            warn: () => {},
            error: () => {},
        },
    };
    return import(`../module/apps/journal-hud.mjs?abrir=${++seq}`);
}

const makeSlayer = (id, name) => ({
    id,
    name,
    type: 'slayer',
    system: { level: 1 },
    items: { contents: [] },
    testUserPermission: () => false,
});

test('GM abre a aba personagem de outro ator via abrirDiarioJ(aba, { personagemId })', async () => {
    const a1 = makeSlayer('slayer-1', 'Tanjiro');
    const a2 = makeSlayer('slayer-2', 'Nezuko');
    const mod = await setupJournalModule({
        isGM: true,
        ownCharacter: a1,
        actors: [a1, a2],
    });
    mod.registerJournalHud();

    const ok = mod.abrirDiarioJ('personagem', { personagemId: 'slayer-2' });
    assert.equal(ok, true);

    const hud = mod.getJournalHud();
    assert.equal(hud.rendered, true);
    assert.equal(hud.tab, 'personagem');
    assert.equal(hud.personagemId, 'slayer-2');
    assert.equal(hud.contextFor().personagem.selectedId, 'slayer-2');

    // Com o diário já aberto, trocar para outro ator via abrirDiarioJ atualiza antes de re-renderizar.
    const rendersBefore = hud.renders;
    assert.equal(mod.abrirDiarioJ('personagem', { personagemId: 'slayer-1' }), true);
    assert.equal(hud.personagemId, 'slayer-1');
    assert.equal(hud.renders, rendersBefore + 1);
    assert.equal(hud.contextFor().personagem.selectedId, 'slayer-1');
});

test('Jogador não consegue trocar de personagem via abrirDiarioJ(aba, { personagemId })', async () => {
    const own = makeSlayer('slayer-1', 'Tanjiro');
    const other = makeSlayer('slayer-2', 'Nezuko');
    const mod = await setupJournalModule({
        isGM: false,
        ownCharacter: own,
        actors: [own, other],
    });
    mod.registerJournalHud();

    const ok = mod.abrirDiarioJ('personagem', { personagemId: 'slayer-2' });
    assert.equal(ok, true);

    const hud = mod.getJournalHud();
    assert.equal(hud.rendered, true);
    assert.equal(hud.tab, 'personagem');
    assert.equal(hud.personagemId, '');
    assert.equal(hud.contextFor().personagem.selectedId, 'slayer-1');
});
