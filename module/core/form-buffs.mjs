/**
 * Buffs numéricos das Formas (catálogo: levels[].buff), pure. Mapeamento FECHADO: cada linha abaixo foi conferida com a
 * ficha em plans/docs-sistema/03 - Respirações/ (a ficha vence o catálogo). Ao usar a Forma, o efeito vira lembrete
 * (module/core/reminders.mjs, que as rolagens consomem) ou RD fixa (module/core/damage.mjs). O que não está aqui
 * continua texto e aparece em `unmappedBuffs`.
 *
 * Efeitos:
 *  - { kind: 'reminder', scope, channel?, bonus | attr, uses, turns, text }: bonus fixo ("+2"), ou o valor de um
 *    atributo lido na ativação (`attr: 'fdv'`). `uses` = rolagens que consomem (0 = até acabar o tempo); `turns` =
 *    inícios do turno do dono até acabar (0 = sem tempo);
 *  - { kind: 'rd', amount, types, turns, text }: Redução de Dano fixa contra os tipos listados.
 * Duração em turnos conta o turno da ativação (mesma convenção do Estado de Frio Extremo e da 8ª Forma do Magma).
 * Cada nível: { effects, manual }. `manual` é a parte do buff que não se automatiza (condição, recuperação, retaliação).
 */
import { FORMS } from './breathing.mjs';
const TECNICA = (bonus) => ({
    kind: 'reminder',
    scope: 'acerto',
    bonus,
    uses: 1,
    turns: 1,
    text: `+${bonus} em Acerto nesta técnica`,
});
const ESQUIVA_BLOQUEIO = (bonus) => ({
    kind: 'reminder',
    scope: 'defesa',
    bonus,
    uses: 0,
    turns: 2,
    text: `+${bonus} em Esquiva e Bloqueio`,
});
const ACERTO_DOIS_TURNOS = (bonus) => ({
    kind: 'reminder',
    scope: 'acerto',
    bonus,
    uses: 0,
    turns: 2,
    text: `+${bonus} em Acerto`,
});
const FDV_ACERTO = {
    kind: 'reminder',
    scope: 'acerto',
    attr: 'fdv',
    uses: 0,
    turns: 3,
    text: '+FDV em Acerto com a arma revestida',
};
const FDV_DANO = {
    kind: 'reminder',
    scope: 'dano',
    attr: 'fdv',
    uses: 0,
    turns: 3,
    text: '+FDV no dano com a arma revestida',
};
const BLOQUEIO_ANUNCIADO = (bonus) => ({
    kind: 'reminder',
    scope: 'defesa',
    channel: 'bloqueio',
    bonus,
    uses: 1,
    turns: 1,
    text: `+${bonus} em Bloqueio contra o ataque anunciado`,
});
const RD_FISICA = (amount) => ({
    kind: 'rd',
    amount,
    types: ['cortante', 'perfurante', 'concussao'],
    turns: 1,
    text: `RD ${amount} contra Cortante, Perfurante e Concussão`,
});
/** Formas com buff numérico fechado: id → nível → { effects, manual }. Qualquer nível fora daqui fica texto. */
export const FORM_BUFFS = Object.freeze({
    // Respiração da Neve · 1ª Forma, Fluxo de Neve: a rolagem de Acerto desta técnica recebe +2 em todos os níveis.
    neve_01: {
        1: {
            effects: [TECNICA(2)],
        },
        2: {
            effects: [TECNICA(2)],
        },
        3: {
            effects: [TECNICA(2)],
        },
        4: {
            effects: [TECNICA(2)],
        },
    },
    // Respiração da Neve · 4ª Forma, Coração de Gelo: Esquiva e Bloqueio por 2 turnos; a partir do N3, +1/+2 em Acerto.
    neve_04: {
        1: {
            effects: [ESQUIVA_BLOQUEIO(1)],
        },
        2: {
            effects: [ESQUIVA_BLOQUEIO(2)],
        },
        3: {
            effects: [ESQUIVA_BLOQUEIO(2), ACERTO_DOIS_TURNOS(1)],
        },
        4: {
            effects: [ESQUIVA_BLOQUEIO(2), ACERTO_DOIS_TURNOS(2)],
        },
    },
    // Respiração da Neve · 5ª Forma, Avalanche Negativa: +1/+1/+2/+2 em Acerto desta técnica.
    neve_05: {
        1: {
            effects: [TECNICA(1)],
        },
        2: {
            effects: [TECNICA(1)],
        },
        3: {
            effects: [TECNICA(2)],
        },
        4: {
            effects: [TECNICA(2)],
        },
    },
    // Respiração da Neve · 6ª Forma, Abaixo de Zero: FDV em Acerto (N1) e também no dano (N2+), com a arma revestida,
    // por 3 turnos. A recuperação do N3 e a explosão do N4 são outros efeitos: ficam como texto.
    neve_06: {
        1: {
            effects: [FDV_ACERTO],
        },
        2: {
            effects: [FDV_ACERTO, FDV_DANO],
        },
        3: {
            effects: [FDV_ACERTO, FDV_DANO],
            manual: 'recupera 2 PDV ou 1 PDR ao aplicar Congelar',
        },
        4: {
            effects: [FDV_ACERTO, FDV_DANO],
            manual: 'recupera 2 PDV ou 1 PDR ao aplicar Congelar; a explosão de 6d4 só quando um inimigo chega a 5 Congelar (o cartão rola o 6d4 já na ativação: aplicar só nessa condição)',
        },
    },
    // Respiração das Chamas · 4º Estilo, Ondulação da Chama Fluorescente: +1 a +4 em Bloqueio (não em Esquiva), uma vez.
    chamas_04: {
        1: {
            effects: [BLOQUEIO_ANUNCIADO(1)],
        },
        2: {
            effects: [BLOQUEIO_ANUNCIADO(2)],
        },
        3: {
            effects: [BLOQUEIO_ANUNCIADO(3)],
        },
        4: {
            effects: [BLOQUEIO_ANUNCIADO(4)],
        },
    },
    // Respiração do Magma · 6ª Forma, Armadura do Rei: RD 4/6/8 contra físico até o início do próximo turno.
    // A retaliação dos N3 e N4 (dano em quem encosta) continua texto.
    magma_06: {
        2: {
            effects: [RD_FISICA(4)],
        },
        3: {
            effects: [RD_FISICA(6)],
            manual: 'retaliação de 1d6 de Concussão no primeiro contato corpo a corpo de cada rodada',
        },
        4: {
            effects: [RD_FISICA(8)],
            manual: 'retaliação de 1d8 + FDV de Concussão no primeiro contato corpo a corpo de cada rodada',
        },
    },
});
/**
 * Formas que ficam texto por inteiro, com o motivo. chamas_02 (Fogo Desconhecido) prevê um Ataque Padrão adicional:
 * o modelo de ações não tem vaga para um ataque fora da Ação de Ataque (o gate só avisa), e o +1d4/+2d4 pertence a
 * esse ataque específico. Automatizar seria inventar regra.
 */
