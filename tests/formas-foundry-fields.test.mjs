/**
 * DataModel REAL das Formas (`formsDataModels`) contra a semântica de validação do Foundry, sobre as 43 Respirações
 * (snapshot em tests/fixtures/formas-43.json, não o pacote commitado que agora tem só o patch). Roda sempre: não
 * depende de plans/docs-sistema nem de tests/helpers/source-docs.mjs.
 *
 * Por que existe: o validador do SPEC (module/core/forms-item.mjs) aceita `''` quando o enum contém `''`. O
 * StringField do Foundry com `choices` tem `blank` false por padrão e rejeita `''`. Ao vivo (Foundry 14.371) isso
 * fez o DataModel descartar os níveis de 370 Formas, os níveis de 2 combos e 7 das 14 passivas com recursos. O
 * validador do SPEC não pega isso, por isso este teste reproduz a semântica do Foundry com o stub.
 *
 * Limite: o stub (tests/helpers/foundry-fields-stub.mjs) reproduz a semântica da wiki, não o Foundry. A confirmação
 * ao vivo continua sendo do operador.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { formsDataModels } from '../module/data/forms.mjs';
import { DOCS_43 } from './helpers/formas-43.mjs';
import { SPEC, FORM_TYPE, PASSIVE_TYPE, COMBO_TYPE } from '../module/core/forms-item.mjs';
import { fieldsStub, TypeDataModelStub } from './helpers/foundry-fields-stub.mjs';
const MODELS = formsDataModels(fieldsStub, TypeDataModelStub);
const SPEC_BY_TYPE = {
    [FORM_TYPE]: SPEC.form,
    [PASSIVE_TYPE]: SPEC['breathing-passive'],
    [COMBO_TYPE]: SPEC['form-combo'],
};
const DOCS = DOCS_43.filter((d) => d.type in MODELS);
const ofType = (t) => DOCS.filter((d) => d.type === t);
const build = (doc) =>
    new MODELS[doc.type](doc.system, {
        strict: false,
    });
/** O `system` que o Foundry guardaria: uma chave por campo do documento, com o valor que o DataModel devolve. */
const modelSystem = (model, doc) =>
    Object.fromEntries(Object.keys(doc.system).map((k) => [k, model[k]]));
/**
 * Rejeições agrupadas por tipo, caminho generalizado (índices viram `[]`) e motivo, com a contagem e um exemplo.
 * Lista vazia = nenhum campo do DataModel rejeita um Item do pacote.
 */
function rejectionSummary(docs) {
    const groups = new Map();
    for (const doc of docs) {
        for (const problem of build(doc).problems) {
            const cut = problem.indexOf(': ');
            const path = problem.slice(0, cut).replace(/\[\d+\]/g, '[]');
            const key = `${doc.type} | ${path} | ${problem.slice(cut + 2)}`;
            const g = groups.get(key) ?? {
                count: 0,
                example: `${doc.name}: ${problem}`,
                key,
            };
            g.count++;
            groups.set(key, g);
        }
    }
    return [...groups.values()].map((g) => `${g.count}x ${g.key} (ex.: ${g.example})`);
}
/**
 * Confere cada nó do SPEC contra o campo que o mapeamento gera: tipo, nullable, integer e, para texto, choices e
 * blank. A regra de blank é a do mapeamento: '' vale se o SPEC declara `blank` ou se o enum contém ''. Assim um
 * `blank: true` declarado (apply.status) continua aceitando '' como no HEAD, em vez de cair no initial em silêncio.
 */
