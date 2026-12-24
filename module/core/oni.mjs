import { damageTerm } from './checks.mjs';
import { normalizeDamageType } from './damage.mjs';
import { exhaustionEffects } from './status-ticks.mjs';
import { healingReceived } from './status-rules.mjs';

export const ONI_LEVEL_GAINS = Object.freeze({
    2: { pdvDice: '1d4', pdk: 4 },
    3: { pdvDice: '1d4', pdk: 4 },
    4: { pdvDice: '1d6', pdk: 6 },
    5: { pdvDice: '1d6', pdk: 6 },
    6: { pdvDice: '1d6', pdk: 6 },
    7: { pdvDice: '2d4', pdk: 8 },
    8: { pdvDice: '2d4', pdk: 8 },
    9: { pdvDice: '2d4', pdk: 20 },
    10: { pdvDice: '2d6', pdk: 10 },
    11: { pdvDice: '2d6', pdk: 10 },
    12: { pdvDice: '2d6', pdk: 12 },
    13: { pdvFlat: (vit) => 30 + vit, pdk: 12 },
    14: { pdvFlat: (vit) => 30 + vit, pdk: 14 },
    15: { pdvFlat: (vit) => 30 + vit, pdk: 14 },
    16: { pdvFlat: (vit) => 40 + vit, pdk: 16 },
    17: { pdvFlat: (vit) => 40 + vit, pdk: 16 },
    18: { pdvFlat: (vit) => 40 + vit, pdk: 18 },
    19: { pdvFlat: (vit) => 40 + vit, pdk: 20 },
    20: { pdvFlat: (vit) => 50 + vit * 5, pdk: 50 },
});
export const ONI_ORIGINS = Object.freeze({
    passado_triste: {
        name: 'Passado Triste',
        pdv: (a) => 22 + a.vit,
        pdk: (a) => 2 + a.fdv + a.fdv * 3,
    },
    personalidade_maligna: {
        name: 'Personalidade Maligna',
        pdv: (a) => 16 + a.vit,
        pdk: (a) => 3 + a.fdv + a.fdv * 3,
    },
    rastreador_de_sangue: {
        name: 'Rastreador de Sangue',
        pdv: (a) => 20 + a.vit,
        pdk: (a) => 1 + a.fdv + a.fdv * 3,
    },
    genio_do_mal: {
        name: 'Gênio do Mal',
        pdv: (a) => 20 + a.vit,
        pdk: (a) => 2 + a.fdv + a.fdv * 3,
    },
    adepto_das_trevas: {
        name: 'Adepto das Trevas',
        pdv: (a) => 19 + a.vit,
        pdk: (a) => 4 + a.fdv + a.fdv * 3,
    },
    oni_comum: { name: 'Oni Comum', pdv: (a) => 18 + a.vit, pdk: (a) => 8 + a.fdv * 3 },
    corte_palida: {
        name: 'Oni da Corte Pálida',
        pdv: (a) => 18 + a.vit,
        pdk: (a) => 18 + a.fdv * 3,
    },
    mare_negra: { name: 'Oni da Maré Negra', pdv: (a) => 20 + a.vit, pdk: (a) => 17 + a.fdv * 3 },
    raiz_podre: { name: 'Oni da Raiz Podre', pdv: (a) => 23 + a.vit, pdk: (a) => 16 + a.fdv * 3 },
    realidade_distorcida: {
        name: 'Oni da Realidade Distorcida',
        pdv: (a) => 17 + a.vit,
        pdk: (a) => 20 + a.fdv * 3,
    },
    tela_do_submundo: {
        name: 'Oni da Tela do Submundo',
        pdv: (a) => 18 + a.vit,
        pdk: (a) => 20 + a.fdv * 3,
    },
    outras_terras: {
        name: 'Oni de Outras Terras',
        pdv: (a) => 18 + a.vit,
        pdk: (a) => 19 + a.fdv * 3,
    },
    transfigurado: {
        name: 'Oni Transfigurado',
        pdv: (a) => 24 + a.vit,
        pdk: (a) => 16 + a.fdv * 3,
    },
    eco_eterno: { name: 'Oni do Eco Eterno', pdv: (a) => 18 + a.vit, pdk: (a) => 19 + a.fdv * 3 },
    espirito_ceifador: {
        name: 'Espírito Ceifador',
        pdv: (a) => 20 + a.vit,
        pdk: (a) => 18 + a.fdv * 3,
    },
    chama_negra: { name: 'Oni da Chama Negra', pdv: (a) => 20 + a.vit, pdk: (a) => 19 + a.fdv * 3 },
    vampiro_de_linhagem: {
        name: 'Vampiro de Linhagem',
        pdv: (a) => 19 + a.vit,
        pdk: (a) => 20 + a.fdv * 3,
    },
    monarca_demoniaco: {
        name: 'Monarca Demoníaco',
        pdv: (a) => 22 + a.vit,
        pdk: (a) => 20 + a.fdv * 3,
    },
    linhagem_infernal: {
        name: 'Demônio de Linhagem Infernal',
        pdv: (a) => 21 + a.vit,
        pdk: (a) => 20 + a.fdv * 3,
    },
    exterminador_corrompido: {
        name: 'Exterminador Corrompido',
        pdv: (a, x = {}) => 30 + a.vit * 3 + 10 * (x.fallLevel ?? 0),
        pdk: (a, x = {}) => (x.formerPdrMax ?? 0) + (x.fallLevel ?? 0) * 2 + a.fdv * 3,
    },
});
export const ONI_ATTRIBUTE_LEVELS = Object.freeze([3, 4, 6, 8, 11, 12, 13, 16]);
export const ONI_MAX_LEVEL = 20;
export const ONI_ATTRIBUTE_CAP = 12;
/**
 * Specializations from `Especializações de Oni.md`. The Especialização rank follows the grade table of
 * `Especializações de Onis Progressão 1-20.md` (decisão do Nelson, 2026-12-24): D 1–4, C 5–8, B 9–12, A 13–16, S 17–19,
 * SS 20. `Progressão dos Onis 1-20 calculo real.md` still names other ranks at the milestones (C at level 3, B at 7,
 * A at 12, S at 16, SS at 19). The generated catalog keeps that text; the sheet shows the table rank instead
 * (`specializationMilestone`).
 */
