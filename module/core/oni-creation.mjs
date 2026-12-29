/**
 * Criação do Oni, regra pura: valida origem, nível, especialização, a reserva de atributos e o +1 em três atributos,
 * e monta o update do ator. Sem Foundry; o app em module/apps/oni-creation.mjs só desenha e chama isto.
 *
 * Reserva: 4 / 3 / 2 / 2 / 1 / 1 / 1, um valor por atributo (plans/night-assassins-criacao-atributos-progressao.md §1.2).
 * Depois da distribuição, +1 em três atributos diferentes, à escolha do jogador, sem repetir atributo (§1.3). O total
 * final de cada atributo não passa de ONI_ATTRIBUTE_CAP (12).
 */
import { ONI_ATTRIBUTE_CAP, ONI_ORIGINS, ONI_SPECIALIZATIONS, oniMaxResources } from './oni.mjs';
export const ONI_ATTRIBUTE_IDS = Object.freeze(['vit', 'dex', 'for', 'car', 'fdv', 'int', 'sab']);
export const ONI_CREATION_POOL = Object.freeze([4, 3, 2, 2, 1, 1, 1]);
/** §1.3: +1 em três atributos diferentes, à escolha do jogador. */
export const ONI_CREATION_BONUS_COUNT = 3;
export const ONI_CREATION_BONUS_VALUE = 1;
export const ONI_CREATION_TYPES = Object.freeze(['oni', 'minion']);
export const MINION_MAX_LEVEL = 6;
/** Verdadeiro quando o ator Oni foi criado como Minion (flag canônica `flags.night-assassins.oniCreation` ou nota legada). */
export function isMinionOni(actorOrFlags, system = null) {
    const flags = actorOrFlags?.flags ?? actorOrFlags;
    const creation =
        typeof actorOrFlags?.getFlag === 'function'
            ? actorOrFlags.getFlag('night-assassins', 'oniCreation')
            : flags?.['night-assassins']?.oniCreation;
    if (creation?.creationType === 'minion') return true;
    if (creation?.creationType === 'oni') return false;
    const sys = system ?? actorOrFlags?.system;
    return typeof sys?.notes === 'string' && sys.notes.startsWith('[Minion Oni]');
}
/** Guia de Criação Rápida Minions Onis (§4-5): PDV = base + Nível + VIT; PDK de Cena = base + FDV. */
export const MINION_TIERS = Object.freeze({
    fraco: {
        id: 'fraco',
        name: 'Minion Fraco',
        pdvBase: 8,
        pdkBase: 2,
    },
    comum: {
        id: 'comum',
        name: 'Minion Comum',
        pdvBase: 12,
        pdkBase: 4,
    },
    forte: {
        id: 'forte',
        name: 'Minion Forte',
        pdvBase: 16,
        pdkBase: 6,
    },
});
/** Guia de Criação Rápida Minions Onis (§3): pacotes prontos de atributos. */
export const MINION_PACKAGES = Object.freeze({
    bruto: {
        id: 'bruto',
        name: 'Bruto',
        attributes: Object.freeze({
            for: 4,
            vit: 3,
            fdv: 2,
            dex: 1,
            int: 0,
            sab: 1,
            car: 0,
        }),
    },
    rapido: {
        id: 'rapido',
        name: 'Rápido',
        attributes: Object.freeze({
            dex: 4,
            sab: 3,
            fdv: 2,
            vit: 1,
            for: 1,
            int: 0,
            car: 0,
        }),
    },
    resistente: {
        id: 'resistente',
        name: 'Resistente',
        attributes: Object.freeze({
            vit: 4,
            for: 3,
            fdv: 2,
            dex: 1,
            int: 0,
            sab: 1,
            car: 0,
        }),
    },
    toxico: {
        id: 'toxico',
        name: 'Tóxico',
        attributes: Object.freeze({
            vit: 4,
            dex: 3,
            car: 2,
            fdv: 1,
            for: 1,
            int: 0,
            sab: 0,
        }),
    },
    tecnico: {
        id: 'tecnico',
        name: 'Técnico',
        attributes: Object.freeze({
            int: 4,
            dex: 3,
            fdv: 2,
            sab: 1,
            for: 0,
            vit: 1,
            car: 0,
        }),
    },
    intimidador: {
        id: 'intimidador',
        name: 'Intimidador',
        attributes: Object.freeze({
            car: 4,
            fdv: 3,
            vit: 2,
            for: 1,
            dex: 0,
            int: 1,
            sab: 0,
        }),
    },
});
/** Guia de Criação Rápida Minions Onis (§6): ataques básicos. */
export const MINION_ATTACKS = Object.freeze([
    {
        id: 'garras',
        name: 'Garras',
        desc: '1d20 + DEX · 1d6 + DEX Cortante',
    },
    {
        id: 'mordida',
        name: 'Mordida',
        desc: '1d20 + FOR/DEX · 1d6 + atributo Perfurante (+1 PDK)',
    },
    {
        id: 'pancada',
        name: 'Pancada',
        desc: '1d20 + FOR · 1d6 + FOR Concussão',
    },
    {
        id: 'arma_suja',
        name: 'Arma Suja',
        desc: '1d20 + FOR/DEX · 1d8 + atributo',
    },
]);
/** Guia de Criação Rápida Minions Onis (§9): fraquezas simples. */
export const MINION_WEAKNESSES = Object.freeze([
    'Foge ao sofrer dano de Nichirin',
    'Ataca sempre o alvo mais ferido',
    'Abandona tudo para se alimentar',
    'Obedece ordens sem pensar',
    'Tem medo de fogo',
    'Não atravessa glicínia',
    'Protege uma vítima específica',
    'Não entende armadilhas',
    'Persegue quem o feriu primeiro',
    'Fica previsível depois de errar um ataque',
]);
/** Escalas permitidas para seleção de Kekkijutsu inicial na criação (Guia do Mestre §18-19). */
export const KEKKIJUTSU_CREATION_SCALES = Object.freeze(['minion', 'oni_comum']);
/**
 * Pontos de atributo que os marcos de nível dão (Progressão 1–20, seção "Ganhos"): +1 em 3, 4, 6, 8 e 11; +1 em
 * dois atributos no 12; +2 no 13 (VIT/FOR/DEX, ou +1+1); +2 FDV no 16. Até o nível 20 somam 11 pontos.
 */
