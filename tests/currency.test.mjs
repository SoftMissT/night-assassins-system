/**
 * Moeda do mundo (2026-12-27): duas settings de mundo (nome e símbolo, padrão Iene ¥), leitura com fallback, troca que
 * redesenha as fichas Slayer abertas e o Diário J, e o campo `system.money` do Slayer (inteiro >= 0, zera no reset).
 * Oni não tem dinheiro: o teste confere que o schema dele não ganhou o campo.
 */
import { afterEach, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import './helpers/foundry-stubs.mjs';
import { fieldsStub } from './helpers/foundry-fields-stub.mjs';
import { CURRENCY_DEFAULT, registerSettings, worldCurrency } from '../module/settings.mjs';
import { resetSystemUpdate } from '../module/core/character-reset.mjs';
const { SlayerData } = await import('../module/data/slayer.mjs');
const { OniData } = await import('../module/data/oni.mjs');
/**
 * Schema real do DataModel com o stub de campos que guarda `min`, `integer` e `initial` (o stub padrão dos testes
 * não guarda opções). `defineSchema` lê `foundry.data.fields` na chamada, então a troca dura só essa montagem.
 */
function schemaOf(DataModel) {
    const previous = foundry.data.fields;
    // Campos sem stub (ObjectField etc.) viram classes vazias: este teste só lê campos numéricos.
    foundry.data.fields = new Proxy(
        {
            ...fieldsStub,
        },
        {
            get: (target, name) => target[name] ?? class {},
        }
    );
    try {
        return DataModel.defineSchema();
    } finally {
        foundry.data.fields = previous;
    }
}
const NAMESPACE = 'night-assassins';
const originalGame = Object.getOwnPropertyDescriptor(globalThis, 'game');
const originalHooks = Object.getOwnPropertyDescriptor(globalThis, 'Hooks');
let registered;
let values;
beforeEach(() => {
    registered = new Map();
    values = new Map();
    globalThis.game = {
        actors: [],
        settings: {
            register(ns, key, data) {
                registered.set(`${ns}.${key}`, data);
            },
            get(ns, key) {
                const id = `${ns}.${key}`;
                if (!registered.has(id))
                    throw new Error(`"${id}" is not a registered game setting`);
                return values.has(id) ? values.get(id) : registered.get(id).default;
            },
        },
    };
    globalThis.Hooks = {
        calls: [],
        callAll(...args) {
            this.calls.push(args);
        },
    };
});
afterEach(() => {
    if (originalGame) Object.defineProperty(globalThis, 'game', originalGame);
    else delete globalThis.game;
    if (originalHooks) Object.defineProperty(globalThis, 'Hooks', originalHooks);
    else delete globalThis.Hooks;
});
describe('Moeda do mundo: settings e leitura', () => {
    test('padrão: Iene ¥', () => {
        assert.deepEqual(CURRENCY_DEFAULT, {
            name: 'Iene',
            symbol: '¥',
        });
    });
    test('sem settings registradas (ou sem game), a moeda cai no padrão', () => {
        delete globalThis.game;
        assert.deepEqual(worldCurrency(), {
            name: 'Iene',
            symbol: '¥',
        });
    });
    test('registerSettings registra nome e símbolo como texto, de mundo, visíveis nas configurações', () => {
        registerSettings();
        for (const key of ['currencyName', 'currencySymbol']) {
            const data = registered.get(`${NAMESPACE}.${key}`);
            assert.ok(data, key);
            assert.equal(data.type, String, key);
            assert.equal(data.scope, 'world', key);
            assert.equal(data.config, true, key);
            assert.equal(typeof data.onChange, 'function', key);
        }
        assert.equal(registered.get(`${NAMESPACE}.currencyName`).default, 'Iene');
        assert.equal(registered.get(`${NAMESPACE}.currencySymbol`).default, '¥');
    });
    test('lê o nome e o símbolo salvos na configuração do mundo', () => {
        registerSettings();
        values.set(`${NAMESPACE}.currencyName`, 'Won');
        values.set(`${NAMESPACE}.currencySymbol`, '₩');
        assert.deepEqual(worldCurrency(), {
            name: 'Won',
            symbol: '₩',
        });
    });
    test('texto vazio ou só espaços volta ao padrão (a ficha nunca mostra rótulo em branco)', () => {
        registerSettings();
        values.set(`${NAMESPACE}.currencyName`, '   ');
        values.set(`${NAMESPACE}.currencySymbol`, '');
        assert.deepEqual(worldCurrency(), {
            name: 'Iene',
            symbol: '¥',
        });
    });
    test('espaços nas pontas são removidos', () => {
        registerSettings();
        values.set(`${NAMESPACE}.currencyName`, '  Dólar  ');
        values.set(`${NAMESPACE}.currencySymbol`, ' $ ');
        assert.deepEqual(worldCurrency(), {
            name: 'Dólar',
            symbol: '$',
        });
    });
    test('preset de moeda devolve nome e símbolo oficiais (ex.: Won ₩ e Real R$)', () => {
        registerSettings();
        values.set(`${NAMESPACE}.currencyPreset`, 'krw');
        assert.deepEqual(worldCurrency(), { name: 'Won', symbol: '₩' });
        values.set(`${NAMESPACE}.currencyPreset`, 'brl');
        assert.deepEqual(worldCurrency(), { name: 'Real', symbol: 'R$' });
        values.set(`${NAMESPACE}.currencyPreset`, 'custom');
        values.set(`${NAMESPACE}.currencyName`, 'Ouro');
        values.set(`${NAMESPACE}.currencySymbol`, 'G');
        assert.deepEqual(worldCurrency(), { name: 'Ouro', symbol: 'G' });
    });
    test('trocar a moeda chama o hook nasCurrencyChanged (o Diário J redesenha) e redesenha as fichas Slayer abertas', () => {
        let slayerRenders = 0;
        let oniRenders = 0;
        let closedRenders = 0;
        globalThis.game.actors = [
            {
                type: 'slayer',
                sheet: {
                    rendered: true,
                    render: () => (slayerRenders += 1),
                },
            },
            {
                type: 'oni',
                sheet: {
                    rendered: true,
                    render: () => (oniRenders += 1),
                },
            },
            {
                type: 'slayer',
                sheet: {
                    rendered: false,
                    render: () => (closedRenders += 1),
                },
            },
        ];
        registerSettings();
        registered.get(`${NAMESPACE}.currencySymbol`).onChange('₩');
        assert.equal(slayerRenders, 1, 'a ficha Slayer aberta redesenha');
        assert.equal(oniRenders, 0, 'Oni não mostra dinheiro');
        assert.equal(closedRenders, 0, 'ficha fechada não é redesenhada');
        assert.deepEqual(globalThis.Hooks.calls, [['nasCurrencyChanged']]);
    });
});
describe('Dinheiro da mesa: campo system.money', () => {
    test('o Slayer tem system.money: inteiro, mínimo 0, valor inicial 0', () => {
        const money = schemaOf(SlayerData).money;
        assert.ok(money, 'money no schema do Slayer');
        assert.equal(money.integer, true);
        assert.equal(money.min, 0);
        assert.equal(money.initialOption, 0);
    });
    test('Moeda de Honra continua no Slayer, sem mudança de regra', () => {
        const honor = schemaOf(SlayerData).honorCoins;
        assert.equal(honor.min, 0);
        assert.equal(honor.initialOption, 0);
    });
    test('o Oni não ganhou dinheiro (não há campo money no schema dele)', () => {
        assert.equal('money' in schemaOf(OniData), false);
    });
    test('reset: system.money volta ao valor inicial do schema, como a Moeda de Honra', () => {
        const schema = schemaOf(SlayerData);
        const initial = {
            money: schema.money.initialOption,
            honorCoins: schema.honorCoins.initialOption,
        };
        const update = resetSystemUpdate(initial, [], {
            current: {
                money: 250,
                honorCoins: 40,
            },
        });
        assert.deepEqual(update, {
            'system.money': 0,
            'system.honorCoins': 0,
        });
    });
});