function mappingMismatches(spec, field, at, out) {
    if (Boolean(field?.nullable) !== Boolean(spec.nullable))
        out.push(`${at}: nullable ${Boolean(field?.nullable)}, SPEC ${Boolean(spec.nullable)}`);
    if (spec.t === 'str') {
        if (!(field instanceof fieldsStub.StringField)) return out.push(`${at}: não é StringField`);
        const wantBlank = Boolean(spec.blank) || Boolean(spec.enum?.includes(''));
        if (field.blank !== wantBlank)
            out.push(`${at}: blank ${field.blank}, o validador aceita '' = ${wantBlank}`);
        if (JSON.stringify(field.choices ?? null) !== JSON.stringify(spec.enum ?? null))
            out.push(`${at}: choices diferem do enum`);
    } else if (spec.t === 'int' || spec.t === 'num') {
        if (!(field instanceof fieldsStub.NumberField)) return out.push(`${at}: não é NumberField`);
        if (field.integer !== (spec.t === 'int')) out.push(`${at}: integer ${field.integer}`);
    } else if (spec.t === 'bool') {
        if (!(field instanceof fieldsStub.BooleanField)) out.push(`${at}: não é BooleanField`);
    } else if (spec.t === 'list') {
        if (!(field instanceof fieldsStub.ArrayField)) return out.push(`${at}: não é ArrayField`);
        mappingMismatches(spec.of, field.element, `${at}[]`, out);
    } else if (spec.t === 'obj') {
        if (!(field instanceof fieldsStub.SchemaField)) return out.push(`${at}: não é SchemaField`);
        for (const [k, sub] of Object.entries(spec.keys)) {
            if (!field.fields[k]) out.push(`${at}.${k}: campo ausente no DataModel`);
            else mappingMismatches(sub, field.fields[k], `${at}.${k}`, out);
        }
    }
    return out;
}
describe('Formas: DataModel contra a semântica do Foundry (sempre roda)', () => {
    test('o conjunto lido é o do pacote: 394 Formas, 122 passivas, 14 combos', () => {
        assert.equal(ofType('form').length, 394);
        assert.equal(ofType('breathing-passive').length, 122);
        assert.equal(ofType('form-combo').length, 14);
    });
    test("mapeamento: cada campo do SPEC vira o campo do Foundry com a mesma regra de '' (blank), nullable, integer e choices", () => {
        const out = [];
        for (const [type, spec] of Object.entries(SPEC_BY_TYPE)) {
            const schema = MODELS[type].defineSchema();
            for (const [k, sub] of Object.entries(spec.keys)) {
                if (!schema[k]) out.push(`${type}.${k}: campo ausente no DataModel`);
                else mappingMismatches(sub, schema[k], `${type}.${k}`, out);
            }
        }
        assert.deepEqual(out, []);
    });
    test('nenhum campo do DataModel rejeita um Item de src-packs/formas (blank, choices, nullable)', () => {
        assert.deepEqual(rejectionSummary(DOCS), []);
    });
    test('nenhuma limpeza nem fallback muda o dado: trim, min/max, campo ausente e initial no lugar do valor', () => {
        const changed = DOCS.flatMap((doc) => build(doc).cleaned.map((c) => `${doc.name}: ${c}`));
        assert.deepEqual(changed, []);
    });
    test('cada Item sai do DataModel igual ao JSON (comparação profunda: nenhum campo volta ao initial)', () => {
        const changed = DOCS.filter(
            (doc) => !isDeepStrictEqual(modelSystem(build(doc), doc), doc.system)
        ).map((d) => `${d.type}: ${d.name}`);
        assert.deepEqual(changed, []);
    });
    test('cada Forma mantém os 4 níveis, e cada variação os seus 4', () => {
        const lost = ofType('form').filter((doc) => {
            const m = build(doc);
            return (
                m.levels.length !== 4 ||
                doc.system.variants.some((v, i) => m.variants[i].levels.length !== v.levels.length)
            );
        });
        assert.deepEqual(
            lost.map((d) => d.name),
            []
        );
    });
    test('cada combo mantém os passos e os níveis (combos com dano por nível)', () => {
        const lost = ofType('form-combo').filter((doc) => {
            const m = build(doc);
            return (
                m.steps.length !== doc.system.steps.length ||
                m.levels.length !== doc.system.levels.length
            );
        });
        assert.deepEqual(
            lost.map((d) => d.name),
            []
        );
    });
    test('cada passiva com recursos mantém todos os recursos', () => {
        const withResources = ofType('breathing-passive').filter(
            (d) => d.system.resources.length > 0
        );
        assert.equal(withResources.length, 34);
        const lost = withResources.filter(
            (doc) => build(doc).resources.length !== doc.system.resources.length
        );
        assert.deepEqual(
            lost.map((d) => d.name),
            []
        );
    });
});
describe('stub de semântica Foundry (sempre roda)', () => {
    const problemsOf = (field, value) => field.check(value, 'p').problems;
    test('StringField: sem choices, blank padrão é true; com choices, padrão é false (wiki)', () => {
        assert.deepEqual(problemsOf(new fieldsStub.StringField({}), ''), []);
        assert.equal(
            problemsOf(
                new fieldsStub.StringField({
                    choices: ['a', 'b'],
                }),
                ''
            ).length,
            1
        );
    });
    test('StringField com blank true aceita "" mesmo sem "" em choices (blank é decidido antes de choices)', () => {
        assert.deepEqual(
            problemsOf(
                new fieldsStub.StringField({
                    choices: ['a', 'b'],
                    blank: true,
                }),
                ''
            ),
            []
        );
    });
    test('StringField com blank false rejeita "" mesmo com "" no enum (é o caso de gap, attr, mode e demais enums opcionais)', () => {
        assert.deepEqual(
            problemsOf(
                new fieldsStub.StringField({
                    choices: ['', 'intencional'],
                    blank: false,
                }),
                ''
            ),
            ['p: may not be a blank string']
        );
    });
    test('StringField: espaços viram "" depois do trim e são rejeitados sem blank', () => {
        assert.deepEqual(
            problemsOf(
                new fieldsStub.StringField({
                    choices: ['a'],
                }),
                '   '
            ),
            ['p: may not be a blank string']
        );
    });
    test('TypeDataModelStub: strict lança; strict false cai no initial do ArrayField quando um nível inteiro falha', () => {
        class Model extends TypeDataModelStub {
            static defineSchema() {
                const level = new fieldsStub.SchemaField({
                    gap: new fieldsStub.StringField({
                        choices: ['', 'x'],
                        blank: false,
                    }),
                });
                return {
                    levels: new fieldsStub.ArrayField(level, {
                        initial: [],
                    }),
                };
            }
        }
        assert.throws(
            () =>
                new Model({
                    levels: [
                        {
                            gap: '',
                        },
                    ],
                }),
            /rejeitou/
        );
        const lenient = new Model(
            {
                levels: [
                    {
                        gap: '',
                    },
                ],
            },
            {
                strict: false,
            }
        );
        assert.deepEqual(lenient.levels, []);
        assert.ok(lenient.problems.length >= 1);
    });
    test('TypeDataModelStub: filho inválido com initial válido entra no lugar e o contêiner não falha', () => {
        class Model extends TypeDataModelStub {
            static defineSchema() {
                return {
                    obj: new fieldsStub.SchemaField({
                        name: new fieldsStub.StringField({
                            initial: 'padrão',
                        }),
                        code: new fieldsStub.StringField({
                            choices: ['a'],
                        }),
                    }),
                };
            }
        }
        const m = new Model(
            {
                obj: {
                    name: 5,
                    code: 'a',
                },
            },
            {
                strict: false,
            }
        );
        assert.deepEqual(m.obj, {
            name: 'padrão',
            code: 'a',
        });
        assert.equal(m.problems.length, 1);
    });
});
