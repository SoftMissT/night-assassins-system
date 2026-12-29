/**
 * Stub mínimo de `foundry.data.fields` e de `TypeDataModel` para testar o DataModel REAL das Formas
 * (`formsDataModels` em module/data/forms.mjs) sem o Foundry. Roda no Node, sempre.
 *
 * Reproduz só a semântica de validação que o DataModel de Formas usa, segundo a wiki da API do Foundry
 * (DataModel e DataField: `required`, `nullable`, `blank`, `initial`, e a etapa cleanData):
 * - Limpeza silenciosa (cleanData): StringField faz `trim` (padrão); NumberField limita a `min`/`max`; campo
 *   ausente recebe o `initial`. Não rejeita o documento, mas muda o dado: vai para `cleaned`.
 * - Rejeição: StringField com `blank` false rejeita `''`. Com `blank` true, `''` passa sem olhar `choices` (a wiki
 *   diz que `blank` é decidido em `_validateSpecial`, antes de `choices`). `choices` restringe os demais valores.
 *   `nullable` aceita null. NumberField exige inteiro quando `integer`. SchemaField é strict (chave fora é erro).
 * - `blank` padrão: true SEM `choices`, false COM `choices` (wiki). Os campos de Formas passam `blank`.
 * - Fallback (strict:false) é INFERIDO, NÃO é da wiki: quando um filho falha, o contêiner tenta o `initial` do filho;
 *   se válido, entra no lugar e a rejeição fica registrada. Se não, a falha sobe e o contêiner tenta o próprio
 *   `initial` na posição dele (no ArrayField, `[]`). Calibrado com os números medidos ao vivo no Foundry 14.371:
 *   370/370 Formas sem níveis, 7 de 14 passivas sem recursos, 2 combos sem níveis e os cinco campos do Rengoku.
 *   Esse fallback só muda o que os testes medem ANTES da correção. Depois dela não há rejeição, então não há fallback.
 *
 * Limites: (1) não é o Foundry; se a wiki ou o Foundry real divergirem daqui, corrija aqui e confirme ao vivo.
 * (2) O `initial` default de um SchemaField sem `initial` explícito é montado com os `initial` dos filhos; não foi
 * confirmado se o Foundry usa `null` para um SchemaField `nullable`.
 */
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Resultado de validar um valor. `ok` = aceito (depois de fallback); `problems` = toda rejeição encontrada. */
const result = (value, { ok = true, problems = [], cleaned = [] } = {}) => ({
    ok,
    value,
    problems,
    cleaned,
});
class DataField {
    constructor(options = {}) {
        this.nullable = options.nullable === true;
        this.initialOption = options.initial;
    }
    /** Valor inicial do campo: o que o Foundry usa quando o campo está ausente ou precisa de fallback. */
    getInitial() {
        return this.initialOption;
    }
    /** Valida `value` no caminho `path`. Subclasses implementam `checkValue` para valores não nulos e não ausentes. */
    check(value, path) {
        if (value === null) {
            return this.nullable
                ? result(null)
                : result(null, {
                      ok: false,
                      problems: [`${path}: não pode ser null`],
                  });
        }
        if (value === undefined)
            return result(this.getInitial(), {
                cleaned: [`${path}: ausente, preenchido com o initial`],
            });
        return this.checkValue(value, path);
    }
}
/**
 * Valida um filho dentro do contêiner. Se falhar, tenta o `initial` do filho: se válido, entra no lugar e a rejeição
 * continua registrada (`ok` true). Se não, devolve a falha (`ok` false) para o contêiner propagar.
 */
