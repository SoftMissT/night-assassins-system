/**
 * Slayer data of "Usuário de Duas Respirações": real defineSchema + prepareDerivedData over small field stand-ins.
 * Proves the defaults and the derivation, not Foundry's own validation.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLASS_IDS } from '../module/core/classes.mjs';
import { newTurnState } from '../module/core/dual-breathing.mjs';
class Field {
    constructor(options = {}) {
        this.options = options;
    }
    fill(value) {
        return structuredClone(value === undefined ? this.options.initial : value);
    }
}
class SchemaField extends Field {
    constructor(fields) {
        super();
        this.fields = fields;
    }
    fill(value = {}) {
        return Object.fromEntries(
            Object.entries(this.fields).map(([key, field]) => [key, field.fill(value[key])])
        );
    }
}
class ArrayField extends Field {
    constructor(element) {
        super();
        this.element = element;
    }
    fill(value = []) {
        return value.map((entry) => this.element.fill(entry));
    }
}
globalThis.foundry = {
    abstract: {
        TypeDataModel: class {},
    },
    data: {
        fields: {
            SchemaField,
            ArrayField,
            NumberField: Field,
            BooleanField: Field,
            ObjectField: Field,
            HTMLField: Field,
            StringField: class extends Field {
                fill(value) {
                    return super.fill(value) ?? '';
                }
            },
        },
    },
};
const { SlayerData } = await import('../module/data/slayer.mjs');
const schema = new SchemaField(SlayerData.defineSchema());
/** Opens a sheet stored as `source`: missing keys take the schema defaults. */
function open(source = {}) {
    const data = Object.assign(new SlayerData(), schema.fill(source));
    data.prepareDerivedData();
    return data;
}
const DUAL = CLASS_IDS.duasRespiracoes;
const kim = (extra = {}) =>
    open({
        level: 6,
        classId: DUAL,
        breathing: 'metal',
        secondaryBreathing: 'sangue',
        ...extra,
    });
const hwan = (extra = {}) =>
    open({
        level: 6,
        classId: DUAL,
        breathing: 'chamas',
        secondaryBreathing: 'neve',
        ...extra,
    });
