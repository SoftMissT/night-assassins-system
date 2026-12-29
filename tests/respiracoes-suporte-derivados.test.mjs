/**
 * Derivados das Respirações de Suporte no SlayerData (real defineSchema + prepareDerivedData sobre campos de apoio, como
 * tests/dual-breathing-data.test.mjs): VIT da Concentração (L108, L288), Movimento (L109, L289), PDV máximo da Cabaça
 * Pequena (L179), Iniciativa do Copo de Chá (L260) e Ofegante com Deslocamento 0 (L60). Fonte: plans/docs-sistema/02.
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

/** Nível 12 tem Nível de Respiração 4 (progression: breathingLevel 4 no nível 12). */
const base = { level: 12, originId: 'origem_artista_marcial', attributes: { vit: 3, dex: 2, for: 2, fdv: 2, car: 1, int: 1, sab: 1 } };

test('Estágio 2 (Concentração ativa, NR 4): VIT +2 e Movimento +1,5 m (L108-L109)', () => {
    const sem = abrir(base);
    const com = abrir({ ...base, suporte: { concentracao: { ativa: true, inicioRodada: 1, fdv: 2 } } });
    assert.equal(com.derived.attributes.vit - sem.derived.attributes.vit, 2);
    assert.equal(Math.round((com.derived.movement - sem.derived.movement) * 10) / 10, 1.5);
    assert.equal(com.derived.suporte.concentracaoAtiva, true);
});

test('Estágio 3 (treino das três Cabaças e NR 4): VIT +1 e Movimento +1,5 m permanentes; somam com o Estágio 2 (L288-L289)', () => {
    const treino = { cabacaPequena: true, cabacaMedia: true, cabacaGigante: true, cha: false };
    const sem = abrir(base);
    const e3 = abrir({ ...base, suporte: { treino } });
    assert.equal(e3.derived.attributes.vit - sem.derived.attributes.vit, 1);
    assert.equal(Math.round((e3.derived.movement - sem.derived.movement) * 10) / 10, 1.5);
    const ambos = abrir({ ...base, suporte: { treino, concentracao: { ativa: true, inicioRodada: 1, fdv: 2 } } });
    assert.equal(ambos.derived.attributes.vit - sem.derived.attributes.vit, 3, 'somam (a fonte não proíbe)');
});

test('Estágio 3 não vale sem o treino completo: só a Cabaça Gigante não basta (L268)', () => {
    const sem = abrir(base);
    const parcial = abrir({ ...base, suporte: { treino: { cabacaGigante: true } } });
    assert.equal(parcial.derived.suporte.estagio3, false);
    assert.equal(parcial.derived.attributes.vit, sem.derived.attributes.vit);
});

test('VIT da Concentração não infla o PDV máximo (decisão: entra depois do máximo, como a Marca)', () => {
    const sem = abrir(base);
    const com = abrir({ ...base, suporte: { concentracao: { ativa: true, inicioRodada: 1, fdv: 2 } } });
    assert.equal(com.resources.pdv.max, sem.resources.pdv.max);
});

test('Cabaça Pequena: +2 PDV máximo (L179), e não depende da Concentração', () => {
    const sem = abrir(base);
    const com = abrir({ ...base, suporte: { treino: { cabacaPequena: true } } });
    assert.equal(com.resources.pdv.max - sem.resources.pdv.max, 2);
});

test('Copo de Chá: +2 de Iniciativa no canal de Iniciativa, com a fonte na lista (L260)', () => {
    const sem = abrir(base);
    const com = abrir({ ...base, suporte: { treino: { cha: true } } });
    assert.equal(com.derived.bonuses.iniciativa.total - sem.derived.bonuses.iniciativa.total, 2);
    assert.ok(com.derived.bonuses.iniciativa.sources.some((s) => /Olhos de Falcão/.test(s.label)));
});

test('Ofegante zera o Deslocamento (L60), mesmo com a Concentração ativa', () => {
    const parent = { statuses: new Set(['ofegante']) };
    const f = abrir({ ...base, suporte: { concentracao: { ativa: true, inicioRodada: 1, fdv: 2 } } }, parent);
    assert.equal(f.derived.movement, 0);
});
