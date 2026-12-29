/**
 * Combat rules, pure: damage, falls and Death Marks, Combat Breath (Fôlego), initiative.
 * Sources: Mecânica de Vida e Morte.md §1, §2, §10; Sistema_NAS_Compendio.md §1 (Fôlego);
 * initiative 1d20 + DEX is a TABLE PROPOSAL (the base does not define it; see perguntas-abertas).
 */
/** Initiative formula through roll data: total DEX + initiative channel (proposal). */
export const INITIATIVE_FORMULA =
    '1d20 + @derived.attributes.dex + @derived.bonuses.iniciativa.total';
/**
 * Apply damage to current PDV. Falling to 0 PDV puts the Slayer À Beira da Morte (§1).
 * Repeated fall in the same combat (§10): 1st starts with 0 marks, 2nd with 1, 3rd with 2, 4th = immediate death.
 */
export function applyDamage({ pdv, falls = 0 }, amount) {
    const dmg = Math.max(0, Math.trunc(Number(amount) || 0));
    const next = Math.max(0, pdv - dmg);
    const fell = pdv > 0 && next === 0;
    if (!fell)
        return {
            pdv: next,
            fell: false,
        };
    const fallNumber = falls + 1;
    return {
        pdv: 0,
        fell: true,
        falls: fallNumber,
        marks: Math.min(3, fallNumber - 1),
        dead: fallNumber >= 4,
    };
}
/** Healing never exceeds the maximum. Healing at 0 PDV leaves À Beira da Morte (§8) and clears marks (§2). */
export function applyHealing({ pdv, max }, amount) {
    const heal = Math.max(0, Math.trunc(Number(amount) || 0));
    const next = max === null || max === undefined ? pdv + heal : Math.min(max, pdv + heal);
    return {
        pdv: next,
        revived: pdv === 0 && next > 0,
    };
}
/** Fôlego: full at combat start and outside combat; +1 at the start of your turn and on a positive critical. */
export function folegoGain(value, max, amount = 1) {
    return Math.min(max ?? value + amount, value + amount);
}
/** Natural 20 on attack/defense is a positive critical (recovers 1 Fôlego). */
export function isPositiveCritical(natural) {
    return natural === 20;
}
/** Combine the chosen roll mode with status-driven Vantagem/Desvantagem (they cancel each other). */
export function effectiveRollMode(chosen, { advantage = false, disadvantage = false } = {}) {
    let score =
        (chosen === 'vantagem' ? 1 : chosen === 'desvantagem' ? -1 : 0) +
        (advantage ? 1 : 0) -
        (disadvantage ? 1 : 0);
    score = Math.max(-1, Math.min(1, score));
    return score > 0 ? 'vantagem' : score < 0 ? 'desvantagem' : 'normal';
}
/** Current resource value bounded to [0, max]; a null max (not created yet) only floors at 0. */
export function clampToMax(value, max) {
    const v = Math.max(0, Math.trunc(Number(value) || 0));
    return max === null || max === undefined ? v : Math.min(v, Math.max(0, Number(max) || 0));
}
/**
 * Death Test (Mecânica de Vida e Morte §5): pure 1d20 at the start of the fallen's turn. INVERTED naturals:
 * 1 wakes, 20 kills. `stabilized` (§7) pauses the test entirely.
 * Returns the outcome; `pdvFormula` (wake) and marks/exhaustion are applied by the wiring.
 */
export function deathTestResult(natural, { marks = 0, stabilized = false, vit = 0 } = {}) {
    if (stabilized)
        return {
            result: 'stabilized',
        };
    const n = Math.trunc(Number(natural) || 0);
    const m = Math.max(0, Math.min(3, Math.trunc(Number(marks) || 0)));
    if (n === 1)
        return {
            result: 'wake',
            pdvFormula: `1d4 + ${Math.max(0, Math.trunc(Number(vit) || 0))}`,
            exhaustion: 1,
            marks: 0,
        };
    if (n >= 2 && n <= 10)
        return {
            result: 'hold',
        };
    if (n >= 11 && n <= 19) {
        const next = Math.min(3, m + 1);
        return {
            result: 'mark',
            marks: next,
            death: next >= 3,
        };
    }
    return {
        result: 'death',
    }; // natural 20
}
/**
 * Determinação Final (Vida e Morte §6): natural 1 = death regardless of total; natural 20 = 1d4 + VIT;
 * otherwise success (1 PDV, +2 Exaustão, Desorientado) beats the chosen CD, failure kills.
 */
