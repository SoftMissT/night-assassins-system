/** Catálogo inicial das armas normais oficiais do legado CSB. */
const profile = (
    name,
    fixed,
    attributes = [],
    damageTypes = ['cortante'],
    critical = 20,
    extra = {}
) => ({
    name,
    fixed,
    dice: '',
    attributes,
    damageTypes,
    critical,
    ...extra,
});
const choice = (key, multiplier = 0.5) => ({
    key,
    multiplier,
    choice: true,
});
const additive = (key, multiplier = 0.5) => ({
    key,
    multiplier,
    choice: false,
});
export const NORMAL_WEAPON_CATALOG = Object.freeze([
    {
        name: 'Arco Longo',
        critical: 20,
        profiles: [
            profile('até 5m', 3, [additive('DEX')], ['perfurante']),
            profile('até 10m', 4, [additive('DEX')], ['perfurante']),
            profile('até 20m', 5, [additive('DEX')], ['perfurante']),
        ],
        description: 'Arco de distância variável.',
        properties: ['Municiada 1', 'Manejável', 'Precisão'],
    },
    {
        name: 'Balestra',
        critical: 20,
        profiles: [
            profile('até 7m', 4, [additive('DEX')], ['perfurante']),
            profile('até 15m', 5, [additive('DEX')], ['perfurante']),
        ],
        description: 'Besta de precisão.',
        properties: ['Municiada 1', 'Manejável', 'Precisão'],
    },
    {
        name: 'Bastão Retrátil',
        critical: 19,
        profiles: [profile('Ataque Base', 3, [choice('DEX'), choice('FOR')], ['concussivo'], 19)],
        description: 'Bastão com extensão de alcance.',
        properties: ['Acuidade'],
    },
    {
        name: 'Chicote',
        critical: 20,
        profiles: [profile('Ataque Base', 3, [additive('DEX')], ['cortante'])],
        description: 'Arma de alcance variável.',
        properties: ['Manejável'],
    },
    {
        name: 'Cutelos Gêmeos',
        critical: 20,
        profiles: [profile('Ataque Base', 4, [choice('DEX'), choice('FOR')], ['cortante'])],
        description: 'Duas lâminas curtas.',
        properties: ['Acuidade', 'Aparo'],
    },
    {
        name: 'Double Blade',
        critical: 19,
        profiles: [
            profile('Ryōtō', 5, [], ['cortante', 'perfurante'], 19, {
                attackAttributes: ['FOR', 'DEX'],
            }),
        ],
        description: 'Lâmina dupla.',
        properties: ['Ryōtō', 'Acuidade'],
    },
    {
        name: 'Escopeta Cano Duplo',
        critical: 19,
        profiles: [
            profile('até 3m', 8, [additive('DEX', 1)], ['perfurante'], 19),
            profile('até 6m', 6, [additive('DEX', 1)], ['perfurante']),
            profile('até 12m', 6, [additive('DEX', 1)], ['perfurante'], 19),
        ],
        description: 'Dois canos e alcance escalonado.',
        properties: ['Municiada'],
    },
    {
        name: 'Katana',
        critical: 20,
        profiles: [
            profile('Nitoryu', 5, [], ['cortante', 'perfurante'], 20, {
                attackAttributes: ['FOR', 'DEX'],
            }),
            profile('Morote', 7, [], ['cortante', 'perfurante'], 20, {
                attackAttributes: ['FOR', 'DEX'],
            }),
        ],
        description: 'Katana com modos Nitoryu e Morote.',
        properties: ['Acuidade', 'Morote'],
    },
    {
        name: 'Katana Serrilhada',
        critical: 20,
        profiles: [
            profile('Nitoryu', 5, [], ['cortante', 'perfurante'], 20, {
                attackAttributes: ['FOR', 'DEX'],
            }),
            profile('Ryōtō', 7, [], ['cortante', 'perfurante'], 20, {
                attackAttributes: ['FOR', 'DEX'],
            }),
        ],
        description: 'Katana serrilhada para cortes consecutivos.',
        properties: ['Acuidade', 'Morote'],
    },
    {
        name: 'Manoplas / Soqueiras',
        critical: 20,
        profiles: [
            profile('Nitoryu', 3, [choice('DEX'), choice('FOR')], ['concussivo']),
            profile('Ryōtō', 3, [choice('DEX'), choice('FOR')], ['concussivo']),
        ],
        description: 'Arma de combate desarmado.',
        properties: ['Acuidade', 'Nitoryu', 'Ryōtō'],
    },
    {
        name: 'Naginata',
        critical: 20,
        profiles: [
            profile('Ataque Base', 4, [choice('DEX'), choice('FOR')], ['cortante', 'perfurante']),
        ],
        description: 'Arma longa de corte e perfuração.',
        properties: ['Acuidade'],
    },
    {
        name: 'Rapieira',
        critical: 19,
        profiles: [profile('Ataque Base', 3, [additive('DEX')], ['perfurante'], 19)],
        description: 'Lâmina fina e precisa.',
        properties: ['Acuidade'],
    },
    {
        name: 'Rifle',
        critical: 18,
        profiles: [
            profile('até 10m', 6, [additive('DEX')], ['perfurante'], 18),
            profile('até 20m', 7, [additive('DEX')], ['perfurante'], 18),
            profile('até 30m', 8, [additive('DEX')], ['perfurante'], 18),
        ],
        description: 'Arma de fogo de longo alcance.',
        properties: ['Municiada', 'Precisão'],
    },
    {
        name: 'Tetsubo',
        critical: 19,
        profiles: [profile('Ataque Base', 7, [], ['concussivo'], 19)],
        description: 'Clava pesada.',
        properties: ['Pesada'],
    },
    {
        name: 'Fuuma Shuriken',
        critical: 19,
        profiles: [
            profile('corpo a corpo', 3, [additive('DEX')], ['cortante'], 19),
            profile('de arremesso', 4, [additive('DEX', 1)], ['cortante', 'perfurante'], 19),
        ],
        description: 'Shuriken de grande porte.',
        properties: ['Arremesso'],
    },
]);
export function weaponDefinitionToItemData(definition) {
    const first = definition.profiles[0];
    return {
        name: definition.name,
        type: 'weapon',
        img: 'icons/skills/melee/strike-sword-red.webp',
        system: {
            kind: 'weapon',
            damage: first.dice,
            damageType: first.damageTypes.join(','),
            critical: definition.critical,
            actionCost: 'Ataque',
            level: 1,
            active: true,
            description: definition.description,
            profiles: definition.profiles,
            properties: definition.properties,
        },
    };
}
export function normalWeaponItemData() {
    return NORMAL_WEAPON_CATALOG.map(weaponDefinitionToItemData);
}
