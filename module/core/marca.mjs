/**
 * Marca do Caçador v8.1 (Cânone Evolutivo — sem queima de anos).
 * Pure rules only (no Foundry globals).
 *
 * Source: plans/docs-sistema/04 - Marca do Caçador/Marca do Cacador v8.1.md
 */
import { ATTRIBUTE_IDS } from './progression.mjs';
export const MARCA_MIN_LEVEL = 12;
export const MARCA_PHYSICAL_ATTRS = Object.freeze(['for', 'dex', 'vit', 'fdv']);
export const MARCA_MENTAL_ATTRS = Object.freeze(['sab', 'int', 'car']);
export const MARCA_RUPTURE_PDR = 4;
export const MARCA_REFUSE_DEATH_PDR = 5;
export const MARCA_PULSE_CD = 14;
export const MARCA_EPIC_EARLY_CD = 20;
export const MARCA_ORIGIN_ID = 'origem_descendente_perdido';
export const MARCA_GIFT_ID = 'marca_do_destino';
/** True when the Slayer has BOTH Descendente Perdido and Marca do Destino (Yoriichi-like exception). */
export function isNascidoMarcado({ originId = '', gift = '' } = {}) {
    return originId === MARCA_ORIGIN_ID && gift === MARCA_GIFT_ID;
}
/**
 * Awakening FDV DC (v8.1 §Despertando a Marca):
 * - Nascido Marcado (both heritages): automatic (0) from level 12+
 * - Marca do Destino (N12 A Marca Fala): CD 14
 * - Descendente Perdido: CD 16
 * - Default: CD 18
 * - Before level 12 during an authorized Ação Épica: CD 20 (even for Nascido Marcado)
 */
export function marcaAwakenCd({ originId = '', gift = '', level = 1, epicEarly = false } = {}) {
    const lvl = Math.trunc(Number(level) || 0);
    if (epicEarly && lvl < MARCA_MIN_LEVEL) return MARCA_EPIC_EARLY_CD;
    if (
        isNascidoMarcado({
            originId,
            gift,
        })
    )
        return 0;
    if (gift === MARCA_GIFT_ID && lvl >= MARCA_MIN_LEVEL) return 14;
    if (originId === MARCA_ORIGIN_ID) return 16;
    return 18;
}
/** Whether the Slayer meets level + GM scene recognition to attempt awakening (or automatic Nascido Marcado). */
export function canAwakenMarca({
    level = 1,
    gmAcknowledged = false,
    awakened = false,
    epicEarly = false,
} = {}) {
    if (awakened) return false;
    if (!gmAcknowledged) return false;
    const lvl = Math.trunc(Number(level) || 0);
    return epicEarly ? lvl >= 1 : lvl >= MARCA_MIN_LEVEL;
}
/** Valid Scar Attribute choices: physical (FOR/DEX/VIT/FDV), or forced to giftAttr if Marca do Destino is owned. */
export function resolveScarAttr({ scarAttr = '', gift = '', giftAttr = '' } = {}) {
    if (gift === MARCA_GIFT_ID && ATTRIBUTE_IDS.includes(giftAttr)) return giftAttr;
    return MARCA_PHYSICAL_ATTRS.includes(scarAttr) ? scarAttr : '';
}
/**
 * Temporary attribute bonuses while the Mark is active (v8.1 §Corpo Marcado / §Corpo Perfeito).
 * Never alters PDV/PDR maxima, level gains, or Breathing Level; CAN exceed natural cap 7.
 */
export function marcaAttributeBonuses({
    active = false,
    nascidoMarcado = false,
    scarAttr = '',
} = {}) {
    const out = Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, 0]));
    if (!active) return out;
    const phys = nascidoMarcado ? 3 : 2;
    const ment = nascidoMarcado ? 2 : 1;
    for (const id of MARCA_PHYSICAL_ATTRS) out[id] = phys;
    for (const id of MARCA_MENTAL_ATTRS) out[id] = ment;
    if (ATTRIBUTE_IDS.includes(scarAttr)) out[scarAttr] += 1;
    return out;
}
/**
 * Critical threshold against Onis while the Mark is active (v8.1 §Crítico Marcado / §Corpo Perfeito).
 * Uses the BEST (lowest) margin — never stacks reductions. Against non-Onis, leaves base unchanged.
 */