export function finalStandResult(natural, total, cd, { vit = 0 } = {}) {
    const n = Math.trunc(Number(natural) || 0);
    if (n === 1)
        return {
            result: 'death',
        };
    if (n === 20)
        return {
            result: 'critical',
            pdvFormula: `1d4 + ${Math.max(0, Math.trunc(Number(vit) || 0))}`,
            exhaustion: 1,
        };
    return Number(total) >= Number(cd)
        ? {
              result: 'success',
              pdv: 1,
              exhaustion: 2,
              desorientado: true,
          }
        : {
              result: 'death',
          };
}
/**
 * Exhaustion track 1–8 (Tipos de Status): next level and the bands crossed on the way up. Level 5 halves the PDV
 * given; `keepPdv` skips that cut for a return from 0 PDV, which is never cut by the Exhaustion it charges itself.
 * Onis do not die at 8 (they get −3 on Acerto/Defesa and recover no PDV): `oni` keeps `dead` false.
 */
export function exhaustionStep(current, n = 1, pdv = 0, { keepPdv = false, oni = false } = {}) {
    const cur = Math.max(0, Math.min(8, Math.trunc(Number(current) || 0)));
    const next = Math.max(0, Math.min(8, cur + Math.trunc(Number(n) || 0)));
    const crossed = (level) => next >= level && cur < level;
    const value = Math.max(0, Math.trunc(Number(pdv) || 0));
    return {
        exhaustion: next,
        pdv: crossed(5) && !keepPdv ? Math.floor(value / 2) : value,
        halved: crossed(5) && !keepPdv,
        vulneravel: crossed(6),
        atordoado: crossed(7),
        dead: crossed(8) && !oni,
    };
}
/** Vida e Morte §1: what someone À Beira da Morte cannot do (Teste de Morte, Determinação Final, cura e descanso seguem livres). */
export const DOWNED_LOCKS = Object.freeze({
    agir: 'agir',
    ataque: 'atacar',
    tecnica: 'usar Técnica de Respiração',
    manobra: 'usar Manobras',
    esquiva: 'rolar Esquiva',
    bloqueio: 'rolar Bloqueio',
    movimento: 'usar Ação de Movimento',
    item: 'usar itens',
    habilidade: 'ativar habilidades',
    pdr: 'recuperar PDR por meios normais',
});
/**
 * §1 lock for one kind of action: null when allowed, else the PT-BR reason. `statuses` = actor.statuses (Set) or ids.
 * Estabilizado still blocks (it stays at 0 PDV, caído). Morto blocks the same kinds and names the death first (Exaustão 8
 * and Ferida kill without À Beira da Morte). Kinds outside DOWNED_LOCKS are not listed by the rule: null.
 */
export function downedBlock(statuses, kind) {
    const set = statuses instanceof Set ? statuses : new Set(statuses ?? []);
    if (!Object.hasOwn(DOWNED_LOCKS, kind)) return null;
    if (set.has('morto')) return `Morto: não pode ${DOWNED_LOCKS[kind]}.`;
    if (!set.has('beira_da_morte')) return null;
    return `À Beira da Morte: não pode ${DOWNED_LOCKS[kind]} (Vida e Morte §1).`;
}
/** Estabilizar (Vida e Morte §7): only another Caçador who is À Beira da Morte and not dead is a valid target. */
export function canStabilize({ self = false, type = '', statuses = [] } = {}) {
    const set = statuses instanceof Set ? statuses : new Set(statuses ?? []);
    return !self && type === 'slayer' && set.has('beira_da_morte') && !set.has('morto');
}
/**
 * Estabilizar roll (§7): 1d20 + INT/SAB vs CD 12. 20 natural stabilizes and removes 1 Mark; 1 natural fails and adds
 * 1 Mark (the 3rd = morte iminente); otherwise success when total ≥ CD. Returns { success, marks, imminent }.
 */
