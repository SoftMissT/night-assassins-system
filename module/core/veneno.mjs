/**
 * Usuário de Veneno (Classes.md §2) + 1ª–5ª Formas da Respiração do Veneno, pure rules (no Foundry globals).
 * Sources: lote-008 Classes.md §2; lote-005 Respiração do Veneno.md (Nuvem Tóxica, Espinhos Entrelaçados,
 * Bomba de Gás, Infecção, Estocada Venenosa). Numbered gaps follow plans/spec-usuario-veneno.md §5 and are
 * marked "(proposta §5.x)" here and in the wiring.
 */
export const POISON_CLASS_ID = 'classe_usuario_de_veneno';
export const POISON_MAX_DOSES = 3;
/** Class ranks that have a mechanic in afterHitDamage (C..SS; null rank = no class yet). */
export const poisonRankActive = (rank) => ['C', 'B', 'A', 'S', 'SS'].includes(String(rank));
/**
 * Veneno do Usuário by rank: C "CAR" por 2 turnos; B "CAR + 2" por 3 turnos. A (Ataque Adicional) e
 * S/SS (doses) keep the C numbers — the source only raises the formula at B. (proposta: A/S/SS = CAR/2)
 */
export function poisonFormula(rank, car) {
    const c = Math.max(0, Math.trunc(Number(car) || 0));
    return String(rank) === 'B'
        ? {
              formula: String(c + 2),
              turns: 3,
          }
        : {
              formula: String(c),
              turns: 2,
          };
}
/**
 * Maestria Suprema (Rank S): one dose per hit, up to 3 simultaneous (each with its own duration).
 * With 3 already, the new dose replaces the one with the least turns left (source: "renova uma existente
 * ou substitui a de menor duração"; a replace of the shortest is the automated reading — proposta §5.3).
 */
export function addPoisonDose(doses, { formula = '1', turns = 2, source = '' } = {}) {
    const list = (doses ?? []).map((d) => ({
        ...d,
    }));
    const entry = {
        formula: String(formula ?? '').trim(),
        turns: Math.max(1, Math.trunc(Number(turns) || 1)),
        source: String(source ?? ''),
    };
    if (!entry.formula) return list;
    if (list.length < POISON_MAX_DOSES) return [...list, entry];
    let shortest = 0;
    for (let i = 1; i < list.length; i++) if (list[i].turns < list[shortest].turns) shortest = i;
    list[shortest] = entry;
    return list;
}
/** Doses after the target's turn start: each loses one turn; finished ones drop. */
export function poisonDosesNext(doses) {
    return (doses ?? [])
        .map((d) => ({
            ...d,
            turns: Number(d.turns) - 1,
        }))
        .filter((d) => d.turns > 0);
}
/**
 * Nuvem Tóxica (1ª Forma): extra damage per standard attack by Form level.
 * 1: ceil(CAR/2), 2: CAR, 3: CAR + ceil(DEX/2), 4: CAR + DEX.
 */
export function toxicCloudBonus(level, car, dex) {
    const c = Math.max(0, Math.trunc(Number(car) || 0));
    const d = Math.max(0, Math.trunc(Number(dex) || 0));
    switch (Math.trunc(Number(level) || 0)) {
        case 1:
            return Math.ceil(c / 2);
        case 2:
            return c;
        case 3:
            return c + Math.ceil(d / 2);
        case 4:
            return c + d;
        default:
            return 0;
    }
}
/** Infecção (4ª Forma): growing damage [2, 4, 6, 6] + base, indexed by turns left (4..1). */
export function infectionDamage(turns, base) {
    const t = Math.min(4, Math.max(1, Math.trunc(Number(turns) || 0)));
    const b = Math.max(0, Math.trunc(Number(base) || 0));
    return [2, 4, 6, 6][4 - t] + b;
}
/** Infecção base: "SAB ou FDV (↑)" = the higher of the two, frozen at use (proposta §5.6). */
export const infectionBase = (sab, fdv) =>
    Math.max(0, Math.trunc(Number(sab) || 0), Math.trunc(Number(fdv) || 0));
/** Estocada Venenosa (5ª Forma): damage formula by number of hits (0 = miss). */
export function lungeDamage(hits) {
    const n = Math.min(5, Math.max(0, Math.trunc(Number(hits) || 0)));
    return n === 0 ? '' : `${n}d8 + ${n * 2}`;
}
/** Bomba de Gás (3ª Forma): special critical on natural 18–20, no damage doubling; 1d4 effect table. */
export const GAS_CRIT_RANGE = 18;
export const GAS_CRIT_EFFECTS = Object.freeze([
    {
        result: 1,
        label: 'perde metade do deslocamento na próxima Ação de Movimento (mesa)',
    },
    {
        result: 2,
        label: 'Cegueira Parcial até o fim do turno do inimigo',
        status: 'cegueira_parcial',
    },
    {
        result: 3,
        label: 'proibido ações/itens de cura de PDV até o início do próximo turno',
        noHeal: true,
    },
    {
        result: 4,
        label: 'Paralisia até o início do próximo turno do inimigo',
        status: 'paralisado',
    },
]);
export const gasCritEffect = (n) =>
    GAS_CRIT_EFFECTS.find((e) => e.result === Math.trunc(Number(n) || 0)) ?? null;
/** Estocada criticals and Ferida Tóxica share the toxicWound field; cap of 3 (proposta §5.7). */
export const TOXIC_WOUND_MAX = 3;
export const addToxicWound = (current) =>
    Math.min(TOXIC_WOUND_MAX, Math.max(0, Math.trunc(Number(current) || 0)) + 1);
/** Espinhos Entrelaçados (2ª Forma): escape FOR CD = 12 + user DEX (fonte; bloqueio proibido na defesa). */
export const rootCdOf = (dex) => 12 + Math.max(0, Math.trunc(Number(dex) || 0));
