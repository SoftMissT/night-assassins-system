/**
 * Armas de Pacto (v3.0 — Mecânica Geral Consolidada) & A Alma da Lâmina (Aetherion e as 12 Cores v3.1).
 * Pure rules only (no Foundry globals).
 *
 * Three separate layers:
 *   1. Physical weapon (Aetherion: +1 hit on proficient standard attacks)
 *   2. Alma da Lâmina (Koe, Baptism d6, Color d12, Integration I–IV; PDR bonuses live here)
 *   3. Pact Demon (1 unique humanoid demon + animal familiar from Stage I; NEVER consumes PDR)
 */
export const PACTO_USES_PDR = false;
export const AETHERION_HIT_BONUS = 1;
export const CEREMONY_WEIGHT_CD = 13;
export const CEREMONY_INNER_WORLD_CD = 14;
export const ALLY_WILL_CLASH_BONUS = 2;
export const MAX_ALMA_PDR_BONUS = 51;
/** Baptism of Forge (1d6 secret roll). */
export const BAPTISMS = Object.freeze({
    perturbado: Object.freeze({
        id: 'perturbado',
        name: 'Batismo Perturbado',
        roll: [1, 2],
        pdrBonus: 0,
        note: 'Cena de reconciliação distinta do marco de Simbiose.',
    }),
    comum: Object.freeze({
        id: 'comum',
        name: 'Batismo Comum',
        roll: [3, 4],
        pdrBonus: 0,
        note: 'Dualidade padrão; evolução normal por marcos.',
    }),
    purificado: Object.freeze({
        id: 'purificado',
        name: 'Batismo Purificado',
        roll: [5, 5],
        pdrBonus: 0,
        note: 'Reconhecimento inicial já cumprido; exige marco e nível para Simbiose.',
    }),
    mestre: Object.freeze({
        id: 'mestre',
        name: 'Batismo de Mestre',
        roll: [6, 6],
        pdrBonus: 5,
        note: 'Dualidade Avançada: +5 PDR máximo persistente e Cor intensa no primeiro toque.',
    }),
});
export function baptismFromD6(n) {
    const v = Math.trunc(Number(n));
    return Object.values(BAPTISMS).find((b) => v >= b.roll[0] && v <= b.roll[1]) ?? null;
}
/** The 12 Blade Colors (A Alma da Lâmina v3.1). */
export const BLADE_COLORS = Object.freeze({
    cinza: Object.freeze({
        id: 'cinza',
        d12: 1,
        name: 'Cinza',
        trait: 'Silêncio',
        hex: '#969CA8',
        passive: '-1 custo de PDR em Formas usadas com esta lâmina (mín. 0).',
        activeGift: 'Nenhum (permite Despertar Latente narrativo único).',
        hiddenGift:
            'Silêncio Absoluto: benefícios da Cor Cinza não podem ser suprimidos por corrupção espiritual.',
    }),
    laranja: Object.freeze({
        id: 'laranja',
        d12: 2,
        name: 'Laranja',
        trait: 'Ferida',
        hex: '#F08A32',
        passive:
            '+3 Sangramento no acerto e 1d4 PDV no início dos próximos 2 turnos (não cumulativo).',
        activeGift:
            '1×/combate: em acerto crítico, Sangramento dura até o fim do combate sem resistência.',
        hiddenGift:
            '3 alvos sangrando por esta Cor dão Desvantagem em testes de VIT contra o portador.',
    }),
    azul: Object.freeze({
        id: 'azul',
        d12: 3,
        name: 'Azul',
        trait: 'Controle',
        hex: '#377DD2',
        passive: '+3 em Esquiva e Bloqueio.',
        activeGift:
            'Reação (1×/rodada): após Bloqueio corpo a corpo, contra-golpe automático (dano mínimo da arma).',
        hiddenGift:
            'Postura Azul: quase-bloqueios que falham por até 2 também ativam o contra-golpe.',
    }),
    verde: Object.freeze({
        id: 'verde',
        d12: 4,
        name: 'Verde',
        trait: 'Raízes',
        hex: '#42A66B',
        passive: 'Recupera PDV = FDV no início de cada turno.',
        activeGift: '1×/combate (sem ação): ao cair abaixo de 25% do PDV máximo, recupera 2×FDV.',
        hiddenGift: 'Aliados a 3 m recuperam 1 PDV/turno enquanto a lâmina estiver íntegra.',
    }),
    branca: Object.freeze({
        id: 'branca',
        d12: 5,
        name: 'Branca',
        trait: 'Clareza',
        hex: '#F4F5F6',
        passive: '+3 em SAB (percepção visual); brilho suave de 3 m.',
        activeGift: '1×/combate: revela direção de Oni oculto/invisível a até 15 m.',
        hiddenGift: 'O portador nunca pode ser surpreendido.',
    }),
    preta: Object.freeze({
        id: 'preta',
        d12: 6,
        name: 'Preta',
        trait: 'Absorção',
        hex: '#4A4A5A',
        passive: '+4 em Bloqueio.',
        activeGift:
            '1×/sessão: copia o Passivo Base de outra Nichirin por 1 cena (contato físico).',
        hiddenGift: 'Copia até 2 Cores distintas simultaneamente pela sessão inteira.',
    }),
    dourada: Object.freeze({
        id: 'dourada',
        d12: 7,
        name: 'Dourada',
        trait: 'Trovão',
        hex: '#D4AF37',
        passive: '+4 em Acerto com esta lâmina.',
        activeGift: '1×/combate: Ataque Padrão realiza 2 ataques com -2 de Acerto cada.',
        hiddenGift: 'Dom Ativo permite 3 ataques no mesmo Ataque Padrão (-2 Acerto cada).',
    }),
    roxa: Object.freeze({
        id: 'roxa',
        d12: 8,
        name: 'Roxa',
        trait: 'Veneno',
        hex: '#8E55C7',
        passive: '+3 Dano Venenoso por ataque (alvo testa VIT CD 12 para metade).',
        activeGift:
            '1×/combate: 3º ataque consecutivo no mesmo alvo ignora resistências no veneno.',
        hiddenGift: 'Veneno suprime regeneração de Oni em 50%.',
    }),
    coral: Object.freeze({
        id: 'coral',
        d12: 9,
        name: 'Coral',
        trait: 'Urgência',
        hex: '#FF796D',
        passive: '+4 em Iniciativa.',
        activeGift: '1×/combate: rouba a Iniciativa de um inimigo (age imediatamente antes dele).',
        hiddenGift: 'O portador sempre age no topo da Iniciativa.',
    }),
    rosa: Object.freeze({
        id: 'rosa',
        d12: 10,
        name: 'Rosa',
        trait: 'Proteção',
        hex: '#E99ABA',
        passive: '+4 PDR Máximo por Nível de Respiração (máx. +16).',
        activeGift:
            '1×/combate (Reação): Escudo Espiritual concede RD 3 a um aliado adjacente contra o ataque.',
        hiddenGift: 'Escudo afeta todos os aliados a até 3 m com RD 2 por 1 turno.',
    }),
    vermelha: Object.freeze({
        id: 'vermelha',
        d12: 11,
        name: 'Vermelha',
        trait: 'Luto Armado',
        hex: '#CB3545',
        passive:
            '+2 Dano Fixo; +2 extra por ataque consecutivo no mesmo alvo (até +6 extra / +8 total).',
        activeGift:
            '1×/combate: Alvo do Luto — por 1 turno, seus ataques contra ele causam Dano Máximo.',
        hiddenGift:
            'Alvo do Luto dura o combate inteiro e o acúmulo não reseta enquanto o alvo viver.',
    }),
    ambar: Object.freeze({
        id: 'ambar',
        d12: 12,
        name: 'Âmbar',
        trait: 'Legado',
        hex: '#D99829',
        passive:
            '+2 contra medo/Amedrontado; 1×/Descanso Curto rerrola teste ou ataque falho com Vantagem.',
        activeGift: '1×/combate (sem ação): ao cair a 0 PDV, retorna imediatamente com 1 PDV.',
        hiddenGift:
            'Dom Ativo 2×/combate; após retornar a 1 PDV, recebe +2 Acerto até o fim do combate.',
    }),
});
export function colorFromD12(n) {
    const v = Math.trunc(Number(n));
    return Object.values(BLADE_COLORS).find((c) => c.d12 === v) ?? null;
}
/** Four Integration Stages of the Alma da Lâmina (v3.1 §5). */
export const INTEGRATION_STAGES = Object.freeze({
    1: Object.freeze({
        stage: 1,
        roman: 'I',
        name: 'Dualidade',
        minLevel: 1,
        pdrBonus: 0,
        formPdrReduction: 0,
        hiddenGiftUnlocked: false,
    }),
    2: Object.freeze({
        stage: 2,
        roman: 'II',
        name: 'Simbiose',
        minLevel: 4,
        pdrBonus: 10,
        formPdrReduction: 0,
        hiddenGiftUnlocked: false,
    }),
    3: Object.freeze({
        stage: 3,
        roman: 'III',
        name: 'Unificação',
        minLevel: 8,
        pdrBonus: 20,
        formPdrReduction: 0,
        hiddenGiftUnlocked: false,
    }),
    4: Object.freeze({
        stage: 4,
        roman: 'IV',
        name: 'Identidade',
        minLevel: 12,
        pdrBonus: 30,
        formPdrReduction: 1,
        hiddenGiftUnlocked: true,
    }),
});
/**
 * Total persistent PDR max bonus from the Alma da Lâmina layer (v3.1 §6):
 * Integration (0/10/20/30) + Master Baptism (+5) + Rosa (+4 × breathingLevel, capped at 16).
 * Capped at +51 PDR.
 */
