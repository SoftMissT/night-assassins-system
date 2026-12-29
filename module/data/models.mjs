/**
 * DataModels do sistema. A camada CSB antiga usa propriedades legadas; estes
 * modelos definem o contrato novo em system.* e mantêm os quatro tipos de Actor
 * explicitamente registrados no manifesto.
 */
const TYPE_DATA_MODEL = foundry.abstract.TypeDataModel;
const { SchemaField, NumberField, StringField, BooleanField, ObjectField } = foundry.data.fields;
const number = (initial = 0, options = {}) =>
    new NumberField({
        initial,
        integer: true,
        ...options,
    });
const text = (initial = '', options = {}) =>
    new StringField({
        initial,
        ...options,
    });
const attributesSchema = () =>
    new SchemaField({
        vit: number(),
        dex: number(),
        for: number(),
        car: number(),
        fdv: number(),
        int: number(),
        sab: number(),
        vit_display: number(0, {
            persisted: false,
        }),
        dex_display: number(0, {
            persisted: false,
        }),
        for_display: number(0, {
            persisted: false,
        }),
        car_display: number(0, {
            persisted: false,
        }),
        fdv_display: number(0, {
            persisted: false,
        }),
        int_display: number(0, {
            persisted: false,
        }),
        sab_display: number(0, {
            persisted: false,
        }),
    });
const resourceSchema = () =>
    new SchemaField({
        value: number(),
        max: number(1, {
            persisted: false,
            min: 0,
        }),
        extra: number(),
        damageTaken: number(),
        damageWound: number(),
        healed: number(),
    });
const actionSchema = () =>
    new SchemaField({
        movement: number(1, {
            min: 0,
        }),
        attack: number(1, {
            min: 0,
        }),
        special: number(1, {
            min: 0,
        }),
        unique: number(1, {
            min: 0,
        }),
        reaction: number(1, {
            min: 0,
        }),
    });
export class NightAssassinsActorModel extends TYPE_DATA_MODEL {
    static defineSchema() {
        return {
            level: number(1, {
                min: 1,
                max: 20,
            }),
            attributes: attributesSchema(),
            resources: new SchemaField({
                pdv: resourceSchema(),
                pdr: resourceSchema(),
                pdk: resourceSchema(),
            }),
            actions: actionSchema(),
            statuses: new ObjectField({
                initial: {},
            }),
            resistances: new ObjectField({
                initial: [],
            }),
            notes: text(),
        };
    }
    prepareDerivedData() {
        const attributes = this.attributes;
        const pdv = this.resources.pdv ?? {};
        const pdr = this.resources.pdr ?? {};
        const pdk = this.resources.pdk ?? {};
        for (const key of ['vit', 'dex', 'for', 'car', 'fdv', 'int', 'sab']) {
            attributes[`${key}_display`] = Number(attributes[key] ?? 0);
        }
        this.resources.pdv.max = Math.max(
            1,
            Number(this.level ?? 1) +
                Number(attributes.vit_display ?? 0) +
                Number(pdv.extra ?? 0) -
                Number(pdv.damageWound ?? 0)
        );
        if (this.resources.pdr) {
            this.resources.pdr.max = Math.max(
                1,
                2 + Number(attributes.fdv_display ?? 0) + Number(pdr.extra ?? 0)
            );
        }
        if (this.resources.pdk) {
            this.resources.pdk.max = Math.max(
                1,
                Number(this.level ?? 1) +
                    Number(attributes.vit_display ?? 0) +
                    Number(pdk.extra ?? 0)
            );
        }
    }
}
export class SlayerModel extends NightAssassinsActorModel {}
export class OniModel extends NightAssassinsActorModel {
    static defineSchema() {
        const schema = super.defineSchema();
        delete schema.resources.fields.pdr;
        return schema;
    }
}
export class OniMinionModel extends OniModel {
    static defineSchema() {
        const schema = super.defineSchema();
        schema.level = number(1, {
            min: 1,
            max: 20,
        });
        return schema;
    }
}
export class NpcModel extends NightAssassinsActorModel {
    static defineSchema() {
        const schema = super.defineSchema();
        delete schema.resources.fields.pdr;
        delete schema.resources.fields.pdk;
        return schema;
    }
}
class NightAssassinsItemModel extends TYPE_DATA_MODEL {
    static defineSchema() {
        return {
            damage: text(),
            damageType: text('sem tipo'),
            critical: number(20, {
                min: 1,
                max: 20,
            }),
            actionCost: text('Ataque'),
            level: number(1, {
                min: 1,
                max: 20,
            }),
            active: new BooleanField({
                initial: true,
            }),
            description: text(),
            profiles: new ObjectField({
                initial: [],
            }),
            properties: new ObjectField({
                initial: [],
            }),
        };
    }
}
export class WeaponModel extends NightAssassinsItemModel {}
export class SpecialWeaponModel extends NightAssassinsItemModel {}
export class BreathingFormModel extends NightAssassinsItemModel {}
export class KekkijutsuModel extends NightAssassinsItemModel {}
export const ACTOR_DATA_MODELS = {
    slayer: SlayerModel,
    oni: OniModel,
    oniMinion: OniMinionModel,
    npc: NpcModel,
};
export const ITEM_DATA_MODELS = {
    weapon: WeaponModel,
    specialWeapon: SpecialWeaponModel,
    breathingForm: BreathingFormModel,
    kekkijutsu: KekkijutsuModel,
};
export function registerDataModels() {
    Object.assign(CONFIG.Actor.dataModels, ACTOR_DATA_MODELS);
    Object.assign(CONFIG.Item.dataModels, ITEM_DATA_MODELS);
}
