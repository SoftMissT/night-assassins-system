/**
 * Derivados da ficha Slayer para o QA da Parte A: -2 DEX da Forma Proibida da Lua (Respiração da Lua.md L64-86) e o
 * máximo de Almas Ceifadas (CAR + Nível de Respiração). Real defineSchema + prepareDerivedData sobre campos de apoio.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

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

/** Ficha aberta com `source`; `parent` opcional (para o Ofegante, que o derivado lê de parent.statuses). */
function abrir(source = {}, parent = null) {
    const data = Object.assign(new SlayerData(), schema.fill(source));
    if (parent) data.parent = parent;
    data.prepareDerivedData();
    return data;
}


const base = { level: 12, originId: 'origem_artista_marcial', attributes: { vit: 3, dex: 4, for: 2, fdv: 2, car: 1, int: 1, sab: 1 } };

test('Forma Proibida da Lua: a DEX efetiva cai 2 com a penalidade e volta sem ela', () => {
    const sem = abrir(base);
    const com = abrir({ ...base, luaPenalidadeDex: -2 });
    assert.equal(com.derived.attributes.dex, sem.derived.attributes.dex - 2);
    assert.ok(com.derived.movement < sem.derived.movement, 'o Deslocamento, que usa DEX, também cai');
    assert.equal(abrir({ ...base, luaPenalidadeDex: 0 }).derived.attributes.dex, sem.derived.attributes.dex);
});

test('Forma Proibida da Lua: só a DEX muda e nunca fica abaixo de 0', () => {
    const sem = abrir(base).derived.attributes;
    const com = abrir({ ...base, luaPenalidadeDex: -2 }).derived.attributes;
    for (const a of ['vit', 'for', 'fdv', 'car', 'int', 'sab']) assert.equal(com[a], sem[a], a);
    const baixa = { ...base, attributes: { ...base.attributes, dex: 0 } };
    assert.ok(abrir({ ...baixa, luaPenalidadeDex: -2 }).derived.attributes.dex >= 0);
});

test('Almas Ceifadas: o máximo na ficha é CAR + Nível de Respiração', () => {
    const f = abrir({ ...base, breathing: 'sombras' });
    const almas = f.derived.breathingTrackers.resources.find((r) => r.key === 'almas-ceifadas');
    assert.ok(almas, 'recurso presente');
    assert.equal(almas.max, f.derived.attributes.car + 4, 'Nível de Respiração 4 no nível 12');
});
