/**
 * Kekkijutsu creation rules from `plans/docs-sistema/11 - Onis e Kekkijutsu/
 * Guia de Criação de Kekkijutsu do Mestre.md`.
 * Only the tabulated damage costs are automated; status/area/extra costs stay
 * as a manual field because the guide does not give them a closed table.
 */
export const KEKKIJUTSU_SCALES = Object.freeze([
    {
        id: 'minion',
        name: 'Minion',
        cdBonus: 0,
    },
    {
        id: 'oni_comum',
        name: 'Oni Comum',
        cdBonus: 0,
    },
    {
        id: 'elite',
        name: 'Elite',
        cdBonus: 1,
    },
    {
        id: 'subchefe',
        name: 'Subchefe',
        cdBonus: 1,
    },
    {
        id: 'boss_missao',
        name: 'Boss de Missão',
        cdBonus: 2,
    },
    {
        id: 'boss_arco',
        name: 'Boss de Arco',
        cdBonus: 2,
    },
    {
        id: 'boss_campanha',
        name: 'Boss de Campanha',
        cdBonus: 3,
    },
    {
        id: 'lua_inferior',
        name: 'Lua Inferior',
        cdBonus: 3,
    },
    {
        id: 'lua_superior',
        name: 'Lua Superior',
        cdBonus: 4,
    },
    {
        id: 'rei_oni',
        name: 'Rei Oni',
        cdBonus: 5,
    },
]);
export const KEKKIJUTSU_TYPES = Object.freeze([
    'Dano',
    'Status',
    'Controle',
    'Mobilidade',
    'Defesa',
    'Campo',
    'Anticura',
    'Invocação',
    'Ilusão',
    'Domínio',
]);
export const KEKKIJUTSU_WOUNDS = Object.freeze([
    'Ira',
    'Inveja',
    'Medo',
    'Tristeza',
    'Arrogância',
    'Gula',
    'Vergonha',
    'Luto',
    'Outra',
]);
export const KEKKIJUTSU_ATTRIBUTES = Object.freeze([
    'FOR',
    'DEX',
    'VIT',
    'INT',
    'SAB',
    'CAR',
    'FDV',
]);
export const KEKKIJUTSU_CASTING = Object.freeze(['INT', 'SAB', 'CAR']);
export const KEKKIJUTSU_ACTIONS = Object.freeze([
    'Ação de Ataque',
    'Ação Especial',
    'Ação de Movimento',
    'Reação',
    'Ação Completa',
    'Ação Única',
    'Ação Lendária',
    'Ação de Covil',
    'Ação de Vilão',
]);
export const KEKKIJUTSU_DICE = Object.freeze(['d4', 'd6', 'd8', 'd10', 'd12']);
/** Cost by damage type and die, first die only. Extra dice cost +1 each. */
export const KEKKIJUTSU_DAMAGE = Object.freeze({
    cortante: {
        name: 'Cortante',
        costs: [1, 2, 3, 4, 5],
    },
    perfurante: {
        name: 'Perfurante',
        costs: [1, 2, 3, 4, 5],
    },
    concussao: {
        name: 'Concussão',
        costs: [1, 2, 3, 4, 5],
    },
    sonoro: {
        name: 'Sonoro',
        costs: [2, 3, 4, 5, 7],
    },
    trovejante: {
        name: 'Trovejante',
        costs: [2, 3, 4, 5, 7],
    },
    necrotico: {
        name: 'Necrótico',
        costs: [3, 4, 5, 6, 8],
    },
    ferida: {
        name: 'Ferida',
        costs: [3, 4, 5, 6, 8],
    },
});
export const KEKKIJUTSU_LIMITATIONS = Object.freeze([
    {
        id: 'alvo_ferido',
        name: 'Exige alvo ferido',
        reduction: 1,
    },
    {
        id: 'alvo_sangrando',
        name: 'Exige alvo sangrando/envenenado',
        reduction: 1,
    },
    {
        id: 'preparacao',
        name: 'Exige preparação anterior',
        reduction: 1,
    },
    {
        id: 'corpo_a_corpo',
        name: 'Só funciona corpo a corpo',
        reduction: 1,
    },
    {
        id: 'uma_vez_combate',
        name: 'Uso 1 vez por combate',
        reduction: 2,
    },
    {
        id: 'uma_vez_cena',
        name: 'Uso 1 vez por cena',
        reduction: 3,
    },
    {
        id: 'falha_consome',
        name: 'Falha consome PDK sem efeito',
        reduction: 1,
    },
    {
        id: 'dano_ao_oni',
        name: 'Causa dano ao Oni',
        reduction: 2,
    },
]);
/**
 * Cost of the damage component. `dice` is the total number of dice; the first
 * die uses the table, each extra die adds +1 PDK.
 */
export function kekkijutsuDamageCost(typeId, die, dice = 1) {
    const type = KEKKIJUTSU_DAMAGE[typeId];
    const dieIndex = KEKKIJUTSU_DICE.indexOf(die);
    if (!type || dieIndex < 0) return 0;
    const count = Math.max(1, Math.trunc(Number(dice) || 1));
    return type.costs[dieIndex] + (count - 1);
}
/**
 * Final PDK cost. `extras` covers status, targets, area, unusual action and
 * duration until those tables are automated. Minimum 1 PDK.
 */
export function kekkijutsuCost({
    damageType = '',
    die = 'd4',
    dice = 1,
    extras = 0,
    limitations = [],
} = {}) {
    const ids = new Set(limitations);
    const reduction = KEKKIJUTSU_LIMITATIONS.filter((l) => ids.has(l.id)).reduce(
        (sum, l) => sum + l.reduction,
        0
    );
    const damage = damageType ? kekkijutsuDamageCost(damageType, die, dice) : 0;
    return Math.max(1, damage + (Number(extras) || 0) - reduction);
}
export function kekkijutsuCd(attributeValue, scaleId) {
    const scale = KEKKIJUTSU_SCALES.find((s) => s.id === scaleId);
    return 10 + (Number(attributeValue) || 0) + (scale?.cdBonus ?? 0);
}
const line = (label, value) => `${label}: ${value || '—'}`;
/** Formatted entry for the Oni sheet's `effect` field. */
export function formatKekkijutsuTemplate(d) {
    return [
        line('Efeito', d.effect),
        line('Escala', d.scaleName),
        line('Tipo', d.type),
        line('Ferida dominante', d.wound),
        line('Atributo de acerto', d.attackAttribute),
        line('Característica de conjuração', d.castingAttribute),
        line('Ação', d.action),
        line('Alcance', d.range),
        line('Alvo/Área', d.target),
        line('Teste', d.test),
        line('CD', d.cd),
        line('Dano', d.damage),
        line('Duração', d.duration),
        line('Limite', d.limit),
        line('Contrajogo', d.counterplay),
        line('Sinal narrativo', d.signal),
        line('Nota do Mestre', d.note),
        line('Custo', `${d.cost} PDK`),
    ].join('\n');
}