export function almaPdrMaxBonus({
    integration = 0,
    baptism = '',
    color = '',
    breathingLevel = 0,
    includeRosa = true,
} = {}) {
    const intBonus = INTEGRATION_STAGES[Math.trunc(Number(integration) || 0)]?.pdrBonus ?? 0;
    const bapBonus = BAPTISMS[baptism]?.pdrBonus ?? 0;
    const rosaBonus =
        includeRosa && color === 'rosa'
            ? Math.min(16, 4 * Math.max(0, Math.trunc(Number(breathingLevel) || 0)))
            : 0;
    return Math.min(MAX_ALMA_PDR_BONUS, intBonus + bapBonus + rosaBonus);
}
/** PDR cost reduction on Breathing Forms from Cinza (-1) and Identidade (-1), cumulative, floor 0 at call site. */
export function almaFormPdrReduction({ color = '', integration = 0 } = {}) {
    const cinza = color === 'cinza' ? 1 : 0;
    const id = INTEGRATION_STAGES[Math.trunc(Number(integration) || 0)]?.formPdrReduction ?? 0;
    return cinza + id;
}
/**
 * Flat numeric combat-channel bonuses granted by the Blade Color passive (A Alma da Lâmina v3.1).
 * Returns an array of `{ channel, value, label }` entries for SlayerData#prepareDerivedData.
 */
