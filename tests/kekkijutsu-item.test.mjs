/**
 * Kekkijutsu como tipo de Item (fase 3): DataModel contra o stub de campos do Foundry, reset que apaga os Itens,
 * dados do Item criado pelo criador e os contratos de registro (system.json, lang e ficha de Item).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kekkijutsuDataModel, kekkijutsuSchema } from '../module/data/kekkijutsu.mjs';
import { fieldsStub, TypeDataModelStub } from './helpers/foundry-fields-stub.mjs';
import { itemIdsToReset, resetSummary, RESET_ITEM_TYPES } from '../module/core/character-reset.mjs';
import { KEKKIJUTSU_IMG, kekkijutsuItemData } from '../module/core/forms-items-sync.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const Model = kekkijutsuDataModel(fieldsStub, TypeDataModelStub);
const FIELDS = [
    'rank',
    'cost',
    'action',
    'damage',
    'range',
    'test',
    'description',
    'effect',
    'detail',
];
// Marcas do compêndio: ficam fora da ficha de Item.
const COMPENDIO_FIELDS = ['origem', 'escala'];
describe('DataModel do Item kekkijutsu', () => {
    test('tem os nove campos da fase 3, origem e escala, e nenhum outro', () => {
        assert.deepEqual(Object.keys(kekkijutsuSchema(fieldsStub)).sort(), [...FIELDS, ...COMPENDIO_FIELDS].sort());
    });
    test('um Item completo valida sem problema, e o custo é inteiro não negativo', () => {
        const source = {
            rank: 'C',
            cost: 2,
            action: 'Ataque',
            damage: '2d6 Cortante',
            range: '3 m',
            test: 'CD 13',
            description: 'curta',
            effect: 'Corte',
            detail: 'Texto completo',
        };
        const model = new Model(source, {
            strict: false,
        });
        assert.deepEqual(model.problems, []);
        assert.equal(model.cost, 2);
        assert.equal(model.detail, 'Texto completo');
    });
    test('origem e escala: vazias em Item antigo, e só aceitam os valores conhecidos', () => {
        const antigo = new Model({ cost: 2 }, { strict: false });
        assert.deepEqual(antigo.problems, []);
        assert.deepEqual([antigo.origem, antigo.escala], ['', '']);
        const ruim = new Model({ origem: 'outra', escala: 'deus' }, { strict: false });
        assert.equal(ruim.problems.length, 2);
    });
    test('custo negativo é limitado a zero (campo com min 0)', () => {
        const model = new Model(
            {
                cost: -3,
            },
            {
                strict: false,
            }
        );
        assert.equal(model.cost, 0);
    });
});
describe('reset apaga Kekkijutsu como Item', () => {
    test('o tipo kekkijutsu está na lista que o reset apaga, e o inventário continua fora dela', () => {
        assert.ok(RESET_ITEM_TYPES.includes('kekkijutsu'));
        assert.ok(!RESET_ITEM_TYPES.includes('weapon'));
        assert.ok(!RESET_ITEM_TYPES.includes('gear'));
    });
    test('itemIdsToReset pega só os Kekkijutsu e as Formas, e deixa armas', () => {
        const items = [
            {
                id: 'k1',
                type: 'kekkijutsu',
            },
            {
                id: 'w1',
                type: 'weapon',
            },
            {
                id: 'f1',
                type: 'form',
            },
            {
                id: 'g1',
                type: 'gear',
            },
        ];
        assert.deepEqual(itemIdsToReset(items), ['k1', 'f1']);
    });
    test('o resumo do primeiro diálogo conta Kekkijutsu', () => {
        const summary = resetSummary([
            {
                id: 'k1',
                type: 'kekkijutsu',
            },
            {
                id: 'k2',
                type: 'kekkijutsu',
            },
        ]);
        assert.equal(summary.total, 2);
        assert.ok(summary.itemLines.some((line) => line.includes('2 Kekkijutsu')));
    });
});
describe('Item criado a partir do array antigo', () => {
    test('o Item leva o tipo, o ícone do núcleo e a origem gravada na flag', () => {
        const data = kekkijutsuItemData(
            {
                name: 'Névoa',
                rank: 'B',
                cost: 1,
                damage: '',
                effect: 'Cobre',
            },
            'abc#0'
        );
        assert.equal(data.type, 'kekkijutsu');
        assert.equal(data.img, KEKKIJUTSU_IMG);
        assert.equal(data.flags['night-assassins'].kekkijutsuOrigem, 'abc#0');
        assert.equal(KEKKIJUTSU_IMG, 'icons/svg/blood.svg');
    });
});
describe('registro do tipo (contrato estático)', () => {
    test('system.json declara o tipo kekkijutsu em documentTypes', () => {
        const system = JSON.parse(read('system.json'));
        assert.ok(system.documentTypes.Item.kekkijutsu, 'documentTypes.Item.kekkijutsu');
    });
    test('lang tem o rótulo do tipo', () => {
        const lang = JSON.parse(read('lang/pt-BR.json'));
        assert.equal(lang['TYPES.Item.kekkijutsu'], 'Kekkijutsu');
    });
    test('o DataModel é registrado no init e a ficha de Item abre o tipo', () => {
        const main = read('module/night-assassins.mjs');
        assert.match(main, /CONFIG\.Item\.dataModels\.kekkijutsu = kekkijutsuDataModel/);
        assert.match(
            main,
            /types: \['weapon', 'gear', 'form', 'breathing-passive', 'form-combo', 'kekkijutsu'\]/
        );
    });
    test('a ficha de Item tem o bloco do Kekkijutsu, editável pelos campos do DataModel', () => {
        const hbs = read('templates/item/item-sheet.hbs');
        for (const field of [
            'rank',
            'cost',
            'action',
            'damage',
            'range',
            'test',
            'description',
            'effect',
            'detail',
        ]) {
            assert.ok(
                hbs.includes(`name="system.${field}"`),
                `falta system.${field} na ficha de Item`
            );
        }
    });
});