const ATTRIBUTE_POINTS_BY_LEVEL = Object.freeze({
    3: 1,
    4: 1,
    6: 1,
    8: 1,
    11: 1,
    12: 2,
    13: 2,
    16: 2,
});
/** Pontos de atributo ganhos do nível 1 até `level` (inclusive). Não distribui nada: só conta. */
export function attributePointsUpTo(level) {
    const n = Math.max(1, Math.min(20, Math.trunc(Number(level)) || 1));
    return Object.entries(ATTRIBUTE_POINTS_BY_LEVEL).reduce(
        (sum, [lv, points]) => sum + (Number(lv) <= n ? points : 0),
        0
    );
}
/** Total final de cada atributo: a reserva mais o +1 de cada atributo escolhido. */
export function oniFinalAttributes(assigned = {}, bonus = []) {
    const chosen = new Set((Array.isArray(bonus) ? bonus : []).filter(Boolean));
    return Object.fromEntries(
        ONI_ATTRIBUTE_IDS.map((id) => [
            id,
            Math.trunc(Number(assigned?.[id])) + (chosen.has(id) ? ONI_CREATION_BONUS_VALUE : 0),
        ])
    );
}
/** PDV e PDK de Cena de um Minion Oni (Guia de Criação Rápida Minions Onis §4-5). */
export function minionMaxResources({ tier = 'comum', level = 1, attributes = {} }) {
    const t = MINION_TIERS[tier];
    if (!t)
        return {
            pdv: null,
            pdk: null,
        };
    const lv = Math.max(1, Math.min(MINION_MAX_LEVEL, Math.trunc(Number(level)) || 1));
    const vit = Math.trunc(Number(attributes.vit) || 0);
    const fdv = Math.trunc(Number(attributes.fdv) || 0);
    return {
        pdv: t.pdvBase + lv + vit,
        pdk: t.pdkBase + fdv,
    };
}
/**
 * Prévia de PDV e PDK iniciais calculada pela fonte antes de confirmar a criação.
 * - Oni / Exterminador Corrompido: PDV e PDK iniciais do Nível 1 pela fórmula da Origem (e PDK acumulado no nível).
 * - Minion Oni: PDV e PDK de Cena pelas fórmulas de Minion (§4-5).
 */
