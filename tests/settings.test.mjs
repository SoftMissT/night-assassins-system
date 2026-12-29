import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { criticalFloor, registerPactoSettings, registerSettings } from '../module/settings.mjs';

const NAMESPACE = 'night-assassins';
const originalGame = Object.getOwnPropertyDescriptor(globalThis, 'game');
let registered;
let values;

/** Como no Foundry, `get` lança para chave não registrada; sem valor salvo, devolve o default. */
beforeEach(() => {
    registered = new Map();
    values = new Map();
    globalThis.game = {
        settings: {
            register(ns, key, data) {
                registered.set(`${ns}.${key}`, data);
            },
            get(ns, key) {
                const id = `${ns}.${key}`;
                if (!registered.has(id)) throw new Error(`"${id}" is not a registered game setting`);
                return values.has(id) ? values.get(id) : registered.get(id).default;
            },
        },
    };
});

afterEach(() => {
    if (originalGame) Object.defineProperty(globalThis, 'game', originalGame);
    else delete globalThis.game;
});

test('as duas funções registram exatamente as settings esperadas, com defaults e escopo de mundo', () => {
    registerSettings();
    registerPactoSettings();

    const defaults = Object.fromEntries([...registered].map(([id, data]) => [id, data.default]));
    assert.deepEqual(defaults, {
        [`${NAMESPACE}.criticalFloor`]: 1,
        [`${NAMESPACE}.pactoAnimationOnActivate`]: false,
        [`${NAMESPACE}.pactoAnimationOnStage`]: true,
        [`${NAMESPACE}.pactoAllyCap`]: 3,
        [`${NAMESPACE}.systemBookState`]: { hidden: [], revealed: {} },
        [`${NAMESPACE}.currencyPreset`]: 'custom',
        [`${NAMESPACE}.currencyName`]: 'Iene',
        [`${NAMESPACE}.currencySymbol`]: '¥',
        [`${NAMESPACE}.tradeNeedsGmApproval`]: false,
        [`${NAMESPACE}.tradeVisibility`]: 'public',
        [`${NAMESPACE}.tradeLog`]: [],
        [`${NAMESPACE}.damageRelayEnabled`]: true,
        [`${NAMESPACE}.worldBootstrapVersion`]: '',
        [`${NAMESPACE}.damageLedger`]: {},
        [`${NAMESPACE}.damageRegistry`]: {},
    });
    for (const [id, data] of registered) assert.equal(data.scope, 'world', id);

    const { min, max } = registered.get(`${NAMESPACE}.criticalFloor`).range;
    assert.deepEqual({ min, max }, { min: 1, max: 20 });
});

test('criticalFloor() lança sem registro e devolve o default depois de registerSettings()', () => {
    assert.throws(() => criticalFloor(), /not a registered game setting/);
    registerSettings();
    assert.equal(criticalFloor(), 1);
});

test('criticalFloor() devolve o valor válido e cai para 1 com 0 ou valor inválido', () => {
    registerSettings();
    const id = `${NAMESPACE}.criticalFloor`;
    values.set(id, 7);
    assert.equal(criticalFloor(), 7);
    for (const invalid of [0, 'abc', NaN, null, undefined]) {
        values.set(id, invalid);
        assert.equal(criticalFloor(), 1, String(invalid));
    }
});

test('registerSettings() não lança quando game.settings.register não existe', () => {
    for (const game of [{ settings: {} }, {}, undefined]) {
        globalThis.game = game;
        assert.doesNotThrow(() => registerSettings());
    }
    assert.equal(registered.size, 0);
});