export const ONI_SPECIALIZATIONS = Object.freeze([
    { id: 'artista_marcial', name: 'Artista Marcial' },
    { id: 'cacador_noturno', name: 'Caçador Noturno' },
    { id: 'espadachim_profano', name: 'Espadachim Profano' },
    { id: 'marionetista', name: 'Marionetista' },
    { id: 'mestre_da_recuperacao', name: 'Mestre da Recuperação' },
    { id: 'nobre_de_sangue', name: 'Nobre de Sangue' },
    { id: 'soberano_demoniaco', name: 'Soberano Demoníaco' },
    { id: 'tecelao_de_sangue', name: 'Tecelão de Sangue' },
    { id: 'tita', name: 'Titan' },
    { id: 'toxico', name: 'Tóxico' },
]);
export function oniSpecializationRank(level) {
    const n = Number(level) || 0;
    if (n >= 20) return 'SS';
    if (n >= 17) return 'S';
    if (n >= 13) return 'A';
    if (n >= 9) return 'B';
    if (n >= 5) return 'C';
    if (n >= 1) return 'D';
    return null;
}
export function oniKekkijutsuRank(level) {
    const n = Number(level) || 0;
    if (n >= 18) return 'SS';
    if (n >= 15) return 'S';
    if (n >= 12) return 'A';
    if (n >= 9) return 'B';
    if (n >= 5) return 'C';
    return null;
}
const ONI_LEVEL_TITLES = Object.freeze({
    1: 'Oni Recém-Transformado',
    2: 'Oni Faminto',
    3: 'Oni Sanguinário',
    4: 'Oni Predador',
    5: 'Oni Notório',
    6: 'Oni Aberrante',
    7: 'Candidato às Doze Kizuki',
    8: 'Lua Inferior Seis',
    9: 'Lua Inferior Cinco',
    10: 'Lua Inferior Quatro',
    11: 'Lua Inferior Três',
    12: 'Lua Inferior Dois',
    13: 'Lua Inferior Um',
    14: 'Lua Superior Seis',
    15: 'Lua Superior Cinco',
    16: 'Lua Superior Quatro',
    17: 'Lua Superior Três',
    18: 'Lua Superior Dois',
    19: 'Lua Superior Um',
    20: 'Rei dos Onis',
});
export function oniLevelTitle(level) {
    return (
        ONI_LEVEL_TITLES[Math.max(1, Math.min(ONI_MAX_LEVEL, Math.trunc(Number(level) || 1)))] ?? ''
    );
}

