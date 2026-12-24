/**
 * Criação do Oni, regra pura: valida origem, nível, especialização, a reserva de atributos e o +1 em três atributos,
 * e monta o update do ator. Sem Foundry; o app em module/apps/oni-creation.mjs só desenha e chama isto.
 *
 * Reserva: 4 / 3 / 2 / 2 / 1 / 1 / 1, um valor por atributo (plans/night-assassins-criacao-atributos-progressao.md §1.2).
 * Depois da distribuição, +1 em três atributos diferentes, à escolha do jogador, sem repetir atributo (§1.3). O total
 * final de cada atributo não passa de ONI_ATTRIBUTE_CAP (12).
 */
import { ONI_ATTRIBUTE_CAP, ONI_ORIGINS, ONI_SPECIALIZATIONS } from './oni.mjs';

export const ONI_ATTRIBUTE_IDS = Object.freeze(['vit', 'dex', 'for', 'car', 'fdv', 'int', 'sab']);
export const ONI_CREATION_POOL = Object.freeze([4, 3, 2, 2, 1, 1, 1]);
/** §1.3: +1 em três atributos diferentes, à escolha do jogador. */
export const ONI_CREATION_BONUS_COUNT = 3;
export const ONI_CREATION_BONUS_VALUE = 1;

/**
 * Pontos de atributo que os marcos de nível dão (Progressão 1–20, seção "Ganhos"): +1 em 3, 4, 6, 8 e 11; +1 em
 * dois atributos no 12; +2 no 13 (VIT/FOR/DEX, ou +1+1); +2 FDV no 16. Até o nível 20 somam 11 pontos.
 */
const ATTRIBUTE_POINTS_BY_LEVEL = Object.freeze({ 3: 1, 4: 1, 6: 1, 8: 1, 11: 1, 12: 2, 13: 2, 16: 2 });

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

/** Lista de erros da criação. Vazia quando pode gravar. `bonus` são os ids dos três atributos do +1. */
export function validateOniCreation({ originId, level, specializationId = '', assigned, bonus = [] }) {
    const errors = [];
    if (!Object.hasOwn(ONI_ORIGINS, originId)) errors.push('Escolha uma Origem.');
    const lv = Math.trunc(Number(level));
    if (!(lv >= 1 && lv <= 20)) errors.push('Nível entre 1 e 20.');
    if (specializationId && !ONI_SPECIALIZATIONS.some((s) => s.id === specializationId))
        errors.push('Especialização desconhecida.');
    const values = ONI_ATTRIBUTE_IDS.map((id) => Math.trunc(Number(assigned?.[id])));
    if (values.some((v) => !Number.isFinite(v))) {
        errors.push('Todo atributo precisa de um valor.');
    } else {
        const given = [...values].sort((a, b) => b - a).join(',');
        const pool = [...ONI_CREATION_POOL].sort((a, b) => b - a).join(',');
        if (given !== pool) errors.push(`A reserva é ${ONI_CREATION_POOL.join(' / ')}: cada valor entra uma vez.`);
    }
    const list = Array.isArray(bonus) ? bonus : [];
    const chosen = list.filter(Boolean);
    let bonusOk = true;
    if (chosen.length !== ONI_CREATION_BONUS_COUNT) {
        bonusOk = false;
        errors.push(`Escolha ${ONI_CREATION_BONUS_COUNT} atributos para o +${ONI_CREATION_BONUS_VALUE}, um em cada campo.`);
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
            errors.push(`Teto de ${ONI_ATTRIBUTE_CAP} por atributo, contando o +${ONI_CREATION_BONUS_VALUE}.`);
    }
    return { ok: errors.length === 0, errors };
}

/** Update do ator para a criação (caminhos `system.*`), ou `{ ok: false, errors }` se a entrada não serve. */
export function oniCreationUpdate(input) {
    const check = validateOniCreation(input);
    if (!check.ok) return { ok: false, errors: check.errors, update: null };
    const update = {
        'system.originId': input.originId,
        'system.level': Math.trunc(Number(input.level)),
        'system.specializationId': input.specializationId || '',
    };
    const final = oniFinalAttributes(input.assigned, input.bonus);
    for (const id of ONI_ATTRIBUTE_IDS) update[`system.attributes.${id}`] = final[id];
    return { ok: true, errors: [], update };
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
    const sorted = (obj) => Object.values(obj).sort((a, b) => b - a).join(',');
    // Reserva pura (soma 14), gravada antes da regra do +1: preserva a distribuição; o +1 fica para o jogador escolher.
    if (sorted(stored) === pool) return { assigned: stored, bonus: Array(ONI_CREATION_BONUS_COUNT).fill('') };
    for (const trio of threeOf(ONI_ATTRIBUTE_IDS)) {
        const base = Object.fromEntries(
            ONI_ATTRIBUTE_IDS.map((id) => [id, stored[id] - (trio.includes(id) ? ONI_CREATION_BONUS_VALUE : 0)])
        );
        if (sorted(base) === pool) return { assigned: base, bonus: trio };
    }
    return { assigned: defaultAssignment(), bonus: Array(ONI_CREATION_BONUS_COUNT).fill('') };
}