export function stabilizeResult(natural, total, marks = 0, cd = 12) {
    const n = Math.trunc(Number(natural) || 0);
    const m = Math.max(0, Math.min(3, Math.trunc(Number(marks) || 0)));
    if (n === 20)
        return {
            success: true,
            marks: Math.max(0, m - 1),
            imminent: false,
        };
    if (n === 1) {
        const next = Math.min(3, m + 1);
        return {
            success: false,
            marks: next,
            imminent: next >= 3,
        };
    }
    return {
        success: Number(total) >= Number(cd),
        marks: m,
        imminent: false,
    };
}
/** Texto do resultado real do Estabilizar depois de aplicado: estabilizado, ou falhou; e as Marcas, se mudaram. */
export function stabilizeMessage(nome, { success = false, marks = 0, prev = marks } = {}) {
    const marcas = marks !== prev ? `Marcas de Morte ${prev} → ${marks}` : '';
    if (success) return `${nome}: estabilizado${marcas ? `, ${marcas}` : ''}.`;
    return `${nome}: a estabilização falhou, ${marcas || 'nada muda'}.`;
}
/**
 * Dano de Ferida (Tipos de Dano; Tipos de Status, Status de Ferida): lowers the PDV maximum, not the current PDV a
 * second time; the current PDV is only clamped to the new ceiling. A maximum that reaches 0 kills (Vida e Morte
 * §11/§13). With pdv > 0 the clamp only reaches 0 when the maximum does, so Ferida alone never makes a plain fall.
 * `max` null (ficha não criada) never kills. Returns { pdv, max, wounds, dead }.
 */
export function woundDamage({ pdv = 0, max = null, wounds = 0 } = {}, amount = 0) {
    const dealt = Math.max(0, Math.trunc(Number(amount) || 0));
    const nextWounds = Math.max(0, Math.trunc(Number(wounds) || 0)) + dealt;
    const value = Math.max(0, Math.trunc(Number(pdv) || 0));
    if (max === null || max === undefined)
        return {
            pdv: value,
            max: null,
            wounds: nextWounds,
            dead: false,
        };
    const nextMax = Math.max(0, Math.trunc(Number(max) || 0) - dealt);
    return {
        pdv: Math.min(value, nextMax),
        max: nextMax,
        wounds: nextWounds,
        dead: dealt > 0 && nextMax <= 0,
    };
}
/** Socket do pedido de Estabilizar feito por um jogador ao Mestre ativo (E5; apps/stabilize-relay.mjs). */
export const STABILIZE_REQUEST = 'stabilize-request';
/**
 * Resposta do Mestre ativo ao remetente do pedido: { messageId, userId, ok, repetir, message }. `repetir` = true quando
 * a recusa não gastou nada e o card pode tentar de novo sem nova rolagem (o registro ainda não tinha chegado).
 */
export const STABILIZE_RESULT = 'stabilize-result';
/**
 * Escolha de Impacto e Mental (Tipos de Dano:105-107): o atacante escolhe o efeito. O Mestre (ou o dono do alvo, quando
 * aplica) pede ao dono do atacante por socket; a resposta só vale do dono esperado, para o pedido pendente, e com um
 * efeito oferecido (ou nenhum). Quem aplica o efeito continua sendo quem tem permissão no alvo.
 */
export const STATUS_CHOICE_ASK = 'status-choice-ask';
export const STATUS_CHOICE_ANSWER = 'status-choice-answer';
/** Quem pediu avisa que o prazo acabou: o cliente do dono fecha o diálogo e não responde mais. */
export const STATUS_CHOICE_CANCEL = 'status-choice-cancel';
export function respostaDeEscolhaValida({
    pendente = null,
    senderId = '',
    dono = '',
    id = '',
    pick = null,
    opcoes = [],
} = {}) {
    if (!pendente || !dono || senderId !== dono || id !== pendente) return false;
    return pick === null || (typeof pick === 'string' && opcoes.includes(pick));
}
