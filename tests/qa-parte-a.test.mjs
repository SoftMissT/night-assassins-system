/**
 * Correções do QA ao vivo da Parte A: penalidade de DEX da Lua, Kekkijutsu de dois tipos, botão "Dano da Forma",
 * catálogo da Lua, card do Último Sacrifício e avisos. Stubs de Foundry: prova o sistema, não o runtime.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import {
    clickCard,
    fireHook,
    log,
    makeActor,
    makeCartao,
    nextRolls,
    reset,
} from './helpers/foundry-stubs.mjs';
import { kekkijutsuRoll } from '../module/core/oni.mjs';
import { breathingResourceMax } from '../module/core/breathing-resources.mjs';
import { catalogIdSubstituido } from '../module/core/breathing.mjs';
import { techniqueRows } from '../module/core/forms-rows.mjs';
import { halveSonoro } from '../module/core/damage-tests.mjs';
import { relayErrorMessage } from '../module/core/damage-relay.mjs';
import { norm } from './helpers/norm.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');
actions.registerCombatAutomation();

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const lerPasta = (dir) =>
    readdirSync(new URL(dir, root))
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(read(`${dir}${f}`)));

describe('BUG 1: -2 DEX da Forma Proibida da Lua', () => {
    const comFlags = (actor) => {
        actor.setFlag = async (scope, key, value) => {
            (actor.flags[scope] ??= {})[key] = value;
        };
        actor.unsetFlag = async (scope, key) => {
            delete actor.flags[scope]?.[key];
        };
        return actor;
    };
    const emCombate = (actor) => {
        game.combat = { started: true, id: 'c1', round: 1, combatants: [{ actor }] };
        return game.combat;
    };
    const falhaVit = () => nextRolls({ total: 2 }, { total: 5 });

    test('falha no VIT em combate grava -2, não acumula e volta a 0 no fim do combate', async () => {
        reset();
        const a = comFlags(makeActor());
        const combat = emCombate(a);
        falhaVit();
        await actions.aplicarPenalidadesLua(a, 'lua_09');
        assert.equal(a.system.luaPenalidadeDex, -2);
        falhaVit();
        await actions.aplicarPenalidadesLua(a, 'lua_10');
        assert.equal(a.system.luaPenalidadeDex, -2, 'segunda falha não soma');
        await fireHook('deleteCombat', combat);
        assert.equal(a.system.luaPenalidadeDex, 0);
    });

    test('sucesso no VIT não grava penalidade', async () => {
        reset();
        const a = comFlags(makeActor());
        emCombate(a);
        nextRolls({ total: 2 }, { total: 12 });
        await actions.aplicarPenalidadesLua(a, 'lua_09');
        assert.equal(a.system.luaPenalidadeDex, undefined);
    });

    test('fora do combate não grava (nada a encerraria) e o card diz isso', async () => {
        reset();
        const a = comFlags(makeActor());
        game.combat = { started: true, combatants: [] };
        falhaVit();
        await actions.aplicarPenalidadesLua(a, 'lua_09');
        assert.equal(a.system.luaPenalidadeDex, undefined);
        assert.match(String(log.cards.at(-1)), /não está em um combate iniciado/);
    });
});

describe('BUG 2: Kekkijutsu com dois tipos de dano', () => {
    const itens = lerPasta('src-packs/kekkijutsus/').filter((d) => d.type === 'kekkijutsu');
    const arashi = itens.find((d) => d._id === '077c27d05c25f23c');

    test('Arashi no Hōkai (Item real) vira duas parcelas, cada uma com seu tipo', () => {
        assert.deepEqual(kekkijutsuRoll(arashi.system.damage).parts, [
            { formula: '5d12', label: 'trovejante' },
            { formula: '5d4', label: 'sonoro' },
        ]);
    });

    test('todo Item com dano é rolável; só Arashi no Hōkai tem dois tipos', () => {
        const comDano = itens.filter((d) => d.system.damage && d.system.damage !== '—');
        assert.ok(comDano.length > 0);
        const rolls = comDano.map((d) => [d, kekkijutsuRoll(d.system.damage)]);
        assert.deepEqual(rolls.filter(([, r]) => r.error).map(([d]) => `${d.name}: ${d.system.damage}`), []);
        assert.deepEqual(rolls.filter(([, r]) => r.parts).map(([d]) => d._id), [arashi._id]);
    });

    test('a ficha mostra "Rolar dano" quando a fórmula não tem erro (Item real incluído)', () => {
        assert.equal(kekkijutsuRoll(arashi.system.damage, { sab: 2 }, 1).error, undefined);
        assert.ok(norm(read('module/sheets/oni-sheet.mjs')).includes(norm('rollable: !roll.error,')));
        assert.match(
            read('templates/actor/oni-sheet.hbs'),
            /\{\{#if rollable\}\}<button[^>]*data-action="kekkijutsuDamage"/
        );
    });

    test('sucesso no VIT do Sonoro corta só a parcela Sonora', () => {
        const partes = [
            { amount: 30, types: ['trovejante'] },
            { amount: 11, types: ['sonoro'] },
        ];
        assert.deepEqual(halveSonoro(partes, true).map((p) => p.amount), [30, 5]);
    });

    test('parcela incompleta é recusada', () => {
        for (const ruim of ['5d12 trovejante +', '5d12 trovejante + sonoro', '5d12 trovejante 5d4 sonoro'])
            assert.ok(kekkijutsuRoll(ruim).error, ruim);
    });

    test('o botão da ficha rola as duas parcelas e o card aplica cada uma com o próprio tipo', async () => {
        reset();
        const actor = makeActor();
        nextRolls({ total: 30 }, { total: 11 });
        await OniSheet._onKekkijutsuDamage.call(
            { isEditable: true, document: actor, _kekkijutsuItem: () => arashi },
            {},
            {}
        );
        assert.deepEqual(log.rolls, ['5d12', '5d4']);
        const card = log.cardFlags.at(-1)['night-assassins'].damageCard;
        assert.equal(card.damage.amount, 41);
        assert.deepEqual(
            card.damage.components.map((p) => [p.amount, p.types]),
            [
                [30, ['trovejante']],
                [11, ['sonoro']],
            ]
        );
    });
});

describe('BUG 3: "Dano da Forma" volta depois de recusa', () => {
    const SEL = '[data-nas-form-damage]';
    const botao = (uuid) => ({
        nasFormDamage: uuid,
        formula: '2d6',
        label: 'Forma',
        types: '["cortante"]',
        wound: '',
        woundFormula: '',
        multiplier: '1',
        manual: '',
        reminders: '[]',
        mode: '',
        vitcd: '',
    });
    const recusas = {
        'ficha não encontrada': () => 'Actor.inexistente',
        'não é o dono': () => makeActor({ isOwner: false }).uuid,
        'inconsciente': () => makeActor({ statuses: ['inconsciente'] }).uuid,
    };
    for (const [nome, uuid] of Object.entries(recusas))
        test(`recusa (${nome}): sem dano e botão habilitado`, async () => {
            reset();
            const btn = await clickCard(SEL, botao(uuid()), makeCartao());
            assert.equal(log.rolls.length, 0);
            assert.equal(btn.disabled, false);
        });

    test('dano rolado: o botão fica desabilitado', async () => {
        reset();
        const btn = await clickCard(SEL, botao(makeActor().uuid), makeCartao());
        assert.equal(log.rolls.length, 1);
        assert.equal(btn.disabled, true);
    });
});

describe('Menores do QA', () => {
    const catalogo = JSON.parse(read('module/catalogs/breathings.json')).forms;
    const cerco = lerPasta('src-packs/formas/').find((d) => d._id === '0fa9e8bd7cf30418');

    test('(a) lua_11 é Clarão do Cerco Lunar, 2/3/3 PDR, e o Item esconde a linha do catálogo', () => {
        const f = catalogo.lua.find((x) => x.id === 'lua_11');
        assert.equal(f.name, 'Clarão do Cerco Lunar');
        assert.deepEqual(f.levels.map((l) => l.cost?.pdr ?? l.pdr ?? l.cost), [2, 3, 3]);
        const linha = {
            id: 'lua_11', name: f.name, nameJp: '', breathing: 'lua', secondary: false, unlocked: true, req: 2,
            levels: '2–4', cost: 2, damage: '', effect: '', detail: '', action: 'Única', affordable: true,
        };
        const rows = techniqueRows({
            items: [{ ...cerco, id: cerco._id }],
            levels: { lua: 4 },
            catalogRows: [linha],
            primaryKey: 'lua',
        });
        assert.equal(rows.length, 1);
        assert.equal(rows[0].itemId, cerco._id);
        assert.equal(catalogIdSubstituido({ itemKey: 'sol.1.1', catalogId: 'sol_01' }), '', 'variação mantém a base');
    });

    test('(b) toda Forma da Lua informa a ação', () => {
        assert.deepEqual(catalogo.lua.filter((f) => !f.action?.keys?.length).map((f) => f.id), []);
        const acao = (id) => catalogo.lua.find((f) => f.id === id).action.keys;
        assert.deepEqual(acao('lua_03'), ['ataque']);
        assert.deepEqual(acao('lua_05'), ['ataque']);
        assert.deepEqual(acao('lua_09'), ['unica']);
    });

    test('(c) Último Sacrifício não traz o texto da Última Transfusão', () => {
        const f = catalogo.sangue.find((x) => x.id === 'sangue_09');
        assert.doesNotMatch(JSON.stringify(f), /Modo I\b|Última Transfusão/);
    });

    test('(e) o card de Forma sem nome japonês não começa com " · Nível N"', () => {
        const src = read('module/apps/combat-actions.mjs');
        assert.ok(src.includes("<p>${form.nameJp ? `<em>${esc(form.nameJp)}</em> · ` : ''}Nível ${entry.level}"));
    });

    test('(d) máximo por CAR + Nível de Respiração; fixo e sem limite continuam iguais', () => {
        assert.equal(breathingResourceMax({ maxDe: 'car-nivel', max: null }, { car: 3, breathingLevel: 4 }), 7);
        assert.equal(breathingResourceMax({ max: 6 }), 6);
        assert.equal(breathingResourceMax({ max: null }), null);
    });

    test('(f) o botão da Recuperação desabilita e esmaece depois do sucesso', () => {
        const hbs = norm(read('templates/actor/slayer-sheet.hbs'));
        const fim = hbs.indexOf("data-action='suporteRecuperacao'");
        assert.ok(fim > 0);
        const btn = hbs.slice(hbs.lastIndexOf('<button', fim), hbs.indexOf('</button>', fim));
        assert.match(btn, /is-spent/);
        assert.match(btn, /#if suporte\.recuperacao\.sucesso\s*\}\}\s*disabled/);
    });

    test('(g) cura repetida fala de cura; dano repetido continua falando de dano', () => {
        assert.match(relayErrorMessage('ja-aplicado', 'heal'), /Essa cura já foi aplicada/);
        assert.match(relayErrorMessage('ja-aplicado', 'damage'), /dano já foi aplicado/);
    });
});
