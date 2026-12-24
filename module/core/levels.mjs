/**
 * Per-level milestones of the Slayer (patente, Breathing level, class rank, events), pure.
 * Data: module/catalogs/slayer-progression.json, maintained by hand as system data (no generator).
 */
import PROGRESSION from '../catalogs/slayer-progression.json' with { type: 'json' };
export const LEVELS = Object.freeze(PROGRESSION.levels);
/** Patente by level; level 0 = not created yet. */
export function patente(level) {
    return LEVELS[String(level)]?.patente ?? 'Civil (não criado)';
}
/** Breathing level 1–4 by character level (0 before creation). */
export function breathingLevel(level) {
    return LEVELS[String(level)]?.breathingLevel ?? 0;
}
/** Events unlocked exactly at `level`. */
export function levelEvents(level) {
    return LEVELS[String(level)]?.events ?? [];
}
/** Class is shown/usable from level 4, or earlier only when a table exception set it. */
export function classVisible(level, classId) {
    return level >= 4 || Boolean(classId);
}
/** Levels 15-20 are development stages, not new institutional ranks. */
export function isStage(level) {
    return Boolean(LEVELS[String(level)]?.stage);
}