export function oniMaxResources({ level, origin, attributes, pdvRolls = {}, extra = {} }) {
    const o = typeof origin === 'string' ? ONI_ORIGINS[origin] : origin;
    if (!o) return { pdv: null, pdk: null, missingRolls: [] };
    const n = Math.max(1, Math.min(20, Math.trunc(Number(level) || 1)));
    let pdv = o.pdv(attributes, extra);
    let pdk = o.pdk(attributes, extra);
    const missingRolls = [];
    for (let i = 2; i <= n; i++) {
        const g = ONI_LEVEL_GAINS[i];
        pdk += g.pdk;
        if (g.pdvFlat) pdv += g.pdvFlat(attributes.vit);
        else {
            const rolled = Number(pdvRolls[i]);
            // A real PDV die never rolls 0, so 0/blank means "not rolled yet".
            if (Number.isFinite(rolled) && rolled > 0) pdv += rolled;
            else missingRolls.push(i);
        }
    }
    return { pdv, pdk, missingRolls };
}

/**
 * Rolagens do Oni na ficha: atributos, Acerto e Defesa (Esquiva e Bloqueio, em bonuses.esquiva e bonuses.bloqueio).
 * A Exaustão usa a mesma função da Slayer (Destreza -2 no nível 2, -1 em Acerto a partir do nível 1). Os níveis se
 * acumulam (Mecanicas_Centrais, Exaustão): no nível 8 o Oni ainda recebe −3 em Acerto e Defesa.
 */
export function oniRollDerived(attributes = {}, exhaustion = 0) {
    const ex = exhaustionEffects(exhaustion);
    const values = Object.fromEntries(
        Object.entries(attributes).map(([id, v]) => [id, Number(v) || 0])
    );
    if (ex.dex) values.dex = Math.max(0, values.dex + ex.dex);
    const sources = [];
    if (ex.acerto) sources.push({ label: `Exaustão nível ${ex.level}`, value: ex.acerto });
    if (ex.level >= 8) sources.push({ label: 'Exaustão nível 8 (Oni)', value: -3 });
    const total = sources.reduce((sum, s) => sum + s.value, 0);
    // Dano fixo da Exaustão (nível 1: -1) no mesmo canal que a Slayer lê em derived.bonuses.danoFixo.
    const danoSources = ex.danoFixo ? [{ label: `Exaustão nível ${ex.level}`, value: ex.danoFixo }] : [];
    const danoTotal = danoSources.reduce((sum, s) => sum + s.value, 0);
    // Exaustão 8 (Oni): −3 também em Esquiva e Bloqueio, como o schema de data/oni.mjs descreve ("−3 em Acerto/Defesa").
    // rollCheck lê derived.bonuses[canal]: sem estas chaves a penalidade ficaria escondida no `?? 0`.
    const defenseSources = ex.level >= 8 ? [{ label: 'Exaustão nível 8 (Oni)', value: -3 }] : [];
    const defenseTotal = defenseSources.reduce((sum, s) => sum + s.value, 0);
    return {
        attributes: values,
        bonuses: {
            acerto: { total, sources },
            danoFixo: { total: danoTotal, sources: danoSources },
            esquiva: { total: defenseTotal, sources: defenseSources },
            bloqueio: { total: defenseTotal, sources: defenseSources },
        },
    };
}

const ATTR_TERM = String.raw`@(?:vit|dex|for|car|fdv|int|sab)\b`;
const DICE_TERM = String.raw`(?:\d+d\d+(?:k[hl]\d*)?|d\d+|\d+|${ATTR_TERM})`;
const LEADING_FORMULA = new RegExp(
    String.raw`^\s*[+-]?\s*${DICE_TERM}(?:\s*[+-]\s*${DICE_TERM})*`,
    'i'
);

/**
 * Dano de uma Arte de Sangue. O criador grava "2d6 Cortante" (fórmula, espaço e tipo): a fórmula vai para
 * `damageTerm` (lista branca de dados, números e @atributo) e o tipo fica como rótulo. Texto sem fórmula
 * inicial, fórmula inválida ou rótulo com números devolve `{ error }` e nada deve ser rolado.
 */
