// Recompensa de missão: Guia de Recompensas de Missão Salário da Corporação (plans/docs-sistema/08 - Progressão).
// Puro: sem API do Foundry. Cada número aqui vem de uma seção do Guia (citada ao lado).
export const MISSION_CLASSES = Object.freeze(['C', 'B', 'A', 'S', 'SS']);
/** §1: recompensa base por Classe Oficial, por Exterminador sobrevivente. */
export const BASE_PAY = Object.freeze({
    C: 30,
    B: 50,
    A: 80,
    S: 100,
    SS: 130,
});
/** §1: perigo de cada Classe de Missão (texto do Guia). */
export const MISSION_DANGER = Object.freeze({
    C: 'pouco perigo',
    B: 'perigo intermediário',
    A: 'perigo considerável',
    S: 'perigo extremo',
    SS: 'perigo mortal',
});
/** §4: bônus secundário por Classe Oficial (no máximo 2 por missão). */
export const SECONDARY_PAY = Object.freeze({
    C: Object.freeze({
        minor: 5,
        medium: 10,
        major: 15,
    }),
    B: Object.freeze({
        minor: 10,
        medium: 15,
        major: 20,
    }),
    A: Object.freeze({
        minor: 15,
        medium: 20,
        major: 30,
    }),
    S: Object.freeze({
        minor: 20,
        medium: 30,
        major: 40,
    }),
    SS: Object.freeze({
        minor: 30,
        medium: 40,
        major: 50,
    }),
});
export const SECONDARY_SIZES = Object.freeze({
    minor: 'Menor',
    medium: 'Médio',
    major: 'Maior',
});
export const MAX_SECONDARY = 2;
/** §3: fração da diferença de Classe Real paga conforme a prova (partial arredonda para baixo). */
export const PROOF_LEVELS = Object.freeze({
    none: {
        label: 'sem prova',
        share: 0,
    },
    partial: {
        label: 'prova parcial',
        share: 0.5,
    },
    clear: {
        label: 'prova clara',
        share: 1,
    },
    'clear-civis': {
        label: 'prova clara + civis salvos (bônus narrativo é texto)',
        share: 1,
    },
});
/** §5: bônus civil por Exterminador sobrevivente. */
export const CIVILIAN_LEVELS = Object.freeze({
    none: {
        label: 'Nenhum civil salvo',
        pay: 0,
    },
    some: {
        label: 'Alguns civis salvos',
        pay: 5,
    },
    most: {
        label: 'Maioria salva',
        pay: 10,
    },
    all: {
        label: 'Todos salvos',
        pay: 15,
    },
    important: {
        label: 'Civil importante salvo',
        pay: 20,
    },
});
/** §6: abate acima do previsto. Sem prova paga metade (arredonda para baixo). */
export const KILL_LEVELS = Object.freeze({
    minion: {
        label: 'Minion forte não previsto',
        pay: 5,
    },
    oni: {
        label: 'Oni comum não previsto',
        pay: 10,
    },
    elite: {
        label: 'Oni Elite não previsto',
        pay: 20,
    },
    subchefe: {
        label: 'Subchefe não previsto',
        pay: 30,
    },
    boss: {
        label: 'Boss de Missão não previsto',
        pay: 40,
    },
    'lua-inferior': {
        label: 'Lua Inferior ou equivalente',
        pay: 60,
    },
    'lua-superior': {
        label: 'Lua Superior ou equivalente',
        pay: 100,
    },
});
/** §7: penalidades com valor de tabela. 'custom' usa rótulo e valor livres do Mestre. */
export const PENALTY_LEVELS = Object.freeze({
    relatorio: {
        label: 'Relatório incompleto',
        pay: 5,
    },
    prova: {
        label: 'Perda de prova importante',
        pay: 10,
    },
    civis: {
        label: 'Dano evitável a civis',
        pay: 10,
    },
    fuga: {
        label: 'Oni fugiu sem rastreio',
        pay: 15,
    },
    'morte-civil': {
        label: 'Morte civil por negligência',
        pay: 20,
    },
});
/** §10: recompensas não monetárias. */
export const NON_MONEY_LEVELS = Object.freeze({
    favor: 'Favor do Q.G.',
    ferreiro: 'Prioridade com Ferreiro',
    glicinias: 'Casa de Glicínias segura',
    lua: 'Informação de Lua',
    contato: 'Contato local',
    permissao: 'Permissão especial',
    'item-missao': 'Item de missão',
    treinamento: 'Treinamento autorizado',
});
/** §7 e §16: exceções que tiram o piso de 50% (traição, crime grave, deserção). */
export const EXCEPTION_LEVELS = Object.freeze({
    none: 'Nenhuma',
    desercao: 'Deserção',
    traicao: 'Traição',
    crime: 'Crime grave',
});
export const classOf = (value, fallback = 'C') =>
    MISSION_CLASSES.includes(value) ? value : fallback;
