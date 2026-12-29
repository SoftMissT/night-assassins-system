/**
 * Habilidades de Origem, Classe e Dom do Caçador, com o rótulo de uso e, quando a fonte define, o botão Usar.
 * Pure (sem globais do Foundry), testável sob node:test.
 *
 * Fonte: plans/docs-sistema/01 - Regras Base/Origens/*.md (Habilidades Especiais de nível 1 e 6, texto em
 * origem-texts.mjs), Classes.md (benefícios de classe) e Habilidades Especiais.md (Dons, texto em origem-texts.mjs).
 *
 * Regra do botão: só onde a fonte dá custo em PDR, um teste com CD, rolagem de dado ou valor de recuperação.
 * Usar gasta o custo (quando há), rola o dado (quando há) e posta um card curto no chat. Os limites de uso
 * (1x/rodada, 1x/combate, 1x/sessão, Reação) aparecem no card como lembrete: NENHUM contador é gravado. Cura e
 * dano em outro alvo não são aplicados pelo sistema; o card diz o valor e quem aplica.
 *
 * Demais habilidades mostram só o rótulo da fonte, sem botão: Passiva, Gatilho (acontece em ataque ou reação),
 * Ação sem custo (efeito depende de aliado), Mestre define (teste escolhido pelo Mestre), Modifica o ataque,
 * ou Ver regra (sem rótulo mecânico simples; o texto completo fica no Diário J).
 */