export function kekkijutsuRoll(damage, attributes = {}, fixed = 0) {
    const text = String(damage ?? '').trim();
    if (!text || text === '—') return { error: 'Esta arte não tem dano rolável.' };
    const match = text.match(LEADING_FORMULA);
    if (!match) return { error: 'O dano precisa começar com uma fórmula, por exemplo 2d6 Cortante.' };
    const formula = damageTerm(match[0], attributes);
    if (!formula) return { error: 'Fórmula de dano inválida.' };
    const label = text.slice(match[0].length).trim();
    if (label && !/^[\p{L}][\p{L} ]*$/u.test(label))
        return { error: 'Depois da fórmula, o dano aceita só o tipo (por exemplo Cortante).' };
    // `fixed` é o dano fixo do ator (Exaustão, por exemplo) e entra depois dos dados, como na Slayer.
    const bonus = Math.trunc(Number(fixed) || 0);
    const withFixed = bonus ? `${formula} ${bonus > 0 ? '+' : '-'} ${Math.abs(bonus)}` : formula;
    return { formula: withFixed, label, fixed: bonus };
}

const RANK_WORD = /\bRank (?:SS|S|A|B|C|D)\b/g;
const SPEC_RANK_NAME = /Especialização Rank (?:SS|S|A|B|C|D)\b/g;

/**
 * Marco "Especialização Rank X" do catálogo com o rank da tabela vigente no nível do marco (decisão do Nelson,
 * 2026-12-24): nome e "Rank X" do texto. Os outros marcos voltam iguais.
 */
export function specializationMilestone(feature, level) {
    const rank = oniSpecializationRank(level);
    if (!rank || !/^Especialização Rank /.test(feature?.name ?? '')) return feature;
    return {
        ...feature,
        name: `Especialização Rank ${rank}`,
        text: String(feature.text ?? '').replace(RANK_WORD, `Rank ${rank}`),
    };
}

/** Linha de ganho de um marco ("Especialização Rank C.") com o rank da tabela no nível do marco. */
export function specializationGain(text, level) {
    const rank = oniSpecializationRank(level);
    if (!rank || !String(text ?? '').includes('Especialização Rank ')) return text;
    return String(text).replace(SPEC_RANK_NAME, `Especialização Rank ${rank}`);
}

/**
 * Motivo pelo qual a Regeneração Oni não age agora, ou null. Fontes: Tipos de Status (Regeneração Suprimida: regeneração
 * natural zero); Tipos de Dano (Solar: a janela de dois turnos aparece como solarLock ≥ 2); Progressão 1–20, nível 2
 * (dano Solar, Glicínia ou Nichirin desde o último turno: `hitSinceTurn`); Vida e Morte §13 (morto); e healingReceived
 * (Supressão de Cura e Exaustão 8 zeram qualquer cura).
 */
export function oniRegenerationBlock({
    statuses,
    exhaustion = 0,
    solarLock = 0,
    hitSinceTurn = 0,
} = {}) {
    const set = statuses instanceof Set ? statuses : new Set(statuses ?? []);
    if (set.has('morto')) return 'Morto: a Regeneração Oni não age (Vida e Morte §13).';
    if (set.has('regeneracao_suprimida') || (Math.trunc(Number(solarLock)) || 0) >= 2)
        return 'Regeneração Suprimida: regeneração natural zero (Tipos de Status).';
    if ((Math.trunc(Number(hitSinceTurn)) || 0) > 0)
        return 'Dano Solar, Glicínia ou Nichirin desde o último turno: a Regeneração Oni não funciona. A marca Solar sai sozinha ao fim da janela; as outras, limpe na aba Estados depois do turno do Oni.';
    // Sonda com 2: a metade (Corrupção) de 2 dá 1, então só Supressão de Cura e Exaustão 8 devolvem 0.
    const probe = healingReceived(2, set, { oni: true, exhaustion });
    return probe.amount === 0 ? probe.note : null;
}

/**
 * Marcas que um golpe deixa no Oni. `solar`: dano Solar com valor > 0 (grava solarLock e o status Regeneração
 * Suprimida). `marked`: Solar, Glicínia ou Nichirin (grava `hitSinceTurn`). Glicínia e Nichirin não são tipos de dano
 * em DAMAGE_TYPES; a marca delas só existe se o dano chegar com esses tipos.
 */
export function oniHitMarks(components = []) {
    const keys = new Set();
    for (const c of components ?? []) {
        if (!(Math.trunc(Number(c?.amount)) > 0)) continue;
        for (const t of c.types ?? []) keys.add(normalizeDamageType(t));
    }
    const solar = keys.has('solar');
    return { solar, marked: solar || keys.has('glicinia') || keys.has('nichirin') };
}