export function almaColorBonuses(color = '') {
    const c = BLADE_COLORS[color];
    if (!c) return [];
    const label = `Alma da Lâmina (${c.name})`;
    switch (color) {
        case 'azul':
            return [
                {
                    channel: 'esquiva',
                    value: 3,
                    label,
                },
                {
                    channel: 'bloqueio',
                    value: 3,
                    label,
                },
            ];
        case 'preta':
            return [
                {
                    channel: 'bloqueio',
                    value: 4,
                    label,
                },
            ];
        case 'dourada':
            return [
                {
                    channel: 'acerto',
                    value: 4,
                    label,
                },
            ];
        case 'coral':
            return [
                {
                    channel: 'iniciativa',
                    value: 4,
                    label,
                },
            ];
        case 'vermelha':
            return [
                {
                    channel: 'danoFixo',
                    value: 2,
                    label,
                },
            ];
        default:
            return [];
    }
}
/* ------------------------------------------------------ Pacto Demoníaco (v3.0) ------------------------------------------------------ */
/** Exactly three functional stages of Demon Power (v3.0 §4). */
export const PACTO_STAGES = Object.freeze({
    0: Object.freeze({
        stage: 0,
        roman: '—',
        name: 'Sem Pacto',
        desc: 'Cerimônia de Vínculo ainda não realizada.',
    }),
    1: Object.freeze({
        stage: 1,
        roman: 'I',
        name: 'Pacto Inicial',
        desc: 'Ativação gratuita pelo nome do Demônio (sem ação, sem manutenção) e Manifestação Familiar animal disponível.',
    }),
    2: Object.freeze({
        stage: 2,
        roman: 'II',
        name: 'Primeira Liberação',
        desc: 'Revelação superior (Shikai): conquistada por Capacidade, Relação, Reconhecimento e Prova no Mundo Interior.',
    }),
    3: Object.freeze({
        stage: 3,
        roman: 'III',
        name: 'Liberação Verdadeira',
        desc: 'Expressão máxima singular (Bankai): expande o conceito da arma e do Demônio.',
    }),
});
/** Progressive Possession phases (v3.0 §12). */
export const POSSESSION_PHASES = Object.freeze({
    0: Object.freeze({
        phase: 0,
        name: 'Estável',
        desc: 'Portador no controle pleno.',
    }),
    1: Object.freeze({
        phase: 1,
        name: 'Influência',
        desc: 'Pensamentos, emoções, impulsos, sonhos e tentações sofrem interferência.',
    }),
    2: Object.freeze({
        phase: 2,
        name: 'Interferência no Controle',
        desc: 'O Demônio disputa movimentos e decisões concretas do corpo.',
    }),
    3: Object.freeze({
        phase: 3,
        name: 'Possessão Total',
        desc: 'O Demônio assume completamente o controle.',
    }),
});
export function advancePossession(phase) {
    return Math.min(3, Math.max(0, Math.trunc(Number(phase) || 0)) + 1);
}
export function recoverPossession(phase) {
    return Math.max(0, Math.min(3, Math.trunc(Number(phase) || 0)) - 1);
}
/** Urna Response options in the Ceremony (O Chamado das Urnas / Cerimônia §4.B). */
export const URNA_RESPONSES = Object.freeze({
    escolhido: Object.freeze({
        id: 'escolhido',
        name: 'Escolhido pelo Demônio',
        intensityBonus: 3,
        postureMode: 'normal',
    }),
    portador: Object.freeze({
        id: 'portador',
        name: 'Escolha do Portador',
        intensityBonus: 0,
        postureMode: 'vantagem',
    }),
    tomado: Object.freeze({
        id: 'tomado',
        name: 'Tomado pela Urna',
        intensityBonus: 0,
        postureMode: 'desvantagem',
    }),
});
/** Ceremony Test 1: Demon Posture (1d20). */
export function postureFromD20(n) {
    const v = Math.trunc(Number(n));
    if (v >= 15)
        return {
            id: 'receptivo',
            name: 'Receptivo',
            desc: 'Aproxima-se rápido e pede uma concessão logo.',
        };
    if (v >= 7)
        return {
            id: 'reticente',
            name: 'Reticente',
            desc: 'Observa. Voz curta no começo.',
        };
    return {
        id: 'hostil',
        name: 'Hostil',
        desc: 'Fala primeiro e sem ser chamado. Respeita quem o enfrenta.',
    };
}
/** Ceremony Test 2: Bond Intensity / Initial Capacity (3d20, 3–60). */
export function intensityFrom3d20(n) {
    const v = Math.max(3, Math.min(60, Math.trunc(Number(n) || 3)));
    if (v >= 58)
        return {
            id: 'absoluto',
            name: 'Vínculo Absoluto',
            bonus: 6,
            note: 'Efeito único da arma.',
        };
    if (v >= 49)
        return {
            id: 'profundo',
            name: 'Vínculo Profundo',
            bonus: 5,
            note: 'Efeito secundário completo.',
        };
    if (v >= 39)
        return {
            id: 'forte',
            name: 'Vínculo Forte',
            bonus: 4,
            note: 'Efeito secundário leve.',
        };
    if (v >= 25)
        return {
            id: 'comum',
            name: 'Vínculo Comum',
            bonus: 3,
            note: 'Convergência padrão.',
        };
    if (v >= 15)
        return {
            id: 'fraco',
            name: 'Vínculo Fraco',
            bonus: 2,
            note: 'Capacidade reduzida.',
        };
    return {
        id: 'fragil',
        name: 'Vínculo Frágil',
        bonus: 1,
        note: 'Capacidade inicial mínima.',
    };
}
/** Ceremony Test 3: Awakening Trigger (3d20, 3–60). */
export function triggerFrom3d20(n) {
    const v = Math.max(3, Math.min(60, Math.trunc(Number(n) || 3)));
    if (v >= 58)
        return {
            id: 'oculto',
            name: 'Gatilho Oculto',
            frequency: 'Desconhecida (só o Mestre sabe).',
        };
    if (v >= 39)
        return {
            id: 'raro',
            name: 'Gatilho Raro',
            frequency: 'Baixa (~1× por arco).',
        };
    if (v >= 15)
        return {
            id: 'tensao',
            name: 'Gatilho de Tensão',
            frequency: 'Moderada (ex.: crítico sofrido, abate).',
        };
    return {
        id: 'comum',
        name: 'Gatilho Comum',
        frequency: 'Alta (quase toda sessão de combate).',
    };
}
/**
 * Ruptura Temporária (v3.0 §9.1): 1d20 + FDV vs individual CD.
 * Failure does NOT trigger automatic Possession; it opens a reaction/Will Clash opportunity for the Demon.
 */