import { GIFTS, ORIGINS } from './progression.mjs';
import { activeBenefits } from './classes.mjs';
import { GIFT_TEXTS, originAbilityText } from './origin-texts.mjs';
import { ruleNumbers } from './milestone-summary.mjs';
export const ABILITY_TAGS = Object.freeze({
    use: 'Regra de uso',
    passive: 'Passiva',
    trigger: 'Gatilho',
    action: 'Ação, sem custo',
    gm: 'Mestre define',
    attack: 'Modifica o ataque',
    source: 'Ver regra',
});
const ORIGIN_LEVELS = [1, 6];
/** Rótulo de Origem por id do catálogo e nível (1 e 6). `use` lista as opções (custo e rolagem, se houver). */
const ORIGIN_TAGS = Object.freeze({
    origem_artista_marcial: {
        1: {
            tag: 'passive',
        },
        6: {
            tag: 'use',
            limit: '1x por rodada, Ação Livre',
            options: [
                {
                    id: 'portao',
                    label: 'Abrir um Portão',
                    cost: {
                        pdr: 2,
                    },
                    card: 'Escolha um Portão até o fim do turno: Força (+1d6 de dano no próximo ataque corpo a corpo), Rocha (Redução de Dano 2 contra o próximo dano físico até o início do seu próximo turno) ou Velocidade (+3m, ou reposicionar após acertar um ataque corpo a corpo). Só um Portão por rodada.',
                },
            ],
        },
    },
    origem_civilizado: {
        1: {
            tag: 'gm',
        },
        6: {
            tag: 'gm',
        },
    },
    origem_corsario: {
        1: {
            tag: 'trigger',
        },
        6: {
            tag: 'trigger',
            note: 'Pólvora: a ficha não tem contador próprio',
        },
    },
    origem_criado_ex_hashira: {
        1: {
            tag: 'trigger',
        },
        6: {
            tag: 'use',
            limit: '1x por sessão, ao acertar um ataque',
            options: [
                {
                    id: 'tecnica',
                    label: 'Técnica do antigo mestre',
                    roll: {
                        dice: '2d6',
                    },
                    card: '+2d6 de dano adicional neste ataque. Depois sofra 1d4 de dano irredutível (o sistema não aplica). Se o ataque reduzir o alvo a 0 PDV, recupere 1 PDR.',
                },
            ],
        },
    },
    origem_descendente_perdido: {
        1: {
            tag: 'use',
            limit: '1x por sessão, fora de combate',
            options: [
                {
                    id: 'pulso',
                    label: 'Pulso Ancestral',
                    test: {
                        attr: 'fdv',
                        cd: 14,
                    },
                    card: 'Teste de FDV contra CD 14. Sucesso: escolha um efeito (descobrir uma fraqueza narrativa ou mecânica do Oni; +1 no primeiro ataque contra ele nesta missão; ou um traço do Kekkijutsu ou padrão de caça). Sucesso crítico: escolha dois. Falha: o Oni recebe +1 no primeiro ataque ou teste hostil contra você nesta missão. Falha crítica: além disso, 1d6 de dano irredutível.',
                },
            ],
        },
        6: {
            tag: 'trigger',
        },
    },
    origem_estrangeiro: {
        1: {
            tag: 'trigger',
        },
        6: {
            tag: 'trigger',
        },
    },
    origem_isolado: {
        1: {
            tag: 'passive',
        },
        6: {
            tag: 'trigger',
        },
    },
    origem_militar: {
        1: {
            tag: 'action',
        },
        6: {
            tag: 'trigger',
        },
    },
    origem_monge: {
        1: {
            tag: 'use',
            limit: '2x por combate, Ação Especial',
            options: [
                {
                    id: 'toque',
                    label: 'Toque Restaurador',
                    cost: {
                        pdr: 3,
                    },
                    roll: {
                        dice: '1d6',
                        attr: 'fdv',
                    },
                    card: 'Restaura 1d6 + FDV de PDV de uma criatura adjacente.',
                },
                {
                    id: 'purificacao',
                    label: 'Purificação Menor',
                    cost: {
                        pdr: 2,
                    },
                    card: 'Remove uma condição menor (Envenenado, Cego, Surdo ou Amedrontado) de uma criatura adjacente, desde que a condição não venha de fonte superior ou permanente.',
                },
                {
                    id: 'autopreservacao',
                    label: 'Autopreservação',
                    cost: {
                        pdr: 4,
                    },
                    roll: {
                        dice: '1d8',
                        attr: 'fdv',
                    },
                    card: 'Restaura 1d8 + FDV de PDV em si mesmo.',
                },
            ],
        },
        6: {
            tag: 'use',
            limit: '1x por combate, Reação (você ou aliado a até 3m)',
            options: [
                {
                    id: 'mantra',
                    label: 'Mantra de Proteção',
                    roll: {
                        dice: '1d6',
                        attr: 'fdv',
                    },
                    card: 'Reduz o dano recebido em 1d6 + FDV. Se isso impedir o alvo de cair a 0 PDV, ele recebe +1 na Defesa até o início do próximo turno dele.',
                },
            ],
        },
    },
    origem_ninja: {
        1: {
            tag: 'passive',
        },
        6: {
            tag: 'attack',
        },
    },
    origem_samurai: {
        1: {
            tag: 'passive',
        },
        6: {
            tag: 'attack',
        },
    },
    origem_tsuguko: {
        1: {
            tag: 'trigger',
        },
        6: {
            tag: 'trigger',
        },
    },
});
/** Benefícios de classe com botão. Chave: id do benefício em classes.mjs. `card` recebe os atributos do Caçador. */
const CLASS_TAGS = Object.freeze({
    amparar: {
        tag: 'use',
        limit: '1x por rodada, Ação de Ataque',
        card: (s) =>
            `Você ou aliado a 1,5m recupera INT ${s.int} ou SAB ${s.sab} (à escolha) em PDV. Não causa dano, não remove status e não recupera PDR.`,
    },
    'amparar-aprimorado': {
        tag: 'use',
        limit: '1x por rodada, Ação de Ataque (substitui Amparar)',
        card: (s) =>
            `Você ou aliado a 1,5m recupera 3 + INT ${s.int} ou SAB ${s.sab} (à escolha) em PDV. O aliado curado ganha +1 em Esquiva ou Bloqueio (escolhido quando for atacado) até o início do próximo turno dele. Você identifica os status negativos visíveis no alvo, sem removê-los.`,
    },
    'injecao-de-adrenalina': {
        tag: 'use',
        limit: '1x por combate, Ação de Ataque',
        card: (s) =>
            `Você ou aliado a 1,5m recupera VIT do alvo + INT ${s.int} ou SAB ${s.sab} em PDR. Não passa do PDR máximo e não cura PDV, exceto pelo Pulso Levantar Agora.`,
    },
    'ataque-dilacerador': {
        tag: 'attack',
    },
    'ataque-dilacerador-aprimorado': {
        tag: 'attack',
    },
    'critico-brutal': {
        tag: 'trigger',
    },
    contraataque: {
        tag: 'trigger',
    },
    envenenar: {
        tag: 'trigger',
    },
    'ataque-adicional': {
        tag: 'action',
    },
    'retirada-estrategica': {
        tag: 'action',
    },
});
/** Dons com uso: só os que têm custo em PDR (Habilidades Especiais.md). Os demais níveis mostram "Ver regra". */
const GIFT_TAGS = Object.freeze({
    olfato_sobrenatural: {
        6: {
            tag: 'use',
            limit: 'antes de atacar o alvo',
            options: [
                {
                    id: 'farejar',
                    label: 'Farejar a defesa',
                    cost: {
                        pdr: 1,
                    },
                    card: 'Revela se o alvo é melhor em Esquiva ou Bloqueio (em Oni, o estado da regeneração). O próximo ataque contra ele ganha +1 no Acerto.',
                },
            ],
        },
    },
    tato_sensitivo: {
        12: {
            tag: 'use',
            limit: 'Reação, ao sofrer dano de Concussão',
            options: [
                {
                    id: 'devolver',
                    label: 'Devolver dano de Concussão',
                    cost: {
                        pdr: 2,
                    },
                    card: (s) =>
                        `Devolve dano de Concussão igual à sua FOR (${s.for}) ao atacante.`,
                },
            ],
        },
    },
    audicao_sobrenatural: {
        12: {
            tag: 'use',
            limit: 'Reação, ao ouvir um ataque contra você ou aliado',
            options: [
                {
                    id: 'estender',
                    label: 'Estender Amedrontado',
                    cost: {
                        pdr: 1,
                    },
                    card: 'Estende Amedrontado em +1 rodada, como manda o Dom.',
                },
            ],
        },
    },
});
const toOption = ({ id, label, cost, roll, test, card }) => ({
    id,
    label,
    cost: cost ?? null,
    roll: roll ?? null,
    test: test ?? null,
    card,
});
/** Nome do Caçador pelo id do catálogo; '' fora do catálogo. */
export function originName(originId) {
    return ORIGINS[originId]?.name ?? '';
}
/**
 * Linhas de Origem para a ficha: uma por nível 1 e 6, com o nome do catálogo (hab1/hab6), o rótulo, o limite, as
 * opções de uso e os números que a regra cita (uma linha curta, sem o texto). Origem fora do catálogo: lista vazia.
 */
