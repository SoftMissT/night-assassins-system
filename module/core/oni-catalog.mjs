/**
 * Catálogo de progressão do Oni, puro (sem globais do Foundry). Dados em module/catalogs/oni-progression.json,
 * gerados por tools/build-oni-catalog.mjs a partir de plans/docs-sistema/11 - Onis e Kekkijutsu. O texto é o da
 * fonte; os números que viram rolagem saem daqui (dano desarmado, dado de regeneração, custo em PDK).
 */
import CATALOG from '../catalogs/oni-progression.json' with { type: 'json' };
export const ONI_CATALOG = CATALOG;
/** Nível do Oni limitado a 1–20 (inteiro). */
export function clampLevel(level) {
    return Math.max(1, Math.min(20, Math.trunc(Number(level) || 1)));
}
/** Origem do catálogo (passiva e Habilidade 1), ou null para um id fora do catálogo. */
export function originEntry(originId) {
    return Object.hasOwn(CATALOG.origins, originId) ? CATALOG.origins[originId] : null;
}
/** Custo da Habilidade 1 como inteiro de PDK; null quando a fonte não traz um custo simples (o card sai sem débito). */
export function originAbilityCost(entry) {
    return entry?.ability?.costPdk ?? null;
}
/** Feature de marco pelo nome exato (ex.: "Pressão Demoníaca"), com o nível em que aparece. Null se não existe. */
export function oniFeature(name) {
    for (const m of CATALOG.milestones) {
        const f = m.features.find((x) => x.name === name);
        if (f)
            return {
                name: f.name,
                level: m.level,
                text: f.text,
            };
    }
    return null;
}
/** Marcos de todos os níveis, com `reached` e `current` para a ficha esmaecer o que ainda não chegou. */
export function milestoneRows(level) {
    const n = clampLevel(level);
    return CATALOG.milestones.map((m) => ({
        level: m.level,
        title: m.title,
        gains: m.gains,
        features: m.features,
        reached: m.level <= n,
        current: m.level === n,
    }));
}
/** Linha de dano desarmado vigente no nível (a mais recente até o nível). Nível 1 sempre tem linha. */
export function unarmedAt(level) {
    const n = clampLevel(level);
    let row = null;
    for (const r of CATALOG.unarmed) if (r.level <= n) row = r;
    return row;
}
/**
 * Dado da Regeneração Oni no nível, pelo texto da fonte: VIT + 1d4 (nível 2), VIT + 1d6 (nível 5, Aprimorada),
 * 2d4 + VIT (nível 9, Superior). Null antes do nível 2, quando a regeneração ainda não existe.
 */
export function regenerationDice(level) {
    const n = clampLevel(level);
    if (n >= 9) return '2d4';
    if (n >= 5) return '1d6';
    if (n >= 2) return '1d4';
    return null;
}
/** Graus da Especialização do Oni, com `unlocked` pelo nível atual; null se o id não existe no catálogo. */
export function specializationGrades(specId, level) {
    const spec = CATALOG.specializations.find((s) => s.id === specId);
    if (!spec) return null;
    const n = clampLevel(level);
    return {
        name: spec.name,
        function: spec.function,
        attributes: spec.attributes,
        grades: spec.grades.map((g) => ({
            ...g,
            unlocked: g.level <= n,
            current: g.level === n,
        })),
    };
}