export const FORM_BUFF_TEXT_ONLY = Object.freeze({
    chamas_02:
        'Ataque Padrão adicional sem gastar Ação de Ataque: o modelo de ações não tem essa vaga, e o +1d4/+2d4 pertence a esse ataque específico.',
});
const signed = (value) => (value >= 0 ? `+${value}` : String(value));
/**
 * What using one Form level turns into. `entry` is the catalog level ({ level, buff }); `attributes` gives the values
 * read at activation (FDV fixed then). Returns:
 *  - reminders: lembretes prontos para `actor.system.reminders` (ids fixos por Forma, para trocar ao reusar);
 *  - rd: RD fixa ({ amount, types, turns, source }) ou null;
 *  - applied: frases do cartão do que foi aplicado;
 *  - manual: o que continua texto neste nível ('' se nada).
 */
/** Texto do buff sem a cláusula "Cura ...;" (a cura automática). O que sobra (remoções, Exaustão) continua manual. */
export const semCuraAutomatica = (buff) =>
    String(buff ?? '')
        .replace(/^\s*Cura\b[^;]*(;\s*|$)/i, '')
        .trim();
export function formBuffPlan(formId, entry, { name = '', attributes = {} } = {}) {
    const source = `forma:${formId}`;
    const level = entry?.level;
    const tag = `${name || formId} N${level ?? ''}`;
    const mapped = FORM_BUFFS[formId]?.[level];
    const buff = String(entry?.buff ?? '').trim();
    if (!mapped)
        return {
            source,
            reminders: [],
            rd: null,
            applied: [],
            // Cura com fórmula (`heal`) é automática (useForm): a cláusula "Cura ..." sai do texto manual.
            manual: entry?.heal ? semCuraAutomatica(buff) : buff,
            mapped: false,
        };
    const reminders = [];
    let rd = null;
    const applied = [];
    mapped.effects.forEach((e, index) => {
        applied.push(`${tag}: ${e.text}`);
        if (e.kind === 'rd') {
            rd = {
                amount: e.amount,
                types: [...e.types],
                turns: e.turns,
                source,
            };
            return;
        }
        const value = e.attr ? Math.trunc(Number(attributes[e.attr]) || 0) : e.bonus;
        reminders.push({
            id: `${source}#${index}`,
            label: `${tag}: ${e.text}`,
            scope: e.scope,
            channel: e.channel ?? '',
            mode: '',
            bonus: signed(value),
            uses: e.uses ?? 0,
            turns: e.turns ?? 0,
            source,
        });
    });
    return {
        source,
        reminders,
        rd,
        applied,
        manual: mapped.manual ?? '',
        mapped: true,
    };
}
/**
 * RD fixa que fica no actor: uma só. Outra Forma com RD só troca a atual se estiver inativa, se for a mesma Forma ou
 * se for maior (a RD de Formas não se acumula: a 8ª do Magma diz "não se acumula com a da 6ª").
 */
export function nextFormRd(current, incoming) {
    const active = current?.turns > 0 ? current : null;
    if (!active || active.source === incoming.source || incoming.amount >= active.amount)
        return incoming;
    return active;
}
/**
 * Catalog buffs this module does NOT automate, for the card and the contract test: a level with no mapping (whole
 * text), or the part of a mapped level left as `manual`. `text` is what stays as text.
 */
export function unmappedBuffs(forms = FORMS) {
    return Object.values(forms)
        .flat()
        .flatMap((form) =>
            form.levels.flatMap((entry) => {
                if (!entry.buff) return [];
                const plan = formBuffPlan(form.id, entry, {
                    name: form.name,
                });
                if (plan.mapped && !plan.manual) return [];
                return [
                    {
                        formId: form.id,
                        level: entry.level,
                        text: plan.manual,
                        reason: plan.mapped
                            ? 'parte fora do mapeamento (condição, recuperação ou retaliação)'
                            : (FORM_BUFF_TEXT_ONLY[form.id] ?? 'sem mapeamento fechado'),
                    },
                ];
            })
        );
}
