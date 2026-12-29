/**
 * Habilidades de Oni com custo em PDK e uso limitado (Pressão, Aura, Semente, Recusar a Queda, Domínio, Superar
 * Decapitação, Presença de Lua Superior) e o contador das Ações Lendárias. Os textos da fonte ficam no catálogo
 * (`milestones[].features`); aqui ficam custo, limite, nível e a CD/quem rola. Cada `name` precisa bater com a
 * feature do catálogo, e o teste `tests/oni-abilities.test.mjs` confere isso.
 */
/**
 * `limit`: 'rodada' (1 vez por rodada), 'combate' (1 vez por combate) ou null (sem limite na fonte).
 * `test.who`: 'oni' rola 1d20 + atributo contra a CD; 'alvo' é o alvo que faz o teste (o card mostra a CD).
 * `cd`: `{ base, cdAttr }` soma o atributo do Oni (CAR) à base; `{ base }` é CD fixa.
 */
export const ONI_ABILITIES = Object.freeze([
    {
        id: 'pressao_demoniaca',
        name: 'Pressão Demoníaca',
        level: 6,
        cost: 2,
        limit: 'rodada',
        test: {
            who: 'alvo',
            attr: 'fdv',
            cd: {
                base: 10,
                cdAttr: 'car',
            },
        },
    },
    {
        id: 'aura_predatoria',
        name: 'Aura Predatória',
        level: 10,
        cost: 0,
        limit: 'combate',
        test: {
            who: 'alvo',
            attr: 'fdv',
            cd: {
                base: 10,
                cdAttr: 'car',
            },
        },
    },
    {
        id: 'semente_demoniaca',
        name: 'Semente Demoníaca',
        level: 10,
        cost: 5,
        limit: null,
        test: {
            who: 'oni',
            attr: 'fdv',
            cd: {
                base: 18,
            },
        },
    },
    {
        id: 'recusar_a_queda',
        name: 'Recusar a Queda',
        level: 11,
        cost: 10,
        limit: 'combate',
        test: null,
    },
    {
        id: 'dominio_demoniaco',
        name: 'Domínio Demoníaco',
        level: 16,
        cost: 8,
        limit: 'combate',
        test: null,
    },
    {
        id: 'presenca_lua_superior',
        name: 'Presença de Lua Superior',
        level: 18,
        cost: 0,
        limit: 'combate',
        test: {
            who: 'alvo',
            attr: 'fdv',
            cd: {
                base: 12,
                cdAttr: 'car',
            },
        },
    },
    {
        id: 'superar_decapitacao',
        name: 'Superar Decapitação',
        level: 18,
        cost: 50,
        limit: 'combate',
        test: null,
    },
]);
/** Ações Lendárias por rodada (13: 1; 17: 2; 19: 3). Antes do 13 não existem. */
export function legendaryPerRound(level) {
    const n = Math.trunc(Number(level)) || 0;
    if (n >= 19) return 3;
    if (n >= 17) return 2;
    if (n >= 13) return 1;
    return 0;
}
/** CD da habilidade para o Oni de atributos `attrs` (null se a habilidade não tem teste). */
export function abilityCd(ability, attrs) {
    if (!ability.test) return null;
    const { base, cdAttr } = ability.test.cd;
    return cdAttr ? base + (Number(attrs?.[cdAttr]) || 0) : base;
}
/** Pode usar agora? Checa nível, limite já gasto no escopo e PDK suficiente. */
export function canUseAbility(ability, { level, pdk, uses }) {
    if ((Number(level) || 0) < ability.level)
        return {
            ok: false,
            reason: `Libera no nível ${ability.level}.`,
        };
    // Sem limite na fonte (Semente Demoníaca), o uso nunca bloqueia: não entra em `uses` e não é checado.
    if (ability.limit && uses.includes(ability.id)) {
        return {
            ok: false,
            reason:
                ability.limit === 'rodada' ? 'Já usada nesta rodada.' : 'Já usada neste combate.',
        };
    }
    if ((Number(pdk) || 0) < ability.cost)
        return {
            ok: false,
            reason: `Faltam PDK (custo ${ability.cost}).`,
        };
    return {
        ok: true,
        reason: '',
    };
}
/**
 * Zera os usos de um escopo. 'rodada' limpa só as habilidades de 1 vez por rodada; 'combate' limpa tudo.
 * Retorna a lista nova, sem mutar a antiga.
 */
export function resetAbilityUses(uses, scope) {
    if (scope === 'combate') return [];
    const perRound = new Set(ONI_ABILITIES.filter((a) => a.limit === 'rodada').map((a) => a.id));
    return uses.filter((id) => !perRound.has(id));
}