export function marcaCritThreshold(
    base,
    { active = false, nascidoMarcado = false, vsOni = true } = {}
) {
    const b = Math.trunc(Number(base) || 20);
    if (!active || !vsOni) return b;
    const target = nascidoMarcado ? 18 : 19;
    return Math.min(b, target);
}
/** Extra common damage dice for Corte de Ruptura (2d12) / Corte Perfeito (3d12), applied AFTER crit multipliers. */
export function marcaCorteSpec({
    active = false,
    nascidoMarcado = false,
    used = false,
    pdr = 0,
} = {}) {
    const name = nascidoMarcado ? 'Corte Perfeito' : 'Corte de Ruptura';
    const formula = nascidoMarcado ? '3d12' : '2d12';
    const usable = Boolean(active) && !used && Number(pdr) >= MARCA_RUPTURE_PDR;
    return {
        name,
        formula,
        cost: MARCA_RUPTURE_PDR,
        usable,
    };
}
/** Corpo que Recusa a Morte (1x/combat, 5 PDR + Reaction): stays at 1 PDV on reducible fall to 0. */
export function canRefuseDeath({
    active = false,
    used = false,
    pdr = 0,
    hasReaction = false,
    reducible = true,
    isMarkPrice = false,
} = {}) {
    return (
        Boolean(active) &&
        !used &&
        Boolean(reducible) &&
        !isMarkPrice &&
        Number(pdr) >= MARCA_REFUSE_DEATH_PDR &&
        Boolean(hasReaction)
    );
}
/** Resistances granted while the Mark is active (v8.1 §Resistência do Corpo em Chamas). */
export const MARCA_RESISTANCES = Object.freeze(['congelante', 'mental']);
/**
 * End-of-Mark price (v8.1 §O preço de usar a Marca / §O preço do Nascido Marcado):
 * - Normal: +2 Exhaustion + 2d6 Irreducible Necrotic Damage (if still alive) + Curse of 25 / Maldição Final
 * - Nascido Marcado: +1 Exhaustion, NO necrotic damage, NO Curse of 25, NO Maldição Final
 */
export function marcaEndPrice({ nascidoMarcado = false } = {}) {
    if (nascidoMarcado) {
        return {
            exhaustion: 1,
            necroticFormula: '',
            irreducible: false,
            curseOf25: false,
            maldicaoFinal: false,
        };
    }
    return {
        exhaustion: 2,
        necroticFormula: '2d6',
        irreducible: true,
        curseOf25: true,
        maldicaoFinal: true,
    };
}
/** Resonance radius in meters on first awakening (v8.1 §Ressonância da Marca). */
export function marcaResonanceMeters({ originId = '', gift = '' } = {}) {
    if (
        isNascidoMarcado({
            originId,
            gift,
        })
    )
        return 60;
    if (originId === MARCA_ORIGIN_ID) return 45;
    if (gift === MARCA_GIFT_ID) return 30;
    return 18;
}
/** Oni detection range in meters (v8.1 §Heranças / §Corpo Perfeito). */
export function marcaOniSenseMeters({ originId = '', gift = '', level = 1, active = false } = {}) {
    const lvl = Math.trunc(Number(level) || 1);
    if (
        active &&
        isNascidoMarcado({
            originId,
            gift,
        })
    )
        return 60;
    if (active && originId === MARCA_ORIGIN_ID) return 45;
    if (gift === MARCA_GIFT_ID) {
        if (lvl >= 12) return 30;
        if (lvl >= 6) return 15;
        return 9;
    }
    return 0;
}
/** Combat-end reset fields for Marca per-combat flags. */
export function resetMarcaCombatUses() {
    return {
        'system.marca.active': false,
        'system.marca.usedThisCombat': false,
        'system.marca.extraAttackUsed': false,
        'system.marca.corteUsed': false,
        'system.marca.refuseDeathUsed': false,
        'system.marca.stunResistUsed': false,
        'system.marca.reflexUsedThisRound': false,
    };
}
