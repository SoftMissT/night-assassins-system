/**
 * Helpers de transcrição tipada (fase 3). Cada nível é escrito a partir da linha da ficha (`src`, "L142" ou
 * "L142-L145"); o gerador preenche `source` e `note` a partir dessas linhas, nunca de texto digitado aqui.
 * Defaults vêm de SPEC (module/core/forms-item.mjs): só o que a ficha diz é passado.
 */

const COST0 = Object.freeze({ pdr: null, pdrVariable: null, pdrCondition: 'sempre', pdrSucesso: null, extras: [], upkeep: null, pdv: null });
const ATTACK0 = Object.freeze({
    attrs: [],
    critMin: null,
    roll: 'nenhum',
    bonus: 0,
    advantage: false,
    count: 1,
    perAttackRoll: false,
    vs: 'nenhum',
    critical: 'nenhum',
    extraAttacks: 0,
    conditionalBonus: [],
});
const LIMITS0 = Object.freeze({ perTurn: null, perCombat: null, perRound: null, cooldown: null });

/** Nível que a ficha não oferece: lacuna intencional, sem mecânica nem custo. */
export const gap = (level, src) => ({
    level,
    remove: [],
    immunity: [],
    push: null,
    gap: 'intencional',
    mechanic: null,
    src,
    cost: { ...COST0 },
    attack: { ...ATTACK0 },
    damage: [],
    test: null,
    apply: [],
    buff: [],
    resource: [],
    limits: { ...LIMITS0 },
    area: null,
    move: null,
    range: null,
    requires: [],
    choice: [],
    unresolved: [],
});

/** Nível tipado. `o` traz só o que a ficha diz; o resto fica no default. */
export const nivel = (level, src, mechanic, o = {}) => ({
    level,
    remove: o.remove ?? [],
    immunity: o.immunity ?? [],
    push: o.push ?? null,
    gap: '',
    mechanic,
    src,
    cost: { ...COST0, ...(o.cost ?? {}) },
    attack: { ...ATTACK0, ...(o.attack ?? {}) },
    damage: o.damage ?? [],
    test: o.test ?? null,
    apply: o.apply ?? [],
    buff: o.buff ?? [],
    resource: o.resource ?? [],
    limits: { ...LIMITS0, ...(o.limits ?? {}) },
    area: o.area ?? null,
    move: o.move ?? null,
    range: o.range ?? null,
    requires: o.requires ?? [],
    choice: o.choice ?? [],
    unresolved: o.unresolved ?? [],
    // Manobra própria do nível (null = vale a do Item). Nunca descartada em silêncio: o gerador confere.
    maneuver: o.maneuver ?? null,
});

/** Dano: dados `NdM` (ou '' para dano fixo/da arma), tipo, escopo e quando acontece. */
export const dmg = (dice, o = {}) => ({
    dice,
    flat: 0,
    attrs: [],
    weapon: null,
    perUnit: null,
    flatPerUnit: 0,
    type: 'Cortante',
    scope: 'alvo',
    when: 'sempre',
    perTarget: false,
    ignoresResistance: false,
    afterMultiplier: false,
    trigger: null,
    breathingLevel: null,
    maxOnCrit: false,
    ...o,
});

/** Teste do alvo ou próprio. `cd` = { base, attrs, levelHalf, fromRoll }. */
export const teste = (attr, cd, o = {}) => ({
    attr,
    cd: { base: null, attrs: [], levelHalf: false, fromRoll: '', perDamage: null, ...cd },
    onSuccess: 'nada',
    onFail: 'nada',
    once: 'nenhum',
    who: 'alvo',
    ...o,
});

/** Status aplicado. `o` traz duração, empilhamento, condição, dados por turno, teste etc. */
export const status = (name, o = {}) => ({
    status: name,
    dice: '',
    flat: 0,
    amountAttrs: [],
    perTurn: false,
    duration: { turns: null, until: '' },
    stacking: 'nenhum',
    condition: 'sempre',
    once: false,
    test: null,
    recover: '',
    ...o,
});

/** Bônus de atributo ou de defesa (buff). */
export const buff = (stat, value, o = {}) => ({
    target: 'self',
    stat,
    value,
    dice: '',
    attr: '',
    attrNeg: false,
    attrOpt: [],
    attrHalf: false,
    duration: 'ataque',
    turns: null,
    turnsAttr: '',
    stacking: 'soma',
    condition: '',
    minBreathingLevel: null,
    when: '',
    ...o,
});