export function rupturaResult({ total = 0, cd = 0 } = {}) {
    const ok = Number(total) >= Number(cd);
    return {
        success: ok,
        total: Number(total),
        cd: Number(cd),
        demonMayReact: !ok,
    };
}
/** Padrão do teto de aliados (setting `pactoAllyCap`; o Guia diz "defina com a mesa"). */
export const PACTO_ALLY_CAP_DEFAULT = 3;
/**
 * Aliados que contam na Disputa: inteiro não negativo, no máximo `cap`. `cap` null = sem teto.
 * Deve ser aplicado antes de montar a rolagem do portador (o bônus entra no dado).
 */
export function clampAllies(allies, cap = null) {
    const n = Math.max(0, Math.trunc(Number(allies) || 0));
    if (cap === null || cap === undefined) return n;
    return Math.min(n, Math.max(0, Math.trunc(Number(cap) || 0)));
}
/** Resultado natural (face) do primeiro d20 de um Roll avaliado, ou null. Aceita qualquer objeto no formato de Roll. */
export function naturalD20(roll) {
    const die = roll?.dice?.[0];
    if (die?.faces !== 20) return null;
    const face = die?.results?.[0]?.result;
    return Number.isInteger(face) ? face : null;
}
/**
 * Disputa de Vontades (v3.0 §11 + Guia de Criação §5, Opção A, adotada pelo operador):
 * Bearer (1d20 + FDV + allies × 2) vs Demon (1d20 + demonWillMod).
 *   - 20 natural do portador: vence e abre Marco de Relação (`relationMark`).
 *   - 1 natural do portador: perde.
 *   - Empate de total: `tieGoesTo` (padrão: portador).
 *   - `allyCap`: teto de aliados (setting pactoAllyCap). null = sem teto.
 * Parâmetros novos são opcionais. Sem eles, a chamada antiga continua válida; a única mudança é o empate, que agora vai ao portador.
 */
