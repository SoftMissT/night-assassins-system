import test from 'node:test';
import assert from 'node:assert/strict';
import {
    KEEP_ITEM_TYPES,
    RESET_ITEM_TYPES,
    effectIdsToReset,
    itemIdsToReset,
    resetSummary,
    resetSystemUpdate,
} from '../module/core/character-reset.mjs';
// Resetar ficha (Slayer e Oni), funções puras: quais Itens saem, o que o update leva e o que o diálogo mostra.
const items = [
    {
        id: 'w1',
        type: 'weapon',
    },
    {
        id: 'g1',
        type: 'gear',
    },
    {
        id: 'f1',
        type: 'form',
    },
    {
        id: 'f2',
        type: 'form',
    },
    {
        id: 'c1',
        type: 'form-combo',
    },
    {
        id: 'b1',
        type: 'breathing-passive',
    },
    {
        id: 'k1',
        type: 'kekkijutsu',
    },
];
test('itens: o reset apaga Formas, passivas de Respiração e Kekkijutsu; mantém armas e equipamento', () => {
    const ids = itemIdsToReset(items);
    assert.deepEqual(ids.sort(), ['b1', 'c1', 'f1', 'f2', 'k1']);
    assert.equal(ids.includes('w1'), false);
    assert.equal(ids.includes('g1'), false);
    for (const type of KEEP_ITEM_TYPES) assert.equal(RESET_ITEM_TYPES.includes(type), false, type);
});
test('itens: lista vazia ou sem nenhum tipo do reset não apaga nada', () => {
    assert.deepEqual(itemIdsToReset([]), []);
    assert.deepEqual(
        itemIdsToReset([
            {
                id: 'w1',
                type: 'weapon',
            },
        ]),
        []
    );
});
test('update: cada chave do estado inicial vira system.<chave>, com o nível de pré-criação', () => {
    const initial = {
        level: 0,
        originId: '',
        progression: {
            gain3: '',
        },
        resources: {
            pdv: {
                value: 0,
            },
        },
    };
    const update = resetSystemUpdate(initial);
    assert.equal(update['system.level'], 0);
    assert.equal(update['system.originId'], '');
    assert.deepEqual(update['system.progression'], {
        gain3: '',
    });
    assert.deepEqual(update['system.resources'], {
        pdv: {
            value: 0,
        },
    });
    assert.equal(
        Object.keys(update).every((k) => k.startsWith('system.')),
        true
    );
});
test('update: as chaves mantidas (Oni: anotações) não entram no reset', () => {
    const initial = {
        level: 1,
        notes: '',
        kekkijutsu: [],
    };
    const update = resetSystemUpdate(initial, ['notes']);
    assert.equal('system.notes' in update, false);
    assert.equal(update['system.level'], 1);
    assert.deepEqual(update['system.kekkijutsu'], []);
});
test('update: ObjectField (customBreathing) marca as chaves antigas para remoção, para o merge do Foundry não as manter', () => {
    const initial = {
        customBreathing: {},
        level: 0,
    };
    // Operador de remoção da v14 (ForcedDeletion) simulado por um marcador: o núcleo não depende do Foundry.
    const APAGAR = (k) => ({ apagar: k });
    const update = resetSystemUpdate(initial, [], {
        current: {
            customBreathing: {
                nome: 'X',
                grau: 2,
            },
        },
        objectKeys: ['customBreathing'],
        apagar: APAGAR,
    });
    assert.deepEqual(update['system.customBreathing'], {
        nome: { apagar: 'nome' },
        grau: { apagar: 'grau' },
    });
    assert.equal(update['system.level'], 0);
});
test('update: chave antiga que o estado novo regrava recebe o valor novo, não o operador de remoção', () => {
    const update = resetSystemUpdate(
        { customBreathing: { nome: 'Novo' } },
        [],
        {
            current: { customBreathing: { nome: 'X', grau: 2 } },
            objectKeys: ['customBreathing'],
            apagar: (k) => ({ apagar: k }),
        }
    );
    assert.deepEqual(update['system.customBreathing'], {
        grau: { apagar: 'grau' },
        nome: 'Novo',
    });
});
test('update: remoção sem operador falha alto, em vez de gravar o "-=" obsoleto', () => {
    assert.throws(
        () =>
            resetSystemUpdate({ customBreathing: {} }, [], {
                current: { customBreathing: { nome: 'X' } },
                objectKeys: ['customBreathing'],
            }),
        /precisa do operador de remoção/
    );
});
test('efeitos: o reset apaga todos os efeitos próprios do ator (estados)', () => {
    assert.deepEqual(
        effectIdsToReset([
            {
                id: 'e1',
            },
            {
                id: 'e2',
            },
            {},
        ]),
        ['e1', 'e2']
    );
    assert.deepEqual(effectIdsToReset([]), []);
});
test('resumo: conta o que sai por tipo e ignora armas e equipamento', () => {
    const summary = resetSummary(items);
    assert.equal(summary.total, 5);
    assert.deepEqual(summary.itemLines, [
        '3 Item(ns) de Forma',
        '1 passiva(s) de Respiração',
        '1 Kekkijutsu',
    ]);
    assert.equal(
        resetSummary([
            {
                id: 'w1',
                type: 'weapon',
            },
        ]).total,
        0
    );
});