export function originAbilityRows(originId, currentLevel) {
    const table = ORIGIN_TAGS[originId];
    if (!table) return [];
    const origin = ORIGINS[originId] ?? {};
    return ORIGIN_LEVELS.map((level) => {
        const entry = table[level] ?? {
            tag: 'source',
        };
        return {
            key: `${originId}:${level}`,
            source: 'Origem',
            level,
            name: (level === 1 ? origin.hab1 : origin.hab6) ?? `Habilidade de nível ${level}`,
            unlocked: currentLevel >= level,
            tag: entry.tag,
            label: ABILITY_TAGS[entry.tag],
            limit: entry.limit ?? '',
            note: entry.note ?? '',
            numbers: ruleNumbers(originAbilityText(originId, level)?.text),
            options: (entry.options ?? []).map(toOption),
        };
    });
}
/**
 * Linhas do Dom do Sangue (Habilidade Especial): um por nível do Dom, com o nome do texto de origem-texts, o rótulo,
 * a regra de uso quando há custo em PDR e os números da regra. `currentLevel` é o nível do Caçador.
 */
export function giftAbilityRows(giftId, currentLevel) {
    const levels = GIFT_TEXTS[giftId];
    if (!levels) return [];
    const table = GIFT_TAGS[giftId] ?? {};
    return Object.entries(levels)
        .map(([lvl, entry]) => {
            const level = Number(lvl);
            const tagged = table[level] ?? {
                tag: 'source',
            };
            return {
                key: `${giftId}:${level}`,
                source: 'Dom',
                level,
                name: entry.name,
                unlocked: currentLevel >= level,
                tag: tagged.tag,
                label: ABILITY_TAGS[tagged.tag],
                limit: tagged.limit ?? '',
                note: '',
                numbers: ruleNumbers(entry.text),
                options: (tagged.options ?? []).map(toOption),
            };
        })
        .sort((a, b) => a.level - b.level);
}
/**
 * Linhas de Classe: os benefícios ativos (sem os substituídos) do nível atual. Amparar Aprimorado (rank B) substitui o
 * Amparar; por isso só um deles aparece em cada nível. O botão Usar aparece só em CLASS_TAGS com `use`.
 */