const EMPTY_PAIR = {
    compat: '',
    source: '',
    pending: false,
    cost: {
        pdr: 0,
        pdv: 0,
    },
};
const NO_SLOTS = {
    menor: 0,
    derivada: 0,
    composta: 0,
};
test('Forjado na Batalha modifica totais da ficha e Magnetismo acompanha FOR ou VIT finais', () => {
    for (const [hits, forBonus, fdvBonus] of [[0, 0, 0], [1, 1, 0], [2, 1, 1], [3, 2, 1], [4, 2, 2]]) {
        const actor = open({
            level: 6,
            classId: DUAL,
            breathing: 'sangue',
            secondaryBreathing: 'metal',
            attributes: { for: 5, vit: 4, fdv: 3 },
            breathingResources: { 'acertos-forjados': hits },
            passives: { forjaMetal: { turnos: 4 } },
        });
        assert.equal(actor.derived.attributes.for, 5 + forBonus);
        assert.equal(actor.derived.attributes.fdv, 3 + fdvBonus);
        assert.equal(actor.derived.breathingTrackers.states.find((s) => s.key === 'magnetismo').active, hits > 0);
        const fonteFor = actor.derived.attributeSources.for.find((s) => s.label === 'Forjado na Batalha');
        assert.equal(fonteFor?.value ?? 0, forBonus);
    }
    const depois = open({
        level: 6,
        breathing: 'metal',
        attributes: { for: 5, vit: 6, fdv: 3 },
        breathingResources: { 'acertos-forjados': 4 },
    });
    assert.equal(depois.derived.attributes.for, 5, 'contador guardado sem duração não altera FOR');
    assert.equal(depois.derived.attributes.fdv, 3);
    assert.equal(depois.derived.breathingTrackers.states.find((s) => s.key === 'magnetismo').active, true);
});
test('ficha antiga sem os campos abre com os padrões vazios', () => {
    const data = open({
        level: 8,
        breathing: 'chamas',
        passives: {
            toxicWound: 2,
        },
    });
    assert.equal(data.classId, '');
    assert.equal(data.secondaryBreathing, '');
    assert.deepEqual(data.customSecondaryBreathing, {
        name: '',
        description: '',
        forms: [],
    });
    assert.deepEqual(data.breathingPair, {
        compat: '',
        compatNote: '',
        approved: false,
    });
    assert.deepEqual(data.variations, []);
    assert.equal(data.passives.toxicWound, 2);
    assert.deepEqual(data.passives.dual, newTurnState());
    assert.equal(data.derived.breathing.key, 'chamas');
    assert.equal(data.derived.secondaryBreathing, null);
    assert.equal(data.derived.secondaryLevel, 0);
    assert.deepEqual(data.derived.variationSlots, NO_SLOTS);
    assert.deepEqual(data.derived.breathingPair, EMPTY_PAIR);
});
test('Kim (Metal + Sangue): compatível, +1 PDR', () => {
    const { derived } = kim();
    assert.equal(derived.breathing.key, 'metal');
    assert.equal(derived.secondaryBreathing.key, 'sangue');
    assert.equal(derived.secondaryLevel, 2);
    assert.deepEqual(derived.variationSlots, {
        menor: 2,
        derivada: 0,
        composta: 0,
    });
    assert.deepEqual(derived.breathingPair, {
        compat: 'compativel',
        source: 'tabela',
        pending: false,
        cost: {
            pdr: 1,
            pdv: 0,
        },
    });
});
test('Hwan (Chamas + Neve): incompatível, +2 PDR e +2 PDV', () => {
    const { derived } = hwan();
    assert.equal(derived.secondaryBreathing.key, 'neve');
    assert.equal(derived.secondaryLevel, 2);
    assert.deepEqual(derived.breathingPair, {
        compat: 'incompativel',
        source: 'tabela',
        pending: false,
        cost: {
            pdr: 2,
            pdv: 2,
        },
    });
});
test('nível da Secundária e vagas de Variação por nível', () => {
    const rows = [
        [1, 0, 0, 0, 0],
        [2, 1, 0, 0, 0],
        [4, 1, 1, 0, 0],
        [6, 2, 2, 0, 0],
        [8, 2, 2, 1, 0],
        [10, 3, 2, 1, 0],
        [12, 3, 2, 1, 1],
        [14, 4, 2, 1, 1],
    ];
    for (const [level, secondary, menor, derivada, composta] of rows) {
        const { derived } = kim({
            level,
        });
        assert.equal(derived.secondaryLevel, secondary, `nível ${level}`);
        assert.deepEqual(
            derived.variationSlots,
            {
                menor,
                derivada,
                composta,
            },
            `nível ${level}`
        );
    }
});
test('a decisão do Mestre vence a tabela, nos dois sentidos', () => {
    assert.deepEqual(
        kim({
            breathingPair: {
                compat: 'incompativel',
            },
        }).derived.breathingPair,
        {
            compat: 'incompativel',
            source: 'mestre',
            pending: false,
            cost: {
                pdr: 2,
                pdv: 2,
            },
        }
    );
    assert.deepEqual(
        hwan({
            breathingPair: {
                compat: 'compativel',
            },
        }).derived.breathingPair,
        {
            compat: 'compativel',
            source: 'mestre',
            pending: false,
            cost: {
                pdr: 1,
                pdv: 0,
            },
        }
    );
});
test('sem Secundária, a decisão guardada do Mestre não gera par nem custo', () => {
    const { derived } = kim({
        secondaryBreathing: '',
        breathingPair: {
            compat: 'incompativel',
        },
    });
    assert.deepEqual(derived.breathingPair, EMPTY_PAIR);
});
test('par fora da tabela fica pendente do Mestre; Secundária própria é resolvida', () => {
    const custom = {
        name: 'Eclipse',
        description: '',
        forms: [
            {
                id: 'e1',
                name: 'Corte',
            },
        ],
    };
    const { derived } = kim({
        secondaryBreathing: 'Eclipse',
        customSecondaryBreathing: custom,
    });
    assert.equal(derived.secondaryBreathing.name, 'Eclipse');
    assert.deepEqual(derived.breathingPair, {
        compat: '',
        source: 'indefinida',
        pending: true,
        cost: {
            pdr: 0,
            pdv: 0,
        },
    });
});
test('Secundária guardada sem a classe: nível 0 e nenhuma vaga', () => {
    for (const classId of ['', CLASS_IDS.kakushi]) {
        const { derived } = kim({
            level: 20,
            classId,
        });
        assert.equal(derived.secondaryLevel, 0);
        assert.deepEqual(derived.variationSlots, NO_SLOTS);
    }
});
test('Variação registrada nasce sem aprovação do Mestre e usa os termos do núcleo', () => {
    const [variation] = kim({
        variations: [
            {
                id: 'v1',
                name: 'Corte Rubro',
            },
        ],
    }).variations;
    assert.equal(variation.approved, false);
    assert.deepEqual(
        [variation.type, variation.baseBreathing, variation.influenceBreathing],
        ['menor', 'primaria', 'secundaria']
    );
    assert.deepEqual(variation.traits, []);
    assert.deepEqual(schema.fields.breathingPair.fields.compat.options.choices, [
        '',
        'compativel',
        'incompativel',
    ]);
});
