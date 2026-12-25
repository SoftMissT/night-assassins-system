/**
 * DataModels das Formas como Itens: `form`, `breathing-passive` e `form-combo`.
 *
 * Os campos saem de KEYS (module/core/forms-item.mjs). `formsSchemas` recusa campo sem definição e
 * definição sobrando, então o que o build grava é exatamente o que o documento aceita. Recebe `fields`
 * por parâmetro (sem `foundry` global) para o teste rodar no Node.
 */
import { KEYS, MANEUVER_KEYS, MANEUVER_MODES, MECHANICS, PASSIVE_KINDS } from '../core/forms-item.mjs';

const sameKeys = (where, expected, defs) => {
    const have = Object.keys(defs);
    const missing = expected.filter((k) => !have.includes(k));
    const extra = have.filter((k) => !expected.includes(k));
    if (missing.length || extra.length) {
        throw new Error(`schema ${where} diverge de KEYS: faltam [${missing}], sobram [${extra}]`);
    }
    return defs;
};

/** Schemas de todos os tipos. Cada chamada cria campos novos (um schema por documento). */
export function formsSchemas(f) {
    const str = () => new f.StringField({ required: true, nullable: false, blank: true, initial: '' });
    const bool = () => new f.BooleanField({ required: true, initial: false });
    const int = (min, max) => new f.NumberField({ required: true, nullable: false, integer: true, min, max, initial: min });
    const intOrNull = (min) => new f.NumberField({ required: true, nullable: true, integer: true, min, initial: null });
    const strList = () => new f.ArrayField(new f.StringField({ required: true, blank: true }), { required: true, initial: [] });

    const maneuver = () =>
        new f.SchemaField(
            sameKeys('maneuver', KEYS.maneuver, {
                label: str(),
                mode: new f.StringField({ required: true, choices: MANEUVER_MODES, initial: 'one' }),
                keys: new f.ArrayField(new f.StringField({ required: true, choices: MANEUVER_KEYS }), { required: true, initial: [] }),
            }),
        );

    const level = () =>
        new f.SchemaField(
            sameKeys('level', KEYS.level, {
                level: int(1, 4),
                gap: str(),
                pdr: intOrNull(0),
                mechanic: new f.StringField({ required: true, nullable: true, choices: MECHANICS, initial: 'texto' }),
                damage: str(),
                damageTypes: strList(),
                test: str(),
                apply: str(),
                buff: str(),
                resource: str(),
                limits: str(),
                note: str(),
            }),
        );

    const variant = () =>
        new f.SchemaField(
            sameKeys('variant', KEYS.variant, {
                label: str(),
                maneuver: maneuver(),
                levels: new f.ArrayField(level(), { required: true, initial: [] }),
                note: str(),
            }),
        );

    const effect = () => new f.SchemaField(sameKeys('effect', KEYS.effect, { name: str(), note: str() }));
    const step = () => new f.SchemaField(sameKeys('step', KEYS.step, { form: str(), role: str(), note: str() }));

    return {
        form: sameKeys('form', KEYS.form, {
            breathing: str(),
            catalogId: str(),
            order: int(1, 99),
            name: str(),
            nameJp: str(),
            sheet: str(),
            maneuver: maneuver(),
            requiredBreathingLevel: int(1, 4),
            levelsShared: bool(),
            note: str(),
            levels: new f.ArrayField(level(), { required: true, initial: [] }),
            variants: new f.ArrayField(variant(), { required: true, initial: [] }),
            effects: new f.ArrayField(effect(), { required: true, initial: [] }),
            uncertain: strList(),
        }),
        'breathing-passive': sameKeys('breathing-passive', KEYS['breathing-passive'], {
            breathing: str(),
            order: int(0, 999),
            name: str(),
            nameJp: str(),
            sheet: str(),
            kind: new f.StringField({ required: true, choices: PASSIVE_KINDS, initial: 'referencia' }),
            note: str(),
            effects: new f.ArrayField(effect(), { required: true, initial: [] }),
            uncertain: strList(),
        }),
        'form-combo': sameKeys('form-combo', KEYS['form-combo'], {
            breathing: str(),
            order: int(0, 999),
            name: str(),
            sheet: str(),
            steps: new f.ArrayField(step(), { required: true, initial: [] }),
            fixedCost: intOrNull(0),
            costUnit: str(),
            limit: str(),
            requires: str(),
            finisher: str(),
            note: str(),
            uncertain: strList(),
        }),
    };
}

/** Classes para `CONFIG.Item.dataModels`. `fields` e `TypeDataModel` vêm do Foundry (foundry.data.fields / foundry.abstract). */
export function formsDataModels(fields, TypeDataModel) {
    const make = (type) =>
        class extends TypeDataModel {
            static defineSchema() {
                return formsSchemas(fields)[type];
            }
        };
    return {
        form: make('form'),
        'breathing-passive': make('breathing-passive'),
        'form-combo': make('form-combo'),
    };
}