/** Recurso ganho ou gasto (Pontos de Corrente, Brasas, PDV...). `dice`/`attrs` = recuperação com dados (1d6 + FDV). */
export const recurso = (name, o = {}) => ({
    name,
    target: 'self',
    gain: 0,
    spend: 0,
    cap: null,
    when: 'uso',
    per: null,
    condition: '',
    mode: '',
    dice: '',
    attrs: [],
    spendAll: false,
    trigger: null,
    breathingLevel: null,
    ...o,
});

/** Custo extra: exaustão, PDV, PDK, recurso ou cicatriz, com quando é pago. */
export const extra = (kind, amount, when = 'uso', resource = '', o = {}) => ({ kind, amount, when, resource, all: false, max: null, ...o });

/** Manobra: rótulo da ficha, modo (one/or/and) e as chaves do enum (MANEUVER_KEYS). */
export const manobra = (label, mode, keys) => ({ label, mode, keys });

/** Item de Forma com 4 níveis. `o` carrega chave (`itemKey`), grupo (`groupKey`), rótulo de variação e nomes. */
export const forma = (o) => ({
    ordinal: o.ordinal,
    itemKey: o.itemKey,
    catalogId: o.catalogId ?? '',
    groupKey: o.groupKey ?? '',
    variantLabel: o.variantLabel ?? '',
    name: o.name,
    nameJp: o.nameJp ?? '',
    sheet: o.sheet ?? '',
    maneuver: o.maneuver,
    requiredBreathingLevel: o.requiredBreathingLevel ?? 1,
    levelsShared: o.levelsShared ?? false,
    niveisSaoQuantidade: o.niveisSaoQuantidade ?? false,
    levels: o.levels,
    uncertain: o.uncertain ?? [],
    unresolved: o.unresolved ?? [],
});

/** Passiva de Respiração com recursos, estados e limites. */
export const passiva = (o) => ({
    name: o.name,
    nameJp: o.nameJp ?? '',
    sheet: o.sheet ?? '',
    kind: o.kind ?? 'passiva',
    order: o.order,
    src: o.src,
    note: '',
    effects: o.effects ?? [],
    uncertain: o.uncertain ?? [],
    unresolved: o.unresolved ?? [],
    resources: o.resources ?? [],
    states: o.states ?? [],
    limits: { ...LIMITS0, ...(o.limits ?? {}) },
});

/** Combinação de Formas: passos por `itemKey`, custo fixo, limite e requisito. */
export const combo = (o) => ({
    levels: o.levels ?? [],
    name: o.name,
    order: o.order,
    sheet: o.sheet ?? '',
    src: o.src,
    steps: o.steps,
    fixedCost: o.fixedCost ?? null,
    costUnit: o.costUnit ?? '',
    limit: o.limit ?? '',
    limits: { ...LIMITS0, ...(o.limits ?? {}) },
    requires: o.requires ?? '',
    finisher: o.finisher ?? '',
    uncertain: o.uncertain ?? [],
    unresolved: o.unresolved ?? [],
});

/** Recurso de passiva com defaults do contrato (ganhos, perdas, gastos, patamares, recuperação). */
export const recursoPassiva = (o) => ({
    name: o.name,
    unit: o.unit ?? '',
    cap: o.cap ?? null,
    gains: o.gains ?? [],
    losses: o.losses ?? [],
    spends: o.spends ?? [],
    tiers: o.tiers ?? [],
    recover: o.recover ?? null,
    clearsAt: o.clearsAt ?? '',
});

/** Ganho de recurso (quando e quanto). */
export const ganho = (when, amount, o = {}) => ({ when, amount, faixa: null, per: null, damageTypes: [], condition: '', bonusIfSwitch: 0, ...o });

/** Perda de recurso: `amount` = unidades (null = não dito ou tudo; ver `condition`). */
export const perda = (when, condition = '', amount = null) => ({ when, amount, condition });

/** Patamar de recurso: bônus, dano e status a partir de `at` (substituem os anteriores quando `buff` tem 'substitui'). */
export const patamar = (at, o = {}) => ({ at, buff: o.buff ?? [], damage: o.damage ?? [], apply: o.apply ?? [], note: o.note ?? '' });