const nonNegative = (value, max) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
const rank = (cls) => MISSION_CLASSES.indexOf(cls);
/**
 * Cálculo por Exterminador sobrevivente. `breakdown` soma exatamente `perSurvivor`.
 * Piso de 50% do Salário Base (§16) salvo exceção. Abate e bônus livres somam; penalidades subtraem.
 */
export function computeReward(reward = {}, officialInput = 'C') {
    const r = reward && typeof reward === 'object' ? reward : {};
    const official = classOf(officialInput);
    const base = BASE_PAY[official];
    const lines = [
        {
            label: `Salário Base (Classe ${official})`,
            value: base,
        },
    ];
    let gross = base;
    const push = (label, value) => {
        if (!value) return;
        lines.push({
            label,
            value,
        });
        if (value > 0) gross += value;
    };
    // §3: reclassificação só quando a Classe Real é maior que a Oficial.
    const real = r.realClass;
    if (MISSION_CLASSES.includes(real) && rank(real) > rank(official)) {
        const share = PROOF_LEVELS[r.proof]?.share ?? 0;
        const diff = BASE_PAY[real] - base;
        push(
            `Reclassificação para Classe ${real} (${PROOF_LEVELS[r.proof]?.label ?? 'sem prova'})`,
            Math.floor(diff * share)
        );
    }
    // §4: até dois bônus secundários.
    const secondary = (Array.isArray(r.secondary) ? r.secondary : [])
        .filter((s) => SECONDARY_PAY[official][s?.size] !== undefined)
        .slice(0, MAX_SECONDARY);
    for (const s of secondary) {
        const name = s.label ? `: ${s.label}` : ` (${SECONDARY_SIZES[s.size]})`;
        push(`Objetivo secundário${name}`, SECONDARY_PAY[official][s.size]);
    }
    // §5: civis.
    const civilians = CIVILIAN_LEVELS[r.civilians];
    if (civilians && civilians.pay) push(`Bônus civil (${civilians.label})`, civilians.pay);
    // §6: abates agrupados por tipo e prova.
    const kills = new Map();
    for (const kill of Array.isArray(r.kills) ? r.kills : []) {
        if (!KILL_LEVELS[kill?.kind]) continue;
        const proof = kill.proof === true;
        const key = `${kill.kind}|${proof}`;
        const entry = kills.get(key) ?? {
            kind: kill.kind,
            proof,
            count: 0,
        };
        entry.count += 1;
        kills.set(key, entry);
    }
    for (const { kind, proof, count } of kills.values()) {
        const level = KILL_LEVELS[kind];
        const each = proof ? level.pay : Math.floor(level.pay / 2);
        push(`Abate: ${level.label} ×${count}${proof ? '' : ' (sem prova, metade)'}`, each * count);
    }
    // Bônus livres do Mestre.
    for (const extra of Array.isArray(r.extras) ? r.extras : []) {
        const value = nonNegative(extra?.value, 9999);
        if (value) push(extra.label || 'Bônus livre', value);
    }
    // §7: penalidades.
    let penalties = 0;
    for (const p of Array.isArray(r.penalties) ? r.penalties : []) {
        const known = PENALTY_LEVELS[p?.kind];
        if (!known && p?.kind !== 'custom') continue;
        const value = nonNegative(p.value ?? known?.pay ?? 0, 999);
        if (!value) continue;
        penalties += value;
        lines.push({
            label: known ? known.label : p.label || 'Penalidade',
            value: -value,
        });
    }
    const net = gross - penalties;
    const exception = EXCEPTION_LEVELS[r.exception] ? r.exception : 'none';
    const floor = Math.floor(base / 2);
    let perSurvivor = net;
    if (exception !== 'none') {
        if (net < 0) {
            lines.push({
                label: 'Ajuste: o pagamento não fica abaixo de zero',
                value: -net,
            });
            perSurvivor = 0;
        }
    } else if (net < floor) {
        lines.push({
            label: 'Piso de 50% do Salário Base (§16)',
            value: floor - net,
        });
        perSurvivor = floor;
    }
    return {
        perSurvivor,
        breakdown: lines,
        floor,
        exception,
    };
}