export function classAbilityRows(classId, level) {
    return activeBenefits(classId, level).map((entry) => {
        const tagged = CLASS_TAGS[entry.id] ?? {
            tag: 'source',
        };
        return {
            key: `classe:${entry.id}`,
            source: 'Classe',
            level: entry.level,
            name: entry.name,
            rank: entry.rank,
            unlocked: entry.unlocked,
            tag: tagged.tag,
            label: ABILITY_TAGS[tagged.tag],
            limit: tagged.limit ?? '',
            note: '',
            numbers: [],
            // Benefício de classe com uso tem uma opção sem id: o botão Usar usa o mesmo laço das Origens e do Dom.
            options:
                tagged.tag === 'use'
                    ? [
                          {
                              id: '',
                              label: 'Usar',
                              cost: null,
                              roll: null,
                              test: null,
                              card: tagged.limit ?? '',
                          },
                      ]
                    : [],
        };
    });
}
const num = (value) => Number(value) || 0;
/**
 * Plano de uso, puro: o que debitar, o que rolar e o texto do card. `stats` traz o estado do Caçador:
 * { pdr, fdv, int, sab, for } (números já calculados). Retorna { ok:false, reason } quando não há regra ou faltar PDR.
 * `key` é "classe:<id>", "<origem>:<nível>" ou "<dom>:<nível>"; `optionId` vem do botão (vazio em Classe).
 */
export function abilityUsePlan(key, optionId, stats) {
    const [source, levelText] = String(key).split(':');
    if (source === 'classe') {
        const entry = CLASS_TAGS[levelText];
        if (!entry || entry.tag !== 'use')
            return {
                ok: false,
                reason: 'Esta habilidade não tem uso de regra.',
            };
        return {
            ok: true,
            title: CLASS_LABELS[levelText] ?? levelText,
            cost: null,
            roll: null,
            card: entry.card(stats),
            limit: entry.limit,
            testCd: null,
        };
    }
    const table = ORIGIN_TAGS[source] ?? GIFT_TAGS[source];
    const entry = table?.[Number(levelText)];
    if (!entry || entry.tag !== 'use')
        return {
            ok: false,
            reason: 'Esta habilidade não tem uso de regra.',
        };
    const option = entry.options.find((o) => o.id === optionId) ?? entry.options[0];
    if (!option)
        return {
            ok: false,
            reason: 'Opção de uso não encontrada.',
        };
    const cost = option.cost?.pdr ?? 0;
    if (cost > num(stats.pdr)) {
        return {
            ok: false,
            reason: `${option.label}: faltam PDR (custo ${cost}).`,
        };
    }
    let roll = null;
    if (option.roll) {
        roll = option.roll.attr
            ? `${option.roll.dice} + ${num(stats[option.roll.attr])}`
            : option.roll.dice;
    }
    if (option.test) roll = `1d20 + ${num(stats[option.test.attr])}`;
    const owner = ORIGINS[source]?.name ?? GIFTS[source]?.name ?? 'Habilidade';
    return {
        ok: true,
        title: `${owner}: ${option.label}`,
        cost: cost || null,
        roll,
        card: typeof option.card === 'function' ? option.card(stats) : option.card,
        limit: entry.limit,
        testCd: option.test?.cd ?? null,
    };
}
const CLASS_LABELS = Object.freeze({
    amparar: 'Amparar',
    'amparar-aprimorado': 'Amparar Aprimorado',
    'injecao-de-adrenalina': 'Injeção de Adrenalina',
});