export function willClashResult({
    bearerTotal = 0,
    demonTotal = 0,
    allies = 0,
    naturalBearer = null,
    allyCap = null,
    tieGoesTo = 'portador',
} = {}) {
    const allyCount = clampAllies(allies, allyCap);
    const allyBonus = allyCount * ALLY_WILL_CLASH_BONUS;
    const b = Number(bearerTotal);
    const d = Number(demonTotal);
    const nat = Number.isInteger(naturalBearer) ? naturalBearer : null;
    let winner;
    let reason;
    if (nat === 20) {
        winner = 'portador';
        reason = 'natural20';
    } else if (nat === 1) {
        winner = 'demonio';
        reason = 'natural1';
    } else if (b > d) {
        winner = 'portador';
        reason = 'total';
    } else if (d > b) {
        winner = 'demonio';
        reason = 'total';
    } else {
        winner = tieGoesTo === 'demonio' ? 'demonio' : 'portador';
        reason = 'empate';
    }
    return {
        winner,
        reason,
        tied: reason === 'empate',
        bearerTotal: b,
        demonTotal: d,
        naturalBearer: nat,
        allyCount,
        allyBonus,
        relationMark: nat === 20,
        possessionAdvances: winner === 'demonio',
    };
}
/** Possessão Total (fase 3) é atingida só na transição de <3 para 3: dispara vídeo e aviso uma única vez. */
export function possessionReachedTotal(before, after) {
    return Math.trunc(Number(before) || 0) < 3 && Math.trunc(Number(after) || 0) === 3;
}
/**
 * Ritual de Sangue: o personagem fica com 10% do PDV atual (arredondado para baixo, mínimo 1).
 * REGRA DO OPERADOR, fora de plans/docs-sistema/ (PROPOSTA do operador). Cobrada só no primeiro Pacto.
 * PDV abaixo de 1 permanece como está. Nunca sobe o PDV.
 */
