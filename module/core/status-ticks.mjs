/**
 * Per-turn damage effects (Tipos de Status.md / Tipos de Dano.md): Sangramento, Hemorragia,
 * Envenenamento, Corroído and Em Chamas all deal damage at the START of the affected's turn.
 * Ticks carry a `formula` (rolled fresh each turn, e.g. "1d4") and a number of `turns`.
 * Pure (no Foundry globals), tested under node:test.
 */
const TICK_IDS = ['sangramento', 'hemorragia', 'envenenado', 'corroido', 'em_chamas'];
export const TICK_STATUSES = Object.freeze({
    sangramento: {
        label: 'Sangramento',
    },
    hemorragia: {
        label: 'Hemorragia',
    },
    envenenado: {
        label: 'Envenenamento',
    },
    corroido: {
        label: 'Corroído',
    },
    em_chamas: {
        label: 'Em Chamas',
    },
});
export const isTickStatus = (id) => TICK_IDS.includes(String(id));
/**
 * `turns: null` = duração aberta (Tipos de Status: Corroído e Em Chamas duram "até que a substância seja removida" /
 * "enquanto as chamas persistirem"). Não conta turnos; sai quando o status é removido (applyTicks) ou pelo dono.
 */
export const isOpenTick = (t) => t?.turns === null;
/** Drop finished ticks and keep the rest (each tick loses one turn; open ticks never run out). Returns the next state. */
export function ticksNext(ticks) {
    return (ticks ?? [])
        .map((t) =>
            isOpenTick(t)
                ? {
                      ...t,
                  }
                : {
                      ...t,
                      turns: Number(t.turns) - 1,
                  }
        )
        .filter((t) => isOpenTick(t) || t.turns > 0);
}
/**
 * Add or refresh a tick on an actor's `system.ticks` list.
 * - Corroído EMPILHA: each new Acid hit adds one die to the ongoing damage.
 * - The others only reset the duration and replace the amount, UNLESS `stack: true`
 *   (Veneno's Artista do Venefício explicitly accumulates with other poisons).
 * `source` (uuid of the applier) feeds Usuário de Veneno SS · Corta-Cura.
 */
export function addTick(
    ticks,
    id,
    { formula = '1d4', turns = 3, stack = false, source = '' } = {}
) {
    if (!isTickStatus(id)) return ticks ?? [];
    const rest = (ticks ?? []).filter((t) => t.id !== id);
    const old = (ticks ?? []).find((t) => t.id === id);
    let next;
    if (old && (id === 'corroido' || stack)) {
        // Duração aberta em qualquer lado vence: stacking não encurta um tick que não tem fim.
        const open = turns === null || isOpenTick(old);
        next = {
            id,
            formula: [old.formula, formula].filter(Boolean).join(' + '),
            turns: open ? null : Math.max(old.turns, turns),
            source: String(source || old.source || ''),
        };
    } else {
        next = {
            id,
            formula,
            turns,
            source: String(source ?? ''),
        };
    }
    return [...rest, next];
}
/** Formulas of the ticks, for the turn hook to roll. */
export const tickFormulas = (ticks) => (ticks ?? []).map((t) => t.formula);
/**
 * Exhaustion levels (Tipos de Status.md, trilha de Exaustão 1–8).
 * Numeric effects applied in derived data; the rest are event effects (see combat-actions).
 */
export const EXHAUSTION_LEVELS = Object.freeze([
    { level: 1, effect: 'Dano e rolagem de ataque -1' },
    { level: 2, effect: 'DEX -2' },
    { level: 3, effect: 'Enraizamento: não pode usar Ação de Movimento' },
    { level: 4, effect: 'Desvantagem nas rolagens de acerto' },
    { level: 5, effect: 'Perde metade do PDV atual ao atingir este nível' },
    { level: 6, effect: 'Vulnerável a qualquer ataque' },
    { level: 7, effect: 'Atordoamento' },
    { level: 8, effect: 'Morte (Onis: -3 em Acerto/Defesa e não recuperam vida)' },
]);
export function exhaustionEffects(level) {
    const n = Math.max(0, Math.min(8, Math.trunc(Number(level) || 0)));
    return {
        level: n,
        acerto: n >= 1 ? -1 : 0, // Nível 1: Dano e Rolagem de ataque -1
        danoFixo: n >= 1 ? -1 : 0,
        dex: n >= 2 ? -2 : 0, // Nível 2: Destreza -2
        disadvantageOnAttack: n >= 4, // Nível 4: Desvantagem nas rolagens de acerto
    };
}
/**
 * Queimando — Brasas Ardentes (Tipos de Status.md / Respiração da Chamas.md, revisão de 27/10/2026): heat points on the
 * ENEMY per landed hit (1 base per hit, plus the points the technique itself describes — catalog text only).
 * Only the highest band counts: 5/10/20/30/40/50/60 → 1/2/3/4/5/6/8d8 of Fogo at the start of the enemy's turn.
 * 20 and 40 give +1 Exaustão once each; 50 asks one VIT test (never repeated) or Atordoamento for 1 turn.
 */
const FLAME_BANDS = Object.freeze([
    [60, 8],
    [50, 6],
    [40, 5],
    [30, 4],
    [20, 3],
    [10, 2],
    [5, 1],
]);
export const FLAME_HEAT_MAX = 60;
export function flameHeatEffects(points) {
    const p = Math.max(0, Math.trunc(Number(points) || 0));
    const dice = FLAME_BANDS.find(([min]) => p >= min)?.[1] ?? 0;
    return {
        points: p,
        formula: dice ? `${dice}d8` : '',
        exhaustion: (p >= 20 ? 1 : 0) + (p >= 40 ? 1 : 0),
        stunTest: p >= 50,
        rengokuBonus: p >= 60,
    };
}
/** CD of the VIT test at 50 Brasas: 8 + FOR do praticante + metade do nível (floor). */
export const flameStunCd = (forca, level) =>
    8 + Math.trunc(Number(forca) || 0) + Math.floor((Number(level) || 0) / 2);
/** Dano adicional de Rengoku quando o alvo alcança 60 Brasas Ardentes: FDV × FOR do praticante. */
export const flameRengokuBonus = (fdv, forca) =>
    Math.max(0, Math.trunc(Number(fdv) || 0)) * Math.max(0, Math.trunc(Number(forca) || 0));
/**
 * Dano Solar on an Oni (Tipos de Dano.md): Regeneração Suprimida during its next two turns, never renewed or stacked,
 * and one full turn without it before it can be applied again. One counter tells it all: 4 on the hit, −1 at the start
 * of each of the Oni's turns; suppressed while ≥ 2, 1 = the free turn, 0 = may be applied again.
 */
export const solarLockHit = (lock) => ((Number(lock) || 0) > 0 ? Number(lock) : 4);
export function solarLockTurn(lock) {
    const next = Math.max(0, Math.trunc(Number(lock) || 0) - 1);
    return {
        lock: next,
        suppressed: next >= 2,
    };
}