function resolveChild(field, value, path) {
    const r = field.check(value, path);
    if (r.ok) return r;
    const fallback = field.check(field.getInitial(), path);
    if (fallback.ok)
        return result(fallback.value, {
            ok: true,
            problems: r.problems,
            cleaned: [...r.cleaned, `${path}: rejeitado, Foundry usou o initial`],
        });
    return result(r.value, {
        ok: false,
        problems: r.problems,
        cleaned: r.cleaned,
    });
}
class StringField extends DataField {
    constructor(options = {}) {
        super(options);
        this.choices = options.choices;
        this.blank = options.blank ?? this.choices === undefined;
        this.trim = options.trim ?? true;
    }
    getInitial() {
        if (this.initialOption !== undefined) return this.initialOption;
        return this.nullable ? null : '';
    }
    checkValue(value, path) {
        if (typeof value !== 'string')
            return result(value, {
                ok: false,
                problems: [`${path}: precisa ser texto (veio ${typeof value})`],
            });
        const cleaned = [];
        const text = this.trim ? value.trim() : value;
        if (text !== value)
            cleaned.push(`${path}: trim ${JSON.stringify(value)} -> ${JSON.stringify(text)}`);
        if (text === '') {
            return this.blank
                ? result(text, {
                      cleaned,
                  })
                : result(text, {
                      ok: false,
                      problems: [`${path}: may not be a blank string`],
                      cleaned,
                  });
        }
        if (this.choices && !this.choices.includes(text)) {
            return result(text, {
                ok: false,
                problems: [`${path}: valor fora de choices: ${JSON.stringify(text)}`],
                cleaned,
            });
        }
        return result(text, {
            cleaned,
        });
    }
}
class NumberField extends DataField {
    constructor(options = {}) {
        super(options);
        this.integer = options.integer === true;
        this.min = options.min;
        this.max = options.max;
    }
    getInitial() {
        if (this.initialOption !== undefined) return this.initialOption;
        return this.nullable ? null : (this.min ?? 0);
    }
    checkValue(value, path) {
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            return result(value, {
                ok: false,
                problems: [`${path}: precisa ser número (veio ${JSON.stringify(value)})`],
            });
        }
        if (this.integer && !Number.isInteger(value))
            return result(value, {
                ok: false,
                problems: [`${path}: precisa ser inteiro: ${value}`],
            });
        let cleaned = value;
        if (this.min !== undefined && cleaned < this.min) cleaned = this.min;
        if (this.max !== undefined && cleaned > this.max) cleaned = this.max;
        return result(cleaned, {
            cleaned:
                cleaned !== value
                    ? [`${path}: fora de min/max, limpo de ${value} para ${cleaned}`]
                    : [],
        });
    }
}
class BooleanField extends DataField {
    getInitial() {
        return this.initialOption ?? false;
    }
    checkValue(value, path) {
        return typeof value === 'boolean'
            ? result(value)
            : result(value, {
                  ok: false,
                  problems: [`${path}: precisa ser booleano`],
              });
    }
}
class ArrayField extends DataField {
    constructor(element, options = {}) {
        super(options);
        this.element = element;
    }
    getInitial() {
        return this.initialOption ?? [];
    }
    checkValue(value, path) {
        if (!Array.isArray(value))
            return result(value, {
                ok: false,
                problems: [`${path}: precisa ser lista`],
            });
        const problems = [];
        const cleaned = [];
        const out = [];
        let ok = true;
        value.forEach((v, i) => {
            const r = resolveChild(this.element, v, `${path}[${i}]`);
            problems.push(...r.problems);
            cleaned.push(...r.cleaned);
            out.push(r.value);
            if (!r.ok) ok = false;
        });
        return result(out, {
            ok,
            problems,
            cleaned,
        });
    }
}
class SchemaField extends DataField {
    constructor(fields, options = {}) {
        super(options);
        this.fields = fields;
    }
    getInitial() {
        if (this.initialOption !== undefined) return this.initialOption;
        return Object.fromEntries(Object.entries(this.fields).map(([k, f]) => [k, f.getInitial()]));
    }
    checkValue(value, path) {
        if (!isPlainObject(value))
            return result(value, {
                ok: false,
                problems: [`${path}: precisa ser objeto`],
            });
        const problems = [];
        const cleaned = [];
        let ok = true;
        for (const k of Object.keys(value)) {
            if (!(k in this.fields)) {
                problems.push(`${path}: chave fora do schema: ${k}`);
                ok = false;
            }
        }
        const out = {};
        for (const [k, f] of Object.entries(this.fields)) {
            if (!(k in value)) {
                out[k] = f.getInitial();
                cleaned.push(`${path}.${k}: ausente, preenchido com o initial`);
                continue;
            }
            const r = resolveChild(f, value[k], `${path}.${k}`);
            problems.push(...r.problems);
            cleaned.push(...r.cleaned);
            out[k] = r.value;
            if (!r.ok) ok = false;
        }
        return result(out, {
            ok,
            problems,
            cleaned,
        });
    }
}
/** O mesmo objeto `f` que `formsSchemas(f)` recebe, com as classes acima. */
export const fieldsStub = Object.freeze({
    StringField,
    NumberField,
    BooleanField,
    ArrayField,
    SchemaField,
});
/**
 * Base de DataModel com a construção do Foundry. `strict` (padrão true) lança se houver qualquer rejeição. Com
 * `strict: false`, cada campo entra pelo fallback acima; um campo que falha até no `initial` vai para o `initial` dele
 * e a rejeição fica em `problems`. Limpezas ficam em `cleaned`. Documento que sai igual ao JSON tem as duas listas vazias.
 */
export class TypeDataModelStub {
    constructor(source = {}, options = {}) {
        const strict = options.strict !== false;
        const fields = this.constructor.defineSchema();
        this.problems = [];
        this.cleaned = [];
        for (const k of Object.keys(source)) {
            if (!(k in fields)) this.problems.push(`${k}: chave fora do schema do documento`);
        }
        for (const [key, field] of Object.entries(fields)) {
            const r =
                key in source
                    ? resolveChild(field, source[key], key)
                    : result(field.getInitial(), {
                          cleaned: [`${key}: ausente, preenchido com o initial`],
                      });
            this.problems.push(...r.problems);
            this.cleaned.push(...r.cleaned);
            this[key] = r.ok ? r.value : field.getInitial();
        }
        if (strict && this.problems.length)
            throw new Error(`DataModel rejeitou o documento: ${this.problems.join('; ')}`);
    }
}