export function oniCreationPreview(draft = {}) {
    const creationType = draft.creationType === 'minion' ? 'minion' : 'oni';
    if (creationType === 'minion') {
        const pkg = MINION_PACKAGES[draft.minionPackage];
        const attrs = pkg ? pkg.attributes : defaultAssignment();
        const res = minionMaxResources({
            tier: draft.minionTier,
            level: draft.level,
            attributes: attrs,
        });
        return {
            valid: res.pdv !== null && Boolean(pkg),
            isMinion: true,
            pdv: res.pdv,
            pdk: res.pdk,
            levelPdk: res.pdk,
            attributes: attrs,
        };
    }
    const attrs = oniFinalAttributes(draft.assigned, draft.bonus);
    const originId = draft.originId;
    if (!Object.hasOwn(ONI_ORIGINS, originId)) {
        return {
            valid: false,
            isMinion: false,
            pdv: null,
            pdk: null,
            levelPdk: null,
            attributes: attrs,
        };
    }
    const extra = {
        fallLevel: Math.trunc(Number(draft.fallLevel)) || 0,
        formerPdrMax: Math.trunc(Number(draft.formerPdrMax)) || 0,
    };
    const initial = oniMaxResources({
        level: 1,
        origin: originId,
        attributes: attrs,
        extra,
    });
    const atLevel = oniMaxResources({
        level: draft.level,
        origin: originId,
        attributes: attrs,
        extra,
    });
    return {
        valid: initial.pdv !== null,
        isMinion: false,
        pdv: initial.pdv,
        pdk: initial.pdk,
        levelPdk: atLevel.pdk,
        attributes: attrs,
    };
}
/**
 * Regra mínima de elegibilidade para Kekkijutsu inicial na criação:
 * - Adepto das Trevas: começa com 1 Kekkijutsu no Nível 1 (Origens Oni.md).
 * - Demais Onis: desbloqueiam o primeiro Kekkijutsu no Nível 3 (Progressão dos Onis 1-20).
 * - Minion: opcional (Truque de Sangue da escala Minion, Guia do Mestre §18-19).
 */
