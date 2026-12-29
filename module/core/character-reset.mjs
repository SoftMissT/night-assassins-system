/**
 * Resetar ficha (Slayer e Oni), regra pura. O reset volta a ficha ao estado de pré-criação: o `system` vai ao estado
 * inicial do esquema, e os Itens de Forma, passivas de Respiração e Kekkijutsu saem. Nome, retrato, armas e equipamento
 * do inventário (`weapon`, `gear`) e o Diário (flags do usuário, fora do ator) não entram no reset.
 */
/** Tipos de Item embutido que o reset apaga. `kekkijutsu` ainda não é tipo de Item: fica como lista de segurança. */
export const RESET_ITEM_TYPES = Object.freeze([
    'form',
    'form-combo',
    'breathing-passive',
    'kekkijutsu',
]);
/** Tipos de Item que o reset mantém (inventário do jogador). */
export const KEEP_ITEM_TYPES = Object.freeze(['weapon', 'gear']);
/** Ids dos Itens embutidos que o reset apaga. `items` é qualquer lista com `{ id, type }`. */
export function itemIdsToReset(items = [], types = RESET_ITEM_TYPES) {
    return [...items].filter((item) => types.includes(item.type)).map((item) => item.id);
}
/**
 * Update de `system` para o estado de pré-criação: cada chave do estado inicial vira `system.<chave>`, salvo as que
 * ficam (`keep`). Chaves com ponto no update são o formato que o Foundry aceita para atualizar um DataModel.
 *
 * `ObjectField` (ex.: customBreathing, breathingResources) não tem campos internos: um update com `{}` mescla e não
 * apaga as chaves antigas. Para esses campos (`objectKeys`), cada chave antiga que o estado novo não regrava recebe
 * `apagar(chave)`: no Foundry v14 é o operador de remoção ForcedDeletion (o `-=chave` está obsoleto). Chave que
 * o estado novo regrava não recebe operador: o valor novo vence. `current` é o `system` gravado (toObject).
 */
export function resetSystemUpdate(
    initial = {},
    keep = [],
    { current = {}, objectKeys = [], apagar = null } = {}
) {
    const update = {};
    for (const [key, value] of Object.entries(initial)) {
        if (keep.includes(key)) continue;
        if (objectKeys.includes(key)) {
            const novo = value ?? {};
            const prev =
                current[key] && typeof current[key] === 'object' ? Object.keys(current[key]) : [];
            const removals = Object.fromEntries(
                prev
                    .filter((k) => !Object.hasOwn(novo, k))
                    .map((k) => {
                        if (typeof apagar !== 'function')
                            throw new TypeError(
                                `reset: apagar "${k}" precisa do operador de remoção`
                            );
                        return [k, apagar(k)];
                    })
            );
            update[`system.${key}`] = {
                ...removals,
                ...novo,
            };
            continue;
        }
        update[`system.${key}`] = value;
    }
    return update;
}
/** Ids dos efeitos próprios do ator (estados, como À Beira da Morte e Sangramento). `effects` é uma lista de documentos. */
export function effectIdsToReset(effects = []) {
    return [...effects].map((effect) => effect.id).filter(Boolean);
}
/**
 * Resumo do que o reset apaga, para o primeiro diálogo. `counts` é o número de Itens por tipo; `keep` lista o que fica.
 * Devolve linhas curtas (texto puro) e a contagem total de Itens que saem.
 */
export function resetSummary(items = []) {
    const counts = {};
    for (const item of items) {
        if (!RESET_ITEM_TYPES.includes(item.type)) continue;
        counts[item.type] = (counts[item.type] ?? 0) + 1;
    }
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    const itemLines = [];
    if (counts.form || counts['form-combo']) {
        itemLines.push(`${(counts.form ?? 0) + (counts['form-combo'] ?? 0)} Item(ns) de Forma`);
    }
    if (counts['breathing-passive'])
        itemLines.push(`${counts['breathing-passive']} passiva(s) de Respiração`);
    if (counts.kekkijutsu) itemLines.push(`${counts.kekkijutsu} Kekkijutsu`);
    return {
        total,
        itemLines,
        counts,
    };
}
