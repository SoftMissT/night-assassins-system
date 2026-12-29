/**
 * DataModels das Formas como Itens: `form`, `breathing-passive` e `form-combo`.
 *
 * Os campos saem de SPEC (module/core/forms-item.mjs): um único contrato para validador, gerador e DataModel.
 * `fieldsOf` monta os campos do Foundry a partir do spec, então chave fora do spec não existe no documento
 * (o Foundry descartaria em silêncio). Recebe `f` (fábrica de campos) por parâmetro para o teste rodar no Node.
 */
import { SPEC, FORM_TYPE, PASSIVE_TYPE, COMBO_TYPE } from '../core/forms-item.mjs';
/** Converte um nó do spec em campo do Foundry (`foundry.data.fields`). */
function fieldFor(f, spec) {
    const nullable = Boolean(spec.nullable);
    switch (spec.t) {
        case 'str': {
            const initial = nullable ? null : spec.enum ? spec.enum[0] : '';
            // '' vale se o campo é `blank` ou se o enum contém ''. Com choices, o Foundry rejeitaria '' (gap, attr, mode...)
            // e o DataModel descartaria o campo inteiro (ex.: levels). Não restringe os `blank: true` declarados no SPEC.
            const blank = Boolean(spec.blank) || Boolean(spec.enum?.includes(''));
            return new f.StringField({
                required: true,
                nullable,
                blank,
                initial,
                choices: spec.enum ? [...spec.enum] : undefined,
            });
        }
        case 'int':
            return new f.NumberField({
                required: true,
                nullable,
                integer: true,
                min: spec.min,
                max: spec.max,
                initial: nullable ? null : (spec.min ?? 0),
            });
        case 'num':
            return new f.NumberField({
                required: true,
                nullable,
                integer: false,
                min: spec.min,
                initial: nullable ? null : (spec.min ?? 0),
            });
        case 'bool':
            return new f.BooleanField({
                required: true,
                initial: false,
            });
        case 'list':
            return new f.ArrayField(fieldFor(f, spec.of), {
                required: true,
                initial: [],
            });
        case 'obj':
            return new f.SchemaField(fieldsOf(f, spec.keys), {
                required: true,
                nullable,
            });
        default:
            throw new Error(`spec desconhecido: ${spec.t}`);
    }
}
/** Campos de um objeto do spec (mesma ordem e mesmas chaves do contrato). */
function fieldsOf(f, keys) {
    return Object.fromEntries(Object.entries(keys).map(([k, sub]) => [k, fieldFor(f, sub)]));
}
/** Schemas de todos os tipos. Cada chamada cria campos novos (um schema por documento). */
export function formsSchemas(f) {
    return {
        [FORM_TYPE]: fieldsOf(f, SPEC.form.keys),
        [PASSIVE_TYPE]: fieldsOf(f, SPEC['breathing-passive'].keys),
        [COMBO_TYPE]: fieldsOf(f, SPEC['form-combo'].keys),
    };
}
/** Classes para `CONFIG.Item.dataModels`. `TypeDataModel` vem do Foundry (foundry.abstract). */
export function formsDataModels(fields, TypeDataModel) {
    const make = (type) =>
        class extends TypeDataModel {
            static defineSchema() {
                return formsSchemas(fields)[type];
            }
        };
    return {
        form: make(FORM_TYPE),
        'breathing-passive': make(PASSIVE_TYPE),
        'form-combo': make(COMBO_TYPE),
    };
}