export const BLOOD_RITUAL_PDV_DIVISOR = 10;
export function bloodRitualPdv(current) {
    const c = Math.trunc(Number(current) || 0);
    if (c < 1) return c;
    return Math.min(c, Math.max(1, Math.floor(c / BLOOD_RITUAL_PDV_DIVISOR)));
}
/**
 * Os quatro requisitos da Primeira Liberação (v3.0 §6), aprovados em conjunto.
 * Os números são individuais: o Mestre marca cada um. Não há mínimo universal.
 */
export const LIBERATION_REQUIREMENTS = Object.freeze([
    Object.freeze({
        key: 'capacidade',
        label: 'Capacidade desenvolvida',
    }),
    Object.freeze({
        key: 'relacao',
        label: 'Relação desenvolvida',
    }),
    Object.freeze({
        key: 'reconhecimento',
        label: 'Reconhecimento do Demônio',
    }),
    Object.freeze({
        key: 'prova',
        label: 'Desafio pessoal no Mundo Interior vencido',
    }),
]);
export function liberationProgress(liberation = {}) {
    const met = LIBERATION_REQUIREMENTS.filter((r) => Boolean(liberation?.[r.key]));
    const missing = LIBERATION_REQUIREMENTS.filter((r) => !liberation?.[r.key]).map((r) => r.label);
    return {
        met: met.length,
        total: LIBERATION_REQUIREMENTS.length,
        missing,
        complete: missing.length === 0,
    };
}
/**
 * Avanço de estágio (I→II ou II→III). Só com os quatro requisitos marcados.
 * O estágio 0 (sem Cerimônia) e o 3 (Liberação Verdadeira já alcançada) nunca avançam.
 */
export function canAdvanceStage({ stage = 0, liberation = {} } = {}) {
    const current = Math.trunc(Number(stage) || 0);
    const progress = liberationProgress(liberation);
    const base = {
        met: progress.met,
        total: progress.total,
        missing: progress.missing,
    };
    if (current < 1) {
        return {
            ...base,
            ok: false,
            next: null,
            nextLabel: '',
            reason: 'Realize a Cerimônia de Vínculo (Pacto Inicial) antes.',
        };
    }
    if (current >= 3) {
        return {
            ...base,
            ok: false,
            next: null,
            nextLabel: '',
            reason: 'A Liberação Verdadeira já foi alcançada.',
        };
    }
    const next = current + 1;
    const nextLabel = PACTO_STAGES[next].name;
    if (!progress.complete) {
        return {
            ...base,
            ok: false,
            next,
            nextLabel,
            reason: `Faltam ${progress.missing.length} requisito(s): ${progress.missing.join('; ')}.`,
        };
    }
    return {
        ...base,
        ok: true,
        next,
        nextLabel,
        reason: '',
    };
}
/** Reference roster of the 14 Urna Weapons (v3.0 §22). */
export const URNA_WEAPONS = Object.freeze([
    {
        weapon: 'Cérbero',
        demon: 'Kerzael',
    },
    {
        weapon: 'Rebellion',
        demon: 'Aatrox',
    },
    {
        weapon: 'Red Queen',
        demon: 'Velkaris',
    },
    {
        weapon: 'Yamato',
        demon: 'Kairen',
    },
    {
        weapon: 'Êxtase',
        demon: 'Lysara',
    },
    {
        weapon: "Imperator's Edge",
        demon: 'Sevrael',
    },
    {
        weapon: 'Orochimaru / Jakkojin',
        demon: 'Nahrez',
    },
    {
        weapon: 'Weal and Woe',
        demon: 'Eidran',
    },
    {
        weapon: 'Boosted Gear',
        demon: 'Rakhen',
    },
    {
        weapon: 'Impurity Arms',
        demon: 'Varghan',
    },
    {
        weapon: 'Correntes de Jade',
        demon: 'Shaoren',
    },
    {
        weapon: 'Gilgamesh',
        demon: 'Veyra',
    },
    {
        weapon: 'Gunbai',
        demon: 'Xuanrei',
    },
    {
        weapon: 'Playful Cloud',
        demon: 'Renzai',
    },
]);
