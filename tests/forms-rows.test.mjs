/**
 * Lista única da aba Combate (module/core/forms-rows.mjs): qual Forma executa pelo catálogo, qual pela regra tipada,
 * o que fica bloqueado e como a lista se agrupa. Regra pura, roda no Node.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    catalogRowsOf,
    groupTechniques,
    groupTechniquesByBreathing,
    techniqueRows,
} from '../module/core/forms-rows.mjs';
import { findBreathing } from '../module/core/breathing.mjs';
import { FORM_TYPE, PASSIVE_TYPE, COMBO_TYPE } from '../module/core/forms-item.mjs';
import ceuEmChamas from '../src-packs/formas/bb70c88f2bb64c7c.json' with { type: 'json' };
const lvl = (level, extra = {}) => ({
    level,
    mechanic: 'dano-simples',
    gap: '',
    cost: {
        pdr: level,
    },
    damage: [],
    note: `Nível ${level} - efeito ${level}`,
    ...extra,
});
const form = (id, name, system = {}) => ({
    id,
    name,
    type: FORM_TYPE,
    system: {
        breathing: 'chamas',
        itemKey: `chamas.${id}`,
        requiredBreathingLevel: 1,
        maneuver: {
            label: 'Ataque',
            mode: 'one',
            keys: ['ataque'],
        },
        levels: [lvl(1), lvl(2)],
        ...system,
    },
});
const catRow = (id, extra = {}) => ({
    id,
    name: `Catálogo ${id}`,
    nameJp: '',
    breathing: 'chamas',
    secondary: false,
    unlocked: true,
    req: 1,
    levels: '1–2',
    cost: 2,
    damage: '2d6',
    effect: 'efeito de catálogo',
    detail: '',
    action: 'Ataque',
    affordable: true,
    ...extra,
});
describe('linhas da lista única', () => {
    test('Item com catalogId do catálogo executa pelo catálogo e não aparece duplicado como linha só do catálogo', () => {
        const rows = techniqueRows({
            items: [
                form('a', 'Esquentar', {
                    catalogId: 'chamas_01',
                }),
            ],
            levels: {
                chamas: 2,
            },
            catalogRows: [catRow('chamas_01'), catRow('chamas_02')],
            primaryKey: 'chamas',
        });
        const byCat = rows.filter((r) => r.catalogId === 'chamas_01');
        assert.equal(byCat.length, 1);
        assert.equal(byCat[0].source, 'item');
        assert.equal(byCat[0].route, 'catalog');
        assert.equal(byCat[0].itemId, 'a');
        const only = rows.find((r) => r.catalogId === 'chamas_02');
        assert.equal(only.source, 'catalog', 'Forma do catálogo sem Item continua na lista');
        assert.equal(only.route, 'catalog');
    });
    test('Item sem catálogo executa pela regra tipada e mostra PDR e dano do pacote', () => {
        const levels = {
            chamas: 2,
        };
        const [row] = techniqueRows({
            items: [form('b', 'Tipada')],
            levels,
            primaryKey: 'chamas',
        });
        assert.equal(row.route, 'typed');
        assert.equal(row.usable, true);
        assert.equal(row.unlocked, true);
        assert.equal(row.levels, '1–2');
        assert.equal(row.cost, '1–2');
        assert.equal(row.action, 'Ataque');
    });
    test('Forma acima do nível da Respiração fica bloqueada com o nível exigido e sem Usar', () => {
        const [row] = techniqueRows({
            items: [
                form('c', 'Alta', {
                    requiredBreathingLevel: 3,
                }),
            ],
            levels: {
                chamas: 2,
            },
            primaryKey: 'chamas',
        });
        assert.equal(row.unlocked, false);
        assert.equal(row.reason, 'Resp. nível 3');
    });
    test('Respiração inativa aparece como inativa, e a secundária é marcada', () => {
        const rows = techniqueRows({
            items: [
                form('d', 'Sem ficha', {
                    breathing: 'neve',
                }),
                form('e', 'Secundária', {
                    breathing: 'neve',
                }),
            ],
            levels: {
                chamas: 2,
                neve: 1,
            },
            primaryKey: 'chamas',
        });
        assert.equal(rows[0].secondary, true);
        assert.equal(rows[0].unlocked, true);
        const inactive = techniqueRows({
            items: [
                form('f', 'Inativa', {
                    breathing: 'sangue',
                }),
            ],
            levels: {
                chamas: 2,
            },
            primaryKey: 'chamas',
        })[0];
        assert.equal(inactive.reason, 'Respiração inativa');
        assert.equal(inactive.unlocked, false);
    });
    test('passiva vira linha sem Usar, com efeito curto e texto completo', () => {
        const passive = {
            id: 'p',
            name: 'Calor Constante',
            type: PASSIVE_TYPE,
            system: {
                breathing: 'chamas',
                order: 1,
                note: 'Você sempre queima um pouco.',
                effects: [],
            },
        };
        const [row] = techniqueRows({
            items: [passive],
            levels: {
                chamas: 1,
            },
            primaryKey: 'chamas',
        });
        assert.equal(row.passive, true);
        assert.equal(row.usable, false);
        assert.equal(row.effect, 'Você sempre queima um pouco.');
        assert.equal(row.detail, 'Você sempre queima um pouco.');
    });
    test('combinação sem nível executável não tem Usar; com nível executável usa a regra tipada', () => {
        const semNivel = {
            id: 'x',
            name: 'Vazia',
            type: COMBO_TYPE,
            system: {
                breathing: 'chamas',
                order: 1,
                steps: [],
                levels: [],
            },
        };
        const comNivel = {
            id: 'y',
            name: 'Cheia',
            type: COMBO_TYPE,
            system: {
                breathing: 'chamas',
                order: 2,
                steps: [],
                levels: [lvl(1)],
            },
        };
        const rows = techniqueRows({
            items: [semNivel, comNivel],
            levels: {
                chamas: 2,
            },
            primaryKey: 'chamas',
        });
        assert.equal(rows.find((r) => r.name === 'Vazia').usable, false);
        assert.equal(rows.find((r) => r.name === 'Cheia').route, 'typed');
    });
    test('lista e grupos: Formas antes de Combinações e Passivas, e grupo vazio some', () => {
        const rows = techniqueRows({
            items: [
                {
                    id: 'p',
                    name: 'P',
                    type: PASSIVE_TYPE,
                    system: {
                        breathing: 'chamas',
                        note: '',
                    },
                },
                form('g', 'G'),
                {
                    id: 'c',
                    name: 'C',
                    type: COMBO_TYPE,
                    system: {
                        breathing: 'chamas',
                        steps: [],
                        levels: [lvl(1)],
                    },
                },
            ],
            levels: {
                chamas: 2,
            },
            primaryKey: 'chamas',
        });
        const groups = groupTechniques(rows);
        assert.deepEqual(
            groups.map((g) => g.kind),
            ['forma', 'combinacao', 'passiva']
        );
        assert.deepEqual(groupTechniques([]), []);
        assert.deepEqual(
            groupTechniquesByBreathing(rows).map(({ label, rows }) => [label, rows[0].kind]),
            [
                ['Respiração das Chamas', 'forma'],
                ['Combinações', 'combinacao'],
                ['Passivas', 'passiva'],
            ]
        );
    });
    test('ficha separa as Respirações e ordena Formas de catálogo, Itens e variações pelo numeral', () => {
        const primary = findBreathing('vento');
        const secondary = findBreathing('agua');
        const catalogRows = catalogRowsOf({
            breathing: primary,
            breathingLevel: 1,
            secondaryBreathing: secondary,
            secondaryLevel: 1,
        }).filter(({ id }) => ['vento_02', 'vento_04', 'agua_01', 'agua_02', 'agua_10'].includes(id));
        const rows = techniqueRows({
            items: [
                form('variant2', '3º Estilo - Ataque', {
                    breathing: 'vento',
                    itemKey: 'vento.3.2',
                    groupKey: 'vento.3',
                    order: 3,
                }),
                form('variant1', '3º Estilo - Zéfiro', {
                    breathing: 'vento',
                    catalogId: 'vento_04',
                    itemKey: 'vento.3.1',
                    groupKey: 'vento.3',
                    order: 3,
                }),
                form('typed', '2º Estilo - Garras do Vento Puro', {
                    breathing: 'vento',
                    order: 2,
                    requiredBreathingLevel: 4,
                }),
                form('linked', '1º Estilo - Estilo antigo', {
                    breathing: 'agua',
                    catalogId: 'agua_01',
                    order: 1,
                }),
                form('old', '3º Estilo - Estilo antigo', { breathing: 'agua', order: 1 }),
                form('unnumbered', 'Acrobacia', { breathing: 'agua' }),
                form('inactive', '1ª Forma - Fluxo de Neve', { breathing: 'neve', order: 1 }),
            ],
            levels: { vento: 1, agua: 1 },
            catalogRows,
            primaryKey: primary.key,
        });
        const groups = groupTechniquesByBreathing(rows, { primary, secondary });
        assert.deepEqual(groups.map(({ label, rows }) => [label, rows.map(({ key }) => key)]), [
            ['Respiração do Vento', ['cat:vento_02', 'item:typed', 'item:variant1', 'item:variant2']],
            ['Respiração da Água', ['item:linked', 'cat:agua_02', 'item:old', 'cat:agua_10', 'item:unnumbered']],
            ['Respiração da Neve', ['item:inactive']],
        ]);
        assert.equal(groups[0].rows[1].unlocked, false);
        assert.equal(groups[1].rows[0].route, 'catalog');
        assert.equal(groups[2].rows[0].active, false);
    });
    test('misturar o 2º Estilo das Chamas como Item com o 1º do catálogo preserva a ordem', () => {
        const primary = findBreathing('chamas');
        const rows = techniqueRows({
            items: [{ ...ceuEmChamas, id: ceuEmChamas._id }],
            levels: { chamas: 4 },
            catalogRows: catalogRowsOf({ breathing: primary, breathingLevel: 4 }),
            primaryKey: primary.key,
        });
        const [group] = groupTechniquesByBreathing(rows, { primary });
        assert.deepEqual(
            group.rows.slice(0, 3).map(({ catalogId, order, source }) => [catalogId, order, source]),
            [
                ['chamas_02', 1, 'catalog'],
                ['chamas_03', 2, 'item'],
                ['chamas_04', 4, 'catalog'],
            ]
        );
    });
    test('o catálogo do Corvo preserva os ordinais sem a posição reservada a Dom Natural', () => {
        const breathing = findBreathing('corvo');
        const rows = catalogRowsOf({ breathing, breathingLevel: 4 });
        assert.deepEqual(rows.map(({ order }) => order), [1, 2, 3, 4, 5, 6]);
    });
    test('os Modos I e II do 8º Pacto mantêm a ordem mesmo sem os Itens', () => {
        const primary = findBreathing('sangue');
        const mode1 = form('mode1', '8º Pacto - Última Transfusão', {
            breathing: 'sangue',
            catalogId: 'sangue_10',
            itemKey: 'sangue.8.1',
            groupKey: 'sangue.8',
            order: 8,
        });
        const mode2 = form('mode2', '8º Pacto - Sacrifício Escarlate', {
            breathing: 'sangue',
            catalogId: 'sangue_09',
            itemKey: 'sangue.8.2',
            groupKey: 'sangue.8',
            order: 8,
        });
        const catalogRows = catalogRowsOf({ breathing: primary, breathingLevel: 1 }).filter(({ id }) =>
            ['sangue_08', 'sangue_09', 'sangue_10'].includes(id)
        );
        for (const items of [[], [mode1], [mode2], [mode2, mode1]]) {
            const rows = techniqueRows({ items, levels: { sangue: 1 }, catalogRows, primaryKey: primary.key });
            const [group] = groupTechniquesByBreathing(rows, { primary });
            assert.deepEqual(group.rows.map(({ catalogId }) => catalogId), ['sangue_08', 'sangue_10', 'sangue_09']);
            assert.deepEqual(group.rows.map(({ order }) => order), [7, 8, 8]);
            assert.ok(group.rows.every(({ route }) => route === 'catalog'));
        }
    });
    test('Forma do catálogo sem Item entra como linha de catálogo, executável', () => {
        const rows = techniqueRows({
            items: [],
            levels: {},
            catalogRows: [catRow('chamas_01')],
            primaryKey: '',
        });
        assert.equal(rows.length, 1);
        assert.equal(rows[0].route, 'catalog');
        assert.equal(rows[0].usable, true);
    });
    test('Forma do catálogo em removedCatalogIds não reaparece após exclusão do Item', () => {
        const rows = techniqueRows({
            items: [],
            levels: {
                chamas: 1,
            },
            catalogRows: [catRow('chamas_01'), catRow('chamas_02')],
            primaryKey: 'chamas',
            removedCatalogIds: ['chamas_01'],
        });
        assert.deepEqual(
            rows.map((r) => r.catalogId),
            ['chamas_02']
        );
    });
});
