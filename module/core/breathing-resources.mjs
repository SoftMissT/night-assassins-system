/**
 * Pure runtime resource & execution helpers for the typed Breathings
 * (metal, sangue, chamas, neve, nevoa, pedra, etc.) and the forms-exec.mjs adapter.
 * Zero Foundry globals.
 */
import { keyOf } from './forms-exec.mjs';
export const BREATHING_RESOURCE_DEFS = Object.freeze({
    metal: Object.freeze({
        resources: [
            {
                key: 'temperatura',
                name: 'Temperatura (Forja Viva)',
                min: 0,
                max: 6,
                clearsAt: 'combate',
            },
            {
                key: 'acertos-forjados',
                name: 'Acertos Forjados',
                min: 0,
                max: 4,
                clearsAt: 'combate',
            },
        ],
        states: [
            {
                key: 'metal-branco',
                name: 'Metal Branco',
                hint: 'Requer 6 Pontos de Temperatura; Temperatura não aumenta durante o estado.',
            },
            {
                key: 'magnetismo',
                name: 'Magnetismo',
                automatic: true,
                hint: 'FOR ou VIT 6+. Escolha até um inimigo: a Ação de Ataque dele deve incluir você entre os alvos e respeitar os requisitos e o alcance da técnica.',
            },
        ],
    }),
    sangue: Object.freeze({
        resources: [
            {
                key: 'gotas-de-vida',
                name: 'Gotas de Vida',
                min: 0,
                max: 7,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
    chamas: Object.freeze({
        resources: [
            {
                key: 'fogo-fatuo',
                name: 'Fogo Fátuo',
                min: 0,
                max: 60,
                clearsAt: 'combate',
                sync: 'weaponHeat',
            },
        ],
        states: [],
    }),
    neve: Object.freeze({
        resources: [
            {
                key: 'cristais',
                name: 'Cristais de Gelo',
                min: 0,
                max: 20,
                clearsAt: 'combate',
            },
            {
                key: 'congelar',
                name: 'Congelar',
                min: 0,
                max: 5,
                clearsAt: 'combate',
                sync: 'freeze',
            },
        ],
        states: [],
    }),
    nevoa: Object.freeze({
        resources: [],
        states: [
            {
                key: 'veu-nebuloso',
                name: 'Véu Nebuloso',
                hint: 'Área de névoa ativa: -2 em Acerto para ataques que dependam de visão na névoa.',
            },
        ],
    }),
    pedra: Object.freeze({
        resources: [
            {
                key: 'quebra',
                name: 'Quebra',
                min: 0,
                max: 20,
                clearsAt: 'combate',
                sync: 'stoneBreak',
            },
        ],
        states: [],
    }),
    sol: Object.freeze({
        resources: [
            {
                key: 'raios-de-luz',
                name: 'Raios de Luz',
                min: 0,
                max: 6,
                perRoundMax: 2,
                clearsAt: 'combate',
                clearsOnUnconscious: true,
            },
        ],
        states: [],
    }),
    nevasca: Object.freeze({
        resources: [
            {
                key: 'cristais-de-gelo',
                name: 'Cristais de Gelo',
                min: 0,
                max: 5,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
    vento: Object.freeze({
        resources: [
            {
                key: 'corrente',
                name: 'Pontos de Corrente',
                min: 0,
                max: null,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
    ameixeira: Object.freeze({
        resources: [
            {
                key: 'raizes',
                name: 'Raízes',
                min: 0,
                max: 5,
                clearsAt: 'combate',
                clearsOnUnconscious: true,
            },
        ],
        states: [],
    }),
    sombras: Object.freeze({
        resources: [
            {
                key: 'almas-ceifadas',
                name: 'Almas Ceifadas',
                min: 0,
                max: null,
                maxDe: 'car-nivel', // CAR atual + Nível de Respiração atual (Respiração das Sombras.md L236)
                clearsAt: 'nunca',
            },
        ],
        states: [],
    }),
    tempo: Object.freeze({
        resources: [
            {
                key: 'horas-usadas',
                name: 'Horas Usadas',
                min: 0,
                max: 11,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
    trovao: Object.freeze({
        resources: [
            {
                key: 'energia',
                name: 'Energia',
                min: 0,
                max: 50,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
    som: Object.freeze({
        resources: [
            {
                key: 'bpm',
                name: 'BPM',
                min: 0,
                max: 200,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
    tartaruga: Object.freeze({
        resources: [
            {
                key: 'aneis',
                name: 'Anéis',
                min: 0,
                max: 5,
                perRoundMax: 2,
                clearsAt: 'combate',
                clearsOnUnconscious: true,
            },
        ],
        states: [],
    }),
    tormenta: Object.freeze({
        resources: [
            {
                key: 'petalas-da-tormenta',
                name: 'Pétalas da Tormenta',
                min: 0,
                max: 5,
                perRoundMax: 2,
                clearsAt: 'combate',
                clearsOnUnconscious: true,
            },
        ],
        states: [],
    }),
    estrelas: Object.freeze({
        resources: [
            {
                key: 'constelacoes',
                name: 'Constelações',
                min: 0,
                max: 7,
                perRoundMax: 2,
                clearsAt: 'combate',
                clearsOnUnconscious: true,
            },
        ],
        states: [],
    }),
    tigre: Object.freeze({
        resources: [
            {
                key: 'ferocidade',
                name: 'Ferocidade',
                min: 0,
                max: 22,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
    macaco: Object.freeze({
        resources: [
            {
                key: 'impulsos',
                name: 'Impulsos',
                min: 0,
                max: 5,
                perRoundMax: 2,
                clearsAt: 'combate',
                clearsOnUnconscious: true,
            },
        ],
        states: [],
    }),
    raposa: Object.freeze({
        resources: [
            {
                key: 'veus',
                name: 'Véus',
                min: 0,
                max: 9,
                perRoundMax: 2,
                clearsAt: 'combate',
            },
        ],
        states: [],
    }),
});
/*
 * Recursos no ALVO (inimigo) não entram em BREATHING_RESOURCE_DEFS porque este mapa representa apenas recursos do
 * praticante (sem escopo de alvo). Até existir rastreamento por alvo / botão manual dedicado, permanecem como
 * contadores manuais no alvo com os nomes exatos do contrato:
 * - Veneno: "Doses de Contaminação" (key: "doses-de-contaminacao")
 * - Vagalume: "Acúmulos de Centelha" (key: "acumulos-de-centelha")
 * - Areia: "Acúmulos de Mumificação" (key: "acumulos-de-mumificacao")
 * - Dragão: "Marcas do Dragão" (key: "marcas-do-dragao")
 * - Serpente: "Anéis de Cerco" (key: "aneis-de-cerco")
 */
/** True when either the Primary or Secondary Breathing matches `key`. */
export function hasBreathingKey(derived, key) {
    if (!key || !derived) return false;
    return derived.breathing?.key === key || derived.secondaryBreathing?.key === key;
}
/** Alcance da Hemodiálise: toque, 1,5 m (Respiração do Sangue.md L171-L173). */
export const HEMODIALISE_ALCANCE_M = 1.5;
/**
 * Confere o alvo da Hemodiálise antes do gasto. `outros` é quantos alvos não são o usuário; `distancia` é a medida até o
 * único alvo (null = não medida). Devolve null (válido) ou o motivo: 'um-alvo', 'nao-medido', 'fora-do-alcance'.
 */
export function erroAlcanceHemodialise({ outros = 0, distancia = null } = {}) {
    if (outros > 1) return 'um-alvo';
    if (outros === 0) return null;
    if (!Number.isFinite(distancia)) return 'nao-medido';
    if (distancia > HEMODIALISE_ALCANCE_M) return 'fora-do-alcance';
    return null;
}
/** Maré Crescente (Respiração do Sangue.md linhas 91-100 e 261): raio de cada cura em metros. */
export const MARE_RAIO_M = 6;
/**
 * Maré Crescente, bônus de cura POR ALVO conforme as Gotas de Vida (Respiração do Sangue.md linhas 91-100 e 430):
 * 0–1 sem bônus; 2–3 = +1d4; 4–5 = +2d4; 6–7 = +3d4. Não consome Gotas. Devolve a fórmula ou null.
 */
export function bonusMareCrescente(gotas) {
    const g = Math.trunc(Number(gotas) || 0);
    if (g >= 6) return '3d4';
    if (g >= 4) return '2d4';
    if (g >= 2) return '1d4';
    return null;
}
/** Alvos a até MARE_RAIO_M metros (inclusive) entre as distâncias medidas; distância inválida não conta. */
export function alvosNaMare(distancias) {
    return (distancias ?? []).filter((d) => Number.isFinite(d) && d <= MARE_RAIO_M).length;
}
/**
 * Distância em metros entre dois pontos pela grade do Foundry v14: `grid.measurePath([origem, destino]).distance`
 * (BaseGrid, foundryvtt.com/api, GridMeasurePathResult). Sem grade, sem ponto ou sem número, devolve null (não medido).
 * A unidade é a da cena (a cena precisa estar em metros para o raio de 6 m valer).
 */
export function distanciaNaGrade(grid, origem, destino) {
    if (typeof grid?.measurePath !== 'function' || !origem || !destino) return null;
    const d = Number(grid.measurePath([origem, destino])?.distance);
    return Number.isFinite(d) ? d : null;
}
/**
 * Bônus de Maré de UM alvo: a faixa de Gotas, só se a distância medida está a até MARE_RAIO_M (inclusive). Distância
 * não medida (null) não ganha bônus; quem chama avisa.
 */
export function bonusMareDoAlvo(gotas, distancia) {
    if (!Number.isFinite(distancia) || distancia > MARE_RAIO_M) return null;
    return bonusMareCrescente(gotas);
}
/**
 * Respiração do Sangue · Aura de Sangue (Gotas de Vida, cap 7):
 * 1–9 PDV = +1, 10–19 PDV = +2, 20+ PDV = +3.
 */
export function gotasFromDamage(amount) {
    const d = Math.trunc(Number(amount) || 0);
    if (d >= 20) return 3;
    if (d >= 10) return 2;
    if (d >= 1) return 1;
    return 0;
}
/**
 * Respiração da Névoa · Instinto Nebuloso:
 * Offensive Névoa Forms gain +2 Acerto at NR 1–2 and +3 Acerto at NR 3–4.
 */
export function instintoNebulosoBonus(breathingLevel) {
    const lvl = Math.trunc(Number(breathingLevel) || 0);
    if (lvl >= 3) return 3;
    if (lvl >= 1) return 2;
    return 0;
}
/** Resource & state definitions for a breathing key (empty lists if none). */
export function breathingResourceDefs(key) {
    return (
        BREATHING_RESOURCE_DEFS[key] ?? {
            resources: [],
            states: [],
        }
    );
}
/** Merge resource & state definitions for one or more active Breathings (primary + secondary, deduplicated). */
export function mergedBreathingResourceDefs(keys = []) {
    const seenRes = new Set();
    const seenStates = new Set();
    const resources = [];
    const states = [];
    for (const key of keys) {
        if (!key) continue;
        const d = breathingResourceDefs(key);
        for (const r of d.resources) {
            if (seenRes.has(r.key)) continue;
            seenRes.add(r.key);
            resources.push({
                ...r,
                breathing: key,
            });
        }
        for (const s of d.states) {
            if (seenStates.has(s.key)) continue;
            seenStates.add(s.key);
            states.push({
                ...s,
                breathing: key,
            });
        }
    }
    return {
        resources,
        states,
    };
}
/** Resolve whether a typed Form Item belongs to the primary or secondary Breathing, and its extra pair cost. */
export function formSideInfo(
    itemBreathing,
    {
        primaryKey = '',
        secondaryKey = '',
        primaryLevel = 1,
        secondaryLevel = 0,
        pairCost = {
            pdr: 0,
            pdv: 0,
        },
    } = {}
) {
    const key = String(itemBreathing ?? '')
        .trim()
        .toLowerCase();
    const isSecondary =
        Boolean(secondaryKey) &&
        key === String(secondaryKey).toLowerCase() &&
        key !== String(primaryKey).toLowerCase();
    return {
        side: isSecondary ? 'secundaria' : 'primaria',
        isSecondary,
        effectiveBreathingLevel: isSecondary
            ? Math.max(0, Math.trunc(Number(secondaryLevel) || 0))
            : Math.max(0, Math.trunc(Number(primaryLevel) || 0)),
        extraPdr: isSecondary ? Math.max(0, Math.trunc(Number(pairCost?.pdr) || 0)) : 0,
        extraPdv: isSecondary ? Math.max(0, Math.trunc(Number(pairCost?.pdv) || 0)) : 0,
    };
}
/**
 * Respiração do Metal · Forja Viva (Temperatura 0-6):
 * 2-3 = +1 Bloqueio, 4-5 = +2 Bloqueio, 6 = +3 Bloqueio (replaces lower tier).
 */
export function metalTemperaturaBlockBonus(temperatura) {
    const t = Math.max(0, Math.min(6, Math.trunc(Number(temperatura) || 0)));
    if (t >= 6) return 3;
    if (t >= 4) return 2;
    if (t >= 2) return 1;
    return 0;
}
/** Máximo mostrado na ficha: fixo, ou CAR + Nível de Respiração quando a definição pede; null = sem limite. */
export function breathingResourceMax(def, { car = 0, breathingLevel = 0 } = {}) {
    if (def?.maxDe !== 'car-nivel') return def?.max ?? null;
    return Math.max(0, Math.trunc(Number(car) || 0) + Math.trunc(Number(breathingLevel) || 0));
}
/** Clamp a resource value using its definition (or default [0, 99]). `max: null` = sem teto fixo. */
export function clampBreathingResource(key, value, breathingKey = '') {
    const def = breathingResourceDefs(breathingKey).resources.find((r) => r.key === key);
    const min = def?.min ?? 0;
    const max = def ? (def.max === null ? Infinity : (def.max ?? 99)) : 99;
    return Math.max(min, Math.min(max, Math.trunc(Number(value) || 0)));
}
/**
 * Limpa recursos ao fim do combate. Vale para toda chave gravada, inclusive de Respiração que o personagem deixou e
 * chave sem definição; `breathingKeys` acrescenta as das Respirações ativas que ainda não foram gravadas.
 * Recursos com `clearsAt === 'nunca'` (ex.: `almas-ceifadas` das Sombras) nunca são zerados.
 * Grava o mínimo de cada chave em vez de apagar o mapa: o update de um ObjectField com `{}` mescla e não remove nada.
 */
export function clearBreathingResourcesOnCombatEnd(current = {}, breathingKeys = []) {
    const next = {
        ...(current ?? {}),
    };
    const defs = new Map(
        Object.values(BREATHING_RESOURCE_DEFS).flatMap((d) =>
            (d.resources ?? []).map((r) => [r.key, r])
        )
    );
    const ativas = mergedBreathingResourceDefs(breathingKeys).resources.map((r) => r.key);
    for (const key of new Set([...Object.keys(next), ...ativas])) {
        const def = defs.get(key);
        if (def?.clearsAt !== 'nunca') next[key] = def?.min ?? 0;
    }
    return next;
}
/**
 * Apply resource deltas from `resolveLevel(...).plan.resource` (plus extra costs) onto a resource map.
 * Returns a new plain object.
 */
export function applyResourceDeltas(
    current = {},
    planResources = [],
    extraCosts = [],
    breathingKey = ''
) {
    const next = {
        ...(current ?? {}),
    };
    for (const c of extraCosts ?? []) {
        const k = keyOf(c.resource);
        if (!k) continue;
        const cur = Number(next[k]) || 0;
        const amt = Math.max(0, Math.trunc(Number(c.amount) || 0));
        next[k] = clampBreathingResource(k, cur - amt, breathingKey);
    }
    for (const r of planResources ?? []) {
        const k = keyOf(r.name);
        if (!k) continue;
        const cur = Number(next[k]) || 0;
        const delta = Math.trunc(Number(r.delta) || 0);
        if (r.op === 'definir') {
            next[k] = clampBreathingResource(k, delta, breathingKey);
        } else if (r.op === 'gastar') {
            next[k] = clampBreathingResource(k, cur - Math.abs(delta), breathingKey);
        } else if (r.op === 'zerar') {
            next[k] = clampBreathingResource(k, 0, breathingKey);
        } else {
            next[k] = clampBreathingResource(k, cur + delta, breathingKey);
        }
    }
    return next;
}
/**
 * Build the `ctx` expected by `forms-exec.mjs#resolveLevel` from plain actor data.
 */
export function buildExecContext({
    attributes = {},
    level = 1,
    breathingLevel = 1,
    resources = {},
    states = [],
    weaponHeat = 0,
    weaponStoneBreak = 0,
    freeze = 0,
    invest = undefined,
    escolha = undefined,
    danoInicial = undefined,
    alvo = {},
} = {}) {
    const attrs = {
        FOR: Math.trunc(Number(attributes.for ?? attributes.FOR) || 0),
        DEX: Math.trunc(Number(attributes.dex ?? attributes.DEX) || 0),
        VIT: Math.trunc(Number(attributes.vit ?? attributes.VIT) || 0),
        FDV: Math.trunc(Number(attributes.fdv ?? attributes.FDV) || 0),
        CAR: Math.trunc(Number(attributes.car ?? attributes.CAR) || 0),
        SAB: Math.trunc(Number(attributes.sab ?? attributes.SAB) || 0),
        INT: Math.trunc(Number(attributes.int ?? attributes.INT) || 0),
    };
    const mergedResources = {
        temperatura: 0,
        'acertos-forjados': 0,
        'gotas-de-vida': 0,
        cristais: 0,
        ...(resources ?? {}),
        'fogo-fatuo': Math.max(Number(resources?.['fogo-fatuo']) || 0, Number(weaponHeat) || 0),
        quebra: Math.max(Number(resources?.quebra) || 0, Number(weaponStoneBreak) || 0),
        congelar: Math.max(Number(resources?.congelar) || 0, Number(freeze) || 0),
    };
    return {
        attrs,
        playerLevel: Math.trunc(Number(level) || 1),
        breathingLevel: Math.trunc(Number(breathingLevel) || 1),
        resources: mergedResources,
        estados: [...(states ?? [])],
        alvo: {
            ...(alvo ?? {}),
        },
        ...(Number.isInteger(invest)
            ? {
                  invest,
              }
            : {}),
        ...(escolha
            ? {
                  escolha,
              }
            : {}),
        ...(Number.isInteger(danoInicial)
            ? {
                  danoInicial,
              }
            : {}),
    };
}
/**
 * Convert `plan.damage` from `forms-exec.mjs` into a rollable formula + normalized damage types.
 */
export function planDamageSummary(planDamage = []) {
    const parts = [];
    const types = [];
    for (const d of planDamage ?? []) {
        // Dano condicional que não vale agora (gatilho ou condição inativos, como +2d10 sem Metal Branco) não soma.
        if (d.active === false) continue;
        if (d.dice?.count > 0 && d.dice?.sides > 0) {
            parts.push(`${d.dice.count}d${d.dice.sides}`);
        }
        const flat = (Number(d.flat) || 0) + (Number(d.attrBonus) || 0);
        if (flat > 0) parts.push(String(flat));
        else if (flat < 0) parts.push(`- ${Math.abs(flat)}`);
        for (const t of d.types ?? []) {
            if (t && !types.includes(t)) types.push(t);
        }
    }
    return {
        formula: parts.join(' + ').replace(/\+ - /g, '- '),
        types,
    };
}
