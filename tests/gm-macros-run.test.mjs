/**
 * Executa de verdade os comandos das macros do Mestre, com os stubs do Foundry e os arquivos reais do sistema.
 * Sem GM, cada macro só avisa. Com GM e sem ficha, mostra o fallback. Os ajudantes escolhem a ficha certa.
 */
import './helpers/foundry-stubs.mjs';
import { beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, reset } from './helpers/foundry-stubs.mjs';
import { buildMacroFiles } from '../tools/build-macro-sources.mjs';
import {
    controlledActor,
    NO_ACTOR_HINT,
    NO_TOKENS_HINT,
    pickActor,
    pickChoice,
} from '../module/apps/gm-macros.mjs';
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const moduleBase = new URL('module/', root).href;
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const GUARD_WARN = 'Somente o Mestre.';
const registro = JSON.parse(
    readFileSync(new URL('src-packs/macros-sistema/registro-de-erros.json', root), 'utf8')
);
const macros = [...buildMacroFiles().map(({ doc }) => doc), registro];
/** Comando com o caminho do sistema trocado por file:// (o Node não resolve /systems/...). */
const runnable = (doc) =>
    new AsyncFunction(doc.command.replaceAll('/systems/night-assassins/module/', moduleBase));
const slayer = (id, name) => ({
    id,
    name,
    type: 'slayer',
    flags: {},
    getFlag(scope, key) {
        return this.flags[key];
    },
    async setFlag(scope, key, value) {
        this.flags[key] = value;
    },
});
const oni = (id, name) => ({
    id,
    name,
    type: 'oni',
});
const npc = (id, name) => ({
    id,
    name,
    type: 'npc',
});
beforeEach(() => {
    reset();
    game.user.character = undefined;
    canvas.tokens.controlled = [];
    game.actors = {
        contents: [],
        get: () => undefined,
    };
});
describe('ajudantes das macros (gm-macros.mjs)', () => {
    test('token controlado vence o personagem do usuário e o diálogo', async () => {
        const token = slayer('t1', 'Chamas');
        canvas.tokens.controlled = [
            {
                actor: token,
            },
        ];
        game.user.character = slayer('c1', 'Outro');
        assert.equal(
            await pickActor({
                types: ['slayer'],
            }),
            token
        );
        assert.equal(log.dialogs, 0);
    });
    test('sem token, o personagem do usuário é a ficha alvo', async () => {
        const own = slayer('c1', 'Chamas');
        game.user.character = own;
        assert.equal(controlledActor(['slayer']), own);
        assert.equal(
            await pickActor({
                types: ['slayer'],
            }),
            own
        );
    });
    test('o token é ignorado quando o tipo não serve (NPC não vira ficha de Caçador)', async () => {
        canvas.tokens.controlled = [
            {
                actor: npc('n1', 'Guarda'),
            },
        ];
        game.actors = {
            contents: [slayer('s1', 'Chamas')],
            get: () => undefined,
        };
        answerDialogs('s1');
        assert.equal(
            (
                await pickActor({
                    types: ['slayer'],
                })
            ).name,
            'Chamas'
        );
    });
    test('sem token, sem personagem e sem fichas do tipo: avisa o fallback e devolve null', async () => {
        game.actors = {
            contents: [npc('n1', 'Guarda')],
            get: () => undefined,
        };
        assert.equal(
            await pickActor({
                types: ['slayer'],
            }),
            null
        );
        assert.deepEqual(log.warns, [NO_ACTOR_HINT]);
    });
    test('pelo diálogo, a ficha escolhida é a da lista (cancelar devolve null)', async () => {
        const a = slayer('a1', 'Chamas');
        const b = oni('b1', 'Oni do Norte');
        game.actors = {
            contents: [a, b],
            get: () => undefined,
        };
        answerDialogs('a1');
        assert.equal(
            await pickActor({
                types: ['slayer', 'oni'],
            }),
            a
        );
        answerDialogs(false);
        assert.equal(
            await pickActor({
                types: ['slayer', 'oni'],
            }),
            null
        );
    });
    test('pickChoice devolve a opção escolhida e null ao cancelar', async () => {
        answerDialogs('secondary');
        assert.equal(
            await pickChoice({
                choices: {
                    primary: 'A',
                    secondary: 'B',
                },
            }),
            'secondary'
        );
        answerDialogs(false);
        assert.equal(
            await pickChoice({
                choices: {
                    primary: 'A',
                },
            }),
            null
        );
    });
});
describe('comandos das macros rodam no Foundry stub', () => {
    test('sem GM, toda macro só avisa "Somente o Mestre." e não chama nada', async () => {
        game.user.isGM = false;
        for (const doc of macros) {
            reset();
            await runnable(doc)();
            assert.deepEqual(log.warns, [GUARD_WARN], doc.name);
            assert.deepEqual(log.errors, [], doc.name);
        }
    });
    test('com GM e sem nenhuma ficha, cada macro do Mestre mostra o fallback e não quebra', async () => {
        for (const doc of macros) {
            if (doc._id === 'naRegistroErros1') continue;
            reset();
            game.user.isGM = true;
            game.actors = {
                contents: [],
                get: () => undefined,
            };
            answerDialogs(false);
            await assert.doesNotReject(runnable(doc)(), doc.name);
            assert.deepEqual(log.errors, [], doc.name);
            assert.ok(log.warns.length <= 1, `${doc.name}: ${log.warns.join(' | ')}`);
            if (log.warns.length === 1)
                assert.ok(
                    log.warns[0] === NO_ACTOR_HINT ||
                        log.warns[0] === NO_TOKENS_HINT ||
                        log.warns[0].includes('não tem Item'),
                    doc.name
                );
        }
    });
    test('com GM, Liberar Trocas liga e depois desliga o flag tradeOpen da ficha do token', async () => {
        const liberar = macros.find((d) => d.name === 'Liberar Trocas a Jogadores (Mestre)');
        const token = slayer('t1', 'Chamas');
        game.user.isGM = true;
        canvas.tokens.controlled = [
            {
                actor: token,
            },
        ];
        await runnable(liberar)();
        assert.equal(token.flags.tradeOpen, true);
        assert.ok(
            log.infos.some((m) => m.includes('Chamas: trocas liberadas para jogadores.')),
            log.infos.join(' | ')
        );
        await runnable(liberar)();
        assert.equal(token.flags.tradeOpen, false);
        assert.ok(log.infos.some((m) => m.includes('fechadas')));
    });
    test('Registro de Erros sem o registrador avisa e não quebra (comportamento de antes, agora com guarda)', async () => {
        game.user.isGM = true;
        await runnable(registro)();
        assert.deepEqual(log.warns, [
            'Registro de Erros indisponível: o sistema Night Assassins não carregou o registrador.',
        ]);
    });
    test('Conceder Marco grava a flag marcos no ator e posta card no chat', async () => {
        const macro = macros.find((d) => d.name === 'Conceder Marco (Mestre)');
        const actor = {
            ...slayer('s1', 'Tanjiro'),
            system: { level: 4 },
        };
        game.user.isGM = true;
        canvas.tokens.controlled = [{ actor }];
        answerDialogs({
            titulo: 'Integração II Simbiose',
            nivel: 4,
            texto: 'Marco cumprido em cena.',
        });
        await runnable(macro)();
        assert.equal(actor.flags.marcos.length, 1);
        assert.equal(actor.flags.marcos[0].titulo, 'Integração II Simbiose');
        assert.equal(actor.flags.marcos[0].nivel, 4);
        assert.equal(log.cards.length, 1);
        assert.ok(log.cards[0].includes('Integração II Simbiose'));
    });
    test('PDV/PDK em lote avisa sem tokens e aplica delta respeitando limites nos tokens selecionados', async () => {
        const macro = macros.find((d) => d.name === 'PDV/PDK em lote (Mestre)');
        game.user.isGM = true;
        canvas.tokens.controlled = [];
        await runnable(macro)();
        assert.deepEqual(log.warns, [NO_TOKENS_HINT]);

        reset();
        game.user.isGM = true;
        const s = {
            id: 's1',
            name: 'Caçador',
            type: 'slayer',
            system: { resources: { pdv: { value: 18, max: 20 }, pdr: { value: 5, max: 10 } } },
            updates: [],
            async update(patch) {
                this.updates.push(patch);
            },
        };
        const o = {
            id: 'o1',
            name: 'Oni',
            type: 'oni',
            system: { resources: { pdv: { value: 3, max: 30 }, pdk: { value: 8, max: 12 } } },
            updates: [],
            async update(patch) {
                this.updates.push(patch);
            },
        };
        canvas.tokens.controlled = [{ actor: s }, { actor: o }];
        answerDialogs({ resource: 'pdv', delta: 5 });
        await runnable(macro)();
        assert.deepEqual(s.updates, [{ 'system.resources.pdv.value': 20 }]);
        assert.deepEqual(o.updates, [{ 'system.resources.pdv.value': 8 }]);
        assert.equal(log.cards.length, 1);
        assert.ok(log.cards[0].includes('PDV +5'));
    });
    test('Abrir Diário J (Mestre) abre o diário na aba escolhida e define personagemId se aplicável', async () => {
        const macro = macros.find((d) => d.name === 'Abrir Diário J (Mestre)');
        const { getJournalHud } = await import('../module/apps/journal-hud.mjs');
        game.user.isGM = true;
        game.settings.get = (_ns, key) => (key === 'journal.factions' ? [{ id: 'f1' }] : []);
        const s = slayer('s1', 'Nezuko');
        game.actors = { contents: [s], get: (id) => (id === 's1' ? s : undefined) };
        answerDialogs('personagem', 's1');
        // Stub do JournalHud.render para evitar dependência de DOM/Handlebars no Node.
        const { JournalHud } = await import('../module/apps/journal-hud.mjs');
        const origRender = JournalHud.prototype.render;
        JournalHud.prototype.render = async function () {
            this.rendered = true;
            return this;
        };
        try {
            await runnable(macro)();
            const hud = getJournalHud();
            assert.equal(hud.tab, 'personagem');
            assert.equal(hud.personagemId, 's1');
        } finally {
            JournalHud.prototype.render = origRender;
        }
    });
});