export function kekkijutsuCreationEligibility({
    creationType = 'oni',
    originId = '',
    level = 1,
} = {}) {
    const lv = Math.trunc(Number(level)) || 1;
    if (creationType === 'minion') {
        return {
            grantsInitial: false,
            scaleHint: 'Minion',
            reason: 'Minion pode receber 1 Kekkijutsu menor da escala Minion (opcional).',
        };
    }
    if (originId === 'adepto_das_trevas') {
        return {
            grantsInitial: true,
            scaleHint: 'Oni Comum',
            reason: 'Adepto das Trevas começa com 1 Kekkijutsu já no Nível 1 (opcional escolher do compêndio agora).',
        };
    }
    if (lv >= 3) {
        return {
            grantsInitial: true,
            scaleHint: 'Oni Comum',
            reason: 'Onis desbloqueiam o primeiro Kekkijutsu no Nível 3 (opcional escolher do compêndio agora).',
        };
    }
    return {
        grantsInitial: false,
        scaleHint: 'Oni Comum',
        reason: 'Onis de Nível 1–2 ainda não possuem Kekkijutsu, salvo Adepto das Trevas (seleção opcional).',
    };
}
/** Filtra itens do compêndio `night-assassins.kekkijutsus` nas escalas iniciais (`minion` e `oni_comum`). */
export function filterInitialKekkijutsus(items = []) {
    return (Array.isArray(items) ? items : []).filter(
        (item) =>
            item?.type === 'kekkijutsu' && KEKKIJUTSU_CREATION_SCALES.includes(item.system?.escala)
    );
}
/** Lista de erros da criação. Vazia quando pode gravar. `bonus` são os ids dos três atributos do +1. */
export function validateOniCreation({
    creationType = 'oni',
    originId,
    level,
    specializationId = '',
    assigned,
    bonus = [],
    fallLevel,
    formerPdrMax,
    minionTier,
    minionPackage,
}) {
    const errors = [];
    const type = creationType === 'minion' ? 'minion' : 'oni';
    if (type === 'minion') {
        const effectiveOrigin = originId || 'oni_comum';
        if (!Object.hasOwn(ONI_ORIGINS, effectiveOrigin)) errors.push('Escolha uma Origem.');
        const lv = Math.trunc(Number(level));
        if (!(lv >= 1 && lv <= MINION_MAX_LEVEL))
            errors.push(`Minion: nível entre 1 e ${MINION_MAX_LEVEL}.`);
        if (!Object.hasOwn(MINION_TIERS, minionTier)) errors.push('Escolha o tipo de Minion.');
        if (!Object.hasOwn(MINION_PACKAGES, minionPackage))
            errors.push('Escolha o pacote de atributos do Minion.');
        if (specializationId && !ONI_SPECIALIZATIONS.some((s) => s.id === specializationId))
            errors.push('Especialização desconhecida.');
        return {
            ok: errors.length === 0,
            errors,
        };
    }
    if (!Object.hasOwn(ONI_ORIGINS, originId)) errors.push('Escolha uma Origem.');
    const lv = Math.trunc(Number(level));
    if (!(lv >= 1 && lv <= 20)) errors.push('Nível entre 1 e 20.');
    if (specializationId && !ONI_SPECIALIZATIONS.some((s) => s.id === specializationId))
        errors.push('Especialização desconhecida.');
    if (originId === 'exterminador_corrompido') {
        const fall = Math.trunc(Number(fallLevel));
        const former = Math.trunc(Number(formerPdrMax));
        if (!(fall >= 1 && fall <= 20))
            errors.push('Informe o Nível de Queda (1 a 20) para Exterminador Corrompido.');
        if (!Number.isFinite(former) || former < 0)
            errors.push('Informe o PDR Máximo Anterior (≥ 0) para Exterminador Corrompido.');
    }
    const values = ONI_ATTRIBUTE_IDS.map((id) => Math.trunc(Number(assigned?.[id])));
    if (values.some((v) => !Number.isFinite(v))) {
        errors.push('Todo atributo precisa de um valor.');
    } else {
        const given = [...values].sort((a, b) => b - a).join(',');
        const pool = [...ONI_CREATION_POOL].sort((a, b) => b - a).join(',');
        if (given !== pool)
            errors.push(`A reserva é ${ONI_CREATION_POOL.join(' / ')}: cada valor entra uma vez.`);
    }
    const list = Array.isArray(bonus) ? bonus : [];
    const chosen = list.filter(Boolean);
    let bonusOk = true;
    if (chosen.length !== ONI_CREATION_BONUS_COUNT) {
        bonusOk = false;
        errors.push(
            `Escolha ${ONI_CREATION_BONUS_COUNT} atributos para o +${ONI_CREATION_BONUS_VALUE}, um em cada campo.`
        );
    } else if (chosen.some((id) => !ONI_ATTRIBUTE_IDS.includes(id))) {
        bonusOk = false;
        errors.push('Atributo do +1 desconhecido.');
    } else if (new Set(chosen).size !== chosen.length) {
        bonusOk = false;
        errors.push('O +1 cai em três atributos diferentes: não repita um atributo.');
    }
    if (bonusOk && values.every(Number.isFinite)) {
        const final = oniFinalAttributes(assigned, chosen);
        if (ONI_ATTRIBUTE_IDS.some((id) => final[id] > ONI_ATTRIBUTE_CAP))
            errors.push(
                `Teto de ${ONI_ATTRIBUTE_CAP} por atributo, contando o +${ONI_CREATION_BONUS_VALUE}.`
            );
    }
    return {
        ok: errors.length === 0,
        errors,
    };
}
/** Update do ator para a criação (caminhos `system.*`), ou `{ ok: false, errors }` se a entrada não serve. */
export function oniCreationUpdate(input) {
    const check = validateOniCreation(input);
    if (!check.ok)
        return {
            ok: false,
            errors: check.errors,
            update: null,
        };
    const type = input.creationType === 'minion' ? 'minion' : 'oni';
    const lv = Math.trunc(Number(input.level));
    if (type === 'minion') {
        const originId = input.originId || 'oni_comum';
        const attrs = MINION_PACKAGES[input.minionPackage].attributes;
        const target = minionMaxResources({
            tier: input.minionTier,
            level: lv,
            attributes: attrs,
        });
        const base = oniMaxResources({
            level: lv,
            origin: originId,
            attributes: attrs,
            pdvRolls: {},
        });
        const update = {
            'system.originId': originId,
            'system.level': lv,
            'system.specializationId': input.specializationId || '',
            'system.resources.pdv.bonus': target.pdv - base.pdv,
            'system.resources.pdk.bonus': target.pdk - base.pdk,
            'flags.night-assassins.oniCreation': {
                creationType: 'minion',
                minionTier: input.minionTier,
                minionPackage: input.minionPackage,
            },
        };
        for (let n = 2; n <= 12; n++) update[`system.pdvRolls.${n}`] = 0;
        for (const id of ONI_ATTRIBUTE_IDS) update[`system.attributes.${id}`] = attrs[id];
        const attack = MINION_ATTACKS.find((a) => a.id === input.minionAttack);
        const notesParts = [
            `[Minion Oni] ${MINION_TIERS[input.minionTier].name} · Pacote ${MINION_PACKAGES[input.minionPackage].name}`,
            attack ? `Ataque Básico: ${attack.name} (${attack.desc})` : '',
            input.minionTrait ? `Traço: ${String(input.minionTrait).trim()}` : '',
            input.minionWeakness ? `Fraqueza: ${String(input.minionWeakness).trim()}` : '',
        ].filter(Boolean);
        if (notesParts.length) update['system.notes'] = notesParts.join('\n');
        return {
            ok: true,
            errors: [],
            update,
        };
    }
    const update = {
        'system.originId': input.originId,
        'system.level': lv,
        'system.specializationId': input.specializationId || '',
        'flags.night-assassins.oniCreation': {
            creationType: 'oni',
        },
    };
    if (input.originId === 'exterminador_corrompido') {
        update['system.fallLevel'] = Math.trunc(Number(input.fallLevel));
        update['system.formerPdrMax'] = Math.trunc(Number(input.formerPdrMax));
    }
    const final = oniFinalAttributes(input.assigned, input.bonus);
    for (const id of ONI_ATTRIBUTE_IDS) update[`system.attributes.${id}`] = final[id];
    return {
        ok: true,
        errors: [],
        update,
    };
}
/** Reserva inicial sugerida: vit 4, dex 3, for 2, car 2, fdv 1, int 1, sab 1 (sempre válida). */
export function defaultAssignment() {
    return Object.fromEntries(ONI_ATTRIBUTE_IDS.map((id, i) => [id, ONI_CREATION_POOL[i]]));
}
/** Todos os trios de atributos distintos, na ordem da lista de atributos. */
function threeOf(ids) {
    const out = [];
    for (let i = 0; i < ids.length; i++)
        for (let j = i + 1; j < ids.length; j++)
            for (let k = j + 1; k < ids.length; k++) out.push([ids[i], ids[j], ids[k]]);
    return out;
}
/**
 * Rascunho inicial a partir dos atributos gravados. Se eles são a reserva mais o +1 em três atributos (soma 17), o
 * rascunho parte da reserva e marca esses três. Se são só a reserva (soma 14, Oni anterior à regra do +1), mantém a
 * distribuição e deixa os três campos do +1 vazios. Caso contrário (Oni novo, zerado ou gravado de outro jeito), parte
 * da reserva sugerida e também deixa o +1 vazio. Entre os trios que servem para a soma 17, vale o primeiro na ordem dos
 * atributos.
 */
export function startingDraft(attributes = {}) {
    const stored = Object.fromEntries(
        ONI_ATTRIBUTE_IDS.map((id) => [id, Math.trunc(Number(attributes?.[id]) || 0)])
    );
    const pool = [...ONI_CREATION_POOL].sort((a, b) => b - a).join(',');
    const sorted = (obj) =>
        Object.values(obj)
            .sort((a, b) => b - a)
            .join(',');
    // Reserva pura (soma 14), gravada antes da regra do +1: preserva a distribuição; o +1 fica para o jogador escolher.
    if (sorted(stored) === pool)
        return {
            assigned: stored,
            bonus: Array(ONI_CREATION_BONUS_COUNT).fill(''),
        };
    for (const trio of threeOf(ONI_ATTRIBUTE_IDS)) {
        const base = Object.fromEntries(
            ONI_ATTRIBUTE_IDS.map((id) => [
                id,
                stored[id] - (trio.includes(id) ? ONI_CREATION_BONUS_VALUE : 0),
            ])
        );
        if (sorted(base) === pool)
            return {
                assigned: base,
                bonus: trio,
            };
    }
    return {
        assigned: defaultAssignment(),
        bonus: Array(ONI_CREATION_BONUS_COUNT).fill(''),
    };
}
